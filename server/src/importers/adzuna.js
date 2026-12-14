// Adzuna job search API (https://developer.adzuna.com). Needs a free App ID and key.
// Terms: every displayed advert must be labelled "Jobs by Adzuna" with Adzuna's logo
// linking to adzuna.co.uk. The client does this for listings whose source is adzuna.
const { getText } = require("./http");
const {
  classifyType,
  isEntryLevel,
  isEarlyCareer,
  detectVisaSponsorship,
  detectWorkMode,
  toSummary,
  parseDate,
} = require("./classify");

const BASE_URL = "https://api.adzuna.com/v1/api/jobs/gb/search";

// Adzuna category tag -> WiseWorld field
const CATEGORY_FIELDS = {
  "it-jobs": "computing",
  "engineering-jobs": "engineering",
  "scientific-qa-jobs": "science",
  "healthcare-nursing-jobs": "healthcare",
};

// Each category is searched twice: once for early-career jobs and once for programmes
// (internships, placements, work experience), which would otherwise be buried by volume.
// Adzuna's what_or matches adverts containing any of the words.
const ENTRY_WORDS = "graduate junior trainee apprentice apprenticeship entry";
const PROGRAMME_WORDS =
  "intern internship placement industrial summer insight undergraduate student";
const SEARCHES = [
  { name: "entry", whatOr: ENTRY_WORDS },
  { name: "programmes", whatOr: PROGRAMME_WORDS },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function normalizeAdzunaJob(job, categoryTag) {
  if (!job || !job.id || !job.title || !job.redirect_url) return null;
  const title = toSummary(job.title, 200);
  const description = toSummary(job.description || "", 600);
  const tag = job.category?.tag || categoryTag;
  const area = Array.isArray(job.location?.area) ? job.location.area : [];
  const display =
    job.location?.display_name ||
    area.slice(-2).reverse().join(", ") ||
    undefined;
  const hasPoint =
    Number.isFinite(job.longitude) && Number.isFinite(job.latitude);
  const min = Number(job.salary_min) || undefined;
  const max = Number(job.salary_max) || undefined;

  return {
    source: {
      name: "adzuna",
      externalId: String(job.id),
      attribution: "Jobs by Adzuna",
      category: tag,
    },
    type: classifyType(title, description),
    title,
    field: CATEGORY_FIELDS[tag] || "computing",
    employerName: job.company?.display_name || undefined,
    summary: description || undefined,
    location: {
      display,
      point: hasPoint
        ? { type: "Point", coordinates: [job.longitude, job.latitude] }
        : undefined,
    },
    workMode: detectWorkMode(`${title} ${description}`),
    salary: {
      min,
      max,
      currency: "GBP",
      period: min || max ? "year" : null,
      isEstimate: String(job.salary_is_predicted) === "1",
    },
    contractType: job.contract_type || undefined,
    hours: job.contract_time ? job.contract_time.replace("_", " ") : undefined,
    entryLevel: isEntryLevel(title, description),
    visaSponsorship: detectVisaSponsorship(description),
    postedAt: parseDate(job.created),
    closingDate: undefined, // Adzuna doesn't give closing dates
    applyUrl: job.redirect_url,
  };
}

async function fetchAdzuna({
  appId,
  appKey,
  categories = Object.keys(CATEGORY_FIELDS),
  maxPages = 3,
  delayMs = 2600, // Adzuna's free tier allows about 25 requests a minute
  maxDaysOld = 30,
  perPage = 50,
  log = console.log,
  sample = false,
} = {}) {
  if (!appId || !appKey) {
    log(
      "[adzuna] skipped: set ADZUNA_APP_ID and ADZUNA_APP_KEY in server/.env (free at developer.adzuna.com)",
    );
    return null;
  }
  const byId = new Map();
  let shownSample = false;
  const dropped = new Set();
  let first = true;

  for (const category of categories) {
    for (const search of SEARCHES) {
      for (let page = 1; page <= maxPages; page += 1) {
        const params = new URLSearchParams({
          app_id: appId,
          app_key: appKey,
          results_per_page: String(perPage),
          category,
          what_or: search.whatOr,
          max_days_old: String(maxDaysOld),
          sort_by: "date",
          "content-type": "application/json",
        });
        if (!first && delayMs) await sleep(delayMs);
        first = false;
        const body = await getText(`${BASE_URL}/${page}?${params}`);
        const data = JSON.parse(body);
        const results = Array.isArray(data.results) ? data.results : [];
        if (sample && !shownSample && results[0]) {
          log(
            "[adzuna] sample raw job:\n" + JSON.stringify(results[0], null, 2),
          );
          shownSample = true;
        }
        let added = 0;
        for (const raw of results) {
          const item = normalizeAdzunaJob(raw, category);
          if (!item || byId.has(item.source.externalId)) continue;
          if (!isEarlyCareer(item)) {
            dropped.add(item.source.externalId);
            continue;
          }
          byId.set(item.source.externalId, item);
          added += 1;
        }
        log(
          `[adzuna] ${category} (${search.name}) page ${page}: ${results.length} jobs, ${added} new`,
        );
        if (results.length < perPage) break;
      }
    }
  }
  if (dropped.size) log(`[adzuna] left out ${dropped.size} adverts that weren't early-career`);
  return [...byId.values()];
}

module.exports = { fetchAdzuna, normalizeAdzunaJob, CATEGORY_FIELDS, SEARCHES };
