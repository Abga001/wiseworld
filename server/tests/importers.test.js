process.env.NODE_ENV = 'test';
const fs = require('fs');
const path = require('path');
const {
  classifyType,
  isEntryLevel,
  detectVisaSponsorship,
  detectWorkMode,
  toSummary,
  parseSalary,
  parseUkDate,
  periodFromAmount,
  isEarlyCareer,
  dedupeKey,
  pickField,
} = require('../src/importers/classify');
const { normalizeReedJob, fetchReed, authHeader } = require('../src/importers/reed');
const { parseNhsXml, normalizeNhsVacancy, fetchNhs } = require('../src/importers/nhs');
const { normalizeAdzunaJob, fetchAdzuna } = require('../src/importers/adzuna');
const { buildSearchQuery, searchSchema } = require('../src/services/opportunitySearch');

const nhsXml = fs.readFileSync(path.join(__dirname, 'fixtures/nhs-page1.xml'), 'utf8');
const adzunaJson = fs.readFileSync(path.join(__dirname, 'fixtures/adzuna-page1.json'), 'utf8');
const reedJson = fs.readFileSync(path.join(__dirname, 'fixtures/reed-page1.json'), 'utf8');
const quiet = () => {};

function mockFetch(responder) {
  const calls = [];
  global.fetch = jest.fn(async (url, options = {}) => {
    calls.push(String(url));
    calls.options = calls.options || [];
    calls.options.push(options);
    const { status = 200, body = '' } = responder(String(url), calls.length);
    return { ok: status < 400, status, text: async () => body };
  });
  return calls;
}

afterEach(() => {
  delete global.fetch;
});

describe('classify helpers', () => {
  test('works out the opportunity type from the title', () => {
    expect(classifyType('Summer Data Science Intern')).toBe('internship');
    expect(classifyType('Year in Industry Placement - Mechanical')).toBe('placement');
    expect(classifyType('Graduate Scheme 2027 - Civil Engineering')).toBe('scheme');
    expect(classifyType('Software Engineering Apprentice')).toBe('apprenticeship');
    expect(classifyType('Junior Developer')).toBe('job');
  });

  test('flags entry-level roles and rules out senior ones', () => {
    expect(isEntryLevel('Graduate Software Engineer')).toBe(true);
    expect(isEntryLevel('Staff Nurse Band 5')).toBe(true);
    expect(isEntryLevel('Senior Graduate Recruiter')).toBe(false);
    expect(isEntryLevel('Consultant Cardiologist')).toBe(false);
  });

  test('reads what an advert says about visa sponsorship', () => {
    expect(detectVisaSponsorship('Applicants needing Skilled Worker sponsorship are welcome')).toBe(true);
    expect(detectVisaSponsorship('We are unable to offer visa sponsorship')).toBe(false);
    expect(detectVisaSponsorship('No sponsorship available for this role')).toBe(false);
    expect(detectVisaSponsorship('A great team in Leeds')).toBeNull();
  });

  test('spots remote and hybrid working', () => {
    expect(detectWorkMode('Hybrid, 2 days in office')).toBe('hybrid');
    expect(detectWorkMode('Fully remote role')).toBe('remote');
    expect(detectWorkMode('Based on site in Leeds')).toBeNull();
  });

  test('turns HTML into a short plain summary', () => {
    expect(toSummary('<p>Hello &amp; <b>welcome</b></p><p>Line two</p>')).toBe('Hello & welcome\nLine two');
    expect(toSummary('word '.repeat(300), 100).length).toBeLessThanOrEqual(101);
  });

  test('parses advertised salaries', () => {
    expect(parseSalary('£31,049 to £37,796 a year')).toEqual({ min: 31049, max: 37796, period: 'year' });
    expect(parseSalary('£12.50 an hour')).toEqual({ min: 12.5, max: 12.5, period: 'hour' });
    expect(parseSalary('£28k - £32k')).toMatchObject({ min: 28000, max: 32000, period: 'year' });
    expect(parseSalary('Competitive')).toEqual({ period: null });
  });
});

