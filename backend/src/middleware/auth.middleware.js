import { ApiError } from '../utils/ApiError.js';
import { sendError } from '../utils/apiResponse.js';

/** Extract the token from an `Authorization: Bearer <token>` header. */
export function extractBearerToken(headerValue) {
  if (typeof headerValue !== 'string') return null;
  const match = /^Bearer\s+(\S+)$/i.exec(headerValue.trim());
  return match ? match[1] : null;
}

/**
 * Builds a require-auth middleware around an injected token verifier
 * `(token) => Promise<{id, email, name}>`. Identity always comes from
 * the verifier (Supabase Auth server in production) — never from
 * client-supplied user ids in headers or bodies.
 *
 * Responses (standard envelope): 401 missing/invalid token,
 * 503 when no verifier is configured.
 */
export function createRequireAuth(verifyToken) {
  return async (req, res, next) => {
    if (typeof verifyToken !== 'function') {
      return sendError(res, {
        statusCode: 503,
        message: 'Authentication is not configured on the server',
      });
    }

    const token = extractBearerToken(req.headers?.authorization);
    if (!token) {
      return sendError(res, { statusCode: 401, message: 'Authentication required' });
    }

    try {
      req.user = await verifyToken(token);
      return next();
    } catch (err) {
      if (err instanceof ApiError) {
        return sendError(res, { statusCode: err.statusCode, message: err.message });
      }
      return sendError(res, { statusCode: 401, message: 'Invalid or expired token' });
    }
  };
}
