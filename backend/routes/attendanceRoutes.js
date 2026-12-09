import express from 'express';
import { db } from '../db/database.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { generateStudentAttendanceQR, processCoordinatorQRScan } from '../services/qrService.js';
import { parseCertificateConfig } from '../services/certificateService.js';
import { logAuditEvent } from '../middleware/audit.js';

const router = express.Router();

/**
 * GET /api/attendance/qr/:activityId
 * Student generates their personal, cryptographically secure QR code for an approved activity
 */
router.get('/qr/:activityId', authenticateToken, requireRole(['student']), async (req, res) => {
  try {
    const studentId = req.user.id;
    const activityId = req.params.activityId;

    const qrResult = await generateStudentAttendanceQR(studentId, activityId);

    logAuditEvent(req, {
      action: 'QR_TOKEN_GENERATED',
      category: 'ATTENDANCE',
      details: { studentId, activityId, tokenId: qrResult.tokenId }
    });

    res.json(qrResult);
  } catch (err) {
    console.error('QR generation error:', err);
    res.status(400).json({ error: err.message });
  }
});

/**
 * POST /api/attendance/scan
 * Coordinator scans student's QR code
 */
router.post('/scan', authenticateToken, requireRole(['coordinator', 'admin']), async (req, res) => {
  try {
    const { scanData } = req.body;
    if (!scanData) {
      return res.status(400).json({ error: 'No QR scan data received' });
    }

    const result = await processCoordinatorQRScan(req.user.id, scanData);

    await logAuditEvent(req, {
      action: result.success ? 'QR_SCAN_SUCCESS' : 'QR_SCAN_DUPLICATE_OR_REJECT',
      category: 'ATTENDANCE',
      details: { 
        coordinatorId: req.user.id,
        result: result.message,
        isDuplicate: result.isDuplicate
      },
      severity: result.success ? 'INFO' : 'WARNING'
    });

    res.json(result);
  } catch (err) {
    console.error('QR scan processing error:', err.message);

    await logAuditEvent(req, {
      action: 'QR_SCAN_REJECTED',
      category: 'ATTENDANCE',
      details: { error: err.message, rawInput: req.body.scanData },
      severity: 'WARNING'
    });

    res.status(400).json({ 
      success: false, 
      error: err.message 
    });
  }
});

/**
 * POST /api/attendance/manual-verify
 * Manual check-in option for coordinators (e.g. phone low battery / camera issue)
 */
