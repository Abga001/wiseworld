// Print a password reset link without sending an email:  npm run reset-link -- you@example.com
// For when email is not set up yet. Anyone with the link can set the password, so keep it private.
const mongoose = require('mongoose');
const config = require('../config');
const User = require('../models/User');
const { createOneTimeToken } = require('../utils/tokens');

(async () => {
  const email = String(process.argv[2] || '').trim().toLowerCase();
  if (!email.includes('@')) throw new Error('Usage: npm run reset-link -- you@example.com');
  await mongoose.connect(config.mongoUrl);
  const user = await User.findOne({ email });
  if (!user) throw new Error(`No account uses ${email}. See who the admins are with: npm run admins`);
  const { token, hash } = createOneTimeToken();
  user.passwordResetTokenHash = hash;
  user.passwordResetExpires = new Date(Date.now() + config.resetTokenMinutes * 60 * 1000);
  await user.save();
  console.log(`[reset] Open this link within ${config.resetTokenMinutes} minutes to choose a new password for ${email}:`);
  console.log(`${config.clientUrl}/reset?token=${token}`);
  await mongoose.disconnect();
})().catch(async (err) => {
  console.error('[reset] failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
