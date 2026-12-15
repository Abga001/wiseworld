// Calendar seeding and queries against a real MongoDB. Runs with MONGO_TESTS=1
// (npm run test:mongo, and in GitHub Actions).
process.env.NODE_ENV = 'test';
const os = require('os');
const mongoose = require('mongoose');
const request = require('supertest');

const enabled = process.env.MONGO_TESTS === '1';
const describeIf = enabled ? describe : describe.skip;

describeIf('calendar (real MongoDB)', () => {
  let memoryServer;
  let CalendarEntry;
  let seedCalendar;
  let app;

  beforeAll(async () => {
    let url = process.env.MONGO_TEST_URL;
    if (!url) {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      url = memoryServer.getUri('wiseworld-calendar-test');
    }
    // Each test file uses its own database, so they never see each other's data.
    await mongoose.connect(url, { dbName: 'wiseworld-calendar-test', serverSelectionTimeoutMS: 10000,
      // Jest blocks the driver's own import('os'), which leaves the handshake empty.
      runtimeAdapters: { os } });
    CalendarEntry = require('../src/models/CalendarEntry');
    await CalendarEntry.init();
    ({ seedCalendar } = require('../src/services/calendar'));
    app = require('../src/app').createApp();
  }, 120000);

  afterAll(async () => {
    if (mongoose.connection.readyState !== 1) return;
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect();
    if (memoryServer) await memoryServer.stop();
  });

  test('seeding adds the starter dates once and is safe to repeat', async () => {
    const seed = require('../src/data/calendarSeed');
    const first = await seedCalendar({ onlyIfEmpty: true });
    expect(first.added).toBe(seed.length);
    expect((await seedCalendar({ onlyIfEmpty: true })).skipped).toBe(true);
    const again = await seedCalendar();
    expect(again.added).toBe(0);
    expect(await CalendarEntry.countDocuments({})).toBe(seed.length);
  });

  test('the API returns seeded internship dates and a feed', async () => {
    const res = await request(app).get('/api/calendar?from=2026-12-01&to=2027-12-31&type=internship').expect(200);
    expect(res.body.events.length + res.body.rolling.length).toBeGreaterThan(0);
    res.body.events.forEach((e) => expect(e.entry.type).toBe('internship'));
    const feed = await request(app).get('/api/calendar/feed.ics?field=healthcare').expect(200);
    expect(feed.text).toContain('BEGIN:VEVENT');
  });
});
