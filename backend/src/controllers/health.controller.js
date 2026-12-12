import { sendSuccess } from '../utils/apiResponse.js';

/** GET /api/health — liveness probe (Phase 02 contract). */
export function getHealth(req, res) {
  sendSuccess(res, { message: 'BlogSpace API is running' });
}
