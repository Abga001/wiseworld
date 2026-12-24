// Shared helpers that turn raw adverts into WiseWorld's fields.
const crypto = require('crypto');

const TYPE_RULES = [
  ['apprenticeship', /\bapprentice(ship)?s?\b/i],
  ['internship', /\bintern(ship)?s?\b/i],
  ['placement', /\b(placement|year in industry|industrial year|sandwich year)\b/i],
  ['scheme', /\b(graduate (scheme|programme|program|training)|grad scheme|rotational programme|foundation (programme|year)|preceptorship|training programme)\b/i],
  ['work_experience', /\b(work experience|shadowing|insight (day|week|programme))\b/i],
  ['volunteering', /\bvolunteer(ing)?\b/i],
];

const ENTRY_LEVEL =
  /\b(graduate|grad|junior|entry[ -]level|trainee|intern(ship)?|placement|apprentice(ship)?|newly qualified|nqp|preceptor(ship)?|foundation (year|programme)|band [2-5]\b|assistant|associate|year in industry|early careers?)\b/i;

const NOT_ENTRY = /\b(senior|lead|principal|head of|director|manager|consultant|band [7-9])\b/i;

function classifyType(title, text = '') {
  for (const [type, re] of TYPE_RULES) {
    if (re.test(title)) return type;
  }
  if (isSeniorTitle(title)) return 'job';
  for (const [type, re] of TYPE_RULES) {
    if (type !== 'volunteering' && re.test(text)) return type;
  }
  return 'job';
}

function isEntryLevel(title, text = '') {
  if (NOT_ENTRY.test(title)) return false;
  return ENTRY_LEVEL.test(title) || /\b(no experience (needed|required)|recent graduates?)\b/i.test(text);
}

