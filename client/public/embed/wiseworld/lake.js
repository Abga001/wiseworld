// The lake, east of Greenside: a boat to potter about in, fish to catch, and an island with a chest on it.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { ground, mapTone, onSeason } from './seasons.js';
import { box, tube, ball, paint, at, canvasTexture, seeded } from './shapes.js';
import { WILD } from './places.js';
import { clean } from './things.js';
import { pick } from './crowd.js';

const L = S.lake, G = WILD.lake;
export const WATER = { x: 352, z: -28, a: 42, b: 32 }, ISLE = { x: 363, z: -36, r: 7.5 };
// Jetties: where you stand, where the boat waits, and the planks between them.
export const DOCKS = [{ id: 'west', name: 'the marina', land: [314.6, -24], water: [319.4, -24], planks: [305, -25.2, 316.4, -22.8], off: -1.57 }, { id: 'isle', name: 'the island', land: [354.6, -36], water: [349.8, -36], planks: [352.8, -37.1, 359, -34.9], off: 1.57 }, { id: 'east', name: 'the far shore', land: [389.4, -24], water: [384.6, -24], planks: [387.6, -25.2, 399, -22.8], off: 1.57 }];
export const MARINA = { x: 302, z: -17.5 }, CHEST = { x: 366.5, z: -38.5 };
// name, least and most it's worth, how common it is, and its colour
export const FISH = [['Tiny tiddler', 2, 3, 30, '#9fd4e6'], ['Silver dace', 4, 6, 26, '#dfe8ee'], ['Stripy perch', 6, 10, 18, '#8fc05a'], ['Pink trout', 10, 16, 12, '#ff9fb0'], ['Grumpy pike', 18, 28, 6, '#6f8f4a'], ['Golden carp', 50, 75, 2, '#ffc62e'], ['Old boot', 1, 1, 6, '#8a5a3a']];
const TREES = [[300, -66], [308, -70], [322, -68], [340, -68], [358, -69], [378, -67], [394, -62], [404, -50], [408, -34], [405, -8], [396, 4], [384, 10], [366, 11], [346, 10], [326, 9], [308, 2], [301, 9], [300, -40], [303, -52], [411, 6], [300, 34], [312, 44], [326, 33], [340, 47], [354, 35], [370, 45], [384, 34], [398, 46], [410, 36], [318, 50], [362, 50], [392, 51], [404, 30]];
export const lakeTrees = (list, r, solids) => { for (const [x, z] of TREES) { list.push({ x, z, s: 1 + r() * 0.45 }); solids.circle(x, z, 0.34); } for (const [x, z] of [[360.5, -40], [368, -33.5], [363.5, -41]]) { list.push({ x, z, s: 0.9 }); solids.circle(x, z, 0.32); } };
const edge = (z, k = 0) => { const u = 1 - ((z - WATER.z) / (WATER.b + k)) ** 2; return u > 0 ? (WATER.a + k) * Math.sqrt(u) : 0; };

