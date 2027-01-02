// Your goals: one at a time, in chapters, with a reward for each. The arrow shows the way to the one you're on.
// You can do things in any order. Anything you've already done is ticked off as soon as you get to it.
import { SETTINGS as S } from './settings.js';
import { ROOMS, HOME, HOME_FLOORS } from './places.js';
import { PAD_PLACES } from './home.js';
import { canSpend } from './money.js';

const $ = id => document.getElementById(id), G = S.goals, pounds = n => '£' + n.toLocaleString('en-GB');
const FLAT = [...S.pads.order.flat, 'pc', 'football'];
const STAND = { x: -5.6, y: 1.4, z: -29.1 };              // where the parcels are, in the café

// ---------- the different sorts of goal ----------
// have(c) is how far along you are, need is how far you have to go, at(c) is where the arrow points.
// at gives back null to mean "earn some money or stars the usual way".
const inShop = (c, id, words) => { const s = c.stores.find(q => q.id === id); return c.here === id ? s.nextJob(c.p) : { x: ROOMS[id].door, y: 1.6, z: ROOMS[id].z1 - 1, words, far: true }; };
// Your first job is the café or the warehouse. "other" is what the goal is called if you chose the warehouse.
const serve = (id, title, need, other) => ({ id, title, other, need, shop: 'cafe', have: c => c.count.tables, at: c => { const w = c.state.work || 'cafe', r = ROOMS[w]; return c.here === w ? (w === 'cafe' ? c.cafe : c.ware).nextJob(c.p) : { x: r.door, y: 1.6, z: r.z1 - 1, words: w === 'cafe' ? 'Back to the café' : 'Back to the warehouse', far: true }; } });
const parcels = (id, title, need) => ({ id, title, need, have: c => c.count.parcels, at: () => ({ ...STAND, words: 'Pick up a parcel in the café', far: true }) });
const sell = (id, shop, title, need) => ({ id, shop, title, need, have: c => c.count[shop], at: c => inShop(c, shop, shop === 'sneakers' ? 'Sell some sneakers' : 'Sell some designer wear') });
const hire = (id, shop, title) => ({ id, title, need: S[shop].repNeeded, icon: 'stars', have: c => (c.state.jobs.has(shop) ? S[shop].repNeeded : Math.min(c.state.rep, S[shop].repNeeded)), done: c => c.state.jobs.has(shop),
  // Parcels are the quickest way to your first new job: two stars each, and you can carry a few.
  at: c => (shop === 'sneakers' && c.state.rep < S[shop].repNeeded && c.parcels() >= 2 ? { ...STAND, words: 'Parcels earn the most stars', far: true } : null) });
const buy = (id, item, title) => ({
  id, title, need: S.pads.prices[item], needs: c => c.pads.price(item), icon: 'money', saving: true, done: c => c.state.bought.has(item), have: c => (c.state.bought.has(item) ? S.pads.prices[item] : Math.min(c.pads.price(item), c.state.money + c.state.bank + (c.state.paid[item] || 0))),
  at: c => { const q = PAD_PLACES[item], left = c.pads.left(item); if (c.pads.canPay(item)) return { x: q.x, y: 0.5, z: q.z, words: `Buy it here: ${q.name}`, far: true }; if (c.state.money + c.state.bank >= left) return c.mat(); return null; },
});
const furnish = (id, title, need) => ({ id, title, need, have: c => FLAT.filter(q => c.state.bought.has(q)).length, at: c => { const q = S.pads.order.flat.filter(i => c.pads.showing.includes(i) && c.state.money + c.state.bank >= c.pads.left(i)).sort((a, b) => c.pads.left(a) - c.pads.left(b))[0]; return !q ? null : c.pads.canPay(q) ? { x: PAD_PLACES[q].x, y: 0.5, z: PAD_PLACES[q].z, words: 'Get something for your flat', far: true } : c.mat(); } });
const move = (id, item, title) => { const g = buy(id, item, title), need = S.home.stars[item], short = c => need > c.state.rep - c.state.starsSpent, have = c => Math.min(need, c.state.rep - c.state.starsSpent);
  return { ...g, title: `${title} (${need} stars)`, at: c => (short(c) ? null : g.at(c)), words: c => (c.state.bought.has(item) ? '' : short(c) ? `${have(c)} / ${need} stars` : '') }; };
