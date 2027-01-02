// The live site: one server answers both the API and every website page.
process.env.NODE_ENV = 'test';
const fs = require('fs');
const os = require('os');
const path = require('path');

const webDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-web-'));
fs.mkdirSync(path.join(webDir, 'assets'));
fs.writeFileSync(path.join(webDir, 'index.html'), '<!doctype html><title>WiseWorld</title><div id="root"></div>');
fs.writeFileSync(path.join(webDir, 'assets', 'index-abc123.js'), 'console.log(1)');
fs.writeFileSync(path.join(webDir, 'robots.txt'), 'User-agent: *');
fs.writeFileSync(path.join(webDir, 'sw.js'), 'self.addEventListener("fetch", () => {})');
fs.writeFileSync(path.join(webDir, 'manifest.webmanifest'), '{"name":"WiseWorld"}');
fs.mkdirSync(path.join(webDir, 'embed', 'top-of-the-pile'), { recursive: true });
fs.writeFileSync(path.join(webDir, 'embed', 'top-of-the-pile', 'index.html'), '<!doctype html><title>Top of the Pile</title><script src="game.js"></script>');
process.env.WEB_DIR = webDir;

const request = require('supertest');
const { createApp } = require('../src/app');

const app = createApp();

test('page addresses get the website, so links like /calendar work when typed in', async () => {
  for (const url of ['/', '/calendar', '/o/graduate-nurse-abc', '/guides/cv-writing']) {
    const res = await request(app).get(url).expect(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('<div id="root">');
    expect(res.headers['cache-control']).toBe('no-cache');
  }
});

test('built files are cached for a year, other files for an hour', async () => {
  const js = await request(app).get('/assets/index-abc123.js').expect(200);
  expect(js.headers['cache-control']).toMatch(/max-age=31536000/);
  expect(js.headers['cache-control']).toMatch(/immutable/);
  const robots = await request(app).get('/robots.txt').expect(200);
  expect(robots.text).toContain('User-agent');
});

test('unknown API addresses still get a JSON 404, not the website', async () => {
  const res = await request(app).get('/api/nothing-here').expect(404);
  expect(res.headers['content-type']).toMatch(/json/);
});

test('the API still answers', async () => {
  const res = await request(app).get('/api/health').expect(200);
  expect(res.body.ok).toBe(true);
});

test('the app files are always checked for updates, so installed apps stay current', async () => {
  const sw = await request(app).get('/sw.js');
  expect(sw.status).toBe(200);
  expect(sw.headers['content-type']).toMatch(/javascript/);
  expect(sw.headers['cache-control']).toBe('no-cache');

  const manifest = await request(app).get('/manifest.webmanifest');
  expect(manifest.status).toBe(200);
  expect(manifest.headers['content-type']).toMatch(/manifest\+json/);
  expect(manifest.headers['cache-control']).toBe('no-cache');

  const robots = await request(app).get('/robots.txt');
  expect(robots.headers['cache-control']).toMatch(/max-age=3600/);
});

test('the games are part of the app, so their addresses (and dare links) get the website', async () => {
  for (const url of ['/play', '/play/', '/play/daily-shift', '/play/paper-plane', '/play/paper-plane/', '/play/ghosted', '/play/squad-up', '/play/get-ahead', '/play/match', '/play/job-hunters', '/play/rush-hour', '/play/top-of-the-pile', '/play/wiseworld', '/tools', '/tools/take-home-pay', '/tools/application-tracker', '/tools/cv-builder', '/tools/star-answers']) {
    const res = await request(app).get(url).expect(200);
    expect(res.text).toContain('<div id="root">');
  }
});

test('games in /embed/ are served as their own pages, allowed in a frame on this site only', async () => {
  const res = await request(app).get('/embed/top-of-the-pile/index.html').expect(200);
  expect(res.text).toContain('Top of the Pile');
  expect(res.text).not.toContain('<div id="root">');
  expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
  expect(res.headers['content-security-policy']).toMatch(/frame-ancestors 'self'/);
  expect(res.headers['content-security-policy']).toMatch(/script-src 'self'/);
});
