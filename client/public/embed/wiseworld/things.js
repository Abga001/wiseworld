// Things you pick up: stacks in your arms (coffees, cups, parcels, sneakers, designer wear), and cash that flies to you.
import * as THREE from './lib/three.min.js';
import { box, tube, paint, at, join, outlineMaterial } from './shapes.js';
import { SETTINGS as S } from './settings.js';
import { COINS } from './places.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), K = new THREE.Vector3();
export const clean = list => join(list.map(g => { g.deleteAttribute('uv'); return g; }));

// Many copies of one shape, each with a dark outline, drawn in two goes.
export class Copies {
  constructor(scene, geo, count, shiny = false) {
    const mat = shiny ? new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: '#a08a50' }) : new THREE.MeshLambertMaterial({ vertexColors: true });
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.line = new THREE.InstancedMesh(geo, outlineMaterial(0.018), count);
    this.line.instanceMatrix = this.mesh.instanceMatrix;       // share the positions
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.tint = new THREE.Color();
    for (const m of [this.mesh, this.line]) { m.frustumCulled = false; scene.add(m); }
  }
  // Only things on (or near) the screen are sent to be drawn.
  begin(middle, half) { this.n = 0; this.cx = middle.x; this.cz = middle.z; this.half = half; }
  set(x, y, z, yaw, size = 1, rx = 0, rz = 0, colour = null) {
    const dx = x - this.cx, dz = z - this.cz;
    if (size <= 0.001 || Math.abs(dx - dz) * Math.SQRT1_2 > this.half.x || Math.abs(dx + dz) * Math.SQRT1_2 > this.half.z) return;
    E.set(rx, yaw, rz, 'YXZ'); Q.setFromEuler(E);
    if (colour) this.mesh.setColorAt(this.n, this.tint.set(colour));
    this.mesh.setMatrixAt(this.n++, M.compose(V.set(x, y, z), Q, K.setScalar(Math.max(size, 0.0001))));
  }
  done() { this.mesh.count = this.line.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; }
}

export const popIn = t => { const u = 1 - t; return 1 - u * u * u * Math.cos(t * 9); };   // drops in with a bounce

// ------------------------------------------------------------
//  Carrying. Looks after every loose thing that can be picked up: where it is,
//  whether it is resting, hopping through the air, or swaying in someone's arms.
// ------------------------------------------------------------
function shapesFor() {
  const W = '#ffffff', G = '#d8d4cc', bag = (w, h, d, c, c2) => [box(w, h, d, c, 0, h / 2, 0), box(w * 0.92, 0.02, d * 0.9, c2, 0, h, 0), box(0.035, 0.12, 0.03, c2, -w * 0.2, h + 0.05, 0), box(0.035, 0.12, 0.03, c2, w * 0.2, h + 0.05, 0), box(w * 0.4 + 0.03, 0.03, 0.03, c2, 0, h + 0.11, 0)];
  return {
    bag: { high: 0.4, count: 14, geo: clean([...bag(0.36, 0.3, 0.26, '#d8a568', '#a8743c'), box(0.2, 0.14, 0.01, '#1f8a55', 0, 0.16, 0.135), box(0.2, 0.14, 0.01, '#1f8a55', 0, 0.16, -0.135)]) },
    log: { high: 0.27, count: 60, geo: clean([tube(0.13, 0.13, 0.9, 8, '#9a6236', 0, 0.13, 0, 0, 0, Math.PI / 2), tube(0.1, 0.1, 0.92, 8, '#e8c088', 0, 0.13, 0, 0, 0, Math.PI / 2), tube(0.05, 0.05, 0.93, 6, '#c8955c', 0, 0.13, 0, 0, 0, Math.PI / 2)]) },
    crate: { high: S.warehouse.boxHigh, count: 30, tints: S.warehouse.colours, geo: clean([box(0.46, 0.36, 0.4, W, 0, 0.18, 0), box(0.48, 0.05, 0.12, '#f4f0e6', 0, 0.345, 0), box(0.12, 0.37, 0.41, '#e9e4d8', 0, 0.18, 0), box(0.16, 0.1, 0.42, '#8a8478', 0.12, 0.13, 0)]) },
    shoe: { high: 0.2, count: 60, tints: S.sneakers.colours, geo: clean([box(0.44, 0.15, 0.3, W, 0, 0.075, 0), box(0.47, 0.06, 0.33, G, 0, 0.165, 0), box(0.16, 0.07, 0.005, '#8c8c8c', 0, 0.08, 0.153)]) },
    gown: { high: 0.44, count: 60, tints: S.designer.colours, geo: clean([...bag(0.38, 0.33, 0.2, W, G), box(0.07, 0.33, 0.205, '#a8a49c', 0, 0.165, 0), box(0.2, 0.06, 0.21, '#a8a49c', 0, 0.28, 0)]) },
    drink: { high: S.carry.drinkHeight, count: 80, geo: clean([tube(0.135, 0.1, 0.25, 9, '#fbf6ea', 0, 0.125, 0), tube(0.131, 0.119, 0.09, 9, '#1f8a55', 0, 0.135, 0).scale(1.04, 1, 1.04),
      tube(0.15, 0.15, 0.035, 9, '#5a3220', 0, 0.262, 0), tube(0.11, 0.125, 0.03, 9, '#6e4029', 0, 0.292, 0)]) },
    cup: { high: S.carry.cupHeight, count: 48, geo: clean([tube(0.135, 0.1, 0.2, 9, '#fbf6ea', 0, 0.1, 0), tube(0.115, 0.115, 0.006, 9, '#6b3f22', 0, 0.204, 0), tube(0.123, 0.108, 0.06, 9, '#d9cdb4', 0, 0.1, 0).scale(1.06, 1, 1.06)]) },
  };
}

