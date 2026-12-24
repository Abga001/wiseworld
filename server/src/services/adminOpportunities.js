// Admin dashboard: posting, editing and hiding listings.
const crypto = require('crypto');
const { z } = require('zod');
const Opportunity = require('../models/Opportunity');
const CalendarEntry = require('../models/CalendarEntry');
const { slugify, dedupeKey } = require('../importers/classify');

// Read from the model (falls back to the same lists when a test stubs the model out).
const TYPES = Opportunity.TYPES || ['work_experience', 'internship', 'placement', 'scheme', 'job', 'apprenticeship', 'volunteering'];
const FIELDS = Opportunity.FIELDS || ['computing', 'engineering', 'science', 'healthcare'];
const SOURCES = Opportunity.SOURCES || ['nhs', 'reed', 'adzuna', 'employer', 'wiseworld'];
const STATUSES = ['live', 'closed', 'removed'];

const blankToUndefined = (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v);
const text = (max) => z.preprocess(blankToUndefined, z.string().trim().max(max).optional());
const money = z.preprocess(
  (v) => (v === '' || v === null ? undefined : typeof v === 'string' ? Number(v.replace(/[£,\s]/g, '')) : v),
  z.number().min(0).max(10_000_000).optional()
);
const isoDate = z.preprocess(
  (v) => (v === '' || v === null ? undefined : v),
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date like 2027-01-31')
    .optional()
);

// Where "Apply" goes: a web address, or an email address for posts like "email your CV to…".
const applyLink = z
  .string()
  .trim()
  .min(1, 'Add a link or email address for applying')
  .max(1000)
  .transform((v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? `mailto:${v}` : v))
  .refine((v) => /^(https?:\/\/|mailto:)/i.test(v), 'Start the link with https:// (or give an email address)');

const opportunityInput = z
  .object({
    title: z.string().trim().min(3, 'Add a title').max(200),
    type: z.enum(TYPES),
    field: z.enum(FIELDS),
    employerName: text(200),
    summary: text(2000),
    location: z.object({ display: text(200), postcode: text(12) }).optional(),
    workMode: z.preprocess(blankToUndefined, z.enum(['onsite', 'hybrid', 'remote']).nullable().optional()),
    salary: z
      .object({
        text: text(120),
        min: money,
        max: money,
        period: z.preprocess(blankToUndefined, z.enum(['year', 'hour', 'day']).nullable().optional()),
      })
      .optional(),
    contractType: text(80),
    hours: text(80),
    entryLevel: z.boolean().optional(),
    visaSponsorship: z.boolean().nullable().optional(),
    closingDate: isoDate,
    applyUrl: applyLink,
    status: z.enum(STATUSES).optional(),
  })
  .refine((o) => !o.salary?.min || !o.salary?.max || o.salary.min <= o.salary.max, {
    message: 'Lowest salary is above the highest',
    path: ['salary', 'min'],
  });

const statusInput = z
  .object({
    status: z.enum(STATUSES).optional(),
    adminLocked: z.boolean().optional(),
  })
  .refine((o) => o.status !== undefined || o.adminLocked !== undefined, 'Nothing to change');

const listQuery = z.object({
  q: z.preprocess(blankToUndefined, z.string().trim().max(100).optional()),
  status: z.preprocess(blankToUndefined, z.enum([...STATUSES, 'all']).optional()),
  source: z.preprocess(blankToUndefined, z.enum(SOURCES).optional()),
  type: z.preprocess(blankToUndefined, z.enum(TYPES).optional()),
  edited: z.preprocess(blankToUndefined, z.enum(['1']).optional()),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

const PAGE_SIZE = 25;

/** UK closing dates: the end of that day in London. */
function closingDateFrom(iso) {
  if (!iso) return undefined;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 22, 59));
}

