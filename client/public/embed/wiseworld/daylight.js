// Day and night. One whole day lasts as long as settings.js says, and only passes while you're playing.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { box, canvasTexture, join } from './shapes.js';
import { ROOMS } from './places.js';

const $ = id => document.getElementById(id), C = c => new THREE.Color(c);
// [hour, how dark (0 to 1), sky, light from above, light from below, how bright, sun, how strong]
const LOOKS = [
  [0, 1, '#141f3d', '#93a8e6', '#3d3c5e', 1.15, '#a9bcf5', 0.6], [5, 1, '#1b2848', '#93a8e6', '#3d3c5e', 1.15, '#a9bcf5', 0.6], [6.4, 0.35, '#f0b090', '#ffdcc8', '#a07a68', 1.45, '#ffb27a', 1.8], [8, 0, '#8fc7d8', '#e6f1ff', '#b98f5e', 1.75, '#ffdfa8', 2.5],
  [17, 0, '#8fc7d8', '#e6f1ff', '#b98f5e', 1.75, '#ffdfa8', 2.5], [19, 0.35, '#ea8c68', '#ffcdb4', '#8c6272', 1.4, '#ff9254', 1.9], [20.5, 0.9, '#2a2f58', '#a3a8e0', '#45406a', 1.18, '#b9a8ee', 0.7], [24, 1, '#141f3d', '#93a8e6', '#3d3c5e', 1.15, '#a9bcf5', 0.6],
].map(([h, dark, sky, up, down, bright, sun, strong]) => ({ h, dark, sky: C(sky), up: C(up), down: C(down), bright, sun: C(sun), strong }));
const LIT = { up: C('#fff0da'), down: C('#b08a66'), bright: 1.7, sun: C('#ffdca8'), strong: 1.9 }, WHITE = C('#ffffff'), DARKWATER = C('#33508c'), DARKCLOUD = C('#3a4670');