router.post('/manual-verify', authenticateToken, requireRole(['coordinator', 'admin']), async (req, res) => {
  try {
    const { student_id_or_email, activity_id, notes } = req.body;
    if (!student_id_or_email || !activity_id) {
      return res.status(400).json({ error: 'Volunteer identifier and activity ID are required' });
    }

    const student = await db.prepare(`
      SELECT * FROM users 
      WHERE (student_id = ? OR email = ?) AND role = 'student'
    `).get(student_id_or_email.trim(), student_id_or_email.trim().toLowerCase());

    if (!student) {
      return res.status(404).json({ error: 'No student found with the provided ID or email' });
    }

    // Check application status
    const app = await db.prepare(`
      SELECT * FROM applications WHERE student_id = ? AND activity_id = ? AND status = 'Approved'
    `).get(student.id, activity_id);

    if (!app) {
      return res.status(400).json({ error: 'Cannot record attendance: Volunteer does not have an Approved application' });
    }

    // Check duplicate
    const existing = await db.prepare(`
      SELECT * FROM attendance WHERE student_id = ? AND activity_id = ?
    `).get(student.id, activity_id);

    if (existing) {
      return res.status(400).json({ 
        error: `Duplicate Record: Attendance already logged at ${existing.check_in_time}` 
      });
    }

    const activity = await db.prepare(`SELECT * FROM activities WHERE id = ?`).get(activity_id);
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

    await db.prepare(`
      INSERT INTO attendance (
        student_id, activity_id, check_in_time, verified_hours,
        verified_by_coordinator_id, verification_method, status, notes
      ) VALUES (?, ?, ?, ?, ?, 'MANUAL_VERIFY', 'Present', ?)
    `).run(
      student.id,
      activity.id,
      nowStr,
      activity.service_hours,
      req.user.id,
      notes || 'Manual coordinator attendance sign-in'
    );

    await logAuditEvent(req, {
      action: 'ATTENDANCE_MANUAL_VERIFIED',
      category: 'ATTENDANCE',
      details: { studentId: student.id, activityId: activity.id, notes }
    });

    res.json({
      success: true,
      message: 'Volunteer attendance manually recorded successfully!',
      verifiedData: {
        studentName: student.full_name,
        studentId: student.student_id,
        courseSection: student.course_section,
        activityName: activity.name,
        checkInTime: nowStr,
        verifiedHours: activity.service_hours,
        verificationMethod: 'Manual Coordinator Verification'
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to record manual attendance: ' + err.message });
  }
});

/**
 * GET /api/attendance/activity/:activityId
 * Coordinator views activity attendance roster
 */
router.get('/activity/:activityId', authenticateToken, requireRole(['coordinator', 'admin']), async (req, res) => {
  try {
    const list = (await db.prepare(`
      SELECT 
        att.*,
        u.student_id as student_code, u.full_name, u.email, u.course_section,
        act.certificate_config as activity_certificate_config,
        coord.full_name as coordinator_name,
        eval.overall_rating,
        oe.id as outreach_eval_id,
        oe.average_rating as outreach_eval_rating,
        oe.submitted_at as outreach_eval_submitted_at,
        cert.certificate_id,
        cert.issue_date as cert_issue_date,
        cert.hours_rendered as cert_hours_rendered,
        cert.coordinator_signature,
        cert.director_signature,
        cert.coordinator_name_override,
        cert.director_name_override,
        cert_coord.full_name as cert_coordinator_name
      FROM attendance att
      JOIN users u ON att.student_id = u.id
      JOIN activities act ON att.activity_id = act.id
      LEFT JOIN users coord ON att.verified_by_coordinator_id = coord.id
      LEFT JOIN evaluations eval ON eval.student_id = att.student_id AND eval.activity_id = att.activity_id
      LEFT JOIN outreach_evaluations oe ON oe.activity_id = att.activity_id AND oe.evaluator_id = att.student_id
      LEFT JOIN certificates cert ON cert.student_id = att.student_id AND cert.activity_id = att.activity_id
      LEFT JOIN users cert_coord ON cert.issued_by_coordinator_id = cert_coord.id
      WHERE att.activity_id = ?
      ORDER BY att.check_in_time ASC
    `).all(req.params.activityId)).map((r) => ({
      ...r,
      certificate_config: r.certificate_id
        ? parseCertificateConfig(r.activity_certificate_config, r.cert_coordinator_name || r.coordinator_name)
        : null
    }));

    res.json(list);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch attendance list: ' + err.message });
  }
});

/**
 * GET /api/attendance/my-history
 * Student views their personal verified attendance history
 */
router.get('/my-history', authenticateToken, requireRole(['student']), async (req, res) => {
  try {
    const records = (await db.prepare(`
      SELECT 
        att.*,
        u.full_name as student_name, u.student_id as student_code, u.course_section,
        act.name as activity_name, act.category_name, act.date as activity_date,
        act.location, act.certificate_config as activity_certificate_config,
        coord.full_name as coordinator_name,
        eval.overall_rating, eval.commendations,
        oe.id as outreach_eval_id,
        oe.average_rating as outreach_eval_rating,
        oe.submitted_at as outreach_eval_submitted_at,
        cert.certificate_id,
        cert.issue_date as cert_issue_date,
        cert.hours_rendered as cert_hours_rendered,
        cert.coordinator_signature,
        cert.director_signature,
        cert.coordinator_name_override,
        cert.director_name_override,
        cert_coord.full_name as cert_coordinator_name
      FROM attendance att
      JOIN users u ON att.student_id = u.id
      JOIN activities act ON att.activity_id = act.id
      LEFT JOIN users coord ON att.verified_by_coordinator_id = coord.id
      LEFT JOIN evaluations eval ON eval.student_id = att.student_id AND eval.activity_id = att.activity_id
      LEFT JOIN outreach_evaluations oe ON oe.activity_id = att.activity_id AND oe.evaluator_id = att.student_id
      LEFT JOIN certificates cert ON cert.student_id = att.student_id AND cert.activity_id = att.activity_id
      LEFT JOIN users cert_coord ON cert.issued_by_coordinator_id = cert_coord.id
      WHERE att.student_id = ?
      ORDER BY att.check_in_time DESC
    `).all(req.user.id)).map((r) => ({
      ...r,
      certificate_config: r.certificate_id
        ? parseCertificateConfig(r.activity_certificate_config, r.cert_coordinator_name || r.coordinator_name)
        : null
    }));

    const totalHours = records.reduce((sum, r) => sum + (r.verified_hours || 0), 0);

    res.json({
      records,
      totalHours: Number(totalHours.toFixed(1)),
      totalActivities: records.length
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch attendance history: ' + err.message });
  }
});

export default router;
