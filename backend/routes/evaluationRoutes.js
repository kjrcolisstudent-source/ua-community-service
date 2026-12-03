import express from 'express';
import { db } from '../db/database.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { logAuditEvent } from '../middleware/audit.js';

const router = express.Router();

/**
 * POST /api/evaluations
 * Coordinator evaluates a volunteer across the 5 core university criteria
 */
router.post('/', authenticateToken, requireRole(['coordinator', 'admin']), async (req, res) => {
  try {
    const {
      student_id,
      activity_id,
      punctuality_rating,
      teamwork_rating,
      initiative_rating,
      task_quality_rating,
      conduct_rating,
      commendations,
      areas_for_improvement,
      coordinator_signature,
      director_signature,
      coordinator_name_override,
      director_name_override
    } = req.body;

    if (!student_id || !activity_id) {
      return res.status(400).json({ error: 'Student ID and Activity ID are required' });
    }

    const p = parseFloat(punctuality_rating) || 5;
    const t = parseFloat(teamwork_rating) || 5;
    const i = parseFloat(initiative_rating) || 5;
    const q = parseFloat(task_quality_rating) || 5;
    const c = parseFloat(conduct_rating) || 5;

    // Check attendance: Student must have attended
    const attendance = await db.prepare(`
      SELECT * FROM attendance WHERE student_id = ? AND activity_id = ?
    `).get(student_id, activity_id);

    if (!attendance) {
      return res.status(400).json({ 
        error: 'Cannot evaluate volunteer: No verified attendance record exists for this activity' 
      });
    }

    // Calculate weighted overall score (equal weights 20% each)
    const overall_rating = Number(((p + t + i + q + c) / 5).toFixed(2));

    // Upsert evaluation
    const existing = await db.prepare(`
      SELECT id FROM evaluations WHERE student_id = ? AND activity_id = ?
    `).get(student_id, activity_id);

    if (existing) {
      await db.prepare(`
        UPDATE evaluations SET
          punctuality_rating = ?, teamwork_rating = ?, initiative_rating = ?,
          task_quality_rating = ?, conduct_rating = ?, overall_rating = ?,
          commendations = ?, areas_for_improvement = ?,
          coordinator_signature = COALESCE(?, coordinator_signature),
          director_signature = COALESCE(?, director_signature),
          coordinator_name_override = COALESCE(?, coordinator_name_override),
          director_name_override = COALESCE(?, director_name_override),
          evaluated_at = datetime('now'),
          coordinator_id = ?
        WHERE id = ?
      `).run(
        p, t, i, q, c, overall_rating,
        commendations || '', areas_for_improvement || '',
        coordinator_signature || null, director_signature || null,
        coordinator_name_override || null, director_name_override || null,
        req.user.id, existing.id
      );
    } else {
      await db.prepare(`
        INSERT INTO evaluations (
          student_id, activity_id, coordinator_id,
          punctuality_rating, teamwork_rating, initiative_rating,
          task_quality_rating, conduct_rating, overall_rating,
          commendations, areas_for_improvement,
          coordinator_signature, director_signature,
          coordinator_name_override, director_name_override,
          evaluated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      `).run(
        student_id, activity_id, req.user.id,
        p, t, i, q, c, overall_rating,
        commendations || '', areas_for_improvement || '',
        coordinator_signature || null, director_signature || null,
        coordinator_name_override || null, director_name_override || null
      );
    }

    await logAuditEvent(req, {
      action: 'VOLUNTEER_EVALUATED',
      category: 'EVALUATION',
      details: { studentId: student_id, activityId: activity_id, overall_rating }
    });

    res.json({
      message: 'Volunteer evaluation saved successfully!',
      overall_rating
    });
  } catch (err) {
    console.error('Save evaluation error:', err);
    res.status(500).json({ error: 'Failed to record evaluation: ' + err.message });
  }
});

/**
 * GET /api/evaluations/my-summary
 * Student retrieves their cumulative performance evaluations and rating averages
 */
router.get('/my-summary', authenticateToken, requireRole(['student']), async (req, res) => {
  try {
    const studentId = req.user.id;

    const evaluations = await db.prepare(`
      SELECT 
        e.*,
        act.name as activity_name, act.category_name, act.date as activity_date,
        coord.full_name as coordinator_name
      FROM evaluations e
      JOIN activities act ON e.activity_id = act.id
      LEFT JOIN users coord ON e.coordinator_id = coord.id
      WHERE e.student_id = ?
      ORDER BY e.evaluated_at DESC
    `).all(studentId);

    if (evaluations.length === 0) {
      return res.json({
        evaluations: [],
        count: 0,
        averageOverall: 0,
        criteriaAverages: {
          punctuality: 0,
          teamwork: 0,
          initiative: 0,
          taskQuality: 0,
          conduct: 0
        }
      });
    }

    const count = evaluations.length;
    const sumP = evaluations.reduce((acc, e) => acc + e.punctuality_rating, 0);
    const sumT = evaluations.reduce((acc, e) => acc + e.teamwork_rating, 0);
    const sumI = evaluations.reduce((acc, e) => acc + e.initiative_rating, 0);
    const sumQ = evaluations.reduce((acc, e) => acc + e.task_quality_rating, 0);
    const sumC = evaluations.reduce((acc, e) => acc + e.conduct_rating, 0);
    const sumO = evaluations.reduce((acc, e) => acc + e.overall_rating, 0);

    res.json({
      evaluations,
      count,
      averageOverall: Number((sumO / count).toFixed(2)),
      criteriaAverages: {
        punctuality: Number((sumP / count).toFixed(2)),
        teamwork: Number((sumT / count).toFixed(2)),
        initiative: Number((sumI / count).toFixed(2)),
        taskQuality: Number((sumQ / count).toFixed(2)),
        conduct: Number((sumC / count).toFixed(2))
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch performance summary: ' + err.message });
  }
});

/**
 * GET /api/evaluations/record/:studentId/:activityId
 * Get existing evaluation record for a student in an activity
 */
router.get('/record/:studentId/:activityId', authenticateToken, requireRole(['coordinator', 'admin']), async (req, res) => {
  try {
    const { studentId, activityId } = req.params;
    const evaluation = await db.prepare(`
      SELECT * FROM evaluations WHERE student_id = ? AND activity_id = ?
    `).get(studentId, activityId);

    res.json(evaluation || null);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch evaluation record: ' + err.message });
  }
});

export default router;
