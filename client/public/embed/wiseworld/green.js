// Greenside, the green end of town: the railway, a football pitch, a golf course, a bike track and the meadow.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { ground } from './seasons.js';
import { box, tube, ball, paint, at, seeded, canvasTexture } from './shapes.js';
import { STATIONS, GREEN } from './places.js';
import { meshOf } from './rooms.js';
import { clean } from './things.js';
import { pick } from './crowd.js';

const $ = id => document.getElementById(id);
export const PITCH = { x0: 184, z0: -58, x1: 218, z1: -38 }, TRACK = { x: 204, z: -12, a: 24, b: 15, ia: 14, ib: 5.5 }, LAKE = { x: 212, z: 41, r: 4.6 }, POND = { x: 263, z: -31, r: 5.5 };
// Golf: where you start, where the hole is, and how many goes a good player takes.
export const HOLES = [{ tee: [240, -12], cup: [241, -40], par: 3 }, { tee: [248, -45], cup: [280, -55], par: 3 }, { tee: [285, -46], cup: [272, -12], par: 3 }];
const TREES = [[178, -61], [180, -36], [194, -33.5], [222, -62.4], [224, -48], [222, -34], [228, -59], [231, -40], [232, -26], [231, -9], [180, 9], [190, 10.5], [214, 10], [226, 11], [247, -24], [254, -14], [252, -56], [262, -47], [271, -38], [276, -26], [290, -30], [291, -60], [292, -14], [262, -62], [234, -60], [288, 9], [292, 3], [258, 2], [232, 7],
  [179, 31], [187, 46], [196, 33], [202, 48], [222, 48], [221, 32], [236, 34], [243, 47], [252, 31], [259, 44], [268, 35], [275, 48], [283, 32], [291, 44], [288, 51], [248, 39], [184, 37.5]];
export const greenTrees = (list, r, solids) => { for (const [x, z] of TREES) { list.push({ x, z, s: 0.95 + r() * 0.45 }); solids.circle(x, z, 0.32); } };
export const greenBenches = [[200, 35.4, 0], [224, 41, Math.PI / 2], [262, 38, 0], [240, 52, Math.PI], [280, 41, 0], [202.6, -35.4, 0], [233, -16, -Math.PI / 2], [196, -65.6, Math.PI], [208, -65.6, Math.PI], [270, -65.6, Math.PI], [282, -65.6, Math.PI]];

// Speckled ground, in the chunky style of the rest of the town
const speck = (base, dots, n = 190) => { const r = seeded(base.length * 9 + n); return canvasTexture(128, 128, g => { g.fillStyle = base; g.fillRect(0, 0, 128, 128); for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.fillRect(r() * 124, r() * 124, 4, 3); } }, { repeat: true }); };

