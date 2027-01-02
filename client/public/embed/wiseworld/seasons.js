// The four seasons. They change the trees, the ground, the ponds and what's falling from the sky.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { box, tube, ball, paint, at, seeded, canvasTexture } from './shapes.js';

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const grounds = [], changes = [], snow = { value: 0 }, made = new Map();
export const season = { i: -1, get name() { return SEASONS[this.i]; } };
export const onSeason = fn => { changes.push(fn); if (season.i >= 0) fn(season.i); };
// Which season is it? Each one lasts a few game days, unless one has been picked in the settings box.
export const seasonOf = state => (state.season >= 0 ? state.season : Math.floor(state.days / S.seasons.days) % 4);
export function setSeason(i) { if (i === season.i) return false; season.i = i; snow.value = i === 3 ? 1 : 0; for (const g of grounds) dress(g, i); for (const fn of changes) fn(i); return true; }

// ---------- the ground. Each picture gets petals, fallen leaves or snow painted over it ----------
// kind: grass, woods, pave, road, mud or sand
export function ground(mat, kind) { const g = { mat, kind, base: mat.map }; grounds.push(g); if (season.i >= 0) dress(g, season.i); return mat; }
const LEAVES = ['#d9772a', '#c8452a', '#e8b23a', '#a8622c', '#e0902c'], PETALS = ['#ffc4d8', '#ffffff', '#ffb0cb'];
//            wash over everything                 bits: how many, colours
const LOOK = {
  grass: [['rgba(170,225,90,.16)', 15, PETALS], null, ['rgba(200,140,40,.34)', 30, LEAVES], ['rgba(238,245,252,.9)', 46, ['#d3e1ee', '#ffffff', '#e2ecf6']]],
  woods: [['rgba(160,215,90,.14)', 9, PETALS], null, ['rgba(190,110,40,.42)', 60, LEAVES], ['rgba(232,240,248,.84)', 50, ['#cbdae8', '#ffffff', '#b9c9c4']]],
  pave: [['', 5, PETALS], null, ['rgba(200,140,60,.08)', 8, LEAVES], ['rgba(238,244,250,.5)', 24, ['#f6faff', '#ffffff', '#e4edf6'], 5]],
  road: [null, null, ['', 3, LEAVES], ['rgba(222,232,244,.24)', 9, ['rgba(244,249,255,.6)', 'rgba(210,226,240,.5)'], 4]],
  mud: [null, null, ['rgba(190,110,40,.12)', 16, LEAVES], ['rgba(236,242,248,.5)', 26, ['rgba(250,252,255,.8)', 'rgba(214,226,236,.7)'], 3]],
  sand: [null, null, null, ['rgba(238,244,250,.42)', 14, ['rgba(250,252,255,.8)'], 3]],
};
function dress(g, i) {
  const look = LOOK[g.kind][i], key = g.base.uuid + i; if (!look) { g.mat.map = g.base; return; }
  if (!made.has(key)) {
    const src = g.base.image, [wash, n, tones, big = 1] = look, r = seeded(31 + i * 7), u = Math.max(3, Math.round(src.width * 0.026));
    const t = canvasTexture(src.width, src.height, (c, w, h) => { c.drawImage(src, 0, 0); c.globalCompositeOperation = 'source-atop'; if (wash) { c.fillStyle = wash; c.fillRect(0, 0, w, h); } for (let k = 0; k < n; k++) { c.fillStyle = tones[k % tones.length]; const s = u * (0.7 + r() * 0.6) * big; c.fillRect(Math.round(r() * w), Math.round(r() * h), Math.round(s * (1 + r() * 0.6)), Math.round(s * 0.7)); } });
    t.wrapS = g.base.wrapS; t.wrapT = g.base.wrapT; t.repeat.copy(g.base.repeat); t.magFilter = g.base.magFilter; t.minFilter = g.base.minFilter; made.set(key, t);
  }
  g.mat.map = made.get(key);
}

