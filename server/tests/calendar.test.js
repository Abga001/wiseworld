// Calendar API and calendar-file output, with the database stubbed out.
process.env.NODE_ENV = 'test';

const mockEntries = [];
const mockJobs = [];

function mockChain(rows) {
  const q = Promise.resolve(rows);
  q.sort = () => q;
  q.limit = () => q;
  return q;
}

jest.mock('../src/models/CalendarEntry', () => {
  const real = jest.requireActual('../src/models/CalendarEntry');
  const doc = (e) => ({ ...e, _id: e.id, toPublic: () => ({ keyDates: [], fields: [], ...e }) });
  return {
    CALENDAR_TYPES: real.CALENDAR_TYPES,
    FIELDS: real.FIELDS,
    DAY_OR_MONTH: real.DAY_OR_MONTH,
    find: jest.fn((filter = {}) =>
      mockChain(
        mockEntries
          .filter((e) => (filter.status ? e.status === filter.status : true))
          .filter((e) => (filter.type ? e.type === filter.type : true))
          .filter((e) => (filter.fields ? e.fields.includes(filter.fields) : true))
          .map(doc)
      )
    ),
    findOne: jest.fn(async ({ key }) => {
      const e = mockEntries.find((x) => x.key === key && x.status === 'published');
      return e ? doc(e) : null;
    }),
    create: jest.fn(async (data) => doc({ id: 'new1', ...data })),
    findOneAndUpdate: jest.fn(async () => null),
    deleteOne: jest.fn(async () => ({ deletedCount: 1 })),
    countDocuments: jest.fn(async () => mockEntries.length),
    updateOne: jest.fn(async () => ({ upsertedCount: 1 })),
  };
});

jest.mock('../src/models/Opportunity', () => ({
  TYPES: ['work_experience', 'internship', 'placement', 'scheme', 'job', 'apprenticeship', 'volunteering'],
  FIELDS: ['computing', 'engineering', 'science', 'healthcare'],
  find: jest.fn(() => mockChain(mockJobs)),
}));

// Sessions: the x-test-role header stands in for a logged-in member or admin.
jest.mock('../src/middleware/auth', () => {
  const real = jest.requireActual('../src/middleware/auth');
  return {
    ...real,
    loadUser: (req, _res, next) => {
      const role = req.get('x-test-role');
      if (role) req.user = { _id: 'u1', role };
      next();
    },
  };
});

const request = require('supertest');
const CalendarEntry = require('../src/models/CalendarEntry');
const Opportunity = require('../src/models/Opportunity');
const { createApp } = require('../src/app');
const { inRange, buildIcs, entryEvents, ukToday } = require('../src/services/calendar');

const app = createApp();

const internship = {
  id: 'e1',
  key: 'acme-internship-2027',
  title: 'Software Internship 2027',
  organisation: 'Acme',
  type: 'internship',
  fields: ['computing'],
  summary: 'Ten weeks, paid; London',
  opensOn: '2027-01-05',
  closesOn: '2027-02-10',
  closesTime: '12:00',
  keyDates: [{ on: '2027-03-01', label: 'Assessment day' }],
  rolling: false,
  expected: false,
  url: 'https://example.com/acme',
  status: 'published',
};

const stp = {
  id: 'e2',
  key: 'stp-2027',
  title: 'Scientist Training Programme',
  organisation: 'NSHCS',
  type: 'training_post',
  fields: ['science', 'healthcare'],
  opensOn: '2027-01',
  expected: true,
  rolling: false,
  url: 'https://example.com/stp',
  status: 'published',
};

const rollingOne = {
  id: 'e3',
  key: 'rolling-placement',
  title: 'Engineering Placement',
  organisation: 'BuildCo',
  type: 'placement',
  fields: ['engineering'],
  rolling: true,
  url: 'https://example.com/build',
  status: 'published',
};

const draft = { ...internship, id: 'e4', key: 'draft-one', status: 'draft' };

beforeEach(() => {
  mockEntries.length = 0;
  mockJobs.length = 0;
  mockEntries.push(internship, stp, rollingOne, draft);
  jest.clearAllMocks();
});

