// Everyone in town except you and the dog: customers, staff, friends and people out for a walk.
// People only get a body while they are on the screen, so a busy town stays quick.
import { SETTINGS as S } from './settings.js';
import { WANDER } from './places.js';
import { makePerson } from './people.js';

export const FRIENDS = {
  red: { helmet: '#dc2f2c', stripe: '#fff6ec', top: '#dc2f2c', legs: '#c42724', scarf: '#fff6ec' },
  tess: { helmet: '#8b4fe0', stripe: '#ffffff', top: '#8b4fe0', legs: '#2b3a86', scarf: '#ffd23f', pattern: 'plain', extra: 'headphones' },
  joss: { helmet: '#fbfaf4', stripe: '#2fb8ad', top: '#22a99e', legs: '#1c8f88', scarf: '#e0402f' },
  gus: { helmet: '#ffc92e', stripe: '#f19a1f', top: '#f7a928', legs: '#2f4aa0', scarf: '#4f9fc4' },
  bea: { helmet: '#25378f', stripe: '#ffd23f', top: '#25378f', legs: '#1e2c74', scarf: '#dc2f2c' },
};
const TOWN = [
  ['#6cc4ec', '#ffffff', 'stripe', '#f4efe2', '#7a7f8c', '#ffb23e'], ['#54c06a', '#ffffff', 'stripe', '#fbf7ea', '#4b4f5c', '#ef6a3a'], ['#2a2a33', '#ff8f2e', 'half', '#d8322f', '#2a2a33', '#ffd23f'],
  ['#ff8f4a', '#fff1d8', 'half', '#3f7fe0', '#33406e', '#fff1d8'], ['#d9d4c6', '#b0443a', 'stripe', '#8a5a3a', '#4a3a30', '#4f9fc4'], ['#1f9f86', '#ffd23f', 'half', '#f06a9a', '#3a3a80', '#ffffff'],
  ['#b9e04a', '#3c6a2a', 'stripe', '#7a50c0', '#2c2c50', '#fff6e0'], ['#f0567f', '#ffffff', 'plain', '#ffffff', '#f0567f', '#58c0d8'], ['#3b66d6', '#ffffff', 'half', '#e8b23a', '#3b3f58', '#dc2f2c'],
  ['#c77b3a', '#f7e3b0', 'stripe', '#5f8f4a', '#4a3a2a', '#f7e3b0'], ['#8ad0c0', '#3a4f8a', 'half', '#fff1d8', '#3a4f8a', '#ff8f4a'], ['#e8c4f0', '#8b4fe0', 'stripe', '#4b4f5c', '#2a2a33', '#e8c4f0'],
].map(([helmet, stripe, pattern, top, legs, scarf]) => ({ helmet, stripe, pattern, top, legs, scarf }));
export const pick = a => a[(Math.random() * a.length) | 0];
const turnTo = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Crowd {
  constructor(scene, solids, camera) { Object.assign(this, { scene, solids, camera }); this.people = []; this.spare = new Map(); this.count = 0; }

  add(look, x, z, more = {}) {
    const p = { key: ++this.count, look, x, z, yaw: 0, speed: 0, path: null, say: '', sayFor: 0, sitting: false, got: [], id: null, bubble: null, body: null, waving: 0, pace: S.people.walkSpeed, ...more };
    this.people.push(p); return p;
  }
  // Somebody from town. Now and then it's one of your friends, if they aren't busy.
  someone(x, z, more) {
    const free = Object.keys(FRIENDS).filter(id => !this.people.some(p => p.id === id));
    if (free.length && Math.random() < 0.28) { const id = pick(free); return this.add(FRIENDS[id], x, z, { id, ...more }); }
    return this.add(pick(TOWN), x, z, more);
  }
  anyone() { return pick(TOWN); }
  remove(p) { this.undress(p); const i = this.people.indexOf(p); if (i >= 0) this.people.splice(i, 1); p.gone = true; }
  undress(p) { if (!p.body) return; p.body.root.visible = false; const k = p.look; if (!this.spare.has(k)) this.spare.set(k, []); this.spare.get(k).push(p.body); p.body = null; }
  dress(p) {
    const s = this.spare.get(p.look); p.body = s && s.length ? s.pop() : null;
    if (!p.body) { p.body = makePerson(p.look, true); this.scene.add(p.body.root); }
    p.body.root.visible = true; p.body.sit = p.sitting ? 1 : 0; p.body.lastYaw = p.yaw;
  }

  // A spot you can't see right now, close to x, z.
  hidden(x, z, far = 60, choice = 4) {
    const o = WANDER.filter(([a, b]) => !this.camera.sees(a, b, 1.2)).map(([a, b]) => [a, b, Math.hypot(a - x, b - z)]).filter(q => q[2] < far).sort((a, b) => a[2] - b[2]).slice(0, choice);
    return o.length ? pick(o) : null;
  }

  goTo(p, x, z) { p.path = this.solids.route(p.x, p.z, x, z, 0.27); }
  speak(p, words, secs = 2.6) { p.say = words; p.sayFor = secs; }
  wave(p, secs = 1.6) { if (p.body) p.body.hello(secs); }
  face(p, yaw, dt) { p.yaw += turnTo(yaw - p.yaw) * (1 - Math.exp(-dt * 12)); }
  // Walks along the path. True when there.
  walk(p, dt) {
    let left = p.pace * dt; const ox = p.x, oz = p.z;
    while (p.path && p.path.length && left > 0) {
      const q = p.path[0], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
      if (d <= left) { p.x = q.x; p.z = q.z; left -= d; p.path.shift(); } else { p.x += dx / d * left; p.z += dz / d * left; left = 0; }
    }
    const mx = p.x - ox, mz = p.z - oz; p.speed = dt > 0 ? Math.hypot(mx, mz) / dt : 0;
    if (p.speed > 0.3) this.face(p, Math.atan2(mx, mz), dt);
    return !p.path || !p.path.length;
  }
  // Off home: they walk away and are only taken out of the game once you can't see them.
  leave(p) { p.stroll = false; p.leaving = true; p.bubble = null; const h = this.hidden(p.x, p.z) || pick(WANDER); this.goTo(p, h[0], h[1]); }

  hands(p, n, high) { return { x: p.x + Math.sin(p.yaw) * 0.42, y: 0.62 + n * high, z: p.z + Math.cos(p.yaw) * 0.42, yaw: p.yaw }; }

  update(dt) {
    // Keep a few people strolling about.
    if (this.people.filter(p => p.stroll).length < (this.quiet ? S.people.strollersAtNight : S.people.strollers)) {
      const h = this.hidden(this.camera.focus.x, this.camera.focus.z, 45, 14); if (h) this.someone(h[0], h[1], { stroll: true, pace: 1.5 + Math.random() * 0.7, rest: 0 });
    }
    for (const p of [...this.people]) {
      p.sayFor -= dt;
      if (p.stroll && Math.hypot(p.x - this.camera.focus.x, p.z - this.camera.focus.z) > 60) { this.remove(p); continue; }
      if (p.leaving) { const there = this.walk(p, dt); if (!this.camera.sees(p.x, p.z, 1)) { this.remove(p); continue; } if (there) { const w = pick(WANDER); this.goTo(p, w[0], w[1]); } }
      else if (p.stroll && this.walk(p, dt) && (p.rest -= dt) <= 0) { const near = WANDER.filter(([x, z]) => { const d = Math.hypot(x - p.x, z - p.z); return d > 3 && d < 26; }), w = pick(near.length ? near : WANDER); this.goTo(p, w[0], w[1]); p.rest = Math.random() * 5; }
      const seen = this.camera.sees(p.x, p.z, 1.8);
      if (seen && !p.body) this.dress(p); else if (!seen && p.body) this.undress(p);
      if (p.body) p.body.update(dt, { x: p.x, z: p.z, yaw: p.yaw, speed: p.speed, carrying: p.got.length > 0 && !p.sitting, sitting: p.sitting });
    }
  }
}

