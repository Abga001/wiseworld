// The world: ground, fountain, trees, benches, walls, flowers and light.
import * as THREE from './lib/three.min.js';
import { box, tube, ball, paint, at, join, seeded, canvasTexture } from './shapes.js';
import { ground as seasonal, onSeason, snowy, treeTone } from './seasons.js';
import { VIEW } from './movement.js';
import { townGround, townWater, buildTown, townTrees, stall, STALLS, TOWN_BENCHES, TOWN_LAMPS } from './town.js';

export const HALF = 15;          // the square is 30 x 30 metres
const SKY = '#8fc7d8';

// ---------- pictures for the ground, drawn in code ----------
export function cobbles() {
  const r = seeded(7), tones = ['#cdb283', '#bfa271', '#d8c094', '#b89a69', '#c9ad7c', '#d2b88a', '#c4aa80'];
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#86694a'; g.fillRect(0, 0, w, h);
    const rows = 12, rh = h / rows;
    for (let y = 0; y < rows; y++) {
      const n = 7, off = (y % 2) * (w / n / 2);
      const cuts = [...Array(n)].map((_, i) => off + i * w / n + (r() - 0.5) * 16);
      for (let i = 0; i < n; i++) {
        const x0 = cuts[i], x1 = i === n - 1 ? cuts[0] + w : cuts[i + 1], tone = tones[(r() * tones.length) | 0];
        const specks = [...Array(14)].map(() => [r(), r(), r()]);
        for (const shift of [0, -w]) {
          const x = x0 + shift + 2.5, yy = y * rh + 2.5, ww = x1 - x0 - 5, hh = rh - 5;
          const pathOf = (a, b, c, d) => { g.beginPath(); g.roundRect(a, b, c, d, 8); g.fill(); };
          g.fillStyle = '#9c7e55'; pathOf(x, yy, ww, hh);
          g.fillStyle = tone; pathOf(x, yy, ww, hh - 3);
          g.globalAlpha = 0.28; g.fillStyle = '#fff3d0'; g.fillRect(x + 7, yy, ww - 14, 3); g.fillRect(x, yy + 7, 3, hh - 16);
          for (const [a, b, c] of specks) {
            g.globalAlpha = 0.12 + c * 0.15; g.fillStyle = c > 0.5 ? '#fff6dc' : '#7c5f3c';
            g.fillRect(x + 5 + a * (ww - 14), yy + 4 + b * (hh - 12), 4, 3);
          }
          g.globalAlpha = 1;
        }
      }
    }
  }, { repeat: true });
}

function grass() {
  const r = seeded(21);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#5f9a3c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) {
      g.fillStyle = ['#548c35', '#6ba945', '#79b850', '#4f8632'][(r() * 4) | 0];
      const x = r() * w, y = r() * h, l = 4 + r() * 8;
      g.fillRect(x, y, 3, l); g.fillRect(x + 3, y + 3, 3, l * 0.6);
    }
  }, { repeat: true });
}

function leaves() {
  const r = seeded(5);
  return canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 620; i++) {
      const v = 95 + (r() * 160 | 0);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect((r() * 32 | 0) * 4, (r() * 32 | 0) * 4, 4 + (r() * 2 | 0) * 4, 4);
    }
  }, { repeat: true });
}

// ---------- reusable pieces. Each returns simple coloured shapes ----------
const WOOD = '#a8622c', WOOD_D = '#7d4420', IRON = '#2d3038', STONE = '#a9a294';

export function bench() {
  const p = [];
  for (let i = 0; i < 3; i++) p.push(box(1.7, 0.07, 0.15, i % 2 ? '#b56c33' : WOOD, 0, 0.45, -0.17 + i * 0.18));
  for (let i = 0; i < 2; i++) p.push(box(1.7, 0.16, 0.06, i ? '#b56c33' : WOOD, 0, 0.68 + i * 0.21, -0.31 - i * 0.05, -0.18));
  for (const x of [-0.68, 0.68]) {
    p.push(box(0.09, 0.44, 0.09, IRON, x, 0.22, 0.17), box(0.09, 0.98, 0.09, IRON, x, 0.49, -0.27, -0.1));
    p.push(box(0.08, 0.07, 0.5, IRON, x, 0.64, -0.05));
  }
  return p;
}

