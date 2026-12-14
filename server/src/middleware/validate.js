const { HttpError } = require('../utils/errors');

/** Validates req.body against a zod schema and replaces it with the parsed value. */
const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body || {});
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue.path.join('.');
    const err = new HttpError(400, issue.message, 'VALIDATION_ERROR');
    err.field = field || undefined;
    return next(err);
  }
  req.body = result.data;
  return next();
};

module.exports = { validate };
