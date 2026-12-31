// Blog: input checks, clean web addresses, publishing, and the public routes (no database needed).
process.env.NODE_ENV = 'test';
jest.mock('../src/models/User', () => require('./helpers/fakeUserModel'));

// A tiny stand-in for the Post model: just enough for the routes and service.
const store = [];
const chain = (rows) => ({ sort: () => ({ skip: (n) => ({ limit: (m) => rows.slice(n, n + m) }) }), select: () => ({ lean: () => rows[0] || null }), lean: () => rows[0] || null });
const card = (p) => ({ slug: p.slug, title: p.title, tags: p.tags || [], publishedAt: p.publishedAt, readMinutes: 1 });
jest.mock('../src/models/Post', () => {
  const live = (f) => store.filter((p) => p.status === 'published' && (!f.tags || (p.tags || []).includes(f.tags)) && (!f.slug || p.slug === f.slug));
  const wrap = (p) => ({ ...p, toCard: () => card(p), toPublic: () => ({ ...card(p), body: p.body }) });
  return {
    STATUSES: ['draft', 'published'],
    find: (f) => chain(live(f).map(wrap)),
    countDocuments: async (f) => live(f).length,
    distinct: async () => [...new Set(store.filter((p) => p.status === 'published').flatMap((p) => p.tags || []))],
    findOne: (f) => {
      if (f.status) return Promise.resolve(live(f).map(wrap)[0] || null)
      const hit = store.filter((p) => p.slug === f.slug)
      return chain(hit)
    },
  };
});

const request = require('supertest');
const { createApp } = require('../src/app');
const { postInput, slugFrom, toFields, freeSlug } = require('../src/services/posts');

const app = createApp();
beforeEach(() => { store.length = 0; });

test('the blog admin API is closed to visitors', async () => {
  await request(app).get('/api/admin/posts').expect(401);
  await request(app).post('/api/admin/posts').send({ title: 'Hello there' }).expect(401);
  await request(app).delete('/api/admin/posts/64b000000000000000000000').expect(401);
});

test('web addresses are clean and readable', () => {
  expect(slugFrom('Your first week at work: what nobody tells you!')).toBe('your-first-week-at-work-what-nobody-tells-you');
  expect(slugFrom('Café Rosa’s guide to CVs')).toBe('cafe-rosas-guide-to-cvs');
  expect(postInput.parse({ title: 'Hello there', slug: '  My Post  ' }).slug).toBe('my-post');
});

test('a taken address gets a number on the end', async () => {
  store.push({ slug: 'hello-world', status: 'published' });
  expect(await freeSlug('Hello world')).toBe('hello-world-2');
  expect(await freeSlug('Something new')).toBe('something-new');
});

test('tags, pictures and status are checked', () => {
  const p = postInput.parse({ title: 'Hello there', tags: 'CVs, Interviews , cvs,' });
  expect(p.tags).toEqual(['cvs', 'interviews']);
  expect(p.status).toBe('draft');
  expect(postInput.safeParse({ title: 'Hello there', coverUrl: 'http://example.org/a.jpg' }).success).toBe(false);
  expect(postInput.safeParse({ title: 'Hello there', coverUrl: 'https://example.org/a.jpg' }).success).toBe(true);
  expect(postInput.safeParse({ title: 'Hi' }).success).toBe(false);
  expect(postInput.safeParse({ title: 'Hello there', status: 'live' }).success).toBe(false);
});

test('publishing stamps the date once, and later edits keep it', () => {
  const first = toFields(postInput.parse({ title: 'Hello there', status: 'published' }));
  expect(first.publishedAt).toBeInstanceOf(Date);
  const again = toFields(postInput.parse({ title: 'Hello again', status: 'published' }), { publishedAt: new Date('2026-01-01') });
  expect(again.publishedAt).toBeUndefined();
  expect(toFields(postInput.parse({ title: 'A draft' })).publishedAt).toBeUndefined();
});

test('the public blog shows published posts only, and can filter by tag', async () => {
  store.push(
    { slug: 'one', title: 'One', status: 'published', tags: ['cvs'], publishedAt: new Date('2026-12-01'), body: 'Hi' },
    { slug: 'two', title: 'Two', status: 'draft', tags: ['cvs'] },
    { slug: 'three', title: 'Three', status: 'published', tags: ['interviews'], publishedAt: new Date('2026-12-02'), body: 'Yo' }
  );
  const all = await request(app).get('/api/posts').expect(200);
  expect(all.body.posts.map((p) => p.slug)).toEqual(['one', 'three']);
  expect(all.body.tags).toEqual(['cvs', 'interviews']);
  const cvs = await request(app).get('/api/posts?tag=cvs').expect(200);
  expect(cvs.body.posts.map((p) => p.slug)).toEqual(['one']);
  const one = await request(app).get('/api/posts/one').expect(200);
  expect(one.body.post.body).toBe('Hi');
  await request(app).get('/api/posts/two').expect(404); // drafts stay hidden
  await request(app).get('/api/posts/<script>').expect(404);
});

test('pages may show pictures from other https sites (blog covers)', async () => {
  const res = await request(app).get('/api/health');
  expect(res.headers['content-security-policy']).toMatch(/img-src 'self' data: https:/);
});