/** Turns dashboard input into a $set / $unset pair (blank boxes clear the old value). */
function toUpdate(input) {
  const set = {
    title: input.title,
    type: input.type,
    field: input.field,
    applyUrl: input.applyUrl,
    entryLevel: input.entryLevel ?? input.type !== 'job',
    visaSponsorship: input.visaSponsorship ?? null,
    workMode: input.workMode ?? null,
  };
  const unset = {};
  const optional = {
    employerName: input.employerName,
    summary: input.summary,
    'location.display': input.location?.display,
    'location.postcode': input.location?.postcode,
    'salary.text': input.salary?.text,
    'salary.min': input.salary?.min,
    'salary.max': input.salary?.max,
    'salary.period': input.salary?.period ?? undefined,
    contractType: input.contractType,
    hours: input.hours,
    closingDate: closingDateFrom(input.closingDate),
  };
  for (const [k, v] of Object.entries(optional)) {
    if (v === undefined) unset[k] = '';
    else set[k] = v;
  }
  set.dedupeKey = dedupeKey(input.title, input.employerName);
  if (input.status) set.status = input.status;
  return { set, unset };
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function listForAdmin(query) {
  const filter = {};
  filter.status = query.status === 'all' ? { $exists: true } : query.status || 'live';
  if (query.source) filter['source.name'] = query.source;
  if (query.type) filter.type = query.type;
  if (query.edited) filter.adminLocked = true;
  if (query.q) {
    const re = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ title: re }, { employerName: re }, { 'location.display': re }];
  }
  const [docs, total] = await Promise.all([
    Opportunity.find(filter)
      .sort({ updatedAt: -1 })
      .skip((query.page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE),
    Opportunity.countDocuments(filter),
  ]);
  return { opportunities: docs.map((d) => d.toAdmin()), total, page: query.page, pageSize: PAGE_SIZE };
}

async function createOpportunity(input) {
  const { set } = toUpdate(input);
  const doc = new Opportunity({
    status: input.status || 'live',
    slug: slugify(input.title, input.employerName),
    postedAt: new Date(),
    lastSeenAt: new Date(),
    source: { name: 'wiseworld', externalId: `ww-${crypto.randomBytes(8).toString('hex')}`, attribution: 'WiseWorld' },
    adminEditedAt: new Date(),
  });
  // set() understands dotted paths like 'location.display'.
  for (const [path, value] of Object.entries(set)) doc.set(path, value);
  await doc.save();
  return doc;
}

async function updateOpportunity(id, input) {
  const { set, unset } = toUpdate(input);
  const update = { $set: { ...set, adminLocked: true, adminEditedAt: new Date() } };
  if (Object.keys(unset).length) update.$unset = unset;
  return Opportunity.findByIdAndUpdate(id, update, { new: true, runValidators: true });
}

async function setStatus(id, { status, adminLocked }) {
  const $set = {};
  if (status) {
    $set.status = status;
    $set.adminLocked = true; // a hide or reopen must survive the next import
    $set.adminEditedAt = new Date();
  }
  if (adminLocked !== undefined) $set.adminLocked = adminLocked;
  return Opportunity.findByIdAndUpdate(id, { $set }, { new: true });
}

async function overview() {
  const [bySource, byType, statusCounts, lastSeen, edited, calendar, recent] = await Promise.all([
    Opportunity.aggregate([{ $match: { status: 'live' } }, { $group: { _id: '$source.name', n: { $sum: 1 } } }]),
    Opportunity.aggregate([{ $match: { status: 'live' } }, { $group: { _id: '$type', n: { $sum: 1 } } }]),
    Opportunity.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Opportunity.aggregate([
      { $match: { 'source.name': { $in: ['nhs', 'reed', 'adzuna'] } } },
      { $group: { _id: '$source.name', at: { $max: '$lastSeenAt' } } },
    ]),
    Opportunity.countDocuments({ adminLocked: true }),
    CalendarEntry.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Opportunity.find({ adminEditedAt: { $exists: true } }).sort({ adminEditedAt: -1 }).limit(5),
  ]);
  const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id ?? 'unknown', r.n ?? r.at]));
  return {
    live: { bySource: toMap(bySource), byType: toMap(byType) },
    statuses: toMap(statusCounts),
    lastImport: toMap(lastSeen),
    editedCount: edited,
    calendar: toMap(calendar),
    recentEdits: recent.map((d) => d.toAdmin()),
  };
}

module.exports = {
  opportunityInput,
  statusInput,
  listQuery,
  listForAdmin,
  createOpportunity,
  updateOpportunity,
  setStatus,
  overview,
  toUpdate,
  PAGE_SIZE,
};