export class Carry {
  constructor(scene, hooks) {
    this.hooks = hooks; this.kinds = shapesFor(); this.items = [];
    for (const [kind, k] of Object.entries(this.kinds)) {
      k.copies = new Copies(scene, k.geo, k.count);
      for (let i = 0; i < k.count; i++) this.items.push({ kind, on: false, state: 'off', x: 0, y: 0, z: 0, yaw: 0, t: 0, size: 1 });
    }
    this.arms = []; this.extra = 0; this.most = S.carry.limits[0]; this.wait = 0; this.top = null;
    this.sway = { x: 0, z: 0, vx: 0, vz: 0 }; this.pose = { x: 0, y: 0, z: 0, yaw: 0, rx: 0, rz: 0 };
  }

  // Put a new thing in the world. Gives back nothing if there are none spare.
  make(kind, at, drop = 0, variant = 0) {
    const b = this.items.find(q => !q.on && q.kind === kind); if (!b) return null;
    Object.assign(b, { on: true, state: drop ? 'arriving' : 'rest', t: 0, size: 1, drop, variant, tag: null, x: at.x, y: at.y, z: at.z, yaw: at.yaw || 0, by: at.y, to: null, done: null });
    return b;
  }
  remove(b) { b.on = false; b.state = 'off'; }
  vanish(b, delay = 0) { b.state = 'leaving'; b.t = -delay; b.by = b.y; }
  get holding() { return this.arms.length ? this.arms[0].kind : null; }
  get limit() { return this.most + this.extra; }
  set limit(n) { this.most = n; }
  room(kind) { return this.wait <= 0 && this.arms.length < this.limit && (!this.arms.length || this.arms[0].kind === kind); }

  hop(b, state, to, done) { Object.assign(b, { state, t: 0, sx: b.x, sy: b.y, sz: b.z, syaw: b.yaw, to, done }); }
  take(b) { this.hop(b, 'toArms'); this.arms.push(b); this.wait = S.carry.timeBetween; this.hooks.picked(this.arms.length, b.kind); }
  // The top thing hops to wherever "to" says. "to" can move.
  give(to, done) { const b = this.arms.pop(); this.hop(b, 'flying', to, done); this.wait = S.carry.timeBetween; return b; }
  top0() { return this.arms[this.arms.length - 1]; }
  // Hand over one particular thing, from anywhere in the stack.
  giveThis(b, to, done) { this.arms.splice(this.arms.indexOf(b), 1); this.hop(b, 'flying', to, done); this.wait = S.carry.timeBetween; }
  send(b, to, done) { this.hop(b, 'flying', to, done); }
  hold(b, to) { b.state = 'held'; b.to = to; }                 // stays wherever "to" says, such as a customer's hands

