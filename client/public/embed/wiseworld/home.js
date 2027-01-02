// Where your money goes: your own flat, and the market stalls.
// When you move up a floor, everything you own comes with you.
import { box, tube, ball } from './shapes.js';
import { HOME_FLOORS, SOUTH } from './places.js';
import { meshOf, moved, plantShapes } from './rooms.js';
import { popIn } from './things.js';
import { computerDesk, footballShapes } from './shops.js';
import { telescope } from './inside.js';

// Where things go in a flat: [from the left wall (or from the right, if minus), from the back wall (or from the front, if minus)].
// "pad" is where you stand to buy it. "t" means it goes on the terrace, measured from the terrace door wall.
const SPOTS = {
  rug: { at: [5.4, 4.4] }, plant: { at: [-0.8, 0.7], pad: [-1.1, 1.5] }, lamp: { at: [3.1, 0.6], pad: [3.3, 1.5] }, record: { at: [0.6, 6.2], pad: [1.4, 6.2] }, sofa: { at: [5.6, 0.8], pad: [5.6, 1.7] }, telly: { at: [-0.7, 4.6], pad: [-1.5, 4.6] },
  fish: { at: [0.6, 7.95], pad: [1.4, 7.95] }, kitchen: { at: [-1.4, -1], pad: [-2.5, -2.3] }, arcade: { at: [7.7, 0.7], pad: [7.7, 1.7] }, pc: { at: [-0.5, 7] }, football: { at: [3.1, 8.6] },
  bigbed: { at: [1.3, 1.4], pad: [3.2, 2.9] }, piano: { at: [10.5, 0.6], pad: [10.5, 1.8] }, pool: { at: [7.2, -2.6], pad: [5.2, -2.6] }, telescope: { at: [7.6, 1.4], pad: [6.6, 2.2], t: true }, hottub: { at: [3.6, 3.8], pad: [5.9, 4.4], t: true },
};
// Each thing you can buy. x, z is where its pad is; ix, iz is where it ends up.
export const PAD_PLACES = {
  rug: { area: 'flat', name: 'Rug' }, plant: { area: 'flat', name: 'Plant' }, lamp: { area: 'flat', name: 'Lamp' }, record: { area: 'flat', name: 'Record player' }, sofa: { area: 'flat', name: 'Sofa' }, telly: { area: 'flat', name: 'Telly' }, fish: { area: 'flat', name: 'Fish tank' }, kitchen: { area: 'flat', name: 'Kitchen' }, arcade: { area: 'flat', name: 'Arcade machine' },
  bigbed: { area: 'flat', name: 'Big comfy bed', needs: 'move1' }, piano: { area: 'flat', name: 'Piano', needs: 'move2' }, pool: { area: 'flat', name: 'Pool table', needs: 'move2' }, telescope: { area: 'terrace', name: 'Telescope', needs: 'move3' }, hottub: { area: 'terrace', name: 'Hot tub', needs: 'move3' },
  move1: { area: 'move', name: '1st floor flat', picture: 'key' }, move2: { area: 'move', name: '2nd floor flat', picture: 'key', needs: 'move1' }, move3: { area: 'move', name: 'Penthouse', picture: 'key', needs: 'move2' },
  carry5: { area: 'market', name: 'Strong arms: carry 5', picture: 'carry', x: 33, z: -3.7 }, carry8: { area: 'market', name: 'Super arms: carry 8', picture: 'carry', x: 33, z: -3.7, needs: 'carry5' },
  kicks1: { area: 'kicks', name: 'Speedy sneakers', picture: 'shoes', x: 19.9, z: -29.2 }, kicks2: { area: 'kicks', name: 'Turbo sneakers', picture: 'shoes', x: 19.9, z: -29.2, needs: 'kicks1' }, kicks3: { area: 'kicks', name: 'Golden sneakers', picture: 'shoes', x: 19.9, z: -29.2, needs: 'kicks2' },
  bike: { area: 'rides', name: 'Bike', x: 37.5, z: 35.6 }, scooter: { area: 'rides', name: 'Scooter', x: 42.2, z: 35.6 }, car: { area: 'rides', name: 'Car', x: 47.2, z: 36.4 },
  rucksack: { area: 'sports', name: 'Rucksack', x: 96, z: 34.9 }, football: { area: 'sports', name: 'Football for your flat', x: 99.4, z: 34.9 },
  laptop: { area: 'tech', name: 'Laptop', x: 81.5, z: 35.2, wants: 'rucksack' }, pc: { area: 'tech', name: 'PC for your flat', x: 85.2, z: 35.2 },
};
for (const [id, p] of Object.entries(PAD_PLACES)) p.picture ||= id;
// Works out where everything goes on this floor.
function layOut(floor) {
  const st = HOME_FLOORS[floor], E = st.R + st.w, put = ([a, b], t) => [t ? E + a : a < 0 ? E + a : st.R + a, b < 0 ? SOUTH + b : st.N + b];
  for (const [id, s] of Object.entries(SPOTS)) { const p = PAD_PLACES[id]; [p.ix, p.iz] = put(s.at, s.t); if (p.area === 'flat' || p.area === 'terrace') [p.x, p.z] = put(s.pad || s.at, s.t); }
}
for (const f of [1, 2, 3]) { const st = HOME_FLOORS[f], p = PAD_PLACES['move' + f]; p.x = st.R + 4.6; p.z = st.N + 4.2; }
layOut(0);

