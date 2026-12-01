import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

const outputPath = path.resolve('UA_Volunteer_System_Technical_Report.pdf');
const doc = new PDFDocument({
  size: 'A4',
  margins: { top: 40, bottom: 40, left: 45, right: 45 },
  bufferPages: true
});

const writeStream = fs.createWriteStream(outputPath);
doc.pipe(writeStream);

// Color Palette
const NAVY = '#0B2545';
const GOLD = '#D97706';
const DARK = '#1E293B';
const GRAY = '#475569';
const LIGHT_BG = '#F8FAFC';
const BORDER = '#E2E8F0';
const CODE_BG = '#0F172A';

const logoPath = path.resolve('backend/assets/ua-logo.png');

// --- Header Function ---
function renderHeader() {
  if (fs.existsSync(logoPath)) {
    doc.image(logoPath, 45, 36, { width: 50, height: 50 });
  }

  doc.fillColor(NAVY).fontSize(17).font('Helvetica-Bold')
     .text('UNIVERSITY OF THE ASSUMPTION', 105, 38);

  doc.fillColor(GOLD).fontSize(9.5).font('Helvetica-Bold')
     .text('COMMUNITY EXTENSION & VOLUNTEER SERVICES OFFICE (CEVSO)', 105, 57);

  doc.fillColor(GRAY).fontSize(8).font('Helvetica')
     .text('City of San Fernando, Pampanga • Comprehensive Full-Stack Architecture & Cryptographic Report', 105, 71);

  doc.strokeColor(NAVY).lineWidth(1.5).moveTo(45, 93).lineTo(550, 93).stroke();
  doc.strokeColor(GOLD).lineWidth(1).moveTo(45, 96).lineTo(550, 96).stroke();
}

renderHeader();

let currentY = 112;

function checkPage(neededSpace = 70) {
  if (currentY + neededSpace > 750) {
    doc.addPage();
    currentY = 45;
  }
}

function sectionTitle(title) {
  checkPage(40);
  doc.rect(45, currentY, 505, 22).fill(NAVY);
  doc.fillColor('#FFFFFF').fontSize(10.5).font('Helvetica-Bold')
     .text(title.toUpperCase(), 55, currentY + 6);
  currentY += 30;
}

function subTitle(title) {
  checkPage(25);
  doc.fillColor(NAVY).fontSize(9.5).font('Helvetica-Bold')
     .text(title, 45, currentY);
  currentY += 15;
}

function paragraph(text) {
  checkPage(30);
  doc.fillColor(DARK).fontSize(8.5).font('Helvetica')
     .text(text, 45, currentY, { width: 505, align: 'justify', lineGap: 2.5 });
  currentY = doc.y + 7;
}

function bullet(title, desc) {
  checkPage(22);
  doc.circle(52, currentY + 4, 2.5).fill(GOLD);
  doc.fillColor(NAVY).fontSize(8.5).font('Helvetica-Bold')
     .text(title + ': ', 60, currentY, { continued: true });
  doc.fillColor(DARK).font('Helvetica')
     .text(desc, { width: 485, lineGap: 2 });
  currentY = doc.y + 5;
}

function codeBox(title, codeText, height = 55) {
  checkPage(height + 15);
  doc.rect(45, currentY, 505, height).fillAndStroke(LIGHT_BG, BORDER);
  doc.fillColor(NAVY).fontSize(8).font('Helvetica-Bold')
     .text(title.toUpperCase(), 55, currentY + 6);
  doc.fillColor(DARK).fontSize(7.5).font('Courier')
     .text(codeText, 55, currentY + 18, { width: 485, lineGap: 1.5 });
  currentY += height + 8;
}

// =========================================================================
// SECTION 1: EXECUTIVE OVERVIEW
// =========================================================================
sectionTitle('1. Executive Overview & System Architecture');
paragraph('The UA Volunteer System is a production-grade campus volunteer management solution developed for the University of the Assumption Community Extension and Volunteer Services Office (CEVSO). Packaged as an integrated Windows desktop suite via Electron and powered by a dual React 19 / Express 5 architecture with zero-configuration embedded SQLite (WAL mode), it automates the full community service lifecycle—from volunteer registration and intelligent matching to live encrypted attendance and verifiable PDF certificate issuance.');

subTitle('Technology Stack Summary');
bullet('Frontend Application', 'React 19, Tailwind CSS, Vite runtime, Lucide React icons, and HTML5 QR camera decoder.');
bullet('Backend Core', 'Node.js 20+ runtime with Express 5 REST API, async middleware, and strict schema validation.');
bullet('Desktop Container', 'Electron 33+ packaging portable (.exe) and NSIS installers with embedded high-res UA icons.');
bullet('Persistence Layer', 'Native SQLite 3 (node:sqlite DatabaseSync) in Write-Ahead Logging (WAL) concurrency mode.');
bullet('Cryptographic Engine', 'AES-256-GCM AEAD encryption, HMAC-SHA-256 certificate sealing, and bcrypt password hashing.');