export function buildGreen(world, r) {
  const { scene, solids } = world, lay = (geo, tex, y) => { const P = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / 4, P.getZ(i) / 4); geo.translate(0, y, 0); scene.add(new THREE.Mesh(geo, ground(new THREE.MeshLambertMaterial({ map: tex }), tex === path || tex === dirt ? 'mud' : tex === sand ? 'sand' : 'grass'))); };
  const rect = (x0, z0, x1, z1) => new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), round = (x, z, rx, rz = rx, n = 30) => new THREE.CircleGeometry(1, n).rotateX(-Math.PI / 2).scale(rx, 1, rz).translate(x, 0, z);
  const path = speck('#d8c39a', ['#e6d3ac', '#c8b184', '#cfba8e']), fair = speck('#7ecb55', ['#8ad660', '#74bf4c', '#82d058']), green = speck('#9be56c', ['#a8ee7a', '#8fd962']), dirt = speck('#c08a55', ['#cc9862', '#b07c49', '#a87242'], 260), sand = speck('#efd991', ['#f8e7ab', '#dec67c']);
  // Paths
  for (const q of [[174, 37.2, 296, 39.8], [229, -64.6, 231.6, 53], [174, -4, 180, -1.4], [229, 13, 231.6, 15], [216, -46, 229, -43.4], [174, -46, 184, -43.4], [231.6, -3.6, 290, -1]]) lay(rect(...q), path, -0.017);
  // ---------- the football pitch ----------
  const { x0, z0, x1, z1 } = PITCH, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, grassA = speck('#6fbf49', ['#78c952', '#66b341']), grassB = speck('#62b03e', ['#6bba46', '#5aa538']), n = 8, w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) lay(rect(x0 + i * w, z0, x0 + (i + 1) * w, z1), i % 2 ? grassB : grassA, -0.012);
  const line = (x, z, lx, lz) => box(lx, 0.012, lz, '#f8fff0', x, 0.004, z), L = [line(mx, z0, x1 - x0, 0.14), line(mx, z1, x1 - x0, 0.14), line(x0, mz, 0.14, z1 - z0), line(x1, mz, 0.14, z1 - z0), line(mx, mz, 0.14, z1 - z0), tube(0.24, 0.24, 0.014, 10, '#f8fff0', mx, 0.005, mz)];
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; const g = box(0.8, 0.012, 0.14, '#f8fff0', 0, 0, 0); g.rotateY(Math.PI / 2 - a); g.translate(mx + Math.cos(a) * 3, 0.004, mz + Math.sin(a) * 3); L.push(g); }
  for (const [x, s] of [[x0, 1], [x1, -1]]) { L.push(line(x + s * 2.4, mz - 5.5, 4.8, 0.14), line(x + s * 2.4, mz + 5.5, 4.8, 0.14), line(x + s * 4.8, mz, 0.14, 11));
    for (const k of [-3, 3]) { L.push(tube(0.08, 0.08, 2, 7, '#ffffff', x, 1, mz + k), box(1.4, 0.06, 0.06, '#dfe6ea', x - s * 0.7, 0.05, mz + k), box(0.06, 1.9, 0.06, '#dfe6ea', x - s * 1.4, 0.95, mz + k)); solids.circle(x, mz + k, 0.12); } L.push(box(0.16, 0.16, 6.16, '#ffffff', x, 2, mz), box(0.06, 0.06, 6, '#dfe6ea', x - s * 1.4, 1.9, mz));
    for (let i = 0; i < 9; i++) L.push(box(0.03, 1.9, 0.03, '#eef4f6', x - s * 1.4, 0.95, mz - 2.7 + i * 0.675)); for (let i = 1; i < 4; i++) L.push(box(0.03, 0.03, 6, '#eef4f6', x - s * 1.4, i * 0.5, mz)); solids.rect(Math.min(x - s * 1.3, x - s * 1.5), mz - 3, Math.max(x - s * 1.3, x - s * 1.5), mz + 3); }
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) L.push(tube(0.03, 0.03, 1.1, 5, '#ffffff', x, 0.55, z), box(0.36, 0.24, 0.03, '#ff5f4a', x + 0.18, 0.98, z));
  // ---------- the bike track ----------
  const T = TRACK, ring = (a, b, ia, ib) => { const s = new THREE.Shape(), h = new THREE.Path(); s.absellipse(0, 0, a, b, 0, Math.PI * 2); h.absellipse(0, 0, ia, ib, 0, Math.PI * 2); s.holes.push(h); return new THREE.ShapeGeometry(s, 40).rotateX(-Math.PI / 2).translate(T.x, 0, T.z); };
  lay(ring(T.a + 0.5, T.b + 0.5, T.a, T.b), sand, -0.011); lay(ring(T.a, T.b, T.ia, T.ib), dirt, -0.013);
  for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283, x = T.x + Math.cos(a) * (T.ia - 0.4), z = T.z + Math.sin(a) * (T.ib - 0.4); world.add([tube(0.34, 0.34, 0.24, 9, i % 2 ? '#e8433a' : '#fff6e4', 0, 0.12, 0), tube(0.34, 0.34, 0.24, 9, '#2b2a32', 0, 0.36, 0)], x, z); }
  solids.rect(T.x - 10.5, T.z - 3.9, T.x + 10.5, T.z + 3.9); solids.rect(T.x - 13.8, T.z - 1.9, T.x + 13.8, T.z + 1.9); for (const s of [-1, 1]) for (const k of [-1, 1]) solids.circle(T.x + s * 8.4, T.z + k * 2.9, 1.5);
  for (let i = 0; i < 12; i++) for (let k = 0; k < 3; k++) L.push(box(0.5, 0.012, 0.5, (i + k) % 2 ? '#ffffff' : '#22252c', T.x - 0.75 + k * 0.5 + 0.25, 0.006, T.z + T.ib + 0.5 + i * 0.75 * 1.02));
  world.add([tube(0.1, 0.1, 3.4, 7, '#22364e', -3.4, 1.7, 0), tube(0.1, 0.1, 3.4, 7, '#22364e', 3.4, 1.7, 0), box(7.2, 0.9, 0.14, '#e8433a', 0, 3.1, 0), ...[...Array(12)].map((_, i) => box(0.6, 0.3, 0.16, i % 2 ? '#ffffff' : '#22252c', -3.3 + i * 0.6, 2.5, 0))], T.x, T.z - 3);
  for (let i = 0; i < 26; i++) world.add([ball(0.3, '#4d9440', 0, 0.2, 0, 1, 0.8, 1, 6)], T.x - 9 + r() * 18, T.z - 2.6 + r() * 5);
  // ---------- golf ----------
  HOLES.forEach((h, i) => {
    const [a, b] = h.tee, [c, d] = h.cup, len = Math.hypot(c - a, d - b), g = new THREE.PlaneGeometry(len + 3, 7).rotateX(-Math.PI / 2).rotateY(Math.atan2(-(d - b), c - a)).translate((a + c) / 2, 0, (b + d) / 2); lay(g, fair, -0.016); lay(round(c, d, 4.6, 4), green, -0.01); lay(round(a, b, 1.7), green, -0.0105);
    const u = (c - a) / len, v = (d - b) / len; for (const [k, s, q] of [[0.62, 5, 2.3], [0.9, -5.6, 2]]) lay(round(a + (c - a) * k - v * s, b + (d - b) * k + u * s, q, q * 0.75, 14), sand, -0.009);
    L.push(tube(0.13, 0.13, 0.02, 10, '#1a2a18', c, 0.006, d), tube(0.025, 0.025, 2.2, 5, '#ffffff', c, 1.1, d), box(0.7, 0.42, 0.03, ['#e8433a', '#ffd23f', '#3f86e0'][i], c + 0.36, 1.95, d)); for (const s of [-1, 1]) L.push(ball(0.11, '#e8433a', a - v * s, 0.1, b + u * s, 1, 1, 1, 6));
  });
  for (const [q, col] of [[POND, 1], [LAKE, 1]]) { void col; const m = new THREE.Mesh(new THREE.CircleGeometry(q.r, 26), new THREE.MeshLambertMaterial({ color: '#4fbfe0' })); m.rotation.x = -Math.PI / 2; m.position.set(q.x, 0.03, q.z); scene.add(m); (world.ponds ||= []).push(m); const e = []; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; e.push(ball(0.42, i % 3 ? '#b0a791' : '#9a917d', Math.cos(a) * q.r, 0.08, Math.sin(a) * q.r, 1.1, 0.6, 1, 6)); } for (const [x, z] of [[-1.4, 0.4], [1.2, -1], [0.6, 1.7]]) e.push(ball(0.28, '#fffaf0', x, 0.18, z, 1.25, 0.7, 0.9, 8), ball(0.15, '#3a8a5a', x + 0.26, 0.42, z + 0.08, 1, 1, 1, 7), box(0.14, 0.05, 0.1, '#f08a2a', x + 0.42, 0.4, z + 0.12)); for (let i = 0; i < 5; i++) e.push(tube(0.34, 0.34, 0.03, 8, '#4fae4a', Math.cos(i * 1.4) * q.r * 0.66, 0.06, Math.sin(i * 1.4) * q.r * 0.66)); world.add(e, q.x, q.z); solids.circle(q.x, q.z, q.r + 0.2); }
  meshOf(scene, L);
  // ---------- the meadow: picnic tables, and flowers everywhere ----------
  for (const [x, z] of [[193, 43], [238, 42], [256, 34], [270, 44], [285, 36]]) { world.add([box(1.8, 0.08, 0.8, '#d79a5c', 0, 0.72, 0), box(0.1, 0.7, 0.7, '#8a5a2c', -0.6, 0.35, 0), box(0.1, 0.7, 0.7, '#8a5a2c', 0.6, 0.35, 0), box(1.8, 0.07, 0.3, '#c98d4e', 0, 0.42, 0.75), box(1.8, 0.07, 0.3, '#c98d4e', 0, 0.42, -0.75), box(0.7, 0.02, 0.5, '#e8433a', 0.2, 0.77, 0), tube(0.1, 0.1, 0.16, 7, '#fff6e4', 0.1, 0.85, 0.05), ball(0.1, '#ffb23e', 0.4, 0.84, -0.05, 1, 1, 1, 6)], x, z); solids.rect(x - 0.95, z - 0.92, x + 0.95, z + 0.92); world.shade(x + 0.1, z - 0.1, 1.2, 1.1); }
  const on = (x, z) => (x > x0 - 1 && x < x1 + 1 && z > z0 - 1 && z < z1 + 1) || ((x - T.x) / (T.a + 1)) ** 2 + ((z - T.z) / (T.b + 1)) ** 2 < 1 || Math.hypot(x - LAKE.x, z - LAKE.z) < 6 || Math.hypot(x - POND.x, z - POND.z) < 7 || Math.abs(x - 230.3) < 2 || Math.abs(z - 38.5) < 2 || z < -64 || (z > 5 && z < 28) || HOLES.some(h => { const [a, b] = h.tee, [c, d] = h.cup, q = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); return Math.hypot(x - a - (c - a) * q, z - b - (d - b) * q) < 5; });
  const cols = ['#ffd23f', '#ff8fb0', '#ffffff', '#b06cf0', '#ff7a5e']; for (let i = 0; i < 620; i++) { const x = 176 + r() * 118, z = -63 + r() * 115; if (on(x, z)) continue; const c = cols[(Math.sin(x * 0.2) + Math.cos(z * 0.23) + 2.2) * 1.1 | 0]; world.add([tube(0.02, 0.02, 0.22, 4, '#3f8a35', 0, 0.11, 0), ball(0.09, c, 0, 0.25, 0, 1, 0.7, 1, 5)], x, z); }
  for (const [x, z, s] of [[183, -32, 1], [226, -20, 1.2], [235, -34, 1], [257, -8, 1.1], [283, -20, 1], [266, 50, 1], [206, 31, 1.1], [246, 50.5, 1]]) world.add([ball(0.7 * s, '#4d9440', 0, 0.35, 0, 1, 0.75, 1, 8), ball(0.5 * s, '#5fae4a', 0.5, 0.3, 0.2, 1, 0.75, 1, 7)], x, z);
  buildRailway(world);
}