export function buildLake(world, r, plate) {
  const { scene, solids } = world, S1 = [];
  // The water is solid to walkers, in strips, with gaps for the island and the jetties.
  for (let z = WATER.z - WATER.b; z < WATER.z + WATER.b; z += 0.8) { const m = z + 0.4, e = edge(m); if (e < 0.5) continue; let spans = [[WATER.x - e, WATER.x + e]]; const holes = DOCKS.filter(d => m > d.planks[1] && m < d.planks[3]).map(d => [d.planks[0], d.planks[2]]), q = ISLE.r ** 2 - (m - ISLE.z) ** 2; if (q > 0) holes.push([ISLE.x - Math.sqrt(q), ISLE.x + Math.sqrt(q)]); for (const [a, b] of holes) spans = spans.flatMap(([c, d]) => [[c, Math.min(d, a)], [Math.max(c, b), d]].filter(s => s[1] - s[0] > 0.05)); for (const [a, b] of spans) solids.rect(a, z, b, z + 0.82); }
  const put = (p, x, z, t = 0) => world.add(p, x, z, t), disc = (x, z, rx, rz, c, y) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(rx, 1, rz), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); scene.add(m); onSeason(i => m.material.color.set(i === 3 ? '#eef4f9' : mapTone(c))); };
  disc(WATER.x, WATER.z, WATER.a + 1.8, WATER.b + 1.8, '#e3cf95', -0.016); disc(ISLE.x, ISLE.z, ISLE.r, ISLE.r, '#ecd89c', 0.05); disc(ISLE.x + 0.2, ISLE.z, ISLE.r - 1.5, ISLE.r - 1.5, '#7cc455', 0.06);
  for (let i = 0; i < 120; i++) { const a = i / 120 * 6.283, x = WATER.x + Math.cos(a) * (WATER.a + 0.3), z = WATER.z + Math.sin(a) * (WATER.b + 0.3); if (DOCKS.some(d => x > d.planks[0] - 0.6 && x < d.planks[2] + 0.6 && z > d.planks[1] - 0.5 && z < d.planks[3] + 0.5)) continue; if (i % 3) put([ball(0.34 + r() * 0.16, i % 2 ? '#b0a791' : '#9a917d', 0, 0.07, 0, 1.1, 0.6, 1, 6)], x, z); else put([...Array(5)].map((_, j) => tube(0.025, 0.035, 0.9 + r() * 0.5, 4, j % 2 ? '#6fa04a' : '#5a8a3c', -0.2 + j * 0.1, 0.45, (j % 2) * 0.14, 0, 0, (r() - 0.5) * 0.24)).concat([tube(0.05, 0.05, 0.24, 6, '#8a5a34', 0, 1.06, 0)]), x - Math.cos(a) * 0.9, z - Math.sin(a) * 0.9); }
  for (let i = 0; i < 46; i++) { const a = r() * 6.283, k = 0.78 + r() * 0.16, x = WATER.x + Math.cos(a) * WATER.a * k, z = WATER.z + Math.sin(a) * WATER.b * k; if (Math.hypot(x - ISLE.x, z - ISLE.z) < 9 || Math.abs(z + 24) < 3) continue; put([tube(0.36, 0.36, 0.03, 9, '#4fae4a', 0, 0.07, 0), ...(i % 4 ? [] : [ball(0.13, '#ff9fc4', 0, 0.14, 0, 1, 0.8, 1, 6)])], x, z); }
  for (const d of DOCKS) { const [x0, z0, x1, z1] = d.planks, n = Math.round((x1 - x0) / 0.5); for (let i = 0; i < n; i++) put([box(0.46, 0.08, z1 - z0, i % 2 ? '#c98d4e' : '#b97c40', 0, 0.06, 0)], x0 + (i + 0.5) * (x1 - x0) / n, (z0 + z1) / 2); for (const z of [z0, z1]) for (let x = x0 + 0.3; x <= x1; x += 2.6) { put([tube(0.11, 0.12, 0.7, 7, '#7a4a2a', 0, 0.3, 0), tube(0.13, 0.13, 0.08, 7, '#f4ead2', 0, 0.66, 0)], x, z); solids.circle(x, z, 0.12); } }
  // The marina: a hut, with a fish counter in front
  put([box(5, 2.6, 2.6, '#3f8fb0', 0, 1.3, -1.9), ...[...Array(10)].map((_, i) => box(0.5, 2.4, 0.06, i % 2 ? '#4f9fc0' : '#3a86a6', -2.25 + i * 0.5, 1.3, -0.58)), box(5.5, 0.16, 1.9, '#f4ead2', 0, 2.95, -1.1, 0.36), box(5.5, 0.16, 1.9, '#e6d9b8', 0, 2.95, -2.7, -0.36), box(3.4, 0.9, 0.8, '#ffffff', 0, 0.45, 0.2), box(3.5, 0.08, 0.9, '#bfe8f4', 0, 0.92, 0.2), ...[0, 1, 2, 3, 4].map(i => ball(0.17, FISH[i][4], -1.2 + i * 0.6, 1, 0.2, 1.6, 0.5, 0.7, 7)), box(0.9, 1.7, 0.06, '#1f5a78', -1.5, 0.9, -0.54)], MARINA.x, MARINA.z - 1.8); solids.rect(MARINA.x - 2.6, MARINA.z - 5.1, MARINA.x + 2.6, MARINA.z - 2.3); solids.rect(MARINA.x - 1.8, MARINA.z - 2.05, MARINA.x + 1.8, MARINA.z - 1.15); plate(scene, MARINA.x, 2.2, MARINA.z - 2.3, 3, 0.56)('THE MARINA', '#1f5a78', '#ffe9b0'); world.shade(MARINA.x + 0.3, MARINA.z - 3, 3, 2.2);
  // Tents and a picnic on the near shore, and the island's chest and flag
  for (const [x, z, c, t] of [[304, -33, '#ff8f4a', 0.4], [307, -37.5, '#4fae7a', -0.3], [404, -18, '#ffd23f', -1.2]]) { const g = new THREE.CylinderGeometry(1.5, 1.5, 2.6, 3); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI); put([at(paint(g, c), 0, 0.74, 0), box(0.7, 1, 0.06, '#3a2a30', 0, 0.55, 1.3)], x, z, t); solids.circle(x, z, 1.35); world.shade(x, z, 1.8, 1.8); }
  put([box(0.9, 0.5, 0.6, '#a5683a', 0, 0.25, 0), tube(0.3, 0.3, 0.9, 10, '#8a5630', 0, 0.5, 0, 0, 0, Math.PI / 2), box(0.94, 0.1, 0.64, '#ffc62e', 0, 0.46, 0), box(0.14, 0.2, 0.08, '#ffc62e', 0, 0.44, 0.32)], CHEST.x, CHEST.z); solids.rect(CHEST.x - 0.5, CHEST.z - 0.35, CHEST.x + 0.5, CHEST.z + 0.35); put([tube(0.05, 0.06, 3, 6, '#f4ead2', 0, 1.5, 0), box(0.9, 0.5, 0.03, '#f0604a', 0.47, 2.7, 0)], 364, -33); solids.circle(364, -33, 0.1);
  for (const [a, b] of [[298, 420]]) void [a, b]; const path = canvasTexture(64, 64, g => { const q = seeded(4); g.fillStyle = '#d8c39a'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 60; i++) { g.fillStyle = i % 2 ? '#e6d3ac' : '#c8b184'; g.fillRect(q() * 60, q() * 60, 4, 3); } }, { repeat: true }); for (const [x0, z0, x1, z1] of [[296, -25.2, 305, -22.8], [300.6, -22.8, 303.2, 15], [399, -25.2, 402, 15]]) { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, -0.014, (z0 + z1) / 2), P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / 3, P.getZ(i) / 3); scene.add(new THREE.Mesh(g, ground(new THREE.MeshLambertMaterial({ map: path }), 'mud'))); }
  for (let i = 0; i < 300; i++) { const x = G.x0 + 2 + r() * 110, z = G.z0 + 2 + r() * 124; if (((x - WATER.x) / 45) ** 2 + ((z - WATER.z) / 35) ** 2 < 1 || (z > 14 && z < 28) || Math.abs(x - 302) < 4) continue; const c = ['#ffd23f', '#ffffff', '#b06cf0', '#8fd0ff'][i % 4]; put([tube(0.02, 0.02, 0.22, 4, '#3f8a35', 0, 0.11, 0), ball(0.09, c, 0, 0.25, 0, 1, 0.7, 1, 5)], x, z); }
}

