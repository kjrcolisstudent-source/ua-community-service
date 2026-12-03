import jwt from 'jsonwebtoken';
import { CONFIG } from '../config.js';
import { db } from '../db/database.js';

/**
 * Authentication Middleware: Validates JWT token from Bearer header
 */
export async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Authentication Required: Access token missing' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, CONFIG.JWT_SECRET);
  } catch (err) {
    return res.status(403).json({ error: 'Session Invalid or Expired: Please log in again' });
  }

  try {
    const user = await db.prepare(`
      SELECT id, student_id, full_name, email, role, course_section, account_status
      FROM users WHERE id = ?
    `).get(decoded.id);

    if (!user) {
      return res.status(401).json({ error: 'User account does not exist' });
    }

    if (user.account_status !== 'active') {
      return res.status(403).json({ error: `Account suspended or inactive: Contact administrator (${user.account_status})` });
    }

    req.user = user;
    next();
  } catch (dbErr) {
    return res.status(500).json({ error: 'Authentication lookup failed: ' + dbErr.message });
  }
}

/**
 * Optional Authentication Middleware (sets req.user if token present, but doesn't block)
 */
export async function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, CONFIG.JWT_SECRET);
    if (decoded && decoded.id) {
      const user = await db.prepare(`
        SELECT id, student_id, full_name, email, role, course_section, skills, interests, account_status
        FROM users WHERE id = ?
      `).get(decoded.id);
      req.user = user || null;
    } else {
      req.user = null;
    }
  } catch {
    req.user = null;
  }
  next();
}

/**
 * Role-Based Access Control Middleware
 */
export function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: `Access Denied: Requires one of [${allowedRoles.join(', ')}] permissions. Your role is '${req.user.role}'.` 
      });
    }

    next();
  };
}
