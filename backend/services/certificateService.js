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

/**
 * Fetches a certificate record enriched with student, activity, and coordinator details.
 */
function getCertificateDetailsById(certificateId) {
  return db.prepare(`
    SELECT c.*, 
           u.full_name as student_name, u.student_id as student_code, u.course_section,
           act.name as activity_name, act.category_name, act.date as activity_date, act.location,
           coord.full_name as coordinator_name
    FROM certificates c
    JOIN users u ON c.student_id = u.id
    JOIN activities act ON c.activity_id = act.id
    LEFT JOIN users coord ON c.issued_by_coordinator_id = coord.id
    WHERE c.certificate_id = ?
  `).get(certificateId);
}

/**
 * Checks eligibility and generates a new Certificate record if not already created.
 */
export async function issueCertificateForVolunteer(studentId, activityId, coordinatorId) {
  // 1. Check if certificate already exists
  const existing = db.prepare(`
    SELECT certificate_id FROM certificates WHERE student_id = ? AND activity_id = ?
  `).get(studentId, activityId);

  if (existing) {
    return getCertificateDetailsById(existing.certificate_id);
  }

  // 2. Check if student has verified attendance
  const attendance = db.prepare(`
    SELECT * FROM attendance WHERE student_id = ? AND activity_id = ?
  `).get(studentId, activityId);

  if (!attendance) {
    throw new Error('Eligibility Incomplete: Volunteer has no verified attendance record for this activity.');
  }

  // 3. Check if student has an evaluation
  const evaluation = db.prepare(`
    SELECT * FROM evaluations WHERE student_id = ? AND activity_id = ?
  `).get(studentId, activityId);

  // Note: For university guidelines, an evaluation must have an overall rating >= 3.0
  if (!evaluation) {
    throw new Error('Eligibility Incomplete: Activity coordinator has not yet submitted the performance evaluation.');
  }

  if (evaluation.overall_rating < 3.0) {
    throw new Error(`Certificate Ineligible: Volunteer received an evaluation rating of ${evaluation.overall_rating}/5.0 (Minimum 3.0 required).`);
  }

  // 4. Activity details
  const activity = db.prepare(`SELECT * FROM activities WHERE id = ?`).get(activityId);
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

  // 6. Insert certificate record (persisting signatures from evaluation)
  db.prepare(`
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
    evaluation.coordinator_signature || null,
    evaluation.director_signature || null,
    evaluation.coordinator_name_override || null,
    evaluation.director_name_override || null,
    certHash
  );

  return getCertificateDetailsById(certificateId);
}

/**
 * Builds the PDF binary stream for the Certificate of Completion
 */
export async function generateCertificatePDF(certificateId, res) {
  const cert = getCertificateDetailsById(certificateId);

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

  doc.fontSize(10)
     .font('Helvetica')
     .fillColor('#F59E0B')
     .text('COMMUNITY EXTENSION AND VOLUNTEER SERVICES OFFICE (CEVSO)', 70, 68, { align: 'center', width: width - 140 });

  doc.fontSize(8)
     .fillColor('#E2E8F0')
     .text('City of San Fernando, Pampanga, Philippines | "Virtus, Scientia, Comitas"', 70, 82, { align: 'center', width: width - 140 });

  // Certificate Title
  doc.moveDown(3);
  doc.fillColor('#0B2545')
     .fontSize(26)
     .font('Helvetica-Bold')
     .text('CERTIFICATE OF COMMENDATION', 30, 130, { align: 'center', width: width - 60 });

  doc.fontSize(11)
     .font('Helvetica-Oblique')
     .fillColor('#64748B')
     .text('This is proudly awarded to', 30, 165, { align: 'center', width: width - 60 });

  // Recipient Name
  doc.fontSize(24)
     .font('Helvetica-Bold')
     .fillColor('#1E3A8A')
     .text(cert.student_name.toUpperCase(), 30, 190, { align: 'center', width: width - 60 });

  // Student Details underline
  doc.fontSize(10)
     .font('Helvetica')
     .fillColor('#475569')
     .text(`Student ID: ${cert.student_code || 'N/A'}  •  Course & Section: ${cert.course_section || 'N/A'}`, 30, 222, { align: 'center', width: width - 60 });

  // Certificate Body Statement
  const bodyText = `in grateful recognition and appreciation of invaluable service, exemplary dedication, and commendable performance rendered as a student volunteer in the community outreach activity:`;

  doc.fontSize(11)
     .font('Helvetica')
     .fillColor('#334155')
     .text(bodyText, 100, 248, { align: 'center', width: width - 200, lineGap: 3 });

  // Activity Highlight
  doc.fontSize(16)
     .font('Helvetica-Bold')
     .fillColor('#0B2545')
     .text(`"${cert.activity_name}"`, 60, 290, { align: 'center', width: width - 120 });

  doc.fontSize(10)
     .font('Helvetica-Bold')
     .fillColor('#D97706')
     .text(`[ ${cert.category_name.toUpperCase()} ]`, 60, 312, { align: 'center', width: width - 120 });

  doc.fontSize(10)
     .font('Helvetica')
     .fillColor('#475569')
     .text(`Conducted on ${cert.activity_date} at ${cert.location} with ${cert.hours_rendered} Verified Service Hours rendered.`, 60, 330, { align: 'center', width: width - 120 });

  // Footer section: QR Code on left, Signatures on right
  const qrX = 70;
  const qrY = 375;
  doc.image(qrBuffer, qrX, qrY, { width: 90, height: 90 });

  doc.fontSize(7)
     .font('Helvetica-Bold')
     .fillColor('#0B2545')
     .text('OFFICIAL VERIFICATION QR', qrX - 10, qrY + 95, { align: 'center', width: 110 });

  doc.fontSize(7)
     .font('Helvetica')
     .fillColor('#64748B')
     .text(`ID: ${cert.certificate_id}`, qrX - 10, qrY + 107, { align: 'center', width: 110 });

  // Signatures
  const sigY = 415;

  // Render Coordinator Signature image if present
  if (cert.coordinator_signature && cert.coordinator_signature.startsWith('data:image/')) {
    try {
      const base64Data = cert.coordinator_signature.replace(/^data:image\/\w+;base64,/, '');
      const sigBuffer = Buffer.from(base64Data, 'base64');
      doc.image(sigBuffer, 280, sigY - 45, { width: 140, height: 42, fit: [140, 42], align: 'center' });
    } catch (sigErr) {
      console.warn('Could not render coordinator signature image:', sigErr.message);
    }
  }

  // Coordinator Signature line
  doc.moveTo(250, sigY).lineTo(450, sigY).lineWidth(1).strokeColor('#94A3B8').stroke();
  doc.fontSize(11)
     .font('Helvetica-Bold')
     .fillColor('#0B2545')
     .text(cert.coordinator_name_override || cert.coordinator_name || 'Prof. Maria Teresa Guinto', 250, sigY + 5, { align: 'center', width: 200 });
  doc.fontSize(9)
     .font('Helvetica')
     .fillColor('#64748B')
     .text('Activity Lead / Volunteer Coordinator', 250, sigY + 20, { align: 'center', width: 200 });

  // Render Director Signature image if present
  if (cert.director_signature && cert.director_signature.startsWith('data:image/')) {
    try {
      const base64Data = cert.director_signature.replace(/^data:image\/\w+;base64,/, '');
      const sigBuffer = Buffer.from(base64Data, 'base64');
      doc.image(sigBuffer, 590, sigY - 45, { width: 140, height: 42, fit: [140, 42], align: 'center' });
    } catch (sigErr) {
      console.warn('Could not render director signature image:', sigErr.message);
    }
  }

  // University Director line
  doc.moveTo(560, sigY).lineTo(760, sigY).lineWidth(1).strokeColor('#94A3B8').stroke();
  doc.fontSize(11)
     .font('Helvetica-Bold')
     .fillColor('#0B2545')
     .text(cert.director_name_override || 'Dr. Carmen S. Mercado', 560, sigY + 5, { align: 'center', width: 200 });
  doc.fontSize(9)
     .font('Helvetica')
     .fillColor('#64748B')
     .text('Director, Community Extension (CEVSO)', 560, sigY + 20, { align: 'center', width: 200 });

  // Footer Issue & Security Notice
  doc.fontSize(7)
     .font('Helvetica')
     .fillColor('#94A3B8')
     .text(`Issued: ${cert.issue_date}  |  Verification Hash: ${cert.verification_hash.substring(0, 32)}...  |  Status: ${cert.status.toUpperCase()}`, 30, height - 38, { align: 'center', width: width - 60 });

  doc.end();
}
