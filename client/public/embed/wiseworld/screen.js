// Everything flat on top of the game: the money, "Full", the sound button and the sounds.
import { SETTINGS as S } from './settings.js';
import { HOME, STREETS, PARK, MARKET, PLAZA, BUILDINGS, ROOMS, MACHINES, STATIONS, YARDS, GREEN, WILD, ALLEYS } from './places.js';
import { KIT } from './vehicles.js';
import { EXITS } from './exits.js';

import { lineMap } from './underground.js';
import { PATHS, CLEARINGS } from './woods.js';
import { mapTone, onSeason, season } from './seasons.js';
import { WATER, ISLE, DOCKS } from './lake.js';
import { PITCH, TRACK, LAKE, POND, HOLES } from './green.js';
const $ = id => document.getElementById(id);

// Words that hang over things in the world: names, speech, orders and prices.
// They are ordinary page text, so they stay sharp however chunky the picture is.
export class Labels {
  constructor(el) { this.el = el; this.all = new Map(); }
  begin() { for (const l of this.all.values()) l.used = false; }
  put(key, style, at, words, icon = '') {
    let l = this.all.get(key);
    if (!l) { const e = document.createElement('div'); this.el.append(e); l = { e, style: '', words: null, icon: null }; this.all.set(key, l); }
    l.used = true; if (l.hidden) { l.e.hidden = false; l.hidden = false; }
    if (l.style !== style) { l.e.className = 'tag ' + style; l.style = style; }
    if (l.words !== words || l.icon !== icon) { l.e.replaceChildren(); for (const k of icon ? icon.split('|') : []) { const i = document.createElement('i'); i.className = k; l.e.append(i); } for (const w of String(words).split('\n')) if (w) { const s = document.createElement('span'); s.textContent = w; l.e.append(s); } l.words = words; l.icon = icon; }
    l.e.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px) translate(-50%,-100%)`;
  }
  end() { for (const l of this.all.values()) if (!l.used && !l.hidden) { l.e.hidden = true; l.hidden = true; } }
}

// Places on the map you can ask the way to.
const TINT = { pets: '#4fae7a', warehouse: '#ffb020', cops: '#3f6fd0', little: '#ff8a1f', wiserose: '#f0567f', butcher: '#c8402f', rice: '#2f6fc9', pizza: '#4fae4a', burger: '#8a4fe0', fries: '#3aa59d', station: '#ffd34a', cafe: '#2f7f58', sneakers: '#2f6fb8', designer: '#3b2450', home: '#d9743c', rides: '#e0a52a', fire: '#c8402f', super: '#3fa35a', bakery: '#e88aa6', bank: '#b9ae94', cinema: '#8a2f4a', school: '#b5623a', hospital: '#8fc4d8', library: '#9a6a3a', hotel: '#d8b46a', flats: '#7fa8b0', gym: '#4a4f5c', fun: '#a04fd0', tech: '#2bb0c0', sports: '#ff7a2e', o1: '#5aa9d6', o2: '#b8684a', o3: '#4a6a90', o4: '#5fae9f', o5: '#b8684a', o6: '#4a6a90' };
export const SPOTS = [
  { id: 'home', name: 'Your building', x: HOME.stand.x, z: HOME.stand.z },
  ...['cafe', 'bank', 'sneakers', 'designer', 'rides', 'tech', 'sports', 'library', 'burger', 'fries', 'pizza', 'rice', 'butcher', 'little', 'wiserose', 'warehouse', 'gym', 'pets'].map(id => ({ id, name: ROOMS[id].name, x: ROOMS[id].door, z: ROOMS[id].z1 + 1 })),
  { id: 'market', name: 'Market', x: 33, z: -3 }, { id: 'square', name: 'Square', x: 0, z: 4 }, { id: 'park', name: 'Park', x: -51, z: 0 }, { id: 'sea', name: 'Seafront', x: 0, z: 51.5 }, { id: 'plaza', name: 'Office plaza', x: 82, z: -3 }, { id: 'pitch', name: 'Football pitch', x: 201, z: -44 }, { id: 'golf', name: 'Golf course', x: 240, z: -10 }, { id: 'track', name: 'Bike track', x: 199, z: 4.6 }, { id: 'meadow', name: 'Meadow', x: 230, z: 36 }, { id: 'mill', name: 'Sawmill and woods', x: -143.5, z: -28.6 }, { id: 'marina', name: 'Marina and lake', x: 302, z: -16.2 },
  ...STATIONS.map(s => ({ id: 'station', name: s.name + ' station', x: s.stand.x, z: s.stand.z + 0.6 })),
  ...EXITS.map(e => ({ id: e.id, name: e.name, x: e.x, z: e.z })),
  ...BUILDINGS.filter(b => !b.no && b !== HOME).map(b => ({ id: b.id, name: b.name, x: b.stand.x, z: b.stand.z })),
];
const SHORT = { cops: 'Police', butcher: 'Butcher', rice: 'Rice', pizza: 'Pizza', burger: 'Burgers', fries: 'Fries', sneakers: 'Sneakers', designer: 'Designer', super: 'Shop', fire: 'Fire', fun: 'Arcade', flats: 'Flats', rides: 'Rides', home: 'Home', tech: 'Tech', sports: 'Sports', library: 'Library' }, MX = 254, MW = 674;
const LAND = { market: '#d2b88a', square: '#d2b88a', park: '#7cba55', sea: '#46b9d6', plaza: '#d2b88a', works: '#ff8f2e', bridge: '#d8433a', police: '#3f7fff', pitch: '#6fbf49', golf: '#7ecb55', track: '#c08a55', meadow: '#7cba55', mill: '#4a7a33', marina: '#3f8fb0' };

// The town map. Tap a place, on the map or in the list, and the arrow shows you the way.
export class TownMap {
  constructor(hooks) {
    this.panel = $('map'); this.cv = $('mapcv'); this.list = $('maplist'); this.rides = $('maprides');
    $('mapbtn').addEventListener('click', () => { hooks.opened(); this.show(this.panel.hidden); }); $('mapdone').addEventListener('click', () => this.show(false));
    this.panel.addEventListener('click', e => { if (e.target === this.panel) this.show(false); });
    $('maplines').innerHTML = lineMap(null);
    const go = s => { hooks.go(s); this.show(false); };
    for (const s of SPOTS) { const b = document.createElement('button'); b.type = 'button'; const i = document.createElement('i'); i.style.background = TINT[s.id] || LAND[s.id] || '#c9785a'; b.append(i, s.name); b.addEventListener('click', () => go(s)); this.list.append(b); }
    this.cv.addEventListener('click', e => { const r = this.cv.getBoundingClientRect(), x = (e.clientX - r.left) / this.k - MX, z = (e.clientY - r.top) / this.k - 87; const s = [...SPOTS].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; if (Math.hypot(s.x - x, s.z - z) < 14) go(s); });
    this.hooks = hooks; this.fullMap(go);
  }
  // The full-screen map: drag to move, pinch or use the buttons to zoom, tap a place to go there.
  fullMap(go) {
    const P = this.full = $('fullmap'), cv = this.fcv = $('fullcv'), v = this.view = { x: 0, z: 0, k: 2.4 }, held = new Map(), W = () => (this.turned ? cv.clientHeight : cv.clientWidth), H = () => (this.turned ? cv.clientWidth : cv.clientHeight), at = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return this.turned ? [y, r.width - x] : [x, y]; }; let moved = 0, gap = 0; this.turned = false;
    const open = on => { P.hidden = !on; this.turned = false; if (on) { v.k = 2.4; this.centre = true; held.clear(); } }; this.openFull = open; $('mapfull').addEventListener('click', () => open(true)); $('fulldone').addEventListener('click', () => open(false));
    const least = () => Math.min((W() - (this.turned ? 160 : 0)) / MW, H() / 150), zoom = (n, px = W() / 2, py = H() / 2) => { const k = Math.max(least(), Math.min(9, v.k * n)), wx = v.x + (px - W() / 2) / v.k, wz = v.z + (py - H() / 2) / v.k; v.x = wx - (px - W() / 2) / k; v.z = wz - (py - H() / 2) / k; v.k = k; this.hold(); };
    this.hold = () => { const w = W() / v.k / 2, h = H() / v.k / 2, lim = (q, a, b, s) => (b - a < s * 2 ? (a + b) / 2 : Math.max(a + s, Math.min(b - s, q))); v.x = lim(v.x, -MX, MW - MX, w); v.z = lim(v.z, -87, 66, h); };
    $('fullin').addEventListener('click', () => zoom(1.5)); $('fullout').addEventListener('click', () => zoom(1 / 1.5)); $('fullme').addEventListener('click', () => { this.turned = false; $('fullhint').textContent = 'Drag to look round. Tap a place to go there.'; v.k = Math.max(v.k, 2.4); this.centre = true; }); $('fullall').addEventListener('click', () => { this.turned = cv.clientHeight > cv.clientWidth; $('fullhint').textContent = this.turned ? 'Turn your phone sideways. Tap a place to go there.' : 'Tap a place to go there.'; zoom(0.01); });
    cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ } if (!held.size) moved = 0; held.set(e.pointerId, at(e)); gap = 0; });
    cv.addEventListener('pointermove', e => { const was = held.get(e.pointerId); if (!was) return; const now = at(e); held.set(e.pointerId, now); if (held.size === 1) { moved += Math.hypot(now[0] - was[0], now[1] - was[1]); v.x -= (now[0] - was[0]) / v.k; v.z -= (now[1] - was[1]) / v.k; this.hold(); } else { moved = 99; const [a, b] = [...held.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap > 10) zoom(d / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = d; } });
    const up = e => { if (!held.delete(e.pointerId)) return; gap = 0; if (e.type === 'pointerup' && moved < 9 && !held.size) { const [px, py] = at(e), x = v.x + (px - W() / 2) / v.k, z = v.z + (py - H() / 2) / v.k, s = [...SPOTS].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; if (Math.hypot(s.x - x, s.z - z) * v.k < Math.max(34, 12 * v.k)) { open(false); go(s); } } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.18 : 1 / 1.18, ...at(e)); }, { passive: false });
  }
  drawFull(you, aim, jobs, rides) {
    const cv = this.fcv, v = this.view, cw = cv.clientWidth, ch = cv.clientHeight, w = this.turned ? ch : cw, h = this.turned ? cw : ch, dpr = Math.min(2, window.devicePixelRatio || 1); if (!w || !h) return; if (this.centre) { this.centre = false; v.x = you.x; v.z = you.z; } this.hold(); if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
    const g = cv.getContext('2d'), k = v.k, X = x => (x - v.x) * k + w / 2, Z = z => (z - v.z) * k + h / 2; g.setTransform(dpr, 0, 0, dpr, 0, 0); if (this.turned) { g.translate(cw, 0); g.rotate(Math.PI / 2); } g.fillStyle = mapTone('#5f9a3c'); g.fillRect(0, 0, w, h); g.fillStyle = '#46b9d6'; if (Z(60) < h) g.fillRect(0, Z(60), w, h); this.paint(g, X, Z, k, w, Math.max(13, Math.min(24, 9 + k * 3.2)), you, aim, jobs, rides, true);
  }
  show(on) {
    if (!on) this.full.hidden = true; $('mapname').textContent = `Town map: ${(season.name || '').toLowerCase()}`;

    this.panel.hidden = !on; if (!on) return; this.jump = true; const mine = this.hooks.rides(); this.rides.replaceChildren();
    for (const id of mine) { const b = document.createElement('button'); b.type = 'button'; b.textContent = `Bring my ${KIT[id].name.toLowerCase()}`; b.addEventListener('click', () => { this.hooks.call(id); this.show(false); }); this.rides.append(b); }
    this.rides.hidden = !mine.length;
  }
  // The ground, roads and buildings, without any words.
  ground(g, X, Z, k) {
    const R = (r, c) => { g.fillStyle = mapTone(c); g.fillRect(X(r[0]), Z(r[1]), (r[2] - r[0]) * k, (r[3] - r[1]) * k); };
    R([-290, -130, 480, 130], '#5f9a3c'); R([WILD.woods.x0, WILD.woods.z0, WILD.woods.x1, WILD.woods.z1], '#4a7a33'); R([WILD.lake.x0, WILD.lake.z0, WILD.lake.x1, WILD.lake.z1], '#7cba55'); R([GREEN.x0, GREEN.z0, GREEN.x1, GREEN.z1], '#7cba55'); R([-290, 53, 480, 56], '#ecd48f'); R([-290, 56, 480, 130], '#46b9d6'); R(PARK, '#7cba55'); R(MARKET, '#d2b88a'); R(PLAZA, '#d2b88a'); R([-15, -15, 15, 15], '#d2b88a');
    for (const [a, b] of [[[296, 15, 480, 27], [171.5, 17.5, 480, 24.5]], [[64, 53, 72, 64], [64.6, 50, 71.4, 64]]]) { R(a, '#cdc1ab'); R(b, '#74737e'); }
    for (const s of STREETS) R(s, '#cdc1ab'); for (const [a, b, c, d] of STREETS) R(c - a > d - b ? [a + 2.5, b + 2.5, c - 2.5, d - 2.5] : [a + 2.5, b - 2.6, c - 2.5, d + 2.6], '#74737e');
    for (const y of [...YARDS, ...ALLEYS]) R(y, '#d2b88a'); g.lineCap = g.lineJoin = 'round'; for (const q of PATHS) { g.strokeStyle = q.muddy ? '#8a6440' : '#a98356'; g.lineWidth = Math.max(1.5, q.w * k); g.beginPath(); q.line.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); } g.lineCap = 'butt'; g.lineJoin = 'miter'; for (const [x, z, r] of CLEARINGS) { g.fillStyle = mapTone('#74b04c'); g.beginPath(); g.arc(X(x), Z(z), r * k, 0, 7); g.fill(); } g.fillStyle = '#46b9d6'; g.beginPath(); g.ellipse(X(WATER.x), Z(WATER.z), WATER.a * k, WATER.b * k, 0, 0, 7); g.fill(); g.fillStyle = mapTone('#7cc455'); g.beginPath(); g.arc(X(ISLE.x), Z(ISLE.z), ISLE.r * k, 0, 7); g.fill(); for (const d of DOCKS) R(d.planks, '#b97c40');
    R([PITCH.x0, PITCH.z0, PITCH.x1, PITCH.z1], '#5aa538'); g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1, k * 0.5); g.strokeRect(X(PITCH.x0 + 1), Z(PITCH.z0 + 1), 32 * k, 18 * k); R([174, 37.2, 296, 39.8], '#d8c39a'); R([229, -64, 231.6, 53], '#d8c39a'); R([GREEN.x0, -74.4, GREEN.x1, -70.8], '#8f8678');
    g.strokeStyle = '#c08a55'; g.lineWidth = 9 * k; g.beginPath(); g.ellipse(X(TRACK.x), Z(TRACK.z), 19 * k, 10.3 * k, 0, 0, 7); g.stroke(); for (const h of HOLES) { g.strokeStyle = '#a4e07c'; g.lineCap = 'round'; g.lineWidth = 7 * k; g.beginPath(); g.moveTo(X(h.tee[0]), Z(h.tee[1])); g.lineTo(X(h.cup[0]), Z(h.cup[1])); g.stroke(); g.lineCap = 'butt'; }
    for (const q of BUILDINGS) { const e = q.faces === 'e'; R(e ? [q.x - q.d, q.z - q.w / 2, q.x, q.z + q.w / 2] : [q.x - q.w / 2, q.z - q.d, q.x + q.w / 2, q.z], TINT[q.id] || '#c9785a'); }
    g.fillStyle = '#46b9d6'; for (const [x, z, r] of [[0, 0, 2.7], [-57.6, -8, 3.8], [LAKE.x, LAKE.z, LAKE.r], [POND.x, POND.z, POND.r]]) { g.beginPath(); g.arc(X(x), Z(z), r * k, 0, 7); g.fill(); }
    return R;
  }
  rooms(g, X, Z, R, k) {
    for (const [id, r] of Object.entries(ROOMS)) { R([r.x0, r.z0, r.x1, r.z1], TINT[id]); g.fillStyle = '#fff1cf'; g.fillRect(X(r.door - 1.4), Z(r.z1) - 1, 2.8 * k, 2); }
    for (const s of STATIONS) { const q = Math.max(3, k * 2); g.fillStyle = '#ffd34a'; g.strokeStyle = '#22364e'; g.lineWidth = Math.max(1, k * 0.7); g.beginPath(); g.moveTo(X(s.x), Z(s.z - 1.5) - q); g.lineTo(X(s.x) + q, Z(s.z - 1.5)); g.lineTo(X(s.x), Z(s.z - 1.5) + q); g.lineTo(X(s.x) - q, Z(s.z - 1.5)); g.closePath(); g.fill(); g.stroke(); }
    for (const m of MACHINES) { g.fillStyle = '#ffd34a'; g.strokeStyle = '#1f4a8a'; g.lineWidth = Math.max(1, k * 0.5); g.beginPath(); g.arc(X(m.x), Z(m.z), Math.max(2.2, k * 1.4), 0, 7); g.fill(); g.stroke(); }
  }
  draw(you, aim, jobs, rides) {
    if (this.panel.hidden) return; if (!this.full.hidden) { this.drawFull(you, aim, jobs, rides); return; }
    const w = this.cv.clientWidth, k = this.k = w / MW, h = Math.round(150 * k), dpr = Math.min(3, window.devicePixelRatio || 1); if (this.cv.width !== Math.round(w * dpr)) { this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); this.cv.style.height = h + 'px'; }
    const g = this.cv.getContext('2d'), X = x => (x + MX) * k, Z = z => (z + 87) * k; g.setTransform(dpr, 0, 0, dpr, 0, 0); this.paint(g, X, Z, k, w, Math.max(12, Math.min(19, w / 30)), you, aim, jobs, rides, false);
    if (this.jump) { this.jump = false; const s = this.cv.parentElement; s.scrollLeft = X(you.x) - s.clientWidth / 2; }
  }
  paint(g, X, Z, k, w, u, you, aim, jobs, rides, big) {
    const R = this.ground(g, X, Z, k); this.rooms(g, X, Z, R, k); g.textAlign = 'center'; g.textBaseline = 'middle';
    // Names, most useful first. One that would land on another is nudged up or down, or left out (it's still in the list).
    const taken = [], word = (t, x, z, size, c = '#fff8e6', must = false) => {
      g.font = `${size}px VT323, monospace`; g.lineWidth = 3; g.strokeStyle = '#2a1410'; const half = g.measureText(t).width / 2 + 2, px = big ? X(x) : Math.max(half, Math.min(w - half, X(x))), tall = size * 0.36;
      for (const off of [0, -size * 0.75, size * 0.75]) { const py = big ? Z(z) + off : Math.max(tall + 1, Z(z) + off), box = [px - half, py - tall, px + half, py + tall]; if (!must && taken.some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue; taken.push(box); g.strokeText(t, px, py); g.fillStyle = c; g.fillText(t, px, py); return; }
    };
    word('Home', HOME.x, HOME.z - 5, u * 1.1);
    for (const id of ['cafe', 'designer', 'sneakers', 'bank', 'library', 'rides', 'tech', 'sports', 'little', 'wiserose', 'burger', 'fries', 'pizza', 'rice', 'butcher', 'warehouse', 'gym', 'pets']) { const r = ROOMS[id]; word(SHORT[id] || r.name, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, u * 1.1, jobs.includes(id) ? '#8ff0a0' : '#fff8e6'); }
    if (big) { word('Sawmill', -143.5, -36, u); word('Cabin', -215, 7, u); word('Pool', -226, 36, u); word('Stones', -163, -60, u); word('Marina', 302, -20, u); word('Island', 363, -36, u); }
    word('Woods', -190, 8, u * 1.2); word('Lake', 335, -24, u * 1.2); word('Football', 201, -46, u); word('Golf', 262, -20, u); word('Bikes', 204, -10, u); word('Meadow', 248, 40, u);
    word('Park', -47, 1, u * 1.1); word('Market', 38.5, 1, u * 1.1); word('Plaza', 83, -4, u); word('Square', 0, 8, u * 1.1);
    for (const s of STATIONS) word(s.name, s.x, s.z + 6, u, '#ffe27a');
    for (const e of EXITS) word(e.id === 'bridge' ? 'Bridge' : 'Closed', e.x, e.z, u * 0.95, '#ffb0a0');
    const rank = q => (q.no ? 1 : q.kind === 'office' ? 2 : 0);
    for (const q of BUILDINGS.filter(b => b !== HOME && (!(b.no > 10) || (big && k > 3))).sort((a, b) => rank(a) - rank(b))) { const e = q.faces === 'e'; word(q.no || SHORT[q.id] || (q.kind === 'office' ? 'Offices' : q.name), e ? q.x - q.d / 2 : q.x, e ? q.z : q.z - q.d / 2, q.no ? u * 0.95 : u * 0.88); }
    for (const q of rides) { g.fillStyle = '#ffffff'; g.strokeStyle = '#2a1410'; g.lineWidth = 2; g.beginPath(); g.arc(X(q.x), Z(q.z), 4, 0, 7); g.fill(); g.stroke(); word(KIT[q.id].name, q.x, q.z + 5, u * 0.8, '#bfe8ff', true); }
    if (aim) { g.fillStyle = '#ffd34a'; g.strokeStyle = '#2a1410'; g.lineWidth = 2; g.beginPath(); g.arc(X(aim.x), Z(aim.z), 5, 0, 7); g.fill(); g.stroke(); }
    g.save(); g.translate(X(you.x), Z(you.z)); g.rotate(Math.PI - you.yaw); g.fillStyle = '#ff5f4a'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -9); g.lineTo(7, 7); g.lineTo(0, 3); g.lineTo(-7, 7); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
}

// The little see-through map in the corner. It is turned to match what you see, so up on the map is up on the screen.
export class MiniMap {
  constructor(map, cv) {
    const M = S.miniMap, K = this.K = 3; this.cv = cv; this.wait = 0; cv.style.width = cv.style.height = M.size + 'px'; cv.style.opacity = M.seeThrough;
    const b = this.base = document.createElement('canvas'), g = b.getContext('2d'), X = x => (x + 290) * K, Z = z => (z + 120) * K; b.width = 750 * K; b.height = 240 * K;
    onSeason(() => map.rooms(g, X, Z, map.ground(g, X, Z, K), K));
  }
  hit(x, y) { const r = this.cv.getBoundingClientRect(); return !this.cv.hidden && Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) < r.width / 2; }
  draw(dt, p, yaw, aim, rides, hide) {
    if (this.cv.hidden !== hide) this.cv.hidden = hide; if (hide || (this.wait -= dt) > 0) return; this.wait = 1 / 20;
    const M = S.miniMap, dpr = Math.min(2, window.devicePixelRatio || 1), n = Math.round(M.size * dpr), g = this.cv.getContext('2d'), k = M.size / M.metres, h = M.size / 2, T = Math.PI / 4; if (this.cv.width !== n) this.cv.width = this.cv.height = n;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, M.size, M.size); g.save(); g.beginPath(); g.arc(h, h, h - 2, 0, 7); g.clip();
    g.translate(h, h); g.rotate(T); g.scale(k / this.K, k / this.K); g.drawImage(this.base, -(p.x + 290) * this.K, -(p.z + 120) * this.K); g.restore();
    const spot = (q, r, c, edge) => { let x = ((q.x - p.x) - (q.z - p.z)) * k * Math.SQRT1_2, y = ((q.x - p.x) + (q.z - p.z)) * k * Math.SQRT1_2; const d = Math.hypot(x, y), m = h - 9; if (d > m) { if (!edge) return; x *= m / d; y *= m / d; } g.fillStyle = c; g.strokeStyle = '#2a1410'; g.lineWidth = 2; g.beginPath(); g.arc(h + x, h + y, r, 0, 7); g.fill(); g.stroke(); };
    for (const q of rides) spot(q, 3.5, '#ffffff'); if (aim) spot(aim, 5.5, '#ffd34a', true);
    g.save(); g.translate(h, h); g.rotate(Math.PI - yaw + T); g.fillStyle = '#ff5f4a'; g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -9); g.lineTo(7, 7); g.lineTo(0, 3); g.lineTo(-7, 7); g.closePath(); g.fill(); g.stroke(); g.restore();
    g.strokeStyle = '#d8b25a'; g.lineWidth = 2.5; g.beginPath(); g.arc(h, h, h - 2, 0, 7); g.stroke();
  }
}

// The names box. Anyone can be renamed at any time.
export class Names {
  constructor(state, hooks) {
    this.panel = $('names'); this.list = $('namelist'); const who = { player: 'You', dog: 'Your dog', cat: 'Your cat', fern: 'Runs the pet store', poppy: 'Runs the café', milo: 'Barista', nina: 'Waiter', jax: 'Sneaker boss', lola: 'Sells sneakers', theo: 'Sells sneakers', vivi: 'Designer boss', otis: 'Sells designer', clara: 'Sells designer', red: 'Racer', tess: 'Coder', joss: 'Nurse', gus: 'Builder', bea: 'Boss', penny: 'Runs the bank', wren: 'Librarian', zip: 'Races on foot', blaze: 'Races on wheels', duke: 'Burger Duke', dot: 'Dandy Fries', enzo: 'Pizza Shed', mei: 'Rice Pot', hank: 'Butcher', pip: 'Works at Little', rosa: 'Works at WiseRose', bram: 'Warehouse boss', spoke: 'Races on bikes', peel: 'Police', max: 'Runs the gym', ash: 'Runs the sawmill', nell: 'Runs the marina', ada: 'Sells electronics', bolt: 'Sells sports gear' };
    for (const [id, job] of Object.entries(who)) {
      const row = document.createElement('label'), a = document.createElement('span'), i = document.createElement('input');
      a.textContent = job; i.id = 'name-' + id; i.maxLength = S.names.longest; i.autocomplete = 'off'; i.spellcheck = false; i.enterKeyHint = 'done'; i.placeholder = S.names.first[id];
      i.addEventListener('input', () => { state.names[id] = i.value.trim().slice(0, S.names.longest) || S.names.first[id]; hooks.changed(); });
      i.addEventListener('blur', () => { i.value = state.names[id]; window.scrollTo(0, 0); }); i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); if (e.key === 'Escape') this.show(false); });
      row.append(a, i); this.list.append(row);
    }
    this.fill = () => { for (const id of Object.keys(who)) $('name-' + id).value = state.names[id]; };
    $('namesbtn').addEventListener('click', () => { hooks.opened(); this.show(this.panel.hidden); }); $('namesdone').addEventListener('click', () => this.show(false));
    this.panel.addEventListener('pointerdown', e => { if (e.target === this.panel) this.show(false); });
    const again = $('again'); let sure = -1e9;
    again.addEventListener('click', () => { if (performance.now() - sure < 4000) hooks.again(); else { sure = performance.now(); again.textContent = 'Tap again to wipe everything'; setTimeout(() => { again.textContent = 'Start a new game'; }, 4000); } });
  }
  show(on) { if (on) this.fill(); else if (document.activeElement) document.activeElement.blur(); this.panel.hidden = !on; }
}

export class Screen {
  constructor() {
    this.shown = 0; this.target = 0; this.gain = 0; this.gainFor = 0;
    this.money = $('money'); this.box = $('moneybox'); this.plus = $('plus'); this.full = $('full'); this.hint = $('hint'); this.rep = $('rep'); this.repBar = $('repbar'); this.repText = $('reptext'); this.job = $('job'); this.news = $('news'); this.newsFor = 0; this.fps = $('fps');
    let taps = 0, last = 0;                  // three quick taps on the money shows the frame rate
    this.box.addEventListener('click', () => { const n = performance.now(); taps = n - last < 600 ? taps + 1 : 1; last = n; if (taps === 3) { this.fps.hidden = !this.fps.hidden; taps = 0; } });
    if (location.hash === '#fps') this.fps.hidden = false;
  }
  begin(total, bank = 0) { this.bank = $('bank'); this.showBank(bank); this.shown = this.target = total; this.money.textContent = '£' + total.toLocaleString('en-GB'); }
  showBank(n) { if (n !== this.bankShown) { this.bankShown = n; this.bank.textContent = 'Bank £' + n.toLocaleString('en-GB'); } }
  addMoney(worth) {
    this.gain += worth; this.gainFor = 1.1;
    this.plus.textContent = '+£' + this.gain; this.plus.classList.add('on');
    this.box.classList.remove('bump'); void this.box.offsetWidth; this.box.classList.add('bump');
  }
  update(dt, total, bank) {
    this.showBank(bank);
    if (this.newsFor > 0 && (this.newsFor -= dt) <= 0) this.news.classList.remove('on');
    this.target = total;
    if (this.shown !== this.target) {
      const d = this.target - this.shown, step = Math.max(1, Math.ceil(Math.abs(d) * Math.min(1, dt * 12)));
      this.shown += Math.sign(d) * Math.min(Math.abs(d), step); this.money.textContent = '£' + this.shown.toLocaleString('en-GB');
    }
    if (this.gain && (this.gainFor -= dt) <= 0) { this.gain = 0; this.plus.classList.remove('on'); }
  }
  showFull(on, at) {
    if (on !== this.isFull) { this.full.classList.toggle('on', on); this.isFull = on; }
    if (on) this.full.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px) translate(-50%,-100%)`;
  }
  // Your reputation, and how far it is to the next job.
  showRep(rep, goal, have = rep) {
    const ready = goal && rep >= goal.need, t = ready ? 'ready' + goal.id : goal ? `${rep} / ${goal.need}` : `${have}`; if (t + have === this.repShown) return; if (this.repShown) { this.rep.classList.remove('bump'); void this.rep.offsetWidth; this.rep.classList.add('bump'); }
    $('repnum').textContent = have > 999 ? (have / 1000).toFixed(1) + 'k' : have; this.repShown = t + have; this.repText.textContent = ready ? `${goal.name}: see the boss!` : goal ? `${t}  ${goal.name}` : `${have} stars to spend`; this.repBar.style.width = goal ? Math.min(100, rep / goal.need * 100) + '%' : '100%';
  }
  // The star and goal box folds away on the left.
  showJob(words) { if (words !== this.jobShown) { this.jobShown = words; if (words) this.job.textContent = words; this.job.classList.toggle('on', !!words); } }
  tell(title, words, secs = 5) { this.news.replaceChildren(); for (const [tag, t] of [['b', title], ['span', words]]) { const e = document.createElement(tag); e.textContent = t; this.news.append(e); } this.news.classList.add('on'); this.newsFor = secs; }
  hideHint() { if (!this.hint.classList.contains('off')) this.hint.classList.add('off'); }
}

