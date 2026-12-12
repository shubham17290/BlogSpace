/** Error carrying an HTTP status code; the error middleware maps it to
 *  the standard `{ success: false, message }` envelope. */
export class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
  }
}
