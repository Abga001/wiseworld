// The woods, west of town. Chop trees, carry the logs to the sawmill, and be home before dark: that's when the wolves come out.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { box, tube, ball, paint, at, seeded, canvasTexture } from './shapes.js';
import { WILD, WANDER, COINS } from './places.js';
import { ground } from './seasons.js';
import { clean } from './things.js';

const W = S.wood, V = S.wolves, G = WILD.woods;
export const SAWMILL = { x: -143.5, z: -30 }, CLEARINGS = [[-214, 12, 8], [-162, 40, 6], [-222, -56, 7], [-163, -60, 6], [-226, 36, 6.5], [-176, -37, 4]], POOL = { x: -226, z: 36, r: 3.4 };
// The paths. Each is a list of points it wanders through, and how wide it is. The first is the muddy road.
const WAYS = [
  [6.4, [[-266, -21], [-246, -21.5], [-228, -19.2], [-210, -22.4], [-190, -19.4], [-172, -22.2], [-154, -20], [-140, -21.3], [-129, -21]], true],
  [2.9, [[-130.5, 30], [-139, 29.5], [-148, 26], [-162, 39], [-180, 33], [-196, 38], [-206, 24], [-214, 16]]],
  [2.9, [[-130.5, -52], [-140, -51.5], [-150, -46], [-163, -59], [-185, -51], [-205, -62], [-222, -55], [-238, -42], [-236, -21]]],
  [2.5, [[-172, -22], [-176, -37], [-185, -51]]], [2.5, [[-170, -22], [-165, -6], [-178, 9], [-180, 33]]],
  [2.5, [[-211, 9], [-204, -5], [-211, -22], [-207, -41], [-205, -62]]], [2.5, [[-148, 26], [-145, 8], [-157, -6], [-153, -20]]],
  [2.3, [[-214, 16], [-230, 27], [-241, 12], [-238, -4], [-229, -20]]], [2.3, [[-178, 9], [-192, 2], [-204, -5]]], [2.5, [[-143, -40], [-150, -46]]], [2.2, [[-162, 39], [-158, 48], [-180, 47], [-196, 38]]],
];
const smooth = pts => { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'); return c.getSpacedPoints(Math.ceil(c.getLength() / 1.2)).map(p => [p.x, p.z]); };
export const PATHS = WAYS.map(([w, pts, muddy]) => ({ w, muddy, line: smooth(pts) }));
const open = (x, z, gap) => PATHS.some(q => q.line.some(([a, b]) => Math.hypot(a - x, b - z) < q.w / 2 + gap)) || CLEARINGS.some(c => Math.hypot(x - c[0], z - c[1]) < c[2] + gap) || (x > -153 && z > -42 && z < -24) || [...WANDER, ...COINS].some(([a, b]) => Math.hypot(a - x, b - z) < 0.7 + gap * 0.6);
// Where every tree stands. They can all be chopped. Pines to the north, birches to the south-west, and oaks in between.
export const TREES = (() => {
  const r = seeded(77), a = []; for (let i = 0; i < 9000 && a.length < 430; i++) { const x = G.x0 + 3 + r() * (G.x1 - G.x0 - 6), z = G.z0 + 3 + r() * (G.z1 - G.z0 - 6), gap = z < -34 ? 3.1 : 3.45; if (open(x, z, 1) || a.some(t => Math.hypot(t.x - x, t.z - z) < gap)) continue; const k = r(), north = Math.max(0, Math.min(1, (-z - 18) / 26)), west = x < -196 && z > -12 ? 0.65 : 0.12, kind = k < 0.1 + north * 0.68 ? 'pine' : r() < west ? 'birch' : undefined; a.push({ x, z, s: kind === 'pine' ? 0.85 + r() * 0.65 : 0.85 + r() * 0.5, wood: true, kind }); } return a;
})();
const open2 = (x, z, gap) => PATHS.some(q => q.line.some(([a, b]) => Math.hypot(a - x, b - z) < q.w / 2 + gap));
export const woodTrees = (list, solids) => { for (const t of TREES) { list.push(t); solids.circle(t.x, t.z, 0.34); } };
const speck = (base, dots, n = 200) => { const r = seeded(n); return canvasTexture(128, 128, g => { g.fillStyle = base; g.fillRect(0, 0, 128, 128); for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.fillRect(r() * 124, r() * 124, 4, 3); } }, { repeat: true }); };

