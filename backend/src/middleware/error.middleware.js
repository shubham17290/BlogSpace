import { sendError } from '../utils/apiResponse.js';

/** 404 for any unmatched route, in the standard envelope (never HTML). */
export function notFoundHandler(req, res) {
  sendError(res, {
    statusCode: 404,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function isBodyParseError(err) {
  return err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && 'body' in err);
}

function resolveStatusCode(err) {
  const candidate = err?.statusCode ?? err?.status;
  return Number.isInteger(candidate) && candidate >= 400 && candidate <= 599 ? candidate : 500;
}

/**
 * Centralized error handler (must be registered last, 4-argument shape).
 * - Malformed JSON bodies → 400 "Invalid JSON in request body"
 * - Errors carrying a 4xx/5xx status keep their status + message
 * - 5xx messages are generic in production; stacks are never sent
 * - If headers are already sent, delegates to Express's default handler
 */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (isBodyParseError(err)) {
    return sendError(res, { statusCode: 400, message: 'Invalid JSON in request body' });
  }

  const statusCode = resolveStatusCode(err);
  const nodeEnv = req.app?.locals?.nodeEnv || process.env.NODE_ENV || 'development';

  if (statusCode >= 500) {
    if (nodeEnv !== 'test') console.error(err);
    const message =
      nodeEnv === 'production' ? 'Internal Server Error' : err?.message || 'Internal Server Error';
    return sendError(res, { statusCode, message });
  }

  return sendError(res, { statusCode, message: err?.message || 'Request failed' });
}
