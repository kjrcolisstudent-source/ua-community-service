import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

const outputPath = path.resolve('UA_Volunteer_System_Presentation_Cheatsheet.pdf');
const doc = new PDFDocument({
  size: 'A4',
  margins: { top: 32, bottom: 32, left: 35, right: 35 },
  bufferPages: true
});

const writeStream = fs.createWriteStream(outputPath);
doc.pipe(writeStream);

// Theme Colors
const NAVY = '#0B2545';
const GOLD = '#D97706';
const DARK = '#1E293B';
const GRAY = '#475569';
const LIGHT_BG = '#F8FAFC';
const BORDER = '#CBD5E1';
const GREEN = '#15803D';
const RED = '#B91C1C';
const BLUE_BG = '#EFF6FF';

const logoPath = path.resolve('backend/assets/ua-logo.png');

// --- Header ---
if (fs.existsSync(logoPath)) {
  doc.image(logoPath, 35, 28, { width: 44, height: 44 });
}

doc.fillColor(NAVY).fontSize(16).font('Helvetica-Bold')
   .text('UNIVERSITY OF THE ASSUMPTION', 88, 30);

doc.fillColor(GOLD).fontSize(9.5).font('Helvetica-Bold')
   .text('CEVSO VOLUNTEER MANAGEMENT SYSTEM • DEFENSE & PRESENTATION CHEATSHEET', 88, 48);

doc.fillColor(GRAY).fontSize(7.5).font('Helvetica')
   .text('Quick Reference Guide for Oral Defense, Live Demo, System Architecture, and Security Questions', 88, 60);

doc.strokeColor(NAVY).lineWidth(1.5).moveTo(35, 78).lineTo(560, 78).stroke();
doc.strokeColor(GOLD).lineWidth(1).moveTo(35, 81).lineTo(560, 81).stroke();

let currentY = 93;

function checkPage(neededSpace = 65) {
  if (currentY + neededSpace > 765) {
    doc.addPage();
    currentY = 35;
  }
}

function cardHeader(title, color = NAVY) {
  checkPage(35);
  doc.rect(35, currentY, 525, 18).fill(color);
  doc.fillColor('#FFFFFF').fontSize(9).font('Helvetica-Bold')
     .text(title.toUpperCase(), 43, currentY + 4.5);
  currentY += 23;
}

function rowItem(label, val, indent = 45) {
  checkPage(16);
  doc.fillColor(NAVY).fontSize(8).font('Helvetica-Bold')
     .text(label + ': ', indent, currentY, { continued: true });
  doc.fillColor(DARK).font('Helvetica')
     .text(val, { width: 550 - indent, lineGap: 1.5 });
  currentY = doc.y + 3;
}

function boxedTip(title, text, bgColor = BLUE_BG, borderColor = '#93C5FD') {
  checkPage(48);
  doc.rect(35, currentY, 525, 42).fillAndStroke(bgColor, borderColor);
  doc.fillColor(NAVY).fontSize(8).font('Helvetica-Bold')
     .text(title, 43, currentY + 5);
  doc.fillColor(DARK).fontSize(7.5).font('Helvetica')
     .text(text, 43, currentY + 17, { width: 505, lineGap: 1.5 });
  currentY += 48;
}

// ==========================================
// 1. 30-SECOND ELEVATOR PITCH
// ==========================================
cardHeader('1. 30-Second Elevator Pitch (Memorize This!)', NAVY);
boxedTip('Official Project Pitch', 
  '"The UA Volunteer System is a secure, institutional desktop and web platform engineered for the University of the Assumption CEVSO. It bridges students with meaningful outreach projects across Pampanga using intelligent skills matching, replaces vulnerable paper logbooks with AES-256-GCM tamper-evident QR attendance passes, and automatically issues HMAC-SHA-256 digitally verifiable volunteer certificates."', 
  '#F0FDF4', '#86EFAC');

// ==========================================
// 2. LIVE DEMONSTRATION SCRIPT (STEP-BY-STEP)
// ==========================================
cardHeader('2. Recommended 5-Minute Live Demo Flow', NAVY);

rowItem('Step 1 (Landing Portal)', 'Show landing page with official UA Seal, institutional mission, and lack of mock/demo buttons.');
rowItem('Step 2 (Student Registration)', 'Register a student volunteer (e.g., student ID, course, skills). Show instant login using Student ID or institutional email.');
rowItem('Step 3 (Intelligent Matching)', 'Browse catalog. Point out the "Skills-Based Match" badge and percentage (e.g. 85% match based on skills + interests). Apply for an event.');
rowItem('Step 4 (Coordinator Review)', 'Log in as Coordinator (coordinator@ua.edu.ph). Open Applications Review, inspect match score, approve student, and assign a specific task.');
rowItem('Step 5 (Encrypted QR Pass)', 'Switch to Student. Open "My Applications" -> click "Show Attendance Pass". Highlight the dynamic AES-256-GCM encrypted QR code.');
rowItem('Step 6 (Live Scanning)', 'Switch to Coordinator -> QR Scanner. Scan or paste the QR payload. Show instant verification, verified service hours, and duplicate scan rejection.');
rowItem('Step 7 (Certificates)', 'Complete evaluation, issue certificate, and show the public serial verification lookup.');

currentY += 4;

