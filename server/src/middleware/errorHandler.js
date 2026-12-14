const config = require('../config');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  // Duplicate key from MongoDB (e.g. a race on the same email).
  if (err && err.code === 11000) {
    return res.status(409).json({ error: 'That already exists.', code: 'DUPLICATE' });
  }
  const status = err.status || 500;
  if (status >= 500 && !config.isTest) console.error(err);
  return res.status(status).json({
    error: status >= 500 ? 'Something went wrong. Please try again.' : err.message,
    code: err.code || (status >= 500 ? 'SERVER_ERROR' : undefined),
    field: err.field,
  });
}

function notFound(_req, res) {
  res.status(404).json({ error: 'Not found.', code: 'NOT_FOUND' });
}

module.exports = { errorHandler, notFound };