// Someone with a job. They work through a list of little steps, then ask think() what to do next.
export class Worker {
  constructor(crowd, look, id, home, think) { this.crowd = crowd; this.home = home; this.think = think; this.steps = []; this.rest = 0; this.p = crowd.add(look, home.x, home.z, { id, staff: true, yaw: home.yaw || 0, pace: S.people.staffSpeed }); }
  plan(...steps) { this.steps = steps; }
  goHome() { this.plan({ go: this.home }, { turn: this.home.yaw || 0, wait: 0.3 }); }
  atHome() { return Math.hypot(this.p.x - this.home.x, this.p.z - this.home.z) < 0.4; }
  update(dt) {
    const p = this.p, s = this.steps[0]; p.speed = 0;
    if (!s) { if ((this.rest -= dt) <= 0) { this.rest = 0.35; if (!this.think(this)) { if (!this.atHome()) this.goHome(); } } else this.crowd.face(p, this.home.yaw || 0, dt); return; }
    if (s.go) { if (!s.on) { s.on = true; this.crowd.goTo(p, s.go.x, s.go.z); } if (this.crowd.walk(p, dt)) this.steps.shift(); return; }
    if (s.turn !== undefined) this.crowd.face(p, s.turn, dt);
    if (s.wait > 0) { s.wait -= dt; return; }
    this.steps.shift(); if (s.act) s.act();
  }
}