// ==========================================
// 3. CREDENTIAL CHEAT SHEET FOR DEMO
// ==========================================
cardHeader('3. System Login Accounts (For Live Demo)', NAVY);
rowItem('Administrator', 'Email: admin@ua.edu.ph  |  Password: AdminPassword123!  |  Role: admin (Full system governance, user status, logs)');
rowItem('Coordinator', 'Email: coordinator@ua.edu.ph  |  Password: CoordPassword123!  |  Role: coordinator (Activity creation, approvals, scanner)');
rowItem('Student (Existing)', 'Email: kian@gmail.com  |  Password: (Student password registered)  |  Role: student');
rowItem('Student (New Demo)', 'Self-register directly in 15 seconds from the portal tab using any valid email/student ID.');

currentY += 4;

// ==========================================
// 4. TECHNICAL ARCHITECTURE & STACK BREAKDOWN
// ==========================================
cardHeader('4. Technical Architecture At A Glance', NAVY);
rowItem('Frontend Layer', 'React 19 + Tailwind CSS + Lucide Icons + Vite runtime. Zero legacy dependencies. Dynamic client-side role view routing.');
rowItem('Backend Layer', 'Node.js 20+ with Express 5 REST API. Async route architecture with modular auth, application, attendance, and audit controllers.');
rowItem('Database Engine', 'Embedded SQLite 3 via Node native node:sqlite DatabaseSync with Write-Ahead Logging (WAL) for high concurrency and zero-setup deployment.');
rowItem('Desktop Shell', 'Electron 33+ packaging portable and setup executables with high-res UA icon, tray handling, and background API coordination.');

currentY += 4;

// ==========================================
// 5. THE TOUGHEST DEFENSE QUESTIONS & ANSWERS
// ==========================================
cardHeader('5. Defense Q&A: Master Answers to Panelist Questions', GOLD);

rowItem('Q: Why did you choose AES-256-GCM over AES-CBC or RSA?', 
  'A: AES-256-GCM is an AEAD (Authenticated Encryption with Associated Data) mode. Unlike CBC, which only encrypts data and requires a separate HMAC to prevent padding oracle attacks, GCM simultaneously guarantees confidentiality (secrecy) AND authenticity (integrity) via its 16-byte GHASH tag in hardware-accelerated streaming mode.');

rowItem('Q: How does the QR Code prevent student attendance fraud / tampering?', 
  'A: The QR code does not contain plain IDs. It contains an encrypted bundle (12-byte IV : 16-byte Auth Tag : Ciphertext). If a student tries to alter their student ID or activity ID in the QR code, the GCM authentication tag check fails on the server and decipher.final() throws an Integrity Exception, immediately rejecting attendance. Tokens also expire after 24h and are permanently marked USED upon scan.');

rowItem('Q: What happens if a student shares a screenshot of their QR code to a friend?', 
  'A: The system implements Single-Use Token Invalidation. The exact second the coordinator scans the QR pass, an atomic database transaction marks the token status as USED and commits attendance. Any secondary scan by another device triggers a "Duplicate Attendance Warning" with the original check-in timestamp.');

rowItem('Q: How is Student Privacy (Data Privacy Act of 2012) handled?', 
  'A: Field-Level Encryption is enforced for sensitive PII (student contact telephone numbers). They are never stored in plaintext in the database. Even if someone steals the physical .db file, the contact numbers are encrypted AES-256-GCM bundles that can only be decrypted in memory with the master key.');

rowItem('Q: Why SQLite instead of MySQL or PostgreSQL?', 
  'A: For an institutional campus desktop/local application, SQLite with WAL (Write-Ahead Logging) mode provides server-grade read/write concurrency with zero external database configuration, zero port exposure, and instant portable deployment across campus machines.');

rowItem('Q: How are certificates verified by external employers or schools?', 
  'A: Each certificate embeds an HMAC-SHA-256 digital signature computed across student ID, certificate serial, activity code, and service hours signed by the university key. Anyone can enter the serial on the public verification portal to confirm authenticity against the database.');

currentY += 4;

// ==========================================
// 6. CRYPTO FORMULA QUICK MEMORY BOX
// ==========================================
cardHeader('6. Cryptographic Parameters Cheat Box', NAVY);
boxedTip('AES-256-GCM Spec (backend/config.js & cryptoService.js)',
  '• Master Key: 256 bits (32 bytes) derived from environment or secure hardware entropy.\n• Nonce / IV: 96 bits (12 bytes) uniquely randomized per encryption call using crypto.randomBytes(12).\n• Authentication Tag: 128 bits (16 bytes) GHASH verification tag.\n• Serialized Bundle Format: [ 12-byte IV Hex ] : [ 16-byte Auth Tag Hex ] : [ Ciphertext Hex ]\n• Passwords: Salted bcrypt hash with work factor 10. Sessions: Stateless JWT with 24-hour expiration.',
  LIGHT_BG, BORDER);

// ==========================================
// FOOTER
// ==========================================
const range = doc.bufferedPageRange();
for (let i = range.start; i < range.start + range.count; i++) {
  doc.switchToPage(i);
  doc.strokeColor(BORDER).lineWidth(0.5).moveTo(35, 792).lineTo(560, 792).stroke();
  doc.fillColor(GRAY).fontSize(7.5).font('Helvetica')
     .text('University of the Assumption • CEVSO Volunteer Management System — Presentation & Defense Cheatsheet', 35, 798);
  doc.text(`Page ${i + 1} of ${range.count}`, 495, 798, { align: 'right' });
}

doc.end();

writeStream.on('finish', () => {
  console.log('Cheatsheet PDF generated at:', outputPath);
});
