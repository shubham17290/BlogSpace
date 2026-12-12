import cors from 'cors';
import express from 'express';
import { loadConfig } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import { verifySupabaseToken } from './config/supabase.js';
import { createRequireAuth } from './middleware/auth.middleware.js';
import { createBlogRouter } from './routes/blog.routes.js';
import healthRoutes from './routes/health.routes.js';
import { createUserRouter } from './routes/user.routes.js';
import { createBlogService } from './services/blog.service.js';
import { createFileStorage } from './utils/fileStorage.js';
import { createSupabaseStorage } from './utils/supabaseStorage.js';

/**
 * Builds the Express app without listening, so tests can bind an
 * ephemeral port. `overrides` replaces config fields (e.g. in tests).
 *
 * Phase 05 mounts /api/users behind token verification; Phase 06
 * additionally protects blog mutations with the same middleware
 * (reads stay public). Tests inject `authVerifier` (or null for
 * "unconfigured") instead of calling the real Supabase Auth server.
 */
export function createApp(overrides = {}) {
  const config = { ...loadConfig(), ...overrides };

  // Phase 04: blogs persist to dataFilePath (default backend/data/data.json).
  // Production/serverless sets BLOG_STORAGE=supabase to persist to the
  // blogspace_blogs Postgres table instead (no writable disk needed).
  // Tests inject `blogService` (or `storage`) bound to a temp file.
  const defaultStorage =
    config.storageDriver === 'supabase'
      ? createSupabaseStorage({
          supabaseUrl: config.supabaseUrl,
          supabaseKey: config.supabaseKey,
          storageEmail: config.supabaseStorageEmail,
          storagePassword: config.supabaseStoragePassword,
        })
      : createFileStorage(config.dataFilePath);
  const blogService =
    overrides.blogService ?? createBlogService(overrides.storage ?? defaultStorage);

  const app = express();
  app.locals.nodeEnv = config.nodeEnv;
  app.locals.blogService = blogService;
  app.disable('x-powered-by');

  app.use(cors({ origin: config.frontendOrigins }));
  app.use(express.json());

  const verifyToken = Object.prototype.hasOwnProperty.call(overrides, 'authVerifier')
    ? overrides.authVerifier
    : (token) => verifySupabaseToken(token);

  const requireAuth = createRequireAuth(verifyToken);

  app.use('/api/health', healthRoutes);
  app.use('/api/blogs', createBlogRouter(requireAuth));
  app.use('/api/users', createUserRouter(requireAuth));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();