describe('dates', () => {
  test('month-only dates count anywhere in their month', () => {
    expect(inRange('2027-01', '2026-12-29', '2027-02-08')).toBe(true);
    expect(inRange('2027-01', '2027-01-20', '2027-01-31')).toBe(true);
    expect(inRange('2027-03', '2027-01-01', '2027-02-28')).toBe(false);
    expect(inRange('2027-02-10', '2027-02-01', '2027-02-10')).toBe(true);
    expect(inRange('2027-02-11', '2027-02-01', '2027-02-10')).toBe(false);
  });

  test('UK today is a plain date', () => {
    expect(ukToday(new Date('2026-06-30T23:30:00Z'))).toBe('2026-07-01'); // BST
    expect(ukToday(new Date('2026-12-31T23:30:00Z'))).toBe('2026-12-31'); // GMT
  });
});

describe('GET /api/calendar', () => {
  test('anyone can see opening, closing and key dates in a range, oldest first', async () => {
    const res = await request(app).get('/api/calendar?from=2026-12-28&to=2027-03-07').expect(200);
    const summary = res.body.events.map((e) => [e.date, e.kind, e.entry.key]);
    expect(summary).toEqual([
      ['2027-01', 'opens', 'stp-2027'],
      ['2027-01-05', 'opens', 'acme-internship-2027'],
      ['2027-02-10', 'closes', 'acme-internship-2027'],
      ['2027-03-01', 'key', 'acme-internship-2027'],
    ]);
    expect(res.body.events[0]).toMatchObject({ precision: 'month', expected: true });
    expect(res.body.events[2]).toMatchObject({ time: '12:00', precision: 'day' });
    expect(res.body.rolling.map((e) => e.key)).toEqual(['rolling-placement']);
    // Drafts never reach the public.
    expect(CalendarEntry.find.mock.calls[0][0]).toMatchObject({ status: 'published' });
  });

  test('filters by type and field', async () => {
    const res = await request(app).get('/api/calendar?from=2026-12-01&to=2027-06-30&type=internship&field=computing').expect(200);
    expect(new Set(res.body.events.map((e) => e.entry.key))).toEqual(new Set(['acme-internship-2027']));
    expect(CalendarEntry.find.mock.calls[0][0]).toMatchObject({ type: 'internship', fields: 'computing' });
  });

  test('job closing dates are added only when asked for', async () => {
    mockJobs.push({ slug: 'grad-nurse', title: 'Graduate Nurse', employerName: 'NHS Trust', type: 'job', field: 'healthcare', closingDate: '2027-01-15T23:59:00Z' });
    let res = await request(app).get('/api/calendar?from=2027-01-01&to=2027-01-31').expect(200);
    expect(res.body.events.some((e) => e.source === 'job')).toBe(false);
    expect(Opportunity.find).not.toHaveBeenCalled();

    res = await request(app).get('/api/calendar?from=2027-01-01&to=2027-01-31&jobs=1').expect(200);
    const job = res.body.events.find((e) => e.source === 'job');
    expect(job).toMatchObject({ date: '2027-01-15', kind: 'closes', job: { slug: 'grad-nurse' } });
    expect(Opportunity.find.mock.calls[0][0]).toMatchObject({ status: 'live' });
  });

  test('job dates are skipped for programme-only types such as training posts', async () => {
    await request(app).get('/api/calendar?from=2027-01-01&to=2027-01-31&jobs=1&type=training_post').expect(200);
    expect(Opportunity.find).not.toHaveBeenCalled();
  });

  test('bad ranges get a clear 400', async () => {
    let res = await request(app).get('/api/calendar?from=2027-02-01&to=2027-01-01').expect(400);
    expect(res.body).toMatchObject({ code: 'VALIDATION_ERROR', field: 'to' });
    res = await request(app).get('/api/calendar?from=2027-01-01&to=2029-01-01').expect(400);
    expect(res.body.field).toBe('to');
    res = await request(app).get('/api/calendar?type=party').expect(400);
    expect(res.body.field).toBe('type');
  });
});

