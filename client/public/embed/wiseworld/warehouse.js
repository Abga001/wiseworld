// The warehouse: your other choice of first job. Boxes roll in on the belt, and you take them to the van with the same colour.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { box, tube, ball } from './shapes.js';
import { ROOMS, inside } from './places.js';
import { buildRoom, fadeSign, meshOf, moved } from './rooms.js';
import { gapTo } from './things.js';
import { pick } from './crowd.js';

const W = S.warehouse, R = ROOMS.warehouse, BELT = R.z0 + 2.2, SLOTS = 8, slotX = i => R.x0 + 2.4 + i * 1.38, NAMES = ['red', 'yellow', 'blue'];
// Where each van is backed in, and its driver.
const BAYS = [[R.x0 + 2.5, R.z0 + 7.2], [(R.x0 + R.x1) / 2 + 0.3, R.z0 + 7.2], [R.x1 - 2.2, R.z0 + 7.2]].map(([x, z], c) => ({ x, z, c }));
const DRIVER = [['#ff6a5a', '#ffffff'], ['#ffd23f', '#3a3a44'], ['#4f8fe8', '#ffffff']];
export const BOSS = { x: R.x1 - 2.1, z: R.z1 - 2.4 }, SEE_BOSS = { x: R.x1 - 3.7, z: R.z1 - 2.2 };
const SAY = ['Cheers! That\'s the lot.', 'All loaded. Off I go!', 'Quick work, that.', 'Spot on, ta!'], BRAM = ['Red to red, blue to blue!', 'Lift with your knees.', 'Staff get money off in the shops, you know.', 'That belt never stops.', 'Lovely stacking!'];

