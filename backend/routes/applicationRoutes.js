import express from 'express';
import { db } from '../db/database.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { logAuditEvent } from '../middleware/audit.js';
import { generateRandomToken } from '../services/cryptoService.js';

const router = express.Router();

/**
 * POST /api/applications
 * Student applies for an activity
 */
router.post('/', authenticateToken, requireRole(['student']), async (req, res) => {
  try {
    const { activity_id, statement_of_interest } = req.body;
    const student_id = req.user.id;

    if (!activity_id) {
      return res.status(400).json({ error: 'Activity ID is required' });
    }

    // 1. Fetch activity
    const activity = await db.prepare(`SELECT * FROM activities WHERE id = ?`).get(activity_id);
    if (!activity) {
      return res.status(404).json({ error: 'Activity does not exist' });
    }

    // 2. Validate activity status and deadline
    if (activity.status === 'Cancelled' || activity.status === 'Completed') {
      return res.status(400).json({ error: `Cannot apply: Activity is currently marked as ${activity.status}` });
    }

    if (activity.volunteers_assigned >= activity.volunteers_required) {
      return res.status(400).json({ error: 'Cannot apply: Activity has reached maximum volunteer capacity' });
    }

    const now = new Date();
    if (activity.application_deadline && new Date(activity.application_deadline) < now) {
      return res.status(400).json({ error: 'Application deadline for this activity has passed' });
    }

    // 3. Prevent duplicate applications
    const existing = await db.prepare(`
      SELECT id, status FROM applications WHERE student_id = ? AND activity_id = ?
    `).get(student_id, activity_id);

    if (existing) {
      return res.status(400).json({ 
        error: `You have already submitted an application for this activity (Status: ${existing.status})` 
      });
    }

    // 4. Generate unique application code
    const application_code = `APP-${new Date().getFullYear()}-${generateRandomToken(4).toUpperCase()}`;

    const result = await db.prepare(`
      INSERT INTO applications (
        application_code, student_id, activity_id, status,
        statement_of_interest, applied_at
      ) VALUES (?, ?, ?, 'Pending', ?, datetime('now'))
    `).run(
      application_code,
      student_id,
      activity_id,
      statement_of_interest ? statement_of_interest.trim() : 'Eager to serve and participate in UA Community Extension.'
    );

    const applicationId = Number(result.lastInsertRowid);

    await logAuditEvent(req, {
      action: 'VOLUNTEER_APPLICATION_SUBMITTED',
      category: 'APPLICATION',
      details: { applicationId, activityId: activity_id, studentId: student_id }
    });

    res.status(201).json({
      message: 'Application submitted successfully! It is now pending review by the coordinator.',
      applicationId,
      application_code
    });
  } catch (err) {
    console.error('Apply error:', err);
    res.status(500).json({ error: 'Failed to submit application: ' + err.message });
  }
});

/**
 * GET /api/applications/my
 * Student retrieves their application and assignment history
 */
router.get('/my', authenticateToken, requireRole(['student']), async (req, res) => {
  try {
    const applications = (await db.prepare(`
      SELECT 
        app.*,
        act.name as activity_name, act.category_name, act.date as activity_date,
        act.start_time, act.end_time, act.location, act.service_hours, act.status as activity_status,
        act.required_tasks,
        asgn.task_description, asgn.status as assignment_status, asgn.assigned_at,
        u_rev.full_name as reviewer_name,
        att.id as attendance_id, att.check_in_time, att.status as attendance_status,
        cert.certificate_id
      FROM applications app
      JOIN activities act ON app.activity_id = act.id
      LEFT JOIN assignments asgn ON asgn.student_id = app.student_id AND asgn.activity_id = app.activity_id
      LEFT JOIN users u_rev ON app.reviewed_by = u_rev.id
      LEFT JOIN attendance att ON att.student_id = app.student_id AND att.activity_id = app.activity_id
      LEFT JOIN certificates cert ON cert.student_id = app.student_id AND cert.activity_id = app.activity_id
      WHERE app.student_id = ?
      ORDER BY app.applied_at DESC
    `).all(req.user.id)).map(row => ({
      ...row,
      required_tasks: JSON.parse(row.required_tasks || '[]')
    }));

    res.json(applications);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load volunteer applications: ' + err.message });
  }
});

