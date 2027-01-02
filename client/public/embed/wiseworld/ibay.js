// Things you find round town, and Ibay, the app on your phone where you sell them.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { box, tube, ball, outlineMaterial } from './shapes.js';
import { WANDER } from './places.js';
import { clean } from './things.js';

const $ = id => document.getElementById(id), B = S.ibay, pick = a => a[Math.floor(Math.random() * a.length)], pounds = n => '£' + n.toLocaleString('en-GB');
// name, what it's worth (least, most), and its shape. Add your own here.
export const THINGS = {
  teapot: { name: 'Blue teapot', worth: [8, 16], make: () => [ball(0.24, '#3f86e0', 0, 0.24, 0, 1.1, 0.9, 1.1), ball(0.07, '#ffd34a', 0, 0.48, 0), tube(0.04, 0.06, 0.28, 6, '#3f86e0', 0.3, 0.3, 0, 0, 0, -0.9), box(0.06, 0.24, 0.06, '#2f6fc9', -0.32, 0.28, 0)] },
  radio: { name: 'Old radio', worth: [12, 24], make: () => [box(0.62, 0.4, 0.24, '#a5683a', 0, 0.2, 0), tube(0.13, 0.13, 0.05, 12, '#f2c46a', -0.14, 0.2, 0.13, Math.PI / 2), box(0.18, 0.1, 0.05, '#f4ead2', 0.17, 0.26, 0.12), tube(0.015, 0.015, 0.4, 4, '#b4bac4', 0.26, 0.56, 0, 0, 0, -0.3)] },
  robot: { name: 'Toy robot', worth: [15, 30], make: () => [box(0.32, 0.32, 0.24, '#8ad0c0', 0, 0.3, 0), box(0.26, 0.2, 0.2, '#e8eef4', 0, 0.58, 0), box(0.18, 0.06, 0.05, '#d8432f', 0, 0.58, 0.1), box(0.1, 0.14, 0.12, '#3a4f8a', -0.1, 0.07, 0), box(0.1, 0.14, 0.12, '#3a4f8a', 0.1, 0.07, 0), tube(0.015, 0.015, 0.14, 4, '#3a4f8a', 0, 0.74, 0), ball(0.045, '#ffd34a', 0, 0.83, 0)] },
  camera: { name: 'Film camera', worth: [20, 40], make: () => [box(0.5, 0.32, 0.18, '#2b2a32', 0, 0.18, 0), box(0.5, 0.08, 0.19, '#d9d2c0', 0, 0.34, 0), tube(0.12, 0.12, 0.16, 12, '#8a919c', 0, 0.17, 0.14, Math.PI / 2), tube(0.08, 0.08, 0.18, 10, '#5fe0f0', 0, 0.17, 0.15, Math.PI / 2), box(0.1, 0.06, 0.1, '#d8432f', 0.16, 0.41, 0)] },
  clock: { name: 'Alarm clock', worth: [8, 18], make: () => [tube(0.22, 0.22, 0.14, 14, '#ff5f8a', 0, 0.28, 0, Math.PI / 2), tube(0.17, 0.17, 0.16, 14, '#fffaf0', 0, 0.28, 0.01, Math.PI / 2), box(0.03, 0.12, 0.05, '#2b2a32', 0, 0.33, 0.08), ball(0.08, '#ffd34a', -0.14, 0.5, 0), ball(0.08, '#ffd34a', 0.14, 0.5, 0)] },
  skates: { name: 'Roller skates', worth: [18, 32], make: () => [-0.14, 0.14].flatMap(x => [box(0.18, 0.2, 0.4, '#f4f7fa', x, 0.2, 0), box(0.18, 0.2, 0.18, '#f4f7fa', x, 0.38, -0.1), box(0.19, 0.05, 0.42, '#ff8f4a', x, 0.1, 0), ball(0.06, '#3f86e0', x, 0.05, 0.13), ball(0.06, '#3f86e0', x, 0.05, -0.13)]) },
  vase: { name: 'Posh vase', worth: [30, 60], make: () => [tube(0.12, 0.2, 0.2, 10, '#7a4fc0', 0, 0.38, 0), ball(0.2, '#7a4fc0', 0, 0.22, 0), tube(0.16, 0.12, 0.08, 10, '#ffd34a', 0, 0.52, 0), box(0.43, 0.05, 0.43, '#ffd34a', 0, 0.2, 0, 0, 0.78)] },
  game: { name: 'Retro game console', worth: [40, 80], make: () => [box(0.56, 0.14, 0.4, '#d9d2c0', 0, 0.1, 0), box(0.3, 0.05, 0.12, '#4a4f5c', 0, 0.18, -0.06), box(0.08, 0.05, 0.08, '#d8432f', 0.2, 0.18, 0.12), box(0.3, 0.07, 0.16, '#4a4f5c', 0.1, 0.05, 0.36), ball(0.03, '#d8432f', 0.18, 0.1, 0.36)] },
};
const OLD = { kicks1: ['kicks2', 'Your old Speedy sneakers'], kicks2: ['kicks3', 'Your old Turbo sneakers'] };
export const nameOf = k => (THINGS[k] ? THINGS[k].name : OLD[k] ? OLD[k][1] : ''), known = k => k in THINGS || k in OLD;
const lambert = new THREE.MeshLambertMaterial({ vertexColors: true });

