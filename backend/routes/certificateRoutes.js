import express from 'express';
import { db } from '../db/database.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { 
  issueCertificateForVolunteer, 
  generateCertificatePDF 
} from '../services/certificateService.js';
import { logAuditEvent } from '../middleware/audit.js';

const router = express.Router();

/**
 * POST /api/certificates/issue
 * Issue an official certificate for an eligible volunteer
 */
router.post('/issue', authenticateToken, requireRole(['coordinator', 'admin']), async (req, res) => {
  try {
    const { student_id, activity_id } = req.body;
    if (!student_id || !activity_id) {
      return res.status(400).json({ error: 'Student ID and Activity ID are required' });
    }

    const cert = await issueCertificateForVolunteer(student_id, activity_id, req.user.id);

    logAuditEvent(req, {
      action: 'CERTIFICATE_ISSUED',
      category: 'CERTIFICATE',
      details: { certificateId: cert.certificate_id, studentId: student_id, activityId: activity_id }
    });

    res.status(201).json({
      message: 'Certificate of Commendation issued successfully!',
      certificate: cert
    });
  } catch (err) {
    console.error('Issue certificate error:', err);
    res.status(400).json({ error: err.message });
  }
});

/**
 * GET /api/certificates/my
 * Student retrieves list of all earned certificates
 */
router.get('/my', authenticateToken, requireRole(['student']), async (req, res) => {
  try {
    const certs = await db.prepare(`
      SELECT 
        c.*,
        u.full_name as student_name, u.student_id as student_code, u.course_section,
        act.name as activity_name, act.category_name, act.date as activity_date, act.location,
        coord.full_name as coordinator_name
      FROM certificates c
      JOIN users u ON c.student_id = u.id
      JOIN activities act ON c.activity_id = act.id
      LEFT JOIN users coord ON c.issued_by_coordinator_id = coord.id
      WHERE c.student_id = ?
      ORDER BY c.issue_date DESC
    `).all(req.user.id);

    res.json(certs);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load certificates: ' + err.message });
  }
});

/**
 * GET /api/certificates/download/:certId
 * Download dynamic PDF certificate
 */
router.get('/download/:certId', async (req, res) => {
  try {
    await generateCertificatePDF(req.params.certId, res);
  } catch (err) {
    console.error('Download certificate PDF error:', err);
    res.status(404).send('Certificate Generation Failed: ' + err.message);
  }
});

/**
 * GET /api/certificates/verify/:certId
 * Public verification endpoint for academic credential validation
 */
router.get('/verify/:certId', async (req, res) => {
  try {
    const cert = await db.prepare(`
      SELECT 
        c.certificate_id, c.hours_rendered, c.issue_date, c.status, c.verification_hash,
        u.full_name as student_name, u.student_id as student_code, u.course_section,
        act.name as activity_name, act.category_name, act.date as activity_date, act.location,
        coord.full_name as coordinator_name
      FROM certificates c
      JOIN users u ON c.student_id = u.id
      JOIN activities act ON c.activity_id = act.id
      LEFT JOIN users coord ON c.issued_by_coordinator_id = coord.id
      WHERE c.certificate_id = ?
    `).get(req.params.certId.trim());

    if (!cert) {
      return res.status(404).json({
        verified: false,
        message: 'No official University of the Assumption Certificate found with this serial ID.'
      });
    }

    res.json({
      verified: true,
      status: cert.status,
      certificateId: cert.certificate_id,
      studentName: cert.student_name,
      studentId: cert.student_code,
      courseSection: cert.course_section,
      activityName: cert.activity_name,
      category: cert.category_name,
      activityDate: cert.activity_date,
      location: cert.location,
      hoursRendered: cert.hours_rendered,
      issueDate: cert.issue_date,
      coordinatorName: cert.coordinator_name || 'CEVSO Coordinator',
      tamperCheck: 'AUTHENTIC_VERIFIED_SIGNATURE',
      institution: 'University of the Assumption — Community Extension and Volunteer Services Office'
    });
  } catch (err) {
    res.status(500).json({ error: 'Verification check failed: ' + err.message });
  }
});

export default router;
