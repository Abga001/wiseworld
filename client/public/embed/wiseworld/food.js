// Places to eat, the butcher, the rice shop and the two supermarkets. Meals fill you up straight away. Groceries go in your cupboard, to cook at home.
import { SETTINGS as S } from './settings.js';
import { box, tube, ball, paint, at } from './shapes.js';
import { ROOMS } from './places.js';
import { moved, plantShapes } from './rooms.js';
import * as THREE from './lib/three.min.js';

const $ = id => document.getElementById(id), pounds = n => '£' + n.toLocaleString('en-GB');
// What each place sells: a name, its price in pounds, and how many seconds it keeps you full. Change or add things here.
export const MENUS = {
  burger: [['Duke burger', 9, 90], ['Cheeky chips', 4, 40], ['Milkshake', 5, 50]],
  fries: [['Big box of fries', 4, 40], ['Crunchy nuggets', 7, 70], ['Dandy burger', 8, 80]],
  pizza: [['Slice of pizza', 5, 50], ['Garlic bread', 4, 40], ['Whole pizza', 14, 160]],
  rice: [['Bowl of rice', 3, 35], ['Egg fried rice', 6, 70], ['Curry and rice', 10, 120]],
  butcher: [['Sausages', 6, 60], ['Chicken', 8, 75], ['Big steak', 14, 130]],
  little: [['Bread', 1, 20], ['Tin of beans', 1, 20], ['Half a dozen eggs', 2, 30], ['Bag of rice', 2, 30], ['Veg box', 3, 40]],
  wiserose: [['Seeded loaf', 4, 45], ['Happy hen eggs', 5, 55], ['Fancy cheese', 7, 70], ['Smoked salmon', 9, 90], ['Posh chocolates', 12, 120]],
};
export const GROCERS = ['butcher', 'little', 'wiserose'];
export const fills = name => { for (const id of GROCERS) for (const [n, , secs] of MENUS[id]) if (n === name) return secs; return 0; };

