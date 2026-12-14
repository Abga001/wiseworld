const mongoose = require('mongoose');
const config = require('./config');
const { createApp } = require('./app');
const Opportunity = require('./models/Opportunity');
const { scheduleImports } = require('./importers');
const { seedCalendar } = require('./services/calendar');

async function start() {
  await mongoose.connect(config.mongoUrl);
  console.log(`[db] connected`);
  await Opportunity.init(); // builds search indexes on first run
  const seeded = await seedCalendar({ onlyIfEmpty: true });
  if (!seeded.skipped) console.log(`[calendar] added ${seeded.added} starter dates`);

  const app = createApp();
  app.listen(config.port, () => {
    console.log(`[api] ${config.appName} API listening on http://localhost:${config.port}`);
    if (!config.email.smtpUrl) console.log('[email] No SMTP_URL set: emails will print here instead.');
  });
  scheduleImports();
}

start().catch((err) => {
  console.error('[api] failed to start:', err.message);
  process.exit(1);
});
