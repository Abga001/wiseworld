const config = require('../config');
const Opportunity = require('../models/Opportunity');
const { slugify, dedupeKey, pickField, isEarlyCareer, isSeniorTitle } = require('./classify');
const { fetchNhs } = require('./nhs');
const { fetchAdzuna } = require('./adzuna');
const { fetchReed } = require('./reed');

// Run order matters: when two feeds carry the same advert, the one run first keeps it.
// NHS Jobs and Reed are the original sources; Adzuna gathers adverts from many boards.
const SOURCE_ORDER = ['nhs', 'reed', 'adzuna'];
const PREFERRED_OVER = { reed: ['nhs'], adzuna: ['nhs', 'reed'] };

// Each run only reads the newest few pages of every search, so an advert that drops off
// those pages may well still be open. A listing is closed when its closing date passes,
// or when no run has seen it for this many days (Adzuna gives no closing dates).
const MISSING_GRACE_DAYS = { nhs: 21, reed: 21, adzuna: 14 };
const DAY_MS = 24 * 60 * 60 * 1000;

/** Removes undefined values and empty objects, keeping Dates and arrays intact. */
function compact(value) {
  if (Array.isArray(value) || value instanceof Date || value === null || typeof value !== 'object') return value;
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (v === undefined) continue;
    const c = compact(v);
    if (c && typeof c === 'object' && !Array.isArray(c) && !(c instanceof Date) && !Object.keys(c).length) continue;
    out[k] = c;
  }
  return out;
}

/**
 * Saves a source's listings: inserts new ones, updates ones we've seen,
 * and closes that source's listings that have disappeared from the feed.
 */
async function saveListings(sourceName, items, { runStartedAt = new Date(), closeMissing = true } = {}) {
  const now = new Date();
  let inserted = 0;
  let updated = 0;
  let duplicates = 0;

  // Skip adverts a preferred feed already lists (same title and employer).
  const keyed = items.map((raw) => ({ ...raw, dedupeKey: dedupeKey(raw.title, raw.employerName) }));
  const preferred = PREFERRED_OVER[sourceName] || [];
  let taken = new Set();
  if (preferred.length) {
    const keys = [...new Set(keyed.map((i) => i.dedupeKey).filter(Boolean))];
    const existing = keys.length
      ? await Opportunity.find({ dedupeKey: { $in: keys }, status: 'live', 'source.name': { $in: preferred } }, { dedupeKey: 1 }).lean()
      : [];
    taken = new Set(existing.map((e) => e.dedupeKey));
  }

  // Listings an admin has edited or hidden: only note that the feed still has them.
  const lockedIds = new Set(
    (await Opportunity.find({ 'source.name': sourceName, adminLocked: true }, { 'source.externalId': 1 }).lean()).map(
      (d) => d.source?.externalId
    )
  );
  let locked = 0;

  for (const raw of keyed) {
    if (raw.dedupeKey && taken.has(raw.dedupeKey)) {
      duplicates += 1;
      continue;
    }
    if (lockedIds.has(raw.source?.externalId)) {
      await Opportunity.updateOne(
        { 'source.name': sourceName, 'source.externalId': raw.source.externalId },
        { $set: { lastSeenAt: runStartedAt } }
      );
      locked += 1;
      continue;
    }
    const item = compact(raw);
    const { source, ...fields } = item;
    const closed = item.closingDate && item.closingDate < now;
    const res = await Opportunity.updateOne(
      { 'source.name': sourceName, 'source.externalId': source.externalId },
      {
        $set: { ...fields, source, status: closed ? 'closed' : 'live', lastSeenAt: runStartedAt },
        $setOnInsert: { slug: slugify(item.title, item.employerName) },
      },
      { upsert: true }
    );
    if (res.upsertedCount) inserted += 1;
    else if (res.modifiedCount) updated += 1;
  }

  let closedMissing = 0;
  // Only close missing listings after a run that actually returned data,
  // so a feed outage doesn't wipe out every listing.
  if (closeMissing && items.length > 0) {
    const graceDays = MISSING_GRACE_DAYS[sourceName] ?? 14;
    const cutoff = new Date(runStartedAt.getTime() - graceDays * DAY_MS);
    const res = await Opportunity.updateMany(
      { 'source.name': sourceName, status: 'live', lastSeenAt: { $lt: cutoff } },
      { $set: { status: 'closed' } }
    );
    closedMissing = res.modifiedCount;
  }
  return { fetched: items.length, inserted, updated, duplicates, locked, closedMissing };
}

