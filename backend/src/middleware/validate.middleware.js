import { sendError } from '../utils/apiResponse.js';

function isMissing(value) {
  return value === undefined || value === null || (typeof value === 'string' && !value.trim());
}

/**
 * Rejects requests whose JSON body is missing (or has blank) required
 * fields with a 400 envelope listing every missing field.
 * Field-level rules grow with the Phase 03 blog endpoints.
 */
export function validateFields(fields) {
  return (req, res, next) => {
    const body = req.body ?? {};
    const missing = fields.filter((field) => isMissing(body[field]));

    if (missing.length > 0) {
      return sendError(res, {
        statusCode: 400,
        message: `Missing required field(s): ${missing.join(', ')}`,
      });
    }

    return next();
  };
}