export function buildWoods(world, r, plate) {
  const { scene, solids } = world, lay = (geo, tex, y, kind) => { const P = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / 4, P.getZ(i) / 4); geo.translate(0, y, 0); scene.add(new THREE.Mesh(geo, ground(new THREE.MeshLambertMaterial({ map: tex }), kind))); };
  const rect = (x0, z0, x1, z1) => new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), floor = speck('#55883c', ['#5f9443', '#4a7a33', '#6b8a3c', '#7a7a3a'], 260), dirt = speck('#a98356', ['#b89163', '#98744a', '#a27c50']);
  void dirt; lay(rect(G.x0, G.z0, G.x1, G.z1), floor, -0.02, 'woods'); for (const [x, z, q] of CLEARINGS) lay(new THREE.CircleGeometry(q, 24).rotateX(-Math.PI / 2).translate(x, 0, z), speck('#74b04c', ['#80bd57', '#69a243']), -0.016, 'grass');
  // Muddy paths with ragged edges. The road has ruts from the logging lorries, and puddles.
  const mud = road => { const q = seeded(road ? 9 : 14); return canvasTexture(128, 256, g => {
    for (let y = 0; y < 256; y += 4) { const a = 5 + q() * 9, b = 5 + q() * 9; g.fillStyle = '#8a6440'; g.fillRect(a, y, 128 - a - b, 4); g.fillStyle = '#96704a'; g.fillRect(a + 7, y, 128 - a - b - 14, 4); }
    g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 420; i++) { g.fillStyle = ['#7c5836', '#a27c52', '#8f6a44', '#6f4e30'][i % 4]; g.fillRect(q() * 124, q() * 252, 5, 4); }
    if (road) { for (const x of [32, 84]) for (let y = 0; y < 256; y += 4) { const o = Math.round(Math.sin(y / 256 * Math.PI * 4) * 2); g.fillStyle = '#5f4128'; g.fillRect(x + o, y, 13, 4); g.fillStyle = y % 8 ? '#6d4c30' : '#543820'; g.fillRect(x + 2 + o, y, 9, 4); } for (const [x, y, w, h] of [[28, 60, 20, 34], [80, 176, 22, 30], [56, 120, 14, 18]]) { g.fillStyle = '#57432f'; g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2 + 3, h / 2 + 3, 0, 0, 7); g.fill(); g.fillStyle = '#7f95a0'; g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); g.fill(); g.fillStyle = '#b4c8d0'; g.fillRect(x + 5, y + h * 0.35, w * 0.4, 3); } }
  }, { repeat: true }); }, skins = [mud(false), mud(true)].map(map => ground(new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false }), 'mud'));
  [...PATHS].reverse().forEach((q, k) => {
    const L = q.line, n = L.length, pos = [], uv = [], idx = [], nor = []; let run = 0; L.forEach(([x, z], i) => { const [a, b] = L[Math.max(0, i - 1)], [c, d] = L[Math.min(n - 1, i + 1)], l = Math.hypot(c - a, d - b) || 1, ux = -(d - b) / l, uz = (c - a) / l, w = q.w / 2 * (1 + 0.1 * Math.sin(i * 1.7 + k)); if (i) run += Math.hypot(x - L[i - 1][0], z - L[i - 1][1]); pos.push(x - ux * w, 0, z - uz * w, x + ux * w, 0, z + uz * w); uv.push(0, run / (q.muddy ? 9 : 5), 1, run / (q.muddy ? 9 : 5)); nor.push(0, 1, 0, 0, 1, 0); if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); const skin = skins[q.muddy ? 1 : 0]; skin.side = THREE.DoubleSide; const m = new THREE.Mesh(g, skin); m.position.y = 0.002 + k * 0.0006; m.renderOrder = 0.1 + k * 0.01; scene.add(m);
  });
  lay(rect(-152, -41, -133, -23.6), dirt, -0.013, 'mud');
  const put = (p, x, z, t = 0) => world.add(p, x, z, t), block = (x, z, w, d) => solids.rect(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
  // ---------- the sawmill ----------
  const roof = [...Array(10)].map((_, i) => box(0.72, 0.1, 5.4, i % 2 ? '#b8503a' : '#c8604a', -3.24 + i * 0.72, 3.1, 0, 0.2)); put([...[[-3.2, -2.2], [3.2, -2.2], [-3.2, 2.2], [3.2, 2.2]].map(([x, z]) => box(0.24, 3.1, 0.24, '#7a4a2a', x, 1.55, z)), ...roof, box(5.2, 0.8, 1, '#8a5a34', 0, 0.4, -0.6), box(5.2, 0.06, 1.1, '#b4bac4', 0, 0.83, -0.6), tube(0.62, 0.62, 0.05, 20, '#dfe4ea', 0.4, 0.95, -0.6, Math.PI / 2), tube(0.1, 0.1, 0.1, 8, '#d8322f', 0.4, 0.95, -0.56, Math.PI / 2), tube(0.24, 0.24, 2, 9, '#a5683a', -1.2, 1.08, -0.6, 0, 0, Math.PI / 2)], -143.5, -36.5); block(-143.5, -37.1, 5.3, 1.2); for (const [x, z] of [[-146.7, -38.7], [-140.3, -38.7], [-146.7, -34.3], [-140.3, -34.3]]) solids.circle(x, z, 0.18); world.shade(-143.2, -36.8, 4, 3);
  const pile = (n, c = '#a5683a') => { const p = []; for (let row = 0; row < n; row++) for (let i = 0; i < n - row; i++) p.push(tube(0.27, 0.27, 2.4, 9, i % 2 ? c : '#97602f', 0, 0.27 + row * 0.47, (i - (n - row - 1) / 2) * 0.55, 0, 0, Math.PI / 2), tube(0.21, 0.21, 2.42, 9, '#e0b27a', 0, 0.27 + row * 0.47, (i - (n - row - 1) / 2) * 0.55, 0, 0, Math.PI / 2)); return p; }; put(pile(4), -149.5, -36.8); block(-149.5, -36.8, 2.5, 2.3); put(pile(3), -149.4, -32.6); block(-149.4, -32.6, 2.5, 1.7); put([box(2.2, 0.05, 2.2, '#ffd34a', 0, 0.02, 0), box(1.9, 0.06, 1.9, '#a98356', 0, 0.02, 0)], SAWMILL.x, SAWMILL.z);
  put([box(2, 0.2, 0.5, '#e0b27a', 0, 0.1, 0), box(2, 0.2, 0.5, '#d6a468', 0.05, 0.3, 0.1), box(2, 0.2, 0.5, '#e0b27a', -0.05, 0.5, 0), box(2, 0.2, 0.5, '#d6a468', 0, 0.1, 0.6), box(2, 0.2, 0.5, '#e0b27a', 0, 0.3, 0.6)], -136.5, -38); block(-136.5, -37.7, 2.1, 1.2);
  // Signs at each way in
  for (const [x, z] of [[-134.6, 33.2], [-134.6, -48.8], [-154.6, -25.4]]) { put([tube(0.07, 0.08, 1.7, 6, '#7a4a2a', -0.8, 0.85, 0), tube(0.07, 0.08, 1.7, 6, '#7a4a2a', 0.8, 0.85, 0), box(2.3, 1, 0.12, '#a5683a', 0, 1.45, 0)], x, z); plate(scene, x, 1.66, z + 0.07, 2.2, 0.42)('THE WOODS', '#3b5a2a', '#ffe9b0'); plate(scene, x, 1.22, z + 0.07, 2.2, 0.36)('WOLVES AT NIGHT', '#8a1f1c', '#ffffff'); solids.circle(x - 0.8, z, 0.12); solids.circle(x + 0.8, z, 0.12); }
  // Ash's cabin, in the big clearing, with a camp fire
  const logs = []; for (let i = 0; i < 6; i++) logs.push(tube(0.2, 0.2, 5, 7, i % 2 ? '#9a6236' : '#8a5630', 0, 0.2 + i * 0.38, 1.8, 0, 0, Math.PI / 2), tube(0.2, 0.2, 5, 7, '#8a5630', 0, 0.2 + i * 0.38, -1.8, 0, 0, Math.PI / 2), tube(0.2, 0.2, 3.8, 7, '#8a5630', 2.4, 0.2 + i * 0.38, 0, Math.PI / 2), tube(0.2, 0.2, 3.8, 7, '#8a5630', -2.4, 0.2 + i * 0.38, 0, Math.PI / 2)); logs.push(box(5.8, 0.16, 2.6, '#4f7a4a', 0, 2.95, 1.05, 0.5), box(5.8, 0.16, 2.6, '#456b40', 0, 2.95, -1.05, -0.5), box(1, 1.8, 0.12, '#5a3420', 0, 0.9, 2.02), box(0.8, 0.7, 0.1, '#ffe08a', 1.5, 1.3, 2.02), box(0.5, 1.4, 0.5, '#8f8a84', -1.6, 3.4, -0.7)); put(logs, -215, 8.6); block(-215, 8.6, 5.4, 4.2);
  put([...[...Array(8)].map((_, i) => ball(0.2, '#9a958e', Math.cos(i * 0.785) * 0.62, 0.1, Math.sin(i * 0.785) * 0.62, 1, 0.8, 1, 6)), at(paint(new THREE.ConeGeometry(0.3, 0.8, 6), '#ff9a2e'), 0, 0.5, 0), at(paint(new THREE.ConeGeometry(0.17, 0.55, 6), '#ffe27a'), 0.05, 0.42, 0.1), tube(0.07, 0.07, 0.9, 5, '#6b3f22', 0, 0.16, 0, 1.3, 0.6)], -212, 14.4); solids.circle(-212, 14.4, 0.75); for (const [x, z, t] of [[-213.8, 15.2, 0.9], [-210.4, 15.4, -0.9]]) { put([tube(0.25, 0.25, 1.5, 8, '#a5683a', 0, 0.25, 0, 0, 0, Math.PI / 2)], x, z, t); solids.circle(x, z, 0.5); }
  // A quiet pool, and a ring of old standing stones
  const pool = new THREE.Mesh(new THREE.CircleGeometry(POOL.r, 26), new THREE.MeshLambertMaterial({ color: '#3f9ab8' })); pool.rotation.x = -Math.PI / 2; pool.position.set(POOL.x, 0.03, POOL.z); scene.add(pool); (world.ponds ||= []).push(pool); solids.circle(POOL.x, POOL.z, POOL.r + 0.2);
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; put(i % 4 ? [ball(0.4, i % 3 ? '#8f988a' : '#7d8678', 0, 0.08, 0, 1.1, 0.6, 1, 6)] : [0, 1, 2].flatMap(k => [tube(0.025, 0.03, 1, 4, '#5f9a3c', k * 0.14, 0.5, 0), tube(0.05, 0.05, 0.22, 5, '#7a4a2a', k * 0.14, 1.05, 0)]), POOL.x + Math.cos(a) * POOL.r, POOL.z + Math.sin(a) * POOL.r, a); } put([tube(0.5, 0.5, 0.05, 9, '#5fae4a', 0, 0.06, 0), ball(0.14, '#ffb3cd', 0, 0.14, 0, 1, 0.7, 1, 6)], POOL.x + 1, POOL.z - 0.8);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.4, x = -163 + Math.cos(a) * 4, z = -60 + Math.sin(a) * 4; if (open2(x, z, 0.9)) continue; put([box(0.7, 1.5 + (i % 3) * 0.35, 0.45, i % 2 ? '#98a09a' : '#868f8a', 0, 0.75, 0, 0, 0, (i % 2 ? 1 : -1) * 0.06), box(0.5, 0.12, 0.3, '#6fa04a', 0, 1.5 + (i % 3) * 0.3, 0)], x, z, a); solids.circle(x, z, 0.45); world.shade(x + 0.3, z - 0.3, 0.8); }
  // Bushes, mossy trunks and boulders, set where there's room to walk round them
  const KEEP = []; for (let i = 0; i < 2600 && KEEP.length < 150; i++) { const x = G.x0 + 2 + r() * 110, z = G.z0 + 2 + r() * 124; if (open(x, z, 0.9) || TREES.some(t => Math.hypot(t.x - x, t.z - z) < 1.75) || KEEP.some(([a, b]) => Math.hypot(a - x, b - z) < 2.6)) continue; KEEP.push([x, z]); const k = KEEP.length % 4, t = r() * 3;
    put(k === 0 ? [ball(0.5, '#3f7d3a', 0, 0.36, 0, 1, 0.85, 1, 8), ball(0.36, '#4f9040', 0.34, 0.28, 0.14, 1, 0.9, 1, 7), ball(0.34, '#47863c', -0.3, 0.26, 0.16, 1, 0.9, 1, 7), ...[0, 1, 2, 3, 4, 5].map(j => ball(0.06, '#e0403a', Math.cos(j) * 0.38, 0.45 + (j % 3) * 0.12, Math.sin(j) * 0.38, 1, 1, 1, 5))] : k === 1 ? [tube(0.24, 0.27, 1.2, 9, '#7a5232', 0, 0.25, 0, 0, 0, Math.PI / 2), tube(0.19, 0.19, 1.22, 9, '#d9b07a', 0, 0.25, 0, 0, 0, Math.PI / 2), box(0.8, 0.07, 0.3, '#6fa04a', -0.05, 0.5, 0)] : k === 2 ? [ball(0.48, '#9a9a94', 0, 0.22, 0, 1.1, 0.8, 0.9, 7), ball(0.3, '#84847e', 0.38, 0.14, 0.2, 1, 0.8, 1, 6), box(0.4, 0.05, 0.3, '#6fa04a', -0.05, 0.6, 0)] : [ball(0.5, '#4a8438', 0, 0.34, 0, 1.1, 0.8, 1, 8), ball(0.34, '#5b9a44', 0.3, 0.3, -0.2, 1, 0.9, 1, 7)], x, z, t); solids.circle(x, z, 0.46); world.shade(x + 0.15, z - 0.15, 0.75); }
  // Mushrooms, ferns, bluebells and twigs underfoot
  for (let i = 0; i < 620; i++) { const x = G.x0 + 2 + r() * 110, z = G.z0 + 2 + r() * 124; if (open(x, z, 0.3)) continue; const k = i % 7; put(k === 0 ? [tube(0.05, 0.06, 0.2, 6, '#fff6e4', 0, 0.1, 0), ball(0.16, '#e0402f', 0, 0.22, 0, 1, 0.6, 1, 8), ball(0.03, '#ffffff', 0.08, 0.3, 0.05, 1, 1, 1, 4), tube(0.04, 0.05, 0.14, 6, '#fff6e4', 0.24, 0.07, 0.1), ball(0.1, '#e0402f', 0.24, 0.15, 0.1, 1, 0.6, 1, 7)] : k === 1 ? [0, 1, 2, 3].flatMap(j => [tube(0.015, 0.02, 0.26, 4, '#4f8a3a', Math.cos(j * 2) * 0.16, 0.13, Math.sin(j * 2) * 0.16), ball(0.06, '#7a7ff0', Math.cos(j * 2) * 0.16, 0.28, Math.sin(j * 2) * 0.16, 1, 1.2, 1, 5)]) : k === 2 ? [tube(0.03, 0.04, 0.8, 5, '#7a5232', 0, 0.04, 0, 0, 0, Math.PI / 2), tube(0.02, 0.03, 0.4, 4, '#7a5232', 0.2, 0.05, 0.1, 0, 0.8, Math.PI / 2)] : [...Array(5)].map((_, j) => box(0.1, 0.03, 0.6, j % 2 ? '#4f9a3c' : '#3f8430', Math.cos(j * 1.26) * 0.2, 0.2, Math.sin(j * 1.26) * 0.2, -0.5, -j * 1.26 + 1.57)), x, z); }
}

