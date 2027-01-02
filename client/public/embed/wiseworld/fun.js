// Extras round town: ramps, the delivery dash, the paint shop, your neighbours' favours and the golden helmets.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { box, tube, ball, outlineMaterial, canvasTexture } from './shapes.js';
import { BUILDINGS, HOME, HOME_FLOORS, ROOMS } from './places.js';
import { meshOf, moved } from './rooms.js';
import { clean } from './things.js';
import { KIT } from './vehicles.js';

const $ = id => document.getElementById(id), at = id => BUILDINGS.find(b => b.id === id);

// ------------------------------------------------------------
//  Ramps. Ride over one fast enough and you fly.
// ------------------------------------------------------------
// [x, z, which way it runs]
export const RAMPS = [[-45, 47, 'x'], [52, 47, 'x'], [103, 47, 'x'], [-45, 21, 'x'], [46, 21, 'x'], [90, 21, 'x'], [-41, -21, 'x'], [55, -21, 'x'], [-70, 5, 'z'], [112, 3, 'z']];
const J = S.ramps;
export class Ramps {
  constructor(scene, world, hooks) {
    this.hooks = hooks; this.y = 0; this.v = 0; this.flying = false; this.time = 0; this.before = 0; this.show = 0; const all = [], h = J.high, half = J.long / 2, slope = Math.atan2(h, half), len = Math.hypot(h, half);
    for (const [x, z, way] of RAMPS) {
      const p = []; for (const s of [-1, 1]) { p.push(box(J.wide, 0.09, len, '#d79a5c', 0, h / 2 + 0.02, s * half / 2, s * slope)); for (let i = 0; i < 4; i++) p.push(box(J.wide + 0.02, 0.1, 0.16, i % 2 ? '#e8433a' : '#fff6e4', 0, h * (i + 0.5) / 4 + 0.03, s * half * (1 - (i + 0.5) / 4), s * slope)); }
      for (const a of [-1, 1]) for (let i = 0; i < 5; i++) { const k = (i + 0.5) / 5 * 2 - 1, t = h * (1 - Math.abs(k)); p.push(box(0.08, t, 0.1, '#8a5a34', a * (J.wide / 2 - 0.08), t / 2, k * half)); }
      all.push(...moved(p, x, z, way === 'x' ? Math.PI / 2 : 0)); world.far.push({ x: x + 0.2, z: z - 0.2, rx: way === 'x' ? 2.2 : 1.7, rz: way === 'x' ? 1.7 : 2.2, s: 2.4 });
    }
    meshOf(scene, all);
  }
  ground(x, z) { for (const [a, b, way] of RAMPS) { const along = way === 'x' ? x - a : z - b, side = way === 'x' ? z - b : x - a; if (Math.abs(along) < J.long / 2 && Math.abs(side) < J.wide / 2) return J.high * (1 - Math.abs(along) / (J.long / 2)); } return 0; }
  update(dt, runner, stairs) {
    const g = stairs || this.ground(runner.pos.x, runner.pos.z), R = runner; this.show -= dt;
    if (this.flying) { this.time += dt; this.v -= J.gravity * dt; this.y += this.v * dt; if (this.y <= g || !R.ride) { this.flying = false; this.y = g; this.last = this.time; this.show = 1.2; this.hooks.landed(this.time); } }
    else if (R.ride && R.speed > J.minSpeed && this.before > J.high * 0.55 && g < this.before) { this.flying = true; this.time = 0; this.y = Math.max(this.y, this.before); this.v = Math.min(J.most, R.speed * J.high / (J.long / 2) * J.boost); this.hooks.jumped(); }
    else this.y += (g - this.y) * (1 - Math.exp(-dt * 18));
    if (!this.flying && this.y < 0.004) this.y = 0; this.before = g; return this.y;
  }
}