export class Finds {
  constructor(scene, state, camera, hooks) { Object.assign(this, { scene, state, camera, hooks }); this.out = []; this.t = 0; this.wait = 0; this.nag = 0; this.geo = {}; this.line = outlineMaterial(); }
  get room() { return this.state.bought.has('rucksack') ? B.rucksack : B.pockets; }
  drop(p) {
    const k = pick(Object.keys(THINGS)), free = WANDER.filter(([x, z]) => Math.hypot(x - p.x, z - p.z) > 18 && !this.camera.sees(x, z, 1) && !this.out.some(o => Math.hypot(o.x - x, o.z - z) < 14)); if (!free.length) return;
    const [x, z] = pick(free), geo = this.geo[k] ||= clean(THINGS[k].make()), g = new THREE.Group(); g.add(new THREE.Mesh(geo, lambert), new THREE.Mesh(geo, this.line)); g.scale.setScalar(1.5); g.position.set(x, 0.25, z); this.scene.add(g); const [a, b] = THINGS[k].worth; this.out.push({ k, w: Math.round(a + Math.random() * (b - a)), x, z, g });
  }
  nearest(p) { return [...this.out].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; }
  update(dt, p, outside, riding, calm) {
    this.t += dt; this.nag -= dt; if ((this.wait -= dt) <= 0 && this.out.length < B.around) { this.wait = this.out.length < 4 ? 0 : B.newEvery; this.drop(p); }
    for (const o of [...this.out]) {
      o.g.visible = this.camera.sees(o.x, o.z, 1.5); if (o.g.visible && !calm) { o.g.rotation.y = this.t * 1.4; o.g.position.y = 0.25 + Math.sin(this.t * 3 + o.x) * 0.08; }
      if (!outside || Math.hypot(o.x - p.x, o.z - p.z) > (riding ? 1.7 : 1)) continue;
      if (this.state.stuff.length >= this.room) { if (this.nag <= 0) { this.nag = 15; this.hooks.full(); } continue; }
      this.scene.remove(o.g); this.out.splice(this.out.indexOf(o), 1); this.state.stuff.push({ k: o.k, w: o.w }); this.hooks.found(o);
    }
  }
}

const BUYERS = ['CosyCarol', 'TeaTimeTim', 'MaggieMoo', 'RetroRay', 'SockDrawer9', 'BiscuitFan', 'DizzyLizzy', 'Mr_Pickle'];
export class Ibay {
  constructor(state, hooks) { Object.assign(this, { state, hooks }); this.part = $('ibaypart'); this.choosing = null; this.old(); }
  // Once you've better sneakers, your old pair can go on Ibay.
  old() { for (const [k, [next]] of Object.entries(OLD)) if (this.state.bought.has(next) && !this.state.oldies.has(k)) { this.state.oldies.add(k); this.state.stuff.push({ k, w: Math.round(S.pads.prices[k] * B.oldSneakers) }); } }
  sell(i, how) { const s = this.state, q = s.stuff[i], [times, secs] = B.prices[how]; if (!q || s.selling.length >= B.most) return; s.stuff.splice(i, 1); s.selling.push({ k: q.k, price: Math.max(1, Math.round(q.w * times)), left: secs }); this.choosing = null; this.hooks.listed(); this.fill(); }
  update(dt) {
    let gone = null; for (const q of this.state.selling) if ((q.left -= dt) <= 0) gone = q;
    if (gone) { this.state.selling.splice(this.state.selling.indexOf(gone), 1); this.hooks.sold(gone, nameOf(gone.k), pick(BUYERS)); this.fill(); }
    else if (!this.part.hidden && this.clocks) for (const [e, q] of this.clocks) { const t = this.say(q.left); if (e.textContent !== t) e.textContent = t; }
  }
  say(t) { return t > 60 ? 'Sells in about ' + Math.ceil(t / 60) + ' min' : t > 15 ? 'Someone is interested...' : 'Nearly sold!'; }
  fill() {
    if (this.part.hidden) return; const s = this.state, list = $('ibaylist'), el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }; list.replaceChildren(); this.clocks = []; const full = s.selling.length >= B.most;
    if (s.selling.length) list.append(el('h2', `For sale (${s.selling.length} of ${B.most})`)); for (const q of s.selling) { const r = el('div', '', 'lot'), n = el('span', nameOf(q.k)), t = el('small', this.say(q.left)); n.append(t); r.append(n, el('b', pounds(q.price))); list.append(r); this.clocks.push([t, q]); }
    if (s.stuff.length) list.append(el('h2', `Your stuff (${s.stuff.length})`)); s.stuff.forEach((q, i) => {
      const r = el('div', '', 'lot'), n = el('span', nameOf(q.k)), b = el('button', this.choosing === i ? 'Cancel' : 'Sell'); b.type = 'button'; b.disabled = full; n.append(el('small', `Worth about ${pounds(q.w)}`)); b.addEventListener('click', () => { this.choosing = this.choosing === i ? null : i; this.fill(); }); r.append(n, b); list.append(r);
      if (this.choosing === i && !full) { const c = el('div', '', 'asks'); for (const [how, [times, , words]] of Object.entries(B.prices)) { const a = el('button', pounds(Math.max(1, Math.round(q.w * times)))); a.type = 'button'; a.append(el('small', words)); a.addEventListener('click', () => this.sell(i, how)); c.append(a); } list.append(c); }
    });
    $('ibaynote').textContent = full ? 'All your places are full. Wait for one to sell.' : s.stuff.length ? 'The money goes into your bank.' : s.selling.length ? 'Look round town for more things to sell.' : 'Nothing to sell yet. Look for odd things lying round town.';
  }
}
