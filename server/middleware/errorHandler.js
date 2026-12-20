
/**
 * Central Express error handler returning the standard PRD API error format:
 * { success: false, message: "...", errors: [...] }
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal server error';
  let errors = Array.isArray(err.errors) ? err.errors : [];

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => e.message);
  }

  // Invalid MongoDB ObjectId in URL params
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path || 'identifier'} format`;
    errors = [];
  }

  // Duplicate unique field (e.g. email already registered)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'record';
    message = `An account with this ${field} already exists`;
    errors = [];
  }

  // Malformed JSON request body
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON request body';
    errors = [];
  }

  // Oversized request body
  if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large';
    errors = [];
  }

  // Do not expose unexpected internal server errors to clients
  if (statusCode >= 500) {
    console.error('Server Error:', err);
    message = 'Internal server error. Please try again later.';
    errors = [];
  }

  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
}

module.exports = { errorHandler };
