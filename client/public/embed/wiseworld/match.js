// Match days. Three times a day another town turns up for a game. Watch from the side, or run on and play.
import { SETTINGS as S } from './settings.js';
import { box, tube } from './shapes.js';
import { PITCH } from './green.js';
import { meshOf } from './rooms.js';
import { pick } from './crowd.js';

const M = S.match, MX = (PITCH.x0 + PITCH.x1) / 2, MZ = (PITCH.z0 + PITCH.z1) / 2, $ = id => document.getElementById(id);
export const TEAMS = [['Glimmerton', '#8b4fe0', '#ffffff'], ['Port Bellamy', '#1f6fb0', '#ffd23f'], ['New Harbour', '#2f8f58', '#ffffff']];
const SEATS = [...[...Array(9)].map((_, i) => [189 + i * 1.5, -59.9, 1]), ...[...Array(8)].map((_, i) => [203.2 + i * 1.5, -59.9, 1]), ...[186.5, 190, 196, 199.4, 206, 210, 213.4].map(x => [x, -36.9, 0])];
export function buildStands(world) {
  const p = [], { solids } = world; for (const [a, b] of [[188, 202], [202.4, 215]]) { p.push(box(b - a, 0.1, 0.5, '#d79a5c', (a + b) / 2, 0.46, -59.95), box(b - a, 0.8, 0.12, '#e8433a', (a + b) / 2, 0.5, -60.45)); for (let x = a + 0.4; x < b; x += 2.1) p.push(box(0.12, 0.44, 0.44, '#5a5f6e', x, 0.22, -59.95)); solids.rect(a, -60.6, b, -59.7); }
  for (const x of [196.4, 205.6]) p.push(tube(0.09, 0.1, 3.4, 7, '#22344e', x, 1.7, -61.6)); p.push(box(10.6, 1.7, 0.2, '#22344e', MX, 3.2, -61.6)); meshOf(world.scene, p); solids.circle(196.4, -61.6, 0.15); solids.circle(205.6, -61.6, 0.15);
}
export class Match {
  constructor(scene, crowd, football, runner, state, plate, hooks) { Object.assign(this, { crowd, football, runner, state, hooks }); this.on = null; this.fans = []; this.board = plate(scene, MX, 3.55, -61.48, 10.2, 0.84); this.board2 = plate(scene, MX, 2.74, -61.48, 10.2, 0.6); this.idle(); this.told = ''; football.match = this; }
  idle() { const q = this.nextUp(); this.board('WISEWORLD F.C.', '#22344e', '#ffe9b0'); this.board2(`NEXT: ${q.team[0].toUpperCase()}, ${q.at}`, '#22344e', '#8ff0a0'); }
  time(h) { const m = Math.round(h % 1 * 60); return `${Math.floor(h) % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}`; }
  team(day, i) { return TEAMS[((day * M.kickOffs.length + i) % 3 + 3) % 3]; }
  // The game being played now, or the next one
  nextUp() { const h = this.state.clock, D = this.state.days; for (let i = 0; i < M.kickOffs.length; i++) if (h < M.kickOffs[i] + M.hours) return { key: `${D}.${i}`, h: M.kickOffs[i], at: this.time(M.kickOffs[i]), team: this.team(D, i), now: h >= M.kickOffs[i], soon: h >= M.kickOffs[i] - M.callBefore }; return { key: `${D + 1}.0`, h: M.kickOffs[0] + 24, at: this.time(M.kickOffs[0]), team: this.team(D + 1, 0) }; }
  get close() { const p = this.runner.pos; return p.z > -200 + 110 && p.x > 168 && p.x < 234 && p.z > -74 && p.z < -22; }
  gather(q) { if (this.fans.length) return; const C = this.crowd; for (const [x, z, sit] of SEATS) this.fans.push(C.add(C.anyone(), x, z, { staff: true, sitting: !!sit, yaw: sit ? 0 : Math.PI })); void q; }
  home() { for (const f of this.fans) { f.sitting = false; f.staff = false; this.crowd.leave(f); } this.fans = []; }
  begin(q) {
    const C = this.crowd, [, kit, trim] = q.team, side = (c, s, home) => [[-5, -4], [-3, 4], [-9, 0]].map(([x, z], i) => { const bx = MX + (home ? x : -x), p = C.add({ helmet: c, stripe: s, pattern: i % 2 ? 'half' : 'stripe', top: c, legs: '#f4f7fa', scarf: s, topStyle: 'number' }, bx, MZ + z, { staff: true, yaw: home ? 1.57 : -1.57 }); return { p, home, bx, bz: MZ + z, cool: 0, sp: M.speed * (0.94 + Math.random() * 0.12) }; });
    this.on = { q, men: [...side('#e8433a', '#ffffff', true), ...side(kit, trim, false)], us: 0, them: 0, touches: 0, seen: 0, wait: 1.2, mine: 0 }; if (this.state.clock - q.h > 0.12) { this.on.us = Math.random() * 2 | 0; this.on.them = Math.random() * 2 | 0; } this.football.centre(); this.hooks.kickOff(q.team[0]); this.show();
  }
  show() { const o = this.on; this.board(`WISEWORLD ${o.us} - ${o.them} ${o.q.team[0].toUpperCase()}`, '#22344e', '#ffe9b0'); }
  goal(home, me) { const o = this.on; if (!o) return; if (home) o.us++; else o.them++; if (me && home) o.mine++; o.wait = 2.2; this.show(); for (const f of this.fans) { if (Math.random() < 0.7) this.crowd.wave(f, 2.4); } for (let i = 0; i < 3; i++) { const f = pick(this.fans); if (f) this.crowd.speak(f, home ? pick(['GOAL!', 'Yesss!', 'Get in!', 'What a hit!']) : pick(['Oh no!', 'Come on, you Reds!', 'Never mind, lads!']), 2.4); } this.hooks.goal(home, me, o); }
  end() { const o = this.on; this.on = null; for (const m of o.men) { m.p.staff = false; this.crowd.leave(m.p); } this.home(); this.hooks.over(o); this.idle(); $('match').hidden = true; }
  update(dt, outside) {
    const q = this.nextUp(), here = outside && this.close;
    if (q.soon && !q.now && this.told !== q.key) { this.told = q.key; this.hooks.soon(q); } if (this.lastKey !== q.key) { this.lastKey = q.key; if (!this.on) this.idle(); }
    if (here && (q.soon || q.now)) this.gather(q); else if (this.fans.length && !this.on && !here) { for (const f of this.fans) this.crowd.remove(f); this.fans = []; }
    if (q.now && here && !this.on && this.done !== q.key) this.begin(q); const o = this.on; if (!o) return; if (!q.now || q.key !== o.q.key) { this.done = o.q.key; this.end(); return; }
    o.seen += dt; const left = Math.max(0, (o.q.h + M.hours - this.state.clock) / 24 * S.day.minutes * 60), t = `Town ${o.us} - ${o.them} ${o.q.team[0]}  ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`; if (t !== this.shown) { this.shown = t; $('match').textContent = t; } $('match').hidden = !here; if (!here) { for (const m of o.men) m.p.speed = 0; return; }
    const F = this.football, b = F.b, C = this.crowd; if (o.wait > 0) o.wait -= dt; for (const f of this.fans) C.face(f, Math.atan2(b.x - f.x, b.z - f.z) * (f.sitting ? 0.55 : 1), dt);
    for (const home of [true, false]) {
      const men = o.men.filter(m => m.home === home), busy = o.wait > 0 || F.wait > 0, nearest = [...men].sort((u, v) => Math.hypot(u.p.x - b.x, u.p.z - b.z) - Math.hypot(v.p.x - b.x, v.p.z - b.z))[0], gx = home ? PITCH.x1 : PITCH.x0;
      for (const m of men) {
        const p = m.p; m.cool -= dt; let tx = m.bx, tz = m.bz; if (!busy) { if (m === nearest) { const dx = gx - b.x, dz = MZ - b.z, d = Math.hypot(dx, dz) || 1; tx = b.x - dx / d * 0.5; tz = b.z - dz / d * 0.5; } else { tx = m.bx + (b.x - MX) * 0.55; tz = m.bz + (b.z - MZ) * 0.3; } }
        const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), v = Math.min(m.sp * (m === nearest ? 1 : 0.85), d / Math.max(dt, 0.001)); if (d > 0.05) { p.x += dx / d * v * dt; p.z += dz / d * v * dt; C.face(p, Math.atan2(dx, dz), dt); p.speed = v; } else { p.speed = 0; C.face(p, Math.atan2(b.x - p.x, b.z - p.z), dt); }
        if (!busy && m.cool <= 0 && b.y < 1 && Math.hypot(p.x - b.x, p.z - b.z) < 0.8) { m.cool = 0.7; const far = Math.abs(gx - b.x), shoot = far < 12, az = shoot ? MZ + (Math.random() - 0.5) * 6.4 : b.z + (Math.random() - 0.5) * 9, ax = shoot ? gx : b.x + (home ? 7 : -7), l = Math.hypot(ax - b.x, az - b.z) || 1, s = shoot ? M.shot : M.pass * (0.8 + Math.random() * 0.4); b.vx = (ax - b.x) / l * s; b.vz = (az - b.z) / l * s; b.vy = shoot ? 1.8 : 0.5; F.last = 'them'; this.hooks.kick(s); }
      }
    }
  }
}