const bed = (w, c) => [box(w, 0.3, 2.3, '#8a4a28', 0, 0.2, 0), box(w - 0.1, 0.2, 2.1, '#fff6e4', 0, 0.42, 0), box(w - 0.04, 0.16, 1.4, c, 0, 0.5, 0.38), ...(w > 2 ? [-0.5, 0.5] : [0]).map(x => box(w > 2 ? 0.85 : 1, 0.16, 0.42, '#ffffff', x, 0.56, -0.76)), box(w + 0.1, 0.9, 0.12, '#6b3d22', 0, 0.45, -1.16)];
const MAKE = {
  pc: () => moved(computerDesk(), 0, 0, -Math.PI / 2), football: () => footballShapes(1.2), telescope,
  rug: () => [tube(1.5, 1.5, 0.025, 24, '#b8433a', 0, 0.02, 0), tube(1.25, 1.25, 0.028, 24, '#f2c46a', 0, 0.022, 0), tube(1.0, 1.0, 0.031, 24, '#2f8f88', 0, 0.024, 0), tube(0.45, 0.45, 0.034, 18, '#f7ead0', 0, 0.026, 0)],
  plant: plantShapes,
  lamp: () => [tube(0.22, 0.26, 0.07, 10, '#3a2a24', 0, 0.035, 0), tube(0.035, 0.035, 1.3, 6, '#3a2a24', 0, 0.7, 0), tube(0.2, 0.36, 0.42, 12, '#ffe09a', 0, 1.5, 0)],
  record: () => [box(0.7, 0.62, 1.1, '#8a4a28', 0, 0.31, 0), box(0.6, 0.14, 0.9, '#d8392f', 0, 0.7, 0), tube(0.26, 0.26, 0.03, 16, '#1c1a20', 0, 0.79, -0.08), tube(0.08, 0.08, 0.035, 10, '#ffd23f', 0, 0.795, -0.08), box(0.05, 0.05, 0.4, '#e9e4d6', 0.2, 0.83, 0.16)],
  sofa: () => [box(2.3, 0.34, 0.9, '#2f8f88', 0, 0.27, 0), box(2.3, 0.62, 0.26, '#2a7f79', 0, 0.68, -0.36), box(0.28, 0.5, 0.92, '#2a7f79', -1.06, 0.48, 0), box(0.28, 0.5, 0.92, '#2a7f79', 1.06, 0.48, 0), box(0.86, 0.14, 0.62, '#3aa59d', -0.46, 0.5, 0.08), box(0.86, 0.14, 0.62, '#3aa59d', 0.46, 0.5, 0.08), box(0.36, 0.32, 0.14, '#f2b92f', -0.68, 0.72, -0.1, -0.3), box(0.36, 0.32, 0.14, '#e8574a', 0.68, 0.72, -0.1, -0.3)],
  telly: () => [box(0.6, 0.45, 1.7, '#6b3d22', 0, 0.22, 0), box(0.5, 0.8, 1.2, '#3a3038', 0.02, 0.86, 0), box(0.04, 0.62, 0.92, '#7fd4e8', -0.25, 0.88, -0.06), box(0.05, 0.16, 0.5, '#ffd23f', -0.26, 0.76, -0.1), box(0.05, 0.1, 0.1, '#e8574a', -0.26, 1.0, 0.2), tube(0.015, 0.015, 0.5, 4, '#c9c4b8', 0, 1.45, 0.14, 0.4), tube(0.015, 0.015, 0.5, 4, '#c9c4b8', 0, 1.45, -0.14, -0.4)],
  fish: () => [box(0.6, 0.6, 1.5, '#8a4a28', 0, 0.3, 0), box(0.5, 0.62, 1.36, '#58c4dc', 0, 0.92, 0), box(0.54, 0.06, 1.42, '#2b2c33', 0, 1.25, 0), box(0.52, 0.1, 1.38, '#e8cf8a', 0, 0.66, 0), ball(0.09, '#ff8f2e', 0.25, 0.98, 0.3, 0.5, 0.8, 1.4, 7), ball(0.08, '#ffd23f', 0.25, 0.84, -0.25, 0.5, 0.8, 1.4, 7), ball(0.07, '#e0402f', 0.25, 1.06, -0.1, 0.5, 0.8, 1.4, 7), box(0.04, 0.34, 0.05, '#3f9a4a', 0.2, 0.84, 0.55), box(0.04, 0.26, 0.05, '#56b35f', 0.2, 0.8, -0.52)],
  kitchen: () => [box(2.4, 0.82, 0.7, '#f4ead2', 0, 0.41, 0), box(2.5, 0.08, 0.8, '#8a4a28', 0, 0.86, 0), box(0.62, 0.03, 0.44, '#8fa6ad', -0.7, 0.905, 0), box(0.7, 0.03, 0.56, '#2b2c33', 0.6, 0.905, 0), tube(0.12, 0.12, 0.02, 10, '#e8574a', 0.44, 0.925, 0.1), tube(0.12, 0.12, 0.02, 10, '#5a5a62', 0.76, 0.925, -0.1), tube(0.16, 0.14, 0.2, 10, '#d8392f', 0.76, 1.03, -0.1), ball(0.1, '#ef6a3a', -0.1, 0.98, 0.1, 1, 1, 1, 7), ball(0.1, '#6ab04a', 0.06, 0.98, -0.05, 1, 1, 1, 7)],
  arcade: () => [box(0.8, 1.7, 0.7, '#5a3fb0', 0, 0.85, 0), box(0.84, 0.24, 0.5, '#ffd23f', 0, 1.72, 0.06), box(0.62, 0.5, 0.05, '#16202c', 0, 1.3, 0.35), box(0.14, 0.1, 0.06, '#7dff8a', -0.14, 1.38, 0.36), box(0.1, 0.1, 0.06, '#ff5f7c', 0.14, 1.24, 0.36), box(0.78, 0.1, 0.34, '#2b2050', 0, 0.98, 0.42, 0.2), ball(0.06, '#e8574a', -0.2, 1.1, 0.46, 1, 1, 1, 7), ball(0.04, '#ffd23f', 0.12, 1.05, 0.46, 1, 1, 1, 6), ball(0.04, '#7dff8a', 0.24, 1.05, 0.46, 1, 1, 1, 6)],
  bigbed: () => [...bed(2.2, '#8b4fe0'), box(2.3, 0.5, 0.14, '#d8b25a', 0, 1.0, -1.17)],
  piano: () => [box(1.6, 1.2, 0.5, '#2a1c18', 0, 0.6, 0), box(1.5, 0.08, 0.36, '#ffffff', 0, 0.78, 0.36), ...[...Array(9)].map((_, i) => box(0.07, 0.05, 0.2, '#1c1018', -0.62 + i * 0.155, 0.84, 0.3)), box(1.66, 0.08, 0.56, '#4a322a', 0, 1.22, 0), box(0.5, 0.36, 0.03, '#fff6e0', 0, 1.0, 0.27, -0.2), tube(0.05, 0.07, 0.24, 7, '#d8b25a', 0.6, 1.36, 0)],
  pool: () => [box(2.6, 0.2, 1.5, '#8a4a28', 0, 0.72, 0), box(2.34, 0.05, 1.24, '#2f9a5a', 0, 0.82, 0), ...[-1.1, 1.1].flatMap(a => [-0.55, 0.55].map(b => box(0.18, 0.64, 0.18, '#6b3d22', a, 0.32, b))), ...[['#ffffff', -0.7, 0], ['#e8433a', 0.4, 0], ['#ffd23f', 0.55, 0.12], ['#3f86e0', 0.55, -0.12], ['#8b4fe0', 0.7, 0], ['#1c1018', 0.7, 0.22]].map(([c, x, z]) => ball(0.07, c, x, 0.9, z, 1, 1, 1, 8)), tube(0.02, 0.03, 1.6, 5, '#e8c27a', -0.2, 0.88, 0.4, 0, 0.2, Math.PI / 2)],
  hottub: () => [tube(1.5, 1.45, 0.85, 20, '#9a6a3a', 0, 0.42, 0), tube(1.56, 1.56, 0.12, 20, '#c98f5a', 0, 0.86, 0), tube(1.25, 1.25, 0.06, 20, '#6fd4ea', 0, 0.91, 0), ...[...Array(9)].map((_, i) => ball(0.13, '#eafaff', Math.cos(i * 2.4) * (0.3 + i * 0.09), 0.95, Math.sin(i * 2.4) * (0.3 + i * 0.09), 1, 0.6, 1, 7)), ball(0.17, '#ffd23f', 0.5, 1.02, -0.4, 1.2, 0.9, 1, 8), ball(0.1, '#ffd23f', 0.66, 1.18, -0.4, 1, 1, 1, 7), box(0.6, 0.3, 0.5, '#8a5a34', 1.75, 0.15, 0)],
};
const SOLID = { plant: [0.35, 0.35], lamp: [0.27, 0.27], record: [0.38, 0.58], sofa: [1.2, 0.48], telly: [0.36, 0.88], fish: [0.36, 0.78], kitchen: [1.25, 0.42], arcade: [0.45, 0.42], pc: [0.36, 0.68], bigbed: [1.15, 1.2], piano: [0.85, 0.5], pool: [1.35, 0.8], telescope: [0.3, 0.3], hottub: [1.5, 1.5] };

