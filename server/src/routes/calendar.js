const express = require('express');
const mongoose = require('mongoose');
const CalendarEntry = require('../models/CalendarEntry');
const { requireAdmin } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { HttpError, asyncHandler } = require('../utils/errors');
const {
  rangeSchema,
  entrySchema,
  cleanEntry,
  entryEvents,
  getCalendar,
  publishedEntries,
  buildIcs,
  feedName,
  ukToday,
  addDays,
} = require('../services/calendar');

const router = express.Router();

function parseQuery(schema, query) {
  const parsed = schema.safeParse(query || {});
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue.path.join('.');
    const err = new HttpError(400, `Invalid ${field || 'request'}: ${issue.message}`, 'VALIDATION_ERROR');
    err.field = field || undefined;
    throw err;
  }
  return parsed.data;
}

function sendIcs(res, body, filename, download) {
  res.set('Content-Type', 'text/calendar; charset=utf-8');
  res.set('Content-Disposition', `${download ? 'attachment' : 'inline'}; filename="${filename}"`);
  res.set('Cache-Control', 'public, max-age=900');
  res.send(body);
}

// ---------- public ----------

// Deadlines between two dates. Anyone can view the calendar without an account.
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const query = parseQuery(rangeSchema, req.query);
    res.set('Cache-Control', 'public, max-age=300');
    res.json(await getCalendar(query));
  })
);

// Subscribable feed, e.g. /api/calendar/feed.ics?type=internship&field=computing
router.get(
  '/feed.ics',
  asyncHandler(async (req, res) => {
    const { type, field } = parseQuery(rangeSchema, { type: req.query.type, field: req.query.field });
    const from = addDays(ukToday(), -31);
    const entries = await publishedEntries({ type, field });
    const events = entries.flatMap(entryEvents).filter((e) => (e.precision === 'month' ? e.date >= from.slice(0, 7) : e.date >= from));
    sendIcs(res, buildIcs(events, { name: feedName({ type, field }) }), 'wiseworld-deadlines.ics', false);
  })
);

// One programme as a calendar file: /api/calendar/entries/nhs-gmts-2028.ics
router.get(
  '/entries/:file',
  asyncHandler(async (req, res) => {
    const match = String(req.params.file).match(/^([a-z0-9-]{3,80})\.ics$/);
    if (!match) throw new HttpError(404, 'Not found.', 'NOT_FOUND');
    const doc = await CalendarEntry.findOne({ key: match[1], status: 'published' });
    if (!doc) throw new HttpError(404, 'That calendar entry has been removed.', 'NOT_FOUND');
    const entry = doc.toPublic();
    sendIcs(res, buildIcs(entryEvents(entry), { name: entry.title }), `${entry.key}.ics`, true);
  })
);

// ---------- admin ----------

function checkId(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'That entry does not exist.', 'NOT_FOUND');
}

router.get(
  '/admin/entries',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const docs = await CalendarEntry.find({}).sort({ updatedAt: -1 }).limit(1000);
    res.json({ entries: docs.map((d) => d.toPublic()) });
  })
);

router.post(
  '/admin/entries',
  requireAdmin,
  validate(entrySchema),
  asyncHandler(async (req, res) => {
    const { set } = cleanEntry(req.body);
    const doc = await CalendarEntry.create({ ...set, checkedAt: new Date(), createdBy: req.user._id });
    res.status(201).json({ entry: doc.toPublic() });
  })
);

router.put(
  '/admin/entries/:id',
  requireAdmin,
  validate(entrySchema),
  asyncHandler(async (req, res) => {
    checkId(req.params.id);
    const { set, unset } = cleanEntry(req.body);
    const update = { $set: { ...set, checkedAt: new Date() } };
    if (Object.keys(unset).length) update.$unset = unset;
    const doc = await CalendarEntry.findOneAndUpdate({ _id: req.params.id }, update, { new: true, runValidators: true });
    if (!doc) throw new HttpError(404, 'That entry does not exist.', 'NOT_FOUND');
    res.json({ entry: doc.toPublic() });
  })
);

router.delete(
  '/admin/entries/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    checkId(req.params.id);
    const result = await CalendarEntry.deleteOne({ _id: req.params.id });
    if (!result.deletedCount) throw new HttpError(404, 'That entry does not exist.', 'NOT_FOUND');
    res.status(204).end();
  })
);

module.exports = router;
