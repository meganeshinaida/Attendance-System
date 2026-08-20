import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { connectDb } from './db.js';
import { config } from './config.js';

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import courseRoutes from './routes/courses.js';
import sessionRoutes from './routes/sessions.js';
import attendanceRoutes from './routes/attendance.js';
import reportRoutes from './routes/reports.js';
import auditLogRoutes from './routes/auditLogs.js';
import settingRoutes from './routes/settings.js';
import seedRoutes from './routes/seed.js';
import { closeAllExpired } from './services/sessionService.js';

const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(
  cors({
    origin: config.clientOrigins.includes('*')
      ? true
      : config.clientOrigins.length === 1
        ? config.clientOrigins[0]
        : config.clientOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

app.get('/api/health', (req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1 }));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/audit-logs', auditLogRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/seed', seedRoutes);

app.use((req, res) => res.status(404).json({ message: 'Not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[error]', err);
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid id' });
  if (err.code === 11000) return res.status(409).json({ message: 'Duplicate key — record already exists' });
  return res.status(500).json({ message: 'Internal server error' });
});

async function start() {
  await connectDb();
  app.listen(config.port, () => {
    console.log(`[server] YIBS Attendance API listening on http://localhost:${config.port}`);
  });

  // Auto-close expired sessions every 30s
  setInterval(async () => {
    try {
      const n = await closeAllExpired();
      if (n > 0) console.log(`[server] auto-closed ${n} expired session(s)`);
    } catch (err) {
      console.error('[server] auto-close sweep failed:', err.message);
    }
  }, 30 * 1000);
}

start().catch((err) => {
  console.error('[server] failed to start:', err);
  process.exit(1);
});
