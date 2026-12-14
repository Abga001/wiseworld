const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config');

/** A random one-time token for email links, plus the hash we store. */
function createOneTimeToken() {
  const token = crypto.randomBytes(32).toString('hex');
  return { token, hash: hashToken(token) };
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function signSession(user) {
  return jwt.sign({ sub: String(user._id), v: user.tokenVersion || 0 }, config.jwtSecret, {
    expiresIn: `${config.sessionDays}d`,
  });
}

function verifySession(token) {
  return jwt.verify(token, config.jwtSecret);
}

function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: config.isProd,
    sameSite: 'lax',
    maxAge: config.sessionDays * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

module.exports = { createOneTimeToken, hashToken, signSession, verifySession, sessionCookieOptions };
