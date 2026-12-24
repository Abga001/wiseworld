const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const { clientIp } = require('../utils/clientIp');

const config = require('../config');
const User = require('../models/User');
const email = require('../services/email');
const { validate } = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { HttpError, asyncHandler } = require('../utils/errors');
const {
  createOneTimeToken,
  hashToken,
  signSession,
  sessionCookieOptions,
} = require('../utils/tokens');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => config.isTest,
  // Count attempts per visitor; Azure adds a port to the address, so strip it first.
  keyGenerator: (req) => ipKeyGenerator(clientIp(req)),
  message: { error: 'Too many attempts. Please wait a few minutes and try again.', code: 'RATE_LIMITED' },
});
router.use(authLimiter);

// ---------- schemas ----------

const emailField = z.email({ error: 'Enter a valid email address.' }).trim().toLowerCase();
const passwordField = z
  .string({ error: 'Enter a password.' })
  .min(8, { error: 'Use at least 8 characters for your password.' })
  .max(128, { error: 'That password is too long.' });
const nameField = (label) =>
  z.string({ error: `Enter your ${label}.` }).trim().min(1, { error: `Enter your ${label}.` }).max(60);

const registerSchema = z.object({
  firstName: nameField('first name'),
  surname: nameField('surname'),
  email: emailField,
  password: passwordField,
  field: z.enum(User.FIELDS, { error: 'Choose your field.' }).optional(),
  inviteCode: z.string().trim().optional(),
});

const loginSchema = z.object({
  email: emailField,
  password: z.string({ error: 'Enter your password.' }).min(1, { error: 'Enter your password.' }),
});

const emailOnlySchema = z.object({ email: emailField });
const tokenSchema = z.object({ token: z.string().min(10, { error: 'This link is not valid.' }) });
const changePasswordSchema = z.object({
  currentPassword: z.string({ error: 'Enter your current password.' }).min(1, { error: 'Enter your current password.' }),
  newPassword: passwordField,
});
const resetSchema = z.object({
  token: z.string().min(10, { error: 'This link is not valid.' }),
  password: passwordField,
});

const profileSchema = z
  .object({
    firstName: nameField('first name'),
    surname: nameField('surname'),
    headline: z.string().trim().max(120),
    bio: z.string().trim().max(1000),
    field: z.enum(User.FIELDS),
    specialism: z.string().trim().max(80),
    degree: z.string().trim().max(120),
    institution: z.string().trim().max(120),
    gradYear: z.coerce.number().int().min(1950).max(2100),
    skills: z.array(z.string().trim().min(1).max(40)).max(30),
    city: z.string().trim().max(80),
    country: z.string().trim().max(80),
    openToRemote: z.boolean(),
    rightToWork: z.enum(User.RIGHT_TO_WORK),
    dmPolicy: z.enum(['everyone', 'followers', 'nobody']),
    completeOnboarding: z.boolean(),
  })
  .partial()
  .strict();

// ---------- helpers ----------

async function uniqueUsername(firstName, surname) {
  const base =
    `${firstName}${surname}`
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 20) || 'member';
  for (let i = 0; i < 6; i += 1) {
    const candidate = `${base}${Math.floor(1000 + Math.random() * 9000)}`;
    // eslint-disable-next-line no-await-in-loop
    if (!(await User.exists({ username: candidate }))) return candidate;
  }
  return `${base}${Date.now().toString(36)}`;
}

async function issueVerifyToken(user) {
  const { token, hash } = createOneTimeToken();
  user.emailVerifyTokenHash = hash;
  user.emailVerifyExpires = new Date(Date.now() + config.verifyTokenHours * 60 * 60 * 1000);
  await user.save();
  await email.sendVerifyEmail(user, token);
}

function startSession(res, user) {
  res.cookie(config.cookieName, signSession(user), sessionCookieOptions());
}

const CHECK_EMAIL = {
  message: 'Check your email for a link to confirm your account.',
};

// ---------- routes ----------

router.post(
  '/register',
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { firstName, surname, password, field, inviteCode } = req.body;
    const address = req.body.email;

    if (!config.signupOpen) {
      throw new HttpError(403, 'Sign-up is closed for now. You can still browse everything without an account.', 'SIGNUP_CLOSED');
    }
    if (config.inviteOnly) {
      const code = (inviteCode || '').toUpperCase();
      if (!config.inviteCodes.includes(code)) {
        throw new HttpError(403, 'WiseWorld is invite-only right now. Check your invite code.', 'INVITE_REQUIRED');
      }
    }

    // Same reply whether or not the email is taken, so nobody can probe for accounts.
    const existing = await User.findOne({ email: address });
    if (existing) {
      if (existing.emailVerified) await email.sendAlreadyRegisteredEmail(existing);
      else await issueVerifyToken(existing);
      return res.status(201).json(CHECK_EMAIL);
    }

    const user = new User({
      email: address,
      passwordHash: await bcrypt.hash(password, 12),
      firstName,
      surname,
      field,
      username: await uniqueUsername(firstName, surname),
    });
    await issueVerifyToken(user);
    return res.status(201).json(CHECK_EMAIL);
  })
);

