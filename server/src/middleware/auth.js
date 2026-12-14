const config = require('../config');
const User = require('../models/User');
const { verifySession } = require('../utils/tokens');
const { HttpError } = require('../utils/errors');

function readToken(req) {
  const header = req.get('authorization') || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  return req.cookies ? req.cookies[config.cookieName] : undefined;
}

/** Loads req.user when a valid session is present; never blocks the request. */
async function loadUser(req, _res, next) {
  const token = readToken(req);
  if (!token) return next();
  try {
    const payload = verifySession(token);
    const user = await User.findById(payload.sub);
    if (user && user.status === 'active' && (user.tokenVersion || 0) === payload.v) {
      req.user = user;
    }
  } catch {
    // expired or tampered token: treat as signed out
  }
  return next();
}

function requireAuth(req, _res, next) {
  if (!req.user) return next(new HttpError(401, 'Please log in to do that.', 'AUTH_REQUIRED'));
  return next();
}

function requireAdmin(req, _res, next) {
  if (!req.user) return next(new HttpError(401, 'Please log in to do that.', 'AUTH_REQUIRED'));
  if (req.user.role !== 'admin') return next(new HttpError(403, 'Admins only.', 'FORBIDDEN'));
  return next();
}

module.exports = { loadUser, requireAuth, requireAdmin };
