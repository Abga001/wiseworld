// The sneaker store and the designer store. Both work the same way: a customer asks for something,
// you fetch it from the right shelf, they pay at the till, and your commission lands beside it.
import { SETTINGS as S } from './settings.js';
import { box, tube, ball } from './shapes.js';
import { gapTo } from './things.js';
import { ROOMS, inside } from './places.js';
import { Worker, pick } from './crowd.js';
import { buildRoom, fadeSign, meshOf, moved, plantShapes } from './rooms.js';

const LOOKS = {
  sneakers: { wall: ['#2f6fb8', '#3a7cc6'], dado: '#1f3f78', rail: '#ff9a3c', low: '#2f6fb8', cap: '#f4efe2', floor: ['#d9a86c', '#cf9c5e'], tile: 1.6, planks: true, sign: '#17305e', signInk: '#ffb03a', awning: ['#ff8f2e', '#fff6e4'] },
  designer: { wall: ['#3b2450', '#462c5e'], dado: '#1d1428', rail: '#d8b25a', low: '#3b2450', cap: '#f4ead2', floor: ['#f2ece4', '#2e2836'], tile: 2.0, sign: '#1d1428', signInk: '#f0cf7a', awning: ['#2e2836', '#e9d9a8'] },
};
const PLAN = {
  sneakers: { kind: 'shoe', shelfX: [9.5, 14.2, 18.9], till: { x: 21.4, z: -33.2 }, sit: true,
    spots: [[9.1, -34.4], [10.1, -34.4], [14.1, -34.4], [15.1, -34.4], [14.1, -30.4], [15.1, -30.4], [18.2, -31.6], [19.2, -31.6]] },
  designer: { kind: 'gown', shelfX: [37.2, 42.6, 48.0], till: { x: 52.3, z: -34.4 }, sit: false,
    spots: [[36.5, -36.2], [41.2, -36.2], [46, -36.2], [36.2, -31.4], [43.2, -31.4], [47.6, -31.4]] },
};
const STAFF = {
  sneakers: [['jax', { helmet: '#ff8f2e', stripe: '#17305e', top: '#17305e', legs: '#2a2a33', scarf: '#ff8f2e' }], ['lola', { helmet: '#3a7cc6', stripe: '#ffffff', top: '#ff8f2e', legs: '#17305e', scarf: '#ffffff' }], ['theo', { helmet: '#17305e', stripe: '#ff8f2e', top: '#ff8f2e', legs: '#17305e', scarf: '#ffffff', pattern: 'half' }]],
  designer: [['vivi', { helmet: '#d8b25a', stripe: '#1d1428', top: '#1d1428', legs: '#1d1428', scarf: '#f4ead2' }], ['otis', { helmet: '#1d1428', stripe: '#d8b25a', top: '#3a3344', legs: '#1d1428', scarf: '#d8b25a' }], ['clara', { helmet: '#f4ead2', stripe: '#d8b25a', top: '#3a3344', legs: '#1d1428', scarf: '#d8b25a', pattern: 'plain' }]],
};
const SAYS = {
  sneakers: { hello: 'Fancy selling sneakers?', hired: 'You\'re hired! Grab a box.', thanks: ['These are mint!', 'So springy!', 'My feet say ta.', 'I feel faster already.'] },
  designer: { hello: 'Designer. By reputation only.', hired: 'Welcome, darling. You start now.', thanks: ['Simply divine.', 'Worth every penny.', 'It matches my helmet!', 'I shall wear it to the shops.'] },
};

export class Store {
  constructor(id, scene, solids, carry, cash, crowd, state, hooks) {
    Object.assign(this, { id, scene, solids, carry, cash, crowd, state, hooks }); this.cfg = S[id]; this.room = ROOMS[id]; this.kind = PLAN[id].kind; this.plan = PLAN[id];
    this.till = this.plan.till; this.guests = []; this.nextIn = 0; this.greet = 0;
    this.shelves = this.plan.shelfX.map((x, v) => ({ v, x, z: this.room.z0 + 0.62, hw: 1.5, hd: 0.45 }));
    this.spots = this.plan.spots.map(([x, z]) => ({ x, z, guest: null }));
    this.build(); this.hire();
  }
  get hired() { return this.state.jobs.has(this.id); }