// ------------------------------------------------------------
//  The delivery dash: ride through every ring as fast as you can.
// ------------------------------------------------------------
const START = { x: 31.9, z: 42.8 }, RINGS = [[0, 47], [-45, 47], [-70, 34], [-70, 5], [-45, -21], [-9.5, -21], [21, -10], [21, 21], [46, 21], [68, 34], [52, 47], [30, 47]];
const LENGTH = RINGS.reduce((a, [x, z], i) => a + Math.hypot(x - (i ? RINGS[i - 1][0] : START.x), z - (i ? RINGS[i - 1][1] : START.z)), 0);
export const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const MEDALS = [['gold', 'Gold'], ['silver', 'Silver'], ['bronze', 'Bronze']];
export class Dash {
  constructor(scene, solids, runner, rides, best, hooks) {
    Object.assign(this, { runner, rides, best, hooks }); this.on = null;
    meshOf(scene, moved([tube(0.05, 0.05, 2.6, 6, '#f4ead2', -1.1, 1.3, -0.9), tube(0.05, 0.05, 2.6, 6, '#f4ead2', 1.1, 1.3, -0.9), ...[...Array(20)].map((_, i) => box(0.22, 0.24, 0.05, (i + (i / 10 | 0)) % 2 ? '#1c1018' : '#ffffff', -0.99 + (i % 10) * 0.22, 2.44 - (i / 10 | 0) * 0.24, -0.9)), ...[...Array(24)].map((_, i) => box(0.3, 0.02, 0.3, (i + (i / 6 | 0)) % 2 ? '#1c1018' : '#ffffff', -0.75 + (i % 6) * 0.3, 0.02, -0.45 + (i / 6 | 0) * 0.3))], START.x, START.z));
    for (const a of [-1.1, 1.1]) solids.circle(START.x + a, START.z - 0.9, 0.1);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(2, 0.14, 6, 28).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd34a' })); this.beam = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 2.4, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
    this.ring.visible = this.beam.visible = false; scene.add(this.ring, this.beam);
  }
  near(p) { return !this.on && Math.hypot(p.x - START.x, p.z - START.z - 0.9) < 2.8; }
  times(ride) { const s = LENGTH / (S.rides[ride].speed * S.player.runSpeed0); return [s * S.dash.gold, s * S.dash.silver]; }
  start() { this.on = { i: 0, t: 0, ride: this.rides.on }; this.hooks.go(); }
  stop() { this.on = null; this.ring.visible = this.beam.visible = false; }
  next() { const [x, z] = RINGS[this.on.i]; return { x, z, y: 1, words: this.on.i < RINGS.length - 1 ? 'Ride through the ring!' : 'Last one. Go go go!', far: true }; }
  words() { return `${clock(this.on.t)}   ${this.on.i} / ${RINGS.length}`; }
  update(dt, calm) {
    const q = this.on; if (!q) return; q.t += dt; const [x, z] = RINGS[q.i], p = this.runner.pos;
    this.ring.visible = this.beam.visible = true; this.ring.position.set(x, 0.16 + (calm ? 0 : Math.sin(q.t * 5) * 0.08), z); this.beam.position.set(x, 1.2, z);
    if (!this.rides.on) q.off = (q.off || 0) + dt; else { q.off = 0; q.ride = this.rides.on; } if (q.off > 20) { this.stop(); this.hooks.gaveUp(); return; }
    if (Math.hypot(p.x - x, p.z - z) < 2.9 && this.rides.on) {
      if (++q.i < RINGS.length) { this.hooks.ring(q.i); return; }
      const [gold, silver] = this.times(q.ride), m = q.t <= gold ? 0 : q.t <= silver ? 1 : 2, old = this.best[q.ride], first = !old || m < old.m, record = !old || q.t < old.t; this.best[q.ride] = { t: record ? +q.t.toFixed(1) : old.t, m: Math.min(m, old ? old.m : 2) }; this.stop();
      this.hooks.done({ t: q.t, medal: MEDALS[m], pay: first ? S.dash[MEDALS[m][0] + 'Pays'] : S.dash.again, record, next: m ? [gold, silver][m - 1] : 0 });
    }
  }
}

