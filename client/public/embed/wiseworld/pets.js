// The pet store, and the cat who follows you. (The dog is in people.js.) One dog and one cat can walk with you at a time.
import { SETTINGS as S } from './settings.js';
import { box, tube, ball, pill, paint, at } from './shapes.js';
import { ROOMS } from './places.js';
import { moved, plantShapes } from './rooms.js';
import * as THREE from './lib/three.min.js';
import { Dog, makeRig } from './people.js';

// Add more here: a name, fur, darker bits and lighter bits. ears: 'up' stand, otherwise they flop.
export const DOGS = {
  gold: { name: 'Golden dog', g: '#f3b958', d: '#cf7d2c', c: '#fff0d2' }, spotty: { name: 'Spotty dog', g: '#f6f1e6', d: '#3a3430', c: '#ffffff', spots: true },
  black: { name: 'Black dog', g: '#4a4650', d: '#2e2b34', c: '#8a7f86', ears: 'up' }, red: { name: 'Red dog', g: '#c2622e', d: '#8f3f1c', c: '#ffe2c0' },
};
export const CATS = {
  ginger: { name: 'Ginger cat', g: '#f0923c', d: '#c8641f', c: '#fff0da' }, black: { name: 'Black cat', g: '#3c3944', d: '#26242c', c: '#5c5866' },
  grey: { name: 'Grey cat', g: '#9aa2b0', d: '#6f7786', c: '#eef1f6' }, white: { name: 'White cat', g: '#faf6ee', d: '#e0b48a', c: '#ffffff' },
};
const ID = /^(dog|cat):(\w+)$/;
export const known = id => { const m = ID.exec(id); return !!m && (m[1] === 'dog' ? DOGS : CATS)[m[2]] !== undefined; };
// What's been saved, made safe. Games from before the pet store keep the golden dog they already had.
export function loadPets(saved, fresh) {
  if (!saved || !Array.isArray(saved.own)) return fresh ? { own: [], dog: '', cat: '' } : { own: ['dog:gold'], dog: 'gold', cat: '' };
  const own = [...new Set(saved.own.filter(known))], pick = k => (own.includes(`${k}:${saved[k]}`) ? saved[k] : ''); return { own, dog: pick('dog'), cat: pick('cat') };
}

export class Cat extends Dog {
  get D() { return S.cat; }
  wear({ g, d, c }) {
    const up = (x, tone, s) => at(paint(new THREE.ConeGeometry(s, s * 2.2, 4), tone), x, 0.87, 0.33), legs = [['fl', 0.075, 0.17], ['fr', -0.075, 0.17], ['bl', 0.075, -0.19], ['br', -0.075, -0.19]];
    const parts = [['body', pill(0.125, 0.38, g, 0, 0.4, 0, Math.PI / 2)], ['body', ball(0.1, c, 0, 0.37, 0.2, 0.9, 1, 0.7, 8)], ['body', box(0.2, 0.05, 0.05, d, 0, 0.52, 0)], ['body', box(0.2, 0.05, 0.05, d, 0, 0.52, -0.13)],
      ['head', ball(0.19, g, 0, 0.66, 0.34, 1.08, 0.92, 0.95, 12)], ['head', ball(0.075, c, 0, 0.6, 0.49, 1.25, 0.8, 0.8, 8)], ['head', ball(0.022, '#ff8fa0', 0, 0.63, 0.555, 1, 0.8, 1, 5)], ['head', ball(0.036, '#b8f06a', 0.08, 0.71, 0.5, 1, 1.15, 0.7, 7)], ['head', ball(0.036, '#b8f06a', -0.08, 0.71, 0.5, 1, 1.15, 0.7, 7)], ['head', box(0.014, 0.05, 0.02, '#15131a', 0.08, 0.71, 0.53)], ['head', box(0.014, 0.05, 0.02, '#15131a', -0.08, 0.71, 0.53)],
      ['earL', up(0.115, g, 0.075)], ['earR', up(-0.115, g, 0.075)], ['tail', pill(0.034, 0.34, g, 0, 0.66, -0.35, 0)], ['tail', ball(0.046, d, 0, 0.88, -0.35, 1, 1.2, 1, 6)], ['body', at(paint(new THREE.TorusGeometry(0.115, 0.022, 6, 12), '#3f86e0'), 0, 0.53, 0.24, 0.9)]];
    for (const [n, x, z] of legs) parts.push([n, pill(0.04, 0.2, g, x, 0.18, z)], [n, ball(0.05, c, x, 0.05, z + 0.01, 1, 0.8, 1.15, 6)]);
    this.become(makeRig([['root', null, 0, 0, 0], ['body', 'root', 0, 0.4, 0], ['head', 'body', 0, 0.55, 0.26], ['earL', 'head', 0.1, 0.8, 0.33], ['earR', 'head', -0.1, 0.8, 0.33], ['tail', 'body', 0, 0.48, -0.33], ...legs.map(([n, x, z]) => [n, 'body', x, 0.34, z])], parts), S.cat.size);
  }
  update(dt, runner, aboard) { super.update(dt, runner, aboard); const B = this.B; B.earL.rotation.z = B.earR.rotation.z = 0; B.tail.rotation.set(-0.5 * this.run - 0.25 * this.sit, 0, Math.sin(this.t * 1.7) * 0.28); }
}