  build() {
    const L = LOOKS[this.id], R = this.room, sneak = this.id === 'sneakers', all = [], T = this.till;
    this.sign = buildRoom(this.scene, this.solids, R, L, { sign: sneak ? 'SNEAKERS' : 'DESIGNER', signSize: 37 });
    for (const s of this.shelves) {
      const c = this.cfg.colours[s.v], p = [box(3, 0.12, 0.8, L.rail, 0, 0.06, 0), box(3.1, 2.15, 0.1, L.dado, 0, 1.08, -0.38), box(3.1, 0.24, 0.14, c, 0, 2.2, -0.34)];
      for (const x of [-1.5, 0, 1.5]) p.push(box(0.08, 2.1, 0.7, L.dado, x, 1.05, -0.05));
      for (let row = 0; row < 3; row++) {
        p.push(box(3, 0.06, 0.7, L.rail, 0, 0.5 + row * 0.56, -0.05));
        for (let i = 0; i < 6; i++) { const x = -1.22 + i * 0.49 + (i > 2 ? 0 : 0); if (sneak) p.push(box(0.4, 0.14, 0.3, c, x, 0.6 + row * 0.56, 0.05), box(0.43, 0.05, 0.33, '#f4efe2', x, 0.69 + row * 0.56, 0.05), box(0.4, 0.14, 0.3, c, x, 0.79 + row * 0.56, 0.05)); else p.push(box(0.32, 0.3, 0.2, c, x, 0.68 + row * 0.56, 0.05), box(0.08, 0.3, 0.205, '#f4ead2', x, 0.68 + row * 0.56, 0.05)); }
      }
      all.push(...moved(p, s.x, s.z)); this.solids.rect(s.x - 1.55, R.z0, s.x + 1.55, s.z + 0.42);
    }
    // The till
    const t = [box(0.9, 0.84, 2.8, L.dado, 0, 0.42, 0), box(1.04, 0.08, 2.95, L.rail, 0, 0.88, 0), box(0.42, 0.22, 0.5, '#f0cf55', 0, 1.03, -0.5), box(0.06, 0.28, 0.42, '#2b2c33', -0.1, 1.26, -0.5)];
    for (let i = 0; i < 5; i++) t.push(box(0.04, 0.5, 0.4, L.wall[1], -0.46, 0.44, -1.1 + i * 0.55)); t.push(tube(0.16, 0.12, 0.2, 8, '#f4ead2', 0, 1.02, 0.8)); for (let i = 0; i < 4; i++) t.push(ball(0.1, ['#ff5f7c', '#ffffff', '#ffd23f'][i % 3], Math.cos(i * 1.6) * 0.1, 1.2, 0.8 + Math.sin(i * 1.6) * 0.1, 1, 1, 1, 6));
    all.push(...moved(t, T.x, T.z)); this.solids.rect(T.x - 0.5, T.z - 1.45, T.x + 0.5, T.z + 1.45);
    if (sneak) {
      for (const [x, z] of [[9.6, -34.4], [14.6, -34.4], [14.6, -30.4], [18.7, -31.6]]) { all.push(...moved([box(2.0, 0.14, 0.62, '#ff8f2e', 0, 0.44, 0), box(1.9, 0.08, 0.54, '#17305e', 0, 0.34, 0), box(0.12, 0.32, 0.5, '#2b2c33', -0.8, 0.16, 0), box(0.12, 0.32, 0.5, '#2b2c33', 0.8, 0.16, 0)], x, z)); this.solids.rect(x - 1.0, z - 0.32, x + 1.0, z + 0.32); }
      // A giant sneaker on a stand, because why not
      all.push(...moved([tube(0.9, 1.0, 0.3, 14, '#17305e', 0, 0.15, 0), tube(0.85, 0.85, 0.05, 14, '#ffb03a', 0, 0.32, 0), box(1.3, 0.14, 0.5, '#ffffff', 0, 0.43, 0), box(0.6, 0.46, 0.46, '#e0402f', -0.32, 0.7, 0), ball(0.3, '#e0402f', 0.32, 0.58, 0, 1.25, 0.7, 0.85, 9), box(0.34, 0.06, 0.3, '#ffffff', 0.05, 0.86, 0, 0, 0, -0.5), box(0.3, 0.06, 0.3, '#ffffff', 0.2, 0.76, 0, 0, 0, -0.5), box(0.1, 0.2, 0.47, '#ffffff', -0.35, 0.7, 0)], 8.3, -29.2, 0.5)); this.solids.circle(8.3, -29.2, 1.0);
    } else {
      for (const s of this.spots) all.push(...moved([tube(0.95, 0.95, 0.025, 20, '#d8b25a', 0, 0.02, 0), tube(0.84, 0.84, 0.03, 20, '#7a2f58', 0, 0.022, 0)], s.x, s.z));
      for (const [x, z, c] of [[39.9, -32.9, '#c8344a'], [50.3, -29.2, '#2f8f88'], [35, -28.7, '#e0b040']]) { all.push(...moved([tube(0.5, 0.56, 0.24, 14, '#f4ead2', 0, 0.12, 0), tube(0.04, 0.04, 0.5, 6, '#d8b25a', 0, 0.45, 0), tube(0.14, 0.42, 0.75, 11, c, 0, 0.95, 0), ball(0.2, c, 0, 1.35, 0, 1, 0.8, 0.8, 9), ball(0.07, '#d8b25a', 0, 1.56, 0, 1, 1, 1, 7)], x, z)); this.solids.circle(x, z, 0.55); }
    }
    for (const [x, z] of [[R.x0 + 0.6, R.z1 - 0.6], ...(sneak ? [] : [[R.x1 - 0.6, R.z1 - 0.6]]), [R.x1 - 0.6, R.z0 + 0.7]]) all.push(...moved(plantShapes(), x, z));
    meshOf(this.scene, all);
    this.furniture = [[T.x, T.z - 0.7, 1.9], [T.x, T.z + 0.7, 1.9], ...this.shelves.flatMap(s => [[s.x - 0.8, s.z, 2], [s.x + 0.8, s.z, 2]])];
  }