/**
 * GET /api/applications/activity/:activityId
 * Coordinator / Admin views all applications for an activity
 */
router.get('/activity/:activityId', authenticateToken, requireRole(['coordinator', 'admin']), async (req, res) => {
  try {
    const list = (await db.prepare(`
      SELECT 
        app.*,
        u.student_id as student_code, u.full_name, u.email, u.course_section, u.skills, u.interests,
        asgn.task_description, asgn.status as assignment_status,
        att.check_in_time, att.status as attendance_status
      FROM applications app
      JOIN users u ON app.student_id = u.id
      LEFT JOIN assignments asgn ON asgn.student_id = app.student_id AND asgn.activity_id = app.activity_id
      LEFT JOIN attendance att ON att.student_id = app.student_id AND att.activity_id = app.activity_id
      WHERE app.activity_id = ?
      ORDER BY 
        CASE app.status 
          WHEN 'Pending' THEN 1 
          WHEN 'Approved' THEN 2 
          WHEN 'Rejected' THEN 3 
          ELSE 4 
        END,
        app.applied_at ASC
    `).all(req.params.activityId)).map(row => ({
      ...row,
      skills: JSON.parse(row.skills || '[]'),
      interests: JSON.parse(row.interests || '[]')
    }));

    res.json(list);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load activity applications: ' + err.message });
  }
});

/**
 * PUT /api/applications/:id/review
 * Approve or Reject application with atomic slot transaction
 */
router.put('/:id/review', authenticateToken, requireRole(['coordinator', 'admin']), async (req, res) => {
  const { status, review_notes, task_description } = req.body;

  if (!['Approved', 'Rejected'].includes(status)) {
    return res.status(400).json({ error: 'Review status must be either "Approved" or "Rejected"' });
  }

  const appId = req.params.id;

  try {
    const appInfo = await db.transaction(async (tx) => {
      const app = await tx.prepare(`SELECT * FROM applications WHERE id = ?`).get(appId);
      if (!app) {
        const err = new Error('Application not found');
        err.statusCode = 404;
        throw err;
      }

      const activity = await tx.prepare(`SELECT * FROM activities WHERE id = ?`).get(app.activity_id);
      if (!activity) {
        const err = new Error('Associated activity not found');
        err.statusCode = 404;
        throw err;
      }

      const previousStatus = app.status;

      if (status === 'Approved' && previousStatus !== 'Approved') {
        if (activity.volunteers_assigned >= activity.volunteers_required) {
          const err = new Error(`Capacity Reached: All ${activity.volunteers_required} volunteer slots are already filled.`);
          err.statusCode = 400;
          throw err;
        }

        const newAssigned = activity.volunteers_assigned + 1;
        const isNowFull = newAssigned >= activity.volunteers_required;
        const newActivityStatus = isNowFull && activity.status === 'Published' ? 'Full' : activity.status;

        await tx.prepare(`
          UPDATE activities 
          SET volunteers_assigned = ?, status = ?
          WHERE id = ?
        `).run(newAssigned, newActivityStatus, activity.id);

        const assignedTask = task_description || 'General Community Service Volunteer';
        const existingAssignment = await tx.prepare(`
          SELECT id FROM assignments WHERE student_id = ? AND activity_id = ?
        `).get(app.student_id, app.activity_id);

        if (existingAssignment) {
          await tx.prepare(`
            UPDATE assignments 
            SET task_description = ?, status = 'Assigned', assigned_coordinator_id = ?
            WHERE id = ?
          `).run(assignedTask, req.user.id, existingAssignment.id);
        } else {
          const assignmentCode = `ASGN-${new Date().getFullYear()}-${generateRandomToken(4).toUpperCase()}`;
          await tx.prepare(`
            INSERT INTO assignments (
              assignment_code, application_id, student_id, activity_id,
              task_description, assigned_coordinator_id, status
            ) VALUES (?, ?, ?, ?, ?, ?, 'Assigned')
          `).run(
            assignmentCode,
            app.id,
            app.student_id,
            app.activity_id,
            assignedTask,
            req.user.id
          );
        }
      } else if (status === 'Rejected' && previousStatus === 'Approved') {
        const newAssigned = Math.max(0, activity.volunteers_assigned - 1);
        const newActivityStatus = activity.status === 'Full' ? 'Published' : activity.status;

        await tx.prepare(`
          UPDATE activities 
          SET volunteers_assigned = ?, status = ?
          WHERE id = ?
        `).run(newAssigned, newActivityStatus, activity.id);

        await tx.prepare(`
          DELETE FROM assignments WHERE student_id = ? AND activity_id = ?
        `).run(app.student_id, app.activity_id);
      }

      await tx.prepare(`
        UPDATE applications 
        SET status = ?, reviewed_by = ?, review_notes = ?, reviewed_at = datetime('now')
        WHERE id = ?
      `).run(status, req.user.id, review_notes || '', appId);

      return { studentId: app.student_id, activityId: app.activity_id };
    });

    await logAuditEvent(req, {
      action: `APPLICATION_${status.toUpperCase()}`,
      category: 'APPLICATION',
      details: { applicationId: appId, studentId: appInfo.studentId, activityId: appInfo.activityId }
    });

    res.json({ 
      message: `Application successfully ${status}!`,
      newStatus: status
    });
  } catch (txErr) {
    if (txErr.statusCode) {
      return res.status(txErr.statusCode).json({ error: txErr.message });
    }
    console.error('Review transaction error:', txErr);
    res.status(500).json({ error: 'Transaction failed: ' + txErr.message });
  }
});

