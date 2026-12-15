// Make an admin account:  npm run make-admin -- you@example.com
// Admins add and edit calendar dates at /admin/calendar (log in at /login).
// If the account exists, it becomes an admin and its email counts as confirmed.
// If it doesn't (sign-up is closed on the live site), you're asked for a name and
// password and the account is created here, so no email is needed.
// Run it with MONGO_URL pointing at the database you want to change (e.g. Atlas).
const readline = require('readline');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const config = require('../config');
const User = require('../models/User');

function ask(question, { hidden = false } = {}) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  if (hidden) {
    // Print the question, then hide what's typed.
    rl._writeToOutput = (text) => {
      if (text.includes(question)) rl.output.write(text);
      else if (text.includes('\n') || text.includes('\r')) rl.output.write('\n');
    };
  }
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function uniqueUsername(email) {
  const base = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || 'admin';
  let candidate = base;
  for (let i = 2; await User.exists({ username: candidate }); i += 1) candidate = `${base}${i}`;
  return candidate;
}

async function main() {
  const email = String(process.argv[2] || '').trim().toLowerCase();
  if (!email.includes('@')) {
    console.error('Usage: npm run make-admin -- you@example.com');
    process.exit(1);
  }
  await mongoose.connect(config.mongoUrl);

  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = 'admin';
    existing.emailVerified = true;
    if (!existing.onboardedAt) existing.onboardedAt = new Date();
    await existing.save();
    console.log(`[admin] ${email} is now an admin. Log in at /login.`);
  } else {
    console.log(`[admin] No account for ${email} yet, so let's create one.`);
    const firstName = await ask('First name: ');
    const surname = await ask('Surname: ');
    const password = await ask('Password (at least 10 characters, hidden): ', { hidden: true });
    if (!firstName || !surname || password.length < 10) {
      throw new Error('Need a first name, a surname and a password of at least 10 characters.');
    }
    await User.create({
      email,
      passwordHash: await bcrypt.hash(password, 12),
      firstName,
      surname,
      username: await uniqueUsername(email),
      role: 'admin',
      emailVerified: true,
      onboardedAt: new Date(),
    });
    console.log(`[admin] Created ${email} as an admin. Log in at /login.`);
  }
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('[admin] failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