  hire() {
    const W = this.crowd, K = this.carry, high = K.kinds[this.kind].high, [boss, ...sellers] = STAFF[this.id];
    this.boss = W.add(boss[1], this.till.x + 1.05, this.till.z - 0.3, { id: boss[0], staff: true, yaw: -Math.PI / 2 });
    this.sellers = sellers.map(([id, look], i) => new Worker(W, look, id, { x: this.till.x - 1.5 - i * 1.4, z: this.till.z - 2.5, yaw: 0.2 }, w => {
      const p = w.p, c = this.waiting().filter(q => !q.claimed && q.wait > (this.hired ? this.cfg.staffHelpAfter : 3)).sort((a, b) => b.wait - a.wait)[0]; if (!c) return false;
      c.claimed = true; const steps = [];
      for (const v of c.left) { const s = this.shelves[v]; steps.push({ go: { x: s.x, z: s.z + 0.95 } }, { turn: Math.PI, wait: 0.9, act: () => { const b = K.make(this.kind, { x: s.x, y: 1.2, z: s.z }, 0, v), n = p.got.length; if (!b) return; p.got.push(b); K.send(b, () => W.hands(p, n, high), q => { if (p.got.includes(q)) K.hold(q, () => W.hands(p, n, high)); }); } }, { wait: 0.3 }); }
      steps.push({ go: { x: c.x, z: c.z + 1.0 } }, { turn: Math.PI, wait: 0.3, act: () => { for (const b of p.got.splice(0)) if (c.doing === 'waiting' && c.left.includes(b.variant)) this.handOver(c, b, false); else K.vanish(b); c.claimed = false; } }, { wait: 0.5 });
      w.plan(...steps); return true;
    }));
  }

