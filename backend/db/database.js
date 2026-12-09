import fs from 'fs';
import path from 'path';
import { CONFIG } from '../config.js';

let localDb = null;
let tursoClient = null;
let initialized = false;

function toPlainRows(rows) {
  return (rows || []).map((row) => ({ ...row }));
}

function createPreparedStatement(sql, executor) {
  return {
    async get(...args) {
      return executor.get(sql, args);
    },
    async all(...args) {
      return executor.all(sql, args);
    },
    async run(...args) {
      return executor.run(sql, args);
    }
  };
}

function buildExecutor() {
  if (tursoClient) {
    return {
      async get(sql, args) {
        const res = await tursoClient.execute({ sql, args });
        return res.rows && res.rows[0] ? { ...res.rows[0] } : undefined;
      },
      async all(sql, args) {
        const res = await tursoClient.execute({ sql, args });
        return toPlainRows(res.rows);
      },
      async run(sql, args) {
        const res = await tursoClient.execute({ sql, args });
        return {
          changes: res.rowsAffected ?? 0,
          lastInsertRowid: res.lastInsertRowid !== undefined ? Number(res.lastInsertRowid) : 0
        };
      }
    };
  }

  if (!localDb) {
    throw new Error('Database not initialized. Call initSchema() before querying.');
  }

  return {
    async get(sql, args) {
      return localDb.prepare(sql).get(...args);
    },
    async all(sql, args) {
      return localDb.prepare(sql).all(...args);
    },
    async run(sql, args) {
      return localDb.prepare(sql).run(...args);
    }
  };
}

export const db = {
  prepare(sql) {
    return createPreparedStatement(sql, buildExecutor());
  },

  async exec(sql) {
    if (tursoClient) {
      await tursoClient.executeMultiple(sql);
      return;
    }
    if (!localDb) {
      throw new Error('Database not initialized. Call initSchema() before exec().');
    }
    localDb.exec(sql);
  },

  async transaction(fn) {
    if (tursoClient) {
      const tx = await tursoClient.transaction('write');
      const txExecutor = {
        async get(sql, args) {
          const res = await tx.execute({ sql, args });
          return res.rows && res.rows[0] ? { ...res.rows[0] } : undefined;
        },
        async all(sql, args) {
          const res = await tx.execute({ sql, args });
          return toPlainRows(res.rows);
        },
        async run(sql, args) {
          const res = await tx.execute({ sql, args });
          return {
            changes: res.rowsAffected ?? 0,
            lastInsertRowid: res.lastInsertRowid !== undefined ? Number(res.lastInsertRowid) : 0
          };
        }
      };
      const txDb = {
        prepare: (sql) => createPreparedStatement(sql, txExecutor),
        exec: (sql) => tx.executeMultiple(sql)
      };

      try {
        const result = await fn(txDb);
        await tx.commit();
        return result;
      } catch (err) {
        try { await tx.rollback(); } catch {}
        throw err;
      }
    }

    if (!localDb) {
      throw new Error('Database not initialized.');
    }
    localDb.exec('BEGIN TRANSACTION;');
    try {
      const result = await fn(db);
      localDb.exec('COMMIT;');
      return result;
    } catch (err) {
      try { localDb.exec('ROLLBACK;'); } catch {}
      throw err;
    }
  },

  async close() {
    if (tursoClient) {
      tursoClient.close();
      tursoClient = null;
    }
    if (localDb) {
      localDb.close();
      localDb = null;
    }
    initialized = false;
  },

  isTurso() {
    return Boolean(tursoClient);
  }
};

