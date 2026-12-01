import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

const outputPath = path.resolve('UA_Volunteer_System_Master_Presentation_Dossier.pdf');
const doc = new PDFDocument({
  size: 'A4',
  margins: { top: 35, bottom: 35, left: 40, right: 40 },
  bufferPages: true
});

const writeStream = fs.createWriteStream(outputPath);
doc.pipe(writeStream);

// Professional Theme Colors
const NAVY = '#0B2545';
const GOLD = '#D97706';
const DARK = '#1E293B';
const GRAY = '#475569';
const LIGHT_BG = '#F8FAFC';
const BORDER = '#CBD5E1';
const BLUE_ACCENT = '#1D4ED8';
const EMERALD = '#047857';

const logoPath = path.resolve('backend/assets/ua-logo.png');

// Running coordinate
let currentY = 35;

function checkPage(neededSpace = 65) {
  if (currentY + neededSpace > 760) {
    doc.addPage();
    currentY = 40;
  }
}

function renderHeaderBanner() {
  if (fs.existsSync(logoPath)) {
    doc.image(logoPath, 40, currentY, { width: 50, height: 50 });
  }

  doc.fillColor(NAVY).fontSize(16).font('Helvetica-Bold')
     .text('UNIVERSITY OF THE ASSUMPTION', 100, currentY + 2);

  doc.fillColor(GOLD).fontSize(9.5).font('Helvetica-Bold')
     .text('COMMUNITY EXTENSION & VOLUNTEER SERVICES OFFICE (CEVSO)', 100, currentY + 20);

  doc.fillColor(GRAY).fontSize(8).font('Helvetica')
     .text('City of San Fernando, Pampanga • Master Presentation & Technical Defense Dossier', 100, currentY + 33);

  currentY += 56;
  doc.strokeColor(NAVY).lineWidth(1.5).moveTo(40, currentY).lineTo(555, currentY).stroke();
  doc.strokeColor(GOLD).lineWidth(1).moveTo(40, currentY + 2.5).lineTo(555, currentY + 2.5).stroke();
  currentY += 16;
}

function sectionTitle(title, color = NAVY) {
  checkPage(40);
  doc.rect(40, currentY, 515, 20).fill(color);
  doc.fillColor('#FFFFFF').fontSize(10).font('Helvetica-Bold')
     .text(title.toUpperCase(), 48, currentY + 5);
  currentY += 28;
}

function subTitle(title) {
  checkPage(24);
  doc.fillColor(NAVY).fontSize(9).font('Helvetica-Bold')
     .text(title, 40, currentY);
  currentY += 14;
}

function paragraph(text) {
  checkPage(26);
  doc.fillColor(DARK).fontSize(8.5).font('Helvetica')
     .text(text, 40, currentY, { width: 515, align: 'justify', lineGap: 2.2 });
  currentY = doc.y + 6;
}

function bullet(title, desc) {
  checkPage(20);
  doc.circle(47, currentY + 4, 2.5).fill(GOLD);
  doc.fillColor(NAVY).fontSize(8.5).font('Helvetica-Bold')
     .text(title + ': ', 54, currentY, { continued: true });
  doc.fillColor(DARK).font('Helvetica')
     .text(desc, { width: 495, lineGap: 2 });
  currentY = doc.y + 4;
}

function tableRow(label, desc, isAlternate = false) {
  checkPage(22);
  const rowHeight = 20;
  if (isAlternate) {
    doc.rect(40, currentY - 2, 515, rowHeight).fill('#F1F5F9');
  }
  doc.fillColor(NAVY).fontSize(8).font('Helvetica-Bold')
     .text(label, 48, currentY + 2, { width: 140 });
  doc.fillColor(DARK).fontSize(8).font('Helvetica')
     .text(desc, 195, currentY + 2, { width: 350 });
  currentY += rowHeight;
}

