// Dressing up: the character maker when you start, and the mirrors in the clothing stores.
import { SETTINGS as S } from './settings.js';
import { box, tube } from './shapes.js';
import { meshOf, moved } from './rooms.js';

const $ = id => document.getElementById(id);
const PLAIN = { Teal: '#1f9f86', Red: '#dc2f2c', Orange: '#f59a28', Yellow: '#ffc92e', Green: '#54b84a', Blue: '#3f7fe0', Navy: '#2b3a86', Purple: '#8b4fe0', Pink: '#f07aa8', Cream: '#fff6e4', Grey: '#8a919c', Black: '#2a2a33' };
const FANCY = { Gold: '#e8b832', Silver: '#cfd8e2', 'Rose gold': '#e8a08a', Emerald: '#0f8a5f', Ruby: '#a81838', Midnight: '#16183a' };
// What you can change. Anything in "fancy" is only sold at the designer store.
export const PARTS = [
  { id: 'helmet', name: 'Helmet', colours: true }, { id: 'pattern', name: 'Pattern', plain: { stripe: 'Stripe', half: 'Half', plain: 'Plain', band: 'Band', spots: 'Spots' }, fancy: { check: 'Checks', star: 'Star' } }, { id: 'stripe', name: 'Pattern colour', colours: true },
  { id: 'extra', name: 'On top', plain: { none: 'Nothing', headphones: 'Headphones', ears: 'Cat ears', mohawk: 'Mohawk', bow: 'Bow', antenna: 'Antennae' }, fancy: { crown: 'Crown', wings: 'Wings' } },
  { id: 'top', name: 'Top', colours: true }, { id: 'topStyle', name: 'Top style', plain: { plain: 'Plain', stripes: 'Stripes', zip: 'Zip-up', number: 'Number 1' }, fancy: { suit: 'Suit and tie', jewels: 'Jewels' } },
  { id: 'legs', name: 'Trousers', colours: true }, { id: 'scarf', name: 'Scarf', colours: true },
];
const every = part => (part.colours ? [...Object.values(PLAIN), ...Object.values(FANCY)] : [...Object.keys(part.plain), ...Object.keys(part.fancy)]), fancy = (part, v) => (part.colours ? Object.values(FANCY).includes(v) : v in part.fancy);
export const START = { helmet: '#1f9f86', stripe: '#fff6e4', pattern: 'stripe', extra: 'none', top: '#f59a28', topStyle: 'plain', legs: '#2b3a86', scarf: '#fff6e4' };
// Anything odd in a saved game is swapped for the usual.
export const checkLook = l => Object.fromEntries(PARTS.map(p => [p.id, l && every(p).includes(l[p.id]) ? l[p.id] : START[p.id]]));
export const MIRRORS = [{ id: 'sneakers', x: 7.7, z: -37.3, wall: 6.2 }, { id: 'designer', x: 34.8, z: -38.2, wall: 33.2 }];
export function buildMirrors(scene, solids) {
  for (const m of MIRRORS) { const gold = m.id === 'designer' ? '#d8b25a' : '#ff8f2e'; meshOf(scene, [...moved([box(0.1, 2.0, 1.2, gold, 0, 1.15, 0), box(0.06, 1.8, 1.0, '#bfe6f2', 0.05, 1.15, 0), box(0.02, 1.3, 0.1, '#ffffff', 0.09, 1.25, -0.2, 0.35), box(0.02, 0.7, 0.06, '#ffffff', 0.09, 1.1, 0.1, 0.35), box(0.3, 0.1, 1.3, gold, 0.05, 0.08, 0)], m.wall + 0.16, m.z), ...moved([tube(0.75, 0.75, 0.025, 20, gold, 0, 0.016, 0), tube(0.62, 0.62, 0.03, 20, '#fff6e4', 0, 0.018, 0)], m.x, m.z)]); solids.rect(m.wall, m.z - 0.65, m.wall + 0.45, m.z + 0.65); }
}