// The railway runs along the top edge. Two little stations stop here.
export const TRACK_Z = -72.6, TUNNELS = [177.4, 292.6];
function buildRailway(world) {
  const { scene, solids } = world, p = [], X0 = GREEN.x0, X1 = GREEN.x1, L = X1 - X0, m = (X0 + X1) / 2; p.push(box(L, 0.06, 4.2, '#8f8678', m, -0.01, TRACK_Z)); for (let x = X0 + 0.5; x < X1; x += 0.9) p.push(box(0.34, 0.06, 2.9, '#6b4a34', x, 0.03, TRACK_Z)); for (const s of [-0.8, 0.8]) p.push(box(L, 0.1, 0.1, '#c4cad2', m, 0.1, TRACK_Z + s));
  for (const [x, s] of [[TUNNELS[0], 1], [TUNNELS[1], -1]]) p.push(box(3.4, 3.6, 4.6, '#a8543c', x - s * 1.8, 1.8, TRACK_Z), box(3.8, 0.24, 5, '#f4ead2', x - s * 1.8, 3.7, TRACK_Z), box(0.1, 2.7, 3.2, '#0f0d14', x - s * 0.06, 1.35, TRACK_Z), ball(1.6, '#5fa045', x - s * 1.8, 3.8, TRACK_Z - 0.6, 1.1, 0.5, 1.2, 9));
  for (let x = X0 + 3.6; x < X1 - 3; x += 2.4) if (!STATIONS.some(s => s.open && Math.abs(s.x - x) < 15)) p.push(box(2.4, 0.08, 0.08, '#ffffff', x + 1.2, 0.72, -69.9), box(2.4, 0.08, 0.08, '#ffffff', x + 1.2, 0.4, -69.9), box(0.12, 0.9, 0.12, '#ffffff', x, 0.45, -69.9));
  for (const s of STATIONS.filter(q => q.open)) {
    p.push(box(28, 0.05, 5, '#cfc6b4', s.x, 0, -67.6), box(28, 0.03, 0.26, '#ffd34a', s.x, 0.03, -69.5), box(28, 0.04, 0.3, '#f4ead2', s.x, 0.02, -69.95)); for (let x = -13; x < 14; x += 2) p.push(box(0.96, 0.02, 0.96, '#bfb5a1', s.x + x, 0.03, -68 + ((x + 13) % 4 ? 0.9 : -0.3)));
    // A little wooden waiting room behind the line, its name on the front
    p.push(box(11, 2.9, 1.5, '#f0dcae', s.x, 1.45, -76), box(11.1, 0.7, 1.56, '#3f8f5a', s.x, 0.35, -76), box(12, 0.24, 2.6, '#2f6f48', s.x, 3, -75.6)); for (let i = 0; i < 20; i++) p.push(box(0.6, 0.3, 0.06, i % 2 ? '#ffffff' : '#2f6f48', s.x - 5.7 + i * 0.6, 2.8, -74.3)); for (const x of [-4, 4]) p.push(box(1.3, 1, 0.1, '#a9d8e6', s.x + x, 1.6, -75.2), box(1.5, 0.1, 0.2, '#ffffff', s.x + x, 1.06, -75.2));
    for (const x of [-11, 11]) p.push(tube(0.07, 0.09, 3.2, 7, '#2f6f48', s.x + x, 1.6, -65.4), box(2.2, 0.5, 0.12, '#2f6f48', s.x + x, 2.9, -65.4)); solids.circle(s.x - 11, -65.4, 0.15); solids.circle(s.x + 11, -65.4, 0.15);
  }
  meshOf(scene, p); solids.rect(X0, -76, X1, -70.05);
}