router.post(
  '/verify-email',
  validate(tokenSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({
      emailVerifyTokenHash: hashToken(req.body.token),
      emailVerifyExpires: { $gt: new Date() },
    }).select('+emailVerifyTokenHash +emailVerifyExpires');

    if (!user) {
      throw new HttpError(400, 'This link has expired or already been used. Request a new one below.', 'TOKEN_INVALID');
    }
    user.emailVerified = true;
    user.emailVerifyTokenHash = undefined;
    user.emailVerifyExpires = undefined;
    user.lastActiveAt = new Date();
    await user.save();

    startSession(res, user);
    return res.json({ user: user.toSelf() });
  })
);

router.post(
  '/resend-verification',
  validate(emailOnlySchema),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email });
    if (user && !user.emailVerified) await issueVerifyToken(user);
    return res.json({ message: 'If that account needs confirming, we have sent a new link.' });
  })
);

router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email });
    const ok = user ? await bcrypt.compare(req.body.password, user.passwordHash) : false;
    if (!ok) throw new HttpError(401, 'That email and password don’t match.', 'INVALID_CREDENTIALS');
    if (user.status !== 'active') {
      throw new HttpError(403, 'This account has been suspended. Contact support if you think this is a mistake.', 'SUSPENDED');
    }
    if (!user.emailVerified) {
      throw new HttpError(403, 'Please confirm your email first. We can send you a new link.', 'EMAIL_NOT_VERIFIED');
    }
    user.lastActiveAt = new Date();
    await user.save();
    startSession(res, user);
    return res.json({ user: user.toSelf() });
  })
);

router.post('/logout', (_req, res) => {
  const { maxAge, ...opts } = sessionCookieOptions();
  res.clearCookie(config.cookieName, opts);
  res.json({ message: 'Logged out.' });
});

router.post(
  '/forgot-password',
  validate(emailOnlySchema),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email });
    if (user && user.status === 'active') {
      const { token, hash } = createOneTimeToken();
      user.passwordResetTokenHash = hash;
      user.passwordResetExpires = new Date(Date.now() + config.resetTokenMinutes * 60 * 1000);
      await user.save();
      await email.sendResetEmail(user, token);
    }
    return res.json({ message: 'If an account uses that email, we have sent a reset link.' });
  })
);

router.post(
  '/reset-password',
  validate(resetSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({
      passwordResetTokenHash: hashToken(req.body.token),
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetTokenHash +passwordResetExpires');

    if (!user) {
      throw new HttpError(400, 'This reset link has expired or already been used. Request a new one.', 'TOKEN_INVALID');
    }
    user.passwordHash = await bcrypt.hash(req.body.password, 12);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    user.emailVerified = true; // they proved they own the inbox
    user.tokenVersion = (user.tokenVersion || 0) + 1; // signs out every other session
    await user.save();

    startSession(res, user);
    return res.json({ user: user.toSelf() });
  })
);

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toSelf() });
});

// Logged-in users change their password by confirming the current one.
// Signs out every other device, and keeps this one signed in.
router.post(
  '/change-password',
  requireAuth,
  validate(changePasswordSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    const ok = user ? await bcrypt.compare(req.body.currentPassword, user.passwordHash) : false;
    if (!ok) {
      const err = new HttpError(400, "That isn't your current password.", 'WRONG_PASSWORD');
      err.field = 'currentPassword';
      throw err;
    }
    if (req.body.currentPassword === req.body.newPassword) {
      const err = new HttpError(400, 'Choose a password different from your current one.', 'SAME_PASSWORD');
      err.field = 'newPassword';
      throw err;
    }
    user.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    startSession(res, user);
    return res.json({ message: 'Password changed.' });
  })
);

router.patch(
  '/me',
  requireAuth,
  validate(profileSchema),
  asyncHandler(async (req, res) => {
    const { completeOnboarding, ...updates } = req.body;
    Object.assign(req.user, updates);
    if (completeOnboarding && !req.user.onboardedAt) req.user.onboardedAt = new Date();
    await req.user.save();
    res.json({ user: req.user.toSelf() });
  })
);

module.exports = router;