export class Home {
  constructor(scene, solids) { Object.assign(this, { scene, solids }); this.moving = []; this.things = new Map(); this.have = []; this.floor = 0; this.start(); }
  // You begin with a bed, a box for a table, and plans.
  start() {
    const st = HOME_FLOORS[this.floor], x = st.R + 1, z = st.N + 1.5; this.keep('bed', meshOf(this.scene, bed(1.5, '#3f7fd0'), x, z), [x - 0.85, z - 1.4, x + 0.8, z + 1.2], [x, z, 2.6]);
    this.keep('crate', meshOf(this.scene, moved([box(0.62, 0.5, 0.62, '#c98d4e', 0, 0.25, 0), box(0.12, 0.52, 0.64, '#e6c088', 0, 0.255, 0)], 0, 0, 0.3), x + 2.4, z + 5.2), [x + 2.1, z + 4.9, x + 2.7, z + 5.5], [x + 2.4, z + 5.2, 1]);
  }
  keep(id, m, r, blob) { this.things.set(id, { m, blob, s: r ? this.solids.rect(...r) : null }); }
  drop(id) { const q = this.things.get(id); if (!q) return; this.scene.remove(q.m); q.m.geometry.dispose(); if (q.s) this.solids.remove(q.s); this.things.delete(id); }
  buy(id, atOnce) {
    if (!MAKE[id]) return; if (!this.have.includes(id)) this.have.push(id); if (id === 'bigbed') this.drop('bed'); this.drop(id);
    const p = PAD_PLACES[id], m = meshOf(this.scene, MAKE[id](), p.ix, p.iz), s = SOLID[id]; if (!atOnce) { m.position.y = 3; this.moving.push({ m, t: 0 }); }
    this.keep(id, m, s && [p.ix - s[0], p.iz - s[1], p.ix + s[0], p.iz + s[1]], s && [p.ix, p.iz, Math.max(...s) * 2.1]);
  }
  // Up you go: everything is carried to the new flat.
  settle(floor) { this.floor = floor; layOut(floor); for (const id of [...this.things.keys()]) this.drop(id); this.start(); for (const id of this.have) this.buy(id, true); }
  update(dt) { for (const q of this.moving) { q.t = Math.min(1, q.t + dt / 0.6); q.m.position.y = Math.max(0, 1 - popIn(q.t)) * 2.6; } this.moving = this.moving.filter(q => q.t < 1); }
  shadows(o) { for (const q of this.things.values()) if (q.blob) o.push(q.blob); }
}