// ---------- a ball you can kick about ----------
const FB = S.football;
export class Football {
  constructor(scene, crowd, runner, hooks) {
    Object.assign(this, { crowd, runner, hooks }); this.b = { x: 201, y: 0, z: -48, vx: 0, vy: 0, vz: 0 }; this.wait = 0; this.cool = 0;
    const g = [ball(0.34, '#ffffff', 0, 0, 0, 1, 1, 1, 12)]; for (const [x, y, z] of [[0, 1, 0], [0, -1, 0], [0.9, 0.4, 0.2], [-0.9, 0.4, -0.2], [0.2, 0.3, 0.93], [-0.2, 0.3, -0.93], [0.6, -0.5, -0.6], [-0.6, -0.5, 0.6]]) { const l = Math.hypot(x, y, z); g.push(ball(0.12, '#22252c', x / l * 0.27, y / l * 0.27, z / l * 0.27, 1, 1, 1, 6)); }
    this.mesh = new THREE.Mesh(clean(g), new THREE.MeshLambertMaterial({ vertexColors: true })); scene.add(this.mesh); this.spin = new THREE.Vector3();
    this.keepers = [[PITCH.x0 + 1, Math.PI / 2, '#ffd23f'], [PITCH.x1 - 1, -Math.PI / 2, '#3f86e0']].map(([x, yaw, c]) => crowd.add({ helmet: c, stripe: '#ffffff', pattern: 'half', top: c, legs: '#22252c', scarf: '#ffffff', topStyle: 'number' }, x, -48, { staff: true, yaw, pace: FB.keeper }));
  }
  near(p) { const m = this.match && this.match.on ? 16 : 6; return p.x > PITCH.x0 - m && p.x < PITCH.x1 + m && p.z > PITCH.z0 - m && p.z < PITCH.z1 + m; }
  centre() { this.wait = 0; Object.assign(this.b, { x: 201, z: -48, y: 2.5, vx: 0, vy: 0, vz: 0 }); }
  update(dt, outside, shadows) {
    const b = this.b, R = this.runner, p = R.pos; if (!outside || !this.near(p)) return; this.cool -= dt; shadows.push([b.x, b.z, 0.7]);
    if (this.wait > 0 && (this.wait -= dt) <= 0) this.centre();
    const d = Math.hypot(b.x - p.x, b.z - p.z), reach = R.ride ? 1.1 : 0.72;
    if (this.cool <= 0 && !this.wait && b.y < 0.9 && d < reach && !this.goal) { const s = Math.sin(R.yaw), c = Math.cos(R.yaw), k = d || 1, ux = (b.x - p.x) / k * 0.45 + s * 0.55, uz = (b.z - p.z) / k * 0.45 + c * 0.55, l = Math.hypot(ux, uz) || 1, v = Math.max(3.5, R.speed * FB.kick); let nx = ux / l, nz = uz / l;
      // Running roughly towards a goal? The ball bends a little that way, to the side the keeper isn't.
      const k2 = nx < 0 ? 0 : 1, keep = this.keepers[k2], gx = (k2 ? PITCH.x1 : PITCH.x0) - b.x, gz = -48 + (keep.z > -48 ? -1.9 : 1.9) - b.z, gl = Math.hypot(gx, gz) || 1; if (nx * gx / gl + nz * gz / gl > 0.78) { nx += (gx / gl - nx) * FB.aim; nz += (gz / gl - nz) * FB.aim; const m = Math.hypot(nx, nz); nx /= m; nz /= m; } b.vx = nx * v; b.vz = nz * v; b.vy = R.speed > 3 ? 2.4 : 0.6; this.cool = 0.25; this.last = 'me'; if (this.match && this.match.on) this.match.on.touches++; this.hooks.kick(v); }
    b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; if (b.y > 0) b.vy -= 13 * dt; else { b.y = 0; b.vy = b.vy < -1.4 ? -b.vy * 0.5 : 0; } const f = Math.exp(-dt * (b.y > 0.05 ? 0.25 : FB.slows)); b.vx *= f; b.vz *= f; if (Math.hypot(b.vx, b.vz) < 0.15) b.vx = b.vz = 0;
    const inGoal = Math.abs(b.z + 48) < 2.9, { x0, x1, z0, z1 } = PITCH;
    for (const q of this.keepers) { const want = Math.max(-50.6, Math.min(-45.4, b.z)), gap = want - q.z, move = Math.abs(b.x - q.x) < 17 ? Math.sign(gap) * Math.min(Math.abs(gap), FB.keeper * dt) : 0; q.z += move; q.speed = Math.abs(move) / Math.max(dt, 0.001); if (!this.wait && Math.hypot(b.x - q.x, b.z - q.z) < 0.62 && b.y < 1.3) { const s = Math.sign(201 - q.x); b.vx = s * 6; b.vz = (Math.random() - 0.5) * 5; b.vy = 2; this.hooks.kick(5); if (Math.random() < 0.5) this.crowd.speak(q, pick(['Saved!', 'Not today!', 'Got it!', 'Ooh, nice try.']), 1.8); } }
    if (!this.wait && inGoal && b.y < 1.9 && (b.x < x0 - 0.1 || b.x > x1 + 0.1)) { this.wait = 1.6; b.vx *= 0.15; b.vz *= 0.2; const q = this.keepers[b.x < 201 ? 0 : 1]; this.crowd.speak(q, pick(['What a shot!', 'Didn\'t see that coming!', 'Ref!']), 2.4); const home = b.x > 201; if (this.match && this.match.on) this.match.goal(home, this.last === 'me'); else this.hooks.goal(); this.last = null; }
    if (this.wait > 0) { b.x = Math.max(x0 - 1.1, Math.min(x1 + 1.1, b.x)); } else { const mouth = inGoal && b.y < 1.9; if (b.x < x0 && !mouth) { b.x = x0; b.vx = Math.abs(b.vx) * 0.6; } if (b.x > x1 && !mouth) { b.x = x1; b.vx = -Math.abs(b.vx) * 0.6; } } if (b.z < z0) { b.z = z0; b.vz = Math.abs(b.vz) * 0.6; } if (b.z > z1) { b.z = z1; b.vz = -Math.abs(b.vz) * 0.6; }
    // Stuck in a corner? It rolls back out.
    if (!this.wait && Math.min(b.x - x0, x1 - b.x) < 0.5 && Math.min(b.z - z0, z1 - b.z) < 0.5) { b.vx = Math.sign(201 - b.x) * 3.2; b.vz = Math.sign(-48 - b.z) * 2.2; }
    const v = Math.hypot(b.vx, b.vz); if (v > 0.1) { this.spin.set(b.vz / v, 0, -b.vx / v); this.mesh.rotateOnWorldAxis(this.spin, v * dt / 0.34); } this.mesh.position.set(b.x, 0.34 + b.y, b.z);
  }
}

