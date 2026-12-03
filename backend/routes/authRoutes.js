import express from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../db/database.js';
import { CONFIG } from '../config.js';
import { 
  encryptSensitiveField, 
  decryptSensitiveField 
} from '../services/cryptoService.js';
import { verifyGoogleIdToken } from '../services/googleAuthService.js';
import { authenticateToken } from '../middleware/auth.js';
import { logAuditEvent } from '../middleware/audit.js';

const router = express.Router();

function buildUserProfile(user) {
  const decryptedContact = user.contact_number_encrypted
    ? decryptSensitiveField(user.contact_number_encrypted)
    : '';

  return {
    id: user.id,
    student_id: user.student_id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    course_section: user.course_section,
    contact_number: decryptedContact,
    skills: JSON.parse(user.skills || '[]'),
    interests: JSON.parse(user.interests || '[]'),
    account_status: user.account_status,
    created_at: user.created_at
  };
}

/**
 * Register a new Student Volunteer
 */
router.post('/register', async (req, res) => {
  try {
    const { 
      student_id, 
      full_name, 
      email, 
      password, 
      course_section, 
      contact_number, 
      skills = [], 
      interests = [] 
    } = req.body;

    // 1. Validation
    if (!student_id || !full_name || !email || !password || !course_section) {
      return res.status(400).json({ error: 'Missing required registration fields' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    // Check unique student_id and email
    const existingStudent = await db.prepare(`
      SELECT id, student_id, email FROM users WHERE student_id = ? OR email = ?
    `).get(student_id.trim(), email.trim().toLowerCase());

    if (existingStudent) {
      if (existingStudent.student_id === student_id.trim()) {
        return res.status(400).json({ error: 'Student ID is already registered' });
      }
      return res.status(400).json({ error: 'Email address is already in use' });
    }

    // 2. Hash password with bcrypt
    const password_hash = await bcrypt.hash(password, 10);

    // 3. Encrypt sensitive contact number with AES-256-GCM
    const contact_number_encrypted = contact_number 
      ? encryptSensitiveField(contact_number.trim()) 
      : null;

    const skillsJson = JSON.stringify(Array.isArray(skills) ? skills : []);
    const interestsJson = JSON.stringify(Array.isArray(interests) ? interests : []);

    // 4. Insert student
    const result = await db.prepare(`
      INSERT INTO users (
        student_id, full_name, email, password_hash, role,
        course_section, contact_number_encrypted, skills, interests, account_status
      ) VALUES (?, ?, ?, ?, 'student', ?, ?, ?, ?, 'active')
    `).run(
      student_id.trim(),
      full_name.trim(),
      email.trim().toLowerCase(),
      password_hash,
      course_section.trim(),
      contact_number_encrypted,
      skillsJson,
      interestsJson
    );

    const newUserId = Number(result.lastInsertRowid);

    // 5. Audit log
    await logAuditEvent(req, {
      action: 'USER_REGISTRATION',
      category: 'AUTH',
      details: { student_id, email, full_name, role: 'student' },
      userId: newUserId,
      userEmail: email,
      userRole: 'student'
    });

    // 6. Generate JWT
    const token = jwt.sign(
      { id: newUserId, email, role: 'student' },
      CONFIG.JWT_SECRET,
      { expiresIn: CONFIG.JWT_EXPIRES_IN }
    );

    const userProfile = {
      id: newUserId,
      student_id: student_id.trim(),
      full_name: full_name.trim(),
      email: email.trim().toLowerCase(),
      role: 'student',
      course_section: course_section.trim(),
      contact_number: contact_number || '',
      skills: Array.isArray(skills) ? skills : [],
      interests: Array.isArray(interests) ? interests : [],
      account_status: 'active'
    };

    res.status(201).json({
      message: 'Student volunteer account registered successfully!',
      token,
      user: userProfile
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Server error during registration: ' + err.message });
  }
});

/**
 * Login endpoint
 */
router.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({ error: 'Please provide email or student ID, and password' });
    }

    const cleanIdent = identifier.trim();

    // Query user by email OR student_id
    const user = await db.prepare(`
      SELECT * FROM users 
      WHERE email = ? OR student_id = ?
    `).get(cleanIdent.toLowerCase(), cleanIdent);

    if (!user) {
      logAuditEvent(req, {
        action: 'FAILED_LOGIN_UNKNOWN_USER',
        category: 'SECURITY',
        details: { identifier: cleanIdent },
        severity: 'WARNING'
      });
      return res.status(401).json({ error: 'Invalid email, student ID, or password' });
    }

    if (user.role === 'student') {
      return res.status(403).json({
        error: `Students must sign in using their @${CONFIG.GOOGLE_ALLOWED_DOMAIN} Google account.`
      });
    }

    // Check account status
    if (user.account_status !== 'active') {
      logAuditEvent(req, {
        action: 'LOGIN_BLOCKED_INACTIVE',
        category: 'SECURITY',
        details: { userId: user.id, status: user.account_status },
        severity: 'WARNING'
      });
      return res.status(403).json({ 
        error: `Your account is currently ${user.account_status}. Please contact the Assumption CEVSO administrator.` 
      });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      logAuditEvent(req, {
        action: 'FAILED_LOGIN_PASSWORD_MISMATCH',
        category: 'SECURITY',
        details: { userId: user.id, email: user.email },
        severity: 'WARNING',
        userId: user.id,
        userEmail: user.email,
        userRole: user.role
      });
      return res.status(401).json({ error: 'Invalid email, student ID, or password' });
    }

    // Success login
    logAuditEvent(req, {
      action: 'USER_LOGIN_SUCCESS',
      category: 'AUTH',
      details: { role: user.role },
      userId: user.id,
      userEmail: user.email,
      userRole: user.role
    });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      CONFIG.JWT_SECRET,
      { expiresIn: CONFIG.JWT_EXPIRES_IN }
    );

    res.json({
      message: 'Login successful',
      token,
      user: buildUserProfile(user)
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login: ' + err.message });
  }
});

/**
 * GET /api/auth/google-config
 * Public Google OAuth client configuration for the frontend
 */
router.get('/google-config', (req, res) => {
  res.json({
    clientId: CONFIG.GOOGLE_CLIENT_ID || '',
    allowedDomain: CONFIG.GOOGLE_ALLOWED_DOMAIN || 'ua.edu.ph'
  });
});

/**
 * POST /api/auth/google
 * Student Sign-In via Google Cloud OAuth (@ua.edu.ph only)
 */
router.post('/google', async (req, res) => {
  try {
    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({ error: 'Missing Google credential token' });
    }

    const payload = await verifyGoogleIdToken(credential);
    const email = payload.email.trim().toLowerCase();
    const allowedDomain = (CONFIG.GOOGLE_ALLOWED_DOMAIN || 'ua.edu.ph').toLowerCase();

    if (!email.endsWith(`@${allowedDomain}`)) {
      logAuditEvent(req, {
        action: 'GOOGLE_LOGIN_DOMAIN_REJECTED',
        category: 'SECURITY',
        details: { email, allowedDomain },
        userEmail: email,
        severity: 'WARNING'
      });
      return res.status(403).json({
        error: `Only official @${allowedDomain} Google accounts are allowed for student login.`
      });
    }

    let user = await db.prepare(`SELECT * FROM users WHERE email = ?`).get(email);

    if (user) {
      if (user.role !== 'student') {
        return res.status(403).json({
          error: 'Staff accounts (Coordinator / Admin) must sign in using Staff Email & Password.'
        });
      }

      if (user.account_status !== 'active') {
        await logAuditEvent(req, {
          action: 'LOGIN_BLOCKED_INACTIVE',
          category: 'SECURITY',
          details: { userId: user.id, status: user.account_status },
          severity: 'WARNING'
        });
        return res.status(403).json({
          error: `Your account is currently ${user.account_status}. Please contact the Assumption CEVSO administrator.`
        });
      }
    } else {
      // Auto-provision student volunteer account on first Google sign-in
      const fullName = (payload.name || email.split('@')[0]).trim();
      const randomSecret = crypto.randomBytes(32).toString('hex');
      const passwordHash = await bcrypt.hash(randomSecret, 10);

      const insertRes = await db.prepare(`
        INSERT INTO users (
          student_id, full_name, email, password_hash, role,
          course_section, contact_number_encrypted, skills, interests, account_status
        ) VALUES (NULL, ?, ?, ?, 'student', '', NULL, '[]', '[]', 'active')
      `).run(fullName, email, passwordHash);

      const newUserId = Number(insertRes.lastInsertRowid);
      user = await db.prepare(`SELECT * FROM users WHERE id = ?`).get(newUserId);

      await logAuditEvent(req, {
        action: 'USER_GOOGLE_REGISTRATION',
        category: 'AUTH',
        details: { email, full_name: fullName, role: 'student' },
        userId: newUserId,
        userEmail: email,
        userRole: 'student'
      });
    }

    await logAuditEvent(req, {
      action: 'USER_GOOGLE_LOGIN_SUCCESS',
      category: 'AUTH',
      details: { role: user.role },
      userId: user.id,
      userEmail: user.email,
      userRole: user.role
    });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      CONFIG.JWT_SECRET,
      { expiresIn: CONFIG.JWT_EXPIRES_IN }
    );

    res.json({
      message: 'Google sign-in successful',
      token,
      user: buildUserProfile(user)
    });
  } catch (err) {
    console.error('Google auth error:', err);
    res.status(401).json({ error: err.message || 'Google authentication failed' });
  }
});