// ---------- snow lies on top of anything made with this material ----------
export function snowy(mat, from = 0.55, top = 'normal.y') {
  const first = mat.onBeforeCompile, name = mat.customProgramCacheKey ? mat.customProgramCacheKey.call(mat) : '';
  mat.onBeforeCompile = (s, r) => {
    first.call(mat, s, r); s.uniforms.uSnow = snow;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTop;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTop = ' + top + ';');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow; varying float vTop;').replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.90, 0.94, 1.0), uSnow * smoothstep(${from.toFixed(2)}, ${(from + 0.25).toFixed(2)}, vTop));`);
  };
  mat.customProgramCacheKey = () => `snow${from}${top}${name}`; return mat;
}

// ---------- what colour each tree is ----------
const TREE = {
  town: [['#ffb3cd', '#ff9dbf', '#ffcfe0', '#97d152', '#ffb3cd'], ['#5aa83c', '#4f9a38', '#68b044'], ['#e39a30', '#d8662c', '#cc4630', '#e8bb3c', '#d98028'], ['#b4c6d2', '#a6bac8', '#c0d0da']],
  oak: [['#8fcb4c', '#7fbe44', '#9bd65a', '#a6d860', '#84c648', '#ffc0d6'], ['#4f9a38', '#5aa83c', '#478c34', '#64a63e'], ['#d8662c', '#cc4630', '#b8642a', '#e39a30', '#c25a2c'], ['#a6b8c2', '#98abb6', '#b2c3cc']],
  birch: [['#b4e268', '#c2ea7c'], ['#8cc650', '#9ad05c'], ['#f4cf44', '#eec23a', '#f7da62'], ['#c0ced6', '#b2c2cc']],
  pine: [['#3a8a50', '#348048'], ['#2f7846', '#35804c', '#2a6e40'], ['#2f7244', '#35784a'], ['#3a6e58', '#35685a']],
};
export const treeTone = (t, i, c) => { const list = TREE[t.kind || (t.wood ? 'oak' : 'town')][i]; return c.set(list[Math.floor((t.pick ?? 0.5) * list.length * 0.999)]); };
const MAPS = { '#5f9a3c': ['#74b04a', 0, '#a8903e', '#e4edf4'], '#7cba55': ['#8fce62', 0, '#bba24c', '#eef4f9'], '#4a7a33': ['#5f9a40', 0, '#a8642e', '#c6d6dc'], '#74b04c': ['#8fce62', 0, '#c99a42', '#eef4f9'], '#7cc455': ['#8fce62', 0, '#c0a850', '#eef4f9'], '#5aa538': [0, 0, 0, '#dfeaf0'] };
export const mapTone = c => (MAPS[c] && MAPS[c][season.i]) || c;

// ---------- falling petals, leaves and snow, and the snowmen ----------
const ICE = () => canvasTexture(128, 128, g => { const r = seeded(6); g.fillStyle = '#cfe8f4'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? '#e6f5fb' : '#bddcec'; g.fillRect(r() * 120, r() * 120, 10 + r() * 20, 3); } g.strokeStyle = '#ffffff'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { g.beginPath(); let x = r() * 128, y = r() * 128; g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += (r() - 0.5) * 50, y += (r() - 0.5) * 50); g.stroke(); } }, { repeat: true });
export class Weather {
  constructor(scene, world, clean, spots, lake) {
    this.N = S.seasons.falling; this.world = world; this.t = 0; const r = seeded(5); this.bits = [...Array(this.N)].map(() => [r(), r(), r(), r()]);
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.12 }), this.N); this.mesh.frustumCulled = false; scene.add(this.mesh);
    // Ponds and the fountain freeze over
    const ice = new THREE.MeshLambertMaterial({ map: ICE() }); this.ponds = world.ponds.map(m => ({ m, was: m.material })); const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const man = (k) => [ball(0.5, '#f6faff', 0, 0.42, 0, 1, 0.95, 1, 12), ball(0.36, '#ffffff', 0, 1.05, 0, 1, 1, 1, 11), ball(0.25, '#ffffff', 0, 1.56, 0, 1, 1, 1, 10), at(paint(new THREE.ConeGeometry(0.05, 0.3, 6), '#ff8a2a'), 0, 1.56, 0.36, Math.PI / 2), ...[-0.09, 0.09].map(x => ball(0.035, '#22252c', x, 1.64, 0.22, 1, 1, 1, 5)), tube(0.28, 0.28, 0.12, 12, ['#e8433a', '#3f86e0', '#4fae7a'][k % 3], 0, 1.34, 0), ...(k % 2 ? [tube(0.26, 0.26, 0.05, 12, '#22252c', 0, 1.78, 0), tube(0.17, 0.17, 0.3, 12, '#22252c', 0, 1.94, 0)] : [ball(0.2, '#e8433a', 0, 1.78, 0, 1, 0.8, 1, 9), ball(0.07, '#ffffff', 0, 1.97, 0, 1, 1, 1, 6)]), box(0.6, 0.04, 0.04, '#7a4a2a', 0.5, 1.15, 0, 0, 0, 0.5), box(0.6, 0.04, 0.04, '#7a4a2a', -0.5, 1.15, 0, 0, 0, -0.5)];
    const pumpkin = () => [...[0, 1, 2, 3, 4].map(i => ball(0.24, i % 2 ? '#f08a2a' : '#e67a1e', Math.cos(i * 1.257) * 0.12, 0.22, Math.sin(i * 1.257) * 0.12, 0.8, 1, 0.8, 7)), tube(0.03, 0.05, 0.16, 5, '#5a7a2a', 0, 0.5, 0)], heap = q => [...Array(22)].map(() => { const a = q() * 6.28, d = q() * 0.95; return box(0.22, 0.03, 0.16, LEAVES[q() * 5 | 0], Math.cos(a) * d, 0.06 + (1 - d) * 0.34 * q(), Math.sin(a) * d, q() - 0.5, q() * 3, q() - 0.5); });
    const shift = (p, x, z, turn) => p.map(g => g.rotateY(turn).translate(x, 0, z)), q = seeded(18); this.winter = new THREE.Group(); this.autumn = new THREE.Group(); scene.add(this.winter, this.autumn);
    spots.forEach(([x, z], k) => { if (k % 3) { const a = new THREE.Mesh(clean(shift(k % 2 ? heap(q) : [...shift(pumpkin(), 0, 0, 0), ...shift(pumpkin(), 0.55, 0.2, 1)], x, z, q() * 3)), mat); this.autumn.add(a); } if (k % 2) this.winter.add(new THREE.Mesh(clean(shift(man(k >> 1), x, z, 0.5)), mat)); });
    // Sheets of ice along the edge of the lake
    for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, s = 0.9 + q() * 0.07, x = lake.x + Math.cos(a) * lake.a * s, z = lake.z + Math.sin(a) * lake.b * s, g = new THREE.CircleGeometry(1.5 + q() * 1.9, 7).rotateX(-Math.PI / 2).rotateY(q() * 3).translate(x, 0.03, z), P = g.attributes.position, uv = g.attributes.uv; for (let k = 0; k < P.count; k++) uv.setXY(k, P.getX(k) / 3, P.getZ(k) / 3); this.winter.add(new THREE.Mesh(g, ice)); }
    onSeason(i => {
      this.winter.visible = i === 3; this.autumn.visible = i === 2; for (const p of this.ponds) p.m.material = i === 3 ? ice : p.was; world.drops.visible = i !== 3;
      this.kind = i; const c = new THREE.Color(), tones = [PETALS, [], LEAVES, ['#ffffff', '#eaf3ff']][i]; this.mesh.visible = tones.length > 0; if (tones.length) this.bits.forEach((b, k) => this.mesh.setColorAt(k, c.set(tones[k % tones.length]))); if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    });
  }
  update(dt, p, out, calm) {
    const k = this.kind, on = out && !calm && k !== 1; this.mesh.visible = on; if (!on) return; this.t += dt; const snowing = k === 3, n = this.mesh.count = snowing ? this.N : Math.round(this.N * 0.34), size = [0.11, 0, 0.17, 0.085][k], fall = [0.75, 0, 0.95, 1.5][k];
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = this.bits[i], y = 7 - ((c * 7 + this.t * fall * (0.7 + d * 0.6)) % 7), wrap = (v, mid, w) => mid + ((((v - mid) % w) + w * 1.5) % w) - w / 2;
      const x = wrap(a * 18 + this.t * (snowing ? 0.35 : 0.6) + Math.sin(this.t * 1.1 + d * 9) * (snowing ? 0.25 : 0.7), p.x, 18), z = wrap(b * 18 + Math.cos(this.t * 0.9 + a * 9) * 0.4, p.z, 18);
      E.set(snowing ? -0.8 : this.t * (1 + d * 2) + d * 6, snowing ? 0.785 : d * 6 + this.t, 0); Q.setFromEuler(E); M.compose(V.set(x, y, z), Q, W.setScalar(size * (0.7 + d * 0.6))); this.mesh.setMatrixAt(i, M);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
const E = new THREE.Euler(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), V = new THREE.Vector3(), W = new THREE.Vector3();
