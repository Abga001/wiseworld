// Things with wheels: the cars parked in the street, and the bike, scooter and car you can own.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { box, tube, ball, paint, at, outlineMaterial } from './shapes.js';
import { clean } from './things.js';
import { ROOMS, BUILDINGS } from './places.js';

export const CAR_COLOURS = ['#3f86e0', '#ffc62e', '#8a4f6a', '#4fae7a', '#e8e2d4', '#e0702f', '#3a3a44', '#6cc4ec', '#b9482f', '#f0a0b8'];
const wheel = (x, y, z, r = 0.3) => [tube(r, r, 0.2, 11, '#23222a', x, y, z, 0, 0, Math.PI / 2), tube(r * 0.55, r * 0.55, 0.22, 8, '#d8d4cc', x, y, z, 0, 0, Math.PI / 2)];
const wheels = (x = 0.72, z = 1) => [-x, x].flatMap(a => [-z, z].flatMap(b => wheel(a, 0.3, b)));

// All of these point along +z.
export function carShapes(c, open = false) {
  const p = [box(1.5, 0.42, 3.1, c, 0, 0.52, 0), box(1.56, 0.14, 3.16, '#2b2a32', 0, 0.34, 0), box(1.3, 0.1, 0.5, '#f4efe2', 0, 0.66, 1.32), box(0.5, 0.14, 0.05, '#ffffff', 0, 0.48, 1.57), box(0.5, 0.14, 0.05, '#ffe27a', 0, 0.48, -1.57)];
  for (const x of [-0.5, 0.5]) p.push(box(0.3, 0.16, 0.06, '#fff3b0', x, 0.56, 1.56), box(0.3, 0.14, 0.06, '#e0402f', x, 0.56, -1.56));
  if (open) p.push(box(1.3, 0.06, 1.35, '#6b3d22', 0, 0.74, -0.25), box(1.3, 0.42, 0.16, '#8a4f2a', 0, 0.95, -0.85), box(1.36, 0.36, 0.06, '#bfe4ee', 0, 0.94, 0.55, -0.35));
  else p.push(box(1.3, 0.5, 1.6, c, 0, 0.98, -0.2), box(1.34, 0.32, 1.25, '#a9d8e6', 0, 0.98, -0.2), box(1.12, 0.34, 1.64, '#a9d8e6', 0, 0.98, -0.2), box(1.34, 0.08, 1.66, c, 0, 1.25, -0.2));
  return [...p, ...wheels()];
}
export function vanShapes(c) {
  return [box(1.6, 1.15, 2.3, '#f4efe2', 0, 1.0, -0.55), box(1.62, 0.3, 2.32, c, 0, 0.72, -0.55), box(1.56, 0.6, 1.05, c, 0, 0.66, 1.1), box(1.44, 0.5, 0.7, '#a9d8e6', 0, 1.15, 0.85), box(1.5, 0.08, 0.9, c, 0, 1.42, 0.75), box(1.62, 0.14, 3.4, '#2b2a32', 0, 0.34, -0.05), box(0.3, 0.16, 0.06, '#fff3b0', -0.52, 0.62, 1.64), box(0.3, 0.16, 0.06, '#fff3b0', 0.52, 0.62, 1.64), ...wheels(0.76, 1.1)];
}
const ICE = ['#f7b8cc', '#bfe8dc'];
const lights = (w, l, y) => [-1, 1].flatMap(s => [box(0.3, 0.16, 0.06, '#fff3b0', s * (w / 2 - 0.24), y, l / 2 + 0.01), box(0.28, 0.14, 0.06, '#e0402f', s * (w / 2 - 0.24), y, -l / 2 - 0.01)]).concat(box(0.46, 0.13, 0.05, '#ffffff', 0, y - 0.09, l / 2 + 0.02), box(0.46, 0.13, 0.05, '#ffe27a', 0, y - 0.09, -l / 2 - 0.02));
// A cabin with windows all round. z is its middle, l how long it is.
const cabin = (c, w, h, l, y, z, roof = c) => [box(w, h, l, c, 0, y + h / 2, z), box(w + 0.04, h * 0.62, l * 0.8, '#a9d8e6', 0, y + h * 0.52, z), box(w - 0.18, h * 0.66, l + 0.04, '#a9d8e6', 0, y + h * 0.52, z), box(0.07, h * 0.66, 0.08, c, w / 2, y + h * 0.52, z), box(0.07, h * 0.66, 0.08, c, -w / 2, y + h * 0.52, z), box(w + 0.04, 0.08, l + 0.06, roof, 0, y + h + 0.03, z)];
const base = (c, w, h, l, y) => [box(w, h, l, c, 0, y, 0), box(w + 0.06, 0.14, l + 0.06, '#2b2a32', 0, y - h / 2 + 0.03, 0), ...lights(w, l, y + 0.04)];

