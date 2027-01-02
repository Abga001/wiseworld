// A bit of trouble now and then: a thief to chase, a robber who's after your cash, and a scammer with a story.
// Only cash in your pocket is ever at risk, never your bank. Anything you don't win back turns up at the police station.
import { SETTINGS as S } from './settings.js';
import { WANDER } from './places.js';
import { pick } from './crowd.js';

const $ = id => document.getElementById(id), T = S.trouble;
const THIEF = { helmet: '#22252c', stripe: '#8a919c', pattern: 'half', top: '#3a3e48', legs: '#22252c', scarf: '#d8322f', topStyle: 'stripes' }, SCAMMER = { helmet: '#7a3fc0', stripe: '#ffd23f', pattern: 'stripe', top: '#5a2f8a', legs: '#2b2140', scarf: '#ffd23f', topStyle: 'suit' };
// The stories the scammer tells. {n} is the amount. The last part is what was wrong with it.
export const STORIES = [
  ['Double your money!', 'Give me £{n} now and I\'ll bring back £{2n} tomorrow. Promise!', 'Nobody doubles your money for nothing.'],
  ['You\'ve won a prize!', 'A brand new telly! I just need a £{n} delivery fee first.', 'Real prizes never ask you to pay first.'],
  ['Golden sneakers, cheap!', 'Real gold, mate. Only £{n}. But you\'ve got to buy them right now.', 'They were old boots, painted yellow. Anyone who rushes you is up to something.'],
  ['I\'m from your bank', 'There\'s a problem with your account. Hand me £{n} and I\'ll keep it safe.', 'A real bank never asks you to hand over your money.'],
  ['Buy the town fountain!', 'Yours for just £{n}. I\'ve got the papers right here, somewhere.', 'The fountain wasn\'t his to sell.'],
];
export class Trouble {
  constructor(crowd, runner, rides, state, count, hooks) {
    Object.assign(this, { crowd, runner, rides, state, count, hooks }); this.on = null; this.next = T.first; this.bag = []; this.panel = $('scam'); $('scamno').addEventListener('click', () => this.answer(false)); $('scamyes').addEventListener('click', () => this.answer(true));
  }
  get talking() { return !this.panel.hidden; }
  top() { const on = this.rides.on; return on ? S.rides[on].speed * S.player.runSpeed0 : S.player.runSpeed; }
  begin(kind) {
    const C = this.crowd, p = this.runner.pos, cash = this.state.money; if (kind === 'robber' && (this.rides.on || cash < T.leastCash)) kind = 'snatch'; if (kind === 'scam' && (this.rides.on || cash < 8)) kind = 'snatch';
    let victim = null; if (kind === 'snatch') { victim = C.people.find(q => q.stroll && q.body && !q.id && Math.hypot(q.x - p.x, q.z - p.z) > 3 && Math.hypot(q.x - p.x, q.z - p.z) < 13); if (!victim) return false; }
    const h = C.hidden(victim ? victim.x : p.x, victim ? victim.z : p.z, 32, 5); if (!h) return false; const who = C.add(kind === 'scam' ? SCAMMER : THIEF, h[0], h[1], { staff: true, pace: kind === 'scam' ? 3 : 4.6 });
    this.on = { kind, who, victim, phase: 'creep', t: 0, look: 0, loot: 0 }; return true;
  }
  // Which way to run: somewhere well away from you.
  flee(q) { const p = this.runner.pos, w = q.who, a = WANDER.map(([x, z]) => [x, z, Math.hypot(x - p.x, z - p.z) - Math.hypot(x - w.x, z - w.z) * 0.6, Math.hypot(x - w.x, z - w.z)]).filter(o => o[3] > 14 && o[3] < 55).sort((u, v) => v[2] - u[2]).slice(0, 7), o = a.length ? pick(a) : pick(WANDER); this.crowd.goTo(w, o[0], o[1]); }
  run(q, words) { q.phase = 'run'; q.t = 0; q.who.bubble = { icon: 'parcel', words: q.loot ? '£' + q.loot : '', first: true }; this.crowd.speak(q.who, words, 2); this.flee(q); this.hooks.chase(q); }
  done(q, leaveNow = true) { q.who.bubble = null; q.who.staff = false; if (q.victim && !q.victim.gone) { q.victim.stroll = true; q.victim.rest = 0; } if (leaveNow) { q.who.pace = 3.4; this.crowd.leave(q.who); } this.on = null; this.next = T.every * (0.75 + Math.random() * 0.5); }
  cancel() { const q = this.on; if (!q) return; this.panel.hidden = true; this.done(q); }
  lose(q) { if (q.loot) this.state.stolen += q.loot; this.hooks.away(q); this.done(q); }
  ask(q) { const n = Math.max(5, Math.min(T.mostScam, Math.round(this.state.money * 0.25))), s = pick(STORIES); q.ask = Math.min(n, this.state.money); q.story = s; q.phase = 'talk'; $('scamname').textContent = s[0]; $('scamsay').textContent = `"${s[1].replace('{n}', q.ask).replace('{2n}', q.ask * 2)}"`; $('scamyes').textContent = `Give him £${q.ask}`; this.panel.hidden = false; this.hooks.opened(); }
  answer(yes) {
    const q = this.on; this.panel.hidden = true; if (!q || q.phase !== 'talk') return;
    if (!yes) { this.count.spotted++; this.crowd.speak(q.who, pick(['Worth a try...', 'You\'re no fun.', 'Drat!']), 2.4); this.hooks.spotted(q.story[2]); this.done(q); return; }
    q.loot = Math.min(q.ask, this.state.money); this.state.money -= q.loot; this.hooks.scammed(q.story[2], q.loot); this.run(q, pick(['Ha ha! Thanks!', 'So long!']));
  }
  // free: is the player out in the street with nothing else going on?
  update(dt, free, outside) {
    const q = this.on, p = this.runner.pos, C = this.crowd;
    if (!q) { if (free && (this.next -= dt) <= 0) { if (!this.bag.length) this.bag = ['snatch', 'scam', 'robber'].sort(() => Math.random() - 0.5); const kind = this.rides.on ? this.bag.find(k => k === 'snatch') : this.bag[0]; if (kind && this.begin(kind)) this.bag.splice(this.bag.indexOf(kind), 1); else this.next = 4; } return; }
    const w = q.who; q.t += dt; q.look -= dt; const d = Math.hypot(p.x - w.x, p.z - w.z);
    if (q.phase === 'creep') {
      const to = q.victim || p; if (q.victim && q.victim.gone) { q.victim = null; this.cancel(); return; } if (!q.victim && (!outside || (this.rides.on && q.kind !== 'scam'))) { this.cancel(); return; }
      if (q.look <= 0) { q.look = 0.45; C.goTo(w, to.x, to.z); if (w.path && w.path.length) { const e = w.path.at(-1); if (Math.hypot(e.x - to.x, e.z - to.z) > 3) { this.cancel(); return; } } } C.walk(w, dt); const near = Math.hypot(to.x - w.x, to.z - w.z);
      if (q.kind === 'snatch') { if (near < 2) { q.victim.stroll = false; q.victim.path = null; q.victim.speed = 0; } if (near < 0.95) { C.speak(q.victim, 'Stop, thief! My bag!', 4); C.wave(q.victim, 4); this.run(q, 'Mine now!'); } else if (q.t > 16) this.cancel(); }
      else if (q.kind === 'robber') { w.pace = Math.min(this.top() * 0.93, 4.4); if (near < 8 && !q.warned) { q.warned = true; C.speak(w, 'Oi, you! Hand it over!', 2.6); this.hooks.warn(); } if (near < 0.95) { q.loot = Math.max(1, Math.min(T.mostRobbed, Math.round(this.state.money * T.share))); this.state.money -= q.loot; this.hooks.robbed(q.loot); this.run(q, 'Ha! Got you!'); } else if (q.t > T.robberTires) { C.speak(w, 'Too... fast...', 2.4); this.hooks.dodged(); this.done(q); } }
      else { w.pace = 3.2; if (near < 7 && !q.warned) { q.warned = true; C.speak(w, 'Excuse me, friend! Got a second?', 3); } if (near < 1.5 && this.runner.speed < 2) this.ask(q); else if (q.t > 18) this.cancel(); } return;
    }
    if (q.phase === 'talk') { C.face(w, Math.atan2(p.x - w.x, p.z - w.z), dt); w.speed = 0; return; }
    if (q.phase === 'run') {
      if (q.victim && !q.victim.gone) C.face(q.victim, Math.atan2(w.x - q.victim.x, w.z - q.victim.z), dt);
      w.pace = q.t < T.headStart ? Math.max(6, this.top()) : Math.min(this.top(), 9) * (this.rides.on ? T.fromRide : T.thiefSpeed) * (q.t < 9 ? 1 : T.tiredSpeed); if (C.walk(w, dt)) this.flee(q);
      if (outside && q.t > T.headStart && d < (this.rides.on ? 2.1 : 1.25)) { q.phase = 'caught'; q.t = 0; w.path = null; w.speed = 0; w.bubble = null; C.speak(w, pick(['All right, all right!', 'You\'re too quick!', 'Fine. Have it back.']), 2.6); this.count.caught++; this.hooks.caught(q); return; }
      if (q.t > T.chaseFor || (!outside && q.t > 8) || d > 70) this.lose(q); return;
    }
    if (q.phase === 'caught') { C.face(w, Math.atan2(p.x - w.x, p.z - w.z), dt); w.speed = 0; if (q.t > 2.8) this.done(q); }
  }
  get chasing() { return !!this.on && this.on.phase === 'run'; }
  nextJob() { const w = this.on.who; return { x: w.x, y: 2.1, z: w.z, far: true, words: this.on.kind === 'scam' ? 'Catch the scammer!' : 'Catch the thief!' }; }
}
