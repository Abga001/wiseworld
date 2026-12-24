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