// The cars you see parked about: [how long, how to make it, its own colours if it has any]
const KINDS = {
  saloon: [3.1, c => carShapes(c)],
  mini: [2.45, c => [...base(c, 1.4, 0.46, 2.4, 0.54), ...cabin(c, 1.26, 0.52, 1.5, 0.76, -0.25, '#fff6e4'), box(0.16, 0.02, 0.62, '#fff6e4', -0.24, 0.78, 0.86), box(0.16, 0.02, 0.62, '#fff6e4', 0.24, 0.78, 0.86), ...wheels(0.66, 0.78)]],
  estate: [3.3, c => [...base(c, 1.5, 0.44, 3.24, 0.54), ...cabin(c, 1.32, 0.5, 2.15, 0.75, -0.48), box(0.06, 0.08, 1.9, '#d8d4cc', -0.5, 1.36, -0.48), box(0.06, 0.08, 1.9, '#d8d4cc', 0.5, 1.36, -0.48), box(0.7, 0.24, 0.9, '#9a5a2e', 0, 1.46, -0.5), ...wheels(0.72, 1.05)]],
  offroad: [3.2, c => [...base(c, 1.56, 0.56, 3.0, 0.74), ...cabin(c, 1.44, 0.58, 1.85, 1.0, -0.5, '#f4efe2'), tube(0.34, 0.34, 0.2, 11, '#23222a', 0, 0.98, -1.6, Math.PI / 2), tube(0.18, 0.18, 0.22, 9, '#d8d4cc', 0, 0.98, -1.61, Math.PI / 2), box(1.3, 0.2, 0.12, '#4a4a54', 0, 0.56, 1.54), ...[-0.74, 0.74].flatMap(a => [-0.98, 0.98].flatMap(b => wheel(a, 0.38, b, 0.38)))]],
  pickup: [3.4, c => [...base(c, 1.5, 0.44, 3.34, 0.6), ...cabin(c, 1.38, 0.56, 1.05, 0.82, 0.1), box(1.5, 0.3, 0.1, c, 0, 0.96, -1.6), box(0.1, 0.3, 1.2, c, -0.7, 0.96, -1.05), box(0.1, 0.3, 1.2, c, 0.7, 0.96, -1.05), box(1.3, 0.04, 1.1, '#3a3a44', 0, 0.84, -1.05), box(0.5, 0.42, 0.5, '#c98d4e', -0.32, 1.06, -1.2, 0, 0.2), box(0.44, 0.34, 0.44, '#b97c40', 0.3, 1.02, -0.9), ...wheels(0.72, 1.08)]],
  sports: [3.2, c => [...base(c, 1.56, 0.3, 3.16, 0.46), box(1.3, 0.16, 0.9, c, 0, 0.64, 0.9, 0.12), ...cabin(c, 1.2, 0.36, 1.15, 0.6, -0.3), box(0.22, 0.02, 0.9, '#fff6e4', 0, 0.74, 0.92, 0.12), box(0.22, 0.02, 1.2, '#fff6e4', 0, 1.04, -0.3), box(1.5, 0.06, 0.3, '#2b2a32', 0, 0.94, -1.45), box(0.08, 0.3, 0.1, '#2b2a32', -0.55, 0.78, -1.45), box(0.08, 0.3, 0.1, '#2b2a32', 0.55, 0.78, -1.45), ...wheels(0.74, 1.02)]],
  bubble: [2.6, c => [box(1.34, 0.34, 2.4, c, 0, 0.48, 0), ball(0.72, c, 0, 0.82, -0.12, 0.92, 0.82, 1.2, 12), ball(0.68, '#a9d8e6', 0, 0.9, -0.1, 1.0, 0.68, 1.1, 12), ball(0.5, c, 0, 1.18, -0.12, 1.05, 0.42, 1.25, 10), ball(0.46, c, 0, 0.66, 0.86, 1.1, 0.62, 1, 9), ball(0.13, '#fff3b0', -0.46, 0.68, 1.16, 1, 1, 0.6, 7), ball(0.13, '#fff3b0', 0.46, 0.68, 1.16, 1, 1, 0.6, 7), box(1.5, 0.1, 0.12, '#d8d4cc', 0, 0.36, 1.24), box(1.5, 0.1, 0.12, '#d8d4cc', 0, 0.36, -1.24), ...wheels(0.66, 0.8)]],
  taxi: [3.1, c => [...base(c, 1.5, 0.5, 3.04, 0.58), ...cabin(c, 1.36, 0.64, 1.75, 0.82, -0.35), box(0.56, 0.18, 0.2, '#ffb52e', 0, 1.58, 0.3), box(1.54, 0.1, 2.9, '#ffd23f', 0, 0.62, 0), ...wheels(0.72, 1)], ['#2b2c33']],
  van: [3.5, c => vanShapes(c)],
  lorry: [3.6, c => [box(1.56, 1.5, 2.3, '#f4efe2', 0, 1.24, -0.62), box(1.58, 0.4, 2.32, c, 0, 1.3, -0.62), box(1.5, 0.95, 0.95, c, 0, 0.95, 1.16), box(1.36, 0.4, 1.0, '#a9d8e6', 0, 1.16, 1.18), box(1.54, 0.36, 0.5, '#a9d8e6', 0, 1.16, 1.2), box(1.5, 0.16, 3.5, '#2b2a32', 0, 0.42, 0), ...lights(1.5, 3.3, 0.66), ...wheels(0.74, 1.14)]],
  icecream: [3.5, c => [...vanShapes(c), ...[...Array(7)].map((_, i) => box(0.42, 0.06, 2.3 / 7, i % 2 ? '#fff6e4' : c, 0.95, 1.5, -1.55 + i * 2.3 / 7, 0, 0, -0.35)), box(0.06, 0.5, 1.3, '#5a3a2a', 0.8, 1.16, -0.5), at(paint(new THREE.ConeGeometry(0.3, 0.8, 9), '#d89a4a'), 0, 2.0, -0.6, Math.PI), ball(0.34, '#fff3ec', 0, 2.5, -0.6, 1, 0.9, 1, 9), ball(0.22, c, 0, 2.78, -0.6, 1, 0.9, 1, 8), ball(0.1, '#e0303f', 0, 3.0, -0.6, 1, 1, 1, 6)], ICE],
};
const ORDER = ['mini', 'estate', 'bubble', 'taxi', 'offroad', 'sports', 'van', 'saloon', 'pickup', 'icecream', 'bubble', 'mini', 'lorry', 'offroad', 'saloon', 'taxi', 'sports', 'estate', 'pickup'];
export function parkedCar(n, r) {
  const [long, make, own] = KINDS[ORDER[n % ORDER.length]], list = own || CAR_COLOURS; return { long, shapes: make(list[(n * 3 + (r() * 4 | 0)) % list.length]) };
}
export function bikeShapes(c) {
  const p = [];
  for (const z of [-0.55, 0.55]) p.push(at(paint(new THREE.TorusGeometry(0.32, 0.05, 6, 16), '#23222a'), 0, 0.34, z, 0, Math.PI / 2), box(0.03, 0.6, 0.03, '#cfc8ba', 0, 0.34, z), box(0.03, 0.03, 0.6, '#cfc8ba', 0, 0.34, z));
  return [...p, box(0.07, 0.07, 0.8, c, 0, 0.72, 0), box(0.07, 0.07, 0.72, c, 0, 0.52, -0.15, 0.75), box(0.07, 0.52, 0.07, c, 0, 0.6, -0.28), box(0.07, 0.62, 0.07, c, 0, 0.64, 0.5, -0.15), box(0.2, 0.07, 0.32, '#3a2417', 0, 0.88, -0.3), box(0.6, 0.06, 0.06, '#3a2417', 0, 0.98, 0.46), box(0.44, 0.06, 0.36, '#9a6a34', 0, 0.72, 0.8), box(0.46, 0.2, 0.05, '#c98a4f', 0, 0.82, 0.98), box(0.05, 0.2, 0.36, '#c98a4f', -0.21, 0.82, 0.8), box(0.05, 0.2, 0.36, '#c98a4f', 0.21, 0.82, 0.8)];
}
export function scooterShapes(c) {
  return [...wheel(0, 0.24, -0.5, 0.24), ...wheel(0, 0.24, 0.55, 0.24), box(0.34, 0.1, 0.9, c, 0, 0.34, 0), box(0.38, 0.34, 0.6, c, 0, 0.52, -0.42), box(0.34, 0.1, 0.62, '#3a2417', 0, 0.74, -0.4), box(0.4, 0.66, 0.1, c, 0, 0.66, 0.42, -0.2), box(0.62, 0.07, 0.07, '#2b2a32', 0, 1.05, 0.36), ball(0.09, '#fff3b0', 0, 0.86, 0.52, 1, 1, 1, 7), box(0.3, 0.05, 0.2, '#cfc8ba', 0, 0.74, -0.8)];
}

