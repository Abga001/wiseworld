// A blog post, written in the admin dashboard. Drafts are only visible to admins.
const mongoose = require('mongoose');

const STATUSES = ['draft', 'published'];
const WORDS_PER_MINUTE = 220;

const postSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, maxlength: 90 },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    summary: { type: String, trim: true, maxlength: 300 }, // shown on the blog page and in link previews
    body: { type: String, default: '', maxlength: 60000 }, // Markdown
    coverUrl: { type: String, trim: true, maxlength: 1000 },
    coverAlt: { type: String, trim: true, maxlength: 200 },
    tags: { type: [String], default: [] },
    author: { type: String, trim: true, maxlength: 80 },
    status: { type: String, enum: STATUSES, default: 'draft', index: true },
    publishedAt: { type: Date, index: true },
  },
  { timestamps: true }
);
postSchema.index({ status: 1, publishedAt: -1 });
postSchema.index({ tags: 1 });

const readMinutes = (body = '') => Math.max(1, Math.round(String(body).trim().split(/\s+/).filter(Boolean).length / WORDS_PER_MINUTE));

/** What the blog list needs. */
postSchema.methods.toCard = function toCard() {
  return {
    slug: this.slug,
    title: this.title,
    summary: this.summary || '',
    coverUrl: this.coverUrl || null,
    coverAlt: this.coverAlt || '',
    tags: this.tags || [],
    author: this.author || null,
    publishedAt: this.publishedAt || null,
    readMinutes: readMinutes(this.body),
  };
};
/** A whole post for its own page. */
postSchema.methods.toPublic = function toPublic() {
  return { ...this.toCard(), body: this.body || '' };
};
postSchema.methods.toAdmin = function toAdmin() {
  return { id: String(this._id), ...this.toPublic(), status: this.status, createdAt: this.createdAt, updatedAt: this.updatedAt };
};

const Post = mongoose.model('Post', postSchema);
Post.STATUSES = STATUSES;
Post.readMinutes = readMinutes;
module.exports = Post;