describe('NHS Jobs importer', () => {
  test('parses the XML feed and reads paging', () => {
    const { vacancies, totalPages } = parseNhsXml(nhsXml);
    expect(vacancies).toHaveLength(3);
    expect(totalPages).toBe(2);
  });

  test('normalizes vacancies with different element names', () => {
    const [a, b] = parseNhsXml(nhsXml).vacancies.map(normalizeNhsVacancy);
    expect(a).toMatchObject({
      source: { name: 'nhs', externalId: 'C9123-26-0417', attribution: 'NHS Jobs' },
      type: 'scheme',
      field: 'healthcare',
      employerName: 'Leeds Teaching Hospitals NHS Trust',
      location: { display: "St James's University Hospital", postcode: 'LS9 7TF' },
      salary: { text: '£31,049 to £37,796 a year', min: 31049, max: 37796, period: 'year' },
      entryLevel: true,
      visaSponsorship: true,
      applyUrl: 'https://www.jobs.nhs.uk/candidate/jobadvert/C9123-26-0417',
    });
    expect(a.summary).toMatch(/^Join our preceptorship programme/);
    expect(a.summary).not.toMatch(/<p>/);
    expect(a.closingDate.toISOString()).toMatch(/^2099-12-31/);

    expect(b).toMatchObject({
      source: { externalId: 'B0456-26-2210' }, // taken from the URL
      employerName: 'Royal Brompton Hospital',
      contractType: 'Fixed term: 12 months',
      location: { display: 'London' },
      visaSponsorship: false,
      entryLevel: true,
    });
  });

  test('pages through each keyword and drops duplicates', async () => {
    const calls = mockFetch((url) => {
      const page = new URL(url).searchParams.get('page');
      return { body: page === '1' ? nhsXml : '<nhsSearch><totalPages>2</totalPages></nhsSearch>' };
    });
    const items = await fetchNhs({ keywords: ['graduate', 'nurse'], maxPages: 5, log: quiet });
    // Same three adverts across both keywords; the Consultant Cardiologist is senior, so it's skipped.
    expect(items).toHaveLength(2);
    expect(items.map((i) => i.title)).not.toContain('Consultant Cardiologist');
    expect(calls[0]).toContain('https://www.jobs.nhs.uk/api/v1/search_xml?keyword=graduate&page=1');
    expect(calls.some((u) => u.includes('keyword=nurse'))).toBe(true);
  });
});

