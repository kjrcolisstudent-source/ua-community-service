import { db } from '../db/database.js';

/**
 * Logs security and operational actions into the audit_logs table
 */
export async function logAuditEvent(req, { action, category, details, severity = 'INFO', userId = null, userEmail = null, userRole = null }) {
  try {
    const actorId = userId || (req && req.user ? req.user.id : null);
    const actorEmail = userEmail || (req && req.user ? req.user.email : 'system/anonymous');
    const actorRole = userRole || (req && req.user ? req.user.role : 'public');
    const ipAddress = req ? (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '127.0.0.1') : '127.0.0.1';

    const detailsStr = typeof details === 'object' ? JSON.stringify(details) : String(details || '');

    await db.prepare(`
      INSERT INTO audit_logs (user_id, user_email, user_role, action, category, details, ip_address, severity)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(actorId, actorEmail, actorRole, action, category, detailsStr, ipAddress, severity);
  } catch (err) {
    console.error('Audit log failure:', err.message);
  }
}
