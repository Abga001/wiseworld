// The gym. Join once, then weights make you stronger and the treadmill gives you more stamina. You never lose what you gain.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { box, tube, ball } from './shapes.js';
import { ROOMS } from './places.js';
import { moved, plantShapes } from './rooms.js';
import { clean } from './things.js';

const Y = S.gym, R = ROOMS.gym;
export const DESK = { x: R.x1 - 2.2, z: R.z1 - 3 }, STATIONS = [{ kind: 'lift', x: R.x0 + 2.3, z: R.z0 + 3, yaw: 0.8 }, { kind: 'lift', x: R.x0 + 5, z: R.z0 + 3, yaw: 0.8 }, { kind: 'run', x: R.x0 + 8.3, z: R.z0 + 3.1, yaw: 0 }, { kind: 'run', x: R.x0 + 10.1, z: R.z0 + 3.1, yaw: 0 }];
const rack = (x, z) => [box(2, 0.1, 0.5, '#2b2c33', x, 0.5, z), box(2, 0.1, 0.5, '#2b2c33', x, 1, z), box(0.1, 1.1, 0.5, '#4a4f5c', x - 1, 0.55, z), box(0.1, 1.1, 0.5, '#4a4f5c', x + 1, 0.55, z), ...[...Array(8)].flatMap((_, i) => { const X = x - 0.75 + (i % 4) * 0.5, y = i < 4 ? 0.64 : 1.14, c = ['#e8433a', '#ffd23f', '#3f86e0', '#4fae7a'][i % 4]; return [tube(0.1, 0.1, 0.12, 8, c, X - 0.12, y, z, 0, 0, Math.PI / 2), tube(0.1, 0.1, 0.12, 8, c, X + 0.12, y, z, 0, 0, Math.PI / 2), box(0.24, 0.04, 0.04, '#c4cad2', X, y, z)]; })];
export const GYM = { who: 'max', look: { helmet: '#8ff06a', stripe: '#22252c', top: '#22252c', legs: '#4a4f5c', scarf: '#8ff06a', topStyle: 'number' }, at: [DESK.x, DESK.z - 0.9, 0], range: 8, says: ['One more rep! Always one more.', 'You never lose it once you\'ve earned it.', 'Weights for strong arms. Treadmill for puff.', 'Drink some water, champ.'], sign: 'GYM', size: 52,
  style: { wall: ['#5a6070', '#525868'], dado: '#2b2c33', rail: '#8ff06a', low: '#2b2c33', cap: '#8ff06a', floor: ['#4f5563', '#484e5b'], tile: 2, sign: '#22252c', signInk: '#8ff06a', awning: ['#8ff06a', '#22252c'] },
  fill(solids) {
    const p = [...moved([box(1.9, 0.95, 0.7, '#2b2c33', 0, 0.47, 0), box(2, 0.08, 0.8, '#8ff06a', 0, 0.98, 0), box(0.4, 0.3, 0.3, '#16202c', 0.5, 1.16, 0)], DESK.x, DESK.z)]; solids.rect(DESK.x - 1, DESK.z - 0.4, DESK.x + 1, DESK.z + 0.4);
    for (const s of STATIONS) if (s.kind === 'lift') p.push(box(2.1, 0.05, 2, '#3a3f4a', s.x, 0.03, s.z), box(1.9, 0.06, 1.8, '#c8402f', s.x, 0.03, s.z)); else { p.push(box(1.15, 0.2, 2.5, '#2b2c33', s.x, 0.1, s.z), box(0.84, 0.03, 2.3, '#15171c', s.x, 0.21, s.z), box(0.1, 1.2, 0.1, '#c4cad2', s.x - 0.52, 0.75, s.z + 1.1), box(0.1, 1.2, 0.1, '#c4cad2', s.x + 0.52, 0.75, s.z + 1.1), box(1.14, 0.12, 0.3, '#2b2c33', s.x, 1.35, s.z + 1.12), box(0.5, 0.05, 0.2, '#8ff0a0', s.x, 1.42, s.z + 1.1)); solids.rect(s.x - 0.6, s.z + 0.95, s.x + 0.6, s.z + 1.3); }
    p.push(...rack(R.x0 + 2.4, R.z0 + 0.6), ...rack(R.x0 + 4.9, R.z0 + 0.6)); solids.rect(R.x0 + 1.3, R.z0, R.x0 + 6, R.z0 + 0.95); p.push(box(4, 1.5, 0.08, '#a9d8e6', R.x0 + 8.9, 1.5, R.z0 + 0.15), box(4.2, 0.1, 0.12, '#8ff06a', R.x0 + 8.9, 2.28, R.z0 + 0.15)); p.push(...moved([box(0.7, 0.5, 2, '#3f86e0', 0, 0.28, 0), box(0.7, 0.1, 2.04, '#2f6fc9', 0, 0.56, 0)], R.x0 + 1.1, R.z1 - 2.6), ...moved([ball(0.5, '#ff8fb0', 0, 0.5, 0, 1, 1, 1, 12)], R.x0 + 1.1, R.z1 - 4.6), ...moved(plantShapes(), R.x1 - 0.7, R.z1 - 0.8)); solids.rect(R.x0 + 0.7, R.z1 - 3.65, R.x0 + 1.5, R.z1 - 1.55); solids.circle(R.x0 + 1.1, R.z1 - 4.6, 0.5);
    return p;
  } };