currentY += 4;

// =========================================================================
// SECTION 2: FRONTEND ARCHITECTURE
// =========================================================================
sectionTitle('2. Frontend Architecture & Client Implementation');
paragraph('The client application is built with React 19 and styled with Tailwind CSS, engineered for high responsiveness, role separation, and clean UX without demo shortcuts. It communicates with the backend via a centralized API client module (frontend/src/api/client.js) using JWT bearer authentication.');

subTitle('A. Component Hierarchy & Navigation Layout');
bullet('LandingPortal (App.jsx)', 'Serves unauthenticated visitors with an institutional hero portal, university seal, service highlights, public certificate validation lookup, and an integrated tabbed Sign-In / Register Volunteer form.');
bullet('Navbar & Sidebar (components/)', 'Persistent navigation displaying authenticated user credentials, active role badge (Admin, Coordinator, Student), responsive mobile drawer toggles, and instant secure sign-out.');
bullet('Role-Based View Router', 'Dynamically mounts role-tailored dashboards and pages based on AuthContext state (isStudent, isCoordinator, isAdmin), preventing unauthorized route exposure on the client side.');

subTitle('B. Student Volunteer Interface');
bullet('Student Dashboard (StudentDashboard.jsx)', 'Surfaces verified service hours, completed events count, average coordinator ratings, and direct access to next approved attendance passes.');
bullet('Activity Explorer (ActivityExplorer.jsx)', 'Search and filter catalog with an automated Skills Matching recommendation toggle that computes student match scores in real time.');
bullet('My Applications & Duties (MyApplications.jsx)', 'Tracks application submission status (Pending, Approved, Rejected), reveals custom duties assigned by coordinators, and launches the live attendance pass modal.');
bullet('Attendance QR Pass (AttendanceQRModal.jsx)', 'Renders an encrypted attendance QR matrix containing AES-256-GCM credentials, complete with live auto-refresh and activity details.');
bullet('Certificates & Performance', 'Allows students to view historical performance appraisals and view or download verifiable certificates of volunteer service.');

subTitle('C. Coordinator & Administrative Interfaces');
bullet('Activity Management (ActivityManagement.jsx)', 'Full CRUD workbench for CEVSO staff to schedule, configure required competencies, set volunteer quotas, and publish outreach events.');
bullet('Application Review Suite (ApplicationReviewPage.jsx)', 'Provides coordinators with an applicant evaluation pane to inspect applicant statements, compare skill match percentages, approve/reject slots, and assign specific on-site duties.');
bullet('Live Optical Scanner (QRScannerPage.jsx)', 'Integrated HTML5 camera scanner with fallback manual encrypted-bundle input for instant validation and attendance check-in/check-out.');
bullet('User Management & Security Center', 'Admin consoles for modifying institutional roles, toggling account statuses, reviewing audit logs, and tracking system security posture.');

currentY += 4;

// =========================================================================
// SECTION 3: BACKEND ARCHITECTURE
// =========================================================================
sectionTitle('3. Backend Architecture & API Specifications');
paragraph('The backend is structured around an Express 5 REST API utilizing native Node.js ES modules. All business logic is strictly decoupled across modular route controllers, security middlewares, and specialized service engines.');

subTitle('A. Routing Modules & Endpoints');
bullet('/api/auth (authRoutes.js)', 'Handles student self-registration, credential login via Email or Student ID, session validation (/me), and profile updates.');
bullet('/api/activities (activityRoutes.js)', 'Manages activity catalog queries with optional authentication, full-text searching, category filtering, and student skill-match ranking.');
bullet('/api/applications (applicationRoutes.js)', 'Handles volunteer applications, withdrawal, coordinator review workflows, slot capacity tracking, and atomic assignment creation.');
bullet('/api/attendance (attendanceRoutes.js)', 'Generates encrypted student QR tokens (/qr/:activityId), handles live coordinator scanning (/scan), and manual fallback verification.');
bullet('/api/certificates (certificateRoutes.js)', 'Produces tamper-evident digital certificates with PDFKit rendering, HMAC-SHA-256 signing, and public serial verification (/verify/:serial).');
bullet('/api/admin (adminRoutes.js)', 'Provides aggregated metrics, user account status controls, role assignments, and system-wide CSV/JSON data export.');

