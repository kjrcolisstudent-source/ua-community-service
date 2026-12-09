import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db } from '../db/database.js';
import { generateCertificateHash, generateRandomToken } from './cryptoService.js';
import { CONFIG } from '../config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_CERTIFICATE_CONFIG = {
  office_name: 'COMMUNITY EXTENSION AND VOLUNTEER SERVICES OFFICE (CEVSO)',
  title: 'CERTIFICATE OF COMMENDATION',
  subtitle: 'This is proudly awarded to',
  body_text:
    'in grateful recognition and appreciation of invaluable service, exemplary dedication, and commendable performance rendered as a student volunteer in the community outreach activity:',
  coordinator_name: '',
  coordinator_title: 'Activity Coordinator',
  coordinator_signature: '',
  director_name: 'NORBERT JOSEPH S. GARCIA, RSW',
  director_title: 'Head, Outreach / Charism (CEVSO)',
  director_signature: ''
};

export function parseCertificateConfig(rawConfig, fallbackCoordinatorName = '') {
  let parsed = {};
  if (rawConfig) {
    try {
      parsed = typeof rawConfig === 'string' ? JSON.parse(rawConfig) : rawConfig;
    } catch {
      parsed = {};
    }
  }
  return {
    office_name: String(parsed.office_name || '').trim() || DEFAULT_CERTIFICATE_CONFIG.office_name,
    title: String(parsed.title || '').trim() || DEFAULT_CERTIFICATE_CONFIG.title,
    subtitle: String(parsed.subtitle || '').trim() || DEFAULT_CERTIFICATE_CONFIG.subtitle,
    body_text: String(parsed.body_text || '').trim() || DEFAULT_CERTIFICATE_CONFIG.body_text,
    coordinator_name:
      String(parsed.coordinator_name || '').trim() ||
      String(fallbackCoordinatorName || '').trim() ||
      'CEVSO Coordinator',
    coordinator_title: String(parsed.coordinator_title || '').trim() || DEFAULT_CERTIFICATE_CONFIG.coordinator_title,
    coordinator_signature:
      typeof parsed.coordinator_signature === 'string' && parsed.coordinator_signature.startsWith('data:image/')
        ? parsed.coordinator_signature
        : '',
    director_name: String(parsed.director_name || '').trim() || DEFAULT_CERTIFICATE_CONFIG.director_name,
    director_title: String(parsed.director_title || '').trim() || DEFAULT_CERTIFICATE_CONFIG.director_title,
    director_signature:
      typeof parsed.director_signature === 'string' && parsed.director_signature.startsWith('data:image/')
        ? parsed.director_signature
        : ''
  };
}

function decodeSignatureDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:image\/(?:png|jpeg|jpg);base64,(.+)$/s);
  if (!match) return null;
  try {
    return Buffer.from(match[1], 'base64');
  } catch {
    return null;
  }
}

/**
 * Fetches a certificate record enriched with student, activity, and coordinator details.
 */
async function getCertificateDetailsById(certificateId) {
  const row = await db.prepare(`
    SELECT c.*, 
           u.full_name as student_name, u.student_id as student_code, u.course_section,
           act.name as activity_name, act.category_name, act.date as activity_date, act.location,
           act.certificate_config as activity_certificate_config,
           act.coordinator_name as activity_coordinator_name,
           coord.full_name as coordinator_name
    FROM certificates c
    JOIN users u ON c.student_id = u.id
    JOIN activities act ON c.activity_id = act.id
    LEFT JOIN users coord ON c.issued_by_coordinator_id = coord.id
    WHERE c.certificate_id = ?
  `).get(certificateId);

  if (!row) return null;

  row.certificate_config = parseCertificateConfig(
    row.activity_certificate_config,
    row.coordinator_name || row.activity_coordinator_name
  );
  return row;
}

/**
 * Checks eligibility and generates a new Certificate record if not already created.
 */
