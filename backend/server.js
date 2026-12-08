import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { CONFIG } from './config.js';
import { initSchema, db } from './db/database.js';
import { seedDatabase } from './db/seed.js';

import authRoutes from './routes/authRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import evaluationRoutes from './routes/evaluationRoutes.js';
import certificateRoutes from './routes/certificateRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Health & System Info
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    university: CONFIG.UNIVERSITY.name,
    office: CONFIG.UNIVERSITY.office,
    timestamp: new Date().toISOString(),
    cryptoSuite: CONFIG.AES_KEY_INFO.algorithm
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/evaluations', evaluationRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/admin', adminRoutes);

// Serve Frontend static build if available
const frontendDistPath = path.join(__dirname, '../frontend/dist');
if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));
  // Express 5 compatible SPA fallback middleware
  app.use((req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
}

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ error: 'Internal Server Error: ' + err.message });
});

// Start Server
async function start() {
  try {
    await initSchema();
    await seedDatabase();

    app.listen(CONFIG.PORT, () => {
      console.log(`=======================================================`);
      console.log(` University of the Assumption — Volunteer System API `);
      console.log(` Server active on: http://localhost:${CONFIG.PORT}       `);
      console.log(` Database: ${db.isTurso() ? 'Turso Cloud SQLite connected' : 'Local SQLite WAL initialized'} `);
      console.log(` Cryptography: AES-256-GCM hardware/runtime enabled     `);
      console.log(`=======================================================`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