async function ensureConnected() {
  if (initialized) return;

  const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
  const tursoAuthToken = process.env.TURSO_AUTH_TOKEN?.trim();

  if (tursoUrl) {
    const { createClient } = await import('@libsql/client');
    tursoClient = createClient({
      url: tursoUrl,
      authToken: tursoAuthToken || undefined
    });
    initialized = true;
    return;
  }

  const { DatabaseSync } = await import('node:sqlite');
  const dataDir = path.dirname(CONFIG.DB_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  localDb = new DatabaseSync(CONFIG.DB_PATH);
  localDb.exec('PRAGMA foreign_keys = ON;');
  localDb.exec('PRAGMA journal_mode = WAL;');
  initialized = true;
}

/**
 * Initializes database schema with normalized tables, foreign keys, and indexes.
 */
export async function initSchema() {
  await ensureConnected();

  await db.exec(`
    -- 1. Users Table (Students, Coordinators, Admins)
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT UNIQUE,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'coordinator', 'admin')),
      course_section TEXT,
      contact_number_encrypted TEXT,
      skills TEXT DEFAULT '[]',
      interests TEXT DEFAULT '[]',
      account_status TEXT NOT NULL DEFAULT 'active' CHECK(account_status IN ('active', 'inactive', 'suspended')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_users_student_id ON users(student_id);
    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

    -- 2. Categories Table
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      description TEXT,
      icon TEXT,
      badge_color TEXT DEFAULT '#1D4ED8'
    );

    -- 3. Skills Master List
    CREATE TABLE IF NOT EXISTS skills_master (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      category TEXT
    );

    -- 4. Volunteer Activities
    CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      activity_code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      category_id INTEGER REFERENCES categories(id),
      category_name TEXT NOT NULL,
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      service_hours REAL NOT NULL DEFAULT 4.0,
      location TEXT NOT NULL,
      volunteers_required INTEGER NOT NULL DEFAULT 10,
      volunteers_assigned INTEGER NOT NULL DEFAULT 0,
      application_deadline TEXT NOT NULL,
      required_skills TEXT DEFAULT '[]',
      required_tasks TEXT DEFAULT '[]',
      coordinator_id INTEGER REFERENCES users(id),
      coordinator_name TEXT,
      parent_consent_required INTEGER NOT NULL DEFAULT 1,
      parent_consent_filename TEXT,
      parent_consent_pdf_data TEXT,
      certificate_config TEXT,
      status TEXT NOT NULL DEFAULT 'Published' CHECK(status IN ('Draft', 'Published', 'Full', 'Ongoing', 'Completed', 'Cancelled')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_activities_date ON activities(date);
    CREATE INDEX IF NOT EXISTS idx_activities_status ON activities(status);
    CREATE INDEX IF NOT EXISTS idx_activities_category ON activities(category_name);

    -- 5. Applications Table
    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      application_code TEXT UNIQUE NOT NULL,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activity_id INTEGER NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'Approved', 'Rejected', 'Cancelled')),
      statement_of_interest TEXT,
      parent_consent_filename TEXT,
      parent_consent_mime TEXT,
      parent_consent_data TEXT,
      parent_consent_submitted_at TEXT,
      reviewed_by INTEGER REFERENCES users(id),
      review_notes TEXT,
      applied_at TEXT NOT NULL DEFAULT (datetime('now')),
      reviewed_at TEXT,
      UNIQUE(student_id, activity_id)
    );

    CREATE INDEX IF NOT EXISTS idx_applications_student ON applications(student_id);
    CREATE INDEX IF NOT EXISTS idx_applications_activity ON applications(activity_id);
    CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);

    -- 6. Volunteer Task Assignments
    CREATE TABLE IF NOT EXISTS assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assignment_code TEXT UNIQUE NOT NULL,
      application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activity_id INTEGER NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
      task_description TEXT NOT NULL,
      assigned_coordinator_id INTEGER REFERENCES users(id),
      status TEXT NOT NULL DEFAULT 'Assigned' CHECK(status IN ('Assigned', 'Confirmed', 'Completed', 'Absent')),
      assigned_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(student_id, activity_id)
    );

    CREATE INDEX IF NOT EXISTS idx_assignments_student ON assignments(student_id);
    CREATE INDEX IF NOT EXISTS idx_assignments_activity ON assignments(activity_id);

    -- 7. QR Tokens Table
    CREATE TABLE IF NOT EXISTS qr_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_id TEXT UNIQUE NOT NULL,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activity_id INTEGER NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
      encrypted_payload TEXT NOT NULL,
      iv_hex TEXT NOT NULL,
      auth_tag_hex TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE', 'USED', 'EXPIRED', 'REVOKED')),
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_qr_tokens_token_id ON qr_tokens(token_id);
    CREATE INDEX IF NOT EXISTS idx_qr_tokens_student_activity ON qr_tokens(student_id, activity_id);

    -- 8. Attendance Logs
    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activity_id INTEGER NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
      qr_token_id TEXT,
      check_in_time TEXT NOT NULL,
      check_out_time TEXT,
      verified_hours REAL NOT NULL DEFAULT 0.0,
      verified_by_coordinator_id INTEGER REFERENCES users(id),
      verification_method TEXT NOT NULL DEFAULT 'QR_SCAN' CHECK(verification_method IN ('QR_SCAN', 'MANUAL_VERIFY')),
      status TEXT NOT NULL DEFAULT 'Present' CHECK(status IN ('Present', 'Late', 'Incomplete', 'Excused')),
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(student_id, activity_id)
    );

    CREATE INDEX IF NOT EXISTS idx_attendance_student ON attendance(student_id);
    CREATE INDEX IF NOT EXISTS idx_attendance_activity ON attendance(activity_id);

    -- 9. Performance Evaluations
    CREATE TABLE IF NOT EXISTS evaluations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activity_id INTEGER NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
      coordinator_id INTEGER NOT NULL REFERENCES users(id),
      punctuality_rating REAL NOT NULL CHECK(punctuality_rating BETWEEN 1 AND 5),
      teamwork_rating REAL NOT NULL CHECK(teamwork_rating BETWEEN 1 AND 5),
      initiative_rating REAL NOT NULL CHECK(initiative_rating BETWEEN 1 AND 5),
      task_quality_rating REAL NOT NULL CHECK(task_quality_rating BETWEEN 1 AND 5),
      conduct_rating REAL NOT NULL CHECK(conduct_rating BETWEEN 1 AND 5),
      overall_rating REAL NOT NULL CHECK(overall_rating BETWEEN 1 AND 5),
      commendations TEXT,
      areas_for_improvement TEXT,
      coordinator_signature TEXT,
      director_signature TEXT,
      coordinator_name_override TEXT,
      director_name_override TEXT,
      evaluated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(student_id, activity_id)
    );

    CREATE INDEX IF NOT EXISTS idx_evaluations_student ON evaluations(student_id);
    CREATE INDEX IF NOT EXISTS idx_evaluations_activity ON evaluations(activity_id);

    -- 9b. Outreach / Extension Activity Evaluations (Organizer / Volunteer Instrument)
    CREATE TABLE IF NOT EXISTS outreach_evaluations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      activity_id INTEGER NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
      evaluator_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      evaluator_name TEXT NOT NULL,
      department TEXT,
      involvement TEXT NOT NULL CHECK(involvement IN ('Organizer', 'Volunteer')),
      classification TEXT NOT NULL CHECK(classification IN ('Faculty', 'Non-Teaching Personnel', 'Student', 'Guest')),
      ind_1 INTEGER NOT NULL CHECK(ind_1 BETWEEN 1 AND 4),
      ind_2 INTEGER NOT NULL CHECK(ind_2 BETWEEN 1 AND 4),
      ind_3 INTEGER NOT NULL CHECK(ind_3 BETWEEN 1 AND 4),
      ind_4 INTEGER NOT NULL CHECK(ind_4 BETWEEN 1 AND 4),
      ind_5 INTEGER NOT NULL CHECK(ind_5 BETWEEN 1 AND 4),
      ind_6 INTEGER NOT NULL CHECK(ind_6 BETWEEN 1 AND 4),
      ind_7 INTEGER NOT NULL CHECK(ind_7 BETWEEN 1 AND 4),
      ind_8 INTEGER NOT NULL CHECK(ind_8 BETWEEN 1 AND 4),
      ind_9 INTEGER NOT NULL CHECK(ind_9 BETWEEN 1 AND 4),
      ind_10 INTEGER NOT NULL CHECK(ind_10 BETWEEN 1 AND 4),
      average_rating REAL NOT NULL,
      liked_best TEXT,
      liked_least TEXT,
      learnings_insights TEXT,
      suggestions_recommendations TEXT,
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(activity_id, evaluator_id)
    );

    CREATE INDEX IF NOT EXISTS idx_outreach_eval_activity ON outreach_evaluations(activity_id);
    CREATE INDEX IF NOT EXISTS idx_outreach_eval_evaluator ON outreach_evaluations(evaluator_id);

    -- 10. Certificates Table
    CREATE TABLE IF NOT EXISTS certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      certificate_id TEXT UNIQUE NOT NULL,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activity_id INTEGER NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
      hours_rendered REAL NOT NULL,
      issue_date TEXT NOT NULL,
      issued_by_coordinator_id INTEGER NOT NULL REFERENCES users(id),
      coordinator_signature TEXT,
      director_signature TEXT,
      coordinator_name_override TEXT,
      director_name_override TEXT,
      verification_hash TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Valid' CHECK(status IN ('Valid', 'Revoked')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(student_id, activity_id)
    );

    CREATE INDEX IF NOT EXISTS idx_certificates_cert_id ON certificates(certificate_id);
    CREATE INDEX IF NOT EXISTS idx_certificates_student ON certificates(student_id);

    -- 11. Security Audit Logs
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      user_email TEXT,
      user_role TEXT,
      action TEXT NOT NULL,
      category TEXT NOT NULL,
      details TEXT,
      ip_address TEXT,
      severity TEXT NOT NULL DEFAULT 'INFO' CHECK(severity IN ('INFO', 'WARNING', 'CRITICAL')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_category ON audit_logs(category);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
  `);

  // Run dynamic schema migrations for existing databases
  try {
    const evalCols = (await db.prepare('PRAGMA table_info(evaluations)').all()).map(c => c.name);
    if (!evalCols.includes('coordinator_signature')) {
      await db.exec(`
        ALTER TABLE evaluations ADD COLUMN coordinator_signature TEXT;
        ALTER TABLE evaluations ADD COLUMN director_signature TEXT;
        ALTER TABLE evaluations ADD COLUMN coordinator_name_override TEXT;
        ALTER TABLE evaluations ADD COLUMN director_name_override TEXT;
      `);
    }

    const certCols = (await db.prepare('PRAGMA table_info(certificates)').all()).map(c => c.name);
    if (!certCols.includes('coordinator_signature')) {
      await db.exec(`
        ALTER TABLE certificates ADD COLUMN coordinator_signature TEXT;
        ALTER TABLE certificates ADD COLUMN director_signature TEXT;
        ALTER TABLE certificates ADD COLUMN coordinator_name_override TEXT;
        ALTER TABLE certificates ADD COLUMN director_name_override TEXT;
      `);
    }

    const actCols = (await db.prepare('PRAGMA table_info(activities)').all()).map(c => c.name);
    if (!actCols.includes('parent_consent_required')) {
      await db.exec(`ALTER TABLE activities ADD COLUMN parent_consent_required INTEGER NOT NULL DEFAULT 1;`);
    }
    if (!actCols.includes('parent_consent_filename')) {
      await db.exec(`ALTER TABLE activities ADD COLUMN parent_consent_filename TEXT;`);
    }
    if (!actCols.includes('parent_consent_pdf_data')) {
      await db.exec(`ALTER TABLE activities ADD COLUMN parent_consent_pdf_data TEXT;`);
    }
    if (!actCols.includes('certificate_config')) {
      await db.exec(`ALTER TABLE activities ADD COLUMN certificate_config TEXT;`);
    }

    const appCols = (await db.prepare('PRAGMA table_info(applications)').all()).map(c => c.name);
    if (!appCols.includes('parent_consent_filename')) {
      await db.exec(`ALTER TABLE applications ADD COLUMN parent_consent_filename TEXT;`);
    }
    if (!appCols.includes('parent_consent_mime')) {
      await db.exec(`ALTER TABLE applications ADD COLUMN parent_consent_mime TEXT;`);
    }
    if (!appCols.includes('parent_consent_data')) {
      await db.exec(`ALTER TABLE applications ADD COLUMN parent_consent_data TEXT;`);
    }
    if (!appCols.includes('parent_consent_submitted_at')) {
      await db.exec(`ALTER TABLE applications ADD COLUMN parent_consent_submitted_at TEXT;`);
    }
  } catch (migErr) {
    console.warn('Migration note:', migErr.message);
  }
}