describe('Adzuna importer', () => {
  test('normalizes jobs and labels them for attribution', () => {
    const [a, b] = JSON.parse(adzunaJson).results.map((j) => normalizeAdzunaJob(j, 'it-jobs'));
    expect(a).toMatchObject({
      source: { name: 'adzuna', externalId: '5012345678', attribution: 'Jobs by Adzuna', category: 'it-jobs' },
      title: 'Graduate Software Engineer',
      field: 'computing',
      employerName: 'Kestrel Data Ltd',
      location: { display: 'Manchester, Greater Manchester', point: { type: 'Point', coordinates: [-2.2426, 53.4808] } },
      salary: { min: 32000, max: 36000, period: 'year', isEstimate: false },
      workMode: 'hybrid',
      entryLevel: true,
      visaSponsorship: true,
      type: 'job',
    });
    expect(b).toMatchObject({ type: 'internship', workMode: 'remote', salary: { min: 25000, isEstimate: true } });
  });

  test('is skipped politely when no key is set', async () => {
    const logs = [];
    const result = await fetchAdzuna({ appId: '', appKey: '', log: (m) => logs.push(m) });
    expect(result).toBeNull();
    expect(logs[0]).toMatch(/ADZUNA_APP_ID/);
  });

  test('sends the category, early-career words and key, and stops on a short page', async () => {
    const calls = mockFetch(() => ({ body: adzunaJson }));
    const items = await fetchAdzuna({ appId: 'id1', appKey: 'key1', categories: ['it-jobs'], perPage: 50, delayMs: 0, log: quiet });
    expect(items).toHaveLength(2); // both searches return the same two jobs: no duplicates
    expect(calls).toHaveLength(2); // one early-career search and one programmes search
    const [entry, programmes] = calls.map((c) => new URL(c));
    expect(entry.pathname).toBe('/v1/api/jobs/gb/search/1');
    expect(entry.searchParams.get('category')).toBe('it-jobs');
    expect(entry.searchParams.get('what_or')).toMatch(/graduate/);
    expect(programmes.searchParams.get('what_or')).toMatch(/internship placement/);
    expect(entry.searchParams.get('app_key')).toBe('key1');
  });

  test('covers all four fields by default and leaves out senior roles', async () => {
    const data = JSON.parse(adzunaJson);
    data.results.push({ ...data.results[0], id: '999', title: 'Senior Engineering Manager', description: 'Lead our graduate team.' });
    const calls = mockFetch(() => ({ body: JSON.stringify(data) }));
    const logs = [];
    const items = await fetchAdzuna({ appId: 'a', appKey: 'b', perPage: 50, delayMs: 0, log: (m) => logs.push(m) });
    const categories = new Set(calls.map((c) => new URL(c).searchParams.get('category')));
    expect([...categories]).toEqual(['it-jobs', 'engineering-jobs', 'scientific-qa-jobs', 'healthcare-nursing-jobs']);
    expect(items.map((i) => i.title)).not.toContain('Senior Engineering Manager');
    expect(logs.join('\n')).toMatch(/left out \d+ adverts that weren't early-career/);
  });

  test('reports a bad key clearly instead of retrying', async () => {
    mockFetch(() => ({ status: 401, body: '{"exception":"AUTH_FAIL"}' }));
    await expect(fetchAdzuna({ appId: 'x', appKey: 'bad', delayMs: 0, log: quiet })).rejects.toThrow(/HTTP 401/);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
});

describe('Reed importer', () => {
  test('normalizes jobs, reads UK dates and works out the pay period', () => {
    const [grad, , intern, hca] = JSON.parse(reedJson).results.map((j) => normalizeReedJob(j, 'computing'));
    expect(grad).toMatchObject({
      source: { name: 'reed', externalId: '55123401', attribution: 'Reed' },
      title: 'Graduate Software Developer',
      employerName: 'Northwind Analytics Ltd',
      location: { display: 'Leeds' },
      salary: { min: 28000, max: 32000, period: 'year' },
      workMode: 'hybrid',
      entryLevel: true,
      visaSponsorship: true,
      applyUrl: 'https://www.reed.co.uk/jobs/graduate-software-developer/55123401',
    });
    expect(grad.closingDate.toISOString()).toBe('2026-12-31T22:59:00.000Z'); // still 31 Dec in the UK
    expect(grad.postedAt.toISOString().slice(0, 10)).toBe('2026-12-01');
    expect(grad.summary).not.toMatch(/&nbsp;/);
    expect(intern).toMatchObject({ type: 'internship', salary: { period: 'day' } });
    expect(hca).toMatchObject({ entryLevel: true, salary: { min: 12.21, period: 'hour' } });
  });

  test('is skipped politely when no key is set', async () => {
    const logs = [];
    expect(await fetchReed({ apiKey: '', log: (m) => logs.push(m) })).toBeNull();
    expect(logs[0]).toMatch(/REED_API_KEY/);
  });

  test('sends the key as Basic auth and the search options', async () => {
    const calls = mockFetch(() => ({ body: reedJson }));
    await fetchReed({
      apiKey: 'abc123',
      searches: [{ field: 'computing', keywords: 'software developer', graduate: true }],
      directEmployersOnly: true,
      delayMs: 0,
      log: quiet,
    });
    expect(calls).toHaveLength(1); // 4 results < 100, so no second page
    const u = new URL(calls[0]);
    expect(u.origin + u.pathname).toBe('https://www.reed.co.uk/api/1.0/search');
    expect(u.searchParams.get('keywords')).toBe('software developer');
    expect(u.searchParams.get('graduate')).toBe('true');
    expect(u.searchParams.get('postedByDirectEmployer')).toBe('true');
    expect(u.searchParams.get('resultsToTake')).toBe('100');
    expect(calls.options[0].headers.Authorization).toBe(authHeader('abc123'));
    expect(Buffer.from(authHeader('abc123').split(' ')[1], 'base64').toString()).toBe('abc123:');
  });

  test('keeps early-career adverts once each, filed under the right field', async () => {
    mockFetch(() => ({ body: reedJson }));
    const logs = [];
    const items = await fetchReed({
      apiKey: 'k',
      searches: [
        { field: 'computing', keywords: 'software' },
        { field: 'science', keywords: 'laboratory' },
      ],
      delayMs: 0,
      log: (m) => logs.push(m),
    });
    expect(items.map((i) => i.title)).toEqual([
      'Graduate Software Developer',
      'Summer Laboratory Internship 2027',
      'Healthcare Assistant - no experience needed',
    ]);
    // The lab internship and care role were found by the computing search but filed correctly.
    expect(items.map((i) => i.field)).toEqual(['computing', 'science', 'healthcare']);
    expect(logs.join('\n')).toMatch(/left out 1 adverts that weren't early-career/);
  });

  test('leaves out adverts outside the four fields', async () => {
    const data = JSON.parse(reedJson);
    data.results.push({
      ...data.results[0],
      jobId: 77,
      jobTitle: 'Marketing Internship',
      employerName: 'Brandly',
      jobDescription: 'Help run our social media campaigns this summer.',
    });
    mockFetch(() => ({ body: JSON.stringify(data) }));
    const logs = [];
    const items = await fetchReed({ apiKey: 'k', searches: [{ field: 'computing', keywords: 'internship' }], delayMs: 0, log: (m) => logs.push(m) });
    expect(items.map((i) => i.title)).not.toContain('Marketing Internship');
    expect(logs.join('\n')).toMatch(/left out 1 adverts outside computing/);
  });

  test('pages through big result sets', async () => {
    const full = { results: Array.from({ length: 100 }, (_, i) => ({ ...JSON.parse(reedJson).results[0], jobId: 1000 + i })) };
    const calls = mockFetch((url) => ({ body: new URL(url).searchParams.get('resultsToSkip') === '0' ? JSON.stringify(full) : reedJson }));
    const items = await fetchReed({ apiKey: 'k', searches: [{ field: 'computing', keywords: 'x' }], maxPages: 3, delayMs: 0, log: quiet });
    expect(calls).toHaveLength(2);
    expect(new URL(calls[1]).searchParams.get('resultsToSkip')).toBe('100');
    expect(items.length).toBe(103);
  });

  test('a bad key fails clearly without retrying', async () => {
    mockFetch(() => ({ status: 401, body: 'Unauthorized' }));
    await expect(fetchReed({ apiKey: 'bad', delayMs: 0, log: quiet })).rejects.toThrow(/HTTP 401/);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
});

describe('shared import helpers', () => {
  test('files adverts under the right field', () => {
    expect(pickField('Graduate Software Developer', '', 'engineering')).toBe('computing');
    expect(pickField('Graduate Test Engineer', 'Automated testing in Python', 'computing')).toBe('computing');
    expect(pickField('Graduate Mechanical Engineer', '', 'engineering')).toBe('engineering');
    expect(pickField('Trainee Pharmacy Technician', '', 'healthcare')).toBe('healthcare');
    expect(pickField('Lab Technician', 'QC testing of samples', 'healthcare')).toBe('science');
    expect(pickField('Summer Intern', 'Working in our research laboratory', 'computing')).toBe('science');
    expect(pickField('Marketing Intern', 'Social media and events', 'computing')).toBeNull();
    expect(pickField('Graduate Recruitment Consultant', 'Sales targets and commission', 'healthcare')).toBeNull();
  });

  test('reads UK dates, rejecting impossible ones', () => {
    expect(parseUkDate('05/01/2027').toISOString()).toBe('2027-01-05T00:00:00.000Z');
    expect(parseUkDate('31/02/2027')).toBeUndefined();
    expect(parseUkDate('')).toBeUndefined();
  });

  test('guesses the pay period from the amount', () => {
    expect(periodFromAmount(12.5)).toBe('hour');
    expect(periodFromAmount(450)).toBe('day');
    expect(periodFromAmount(27000)).toBe('year');
    expect(periodFromAmount(undefined)).toBeNull();
  });

  test('early-career filter keeps programmes and entry-level jobs only', () => {
    expect(isEarlyCareer({ type: 'internship', entryLevel: false })).toBe(true);
    expect(isEarlyCareer({ type: 'job', entryLevel: true })).toBe(true);
    expect(isEarlyCareer({ type: 'job', entryLevel: false })).toBe(false);
  });

  test('matches the same advert across job boards', () => {
    expect(dedupeKey('Graduate Software Developer', 'Northwind Analytics Ltd')).toBe(dedupeKey('Graduate software developer!', 'Northwind Analytics Limited'));
    expect(dedupeKey('Graduate Software Developer', 'Northwind')).not.toBe(dedupeKey('Graduate Software Developer', 'Southwind'));
    expect(dedupeKey('', 'x')).toBeUndefined();
  });
});

describe('search query builder', () => {
  const parse = (q) => searchSchema.parse(q);

  test('defaults to live listings, newest first', () => {
    const { filter, sort } = buildSearchQuery(parse({}));
    expect(filter).toEqual({ status: 'live' });
    expect(sort).toEqual({ postedAt: -1, _id: -1 });
  });

  test('combines text, filters and flags', () => {
    const { filter } = buildSearchQuery(
      parse({ q: 'nurse', type: 'scheme', field: 'healthcare', location: 'Leeds', visa: '1', entry: 'true', remote: '0' })
    );
    expect(filter).toMatchObject({
      status: 'live',
      $text: { $search: 'nurse' },
      type: 'scheme',
      field: 'healthcare',
      visaSponsorship: true,
      entryLevel: true,
    });
    expect(filter.workMode).toBeUndefined();
    expect(filter.$or[0]['location.display'].$regex).toBe('Leeds');
  });

  test('escapes regex characters in the location', () => {
    const { filter } = buildSearchQuery(parse({ location: 'London (City)' }));
    expect(filter.$or[0]['location.display'].$regex).toBe('London \\(City\\)');
  });

  test('closing-soon sort only includes dated listings', () => {
    const { filter, sort } = buildSearchQuery(parse({ sort: 'closing' }));
    expect(filter.closingDate.$gte).toBeInstanceOf(Date);
    expect(sort).toEqual({ closingDate: 1, _id: 1 });
  });

  test('rejects unknown types and caps the page size', () => {
    expect(() => parse({ type: 'wizard' })).toThrow();
    expect(() => parse({ limit: '500' })).toThrow();
    expect(parse({ type: '' }).type).toBeUndefined();
  });
});

describe('senior roles never count as early-career', () => {
  const { isSeniorTitle, classifyType, isEarlyCareer } = require('../src/importers/classify');

  test('director and head-of roles are kept out of graduate schemes', () => {
    const text = 'You will lead our award-winning graduate scheme and mentor each intake.';
    expect(classifyType('Director of Early Careers', text)).toBe('job');
    expect(isEarlyCareer({ title: 'Director of Early Careers', type: 'scheme', entryLevel: false })).toBe(false);
    expect(isEarlyCareer({ title: 'Head of Graduate Recruitment', type: 'scheme', entryLevel: false })).toBe(false);
    expect(isEarlyCareer({ title: 'Engineering Director - Graduate Programme', type: 'scheme', entryLevel: false })).toBe(false);
    expect(isEarlyCareer({ title: 'Senior Process Engineer', type: 'scheme', entryLevel: false })).toBe(false);
  });

  test('real early-career titles with "manager" or "consultant" in them stay', () => {
    expect(isSeniorTitle('Graduate Consultant')).toBe(false);
    expect(isSeniorTitle('Trainee Pharmacy Manager')).toBe(false);
    expect(isEarlyCareer({ title: 'Graduate Scheme - Engineering', type: 'scheme', entryLevel: true })).toBe(true);
    expect(isEarlyCareer({ title: 'Summer Internship', type: 'internship', entryLevel: false })).toBe(true);
    expect(classifyType('Graduate Engineer', 'join our graduate scheme')).toBe('scheme');
  });
});
