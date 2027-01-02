// The underground: five big stations, three lines, one platform, and a train that takes you to any of the others.
// You need a Lobster card to travel. You can get one once you've finished a few goals.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { box, tube, canvasTexture, paint, at } from './shapes.js';
import { STATIONS, LINES, STATION_FLOOR, SOUTH } from './places.js';
import { meshOf, moved } from './rooms.js';
import { clean } from './things.js';
import { TRACK_Z, TUNNELS } from './green.js';

const $ = id => document.getElementById(id), T = S.underground, F = STATION_FLOOR, X0 = F.x0, X1 = F.R + F.w, EDGE = F.N + 4, MID = (X0 + X1) / 2;
export const fare = (a, b) => T.fare + Math.round(Math.hypot(a.x - b.x, a.z - b.z) / 100 * T.per100m);

export const linesOf = s => LINES.filter(l => l.stops.includes(s.id)), lineFor = (a, b) => LINES.find(l => l.stops.includes(a.id) && l.stops.includes(b.id));

// The line map, as a picture for the phone screen and as a painted board for the stations.
export function lineMap(here) {
  const t = (x, y, w, size, c, a = 'middle') => `<text x="${x}" y="${y}" font-size="${size}" fill="${c}" text-anchor="${a}" font-family="VT323,monospace">${w}</text>`;
  return `<svg viewBox="0 0 320 212" role="img" aria-label="Map of the underground lines"><rect width="320" height="212" rx="6" fill="#fffaf0"/><path d="M0 172 C80 166 240 180 320 170 L320 186 C240 192 90 182 0 186Z" fill="#cfeaf2"/>${LINES.map(l => `<path d="M${l.path.map(p => p.join(' ')).join('L')}" fill="none" stroke="${l.colour}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}${STATIONS.map(s => { const big = s.id === 'central', y = s.v + (s.v > 100 ? 21 : s.v < 60 ? -12 : -14); return `${big ? `<rect x="${s.u - 13}" y="${s.v - 10}" width="26" height="20" rx="10" fill="#fff" stroke="#22364e" stroke-width="4"/>` : `<circle cx="${s.u}" cy="${s.v}" r="8" fill="#fff" stroke="#22364e" stroke-width="4"/>`}${s === here ? `<circle cx="${s.u}" cy="${s.v}" r="4" fill="#d8322f"/>` : ''}${s.open ? t(s.u - 13, s.v + 5, s.name, 17, '#22364e', 'end') : t(Math.max(40, s.u), y, s.name, 19, '#22364e')}`; }).join('')}${LINES.map((l, i) => `<rect x="${6 + i * 79}" y="193" width="16" height="8" rx="3" fill="${l.colour}"/>${t(25 + i * 79, 203, l.name.replace(' line', ''), 17, '#22364e', 'start')}`).join('')}</svg>`;
}
const boardTexture = () => canvasTexture(320, 212, g => {
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 320, 212); g.lineJoin = g.lineCap = 'round'; for (const l of LINES) { g.strokeStyle = l.colour; g.lineWidth = 11; g.beginPath(); l.path.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  g.textAlign = 'center'; g.font = '900 17px Arial, sans-serif'; for (const s of STATIONS) { g.fillStyle = '#ffffff'; g.strokeStyle = '#22364e'; g.lineWidth = 5; g.beginPath(); g.arc(s.u, s.v, 10, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#22364e'; if (s.open) { g.textAlign = 'right'; g.font = '900 13px Arial, sans-serif'; g.fillText(s.name, s.u - 14, s.v + 5); g.textAlign = 'center'; g.font = '900 17px Arial, sans-serif'; } else g.fillText(s.name, Math.max(52, s.u), s.v + (s.v > 100 ? 30 : -16)); } g.fillStyle = '#22364e'; g.fillRect(0, 190, 320, 22); g.fillStyle = '#ffe9b0'; g.fillText('UNDERGROUND LINES', 160, 207);
}, { smooth: true });
let board = null; const lineBoard = (scene, x, y, z, w) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 212 / 320), new THREE.MeshBasicMaterial({ map: board ||= boardTexture() })); m.position.set(x, y, z); scene.add(m); };
// Our own station sign: a coral six-sided badge with a big white U.
const badge = (x, y, z, r = 0.8) => [at(paint(new THREE.CylinderGeometry(r, r, 0.16, 6), '#ffffff'), x, y, z, Math.PI / 2), at(paint(new THREE.CylinderGeometry(r * 0.88, r * 0.88, 0.2, 6), '#f0604a'), x, y, z, Math.PI / 2), box(r * 0.2, r * 0.78, 0.26, '#ffffff', x - r * 0.33, y + r * 0.07, z), box(r * 0.2, r * 0.78, 0.26, '#ffffff', x + r * 0.33, y + r * 0.07, z), box(r * 0.86, r * 0.22, 0.26, '#ffffff', x, y - r * 0.36, z)];
// A ticket machine
const machine = (x, z) => [box(1, 1.75, 0.6, '#f0604a', x, 0.87, z), box(0.72, 0.46, 0.1, '#16324a', x, 1.3, z + 0.28), box(0.5, 0.08, 0.12, '#8ff0a0', x, 1.38, z + 0.28), box(0.34, 0.08, 0.12, '#ffe27a', x - 0.08, 1.24, z + 0.28), box(0.42, 0.12, 0.14, '#1c1018', x, 0.86, z + 0.28), box(1.06, 0.14, 0.66, '#ffffff', x, 1.8, z)];