const rideTo = (c, x, z, words) => { const r = Object.values(c.rides.list).sort((a, b) => Math.hypot(a.x - c.p.x, a.z - c.p.z) - Math.hypot(b.x - c.p.x, b.z - c.p.z))[0]; return c.rides.on || !r ? { x, y: 1, z, words, far: true } : { x: r.x, y: 1.6, z: r.z, words: 'Hop on your ride', far: true }; };
const payBill = (id, online, title) => ({
  id, title, need: 1, have: c => c.count[online ? 'online' : 'bills'], start: c => c.bills.force(), flash: c => (c.state.bank < c.cheapest() ? null : online ? (c.state.bought.has('laptop') ? 'laptopbtn' : null) : 'phonebtn'),
  at: c => { if (c.state.bank < c.cheapest()) return c.state.money + c.state.bank >= c.cheapest() ? c.mat() : null; if (!online) return { words: 'Tap your phone to pay a bill' }; if (c.state.bought.has('laptop')) return { words: 'Tap your laptop to pay a bill' }; return { x: ROOMS.library.door, y: 1.6, z: ROOMS.library.z1 - 1, words: 'Use a library computer', far: true }; },
});

// ---------- the chapters. Change the order, words or rewards here. The last number is the reward in pounds ----------
export const CHAPTERS = [
  { name: 'First day', rank: 'Café regular', goals: [
    [{ id: 'job', late: true, title: 'Get a job', need: 1, have: c => (c.state.work ? 1 : 0), at: c => c.jobSpot() }, 5], [serve('first', 'Serve your first table', 1, 'Load your first van'), 5], [serve('tables', 'Serve 3 tables', 3, 'Load 3 vans'), 10], [parcels('parcel', 'Take a parcel to someone', 1), 10], [buy('plant', 'plant', 'Buy a plant for your flat'), 10]] },
  { name: 'Finding your feet', rank: 'Familiar face', goals: [
    [parcels('parcels', 'Deliver 5 parcels', 5), 15], [{ id: 'arms', title: 'Join the gym and lift weights', need: 1, have: c => c.state.lifts, at: c => c.gymAt('lift') }, 15],
    [{ id: 'payin', title: 'Pay some cash into the bank', need: 1, have: c => c.count.payins, at: c => (c.state.money > 0 ? c.mat() : null) }, 10],
    [payBill('bill', false, 'Pay a bill on your phone'), 10],
    [{ id: 'lobster', late: true, title: 'Get your Lobster card', need: 1, have: c => (c.state.lobster ? 1 : 0), at: c => c.tickets() }, 15], [hire('hire1', 'sneakers', 'Get a job at the sneaker store'), 25]] },
  { name: 'Sneaker seller', rank: 'Top seller', goals: [
    [sell('pairs', 'sneakers', 'Sell 5 pairs of sneakers', 5), 20], [buy('kicks1', 'kicks1', 'Buy Speedy sneakers'), 20], [furnish('home4', 'Have 4 things in your flat', 4), 25], [buy('bike', 'bike', 'Buy a bike'), 25],
    [{ id: 'pet', late: true, title: 'Get a dog or cat at the pet store', need: 1, have: c => c.state.pets.own.length, at: c => c.petAt() }, 20],
    [{ id: 'sea', title: 'Ride to the seafront', need: 1, have: c => c.count.sea, tick: c => { if (c.rides.on && c.p.z > 43) c.count.sea = 1; }, at: c => { const r = Object.values(c.rides.list).sort((a, b) => Math.hypot(a.x - c.p.x, a.z - c.p.z) - Math.hypot(b.x - c.p.x, b.z - c.p.z))[0]; return c.rides.on || !r ? { x: 0, y: 1, z: 47, words: 'Ride down to the sea', far: true } : { x: r.x, y: 1.6, z: r.z, words: 'Hop on your ride', far: true }; } }, 20], [move('move1', 'move1', 'Move up to the 1st floor'), 50],
    [hire('hire2', 'designer', 'Get a job at the designer store'), 50]] },
  { name: 'Designer days', rank: 'Big name', goals: [
    [sell('gowns', 'designer', 'Sell 5 designer pieces', 5), 40], [buy('bag', 'rucksack', 'Buy a rucksack'), 20], [buy('laptop', 'laptop', 'Buy a laptop'), 50], [payBill('online', true, 'Pay a bill on a computer'), 25],
    [{ id: 'super', title: 'Get strong enough to carry 6', need: 6, have: c => c.arms(), at: c => c.gymAt('lift') }, 40], [buy('scooter', 'scooter', 'Buy a scooter'), 75]] },
  { name: 'The big time', rank: 'Town legend', goals: [
    [parcels('parcels25', 'Deliver 25 parcels', 25), 100], [buy('kicks2', 'kicks2', 'Buy Turbo sneakers'), 50], [furnish('home8', 'Have 8 things in your flat', 8), 100],
    [{ id: 'save', title: 'Have £1,000 in the bank', need: 1000, icon: 'money', saving: true, have: c => Math.min(1000, c.state.bank), at: c => (c.state.bank + c.state.money >= 1000 ? c.mat() : null) }, 100],
    [buy('car', 'car', 'Buy the car'), 250], [buy('kicks3', 'kicks3', 'Buy Golden sneakers'), 150]] },
  { name: 'Out and about', rank: 'Local hero', goals: [
    [{ id: 'favour', title: 'Help one of your neighbours', need: 1, have: c => c.count.favours, at: c => c.favours.nearest() }, 30],
    [{ id: 'upstairs', title: 'Take 3 parcels up office towers', need: 3, have: c => c.count.upstairs, at: () => ({ ...STAND, words: 'Pick up a parcel for an office', far: true }) }, 60],
    [{ id: 'jumps', title: 'Jump off 3 ramps', need: 3, have: c => c.count.jumps, at: c => { const q = c.ramp(); return rideTo(c, q[0], q[1], 'Ride over the ramp, fast!'); } }, 40],
    [{ id: 'painted', title: 'Paint one of your rides', need: 1, have: c => c.count.painted, at: c => ({ ...c.paint, y: 1, words: 'Pop in to the paint shop', far: true }) }, 30],
    [{ id: 'exits', title: 'Visit the 3 closed roads', need: 3, have: c => c.state.exits.size, at: c => c.exit() }, 50], [{ id: 'looks', title: 'Change your look at a clothing store', need: 1, have: c => c.count.looks, at: c => c.mirror() }, 30],
    [{ id: 'dash', title: 'Finish the delivery dash', need: 1, have: c => c.count.dash, at: c => rideTo(c, 31.9, 44, 'Start the delivery dash here') }, 60]] },
  { name: 'Top of the town', rank: 'Top of the town', goals: [
    [move('move2', 'move2', 'Move up to the 2nd floor'), 100], [{ id: 'gold5', title: 'Find 5 golden helmets', need: 5, have: c => c.state.helmets.size, at: () => null }, 75],
    [{ id: 'favours', title: 'Do 5 favours for your neighbours', need: 5, have: c => c.count.favours, at: c => c.favours.nearest() }, 75], [move('move3', 'move3', 'Move into the penthouse'), 500], [buy('hottub', 'hottub', 'Get a hot tub on your terrace'), 200],
    [{ id: 'goldall', title: 'Find all 20 golden helmets', need: 20, have: c => c.state.helmets.size, at: () => null }, 250]] },
  { name: 'City life', rank: 'City star', goals: [
    [{ id: 'meal', title: 'Eat out somewhere', need: 1, have: c => c.count.meals, at: c => c.eat() }, 20], [{ id: 'grocer', title: 'Buy 3 groceries', need: 3, have: c => c.count.groceries, at: c => c.shopAt() }, 20],
    [{ id: 'cook', title: 'Cook dinner at home', need: 1, have: c => c.count.dinners, words: c => (c.state.bought.has('kitchen') ? '' : 'Get a kitchen first'), at: c => (c.state.bought.has('kitchen') ? c.cooker() : furnish('', '', 1).at(c)) }, 50],
    [{ id: 'book', title: 'Read a book at the library', need: 1, have: c => c.count.books, at: c => c.shelf }, 20],
    [{ id: 'tube', title: 'Ride the underground', need: 1, have: c => c.count.trains, at: c => c.station() }, 20],
    [{ id: 'sold', title: 'Sell something on your phone', need: 1, have: c => c.count.sold, flash: c => (c.state.stuff.length && !c.state.selling.length ? 'phonebtn' : null), at: c => (c.state.selling.length ? null : c.state.stuff.length ? { words: `Tap your phone, then ${S.ibay.name}` } : c.find()) }, 25],
    [{ id: 'zip', title: 'Win a race against Zip', need: 1, have: c => c.state.races.zip, at: c => c.racer('zip') }, 40],
    [{ id: 'blaze', title: 'Win a race against Blaze', need: 1, have: c => c.state.races.blaze, at: c => { const q = c.racer('blaze'); return rideTo(c, q.x, q.z, q.words); } }, 60],
    [{ id: 'books', title: 'Read 6 library books', need: 6, have: c => c.state.read.size, at: c => c.shelf }, 60], [{ id: 'sold8', title: 'Sell 8 things', need: 8, have: c => c.count.sold, at: c => (c.state.stuff.length || c.state.selling.length ? null : c.find()) }, 100]] },
  { name: 'Into the wild', rank: 'Explorer', goals: [
    [{ id: 'party', late: true, title: 'Take a dog and a cat with you', need: 2, have: c => (c.state.pets.dog ? 1 : 0) + (c.state.pets.cat ? 1 : 0), at: c => c.petAt() }, 40],
    [{ id: 'tread', title: 'Use the treadmill at the gym', need: 1, have: c => c.state.runs, at: c => c.gymAt('run') }, 20],
    [{ id: 'logs', title: 'Sell 6 logs at the sawmill', need: 6, have: c => c.count.logs, at: c => c.logAt() }, 40],
    [{ id: 'isle', title: 'Take the boat to the island', need: 1, have: c => c.count.isle, at: c => c.boatAt('isle') }, 40],
    [{ id: 'fish', title: 'Catch 3 fish', need: 3, have: c => c.count.fish, at: c => c.boatAt('fish') }, 40], [{ id: 'sellfish', title: 'Sell your fish at the marina', need: 1, have: c => c.count.fishsold, at: c => c.boatAt(c.state.fish.length ? 'sell' : 'fish') }, 20],
    [{ id: 'kinds', title: 'Catch 5 different things in the lake', need: 5, have: c => c.state.kinds.size, at: c => c.boatAt('fish') }, 80],
    [{ id: 'match', title: 'Play in a football match', need: 1, have: c => c.count.matches, words: c => c.matchSay(), at: c => c.matchAt() }, 60]] },
  { name: 'Green days', rank: 'Champion', goals: [
    [{ id: 'overland', title: 'Take a train to Greenside', need: 1, have: c => c.count.overland, at: c => c.station() }, 25],
    [{ id: 'scored', title: 'Score 3 goals at football', need: 3, have: c => c.count.scored, at: c => c.ball() }, 40],
    [{ id: 'golf', title: 'Play a round of golf', need: 1, have: c => c.count.golf, at: c => c.tee() }, 50],
    [{ id: 'spoke', title: 'Win a race against Spoke', need: 1, have: c => c.state.races.spoke, at: c => { const q = c.racer('spoke'), b = c.rides.list.bike; return c.rides.on === 'bike' || !b ? q : { x: b.x, y: 1.6, z: b.z, words: c.rides.on ? 'Hop off and fetch your bike' : 'Fetch your bike', far: true }; } }, 60],
    [{ id: 'police', title: 'Visit the police station', need: 1, have: c => c.count.police, at: c => c.cops() }, 20],
    [{ id: 'caught', title: 'Catch 2 thieves', need: 2, have: c => c.count.caught, at: () => null }, 80], [{ id: 'spotted', title: 'Say no to a scammer', need: 1, have: c => c.count.spotted, at: () => null }, 50]] },
];
const ALL = CHAPTERS.flatMap((ch, i) => ch.goals.map(([g, pay]) => ({ ...g, pay, chapter: i })));