// ------------------------------------------------------------
//  The paint shop, in the corner of Red's rides shop
// ------------------------------------------------------------
export const PAINTS = { Red: '#e0402f', Orange: '#f5872a', Yellow: '#ffc62e', Green: '#3fa35a', Teal: '#2f8f88', Blue: '#3f7fe0', Purple: '#8b4fe0', Pink: '#f07aa8', White: '#f4efe2', Black: '#2f2f3a' };
const BOOTH = { x: 49.3, z: 38.5 };
export class Paint {
  constructor(scene, solids, rides, state, hooks) {
    Object.assign(this, { rides, state, hooks }); this.panel = $('paint'); this.pick = null; const c = Object.values(PAINTS), R = ROOMS.rides;
    meshOf(scene, moved([box(0.6, 0.8, 2.3, '#1f3f78', 0, 0.4, 0), box(0.7, 0.07, 2.4, '#ffc62e', 0, 0.83, 0), ...c.slice(0, 8).flatMap((q, i) => [tube(0.13, 0.13, 0.26, 10, '#d8d4cc', -0.14 + (i % 2) * 0.28, 1.0, -0.9 + (i / 2 | 0) * 0.55), tube(0.11, 0.11, 0.02, 10, q, -0.14 + (i % 2) * 0.28, 1.14, -0.9 + (i / 2 | 0) * 0.55)])], R.x1 - 0.55, BOOTH.z)); solids.rect(R.x1 - 0.95, BOOTH.z - 1.2, R.x1, BOOTH.z + 1.2);
    meshOf(scene, moved([tube(0.8, 0.8, 0.02, 20, '#fff6e4', 0, 0.015, 0), ...c.slice(0, 7).map((q, i) => tube(0.16, 0.16, 0.03, 9, q, Math.cos(i * 0.9) * 0.5, 0.018, Math.sin(i * 0.9) * 0.5))], BOOTH.x, BOOTH.z));
    $('paintdone').addEventListener('click', () => this.show(false)); this.panel.addEventListener('click', e => { if (e.target === this.panel) this.show(false); }); $('goldbtn').addEventListener('click', () => { state.gold = !state.gold; hooks.helmet(); this.fill(); });
  }
  near(p) { return Math.hypot(p.x - BOOTH.x, p.z - BOOTH.z) < 1; }
  get spot() { return BOOTH; }
  show(on) { this.panel.hidden = !on; if (on) { const mine = Object.keys(this.rides.list); if (!mine.includes(this.pick)) this.pick = mine[mine.length - 1]; this.fill(); } }
  fill() {
    const tabs = $('painttabs'), sw = $('swatches'); tabs.replaceChildren(); sw.replaceChildren(); const cost = S.paint.price, rich = this.state.money + this.state.bank >= cost;
    for (const id of Object.keys(this.rides.list)) { const b = document.createElement('button'); b.type = 'button'; b.textContent = KIT[id].name; b.className = id === this.pick ? 'here' : ''; b.addEventListener('click', () => { this.pick = id; this.fill(); }); tabs.append(b); }
    for (const [name, c] of Object.entries(PAINTS)) { const b = document.createElement('button'), i = document.createElement('i'), now = (this.state.paint[this.pick] || KIT[this.pick].colour) === c; i.style.background = c; b.type = 'button'; b.append(i, name); b.className = now ? 'here' : ''; b.disabled = now || !rich; b.addEventListener('click', () => { if (this.state.money + this.state.bank < cost) return; const k = Math.min(cost, this.state.money); this.state.money -= k; this.state.bank -= cost - k; this.state.paint[this.pick] = c; this.rides.repaint(this.pick); this.hooks.painted(this.pick, name); this.fill(); }); sw.append(b); }
    $('paintnote').textContent = rich ? `Pick a colour. £${cost} a go.` : `You need £${cost} to paint something.`; const all = this.state.helmets.size >= HELMETS.length; $('goldbtn').hidden = !all; $('goldbtn').textContent = this.state.gold ? 'Take off the golden helmet' : 'Wear the golden helmet';
  }
}