// Where you sit (up, back), where Biscuit sits (across, up, forward) and where your parcels go (up, forward).
export const KIT = {
  bike: { name: 'Bike', colour: '#2f8f88', shape: c => bikeShapes(c), seat: [0.42, -0.28], dog: [0, 0.42, 0.74], load: [0.95, -0.72], near: 1.0, size: 0.8 },
  scooter: { name: 'Scooter', colour: '#f07aa8', shape: c => scooterShapes(c), seat: [0.27, -0.38], dog: [0, 0.34, 0.14], load: [0.78, -0.86], near: 1.05, size: 0.85 },
  car: { name: 'Car', colour: '#e0402f', shape: c => carShapes(c, true), seat: [0.27, -0.3], dog: [0.36, 0.42, -0.36], load: [0.78, -1.22], near: 1.5, size: 1.5 },
};
const line = outlineMaterial(0.022), paintwork = new THREE.MeshLambertMaterial({ vertexColors: true });
export const rideMesh = (id, colour) => { const g = new THREE.Group(), geo = clean(KIT[id].shape(colour || KIT[id].colour)); g.add(new THREE.Mesh(geo, paintwork), new THREE.Mesh(geo, line)); return g; };

// ------------------------------------------------------------
//  Your own rides: parked wherever you left them, or underneath you.
// ------------------------------------------------------------
export class Rides {
  constructor(scene, solids, runner, state, hooks) { Object.assign(this, { scene, solids, runner, state, hooks }); this.list = {}; this.on = null; this.wait = 0; this.t = 0; this.lean = 0; this.lastYaw = 0; }

