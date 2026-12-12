import cors from 'cors';
import express from 'express';
import { loadConfig } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import healthRoutes from './routes/health.routes.js';

/**
 * Builds the Express app without listening, so tests can bind an
 * ephemeral port. `overrides` replaces config fields (e.g. in tests).
 *
 * Phase 03 mounts the blog/user routers here:
 *   app.use('/api/blogs', blogRoutes);
 *   app.use('/api/users', userRoutes);
 */
export function createApp(overrides = {}) {
  const config = { ...loadConfig(), ...overrides };

  const app = express();
  app.locals.nodeEnv = config.nodeEnv;
  app.disable('x-powered-by');

  app.use(cors({ origin: config.frontendOrigins }));
  app.use(express.json());

  app.use('/api/health', healthRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();