// ---------- what the shops look like ----------
const TILE = ['#f4f7f8', '#e2e8ea'], bar = (w, c, top) => [box(w, 0.92, 0.8, c, 0, 0.46, 0), box(w + 0.14, 0.08, 0.96, top, 0, 0.95, 0), box(0.5, 0.34, 0.4, '#2b2a32', w / 2 - 0.6, 1.15, 0), box(0.4, 0.2, 0.05, '#8ff0a0', w / 2 - 0.6, 1.2, 0.2)];
const menu = (x, z, cs) => cs.flatMap((c, i) => [box(1.5, 0.8, 0.08, '#2b2a32', x + i * 1.7, 1.75, z), box(0.5, 0.42, 0.1, c, x + i * 1.7 - 0.35, 1.78, z + 0.01), ...[0, 1, 2].map(k => box(0.5, 0.06, 0.1, '#ffe9b0', x + i * 1.7 + 0.3, 1.94 - k * 0.17, z + 0.01))]);
const table = c => [tube(0.55, 0.55, 0.07, 14, '#f4ead2', 0, 0.74, 0), tube(0.07, 0.07, 0.72, 6, '#5a5f6e', 0, 0.36, 0), ...[-0.85, 0.85].flatMap(x => [tube(0.25, 0.25, 0.1, 10, c, x, 0.46, 0), tube(0.06, 0.06, 0.44, 6, '#5a5f6e', x, 0.22, 0)])];
const giant = {
  burger: () => [ball(0.7, '#d9923f', 0, 1.3, 0, 1, 0.62, 1, 14), box(1.25, 0.1, 1.25, '#7ac04a', 0, 1.16, 0, 0, 0.5), tube(0.68, 0.68, 0.2, 14, '#6b3a22', 0, 1.02, 0), box(1.1, 0.06, 1.1, '#ffd23f', 0, 1.13, 0, 0, 0.1), tube(0.66, 0.6, 0.22, 14, '#d9923f', 0, 0.84, 0), ...[0, 1, 2, 3, 4].map(i => ball(0.05, '#fff3d0', Math.cos(i * 1.26) * 0.34, 1.66, Math.sin(i * 1.26) * 0.34, 1, 1, 1, 5))],
  fries: () => [box(0.9, 0.9, 0.5, '#3aa59d', 0, 1.15, 0), box(0.5, 0.4, 0.54, '#ffffff', 0, 1.15, 0), ...[...Array(11)].map((_, i) => box(0.1, 0.8 + (i * 5 % 4) * 0.1, 0.1, i % 2 ? '#ffd34a' : '#f2b92f', -0.36 + (i % 6) * 0.145, 1.85, i < 6 ? -0.1 : 0.12, 0, 0, ((i * 3) % 5 - 2) * 0.05))],
  pizza: () => [tube(0.85, 0.85, 0.14, 18, '#d9923f', 0, 1.5, 0, 1.25), tube(0.74, 0.74, 0.17, 18, '#ffcf5a', 0, 1.5, 0.01, 1.25), ...[0, 1, 2, 3, 4, 5].map(i => tube(0.13, 0.13, 0.2, 9, i % 3 ? '#c8402f' : '#4fae4a', Math.cos(i * 1.05) * 0.44, 1.5 + Math.sin(i * 1.05) * 0.42, 0.02 + Math.sin(i * 1.05) * -0.14, 1.25))],
  rice: () => [tube(0.75, 0.42, 0.6, 16, '#2f6fc9', 0, 1.1, 0), tube(0.77, 0.77, 0.08, 16, '#ffffff', 0, 1.4, 0), ball(0.66, '#fffdf4', 0, 1.42, 0, 1, 0.66, 1, 12), box(0.06, 1.3, 0.06, '#a5683a', 0.3, 1.9, 0, 0, 0, -0.5), box(0.06, 1.3, 0.06, '#a5683a', 0.42, 1.86, 0.1, 0, 0, -0.5)],
};
const eatery = (id, c, c2, boards) => solids => {
  const R = ROOMS[id], cx = (R.x0 + R.x1) / 2, w = R.x1 - R.x0, p = [...moved(bar(w - 4.4, c, c2), cx - 0.6, R.z0 + 2.6), ...menu(cx - 2.6, R.z0 + 0.16, boards)]; solids.rect(cx - 0.6 - (w - 4.4) / 2, R.z0 + 2.15, cx - 0.6 + (w - 4.4) / 2, R.z0 + 3.05);
  for (const [x, z] of [[R.x0 + 2, R.z1 - 2.2], [R.x1 - 2, R.z1 - 2.2], [R.x1 - 2, R.z1 - 5.4]]) { p.push(...moved(table(c), x, z)); solids.rect(x - 1.05, z - 0.5, x + 1.05, z + 0.5); }
  p.push(...moved([box(1.3, 0.72, 1.3, c2, 0, 0.36, 0), box(1.42, 0.08, 1.42, '#ffffff', 0, 0.74, 0), ...giant[id]()], R.x1 - 1.2, R.z0 + 1.3)); solids.rect(R.x1 - 1.95, R.z0, R.x1, R.z0 + 2); return p;
};
const GOODS = ['#e8574a', '#ffd23f', '#4fae7a', '#3f86e0', '#f0894a', '#b06cf0', '#fff6e4'];
const aisle = (len, frame, seed) => { const p = [box(len, 1.5, 0.5, frame, 0, 0.75, 0)]; for (let row = 0; row < 3; row++) { p.push(box(len + 0.04, 0.05, 0.8, '#ffffff', 0, 0.22 + row * 0.46, 0)); for (let i = 0; i < len / 0.3 - 1; i++) { const c = GOODS[((i / 3 | 0) + row * 2 + seed) % 7], h = 0.24 + ((i * 5 + row) % 3) * 0.05; for (const z of [-0.3, 0.3]) p.push((row + (i / 3 | 0)) % 2 ? box(0.2, h, 0.16, c, -len / 2 + 0.25 + i * 0.3, 0.25 + row * 0.46 + h / 2, z) : tube(0.09, 0.09, h, 7, c, -len / 2 + 0.25 + i * 0.3, 0.25 + row * 0.46 + h / 2, z)); } } return p; };
const crate = (c, n) => [box(1.2, 0.55, 0.8, n ? '#b97c40' : '#8a5a3a', 0, 0.28, 0), ...[...Array(8)].map((_, i) => ball(0.15, c, -0.42 + (i % 4) * 0.28, 0.62, i < 4 ? -0.17 : 0.17, 1, 1, 1, 6))];
const market = (id, c, c2, posh) => solids => {
  const R = ROOMS[id], p = [], cx = (R.x0 + R.x1) / 2, w = R.x1 - R.x0;
  for (const [z, k] of [[R.z0 + 3.6, 1], [R.z0 + 6.2, 4]]) { const len = w - 7.4, x = R.x0 + 1.5 + len / 2; p.push(...moved(aisle(len, c, k), x, z)); solids.rect(x - len / 2, z - 0.4, x + len / 2, z + 0.4); }
  const n = Math.floor((w - 1) / 2); for (let i = 0; i < n; i++) p.push(...moved([box(1.9, 2, 0.6, posh ? '#6b3050' : '#d9dde2', 0, 1, 0), box(1.7, 1.6, 0.1, '#bfe8f4', 0, 1.1, 0.28), ...[0, 1, 2].flatMap(r => [0, 1, 2, 3].map(k => box(0.28, 0.28, 0.06, GOODS[(i + r + k) % 7], -0.6 + k * 0.4, 0.6 + r * 0.5, 0.34)))], R.x0 + 1.5 + i * 2, R.z0 + 0.5)); solids.rect(R.x0, R.z0, R.x0 + n * 2 + 0.5, R.z0 + 0.85);
  const tx = R.x1 - 2.6, tz = R.z1 - 4.6; p.push(...moved([box(0.9, 0.85, 2.4, c, 0, 0.42, 0), box(0.94, 0.08, 1.5, '#2b2a32', 0, 0.88, 0.4), box(0.5, 0.4, 0.4, '#2b2a32', 0, 1.1, -0.8), box(0.1, 1.7, 0.1, c2, 0.3, 1.2, -1.1), ball(0.22, c2, 0.3, 2.1, -1.1)], tx, tz)); solids.rect(tx - 0.5, tz - 1.25, tx + 0.5, tz + 1.25);
  for (let i = 0; i < 3; i++) { const x = R.x0 + 1.4 + i * 1.5; if (Math.abs(x - R.door) < 2) continue; p.push(...moved(crate(['#ef6a3a', '#6ab04a', '#d8322f'][i], !posh), x, R.z1 - 1.1)); solids.rect(x - 0.62, R.z1 - 1.52, x + 0.62, R.z1 - 0.68); }
  if (posh) p.push(...moved(plantShapes(), R.x1 - 0.9, R.z1 - 0.9), ...moved([tube(0.24, 0.2, 0.6, 9, '#f4ead2', 0, 0.3, 0), ...[...Array(7)].map((_, i) => ball(0.16, i % 2 ? '#f0567f' : '#ff9fbc', Math.cos(i) * 0.2, 0.78 + (i % 3) * 0.1, Math.sin(i) * 0.2, 1, 1, 1, 7))], R.x1 - 0.8, R.z0 + 1.2)); void cx; return p;
};
const at2 = id => { const R = ROOMS[id]; return [(R.x0 + R.x1) / 2 - 0.6, R.z0 + 1.5, 0]; }, till = id => { const R = ROOMS[id]; return [R.x1 - 1.4, R.z1 - 4.6, -1.57]; };
const style = (wall, dado, rail, sign, ink, awn, floor = TILE, tile = 1.8) => ({ wall, dado, rail, low: dado, cap: '#fffaf0', floor, tile, sign, signInk: ink, awning: awn });
const look = (helmet, stripe, top, legs, scarf, extra) => ({ helmet, stripe, top, legs, scarf, ...(extra ? { extra } : {}) });
export const FOOD = {
  burger: { who: 'duke', look: look('#8a4fe0', '#ffd34a', '#8a4fe0', '#2b2a32', '#ffd34a', 'crown'), at: at2('burger'), range: 8, says: ['Order like royalty!', 'One Duke burger, coming up.', 'Crispy chips today!'], style: style(['#f2dcc0', '#ecd2b0'], '#5a3a8a', '#ffd34a', '#4a2a7a', '#ffd34a', ['#8a4fe0', '#ffd34a'], ['#f4ead2', '#d9c3e8']), sign: 'BURGER DUKE', size: 30, fill: eatery('burger', '#5a3a8a', '#ffd34a', ['#d9923f', '#ffd23f', '#f0a0c0']) },
  fries: { who: 'dot', look: look('#3aa59d', '#ffffff', '#ffffff', '#3aa59d', '#ff8fb0', 'bow'), at: at2('fries'), range: 8, says: ['Fries with that? Silly question.', 'Hot and salty, just how you like them.', 'Next please!'], style: style(['#e4f5f2', '#d4ece8'], '#3aa59d', '#ff8fb0', '#1f6f69', '#ffffff', ['#3aa59d', '#ffffff'], ['#ffffff', '#cdeae6']), sign: 'DANDY FRIES', size: 32, fill: eatery('fries', '#3aa59d', '#ff8fb0', ['#ffd34a', '#d9923f', '#ff8fb0']) },
  pizza: { who: 'enzo', look: look('#2f8f4a', '#ffffff', '#ffffff', '#3a3a44', '#d8432f'), at: at2('pizza'), range: 8, says: ['Fresh from the oven!', 'Extra cheese? Always.', 'Mind, it\'s hot!'], style: style(['#f6e3b8', '#f0d9a6'], '#8a4a2a', '#4fae4a', '#2f6f3a', '#fff6e0', ['#4fae4a', '#fff6e4'], ['#c9805a', '#b9704c']), sign: 'PIZZA SHED', size: 34, fill: eatery('pizza', '#8a4a2a', '#4fae4a', ['#ffcf5a', '#f2e0b0', '#c8402f']) },
  rice: { who: 'mei', look: look('#2f6fc9', '#ffffff', '#f4ead2', '#2a3350', '#d8432f'), at: at2('rice'), range: 8, says: ['Hot rice, always ready!', 'A bowl of rice fixes most things.', 'Curry is extra good today.'], style: style(['#f4ead2', '#eadfc4'], '#2f4f7a', '#d8432f', '#22364e', '#fff6e0', ['#2f6fc9', '#fff6e4'], ['#d8b98a', '#cfae7c']), sign: 'RICE POT', size: 42, fill: eatery('rice', '#2f4f7a', '#d8432f', ['#fffdf4', '#ffd23f', '#d98a2a']) },
  butcher: { who: 'hank', look: look('#c8402f', '#ffffff', '#ffffff', '#3a3a44', '#c8402f'), at: [(ROOMS.butcher.x0 + ROOMS.butcher.x1) / 2, ROOMS.butcher.z0 + 1.5, 0], range: 7, says: ['Best sausages in town!', 'What can I chop for you?', 'Steak night, is it?'], style: style(['#ffffff', '#eef2f2'], '#b8352e', '#ffffff', '#8a1f1c', '#ffffff', ['#c8402f', '#ffffff'], ['#ffffff', '#d8dede'], 1.5), sign: 'CHOP AND CO', size: 32,
    fill(solids) { const R = ROOMS.butcher, x = (R.x0 + R.x1) / 2, p = [...moved([box(6.4, 0.9, 0.9, '#ffffff', 0, 0.45, 0), box(6.5, 0.12, 0.96, '#c8402f', 0, 0.2, 0), box(6.4, 0.5, 0.5, '#bfe8f4', 0, 1.1, 0.12), box(6.5, 0.06, 0.7, '#ffffff', 0, 1.38, 0.05), ...[...Array(8)].map((_, i) => (i % 2 ? ball(0.2, '#d8655a', -2.7 + i * 0.77, 0.98, 0.3, 1.4, 0.5, 0.8, 8) : box(0.5, 0.14, 0.3, '#b8352e', -2.7 + i * 0.77, 0.98, 0.3)))], x, R.z0 + 2.8)]; solids.rect(x - 3.25, R.z0 + 2.3, x + 3.25, R.z0 + 3.3);
      p.push(box(8, 0.06, 0.06, '#8a919c', x, 2.2, R.z0 + 0.5)); for (let i = 0; i < 7; i++) p.push(...(i % 2 ? [ball(0.24, '#d8655a', x - 3.3 + i * 1.1, 1.6, R.z0 + 0.5, 0.8, 1.5, 0.7, 9), tube(0.05, 0.05, 0.3, 5, '#fff6e0', x - 3.3 + i * 1.1, 1.2, R.z0 + 0.5)] : [0, 1, 2].map(k => ball(0.11, '#c8604a', x - 3.3 + i * 1.1 + (k % 2 ? 0.06 : -0.04), 2 - k * 0.22, R.z0 + 0.5, 0.9, 1.3, 0.9, 7)))); p.push(...moved(plantShapes(), R.x1 - 0.8, R.z1 - 0.9)); return p; } },
  little: { who: 'pip', look: look('#ff8a1f', '#1f6f8a', '#1f6f8a', '#2a3350', '#ff8a1f'), at: till('little'), range: 7, says: ['Little prices, big bags!', 'Beep. Beep. Beep.', 'Need a hand packing? I\'m very fast.'], style: style(['#eef3f4', '#e0e8ea'], '#1f6f8a', '#ff8a1f', '#1f6f8a', '#ffffff', ['#ff8a1f', '#1f6f8a'], ['#e6eaec', '#d6dcdf']), sign: 'little', size: 50, fill: market('little', '#1f6f8a', '#ff8a1f', false) },
  wiserose: { who: 'rosa', look: look('#f0567f', '#fff6e4', '#6b3050', '#3a2030', '#ff9fbc', 'bow'), at: till('wiserose'), range: 8, says: ['Do try the cheese.', 'Everything\'s coming up roses.', 'The salmon is divine, darling.'], style: style(['#f7e6ea', '#f1d8df'], '#6b3050', '#e0a63a', '#6b3050', '#ffd9e4', ['#f0567f', '#fff6e4'], ['#c9a27a', '#bd946a']), sign: 'WiseRose', size: 42, fill: market('wiserose', '#6b3050', '#e0a63a', true) },
};
void paint; void at; void THREE;