  // A new one is waiting outside the shop. "at" puts it back where it was saved.
  own(id, at2) {
    if (this.list[id]) return; const r = ROOMS.rides, x = r.door + { bike: 3.4, scooter: 6.2, car: 10 }[id];
    const q = at2 && this.fits(id, at2.x, at2.z) ? at2 : { x, z: r.z1 + (id === 'car' ? 3.8 : 1.5), yaw: Math.PI / 2 };
    const g = rideMesh(id, this.state.paint[id]); this.scene.add(g); this.list[id] = { id, x: q.x, z: q.z, yaw: q.yaw || 0, g, ready: !at2 }; this.place(this.list[id]);
  }
  repaint(id) { const q = this.list[id]; if (!q) return; this.scene.remove(q.g); q.g = rideMesh(id, this.state.paint[id]); this.scene.add(q.g); this.place(q); }
  fits(id, x, z) { const A = this.solids.area; return Number.isFinite(x) && Number.isFinite(z) && x > A.x0 && x < A.x1 && z > A.z0 && z < A.z1 && this.solids.free(x, z, S.rides[id].size) && !Object.values(ROOMS).some(r => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1); }
  place(q, y = 0, roll = 0) { q.g.position.set(q.x, y, q.z); q.g.rotation.set(0, q.yaw, roll, 'YXZ'); }

