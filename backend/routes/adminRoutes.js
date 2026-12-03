import express from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/database.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { logAuditEvent } from '../middleware/audit.js';
import { CONFIG } from '../config.js';
import { decryptSensitiveField, encryptSensitiveField } from '../services/cryptoService.js';

const router = express.Router();

/**
 * GET /api/admin/metrics
 * System dashboard metrics for Administrators & Coordinators
 */
router.get('/metrics', authenticateToken, requireRole(['admin', 'coordinator']), async (req, res) => {
  try {
    const totalVolunteers = (await db.prepare(`SELECT COUNT(*) as count FROM users WHERE role = 'student'`).get()).count;
    const activeActivities = (await db.prepare(`SELECT COUNT(*) as count FROM activities WHERE status IN ('Published', 'Ongoing')`).get()).count;
    const completedActivities = (await db.prepare(`SELECT COUNT(*) as count FROM activities WHERE status = 'Completed'`).get()).count;
    const totalApplications = (await db.prepare(`SELECT COUNT(*) as count FROM applications`).get()).count;
    const pendingApplications = (await db.prepare(`SELECT COUNT(*) as count FROM applications WHERE status = 'Pending'`).get()).count;
    
    const hoursRow = await db.prepare(`SELECT SUM(verified_hours) as total_hours FROM attendance`).get();
    const totalHoursRendered = Number((hoursRow?.total_hours || 0).toFixed(1));

    const totalAttendanceScans = (await db.prepare(`SELECT COUNT(*) as count FROM attendance`).get()).count;
    const totalCertificates = (await db.prepare(`SELECT COUNT(*) as count FROM certificates WHERE status = 'Valid'`).get()).count;

    // Monthly activity trends
    const categoryStats = await db.prepare(`
      SELECT category_name, COUNT(*) as count 
      FROM activities 
      GROUP BY category_name 
      ORDER BY count DESC
    `).all();

    // Top student volunteers by verified hours
    const topVolunteers = (await db.prepare(`
      SELECT 
        u.id, u.student_id, u.full_name, u.course_section,
        COALESCE(SUM(att.verified_hours), 0) as total_hours,
        COUNT(att.id) as activities_attended,
        AVG(eval.overall_rating) as avg_rating
      FROM users u
      LEFT JOIN attendance att ON u.id = att.student_id
      LEFT JOIN evaluations eval ON u.id = eval.student_id
      WHERE u.role = 'student'
      GROUP BY u.id
      HAVING total_hours > 0
      ORDER BY total_hours DESC
      LIMIT 5
    `).all()).map(v => ({
      ...v,
      total_hours: Number(v.total_hours.toFixed(1)),
      avg_rating: v.avg_rating ? Number(v.avg_rating.toFixed(2)) : 5.0
    }));

    // Security stats
    const totalAuditEvents = (await db.prepare(`SELECT COUNT(*) as count FROM audit_logs`).get()).count;
    const securityWarnings = (await db.prepare(`SELECT COUNT(*) as count FROM audit_logs WHERE severity IN ('WARNING', 'CRITICAL')`).get()).count;

    res.json({
      totalVolunteers,
      activeActivities,
      completedActivities,
      totalApplications,
      pendingApplications,
      totalHoursRendered,
      totalAttendanceScans,
      totalCertificates,
      totalAuditEvents,
      securityWarnings,
      categoryStats,
      topVolunteers
    });
  } catch (err) {
    console.error('Metrics error:', err);
    res.status(500).json({ error: 'Failed to load metrics: ' + err.message });
  }
});

/**
 * GET /api/admin/users
 * Manage student and coordinator accounts
 */
router.get('/users', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { role, status, search } = req.query;

    let query = `
      SELECT id, student_id, full_name, email, role, course_section,
             contact_number_encrypted, skills, interests, account_status, created_at
      FROM users WHERE 1=1
    `;
    const params = [];

    if (role) {
      query += ` AND role = ?`;
      params.push(role);
    }

    if (status) {
      query += ` AND account_status = ?`;
      params.push(status);
    }

    if (search) {
      query += ` AND (full_name LIKE ? OR email LIKE ? OR student_id LIKE ?)`;
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }

    query += ` ORDER BY created_at DESC`;

    const users = (await db.prepare(query).all(...params)).map(u => ({
      ...u,
      contact_number: u.contact_number_encrypted ? decryptSensitiveField(u.contact_number_encrypted) : '',
      contact_number_encrypted: undefined,
      skills: JSON.parse(u.skills || '[]'),
      interests: JSON.parse(u.interests || '[]')
    }));

    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users: ' + err.message });
  }
});

/**
 * PUT /api/admin/users/:id/status
 * Activate, suspend, or deactivate an account
 */
router.put('/users/:id/status', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { status } = req.body;
    if (!['active', 'inactive', 'suspended'].includes(status)) {
      return res.status(400).json({ error: 'Status must be active, inactive, or suspended' });
    }

    const targetUser = await db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    await db.prepare(`UPDATE users SET account_status = ?, updated_at = datetime('now') WHERE id = ?`).run(status, targetUser.id);

    await logAuditEvent(req, {
      action: 'USER_STATUS_CHANGE',
      category: 'ADMIN',
      details: { targetUserId: targetUser.id, targetEmail: targetUser.email, newStatus: status },
      severity: status === 'suspended' ? 'WARNING' : 'INFO'
    });

    res.json({ message: `User account status updated to "${status}"` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update user status: ' + err.message });
  }
});

