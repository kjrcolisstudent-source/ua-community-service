# UA Volunteer System
## University of the Assumption — Community Extension & Volunteer Services Office (CEVSO)

A full-stack, secure, and modern academic volunteer management platform designed for the **University of the Assumption (UA)** in the City of San Fernando, Pampanga. 

The system enables students to register as volunteers, discover service opportunities using a **Skills-Based Matching Algorithm**, apply and receive duty assignments, attend events via **AES-256-GCM encrypted QR code verification**, receive multidimensional **Performance Evaluations**, and generate **Verifiable Certificates of Commendation** with unique serial IDs, public cryptographic verification, and the official University of the Assumption seal.

---

## 1. Technology Stack

- **Backend:** Node.js (v24.20 LTS), Express 5
- **Database:** SQLite (`node:sqlite` DatabaseSync) with WAL mode, foreign keys, constraints, and ACID transactions
- **Frontend:** React 19, Vite, Tailwind CSS v4, Lucide Icons
- **Desktop:** Electron wrapper with custom window title and institutional app icon
- **Cryptography:** Node.js built-in `node:crypto` with hardware-accelerated **AES-256-GCM** (96-bit fresh random nonce per operation, 128-bit Galois authentication tag, 256-bit server key)
- **QR Codes:** `qrcode` library for encrypted payload token rendering and `html5-qrcode` for optical camera scanning with manual fallback
- **Certificates:** `pdfkit` for vector PDF rendering with official university logo, signatures, and embedded verification QR
- **Security & Sessions:** JWT (HMAC-SHA256, 24-hour expiration), bcrypt password hashing (10 salt rounds), AES-256-GCM field-level encryption for sensitive student PII, and security audit logging

---

## 2. Institutional Staff Access

The system initializes with clean master categories, skills, and administrative accounts for University of the Assumption staff:

| Role | Email | Default Password | Description |
| :--- | :--- | :--- | :--- |
| **CEVSO Administrator** | `admin@ua.edu.ph` | `AdminPassword123!` | Manages outreach activities, audits student & staff accounts, monitors security logs, and exports CSV reports. |
| **Outreach Coordinator** | `coordinator@ua.edu.ph` | `CoordPassword123!` | Reviews volunteer applications, scans QR passes, records attendance, and submits volunteer performance evaluations. |

> **Student Volunteers:** Students register their own accounts directly on the portal landing page using their official Student ID, UA email, and declared skillsets.

---

## 3. Core System Architecture & Features

### A. Skills-Based Volunteer Activity Matching Algorithm
- Evaluates declared student skills against activity required competencies (60% weight).
- Evaluates student interest categories against activity outreach focus (40% weight).
- Computes composite matching percentage ($0\% - 100\%$).
- Generates transparent, human-readable rationale (e.g. *"Matches 2 required skills: First Aid & Emergency Response, Communication, and aligns with your interest in Medical Missions"*).
- Ranks activities dynamically for the logged-in volunteer while maintaining full browsing access.

### B. Encrypted QR Code Attendance System
- **Generation:** Each eligible volunteer with an approved assignment receives an opaque, cryptographically random token.
- **Encryption:** The token payload (student ID, activity ID, timestamp, expiration) is encrypted server-side using **AES-256-GCM** with a fresh 12-byte initialization vector (nonce).
- **Scanning:**
  - Real-time optical camera scanner or manual token input.
  - Decrypts ciphertext, verifies the 16-byte Galois authentication tag (instantly rejecting tampered passes).
  - Checks expiration and prevents duplicate check-ins atomically inside SQLite transactions.
  - Records verified hours and updates assignment status.

### C. Standardized Performance Rubric & Rating Suite
Post-activity 5-criteria evaluation rubric scored from 1.0 to 5.0:
1. **Punctuality & Attendance**
2. **Teamwork & Cooperation**
3. **Initiative & Problem Solving**
4. **Task Completion & Quality**
5. **Conduct & Assumptionist Values** (*Virtus, Scientia, Comitas*)
- Computes composite rating.
- Qualitative commendations and growth feedback.
- Satisfactory ratings ($\ge 3.0$) automatically unlock Certificate eligibility.

### D. Verifiable Certificates of Commendation & Public Verification
- Generates dynamic high-resolution vector PDF certificates featuring the official University of the Assumption logo, signatures, service hours, and verification QR code.
- Public Verification Portal (`/api/certificates/verify/:certId`) allows university officials or employers to verify credential authenticity by serial ID or QR scan.

### E. Data Privacy & Cryptography
- Field-level AES-256-GCM encryption for student phone numbers and confidential records.
- Comprehensive security audit log tracking logins, token issuances, scans, approvals, and security alerts.

---

## 4. How to Run the System

### Option 1: One-Click Batch Script (Windows)
Double-click `run_system.bat` in the project root:
```cmd
run_system.bat
```

### Option 2: Command Line
From the project directory:
```bash
# Start backend server (serves API and built React frontend on port 5000)
node backend/server.js
```
Open your browser to: **`http://localhost:5000`**

### Development Mode (Optional)
```bash
# Terminal 1: Backend
node backend/server.js

# Terminal 2: Vite Dev Server with hot reload
cd frontend && npm run dev
```
