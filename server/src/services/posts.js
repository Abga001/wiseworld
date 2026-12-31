// Blog: checking what admins type, clean web addresses, and the public list.
const { z } = require('zod');
const Post = require('../models/Post');

const STATUSES = Post.STATUSES || ['draft', 'published'];
const PAGE_SIZE = 12;
const blankToUndefined = (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v);
const text = (max) => z.preprocess(blankToUndefined, z.string().trim().max(max).optional());

/** "Your first week at work!" -> "your-first-week-at-work" */
function slugFrom(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
}

const tagList = z.preprocess(
  (v) => (typeof v === 'string' ? v.split(',') : v ?? []),
  z
    .array(z.string())
    .transform((a) => [...new Set(a.map((t) => t.trim().toLowerCase().replace(/\s+/g, ' ')).filter(Boolean))])
    .refine((a) => a.length <= 8, 'Use 8 tags at most')
    .refine((a) => a.every((t) => t.length <= 30), 'Keep each tag under 30 characters')
);

const postInput = z.object({
  title: z.string().trim().min(3, 'Add a title').max(160),
  slug: z.preprocess(blankToUndefined, z.string().trim().max(90).transform(slugFrom).refine((v) => v.length >= 3, 'Use at least 3 letters or numbers').optional()),
  summary: text(300),
  body: z.preprocess((v) => v ?? '', z.string().max(60000, 'That post is too long (60,000 characters at most)')),
  coverUrl: z.preprocess(blankToUndefined, z.string().trim().max(1000).refine((v) => /^https:\/\//i.test(v), 'Cover pictures need an https:// link').optional()),
  coverAlt: text(200),
  tags: tagList,
  author: text(80),
  status: z.enum(STATUSES).default('draft'),
});

const listQuery = z.object({
  tag: z.preprocess(blankToUndefined, z.string().trim().toLowerCase().max(30).optional()),
  page: z.coerce.number().int().min(1).max(500).default(1),
});
const adminListQuery = z.object({
  status: z.preprocess(blankToUndefined, z.enum([...STATUSES, 'all']).default('all')),
});

/** A free web address: the slug asked for (or the title's), with -2, -3… if it's taken. */
async function freeSlug(wanted, exceptId) {
  const base = slugFrom(wanted) || 'post';
  for (let n = 1; n < 200; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const clash = await Post.findOne({ slug, ...(exceptId ? { _id: { $ne: exceptId } } : {}) }).select('_id').lean();
    if (!clash) return slug;
  }
  return `${base}-${Date.now().toString(36)}`;
}

/** Turns dashboard input into fields to save. Publishing stamps the date once. */
function toFields(input, existing) {
  const fields = {
    title: input.title,
    summary: input.summary ?? '',
    body: input.body,
    coverUrl: input.coverUrl ?? '',
    coverAlt: input.coverAlt ?? '',
    tags: input.tags,
    author: input.author ?? '',
    status: input.status,
  };
  if (input.status === 'published' && !existing?.publishedAt) fields.publishedAt = new Date();
  return fields;
}

async function createPost(input) {
  const slug = await freeSlug(input.slug || input.title);
  return Post.create({ slug, ...toFields(input) });
}

async function updatePost(id, input) {
  const doc = await Post.findById(id);
  if (!doc) return null;
  const slug = input.slug && input.slug !== doc.slug ? await freeSlug(input.slug, doc._id) : doc.slug;
  doc.set({ slug, ...toFields(input, doc) });
  await doc.save();
  return doc;
}

async function listPublished({ tag, page }) {
  const filter = { status: 'published', publishedAt: { $lte: new Date() } };
  if (tag) filter.tags = tag;
  const [docs, total, tags] = await Promise.all([
    Post.find(filter).sort({ publishedAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE),
    Post.countDocuments(filter),
    Post.distinct('tags', { status: 'published' }),
  ]);
  return { posts: docs.map((d) => d.toCard()), total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), tags: [...tags].sort() };
}

async function listForAdmin({ status }) {
  const filter = status === 'all' ? {} : { status };
  const docs = await Post.find(filter).sort({ updatedAt: -1 }).limit(500);
  return { posts: docs.map((d) => d.toAdmin()) };
}

module.exports = { postInput, listQuery, adminListQuery, slugFrom, toFields, freeSlug, createPost, updatePost, listPublished, listForAdmin, PAGE_SIZE };