/** Closes listings whose closing date has passed (any source). */
async function closeExpired() {
  const res = await Opportunity.updateMany(
    { status: 'live', closingDate: { $lt: new Date() } },
    { $set: { status: 'closed' } }
  );
  return res.modifiedCount;
}

/**
 * Reopens listings an earlier version closed too soon: ones that are still before
 * their closing date and were seen by a run within the grace period.
 */
async function reopenStillOpen(now = new Date()) {
  const res = await Opportunity.updateMany(
    {
      status: 'closed',
      closingDate: { $gt: now },
      lastSeenAt: { $gte: new Date(now.getTime() - 21 * DAY_MS) },
      'source.name': { $in: ['nhs', 'reed'] },
      adminLocked: { $ne: true },
    },
    { $set: { status: 'live' } }
  );
  return res.modifiedCount;
}

/**
 * Re-checks live imported listings against the current rules, so adverts imported by an
 * older, looser version are filed under the right field or removed.
 * Reed and Adzuna (keyword searches) get the full early-career check; NHS listings are
 * only removed for senior titles (director, head of, lead…).
 */
async function tidyListings() {
  const docs = await Opportunity.find(
    { 'source.name': { $in: ['reed', 'adzuna', 'nhs'] }, status: 'live', adminLocked: { $ne: true } },
    { title: 1, summary: 1, field: 1, type: 1, entryLevel: 1, 'source.name': 1 }
  ).lean();
  const removeIds = [];
  const moves = [];
  for (const d of docs) {
    if (d.source?.name === 'nhs') {
      if (isSeniorTitle(d.title)) removeIds.push(d._id);
      continue;
    }
    const field = pickField(d.title, d.summary, d.field);
    if (!field || !isEarlyCareer(d)) removeIds.push(d._id);
    else if (field !== d.field) moves.push({ updateOne: { filter: { _id: d._id }, update: { $set: { field, 'source.category': field } } } });
  }
  if (removeIds.length) await Opportunity.updateMany({ _id: { $in: removeIds } }, { $set: { status: 'removed' } });
  if (moves.length) await Opportunity.bulkWrite(moves);
  return { removed: removeIds.length, refiled: moves.length };
}

async function runImports({ sources = SOURCE_ORDER, log = console.log, sample = false } = {}) {
  const summary = {};
  const ordered = [...sources].sort((a, b) => SOURCE_ORDER.indexOf(a) - SOURCE_ORDER.indexOf(b));
  for (const name of ordered) {
    const runStartedAt = new Date();
    try {
      let items = null;
      if (name === 'nhs') {
        items = await fetchNhs({ keywords: config.imports.nhsKeywords, maxPages: config.imports.nhsMaxPages, log, sample });
      } else if (name === 'reed') {
        items = await fetchReed({ ...config.imports.reed, log, sample });
      } else if (name === 'adzuna') {
        items = await fetchAdzuna({ ...config.imports.adzuna, log, sample });
      }
      if (items === null) {
        summary[name] = { skipped: true };
        continue;
      }
      summary[name] = await saveListings(name, items, { runStartedAt });
      log(`[import] ${name}: ${JSON.stringify(summary[name])}`);
    } catch (err) {
      summary[name] = { error: err.message };
      log(`[import] ${name} failed: ${err.message}`);
    }
  }
  summary.expiredClosed = await closeExpired();
  summary.reopened = await reopenStillOpen();
  if (ordered.includes('reed')) summary.tidied = await tidyListings();
  return summary;
}

/** Runs imports on a timer inside the API process (set IMPORT_EVERY_HOURS). */
function scheduleImports() {
  const hours = config.imports.everyHours;
  if (!hours) return null;
  const run = () => runImports().catch((err) => console.error('[import] scheduled run failed:', err));
  setTimeout(run, 30 * 1000); // shortly after start-up
  const timer = setInterval(run, hours * 60 * 60 * 1000);
  timer.unref();
  console.log(`[import] scheduled every ${hours}h`);
  return timer;
}

module.exports = { saveListings, closeExpired, reopenStillOpen, tidyListings, runImports, scheduleImports, compact, SOURCE_ORDER, MISSING_GRACE_DAYS };