  armPose(i, runner) {
    const C = S.carry, w = this.sway, o = this.pose, high = this.arms[i] ? this.kinds[this.arms[i].kind].high : 0.3, lv = i * high / 0.3;
    const fx = Math.sin(runner.yaw), fz = Math.cos(runner.yaw), k = C.swayAmount * this.soft, lean = k * Math.pow(lv, 1.5), tip = k * Math.sqrt(lv) * 2.2;
    if (this.load) { const [up, back] = this.load; o.x = runner.pos.x + fx * back; o.z = runner.pos.z + fz * back; o.y = up + i * high + (this.rise || 0); o.rx = o.rz = 0; o.yaw = runner.yaw; return o; }   // strapped to a ride
    const out = this.arms[i] && (this.arms[i].kind === 'drink' || this.arms[i].kind === 'cup') ? 0.46 : 0.52;
    o.x = runner.pos.x + fx * out + w.x * lean; o.z = runner.pos.z + fz * out + w.z * lean; o.y = C.holdHeight + i * high + this.bob * (1 + lv * 0.12);
    o.rx = (w.x * fx + w.z * fz) * tip; o.rz = -(w.x * fz - w.z * fx) * tip; o.yaw = runner.yaw + Math.sin(i * 5.1) * 0.06;
    return o;
  }

  update(dt, runner, calm, camera, phase) {
    const C = S.carry; this.wait = Math.max(-0.001, this.wait - dt); this.soft = calm ? 0.25 : 1;
    // The sway: a spring that leans back as you run and swings past when you stop.
    const w = this.sway, kk = C.swaySpeed * C.swaySpeed, damp = 2 * C.swaySettle * C.swaySpeed, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) {
      w.vx += ((-runner.vel.x / S.player.runSpeed - w.x) * kk - w.vx * damp) * h; w.vz += ((-runner.vel.z / S.player.runSpeed - w.z) * kk - w.vz * damp) * h;
      w.x += w.vx * h; w.z += w.vz * h;
    }
    this.bob = Math.abs(Math.cos(phase || 0)) * 0.07 * Math.min(1, runner.speed / S.player.runSpeed);
    for (const k of Object.values(this.kinds)) k.copies.begin(camera.focus, camera.half);
    for (const b of this.items) {
      if (!b.on) continue;
      let rx = 0, rz = 0;
      if (b.state === 'toArms' || b.state === 'flying') {
        b.t += dt / C.hopTime; const arms = b.state === 'toArms', a = arms ? this.armPose(this.arms.indexOf(b), runner) : b.to(), t = Math.min(1, b.t), up = Math.sin(t * Math.PI);
        b.x = b.sx + (a.x - b.sx) * t; b.z = b.sz + (a.z - b.sz) * t; b.y = b.sy + (a.y - b.sy) * t + up * C.hopHeight * (b.kind === 'bag' ? 1 : 0.7);
        const ay = a.yaw || 0; b.yaw = b.syaw + Math.atan2(Math.sin(ay - b.syaw), Math.cos(ay - b.syaw)) * t; rx = -up * 0.5;
        if (t >= 1) { b.state = arms ? 'arms' : 'rest'; this.hooks.landed(arms); const d = b.done; b.done = null; if (d) d(b); if (!b.on) continue; }
      } else if (b.state === 'arms') {
        const a = this.armPose(this.arms.indexOf(b), runner); b.x = a.x; b.y = a.y; b.z = a.z; b.yaw = a.yaw; rx = a.rx; rz = a.rz;
      } else if (b.state === 'held') { const a = b.to(); b.x = a.x; b.y = a.y; b.z = a.z; b.yaw = a.yaw || 0; }
      else if (b.state === 'arriving') {
        b.t += dt / 0.5; const t = Math.min(1, b.t); b.y = b.by + Math.max(0, 1 - popIn(t)) * b.drop; b.size = Math.min(1, t * 3); if (t >= 1) { b.state = 'rest'; b.y = b.by; }
      } else if (b.state === 'leaving') {
        b.t += dt / 0.45; const t = Math.max(0, Math.min(1, b.t)); b.y = b.by + t * 1.6; b.yaw += dt * 9 * t; b.size = 1 - t * t; if (t >= 1) { this.remove(b); continue; }
      }
      this.kinds[b.kind].copies.set(b.x, b.y, b.z, b.yaw, b.size, rx, rz, this.kinds[b.kind].tints ? this.kinds[b.kind].tints[b.variant] : null);
    }
    for (const k of Object.values(this.kinds)) k.copies.done();
    this.top = this.arms[this.arms.length - 1] || null;        // the "Full" label sits on this one
    this.topHigh = this.top ? this.kinds[this.top.kind].high : 0;
  }
}

