// Saving on the phone. Nothing is sent anywhere.
// The version number means later updates can read older saves instead of wiping them.
const KEY = 'wiseworld2-save', VERSION = 3;

// Version 1: you used to buy tables for the café. Now you just work there, so every pound spent on it comes back to you.
function fromVersion1(d) {
  const cost = { table3: 20, table4: 40, table5: 80, table6: 140, table7: 220, table8: 320, machine2: 150 }, ok = n => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
  const bought = Array.isArray(d.bought) ? d.bought : [], lying = (d.cafe && d.cafe.lying) || {}, paid = d.paid || {}, keep = ['carry5', 'carry8'];
  let back = 0;
  for (const id of bought) back += cost[id] || 0;
  for (const [id, n] of Object.entries(paid)) if (!keep.includes(id)) back += ok(n);
  for (const n of Object.values(lying)) back += ok(n);
  return { version: 2, money: ok(d.money) + back, rep: ok(d.served), jobs: [], bought: bought.filter(id => keep.includes(id)), paid: Object.fromEntries(Object.entries(paid).filter(([id]) => keep.includes(id))), names: d.names, refund: back };
}

// Version 2: the town was laid out again, so places change. "Quick laces" became the second pair of sneakers.
function fromVersion2(d) {
  const ok = n => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0), bought = Array.isArray(d.bought) ? d.bought.filter(id => id !== 'shoes') : [], paid = { ...(d.paid || {}) };
  if ((d.bought || []).includes('shoes')) bought.push('kicks1', 'kicks2');
  let money = ok(d.money) + ok(paid.shoes); delete paid.shoes;
  for (const q of Object.values(d.lying || {})) money += ok(q && q.sum);          // money left on the floor goes in your pocket
  return { ...d, version: 3, money, bought, paid, lying: {}, parcels: [], place: null };
}

export function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (!d || typeof d !== 'object' || !(d.version >= 1)) return null;
    // When VERSION goes up, older saves are converted here, one version at a time.
    const d2 = d.version < 2 ? fromVersion1(d) : d;
    return d2.version < 3 ? fromVersion2(d2) : d2;
  } catch { return null; }               // blocked or damaged: just start fresh
}

export class Saver {
  constructor(collect) { this.collect = collect; this.due = false; this.wait = 0; this.off = false; }
  soon() { this.due = true; }            // call this after every change
  now() {
    if (this.off) return;
    this.due = false; this.wait = 0.4;
    try { localStorage.setItem(KEY, JSON.stringify({ version: VERSION, ...this.collect() })); } catch { /* saving blocked: the game still runs */ }
  }
  update(dt) { this.wait -= dt; if (this.due && this.wait <= 0) this.now(); }
  forget() { this.off = true; try { localStorage.removeItem(KEY); } catch { /* fine */ } }
}
