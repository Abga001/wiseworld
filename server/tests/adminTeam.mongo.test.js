// Admin team against a real MongoDB. Runs with MONGO_TESTS=1 (and in GitHub Actions).
process.env.NODE_ENV = 'test';
const os = require('os');
const mongoose = require('mongoose');
const request = require('supertest');

const enabled = process.env.MONGO_TESTS === '1';
const describeIf = enabled ? describe : describe.skip;

describeIf('admin team (real MongoDB)', () => {
  let memoryServer, app, User, cookie, me;

  beforeAll(async () => {
    let url = process.env.MONGO_TEST_URL;
    if (!url) {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      url = memoryServer.getUri('wiseworld-team-test');
    }
    await mongoose.connect(url, { dbName: 'wiseworld-team-test', serverSelectionTimeoutMS: 10000, runtimeAdapters: { os } });
    User = require('../src/models/User');
    await User.init();
    const config = require('../src/config');
    const { signSession } = require('../src/utils/tokens');
    me = await User.create({ email: 'ada@example.org', passwordHash: 'x', firstName: 'Ada', surname: 'Admin', username: 'ada', role: 'admin', emailVerified: true });
    cookie = `${config.cookieName}=${signSession(me)}`;
    app = require('../src/app').createApp();
  }, 120000);

  afterAll(async () => {
    if (mongoose.connection.readyState !== 1) return;
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect();
    if (memoryServer) await memoryServer.stop();
  });

  const form = { firstName: 'Priya', surname: 'Shah', email: 'priya@example.org', password: 'a-long-passphrase' };

  test('an admin registers a new admin who can then log in', async () => {
    const res = await request(app).post('/api/admin/admins').set('Cookie', cookie).send(form).expect(201);
    expect(res.body).toMatchObject({ created: true, admin: { email: 'priya@example.org' } });
    const saved = await User.findOne({ email: 'priya@example.org' });
    expect(saved.role).toBe('admin');
    expect(saved.emailVerified).toBe(true);
    expect(saved.passwordHash).not.toBe(form.password);
    await request(app).post('/api/auth/login').send({ email: form.email, password: form.password }).expect(200);
  });

  test('the same email twice is refused', async () => {
    const res = await request(app).post('/api/admin/admins').set('Cookie', cookie).send(form).expect(409);
    expect(res.body.field).toBe('email');
  });

  test('an existing member is made an admin and keeps their password', async () => {
    await User.create({ email: 'sam@example.org', passwordHash: 'kept', firstName: 'Sam', surname: 'Lee', username: 'sam', role: 'member' });
    const res = await request(app).post('/api/admin/admins').set('Cookie', cookie).send({ ...form, email: 'sam@example.org' }).expect(200);
    expect(res.body.created).toBe(false);
    const sam = await User.findOne({ email: 'sam@example.org' });
    expect(sam.role).toBe('admin');
    expect(sam.passwordHash).toBe('kept');
  });

  test('admins are listed, and access can be removed but not from yourself', async () => {
    const list = await request(app).get('/api/admin/admins').set('Cookie', cookie).expect(200);
    expect(list.body.admins.map((a) => a.email)).toEqual(['ada@example.org', 'priya@example.org', 'sam@example.org']);
    await request(app).delete(`/api/admin/admins/${me._id}`).set('Cookie', cookie).expect(400);
    const sam = list.body.admins.find((a) => a.email === 'sam@example.org');
    await request(app).delete(`/api/admin/admins/${sam.id}`).set('Cookie', cookie).expect(204);
    const after = await User.findById(sam.id);
    expect(after.role).toBe('member');
    expect(after.tokenVersion).toBe(1);
  });

  test('members cannot use it', async () => {
    const config = require('../src/config');
    const { signSession } = require('../src/utils/tokens');
    const member = await User.findOne({ email: 'sam@example.org' });
    await request(app).post('/api/admin/admins').set('Cookie', `${config.cookieName}=${signSession(member)}`).send({ ...form, email: 'x@example.org' }).expect(403);
  });
});