// After the last chapter there's always another little goal.
const MORE = [n => [parcels('more', 'Deliver 5 more parcels', n), 'parcels', 5, 60], n => [sell('more', 'sneakers', 'Sell 8 more pairs of sneakers', n), 'sneakers', 8, 60], n => [sell('more', 'designer', 'Sell 8 more designer pieces', n), 'designer', 8, 120], n => [serve('more', 'Serve 6 more tables', n, 'Load 6 more vans'), 'tables', 6, 40]];
const COUNTS = ['tables', 'parcels', 'sneakers', 'designer', 'payins', 'bills', 'online', 'sea', 'upstairs', 'favours', 'jumps', 'dash', 'painted', 'gold', 'looks', 'books', 'sold', 'trains', 'meals', 'groceries', 'dinners', 'caught', 'spotted', 'scored', 'golf', 'overland', 'police', 'logs', 'isle', 'fish', 'fishsold', 'matches'];
const whole = v => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

export class Goals {
  constructor(c, saved, hooks) {
    this.c = c; this.hooks = hooks; this.wait = 0; this.won = null; c.cheapest = () => Math.min(...c.bills.due().map(id => c.bills.cost(id, false)), 999999);
    c.count = Object.fromEntries(COUNTS.map(k => [k, whole(saved.count && saved.count[k])])); this.done = new Set((Array.isArray(saved.goals) ? saved.goals : []).filter(id => ALL.some(g => g.id === id)));
    this.more = { n: whole(saved.more && saved.more.n), from: whole(saved.more && saved.more.from), set: !!(saved.more && saved.more.set) };
    // A game from before there were goals: work out roughly what you've done, and tick it off quietly.
    if (!saved.count && c.state.rep > 0) {
      const s = c.state, n = c.count, j = s.jobs; n.tables = Math.min(3, s.rep); n.parcels = s.rep >= 60 ? 5 : s.rep >= 8 ? 1 : 0; n.sneakers = j.has('designer') ? 5 : 0; n.designer = s.rep >= 260 && j.has('designer') ? 5 : 0; n.payins = s.bank > 0 ? 1 : 0;
      for (const g of ALL) if (this.finished(g)) this.done.add(g.id);
    }
    if (saved.count || c.state.rep > 0) this.done.add('job');
    this.bar = $('goal'); this.panel = $('goals'); this.build(); this.choose(false);
    this.bar.addEventListener('click', () => { hooks.opened(); if (this.small) this.unfold(G.openFor + 2); else this.show(true); }); $('goalsdone').addEventListener('click', () => this.show(false)); this.panel.addEventListener('click', e => { if (e.target === this.panel) this.show(false); });
  }
  // The box shows itself for a moment when something new happens, then folds away to the left. Tap it to open it again.
  unfold(secs) { this.openFor = secs; this.fold(false); }
  fold(on) { if (this.small === on) return; this.small = on; this.bar.classList.toggle('small', on); document.body.classList.toggle('goalopen', !on); this.bar.setAttribute('aria-expanded', !on); }
  finished(g) { return g.done ? g.done(this.c) : g.have(this.c) >= g.need; }
  add(what, n = 1) { this.c.count[what] += n; }

