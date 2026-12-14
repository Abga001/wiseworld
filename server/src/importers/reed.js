// Reed Jobseeker API (https://www.reed.co.uk/developers/jobseeker). Needs a free API key.
// The key is sent as the username in Basic auth, with an empty password.
// Each advert links back to reed.co.uk and is labelled "Source: Reed".
const { getText } = require('./http');
const {
  classifyType,
  isEntryLevel,
  isEarlyCareer,
  detectVisaSponsorship,
  detectWorkMode,
  toSummary,
  parseUkDate,
  periodFromAmount,
  pickField,
} = require('./classify');

const BASE_URL = 'https://www.reed.co.uk/api/1.0/search';
const PER_PAGE = 100; // Reed's maximum

// Each search is run separately and tagged with a WiseWorld field.
// `graduate: true` uses Reed's own "graduate jobs" flag.
const DEFAULT_SEARCHES = [
  { field: 'computing', keywords: 'software developer', graduate: true },
  { field: 'computing', keywords: 'data analyst', graduate: true },
  { field: 'computing', keywords: 'software internship' },
  { field: 'computing', keywords: 'technology internship' },
  { field: 'computing', keywords: 'software placement' },
  { field: 'computing', keywords: 'IT support trainee' },
  { field: 'engineering', keywords: 'engineer', graduate: true },
  { field: 'engineering', keywords: 'engineering internship' },
  { field: 'engineering', keywords: 'engineering placement' },
  { field: 'engineering', keywords: 'trainee engineer' },
  { field: 'science', keywords: 'scientist', graduate: true },
  { field: 'science', keywords: 'laboratory technician' },
  { field: 'science', keywords: 'science internship' },
  { field: 'science', keywords: 'research assistant' },
  { field: 'healthcare', keywords: 'healthcare', graduate: true },
  { field: 'healthcare', keywords: 'healthcare assistant' },
  { field: 'healthcare', keywords: 'trainee pharmacy' },
  { field: 'healthcare', keywords: 'assistant psychologist' },
];

function authHeader(apiKey) {
  return `Basic ${Buffer.from(`${apiKey}:`).toString('base64')}`;
}

function normalizeReedJob(job, field) {
  if (!job || !job.jobId || !job.jobTitle || !job.jobUrl) return null;
  const title = toSummary(job.jobTitle, 200);
  const description = toSummary(job.jobDescription || '', 600);
  const min = Number(job.minimumSalary) || undefined;
  const max = Number(job.maximumSalary) || undefined;

  return {
    source: { name: 'reed', externalId: String(job.jobId), attribution: 'Reed', category: field },
    type: classifyType(title, description),
    title,
    field,
    employerName: job.employerName || undefined,
    summary: description || undefined,
    location: { display: job.locationName || undefined },
    workMode: detectWorkMode(`${title} ${description} ${job.locationName || ''}`),
    salary: {
      min,
      max,
      currency: job.currency || 'GBP',
      period: periodFromAmount(max || min),
      isEstimate: false,
    },
    entryLevel: isEntryLevel(title, description),
    visaSponsorship: detectVisaSponsorship(description),
    postedAt: parseUkDate(job.date),
    closingDate: parseUkDate(job.expirationDate, { endOfDay: true }),
    applyUrl: job.jobUrl,
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchReed({
  apiKey,
  searches = DEFAULT_SEARCHES,
  maxPages = 2,
  directEmployersOnly = false,
  delayMs = 400,
  log = console.log,
  sample = false,
} = {}) {
  if (!apiKey) {
    log('[reed] skipped: set REED_API_KEY in server/.env (free at reed.co.uk/developers/jobseeker)');
    return null;
  }
  const headers = { Authorization: authHeader(apiKey), Accept: 'application/json' };
  const byId = new Map();
  const dropped = new Set();
  const offField = new Set();
  let shownSample = false;
  let first = true;

  for (const search of searches) {
    for (let page = 0; page < maxPages; page += 1) {
      const params = new URLSearchParams({
        keywords: search.keywords,
        resultsToTake: String(PER_PAGE),
        resultsToSkip: String(page * PER_PAGE),
      });
      if (search.graduate) params.set('graduate', 'true');
      if (directEmployersOnly) params.set('postedByDirectEmployer', 'true');

      if (!first && delayMs) await sleep(delayMs); // stay well inside Reed's rate limit
      first = false;
      const data = JSON.parse(await getText(`${BASE_URL}?${params}`, { headers }));
      const results = Array.isArray(data.results) ? data.results : [];
      if (sample && !shownSample && results[0]) {
        log('[reed] sample raw job:\n' + JSON.stringify(results[0], null, 2));
        shownSample = true;
      }
      let added = 0;
      for (const raw of results) {
        const item = normalizeReedJob(raw, search.field);
        if (!item || byId.has(item.source.externalId)) continue;
        // Keyword searches drift (an "internship" search also finds marketing internships),
        // so check each advert really is computing, engineering, science or healthcare.
        const field = pickField(item.title, item.summary, search.field);
        if (!field) {
          offField.add(item.source.externalId);
          continue;
        }
        item.field = field;
        item.source.category = field;
        if (!isEarlyCareer(item)) {
          dropped.add(item.source.externalId);
          continue;
        }
        byId.set(item.source.externalId, item);
        added += 1;
      }
      log(`[reed] "${search.keywords}"${search.graduate ? ' (graduate)' : ''} page ${page + 1}: ${results.length} jobs, ${added} new`);
      if (results.length < PER_PAGE) break;
    }
  }
  if (dropped.size) log(`[reed] left out ${dropped.size} adverts that weren't early-career`);
  if (offField.size) log(`[reed] left out ${offField.size} adverts outside computing, engineering, science and healthcare`);
  return [...byId.values()];
}

module.exports = { fetchReed, normalizeReedJob, DEFAULT_SEARCHES, authHeader };