subTitle('B. Database Architecture & Schema (SQLite WAL Mode)');
paragraph('The system utilizes Node.js 20+ built-in node:sqlite DatabaseSync with Write-Ahead Logging (WAL) and synchronous = NORMAL, maximizing read/write concurrency. It operates locally during development and in %APPDATA%/ua-volunteer-system in production.');
bullet('users Table', 'Stores student ID, full name, institutional email, bcrypt password hash, role, course/section, skills JSON, interests JSON, account status, and AES-256-GCM encrypted contact number.');
bullet('activities Table', 'Maintains event metadata, category relations, coordinator assignments, required competencies, volunteer quota limits, and current assignment tallies.');
bullet('applications & assignments', 'Tracks student volunteer applications through review states (Pending, Approved, Rejected) and binds confirmed applicants to explicit task descriptions.');
bullet('qr_tokens & attendance', 'Maintains lifecycle records of encrypted attendance tokens (ACTIVE, REVOKED, USED, EXPIRED) alongside verified time-in timestamps, service hours, and coordinator signatures.');
bullet('audit_logs Table', 'Immutable append-only audit trail logging security actions, IP addresses, user agents, action categories, and timestamps for regulatory compliance.');

currentY += 4;

// =========================================================================
// SECTION 4: CRYPTOGRAPHY & SECURITY
// =========================================================================
sectionTitle('4. Cryptographic Engine & AES-256-GCM Deep Dive');
paragraph('The core security layer (backend/services/cryptoService.js) protects student Personally Identifiable Information (PII) at rest and powers tamper-evident physical attendance verification.');

subTitle('A. AES-256-GCM Implementation & Parameters');
bullet('Algorithm Standard', 'aes-256-gcm (NIST SP 800-38D compliant Authenticated Encryption with Associated Data).');
bullet('Master Key Buffer', '256-bit symmetric key derived from environment variable AES_MASTER_KEY or system entropy.');
bullet('Cryptographic Nonce (IV)', '96-bit (12-byte) unique IV generated per encryption using crypto.randomBytes(12). Nonces are never reused.');
bullet('Authentication Tag', '128-bit (16-byte) GHASH tag generated by the cipher to detect any modification or tampering.');

codeBox('Serialized Cryptographic Bundle Format',
`Format: [ 12-byte IV (Hex) ] : [ 16-byte Auth Tag (Hex) ] : [ Ciphertext (Hex) ]\nExample: a3f92bc1e09a... (24 chars) : 7c1e94df02... (32 chars) : d841a0e889c... (variable length)\nStorage: Saved directly into SQLite for sensitive PII and encoded inside QR Code matrices.`);

subTitle('B. Field-Level PII Encryption');
paragraph('Student telephone contact numbers are processed through encryptSensitiveField() prior to SQL INSERT/UPDATE. The serialized bundle (iv:tag:ciphertext) is saved to users.contact_number_encrypted. During authorized read requests, decryptSensitiveField() verifies the 16-byte authentication tag before returning the decrypted string. Any physical database extraction yields zero readable phone numbers.');

subTitle('C. Dynamic QR Pass Lifecycle & Anti-Tamper Verification');
bullet('1. Token Payload Assembly', 'Constructs JSON payload with unique tokenId, studentId, activityId, issuedAt, expiresAt (24h window), and random cryptographic salt.');
bullet('2. GCM Encryption & Encoding', 'The payload is encrypted via AES-256-GCM, generating a serialized bundle embedded into a high-density QR code matrix.');
bullet('3. Dual ID Resolution', 'The generator seamlessly resolves both activity_id and application_id, ensuring newly published and approved activities generate passes without ID collision.');
bullet('4. Scan Decryption & Auth Tag Check', 'When scanned by the coordinator, the backend verifies decipher.setAuthTag(authTag). If a single character was forged, decipher.final() throws an Integrity Exception, rejecting the pass.');
bullet('5. State Invalidation & Duplicate Prevention', 'Upon successful scan, the token is permanently flagged as USED, and an attendance row is committed inside an atomic SQLite transaction.');

subTitle('D. Certificate Tamper-Proofing (HMAC-SHA-256)');
paragraph('Certificates generated via certificateService.js incorporate an HMAC-SHA-256 digital signature computed across the certificate serial, student ID, activity code, service hours, and issue date, signed with the institutional master key. External parties can verify validity on the public portal.');

currentY += 10;

// =========================================================================
// FOOTER ON ALL PAGES
// =========================================================================
const range = doc.bufferedPageRange();
for (let i = range.start; i < range.start + range.count; i++) {
  doc.switchToPage(i);
  doc.strokeColor(BORDER).lineWidth(0.5).moveTo(45, 785).lineTo(550, 785).stroke();
  doc.fillColor(GRAY).fontSize(7.5).font('Helvetica')
     .text('University of the Assumption • CEVSO Volunteer Management System — Technical Specification', 45, 792);
  doc.text(`Page ${i + 1} of ${range.count}`, 490, 792, { align: 'right' });
}

doc.end();

writeStream.on('finish', () => {
  console.log('Technical Report PDF generated successfully at:', outputPath);
});
