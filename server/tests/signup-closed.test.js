// Sign-up can be switched off (SIGNUP_OPEN=false, the default on the live site).
process.env.NODE_ENV = 'test';
const request = require('supertest');
const config = require('../src/config');
const { createApp } = require('../src/app');

const app = createApp();

test('when sign-up is closed, registering is refused before any account is made', async () => {
  const before = config.signupOpen;
  config.signupOpen = false;
  try {
    const res = await request(app).post('/api/auth/register').send({
      firstName: 'Test',
      surname: 'User',
      email: 'closed@example.com',
      password: 'a-long-password',
      field: 'computing',
    });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('SIGNUP_CLOSED');
  } finally {
    config.signupOpen = before;
  }
});

test('sign-up is closed in production unless SIGNUP_OPEN=true', () => {
  const run = (env) => {
    const { execFileSync } = require('child_process');
    return execFileSync(process.execPath, ['-e', "process.stdout.write(String(require('./src/config').signupOpen))"], {
      cwd: require('path').join(__dirname, '..'),
      env: { ...process.env, JWT_SECRET: 'x'.repeat(40), MONGO_URL: 'mongodb://localhost/x', ...env },
    }).toString();
  };
  expect(run({ NODE_ENV: 'production', SIGNUP_OPEN: '' })).toBe('false');
  expect(run({ NODE_ENV: 'production', SIGNUP_OPEN: 'true' })).toBe('true');
});
