// The bank and your bills. Coins and notes you collect are cash. Cash machines and the bank put it in your account.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { MACHINES } from './places.js';

const B = S.bank, L = S.bills, $ = id => document.getElementById(id), pounds = n => '£' + n.toLocaleString('en-GB');
export const BILLS = { electric: { name: 'Electric', colour: '#ffd23f', art: 'M7 1h4v4h2v2h-2v2H9v4H7V9H5V7h2z' }, water: { name: 'Water', colour: '#5ac8f0', art: 'M6 1h2v2h1v2h1v2h1v4h-1v1H4v-1H3V7h1V5h1V3h1z' }, internet: { name: 'Internet', colour: '#8ff0a0', art: 'M2 3h10v1H2zM1 4h1v1H1zM12 4h1v1h-1zM4 6h6v1H4zM3 7h1v1H3zM10 7h1v1h-1zM6 9h2v3H6z' } };

// Places to pay your money in: every cash machine, and the mat inside the bank.
export const PAY_IN = [...MACHINES.map(m => ({ x: m.px, z: m.pz, name: 'Cash machine' })), { x: 28.7, z: -32.3, name: 'Pay your money in' }];

export class Bank {
  constructor(scene, state, cash, hooks) {
    Object.assign(this, { state, cash, hooks }); this.stand = 0; this.owed = 0; this.tick = 0; this.on = null; this.sum = 0;
    const cv = document.createElement('canvas'); cv.width = cv.height = 112; const g = cv.getContext('2d');
    g.fillStyle = 'rgba(28,74,140,.72)'; g.beginPath(); g.roundRect(3, 3, 106, 106, 18); g.fill(); g.lineWidth = 5; g.strokeStyle = '#fff6e0'; g.stroke();
    g.translate(56, 56); g.rotate(-Math.PI / 4); g.fillStyle = '#ffe07a'; g.font = '64px VT323, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('£', 0, -12); g.fillStyle = '#fff6e0'; g.beginPath(); g.moveTo(-16, 16); g.lineTo(16, 16); g.lineTo(0, 36); g.fill();
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), geo = new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2);
    for (const q of PAY_IN) { const m = new THREE.Mesh(geo, mat); m.position.set(q.x, 0.022, q.z); m.renderOrder = 3; scene.add(m); }
    document.fonts?.load('64px VT323').then(() => { g.fillStyle = 'rgba(28,74,140,1)'; }).catch(() => {});
  }
  nearest(p) { return [...PAY_IN].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; }
  // Stand still on a blue mat and your cash pours into the bank.
  update(dt, runner) {
    const p = runner.pos, s = this.state; let on = null; if (!runner.ride) for (const q of PAY_IN) if (Math.abs(p.x - q.x) < 0.75 && Math.abs(p.z - q.z) < 0.75) on = q;
    if (on !== this.on || runner.speed > 0.6) { this.stand = 0; this.owed = 0; this.rate = 0; if (this.sum) { this.hooks.paidIn(this.sum); this.sum = 0; } } this.on = on;
    if (!on) return; this.stand += dt;
    if (this.stand > S.pads.standFor && s.money > 0) {
      this.rate ||= s.money / B.payInTime; this.owed += this.rate * dt; const n = Math.min(Math.floor(this.owed), s.money);
      if (n > 0) { this.owed -= n; s.money -= n; s.bank += n; this.sum += n; this.hooks.pouring(); } if ((this.tick -= dt) <= 0) { this.cash.pour(p, { x: on.x, z: on.z - 0.6 }); this.tick = 0.05; }
    } else if (this.sum && s.money <= 0) { this.hooks.paidIn(this.sum); this.sum = 0; this.rate = 0; }
  }
}

// What you can spend on something: cash for little things, the bank for big ones.
export const needsBank = price => price > B.cardOver;
export const canSpend = (state, price) => (needsBank(price) ? state.bank : state.money + state.bank);
export function spend(state, price, n) { const c = needsBank(price) ? 0 : Math.min(n, state.money); state.money -= c; state.bank -= n - c; }