/**
 * Get current authenticated profile
 */
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(buildUserProfile(user));
  } catch (err) {
    res.status(500).json({ error: 'Failed to load profile: ' + err.message });
  }
});

/**
 * Update Profile
 */
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { student_id, full_name, course_section, contact_number, skills, interests } = req.body;

    const updates = [];
    const params = [];

    if (student_id !== undefined && student_id !== null && String(student_id).trim() !== '') {
      const cleanStudentId = String(student_id).trim();
      const duplicate = await db.prepare(`SELECT id FROM users WHERE student_id = ? AND id != ?`).get(cleanStudentId, req.user.id);
      if (duplicate) {
        return res.status(400).json({ error: 'Student ID is already assigned to another account' });
      }
      updates.push('student_id = ?');
      params.push(cleanStudentId);
    }

    if (full_name) {
      updates.push('full_name = ?');
      params.push(full_name.trim());
    }

    if (course_section !== undefined) {
      updates.push('course_section = ?');
      params.push(course_section.trim());
    }

    if (contact_number !== undefined) {
      updates.push('contact_number_encrypted = ?');
      params.push(encryptSensitiveField(contact_number.trim()));
    }

    if (skills !== undefined) {
      updates.push('skills = ?');
      params.push(JSON.stringify(Array.isArray(skills) ? skills : []));
    }

    if (interests !== undefined) {
      updates.push('interests = ?');
      params.push(JSON.stringify(Array.isArray(interests) ? interests : []));
    }

    updates.push("updated_at = datetime('now')");
    params.push(req.user.id);

    await db.prepare(`
      UPDATE users SET ${updates.join(', ')} WHERE id = ?
    `).run(...params);

    await logAuditEvent(req, {
      action: 'PROFILE_UPDATED',
      category: 'USER',
      details: { userId: req.user.id }
    });

    res.json({ message: 'Profile updated successfully' });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Failed to update profile: ' + err.message });
  }
});

/**
 * Change Password
 */
router.post('/change-password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    }

    const user = await db.prepare(`SELECT password_hash FROM users WHERE id = ?`).get(req.user.id);
    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await db.prepare(`UPDATE users SET password_hash = ? WHERE id = ?`).run(newHash, req.user.id);

    await logAuditEvent(req, {
      action: 'PASSWORD_CHANGED',
      category: 'SECURITY',
      details: { userId: req.user.id }
    });

    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to change password: ' + err.message });
  }
});

/**
 * Master lists for skills, interests, and categories
 */
router.get('/master-data', async (req, res) => {
  try {
    const categories = await db.prepare(`SELECT * FROM categories ORDER BY name ASC`).all();
    const skills = await db.prepare(`SELECT * FROM skills_master ORDER BY name ASC`).all();
    res.json({ categories, skills });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load master data: ' + err.message });
  }
});

export default router;
