// Add the starter blog posts in src/data/posts/*.md:  npm run seed:posts
// Posts are added as drafts so you can read them in Dashboard → Posts and press Publish.
//   npm run seed:posts -- --publish   adds them as published instead
// Safe to run again: a post whose slug already exists is left alone (your edits are kept).
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const config = require('../config');
const Post = require('../models/Post');

const DIR = path.join(__dirname, '../data/posts');

/** Split "---\nkey: value\n---\nbody" into fields and Markdown body. */
function parse(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error('missing front matter');
  const meta = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return {
    title: meta.title,
    slug: meta.slug,
    summary: meta.summary || '',
    author: meta.author || 'WiseWorld',
    tags: (meta.tags || '').split(',').map((t) => t.trim()).filter(Boolean),
    body: m[2].trim() + '\n',
  };
}

function loadPosts() {
  return fs.readdirSync(DIR).filter((f) => f.endsWith('.md')).sort().map((f) => ({ file: f, ...parse(fs.readFileSync(path.join(DIR, f), 'utf8')) }));
}

async function main() {
  const publish = process.argv.includes('--publish');
  await mongoose.connect(config.mongoUrl);
  await Post.init();
  let added = 0, skipped = 0;
  for (const p of loadPosts()) {
    if (await Post.exists({ slug: p.slug })) { skipped++; console.log(`[posts] skipped ${p.slug} (already there)`); continue; }
    const { file, ...fields } = p;
    await Post.create({ ...fields, status: publish ? 'published' : 'draft', publishedAt: publish ? new Date() : undefined });
    added++;
    console.log(`[posts] added ${p.slug} as ${publish ? 'published' : 'a draft'} (${file})`);
  }
  console.log(`[posts] added ${added}, skipped ${skipped}`);
  await mongoose.disconnect();
}

if (require.main === module) {
  main().catch(async (err) => {
    console.error('[posts] failed:', err.message);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });
}

module.exports = { parse, loadPosts };
