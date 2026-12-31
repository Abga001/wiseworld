// The public blog: published posts only.
const express = require('express');
const Post = require('../models/Post');
const { HttpError, asyncHandler } = require('../utils/errors');
const posts = require('../services/posts');

const router = express.Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = posts.listQuery.safeParse(req.query || {});
    if (!parsed.success) throw new HttpError(400, 'Invalid filter.', 'VALIDATION_ERROR');
    res.set('Cache-Control', 'public, max-age=60');
    res.json(await posts.listPublished(parsed.data));
  })
);

router.get(
  '/:slug',
  asyncHandler(async (req, res) => {
    const slug = String(req.params.slug || '').toLowerCase();
    if (!/^[a-z0-9-]{1,90}$/.test(slug)) throw new HttpError(404, 'That post does not exist.', 'NOT_FOUND');
    const doc = await Post.findOne({ slug, status: 'published', publishedAt: { $lte: new Date() } });
    if (!doc) throw new HttpError(404, 'That post does not exist.', 'NOT_FOUND');
    res.set('Cache-Control', 'public, max-age=60');
    res.json({ post: doc.toPublic() });
  })
);

module.exports = router;
