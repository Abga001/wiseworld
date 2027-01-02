// Two people who fancy a race: Zip on foot, and Blaze on wheels.
import { SETTINGS as S } from './settings.js';
import { KIT, rideMesh } from './vehicles.js';

const R = S.races, pick = a => a[Math.floor(Math.random() * a.length)];
// Where they wait, the way round, and what they say. Move them about here.
export const RACERS = {
  zip: { name: 'Zip', x: -25.7, z: -9.5, yaw: 0.9, foot: true, rings: [[-12, -21], [12, -21], [21, -8], [8, 5.5], [-8, 5.5], [-21, -6]],
    look: { helmet: '#8ff06a', stripe: '#1f2a3a', pattern: 'stripe', top: '#1f2a3a', legs: '#8ff06a', scarf: '#ff5f8a', extra: 'wings' }, says: ['Hey! Bet you can\'t catch me!', 'Race you round the square?', 'These feet were made for zooming!'] },
  blaze: { name: 'Blaze', x: 24, z: 49, yaw: 0.9, rings: [[45, 47], [68, 34], [46, 21], [21, 21], [0, 21], [-45, 21], [-70, 34], [-45, 47], [0, 47], [20, 47]],
    look: { helmet: '#ff6a1f', stripe: '#ffd23f', pattern: 'half', top: '#2b2a32', legs: '#2b2a32', scarf: '#ffd23f', extra: 'mohawk' }, says: ['Nice wheels. Are they fast?', 'You, me, one lap. Dare you!', 'Nobody beats Blaze to the sea!'] },
  spoke: { name: 'Spoke', x: 197, z: 6.4, yaw: 0.9, bike: true, intro: 'Two laps of the bike track!', rings: [...Array(2)].flatMap(() => [[222, -5], [223, -18], [204, -24], [185, -18], [185, -6], [204, -1]]),
    look: { helmet: '#2bd0c0', stripe: '#ff5f8a', pattern: 'stripe', top: '#ff5f8a', legs: '#22252c', scarf: '#2bd0c0', topStyle: 'number' }, says: ['Two laps. Bikes only. You in?', 'This track is my second home!', 'Mind the tyres on the corners.'] },
};
export class Races {
  constructor(scene, solids, crowd, runner, rides, state, dash, hooks) {
    Object.assign(this, { scene, solids, crowd, runner, rides, state, dash, hooks }); this.on = null; this.t = 0; this.who = {};
    for (const [id, D] of Object.entries(RACERS)) this.who[id] = { id, D, call: 1, p: crowd.add(D.look, D.x, D.z, { id, staff: true, yaw: D.yaw, sitting: !D.foot, pace: 3 }) };
    this.wheels(this.who.blaze, 'scooter'); this.wheels(this.who.spoke, 'bike');
  }
  wheels(w, id) { if (w.ride === id) return; if (w.g) this.scene.remove(w.g); w.ride = id; w.g = rideMesh(id, w.id === 'spoke' ? '#2bd0c0' : '#ff6a1f'); this.scene.add(w.g); }
  near(p) { return this.on ? null : Object.values(this.who).find(w => !w.p.path && Math.hypot(p.x - w.p.x, p.z - w.p.z) < 2.9) || null; }
  // What the button should say, and whether it does anything.
  offer(w) { const n = this.state.names[w.id]; if (w.D.foot) return this.rides.on ? [`Hop off to race ${n}`] : [`Race ${n}!`, true]; if (w.D.bike) return this.rides.on === 'bike' ? [`Race ${n}!`, true] : ['Bring your bike to race']; return this.rides.on ? [`Race ${n}!`, true] : [`You need a ride to race ${n}`]; }
  start(w) {
    const p = this.runner.pos; if (!w.D.foot) this.wheels(w, this.rides.on); this.on = { w, i: 0, t: -3, legs: [], saidN: 4, ride: this.rides.on, yours: 0 };
    w.p.path = null; w.p.say = ''; w.p.sayFor = 0; this.runner.vel.set(0, 0, 0); this.runner.path = null; void p; this.hooks.ready(w);
  }
  get locked() { return !!this.on && this.on.t < 0; }
  stop() { const w = this.on && this.on.w; this.on = null; this.dash.ring.visible = this.dash.beam.visible = false; if (w) this.home(w); }
  home(w) { w.p.pace = w.D.foot ? 3.4 : 6; w.p.path = this.solids.route(w.p.x, w.p.z, w.D.x, w.D.z, w.D.foot ? 0.3 : 0.55); }
  next() { const q = this.on, [x, z] = q.w.D.rings[q.i]; return { x, z, y: 1, far: true, words: q.t < 0 ? 'Get ready...' : q.w.D.foot && this.rides.on ? 'Hop off! This one is on foot' : `${this.ahead() ? '1st' : '2nd'}   ${q.i} / ${q.w.D.rings.length}` }; }
  // How far each of you has got
  gone(i, x, z) { const r = this.on.w.D.rings; return i * 1000 - (r[i] ? Math.hypot(r[i][0] - x, r[i][1] - z) : 0); }
  ahead() { const q = this.on, p = this.runner.pos; return this.gone(q.i, p.x, p.z) >= this.gone(q.theirs || 0, q.w.p.x, q.w.p.z); }
  words() { return this.on.t < 0 ? '' : this.ahead() ? '1st' : '2nd'; }
  update(dt, calm, outside) {
    this.t += dt; const me = this.runner.pos;
    for (const w of Object.values(this.who)) {
      const p = w.p; if (this.on && this.on.w === w) continue;
      if (p.path) { if (this.crowd.walk(p, dt)) { p.path = null; p.speed = 0; } continue; }
      p.speed = 0; const d = outside ? Math.hypot(me.x - p.x, me.z - p.z) : 99; this.crowd.face(p, d < 8 && w.D.foot ? Math.atan2(me.x - p.x, me.z - p.z) : w.D.yaw, dt);
      if (d < 7.5 && !this.on && (w.call -= dt) <= 0) { w.call = R.callEvery; this.crowd.speak(p, pick(w.D.says), 3.4); this.crowd.wave(p, 1.8); }
    }
    const q = this.on; if (!q) return; const w = q.w, p = w.p, rings = w.D.rings; if (!outside) { this.stop(); this.hooks.stopped(w); return; }
    // Work out the way round, one leg at a time, while the countdown runs.
    if (q.legs.length < rings.length) { const a = q.legs.length ? q.legs[q.legs.length - 1].at(-1) : p, r = rings[q.legs.length]; q.legs.push(this.solids.route(a.x, a.z, r[0], r[1], w.D.foot ? 0.32 : S.rides[q.ride].size + 0.1)); }
    q.t += dt; const ring = this.dash.ring, beam = this.dash.beam, [x, z] = rings[q.i]; ring.visible = beam.visible = true; ring.position.set(x, 0.16 + (calm ? 0 : Math.sin(this.t * 5) * 0.08), z); beam.position.set(x, 1.2, z);
    if (q.t < 0) { const n = Math.ceil(-q.t); if (n !== q.saidN) { q.saidN = n; this.hooks.count(n); } p.speed = 0; return; }
    if (q.saidN) { q.saidN = 0; this.hooks.count(0); q.theirs = 0; p.path = q.legs[0].slice(); }
    const top = w.D.foot ? S.player.runSpeed : S.rides[q.ride].speed * S.player.runSpeed0, level = Math.min(this.state.races[w.id], R.pace.length - 1), lead = this.gone(q.theirs, p.x, p.z) - this.gone(q.i, me.x, me.z);
    p.pace = top * R.pace[level] * (lead > 12 ? R.waits : 1) * Math.min(1, 0.3 + q.t * 1.2);
    if (this.crowd.walk(p, dt)) { if (++q.theirs >= rings.length) { this.finish(false); return; } p.path = q.legs[q.theirs].slice(); }
    const fair = w.D.foot ? !this.rides.on : w.D.bike ? this.rides.on === 'bike' : !!this.rides.on; q.off = fair ? 0 : (q.off || 0) + dt; if (q.off > 20) { this.stop(); this.hooks.stopped(w); return; }
    if (fair && Math.hypot(me.x - x, me.z - z) < 2.9) { if (++q.i >= rings.length) this.finish(true); else this.hooks.ring(q.i); }
  }
  finish(won) { const w = this.on.w, level = Math.min(this.state.races[w.id], R.pays.length - 1); this.stop(); w.call = 6; if (won) this.state.races[w.id]++; this.crowd.speak(w.p, won ? pick(['Wow, you\'re quick!', 'You got me! Well raced.']) : pick(['Phew, that was close!', 'Great race! Again?']), 3.5); this.hooks.done(w, won, won ? R.pays[level] : R.goodTry); }
  // Blaze sits on his ride. Called after everyone has moved.
  seat() { for (const w of Object.values(this.who)) if (w.g) this.sit(w); }
  sit(w) { const p = w.p, k = KIT[w.ride], s = Math.sin(p.yaw), c = Math.cos(p.yaw); w.g.position.set(p.x, 0, p.z); w.g.rotation.y = p.yaw; w.g.visible = !!p.body; if (p.body) p.body.root.position.set(p.x + s * k.seat[1], k.seat[0], p.z + c * k.seat[1]); }
}
