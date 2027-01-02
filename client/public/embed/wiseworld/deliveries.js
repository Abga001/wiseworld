// Takeaway deliveries: pick up a parcel at the café, run it to somebody's front door, get a tip.
import { SETTINGS as S } from './settings.js';
import { BUILDINGS, ROOMS, inside } from './places.js';
import { STAND } from './cafe.js';
import { gapTo } from './things.js';
import { pick } from './crowd.js';

const D = S.deliveries, SAY = ['Still hot! You star.', 'That was quick!', 'You\'ve saved my morning.', 'Ooh, lovely. Ta!', 'Best delivery in town!'];

export class Deliveries {
  constructor(carry, cash, crowd, hooks, inside) { Object.assign(this, { carry, cash, crowd, hooks, inside }); this.stand = [null, null, null]; this.nextIn = 0; this.out = []; }
  slot(i) { return { x: STAND.x - 0.48 + i * 0.48, y: 0.81, z: STAND.z, yaw: 0 }; }
  tip(h) { return Math.round(D.tipBase + Math.hypot(h.x - STAND.x, h.z - STAND.z) * D.tipPerMetre + (h.floor || 0) * D.tipPerFloor); }
  // Parcels for an office go to one of its floors.
  label(h, floor) { if (h.kind !== 'office') return h; floor = Math.max(1, Math.min(h.floors, floor || 1 + (Math.random() * h.floors | 0))); return { ...h, floor, name: `${h.name}, floor ${floor}`, stand: h.stand }; }

  // Somebody comes to their front door to wait for it.
  send(b) { const h = b.tag; if (h.floor) { this.out.push({ b, h, c: null }); this.arrived(); return; } const c = this.crowd.someone(h.stand.x, h.stand.z, { yaw: h.stand.yaw }); c.bubble = { icon: 'parcel', words: '', first: true }; this.out.push({ b, h, c }); }

  // When you reach the right floor, there they are.
  arrived() { const a = this.inside.at; for (const o of this.out) if (o.h.floor && !o.c && !o.paid && a && a.b.id === o.h.id && a.floor === o.h.floor) { const q = this.inside.spot(a.b, a.floor), n = this.out.filter(k => k.c && k.here).length; o.here = true; o.c = this.crowd.add(this.crowd.anyone(), q.x - n * 1.1, q.z, { yaw: 0.8, staff: true }); o.c.bubble = { icon: 'parcel', words: '', first: true }; } }
  left() { for (const o of [...this.out]) if (o.here) { this.crowd.remove(o.c); o.c = null; o.here = false; if (o.paid) { this.carry.remove(o.b); this.out.splice(this.out.indexOf(o), 1); } } }
  update(dt, runner) {
    const K = this.carry, p = runner.pos, W = this.crowd;
    if ((this.nextIn -= dt) <= 0) {
      const i = this.stand.indexOf(null); this.nextIn = i < 0 ? 1 : D.newEvery;
      if (i >= 0) { const used = new Set([...this.stand.filter(Boolean).map(b => b.tag), ...this.out.map(o => o.h)].map(q => q.id)), rides = this.hooks.riding && this.hooks.riding(), far = rides ? D.farRiding : D.farWalking, h = pick(BUILDINGS.filter(q => q.kind !== 'home' && !used.has(q.id) && (rides || q.z > -60) && Math.hypot(q.x - STAND.x, q.z - STAND.z) < far)), b = h && K.make('bag', this.slot(i), 0.8); if (b) { b.tag = this.label(h); this.stand[i] = b; } }
    }
    if (K.room('bag') && inside(p, ROOMS.cafe) && p.z < -19.1 && gapTo(p, STAND.x, STAND.z, 0.8, 0.4) <= S.carry.reach) { const i = this.stand.findIndex(b => b && b.state === 'rest'); if (i >= 0) { const b = this.stand[i]; this.stand[i] = null; K.take(b); this.send(b); this.hooks.picked(); } }
    for (const o of [...this.out]) {
      if (!o.c) continue; if (o.paid && o.h.floor) { if (o.t > 0 && (o.t -= dt) <= 0) K.vanish(o.b); continue; }
      if (o.paid) { if ((o.t -= dt) <= 0) { K.vanish(o.b); o.c.got = []; W.leave(o.c); this.out.splice(this.out.indexOf(o), 1); } continue; }
      W.face(o.c, Math.hypot(p.x - o.c.x, p.z - o.c.z) < 8 ? Math.atan2(p.x - o.c.x, p.z - o.c.z) : o.h.stand.yaw, dt);
      if (K.wait <= 0 && o.b.state === 'arms' && Math.hypot(p.x - o.c.x, p.z - o.c.z) < D.reach + (runner.ride ? 1.3 : 0)) {
        const to = () => W.hands(o.c, 0, 0); K.giveThis(o.b, to, b => K.hold(b, to)); o.c.got = [o.b]; o.c.bubble = null; o.paid = true; o.t = 2.4; W.speak(o.c, pick(SAY)); W.wave(o.c, 0.1);
        const e = o.h.faces === 'e'; if (o.h.floor) this.hooks.upstairs(); this.cash.leave(o.h.id, this.tip(o.h), o.c.x + (e ? 0.9 : 1.0), o.c.z + (e ? 0.9 : 0.7), { x: o.c.x, y: 1, z: o.c.z }); this.hooks.sale(D.rep); this.hooks.dropped(0);
      }
    }
  }
  nextJob(p) {
    if (this.carry.room('bag') && inside(p, ROOMS.cafe) && Math.hypot(p.x - STAND.x, p.z - STAND.z) < 2.2 && this.stand.some(b => b && b.state === 'rest')) return { x: STAND.x, y: 1.4, z: STAND.z, words: 'Grab the other parcels too' };
    const o = this.out.filter(q => !q.paid).sort((a, b) => Math.hypot(a.h.stand.x - p.x, a.h.stand.z - p.z) - Math.hypot(b.h.stand.x - p.x, b.h.stand.z - p.z) || (a.h.floor || 0) - (b.h.floor || 0))[0];
    if (o && o.h.floor) { const b = this.inside.doors.find(q => q.id === o.h.id), s = this.inside.spot(b, o.h.floor); return { x: o.c ? o.c.x : s.x, z: o.c ? o.c.z : s.z, y: 1.9, words: `Take the parcel to ${o.h.name}`, far: true, in: { b, floor: o.h.floor } }; }
    return o ? { x: o.c.x, y: 1.9, z: o.c.z, words: `Take the parcel to ${o.h.no || o.h.kind === 'office' ? '' : 'the '}${o.h.no || o.h.kind === 'office' ? o.h.name : (o.h.id === 'flats' ? 'flats' : o.h.name.toLowerCase())}`, far: true } : null;
  }
  // Parcels you were carrying when the game was closed.
  save() { return this.out.filter(o => !o.paid).map(o => (o.h.floor ? `${o.h.id}@${o.h.floor}` : o.h.id)); }
  restore(list, p) { for (const id of Array.isArray(list) ? list.slice(0, this.carry.limit) : []) { const [who, fl] = String(id).split('@'), to = BUILDINGS.find(q => q.id === who && q.kind !== 'home'), h = to && this.label(to, +fl), b = h && this.carry.make('bag', { x: p.x, y: 1, z: p.z }); if (b) { b.tag = h; b.state = 'arms'; this.carry.arms.push(b); this.send(b); } } }
}