describe('calendar files', () => {
  test('a single programme downloads as an .ics file with a reminder', async () => {
    const res = await request(app).get('/api/calendar/entries/acme-internship-2027.ics').expect(200);
    expect(res.headers['content-type']).toMatch(/text\/calendar/);
    expect(res.headers['content-disposition']).toMatch(/attachment; filename="acme-internship-2027.ics"/);
    const text = res.text;
    expect(text.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(text).toContain('DTSTART;VALUE=DATE:20270210');
    expect(text).toContain('DTEND;VALUE=DATE:20270211');
    expect(text).toContain('SUMMARY:Closes 12:00: Software Internship 2027 (Acme)');
    expect(text).toContain('TRIGGER:-P3D');
    expect(text).toContain('Ten weeks\\, paid\\; London'); // commas and semicolons escaped
    expect(text.split('\r\n').every((line) => Buffer.byteLength(line) <= 75)).toBe(true);
  });

  test('unknown or draft entries are not found', async () => {
    await request(app).get('/api/calendar/entries/draft-one.ics').expect(404);
    await request(app).get('/api/calendar/entries/../../etc.ics').expect(404);
  });

  test('the subscription feed can be filtered', async () => {
    const res = await request(app).get('/api/calendar/feed.ics?type=training_post').expect(200);
    expect(res.headers['content-disposition']).toMatch(/^inline/);
    expect(res.text).toContain('X-WR-CALNAME:WiseWorld training post deadlines');
    expect(res.text).toContain('DTSTART;VALUE=DATE:20270101'); // month-only date lands on the 1st
    expect(res.text).toContain('SUMMARY:Expected to open: Scientist Training Programme (NSHCS)');
  });

  test('long lines with accented characters fold under 75 bytes and unfold intact', () => {
    const summary = 'Applicants’ guide — ’'.repeat(20);
    const ics = buildIcs(entryEvents({ ...internship, summary, keyDates: [] }));
    const lines = ics.split('\r\n');
    expect(lines.every((line) => Buffer.byteLength(line) <= 75)).toBe(true);
    expect(ics.replace(/\r\n /g, '')).toContain(summary);
  });

  test('builds valid line endings', () => {
    const ics = buildIcs(entryEvents({ ...internship, keyDates: [] }), { now: new Date('2026-12-04T10:00:00Z') });
    expect(ics).toContain('DTSTAMP:20261204T100000Z');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
  });
});

describe('admin', () => {
  const body = {
    key: 'new-scheme-2027',
    title: 'Graduate Engineering Scheme',
    organisation: 'Bridge Ltd',
    type: 'scheme',
    fields: ['engineering'],
    closesOn: '2027-01-31',
    url: 'https://example.com/bridge',
  };

  test('members cannot add dates', async () => {
    await request(app).post('/api/calendar/admin/entries').send(body).expect(401);
    await request(app).post('/api/calendar/admin/entries').set('x-test-role', 'member').send(body).expect(403);
    expect(CalendarEntry.create).not.toHaveBeenCalled();
  });

  test('admins can add a programme', async () => {
    const res = await request(app).post('/api/calendar/admin/entries').set('x-test-role', 'admin').send(body).expect(201);
    expect(res.body.entry).toMatchObject({ key: 'new-scheme-2027', status: 'published' });
    expect(CalendarEntry.create.mock.calls[0][0]).toMatchObject({ createdBy: 'u1' });
  });

  test('entries need a date or the rolling box, and a proper link', async () => {
    let res = await request(app)
      .post('/api/calendar/admin/entries')
      .set('x-test-role', 'admin')
      .send({ ...body, closesOn: '' })
      .expect(400);
    expect(res.body.field).toBe('closesOn');
    res = await request(app)
      .post('/api/calendar/admin/entries')
      .set('x-test-role', 'admin')
      .send({ ...body, url: 'javascript:alert(1)' })
      .expect(400);
    expect(res.body.field).toBe('url');
  });

  test('editing clears dates left blank', async () => {
    CalendarEntry.findOneAndUpdate.mockResolvedValueOnce({ toPublic: () => ({ key: body.key }) });
    await request(app)
      .put('/api/calendar/admin/entries/507f1f77bcf86cd799439011')
      .set('x-test-role', 'admin')
      .send({ ...body, opensOn: '', closesTime: '' })
      .expect(200);
    const update = CalendarEntry.findOneAndUpdate.mock.calls[0][1];
    expect(update.$unset).toMatchObject({ opensOn: 1, closesTime: 1 });
    expect(update.$set.closesOn).toBe('2027-01-31');
  });

  test('bad ids are a 404, not a crash', async () => {
    await request(app).delete('/api/calendar/admin/entries/nope').set('x-test-role', 'admin').expect(404);
  });
});