// ---------- golf: three holes ----------
const GO = S.golf;
export class Golf {
  constructor(scene, runner, state, hooks) {
    Object.assign(this, { runner, state, hooks }); this.on = null; this.b = { x: 0, y: 0, z: 0 }; this.mesh = new THREE.Mesh(clean([ball(0.13, '#ffffff', 0, 0.13, 0, 1, 1, 1, 9)]), new THREE.MeshBasicMaterial({ color: '#ffffff' })); this.mesh.visible = false; scene.add(this.mesh); this.meter = null; this.bar = $('swing');
  }
  nearTee(p) { const [x, z] = HOLES[0].tee; return !this.on && Math.hypot(p.x - x, p.z - z) < 2.4; }
  byBall(p) { return !!this.on && !this.fly && Math.hypot(p.x - this.b.x, p.z - this.b.z) < 1.9; }
  get locked() { return !!this.meter; }
  start() { this.on = { h: 0, goes: 0, total: 0 }; this.place(HOLES[0].tee); this.hooks.hole(1, HOLES[0].par); }
  place([x, z]) { Object.assign(this.b, { x, y: 0, z }); this.mesh.visible = true; this.mesh.position.set(x, 0, z); this.fly = null; }
  stop() { this.on = null; this.fly = null; this.meter = null; this.mesh.visible = false; this.bar.hidden = true; }
  left() { const [x, z] = HOLES[this.on.h].cup; return Math.hypot(x - this.b.x, z - this.b.z); }
  // One button: the first tap starts the bar, the second hits the ball. Stop it on the yellow mark for a perfect shot.
  press() {
    if (!this.meter) { const d = this.left(), club = GO.clubs.find(c => c >= d * 1.1) || GO.clubs.at(-1); this.meter = { t: 0, v: 0, club, want: Math.min(0.96, d / club) }; $('swingmark').style.left = this.meter.want * 100 + '%'; $('swingname').textContent = `${Math.round(d)} m to the hole`; this.bar.hidden = false; return; }
    const m = this.meter, [cx, cz] = HOLES[this.on.h].cup, d = this.left() || 0.01, off = m.v - m.want, good = Math.abs(off) < GO.perfect, go = good ? d : Math.max(0.5, m.v * m.club), side = good ? 0 : (Math.random() - 0.5) * Math.abs(off) * 0.9, ux = (cx - this.b.x) / d, uz = (cz - this.b.z) / d, c = Math.cos(side), s = Math.sin(side);
    this.meter = null; this.bar.hidden = true; this.on.goes++; this.fly = { t: 0, sx: this.b.x, sz: this.b.z, ex: this.b.x + (ux * c - uz * s) * go, ez: this.b.z + (ux * s + uz * c) * go, high: m.club > 10 ? Math.min(6, go * 0.2) : 0, secs: 0.45 + go / 26 }; this.hooks.hit(m.club > 10, good);
  }
  update(dt) {
    if (this.meter) { const m = this.meter; m.t += dt; const u = (m.t / GO.barTime) % 2; m.v = u < 1 ? u : 2 - u; $('swingfill').style.width = m.v * 100 + '%'; }
    const f = this.fly; if (!f) return; f.t += dt / f.secs; const u = Math.min(1, f.t), b = this.b; b.x = f.sx + (f.ex - f.sx) * u; b.z = f.sz + (f.ez - f.sz) * u; b.y = Math.sin(u * Math.PI) * f.high; this.mesh.position.set(b.x, b.y, b.z); if (u < 1) return; this.fly = null;
    const o = this.on; if (this.left() < GO.holeSize || o.goes >= GO.mostGoes) { o.total += o.goes; const par = HOLES[o.h].par, goes = o.goes, inIt = this.left() < GO.holeSize; o.h++; o.goes = 0; if (o.h >= HOLES.length) { const total = o.total; this.stop(); this.hooks.done(total); } else { this.hooks.holed(goes, par, inIt, o.h + 1); this.place(HOLES[o.h].tee); } return; }
    if (Math.hypot(b.x - POND.x, b.z - POND.z) < POND.r + 0.8) { const a = Math.atan2(f.sz - POND.z, f.sx - POND.x); this.place([POND.x + Math.cos(a) * (POND.r + 1.6), POND.z + Math.sin(a) * (POND.r + 1.6)]); this.hooks.splash(); }
    b.x = Math.max(233, Math.min(294, b.x)); b.z = Math.max(-63.5, Math.min(-3, b.z)); this.mesh.position.set(b.x, 0, b.z);
  }
  next() { return this.fly ? { x: this.fly.ex, y: 1, z: this.fly.ez, words: 'Fore!', far: true } : { x: this.b.x, y: 0.8, z: this.b.z, words: this.meter ? 'Tap when the bar hits the yellow mark' : `Hole ${this.on.h + 1}. ${this.on.goes ? 'Go to your ball' : 'Go to the first tee'.replace('first', ['first', 'second', 'third'][this.on.h])}`, far: true }; }
}