function lamp() {
  return [
    tube(0.17, 0.22, 0.25, 8, IRON, 0, 0.125, 0), tube(0.06, 0.08, 2.5, 7, IRON, 0, 1.4, 0), tube(0.12, 0.05, 0.14, 8, IRON, 0, 2.66, 0),
    box(0.3, 0.38, 0.3, '#ffe9a6', 0, 2.92, 0), tube(0.03, 0.3, 0.22, 4, IRON, 0, 3.2, 0, 0, Math.PI / 4),
    ball(0.05, '#e8b23a', 0, 3.34, 0, 1, 1, 1, 6),
  ];
}

export const PETALS = ['#ff5f7c', '#ffd23f', '#ffffff', '#b06cf0', '#ff8f3a', '#5fb0ff'];
export function flower(x, y, z, r, tone) {
  const h = 0.16 + r() * 0.16;
  return [
    box(0.035, h, 0.035, '#3f7d2e', x, y + h / 2, z),
    at(paint(new THREE.OctahedronGeometry(0.085), tone), x, y + h + 0.03, z, 0, r() * 3),
  ];
}

export function pot(r) {
  const p = [tube(0.3, 0.21, 0.42, 9, '#d0662f', 0, 0.21, 0), tube(0.34, 0.34, 0.1, 9, '#e07a3c', 0, 0.42, 0), tube(0.28, 0.28, 0.02, 9, '#4a2f1c', 0, 0.48, 0)];
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, d = i ? 0.17 : 0;
    p.push(at(paint(new THREE.IcosahedronGeometry(0.15), ['#3f8a35', '#56a341', '#2f7430'][i % 3]), Math.cos(a) * d, 0.56 + r() * 0.1, Math.sin(a) * d, r() * 3, r() * 3));
  }
  const tone = PETALS[(r() * PETALS.length) | 0];
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(), d = 0.08 + r() * 0.17; p.push(...flower(Math.cos(a) * d, 0.55, Math.sin(a) * d, r, tone)); }
  return p;
}

// A low wall built out of separate stones.
export function stoneWall(x0, z0, x1, z1, height, r, thick = 0.5) {
  const p = [], len = Math.hypot(x1 - x0, z1 - z0), alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const rows = Math.max(1, Math.round((height - 0.12) / 0.26)), rh = (height - 0.12) / rows, tones = ['#b0a791', '#9f967f', '#bdb49d', '#a79d86', '#948b78'];
  const put = (mid, w, h, d, y, tone) => {
    const t = mid / len, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    p.push(alongX ? box(w, h, d, tone, x, y, z) : box(d, h, w, tone, x, y, z));
  };
  put(len / 2, len, height - 0.14, thick - 0.1, (height - 0.14) / 2, '#6f6655');
  for (let row = 0; row < rows; row++) {
    let u = row % 2 ? -0.35 : 0;
    while (u < len) {
      const w = 0.62 + r() * 0.3, a = Math.max(0, u), b = Math.min(len, u + w);
      if (b - a > 0.08) put((a + b) / 2, b - a - 0.05, rh - 0.045, thick - 0.03 + r() * 0.03, rh * (row + 0.5), tones[(r() * 5) | 0]);
      u += w;
    }
  }
  const caps = Math.max(1, Math.round(len / 1.1));
  for (let i = 0; i < caps; i++) put((i + 0.5) * len / caps, len / caps - 0.04, 0.12, thick + 0.1, height - 0.06, i % 2 ? '#c9c0a9' : '#d3cab3');
  return p;
}

function gate(open = false) {
  const p = [];
  for (const x of [-1.15, 1.15]) p.push(box(0.3, 1.15, 0.3, '#c9c0a9', x, 0.57, 0), box(0.42, 0.14, 0.42, '#d9d0b9', x, 1.2, 0));
  if (open) return p;
  for (let i = 0; i < 7; i++) p.push(box(0.16, 0.74 + Math.sin(i / 6 * Math.PI) * 0.16, 0.06, '#f2ead6', -0.84 + i * 0.28, 0.48, 0));
  p.push(box(1.95, 0.09, 0.08, '#dcd2ba', 0, 0.3, 0.05), box(1.95, 0.09, 0.08, '#dcd2ba', 0, 0.66, 0.05));
  return p;
}