export class Daylight {
  constructor(scene, world, state, clouds) {
    Object.assign(this, { scene, world, state, clouds }); this.night = world.night; this.indoor = 0; this.now = { sky: C('#000'), up: C('#000'), down: C('#000'), sun: C('#000') }; this.shown = '';
    const glow = (inner, size) => canvasTexture(64, 64, g => { const q = g.createRadialGradient(32, 32, 1, 32, 32, 31); q.addColorStop(0, `rgba(${inner},1)`); q.addColorStop(0.35, `rgba(${inner},.5)`); q.addColorStop(1, `rgba(${inner},0)`); g.fillStyle = q; g.fillRect(0, 0, 64, 64); void size; }, { smooth: true });
    const soft = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, ...o }), m = new THREE.Matrix4(), L = world.lamps;
    // A pool of light under every street lamp, and a bright bulb at the top.
    this.pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(8.4, 8.4).rotateX(-Math.PI / 2), soft({ map: glow('255,190,96') }), L.length); this.bulbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.42, 0.34), new THREE.MeshBasicMaterial({ color: '#fff0b8' }), L.length);
    L.forEach((q, i) => { this.pools.setMatrixAt(i, m.makeTranslation(q.x, 0.03, q.z)); this.bulbs.setMatrixAt(i, m.makeTranslation(q.x, 2.92, q.z)); });
    // Shops glow from inside, and light spills out of the door.
    const flat = (w, d, x, y, z) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z), lay = list => { const g = list.map(q => { q = q.toNonIndexed(); q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 3).fill(1), 3)); return q; }); return join(g); };
    this.rooms = new THREE.Mesh(lay(Object.values(ROOMS).map(r => flat(r.x1 - r.x0 - 0.3, r.z1 - r.z0 - 0.3, (r.x0 + r.x1) / 2, 0.04, (r.z0 + r.z1) / 2))), soft({ color: '#ffbf70' })); this.spill = new THREE.Mesh(lay(Object.values(ROOMS).map(r => flat(6, 5, r.door, 0.032, r.z1 + 1.2))), soft({ map: glow('255,196,110') }));
    // A little light that stays with you, and a headlight for your ride.
    this.mine = new THREE.Mesh(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2), soft({ map: glow('190,200,255') }));
    const beam = canvasTexture(64, 64, g => { for (let y = 0; y < 64; y++) { const k = y / 63, w = 5 + k * 26; const q = g.createLinearGradient(32 - w, 0, 32 + w, 0), a = (1 - k) * 0.9; q.addColorStop(0, 'rgba(255,240,190,0)'); q.addColorStop(0.5, `rgba(255,240,190,${a})`); q.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = q; g.fillRect(32 - w, y, w * 2, 1); } }, { smooth: true });
    this.beam = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 7).rotateX(-Math.PI / 2).translate(0, 0.036, 4.3), soft({ map: beam }));
    for (const q of [this.pools, this.rooms, this.spill, this.mine, this.beam]) { q.frustumCulled = false; q.renderOrder = 2; scene.add(q); } this.bulbs.frustumCulled = false; scene.add(this.bulbs);
  }
  get hour() { return this.state.clock; }
  get late() { return this.hour >= 19 || this.hour < 6; }
  words() { const h = Math.floor(this.hour), m = Math.floor(this.hour % 1 * 6) * 10; return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; }
  tick(dt) { const was = this.state.clock; this.state.clock = (was + dt * 24 / (S.day.minutes * 60)) % 24; if (this.state.clock < was) this.state.days++; }
  // Going to bed: wake in the morning, or after a nap, in the evening.
  sleep() { if (this.late && this.hour > 7) this.state.days++; this.state.clock = this.late ? 7 : 19.6; }

  paint(dt, p, indoors, riding, yaw) {
    const h = this.hour; let i = 0; while (i < LOOKS.length - 2 && LOOKS[i + 1].h <= h) i++; const a = LOOKS[i], b = LOOKS[i + 1], k = Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h))), N = this.now, W = this.world, mix = (x, y) => x + (y - x) * k;
    const dark = mix(a.dark, b.dark); this.indoor += ((indoors ? 1 : 0) - this.indoor) * (1 - Math.exp(-dt * 5)); const lit = this.indoor * Math.min(1, dark * 1.15) * 0.85;
    this.scene.background.copy(N.sky.copy(a.sky).lerp(b.sky, k));
    W.hemi.color.copy(N.up.copy(a.up).lerp(b.up, k)).lerp(LIT.up, lit); W.hemi.groundColor.copy(N.down.copy(a.down).lerp(b.down, k)).lerp(LIT.down, lit); W.hemi.intensity = mix(a.bright, b.bright) + (LIT.bright - mix(a.bright, b.bright)) * lit;
    W.sun.color.copy(N.sun.copy(a.sun).lerp(b.sun, k)).lerp(LIT.sun, lit); W.sun.intensity = mix(a.strong, b.strong) + (LIT.strong - mix(a.strong, b.strong)) * lit;
    const on = Math.max(0, Math.min(1, (dark - 0.18) / 0.5)), ease = 1 - Math.exp(-dt * 3); this.seeing = (this.seeing || 0) + ((this.cat ? 1 : 0) - (this.seeing || 0)) * ease; this.gloom = (this.gloom || 0) + ((this.woods ? 1 : 0) - (this.gloom || 0)) * ease; if (!indoors) { const k = on * (1 - this.indoor), dim = 1 - (1 - S.darkWoods) * this.gloom * (1 - this.seeing); W.hemi.intensity *= 1 + k * (dim * (1 + this.seeing * S.cat.sees) - 1); W.sun.intensity *= 1 + k * (dim - 1); } this.mine.scale.setScalar(1 + this.seeing * 0.9); this.night.value = on; W.waterMat.color.copy(WHITE).lerp(DARKWATER, dark * 0.85); for (const c of this.clouds) c.color.set('#dff0f6').lerp(DARKCLOUD, dark * 0.85);
    this.pools.material.opacity = on * 0.62; this.rooms.material.opacity = on * 0.2; this.spill.material.opacity = on * 0.5; for (const q of [this.pools, this.rooms, this.spill, this.bulbs]) q.visible = on > 0.02;
    this.mine.visible = on > 0.02 && !indoors; this.mine.material.opacity = on * (0.34 + this.seeing * 0.2); this.mine.position.set(p.x, 0.028, p.z); this.beam.visible = !!riding && on > 0.02; if (riding) { this.beam.material.opacity = on * 0.75; this.beam.position.set(p.x + Math.sin(yaw) * (riding === 'car' ? 1 : 0.2), 0, p.z + Math.cos(yaw) * (riding === 'car' ? 1 : 0.2)); this.beam.rotation.y = yaw; }
    const t = this.words() + on; if (t !== this.shown) { this.shown = t; $('clocktext').textContent = this.words(); $('clock').classList.toggle('moon', dark > 0.5); }
  }
}
// Marks which bits of a building are windows, so they can light up. Each window is either in or out for the evening.
export function windows(geo, colours, r, tower) {
  const P = geo.attributes.color, n = P.count, glow = new Float32Array(n), list = colours.map(C), is = i => list.some(c => Math.abs(P.getX(i) - c.r) + Math.abs(P.getY(i) - c.g) + Math.abs(P.getZ(i) - c.b) < 0.004);
  for (let i = 0; i < n;) { if (!is(i)) { i++; continue; } let j = i; while (j < n && is(j)) j++; for (let a = i; a < j; a += 144) { const on = tower ? 2 : j - i < 140 || r() < 0.68 ? 1 : 0; glow.fill(on, a, Math.min(j, a + 144)); } i = j; }
  geo.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1)); void box; return geo;
}