// The steps down from the street, under a big front wall with the station's name on it.
export function buildEntrances(scene, solids, plate) {
  for (const s of STATIONS.filter(q => q.open)) { plate(scene, s.x, 2.1, -75.18, 5.6, 0.8)(s.name.toUpperCase(), '#2f6f48', '#ffe9b0'); for (const x of [-11, 11]) plate(scene, s.x + x, 2.9, -65.32, 2.1, 0.42)(s.name.toUpperCase(), '#2f6f48', '#ffffff'); }
  for (const s of STATIONS.filter(q => !q.open)) {
    const p = [], W = 2.75, D = 5; for (const k of [-1, 1]) p.push(box(0.3, 1, D, '#2f6f8f', k * W, 0.5, -D / 2), box(0.44, 0.12, D + 0.1, '#f4ead2', k * W, 1.03, -D / 2), box(0.5, 1.5, 0.5, '#22364e', k * W, 0.75, 0), box(0.6, 0.14, 0.6, '#ffd34a', k * W, 1.55, 0));
    for (let i = 0; i < 12; i++) { const u = i / 11, c = '#' + [0xcf, 0xc4, 0xb0].map(v => Math.round(v * (1 - u) ** 1.25 + 15 * u).toString(16).padStart(2, '0')).join(''); p.push(box(W * 2 - 0.3, 0.03, 0.42, c, 0, 0.03, -0.2 - i * 0.405)); if (i < 9) p.push(box(W * 2 - 0.3, 0.035, 0.07, '#ffd34a', 0, 0.036, -0.03 - i * 0.405)); }
    for (const k of [-0.9, 0.9]) p.push(box(0.08, 0.08, 4.4, '#d8d4cc', k, 0.62, -2.3), box(0.08, 0.6, 0.08, '#d8d4cc', k, 0.3, -0.2), box(0.08, 0.6, 0.08, '#d8d4cc', k, 0.3, -2.4));
    // The front wall, in the colours of the lines that stop here
    p.push(box(11, 3.5, 0.4, '#e8e2d0', 0, 1.75, -D - 0.2), box(11.1, 0.7, 0.44, '#2f6f8f', 0, 0.35, -D - 0.2), box(11.3, 0.22, 0.6, '#22364e', 0, 3.55, -D - 0.2)); linesOf(s).forEach((l, i) => p.push(box(11.04, 0.14, 0.46, l.colour, 0, 0.84 + i * 0.16, -D - 0.2))); p.push(box(W * 2 - 0.3, 1.5, 0.3, '#0f0d14', 0, 0.75, -D + 0.02));
    p.push(...badge(0, 4.5, -D - 0.15, 1.05), ...machine(-4.5, -D + 0.35), ...machine(-3.4, -D + 0.35), box(2.7, 1.86, 0.1, '#22364e', 4.15, 1.9, -D + 0.05));
    // A tall sign at the front of the yard, so you can spot it from the street
    const X = s.id === 'central' ? 4.4 : s.x < 0 ? -6.2 : 6.2; p.push(tube(0.09, 0.11, 4.2, 7, '#22364e', X, 2.1, 4.2), ...badge(X, 4.3, 4.2, 0.8), box(1.9, 0.42, 0.14, '#22364e', X, 3.2, 4.2));
    meshOf(scene, p, s.x, s.z); solids.rect(s.x - W - 0.2, s.z - D, s.x + W + 0.2, s.z - 0.02); solids.rect(s.x - 5.5, s.z - D - 0.6, s.x + 5.5, s.z - D); solids.rect(s.x - 5.05, s.z - D, s.x - 2.9, s.z - D + 0.7); solids.circle(s.x + X, s.z + 4.2, 0.2);
    plate(scene, s.x, 2.72, s.z - D + 0.03, 4.9, 0.95)(s.name.toUpperCase(), '#22364e', '#ffe9b0'); plate(scene, s.x + X, 3.2, s.z + 4.29, 1.8, 0.36)('UNDERGROUND', '#22364e', '#ffffff'); plate(scene, s.x - 3.95, 2.72, s.z - D + 0.03, 2, 0.5)('TICKETS', '#f0604a', '#ffffff'); lineBoard(scene, s.x + 4.15, 1.9, s.z - D + 0.11, 2.55);
  }
}