  named(g) { return g.other && this.c.state.work === 'warehouse' ? g.other : g.title; }
  // Which goal is next?
  choose(say = true) {
    let g = ALL.find(q => !this.done.has(q.id));
    if (!g) { const m = this.more, [, key, step] = MORE[m.n % 4](0); if (!m.set) { m.from = this.c.count[key]; m.set = true; } const [made, , , pay] = MORE[m.n % 4](m.from + step); g = { ...made, pay, chapter: CHAPTERS.length, from: m.from }; }
    this.now = g = { ...g, title: this.named(g) }; this.unfold(G.openFor + 1); if (g.start && !this.finished(g)) g.start(this.c); this.bar.classList.remove('won'); this.drawn = ''; if (say) { this.bar.classList.remove('new'); void this.bar.offsetWidth; this.bar.classList.add('new'); }
  }
  rank() { const i = CHAPTERS.findIndex(ch => ch.goals.some(([g]) => !g.late && !this.done.has(g.id))), n = i < 0 ? CHAPTERS.length : i; return n ? CHAPTERS[n - 1].rank : 'New in town'; }
  chapter() { const ch = CHAPTERS[this.now.chapter]; return ch ? `Chapter ${this.now.chapter + 1}: ${ch.name}` : CHAPTERS[CHAPTERS.length - 1].rank; }

