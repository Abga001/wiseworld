const { z } = require('zod');
const CalendarEntry = require('../models/CalendarEntry');
const Opportunity = require('../models/Opportunity');
const seed = require('../data/calendarSeed');

const { CALENDAR_TYPES, FIELDS, DAY_OR_MONTH } = CalendarEntry;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAX_SPAN_DAYS = 400;

// Opportunity types that also exist on the calendar, so job closing dates can be filtered the same way.
const JOB_TYPES = { internship: 'internship', placement: 'placement', scheme: 'scheme' };

const TYPE_LABELS = {
  internship: 'Internship',
  spring_week: 'Spring week',
  placement: 'Placement',
  scheme: 'Graduate scheme',
  training_post: 'Training post',
  research_placement: 'Research placement',
};

/** Today's date in the UK, as YYYY-MM-DD. */
function ukToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(now);
}

function addDays(day, n) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function daysBetween(a, b) {
  return Math.round((new Date(`${b}T00:00:00Z`) - new Date(`${a}T00:00:00Z`)) / 86400000);
}

const flag = z.enum(['1', 'true']).optional().transform((v) => Boolean(v));

const rangeSchema = z
  .object({
    from: z.string().regex(DAY, { error: 'Use YYYY-MM-DD' }).optional(),
    to: z.string().regex(DAY, { error: 'Use YYYY-MM-DD' }).optional(),
    type: z.enum(CALENDAR_TYPES).optional(),
    field: z.enum(FIELDS).optional(),
    jobs: flag,
  })
  .transform((q) => {
    const from = q.from || ukToday();
    const to = q.to || addDays(from, 365);
    return { ...q, from, to };
  })
  .refine((q) => q.from <= q.to, { error: '"from" must be on or before "to"', path: ['to'] })
  .refine((q) => daysBetween(q.from, q.to) <= MAX_SPAN_DAYS, { error: 'Pick a shorter date range', path: ['to'] });

const optionalDate = z.union([z.string().regex(DAY_OR_MONTH, { error: 'Use YYYY-MM-DD or YYYY-MM' }), z.literal('')]).optional();

const entrySchema = z
  .object({
    key: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9-]{3,80}$/, { error: 'Use 3 to 80 lowercase letters, numbers and dashes' }),
    title: z.string().trim().min(3).max(160),
    organisation: z.string().trim().min(2).max(120),
    type: z.enum(CALENDAR_TYPES),
    fields: z.array(z.enum(FIELDS)).max(4).default([]),
    summary: z.string().trim().max(600).default(''),
    opensOn: optionalDate,
    closesOn: optionalDate,
    closesTime: z.union([z.string().regex(/^\d{2}:\d{2}$/, { error: 'Use HH:MM' }), z.literal('')]).optional(),
    keyDates: z
      .array(z.object({ on: z.string().regex(DAY_OR_MONTH), label: z.string().trim().min(2).max(120) }))
      .max(10)
      .default([]),
    rolling: z.boolean().default(false),
    expected: z.boolean().default(false),
    startsLabel: z.string().trim().max(60).optional(),
    url: z.url({ protocol: /^https?$/, error: 'Enter the full official link, starting https://' }).max(500),
    status: z.enum(['published', 'draft']).default('published'),
  })
  .strict()
  .refine((e) => e.rolling || e.opensOn || e.closesOn, {
    error: 'Add an opening or closing date, or tick "Rolling"',
    path: ['closesOn'],
  });

/** Drops empty strings so optional dates can be cleared from the admin form. */
function cleanEntry(data) {
  const out = { ...data };
  const unset = {};
  ['opensOn', 'closesOn', 'closesTime', 'startsLabel'].forEach((k) => {
    if (out[k] === '' || out[k] === undefined) {
      delete out[k];
      unset[k] = 1;
    }
  });
  return { set: out, unset };
}

/** Does a stored date ('YYYY-MM-DD' or 'YYYY-MM') fall within [from, to]? Month dates count if any day of the month does. */
function inRange(value, from, to) {
  if (!value) return false;
  if (value.length === 7) return value >= from.slice(0, 7) && value <= to.slice(0, 7);
  return value >= from && value <= to;
}

/** Turns one programme into its dated events: opens, closes and any extra key dates. */
function entryEvents(entry) {
  const id = entry.id;
  const events = [];
  if (entry.opensOn) events.push({ id: `${id}:opens`, kind: 'opens', date: entry.opensOn });
  if (entry.closesOn) events.push({ id: `${id}:closes`, kind: 'closes', date: entry.closesOn, time: entry.closesTime || null });
  (entry.keyDates || []).forEach((k, i) => events.push({ id: `${id}:key${i}`, kind: 'key', date: k.on, label: k.label }));
  return events.map((e) => ({ ...e, precision: e.date.length === 7 ? 'month' : 'day', expected: entry.expected, source: 'programme', entry }));
}

function sortEvents(a, b) {
  // Month-only dates sort to the start of their month; closing dates before openings on the same day.
  const order = { closes: 0, key: 1, opens: 2 };
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  return (order[a.kind] ?? 3) - (order[b.kind] ?? 3);
}

async function publishedEntries({ type, field }) {
  const filter = { status: 'published' };
  if (type) filter.type = type;
  if (field) filter.fields = field;
  const docs = await CalendarEntry.find(filter).sort({ closesOn: 1 }).limit(1000);
  return docs.map((d) => d.toPublic());
}