export async function issueCertificateForVolunteer(studentId, activityId, coordinatorId) {
  // 1. Check if certificate already exists
  const existing = await db.prepare(`
    SELECT certificate_id FROM certificates WHERE student_id = ? AND activity_id = ?
  `).get(studentId, activityId);

  if (existing) {
    return await getCertificateDetailsById(existing.certificate_id);
  }

  // 2. Check if student has verified attendance
  const attendance = await db.prepare(`
    SELECT * FROM attendance WHERE student_id = ? AND activity_id = ?
  `).get(studentId, activityId);

  if (!attendance) {
    throw new Error('Eligibility Incomplete: Volunteer has no verified attendance record for this activity.');
  }

  // 3. Require student to submit their Outreach Evaluation form before certificate issuance
  const outreachEval = await db.prepare(`
    SELECT id FROM outreach_evaluations WHERE activity_id = ? AND evaluator_id = ?
  `).get(activityId, studentId);

  if (!outreachEval) {
    throw new Error('Eligibility Incomplete: Student has not yet submitted their Outreach Evaluation form for this activity.');
  }

  // Optional legacy evaluation lookup (signatures preserved if present)
  const evaluation = await db.prepare(`
    SELECT * FROM evaluations WHERE student_id = ? AND activity_id = ?
  `).get(studentId, activityId);

  // 4. Activity details
  const activity = await db.prepare(`SELECT * FROM activities WHERE id = ?`).get(activityId);
  const nowStr = new Date().toISOString().split('T')[0];

  // 5. Generate unique Certificate ID (e.g. UA-VCS-2026-X8F92)
  const serialSuffix = generateRandomToken(4).toUpperCase();
  const certificateId = `UA-CERT-${new Date().getFullYear()}-${serialSuffix}`;

  const certHash = generateCertificateHash({
    certificateId,
    studentId,
    activityId,
    hours: attendance.verified_hours,
    issueDate: nowStr
  });

  // 6. Insert certificate record
  await db.prepare(`
    INSERT INTO certificates (
      certificate_id, student_id, activity_id, hours_rendered,
      issue_date, issued_by_coordinator_id,
      coordinator_signature, director_signature,
      coordinator_name_override, director_name_override,
      verification_hash, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Valid')
  `).run(
    certificateId,
    studentId,
    activityId,
    attendance.verified_hours,
    nowStr,
    coordinatorId || activity.coordinator_id || 1,
    evaluation?.coordinator_signature || null,
    evaluation?.director_signature || null,
    evaluation?.coordinator_name_override || null,
    evaluation?.director_name_override || null,
    certHash
  );

  return await getCertificateDetailsById(certificateId);
}

/**
 * Builds the PDF binary stream for the Certificate of Completion
 */
