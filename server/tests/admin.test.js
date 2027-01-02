// Admin dashboard: access rules and input checks (no database needed).
process.env.NODE_ENV = 'test';
jest.mock('../src/models/User', () => require('./helpers/fakeUserModel'));
const request = require('supertest');
const { createApp } = require('../src/app');
const { opportunityInput, toUpdate } = require('../src/services/adminOpportunities');

const app = createApp();
const base = {
  title: 'Summer Lab Internship',
  type: 'internship',
  field: 'science',
  applyUrl: 'https://example.org/apply',
};

test('the admin API is closed to visitors', async () => {
  await request(app).get('/api/admin/overview').expect(401);
  await request(app).post('/api/admin/opportunities').send(base).expect(401);
});

test('an email address becomes a mailto link, and other links must be web addresses', () => {
  expect(opportunityInput.parse({ ...base, applyUrl: 'jobs@example.org' }).applyUrl).toBe('mailto:jobs@example.org');
  expect(opportunityInput.safeParse({ ...base, applyUrl: 'javascript:alert(1)' }).success).toBe(false);
  expect(opportunityInput.safeParse({ ...base, applyUrl: 'example.org' }).success).toBe(false);
});

test('salary and dates are checked', () => {
  const salary = opportunityInput.parse({ ...base, salary: { min: '£24,000', max: '28000', period: 'year' } }).salary;
  expect(salary).toMatchObject({ min: 24000, max: 28000, period: 'year' });
  expect(opportunityInput.safeParse({ ...base, salary: { min: 30000, max: 20000 } }).success).toBe(false);
  expect(opportunityInput.safeParse({ ...base, closingDate: '31/01/2027' }).success).toBe(false);
  expect(opportunityInput.safeParse({ ...base, type: 'director' }).success).toBe(false);
});

test('blank boxes clear old values, and closing dates end that day in London', () => {
  const { set, unset } = toUpdate(opportunityInput.parse({ ...base, employerName: '', closingDate: '2027-01-31' }));
  expect(unset).toHaveProperty('employerName');
  expect(set.closingDate.toISOString()).toBe('2027-01-31T22:59:00.000Z');
  expect(set.entryLevel).toBe(true); // internships count as early-career
});

describe('admin team', () => {
  const { adminInput } = require('../src/services/adminUsers');
  const good = { firstName: 'Priya', surname: 'Shah', email: ' Priya@Example.org ', password: 'a-long-passphrase' };

  test('only admins can list or register admins', async () => {
    await request(app).get('/api/admin/admins').expect(401);
    await request(app).post('/api/admin/admins').send(good).expect(401);
    await request(app).delete('/api/admin/admins/64b000000000000000000000').expect(401);
  });

  test('the register form is checked', () => {
    expect(adminInput.parse(good).email).toBe('priya@example.org');
    expect(adminInput.safeParse({ ...good, password: 'short' }).success).toBe(false);
    expect(adminInput.safeParse({ ...good, email: 'not-an-email' }).success).toBe(false);
    expect(adminInput.safeParse({ ...good, firstName: '  ' }).success).toBe(false);
  });
});

describe('admin team: register and remove (in-memory users)', () => {
  const User = require('../src/models/User');
  const config = require('../src/config');
  const { signSession } = require('../src/utils/tokens');
  let cookie, me;
  const form = { firstName: 'Priya', surname: 'Shah', email: 'priya@example.org', password: 'a-long-passphrase' };

  beforeAll(async () => {
    await User.deleteMany();
    me = await User.create({ email: 'ada@example.org', passwordHash: 'x', firstName: 'Ada', surname: 'Admin', username: 'ada', role: 'admin', emailVerified: true });
    cookie = `${config.cookieName}=${signSession(me)}`;
  });

  test('registers a new admin who can log in straight away', async () => {
    const res = await request(app).post('/api/admin/admins').set('Cookie', cookie).send(form).expect(201);
    expect(res.body).toMatchObject({ created: true, admin: { email: 'priya@example.org', firstName: 'Priya' } });
    const saved = await User.findOne({ email: 'priya@example.org' });
    expect(saved).toMatchObject({ role: 'admin', emailVerified: true });
    expect(saved.passwordHash).not.toBe(form.password);
    await request(app).post('/api/auth/login').send({ email: form.email, password: form.password }).expect(200);
  });

  test('refuses someone who is already an admin', async () => {
    const res = await request(app).post('/api/admin/admins').set('Cookie', cookie).send(form).expect(409);
    expect(res.body.field).toBe('email');
  });

  test('makes an existing member an admin without changing their password', async () => {
    await User.create({ email: 'sam@example.org', passwordHash: 'kept', firstName: 'Sam', surname: 'Lee', username: 'sam' });
    const res = await request(app).post('/api/admin/admins').set('Cookie', cookie).send({ ...form, email: 'sam@example.org' }).expect(200);
    expect(res.body.created).toBe(false);
    expect((await User.findOne({ email: 'sam@example.org' })).passwordHash).toBe('kept');
  });

  test('lists admins, removes one, and never removes yourself', async () => {
    const list = await request(app).get('/api/admin/admins').set('Cookie', cookie).expect(200);
    expect(list.body.admins.map((a) => a.email)).toEqual(['ada@example.org', 'priya@example.org', 'sam@example.org'])
    expect(list.body.me).toBe(String(me._id));
    await request(app).delete(`/api/admin/admins/${me._id}`).set('Cookie', cookie).expect(400);
    const sam = list.body.admins.find((a) => a.email === 'sam@example.org');
    await request(app).delete(`/api/admin/admins/${sam.id}`).set('Cookie', cookie).expect(204);
    const after = await User.findById(sam.id);
    expect(after).toMatchObject({ role: 'member', tokenVersion: 1 });
  });

  test('a member cannot register admins', async () => {
    const sam = await User.findOne({ email: 'sam@example.org' });
    await request(app).post('/api/admin/admins').set('Cookie', `${config.cookieName}=${signSession(sam)}`).send({ ...form, email: 'x@example.org' }).expect(403);
  });
});