export class Woods {
  constructor(scene, solids, carry, state, hooks) {
    Object.assign(this, { scene, carry, state, hooks }); this.loose = []; this.hit = null; this.t = 0; this.cuts = []; const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), g = clean([tube(0.3, 0.36, 0.4, 9, '#7a4a2a', 0, 0.2, 0), tube(0.24, 0.24, 0.02, 9, '#e0b27a', 0, 0.41, 0), tube(0.12, 0.12, 0.025, 8, '#c8955c', 0, 0.412, 0)]);
    this.stumps = [...Array(W.treesADay)].map(() => { const m = new THREE.Mesh(g, mat); m.visible = false; scene.add(m); return m; }); this.axe = new THREE.Mesh(clean([tube(0.03, 0.035, 0.8, 6, '#a5683a', 0, 0.2, 0), box(0.06, 0.2, 0.32, '#c4cad2', 0, 0.55, 0.12), box(0.05, 0.22, 0.06, '#f4f7fa', 0, 0.55, 0.3)]), mat); this.axe.visible = false; scene.add(this.axe);
  }
  get day() { return Math.floor(this.state.days + (this.state.clock - 6) / 24); }
  get left() { return this.state.wood.day === this.day ? Math.max(0, W.treesADay - this.state.wood.n) : W.treesADay; }
  inside(p) { return p.x < G.x1 - 1 && p.x > G.x0 - 2; }
  deep(p) { return this.inside(p) && p.x < G.x1 - 3; }
  nearest(p) { let best = null, d = 1e9; for (const t of TREES) if (!t.gone && !t.falling) { const q = Math.hypot(t.x - p.x, t.z - p.z); if (q < d) { d = q; best = t; } } return best && { t: best, d }; }
  update(dt, runner, outside) {
    const p = runner.pos, K = this.carry, st = this.state.wood; this.t += dt; this.axe.visible = false;
    if (st.day !== this.day) { st.day = this.day; st.n = 0; for (const t of this.cuts) { t.gone = false; t.matrix.copy(t.was); } this.cuts = []; for (const m of this.stumps) m.visible = false; }
    for (const t of this.cuts) if (t.falling !== undefined && t.falling !== null) {       // timber!
      t.falling += dt / 0.75; const u = Math.min(1, t.falling), a = u * u * 1.5; T.makeTranslation(-t.x, 0, -t.z); t.matrix.copy(T).multiply(t.was); R1.makeRotationAxis(AX.set(Math.cos(t.dir), 0, -Math.sin(t.dir)), a); t.matrix.premultiply(R1).premultiply(T.makeTranslation(t.x, 0, t.z));
      if (u >= 1) { t.falling = null; t.gone = true; const m = this.stumps[this.cuts.indexOf(t)]; if (m) { m.position.set(t.x, 0, t.z); m.visible = true; } this.hooks.down(t); for (let i = 0; i < W.logsATree; i++) { const s = Math.sin(t.dir), c = Math.cos(t.dir), b = K.make('log', { x: t.x + s * (0.9 + i * 0.7), y: 0.02, z: t.z + c * (0.9 + i * 0.7), yaw: t.dir }, 0.5); if (b) this.loose.push(b); } }
    }
    if (!outside || !this.inside(p)) { this.hit = null; if (!this.loose.length) return; }
    for (const b of this.loose) if (b.state === 'rest' && K.room('log') && Math.hypot(b.x - p.x, b.z - p.z) < 1.9 + (runner.ride ? 0.8 : 0)) { this.loose.splice(this.loose.indexOf(b), 1); K.take(b); break; }
    // Chopping: stand next to a tree
    const q = !runner.ride && outside && runner.still > 0.12 && (!K.arms.length || K.holding === 'log') && this.nearest(p); if (!q || q.d > 1.35) { this.hit = null; return; }
    if (!this.left) { if (!this.toldDone) { this.toldDone = this.day; this.hooks.enough(); } if (this.toldDone !== this.day) this.toldDone = 0; return; } if (K.arms.length >= K.limit) { if (!this.full) { this.full = 1; this.hooks.full(); } return; } this.full = 0;
    if (!this.hit || this.hit.t !== q.t) this.hit = { t: q.t, n: 0, c: 0 }; const h = this.hit; h.c += dt; const yaw = Math.atan2(q.t.x - p.x, q.t.z - p.z), sw = Math.min(1, h.c / W.chopTime), back = sw < 0.6 ? sw / 0.6 : 1 - (sw - 0.6) / 0.4; runner.yaw += Math.atan2(Math.sin(yaw - runner.yaw), Math.cos(yaw - runner.yaw)) * (1 - Math.exp(-dt * 14));
    this.axe.visible = true; this.axe.position.set(p.x + Math.sin(yaw) * 0.42 + Math.cos(yaw) * 0.12, 0.72 + back * 0.35, p.z + Math.cos(yaw) * 0.42 - Math.sin(yaw) * 0.12); this.axe.rotation.set(1.15 - back * 1.5, yaw, 0, 'YXZ');
    if (h.c >= W.chopTime) { h.c = 0; h.n++; this.hooks.chop(h.n); if (h.n >= W.chops) { const t = h.t; t.was ||= t.matrix.clone(); t.falling = 0; t.dir = yaw; this.cuts.push(t); st.n++; this.hit = null; } }
  }
  get chopping() { return !!this.hit; }
  // The sawmill takes your logs, one after another
  sell(dt, runner) { const K = this.carry, p = runner.pos; if (K.holding !== 'log' || K.wait > 0 || Math.hypot(p.x - SAWMILL.x, p.z - SAWMILL.z) > (runner.ride ? 4 : 2.2)) return; const n = this.sold = (this.sold || 0) + 1; K.give(() => ({ x: -149.4, y: 1.5 + (n % 3) * 0.1, z: -32.6, yaw: 1.57 }), b => K.vanish(b)); this.hooks.sold(); }
  drop() { const K = this.carry; for (const b of K.arms.filter(q => q.kind === 'log')) K.vanish(b); K.arms = K.arms.filter(q => q.kind !== 'log'); for (const b of this.loose) K.vanish(b); this.loose = []; }
}
const T = new THREE.Matrix4(), R1 = new THREE.Matrix4(), AX = new THREE.Vector3();