// How close is the player to a rectangle on the ground? (0 = touching it)
export const gapTo = (p, x, z, hw, hd) => Math.hypot(Math.max(0, Math.abs(p.x - x) - hw), Math.max(0, Math.abs(p.z - z) - hd));

// ------------------------------------------------------------
//  Cash on the floor: notes left at tables, and coins round the square
// ------------------------------------------------------------
export class Cash {
  constructor(scene, state, hooks) {
    this.hooks = hooks; this.state = state;
    const note = clean([box(0.44, 0.075, 0.25, '#4cbd68', 0, 0.04, 0), box(0.36, 0.008, 0.17, '#8be59c', 0, 0.08, 0), box(0.11, 0.085, 0.256, '#fdf6e3', 0, 0.041, 0)]);
    const coin = clean([at(paint(new THREE.CylinderGeometry(0.17, 0.17, 0.055, 14), '#f7c02c'), 0, 0, 0, Math.PI / 2), at(paint(new THREE.CylinderGeometry(0.115, 0.115, 0.066, 12), '#ffe07a'), 0, 0, 0, Math.PI / 2)]);
    // Single coins that lead you round the square.
    const coins = [];
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.26; coins.push([Math.cos(a) * 3.9, Math.sin(a) * 3.9]); }
    coins.push([-9.5, -12.2], [-7.6, -4.4], [3.6, -8.4], [10.6, -4.6], [12.9, 9.4], [6, 13.2], [-2.3, 11.2], [-12.4, 9.8], ...COINS);
    this.items = coins.map(([x, z]) => ({ kind: 'coin', hx: x, hz: z, hy: 0.34, yaw: x * 2, worth: S.cash.coinValue, state: 'floor', x, y: 0.34, z, t: 0, away: 0 }));
    this.coins = new Copies(scene, coin, coins.length, true); this.notes = new Copies(scene, note, 260);
    this.wait = 0; this.t = 0; this.pouring = [];
  }

  // Leave money on the floor near a table. Up to four neat layers, after that the top notes are worth more.
  leave(key, worth, x, z, from) {
    worth = Math.round(worth);
    const mine = this.items.filter(q => q.key === key && q.state !== 'flying');
    if (mine.length >= 24) { mine[mine.length - 1].worth += worth; return; }
    let n = 0; while (mine.some(q => q.n === n)) n++;
    const hx = x + (n % 2 - 0.5) * 0.5, hz = z + (((n / 2 | 0) % 3) - 1) * 0.31, hy = 0.045 + (n / 6 | 0) * 0.085;
    this.items.push({ kind: 'note', key, n, px: x, pz: z, hx, hy, hz, x: hx, y: hy, z: hz, yaw: Math.sin(n * 4 + x) * 0.16, worth, t: 0, state: from ? 'tossed' : 'floor', from });
  }
  // Money you have earned but not picked up yet, for saving.
  lying() { const o = {}; for (const q of this.items) if (q.key) { const e = o[q.key] ||= { x: q.px, z: q.pz, sum: 0 }; e.sum += q.worth; } return o; }
  putBack(list) { for (const [key, q] of Object.entries(list || {})) if (q && q.sum > 0 && Number.isFinite(q.x) && Number.isFinite(q.z)) { const n = Math.min(8, Math.ceil(q.sum / 5)), each = Math.floor(q.sum / n); for (let i = 0; i < n; i++) this.leave(key, i ? each : q.sum - each * (n - 1), q.x, q.z, null); } }
  // Notes that stream from the player into a pad. Just for show.
  pour(from, to) { if (this.pouring.length < 26) this.pouring.push({ sx: from.x, sz: from.z, x: to.x + (Math.random() - 0.5) * 0.7, z: to.z + (Math.random() - 0.5) * 0.7, t: 0, yaw: Math.random() * 6 }); }

  update(dt, runner, camera) {
    this.notes.begin(camera.focus, camera.half); this.coins.begin(camera.focus, camera.half);
    const C = S.cash, p = runner.pos; this.t += dt; this.wait -= dt;
    // Nearest first, a tiny gap between each, so they stream in.
    while (this.wait <= 0) {
      let best = null, bd = C.pullFrom;
      for (const q of this.items) if (q.state === 'floor') { const d = Math.hypot(q.hx - p.x, q.hz - p.z) - q.hy * 0.01; if (d < bd) { bd = d; best = q; } }
      if (!best) { this.wait = 0; break; }
      best.state = 'flying'; best.t = 0; best.sx = best.x; best.sy = best.y; best.sz = best.z; this.wait += C.timeBetween;
    }
    let gone = false;
    for (const q of this.items) {
      let size = 1, yaw = q.yaw, rx = 0;
      if (q.state === 'flying') {
        q.t += dt / C.flyTime; const t = Math.min(1, q.t), k = t * t * (2 - t);
        q.x = q.sx + (p.x - q.sx) * k; q.z = q.sz + (p.z - q.sz) * k; q.y = q.sy + (1.0 - q.sy) * k + Math.sin(t * Math.PI) * 0.75;
        yaw += t * 5; rx = t * 4; size = 1 - t * t * 0.45;
        if (t >= 1) { q.state = 'gone'; q.away = C.comesBackAfter; size = 0; this.state.money += q.worth; if (q.key) gone = true; this.hooks.cash(q.worth, q.kind); }
      } else if (q.state === 'tossed') {
        q.t += dt / 0.4; const t = Math.min(1, q.t); q.x = q.from.x + (q.hx - q.from.x) * t; q.z = q.from.z + (q.hz - q.from.z) * t; q.y = q.from.y + (q.hy - q.from.y) * t + Math.sin(t * Math.PI) * 0.6; yaw += (1 - t) * 5; if (t >= 1) q.state = 'floor';
      } else if (q.state === 'gone') {
        size = 0; q.away -= dt;
        if (q.away <= 0 && Math.hypot(q.hx - p.x, q.hz - p.z) > C.comesBackIfFurther) { q.state = 'landing'; q.t = 0; q.x = q.hx; q.z = q.hz; }
      } else if (q.state === 'landing') {
        q.t += dt / 0.5; const t = Math.max(0, Math.min(1, q.t)); size = Math.min(1, t * 3); q.y = q.hy + Math.max(0, 1 - popIn(t)) * 2; if (t >= 1) { q.state = 'floor'; q.y = q.hy; }
      }
      if (q.kind === 'coin' && q.state === 'floor') { yaw = this.t * 2.6 + q.hx; q.y = q.hy + Math.sin(this.t * 3 + q.hx + q.hz) * 0.05; }
      (q.kind === 'coin' ? this.coins : this.notes).set(q.x, q.y, q.z, yaw, size, rx);
    }
    if (gone) this.items = this.items.filter(q => !(q.key && q.state === 'gone'));
    for (const q of this.pouring) { q.t += dt / 0.32; const t = Math.min(1, q.t); this.notes.set(q.sx + (q.x - q.sx) * t, 1.0 * (1 - t) + Math.sin(t * Math.PI) * 0.6, q.sz + (q.z - q.sz) * t, q.yaw + t * 4, 1 - t * 0.35, t * 5); }
    this.pouring = this.pouring.filter(q => q.t < 1);
    this.notes.done(); this.coins.done();
  }

  // The nearest money you have earned.
  nearest(p, far = Infinity) {
    let best = null, bd = far;
    for (const q of this.items) if ((q.state === 'floor' || q.state === 'tossed') && q.key) { const d = Math.hypot(q.hx - p.x, q.hz - p.z); if (d < bd) { bd = d; best = q; } }
    return best && { x: best.hx, z: best.hz };
  }
}

