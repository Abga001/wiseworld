// NHS Jobs public XML search feed (https://www.jobs.nhs.uk/api/v1/search_xml).
// The feed is open and needs no key. Element names are read flexibly, because
// the published spec has changed between versions.
const { XMLParser } = require('fast-xml-parser');
const { getText } = require('./http');
const {
  classifyType,
  isEntryLevel,
  detectVisaSponsorship,
  detectWorkMode,
  toSummary,
  parseSalary,
  parseDate,
  isSeniorTitle,
} = require('./classify');

const BASE_URL = 'https://www.jobs.nhs.uk/api/v1/search_xml';

// Searches aimed at students and new graduates. Override with NHS_KEYWORDS.
const DEFAULT_KEYWORDS = [
  'graduate',
  'newly qualified',
  'preceptorship',
  'trainee',
  'band 5',
  'foundation',
  'apprentice',
  'student',
];

const parser = new XMLParser({
  ignoreAttributes: true,
  parseTagValue: false,
  trimValues: true,
  isArray: (name) => ['vacancyDetails', 'location', 'locations'].includes(name),
});

/** Depth-first search for every value stored under `key`. */
function findAll(node, key, out = []) {
  if (!node || typeof node !== 'object') return out;
  for (const [k, v] of Object.entries(node)) {
    if (k === key) out.push(...(Array.isArray(v) ? v : [v]));
    else findAll(v, key, out);
  }
  return out;
}

function text(v) {
  if (v == null) return '';
  if (typeof v === 'object') return text(v['#text'] ?? Object.values(v).find((x) => typeof x === 'string'));
  return String(v).trim();
}

/** First non-empty value among several possible element names. */
function pick(obj, names) {
  for (const n of names) {
    const t = text(obj[n]);
    if (t) return t;
  }
  return '';
}

function locationOf(v) {
  const parts = [];
  let postcode = '';
  const collect = (node) => {
    if (!node) return;
    if (typeof node === 'string') {
      parts.push(node);
      return;
    }
    if (Array.isArray(node)) {
      node.forEach(collect);
      return;
    }
    if (typeof node === 'object') {
      const pc = pick(node, ['postcode', 'postCode']);
      if (pc && !postcode) postcode = pc;
      const name = pick(node, ['locationName', 'name', 'town', 'city', 'addressLine1', 'location']);
      if (name) parts.push(name);
      else if (node.location) collect(node.location);
    }
  };
  collect(v.locations ?? v.location ?? v.address);
  if (!postcode) postcode = pick(v, ['postcode', 'postCode']);
  const display = [...new Set(parts.filter(Boolean))].slice(0, 2).join(', ');
  return { display: display || undefined, postcode: postcode || undefined };
}

/** Turns one <vacancyDetails> element into a WiseWorld opportunity. */
function normalizeNhsVacancy(v) {
  const url = pick(v, ['url', 'link', 'jobUrl']);
  const externalId = pick(v, ['id', 'reference', 'jobReference', 'vacancyReference']) || (url.match(/jobadvert\/([^/?#]+)/) || [])[1];
  const title = pick(v, ['title', 'jobTitle']);
  if (!title || !url || !externalId) return null;

  const description = pick(v, ['description', 'summary', 'jobSummary', 'advertSummary']);
  const salaryText = pick(v, ['salary', 'salaryRange', 'pay']);
  const employer = pick(v, ['employer', 'employerName', 'organisation', 'trust']);
  const contract = pick(v, ['type', 'contractType']);
  const pattern = pick(v, ['workingPattern', 'workingPatterns', 'hours']);
  const allText = `${title}\n${description}\n${pattern}`;
  const salary = parseSalary(salaryText);

  return {
    source: { name: 'nhs', externalId, attribution: 'NHS Jobs' },
    type: classifyType(title, description),
    title,
    field: 'healthcare',
    employerName: employer || undefined,
    summary: toSummary(description) || undefined,
    location: locationOf(v),
    workMode: detectWorkMode(allText),
    salary: { text: salaryText || undefined, ...salary, currency: 'GBP', isEstimate: false },
    contractType: contract || undefined,
    hours: pattern || undefined,
    entryLevel: isEntryLevel(title, description),
    visaSponsorship: detectVisaSponsorship(description),
    postedAt: parseDate(pick(v, ['postDate', 'postedDate', 'publicationDate', 'datePosted'])),
    closingDate: parseDate(pick(v, ['closeDate', 'closingDate', 'expiryDate'])),
    applyUrl: url,
  };
}

function parseNhsXml(xml) {
  const doc = parser.parse(xml);
  const vacancies = findAll(doc, 'vacancyDetails');
  const totalPages = Number(text(findAll(doc, 'totalPages')[0])) || null;
  return { vacancies, totalPages };
}

/** Fetches every page for each keyword and returns normalized opportunities. */
async function fetchNhs({ keywords, maxPages = 5, log = console.log, sample = false } = {}) {
  const words = keywords?.length ? keywords : DEFAULT_KEYWORDS;
  const byId = new Map();
  let shownSample = false;

  for (const keyword of words) {
    for (let page = 1; page <= maxPages; page += 1) {
      const url = `${BASE_URL}?${new URLSearchParams({ keyword, page: String(page), sort: 'publicationDateDesc' })}`;
      const xml = await getText(url);
      const { vacancies, totalPages } = parseNhsXml(xml);
      if (sample && !shownSample && vacancies[0]) {
        log('[nhs] sample raw vacancy:\n' + JSON.stringify(vacancies[0], null, 2));
        shownSample = true;
      }
      let added = 0;
      for (const raw of vacancies) {
        const item = normalizeNhsVacancy(raw);
        if (item && !byId.has(item.source.externalId)) {
          byId.set(item.source.externalId, item);
          added += 1;
        }
      }
      log(`[nhs] "${keyword}" page ${page}: ${vacancies.length} adverts, ${added} new`);
      if (!vacancies.length || added === 0 || (totalPages && page >= totalPages)) break;
    }
  }
  const all = [...byId.values()];
  const kept = all.filter((item) => !isSeniorTitle(item.title));
  if (kept.length < all.length) log(`[nhs] skipped ${all.length - kept.length} senior roles (director, head of, lead…)`);
  return kept;
}

module.exports = { fetchNhs, parseNhsXml, normalizeNhsVacancy, DEFAULT_KEYWORDS };
