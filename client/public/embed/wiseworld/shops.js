// The bank, the library, the electronics store and the sports store.
// Each one has somebody behind the counter and a few things to look at.
import { box, tube, ball } from './shapes.js';
import { ROOMS, inside } from './places.js';
import { buildRoom, fadeSign, meshOf, moved, plantShapes } from './rooms.js';
import { pick } from './crowd.js';

// A desk with a computer on it, facing south. Used in the library, the electronics store and your flat.
export const computerDesk = (c = '#9a5a2e') => [box(1.3, 0.08, 0.66, c, 0, 0.74, 0), box(0.1, 0.72, 0.6, '#6b3d22', -0.56, 0.36, 0), box(0.1, 0.72, 0.6, '#6b3d22', 0.56, 0.36, 0), box(0.62, 0.48, 0.34, '#e4dcc8', -0.1, 1.06, -0.1), box(0.5, 0.36, 0.03, '#173a4a', -0.1, 1.07, 0.08), box(0.3, 0.05, 0.02, '#8ff0c0', -0.16, 1.15, 0.1), box(0.38, 0.05, 0.02, '#8ff0c0', -0.12, 1.05, 0.1), box(0.2, 0.05, 0.02, '#ffd23f', -0.2, 0.96, 0.1), box(0.5, 0.05, 0.18, '#cfc7b2', -0.1, 0.8, 0.24), box(0.22, 0.46, 0.42, '#d8d0bc', 0.42, 1.0, -0.06), box(0.12, 0.03, 0.02, '#3a3a44', 0.42, 1.14, 0.16)];
const laptop = () => [box(0.6, 0.04, 0.42, '#c9ced6', 0, 0.02, 0), box(0.5, 0.01, 0.22, '#3a3a44', 0, 0.045, -0.04), box(0.6, 0.42, 0.03, '#c9ced6', 0, 0.23, -0.24, -0.25), box(0.52, 0.34, 0.02, '#2f6fc9', 0, 0.235, -0.215, -0.25), box(0.2, 0.05, 0.02, '#ffffff', -0.08, 0.28, -0.2, -0.25)];
const plinth = (w, c, top) => [box(w, 0.72, 0.8, c, 0, 0.36, 0), box(w + 0.1, 0.07, 0.9, top, 0, 0.74, 0)];
const pack = c => [box(0.62, 0.72, 0.34, c, 0, 0.36, 0), box(0.5, 0.32, 0.12, '#ffc62e', 0, 0.24, 0.21), box(0.66, 0.18, 0.38, '#1f4a8a', 0, 0.7, 0), box(0.18, 0.1, 0.06, '#1f4a8a', 0, 0.82, 0)];
const counter = (c, top) => [box(0.9, 0.84, 1.8, c, 0, 0.42, 0), box(1.02, 0.08, 1.94, top, 0, 0.88, 0), box(0.4, 0.22, 0.44, '#f0cf55', 0, 1.03, -0.3)];
function shelf(len, seed) {                       // books
  const p = [box(len, 2.1, 0.3, '#7d4a28', 0, 1.05, -0.06)], c = ['#c8402f', '#2f6fc9', '#e8b23a', '#3f9a5a', '#8b4fe0', '#f4ead2', '#d9743c'], n = Math.round(len / 0.17);
  for (let row = 0; row < 3; row++) { p.push(box(len - 0.1, 0.05, 0.36, '#a5683a', 0, 0.3 + row * 0.6, 0)); for (let i = 0; i < n; i++) { const h = 0.34 + ((i * 7 + row * 5 + seed) % 5) * 0.035; if ((i * 3 + row + seed) % 11) p.push(box(0.13, h, 0.22, c[(i * 5 + row * 3 + seed) % 7], -len / 2 + 0.12 + i * (len - 0.2) / n, 0.33 + row * 0.6 + h / 2, 0.05)); } } return p;
}

