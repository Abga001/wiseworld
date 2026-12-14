// Add or update the starter calendar dates:  npm run seed:calendar
// Safe to run again: entries are matched by their key, so nothing is duplicated.
const mongoose = require('mongoose');
const config = require('../config');
const CalendarEntry = require('../models/CalendarEntry');
const { seedCalendar } = require('../services/calendar');

async function main() {
  await mongoose.connect(config.mongoUrl);
  await CalendarEntry.init();
  const result = await seedCalendar();
  const total = await CalendarEntry.countDocuments({});
  console.log(`[calendar] added ${result.added}, updated ${result.updated}. Entries now: ${total}`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('[calendar] failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
