import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import agentsRoutes from './modules/agents/agents.routes';
import auditRoutes from './modules/audit/audit.routes';
import authRoutes from './modules/auth/auth.routes';
import dashboardRoutes from './modules/dashboard/dashboard.routes';
import incidentsRoutes from './modules/incidents/incidents.routes';
import masterRoutes from './modules/master/master.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import officersRoutes from './modules/officers/officers.routes';
import operationsRoutes from './modules/operations/operations.routes';
import rolesRoutes from './modules/roles/roles.routes';
import usersRoutes from './modules/users/users.routes';

export function createApp() {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: env.corsOrigin.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Serve uploaded attachments
  app.use('/uploads', express.static(env.uploadDir));

  // Health Check
  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      service: 'aicop-node',
      timestamp: new Date().toISOString(),
    });
  });

  // Feature Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/users', usersRoutes);
  app.use('/api/roles', rolesRoutes);
  app.use('/api/audit', auditRoutes);
  app.use('/api/master', masterRoutes);
  app.use('/api/agents', agentsRoutes);
  app.use('/api/officers', officersRoutes);
  app.use('/api/incidents', incidentsRoutes);
  app.use('/api/operations', operationsRoutes);
  app.use('/api/notifications', notificationsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