  // Where the arrow should point, if this goal has a place.
  at() { return this.won ? null : this.now.at(this.c); }

  update(dt) {
    if (!this.small && !this.won && (this.openFor -= dt) <= 0) this.fold(true);
    const g = this.now, c = this.c;
    if (this.won) { if ((this.wait -= dt) <= 0) { this.won = null; this.choose(); } return; }
    if (g.tick) g.tick(c); if (g.start && !c.bills.due().length && !this.finished(g)) g.start(c);
    if (this.finished(g)) {
      if (g.id !== 'more') c.state.when[g.id] ||= Math.round(c.state.played / 6) / 10;
      this.won = g; this.unfold(G.openFor); this.wait = G.showDone; c.state.money += g.pay; this.hooks.won(g.pay);
      if (g.id === 'more') { this.more.n++; this.more.set = false; } else this.done.add(g.id);
      this.bar.classList.add('won'); $('goaltext').textContent = 'Done! ' + g.title; $('goalcount').textContent = '+' + pounds(g.pay); $('goalfill').style.width = '100%';
      const ch = CHAPTERS[g.chapter]; if (ch && ch.goals.every(([q]) => this.done.has(q.id))) this.hooks.chapter(g.chapter, ch, CHAPTERS[g.chapter + 1]); this.hooks.changed(); this.flash(null); return;
    }
    const from = g.from || 0, have = Math.min(g.need, g.have(c)) - from, need = (g.needs ? g.needs(c) : g.need) - from, f = v => (g.icon === 'money' ? pounds(v) : v), side = c.side && c.side(), t = side ? side[1] : (g.words && g.words(c)) || (need > 1 ? `${f(have)} / ${f(need)}` : ''), say = side ? side[0] : g.title, key = say + t;
    if (key !== this.drawn) { this.drawn = key; $('goaltext').textContent = say; $('goalcount').textContent = t; $('goalpart').textContent = Math.floor(Math.max(0, Math.min(1, side ? side[2] : have / need)) * 100) + '%'; $('goalfill').style.width = (side ? side[2] : have / need) * 100 + '%'; }
    this.flash(g.flash ? g.flash(c) : null);
  }
  // The little arrow in the goal box: which way, and how far.
  point(p, aim) {
    const on = !!(aim && !this.won), e = $('goalway'); if (on !== this.pointing) { this.pointing = on; this.bar.classList.toggle('far', on); } if (!on) return;
    const dx = aim.x - p.x, dz = aim.z - p.z, d = Math.hypot(dx, dz), t = d < 2.5 ? 'Here' : `${Math.round(d)} m`; if (t !== this.farShown) { this.farShown = t; $('goalfar').textContent = t; }
    e.style.transform = `rotate(${(d < 2.5 ? 180 : Math.atan2(dx - dz, -(dx + dz) * 0.766) * 180 / Math.PI).toFixed(0)}deg)`;
  }
  flash(id) { if (id === this.lit) return; if (this.lit) $(this.lit).classList.remove('look'); if (id) $(id).classList.add('look'); this.lit = id; }

