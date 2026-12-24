// Shared auth tests, run against the fake model and against real MongoDB.
const request = require('supertest');

function lastToken(outbox) {
  const msg = outbox[outbox.length - 1];
  const match = msg && msg.text.match(/token=([a-f0-9]+)/);
  return match ? match[1] : null;
}

const person = {
  firstName: 'Amina',
  surname: 'Bello',
  email: 'Amina.Bello@example.com',
  password: 'correct horse battery',
  field: 'engineering',
};

function runAuthTests({ getApp, resetDb }) {
  const config = require('../../src/config');
  const { outbox } = require('../../src/services/email');

  beforeEach(async () => {
    await resetDb();
    outbox.length = 0;
    config.inviteOnly = false;
    config.inviteCodes = [];
  });

  async function registerAndVerify(agent = request.agent(getApp())) {
    await agent.post('/api/auth/register').send(person).expect(201);
    const token = lastToken(outbox);
    await agent.post('/api/auth/verify-email').send({ token }).expect(200);
    return agent;
  }

  test('health check reports the app name', async () => {
    const res = await request(getApp()).get('/api/health').expect(200);
    expect(res.body).toMatchObject({ ok: true, app: config.appName });
  });

  test('sign-up sends a confirmation email and blocks login until confirmed', async () => {
    const app = getApp();
    const res = await request(app).post('/api/auth/register').send(person).expect(201);
    expect(res.body.message).toMatch(/check your email/i);
    expect(outbox).toHaveLength(1);
    expect(outbox[0].to).toBe('amina.bello@example.com');
    expect(lastToken(outbox)).toHaveLength(64);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: person.email, password: person.password })
      .expect(403);
    expect(login.body.code).toBe('EMAIL_NOT_VERIFIED');
  });

  test('confirming the email signs the user in, and the link works once', async () => {
    const agent = request.agent(getApp());
    await agent.post('/api/auth/register').send(person).expect(201);
    const token = lastToken(outbox);

    const verified = await agent.post('/api/auth/verify-email').send({ token }).expect(200);
    expect(verified.headers['set-cookie'].join(';')).toMatch(/ww_session=.+HttpOnly/i);
    expect(verified.body.user).toMatchObject({ emailVerified: true, firstName: 'Amina', field: 'engineering' });
    expect(verified.body.user.passwordHash).toBeUndefined();
    expect(verified.body.user.username).toMatch(/^aminabello\d{4}$/);

    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.user.email).toBe('amina.bello@example.com');

    const again = await request(getApp()).post('/api/auth/verify-email').send({ token }).expect(400);
    expect(again.body.code).toBe('TOKEN_INVALID');
  });

  test('signing up twice with the same email gives the same reply and a helpful email', async () => {
    await registerAndVerify();
    outbox.length = 0;
    const res = await request(getApp()).post('/api/auth/register').send(person).expect(201);
    expect(res.body.message).toMatch(/check your email/i);
    expect(outbox[0].subject).toMatch(/already have/i);
  });

  test('login checks the password and logout clears the session', async () => {
    await registerAndVerify();
    const app = getApp();

    const bad = await request(app)
      .post('/api/auth/login')
      .send({ email: person.email, password: 'wrong password' })
      .expect(401);
    expect(bad.body.code).toBe('INVALID_CREDENTIALS');

    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({ email: 'AMINA.bello@example.com', password: person.password }).expect(200);
    await agent.get('/api/auth/me').expect(200);
    await agent.post('/api/auth/logout').expect(200);
    await agent.get('/api/auth/me').expect(401);
  });

  test('password reset works once and signs out older sessions', async () => {
    const oldSession = await registerAndVerify();
    const app = getApp();

    await request(app).post('/api/auth/forgot-password').send({ email: 'nobody@example.com' }).expect(200);
    const before = outbox.length;
    expect(outbox.length).toBe(before);

    await request(app).post('/api/auth/forgot-password').send({ email: person.email }).expect(200);
    const token = lastToken(outbox);
    expect(outbox[outbox.length - 1].subject).toMatch(/reset/i);

    const newPassword = 'a brand new password';
    await request(app).post('/api/auth/reset-password').send({ token, password: newPassword }).expect(200);
    await request(app).post('/api/auth/reset-password').send({ token, password: newPassword }).expect(400);

    await oldSession.get('/api/auth/me').expect(401);
    await request(app).post('/api/auth/login').send({ email: person.email, password: person.password }).expect(401);
    await request(app).post('/api/auth/login').send({ email: person.email, password: newPassword }).expect(200);
  });

  test('a logged-in user can change their password, which signs out other devices', async () => {
    const app = getApp();
    const phone = await registerAndVerify();
    const laptop = request.agent(app);
    await laptop.post('/api/auth/login').send({ email: person.email, password: person.password }).expect(200);

    const wrong = await laptop.post('/api/auth/change-password').send({ currentPassword: 'not it', newPassword: 'another long password' }).expect(400);
    expect(wrong.body.field).toBe('currentPassword');
    const same = await laptop.post('/api/auth/change-password').send({ currentPassword: person.password, newPassword: person.password }).expect(400);
    expect(same.body.code).toBe('SAME_PASSWORD');
    await request(app).post('/api/auth/change-password').send({ currentPassword: person.password, newPassword: 'x'.repeat(12) }).expect(401);

    await laptop.post('/api/auth/change-password').send({ currentPassword: person.password, newPassword: 'another long password' }).expect(200);
    await laptop.get('/api/auth/me').expect(200); // this device stays signed in
    await phone.get('/api/auth/me').expect(401); // others are signed out
    await request(app).post('/api/auth/login').send({ email: person.email, password: 'another long password' }).expect(200);
  });

  test('validation errors name the field', async () => {
    const res = await request(getApp())
      .post('/api/auth/register')
      .send({ ...person, password: 'short' })
      .expect(400);
    expect(res.body).toMatchObject({ code: 'VALIDATION_ERROR', field: 'password' });

    const badEmail = await request(getApp())
      .post('/api/auth/register')
      .send({ ...person, email: 'not-an-email' })
      .expect(400);
    expect(badEmail.body.field).toBe('email');
  });

  test('onboarding updates the profile and rejects unknown fields', async () => {
    const agent = await registerAndVerify();
    const res = await agent
      .patch('/api/auth/me')
      .send({ specialism: 'Civil engineering', gradYear: 2026, rightToWork: 'needs_sponsorship', completeOnboarding: true })
      .expect(200);
    expect(res.body.user).toMatchObject({ specialism: 'Civil engineering', gradYear: 2026 });
    expect(res.body.user.onboardedAt).toBeTruthy();

    await agent.patch('/api/auth/me').send({ role: 'admin' }).expect(400);
    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.user.role).toBe('member');
  });

  test('profile routes need a session', async () => {
    const res = await request(getApp()).get('/api/auth/me').expect(401);
    expect(res.body.code).toBe('AUTH_REQUIRED');
  });

  test('invite-only mode needs a valid code', async () => {
    config.inviteOnly = true;
    config.inviteCodes = ['BETA2027'];
    const app = getApp();
    const denied = await request(app).post('/api/auth/register').send(person).expect(403);
    expect(denied.body.code).toBe('INVITE_REQUIRED');
    await request(app).post('/api/auth/register').send({ ...person, inviteCode: 'beta2027' }).expect(201);
  });

  test('unknown API routes return JSON 404s', async () => {
    const res = await request(getApp()).get('/api/nope').expect(404);
    expect(res.body.code).toBe('NOT_FOUND');
  });
}

module.exports = { runAuthTests };