function cat() {
  const o = '#e98a3a', d = '#c3661f';
  return [
    ball(0.23, o, 0, 0.13, 0, 1.35, 0.72, 0.95, 10), ball(0.13, o, 0.27, 0.19, 0.08, 1, 0.95, 1, 9),
    at(paint(new THREE.ConeGeometry(0.05, 0.1, 4), d), 0.24, 0.33, 0.15), at(paint(new THREE.ConeGeometry(0.05, 0.1, 4), d), 0.31, 0.33, 0.01),
    box(0.06, 0.3, 0.35, d, -0.05, 0.15, 0, 0, 0, 0.1), ball(0.06, '#fff0da', 0.37, 0.15, 0.12, 1, 0.8, 1, 6),
    at(paint(new THREE.TorusGeometry(0.24, 0.045, 5, 9, 2.4), d), 0, 0.06, 0.02, Math.PI / 2, 0.4),
  ];
}

function treeShape(detail, kind) {
  const r = seeded(33), leaf = '#ffffff';
  if (kind === 'pine') {
    const p = [tube(0.14, 0.24, 1.3, 7, '#6b4a2e', 0, 0.65, 0)];
    for (const [y, w, h] of [[1.35, 1.5, 1.15], [2.15, 1.22, 1.1], [2.95, 0.92, 1.05], [3.75, 0.6, 1.0]]) { const g = new THREE.ConeGeometry(w, h, 9, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) < 0) { const k = 0.9 + ((Math.round(Math.atan2(P.getZ(i), P.getX(i)) * 4) % 2) ? 0.16 : 0); P.setXYZ(i, P.getX(i) * k, P.getY(i), P.getZ(i) * k); } g.computeVertexNormals(); p.push(at(paint(g, leaf, (pp, n, i) => 0.45 + 0.75 * Math.max(0, pp.getY(i) / h + 0.5) + (pp.getX(i) > 0 ? 0 : 0.1)), 0, y, 0, 0, y * 2)); }
    return leafUV(tagLeaves(join(p.map(q => { q.deleteAttribute('uv'); return q; }))));
  }
  const birch = kind === 'birch', p = birch ? [tube(0.09, 0.15, 2.6, 7, '#efeae0', 0, 1.3, 0), tube(0.04, 0.06, 0.9, 5, '#e0d9cc', 0.28, 2, 0.1, 0, 0, -0.7), ...[0.4, 0.8, 1.15, 1.55].map((y, i) => box(0.16, 0.05, 0.05, '#4a423c', i % 2 ? 0.03 : -0.03, y, 0.11)), ...[0.6, 1.0, 1.4].map(y => box(0.05, 0.05, 0.16, '#4a423c', 0.11, y, 0))] : [tube(0.13, 0.24, 1.9, 7, '#7a5232', 0, 0.95, 0), tube(0.07, 0.1, 0.9, 5, '#6b472b', 0.3, 1.9, 0.1, 0, 0, -0.7)];
  const blobs = birch ? [[0, 3.7, 0, 0.82], [0.5, 3.0, 0.2, 0.62], [-0.5, 3.15, 0.15, 0.66], [0.05, 2.85, -0.45, 0.58], [0.05, 4.35, 0, 0.5]] : [[0, 3.0, 0, 1.15], [0.85, 2.5, 0.25, 0.8], [-0.8, 2.55, 0.35, 0.85], [0.15, 2.4, 0.9, 0.78], [-0.1, 2.5, -0.85, 0.8], [0.35, 3.65, -0.1, 0.72]];
  for (const [x, y, z, s] of blobs) {
    const g = new THREE.IcosahedronGeometry(s, detail), P = g.attributes.position, seen = new Map();
    for (let i = 0; i < P.count; i++) {               // crinkle it a little
      const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(3)).join();
      if (!seen.has(k)) seen.set(k, 0.88 + r() * 0.24);
      const m = seen.get(k); P.setXYZ(i, P.getX(i) * m, P.getY(i) * m * 0.92, P.getZ(i) * m);
    }
    g.computeVertexNormals();
    p.push(at(paint(g, leaf, (pp, n, i) => 0.38 + 1.0 * Math.max(0, (pp.getY(i) / s + 1) / 2)), x, y, z));
  }
  const g = join(p.map(q => { q.deleteAttribute('uv'); return q; }));
  return leafUV(tagLeaves(g));
}
// Marks which parts are leaves (drawn in greys), so only they change colour with the seasons.
function tagLeaves(g) { const c = g.attributes.color, n = c.count, a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = Math.abs(c.getX(i) - c.getY(i)) < 1e-4 && Math.abs(c.getY(i) - c.getZ(i)) < 1e-4 ? 1 : 0; g.setAttribute('aLeaf', new THREE.BufferAttribute(a, 1)); return g; }

