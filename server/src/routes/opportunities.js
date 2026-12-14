const express = require('express');
const Opportunity = require('../models/Opportunity');
const { searchSchema, searchOpportunities } = require('../services/opportunitySearch');
const { HttpError, asyncHandler } = require('../utils/errors');

const router = express.Router();

// Public: anyone can search without an account.
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = searchSchema.safeParse(req.query || {});
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const err = new HttpError(400, `Invalid search: ${issue.path.join('.')}`, 'VALIDATION_ERROR');
      err.field = issue.path.join('.');
      throw err;
    }
    res.set('Cache-Control', 'public, max-age=60');
    res.json(await searchOpportunities(parsed.data));
  })
);

router.get(
  '/:slug',
  asyncHandler(async (req, res) => {
    const slug = String(req.params.slug).slice(0, 120);
    const doc = await Opportunity.findOne({ slug, status: { $ne: 'removed' } });
    if (!doc) throw new HttpError(404, 'That opportunity has been removed or never existed.', 'NOT_FOUND');
    Opportunity.updateOne({ _id: doc._id }, { $inc: { viewCount: 1 } }).catch(() => {});
    res.set('Cache-Control', 'public, max-age=60');
    res.json({ opportunity: doc.toPublic() });
  })
);

module.exports = router;