/**
 * PUT /api/applications/:id/assign-task
 * Assign specific task description to an approved volunteer
 */
router.put('/:id/assign-task', authenticateToken, requireRole(['coordinator', 'admin']), async (req, res) => {
  try {
    const { task_description } = req.body;
    if (!task_description || !task_description.trim()) {
      return res.status(400).json({ error: 'Task description cannot be empty' });
    }

    const app = await db.prepare(`SELECT * FROM applications WHERE id = ?`).get(req.params.id);
    if (!app) {
      return res.status(404).json({ error: 'Application not found' });
    }

    if (app.status !== 'Approved') {
      return res.status(400).json({ error: 'Tasks can only be assigned to approved volunteers' });
    }

    const existingAssignment = await db.prepare(`
      SELECT id FROM assignments WHERE student_id = ? AND activity_id = ?
    `).get(app.student_id, app.activity_id);

    if (existingAssignment) {
      await db.prepare(`
        UPDATE assignments 
        SET task_description = ?, assigned_coordinator_id = ?
        WHERE id = ?
      `).run(task_description.trim(), req.user.id, existingAssignment.id);
    } else {
      const assignmentCode = `ASGN-${new Date().getFullYear()}-${generateRandomToken(4).toUpperCase()}`;
      await db.prepare(`
        INSERT INTO assignments (
          assignment_code, application_id, student_id, activity_id,
          task_description, assigned_coordinator_id, status
        ) VALUES (?, ?, ?, ?, ?, ?, 'Assigned')
      `).run(
        assignmentCode,
        app.id,
        app.student_id,
        app.activity_id,
        task_description.trim(),
        req.user.id
      );
    }

    res.json({ message: 'Task assignment updated successfully!' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update task assignment: ' + err.message });
  }
});

/**
 * DELETE /api/applications/:id
 * Student cancels pending application
 */
router.delete('/:id', authenticateToken, requireRole(['student']), async (req, res) => {
  try {
    const app = await db.prepare(`SELECT * FROM applications WHERE id = ? AND student_id = ?`).get(req.params.id, req.user.id);
    if (!app) {
      return res.status(404).json({ error: 'Application not found' });
    }

    if (app.status !== 'Pending') {
      return res.status(400).json({ error: `Cannot withdraw an application that has already been ${app.status}` });
    }

    await db.prepare(`DELETE FROM applications WHERE id = ?`).run(app.id);

    await logAuditEvent(req, {
      action: 'APPLICATION_WITHDRAWN',
      category: 'APPLICATION',
      details: { applicationId: app.id, activityId: app.activity_id }
    });

    res.json({ message: 'Application withdrawn successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to withdraw application: ' + err.message });
  }
});

export default router;