async function jobEvents({ from, to, type, field }) {
  if (type && !JOB_TYPES[type]) return [];
  const filter = {
    status: 'live',
    closingDate: { $gte: new Date(`${from}T00:00:00Z`), $lte: new Date(`${to}T23:59:59Z`) },
  };
  if (type) filter.type = JOB_TYPES[type];
  if (field) filter.field = field;
  const docs = await Opportunity.find(filter).sort({ closingDate: 1 }).limit(300);
  return docs.map((doc) => {
    const o = typeof doc.toPublic === 'function' ? doc.toPublic() : doc;
    const date = ukToday(new Date(o.closingDate));
    return {
      id: `job:${o.slug}`,
      kind: 'closes',
      date,
      precision: 'day',
      expected: false,
      source: 'job',
      job: { slug: o.slug, title: o.title, employerName: o.employerName, type: o.type, field: o.field },
    };
  });
}

/** Everything the calendar page needs for one date range. */
async function getCalendar(query) {
  const entries = await publishedEntries(query);
  const events = entries.flatMap(entryEvents).filter((e) => inRange(e.date, query.from, query.to));
  if (query.jobs) events.push(...(await jobEvents(query)));
  events.sort(sortEvents);

  // Rolling programmes with no closing date yet stay visible while they are open.
  const today = ukToday();
  const rolling = entries.filter((e) => e.rolling && (!e.closesOn || e.closesOn >= today.slice(0, e.closesOn.length)));
  return { from: query.from, to: query.to, events, rolling };
}

// ---------- calendar files (.ics) ----------

function icsText(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/** Folds lines at 75 bytes, as calendar apps expect, without splitting a character. */
function fold(line) {
  const parts = [];
  let current = '';
  let bytes = 0;
  for (const ch of line) {
    const size = Buffer.byteLength(ch);
    const limit = parts.length ? 74 : 75; // continuation lines start with a space
    if (bytes + size > limit) {
      parts.push(current);
      current = '';
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  parts.push(current);
  return parts.join('\r\n ');
}

const compact = (day) => day.replace(/-/g, '');

function eventTitle(event) {
  const e = event.entry;
  const name = `${e.title} (${e.organisation})`;
  if (event.kind === 'opens') return `${event.precision === 'month' ? 'Expected to open' : 'Opens'}: ${name}`;
  if (event.kind === 'key') return `${event.label}: ${name}`;
  const time = event.time ? ` ${event.time}` : '';
  return `${event.precision === 'month' ? 'Expected to close' : `Closes${time}`}: ${name}`;
}

function eventDescription(event) {
  const e = event.entry;
  const lines = [e.summary];
  if (event.precision === 'month') lines.push('Only the month is known. Check the official site for the exact date.');
  if (e.expected) lines.push('This date is estimated from last year’s timetable. Check the official site before you rely on it.');
  if (e.startsLabel) lines.push(`Starts: ${e.startsLabel}`);
  lines.push(`Official site: ${e.url}`, 'From the WiseWorld calendar: https://wiseworld.uk/calendar');
  return lines.filter(Boolean).join('\n');
}

function vevent(event, stamp) {
  const start = event.precision === 'month' ? `${event.date}-01` : event.date;
  const lines = [
    'BEGIN:VEVENT',
    `UID:${event.id.replace(/[^a-z0-9:-]/gi, '')}@wiseworld.uk`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(start)}`,
    `DTEND;VALUE=DATE:${compact(addDays(start, 1))}`,
    `SUMMARY:${icsText(eventTitle(event))}`,
    `DESCRIPTION:${icsText(eventDescription(event))}`,
    `URL:${icsText(event.entry.url)}`,
    'TRANSP:TRANSPARENT',
  ];
  if (event.kind === 'closes' && event.precision === 'day') {
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(eventTitle(event))}`, 'TRIGGER:-P3D', 'END:VALARM');
  }
  lines.push('END:VEVENT');
  return lines;
}

/** A calendar file. Times are all-day events so they never shift between time zones. */
function buildIcs(events, { name = 'WiseWorld deadlines', now = new Date() } = {}) {
  const stamp = `${now.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//WiseWorld//Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsText(name)}`,
    'X-WR-TIMEZONE:Europe/London',
    'REFRESH-INTERVAL;VALUE=DURATION:PT12H',
    'X-PUBLISHED-TTL:PT12H',
    ...events.filter((e) => e.source === 'programme').flatMap((e) => vevent(e, stamp)),
    'END:VCALENDAR',
  ];
  return `${lines.map(fold).join('\r\n')}\r\n`;
}

function feedName({ type, field }) {
  const parts = ['WiseWorld'];
  if (field) parts.push(field[0].toUpperCase() + field.slice(1));
  parts.push(type ? `${TYPE_LABELS[type].toLowerCase()} deadlines` : 'deadlines');
  return parts.join(' ');
}

/** Adds the starter dates. Existing entries with the same key are updated, never duplicated. */
async function seedCalendar({ onlyIfEmpty = false } = {}) {
  if (onlyIfEmpty && (await CalendarEntry.countDocuments({})) > 0) return { added: 0, updated: 0, skipped: true };
  let added = 0;
  let updated = 0;
  for (const entry of seed) {
    // eslint-disable-next-line no-await-in-loop
    const res = await CalendarEntry.updateOne({ key: entry.key }, { $set: entry }, { upsert: true, runValidators: true });
    if (res.upsertedCount) added += 1;
    else if (res.modifiedCount) updated += 1;
  }
  return { added, updated, skipped: false };
}

module.exports = {
  TYPE_LABELS,
  rangeSchema,
  entrySchema,
  cleanEntry,
  inRange,
  entryEvents,
  getCalendar,
  publishedEntries,
  buildIcs,
  feedName,
  seedCalendar,
  ukToday,
  addDays,
};