export class Gym {
  constructor(scene, state, runner, hooks) { Object.assign(this, { state, runner, hooks }); this.on = null; this.t = 0; this.bar = new THREE.Mesh(clean([tube(0.03, 0.03, 1.7, 6, '#dfe4ea', 0, 0, 0, 0, 0, Math.PI / 2), ...[-1, 1].flatMap(s => [tube(0.3, 0.3, 0.1, 12, '#22252c', s * 0.68, 0, 0, 0, 0, Math.PI / 2), tube(0.22, 0.22, 0.1, 12, '#e8433a', s * 0.8, 0, 0, 0, 0, Math.PI / 2)])]), new THREE.MeshLambertMaterial({ vertexColors: true })); scene.add(this.bar); this.rest(); }
  rest() { const s = STATIONS[0]; this.bar.position.set(s.x, 0.34, s.z + 0.2); this.bar.rotation.y = s.yaw; }
  // Strength and stamina only ever go up.
  get arms() { return S.carry.limits[0] + Y.levels.filter(n => this.state.lifts >= n).length; }
  get nextLift() { const n = Y.levels.find(q => q > this.state.lifts); return n ? n - this.state.lifts : 0; }
  get puff() { return Math.min(S.stamina.most, S.stamina.start + this.state.runs * S.stamina.perRun); }
  near(p) { return this.on ? null : STATIONS.find(s => Math.hypot(p.x - s.x, p.z - s.z) < 1.15) || null; }
  byDesk(p) { return Math.hypot(p.x - DESK.x, p.z - DESK.z - 1) < 1.7; }
  start(s) { this.on = { s, n: 0, idle: 0, gap: 0, up: 0 }; const R = this.runner; R.pos.set(s.x, 0, s.z); R.yaw = s.yaw; R.vel.set(0, 0, 0); R.path = null; this.hooks.started(s.kind); }
  tap() { const w = this.on; if (!w || w.gap > 0) return; w.n++; w.idle = 0; w.gap = Y.fastest; w.up = 1; this.hooks.rep(w.s.kind, w.n); if (w.n >= Y.reps) { const k = w.s.kind, was = k === 'lift' ? this.arms : this.puff; if (k === 'lift') this.state.lifts++; else this.state.runs++; this.stop(); this.hooks.done(k, was); } }
  stop() { this.on = null; this.runner.pos.z += 0; this.rest(); }
  update(dt) { const w = this.on; if (!w) return; this.t += dt; w.gap -= dt; w.up = Math.max(0, w.up - dt * 2.4); w.idle += dt; const s = w.s; if (s.kind === 'lift') { this.bar.position.set(s.x + Math.sin(s.yaw) * 0.5, 0.95 + Math.sin(Math.min(1, w.up) * Math.PI) * 0.5, s.z + Math.cos(s.yaw) * 0.5); this.bar.rotation.y = s.yaw; } if (w.idle > 6 || (this.runner.want > 0 && w.n === 0)) { this.stop(); this.hooks.left(); } }
  words() { const w = this.on; return `${w.s.kind === 'lift' ? 'Lift!' : 'Run!'}  ${w.n} / ${Y.reps}`; }
}