export class Underground {
  constructor(scene, solids, crowd, inside, renderer, plate, hooks) {
    Object.assign(this, { crowd, inside, hooks }); this.trip = null; this.panel = $('tube'); this.riders = []; this.chat = 4; renderer.localClippingEnabled = true;
    // The platform
    const wall = { wall: ['#e8e2d0', '#dfd8c4'], dado: '#2f6f8f', rail: '#22364e', low: '#2f6f8f', cap: '#f4ead2' }, p = inside.shell(F, wall, wall, { door: true, x1: X1 }); inside.ground(F, -0.35, '#1b1820');
    p.push(box(X1 - X0, 0.12, SOUTH - EDGE, '#cfc6b4', MID, -0.05, (SOUTH + EDGE) / 2), box(X1 - X0, 0.03, 0.28, '#ffd34a', MID, 0.02, EDGE + 0.5), box(X1 - X0, 0.05, 0.3, '#f4ead2', MID, 0.02, EDGE + 0.12), box(X1 - X0, 0.04, 4, '#3a353c', MID, -0.02, F.N + 2.05));
    for (let x = X0 + 1; x < X1; x += 2) for (let z = EDGE + 2; z < SOUTH; z += 2) p.push(box(0.96, 0.02, 0.96, '#c2b8a4', x, 0.02, z)); for (let x = X0 + 0.5; x < X1; x += 0.9) p.push(box(0.3, 0.05, 2.9, '#5a4636', x, 0.01, F.N + 2)); for (const z of [1.2, 2.8]) p.push(box(X1 - X0, 0.1, 0.1, '#b4bac4', MID, 0.06, F.N + z));
    p.push(box(0.12, 2.5, 3.5, '#0f0d14', X0 + 0.2, 1.25, F.N + 2), box(1.3, 2.75, 3.9, '#8a4a38', X1 + 0.6, 1.3, F.N + 2), box(0.1, 2.4, 3.3, '#0f0d14', X1 - 0.06, 1.2, F.N + 2));
    for (const [x, z] of [[9.4, 11.2], [13, 11.2], [20.5, 11.2], [24.1, 11.2]]) { p.push(...moved([box(2.1, 0.12, 0.6, '#c8402f', 0, 0.46, 0), box(2.1, 0.5, 0.1, '#c8402f', 0, 0.78, 0.3), box(0.12, 0.44, 0.5, '#2f3a4a', -0.8, 0.22, 0), box(0.12, 0.44, 0.5, '#2f3a4a', 0.8, 0.22, 0)], X0 + x, F.N + z)); solids.rect(X0 + x - 1.05, F.N + z - 0.3, X0 + x + 1.05, F.N + z + 0.36); }
    p.push(...moved([box(0.9, 1.7, 0.6, '#2f6f8f', 0, 0.85, 0), box(0.62, 0.42, 0.1, '#8ff0a0', 0, 1.25, 0.28), box(0.4, 0.1, 0.12, '#1c1018', 0, 0.85, 0.28), box(0.94, 0.12, 0.64, '#ffd34a', 0, 1.74, 0)], X0 + 1.2, F.N + 6.4)); solids.rect(X0 + 0.7, F.N + 6.05, X0 + 1.7, F.N + 6.75);
    meshOf(scene, p); solids.rect(X0 - 1, F.N, X1 + 1, EDGE + 0.1); this.name = [-9, 0, 9].map(x => plate(scene, MID + x, 2.02, F.N + 0.2, 4.6, 0.72)); this.bands = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0 - 0.4, 0.09, 0.04), new THREE.MeshBasicMaterial()); m.position.set(MID, 1.5 - i * 0.12, F.N + 0.2); scene.add(m); return m; });
    const q = [...badge(MID - 4.5, 2.05, F.N + 0.2, 0.5), ...badge(MID + 4.5, 2.05, F.N + 0.2, 0.5)]; for (const x of [6.4, 17.4]) q.push(tube(0.07, 0.07, 2.5, 7, '#22364e', X0 + x - 1.3, 1.25, F.N + 11.6), tube(0.07, 0.07, 2.5, 7, '#22364e', X0 + x + 1.3, 1.25, F.N + 11.6), box(2.9, 1.95, 0.1, '#22364e', X0 + x, 1.75, F.N + 11.6)); meshOf(scene, q); for (const x of [6.4, 17.4]) { lineBoard(scene, X0 + x, 1.75, F.N + 11.67, 2.75); solids.rect(X0 + x - 1.4, F.N + 11.5, X0 + x + 1.4, F.N + 11.75); }
    plate(scene, X0 + 3.5, 2.2, F.N + 11.9, 2.1, 0.5)('WAY OUT', '#ffd34a', '#22364e'); meshOf(scene, [tube(0.06, 0.06, 2.4, 6, '#22364e', X0 + 2.5, 1.2, F.N + 11.84), tube(0.06, 0.06, 2.4, 6, '#22364e', X0 + 4.5, 1.2, F.N + 11.84)]); solids.circle(X0 + 2.5, F.N + 11.84, 0.1); solids.circle(X0 + 4.5, F.N + 11.84, 0.1);
    // The trains, hidden wherever they're outside the station. One is underground, the other runs through Greenside.
    this.trains = [[X0 + 0.26, X1 - 0.12, MID, F.N + 2, '#d8432f'], [TUNNELS[0], TUNNELS[1], 0, TRACK_Z, '#3f8f5a']].map(([from, to, x, z, paintwork]) => {
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true, clippingPlanes: [new THREE.Plane(new THREE.Vector3(1, 0, 0), -from), new THREE.Plane(new THREE.Vector3(-1, 0, 0), to)] }), t = [], left = [], right = [];
      for (const c of [-10.05, -3.35, 3.35, 10.05]) {
        t.push(box(6.5, 0.3, 2.3, '#2b2a32', c, 0.3, 0), box(6.5, 1.05, 2.5, paintwork, c, 0.95, 0), box(6.5, 0.16, 2.54, '#ffe27a', c, 1.02, 0), box(6.5, 0.75, 2.46, '#f4ead2', c, 1.82, 0), box(6.4, 0.22, 2.2, '#d9d2c0', c, 2.28, 0)); for (const x of [-2.75, 0, 2.75]) t.push(box(0.95, 0.5, 2.52, '#5f8fa8', c + x, 1.82, 0));
        for (const x of [-1.45, 1.45]) { t.push(box(1.2, 1.7, 2.59, '#2a1f2a', c + x, 1.3, 0)); left.push(box(0.58, 1.68, 0.06, '#ffd34a', c + x - 0.29, 1.3, 1.3), box(0.34, 0.5, 0.08, '#5f8fa8', c + x - 0.29, 1.75, 1.3)); right.push(box(0.58, 1.68, 0.06, '#ffd34a', c + x + 0.29, 1.3, 1.3), box(0.34, 0.5, 0.08, '#5f8fa8', c + x + 0.29, 1.75, 1.3)); }
      }
      t.push(box(0.1, 0.8, 1.9, '#5f8fa8', 13.32, 1.75, 0), box(0.1, 0.2, 0.3, '#fff3b0', 13.33, 0.85, 0.8), box(0.1, 0.2, 0.3, '#fff3b0', 13.33, 0.85, -0.8));
      const g = new THREE.Group(); [g.body, g.left, g.right] = [t, left, right].map(q => { const m = new THREE.Mesh(clean(q), mat); m.frustumCulled = false; g.add(m); return m; }); g.position.set(x, 0, z); g.visible = false; scene.add(g); return g;
    }); this.train = this.trains[0];
    $('tubedone').addEventListener('click', () => this.show(false)); this.panel.addEventListener('click', e => { if (e.target === this.panel) this.show(false); });
  }
  get here() { const a = this.inside.at, p = this.inside.runner.pos; if (a) return a.b.kind === 'station' ? a.b : null; return p.z < -64.6 && p.z > -71 && STATIONS.find(s => s.open && Math.abs(p.x - s.x) < 14) || null; }
  near(p) { const h = this.here; return !!h && !this.trip && !this.inside.runner.ride && p.z < (h.open ? -67.2 : EDGE + 2.6); }
  get locked() { return !!this.trip; }
  get aboard() { return !!this.trip && this.trip.t > T.arrives + 0.55; }

  // Somebody has come down the steps
  arrive() {
    const b = this.here; if (!b) return; for (const say of this.name) say(b.name.toUpperCase(), '#22364e', '#ffe9b0'); const L = linesOf(b); this.bands.forEach((m, i) => { m.visible = !!L[i]; if (L[i]) m.material.color.set(L[i].colour); }); this.train.visible = false;
    for (const [x, z, sit] of [[9, 10.7, 1], [13.2, 10.7, 1], [20.2, 10.7, 1], [11, 6.2, 0], [5.6, 5.8, 0], [22.6, 6, 0]]) this.inside.people.push(this.crowd.add(this.crowd.anyone(), X0 + x, F.N + z, { staff: true, sitting: !!sit, yaw: Math.PI }));
  }
  // The ticket machines up in the street
  byMachine(p) { return STATIONS.find(s => !s.open && Math.hypot(p.x - s.x + 3.95, p.z - s.z + 3.6) < 1.5) || null; }
  show(on) {
    this.panel.hidden = !on; if (!on) return; this.hooks.opened(); const H = this.hooks, list = $('tubelist'), from = this.here, at = from || this.byMachine(this.inside.runner.pos), left = H.goalsLeft(); list.replaceChildren(); $('tubename').textContent = at ? at.name : 'Underground'; $('tubemap').innerHTML = lineMap(at);
    $('lobster').hidden = !H.card(); const say = $('tubesay'), note = $('tubenote'); note.textContent = '';
    if (!H.card()) {
      say.textContent = left ? `You need a Lobster card to travel. Finish ${left} more goal${left > 1 ? 's' : ''} to get yours.` : 'You\'ve earned your Lobster card! It\'s free.';
      if (!left) { const b = document.createElement('button'); b.type = 'button'; b.className = 'blue'; b.textContent = 'Get my Lobster card'; b.addEventListener('click', () => { H.give(); this.show(true); }); list.append(b); } return;
    }
    if (!from) { say.textContent = 'Your Lobster card is ready. Go down the steps to catch a train.'; return; }
    say.textContent = 'Where to?';
    for (const s of STATIONS) { if (s === from) continue; const b = document.createElement('button'), i = document.createElement('i'), n = document.createElement('span'), m = document.createElement('small'), c = document.createElement('b'), f = fare(from, s), l = lineFor(from, s) || { name: 'One change', colour: '#8a919c' }; b.type = 'button'; i.style.background = l.colour; n.textContent = s.name; m.textContent = l.name; n.append(m); c.textContent = '£' + f; b.append(i, n, c); b.disabled = !H.afford(f); b.addEventListener('click', () => { if (!this.trip && H.pay(f)) { this.show(false); this.go(s); } }); list.append(b); }
    note.textContent = STATIONS.some(s => s !== from && !H.afford(fare(from, s))) ? 'Short of change? Running there is free.' : 'Fares come off your Lobster card, out of your own money.';
  }
  go(to) { const from = this.here, open = !!from.open; this.trip = { to, t: 0, did: 0, open, mid: open ? from.x : MID, z: open ? TRACK_Z : F.N + 2, run: open ? 105 : 32 }; this.train = this.trains[open ? 1 : 0]; this.train.visible = true; this.hooks.coming(); }
  // Step off at the other end, when you got on out in the open.
  stepOff(to) { const I = this.inside, R = I.runner; R.pos.set(to.x, 0, to.z + 1.5); R.yaw = 0; R.vel.set(0, 0, 0); R.still = 0; R.path = null; I.dog.pos.set(to.x + 0.7, 0, to.z + 1.8); I.dog.vel.set(0, 0, 0); I.dog.trail.length = 0; I.camera.ahead.set(0, 0, 0); I.camera.focus.set(R.pos.x, 0.6, R.pos.z); I.camera.place(); }
  update(dt) {
    const q = this.trip; if (!q) { if (this.here && !this.panel.hidden && this.inside.busy) this.show(false); return; }
    q.t += dt; const A = T.arrives, stop = A + 0.5, shut = A + 1.1, off = shut + 0.5, away = off + T.leaves, ease = u => 1 - (1 - u) * (1 - u), in1 = Math.min(1, q.t / A), out = Math.max(0, Math.min(1, (q.t - off) / T.leaves));
    this.train.position.x = q.mid - q.run * (1 - ease(in1)) + q.run * out * out; const open = q.t < A ? 0 : q.t < stop ? (q.t - A) / 0.5 : q.t < shut ? 1 : Math.max(0, 1 - (q.t - shut) / 0.4); this.train.left.position.x = -0.5 * open; this.train.right.position.x = 0.5 * open;
    // While you're on the train, you travel along under it, shadow and all.
    if (this.aboard && !this.inside.busy && (q.open ? q.did < 4 : this.inside.at)) { const R = this.inside.runner.pos, D = this.inside.dog; R.set(q.mid, 0, q.z); D.pos.set(q.mid + 0.5, 0, q.z); D.vel.set(0, 0, 0); D.trail.length = 0; }
    if (q.did === 0 && q.t > A) { q.did = 1; this.hooks.doors(); } if (q.did === 1 && q.t > off) { q.did = 2; this.hooks.leaving(q.to); }
    if (q.open && q.did >= 2) { const c = this.inside.cover; if (q.did === 2 && q.t > away - 0.2) { q.did = 3; c.classList.add('on'); } if (q.did === 3 && q.t > away + 0.2) { q.did = 4; this.stepOff(q.to); } if (q.did === 4 && q.t > away + 0.4) { c.classList.remove('on'); this.trip = null; this.train.visible = false; this.hooks.there(q.to); } return; }
    if (q.did === 2 && q.t > away - 0.2) { q.did = 3; this.inside.at.b = q.to; this.inside.go(null, 0, 'door'); }
    if (q.did === 3 && !this.inside.at) { this.trip = null; this.train.visible = false; this.hooks.there(q.to); }
  }
}