// ------------------------------------------------------------
//  Soft shadows under everyone, puffs of dust, and the helpful arrow
// ------------------------------------------------------------
export class Extras {
  constructor(scene) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 17, 32, 32, 31); gr.addColorStop(0, 'rgba(40,22,26,.72)'); gr.addColorStop(1, 'rgba(40,22,26,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const mat = new THREE.MeshBasicMaterial({ map: this.tex(cv), transparent: true, depthWrite: false });
    this.blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat, 64); this.blobs.frustumCulled = false; this.blobs.renderOrder = 4; scene.add(this.blobs);

    this.dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.13), new THREE.MeshBasicMaterial({ color: '#efe0bd' }), 16); this.dust.frustumCulled = false; scene.add(this.dust);
    this.puffs = [...Array(16)].map(() => ({ t: 1, x: 0, z: 0, r: 0 })); this.next = 0;

    const sh = new THREE.Shape(); sh.moveTo(0, 0.34); sh.lineTo(0.3, -0.08); sh.lineTo(0.11, -0.08); sh.lineTo(0.11, -0.3); sh.lineTo(-0.11, -0.3); sh.lineTo(-0.11, -0.08); sh.lineTo(-0.3, -0.08); sh.closePath();
    const a = new THREE.ShapeGeometry(sh).rotateX(Math.PI / 2);          // points along +z
    this.arrow = new THREE.Group(); this.arrow.visible = false;
    for (const [tone, s, y] of [['#3a2216', 1.3, 0.05], ['#ffd34a', 1, 0.07]]) { const m = new THREE.Mesh(a, new THREE.MeshBasicMaterial({ color: tone, side: THREE.DoubleSide, depthTest: false, transparent: true })); m.renderOrder = tone === '#ffd34a' ? 9 : 8; m.scale.setScalar(s); m.position.y = y; this.arrow.add(m); }
    scene.add(this.arrow); this.t = 0;
    // A bouncing marker that hangs over the thing the arrow is pointing at.
    this.marker = new THREE.Group(); this.marker.visible = false; const cone = new THREE.ConeGeometry(0.26, 0.42, 4).rotateX(Math.PI);
    this.marker.add(new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color: '#ffd34a' })), new THREE.Mesh(cone, outlineMaterial(0.045))); scene.add(this.marker);
  }

  tex(cv) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }

  puff(x, z) { const p = this.puffs[this.next++ % this.puffs.length]; p.t = 0; p.x = x; p.z = z; p.r = Math.random(); }

  // The next corner to head for. The route is worked out once, then followed, so it costs the phone almost nothing.
  way(runner, aim) {
    const p = runner.pos, W = runner.solids; if (!W || Math.hypot(aim.x - p.x, aim.z - p.z) < 2) { this.path = null; return aim; }
    const moved = !this.path || Math.hypot(this.path.x - aim.x, this.path.z - aim.z) > 1.5;
    if (moved) {
      // Counters and sinks are solid, so head for the nearest clear spot beside them.
      let to = aim; if (!W.free(aim.x, aim.z, 0.34)) { let best = Infinity; for (const r of [0.8, 1.2, 1.7]) for (let i = 0; i < 12; i++) { const x = aim.x + Math.sin(i * 0.5236) * r, z = aim.z + Math.cos(i * 0.5236) * r, d = Math.hypot(x - p.x, z - p.z) + r * 2; if (d < best && W.free(x, z, 0.34)) { best = d; to = { x, z }; } } }
      const list = W.route(p.x, p.z, to.x, to.z, 0.34); this.path = { x: aim.x, z: aim.z, list, look: 0, best: Infinity }; }
    const q = this.path, L = q.list; if (!L.length) return aim;
    if (this.t > q.look) {
      q.look = this.t + 0.2; const was = L.length;
      while (L.length > 1 && (Math.hypot(L[0].x - p.x, L[0].z - p.z) < (runner.ride ? 1.6 : 0.5) || W.clearLine(p.x, p.z, L[1].x, L[1].z, 0.3))) L.shift();
      const d = Math.hypot(L[0].x - p.x, L[0].z - p.z); if (L.length !== was) q.best = d; q.best = Math.min(q.best, d);
      if (d > q.best + 7) this.path = null;             // gone a different way? Work it out again
    }
    return L.length > 1 ? L[0] : this.path ? L[0] : aim;
  }

  // spots: [x, z, size] for everyone else and the furniture
  update(dt, runner, dog, loaded, aim, calm, spots) {
    if (this.off && !(aim && aim.must)) aim = null;                     // the arrow is switched off
    this.t += dt;
    const big = runner.ride ? runner.ride.size * 1.5 + 0.9 : 1.15, put = (i, x, z, sx, sz) => this.blobs.setMatrixAt(i, M.makeScale(sx, 1, sz).setPosition(x, 0.03, z));
    put(0, runner.pos.x + 0.04, runner.pos.z - 0.04, big, big); put(1, dog.pos.x + 0.04, dog.pos.z - 0.04, runner.ride || dog.away ? 0.0001 : 0.95, runner.ride || dog.away ? 0.0001 : 0.95);
    const fx = Math.sin(runner.yaw) * 0.53, fz = Math.cos(runner.yaw) * 0.53; put(2, runner.pos.x + fx, runner.pos.z + fz, loaded ? 0.95 : 0.0001, loaded ? 0.95 : 0.0001);
    let n = 3; for (const [x, z, s] of spots) if (n < 64) put(n++, x, z, s, s);
    this.blobs.count = n; this.blobs.instanceMatrix.needsUpdate = true;
    this.puffs.forEach((p, i) => { p.t = Math.min(1, p.t + dt / 0.45); const s = Math.sin(Math.min(1, p.t * 1.1 + 0.15) * Math.PI) * (0.6 + p.r * 0.5); this.dust.setMatrixAt(i, M.makeScale(Math.max(s, 1e-4), Math.max(s, 1e-4), Math.max(s, 1e-4)).setPosition(p.x, 0.08 + p.t * 0.28, p.z)); });
    this.dust.instanceMatrix.needsUpdate = true;
    this.arrow.visible = this.marker.visible = !!aim;
    if (aim) {
      this.marker.position.set(aim.x, (aim.y || 0.9) + 0.75 + (calm ? 0 : Math.abs(Math.sin(this.t * 4)) * 0.28), aim.z); this.marker.rotation.y = this.t * 2;
      const dx = aim.x - runner.pos.x, dz = aim.z - runner.pos.z, d = Math.hypot(dx, dz) || 1, big = runner.ride ? runner.ride.size : 0, r = S.hint.gap + big * 1.15 + (calm ? 0 : Math.sin(this.t * 6) * 0.12);
      // It turns smoothly, and follows the streets instead of pointing through walls.
      const way = this.way(runner, aim), want = Math.atan2(way.x - runner.pos.x, way.z - runner.pos.z); if (!this.shown) this.turn = want; this.shown = true;
      const k = Math.atan2(Math.sin(want - this.turn), Math.cos(want - this.turn)); this.turn += k * (1 - Math.exp(-dt * 10));
      this.arrow.position.set(runner.pos.x + Math.sin(this.turn) * r, 0, runner.pos.z + Math.cos(this.turn) * r); this.arrow.rotation.y = this.turn; this.arrow.scale.setScalar(S.hint.size + big * 0.5);
      if (d < r + 0.9) { this.arrow.visible = false; this.shown = false; }
    } else { this.shown = false; this.path = null;
    }
  }
}