export async function generateCertificatePDF(certificateId, res) {
  const cert = await getCertificateDetailsById(certificateId);

  if (!cert) {
    throw new Error('Certificate Not Found');
  }

  // Generate QR code for verification
  // Verification URL can be hit in the web app: /verify-certificate/:certId
  const verificationPayload = JSON.stringify({
    system: 'UA-VERIFY',
    certId: cert.certificate_id,
    hash: cert.verification_hash.substring(0, 16),
    issuedTo: cert.student_name,
    hours: cert.hours_rendered
  });

  const qrBuffer = await QRCode.toBuffer(verificationPayload, {
    margin: 1,
    width: 140,
    color: {
      dark: '#0B2545',
      light: '#FFFFFF'
    }
  });

  // Create landscape PDF document (A4 Landscape: 841.89 x 595.28 pt)
  const doc = new PDFDocument({
    layout: 'landscape',
    size: 'A4',
    margins: { top: 30, bottom: 30, left: 30, right: 30 }
  });

  // Set HTTP headers for PDF download
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="Certificate-${cert.certificate_id}.pdf"`);

  doc.pipe(res);

  const width = doc.page.width;
  const height = doc.page.height;

  // Background certificate border
  doc.rect(20, 20, width - 40, height - 40)
     .lineWidth(3)
     .strokeColor('#0B2545')
     .stroke();

  doc.rect(26, 26, width - 52, height - 52)
     .lineWidth(1)
     .strokeColor('#F59E0B')
     .stroke();

  // University Header Banner
  doc.rect(28, 28, width - 56, 75)
     .fillColor('#0B2545')
     .fill();

  // University Official Logo
  const logoPath = path.join(__dirname, '../assets/ua-logo.png');
  if (fs.existsSync(logoPath)) {
    try {
      doc.image(logoPath, 48, 33, { width: 64, height: 64 });
    } catch (e) {
      console.warn('Could not embed logo in PDF:', e.message);
    }
  }

  doc.fillColor('#FFFFFF')
     .fontSize(22)
     .font('Helvetica-Bold')
     .text('UNIVERSITY OF THE ASSUMPTION', 70, 42, { align: 'center', width: width - 140 });

  const cfg = cert.certificate_config || parseCertificateConfig(cert.activity_certificate_config, cert.coordinator_name);

  doc.fontSize(10)
     .font('Helvetica')
     .fillColor('#F59E0B')
     .text(cfg.office_name.toUpperCase(), 70, 68, { align: 'center', width: width - 140 });

  doc.fontSize(8)
     .fillColor('#E2E8F0')
     .text('City of San Fernando, Pampanga, Philippines | "Virtus, Scientia, Comitas"', 70, 82, { align: 'center', width: width - 140 });

  // Certificate Title
  doc.moveDown(3);
  doc.fillColor('#0B2545')
     .fontSize(25)
     .font('Helvetica-Bold')
     .text(cfg.title.toUpperCase(), 30, 128, { align: 'center', width: width - 60 });

  doc.fontSize(11)
     .font('Helvetica-Oblique')
     .fillColor('#64748B')
     .text(cfg.subtitle, 30, 163, { align: 'center', width: width - 60 });

  // Recipient Name
  doc.fontSize(24)
     .font('Helvetica-Bold')
     .fillColor('#1E3A8A')
     .text(cert.student_name.toUpperCase(), 30, 188, { align: 'center', width: width - 60 });

  // Student Details underline
  doc.fontSize(10)
     .font('Helvetica')
     .fillColor('#475569')
     .text(`Student ID: ${cert.student_code || 'N/A'}  •  Course & Section: ${cert.course_section || 'N/A'}`, 30, 220, { align: 'center', width: width - 60 });

  // Certificate Body Statement
  const bodyText = cfg.body_text;

  doc.fontSize(11)
     .font('Helvetica')
     .fillColor('#334155')
     .text(bodyText, 95, 244, { align: 'center', width: width - 190, lineGap: 3 });

  // Activity Highlight
  doc.fontSize(16)
     .font('Helvetica-Bold')
     .fillColor('#0B2545')
     .text(`"${cert.activity_name}"`, 60, 294, { align: 'center', width: width - 120 });

  doc.fontSize(10)
     .font('Helvetica-Bold')
     .fillColor('#D97706')
     .text(`[ ${cert.category_name.toUpperCase()} ]`, 60, 316, { align: 'center', width: width - 120 });

  doc.fontSize(10)
     .font('Helvetica')
     .fillColor('#475569')
     .text(`Conducted on ${cert.activity_date} at ${cert.location} with ${cert.hours_rendered} Verified Service Hours rendered.`, 60, 334, { align: 'center', width: width - 120 });

  // Signatories & Centered Verification QR Code
  const qrSize = 86;
  const qrX = (width - qrSize) / 2;
  const qrY = 390;

  const drawSignatory = (boxX, boxW, sigDataUrl, nameText, titleText) => {
    const sigBuf = decodeSignatureDataUrl(sigDataUrl);
    if (sigBuf) {
      try {
        doc.image(sigBuf, boxX + (boxW - 130) / 2, 396, { fit: [130, 42], align: 'center', valign: 'bottom' });
      } catch {
        // Ignore invalid image buffer
      }
    }
    doc.moveTo(boxX + 15, 444).lineTo(boxX + boxW - 15, 444).lineWidth(0.8).strokeColor('#0B2545').stroke();
    doc.fontSize(9.5).font('Helvetica-Bold').fillColor('#0B2545').text(nameText.toUpperCase(), boxX, 450, {
      width: boxW,
      align: 'center'
    });
    doc.fontSize(8).font('Helvetica').fillColor('#475569').text(titleText, boxX, 464, {
      width: boxW,
      align: 'center'
    });
  };

  drawSignatory(
    60,
    220,
    cfg.coordinator_signature || cert.coordinator_signature,
    cfg.coordinator_name || cert.coordinator_name_override || cert.coordinator_name || 'CEVSO Coordinator',
    cfg.coordinator_title
  );

  doc.image(qrBuffer, qrX, qrY, { width: qrSize, height: qrSize });

  doc.fontSize(7)
     .font('Helvetica-Bold')
     .fillColor('#0B2545')
     .text('OFFICIAL VERIFICATION QR', 30, qrY + 90, { align: 'center', width: width - 60 });

  doc.fontSize(7)
     .font('Helvetica')
     .fillColor('#64748B')
     .text(`ID: ${cert.certificate_id}`, 30, qrY + 101, { align: 'center', width: width - 60 });

  drawSignatory(
    width - 280,
    220,
    cfg.director_signature || cert.director_signature,
    cfg.director_name || cert.director_name_override || DEFAULT_CERTIFICATE_CONFIG.director_name,
    cfg.director_title
  );

  // Footer Issue & Security Notice
  doc.fontSize(7)
     .font('Helvetica')
     .fillColor('#94A3B8')
     .text(`Issued: ${cert.issue_date}  |  Verification Hash: ${cert.verification_hash.substring(0, 32)}...  |  Status: ${cert.status.toUpperCase()}`, 30, height - 38, { align: 'center', width: width - 60 });

  doc.end();
}