// ---------- the wolves ----------
export class Wolves {
  constructor(scene, solids, runner, camera, hooks) {
    Object.assign(this, { solids, runner, camera, hooks }); this.howl = 3; const c = '#5f6672', d = '#454b56', l = '#9aa2ae', mat = new THREE.MeshLambertMaterial({ vertexColors: true }), body = clean([ball(0.3, c, 0, 0.66, 0.1, 0.85, 0.95, 1.7, 9), ball(0.25, d, 0, 0.72, -0.35, 0.9, 0.9, 1.2, 8), ball(0.23, c, 0, 0.98, 0.72, 0.95, 0.9, 1, 9), box(0.17, 0.14, 0.3, l, 0, 0.9, 0.98), box(0.1, 0.08, 0.06, '#1a1418', 0, 0.95, 1.14), at(paint(new THREE.ConeGeometry(0.08, 0.22, 4), d), 0.12, 1.22, 0.68), at(paint(new THREE.ConeGeometry(0.08, 0.22, 4), d), -0.12, 1.22, 0.68), ball(0.2, l, 0, 0.62, 0.42, 0.8, 1, 0.7, 8), tube(0.06, 0.12, 0.66, 6, d, 0, 0.72, -0.86, -2)]), leg = clean([box(0.11, 0.55, 0.12, d, 0, -0.24, 0), box(0.13, 0.08, 0.18, l, 0, -0.5, 0.03)]), eye = clean([box(0.05, 0.05, 0.03, '#ffe14a', 0.09, 1.02, 0.93), box(0.05, 0.05, 0.03, '#ffe14a', -0.09, 1.02, 0.93)]);
    this.pack = [...Array(V.howMany)].map((_, i) => { const g = new THREE.Group(), legs = [[0.13, 0.42], [-0.13, 0.42], [0.13, -0.38], [-0.13, -0.38]].map(([x, z]) => { const m = new THREE.Mesh(leg, mat); m.position.set(x, 0.54, z); g.add(m); return m; }); g.add(new THREE.Mesh(body, mat), new THREE.Mesh(eye, new THREE.MeshBasicMaterial({ vertexColors: true }))); g.visible = false; scene.add(g); return { g, legs, x: 0, z: 0, yaw: 0, t: i * 1.7, on: false, dash: i * 2 + 2 }; });
  }
  get out() { return this.pack.some(w => w.on); }
  away() { for (const w of this.pack) { w.on = false; w.g.visible = false; w.wait = undefined; } }
  update(dt, night, inWoods, shadows) {
    const p = this.runner.pos; if (!night || !inWoods) { for (const w of this.pack) if (w.on) { w.on = this.camera.sees(w.x, w.z, 2) && night; w.g.visible = w.on; } if (!inWoods) { for (const w of this.pack) if (w.on) this.go(w, dt, -240, w.z, 4); } this.howl = 1; for (const w of this.pack) if (!w.on) w.wait = undefined; return; }
    if ((this.howl -= dt) <= 0) { this.howl = 9 + Math.random() * 8; this.hooks.howl(); }
    this.scared = Math.max(0, (this.scared || 0) - dt); this.brave = Math.max(0, (this.brave || 0) - dt);
    for (const w of this.pack) {
      if (!w.on && this.scared > 0) continue; if (!w.on) { if ((w.wait = (w.wait ?? 2 + this.pack.indexOf(w) * 2.5) - dt) > 0) continue; const a = Math.PI + (Math.random() - 0.5) * 2.4, d = 15 + Math.random() * 7, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (x > G.x0 && x < G.x1 - 6 && z > G.z0 && z < G.z1 && !this.camera.sees(x, z, 1) && this.solids.free(x, z, 0.5)) Object.assign(w, { on: true, x, z, dash: 4 + Math.random() * 4 }); continue; }
      w.dash -= dt; if (w.dash < -1.1) w.dash = 4 + Math.random() * 4; const d = Math.hypot(p.x - w.x, p.z - w.z), v = w.dash < 0 ? V.dashes : V.speed; if (d > 32) { w.on = false; w.g.visible = false; continue; }
      if (this.scared > 0) { this.go(w, dt, p.x + (w.x - p.x) / (d || 1) * 60, p.z + (w.z - p.z) / (d || 1) * 60, V.runsOff); shadows.push([w.x, w.z, 1.3]); continue; } if (d < V.barkAt && !this.brave && this.hooks.bark && this.hooks.bark()) { this.scared = V.scaredFor; this.brave = V.scaredFor + V.dogRests; continue; }
      const side = Math.sin(w.t * 0.9 + w.dash) * Math.min(3, d * 0.3), ux = (p.x - w.x) / (d || 1), uz = (p.z - w.z) / (d || 1); this.go(w, dt, p.x - uz * side, p.z + ux * side, v); shadows.push([w.x, w.z, 1.3]); if (d < 0.95 && !(this.runner.ride && this.runner.ride.size > 0.8)) { this.hooks.caught(); return; }
    }
  }
  go(w, dt, x, z, v) {
    const d = Math.hypot(x - w.x, z - w.z) || 1, ox = w.x, oz = w.z; w.x += (x - w.x) / d * v * dt; w.z += (z - w.z) / d * v * dt; P0.x = w.x; P0.z = w.z; this.solids.push(P0, 0.34); w.x = P0.x; w.z = P0.z; const m = Math.hypot(w.x - ox, w.z - oz); if (m < v * dt * 0.35) { const s = Math.sin(w.t * 0.7) > 0 ? 1 : -1; w.x += -(z - w.z) / d * s * v * dt; w.z += (x - w.x) / d * s * v * dt; P0.x = w.x; P0.z = w.z; this.solids.push(P0, 0.34); w.x = P0.x; w.z = P0.z; }
    w.t += dt; const a = Math.atan2(w.x - ox, w.z - oz); w.yaw += Math.atan2(Math.sin(a - w.yaw), Math.cos(a - w.yaw)) * (1 - Math.exp(-dt * 9)); w.g.visible = true; w.g.position.set(w.x, Math.abs(Math.sin(w.t * 9)) * 0.07, w.z); w.g.rotation.y = w.yaw; w.legs.forEach((l, i) => { l.rotation.x = Math.sin(w.t * 9 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.65; });
  }
}
const P0 = { x: 0, z: 0 };