const SHOPS = {
  bank: {
    who: 'penny', look: { helmet: '#2f5a8a', stripe: '#ffd23f', top: '#2f3f66', legs: '#2a3350', scarf: '#ffd23f' }, at: [0, -35.2, 0], x: 28.7, solid: [26, 31.6, -34.5, -33.5], range: 7,
    says: ['Good morning! Paying in?', 'Your money\'s safe with us.', 'Stand on the mat and I\'ll count it.', 'Over £200? That\'s what the bank\'s for.'],
    style: { wall: ['#e3dcca', '#d9d1bc'], dado: '#4a5a78', rail: '#d8b25a', low: '#cfc7b2', cap: '#f4eee0', floor: ['#d8d0bc', '#b9b4a8'], tile: 1.6, sign: '#1f3a5e', signInk: '#ffe9b0', awning: ['#2f5a8a', '#fff6e4'] }, sign: 'BANK', size: 54,
    fill() {
      const p = [...moved([box(5.6, 0.95, 0.9, '#8a5a3a', 0, 0.475, 0), box(5.8, 0.08, 1.04, '#f4eee0', 0, 0.98, 0), box(5.6, 0.1, 0.08, '#d8b25a', 0, 1.9, 0)], 28.8, -34)];
      for (let i = 0; i < 5; i++) p.push(box(0.08, 0.9, 0.08, '#d8b25a', 26 + i * 1.4, 1.45, -34)); p.push(box(0.5, 0.06, 0.4, '#7fd08a', 29.6, 1.05, -33.85), box(0.5, 0.06, 0.4, '#8fe09a', 29.62, 1.11, -33.87), tube(0.12, 0.12, 0.16, 10, '#ffd23f', 27.4, 1.1, -33.8), tube(0.12, 0.12, 0.26, 10, '#f0b83a', 27.66, 1.15, -33.85));
      // The vault
      p.push(...moved([tube(0.95, 0.95, 0.2, 20, '#8a919c', 0, 1.15, 0.1, Math.PI / 2), tube(0.78, 0.78, 0.24, 20, '#b4bac4', 0, 1.15, 0.12, Math.PI / 2), tube(0.24, 0.24, 0.3, 12, '#d8b25a', 0, 1.15, 0.16, Math.PI / 2), box(0.9, 0.09, 0.08, '#d8b25a', 0, 1.15, 0.32), box(0.09, 0.9, 0.08, '#d8b25a', 0, 1.15, 0.32)], 30.4, -37.8), ...moved(plantShapes(), 31.4, -27.7), ...moved(plantShapes(), 26, -27.7)); return p;
    },
  },
  library: {
    who: 'wren', look: { helmet: '#7a4fc0', stripe: '#f4ead2', top: '#5f8f4a', legs: '#4a3a30', scarf: '#f2c46a' }, at: [-37.8, 37.2, 1.3], counter: [-36.9, 37.2], range: 8,
    says: ['Shh! Only joking.', 'Computers are at the back.', 'A few pounds gets you a computer.', 'Lovely day for a good book.'],
    style: { wall: ['#d8b98a', '#cfae7c'], dado: '#5a3f2a', rail: '#8a5a3a', low: '#b98a5a', cap: '#f4ead2', floor: ['#a8683a', '#9c5f34'], tile: 1.5, planks: true, sign: '#5a3f2a', signInk: '#ffe9b0', awning: ['#3a6a4a', '#fff6e4'] }, sign: 'LIBRARY', size: 42,
    fill(solids) {
      const p = [...counter('#5a3f2a', '#a5683a')]; p.splice(0, p.length, ...moved(p, -36.9, 37.2)); p.push(...moved([box(0.3, 0.08, 0.4, '#c8402f', 0, 0.96, 0.5), box(0.28, 0.08, 0.38, '#2f6fc9', 0.02, 1.04, 0.5)], -36.9, 37.2));
      p.push(...moved(shelf(3.4, 2), -38.2, 33, Math.PI / 2)); solids.rect(-38.5, 31.2, -37.9, 34.8);
      for (const x of DESKS) { p.push(...moved(computerDesk('#a5683a'), x, 30.75)); solids.rect(x - 0.68, 30.3, x + 0.68, 31.05); }
      for (const [x, z, n] of [[-30.6, 35.2, 4], [-30.6, 38.2, 9]]) { p.push(...moved(shelf(3, n), x, z)); solids.rect(x - 1.55, z - 0.25, x + 1.55, z + 0.2); }
      p.push(...moved([tube(0.9, 0.9, 0.03, 20, '#c8402f', 0, 0.02, 0), ball(0.4, '#3f86e0', -0.2, 0.26, 0.1, 1.1, 0.7, 1.1, 9)], -33.6, 34.6)); return p;
    },
  },
  tech: {
    who: 'ada', look: { helmet: '#2bb0c0', stripe: '#1f2a3a', top: '#2bb0c0', legs: '#1f2a3a', scarf: '#ffd23f', extra: 'headphones' }, at: [76.75, 37, 1.3], counter: [77.7, 37], range: 9, sold: { laptop: 'Pop it in your rucksack!', pc: 'We\'ll set it up in your flat!' },
    says: ['Beep boop! Welcome.', 'Laptops go anywhere. PCs stay home.', 'Everything\'s charged up.', 'Online bills are cheaper, you know.'],
    style: { wall: ['#24425e', '#294b6a'], dado: '#16283c', rail: '#2bd0c0', low: '#24425e', cap: '#d8e6ea', floor: ['#dfe6ea', '#c9d4da'], tile: 1.8, sign: '#12263a', signInk: '#6ff0e0', awning: ['#2bb0c0', '#fff6e4'] }, sign: 'ELECTRONICS', size: 32,
    fill(solids) {
      const p = [...moved(counter('#16283c', '#2bd0c0'), 77.7, 37), ...moved(plinth(1.2, '#f4f7f8', '#2bd0c0'), 81.5, 33.2), ...moved(laptop(), 81.5, 33.2, 0, 0.78), ...moved(computerDesk('#e4eaee'), 85.2, 33.2)]; solids.rect(80.85, 32.75, 82.15, 33.65); solids.rect(84.5, 32.85, 85.9, 33.55);
      for (let i = 0; i < 6; i++) p.push(...moved([box(1.3, 0.84, 0.1, '#1b2430', 0, 0, 0), box(1.16, 0.7, 0.04, ['#5ad0f0', '#ffb04a', '#8f7af0', '#6fe08a', '#ff7a9a', '#ffe066'][i], 0, 0, 0.06), ball(0.16, '#ffffff', i % 2 ? 0.25 : -0.25, 0.08, 0.07, 1, 1, 0.2, 7), box(0.8, 0.12, 0.03, '#ffffff', 0, -0.2, 0.07)], 77.4 + i * 1.85, 30.28, 0, 1.5));
      for (const [x, z] of [[87.3, 36], [87.3, 38.4]]) { p.push(...moved([box(0.8, 1.1, 1.5, '#16283c', 0, 0.55, 0), box(0.06, 0.36, 0.5, '#e8433a', -0.42, 0.8, -0.36), box(0.06, 0.36, 0.5, '#ffd23f', -0.42, 0.8, 0.36), tube(0.26, 0.26, 0.3, 12, '#3a3a44', 0, 1.25, -0.36), tube(0.26, 0.26, 0.3, 12, '#d8d4cc', 0, 1.25, 0.36)], x, z)); solids.rect(x - 0.45, z - 0.78, x + 0.45, z + 0.78); }
      p.push(...moved(plantShapes(), 87.3, 40.3)); return p;
    },
  },
  sports: {
    who: 'bolt', look: { helmet: '#ff7a2e', stripe: '#ffffff', top: '#ffffff', legs: '#ff7a2e', scarf: '#2f6fc9' }, at: [91.75, 37, 1.3], counter: [92.7, 37], range: 9, sold: { rucksack: 'Suits you! Two straps, mind.', football: 'Goal! It\'s waiting at your flat.' },
    says: ['Ready, steady, shop!', 'Got a rucksack yet?', 'Stretch before you browse!', 'You look quick on your feet.'],
    style: { wall: ['#e8f0e4', '#dbe8d4'], dado: '#2f8f4a', rail: '#ff7a2e', low: '#3fa35a', cap: '#ffffff', floor: ['#5fae5a', '#56a351'], tile: 2.4, sign: '#1f5f34', signInk: '#ffffff', awning: ['#ff7a2e', '#ffffff'] }, sign: 'SPORTS', size: 50,
    fill(solids) {
      const p = [...moved(counter('#2f8f4a', '#ff7a2e'), 92.7, 37), ...moved(plinth(1.3, '#f4f7f0', '#ff7a2e'), 96, 32.9), ...moved(pack('#2f6fc9'), 96, 32.9, 0, 0.78), ...moved(plinth(1.3, '#f4f7f0', '#ff7a2e'), 99.4, 32.9), ...moved(footballShapes(1.5), 99.4, 32.9, 0, 0.76)]; for (const x of [96, 99.4]) solids.rect(x - 0.7, 32.45, x + 0.7, 33.35);
      for (let i = 0; i < 5; i++) { const x = 92.2 + i * 2.1; if (i % 2) p.push(...moved(pack(['#e8433a', '#3fa35a'][(i / 2) | 0]), x, 30.35, 0, 1.2)); else p.push(tube(0.05, 0.05, 1.2, 6, '#9a5a2e', x, 1.15, 30.3, 0, 0, 0.3), at2(x + 0.2, 1.85, 30.3, '#ffd23f'), ball(0.2, '#ff7a2e', x - 0.5, 1.4, 30.35, 1, 1, 1, 9)); }
      // A rail of football shirts and a basket of balls
      p.push(...moved([tube(0.04, 0.04, 2.4, 6, '#8a919c', 0, 1.45, 0, Math.PI / 2), tube(0.05, 0.05, 1.45, 6, '#8a919c', 0, 0.72, -1.1), tube(0.05, 0.05, 1.45, 6, '#8a919c', 0, 0.72, 1.1), ...[...Array(7)].map((_, i) => box(0.6, 0.72, 0.12, ['#e8433a', '#2f6fc9', '#ffd23f', '#3fa35a'][i % 4], 0, 1.05, -0.9 + i * 0.3))], 101.1, 36)); solids.rect(100.75, 34.8, 101.45, 37.2);
      p.push(...moved([tube(0.5, 0.42, 0.6, 12, '#2f6fc9', 0, 0.3, 0), ball(0.24, '#ff7a2e', -0.18, 0.66, 0.1, 1, 1, 1, 9), ball(0.24, '#ffffff', 0.2, 0.66, -0.06, 1, 1, 1, 9), ball(0.22, '#ffd23f', 0.02, 0.7, 0.24, 1, 1, 1, 9)], 101, 39.6)); solids.circle(101, 39.6, 0.5); return p;
    },
  },
};
const at2 = (x, y, z, c) => tube(0.24, 0.24, 0.06, 12, c, x, y, z, Math.PI / 2);
export const footballShapes = (s = 1) => { const p = [ball(0.2 * s, '#ffffff', 0, 0.2 * s, 0, 1, 1, 1, 12)]; for (const [a, b] of [[0, 1.4], [0.9, 0.5], [2.4, 0.3], [-0.9, 0.3], [4, 0.6], [1.6, -0.5]]) p.push(ball(0.07 * s, '#23222a', Math.sin(a) * Math.cos(b) * 0.155 * s, 0.2 * s + Math.sin(b) * 0.155 * s, Math.cos(a) * Math.cos(b) * 0.155 * s, 1, 1, 1, 6)); return p; };
export const DESKS = [-34.4, -32, -29.6];                // the library computers

