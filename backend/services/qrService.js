import QRCode from 'qrcode';
import { db } from '../db/database.js';
import { 
  generateRandomToken, 
  generateEncryptedQRPayload, 
  verifyAndDecryptQRPayload 
} from './cryptoService.js';

/**
 * Generates an active, secure QR Code for an approved student assignment.
 * Replaces or rotates any previous active token for this student/activity pairing.
 */
export async function generateStudentAttendanceQR(studentId, activityId) {
  // 1. Verify student has an Approved application or assignment for this activity
  // Handles either activityId (activities.id) or applicationId (applications.id) defensively
  let application = db.prepare(`
    SELECT a.*, act.id as real_activity_id, act.name as activity_name, act.date, act.status as activity_status
    FROM applications a
    JOIN activities act ON a.activity_id = act.id
    WHERE a.student_id = ? AND a.activity_id = ? AND a.status = 'Approved'
  `).get(studentId, activityId);

  // Fallback: If activityId was mistakenly passed as application.id
  if (!application) {
    application = db.prepare(`
      SELECT a.*, act.id as real_activity_id, act.name as activity_name, act.date, act.status as activity_status
      FROM applications a
      JOIN activities act ON a.activity_id = act.id
      WHERE a.student_id = ? AND a.id = ? AND a.status = 'Approved'
    `).get(studentId, activityId);
  }

  if (!application) {
    throw new Error('QR Generation Denied: You do not have an approved application for this activity.');
  }

  const actualActivityId = application.real_activity_id || application.activity_id;

  // 2. Invalidate any existing active tokens for this pairing
  db.prepare(`
    UPDATE qr_tokens 
    SET status = 'REVOKED' 
    WHERE student_id = ? AND activity_id = ? AND status = 'ACTIVE'
  `).run(studentId, actualActivityId);

  // 3. Create fresh random token ID (opaque 48-char hex string)
  const tokenId = `UA-TKN-${generateRandomToken(16).toUpperCase()}`;
  
  // Set expiration: default 24 hours from now
  const expiresAt = Date.now() + (24 * 60 * 60 * 1000);

  // 4. Encrypt payload with AES-256-GCM
  const { encryptedPayload, ivHex, authTagHex } = generateEncryptedQRPayload({
    tokenId,
    studentId,
    activityId: actualActivityId,
    expiresAt
  });

  // 5. Store in database
  db.prepare(`
    INSERT INTO qr_tokens (
      token_id, student_id, activity_id, encrypted_payload, 
      iv_hex, auth_tag_hex, status, expires_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE', ?)
  `).run(tokenId, studentId, actualActivityId, encryptedPayload, ivHex, authTagHex, expiresAt);

  // 6. Generate QR Code image as base64 Data URL
  // Payload encoded inside the QR code is the encrypted payload bundle
  // (or a standard JSON containing { token: tokenId, payload: encryptedPayload })
  const qrDataString = JSON.stringify({
    system: 'UA-VCS',
    token: tokenId,
    encrypted: encryptedPayload
  });

  const qrDataUrl = await QRCode.toDataURL(qrDataString, {
    errorCorrectionLevel: 'H',
    margin: 2,
    width: 320,
    color: {
      dark: '#0B2545', // Assumption Blue
      light: '#FFFFFF'
    }
  });

  return {
    tokenId,
    qrDataUrl,
    rawPayload: qrDataString,
    expiresAt: new Date(expiresAt).toISOString(),
    activityName: application.activity_name
  };
}

/**
 * Validates and processes a scanned QR code by an authorized coordinator
 */