// Where you stand to buy: in front of the counter, or beside the till.
const SPOT = Object.fromEntries(Object.keys(FOOD).map(id => { const R = ROOMS[id], g = id === 'little' || id === 'wiserose'; return [id, g ? [R.x1 - 3.9, R.z1 - 4.6, 1.5] : [(R.x0 + R.x1) / 2 - (id === 'butcher' ? 0 : 0.6), R.z0 + 3.9, 2.2]]; }));
export const counterOf = id => ({ x: SPOT[id][0], z: SPOT[id][1] });

export class Food {
  constructor(state, hooks) { Object.assign(this, { state, hooks }); this.panel = $('shop'); $('shopdone').addEventListener('click', () => this.show(null)); this.panel.addEventListener('click', e => { if (e.target === this.panel) this.show(null); }); }
  near(p) { return Object.keys(SPOT).find(id => { const [x, z, r] = SPOT[id]; return Math.hypot(p.x - x, (p.z - z) * 1.6) < r; }); }
  show(id) { this.panel.hidden = !id; this.id = id; if (id) { this.hooks.opened(); this.fill(); } }
  // Eating keeps you going: a bit faster on your feet, and one more thing in your arms.
  eat(secs) { this.hooks.puff(); this.state.fed = Math.min(S.food.longest, this.state.fed + secs); this.hooks.fed(); }
  fill() {
    const id = this.id, grocer = GROCERS.includes(id), s = this.state, list = $('shoplist'), full = s.cupboard.length >= S.food.cupboard; list.replaceChildren(); $('shopname').textContent = ROOMS[id].name; $('shopsay').textContent = grocer ? `Your cupboard: ${s.cupboard.length} of ${S.food.cupboard} things` : 'What would you like?';
    for (const [name, full2, secs] of MENUS[id]) { const price = s.work === 'warehouse' && S.warehouse.at.includes(id) ? Math.max(1, Math.round(full2 * (1 - S.warehouse.discount))) : full2; const b = document.createElement('button'), n = document.createElement('span'), m = document.createElement('small'), c = document.createElement('b'); b.type = 'button'; n.textContent = name; m.textContent = grocer ? `Good for ${secs} seconds of cooking` : `Keeps you full for ${secs} seconds`; n.append(m); c.textContent = pounds(price); b.append(n, c); b.disabled = s.money + s.bank < price || (grocer && full); b.addEventListener('click', () => { if (!this.hooks.pay(price)) return; if (grocer) { s.cupboard.push(name); this.hooks.got(name, id); this.fill(); } else { this.show(null); this.eat(secs); this.hooks.ate(name, id); } }); list.append(b); }
    $('shopnote').textContent = !grocer ? 'When you\'re full you run a bit faster and carry one more thing.' : full ? 'Your cupboard is full. Time to cook!' : s.bought.has('kitchen') ? `Cook at home: ${S.food.cookWith} things make a dinner.` : 'You\'ll need a kitchen in your flat to cook these.';
  }
  cook() { const s = this.state, used = s.cupboard.splice(0, S.food.cookWith), secs = Math.round(used.reduce((n, q) => n + fills(q), 0) * S.food.homeCooked); this.eat(secs); this.hooks.cooked(used); }
  update(dt) {
    const s = this.state; if (s.fed > 0) { s.fed = Math.max(0, s.fed - dt); if (!s.fed) this.hooks.fed(); } const on = s.fed > 0, t = on ? `Full  ${Math.floor(s.fed / 60)}:${String(Math.floor(s.fed % 60)).padStart(2, '0')}` : ''; if (t !== this.shown) { this.shown = t; $('fedtext').textContent = t; $('fed').hidden = !on; }
  }
}