export class Shop {
  constructor(id, scene, solids, crowd) {
    const D = SHOPS[id], R = ROOMS[id]; this.id = id; this.def = D; this.room = R; this.crowd = crowd; this.next = 0;
    this.sign = buildRoom(scene, solids, R, D.style, { sign: D.sign, signSize: D.size }); meshOf(scene, D.fill(solids));
    if (D.counter) solids.rect(D.counter[0] - 0.5, D.counter[1] - 0.95, D.counter[0] + 0.5, D.counter[1] + 0.95); if (D.solid) solids.rect(D.solid[0], D.solid[2], D.solid[1], D.solid[3]);
    const x = D.x ?? D.at[0], z = D.at[1]; this.staff = crowd.add(D.look, x, z, { id: D.who, staff: true, yaw: D.at[2] }); solids.circle(x, z, 0.3);
  }
  sold(what) { this.crowd.speak(this.staff, this.def.sold[what], 3.5); this.crowd.wave(this.staff, 2.5); this.next = 12; }
  update(dt, p) {
    const q = this.staff, near = Math.hypot(p.x - q.x, p.z - q.z) < this.def.range; this.crowd.face(q, near ? Math.atan2(p.x - q.x, p.z - q.z) : this.def.at[2], dt);
    if ((this.next -= dt) <= 0 && inside(p, this.room)) { this.crowd.speak(q, pick(this.def.says), 3.2); this.crowd.wave(q, 1.5); this.next = 16 + Math.random() * 12; }
    fadeSign(this.sign, p, dt);
  }
}