  // ------------------------------------------------ customers
  waiting() { return this.guests.filter(c => c.doing === 'waiting' && c.left.length); }
  need(v) { return this.waiting().reduce((n, c) => n + (c.claimed ? 0 : c.left.filter(q => q === v).length), 0); }
  handOver(c, b, mine) {
    const K = this.carry, W = this.crowd, n = c.got.length, high = K.kinds[this.kind].high, to = () => (c.sitting ? { x: c.x + 0.05, y: 0.56 + n * high, z: c.z + 0.34, yaw: 0 } : W.hands(c, n, high));
    c.left.splice(c.left.indexOf(b.variant), 1); c.got.push(b); if (mine) { c.mine = true; K.giveThis(b, to, q => K.hold(q, to)); } else K.send(b, to, q => K.hold(q, to));
  }
  guest(c, dt) {
    const W = this.crowd, K = this.carry, s = c.spot;
    if (c.doing === 'coming') { if (W.walk(c, dt)) { c.doing = 'settle'; c.t = 0; c.ox = c.x; c.oz = c.z; } }
    else if (c.doing === 'settle') { c.t += dt / 0.3; const k = Math.min(1, c.t); c.x = c.ox + (s.x - c.ox) * k; c.z = c.oz + (s.z - c.oz) * k; W.face(c, 0, dt); if (k >= 1) { c.doing = 'waiting'; c.sitting = this.plan.sit; } }
    else if (c.doing === 'waiting') {
      W.face(c, 0, dt); c.wait += dt; c.bubble = c.left.length ? { icon: c.left.map(v => `${this.kind} v${v}`).join('|'), words: '', first: !c.claimed && this.hired } : null;
      if (!c.left.length && c.got.every(b => b.state === 'held')) { if ((c.t += dt) > 2) { c.doing = 'toTill'; c.sitting = false; c.t = 0; if (this.plan.sit) c.z = s.z + 0.62; s.guest = null; const n = this.guests.filter(q => q.doing === 'toTill').length; c.got.forEach((b, i) => K.hold(b, () => W.hands(c, i, K.kinds[this.kind].high))); W.goTo(c, this.till.x - 0.95, this.till.z + 0.5 + (n - 1) * 0.5); if (c.mine) { W.speak(c, pick(SAYS[this.id].thanks)); W.wave(c, 1); } } }
      else if (c.left.length && c.wait > this.cfg.patience) { W.speak(c, 'Another time!'); this.done(c); }
    } else if (c.doing === 'toTill') { if (W.walk(c, dt)) { W.face(c, Math.PI / 2, dt); if ((c.t += dt) > 0.9) { if (c.mine) { this.cash.leave(this.id, this.cfg.commission * c.got.length, this.till.x - 1.7, this.till.z - 0.6, { x: this.till.x, y: 1, z: this.till.z }); this.hooks.till(); } this.done(c); } } }
  }
  done(c) { c.got.forEach(b => this.carry.vanish(b)); c.got = []; c.sitting = false; if (c.spot.guest === c) { c.spot.guest = null; if (this.plan.sit) c.z = c.spot.z + 0.62; } this.guests.splice(this.guests.indexOf(c), 1); this.crowd.leave(c); }

