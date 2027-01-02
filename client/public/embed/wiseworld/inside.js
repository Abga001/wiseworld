// Going inside tall buildings: front doors, lifts, stairs and every floor.
// The floors are built far away from the town. Going through a door just moves you there and back.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { box, tube, ball, seeded, canvasTexture } from './shapes.js';
import { BUILDINGS, HOME, HOME_FLOORS, OFFICE_FLOORS, SOUTH } from './places.js';
import { meshOf, moved, plantShapes } from './rooms.js';
import { computerDesk } from './shops.js';
import { clean } from './things.js';
import { FRIENDS, pick } from './crowd.js';

const $ = id => document.getElementById(id), T = S.inside;
const nth = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
export const floorName = n => (n ? `${nth(n)} floor` : 'Ground floor');
const TOWERS = BUILDINGS.filter(b => b.kind === 'office');

const HOMELY = { wall: ['#e8935a', '#ee9f66'], dado: '#8a4a28', rail: '#c98a4f', low: '#d9824c', cap: '#fbeed2', floor: ['#c98e56', '#bf8349'], tile: 1.5, planks: true };
const FLATS = [HOMELY, { ...HOMELY, wall: ['#6fa8a0', '#7ab3aa'], dado: '#2f5f5a', rail: '#e8c27a', low: '#5f9890' }, { ...HOMELY, wall: ['#5a78b8', '#6584c2'], dado: '#2c3f72', rail: '#ffd98a', low: '#4f6cab', floor: ['#a8683a', '#9c5f34'] }, { ...HOMELY, wall: ['#7a4a8a', '#865597'], dado: '#3f2450', rail: '#ffd34a', low: '#6b3f7a', floor: ['#8a5530', '#7f4c2a'] }];
const HALL = { wall: ['#d8c9a8', '#cfc09e'], dado: '#7a4a2e', rail: '#e0b25a', low: '#c9b48c', cap: '#fbf3de', floor: ['#e6dcc4', '#c96a4a'], tile: 1.4 };
const WORK = { wall: ['#dfe6ea', '#d2dbe0'], dado: '#3a5068', rail: '#8fb4c8', low: '#b8c6d0', cap: '#ffffff', floor: ['#9fb0bf', '#94a6b6'], tile: 1.6 };
const DECK = { ...WORK, floor: ['#b98a5a', '#ae7f50'], planks: true, tile: 1.2 };