// ------------------------------------------------------------
//  Favours for your neighbours
// ------------------------------------------------------------
const room = (id, name) => ({ x: ROOMS[id].door, z: ROOMS[id].z1 + 1.2, name }), door = (id, name) => ({ x: at(id).stand.x, z: at(id).stand.z, name }), up = (id, floor, name) => ({ tower: at(id), floor, name });
// there: where to go. fetch: true means bring it back again.
const FAVOURS = {
  gus: [{ item: 'spanner', ask: 'I left my spanner at the fire station. Could you fetch it?', there: door('fire', 'the fire station'), fetch: true }, { item: 'sandwich', ask: 'I\'d love a sandwich from the bakery!', there: door('bakery', 'the bakery'), fetch: true }, { item: 'hammer', ask: 'Could you take this hammer to the gym? They\'re building a shelf.', there: door('gym', 'the gym') }],
  tess: [{ item: 'keyboard', ask: 'My new keyboard is ready at the electronics store!', there: room('tech', 'the electronics store'), fetch: true }, { item: 'library book', ask: 'This library book is due back. Could you drop it in?', there: room('library', 'the library') }, { item: 'memory stick', ask: 'Big Ideas needs this on floor 5. Quick!', there: up('o4', 5, 'Big Ideas, floor 5') }],
  joss: [{ item: 'plasters', ask: 'Could you run these plasters to the hospital?', there: door('hospital', 'the hospital') }, { item: 'teddy', ask: 'The school needs this teddy for show and tell.', there: door('school', 'the school') }, { item: 'flowers', ask: 'Could you bring me some flowers from the market?', there: { x: 39, z: 7.8, name: 'the market' }, fetch: true }],
  bea: [{ item: 'letter', ask: 'This letter goes to Cloud Nine, right at the top.', there: up('o3', 20, 'Cloud Nine, floor 20') }, { item: 'ice cream', ask: 'I fancy an ice cream from the seafront!', there: { x: 0, z: 51.6, name: 'the seafront' }, fetch: true }, { item: 'keys', ask: 'Harbour House left their keys with me. Floor 6, please.', there: up('o6', 6, 'Harbour House, floor 6') }],
};
const THANKS = ['You absolute star!', 'What would I do without you?', 'You\'re the best neighbour.', 'Ooh, thank you! Here you go.'];
export class Favours {
  constructor(crowd, inside, state, hooks) { Object.assign(this, { crowd, inside, state, hooks }); this.rest = { gus: 0, tess: 0, joss: 0, bea: 0 }; this.now = null; }
  who(id) { return this.inside.neighbours.find(p => p.id === id); }
  homeOf(id) { const f = this.inside.neighbours.findIndex(p => p.id === id), q = this.who(id); return { x: q.x + 0.7, z: q.z + 0.9, in: { b: HOME, floor: f } }; }
  next(id) { const l = FAVOURS[id]; return l[(this.state.favN[id] || 0) % l.length]; }
  // Someone nearby who'd like a hand
  near(p) { if (this.now || !this.inside.is(HOME)) return null; const q = this.inside.neighbours[this.inside.at.floor]; return this.rest[q.id] <= 0 && Math.hypot(p.x - q.x, p.z - q.z) < 2 ? q : null; }
  take(id, got = false) { const f = this.next(id); this.now = { id, f, got: got || !f.fetch }; const q = this.who(id); q.bubble = null; this.crowd.speak(q, f.ask, 5); this.crowd.wave(q, 1.5); this.hooks.taken(id, f); }
  place() { const { f, got, id } = this.now; if (f.fetch && got) return this.homeOf(id); const t = f.there; return t.tower ? { ...this.inside.spot(t.tower, t.floor), in: { b: t.tower, floor: t.floor } } : { x: t.x, z: t.z }; }
  words(name) { const { f, got } = this.now; return f.fetch ? (got ? `Take the ${f.item} back to ${name}` : `Fetch the ${f.item} from ${f.there.name}`) : `Take the ${f.item} to ${f.there.name}`; }
  update(dt, p, riding) {
    for (const id of Object.keys(this.rest)) { this.rest[id] -= dt; const q = this.who(id), free = !this.now && this.rest[id] <= 0; if (free !== !!q.bubble) q.bubble = free ? { words: 'Help!', icon: '', first: true } : null; }
    if (this.inside.at && this.inside.at.b === HOME) for (const q of this.inside.neighbours) { const d = Math.hypot(p.x - q.x, p.z - q.z); this.crowd.face(q, d < 7 ? Math.atan2(p.x - q.x, p.z - q.z) : 0.9, dt); }
    const n = this.now; if (!n) return; const t = this.place(), a = this.inside.at; if (t.in ? !(a && a.b === t.in.b && a.floor === t.in.floor) : !!a) return;
    if (Math.hypot(p.x - t.x, p.z - t.z) > (riding ? 2.8 : 1.5)) return;
    if (n.f.fetch && !n.got) { n.got = true; this.hooks.got(n.f); return; }
    this.now = null; this.state.favN[n.id] = (this.state.favN[n.id] || 0) + 1; this.rest[n.id] = S.favours.rest; if (n.f.fetch) this.crowd.speak(this.who(n.id), THANKS[this.state.favN[n.id] % THANKS.length], 4); this.hooks.done(n.id, n.f);
  }
  save() { return this.now ? { id: this.now.id, got: this.now.got } : null; }
  restore(q) { if (q && FAVOURS[q.id]) this.take(q.id, !!q.got); }
}

