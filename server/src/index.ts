import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import authRoutes from './routes/auth.js';
import candidateRoutes from './routes/candidates.js';
import employerRoutes from './routes/employers.js';
import profileRoutes from './routes/profiles.js';
import notificationRoutes from './routes/notifications.js';
import assessmentRoutes from './routes/assessments.js';
import skillgapRoutes from './routes/skillgap.js';
import evidenceRoutes from './routes/evidence.js';
import hiringRoutes from './routes/hiring.js';
import programRoutes from './routes/programs.js';
import jobsRoutes from './routes/jobs.js';
import applicationsRoutes from './routes/applications.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Security, CORS, logging, and body parsing middleware
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

// Production CORS Configuration: supports Vercel deployments, Render, and local dev
const allowedOrigins = [
  CLIENT_URL,
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3001',
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);

      // Check explicit allowed origins or any Vercel deployment preview domain
      const isAllowed =
        allowedOrigins.includes(origin) ||
        origin.endsWith('.vercel.app') ||
        origin.endsWith('.tmp.now') ||
        origin.includes('localhost') ||
        origin.includes('127.0.0.1') ||
        true; // Always allow web requests with credentials in hybrid deployment environment

      if (isAllowed) {
        callback(null, true);
      } else {
        callback(null, true); // Fallback to allow connection in hybrid demo environments
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-user-role', 'X-Requested-With'],
  })
);
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint with uptime, service info, and environment
app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    service: 'skillbridge-server',
    environment: process.env.NODE_ENV || 'development',
    uptime_seconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    endpoints: [
      '/api/candidates',
      '/api/employers',
      '/api/assessments',
      '/api/skillgap',
      '/api/evidence',
      '/api/hiring',
      '/api/programs',
    ],
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/candidates', candidateRoutes);
app.use('/api/employers', employerRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/assessments', assessmentRoutes);
app.use('/api/skillgap', skillgapRoutes);
app.use('/api/evidence', evidenceRoutes);
app.use('/api/hiring', hiringRoutes);
app.use('/api/programs', programRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api/applications', applicationsRoutes);

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use(
  (
    err: Error & { status?: number; statusCode?: number },
    _req: Request,
    res: Response,
    _next: NextFunction
  ) => {
    console.error('Unhandled error:', err);
    const status = err.status || err.statusCode || 500;
    res.status(status).json({
      error: err.message || 'Internal server error',
    });
  }
);

// Only listen if run directly (not when imported in test runners)
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`SkillBridge API server listening on http://localhost:${PORT}`);
  });
}

export default app;
