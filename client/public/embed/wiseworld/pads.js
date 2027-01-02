// Pads: painted shapes on the floor. Stand on one and your money pours in until it is paid for.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { canSpend, spend, needsBank } from './money.js';

const P = S.pads, PX = 112, AREAS = Object.keys(P.order);

// Little pictures for the pads, drawn the right way up for the camera.
const R = (g, ...list) => { for (const [x, y, w, h] of list) g.fillRect(x, y, w, h); }, dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const PICTURES = {
  rug(g) { g.lineWidth = 7; g.strokeStyle = g.fillStyle; g.beginPath(); g.ellipse(0, 0, 34, 20, 0, 0, 7); g.stroke(); dot(g, 0, 0, 9); },
  plant(g) { R(g, [-13, 6, 26, 18]); dot(g, 0, -10, 13); dot(g, -13, -2, 9); dot(g, 13, -2, 9); },
  lamp(g) { g.beginPath(); g.moveTo(-10, -26); g.lineTo(10, -26); g.lineTo(20, -6); g.lineTo(-20, -6); g.fill(); R(g, [-3, -6, 6, 26], [-13, 19, 26, 5]); },
  record(g) { g.lineWidth = 11; g.strokeStyle = g.fillStyle; g.beginPath(); g.arc(-4, 0, 17, 0, 7); g.stroke(); dot(g, -4, 0, 4); R(g, [22, -22, 5, 30]); },
  sofa(g) { R(g, [-26, -18, 52, 16], [-36, -8, 12, 28], [24, -8, 12, 28], [-22, 1, 44, 17]); },
  telly(g) { R(g, [-30, -18, 60, 6], [-30, -18, 7, 38], [23, -18, 7, 38], [-30, 15, 60, 6], [-12, -6, 24, 14]); g.lineWidth = 4; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(-10, -30); g.lineTo(0, -18); g.lineTo(10, -30); g.stroke(); },
  fish(g) { g.beginPath(); g.ellipse(-4, 0, 22, 13, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(14, 0); g.lineTo(34, -14); g.lineTo(34, 14); g.fill(); },
  kitchen(g) { R(g, [-22, -6, 44, 24], [-34, -2, 12, 6], [22, -2, 12, 6], [-25, -14, 50, 5], [-5, -21, 10, 6]); },
  arcade(g) { R(g, [-18, -28, 36, 10], [-18, -28, 7, 50], [11, -28, 7, 50], [-22, 2, 44, 8], [-18, 10, 36, 12]); },
  bike(g) { g.lineWidth = 6; g.strokeStyle = g.fillStyle; for (const x of [-20, 20]) { g.beginPath(); g.arc(x, 8, 13, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(-20, 8); g.lineTo(-8, -12); g.lineTo(13, -12); g.lineTo(20, 8); g.moveTo(-8, -12); g.lineTo(0, 8); g.lineTo(13, -12); g.lineTo(11, -22); g.lineTo(20, -22); g.stroke(); },
  scooter(g) { dot(g, -19, 14, 9); dot(g, 21, 14, 9); R(g, [-28, -6, 24, 13], [-8, 5, 24, 7], [14, -22, 6, 34], [8, -26, 20, 6]); },
  car(g) { R(g, [-36, -2, 72, 15], [-20, -17, 38, 16]); dot(g, -20, 14, 9); dot(g, 20, 14, 9); },
  shoes(g) { R(g, [-28, -18, 20, 26], [-28, 4, 54, 12], [-30, 18, 60, 6]); dot(g, 20, 6, 10); },
  key(g) { g.lineWidth = 8; g.strokeStyle = g.fillStyle; g.beginPath(); g.arc(-16, 0, 12, 0, 7); g.stroke(); R(g, [-4, -4, 36, 8], [18, 4, 7, 10], [27, 4, 6, 13]); },
  bigbed(g) { R(g, [-32, -20, 7, 42], [-25, 2, 58, 12], [26, 2, 7, 20], [-22, -8, 17, 9], [-2, -6, 34, 7]); },
  piano(g) { R(g, [-30, -22, 60, 20], [-34, 0, 68, 8], [-28, 8, 6, 16], [22, 8, 6, 16]); },
  pool(g) { R(g, [-34, -14, 68, 6], [-34, 12, 68, 6], [-34, -14, 6, 32], [28, -14, 6, 32]); dot(g, -10, 2, 6); dot(g, 10, -1, 6); dot(g, 16, 6, 5); },
  telescope(g) { g.save(); g.rotate(-0.5); R(g, [-28, -10, 38, 11], [10, -13, 18, 17]); g.restore(); R(g, [-3, 4, 6, 22]); g.fillRect(-12, 20, 24, 5); },
  hottub(g) { R(g, [-32, -2, 64, 24]); for (const x of [-16, 0, 16]) R(g, [x - 3, -26, 6, 9], [x + 1, -17, 6, 9]); },
  laptop(g) { R(g, [-24, -22, 48, 5], [-24, -22, 5, 32], [19, -22, 5, 32], [-24, 6, 48, 5], [-34, 14, 68, 7]); },
  pc(g) { R(g, [-32, -24, 42, 5], [-32, -24, 5, 30], [5, -24, 5, 30], [-32, 2, 42, 5], [-16, 7, 10, 8], [-26, 15, 30, 5], [17, -24, 16, 44]); },
  rucksack(g) { g.beginPath(); g.roundRect(-20, -18, 40, 42, 9); g.fill(); R(g, [-8, -27, 16, 5], [-8, -27, 4, 11], [4, -27, 4, 11]); g.save(); g.fillStyle = 'rgba(52,34,20,.8)'; R(g, [-13, 3, 26, 4], [-3, 7, 6, 6]); g.restore(); },
  football(g) { dot(g, 0, 0, 24); g.save(); g.fillStyle = 'rgba(52,34,20,.8)'; dot(g, 0, 0, 8); for (let i = 0; i < 5; i++) dot(g, Math.cos(i * 1.257 - 1.57) * 19, Math.sin(i * 1.257 - 1.57) * 19, 4); g.restore(); },
  carry(g) { for (let i = 0; i < 3; i++) g.fillRect(-24, 10 - i * 15, 24, 12); g.beginPath(); g.moveTo(22, -26); g.lineTo(38, -6); g.lineTo(27, -6); g.lineTo(27, 22); g.lineTo(17, 22); g.lineTo(17, -6); g.lineTo(6, -6); g.fill(); },
};

export class Pads {
  constructor(scene, state, places, hooks) {
    this.state = state; this.places = places; this.hooks = hooks; this.stand = 0; this.on = null; this.owed = 0; this.tick = 0;
    this.faces = [...Array(P.showAtOnce * AREAS.length)].map(() => {
      const cv = document.createElement('canvas'); cv.width = cv.height = PX;
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(P.size, P.size), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.renderOrder = 3; m.visible = false; scene.add(m);
      return { g: cv.getContext('2d'), tex, m, id: null, fill: -1, pop: 0 };
    });
    this.refresh();
  }

  // The warehouse gives its staff money off in some shops.
  price(id) { const a = this.places[id].area, d = S.warehouse; return this.state.work === 'warehouse' && d.at.includes(a) ? Math.round(P.prices[id] * (1 - d.discount)) : P.prices[id]; }
  // Can it be bought right now? If not, why not?
  locked(id) { const w = this.places[id].wants; return w && !this.state.bought.has(w) ? w : this.stars(id) > this.state.rep - this.state.starsSpent ? 'stars' : null; }
  stars(id) { return S.home.stars[id] || 0; }
  // Everything in your flat has moved, so the pads have too.
  shift() { for (const f of this.faces) if (f.id) f.m.position.set(this.places[f.id].x, 0.022, this.places[f.id].z); }
  canPay(id) { return !this.locked(id) && canSpend(this.state, this.price(id)) >= this.left(id); }
  left(id) { return Math.max(1, this.price(id) - (this.state.paid[id] || 0)); }

  // Which pads show now: the next few in order, and only ones whose place is open.
  refresh() {
    const B = this.state.bought; this.showing = AREAS.flatMap(a => P.order[a].filter(id => !B.has(id) && (!this.places[id].needs || B.has(this.places[id].needs))).slice(0, P.showAtOnce));
    for (const f of this.faces) if (!this.showing.includes(f.id)) { f.id = null; f.m.visible = false; }
    for (const id of this.showing) if (!this.faces.some(f => f.id === id)) { const f = this.faces.find(q => !q.id); f.id = id; f.fill = -1; f.pop = 0; f.m.visible = true; f.m.position.set(this.places[id].x, 0.022, this.places[id].z); }
  }

  paint(f, lit) {
    const g = f.g, k = (this.state.paid[f.id] || 0) / this.price(f.id);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, PX, PX);
    const shape = (i, r) => { g.beginPath(); g.roundRect(i, i, PX - i * 2, PX - i * 2, r); };
    g.save(); shape(3, 18); g.clip();
    g.fillStyle = lit ? 'rgba(255,222,120,.72)' : 'rgba(52,34,20,.55)'; g.fillRect(0, 0, PX, PX);
    g.translate(PX / 2, PX / 2); g.rotate(-Math.PI / 4);                   // fills from the bottom of the screen up
    g.fillStyle = '#3fbf63'; g.fillRect(-PX, PX * 0.71 - PX * 1.42 * k, PX * 2, PX * 2); g.restore();
    g.lineWidth = 5; g.strokeStyle = '#fff6e0'; shape(5.5, 16); g.stroke();
    g.translate(PX / 2, PX / 2); g.rotate(-Math.PI / 4); g.translate(0, -17); g.scale(0.78, 0.78); g.fillStyle = '#fff6e0'; PICTURES[this.places[f.id].picture](g);
    f.tex.needsUpdate = true;
  }

  update(dt, runner, cash) {
    const p = runner.pos, half = P.size / 2; let on = null;
    for (const id of this.showing) { const q = this.places[id]; if (!runner.ride && Math.abs(p.x - q.x) < half && Math.abs(p.z - q.z) < half) on = id; }
    if (on !== this.on || runner.speed > 0.6) { this.stand = 0; this.owed = 0; this.told = false; if (this.on && on !== this.on) this.hooks.changed(); }
    this.on = on;
    let pouring = false;
    if (on) {
      this.stand += dt;
      const have = this.locked(on) ? 0 : canSpend(this.state, this.price(on));
      if (this.stand > P.standFor && have <= 0 && !this.told) { this.told = true; this.hooks.refused(on, this.locked(on) === 'stars' ? 'stars' : this.locked(on) ? 'locked' : needsBank(this.price(on)) && this.state.money > 0 ? 'bank' : 'short'); }
      if (this.stand > P.standFor && have > 0) {
        this.owed += this.price(on) / P.fillTime * dt;
        const pay = Math.min(Math.floor(this.owed), this.left(on), have);
        pouring = true;
        if (pay > 0) { this.owed -= pay; spend(this.state, this.price(on), pay); this.state.paid[on] = (this.state.paid[on] || 0) + pay; this.hooks.paid(this.state.paid[on] / this.price(on)); }
        if ((this.tick -= dt) <= 0) { cash.pour(p, this.places[on]); this.tick = 0.05; }
        if (this.price(on) <= (this.state.paid[on] || 0)) { const id = on; this.state.bought.add(id); delete this.state.paid[id]; this.on = null; this.stand = 0; this.owed = 0; this.refresh(); this.hooks.bought(id); }
      }
    }
    for (const f of this.faces) if (f.id) {
      f.pop = Math.min(1, f.pop + dt / 0.35); const u = 1 - f.pop; f.m.scale.setScalar(1 - u * u * Math.cos(f.pop * 8));
      const fill = (this.state.paid[f.id] || 0) + (f.id === on ? 0.5 : 0);
      if (fill !== f.fill) { f.fill = fill; this.paint(f, f.id === on); }
    }
    return pouring;
  }
}