  // ------------------------------------------------ every frame
  update(dt, runner) {
    const K = this.carry, p = runner.pos, W = this.crowd, here = inside(p, this.room);
    if ((this.nextIn -= dt) <= 0) {
      this.nextIn = this.cfg.customerEvery * (0.7 + Math.random() * 0.6); const s = pick(this.spots.filter(q => !q.guest)), h = s && W.hidden(this.room.door, -25, 45);
      if (h) { const n = 1 + (Math.random() * this.cfg.mostItems | 0), c = Object.assign(W.someone(h[0], h[1]), { doing: 'coming', spot: s, left: [...Array(n)].map(() => (Math.random() * 3) | 0), wait: 0, t: 0, claimed: false, mine: false }); s.guest = c; this.guests.push(c); W.goTo(c, s.x, s.z + (this.plan.sit ? 0.66 : 0)); }
    }
    for (const c of [...this.guests]) this.guest(c, dt);
    for (const w of this.sellers) w.update(dt);

    // The boss gives you a job once your reputation is good enough.
    const b = this.boss, d = Math.hypot(p.x - b.x, p.z - b.z); this.greet -= dt; W.face(b, d < 6 && p.x < b.x ? Math.atan2(p.x - b.x, p.z - b.z) : -Math.PI / 2, dt);
    if (!this.hired && here) {
      const short = this.cfg.repNeeded - this.state.rep;
      if (short <= 0 && d < 3.6) { this.state.jobs.add(this.id); W.speak(b, SAYS[this.id].hired, 4); W.wave(b, 2.5); this.hooks.hired(this.id); }
      else if (this.greet <= 0 && d < 8) { W.speak(b, short > 0 ? `${SAYS[this.id].hello} Come back with ${this.cfg.repNeeded} stars.` : 'I\'ve heard about you. Come over!', 4); this.greet = 9; }
    }
    // Fetching and returning: you only pick up what somebody is waiting for.
    if (this.hired && here) {
      for (const s of this.shelves) if (gapTo(p, s.x, s.z, s.hw, s.hd) <= S.carry.reach && K.wait <= 0) {
        const mine = K.holding === this.kind ? K.arms.filter(q => q.variant === s.v) : [], need = this.need(s.v);
        if (mine.length < need && K.room(this.kind)) { const q = K.make(this.kind, { x: Math.max(s.x - 1.2, Math.min(s.x + 1.2, p.x)), y: 1.2, z: s.z }, 0, s.v); if (q) K.take(q); }
        else if (mine.length > need) { const q = mine[mine.length - 1]; K.giveThis(q, () => ({ x: s.x, y: 1.2, z: s.z }), o => K.remove(o)); this.hooks.dropped(0); }
      }
      if (K.holding === this.kind && K.wait <= 0) for (const c of this.waiting()) if (Math.hypot(p.x - c.x, p.z - c.z) < 1.65) { const q = K.arms.find(o => c.left.includes(o.variant)); if (q) { this.handOver(c, q, true); this.hooks.handed(c.got.length); this.hooks.sale(this.cfg.rep); break; } }
    }
    fadeSign(this.sign, p, dt);
  }
  shadows(o) { o.push(...this.furniture); }
  owed() { const n = this.guests.reduce((a, c) => a + (c.mine ? c.got.length : 0), 0); return n ? { [this.id]: { x: this.till.x - 1.7, z: this.till.z - 0.6, sum: n * this.cfg.commission } } : {}; }

  nextJob(p) {
    const K = this.carry, near = (a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z);
    if (!this.hired) return this.state.rep >= this.cfg.repNeeded ? { x: this.boss.x - 2, y: 1.2, z: this.boss.z, words: 'Ask about the job' } : null;
    const open = this.waiting().filter(c => !c.claimed).sort(near), shelf = v => ({ x: this.shelves[v].x, y: 2, z: this.shelves[v].z + 0.6 });
    if (K.holding === this.kind) {
      const more = K.arms.length < K.limit && [0, 1, 2].find(v => this.need(v) > K.arms.filter(q => q.variant === v).length && Math.abs(this.shelves[v].x - p.x) < 6 && p.z < this.room.z0 + 4); if (more !== undefined && more !== false) return shelf(more);
      const c = this.waiting().sort(near).find(q => K.arms.some(b => q.left.includes(b.variant))); return c ? { x: c.x, y: 1.9, z: c.z, words: 'Take it to the customer' } : { ...shelf(K.arms[0].variant), words: 'Pop that back on the shelf' };
    }
    const money = this.cash.nearest(p, 16); if (money) return { ...money, y: 0.3, words: 'Collect your commission' };
    if (open.length) return { ...shelf(open[0].left[0]), words: 'Fetch what they want' };
    return null;
  }
}
