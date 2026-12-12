// Consistent API response envelope for every endpoint (spec §7):
//   success: { success: true, message, data? }
//   error:   { success: false, message }
// `data` is omitted when undefined so the Phase 02 health contract stays
// exactly { success: true, message: "BlogSpace API is running" }.

export function sendSuccess(res, { statusCode = 200, message = 'Success', data } = {}) {
  const body = { success: true, message };
  if (data !== undefined) body.data = data;
  return res.status(statusCode).json(body);
}

export function sendError(res, { statusCode = 500, message = 'Internal Server Error' } = {}) {
  return res.status(statusCode).json({ success: false, message });
}
