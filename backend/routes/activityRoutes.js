import express from 'express';
import { db } from '../db/database.js';
import { authenticateToken, optionalAuth, requireRole } from '../middleware/auth.js';
import { rankActivitiesForStudent, calculateActivityMatch } from '../services/matchingService.js';
import { logAuditEvent } from '../middleware/audit.js';

const router = express.Router();

/**
 * GET /api/activities
 * List activities with filters and personal skills matching algorithm for students
 */
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { category, status, search, recommendedOnly } = req.query;

    let query = `
      SELECT a.*, 
             c.icon as category_icon, c.badge_color as category_color,
             u.full_name as coordinator_name, u.email as coordinator_email
      FROM activities a
      LEFT JOIN categories c ON a.category_id = c.id
      LEFT JOIN users u ON a.coordinator_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (category) {
      query += ` AND a.category_name = ?`;
      params.push(category);
    }

    if (status) {
      query += ` AND a.status = ?`;
      params.push(status);
    } else {
      // By default show all non-draft for public/students, unless specified
      if (!req.user || req.user.role === 'student') {
        query += ` AND a.status IN ('Published', 'Full', 'Ongoing', 'Completed')`;
      }
    }

    if (search) {
      query += ` AND (a.name LIKE ? OR a.description LIKE ? OR a.location LIKE ?)`;
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }

    query += ` ORDER BY a.date ASC, a.start_time ASC`;

    const rawActivities = (await db.prepare(query).all(...params)).map(act => ({
      ...act,
      required_skills: JSON.parse(act.required_skills || '[]'),
      required_tasks: JSON.parse(act.required_tasks || '[]'),
      remaining_slots: Math.max(0, act.volunteers_required - act.volunteers_assigned)
    }));

    // If user is a student, attach their application status and compute AI matching
    let activitiesWithMeta = rawActivities;

    if (req.user && req.user.role === 'student') {
      const studentApps = await db.prepare(`
        SELECT activity_id, status as app_status, id as application_id
        FROM applications WHERE student_id = ?
      `).all(req.user.id);

      const appMap = new Map();
      studentApps.forEach(app => appMap.set(app.activity_id, app));

      // Fetch student's full profile for skills matching
      const studentProfile = await db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user.id);

      // Rank activities using Skills & Interests Matching Algorithm
      activitiesWithMeta = rankActivitiesForStudent(rawActivities, studentProfile).map(act => {
        const app = appMap.get(act.id);
        return {
          ...act,
          userApplication: app ? { status: app.app_status, applicationId: app.application_id } : null
        };
      });

      if (recommendedOnly === 'true') {
        activitiesWithMeta = activitiesWithMeta.filter(a => a.isRecommended);
      }
    }

    res.json(activitiesWithMeta);
  } catch (err) {
    console.error('Fetch activities error:', err);
    res.status(500).json({ error: 'Failed to load activities: ' + err.message });
  }
});

/**
 * GET /api/activities/:id
 * Retrieve detailed activity information
 */
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const act = await db.prepare(`
      SELECT a.*, 
             c.icon as category_icon, c.badge_color as category_color,
             u.full_name as coordinator_name, u.email as coordinator_email
      FROM activities a
      LEFT JOIN categories c ON a.category_id = c.id
      LEFT JOIN users u ON a.coordinator_id = u.id
      WHERE a.id = ?
    `).get(req.params.id);

    if (!act) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    act.required_skills = JSON.parse(act.required_skills || '[]');
    act.required_tasks = JSON.parse(act.required_tasks || '[]');
    act.remaining_slots = Math.max(0, act.volunteers_required - act.volunteers_assigned);

    // If student, attach recommendation calculation and application
    if (req.user && req.user.role === 'student') {
      const studentProfile = await db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user.id);
      const match = calculateActivityMatch(studentProfile, act);
      const app = await db.prepare(`
        SELECT id, status, applied_at, statement_of_interest, review_notes
        FROM applications WHERE student_id = ? AND activity_id = ?
      `).get(req.user.id, act.id);

      act.matchDetails = match;
      act.userApplication = app || null;
    }

    res.json(act);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch activity: ' + err.message });
  }
});

/**
 * POST /api/activities
 * Create a new Activity (Admin or Coordinator)
 */
router.post('/', authenticateToken, requireRole(['admin', 'coordinator']), async (req, res) => {
  try {
    const {
      name,
      description,
      category_name,
      date,
      start_time,
      end_time,
      service_hours = 4.0,
      location,
      volunteers_required = 10,
      application_deadline,
      required_skills = [],
      required_tasks = [],
      coordinator_id,
      status = 'Published'
    } = req.body;

    if (!name || !description || !category_name || !date || !start_time || !end_time || !location) {
      return res.status(400).json({ error: 'Please provide all required activity fields' });
    }

    // Determine category_id
    let category = await db.prepare(`SELECT id, name FROM categories WHERE name = ?`).get(category_name);
    let category_id = category ? category.id : 1;

    // Assigned coordinator
    const assignedCoordId = coordinator_id || req.user.id;
    const coordUser = await db.prepare(`SELECT full_name FROM users WHERE id = ?`).get(assignedCoordId);

    // Generate code
    const countRow = await db.prepare(`SELECT COUNT(*) as count FROM activities`).get();
    const activityCount = (countRow?.count || 0) + 1;
    const activity_code = `ACT-UA-${new Date().getFullYear()}-${String(activityCount).padStart(3, '0')}`;

    const skillsJson = JSON.stringify(Array.isArray(required_skills) ? required_skills : []);
    const tasksJson = JSON.stringify(Array.isArray(required_tasks) ? required_tasks : []);

    const result = await db.prepare(`
      INSERT INTO activities (
        activity_code, name, description, category_id, category_name,
        date, start_time, end_time, service_hours, location,
        volunteers_required, volunteers_assigned, application_deadline,
        required_skills, required_tasks, coordinator_id, coordinator_name, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)
    `).run(
      activity_code,
      name.trim(),
      description.trim(),
      category_id,
      category_name.trim(),
      date,
      start_time,
      end_time,
      parseFloat(service_hours) || 4.0,
      location.trim(),
      parseInt(volunteers_required) || 10,
      application_deadline || date,
      skillsJson,
      tasksJson,
      assignedCoordId,
      coordUser ? coordUser.full_name : 'Coordinator',
      status
    );

    const newActivityId = Number(result.lastInsertRowid);

    await logAuditEvent(req, {
      action: 'ACTIVITY_CREATED',
      category: 'ACTIVITY',
      details: { activityId: newActivityId, code: activity_code, name }
    });

    res.status(201).json({
      message: 'Activity created successfully',
      activityId: newActivityId,
      activity_code
    });
  } catch (err) {
    console.error('Create activity error:', err);
    res.status(500).json({ error: 'Failed to create activity: ' + err.message });
  }
});

/**
 * PUT /api/activities/:id
 * Update Activity details
 */
router.put('/:id', authenticateToken, requireRole(['admin', 'coordinator']), async (req, res) => {
  try {
    const actId = req.params.id;
    const existing = await db.prepare(`SELECT * FROM activities WHERE id = ?`).get(actId);
    if (!existing) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    const {
      name,
      description,
      category_name,
      date,
      start_time,
      end_time,
      service_hours,
      location,
      volunteers_required,
      application_deadline,
      required_skills,
      required_tasks,
      coordinator_id,
      status
    } = req.body;

    const updates = [];
    const params = [];

    if (name) { updates.push('name = ?'); params.push(name.trim()); }
    if (description) { updates.push('description = ?'); params.push(description.trim()); }
    if (category_name) {
      const cat = await db.prepare(`SELECT id FROM categories WHERE name = ?`).get(category_name);
      if (cat) { updates.push('category_id = ?'); params.push(cat.id); }
      updates.push('category_name = ?');
      params.push(category_name.trim());
    }
    if (date) { updates.push('date = ?'); params.push(date); }
    if (start_time) { updates.push('start_time = ?'); params.push(start_time); }
    if (end_time) { updates.push('end_time = ?'); params.push(end_time); }
    if (service_hours !== undefined) { updates.push('service_hours = ?'); params.push(parseFloat(service_hours)); }
    if (location) { updates.push('location = ?'); params.push(location.trim()); }
    if (volunteers_required !== undefined) { updates.push('volunteers_required = ?'); params.push(parseInt(volunteers_required)); }
    if (application_deadline) { updates.push('application_deadline = ?'); params.push(application_deadline); }
    if (required_skills) { updates.push('required_skills = ?'); params.push(JSON.stringify(required_skills)); }
    if (required_tasks) { updates.push('required_tasks = ?'); params.push(JSON.stringify(required_tasks)); }
    if (coordinator_id) {
      const coord = await db.prepare(`SELECT full_name FROM users WHERE id = ?`).get(coordinator_id);
      updates.push('coordinator_id = ?'); params.push(coordinator_id);
      if (coord) { updates.push('coordinator_name = ?'); params.push(coord.full_name); }
    }
    if (status) { updates.push('status = ?'); params.push(status); }

    if (updates.length > 0) {
      params.push(actId);
      await db.prepare(`UPDATE activities SET ${updates.join(', ')} WHERE id = ?`).run(...params);
    }

    await logAuditEvent(req, {
      action: 'ACTIVITY_UPDATED',
      category: 'ACTIVITY',
      details: { activityId: actId, name: name || existing.name }
    });

    res.json({ message: 'Activity updated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update activity: ' + err.message });
  }
});

/**
 * DELETE /api/activities/:id
 * Cancel or Delete activity
 */
router.delete('/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const act = await db.prepare(`SELECT * FROM activities WHERE id = ?`).get(req.params.id);
    if (!act) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    // Set to Cancelled rather than hard deleting to preserve historical records
    await db.prepare(`UPDATE activities SET status = 'Cancelled' WHERE id = ?`).run(req.params.id);

    await logAuditEvent(req, {
      action: 'ACTIVITY_CANCELLED',
      category: 'ACTIVITY',
      details: { activityId: req.params.id, name: act.name },
      severity: 'WARNING'
    });

    res.json({ message: 'Activity marked as Cancelled' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to cancel activity: ' + err.message });
  }
});

export default router;