export class DressUp {
  // hooks: wear(look), paid(pounds), done(wasNew), money()
  constructor(state, hooks) {
    Object.assign(this, { state, hooks }); this.on = false; this.t = 0; this.tab = 0; this.panel = $('dress'); this.tabs = $('dresstabs'); this.list = $('dresslist');
    PARTS.forEach((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = p.name; b.addEventListener('click', () => { this.tab = i; this.fill(); b.scrollIntoView({ inline: 'center', block: 'nearest' }); }); this.tabs.append(b); });
    $('surprise').addEventListener('click', () => { for (const p of PARTS) { const ok = every(p).filter(v => this.shop === 'designer' || !fancy(p, v) || state.owned.has(p.id + v)); this.look[p.id] = ok[Math.random() * ok.length | 0]; } this.try(); });
    $('dressok').addEventListener('click', () => this.finish(true)); $('dressno').addEventListener('click', () => this.finish(false));
    const name = $('dressname'); name.maxLength = S.names.longest; name.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') name.blur(); }); name.addEventListener('blur', () => scrollTo(0, 0));
  }
  near(p) { return MIRRORS.find(m => Math.hypot(p.x - m.x, p.z - m.z) < 1); }
  // shop is '' when you're making your character: everything ordinary is free.
  open(shop = '') {
    this.shop = shop; this.on = true; this.t = 0; this.tab = 0; this.was = { ...this.state.look }; this.look = { ...this.state.look }; document.body.classList.add('dressing'); this.panel.hidden = false;
    $('dresstitle').textContent = shop ? 'Change your look' : 'Who are you?'; $('namerow').hidden = !!shop; $('dressname').value = this.state.names.player === S.names.first.player ? '' : this.state.names.player; $('dressno').hidden = !shop; this.fill();
  }
  cost() { if (!this.shop) return 0; let n = 0; for (const p of PARTS) { const v = this.look[p.id]; if (v === this.was[p.id]) continue; n += fancy(p, v) && !this.state.owned.has(p.id + v) ? S.dress.fancy : S.dress.change; } return n; }
  try() { this.hooks.wear(this.look); this.fill(); }
  fill() {
    const p = PARTS[this.tab], cost = this.cost(), money = this.state.money + this.state.bank; [...this.tabs.children].forEach((b, i) => { b.className = i === this.tab ? 'here' : ''; }); this.list.replaceChildren(); this.list.className = p.colours ? 'colours' : 'words';
    const add = (name, v) => { const b = document.createElement('button'), posh = fancy(p, v); b.type = 'button'; b.className = (this.look[p.id] === v ? 'here ' : '') + (posh ? 'posh' : ''); if (p.colours) { b.setAttribute('aria-label', name); b.style.background = v; } else b.textContent = name; b.addEventListener('click', () => { this.look[p.id] = v; this.try(); }); this.list.append(b); };
    for (const [a, b] of p.colours ? Object.entries(PLAIN) : Object.entries(p.plain).map(q => [q[1], q[0]])) add(a, b);
    for (const [a, b] of p.colours ? Object.entries(FANCY) : Object.entries(p.fancy).map(q => [q[1], q[0]])) if (this.shop === 'designer' || this.state.owned.has(p.id + b) || this.was[p.id] === b) add(a, b);
    $('dressnote').textContent = !this.shop ? 'You can change all of this later at the clothing stores.' : this.state.gold ? 'Your golden helmet covers this one. Take it off at the paint shop.' : this.shop === 'designer' ? `£${S.dress.change} a change, £${S.dress.fancy} for new designer pieces.` : `£${S.dress.change} for each change. The designer store has fancier things.`;
    const ok = $('dressok'); ok.textContent = !this.shop ? 'That\'s me!' : cost ? (cost > money ? `You need £${cost}` : `Buy it: £${cost}`) : 'Keep this look'; ok.disabled = cost > money;
  }
  finish(keep) {
    if (!this.on) return; const cost = this.cost(), first = !this.shop; if (keep && cost > this.state.money + this.state.bank) return; if (document.activeElement) document.activeElement.blur();
    if (keep) { const c = Math.min(cost, this.state.money); this.state.money -= c; this.state.bank -= cost - c; for (const p of PARTS) if (fancy(p, this.look[p.id])) this.state.owned.add(p.id + this.look[p.id]); this.state.look = { ...this.look }; if (first) { const n = $('dressname').value.trim().slice(0, S.names.longest); if (n) this.state.names.player = n; } } else this.hooks.wear(this.was);
    this.on = false; this.panel.hidden = true; document.body.classList.remove('dressing'); this.hooks.done(first, keep && cost > 0);
  }
  // Close up on you, turning slowly, in the top half of the screen.
  view(dt, camera, p, calm) {
    this.t += dt; if (camera.zoom !== S.dress.zoom) { camera.zoom = S.dress.zoom; camera.lens(); } const wide = camera.w > camera.h, up = wide ? 0 : camera.h / camera.cssPerM * S.dress.higher / 0.766 * Math.SQRT1_2, side = wide ? camera.w / camera.cssPerM * 0.2 * Math.SQRT1_2 : 0;
    camera.focus.set(p.x + up + side, 0.85, p.z + up - side); camera.place(); return 0.785 + (calm ? 0 : Math.sin(this.t * 0.8) * 0.85);
  }
}