  // ---------- the list of every goal ----------
  build() {
    this.rows = []; const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
    CHAPTERS.forEach((ch, i) => { const box = el('section'), h = el('h2', `${i + 1}. ${ch.name}`), n = el('small'); h.append(n); box.append(h); const list = el('ul'); box.append(list); const rows = ch.goals.map(([g, pay]) => { const r = el('li'); r.append(el('i'), el('span', g.title), el('b', pounds(pay))); list.append(r); return [g.id, r]; }); $('goallist').append(box); this.rows.push({ box, n, rows, i }); });
  }
  show(on) {
    this.panel.hidden = !on; if (!on) return; $('goalrank').textContent = this.rank(); $('goalsum').textContent = this.now.chapter < CHAPTERS.length ? `${this.done.size} of ${ALL.length} goals done` : `All ${ALL.length} done! Now: ${this.now.title.toLowerCase()}`;
    for (const { box, n, rows, i } of this.rows) { const k = rows.filter(([id]) => this.done.has(id)).length; n.textContent = `${k}/${rows.length}`; box.className = k === rows.length ? 'all' : i > this.now.chapter ? 'later' : 'open'; for (const [id, r] of rows) { const g = ALL.find(q => q.id === id); if (g.other) r.children[1].textContent = this.named(g); } for (const [id, r] of rows) r.className = this.done.has(id) ? 'done' : id === this.now.id ? 'now' : ''; }
    const now = this.panel.querySelector('li.now'); this.panel.scrollTop = 0; if (now) { const a = now.getBoundingClientRect(), h = innerHeight; if (a.bottom > h - 90) this.panel.scrollTop = a.top - h / 2; }
  }
  save() { return { goals: [...this.done], count: this.c.count, more: this.more }; }
}