const mats = new Map();
function floorMat(look) {
  if (mats.has(look)) return mats.get(look); const r = seeded(77), tex = canvasTexture(128, 128, g => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = look.floor[(x + y) % 2]; g.fillRect(x * 64, y * 64, 64, 64); for (let i = 0; i < 22; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.13)' : 'rgba(40,20,10,.09)'; g.fillRect(x * 64 + r() * 58, y * 64 + r() * 60, look.planks ? 14 : 4, 3); } g.fillStyle = 'rgba(40,25,15,.22)'; g.fillRect(x * 64, y * 64, 64, 2); if (!look.planks) g.fillRect(x * 64, y * 64, 2, 64); } }, { repeat: true });
  const m = new THREE.MeshLambertMaterial({ map: tex }); mats.set(look, m); return m;
}
function floor(scene, look, x0, z0, x1, z1) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0.006, (z0 + z1) / 2), P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / look.tile, -P.getZ(i) / look.tile); scene.add(new THREE.Mesh(g, floorMat(look)));
}
const tallWall = (look, len) => { const p = [box(len, 2.6, 0.2, look.dado, len / 2, 1.3, -0.08)], n = Math.max(1, Math.round(len / 0.5)), s = len / n; for (let i = 0; i < n; i++) p.push(box(s, 2.05, 0.05, look.wall[i % 2], (i + 0.5) * s, 1.55, 0.045)); p.push(box(len, 0.56, 0.1, look.dado, len / 2, 0.28, 0.06), box(len, 0.07, 0.15, look.rail, len / 2, 0.58, 0.07), box(len + 0.02, 0.12, 0.34, look.cap, len / 2, 2.62, 0)); return p; };
const lowWall = (look, x0, z0, x1, z1) => { const lx = Math.abs(x1 - x0) || 0.24, lz = Math.abs(z1 - z0) || 0.24, x = (x0 + x1) / 2, z = (z0 + z1) / 2; return [box(lx, 0.5, lz, look.low, x, 0.25, z), box(lx + 0.1, 0.09, lz + 0.1, look.rail, x, 0.54, z)]; };
export function plate(scene, x, y, z, w, h) {           // a sign you can rewrite
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = Math.round(256 * h / w); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(x, y, z); scene.add(m);
  return (text, bg = '#1f3a5e', ink = '#ffe9b0') => { const g = cv.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 256, cv.height); g.strokeStyle = '#d8b25a'; g.lineWidth = 8; g.strokeRect(4, 4, 248, cv.height - 8); g.fillStyle = ink; g.font = `900 ${Math.round(cv.height * 0.55)}px "Arial Black", "Helvetica Neue", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, cv.height / 2 + 3, 232); tex.needsUpdate = true; m.visible = !!text; };
}

// The landing: lift on the left, stairs up in the middle, stairs down on the right.
function landing(st, { up, down }) {
  const { L, N } = st, p = [], x = L + 1.5;
  p.push(box(2.1, 2.5, 0.2, '#6b7482', x, 1.25, N + 0.1), box(1.7, 2.15, 0.1, '#c3cbd6', x, 1.08, N + 0.2), box(0.04, 2.15, 0.12, '#2b3038', x, 1.08, N + 0.21), box(0.7, 0.05, 0.03, '#8f98a6', x - 0.42, 1.1, N + 0.27), box(0.7, 0.05, 0.03, '#8f98a6', x + 0.42, 1.1, N + 0.27), box(0.16, 0.34, 0.05, '#e8e2d4', x + 1.22, 1.15, N + 0.12), ball(0.05, '#5fe08a', x + 1.22, 1.23, N + 0.16, 1, 1, 0.6, 7), ball(0.05, '#ff8f4a', x + 1.22, 1.08, N + 0.16, 1, 1, 0.6, 7), box(1.7, 0.02, 0.9, '#8a919c', x, 0.02, N + 0.75));
  if (up) { const c = L + 3.75; p.push(box(1.5, 2.3, 0.08, '#2a2430', c, 1.25, N + 0.12)); for (let i = 0; i < 6; i++) p.push(box(1.4, 0.2 * (i + 1), 0.32, i % 2 ? '#c9a06a' : '#b98f5a', c, 0.1 * (i + 1), N + 2.05 - i * 0.32)); for (const s of [-0.78, 0.78]) p.push(box(0.1, 1.1, 2.1, '#8a5a34', c + s, 0.55, N + 1.15), box(0.14, 0.1, 2.2, '#e0b25a', c + s, 1.14, N + 1.15)); }
  if (down) { const c = L + 5.9; for (let i = 0; i < 6; i++) p.push(box(1.4, 0.02, 0.32, ['#b98f5a', '#9a7448', '#7a5a38', '#5a4229', '#3e2d1d', '#281c13'][i], c, 0.018, N + 2.05 - i * 0.32)); for (const s of [-0.78, 0.78]) p.push(box(0.1, 0.75, 2.1, '#8a5a34', c + s, 0.37, N + 1.15), box(0.14, 0.1, 2.2, '#e0b25a', c + s, 0.78, N + 1.15)); p.push(box(1.5, 0.9, 0.08, '#2a2430', c, 0.5, N + 0.12)); }
  return p;
}
function landingSolids(solids, st, { up, down }) {
  const { L, N } = st; for (const [on, c] of [[up, L + 3.75], [down, L + 5.9]]) if (on) for (const s of [-0.78, 0.78]) solids.rect(c + s - 0.05, N, c + s + 0.05, N + 2.1);
}
const stool = c => [tube(0.28, 0.24, 0.42, 9, c, 0, 0.21, 0)];
const sofa = c => [box(2, 0.36, 0.8, c, 0, 0.26, 0), box(2, 0.5, 0.22, c, 0, 0.62, -0.32), box(0.22, 0.46, 0.8, c, -0.92, 0.4, 0), box(0.22, 0.46, 0.8, c, 0.92, 0.4, 0)];

// ---------- what's on each sort of office floor. o is the left-hand side of the room, N the back wall ----------
// spot is where somebody waits for a parcel; seats are where people sit.
const OFFICES = [
  { name: 'lobby', spot: [7, 5.5], seats: [], make(p, solid, o, N) {            // reception
    p.push(...moved([box(3.4, 1.0, 0.8, '#3a5068', 0, 0.5, 0), box(3.6, 0.09, 1.0, '#ffffff', 0, 1.03, 0), box(0.5, 0.36, 0.06, '#1b2430', 0.9, 1.3, 0), box(0.14, 0.2, 0.14, '#e8433a', -1.2, 1.17, 0.1)], o + 7, N + 3)); solid(o + 5.2, N + 2.5, o + 8.8, N + 3.5);
    for (const [x, c] of [[2.6, '#e8874a'], [11.4, '#2f8f88']]) { p.push(...moved(sofa(c), o + x, N + 7.6)); solid(o + x - 1, N + 7.2, o + x + 1, N + 8); } for (const [x, z] of [[1, 1], [13, 1], [1, 11], [13, 11]]) { p.push(...moved(plantShapes(), o + x, N + z)); solid(o + x - 0.3, N + z - 0.3, o + x + 0.3, N + z + 0.3); }
    p.push(...moved([tube(1.7, 1.7, 0.03, 24, '#c8402f', 0, 0.02, 0), tube(1.3, 1.3, 0.034, 24, '#f2c46a', 0, 0.022, 0)], o + 7, N + 8)); }, staff: [7, 1.9, 0] },
  { name: 'desks', spot: [11.8, 9], seats: [[2.4, 3.6], [5.8, 3.6], [9.2, 3.6], [2.4, 7.6], [5.8, 7.6], [9.2, 7.6]], make(p, solid, o, N) {
    for (const [x, z] of this.seats) { p.push(...moved(computerDesk('#e4eaee'), o + x, N + z - 0.85), ...moved(stool('#3f86e0'), o + x, N + z)); solid(o + x - 0.68, N + z - 1.2, o + x + 0.68, N + z + 0.25); }
    for (let i = 0; i < 3; i++) p.push(...moved([box(0.8, 1.3, 0.5, '#8a97a6', 0, 0.65, 0), box(0.3, 0.04, 0.04, '#e8e2d4', 0, 1.0, 0.27), box(0.3, 0.04, 0.04, '#e8e2d4', 0, 0.5, 0.27)], o + 11.2 + i * 0.85, N + 0.5)); solid(o + 10.8, N, o + 13.4, N + 0.8);
    p.push(...moved(plantShapes(), o + 13.2, N + 11.3)); } },
  { name: 'meeting', spot: [11.4, 5.4], seats: [[3, 4.2], [5, 4.2], [7, 4.2], [3, 8], [7, 8]], make(p, solid, o, N) {
    p.push(...moved([box(6, 0.14, 1.9, '#9a5a2e', 0, 0.74, 0), box(5.2, 0.7, 0.3, '#6b3d22', 0, 0.35, 0), box(0.5, 0.03, 0.36, '#ffffff', -1.6, 0.83, 0.3), box(0.5, 0.03, 0.36, '#ffffff', 1.3, 0.83, -0.4), tube(0.1, 0.08, 0.16, 8, '#e8433a', 0.2, 0.9, 0.2)], o + 5, N + 6.1)); solid(o + 2, N + 5.1, o + 8, N + 7.1);
    for (const [x, z] of this.seats) { p.push(...moved(stool('#e0702f'), o + x, N + z)); solid(o + x - 0.26, N + z - 0.26, o + x + 0.26, N + z + 0.26); }
    p.push(...moved([box(3.4, 1.4, 0.06, '#ffffff', 0, 1.6, 0.12), box(0.5, 0.5, 0.02, '#3f86e0', -1, 1.5, 0.16), box(0.5, 0.8, 0.02, '#54c06a', -0.3, 1.65, 0.16), box(0.5, 0.3, 0.02, '#ff8f2e', 0.4, 1.4, 0.16), box(1.0, 0.05, 0.02, '#1c1018', 1, 1.9, 0.16)], o + 5, N));
    p.push(...moved([box(2.2, 0.9, 0.7, '#3a5068', 0, 0.45, 0), box(2.3, 0.07, 0.8, '#ffffff', 0, 0.93, 0), box(0.5, 0.6, 0.45, '#c8402f', -0.6, 1.26, 0), tube(0.14, 0.12, 0.2, 8, '#ffffff', 0.3, 1.06, 0.1), tube(0.14, 0.12, 0.2, 8, '#ffd23f', 0.65, 1.06, 0)], o + 12, N + 0.55)); solid(o + 10.9, N, o + 13.1, N + 1); } },
  { name: 'studio', spot: [10.8, 8.6], seats: [[2.6, 9.2], [5.2, 9.6]], make(p, solid, o, N) {
    p.push(...moved([box(2.8, 0.1, 1.6, '#2f8f58', 0, 0.78, 0), box(2.84, 0.04, 0.05, '#ffffff', 0, 0.84, 0), box(0.04, 0.22, 1.7, '#ffffff', 0, 0.94, 0), ball(0.06, '#ff8f2e', 0.7, 0.9, 0.3, 1, 1, 1, 7), ...[-1.2, 1.2].flatMap(a => [-0.6, 0.6].map(b => box(0.1, 0.74, 0.1, '#3a3a44', a, 0.37, b)))], o + 4, N + 4.4)); solid(o + 2.55, N + 3.55, o + 5.45, N + 5.25);
    for (const [x, z, c] of [[2.6, 9.2, '#8b4fe0'], [5.2, 9.6, '#ffc62e'], [7.4, 9, '#e8433a']]) p.push(...moved([ball(0.55, c, 0, 0.26, 0, 1, 0.62, 1, 10)], o + x, N + z));
    for (let i = 0; i < 4; i++) p.push(...moved([box(0.9, 1.1, 0.06, ['#ffd23f', '#5ab0f0', '#ff8fb0', '#8ff0a0'][i], 0, 1.6, 0.12), ball(0.24, ['#e8433a', '#ffffff', '#8b4fe0', '#2f6fc9'][i], 0.1, 1.6, 0.15, 1, 1, 0.15, 9)], o + 2 + i * 1.5, N));
    for (const x of [10.6, 12.2]) { p.push(...moved([box(0.8, 1.7, 0.7, x > 11 ? '#5a3fb0' : '#2f8f88', 0, 0.85, 0), box(0.62, 0.5, 0.05, '#16202c', 0, 1.3, 0.35), box(0.14, 0.1, 0.06, '#7dff8a', -0.14, 1.38, 0.36), box(0.78, 0.1, 0.34, '#2b2050', 0, 0.98, 0.42, 0.2)], o + x, N + 0.5)); solid(o + x - 0.42, N, o + x + 0.42, N + 1.05); }
    p.push(...moved(plantShapes(), o + 13.2, N + 11.3)); } },
  { name: 'roof', spot: [9, 8], seats: [], open: true, make(p, solid, o, N) {
    for (const [x, z, w, d] of [[3, 2, 3.6, 1.2], [11, 2, 3.6, 1.2], [1, 9, 1.1, 3.6]]) { p.push(...moved([box(w, 0.55, d, '#8a5a34', 0, 0.27, 0), box(w - 0.2, 0.06, d - 0.2, '#5a3a22', 0, 0.56, 0)], o + x, N + z)); solid(o + x - w / 2, N + z - d / 2, o + x + w / 2, N + z + d / 2); }
    for (const [x, z, w, d] of [[3, 2, 3.6, 1.2], [11, 2, 3.6, 1.2], [1, 9, 1.1, 3.6]]) for (let i = 0; i < 12; i++) p.push(ball(0.22, ['#3f8a35', '#56a341', '#ff8fb0', '#ffd23f'][i % 4], o + x + Math.sin(i * 2.3) * (w / 2 - 0.3), 0.72, N + z + Math.cos(i * 1.7) * (d / 2 - 0.3), 1, 1, 1, 7));
    for (const [x, c] of [[5.4, '#e8433a'], [8.6, '#3f86e0']]) { p.push(...moved([tube(0.05, 0.05, 2.1, 6, '#f4ead2', 0, 1.05, 0), tube(0.02, 1.2, 0.5, 10, c, 0, 2.2, 0), tube(0.55, 0.55, 0.06, 14, '#ffffff', 0, 0.72, 0)], o + x, N + 6)); solid(o + x - 0.5, N + 5.5, o + x + 0.5, N + 6.5); }
    p.push(...moved(telescope(), o + 12.6, N + 10.2)); solid(o + 12.3, N + 9.9, o + 12.9, N + 10.5); } },
];
export const telescope = () => [tube(0.03, 0.03, 1.15, 5, '#6b3d22', -0.16, 0.55, 0.1, 0.1, 0, -0.28), tube(0.03, 0.03, 1.15, 5, '#6b3d22', 0.16, 0.55, 0.1, 0.1, 0, 0.28), tube(0.03, 0.03, 1.15, 5, '#6b3d22', 0, 0.55, -0.16, -0.28), tube(0.1, 0.07, 1.0, 10, '#d8a23a', 0, 1.25, 0.05, 1.0), tube(0.12, 0.12, 0.1, 10, '#3a2a24', 0, 1.5, 0.45, 1.0)];
export const layoutFor = (b, f) => (f === 0 ? 0 : f === b.floors ? 4 : 1 + (f + TOWERS.indexOf(b)) % 3);

// Your neighbours, and a few of their things
export const NEIGHBOURS = [
  { id: 'gus', make: (o, N) => [...moved([box(2.4, 0.85, 0.8, '#9a6a3a', 0, 0.42, 0), box(0.5, 0.3, 0.3, '#e8433a', -0.6, 1.0, 0), box(0.6, 0.06, 0.08, '#8a919c', 0.3, 0.9, 0.1, 0, 0.5), box(0.14, 0.1, 0.24, '#ffd23f', 0.7, 0.92, 0)], o + 2, N + 0.6), ...moved([tube(0.34, 0.34, 0.5, 10, '#f7a928', 0, 0.25, 0), box(1.6, 0.12, 0.3, '#d79a5c', 0.3, 0.56, 0)], o + 6.4, N + 1.2)] },
  { id: 'tess', make: (o, N) => [...moved(computerDesk('#4a3a6a'), o + 1.6, N + 0.7), ...moved(computerDesk('#4a3a6a'), o + 3.1, N + 0.7), ...moved([ball(0.6, '#ffd23f', 0, 0.28, 0, 1, 0.62, 1, 10)], o + 6.4, N + 2), ...moved([box(1.2, 0.8, 0.06, '#8b4fe0', 0, 1.6, 0.12), box(0.2, 0.2, 0.02, '#ffffff', -0.2, 1.6, 0.16), box(0.2, 0.2, 0.02, '#ffd23f', 0.15, 1.7, 0.16)], o + 6, N)] },
  { id: 'joss', make: (o, N) => [...moved([box(1.5, 0.45, 2.2, '#f4f7f8', 0, 0.3, 0), box(1.52, 0.1, 1.4, '#22a99e', 0, 0.55, 0.38), box(1.0, 0.16, 0.42, '#ffffff', 0, 0.6, -0.76)], o + 1.3, N + 1.6), ...moved([box(1.0, 1.1, 0.4, '#ffffff', 0, 1.3, 0.2), box(0.5, 0.14, 0.04, '#e0402f', 0, 1.3, 0.42), box(0.14, 0.5, 0.04, '#e0402f', 0, 1.3, 0.42)], o + 4.4, N), ...moved(plantShapes(), o + 6.8, N + 0.9)] },
  { id: 'bea', make: (o, N) => [...moved([box(2.6, 0.9, 1, '#4a2f6a', 0, 0.45, 0), box(2.8, 0.1, 1.2, '#d8b25a', 0, 0.94, 0), box(0.5, 0.3, 0.06, '#1b2430', 0.5, 1.15, 0), box(0.6, 0.04, 0.4, '#ffffff', -0.5, 1.01, 0.2)], o + 2.4, N + 1.6), ...moved([box(0.9, 1.5, 0.5, '#2f6f48', 0, 0.75, 0), tube(0.2, 0.2, 0.1, 12, '#d8b25a', 0, 0.9, 0.28, Math.PI / 2)], o + 6.3, N + 0.6)] },
];

export class Inside {
  constructor(scene, solids, crowd, camera, runner, dog, hooks) {
    Object.assign(this, { scene, solids, crowd, camera, runner, dog, hooks }); this.at = null; this.busy = null; this.people = []; this.still = 0; this.seen = false; this.wants = null; this.last = {};
    HOME_FLOORS.forEach((st, f) => this.buildHome(st, f)); this.office = OFFICE_FLOORS.map((st, i) => this.buildOffice(st, i));
    this.doors = [HOME, ...TOWERS]; this.cover = $('cover'); this.shownAs = ''; this.panel = $('lift');
    $('liftdone').addEventListener('click', () => this.show(false)); this.panel.addEventListener('click', e => { if (e.target === this.panel) this.show(false); });
  }
  // ---------- building the floors ----------
  shell(st, look, wall, { door, top, open, x1 }) {
    const { x0, L, N } = st, all = [], X1 = x1, s = this.solids; all.push(...moved(open ? [] : tallWall(wall, X1 - x0), x0, N), ...moved(open ? [] : tallWall(wall, SOUTH - N), x0, SOUTH, Math.PI / 2));
    if (open) all.push(...lowWall(wall, x0, N, X1, N), ...lowWall(wall, x0, N, x0, SOUTH), ...moved(tallWall(wall, 7), L, N), ...moved(tallWall(wall, 4), x0, N + 4, Math.PI / 2));
    if (door) all.push(...lowWall(wall, x0, SOUTH, L + 2.3, SOUTH), ...lowWall(wall, L + 4.7, SOUTH, X1, SOUTH), box(2.3, 0.03, 0.8, '#c8402f', L + 3.5, 0.02, SOUTH - 0.3)); else all.push(...lowWall(wall, x0, SOUTH, X1, SOUTH));
    all.push(...lowWall(wall, X1, N, X1, SOUTH), box(X1 - x0 + 0.5, 0.6, SOUTH - N + 0.5, '#8a7a66', (x0 + X1) / 2, -0.32, (N + SOUTH) / 2));
    s.rect(x0 - 3, N - 3, X1 + 3, N + 0.2); s.rect(x0 - 3, N - 3, x0 + 0.2, SOUTH + 3); s.rect(X1 - 0.15, N - 3, X1 + 3, SOUTH + 3); s.rect(x0 - 3, SOUTH + (door ? 0.3 : -0.15), X1 + 3, SOUTH + 3); if (door) { s.rect(x0, SOUTH - 0.15, L + 2.3, SOUTH + 1); s.rect(L + 4.7, SOUTH - 0.15, X1, SOUTH + 1); }
    void look; void top; return all;
  }
  ground(st, y, colour) { const m = new THREE.Mesh(new THREE.PlaneGeometry(50, 64), new THREE.MeshLambertMaterial({ color: colour })); m.rotation.x = -Math.PI / 2; m.position.set(st.cell + 25, y, SOUTH - 6); this.scene.add(m); }
  clouds(st) { const r = seeded(st.x0 + 5), p = []; for (let i = 0; i < 16; i++) { const x = st.cell + r() * 48, z = SOUTH - 30 + r() * 46, w = 2 + r() * 2; for (let k = 0; k < 4; k++) p.push(ball(w * (0.5 + r() * 0.3), '#ffffff', x + (k - 1.5) * w * 0.7, -9 + r(), z + r() * 1.5, 1.2, 0.4, 0.8, 8)); } const m = new THREE.Mesh(clean(p), new THREE.MeshBasicMaterial({ color: '#dff0f6' })); this.scene.add(m); (this.sky ||= []).push(m.material); }
  buildHome(st, f) {
    const { x0, L, R, N, w, top } = st, flat = FLATS[f], x1 = R + w + (top || 0), s = this.solids, o = { up: f < 3, down: f > 0 }, all = this.shell(st, flat, HALL, { door: f === 0, x1 });
    // The three parts have their own wall colours.
    all.push(...moved(tallWall(flat, w), R, N + 0.06), ...moved(tallWall(FLATS[(f + 2) % 4], L - x0), x0, N + 0.06), ...landing(st, o)); landingSolids(s, st, o);
    floor(this.scene, FLATS[(f + 2) % 4], x0, N, L, SOUTH); floor(this.scene, HALL, L, N, R, SOUTH); floor(this.scene, flat, R, N, R + w, SOUTH);
    for (const [x, a, b] of [[L, 4, 6.2], [R, 3, 5.2]]) { all.push(...lowWall(HALL, x, N, x, N + a), ...lowWall(HALL, x, N + b, x, SOUTH)); s.rect(x - 0.13, N, x + 0.13, N + a); s.rect(x - 0.13, N + b, x + 0.13, SOUTH); all.push(box(0.5, 0.03, b - a - 0.2, '#8a4a28', x, 0.02, N + (a + b) / 2)); }
    if (top) {                                                   // the roof terrace
      const X = R + w; floor(this.scene, DECK, X, N, X + top, SOUTH); all.push(...lowWall(flat, X, N, X, N + 8.1), ...lowWall(flat, X, N + 10.3, X, SOUTH)); s.rect(X - 0.13, N, X + 0.13, N + 8.1); s.rect(X - 0.13, N + 10.3, X + 0.13, SOUTH);
      for (const [x, z] of [[0.8, 0.9], [top - 0.8, SOUTH - N - 0.9], [0.8, 7]]) { all.push(...moved(plantShapes(), X + x, N + z)); s.circle(X + x, N + z, 0.36); }
      all.push(...moved([tube(0.05, 0.05, 2.2, 6, '#f4ead2', 0, 1.1, 0), tube(0.02, 1.4, 0.5, 10, '#ff8f4a', 0, 2.3, 0)], X + 5.6, N + 9.4), ...[4.6, 6.6].flatMap(x => moved([box(0.7, 0.1, 1.7, '#ffffff', 0, 0.34, 0), box(0.7, 0.1, 0.7, '#3aa59d', 0, 0.5, -0.66, 0.6), box(0.6, 0.3, 0.1, '#8a5a34', 0, 0.15, 0.6)], X + x, N + 9.6))); s.circle(X + 5.6, N + 9.4, 0.2); for (const x of [4.6, 6.6]) s.rect(X + x - 0.36, N + 8.7, X + x + 0.36, N + 10.4);
    }
    const q = NEIGHBOURS[f]; all.push(...q.make(x0, N), ...moved([tube(1.1, 1.1, 0.03, 20, '#f2c46a', 0, 0.02, 0)], x0 + 4, N + 5)); s.rect(x0, N, x0 + (q.id === 'joss' ? 2.1 : 3.9), N + (q.id === 'joss' ? 2.7 : q.id === 'bea' ? 2.2 : 1.1)); s.rect(x0 + 5.8, N, x0 + 7.3, N + (q.id === 'gus' ? 1.4 : 1.1));
    for (const x of [L + 6.3]) if (f === 0) { all.push(...moved(plantShapes(), x, N + 0.9)); s.circle(x, N + 0.9, 0.36); }
    if (f === 0) { for (let i = 0; i < 8; i++) all.push(box(0.34, 0.26, 0.1, i % 3 ? '#d8b25a' : '#c8402f', L + 5.4 + (i % 4) * 0.4, 1.5 - (i / 4 | 0) * 0.32, N + 0.12)); }
    meshOf(this.scene, all); this.ground(st, f ? -3.4 * f : -0.3, '#6fa84a'); plate(this.scene, L + 3.75, 2.32, N + 0.24, 1.9, 0.44)(f ? `FLOOR ${f}` : 'GROUND');
    (this.lets ||= []).push(plate(this.scene, R + w / 2 + 1.2, 2.0, N + 0.2, 2.6, 0.62));
    const c = this.crowd.add(FRIENDS[q.id], x0 + 4.4, N + 3.4, { id: q.id, staff: true, yaw: 0.9 }); s.circle(c.x, c.z, 0.3); (this.neighbours ||= []).push(c);
  }
  buildOffice(st, i) {
    const D = OFFICES[i], x1 = st.R + st.w, o = { up: i < 4, down: i > 0 }, wall = WORK, all = this.shell(st, WORK, wall, { door: i === 0, open: D.open, x1 }), s = this.solids;
    all.push(...landing(st, o)); landingSolids(s, st, o); floor(this.scene, HALL, st.L, st.N, st.R, SOUTH); floor(this.scene, D.open ? DECK : WORK, st.R, st.N, x1, SOUTH);
    all.push(...lowWall(wall, st.R, st.N, st.R, st.N + 3.2), ...lowWall(wall, st.R, st.N + 7, st.R, SOUTH)); s.rect(st.R - 0.13, st.N, st.R + 0.13, st.N + 3.2); s.rect(st.R - 0.13, st.N + 7, st.R + 0.13, SOUTH);
    D.make(all, (a, b, c, d) => s.rect(a, b, c, d), st.R, st.N); meshOf(this.scene, all); if (i) this.clouds(st); else this.ground(st, -0.3, '#c3b6a0');
    return { name: plate(this.scene, st.R + 7, 2.0, st.N + (D.open ? -0.9 : 0.16), 4.4, 0.7), floor: plate(this.scene, st.L + 3.75, 2.32, st.N + 0.24, 1.9, 0.44) };
  }
  labelFlats(mine) { this.lets.forEach((say, f) => (f === mine ? say('YOUR FLAT', '#8a3f1f', '#fff1cf') : f > mine ? say('TO LET', '#2f8f58', '#ffffff') : say('TAKEN', '#5a4a44', '#e6d4ae'))); }

  // ---------- where am I? ----------
  stage(b, f) { return b === HOME ? HOME_FLOORS[f] : OFFICE_FLOORS[layoutFor(b, f)]; }
  spot(b, f) { const i = layoutFor(b, f), st = OFFICE_FLOORS[i], [x, z] = OFFICES[i].spot; return { x: st.R + x, z: st.N + z }; }
  top(b) { return b === HOME ? 3 : b.floors; }
  is(b, f) { return !!this.at && this.at.b === b && (f === undefined || this.at.floor === f); }
  // The same place as far as the town is concerned: the front door if you're indoors.
  town(p) { return this.at ? { x: this.at.b.stand.x, z: this.at.b.stand.z } : p; }
  outdoors() { if (!this.at) return null; const q = this.at.b, e = q.faces === 'e'; return { x: q.stand.x + (e ? 3.2 : 0), z: q.stand.z + (e ? 0 : 3.2) }; }

  // Turns "go to that place" into "go to this door", "take the lift" and so on.
  lead(job) {
    this.wants = null; if (!job || job.x === undefined) return job;
    const to = job.in || (job.z < -100 ? { b: HOME, floor: HOME_FLOORS.findIndex(s => job.x >= s.cell && job.x < s.cell + 50) } : null), a = this.at;
    if (!to && !a) return job; if (to && a && a.b === to.b && a.floor === to.floor) return job;
    if (!a) { const d = to.b, e = d.faces === 'e'; return { ...job, x: d.x + (e ? 0.42 : 0), z: d.z + (e ? 0 : 0.42), y: 1.8, far: true, in: undefined }; }
    const st = a.st, same = to && to.b === a.b; if (!same && a.floor === 0) return { ...job, x: st.L + 3.5, z: SOUTH - 0.35, y: 1, in: undefined };
    this.wants = same ? to.floor : 0; return { ...job, x: st.L + 1.5, z: st.N + 1.0, y: 1.6, in: undefined, words: same ? `Take the lift to the ${floorName(to.floor).toLowerCase()}` : 'Take the lift down' };
  }

  // ---------- going places ----------
  go(b, floor, via) {
    if (this.busy) return; const lift = via === 'lift' && this.at ? Math.min(1.5, T.liftPerFloor * Math.abs(floor - this.at.floor) + 0.35) : 0;
    this.show(false); this.busy = { t: 0, b, floor, via, swap: T.fade + lift, from: this.at ? this.at.floor : 0, lift }; this.runner.vel.set(0, 0, 0); this.runner.path = null; this.cover.classList.add('on'); this.hooks.leaving(via);
  }
  swap() {
    const { b, floor, via } = this.busy, R = this.runner; for (const p of this.people) this.crowd.remove(p); this.people = []; this.hooks.left(this.at);
    if (!b) { const q = this.at.b, e = q.faces === 'e'; R.pos.set(q.x + (e ? 1.5 : 0), 0, q.z + (e ? 0 : 1.5)); R.yaw = e ? Math.PI / 2 : 0; this.at = null; }
    else {
      const st = this.stage(b, floor), [x, z, yaw] = { door: [3.5, SOUTH - st.N - 1.5, Math.PI], lift: [1.5, 2.4, 0], up: [5.9, 3.1, 0], down: [3.75, 3.1, 0] }[via]; this.at = { b, floor, st }; R.pos.set(st.L + x, 0, st.N + z); R.yaw = yaw;
      if (b !== HOME) this.fill(b, floor);
    }
    R.vel.set(0, 0, 0); R.still = 0; R.path = null; this.still = 0; this.seen = true; this.dog.pos.set(R.pos.x + 0.7, 0, R.pos.z + 0.3); this.solids.push(this.dog.pos, 0.18); this.dog.vel.set(0, 0, 0); this.dog.trail.length = 0;
    this.camera.ahead.set(0, 0, 0); this.camera.focus.set(R.pos.x, 0.6, R.pos.z); this.camera.place(); this.hooks.arrived(this.at);
  }
  // People who work on this floor
  fill(b, f) {
    const i = layoutFor(b, f), D = OFFICES[i], st = OFFICE_FLOORS[i], g = this.office[i], add = (x, z, more) => this.people.push(this.crowd.add(this.crowd.anyone(), st.R + x, st.N + z, { staff: true, ...more }));
    g.name(b.name.toUpperCase(), ['#2f6fc9', '#7a3a28', '#22364e', '#2f7f78'][b.style]); g.floor(f ? `FLOOR ${f}` : 'GROUND');
    D.seats.forEach(([x, z], k) => { if ((k * 7 + f * 3) % 4) add(x, z, { sitting: true, yaw: i === 2 && k > 2 ? Math.PI : i === 2 ? 0 : i === 3 ? 0.8 : Math.PI }); }); if (D.staff) add(D.staff[0], D.staff[1], { yaw: D.staff[2] });
    this.chat = 2;
  }
  // The floor buttons
  show(on) {
    if (this.panel.hidden === !on) return; this.panel.hidden = !on; if (!on || !this.at) return; this.hooks.opened(); const { b, floor } = this.at, n = this.top(b), grid = $('liftgrid'); $('liftname').textContent = b.name; grid.replaceChildren(); grid.className = b === HOME ? 'few' : '';
    for (let f = n; f >= 0; f--) { const q = document.createElement('button'); q.type = 'button'; q.textContent = b === HOME ? `${floorName(f)}${this.hooks.about(f)}` : f || 'G'; q.disabled = f === floor; q.className = (f === floor ? 'here ' : '') + (f === this.wants ? 'want' : ''); q.addEventListener('click', () => this.go(b, f, 'lift')); grid.append(q); }
  }

  update(dt, calm) {
    const R = this.runner, p = R.pos, B = this.busy;
    if (B) {
      B.t += dt; if (B.lift) { const k = Math.min(1, Math.max(0, (B.t - T.fade) / B.lift)), f = Math.round(B.from + (B.floor - B.from) * k), t = (B.floor > B.from ? '▲ ' : '▼ ') + (f || 'G'); if (this.cover.textContent !== t) { this.cover.textContent = t; this.hooks.passing(); } } else if (this.cover.textContent) this.cover.textContent = '';
      if (!B.done && B.t >= B.swap) { B.done = true; this.swap(); } if (B.t >= B.swap + T.fade * 0.5) { this.busy = null; this.cover.classList.remove('on'); }
      return;
    }
    void calm; if (R.ride) { this.still = 0; return; }
    this.still = R.speed < 0.5 ? this.still + dt : 0;
    if (!this.at) {
      for (const b of this.doors) { const e = b.faces === 'e', side = e ? p.z - b.z : p.x - b.x, out = e ? p.x - b.x : p.z - b.z; if (Math.abs(side) < 1 && out > 0 && out < 0.95 && (this.still > 0.25 || (out < 0.5 && (e ? -Math.sin(R.yaw) : -Math.cos(R.yaw)) > 0.6))) { this.go(b, 0, 'door'); return; } }
      return;
    }
    const { b, floor, st } = this.at, x = p.x - st.L, z = p.z - st.N;
    if (floor === 0 && (p.z > SOUTH - 0.55 || (p.z > SOUTH - 1.05 && this.still > 0.2)) && Math.abs(x - 3.5) < 1.2) { this.go(null, 0, 'door'); return; }
    const byLift = Math.abs(x - 1.5) < 0.95 && z < 1.65; if (byLift && !this.seen) { this.seen = true; this.show(true); } else if (!byLift) { this.seen = false; if (!this.panel.hidden) this.show(false); }
    if (z < 1.75 && Math.abs(x - 3.75) < 0.72 && floor < this.top(b)) { this.go(b, floor + 1, 'up'); return; }
    if (z < 1.75 && Math.abs(x - 5.9) < 0.72 && floor > 0) { this.go(b, floor - 1, 'down'); return; }
    if (this.people.length && (this.chat -= dt) <= 0) { const q = pick(this.people); this.crowd.speak(q, pick(TALK), 2.6); this.chat = 6 + Math.random() * 7; }
  }
  // Climbing the stairs lifts you up a little.
  height(p) { if (!this.at) return 0; const { st, floor, b } = this.at, x = p.x - st.L, z = p.z - st.N; return floor < this.top(b) && Math.abs(x - 3.75) < 0.72 && z < 2.3 ? Math.max(0, (2.3 - z) * 0.62) : 0; }
}
const TALK = ['Is it lunchtime yet?', 'Lovely view up here.', 'Has anyone seen my stapler?', 'The lift plays great music.', 'Oh, is that parcel for me?', 'Nice helmet!', 'One more email...', 'I take the stairs. Mostly.', 'Who ate my sandwich?', 'Meeting in five!'];
