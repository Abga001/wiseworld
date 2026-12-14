// Give an existing account admin rights:  npm run make-admin -- you@example.com
// Admins can add and edit calendar dates at /admin/calendar.
const mongoose = require('mongoose');
const config = require('../config');
const User = require('../models/User');

async function main() {
  const email = String(process.argv[2] || '').trim().toLowerCase();
  if (!email.includes('@')) {
    console.error('Usage: npm run make-admin -- you@example.com');
    process.exit(1);
  }
  await mongoose.connect(config.mongoUrl);
  const res = await User.updateOne({ email }, { $set: { role: 'admin' } });
  if (!res.matchedCount) console.error(`[admin] No account found for ${email}. Sign up on the site first.`);
  else console.log(`[admin] ${email} is now an admin. Refresh the site to see the admin pages.`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('[admin] failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