// What the boat bumps into: the shore, the island and the jetties.
const water = {
  push(p, r, vel) {
    const a = WATER.a - r - 0.5, b = WATER.b - r - 0.5, dx = p.x - WATER.x, dz = p.z - WATER.z, e = Math.sqrt((dx / a) ** 2 + (dz / b) ** 2), stop = (nx, nz) => { if (!vel) return; const v = vel.x * nx + vel.z * nz; if (v < 0) { vel.x -= v * nx; vel.z -= v * nz; } };
    if (e > 1) { p.x = WATER.x + dx / e; p.z = WATER.z + dz / e; const nx = -dx / (a * a), nz = -dz / (b * b), l = Math.hypot(nx, nz) || 1; stop(nx / l, nz / l); }
    const ix = p.x - ISLE.x, iz = p.z - ISLE.z, d = Math.hypot(ix, iz) || 1, m = ISLE.r + r + 0.4; if (d < m) { p.x = ISLE.x + ix / d * m; p.z = ISLE.z + iz / d * m; stop(ix / d, iz / d); }
    for (const k of DOCKS) { const [x0, z0, x1, z1] = k.planks, qx = Math.max(x0, Math.min(p.x, x1)), qz = Math.max(z0, Math.min(p.z, z1)), x = p.x - qx, z = p.z - qz, s = Math.hypot(x, z); if (s < r) { const nx = s ? x / s : 0, nz = s ? z / s : 1; p.x = qx + nx * r; p.z = qz + nz * r; stop(nx, nz); } }
  },
  route: (ax, az, x, z) => [{ x, z }], clearLine: () => true, free: () => true,
};
export class Lake {
  constructor(scene, solids, runner, state, hooks) {
    Object.assign(this, { solids, runner, state, hooks }); this.on = false; this.t = 0; this.line = null; const p = [box(1.24, 0.12, 2.6, '#8a5630', 0, 0.12, 0), box(0.12, 0.42, 2.7, '#d8432f', 0.62, 0.34, 0), box(0.12, 0.42, 2.7, '#d8432f', -0.62, 0.34, 0), box(1.3, 0.42, 0.12, '#d8432f', 0, 0.34, -1.32), box(0.16, 0.08, 2.76, '#fff6e4', 0.62, 0.58, 0), box(0.16, 0.08, 2.76, '#fff6e4', -0.62, 0.58, 0), box(0.94, 0.42, 0.12, '#d8432f', 0.34, 0.34, 1.6, 0, 0.72), box(0.94, 0.42, 0.12, '#d8432f', -0.34, 0.34, 1.6, 0, -0.72), box(1.1, 0.08, 0.36, '#c98d4e', 0, 0.42, -0.35), box(1.1, 0.08, 0.3, '#c98d4e', 0, 0.42, 0.8)];
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); this.boat = new THREE.Group(); this.boat.add(new THREE.Mesh(clean(p), mat)); this.oars = [1, -1].map(s => { const m = new THREE.Mesh(clean([tube(0.035, 0.035, 1.7, 5, '#e0b27a', s * 0.7, 0, 0, 0, 0, Math.PI / 2), box(0.4, 0.05, 0.2, '#e0b27a', s * 1.55, 0, 0)]), mat); m.position.set(s * 0.6, 0.6, 0.15); this.boat.add(m); return m; }); scene.add(this.boat);
    this.bob = new THREE.Mesh(clean([ball(0.13, '#ffffff', 0, 0, 0, 1, 1, 1, 8), ball(0.132, '#e8322f', 0, 0.03, 0, 1, 0.8, 1, 8), tube(0.02, 0.02, 0.2, 4, '#22252c', 0, 0.18, 0)]), mat); this.rod = new THREE.Mesh(clean([tube(0.015, 0.03, 2.2, 5, '#7a4a2a', 0, 1.1, 0)]), mat); this.bob.visible = this.rod.visible = false; scene.add(this.bob, this.rod); this.at = DOCKS[0]; this.seat = DOCKS[0];
  }
  get near() { const p = this.runner.pos; return this.on ? DOCKS.find(d => Math.hypot(p.x - d.water[0], p.z - d.water[1]) < 3) : !this.runner.ride && DOCKS.find(d => Math.hypot(p.x - d.land[0], p.z - d.land[1]) < 1.9); }
  board(d) { const R = this.runner; this.on = true; this.reel(); R.solids = water; R.ride = L.boat; R.push = 0; R.path = null; R.vel.set(0, 0, 0); R.pos.set(d.water[0], 0, d.water[1]); R.yaw = d.off < 0 ? 1.57 : -1.57; this.hooks.aboard(d); }
  land(d) { const R = this.runner; this.on = false; this.reel(); this.seat = d; R.solids = this.solids; R.ride = null; R.path = null; R.vel.set(0, 0, 0); R.push = 0; R.pos.set(d.land[0], 0, d.land[1]); R.yaw = d.off; this.hooks.landed(d); }
  get canFish() { return this.state.fish.length < L.bucket && (this.on ? this.runner.speed < 0.9 : !!this.near); }
  reel() { this.line = null; this.bob.visible = this.rod.visible = false; }
  cast() { const R = this.runner, p = R.pos, d = this.on ? null : this.near, yaw = d ? d.off + Math.PI : R.yaw, far = this.on ? 2.6 : 3; R.vel.set(0, 0, 0); R.push = 0; R.path = null; if (d) R.yaw = yaw; this.line = { t: 0, bite: L.waitLeast + Math.random() * L.waitMore, x: p.x + Math.sin(yaw) * far, z: p.z + Math.cos(yaw) * far, yaw }; this.hooks.cast(); }
  pull() {
    const q = this.line; if (!q) return; const got = q.t > q.bite && q.t < q.bite + L.pullWithin; this.reel(); if (!got) { this.hooks.missed(q.t < q.bite); return; }
    let n = Math.random() * FISH.reduce((s, f) => s + f[3], 0), i = 0; while ((n -= FISH[i][3]) > 0 && i < FISH.length - 1) i++; const f = FISH[i], worth = Math.round(f[1] + Math.random() * (f[2] - f[1])), first = !this.state.kinds.has(f[0]); this.state.fish.push({ k: f[0], w: worth }); this.state.kinds.add(f[0]); this.hooks.caught(f, worth, first);
  }
  get biting() { const q = this.line; return !!q && q.t > q.bite; }
  get worth() { return this.state.fish.reduce((n, f) => n + f.w, 0); }
  update(dt, calm, shadows) {
    this.t += dt; const R = this.runner, p = R.pos, q = this.line;
    if (!this.on && p.x > 290) { const d = [...DOCKS].sort((a, b) => Math.hypot(a.water[0] - p.x, a.water[1] - p.z) - Math.hypot(b.water[0] - p.x, b.water[1] - p.z))[0]; this.at = d; this.boat.position.set(d.water[0], 0, d.water[1]); this.boat.rotation.y = 0.2; }
    if (this.on) { this.boat.position.set(p.x, 0, p.z); this.boat.rotation.y = R.yaw; } const wave = calm ? 0 : Math.sin(this.t * 1.7); this.boat.position.y = 0.04 + wave * 0.03; this.boat.rotation.z = wave * 0.03; const row = this.on ? Math.min(1, R.speed / 2) : 0; this.oars.forEach((m, i) => { m.rotation.set(0, Math.sin(this.t * 5) * 0.5 * row * (i ? -1 : 1), (i ? 1 : -1) * (0.26 + Math.cos(this.t * 5) * 0.16 * row)); });
    if (this.on && R.speed > 1.5 && Math.random() < dt * 5) this.hooks.splash(p.x - Math.sin(R.yaw) * 1.5, p.z - Math.cos(R.yaw) * 1.5);
    if (!q) return; if (R.want > 0 || (!this.on && !this.near)) { this.reel(); return; } const was = q.t > q.bite; q.t += dt; const hot = q.t > q.bite; if (hot && !was) this.hooks.bite(); if (q.t > q.bite + L.pullWithin) { this.reel(); this.hooks.missed(false); return; }
    this.bob.visible = this.rod.visible = true; const u = Math.min(1, q.t / 0.4); this.bob.position.set(p.x + (q.x - p.x) * u, (hot ? -0.06 + Math.sin(this.t * 24) * 0.1 : 0.1 + Math.sin(this.t * 3) * 0.03) + Math.sin(u * Math.PI) * 1.2, p.z + (q.z - p.z) * u); this.rod.position.set(p.x + Math.sin(q.yaw) * 0.35, 0.7, p.z + Math.cos(q.yaw) * 0.35); this.rod.rotation.set(0.85 + (hot ? Math.sin(this.t * 30) * 0.08 : 0), q.yaw, 0, 'YXZ'); void shadows;
  }
  // The player and the dog, sitting in the boat
  sit(player, dog, dt) { const R = this.runner, s = Math.sin(R.yaw), c = Math.cos(R.yaw); player.root.position.set(R.pos.x - s * 0.35, 0.02 + this.boat.position.y, R.pos.z - c * 0.35); dog.pos.set(R.pos.x + s * 0.85, 0.2, R.pos.z + c * 0.85); dog.yaw = R.yaw; dog.speed = 0; dog.vel.set(0, 0, 0); dog.trail.length = 0; dog.update(dt, R, true); }
}
