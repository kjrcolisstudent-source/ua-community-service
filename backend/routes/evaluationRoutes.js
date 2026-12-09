import express from 'express';
import { db } from '../db/database.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { logAuditEvent } from '../middleware/audit.js';
import { generateOutreachEvaluationPDF } from '../services/evaluationPdfService.js';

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

    const outreachEvaluations = await db.prepare(`
      SELECT
        oe.*,
        act.name as activity_name, act.category_name, act.date as activity_date
      FROM outreach_evaluations oe
      JOIN activities act ON oe.activity_id = act.id
      WHERE oe.evaluator_id = ?
      ORDER BY oe.submitted_at DESC
    `).all(studentId);

    const outreachCount = outreachEvaluations.length;
    const outreachAverageOverall = outreachCount > 0
      ? Number((outreachEvaluations.reduce((acc, e) => acc + (Number(e.average_rating) || 0), 0) / outreachCount).toFixed(2))
      : 0;

    if (evaluations.length === 0) {
      return res.json({
        evaluations: [],
        count: 0,
        averageOverall: outreachAverageOverall,
        outreachEvaluations,
        outreachCount,
        outreachAverageOverall,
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
      averageOverall: outreachCount > 0 ? outreachAverageOverall : Number((sumO / count).toFixed(2)),
      outreachEvaluations,
      outreachCount,
      outreachAverageOverall,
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

/**
 * GET /api/evaluations/outreach/activities
 * Lists outreach activities eligible for evaluation by the current user (student, coordinator, or admin)
 */
router.get('/outreach/activities', authenticateToken, requireRole(['student', 'coordinator', 'admin']), async (req, res) => {
  try {
    let activities;
    if (req.user.role === 'student') {
      activities = await db.prepare(`
        SELECT DISTINCT
          act.id, act.activity_code, act.name, act.category_name, act.date, act.location, act.status,
          oe.id as my_evaluation_id, oe.average_rating as my_average_rating, oe.submitted_at as my_submitted_at,
          CASE WHEN att.id IS NOT NULL THEN 1 ELSE 0 END as has_attended
        FROM activities act
        LEFT JOIN attendance att ON att.activity_id = act.id AND att.student_id = ?
        LEFT JOIN applications app ON app.activity_id = act.id AND app.student_id = ? AND app.status = 'Approved'
        LEFT JOIN outreach_evaluations oe ON oe.activity_id = act.id AND oe.evaluator_id = ?
        WHERE (att.id IS NOT NULL OR app.id IS NOT NULL)
          AND act.status != 'Cancelled'
        ORDER BY act.date DESC, act.id DESC
      `).all(req.user.id, req.user.id, req.user.id);
    } else {
      activities = await db.prepare(`
        SELECT
          act.id, act.activity_code, act.name, act.category_name, act.date, act.location, act.status,
          oe.id as my_evaluation_id, oe.average_rating as my_average_rating, oe.submitted_at as my_submitted_at,
          (SELECT COUNT(*) FROM outreach_evaluations all_oe WHERE all_oe.activity_id = act.id) as total_responses
        FROM activities act
        LEFT JOIN outreach_evaluations oe ON oe.activity_id = act.id AND oe.evaluator_id = ?
        WHERE act.status != 'Cancelled'
        ORDER BY act.date DESC, act.id DESC
      `).all(req.user.id);
    }

    res.json(activities);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load activities for outreach evaluation: ' + err.message });
  }
});

/**
 * GET /api/evaluations/outreach/my/:activityId
 * Retrieves the logged-in user's outreach evaluation for a specific activity
 */
router.get('/outreach/my/:activityId', authenticateToken, requireRole(['student', 'coordinator', 'admin']), async (req, res) => {
  try {
    const record = await db.prepare(`
      SELECT * FROM outreach_evaluations
      WHERE activity_id = ? AND evaluator_id = ?
    `).get(req.params.activityId, req.user.id);

    res.json(record || null);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load your outreach evaluation: ' + err.message });
  }
});

/**
 * POST /api/evaluations/outreach
 * Student (Volunteer) or Coordinator (Organizer) submits/updates an Outreach Evaluation
 * using the UA Community Extension & Outreach Organizer/Volunteer Evaluation Instrument.
 */
router.post('/outreach', authenticateToken, requireRole(['student', 'coordinator', 'admin']), async (req, res) => {
  try {
    const {
      activity_id,
      evaluator_name,
      department = '',
      involvement,
      classification,
      indicators = [],
      liked_best = '',
      liked_least = '',
      learnings_insights = '',
      suggestions_recommendations = ''
    } = req.body;

    if (!activity_id) {
      return res.status(400).json({ error: 'Activity ID is required' });
    }

    const activity = await db.prepare(`SELECT * FROM activities WHERE id = ?`).get(activity_id);
    if (!activity) {
      return res.status(404).json({ error: 'Outreach activity not found' });
    }

    if (req.user.role === 'student') {
      const participated = await db.prepare(`
        SELECT 1 FROM attendance WHERE student_id = ? AND activity_id = ?
        UNION
        SELECT 1 FROM applications WHERE student_id = ? AND activity_id = ? AND status = 'Approved'
      `).get(req.user.id, activity_id, req.user.id, activity_id);
      if (!participated) {
        return res.status(403).json({ error: 'You can only evaluate outreach activities you joined or attended.' });
      }
    }

    const validInvolvements = ['Organizer', 'Volunteer'];
    const validClassifications = ['Faculty', 'Non-Teaching Personnel', 'Student', 'Guest'];

    const resolvedInvolvement = validInvolvements.includes(involvement)
      ? involvement
      : (req.user.role === 'student' ? 'Volunteer' : 'Organizer');

    const resolvedClassification = validClassifications.includes(classification)
      ? classification
      : (req.user.role === 'student' ? 'Student' : 'Faculty');

    const resolvedName = (evaluator_name && String(evaluator_name).trim()) || req.user.full_name;
    const resolvedDepartment = String(department || req.user.course_section || '').trim();

    if (!Array.isArray(indicators) || indicators.length !== 10) {
      return res.status(400).json({ error: 'All 10 indicator ratings (1 to 4) are required.' });
    }

    const parsedIndicators = indicators.map((val) => {
      const n = parseInt(val, 10);
      return Number.isFinite(n) && n >= 1 && n <= 4 ? n : null;
    });

    if (parsedIndicators.some((n) => n === null)) {
      return res.status(400).json({ error: 'Each indicator rating must be between 1 and 4.' });
    }

    const average_rating = Number(
      (parsedIndicators.reduce((sum, n) => sum + n, 0) / 10).toFixed(2)
    );

    const existing = await db.prepare(`
      SELECT id FROM outreach_evaluations WHERE activity_id = ? AND evaluator_id = ?
    `).get(activity_id, req.user.id);

    if (existing) {
      await db.prepare(`
        UPDATE outreach_evaluations SET
          evaluator_name = ?,
          department = ?,
          involvement = ?,
          classification = ?,
          ind_1 = ?, ind_2 = ?, ind_3 = ?, ind_4 = ?, ind_5 = ?,
          ind_6 = ?, ind_7 = ?, ind_8 = ?, ind_9 = ?, ind_10 = ?,
          average_rating = ?,
          liked_best = ?,
          liked_least = ?,
          learnings_insights = ?,
          suggestions_recommendations = ?,
          submitted_at = datetime('now')
        WHERE id = ?
      `).run(
        resolvedName,
        resolvedDepartment,
        resolvedInvolvement,
        resolvedClassification,
        ...parsedIndicators,
        average_rating,
        String(liked_best || '').trim(),
        String(liked_least || '').trim(),
        String(learnings_insights || '').trim(),
        String(suggestions_recommendations || '').trim(),
        existing.id
      );
    } else {
      await db.prepare(`
        INSERT INTO outreach_evaluations (
          activity_id, evaluator_id, evaluator_name, department,
          involvement, classification,
          ind_1, ind_2, ind_3, ind_4, ind_5,
          ind_6, ind_7, ind_8, ind_9, ind_10,
          average_rating, liked_best, liked_least,
          learnings_insights, suggestions_recommendations, submitted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      `).run(
        activity_id,
        req.user.id,
        resolvedName,
        resolvedDepartment,
        resolvedInvolvement,
        resolvedClassification,
        ...parsedIndicators,
        average_rating,
        String(liked_best || '').trim(),
        String(liked_least || '').trim(),
        String(learnings_insights || '').trim(),
        String(suggestions_recommendations || '').trim()
      );
    }

    const saved = await db.prepare(`
      SELECT * FROM outreach_evaluations WHERE activity_id = ? AND evaluator_id = ?
    `).get(activity_id, req.user.id);

    await logAuditEvent(req, {
      action: 'OUTREACH_EVALUATED',
      category: 'EVALUATION',
      details: {
        activityId: activity_id,
        evaluatorId: req.user.id,
        involvement: resolvedInvolvement,
        average_rating
      }
    });

    res.json({
      message: 'Outreach evaluation submitted successfully!',
      evaluation: saved
    });
  } catch (err) {
    console.error('Outreach evaluation error:', err);
    res.status(500).json({ error: 'Failed to submit outreach evaluation: ' + err.message });
  }
});

/**
 * GET /api/evaluations/outreach/summary/:activityId
 * Coordinator / Admin views aggregated outreach evaluation results for an activity
 */
router.get('/outreach/summary/:activityId', authenticateToken, requireRole(['coordinator', 'admin']), async (req, res) => {
  try {
    const responses = await db.prepare(`
      SELECT oe.*, u.role as account_role, u.email as account_email, u.student_id as student_code
      FROM outreach_evaluations oe
      JOIN users u ON oe.evaluator_id = u.id
      WHERE oe.activity_id = ?
      ORDER BY oe.submitted_at DESC
    `).all(req.params.activityId);

    const total = responses.length;
    if (total === 0) {
      return res.json({
        totalResponses: 0,
        organizerCount: 0,
        volunteerCount: 0,
        overallAverage: 0,
        volunteerAverage: 0,
        organizerAverage: 0,
        indicatorAverages: Array(10).fill(0),
        responses: []
      });
    }

    const indicatorAverages = Array.from({ length: 10 }, (_, idx) => {
      const key = `ind_${idx + 1}`;
      const sum = responses.reduce((acc, r) => acc + (Number(r[key]) || 0), 0);
      return Number((sum / total).toFixed(2));
    });

    const overallAverage = Number(
      (responses.reduce((acc, r) => acc + (Number(r.average_rating) || 0), 0) / total).toFixed(2)
    );

    const organizers = responses.filter((r) => r.involvement === 'Organizer');
    const volunteers = responses.filter((r) => r.involvement === 'Volunteer');
    const avgOf = (list) =>
      list.length > 0
        ? Number((list.reduce((acc, r) => acc + (Number(r.average_rating) || 0), 0) / list.length).toFixed(2))
        : 0;

    res.json({
      totalResponses: total,
      organizerCount: organizers.length,
      volunteerCount: volunteers.length,
      overallAverage,
      volunteerAverage: avgOf(volunteers),
      organizerAverage: avgOf(organizers),
      indicatorAverages,
      responses
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load outreach evaluation summary: ' + err.message });
  }
});

/**
 * GET /api/evaluations/outreach/:evalId/pdf
 * Download a student/respondent Outreach Evaluation PDF (questions + answers)
 */
router.get('/outreach/:evalId/pdf', authenticateToken, requireRole(['coordinator', 'admin', 'student']), async (req, res) => {
  try {
    const record = await db.prepare(`
      SELECT oe.*,
             u.student_id as student_code,
             u.course_section,
             u.email as account_email,
             act.name as activity_name,
             act.date as activity_date,
             act.location
      FROM outreach_evaluations oe
      JOIN users u ON oe.evaluator_id = u.id
      JOIN activities act ON oe.activity_id = act.id
      WHERE oe.id = ?
    `).get(req.params.evalId);

    if (!record) {
      return res.status(404).json({ error: 'Evaluation record not found' });
    }

    if (req.user.role === 'student' && record.evaluator_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden: You may only download your own evaluation PDF.' });
    }

    generateOutreachEvaluationPDF(record, res);
  } catch (err) {
    console.error('Evaluation PDF download error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to generate evaluation PDF: ' + err.message });
    }
  }
});

export default router;
