const { loadPosts } = require('../src/scripts/seedPosts');
const Post = require('../src/models/Post');

describe('starter blog posts', () => {
  const posts = loadPosts();
  test('there are three, each with the fields the blog needs', async () => {
    expect(posts).toHaveLength(3);
    for (const p of posts) {
      expect(p.title).toBeTruthy();
      expect(p.slug).toMatch(/^[a-z0-9-]+$/);
      expect(p.summary.length).toBeGreaterThan(40);
      expect(p.summary.length).toBeLessThanOrEqual(300);
      expect(p.body.length).toBeGreaterThan(2000);
      expect(p.tags.length).toBeGreaterThan(0);
      const doc = new Post({ ...p, status: 'draft' });
      await expect(doc.validate()).resolves.toBeUndefined();
    }
  });
  test('internal links point at pages that exist', () => {
    const known = ['/tools/take-home-pay', '/tools/star-answers', '/tools/cv-builder', '/tools/application-tracker', '/opportunities'];
    for (const p of posts) {
      for (const [, href] of p.body.matchAll(/\]\((\/[^)]*)\)/g)) expect(known).toContain(href);
    }
  });
});
