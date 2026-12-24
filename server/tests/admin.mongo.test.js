// Admin dashboard against a real MongoDB. Runs with MONGO_TESTS=1 (and in GitHub Actions).
process.env.NODE_ENV = 'test';
const os = require('os');
const mongoose = require('mongoose');
const request = require('supertest');

const enabled = process.env.MONGO_TESTS === '1';
const describeIf = enabled ? describe : describe.skip;

describeIf('admin dashboard (real MongoDB)', () => {
  let memoryServer;
  let app;
  let Opportunity;
  let cookie;
  let saveListings;

  beforeAll(async () => {
    let url = process.env.MONGO_TEST_URL;
    if (!url) {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      url = memoryServer.getUri('wiseworld-admin-test');
    }
    await mongoose.connect(url, { dbName: 'wiseworld-admin-test', serverSelectionTimeoutMS: 10000,
      // Jest blocks the driver's own import('os'), which leaves the handshake empty.
      runtimeAdapters: { os } });
    Opportunity = require('../src/models/Opportunity');
    await Opportunity.init();
    const User = require('../src/models/User');
    const config = require('../src/config');
    const { signSession } = require('../src/utils/tokens');
    ({ saveListings } = require('../src/importers'));
    const adminUser = await User.create({
      email: 'admin@example.org',
      passwordHash: 'x',
      firstName: 'Ada',
      surname: 'Admin',
      username: 'adaadmin',
      role: 'admin',
      emailVerified: true,
    });
    cookie = `${config.cookieName}=${signSession(adminUser)}`;
    app = require('../src/app').createApp();
  }, 120000);

  afterAll(async () => {
    if (mongoose.connection.readyState !== 1) return;
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect();
    if (memoryServer) await memoryServer.stop();
  });

  test('an admin can post, edit and delete their own listing', async () => {
    const created = await request(app)
      .post('/api/admin/opportunities')
      .set('Cookie', cookie)
      .send({ title: 'Lab Assistant Summer Placement', type: 'placement', field: 'science', applyUrl: 'jobs@example.org', employerName: 'Acme Bio' })
      .expect(201);
    const { id, slug } = created.body.opportunity;
    expect(created.body.opportunity.source.name).toBe('wiseworld');
    expect(created.body.opportunity.applyUrl).toBe('mailto:jobs@example.org');

    // It shows on the public site straight away.
    await request(app).get(`/api/opportunities/${slug}`).expect(200);

    const edited = await request(app)
      .put(`/api/admin/opportunities/${id}`)
      .set('Cookie', cookie)
      .send({ title: 'Lab Assistant Summer Placement 2027', type: 'placement', field: 'science', applyUrl: 'https://acme.example/jobs', employerName: '' })
      .expect(200);
    expect(edited.body.opportunity.title).toBe('Lab Assistant Summer Placement 2027');
    expect(edited.body.opportunity.employerName).toBeUndefined();

    await request(app).delete(`/api/admin/opportunities/${id}`).set('Cookie', cookie).expect(204);
    await request(app).get(`/api/opportunities/${slug}`).expect(404);
  });

  test('edits and hides on imported listings survive the next import', async () => {
    const advert = (title) => ({
      title,
      type: 'scheme',
      field: 'engineering',
      employerName: 'Northwind',
      applyUrl: 'https://reed.example/1',
      source: { name: 'reed', externalId: 'r-1', attribution: 'Reed' },
    });
    await saveListings('reed', [advert('Graduate Engineering Scheme')], { closeMissing: false });
    const doc = await Opportunity.findOne({ 'source.externalId': 'r-1' });

    await request(app)
      .put(`/api/admin/opportunities/${doc.id}`)
      .set('Cookie', cookie)
      .send({ title: 'Graduate Engineering Scheme (2027 intake)', type: 'scheme', field: 'engineering', applyUrl: 'https://reed.example/1' })
      .expect(200);
    await request(app).delete(`/api/admin/opportunities/${doc.id}`).set('Cookie', cookie).expect(409);

    const run = await saveListings('reed', [advert('Graduate Engineering Scheme')], { closeMissing: false });
    expect(run.locked).toBe(1);
    expect((await Opportunity.findById(doc.id)).title).toBe('Graduate Engineering Scheme (2027 intake)');

    // Hidden stays hidden.
    await request(app).patch(`/api/admin/opportunities/${doc.id}`).set('Cookie', cookie).send({ status: 'removed' }).expect(200);
    await saveListings('reed', [advert('Graduate Engineering Scheme')], { closeMissing: false });
    expect((await Opportunity.findById(doc.id)).status).toBe('removed');

    // Handing it back to the feed lets the next import update it again.
    await request(app).patch(`/api/admin/opportunities/${doc.id}`).set('Cookie', cookie).send({ adminLocked: false }).expect(200);
    await saveListings('reed', [advert('Graduate Engineering Scheme')], { closeMissing: false });
    const after = await Opportunity.findById(doc.id);
    expect(after.title).toBe('Graduate Engineering Scheme');
    expect(after.status).toBe('live');
  });

  test('the overview counts listings and the list can be filtered', async () => {
    const res = await request(app).get('/api/admin/overview').set('Cookie', cookie).expect(200);
    expect(res.body.live.bySource.reed).toBe(1);
    expect(res.body).toHaveProperty('calendar');
    const list = await request(app).get('/api/admin/opportunities?q=engineering&source=reed').set('Cookie', cookie).expect(200);
    expect(list.body.total).toBe(1);
  });
});