  hopOn(id) { const q = this.list[id], R = this.runner; this.on = id; R.ride = S.rides[id]; R.path = null; R.pos.x = q.x; R.pos.z = q.z; R.yaw = q.yaw; R.vel.set(0, 0, 0); R.push = 0; this.lastYaw = R.yaw; this.fromDoor = this.byDoor(); this.hooks.on(id); }
  // Are you on a doorstep? If you hop on here, doors leave you alone until you've ridden away from them.
  byDoor() { const p = this.runner.pos; return BUILDINGS.some(b => (b.kind === 'office' || b.kind === 'home') && Math.hypot(p.x - b.stand.x, p.z - b.stand.z) < 3.4) || Object.values(ROOMS).some(r => Math.hypot(p.x - r.door, p.z - r.z1 - 0.8) < 3.4); }
  hopOff() {
    const id = this.on, q = this.list[id], R = this.runner; if (!id) return; this.on = null; R.ride = null; q.ready = false; q.x = R.pos.x; q.z = R.pos.z; q.yaw = R.yaw;
    // At a front door, park it to one side, so it isn't in the way when you come out.
    if (this.byDoor()) { const e = BUILDINGS.some(b => b.faces === 'e' && Math.hypot(q.x - b.stand.x, q.z - b.stand.z) < 3.4); for (const d of [2.9, -2.9, 3.8, -3.8, 4.8, -4.8]) { const x = q.x + (e ? 0.5 : d), z = q.z + (e ? d : 0.5); if (this.fits(id, x, z) && !Object.values(ROOMS).some(r => Math.hypot(x - r.door, z - r.z1 - 0.8) < 2.4)) { q.x = x; q.z = z; q.yaw = e ? 0 : Math.PI / 2; q.ready = true; break; } } }
    this.place(q);
    // Step out to whichever side is clear, unless you're already on your way through a door.
    if (!this.atDoor()) for (const s of [1, -1]) { const d = KIT[id].near * 0.9, x = q.x + Math.cos(q.yaw) * d * s, z = q.z - Math.sin(q.yaw) * d * s; if (this.solids.free(x, z, S.player.bodyRadius)) { R.pos.x = x; R.pos.z = z; break; } }
    R.vel.set(0, 0, 0); this.hooks.off(id);
  }
  // Riding up to a shop door: the ride stays outside.
  atDoor() { const p = this.runner.pos; if (BUILDINGS.some(b => (b.kind === 'office' || b.kind === 'home') && (b.faces === 'e' ? Math.abs(p.z - b.z) < 1.4 && p.x < b.x + 1.9 && Math.sin(this.runner.yaw) < -0.45 && p.x > b.x : Math.abs(p.x - b.x) < 1.4 && p.z < b.z + 1.9 && p.z > b.z && Math.cos(this.runner.yaw) < -0.45))) return 'tower'; return Object.values(ROOMS).some(r => Math.abs(p.x - r.door) < 1.5 && p.z < r.z1 + 1.75 && p.z > r.z1 - 0.5); }