/**
 * POST /api/admin/create-staff
 * Admin creates a new Coordinator or Admin account
 */
router.post('/create-staff', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { full_name, email, password, role, contact_number } = req.body;
    if (!full_name || !email || !password || !role) {
      return res.status(400).json({ error: 'Full name, email, password, and role are required' });
    }

    if (!['coordinator', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Role must be coordinator or admin' });
    }

    const existing = await db.prepare(`SELECT id FROM users WHERE email = ?`).get(email.trim().toLowerCase());
    if (existing) {
      return res.status(400).json({ error: 'Email already in use' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const contactEncrypted = contact_number ? encryptSensitiveField(contact_number.trim()) : null;

    await db.prepare(`
      INSERT INTO users (
        full_name, email, password_hash, role, contact_number_encrypted, account_status
      ) VALUES (?, ?, ?, ?, ?, 'active')
    `).run(full_name.trim(), email.trim().toLowerCase(), password_hash, role, contactEncrypted);

    await logAuditEvent(req, {
      action: 'STAFF_USER_CREATED',
      category: 'ADMIN',
      details: { email, role }
    });

    res.status(201).json({ message: `${role.toUpperCase()} account created successfully!` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create staff account: ' + err.message });
  }
});

/**
 * GET /api/admin/audit-logs
 * Security Audit Log viewer
 */
router.get('/audit-logs', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { category, severity, limit = 100 } = req.query;

    let query = `SELECT * FROM audit_logs WHERE 1=1`;
    const params = [];

    if (category) {
      query += ` AND category = ?`;
      params.push(category);
    }

    if (severity) {
      query += ` AND severity = ?`;
      params.push(severity);
    }

    query += ` ORDER BY created_at DESC LIMIT ?`;
    params.push(parseInt(limit) || 100);

    const logs = await db.prepare(query).all(...params);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch audit logs: ' + err.message });
  }
});

/**
 * GET /api/admin/security-info
 * Cryptographic settings and encryption health
 */
router.get('/security-info', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const activeQrTokens = (await db.prepare(`SELECT COUNT(*) as count FROM qr_tokens WHERE status = 'ACTIVE'`).get()).count;
    const usedQrTokens = (await db.prepare(`SELECT COUNT(*) as count FROM qr_tokens WHERE status = 'USED'`).get()).count;
    const revokedQrTokens = (await db.prepare(`SELECT COUNT(*) as count FROM qr_tokens WHERE status = 'REVOKED'`).get()).count;

    res.json({
      encryptionAlgorithm: 'AES-256-GCM',
      keyLength: '256 bits (32 bytes)',
      ivSpecification: '96 bits (12 bytes) fresh cryptorandom nonce per operation',
      authenticationTag: '128 bits (16 bytes) Galois message integrity tag',
      keyStatus: 'SECURE_ACTIVE_IN_MEMORY',
      sessionSecurity: 'HMAC-SHA256 Signed JWT, 24-Hour Lifetime',
      tokenTelemetry: {
        activeTokens: activeQrTokens,
        usedTokens: usedQrTokens,
        revokedTokens: revokedQrTokens
      },
      institution: CONFIG.UNIVERSITY
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load security info: ' + err.message });
  }
});

/**
 * GET /api/admin/export/csv
 * Export official university service records as CSV
 */
router.get('/export/csv', authenticateToken, requireRole(['admin', 'coordinator']), async (req, res) => {
  try {
    const records = await db.prepare(`
      SELECT 
        u.student_id as "Student ID",
        u.full_name as "Student Name",
        u.course_section as "Course & Section",
        u.email as "Email",
        act.activity_code as "Activity Code",
        act.name as "Activity Name",
        act.category_name as "Category",
        act.date as "Date",
        att.check_in_time as "Check-in Time",
        att.verified_hours as "Verified Hours",
        att.verification_method as "Verification Method",
        COALESCE(eval.overall_rating, 'N/A') as "Performance Rating",
        COALESCE(cert.certificate_id, 'None') as "Certificate Serial"
      FROM attendance att
      JOIN users u ON att.student_id = u.id
      JOIN activities act ON att.activity_id = act.id
      LEFT JOIN evaluations eval ON eval.student_id = att.student_id AND eval.activity_id = att.activity_id
      LEFT JOIN certificates cert ON cert.student_id = att.student_id AND cert.activity_id = att.activity_id
      ORDER BY att.check_in_time DESC
    `).all();

    if (records.length === 0) {
      return res.status(404).send('No attendance records available for export.');
    }

    const headers = Object.keys(records[0]);
    const csvRows = [headers.join(',')];

    records.forEach(row => {
      const values = headers.map(header => {
        const val = row[header] ?? '';
        return `"${String(val).replace(/"/g, '""')}"`;
      });
      csvRows.push(values.join(','));
    });

    const csvContent = csvRows.join('\r\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="UA-Volunteer-Service-Hours-${new Date().toISOString().split('T')[0]}.csv"`);
    res.send(csvContent);
  } catch (err) {
    res.status(500).json({ error: 'CSV export failed: ' + err.message });
  }
});

export default router;