/** true / false / null from what the advert says about visa sponsorship. */
function detectVisaSponsorship(text = '') {
  const t = text.toLowerCase();
  if (
    /(unable|not able|cannot|can't|can not|will not|won't|do not|does not|don't)\s+(to\s+)?(offer|provide|support|consider)?\s*(visa\s+)?sponsor/.test(t) ||
    /no (visa )?sponsorship/.test(t) ||
    /sponsorship (is )?not (available|offered|possible)/.test(t)
  ) {
    return false;
  }
  if (/(visa sponsorship|certificate of sponsorship|skilled worker (visa|sponsorship|route)|sponsorship (is )?available|able to (offer|provide) sponsorship|we (can|will) sponsor)/.test(t)) {
    return true;
  }
  return null;
}

function detectWorkMode(text = '') {
  if (/\b(fully remote|100% remote|remote[- ]first|work from home)\b/i.test(text)) return 'remote';
  if (/\bhybrid\b/i.test(text)) return 'hybrid';
  if (/\bremote\b/i.test(text)) return 'remote';
  return null;
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', pound: '£' };

/** Strips HTML and squashes whitespace; keeps it short so we show a summary, not the whole advert. */
function toSummary(html = '', max = 600) {
  const text = String(html)
    .replace(/<\s*(br|\/p|\/li|\/div|\/h\d)\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m, e) => {
      if (e[0] === '#') {
        const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : ' ';
      }
      return ENTITIES[e.toLowerCase()] ?? ' ';
    })
    .replace(/[ \t\r\f\v]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 40)).trim()}…`;
}

/** Parses "£31,049 to £37,796 a year" style text into numbers. */
function parseSalary(text) {
  if (!text) return {};
  const nums = (String(text).match(/£?\s?\d[\d,]*(\.\d+)?\s?k?/gi) || [])
    .map((n) => {
      const k = /k$/i.test(n.trim());
      const v = parseFloat(n.replace(/[£,\sk]/gi, ''));
      return k ? v * 1000 : v;
    })
    .filter((n) => Number.isFinite(n) && n > 0);
  let period = null;
  if (/(a|per)\s*(year|annum)|p\.?a\.?/i.test(text)) period = 'year';
  else if (/(an|per)\s*hour|hourly/i.test(text)) period = 'hour';
  else if (/(a|per)\s*day|daily/i.test(text)) period = 'day';
  if (!nums.length) return { period };
  return { min: Math.min(...nums), max: Math.max(...nums), period: period || (Math.max(...nums) > 1000 ? 'year' : null) };
}

function parseDate(value) {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

/** "31/12/2026" (UK order) -> Date. endOfDay gives 23:59 UK time for closing dates. */
function parseUkDate(value, { endOfDay = false } = {}) {
  const m = String(value || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return parseDate(value);
  const [, d, mo, y] = m.map(Number);
  // 23:59 in London is 23:59Z in winter and 22:59Z in summer; using 22:59Z keeps the date right all year.
  const date = new Date(Date.UTC(y, mo - 1, d, endOfDay ? 22 : 0, endOfDay ? 59 : 0));
  return Number.isNaN(date.getTime()) || date.getUTCDate() !== d ? undefined : date;
}

/** Feeds often give bare numbers: small amounts are hourly or daily pay, not yearly. */
function periodFromAmount(amount) {
  if (!amount) return null;
  if (amount < 100) return 'hour';
  if (amount < 1000) return 'day';
  return 'year';
}

// Titles that are never early-career, whatever the advert says about graduates or schemes.
const ALWAYS_SENIOR = /\b(directors?|head of|chief|vice[- ]president|vp|executive officer|partner at)\b/i;
// Words that mark the title itself as an early-career role ("Graduate Consultant", "Trainee Manager").
const ENTRY_TITLE = /\b(graduate|grad|trainee|intern(ship)?|apprentice(ship)?|placement|junior|entry[ -]level|work experience|insight)\b/i;

/**
 * True for senior titles: always for director/head of/chief, and for senior, lead, principal,
 * manager, consultant and band 7-9 unless the title also says graduate, trainee and so on.
 * A senior advert that only *mentions* a graduate scheme in its text must not be filed as one.
 */
function isSeniorTitle(title = '') {
  if (ALWAYS_SENIOR.test(title)) return true;
  return NOT_ENTRY.test(title) && !ENTRY_TITLE.test(title);
}

/**
 * Keeps a listing only if it's genuinely early-career: an internship, placement, scheme,
 * apprenticeship or work experience, or a job whose title marks it as entry level.
 * Keyword searches on job boards also return senior roles that merely mention "graduate".
 */
function isEarlyCareer(item) {
  if (!item || isSeniorTitle(item.title)) return false;
  return item.type !== 'job' || item.entryLevel === true;
}

// Words that show an advert belongs to one of WiseWorld's four fields.
// Checked against the title first, then the summary.
const FIELD_PATTERNS = {
  computing:
    /\b(software|developer|programm(er|ing)|coding|full[- ]?stack|front[- ]?end|back[- ]?end|web|devops|cloud|cyber|security analyst|data (analyst|scien\w*|engineer\w*)|machine learning|\bai\b|it support|it technician|it (graduate|apprentice|intern\w*|trainee)|service desk|help ?desk|network|infrastructure|database|sql|python|java(script)?|c#|\.net|computer|technology|tech|digital|qa tester|test engineer|systems? (analyst|administrator|engineer))\b/i,
  engineering:
    /\b(engineer(ing)?|mechanical|electrical|electronic|civil|structural|manufactur\w*|aerospace|automotive|chemical engineer\w*|cad|design technician|maintenance|mechatronic\w*|robotics|production|process engineer\w*|quality engineer\w*|rail|nuclear|energy|renewable|construction|surveyor|planning engineer)\b/i,
  science:
    /\b(scien\w*|laborator(y|ies)|lab\b|research|chemist(ry)?|biolog\w*|microbiolog\w*|biochem\w*|bioinformatic\w*|genetic\w*|genomic\w*|pharmacolog\w*|toxicolog\w*|analytical|assay|qc|quality control|clinical trial\w*|formulation|environmental|ecolog\w*|physic(s|ist)|geolog\w*|forensic)\b/i,
  healthcare:
    /\b(health(care)?|care assistant|support worker|nurs(e|es|ing)|midwi\w*|pharmac\w*|dispens\w*|clinical|clinic|patient|nhs|hospital|psycholog\w*|mental health|medical|doctor|dental|dentist|therap\w*|physio\w*|radiograph\w*|paramedic|optometr\w*|audiolog\w*|dietitian|phlebotom\w*|gp)\b/i,
};

/**
 * The field an advert belongs to. Keeps the search's own field when the advert fits it,
 * otherwise picks whichever field the title (then summary) matches, or null if none.
 */
function pickField(title, summary, preferred) {
  const fields = Object.keys(FIELD_PATTERNS);
  for (const text of [title, summary]) {
    if (!text) continue;
    if (preferred && FIELD_PATTERNS[preferred]?.test(text)) return preferred;
    const other = fields.find((f) => FIELD_PATTERNS[f].test(text));
    if (other) return other;
  }
  return null;
}

/** Same title + employer = the same advert, even when two job boards list it. */
function dedupeKey(title, employer) {
  const norm = (s) =>
    String(s || '')
      .toLowerCase()
      .replace(/\b(ltd|limited|plc|llp|uk|the|group)\b/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const t = norm(title);
  return t ? `${t}|${norm(employer)}` : undefined;
}

function slugify(...parts) {
  const base = parts
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70)
    .replace(/-+$/g, '');
  return `${base || 'opportunity'}-${crypto.randomBytes(3).toString('hex')}`;
}

module.exports = {
  pickField,
  FIELD_PATTERNS,
  parseUkDate,
  periodFromAmount,
  isEarlyCareer,
  isSeniorTitle,
  dedupeKey,
  classifyType,
  isEntryLevel,
  detectVisaSponsorship,
  detectWorkMode,
  toSummary,
  parseSalary,
  parseDate,
  slugify,
};
