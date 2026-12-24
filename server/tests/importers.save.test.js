// Saving imported listings: skipping adverts that another feed already lists.
process.env.NODE_ENV = 'test';

const mockExisting = [];
const mockLocked = [];
const mockWrites = [];

jest.mock('../src/models/Opportunity', () => ({
  find: jest.fn((filter) => ({
    lean: async () =>
      filter.adminLocked === true
        ? mockLocked
        : filter.dedupeKey === undefined
        ? mockExisting
        : mockExisting.filter(
        (o) => filter.dedupeKey.$in.includes(o.dedupeKey) && filter['source.name'].$in.includes(o.source) && o.status === 'live'
      ),
  })),
  updateOne: jest.fn(async (query, update) => {
    mockWrites.push({ query, update });
    return { upsertedCount: 1 };
  }),
  updateMany: jest.fn(async () => ({ modifiedCount: 0 })),
  bulkWrite: jest.fn(async () => ({})),
}));

const Opportunity = require('../src/models/Opportunity');
const { saveListings } = require('../src/importers');
const { dedupeKey } = require('../src/importers/classify');

const job = (id, title, employerName) => ({
  source: { name: 'x', externalId: id },
  title,
  employerName,
  applyUrl: `https://example.com/${id}`,
});

beforeEach(() => {
  mockExisting.length = 0;
  mockLocked.length = 0;
  mockWrites.length = 0;
  jest.clearAllMocks();
});

test('Adzuna adverts already listed from Reed or NHS Jobs are skipped', async () => {
  mockExisting.push({ dedupeKey: dedupeKey('Graduate Developer', 'Northwind Ltd'), source: 'reed', status: 'live' });
  const res = await saveListings('adzuna', [job('a1', 'Graduate Developer', 'Northwind'), job('a2', 'Lab Intern', 'Helix')]);
  expect(res).toMatchObject({ fetched: 2, inserted: 1, duplicates: 1 });
  expect(mockWrites).toHaveLength(1);
  expect(mockWrites[0].update.$set).toMatchObject({ title: 'Lab Intern', dedupeKey: 'lab intern|helix' });
  expect(Opportunity.find.mock.calls[0][0]['source.name'].$in).toEqual(['nhs', 'reed']);
});

test('NHS Jobs, the original source, never skips its own adverts', async () => {
  mockExisting.push({ dedupeKey: dedupeKey('Staff Nurse', 'Trust'), source: 'reed', status: 'live' });
  const res = await saveListings('nhs', [job('n1', 'Staff Nurse', 'Trust')]);
  expect(res).toMatchObject({ inserted: 1, duplicates: 0 });
  // No duplicate check: the only lookup is for listings an admin has edited.
  expect(Opportunity.find.mock.calls.every(([filter]) => filter.dedupeKey === undefined)).toBe(true);
});

test('Reed only defers to NHS Jobs', async () => {
  mockExisting.push({ dedupeKey: dedupeKey('Data Intern', 'Acme'), source: 'adzuna', status: 'live' });
  const res = await saveListings('reed', [job('r1', 'Data Intern', 'Acme')]);
  expect(res).toMatchObject({ inserted: 1, duplicates: 0 });
  expect(Opportunity.find.mock.calls[0][0]['source.name'].$in).toEqual(['nhs']);
});

test('adverts that drop off the feed stay live for a grace period', async () => {
  const runStartedAt = new Date('2026-12-04T12:00:00Z');
  await saveListings('nhs', [job('n1', 'Staff Nurse', 'Trust')], { runStartedAt });
  const [filter] = Opportunity.updateMany.mock.calls[0];
  expect(filter).toMatchObject({ 'source.name': 'nhs', status: 'live' });
  expect(filter.lastSeenAt.$lt.toISOString()).toBe('2026-11-13T12:00:00.000Z'); // 21 days earlier
});

test('Adzuna, which has no closing dates, uses a shorter grace period', async () => {
  const runStartedAt = new Date('2026-12-04T12:00:00Z');
  await saveListings('adzuna', [job('a9', 'Data Intern', 'Zeta')], { runStartedAt });
  expect(Opportunity.updateMany.mock.calls[0][0].lastSeenAt.$lt.toISOString()).toBe('2026-11-20T12:00:00.000Z');
});

test('listings closed too early are reopened while still before their closing date', async () => {
  const { reopenStillOpen } = require('../src/importers');
  const now = new Date('2026-12-04T12:00:00Z');
  await reopenStillOpen(now);
  const [filter, update] = Opportunity.updateMany.mock.calls[0];
  expect(filter).toMatchObject({ status: 'closed', closingDate: { $gt: now } });
  expect(update).toEqual({ $set: { status: 'live' } });
});

test('tidying removes off-field Reed listings and refiles misfiled ones', async () => {
  const { tidyListings } = require('../src/importers');
  mockExisting.push(
    { _id: 'a', title: 'Marketing Internship', summary: 'Social media', field: 'computing', type: 'internship' },
    { _id: 'b', title: 'Summer Lab Internship', summary: '', field: 'computing', type: 'internship' },
    { _id: 'c', title: 'Graduate Software Developer', summary: '', field: 'computing', type: 'job', entryLevel: true },
    { _id: 'd', title: 'Senior Software Developer', summary: '', field: 'computing', type: 'job', entryLevel: false }
  );
  const res = await tidyListings();
  expect(res).toEqual({ removed: 2, refiled: 1 });
  expect(Opportunity.updateMany.mock.calls[0][0]._id.$in).toEqual(['a', 'd']);
  expect(Opportunity.bulkWrite.mock.calls[0][0][0].updateOne).toMatchObject({ filter: { _id: 'b' }, update: { $set: { field: 'science' } } });
});

test('listings an admin has edited or hidden are left alone, apart from being marked as seen', async () => {
  mockLocked.push({ source: { externalId: 'r9' } });
  const res = await saveListings('reed', [job('r9', 'Graduate Engineer', 'Acme'), job('r10', 'Lab Intern', 'Helix')]);
  expect(res).toMatchObject({ locked: 1, inserted: 1 });
  const lockedWrite = mockWrites.find((w) => w.query['source.externalId'] === 'r9');
  expect(lockedWrite.update).toEqual({ $set: { lastSeenAt: expect.any(Date) } });
});