// ------------------------------------------------------------
//  Bills. They turn up now and then. Nothing bad happens if you leave them: they just wait.
// ------------------------------------------------------------
export class Bills {
  constructor(state, hooks) { this.state = state; this.hooks = hooks; }
  due() { return Object.keys(BILLS).filter(id => this.state.bills[id]); }
  cost(id, online) { return Math.round(L[id] * (online ? 1 - L.onlineSaves : 1)); }
  total(online) { return this.due().reduce((a, id) => a + this.cost(id, online), 0); }
  update(dt) {
    const s = this.state; if (s.rep < L.startAt) return;
    if ((s.billsIn -= dt) <= 0) { s.billsIn = L.every; const fresh = Object.keys(BILLS).filter(id => !s.bills[id]); for (const id of fresh) s.bills[id] = true; if (fresh.length) this.hooks.arrived(); }
  }
  force() { if (!this.due().length) { for (const id of Object.keys(BILLS)) this.state.bills[id] = true; this.state.billsIn = L.every; this.hooks.arrived(); } }
  pay(ids, online) {
    let n = 0; for (const id of ids) { const c = this.cost(id, online); if (!this.state.bills[id] || this.state.bank < c) continue; this.state.bank -= c; this.state.bills[id] = false; n++; }
    if (n) this.hooks.paid(n, online); return n;
  }
}

// The phone, laptop and computer screens. They all show the same thing; computers get you money off.
const KINDS = { phone: { title: 'Phone', online: false }, laptop: { title: 'Laptop', online: true }, pc: { title: 'Your PC', online: true }, library: { title: 'Library computer', online: true } };
export class Device {
  constructor(state, bills, hooks) {
    Object.assign(this, { state, bills, hooks }); this.panel = $('device'); this.kind = 'phone';
    $('phonebtn').addEventListener('click', () => { hooks.opened(); this.show(this.panel.hidden ? 'phone' : null); }); $('laptopbtn').addEventListener('click', () => { hooks.opened(); this.show(this.panel.hidden ? 'laptop' : null); });
    for (const k of ['bills', 'ibay']) $('tab' + k).addEventListener('click', () => this.tab(k)); $('tabibay').textContent = S.ibay.name;
    $('devdone').addEventListener('click', () => this.show(null)); this.panel.addEventListener('click', e => { if (e.target === this.panel) this.show(null); });
    $('payall').addEventListener('click', () => { if (bills.pay(bills.due(), KINDS[this.kind].online)) this.fill(); }); $('findcash').addEventListener('click', () => { this.show(null); hooks.findCash(); });
    this.rows = {}; for (const [id, b] of Object.entries(BILLS)) {
      const row = document.createElement('div'), n = document.createElement('span'), c = document.createElement('b'), go = document.createElement('button'); row.className = 'bill'; row.innerHTML = `<svg width="30" height="30" viewBox="0 0 14 14" fill="${b.colour}" shape-rendering="crispEdges" aria-hidden="true"><path d="${b.art}"/></svg>`;
      n.textContent = b.name; go.type = 'button'; go.addEventListener('click', () => { if (bills.pay([id], KINDS[this.kind].online)) this.fill(); }); row.append(n, c, go); $('billlist').append(row); this.rows[id] = { row, c, go };
    }
  }
  show(kind) { this.panel.hidden = !kind; if (kind) { this.kind = kind; this.tab(this.bills.due().length || !this.app ? 'bills' : this.app); this.fill(); } else $('ibaypart').hidden = true; }
  // Which app is open: your bills, or Ibay
  tab(id) { this.app = id; $('billpart').hidden = id !== 'bills'; $('ibaypart').hidden = id === 'bills'; for (const k of ['bills', 'ibay']) $('tab' + k).className = k === id ? 'on' : ''; if (id === 'ibay') this.hooks.ibay(); }
  fill() {
    const s = this.state, K = KINDS[this.kind], due = this.bills.due(), all = this.bills.total(K.online), short = due.some(id => this.bills.cost(id, K.online) > s.bank);
    this.panel.className = K.online ? 'wide' : ''; $('devtitle').textContent = K.title; $('devbank').textContent = pounds(s.bank); $('devcash').textContent = pounds(s.money);
    for (const [id, { row, c, go }] of Object.entries(this.rows)) { const on = s.bills[id], cost = this.bills.cost(id, K.online); row.classList.toggle('paid', !on); c.textContent = on ? pounds(cost) : ''; go.textContent = on ? 'Pay' : 'Paid'; go.disabled = !on || cost > s.bank; }
    $('payall').hidden = due.length < 2 || all > s.bank; $('payall').textContent = `Pay them all: ${pounds(all)}`; $('findcash').hidden = !(short && due.length);
    const off = Math.round(L.onlineSaves * 100); $('devnote').textContent = !due.length ? 'All paid up. Nice one!' : short ? `Bills come out of the bank.${s.money ? ' Pay your cash in first.' : ''}` : K.online ? `${off}% off for paying online.` : `Pay on a computer to get ${off}% off.`;
  }
  badge() { const n = this.bills.due().length; if (n !== this.shown) { this.shown = n; for (const id of ['phonedot', 'laptopdot']) { $(id).textContent = n; $(id).hidden = !n; } } }
}
