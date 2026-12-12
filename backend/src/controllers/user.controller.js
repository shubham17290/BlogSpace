import { sendSuccess } from '../utils/apiResponse.js';

/** GET /api/users/me — the verified current user (set by requireAuth). */
export function getMe(req, res) {
  sendSuccess(res, { message: 'Current user retrieved successfully', data: req.user });
}