// ---------- the shop ----------
const R = ROOMS.pets, kennel = (x, z, c) => moved([box(1.5, 0.9, 1.2, c, 0, 0.45, 0), box(1.8, 0.1, 0.9, '#8a3f2a', 0, 1.15, 0.38, 0.62), box(1.8, 0.1, 0.9, '#9a4a32', 0, 1.15, -0.38, -0.62), box(0.6, 0.62, 0.06, '#3a2418', 0, 0.35, 0.6)], x, z);
const animal = (p, x, z, turn) => moved([pill(0.155, 0.36, p.g, 0, 0.3, 0, Math.PI / 2), ball(0.2, p.g, 0, 0.55, 0.32, 1, 0.96, 1, 10), ball(0.1, p.c, 0, 0.49, 0.48, 1.05, 0.8, 1, 8), ball(0.045, '#1a1418', 0, 0.52, 0.57, 1, 1, 1, 6), ball(0.03, '#1a1418', 0.085, 0.6, 0.49, 1, 1, 1, 5), ball(0.03, '#1a1418', -0.085, 0.6, 0.49, 1, 1, 1, 5), box(0.07, 0.2, 0.1, p.d, 0.19, 0.57, 0.3), box(0.07, 0.2, 0.1, p.d, -0.19, 0.57, 0.3), ...[[0.09, 0.16], [-0.09, 0.16], [0.09, -0.18], [-0.09, -0.18]].map(([a, b]) => tube(0.05, 0.05, 0.28, 6, p.g, a, 0.14, b)), tube(0.03, 0.04, 0.28, 5, p.g, 0, 0.48, -0.32, -0.5)], x, z, turn);
const kitty = (p, x, y, z, turn) => moved([ball(0.17, p.g, 0, 0.2, 0, 0.95, 1.2, 1.1, 9), ball(0.14, p.g, 0, 0.48, 0.1, 1.05, 0.95, 1, 9), at(paint(new THREE.ConeGeometry(0.055, 0.12, 4), p.d), 0.08, 0.63, 0.1), at(paint(new THREE.ConeGeometry(0.055, 0.12, 4), p.d), -0.08, 0.63, 0.1), ball(0.025, '#b8f06a', 0.055, 0.5, 0.22, 1, 1, 1, 5), ball(0.025, '#b8f06a', -0.055, 0.5, 0.22, 1, 1, 1, 5), tube(0.025, 0.03, 0.34, 5, p.d, 0.14, 0.2, -0.14, 0.4)].map(g => g.translate(0, y, 0)), x, z, turn);
export const COUNTER = { x: R.x1 - 2.6, z: R.z1 - 3.4 };
export const PETSHOP = { who: 'fern', look: { helmet: '#4fae7a', stripe: '#fff6e4', pattern: 'half', top: '#4fae7a', legs: '#3c5a8a', scarf: '#ffd23f', topStyle: 'vest' }, at: [COUNTER.x, COUNTER.z - 0.9, 0], range: 8, says: ['Cats see ever so well in the dark.', 'Wolves don\'t like a barking dog, you know.', 'Everyone here needs a good home.', 'Mind the little one by your feet!'], sign: 'PET STORE', size: 36,
  style: { wall: ['#ffe2b8', '#ffd9a6'], dado: '#4fae7a', rail: '#fff6e4', low: '#4fae7a', cap: '#3d8f63', floor: ['#f4ead2', '#e6d6b4'], tile: 1.5, sign: '#3d8f63', signInk: '#fff6e4', awning: ['#4fae7a', '#fff6e4'] },
  fill(solids) {
    const p = [...moved([box(2, 0.95, 0.7, '#a5683a', 0, 0.47, 0), box(2.1, 0.08, 0.8, '#fff6e4', 0, 0.98, 0), box(0.4, 0.3, 0.3, '#3f86e0', 0.55, 1.16, 0), tube(0.14, 0.14, 0.26, 10, '#ffd23f', -0.5, 1.14, 0)], COUNTER.x, COUNTER.z)]; solids.rect(COUNTER.x - 1.05, COUNTER.z - 0.4, COUNTER.x + 1.05, COUNTER.z + 0.4);
    // The dogs' corner, behind a little fence
    const x0 = R.x0 + 0.5, x1 = R.x0 + 5.3, z0 = R.z0 + 0.5, z1 = R.z0 + 3.6; p.push(box(x1 - x0, 0.03, z1 - z0, '#8ecf6a', (x0 + x1) / 2, 0.02, (z0 + z1) / 2), ...kennel(x0 + 1, z0 + 0.8, '#e8574a'), ...kennel(x0 + 3.2, z0 + 0.8, '#3f86e0'), ...animal(DOGS.spotty, x0 + 0.9, z1 - 0.8, 0.3), ...animal(DOGS.red, x0 + 2.3, z1 - 0.9, -0.4), ...animal(DOGS.black, x0 + 3.7, z1 - 0.8, 0.2), ball(0.13, '#ffd23f', x0 + 1.6, 0.13, z1 - 0.5, 1, 1, 1, 8));
    for (let x = x0; x <= x1 + 0.01; x += 0.4) p.push(box(0.07, 0.6, 0.07, '#fff6e4', x, 0.3, z1)); p.push(box(x1 - x0, 0.07, 0.05, '#fff6e4', (x0 + x1) / 2, 0.5, z1), box(x1 - x0, 0.07, 0.05, '#fff6e4', (x0 + x1) / 2, 0.22, z1), box(0.05, 0.07, z1 - z0, '#fff6e4', x1, 0.5, (z0 + z1) / 2), box(0.05, 0.07, z1 - z0, '#fff6e4', x1, 0.22, (z0 + z1) / 2)); solids.rect(R.x0, R.z0, x1 + 0.08, z1 + 0.08);
    // The cat tree
    const c = R.x1 - 2.6, d = R.z0 + 1.3; p.push(box(3.2, 0.12, 1.5, '#c98d4e', c, 0.06, d), tube(0.13, 0.13, 1.9, 8, '#e6d6b4', c - 1, 1, d), tube(0.13, 0.13, 1.2, 8, '#e6d6b4', c + 0.2, 0.65, d), tube(0.13, 0.13, 0.7, 8, '#e6d6b4', c + 1.2, 0.4, d), box(0.95, 0.1, 0.9, '#ff8fb0', c - 1, 1.95, d), box(0.95, 0.1, 0.9, '#8fd0ff', c + 0.2, 1.28, d), box(0.9, 0.1, 0.9, '#ffd23f', c + 1.2, 0.78, d), ...kitty(CATS.ginger, c - 1, 2, d, 0.3), ...kitty(CATS.grey, c + 0.2, 1.33, d, -0.2), ...kitty(CATS.white, c + 1.2, 0.83, d, 0.1)); solids.rect(c - 1.7, R.z0, c + 1.7, d + 0.8);
    // Fish tanks, sacks of food and a plant
    const t = R.x0 + 0.75, u = R.z1 - 4.2; p.push(box(0.9, 0.8, 2.6, '#8a5a34', t, 0.4, u), box(0.8, 0.8, 2.5, '#8fdcf0', t, 1.2, u), box(0.84, 0.07, 2.54, '#2b2c33', t, 1.63, u), ...[0, 1, 2, 3].map(i => ball(0.08, ['#ff8a2a', '#ffd23f', '#ff5f7c', '#fff'][i], t + 0.38, 1 + (i % 2) * 0.35, u - 0.9 + i * 0.6, 0.6, 0.8, 1.4, 6))); solids.rect(R.x0, u - 1.35, t + 0.5, u + 1.35);
    for (const [i, c2] of ['#e8433a', '#3f86e0', '#f2b92f'].entries()) p.push(box(0.6, 0.8, 0.4, c2, R.x1 - 0.7, 0.4, R.z0 + 3.6 + i * 0.55), box(0.34, 0.3, 0.42, '#fff6e4', R.x1 - 0.72, 0.45, R.z0 + 3.6 + i * 0.55)); solids.rect(R.x1 - 1.1, R.z0 + 3.3, R.x1, R.z0 + 5); p.push(...moved(plantShapes(), R.x0 + 0.8, R.z1 - 0.9)); return p;
  } };
