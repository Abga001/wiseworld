// Show who can use the dashboard:  npm run admins
const mongoose = require('mongoose');
const config = require('../config');
const User = require('../models/User');

(async () => {
  await mongoose.connect(config.mongoUrl);
  const admins = await User.find({ role: 'admin' }).sort({ createdAt: 1 }).lean();
  if (!admins.length) console.log('[admins] No admins yet. Make one with: npm run make-admin -- you@example.com');
  for (const a of admins) console.log(`[admins] ${a.email}  (${a.firstName} ${a.surname}, ${a.status})`);
  await mongoose.disconnect();
})().catch(async (err) => {
  console.error('[admins] failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
