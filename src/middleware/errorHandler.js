/**
 * Fallback middleware for unmatched routes (returns JSON 404 Not Found).
 */
function notFoundHandler(req, res) {
  return res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} does not exist.`,
  });
}

/**
 * Centralized error-handling middleware.
 * Catches malformed JSON payloads (SyntaxError -> 400) and unexpected server/DB errors (500).
 */
function errorHandler(err, req, res, _next) {
  // Handle malformed JSON bodies sent to express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Malformed JSON in request body.',
      details: [err.message],
    });
  }

  const statusCode = err.statusCode || 500;
  if (process.env.NODE_ENV !== 'test') {
    console.error('[API Error]:', err);
  }

  return res.status(statusCode).json({
    error: statusCode === 400 ? 'Bad Request' : 'Internal Server Error',
    message: err.message || 'An unexpected internal server error occurred.',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