  // Bring one to you, from the map.
  call(id) {
    const q = this.list[id], p = this.runner.pos; if (!q || this.on === id) return false;
    const out = this.outdoors && this.outdoors(), room = out ? { door: out.x, z1: out.z - 4 } : Object.values(ROOMS).find(r => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1 + 0.4), cx = room ? room.door : p.x, cz = room ? room.z1 + 4 : p.z;
    for (let d = room ? 0 : 2; d < 16; d += 0.8) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + 0.8, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (this.fits(id, x, z) && this.solids.free(x, z, Math.min(1.05, S.rides[id].size + 0.55))) { q.x = x; q.z = z; q.yaw = Math.PI / 2; q.ready = true; q.drop = 1; this.place(q); return true; } }
    return false;
  }

  update(dt, calm) {
    this.t += dt; const R = this.runner, p = R.pos; this.close = null;
    for (const q of Object.values(this.list)) {
      if (this.on === q.id) continue; if (q.drop > 0) { q.drop = Math.max(0, q.drop - dt / 0.4); this.place(q, q.drop * q.drop * 3); }
      const d = Math.hypot(p.x - q.x, p.z - q.z), k = KIT[q.id]; if (d > k.near + 1) q.ready = true;
      if (!this.on && q.ready && d < k.near + 0.25 && (!this.close || d < this.close.d)) this.close = { id: q.id, d };
    }
    // Stand beside one for a moment to hop on.
    if (this.close && R.speed < 1.2) { if ((this.wait += dt) > S.rides.hopOnAfter) { this.wait = 0; this.hopOn(this.close.id); } } else this.wait = 0;
    if (this.on) {
      const q = this.list[this.on]; q.x = p.x; q.z = p.z; q.yaw = R.yaw;
      let turn = Math.atan2(Math.sin(R.yaw - this.lastYaw), Math.cos(R.yaw - this.lastYaw)) / Math.max(dt, 0.001); this.lastYaw = R.yaw;
      const max = this.on === 'car' ? 0.06 : 0.3; turn = Math.max(-max, Math.min(max, -turn * R.speed * (this.on === 'car' ? 0.0016 : 0.01))); this.lean += (turn - this.lean) * (1 - Math.exp(-dt * 9));
      this.place(q, calm ? 0 : Math.abs(Math.sin(this.t * 14)) * 0.012 * Math.min(1, R.speed / 4), this.lean);
      if (this.fromDoor && !this.byDoor()) this.fromDoor = false; const door = !this.fromDoor && this.atDoor(); if (door === 'tower' ? R.speed < 9 : door && Math.cos(R.yaw) < -0.45) this.hopOff();
    } else this.lastYaw = R.yaw;
  }
  // Put the rider and the dog in their seats.
  seat(player, dog, dt) {
    const k = KIT[this.on], R = this.runner, s = Math.sin(R.yaw), c = Math.cos(R.yaw), up = k.seat[0];
    player.root.position.set(R.pos.x + s * k.seat[1], up, R.pos.z + c * k.seat[1]); player.root.rotation.z = this.lean;
    dog.pos.set(R.pos.x + s * k.dog[2] + c * k.dog[0], k.dog[1], R.pos.z + c * k.dog[2] - s * k.dog[0]); dog.yaw = R.yaw; dog.speed = 0; dog.vel.set(0, 0, 0); dog.trail.length = 0; dog.update(dt, R, true);
  }
  save() { const o = {}; for (const q of Object.values(this.list)) o[q.id] = { x: +q.x.toFixed(2), z: +q.z.toFixed(2), yaw: +q.yaw.toFixed(2) }; return o; }
}
