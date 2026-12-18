/**
 * Recursively checks objects/arrays for keys starting with '$' or containing '.'
 * to block MongoDB query operator injection (PRD NFR-S7).
 */
function hasUnsafeMongoKey(value) {
  if (!value || typeof value !== 'object') {
    return false;
  }

  if (Array.isArray(value)) {
    return value.some(hasUnsafeMongoKey);
  }

  return Object.keys(value).some((key) => {
    if (key.startsWith('$') || key.includes('.')) {
      return true;
    }
    return hasUnsafeMongoKey(value[key]);
  });
}

function sanitizeMiddleware(req, res, next) {
  if (
    hasUnsafeMongoKey(req.body) ||
    hasUnsafeMongoKey(req.query) ||
    hasUnsafeMongoKey(req.params)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Request contains disallowed operator keys.',
      errors: [],
    });
  }
  return next();
}

module.exports = { sanitizeMiddleware, hasUnsafeMongoKey };