// Simple sounds made in code. Silent until the first touch.
export class Sound {
  constructor(button) {
    this.button = button; this.muted = false;
    try { this.muted = localStorage.getItem('wiseworld2-muted') === '1'; } catch { /* saving blocked: fine */ }
    this.show();
    button.addEventListener('click', () => {
      this.muted = !this.muted; this.show(); this.wake();
      try { localStorage.setItem('wiseworld2-muted', this.muted ? '1' : '0'); } catch { /* fine */ }
      if (this.out) this.out.gain.value = this.muted ? 0 : S.sound.volume;
      if (!this.muted) this.note(660, 0.1, 0.25);
    });
    this.chain = 0; this.chainAt = 0;
  }
  show() { this.button.classList.toggle('muted', this.muted); this.button.setAttribute('aria-label', this.muted ? 'Sound is off' : 'Sound is on'); this.button.setAttribute('aria-pressed', String(!this.muted)); }
  wake() {
    try {
      if (!this.ctx) {
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
        this.ctx = new A(); this.out = this.ctx.createGain(); this.out.gain.value = this.muted ? 0 : S.sound.volume; this.out.connect(this.ctx.destination);
        const n = this.ctx.sampleRate * 0.1, b = this.noise = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    } catch { this.ctx = null; }
  }
  // The hum of a scooter or car, and the tick of a bike.
  engine(kind, speed, dt) {
    if (!this.ctx) return;
    if (!this.hum) { const o = this.ctx.createOscillator(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 320; g.gain.value = 0; o.connect(f).connect(g).connect(this.out); o.start(); this.hum = { o, g }; }
    const t = this.ctx.currentTime, loud = kind === 'car' ? 0.07 : kind === 'scooter' ? 0.045 : 0; this.hum.o.frequency.setTargetAtTime((kind === 'car' ? 52 : 92) + speed * (kind === 'car' ? 5.5 : 11), t, 0.08); this.hum.g.gain.setTargetAtTime(loud, t, 0.1);
    if (kind === 'bike' && speed > 1) { this.tick = (this.tick || 0) + speed * dt; if (this.tick > 0.9) { this.tick = 0; this.note(2100, 0.02, 0.05, 'square'); } }
  }
  ride(kind, on) { if (kind === 'bike') { this.note(1568, 0.14, 0.2, 'sine'); this.note(1568, 0.2, 0.2, 'sine', 1, 0.12); } else if (on) { this.note(392, 0.12, 0.16, 'square'); this.note(494, 0.18, 0.16, 'square', 1, 0.1); } else this.note(200, 0.1, 0.2, 'triangle', 0.6); }
  sleep() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }
  ready() { return this.ctx && this.ctx.state === 'running' && !this.muted; }
  note(f, len = 0.1, vol = 0.3, type = 'triangle', slide = 1, delay = 0) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + len + 0.02);
  }
  pick(n) { this.note(330 * Math.pow(2, n * 2 / 12), 0.12, 0.3, 'triangle', 1.25); }          // rises as the stack grows
  drop(n) { this.note(300 + (n % 9) * 16, 0.1, 0.28, 'triangle', 0.7); }
  cash(kind) {
    const now = performance.now(); this.chain = now - this.chainAt < 450 ? Math.min(this.chain + 1, 14) : 0; this.chainAt = now;
    const scale = [0, 2, 4, 7, 9], f = 620 * Math.pow(2, (scale[this.chain % 5] + 12 * (this.chain / 5 | 0)) / 12) * (kind === 'coin' ? 1.5 : 1);
    this.note(f, 0.09, 0.16, 'square'); this.note(f * 1.5, 0.14, 0.12, 'triangle', 1, 0.04);
  }
  bell() { for (const d of [0, 0.13]) { this.note(2093, 0.3, 0.16, 'sine', 1, d); this.note(2637, 0.24, 0.1, 'sine', 1, d); } }
  horn(big) { const f = big ? 349 : 494; for (const d of [0, 0.16]) { this.note(f, 0.12, 0.14, 'square', 1, d); this.note(f * 1.26, 0.12, 0.1, 'square', 1, d); } }
  ding() { this.note(1319, 0.5, 0.2, 'sine'); this.note(988, 0.6, 0.18, 'sine', 1, 0.22); }
  chop(n) { this.note(190 + n * 22, 0.09, 0.3, 'square', 0.55); this.note(900, 0.03, 0.08, 'square', 0.6); }
  bark() { for (const w of [0, 0.2, 0.48]) { this.note(420, 0.1, 0.4, 'sawtooth', 0.45, w); this.note(190, 0.11, 0.35, 'square', 0.6, w); } }
  meow() { this.note(560, 0.34, 0.16, 'triangle', 1.35); this.note(740, 0.3, 0.12, 'triangle', 0.62, 0.22); }
  howl() { this.note(310, 1.5, 0.17, 'sine', 1.45); this.note(392, 1.3, 0.1, 'sine', 1.3, 0.5); }
  plop() { this.note(520, 0.14, 0.2, 'sine', 0.5); }
  blip() { this.note(740, 0.03, 0.07, 'square'); }
  whoosh() { this.note(260, 0.35, 0.16, 'sine', 2.6); }
  thump(k) { this.note(150, 0.14, 0.34, 'triangle', 0.5); this.note(420, 0.07, 0.1 + k * 0.08, 'square', 0.6, 0.03); }
  cheer() { [523, 659, 784, 1047].forEach((f, i) => this.note(f, 0.18, 0.25, 'triangle', 1, i * 0.08)); }
  brew(far) { const v = Math.max(0, 0.16 - far * 0.014); if (v > 0.01) this.note(1180, 0.16, v, 'sine', 1.02); }
  hand(n) { this.note(440 * Math.pow(2, n * 3 / 12), 0.1, 0.24, 'triangle', 1.1); }
  till() { this.note(988, 0.07, 0.14, 'square'); this.note(1319, 0.22, 0.14, 'square', 1, 0.07); }
  wash() { if (!this.ready()) return; this.note(700 + Math.random() * 200, 0.12, 0.2, 'sine', 1.7); }
  pay(k) { const now = performance.now(); if (now - (this.payAt || 0) < 48) return; this.payAt = now; this.note(380 + 620 * k, 0.05, 0.12, 'square'); }
  step(run) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = 650 + Math.random() * 300; f.Q.value = 1.2;
    g.gain.setValueAtTime(S.sound.footsteps * (0.5 + run * 0.5) * 2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    s.connect(f).connect(g).connect(this.out); s.start(t); s.stop(t + 0.07);
  }
}
export const buzz = ms => { try { if (navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(ms); } catch { /* not on this phone */ } };
