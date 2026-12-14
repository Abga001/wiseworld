// Route behaviour with the database layer stubbed out.
process.env.NODE_ENV = 'test';

const stored = [];
jest.mock('../src/models/Opportunity', () => {
  const chain = (rows) => {
    const q = Promise.resolve(rows);
    q.sort = () => q;
    q.skip = () => q;
    q.limit = () => q;
    return q;
  };
  const doc = (o) => ({ ...o, toPublic: () => ({ slug: o.slug, title: o.title, source: o.source }) });
  return {
    TYPES: ['work_experience', 'internship', 'placement', 'scheme', 'job', 'apprenticeship', 'volunteering'],
    FIELDS: ['computing', 'engineering', 'science', 'healthcare'],
    find: jest.fn(() => chain(stored.map(doc))),
    countDocuments: jest.fn(async () => stored.length),
    findOne: jest.fn(async ({ slug }) => {
      const o = stored.find((s) => s.slug === slug);
      return o ? doc(o) : null;
    }),
    updateOne: jest.fn(async () => ({})),
  };
});

jest.mock('../src/models/User', () => require('./helpers/fakeUserModel'));

const request = require('supertest');
const Opportunity = require('../src/models/Opportunity');
const { createApp } = require('../src/app');

const app = createApp();

beforeEach(() => {
  stored.length = 0;
  jest.clearAllMocks();
});

test('anyone can search without logging in', async () => {
  stored.push({ slug: 'graduate-nurse-abc123', title: 'Graduate Nurse', source: { name: 'nhs', attribution: 'NHS Jobs' } });
  const res = await request(app).get('/api/opportunities?q=nurse&field=healthcare&visa=1&page=1').expect(200);
  expect(res.body).toMatchObject({ page: 1, limit: 20, total: 1, totalPages: 1 });
  expect(res.body.items[0]).toMatchObject({ slug: 'graduate-nurse-abc123', source: { attribution: 'NHS Jobs' } });
  const filter = Opportunity.find.mock.calls[0][0];
  expect(filter).toMatchObject({ status: 'live', field: 'healthcare', visaSponsorship: true, $text: { $search: 'nurse' } });
});

test('bad filters get a clear 400', async () => {
  const res = await request(app).get('/api/opportunities?type=wizard').expect(400);
  expect(res.body).toMatchObject({ code: 'VALIDATION_ERROR', field: 'type' });
});

test('a single listing loads by slug and counts a view', async () => {
  stored.push({ slug: 'grad-dev-xyz', title: 'Graduate Developer', source: { name: 'adzuna', attribution: 'Jobs by Adzuna' } });
  const res = await request(app).get('/api/opportunities/grad-dev-xyz').expect(200);
  expect(res.body.opportunity.title).toBe('Graduate Developer');
  expect(Opportunity.updateOne).toHaveBeenCalled();
});

test('missing listings return 404', async () => {
  const res = await request(app).get('/api/opportunities/nope').expect(404);
  expect(res.body.code).toBe('NOT_FOUND');
});