function calloutBox(title, bodyText, bgColor = '#F8FAFC', borderColor = BORDER) {
  checkPage(52);
  doc.rect(40, currentY, 515, 46).fillAndStroke(bgColor, borderColor);
  doc.fillColor(NAVY).fontSize(8.5).font('Helvetica-Bold')
     .text(title, 50, currentY + 6);
  doc.fillColor(DARK).fontSize(8).font('Helvetica')
     .text(bodyText, 50, currentY + 19, { width: 495, lineGap: 2 });
  currentY += 54;
}

function codeSnippetBox(title, codeText, height = 50) {
  checkPage(height + 15);
  doc.rect(40, currentY, 515, height).fillAndStroke('#0F172A', '#1E293B');
  doc.fillColor(GOLD).fontSize(8).font('Helvetica-Bold')
     .text(title.toUpperCase(), 50, currentY + 6);
  doc.fillColor('#E2E8F0').fontSize(7.5).font('Courier')
     .text(codeText, 50, currentY + 18, { width: 495, lineGap: 1.5 });
  currentY += height + 8;
}

// =========================================================================
// PART 1: MASTER DEFENSE CHEATSHEET
// =========================================================================
renderHeaderBanner();

sectionTitle('PART I: DEFENSE & PRESENTATION QUICK-REFERENCE CHEATSHEET', GOLD);

calloutBox('30-Second Elevator Pitch (Memorize For Introduction)',
  '"The UA Volunteer System is a secure, institutional desktop and web suite built for the University of the Assumption CEVSO. It bridges students with meaningful outreach projects using intelligent competency matching, replaces vulnerable paper logbooks with AES-256-GCM tamper-evident QR attendance passes, and automatically issues digitally signed, HMAC-SHA-256 verifiable Certificates of Commendation."',
  '#F0FDF4', '#86EFAC');

subTitle('1. System Login Credentials for Live Demonstration');
tableRow('Administrator', 'admin@ua.edu.ph | AdminPassword123! | User Management, System Metrics, Security Center, Audit Logs', false);
tableRow('Outreach Coordinator', 'coordinator@ua.edu.ph | CoordPassword123! | Create Activities, Review Applicants, Live QR Scanner, Evaluations', true);
tableRow('Student (Verified)', 'kian@gmail.com | Student ID: 2024 (or 15-sec instant self-registration on portal)', false);

currentY += 6;

subTitle('2. Recommended 5-Minute Live Demo Flow');
bullet('Step 1 (Landing Portal)', 'Launch UA Volunteer System 1.0.0.exe. Highlight institutional UA seal, CEVSO identity, and zero demo shortcuts.');
bullet('Step 2 (Student Registration)', 'Self-register volunteer with Student ID, course, and skills inventory. Demonstrate instant login session.');
bullet('Step 3 (Intelligent Matching)', 'Browse catalog. Demonstrate the AI-driven "Skills-Based Match %" badge and match breakdown.');
bullet('Step 4 (Coordinator Approval)', 'Sign in as coordinator@ua.edu.ph. Review volunteer application, approve capacity slot, and assign specific duty.');
bullet('Step 5 (Encrypted QR Pass)', 'Switch to student view. Under "My Applications", open "Show Attendance Pass". Highlight live AES-256-GCM pass.');
bullet('Step 6 (Live Attendance Scan)', 'Coordinator opens QR Scanner. Camera or manual entry verifies attendance, sets hours, and blocks duplicate scans.');
bullet('Step 7 (Evaluation & Dual Signatures)', 'Coordinator rates student on 5 rubric criteria, adds coordinator & director digital signatures via canvas, and issues certificate.');
bullet('Step 8 (Certificate Verification)', 'Open certificate with embedded signatures and QR. Verify tamper-proof HMAC hash on the public verification portal.');

currentY += 6;

subTitle('3. The Toughest Defense Questions & Model Answers');