export function leafUV(g) {
  const P = g.attributes.position, N = g.attributes.normal, uv = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i += 3) {
    const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i));
    for (let j = i; j < i + 3; j++) {
      const x = P.getX(j), y = P.getY(j), z = P.getZ(j);
      uv[j * 2] = (nx > ny && nx > nz ? z : x) * 0.55; uv[j * 2 + 1] = (ny >= nx && ny >= nz ? z : y) * 0.55;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// ------------------------------------------------------------
export class World {
  constructor(scene, solids) {
    this.scene = scene; this.solids = solids; this.time = 0;
    this.shadows = [];
    this.tall = [];                // buildings, which fade when they're in front of you
    this.groups = new Map();       // shapes waiting to be joined, by patch of ground
    const r = this.r = seeded(99);

    scene.background = new THREE.Color(SKY);
    this.night = { value: 0 }; scene.add(this.hemi = new THREE.HemisphereLight('#e6f1ff', '#b98f5e', 1.75));
    const sun = this.sun = new THREE.DirectionalLight('#ffdfa8', 2.5);
    sun.position.set(-5, 11, 8.5);
    scene.add(sun);

    this.ground();
    this.fountain();
    this.edges(r);
    buildTown(this, r);
    this.furniture(r);
    this.trees(r);
    this.finish();
    this.groundMarks();
  }

  // Add shapes to the world at a place, turned by "turn".
  add(shapes, x, z, turn = 0, y = 0) {
    const key = Math.floor((x + 60) / 7.5) + ',' + Math.floor((z + 60) / 7.5);
    if (!this.groups.has(key)) this.groups.set(key, []);
    for (const g of shapes) {
      if (turn) g.rotateY(turn);
      g.translate(x, y, z);
      g.deleteAttribute('uv');
      this.groups.get(key).push(g);
    }
  }
  // Soft shadows. In the square they are painted on the ground; further out they are little flat shapes.
  shade(x, z, rx, rz = rx, dark = 0.34) { if (Math.abs(x) < 20 && Math.abs(z) < 20) this.shadows.push([x, z, rx, rz, dark]); else (this.far ||= []).push({ x, z, rx, rz, s: Math.max(rx, rz) }); }

  ground() {
    const flat = (w, h, tex, rep, y, kind) => {
      tex.repeat.set(w / rep, h / rep);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), seasonal(new THREE.MeshLambertMaterial({ map: tex }), kind));
      m.rotation.x = -Math.PI / 2; m.position.y = y; this.scene.add(m);
    };
    flat(980, 320, grass(), 4, -0.03, 'grass');
    flat(HALF * 2, HALF * 2, cobbles(), 7, 0, 'pave');
    townGround(this);
    // A ring of paving round the fountain.
    const r = seeded(3), ringTex = canvasTexture(256, 64, (g, w, h) => {
      g.fillStyle = '#7f6248'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < 2; y++) for (let i = 0; i < 4; i++) {
        const x = i * 64 + (y ? 32 : 0);
        g.fillStyle = y ? ['#d99a63', '#cf8c55', '#e0a671', '#c98650'][i] : ['#e6d3a6', '#dcc796', '#eadab2', '#d8c18e'][i];
        for (const s of [0, -w]) { g.beginPath(); g.roundRect(x + s + 2, y * 32 + 2, 60, 28, 6); g.fill(); }
        void r;
      }
    }, { repeat: true });
    const ring = new THREE.RingGeometry(2.6, 4.9, 48, 1), P = ring.attributes.position, uv = ring.attributes.uv;
    const row = P.count / 2;
    for (let i = 0; i < P.count; i++) uv.setXY(i, (i % row) / 48 * 8, i < row ? 0 : 1);
    const m = new THREE.Mesh(ring, new THREE.MeshLambertMaterial({ map: ringTex }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.012; this.scene.add(m);
  }

  fountain() {
    const lathe = (pts, tone, seg = 28) => paint(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg), tone);
    this.add([
      lathe([[2.55, 0], [2.55, 0.42], [2.68, 0.45], [2.68, 0.6], [2.2, 0.6], [2.2, 0.1]], '#b3ada3'),
      tube(0.5, 0.62, 0.35, 12, '#a39d92', 0, 0.3, 0), tube(0.24, 0.32, 1.5, 10, '#bdb7ab', 0, 1.1, 0),
      lathe([[0.2, 1.62], [0.75, 1.78], [1.12, 2.02], [1.16, 2.12], [1.02, 2.12], [0.9, 2.0]], '#c6c0b4', 22),
      tube(0.09, 0.14, 0.4, 8, '#bdb7ab', 0, 2.15, 0), ball(0.14, '#d9b24a', 0, 2.42, 0, 1, 1, 1, 8),
    ], 0, 0);
    this.solids.circle(0, 0, 2.68);
    this.shade(0.55, -0.55, 3.2, 3.2, 0.4);

    const r = seeded(12);
    this.waterTex = canvasTexture(64, 64, (g, w, h) => {
      g.fillStyle = '#46b9d6'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) { g.fillStyle = ['#7fdcec', '#37a5c6', '#b9f1f7'][i % 3]; g.fillRect((r() * 16 | 0) * 4, (r() * 32 | 0) * 2, 6 + r() * 12, 2); }
    }, { repeat: true });
    const pool = new THREE.CircleGeometry(2.25, 28), P = pool.attributes.position, uv = pool.attributes.uv;
    for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) * 0.7, P.getY(i) * 0.7);
    const mat = this.waterMat = new THREE.MeshBasicMaterial({ map: this.waterTex });
    townWater(this, mat);
    for (const [s, y] of [[1, 0.46], [0.45, 2.08]]) {
      const m = new THREE.Mesh(pool, mat); m.rotation.x = -Math.PI / 2; m.scale.setScalar(s); m.position.y = y; this.scene.add(m); (this.ponds ||= []).push(m);
    }
    // Falling drops
    this.drops = new THREE.InstancedMesh(new THREE.BoxGeometry(0.075, 0.15, 0.075), new THREE.MeshBasicMaterial({ color: '#dff8ff' }), 60);
    this.drops.frustumCulled = false; this.scene.add(this.drops);
  }

  // Low walls round the square, with an open gateway on each side.
  edges(r) {
    const E = HALF - 0.1, gap = 1.3, gates = { n: -9.5, s: 0, e: -1.5, w: -3.5 }, T = 0.25;
    this.leafy = [];
    const run = (mid, fn) => { fn(-E, mid - gap); fn(mid + gap, E); };
    run(gates.n, (a, b) => { this.add(stoneWall(a, -E, b, -E, 0.55, r), 0, 0); this.solids.rect(a, -E - T, b, -E + T); });
    run(gates.w, (a, b) => { this.add(stoneWall(-E, a, -E, b, 0.55, r), 0, 0); this.solids.rect(-E - T, a, -E + T, b); });
    run(gates.s, (a, b) => { this.add(stoneWall(a, E, b, E, 0.5, r), 0, 0); this.solids.rect(a, E - T, b, E + T); });
    run(gates.e, (a, b) => { this.add(stoneWall(E, a, E, b, 0.5, r), 0, 0); this.solids.rect(E - T, a, E + T, b); });
    this.add(gate(true), gates.n, -E); this.add(gate(true), gates.s, E); this.add(gate(true), -E, gates.w, Math.PI / 2); this.add(gate(true), E, gates.e, Math.PI / 2);
  }

  furniture(r) {
    // more: extra length at each end, to take in the flowerpots beside it, so there is no gap to get caught in
    const put = (x, z, turn, lo = 0, hi = 0) => {
      this.add(bench(), x, z, turn);
      const side = Math.abs(Math.sin(turn)) > 0.5, a = side ? 0.34 : 0.85, b = side ? 0.85 : 0.34;
      this.solids.rect(x - a - (side ? 0 : lo), z - b - (side ? lo : 0), x + a + (side ? 0 : hi), z + b + (side ? hi : 0)); this.shade(x + 0.2, z - 0.2, a + 0.25, b + 0.25);
    };
    const P = 0.75;
    for (const b of TOWN_BENCHES) put(...b);
    put(0, -6, 0, P, P); put(-6, 0, Math.PI / 2, 0, P); put(6, -1.6, -Math.PI / 2); put(0.2, 6.4, Math.PI, 0, P);
    put(-12.9, 4.5, Math.PI / 2, P, P); put(10, -13.3, 0); put(8.4, 11.6, Math.PI, P, 0);
    this.add(cat(), -6.0, 0.25, 1.2, 0.49);       // asleep on a bench

    this.lamps = [];
    for (const [x, z] of [[-5.4, -5.4], [5.4, -5.4], [-5.4, 5.4], [8.4, 7.4], [-12.6, -12.6], [12.8, 12.8], ...TOWN_LAMPS]) {
      this.lamps.push({ x, z, s: 1, mid: 1.7, wide: 0.55, tall: 1.5, inside: false }); this.solids.circle(x, z, 0.24); this.shade(x + 0.2, z - 0.2, 0.55, 0.55, 0.4);
    }

    const pots = [
      [-1.25, -6], [1.25, -6], [-6, 1.25], [7.15, 11.6], [-12.9, 5.75], [-12.9, 3.25], [1.45, 6.4]];
    for (const [x, z] of pots) { this.add(pot(r), x, z, r() * 3); this.shade(x + 0.15, z - 0.15, 0.5); }

    // Raised flower beds with low stone sides. Good things to run along.
    for (const [x0, z0, x1, z1] of [[-12.2, -8.2, -8.2, -6.8], [1.6, -11.6, 6.6, -10.2], [10.6, 2.6, 12.0, 7.8], [-9.6, 11.4, -4.8, 12.8]]) {
      const w = x1 - x0, d = z1 - z0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, t = 0.28;
      this.add([box(w - 0.3, 0.1, d - 0.3, '#5a3a22', 0, 0.36, 0)], mx, mz);
      this.add([...stoneWall(x0, z0 + t / 2, x1, z0 + t / 2, 0.45, r, t), ...stoneWall(x0, z1 - t / 2, x1, z1 - t / 2, 0.45, r, t),
        ...stoneWall(x0 + t / 2, z0, x0 + t / 2, z1, 0.45, r, t), ...stoneWall(x1 - t / 2, z0, x1 - t / 2, z1, 0.45, r, t)], 0, 0);
      const n = Math.round(w * d * 6);
      for (let i = 0; i < n; i++) {
        const x = x0 + 0.45 + r() * (w - 0.9), z = z0 + 0.4 + r() * (d - 0.8);
        if (i % 3 === 0) this.add([at(paint(new THREE.IcosahedronGeometry(0.2 + r() * 0.08), ['#3f8a35', '#56a341', '#2f7430'][i % 3 + (r() * 2 | 0)]), 0, 0, 0, r() * 3, r() * 3)], x, z, 0, 0.44);
        this.add(flower(0, 0.38, 0, r, PETALS[(i + (w * 3 | 0)) % 6]), x, z);
      }
      this.solids.rect(x0, z0, x1, z1); this.shade(mx + 0.2, mz - 0.2, w / 2 + 0.35, d / 2 + 0.35);
    }
  }

  trees(r) {
    const list = townTrees(this, r);
    for (const t of list) {
      if (!t.inside) continue;
      const k = 0.85;
      this.add([...stoneWall(-k, -k + 0.12, k, -k + 0.12, 0.42, r, 0.24), ...stoneWall(-k, k - 0.12, k, k - 0.12, 0.42, r, 0.24),
        ...stoneWall(-k + 0.12, -k, -k + 0.12, k, 0.42, r, 0.24), ...stoneWall(k - 0.12, -k, k - 0.12, k, 0.42, r, 0.24),
        box(1.4, 0.1, 1.4, '#5a3a22', 0, 0.32, 0)], t.x, t.z);
      this.solids.rect(t.x - k, t.z - k, t.x + k, t.z + k);
      this.shade(t.x + 0.15, t.z - 0.15, 1.15, 1.15, 0.3);
    }
    for (const t of list) Object.assign(t, { mid: 2.8, wide: 1.9, tall: 2.1 });
    for (const t of list) this.shade(t.x + 1.1, t.z - 1.5, 1.9 * t.s, 1.7 * t.s, 0.42);

    this.leafTex = leaves();
    // Trees and lamps in front of the player turn see-through in a dotted pattern, like old consoles did.
    const mats = [this.leafTex, null, this.leafTex].map(map => new THREE.MeshLambertMaterial({ vertexColors: true, map }));
    for (const mat of mats) mat.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFade; attribute float aLeaf; varying float vFade;').replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb = color.rgb * mix(vec3(1.0), instanceColor.rgb, aLeaf);\n#endif')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = aFade;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          if (vFade < 0.99) {
            vec2 q = floor(mod(gl_FragCoord.xy, 4.0));
            float b = mod(q.x + q.y * 2.0, 4.0) * 4.0 + mod(q.y + floor(q.x * 0.5) * 2.0, 4.0);
            if (vFade * 16.0 < b + 0.5) discard;
          }`);
    }; mats.forEach((m, i) => { m.customProgramCacheKey = () => 'tree' + i; snowy(m, [0.3, 0.6, 0.72][i], i === 2 ? 'aLeaf * color.r' : 'normal.y'); });
    // Trees you can stand behind are more detailed than the ones out on the grass.
    const o = new THREE.Object3D(), tint = new THREE.Color();
    const plant = (trees, geo, mat, vary) => {
      const fade = new THREE.InstancedBufferAttribute(new Float32Array(trees.length).fill(1), 1);
      geo.setAttribute('aFade', fade);
      const m = new THREE.InstancedMesh(geo, mat, trees.length);
      trees.forEach((t, i) => {
        o.position.set(t.x, t.inside ? 0.1 : vary ? -0.1 : 0, t.z); o.rotation.y = vary ? r() * 6.28 : 0; o.scale.setScalar(t.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); t.matrix = o.matrix.clone();
        if (vary) { t.pick = r(); t.tint = treeTone(t, 1, tint).clone(); m.setColorAt(i, t.tint); } t.clear = 1;
      });
      (this.plants ||= []).push({ m, trees, fade });
      m.frustumCulled = false; this.scene.add(m);
    };
    plant(list.filter(t => t.inside), treeShape(2), mats[0], true); plant(list.filter(t => !t.inside && !t.kind), treeShape(1), mats[0], true); for (const k of ['pine', 'birch']) plant(list.filter(t => t.kind === k), treeShape(1, k), k === 'pine' ? mats[2] : mats[0], true);
    onSeason(i => { for (const t of list) treeTone(t, i, t.tint); });
    plant(this.lamps, join(lamp().map(g => { g.deleteAttribute('uv'); return g; })), mats[1], false);
    this.stalls = STALLS.map(([x, z]) => ({ x, z, s: 1, mid: 1.3, wide: 1.9, tall: 1.6, inside: false }));
    plant(this.stalls, join(stall().map(g => { g.deleteAttribute('uv'); return g; })), mats[1], false);
    for (const [x, z] of STALLS) { this.solids.rect(x - 1.35, z - 0.5, x + 1.35, z + 0.5); this.shade(x + 0.3, z - 0.3, 1.9, 1.1); }
    this.treeList = list;
    const hedges = new THREE.Mesh(leafUV(join(this.leafy.map(g => { g.deleteAttribute('uv'); return g; }))), snowy(new THREE.MeshLambertMaterial({ vertexColors: true, map: this.leafTex })));
    this.scene.add(hedges); onSeason(i => hedges.material.color.set(['#e8ffd0', '#ffffff', '#ffdca8', '#dfeaf0'][i]));
  }

  finish() {
    const mat = snowy(new THREE.MeshLambertMaterial({ vertexColors: true }));
    for (const list of this.groups.values()) this.scene.add(new THREE.Mesh(join(list), mat));
    this.groups.clear();
  }

  // Soft shadows, paths and worn patches, all painted into one see-through sheet over the ground.
  groundMarks() {
    const size = 44, px = 1024, k = px / size, r = seeded(44);
    const tex = canvasTexture(px, px, g => {
      const X = v => (v + size / 2) * k;
      const soft = (x, z, rx, rz, a, rgb = '38,20,48') => {
        g.save(); g.translate(X(x), X(z)); g.scale(rx * k, rz * k);
        const gr = g.createRadialGradient(0, 0, 0.45, 0, 0, 1);
        gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore();
      };
      for (let i = 0; i < 26; i++) soft((r() - 0.5) * 30, (r() - 0.5) * 30, 1.5 + r() * 3, 1.5 + r() * 3, 0.07, i % 2 ? '255,230,170' : '90,60,30');
      for (const q of this.shadows) soft(...q);
      // The far walls shade their own feet.
      g.fillStyle = 'rgba(38,20,48,.22)'; g.fillRect(X(-HALF + 0.3), X(-HALF + 0.3), 29.4 * k, 0.55 * k);
      // Fallen leaves and petals under the trees
      for (const t of this.treeList) if (t.inside) for (let i = 0; i < 22; i++) {
        const a = r() * 6.3, d = 1 + r() * 2.2; g.fillStyle = ['#7fb04a', '#d9a13a', '#5f9a3c'][i % 3];
        g.fillRect(X(t.x + Math.cos(a) * d), X(t.z + Math.sin(a) * d), 3, 2);
      }
    }, { smooth: true });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.016; m.renderOrder = 1; this.scene.add(m);
  }

  update(dt, player, camera) {
    this.time += dt;
    const T = this.time;
    this.waterTex.offset.set(Math.sin(T * 0.5) * 0.08, T * 0.06);
    const m = this._m || (this._m = new THREE.Matrix4()), n = this.drops.count;
    for (let i = 0; i < n; i++) {
      const a = (i % 12) / 12 * Math.PI * 2 + Math.floor(i / 12) * 0.05, t = (T * 1.15 + i * 0.2 + (i % 12) * 0.37) % 1;
      const d = 1.1 + t * 0.62; m.makeTranslation(Math.cos(a) * d, 2.1 + t * 0.25 - t * t * 1.9, Math.sin(a) * d); this.drops.setMatrixAt(i, m);
    }
    this.drops.instanceMatrix.needsUpdate = true;

    // Fade any tree that is between the camera and the player.
    const R = VIEW.right, U = VIEW.up, F = VIEW.forward;
    (this.fading ||= [...this.treeList, ...this.lamps, ...this.stalls]).forEach(t => {
      const dx = player.x - t.x, dz = player.z - t.z;
      const side = dx * R.x + dz * R.z, upBy = dx * U.x + dz * U.z + (0.9 - t.mid * t.s) * U.y, deeper = dx * F.x + dz * F.z + (0.9 - t.mid) * F.y;
      const hides = deeper > 0 && Math.abs(side) < t.wide * t.s && Math.abs(upBy) < t.tall * t.s;
      const want = hides ? 0.2 : 1, now = t.clear;
      if (Math.abs(want - now) > 0.005) t.clear = now + (want - now) * (1 - Math.exp(-dt * 9));
    });
    // The same for buildings: look from the player towards the camera and see what's in the way.
    for (const b of this.tall) {
      let hides = false; const far = b.high / 1.685;
      if (player.x > b.x0 - far - 1 && player.z > b.z0 - far - 1 && player.x < b.x1 + 1 && player.z < b.z1 + 1) for (let t = 0; t < far && !hides; t += 0.4) { const x = player.x + t, z = player.z + t; hides = x > b.x0 - 0.5 && x < b.x1 + 0.5 && z > b.z0 - 0.5 && z < b.z1 + 0.3; }
      b.fade.value += ((hides ? 0.22 : 1) - b.fade.value) * (1 - Math.exp(-dt * 9)); if (!hides && b.fade.value > 0.985) b.fade.value = 1;
    }
    // Shadows further out, then trees and lamps: only the ones near the screen are sent to be drawn.
    if (!this.farMesh) {
      const tex = canvasTexture(64, 64, g => { const q = g.createRadialGradient(32, 32, 12, 32, 32, 31); q.addColorStop(0, 'rgba(38,20,48,.42)'); q.addColorStop(1, 'rgba(38,20,48,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }, { smooth: true });
      this.farMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), this.far.length);
      this.farMesh.frustumCulled = false; this.farMesh.renderOrder = 1; this.scene.add(this.farMesh);
    }
    let count = 0; for (const q of this.far) if (camera.sees(q.x, q.z, 1 + q.s)) this.farMesh.setMatrixAt(count++, m.makeScale(q.rx, 1, q.rz).setPosition(q.x, 0.018, q.z));
    this.farMesh.count = count; this.farMesh.instanceMatrix.needsUpdate = true;
    for (const { m, trees, fade } of this.plants) {
      let n = 0;
      for (const t of trees) if (!t.gone && camera.sees(t.x, t.z, 4.5 * t.s)) { m.setMatrixAt(n, t.matrix); if (t.tint) m.setColorAt(n, t.tint); fade.array[n++] = t.clear; }
      m.count = n; m.instanceMatrix.needsUpdate = fade.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}
