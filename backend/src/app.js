import cors from 'cors';
import express from 'express';
import { loadConfig } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import blogRoutes from './routes/blog.routes.js';
import healthRoutes from './routes/health.routes.js';

/**
 * Builds the Express app without listening, so tests can bind an
 * ephemeral port. `overrides` replaces config fields (e.g. in tests).
 *
 * Later phases mount here:
 *   app.use('/api/users', userRoutes);        // Phase 05/06
 *   mutation routes gain auth middleware      // Phase 05/06
 */
export function createApp(overrides = {}) {
  const config = { ...loadConfig(), ...overrides };

  const app = express();
  app.locals.nodeEnv = config.nodeEnv;
  app.disable('x-powered-by');

  app.use(cors({ origin: config.frontendOrigins }));
  app.use(express.json());

  app.use('/api/health', healthRoutes);
  app.use('/api/blogs', blogRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();
