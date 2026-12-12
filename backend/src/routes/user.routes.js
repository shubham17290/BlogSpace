import { Router } from 'express';
import { getMe } from '../controllers/user.controller.js';

/** User routes; `requireAuth` is injected by createApp (Phase 05). */
export function createUserRouter(requireAuth) {
  const router = Router();
  router.get('/me', requireAuth, getMe);
  return router;
}
