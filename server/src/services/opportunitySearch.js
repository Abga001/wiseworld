const { z } = require('zod');
const Opportunity = require('../models/Opportunity');

const flag = z
  .union([z.literal('1'), z.literal('true'), z.literal('0'), z.literal('false'), z.literal('')])
  .transform((v) => v === '1' || v === 'true')
  .optional();

const searchSchema = z.object({
  q: z.string().trim().max(100).optional(),
  type: z.enum(Opportunity.TYPES).optional().or(z.literal('').transform(() => undefined)),
  field: z.enum(Opportunity.FIELDS).optional().or(z.literal('').transform(() => undefined)),
  location: z.string().trim().max(80).optional(),
  remote: flag,
  visa: flag,
  entry: flag,
  source: z.enum(['nhs', 'reed', 'adzuna', 'employer']).optional().or(z.literal('').transform(() => undefined)),
  sort: z.enum(['newest', 'closing']).optional().default('newest'),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Builds the MongoDB filter and sort for a validated search. Pure, so it is easy to test. */
function buildSearchQuery(params) {
  const filter = { status: 'live' };
  if (params.q) filter.$text = { $search: params.q };
  if (params.type) filter.type = params.type;
  if (params.field) filter.field = params.field;
  if (params.source) filter['source.name'] = params.source;
  if (params.location) {
    filter.$or = [
      { 'location.display': { $regex: escapeRegex(params.location), $options: 'i' } },
      { 'location.postcode': { $regex: `^${escapeRegex(params.location)}`, $options: 'i' } },
    ];
  }
  if (params.remote) filter.workMode = { $in: ['remote', 'hybrid'] };
  if (params.visa) filter.visaSponsorship = true;
  if (params.entry) filter.entryLevel = true;

  let sort;
  if (params.sort === 'closing') {
    filter.closingDate = { ...(filter.closingDate || {}), $gte: new Date() };
    sort = { closingDate: 1, _id: 1 };
  } else {
    sort = { postedAt: -1, _id: -1 };
  }
  return { filter, sort };
}

async function searchOpportunities(params) {
  const { filter, sort } = buildSearchQuery(params);
  const skip = (params.page - 1) * params.limit;
  const [docs, total] = await Promise.all([
    Opportunity.find(filter).sort(sort).skip(skip).limit(params.limit),
    Opportunity.countDocuments(filter),
  ]);
  return {
    items: docs.map((d) => d.toPublic()),
    page: params.page,
    limit: params.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / params.limit)),
  };
}

module.exports = { searchSchema, buildSearchQuery, searchOpportunities };
