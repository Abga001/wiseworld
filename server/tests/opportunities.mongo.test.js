// Importer saving and search against a real MongoDB. Runs with MONGO_TESTS=1
// (npm run test:mongo, and in GitHub Actions).
process.env.NODE_ENV = 'test';
const fs = require('fs');
const path = require('path');
const os = require('os');
const mongoose = require('mongoose');
const request = require('supertest');

const enabled = process.env.MONGO_TESTS === '1';
const describeIf = enabled ? describe : describe.skip;

describeIf('opportunities (real MongoDB)', () => {
  let memoryServer;
  let Opportunity;
  let saveListings;
  let closeExpired;
  let app;
  let nhsItems;
  let adzunaItems;

  beforeAll(async () => {
    let url = process.env.MONGO_TEST_URL;
    if (!url) {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      url = memoryServer.getUri('wiseworld-opps-test');
    }
    // Each test file uses its own database, so they never see each other's data.
    await mongoose.connect(url, { dbName: 'wiseworld-opps-test', serverSelectionTimeoutMS: 10000,
      // Jest blocks the driver's own import('os'), which leaves the handshake empty.
      runtimeAdapters: { os } });
    Opportunity = require('../src/models/Opportunity');
    await Opportunity.init();
    ({ saveListings, closeExpired } = require('../src/importers'));
    app = require('../src/app').createApp();

    const { parseNhsXml, normalizeNhsVacancy } = require('../src/importers/nhs');
    const { normalizeAdzunaJob } = require('../src/importers/adzuna');
    const xml = fs.readFileSync(path.join(__dirname, 'fixtures/nhs-page1.xml'), 'utf8');
    nhsItems = parseNhsXml(xml).vacancies.map(normalizeNhsVacancy);
    const json = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/adzuna-page1.json'), 'utf8'));
    adzunaItems = json.results.map((j) => normalizeAdzunaJob(j, 'it-jobs'));
  }, 120000);

  afterAll(async () => {
    if (mongoose.connection.readyState !== 1) return;
    await mongoose.disconnect();
    if (memoryServer) await memoryServer.stop();
  });

  beforeEach(() => Opportunity.deleteMany({}));

  test('saving twice updates instead of duplicating, and past closing dates are closed', async () => {
    const first = await saveListings('nhs', nhsItems);
    expect(first).toMatchObject({ fetched: 3, inserted: 3 });
    const again = await saveListings('nhs', nhsItems);
    expect(again.inserted).toBe(0);
    expect(await Opportunity.countDocuments()).toBe(3);
    const consultant = await Opportunity.findOne({ title: 'Consultant Cardiologist' });
    expect(consultant.status).toBe('closed');
  });

  test('listings that vanish from a feed are closed, other sources untouched', async () => {
    await saveListings('nhs', nhsItems);
    await saveListings('adzuna', adzunaItems);
    // Seen again soon after: still within the grace period, so nothing closes.
    const soon = await saveListings('nhs', nhsItems.slice(0, 1), { runStartedAt: new Date(Date.now() + 1000) });
    expect(soon.closedMissing).toBe(0);
    // Not seen for over 21 days: now it closes.
    const result = await saveListings('nhs', nhsItems.slice(0, 1), { runStartedAt: new Date(Date.now() + 22 * 864e5) });
    expect(result.closedMissing).toBe(1);
    expect(await Opportunity.countDocuments({ 'source.name': 'adzuna', status: 'live' })).toBe(2);
  });

  test('an empty feed never closes everything', async () => {
    await saveListings('adzuna', adzunaItems);
    const result = await saveListings('adzuna', [], { runStartedAt: new Date(Date.now() + 1000) });
    expect(result.closedMissing).toBe(0);
    expect(await Opportunity.countDocuments({ status: 'live' })).toBe(2);
  });

  test('closeExpired closes listings past their closing date', async () => {
    await saveListings('nhs', nhsItems);
    await Opportunity.updateOne({ title: /Trainee Pharmacist/ }, { $set: { closingDate: new Date('2020-01-01') } });
    expect(await closeExpired()).toBe(1);
  });

  test('search finds live listings by text, filters and location', async () => {
    await saveListings('nhs', nhsItems);
    await saveListings('adzuna', adzunaItems);

    const all = await request(app).get('/api/opportunities').expect(200);
    expect(all.body.total).toBe(4); // consultant post is closed

    const nurse = await request(app).get('/api/opportunities?q=nurse').expect(200);
    expect(nurse.body.items[0].title).toMatch(/Staff Nurse/);

    const tech = await request(app).get('/api/opportunities?field=computing&location=manchester').expect(200);
    expect(tech.body.items.map((i) => i.employerName)).toEqual(['Kestrel Data Ltd']);

    const visa = await request(app).get('/api/opportunities?visa=1').expect(200);
    expect(visa.body.total).toBe(2);

    const intern = await request(app).get('/api/opportunities?type=internship&remote=1').expect(200);
    expect(intern.body.items[0].title).toBe('Summer Data Science Intern');

    const slug = all.body.items[0].slug;
    const one = await request(app).get(`/api/opportunities/${slug}`).expect(200);
    expect(one.body.opportunity.applyUrl).toMatch(/^https:/);
  });
});
