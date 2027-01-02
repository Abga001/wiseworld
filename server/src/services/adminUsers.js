// Admin team: list admins, register a new admin, and remove admin access.
// Only existing admins can do this (the routes sit behind requireAdmin), so there is
// no public way to become an admin.
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const User = require('../models/User');
const { HttpError } = require('../utils/errors');

const name = (label) => z.string({ error: `Enter their ${label}.` }).trim().min(1, { error: `Enter their ${label}.` }).max(60, { error: `That ${label} is too long.` });

const adminInput = z.object({
  firstName: name('first name'),
  surname: name('surname'),
  email: z.string({ error: 'Enter their email address.' }).trim().toLowerCase().pipe(z.email({ error: 'Enter a valid email address.' })),
  password: z
    .string({ error: 'Enter a password.' })
    .min(10, { error: 'Use at least 10 characters for an admin password.' })
    .max(128, { error: 'That password is too long.' }),
});

const toAdminCard = (u) => ({
  id: String(u._id),
  firstName: u.firstName,
  surname: u.surname,
  email: u.email,
  since: u.createdAt,
  lastActiveAt: u.lastActiveAt || null,
});

async function uniqueUsername(email) {
  const base = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || 'admin';
  let candidate = base;
  for (let i = 2; await User.exists({ username: candidate }); i += 1) candidate = `${base}${i}`;
  return candidate;
}

async function listAdmins() {
  const docs = await User.find({ role: 'admin' }).sort({ createdAt: 1 }).lean();
  return docs.map(toAdminCard);
}

/**
 * Register an admin. A new email gets a new account; an existing member is made an admin
 * (their own password stays, and the one typed here is ignored).
 */
async function registerAdmin({ firstName, surname, email, password }) {
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role === 'admin') {
      const err = new HttpError(409, 'That person is already an admin.', 'ALREADY_ADMIN');
      err.field = 'email';
      throw err;
    }
    existing.role = 'admin';
    existing.emailVerified = true;
    if (existing.status !== 'active') existing.status = 'active';
    if (!existing.onboardedAt) existing.onboardedAt = new Date();
    await existing.save();
    return { admin: toAdminCard(existing), created: false };
  }
  const user = await User.create({
    email,
    passwordHash: await bcrypt.hash(password, 12),
    firstName,
    surname,
    username: await uniqueUsername(email),
    role: 'admin',
    emailVerified: true,
    onboardedAt: new Date(),
  });
  return { admin: toAdminCard(user), created: true };
}

/** Take admin access away. They become a member and are logged out everywhere. */
async function removeAdmin(id, actor) {
  if (String(actor._id) === String(id)) throw new HttpError(400, "You can't remove your own admin access.", 'SELF');
  const user = await User.findById(id);
  if (!user || user.role !== 'admin') throw new HttpError(404, 'That admin does not exist.', 'NOT_FOUND');
  if ((await User.countDocuments({ role: 'admin' })) <= 1) throw new HttpError(400, 'There has to be at least one admin.', 'LAST_ADMIN');
  user.role = 'member';
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  return toAdminCard(user);
}

module.exports = { adminInput, listAdmins, registerAdmin, removeAdmin };
