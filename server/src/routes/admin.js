// Admin dashboard API. Every route needs an admin session.
const express = require('express');
const mongoose = require('mongoose');
const Opportunity = require('../models/Opportunity');
const { requireAdmin } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { HttpError, asyncHandler } = require('../utils/errors');
const admin = require('../services/adminOpportunities');
const Post = require('../models/Post');
const posts = require('../services/posts');
const team = require('../services/adminUsers');

const router = express.Router();
router.use(requireAdmin);
router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

function checkId(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'That listing does not exist.', 'NOT_FOUND');
}

router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    res.json(await admin.overview());
  })
);

router.get(
  '/opportunities',
  asyncHandler(async (req, res) => {
    const parsed = admin.listQuery.safeParse(req.query || {});
    if (!parsed.success) throw new HttpError(400, 'Invalid filter.', 'VALIDATION_ERROR');
    res.json(await admin.listForAdmin(parsed.data));
  })
);

router.get(
  '/opportunities/:id',
  asyncHandler(async (req, res) => {
    checkId(req.params.id);
    const doc = await Opportunity.findById(req.params.id);
    if (!doc) throw new HttpError(404, 'That listing does not exist.', 'NOT_FOUND');
    res.json({ opportunity: doc.toAdmin() });
  })
);

router.post(
  '/opportunities',
  validate(admin.opportunityInput),
  asyncHandler(async (req, res) => {
    const doc = await admin.createOpportunity(req.body);
    res.status(201).json({ opportunity: doc.toAdmin() });
  })
);

router.put(
  '/opportunities/:id',
  validate(admin.opportunityInput),
  asyncHandler(async (req, res) => {
    checkId(req.params.id);
    const doc = await admin.updateOpportunity(req.params.id, req.body);
    if (!doc) throw new HttpError(404, 'That listing does not exist.', 'NOT_FOUND');
    res.json({ opportunity: doc.toAdmin() });
  })
);

// Hide, close or reopen a listing; or let imports update it again (adminLocked: false).
router.patch(
  '/opportunities/:id',
  validate(admin.statusInput),
  asyncHandler(async (req, res) => {
    checkId(req.params.id);
    const doc = await admin.setStatus(req.params.id, req.body);
    if (!doc) throw new HttpError(404, 'That listing does not exist.', 'NOT_FOUND');
    res.json({ opportunity: doc.toAdmin() });
  })
);

// Only WiseWorld's own posts can be deleted. Imported ones are hidden instead,
// because the next import would simply add them back.
router.delete(
  '/opportunities/:id',
  asyncHandler(async (req, res) => {
    checkId(req.params.id);
    const doc = await Opportunity.findById(req.params.id);
    if (!doc) throw new HttpError(404, 'That listing does not exist.', 'NOT_FOUND');
    if (doc.source?.name !== 'wiseworld') {
      throw new HttpError(409, 'Imported listings come back with the next import, so hide them instead.', 'HIDE_INSTEAD');
    }
    await Opportunity.deleteOne({ _id: doc._id });
    res.status(204).end();
  })
);

/* ---------- blog ---------- */
function checkPostId(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'That post does not exist.', 'NOT_FOUND');
}

router.get(
  '/posts',
  asyncHandler(async (req, res) => {
    const parsed = posts.adminListQuery.safeParse(req.query || {});
    if (!parsed.success) throw new HttpError(400, 'Invalid filter.', 'VALIDATION_ERROR');
    res.json(await posts.listForAdmin(parsed.data));
  })
);

router.get(
  '/posts/:id',
  asyncHandler(async (req, res) => {
    checkPostId(req.params.id);
    const doc = await Post.findById(req.params.id);
    if (!doc) throw new HttpError(404, 'That post does not exist.', 'NOT_FOUND');
    res.json({ post: doc.toAdmin() });
  })
);

router.post(
  '/posts',
  validate(posts.postInput),
  asyncHandler(async (req, res) => {
    const doc = await posts.createPost(req.body);
    res.status(201).json({ post: doc.toAdmin() });
  })
);

router.put(
  '/posts/:id',
  validate(posts.postInput),
  asyncHandler(async (req, res) => {
    checkPostId(req.params.id);
    const doc = await posts.updatePost(req.params.id, req.body);
    if (!doc) throw new HttpError(404, 'That post does not exist.', 'NOT_FOUND');
    res.json({ post: doc.toAdmin() });
  })
);

router.delete(
  '/posts/:id',
  asyncHandler(async (req, res) => {
    checkPostId(req.params.id);
    const doc = await Post.findByIdAndDelete(req.params.id);
    if (!doc) throw new HttpError(404, 'That post does not exist.', 'NOT_FOUND');
    res.status(204).end();
  })
);

// ---- Admin team: only admins can register other admins ----

router.get(
  '/admins',
  asyncHandler(async (req, res) => {
    res.json({ admins: await team.listAdmins(), me: String(req.user._id) });
  })
);

router.post(
  '/admins',
  validate(team.adminInput),
  asyncHandler(async (req, res) => {
    const result = await team.registerAdmin(req.body);
    res.status(result.created ? 201 : 200).json(result);
  })
);

router.delete(
  '/admins/:id',
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'That admin does not exist.', 'NOT_FOUND');
    await team.removeAdmin(req.params.id, req.user);
    res.status(204).end();
  })
);

module.exports = router;