// ------------------------------------------------------------
//  Twenty golden helmets, tucked away all over the place
// ------------------------------------------------------------
const T3 = HOME_FLOORS[3];
export const HELMETS = [
  [-10.9, -12.5], [13.7, 13.7], [-62.9, 13.7], [-39.1, -13.9], [-62.8, -12.9], [49.1, -14], [27.9, 14.1], [75, -14], [105, -14], [84.9, 14.1], [-75, 51.9], [116.9, 51.9], [116.9, -26], [-75, -26], [-21.3, -43.9], [-28.3, 34],
  [T3.R + T3.w + 8, T3.N + 11, HOME, 3], [12.9, 3.6, at('o3'), 20], [1.2, 11.2, at('o2'), 7], [13, 2.6, at('o6'), 10],
];
export class Helmets {
  constructor(scene, state, inside, hooks) {
    Object.assign(this, { scene, state, inside, hooks }); this.t = 0;
    const g = clean([ball(0.3, '#ffc62e', 0, 0, 0, 1, 1, 1, 14), box(0.5, 0.16, 0.16, '#3a2410', 0, 0.0, 0.2), box(0.11, 0.3, 0.44, '#fff3c4', 0, 0.16, -0.02), tube(0.24, 0.22, 0.1, 12, '#d8962a', 0, -0.24, 0)]), m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#6a4300' }), line = outlineMaterial(0.022);
    const glow = canvasTexture(64, 64, c => { const q = c.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(255,225,110,.8)'); q.addColorStop(1, 'rgba(255,225,110,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }, { smooth: true }), gm = new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false }), gg = new THREE.PlaneGeometry(1.8, 1.8).rotateX(-Math.PI / 2);
    this.list = HELMETS.map(([x, z, b, floor], i) => { if (b && b !== HOME) { const st = inside.stage(b, floor); x += st.R; z += st.N; } const o = new THREE.Group(), s = new THREE.Mesh(gg, gm); s.position.y = -0.5; s.renderOrder = 2; o.add(new THREE.Mesh(g, m), new THREE.Mesh(g, line), s); o.position.set(x, 0.55, z); o.visible = false; scene.add(o); return { i, x, z, b, floor, o }; });
  }
  update(dt, p, camera, calm) {
    this.t += dt; for (const q of this.list) {
      const here = !this.state.helmets.has(q.i) && (q.b ? this.inside.is(q.b, q.floor) : !this.inside.at) && camera.sees(q.x, q.z, 1); q.o.visible = here; if (!here) continue;
      q.o.rotation.y = calm ? 0.8 : this.t * 2; q.o.position.y = 0.55 + (calm ? 0 : Math.sin(this.t * 3 + q.i) * 0.08);
      if (Math.hypot(p.x - q.x, p.z - q.z) < 0.95) { this.state.helmets.add(q.i); q.o.visible = false; this.hooks.found(this.state.helmets.size, HELMETS.length); }
    }
  }
}