// Near the counter, the dogs or the cats
export const byPets = p => p.x > R.x0 && p.x < R.x1 && p.z > R.z0 && p.z < R.z1 && (Math.hypot(p.x - COUNTER.x, p.z - COUNTER.z - 1) < 1.8 || p.z < R.z0 + 5.2);

const $ = id => document.getElementById(id);
export class Pets {
  constructor(state, hooks) { Object.assign(this, { state, hooks }); this.panel = $('pets'); $('petsdone').addEventListener('click', () => this.show(false)); this.panel.addEventListener('click', e => { if (e.target === this.panel) this.show(false); }); }
  show(on) { this.panel.hidden = !on; if (on) { this.hooks.opened(); this.fill(); } }
  get count() { const P = this.state.pets; return (P.dog ? 1 : 0) + (P.cat ? 1 : 0); }
  tap(kind, id) {
    const P = this.state.pets, key = `${kind}:${id}`; if (P.own.includes(key)) { P[kind] = P[kind] === id ? '' : id; this.hooks.changed(); this.fill(); return; }
    if (!this.hooks.pay(S.pets[kind])) return; P.own.push(key); P[kind] = id; this.hooks.changed(); this.show(false); this.hooks.bought(kind, (kind === 'dog' ? DOGS : CATS)[id].name);
  }
  fill() {
    const P = this.state.pets, list = $('petlist'), have = this.state.money + this.state.bank; list.replaceChildren();
    for (const [kind, all, why] of [['dog', DOGS, 'Scares wolves away for a while'], ['cat', CATS, 'Helps you see in the dark']]) for (const [id, q] of Object.entries(all)) {
      const own = P.own.includes(`${kind}:${id}`), on = P[kind] === id, b = document.createElement('button'), i = document.createElement('i'), n = document.createElement('span'), m = document.createElement('small'), c = document.createElement('b'); b.type = 'button'; i.style.background = `linear-gradient(135deg,${q.g} 55%,${q.d} 55%)`; n.textContent = q.name; m.textContent = own ? (on ? 'Walking with you. Tap to send home' : 'At home. Tap to bring along') : why; n.append(m); c.textContent = own ? (on ? 'With you' : 'Yours') : '£' + S.pets[kind]; b.append(i, n, c); b.disabled = !own && have < S.pets[kind]; b.addEventListener('click', () => this.tap(kind, id)); list.append(b);
    }
  }
}