export class Warehouse {
  constructor(scene, solids, carry, cash, crowd, hooks) {
    Object.assign(this, { carry, cash, crowd, hooks, room: R }); this.slots = Array(SLOTS).fill(null); this.making = 0; this.next = 1.5;
    this.sign = buildRoom(scene, solids, R, { wall: ['#d9dde2', '#cbd1d8'], dado: '#4a5568', rail: '#ffb020', low: '#4a5568', cap: '#ffe2a0', floor: ['#a9adb4', '#9ea3ab'], tile: 2.4, sign: '#2f3a4a', signInk: '#ffc62e', awning: ['#ffb020', '#2f3a4a'] }, { sign: 'WAREHOUSE', signSize: 36 });
    const p = [], len = R.x1 - R.x0 - 1, cx = (R.x0 + R.x1) / 2; p.push(box(len, 0.66, 0.9, '#4a5568', cx, 0.33, BELT), box(len, 0.06, 0.8, '#22252c', cx, 0.7, BELT)); for (let i = 0; i < len / 0.45; i++) p.push(box(0.05, 0.03, 0.78, '#3a3e48', cx - len / 2 + 0.2 + i * 0.45, 0.735, BELT)); for (const s of [-1, 1]) p.push(box(len, 0.16, 0.08, '#ffb020', cx, 0.74, BELT + s * 0.44)); p.push(box(1.1, 1.7, 1.3, '#5a6478', R.x0 + 0.7, 0.85, BELT), box(0.1, 0.9, 0.86, '#15171c', R.x0 + 1.27, 1.1, BELT)); solids.rect(R.x0, BELT - 1.4, R.x1, BELT + 0.5);
    for (const b of BAYS) { const c = W.colours[b.c]; p.push(box(2.3, 0.04, 1.7, c, b.x, 0.03, b.z), box(2.1, 0.05, 1.5, '#8a8f98', b.x, 0.035, b.z)); for (const s of [-1, 1]) p.push(box(0.1, 1.1, 1.7, c, b.x + s * 1.15, 0.55, b.z)); p.push(box(2.4, 1.1, 0.1, c, b.x, 0.55, b.z + 0.85), box(0.9, 0.36, 0.12, '#ffffff', b.x, 0.66, b.z + 0.87), box(0.7, 0.2, 0.14, c, b.x, 0.66, b.z + 0.87)); solids.rect(b.x - 1.2, b.z - 0.75, b.x + 1.2, b.z + 0.95); }
    p.push(box(1.5, 0.8, 0.7, '#a5683a', BOSS.x, 0.4, BOSS.z + 0.75), box(1.6, 0.07, 0.8, '#d79a5c', BOSS.x, 0.83, BOSS.z + 0.75), box(0.5, 0.36, 0.06, '#22252c', BOSS.x - 0.3, 1.06, BOSS.z + 0.75)); solids.rect(BOSS.x - 0.8, BOSS.z + 0.35, BOSS.x + 0.8, BOSS.z + 1.15);
    // Shelves of stock along the back, and a stack by the door
    for (let i = 0; i < 6; i++) p.push(box(0.4, 0.34, 0.1, W.colours[i % 3], R.x0 + 2.2 + i * 2.1, 1.75, R.z0 + 0.2), box(1.6, 0.07, 0.34, '#ffb020', R.x0 + 2.2 + i * 2.1, 1.5, R.z0 + 0.28)); p.push(...moved([box(0.9, 0.7, 0.9, '#b97c40', 0, 0.35, 0), box(0.7, 0.55, 0.7, '#c98d4e', 0.05, 0.98, 0, 0, 0.3)], R.x0 + 1, R.z1 - 1)); solids.rect(R.x0 + 0.5, R.z1 - 1.5, R.x0 + 1.5, R.z1 - 0.5);
    meshOf(scene, p); this.boss = crowd.add({ helmet: '#ffb020', stripe: '#2f3a4a', pattern: 'stripe', top: '#ff8a1f', legs: '#2f3a4a', scarf: '#ffe2a0', topStyle: 'vest' }, BOSS.x, BOSS.z, { id: 'bram', staff: true, yaw: -1.2 }); solids.circle(BOSS.x, BOSS.z, 0.3);
    for (const b of BAYS) { const [h, s] = DRIVER[b.c]; b.p = crowd.add({ helmet: h, stripe: s, pattern: 'half', top: h, legs: '#2f3a4a', scarf: s }, b.x + 0.2, b.z + 1.7, { staff: true, yaw: 2.6 }); solids.circle(b.p.x, b.p.z, 0.26); b.got = []; b.want = 0; b.wait = 0.4 + b.c * 2; }
  }
  bayLeft(b) { return b.want - b.got.length; }
  onBay(b, n) { return { x: b.x - 0.55 + (n % 2) * 0.75, y: 0.07 + (n >> 1) * W.boxHigh, z: b.z - 0.1, yaw: 0 }; }
  tagged(c) { return this.carry.arms.filter(q => q.kind === 'crate' && q.tag === c).length; }
  update(dt, runner, works) {
    const K = this.carry, p = runner.pos;
    if ((this.making += dt) > W.boxEvery) { const i = this.slots.indexOf(null); if (i >= 0) { this.making = 0; const short = BAYS.map(b => this.bayLeft(b) - this.slots.filter(q => q && q.tag === b.c).length - this.tagged(b.c)), most = Math.max(...short), c = most > 0 ? short.indexOf(most) : Math.floor(Math.random() * 3), b = K.make('crate', { x: slotX(i), y: 0.75, z: BELT, yaw: 0 }, 0.6, c); if (b) { b.tag = c; this.slots[i] = b; } } }
    for (const b of BAYS) {
      if (b.want) b.p.bubble = this.bayLeft(b) > 0 ? { icon: 'parcel', words: this.bayLeft(b), first: works } : null; else if ((b.wait -= dt) <= 0) { b.want = 1 + Math.ceil(Math.random() * (W.mostBoxes - 1)); b.got = []; }
      if (b.want && !this.bayLeft(b) && b.got.every(q => q.state === 'rest')) { const n = b.want; b.want = 0; b.wait = W.vanBack; b.p.bubble = null; this.crowd.speak(b.p, pick(SAY)); this.crowd.wave(b.p, 1.2); for (const q of b.got) K.vanish(q, 0.5); b.got = []; this.cash.leave('van' + b.c, W.tip + W.perBox * n, b.x, b.z - 1.35, { x: b.p.x, y: 0.9, z: b.p.z }); }
    }
    if (works && K.room('crate') && inside(p, R)) for (let i = 0; i < SLOTS; i++) { const q = this.slots[i]; if (!q || q.state !== 'rest' || gapTo(p, slotX(i), BELT, 0.5, 0.45) > S.carry.reach || this.bayLeft(BAYS[q.tag]) <= this.tagged(q.tag)) continue; this.slots[i] = null; K.take(q); break; }
    if (K.holding === 'crate' && K.wait <= 0) for (const b of BAYS) { if (this.bayLeft(b) <= 0 || gapTo(p, b.x, b.z, 1.15, 0.85) > S.carry.reach * 0.9) continue; const q = K.arms.findLast(a => a.tag === b.c && a.state === 'arms'); if (!q) continue; const n = b.got.length; b.got.push(q); K.giveThis(q, () => this.onBay(b, n)); this.hooks.handed(b.got.length); if (!this.bayLeft(b)) this.hooks.sale(W.rep); break; }
    const d = Math.hypot(p.x - this.boss.x, p.z - this.boss.z); this.crowd.face(this.boss, d < 7 ? Math.atan2(p.x - this.boss.x, p.z - this.boss.z) : -1.2, dt); if ((this.next -= dt) <= 0 && inside(p, R)) { this.crowd.speak(this.boss, works ? pick(BRAM) : 'Looking for work? Come and see me!', 3); this.crowd.wave(this.boss, 1.4); this.next = 18 + Math.random() * 14; } fadeSign(this.sign, p, dt);
  }
  nextJob(p) {
    const K = this.carry, near = (a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z);
    const more = this.slots.map((q, i) => ({ q, x: slotX(i), z: BELT + 0.45 })).filter(o => o.q && this.bayLeft(BAYS[o.q.tag]) > this.tagged(o.q.tag)).sort(near)[0];
    if (K.holding === 'crate') { const b = BAYS.filter(q => this.tagged(q.c) && this.bayLeft(q) > 0).sort(near)[0]; if (b && !(more && K.arms.length < K.limit && gapTo(p, more.x, BELT, 2.4, 0.45) < S.carry.reach)) return { x: b.x, y: 1.3, z: b.z, words: `Take the ${NAMES[b.c]} box to the ${NAMES[b.c]} van` }; }
    const money = this.cash.nearest(p, 14); if (money && !K.arms.length) return { ...money, y: 0.3, words: 'Collect your money' };
    return more ? { x: more.x, y: 1.4, z: more.z, words: `Pick up a ${NAMES[more.q.tag]} box` } : null;
  }
  // You've changed jobs with boxes still in your arms: they go back.
  shadows(o) { for (const b of BAYS) o.push([b.x, b.z, 2.6]); }
}
void tube; void ball; void THREE;