bullet('Q: Why AES-256-GCM instead of AES-CBC or RSA?',
  'AES-256-GCM is an AEAD (Authenticated Encryption with Associated Data) mode. CBC only provides confidentiality and is vulnerable to padding oracle attacks unless paired with HMAC. GCM simultaneously provides confidentiality and authenticity via a 16-byte GHASH authentication tag in hardware-accelerated streaming mode.');

bullet('Q: How does the QR Pass prevent student forgery or screenshots?',
  'The QR code stores an encrypted bundle (12-byte IV : 16-byte Auth Tag : Ciphertext). Modifying any character causes decipher.final() to throw an Integrity Exception on the server. Furthermore, single-use token invalidation switches the token to USED inside an atomic transaction upon the first scan; any secondary scan triggers an instant Duplicate Scan Warning with the original check-in timestamp.');

bullet('Q: How is Student Privacy (Data Privacy Act of 2012) guaranteed?',
  'Field-level encryption is enforced for sensitive PII (student contact telephone numbers). Stored as an encrypted bundle in the database, physical leaks of the SQLite file reveal zero readable telephone numbers.');

bullet('Q: Why SQLite instead of MySQL or PostgreSQL?',
  'For an institutional campus desktop application, SQLite in Write-Ahead Logging (WAL) mode delivers high-throughput concurrent reads and writes with zero server management overhead, zero exposed network ports, and instant portability across machines.');

currentY += 10;

// =========================================================================
// PART 2: FULL TECHNICAL REPORT
// =========================================================================
checkPage(90);
sectionTitle('PART II: COMPREHENSIVE TECHNICAL ARCHITECTURE REPORT', NAVY);

paragraph('The UA Volunteer System is engineered as a resilient multi-tier application designed specifically for University of the Assumption Community Extension and Volunteer Services Office (CEVSO). It provides a high-performance desktop shell, decoupled REST API services, client-side React 19 interface, and hardened cryptographic mechanisms.');

subTitle('1. System Architecture & Tech Stack');
tableRow('Client Application', 'React 19, Tailwind CSS, Vite runtime, Lucide React icons, Canvas Confetti', false);
tableRow('Desktop Container', 'Electron 33+ packaging portable (.exe) and NSIS installers with embedded high-res UA icons', true);
tableRow('Backend Core API', 'Node.js 20+ runtime with Express 5 REST API, async route handling, and strict schema validation', false);
tableRow('Database Engine', 'Native SQLite 3 (node:sqlite DatabaseSync) with Write-Ahead Logging (WAL) and synchronous=NORMAL', true);
tableRow('Cryptographic Core', 'AES-256-GCM (NIST SP 800-38D), SHA-256 HMAC digital certificate sealing, salted bcrypt (factor 10)', false);

currentY += 6;

subTitle('2. Frontend Architecture & Modular Layout');
paragraph('The user interface is structured around a responsive single-page architecture with dynamic client-side role view routing based on AuthContext state:');
bullet('LandingPortal (App.jsx)', 'Serves public visitors with an institutional hero portal, university seal, service highlights, public certificate validation lookup, and an integrated tabbed Sign-In / Register Volunteer form.');
bullet('Student Dashboard & Activity Explorer', 'Displays student service hours, completed events tally, average coordinator rating, dynamic skill-match ranking (rankActivitiesForStudent), and application tracking.');
bullet('Attendance QR Pass Modal', 'Generates and renders high-density QR matrices with dual ID resolution (supporting both activity_id and application_id) with automatic pass refresh.');
bullet('Coordinator Review & Evaluation Suite', 'Applicant screening workbench with capacity checks, task assignment, 5-point performance rubrics, and dual digital signature capture pads.');
bullet('SignaturePad Component', 'HTML5 high-DPI canvas supporting stylus/mouse signature drawing, auto-script cursive generation, signatory name customization, and direct certificate embedding.');

currentY += 6;

