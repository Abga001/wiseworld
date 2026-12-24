const express = require('express');
const request = require('supertest');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const { clientIp } = require('../src/utils/clientIp');

test('strips the port Azure adds to visitor addresses', () => {
  expect(clientIp({ ip: '148.252.144.184:18366' })).toBe('148.252.144.184');
  expect(clientIp({ ip: '148.252.144.184' })).toBe('148.252.144.184');
  expect(clientIp({ ip: '[2001:db8::1]:443' })).toBe('2001:db8::1');
  expect(clientIp({ ip: '2001:db8::1' })).toBe('2001:db8::1');
  expect(clientIp({ ip: '::ffff:10.0.0.5' })).toBe('10.0.0.5');
  expect(clientIp({ ip: 'nonsense' })).toBe('0.0.0.0');
});

test('the rate limiter accepts requests that come through Azure', async () => {
  const app = express();
  app.set('trust proxy', 1);
  const errors = [];
  app.use(
    rateLimit({
      windowMs: 60000,
      limit: 2,
      keyGenerator: (req) => ipKeyGenerator(clientIp(req)),
      validate: { default: true },
    })
  );
  app.get('/', (_req, res) => res.send('ok'));
  app.use((err, _req, res, _next) => {
    errors.push(err);
    res.status(500).end();
  });
  const send = () => request(app).get('/').set('X-Forwarded-For', '148.252.144.184:18366');
  await send().expect(200);
  await send().expect(200);
  await send().expect(429); // the third try from the same visitor is limited
  expect(errors).toHaveLength(0);
});