export function processCoordinatorQRScan(coordinatorId, scanInput) {
  let tokenId = null;
  let encryptedBundle = null;

  // 1. Parse scan input (can be JSON string or raw token string)
  try {
    if (typeof scanInput === 'string' && scanInput.trim().startsWith('{')) {
      const parsed = JSON.parse(scanInput);
      tokenId = parsed.token;
      encryptedBundle = parsed.encrypted;
    } else if (typeof scanInput === 'object') {
      tokenId = scanInput.token;
      encryptedBundle = scanInput.encrypted;
    } else {
      tokenId = scanInput.trim();
    }
  } catch (err) {
    throw new Error('Invalid QR Code Format: Scanned code does not conform to UA QR standard');
  }

  if (!tokenId) {
    throw new Error('Invalid QR Data: Missing token identifier');
  }

  // 2. Fetch token from database
  const tokenRecord = db.prepare(`
    SELECT * FROM qr_tokens WHERE token_id = ?
  `).get(tokenId);

  if (!tokenRecord) {
    throw new Error('Unrecognized Token: No matching registration token found on server');
  }

  // 3. Cryptographic Verification & Decryption of AES-256-GCM payload
  let decryptedData;
  try {
    const payloadToDecrypt = encryptedBundle || tokenRecord.encrypted_payload;
    decryptedData = verifyAndDecryptQRPayload(payloadToDecrypt);
  } catch (cryptoErr) {
    throw new Error(`Cryptographic Tamper Check Failed: ${cryptoErr.message}`);
  }

  // 4. Token status and expiration check
  if (tokenRecord.status === 'EXPIRED' || Date.now() > tokenRecord.expires_at) {
    db.prepare(`UPDATE qr_tokens SET status = 'EXPIRED' WHERE id = ?`).run(tokenRecord.id);
    throw new Error('QR Token Expired: This pass has passed its validity window');
  }

  if (tokenRecord.status === 'REVOKED') {
    throw new Error('QR Token Revoked: A new QR code was generated or this pass was cancelled');
  }

  if (tokenRecord.status === 'USED') {
    // Check if already checked in
    const existingAtt = db.prepare(`
      SELECT a.*, u.full_name, act.name as activity_name 
      FROM attendance a
      JOIN users u ON a.student_id = u.id
      JOIN activities act ON a.activity_id = act.id
      WHERE a.student_id = ? AND a.activity_id = ?
    `).get(tokenRecord.student_id, tokenRecord.activity_id);

    return {
      success: false,
      isDuplicate: true,
      message: 'Duplicate Scan Warning: Volunteer attendance has already been verified and recorded.',
      attendance: existingAtt
    };
  }

  // 5. Check if volunteer has an approved application
  const student = db.prepare(`
    SELECT id, student_id, full_name, email, course_section, account_status
    FROM users WHERE id = ?
  `).get(tokenRecord.student_id);

  if (!student) {
    throw new Error('Volunteer Account Not Found');
  }

  if (student.account_status !== 'active') {
    throw new Error(`Volunteer Account Inactive: Account is ${student.account_status}`);
  }

  const activity = db.prepare(`
    SELECT * FROM activities WHERE id = ?
  `).get(tokenRecord.activity_id);

  if (!activity) {
    throw new Error('Activity Not Found');
  }

  // Fetch student assigned task if available
  const assignment = db.prepare(`
    SELECT * FROM assignments WHERE student_id = ? AND activity_id = ?
  `).get(tokenRecord.student_id, tokenRecord.activity_id);

  // Check if attendance already recorded
  const existingAttendance = db.prepare(`
    SELECT * FROM attendance WHERE student_id = ? AND activity_id = ?
  `).get(tokenRecord.student_id, tokenRecord.activity_id);

  if (existingAttendance) {
    db.prepare(`UPDATE qr_tokens SET status = 'USED' WHERE id = ?`).run(tokenRecord.id);
    return {
      success: false,
      isDuplicate: true,
      message: 'Duplicate Scan: Attendance already recorded at ' + existingAttendance.check_in_time,
      attendance: existingAttendance,
      student,
      activity
    };
  }

  // 6. Record attendance atomically
  const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

  db.exec('BEGIN TRANSACTION;');
  try {
    // Mark token as USED
    db.prepare(`
      UPDATE qr_tokens SET status = 'USED' WHERE id = ?
    `).run(tokenRecord.id);

    // Insert attendance record
    const insertResult = db.prepare(`
      INSERT INTO attendance (
        student_id, activity_id, qr_token_id, check_in_time,
        verified_hours, verified_by_coordinator_id, verification_method, status
      ) VALUES (?, ?, ?, ?, ?, ?, 'QR_SCAN', 'Present')
    `).run(
      tokenRecord.student_id,
      tokenRecord.activity_id,
      tokenRecord.token_id,
      nowStr,
      activity.service_hours,
      coordinatorId
    );

    // Update assignment status if present
    if (assignment) {
      db.prepare(`
        UPDATE assignments SET status = 'Confirmed' WHERE id = ?
      `).run(assignment.id);
    }

    db.exec('COMMIT;');

    return {
      success: true,
      isDuplicate: false,
      message: 'Attendance Verified Successfully!',
      verifiedData: {
        studentName: student.full_name,
        studentId: student.student_id,
        courseSection: student.course_section,
        activityName: activity.name,
        location: activity.location,
        checkInTime: nowStr,
        verifiedHours: activity.service_hours,
        assignedTask: assignment ? assignment.task_description : 'General Community Volunteer',
        tokenId: tokenRecord.token_id,
        verificationMethod: 'AES-256-GCM Secure QR Scan'
      }
    };
  } catch (txErr) {
    db.exec('ROLLBACK;');
    throw txErr;
  }
}