subTitle('3. Backend Architecture & REST Endpoints');
bullet('/api/auth', 'Student registration, identifier login (email or student ID), profile retrieval (/me), and profile updates.');
bullet('/api/activities', 'Event creation, publishing, search filtering, and student skill-match computations.');
bullet('/api/applications', 'Volunteer application submission, withdrawal, and atomic approval/rejection with assignment creation.');
bullet('/api/attendance', 'AES-256-GCM attendance pass generation (/qr/:activityId), optical scan validation (/scan), and manual check-in.');
bullet('/api/evaluations', '5-point rubric grading, qualitative feedback, and dual signature capture (coordinator & director).');
bullet('/api/certificates', 'PDF certificate generation via PDFKit with embedded logo, signatures, and public verification lookup (/verify/:certId).');
bullet('/api/admin', 'Institutional metrics, role permissions, and security audit log monitoring.');

currentY += 6;

subTitle('4. Cryptographic Engine & AES-256-GCM Deep Dive');
paragraph('The cryptographic engine (backend/services/cryptoService.js) safeguards student PII and powers tamper-evident physical attendance verification:');
bullet('Master Key Buffer', '256 bits (32 bytes) derived from environment variable AES_MASTER_KEY or cryptographic system entropy.');
bullet('Initialization Vector (IV/Nonce)', '96 bits (12 bytes) uniquely randomized per encryption call using crypto.randomBytes(12). Nonces are never reused.');
bullet('Authentication Tag', '128 bits (16 bytes) GHASH authentication tag verifying that neither the ciphertext nor the nonce has been modified.');

codeSnippetBox('Serialized Cryptographic Bundle Format',
`Format:  [ 12-byte IV (Hex) ] : [ 16-byte Auth Tag (Hex) ] : [ Ciphertext (Hex) ]\nExample: a3f92bc1e09a... (24 chars) : 7c1e94df02... (32 chars) : d841a0e889c... (variable length)\nStorage: Committed directly to SQLite for sensitive fields and encoded into QR Code matrices.`);

bullet('Field-Level PII Encryption', 'Student telephone contact numbers are processed through encryptSensitiveField() prior to SQL INSERT/UPDATE. The serialized bundle is saved to users.contact_number_encrypted and decrypted in memory only for authorized requests.');
bullet('QR Pass Anti-Tamper Verification', 'When scanned by the coordinator, the backend verifies decipher.setAuthTag(authTag). If a single character was forged, decipher.final() throws an Integrity Exception, immediately rejecting attendance.');
bullet('Certificate HMAC Signing', 'Certificates incorporate an HMAC-SHA-256 digital signature computed across student ID, certificate serial, activity code, and service hours signed with the master key.');

currentY += 6;

subTitle('5. Windows Execution & Smart App Control Compliance');
paragraph('To guarantee seamless execution across Windows 11 and prevent Smart App Control or SmartScreen blocks:');
bullet('Authenticode Code Signing', 'Binaries are signed with a dedicated SHA-256 RSA certificate (CN=University of the Assumption).');
bullet('Zone.Identifier Stripping', 'Mark of the Web alternate data streams are cleared via Unblock-File.');
bullet('Automated Launcher (run_app.bat)', 'Ensures certificate trust and direct executable launch on any evaluation or presentation PC.');

currentY += 10;

// =========================================================================
// RUNNING FOOTER ON ALL PAGES
// =========================================================================
const range = doc.bufferedPageRange();
for (let i = range.start; i < range.start + range.count; i++) {
  doc.switchToPage(i);
  doc.strokeColor(BORDER).lineWidth(0.5).moveTo(40, 790).lineTo(555, 790).stroke();
  doc.fillColor(GRAY).fontSize(7.5).font('Helvetica')
     .text('University of the Assumption • CEVSO Volunteer Management System — Master Presentation Dossier', 40, 796);
  doc.text(`Page ${i + 1} of ${range.count}`, 495, 796, { align: 'right' });
}

doc.end();

writeStream.on('finish', () => {
  console.log('Master Presentation Dossier PDF generated at:', outputPath);
});
