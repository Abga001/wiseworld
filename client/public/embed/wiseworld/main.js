// Starts the game and runs it, frame by frame.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { Controls, Solids, Runner, FollowCamera } from './movement.js';
import { World } from './world.js';
import { makePerson, Dog } from './people.js';
import { ROOMS, HOME, HOME_FLOORS, BUILDINGS, STATIONS, inside, BLOCKS } from './places.js';
import { Inside, floorName, plate } from './inside.js';
import { Underground, buildEntrances } from './underground.js';
import { Races } from './race.js';
import { Ibay, Finds, known, THINGS } from './ibay.js';
import { Woods, Wolves, SAWMILL } from './woods.js';
import { Lake, DOCKS, MARINA, CHEST, FISH, WATER } from './lake.js';
import { Gym, GYM, DESK, STATIONS as STANDS } from './gym.js';
import { Match } from './match.js';
import { Warehouse, SEE_BOSS } from './warehouse.js';
import { Trouble } from './trouble.js';
import { Football, Golf, HOLES } from './green.js';
import { Food, FOOD, GROCERS, counterOf, fills } from './food.js';
import { Pets, Cat, DOGS, CATS, PETSHOP, COUNTER as PETDESK, byPets, loadPets } from './pets.js';
import { SEASONS, season, seasonOf, setSeason, Weather } from './seasons.js';
import { Books, BOOKS } from './books.js';
import { Daylight } from './daylight.js';
import { Exits } from './exits.js';
import { DressUp, MIRRORS, buildMirrors, checkLook } from './dressup.js';
import { Ramps, RAMPS, Dash, Paint, Favours, Helmets, HELMETS, clock as timeOf } from './fun.js';
import { Rides, KIT } from './vehicles.js';
import { RidesShop } from './ridesshop.js';
import { Carry, Cash, Extras, gapTo, clean } from './things.js';
import { Crowd } from './crowd.js';
import { Cafe, COFFEE, TILL_FRONT } from './cafe.js';
import { Store } from './stores.js';
import { Deliveries } from './deliveries.js';
import { Home, PAD_PLACES } from './home.js';
import { Bank, Bills, Device, needsBank } from './money.js';
import { Shop, DESKS } from './shops.js';
import { Goals } from './goals.js';
import { Title } from './title.js';
import { Pads } from './pads.js';
import { Screen, Labels, Names, TownMap, MiniMap, Sound, buzz } from './screen.js';
import { load, Saver } from './saving.js';

const $ = id => document.getElementById(id);

function start() {
  const canvas = $('game');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  const scene = new THREE.Scene(), solids = new Solids();
  const calmQuery = matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- everything about this player's game that gets saved ----------
  const saved = load() || {}, num = (v, or) => (Number.isFinite(v) ? v : or);
  const state = {
    money: Math.max(0, Math.floor(num(saved.money, 0))), bank: Math.max(0, Math.floor(num(saved.bank, 0))), bills: {}, billsIn: Math.max(1, Math.min(S.bills.every, num(saved.billsIn, S.bills.first))), rep: Math.max(0, Math.floor(num(saved.rep, 0))),
    jobs: new Set((Array.isArray(saved.jobs) ? saved.jobs : []).filter(id => id === 'sneakers' || id === 'designer')),
    bought: new Set((Array.isArray(saved.bought) ? saved.bought : []).filter(id => id in S.pads.prices)), paid: {}, names: { ...S.names.first },
    starsSpent: 0, paint: {}, helmets: new Set((Array.isArray(saved.helmets) ? saved.helmets : []).filter(i => Number.isInteger(i) && i >= 0 && i < HELMETS.length)), favN: {}, best: {}, gold: !!saved.gold,
    clock: num(saved.clock, S.day.startsAt) % 24, look: checkLook(saved.look), owned: new Set((Array.isArray(saved.owned) ? saved.owned : []).filter(v => typeof v === 'string').slice(0, 200)), exits: new Set((Array.isArray(saved.exits) ? saved.exits : []).filter(v => ['works', 'bridge', 'police'].includes(v))), played: Math.max(0, num(saved.played, 0)), when: {},
  };
  const list = v => (Array.isArray(v) ? v : []), lot = q => q && known(q.k);
  state.stuff = list(saved.stuff).filter(q => lot(q) && q.w > 0).slice(0, 40).map(q => ({ k: q.k, w: Math.min(999, Math.round(q.w)) })); state.selling = list(saved.selling).filter(q => lot(q) && q.price > 0 && Number.isFinite(q.left)).slice(0, S.ibay.most).map(q => ({ k: q.k, price: Math.min(999, Math.round(q.price)), left: q.left }));
  state.lobster = !!saved.lobster; state.arrow = saved.arrow !== false; state.fed = Math.max(0, Math.min(S.food.longest, num(saved.fed, 0))); state.cupboard = list(saved.cupboard).filter(n => fills(n) > 0).slice(0, S.food.cupboard);
  // What the gym, the woods and the lake remember. If you bought strong arms before there was a gym, you keep them, and you're a member.
  const strong = state.bought.has('carry8') ? 15 : state.bought.has('carry5') ? 3 : 0; state.lifts = Math.max(strong, Math.floor(num(saved.lifts, 0))); state.runs = Math.max(0, Math.floor(num(saved.runs, 0))); state.member = !!saved.member || strong > 0; state.days = Math.max(0, Math.floor(num(saved.days, 0)));
  const wd = saved.wood || {}; state.wood = { day: Math.floor(num(wd.day, -1)), n: Math.max(0, Math.floor(num(wd.n, 0))) }; state.fish = list(saved.fish).filter(f => f && FISH.some(q => q[0] === f.k) && f.w > 0).slice(0, S.lake.bucket).map(f => ({ k: f.k, w: Math.min(200, Math.round(f.w)) })); state.kinds = new Set(list(saved.kinds).filter(k => FISH.some(q => q[0] === k))); state.chest = Math.floor(num(saved.chest, -1)); state.warned = -1; state.season = [0, 1, 2, 3].includes(saved.season) ? saved.season : -1;
  for (const id of ['carry5', 'carry8']) if (!state.bought.has(id) && saved.paid && saved.paid[id] > 0) state.money += Math.min(250, Math.floor(saved.paid[id]));
  state.oldies = new Set(list(saved.oldies).filter(known)); state.read = new Set(list(saved.read).filter(id => BOOKS.some(b => b[0] === id))); state.races = {}; state.work = ['cafe', 'warehouse'].includes(saved.work) ? saved.work : saved.cafe ? 'cafe' : ''; state.aim = saved.aim === 'warehouse' ? 'warehouse' : saved.aim === 'cafe' ? 'cafe' : ''; state.stolen = Math.max(0, Math.floor(num(saved.stolen, 0))); const fresh = !state.work && !state.rep; if (!state.work && state.rep) state.work = 'cafe'; state.pets = loadPets(saved.pets, fresh); for (const id of ['zip', 'blaze', 'spoke']) state.races[id] = Math.max(0, Math.floor(num((saved.races || {})[id], 0)));
  for (const [id, v] of Object.entries(saved.when || {})) if (Number.isFinite(v)) state.when[id] = v;
  if (!(state.clock >= 0)) state.clock = S.day.startsAt;
  state.starsSpent = Object.keys(S.home.stars).reduce((n, id) => n + (state.bought.has(id) ? S.home.stars[id] : 0), 0); S.player.runSpeed0 = S.player.runSpeed;
  for (const id of ['bike', 'scooter', 'car']) { if (/^#[0-9a-f]{6}$/i.test((saved.paint || {})[id])) state.paint[id] = saved.paint[id]; const q = (saved.best || {})[id]; if (q && q.t > 0 && q.m >= 0 && q.m <= 2) state.best[id] = { t: q.t, m: q.m }; }
  { const q = (saved.best || {}).golf; if (q && q.t > 0) state.best.golf = { t: Math.floor(q.t), m: 0 }; }
  for (const id of ['gus', 'tess', 'joss', 'bea']) state.favN[id] = Math.max(0, Math.floor(num((saved.favN || {})[id], 0)));
  for (const id of ['electric', 'water', 'internet']) state.bills[id] = !!(saved.bills && saved.bills[id]);
  for (const [id, v] of Object.entries(saved.paid || {})) if (id in S.pads.prices && !id.startsWith('carry') && v > 0) state.paid[id] = Math.min(Math.floor(v), S.pads.prices[id] - 1);
  for (const [id, v] of Object.entries(saved.names || {})) if (id in state.names && typeof v === 'string' && v.trim()) state.names[id] = v.trim().slice(0, S.names.longest);

  const world = new World(scene, solids);
  const runner = new Runner(solids), camera = new FollowCamera(renderer, canvas);
  let player = null;
  const dog = new Dog(solids, 0, 0), cat = new Cat(solids, 0, 0, CATS.ginger); scene.add(dog.root, cat.root);

  const screen = new Screen(), sound = new Sound($('sound')), extras = new Extras(scene), labels = new Labels($('labels'));
  const controls = new Controls($('touch'), $('ring'), $('knob'));
  const carry = new Carry(scene, { picked: n => { sound.pick(n); buzz(8); }, landed: inArms => { if (inArms) player.boing(1.1); } });
  const cheer = () => { sound.cheer(); buzz(25); }, dropped = k => { sound.drop(k); buzz(8); };
  const cash = new Cash(scene, state, { cash: (worth, kind) => { screen.addMoney(worth); sound.cash(kind); buzz(5); saver.soon(); } });
  const crowd = new Crowd(scene, solids, camera);

  // ---------- indoors ----------
  let tube = null; const indoors = new Inside(scene, solids, crowd, camera, runner, dog, {
    opened: () => controls.letGo(), leaving: () => { controls.letGo(); saver.soon(); }, passing: () => sound.blip(), about: f => (f === home.floor ? ': your flat' : f > home.floor ? ': to let' : ''),
    left: a => { if (a && a.b !== HOME) { deliveries.left(); for (const q of cash.items) if (q.key && q.z < -100 && q.state !== 'gone') { state.money += q.worth; screen.addMoney(q.worth); q.state = 'gone'; q.key = null; q.gone = true; } cash.items = cash.items.filter(q => !q.gone); } },
    arrived: a => { if (a) { if (a.b !== HOME) deliveries.arrived(); sound.ding(); $('floor').textContent = `${a.b === HOME ? (a.floor === home.floor ? 'Your floor' : a.b.name) : a.b.name}\n${a.b.kind === 'station' ? 'Underground' : floorName(a.floor)}`; if (tube) tube.arrive(); } $('floor').hidden = !a; },
  });

  // ---------- reputation and jobs ----------
  const JOBS = [['sneakers', 'Sneaker store'], ['designer', 'Designer store']];
  const nextGoal = () => { const j = JOBS.find(([id]) => !state.jobs.has(id)); return j && { id: j[0], name: j[1], need: S[j[0]].repNeeded }; };
  const sale = stars => {
    const g = nextGoal(), before = state.rep; state.rep += stars; saver.soon();
    if (g && before < g.need && state.rep >= g.need) { screen.tell(`The ${g.name.toLowerCase()} wants you!`, 'Pop in and see the boss.', 7); cheer(); }
  };
  const hooks = {
    dropped, sale, handed: n => sound.hand(n), picked: () => {}, brewed: far => sound.brew(far), washed: () => sound.wash(), till: () => sound.till(), ordered: far => { if (far < 9) sound.till(0.4); },
    hired: id => { const name = JOBS.find(j => j[0] === id)[1]; screen.tell('You got the job!', `${name}: £${S[id].commission} for every sale.`, 7); cheer(); player.boing(1.6); player.hello(2); saver.now(); },
  };
  let goals = null; const counting = what => ({ ...hooks, sale: n => { goals.add(what); sale(n); } });     // sales also count towards your goals
  const cafe = new Cafe(scene, solids, carry, cash, crowd, camera, { ...counting('tables'), works: () => state.work === 'cafe' }), ware = new Warehouse(scene, solids, carry, cash, crowd, counting('tables'));
  const stores = JOBS.map(([id]) => new Store(id, scene, solids, carry, cash, crowd, state, counting(id)));
  const deliveries = new Deliveries(carry, cash, crowd, { ...counting('parcels'), upstairs: () => goals.add('upstairs'), riding: () => ['bike', 'scooter', 'car'].some(id => state.bought.has(id)) }, indoors), home = new Home(scene, solids);
  const shops = Object.fromEntries(['bank', 'library', 'tech', 'sports'].map(id => [id, new Shop(id, scene, solids, crowd)])); for (const id of Object.keys(FOOD)) shops[id] = new Shop(id, scene, solids, crowd, FOOD[id]); shops.gym = new Shop('gym', scene, solids, crowd, GYM); shops.pets = new Shop('pets', scene, solids, crowd, PETSHOP);
  const shop = new RidesShop(scene, solids, crowd), runSpeed = S.player.runSpeed;
  const rides = new Rides(scene, solids, runner, state, {
    on: id => { sound.ride(id, true); buzz(15); carry.load = KIT[id].load; $('hopoff').hidden = false; $('hopoff').lastChild.textContent = 'Hop off'; $('bell').hidden = false; $('bell').setAttribute('aria-label', id === 'bike' ? 'Ring the bell' : 'Beep the horn'); },
    off: id => { sound.ride(id, false); carry.load = null; $('hopoff').hidden = $('bell').hidden = true; dog.pos.set(runner.pos.x - Math.sin(runner.yaw) * 0.8, 0, runner.pos.z - Math.cos(runner.yaw) * 0.8); solids.push(dog.pos, 0.18); dog.trail.length = 0; saver.soon(); },
  });
  // Your character, in whichever sneakers you own. Better ones make you faster on foot.
  function dress(look = state.look) {
    const pair = ['kicks1', 'kicks2', 'kicks3'].filter(id => state.bought.has(id)).length, steps = player && player.onStep; if (player) { scene.remove(player.root); player.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.skeleton) o.skeleton.dispose(); }); }
    player = makePerson({ ...look, ...(state.gold && state.helmets.size >= HELMETS.length ? { helmet: '#ffc62e', stripe: '#fff3c4', pattern: 'stripe' } : {}), boots: S.player.sneakerColours[pair], bag: state.bought.has('rucksack') ? '#2f6fc9' : null, laptop: state.bought.has('laptop') }); scene.add(player.root); if (steps) player.onStep = steps; S.player.runSpeed = runSpeed * S.player.sneakers[pair] * (state.fed > 0 ? S.food.faster : 1);
  }
  dress();
  let ibay = null; const own = (id, atOnce) => {                  // what each thing you buy does
    if (id.startsWith('carry')) { /* strong arms come from the gym now */ } else if (id.startsWith('kicks')) { dress(); if (ibay && !atOnce) ibay.old(); }
    else if (id === 'rucksack') { dress(); if (!atOnce) { shops.sports.sold(id); screen.tell('You\'ve got a rucksack!', 'Now you can carry a laptop.', 6); } }
    else if (id === 'laptop') { dress(); $('laptopbtn').hidden = false; if (!atOnce) { shops.tech.sold(id); screen.tell('You\'ve got a laptop!', 'Tap its button any time. Bills are cheaper online.', 7); } }
    else if (S.home.stars[id]) { const f = +id.slice(-1); if (f > home.floor) { home.settle(f); if (pads) pads.shift(); indoors.labelFlats(f); } if (!atOnce) { state.starsSpent += S.home.stars[id]; screen.tell(f === 3 ? 'Welcome to the penthouse!' : 'You\'ve moved up!', f === 3 ? 'The whole roof terrace is yours.' : 'All your things are here already.', 7); } }
    else if (KIT[id]) { rides.own(id, atOnce && saved.rides && saved.rides[id]); if (!atOnce) { shop.sold(id); screen.tell(`Your ${KIT[id].name.toLowerCase()} is outside!`, 'Stand beside it to hop on.', 6); } }
    else { home.buy(id, atOnce); if (!atOnce && id === 'pc') { shops.tech.sold(id); screen.tell('Your PC is in your flat!', 'Stand by it to use it.', 6); } if (!atOnce && id === 'football') shops.sports.sold(id); }
  };
  const attempt = fn => { try { fn(); } catch { /* that part of the save is damaged: carry on without it */ } };
  let pads = null; indoors.labelFlats(0);
  carry.limit = S.carry.limits[0] + S.gym.levels.filter(n => state.lifts >= n).length; for (const id of state.bought) own(id, true);
  if (saved.cafe) attempt(() => cafe.restore(saved.cafe)); else cafe.restore({ counter: 5, trays: [3, 2] });
  attempt(() => cash.putBack(saved.lying));
  pads = new Pads(scene, state, PAD_PLACES, {
    refused: (id, why) => { const n = PAD_PLACES[id].name; if (why === 'stars') screen.tell('Not enough stars yet', `The ${n.toLowerCase()} costs ${pads.stars(id)} stars and £${pads.price(id).toLocaleString('en-GB')}. You have ${state.rep - state.starsSpent} to spend.`, 6); else if (why === 'locked') screen.tell('You need a rucksack first', 'The sports store next door sells them.', 5); else if (why === 'bank') screen.tell('This one comes out of the bank', `Anything over £${S.bank.cardOver} does. Pay your cash in at a blue mat.`, 6); void n; },
    paid: k => sound.pay(k), changed: () => saver.soon(),
    bought: id => { own(id, false); cheer(); player.boing(1.6); saver.now(); },
  });
  screen.begin(state.money, state.bank);

  // Could you walk there from the café?
  const reachable = q => { const r = solids.route(S.player.startX, S.player.startZ, q.x, q.z, 0.28), e = r[r.length - 1]; return !!e && Math.hypot(e.x - q.x, e.z - q.z) < 0.7; };
  // Back to where the player was, if that spot is still free.
  const q = saved.place;
  const A = solids.area, onMap = q && Number.isFinite(q.x) && Number.isFinite(q.z) && q.x > A.x0 && q.x < A.x1 && q.z > A.z0 && q.z < A.z1;
  if (onMap && solids.free(q.x, q.z, S.player.bodyRadius - 0.02) && reachable(q)) { runner.pos.set(q.x, 0, q.z); runner.yaw = num(q.yaw, 0.8); }
  if (saved.riding in KIT && state.bought.has(saved.riding) && !Object.values(ROOMS).some(r => inside(runner.pos, r))) { const r = rides.list[saved.riding]; if (r && Math.hypot(r.x - runner.pos.x, r.z - runner.pos.z) < 3) rides.hopOn(saved.riding); }
  // Until you have a job, you start at home, in your flat.
  if (fresh) { const st = HOME_FLOORS[0]; indoors.at = { b: HOME, floor: 0, st }; runner.pos.set(st.R + 4.4, 0, st.N + 4.6); runner.yaw = 0.8; $('floor').textContent = 'Your floor\nGround floor'; $('floor').hidden = false; }
  camera.focus.set(runner.pos.x, 0.6, runner.pos.z); dog.pos.set(runner.pos.x + 0.9, 0, runner.pos.z + 0.3); solids.push(dog.pos, 0.18);
  attempt(() => deliveries.restore(saved.parcels, runner.pos));
  if (saved.refund > 0) screen.tell('You have a new job!', `You work at the café now, so £${saved.refund.toLocaleString('en-GB')} spent on it is back in your pocket.`, 10);

  // Money on the floor, plus what people who have already been served still owe you.
  const earned = () => { const o = cash.lying(); for (const part of [cafe.owed(), ...stores.map(s => s.owed())]) for (const [k, q] of Object.entries(part)) { if (o[k]) o[k].sum += q.sum; else o[k] = { ...q }; } return o; };
  let lake = null; const saver = new Saver(() => ({
    money: state.money, bank: state.bank, bills: state.bills, billsIn: Math.round(state.billsIn), ...goals.save(), rep: state.rep, jobs: [...state.jobs], bought: [...state.bought], paid: state.paid, names: state.names, cafe: cafe.save(), parcels: deliveries.save(), lying: earned(), rides: rides.save(), riding: rides.on, paint: state.paint, helmets: [...state.helmets], gold: state.gold, clock: +state.clock.toFixed(3), look: state.look, owned: [...state.owned], lifts: state.lifts, runs: state.runs, member: state.member, days: state.days, wood: state.wood, fish: state.fish, kinds: [...state.kinds], chest: state.chest, pets: state.pets, season: state.season, work: state.work, aim: state.aim, stolen: state.stolen, lobster: state.lobster, arrow: state.arrow, fed: Math.round(state.fed), cupboard: state.cupboard, stuff: state.stuff, selling: state.selling.map(q => ({ ...q, left: Math.round(q.left) })), oldies: [...state.oldies], read: [...state.read], races: state.races, exits: [...state.exits], played: Math.round(state.played), when: state.when, favN: state.favN, favour: favours.save(), best: state.best,
    place: lake && lake.on ? { x: lake.seat.land[0], z: 21, yaw: 0 } : !Number.isFinite(runner.pos.x + runner.pos.z + runner.yaw) ? null : { x: +(indoors.at ? indoors.town().x : runner.pos.x).toFixed(2), z: +(indoors.at ? indoors.town().z + (indoors.at.b.faces === 's' ? 0.5 : 0) : runner.pos.z).toFixed(2), yaw: +runner.yaw.toFixed(2) },
  }));
  new Names(state, { changed: () => saver.soon(), opened: () => { controls.letGo(); sound.wake(); }, again: () => { saver.forget(); location.reload(); } });
  let guide = null;                            // somewhere picked on the map
  const map = new TownMap({ opened: () => { controls.letGo(); sound.wake(); }, go: s => { guide = s; }, rides: () => Object.keys(rides.list).filter(id => id !== rides.on), call: id => { if (rides.call(id)) { sound.ride(id, true); saver.soon(); } } });
  rides.outdoors = () => indoors.outdoors();
  const mini = new MiniMap(map, $('mini'));
  const bank = new Bank(scene, state, cash, { pouring: () => sound.pay(0.5 + Math.random() * 0.3), paidIn: n => { goals.add('payins'); screen.tell(`£${n.toLocaleString('en-GB')} paid in`, `You have £${state.bank.toLocaleString('en-GB')} in the bank.`, 3.5); sound.till(); buzz(20); player.boing(1); saver.now(); } });
  const bills = new Bills(state, {
    arrived: () => { screen.tell('New bills on your phone', 'Electric, water and internet. No rush!', 6); sound.till(0.5); saver.soon(); },
    paid: (n, online) => { goals.add('bills', n); if (online) goals.add('online', n); sound.till(); buzz(15); sale(n * S.bills.stars); saver.now(); },
  });
  const device = new Device(state, bills, { ibay: () => ibay.fill(), opened: () => { controls.letGo(); sound.wake(); }, findCash: () => { const q = bank.nearest(indoors.town(runner.pos)); guide = { x: q.x, z: q.z, name: 'pay your money in', near: 1 }; } });
  ibay = new Ibay(state, { listed: () => { sound.pick(3); saver.now(); }, sold: (q, name, who) => { state.bank += q.price; goals.add('sold'); sale(S.ibay.stars); sound.till(); buzz(20); screen.tell(`Sold for £${q.price}!`, `${who} bought: ${name}. The money is in your bank.`, 5); if (!device.panel.hidden) device.fill(); saver.now(); } });
  const finds = new Finds(scene, state, camera, { full: () => screen.tell('Your pockets are full', `Sell something on ${S.ibay.name}, on your phone.${state.bought.has('rucksack') ? '' : ' A rucksack holds more.'}`, 5), found: o => { sound.pick(4); buzz(12); player.boing(1.1); screen.tell(`Found: ${THINGS[o.k].name.toLowerCase()}!`, state.stuff.length < 3 ? `Worth about £${o.w}. Sell it on ${S.ibay.name}, on your phone.` : `Worth about £${o.w}.`, 3.5); saver.soon(); } });
  const spend = f => { const c = Math.min(f, state.money); state.money -= c; state.bank -= f - c; sound.till(); saver.soon(); };
  buildEntrances(scene, solids, plate);
  tube = new Underground(scene, solids, crowd, indoors, renderer, plate, {
    opened: () => { controls.letGo(); sound.wake(); }, afford: f => state.money + state.bank >= f, pay: f => { if (state.money + state.bank < f) return false; spend(f); return true; }, coming: () => { runner.vel.set(0, 0, 0); runner.path = null; sound.whoosh(); }, doors: () => sound.ding(), leaving: to => { sound.whoosh(); screen.tell(to.name, 'Mind the gap!', 2); },
    card: () => state.lobster, goalsLeft: () => Math.max(0, S.underground.cardAfter - goals.done.size), give: () => { state.lobster = true; cheer(); player.boing(1.5); player.hello(2); screen.tell('You\'ve got a Lobster card!', 'Now you can ride the underground.', 5); saver.now(); },
    there: to => { goals.add('trains'); if (to.open) goals.add('overland'); player.boing(1); saver.now(); },
  });
  const books = new Books(state, { opened: () => { controls.letGo(); sound.wake(); runner.vel.set(0, 0, 0); runner.path = null; }, page: () => sound.pick(1), finished: (first, name) => { goals.add('books'); if (first) { sale(S.books.stars); cheer(); player.boing(1.2); screen.tell(`+${S.books.stars} stars`, `You finished "${name}".`, 3.5); crowd.speak(shops.library.staff, 'Good one, isn\'t it?', 3); } saver.now(); } });
  // How fast you go on foot: your sneakers, whether you've eaten, and whether you're out of puff.
  let puff = 1, puffed = false; const setFed = () => { const pair = ['kicks1', 'kicks2', 'kicks3'].filter(id => state.bought.has(id)).length; S.player.runSpeed = runSpeed * S.player.sneakers[pair] * (state.fed > 0 ? S.food.faster : 1) * (puffed ? S.stamina.puffed : 1); carry.extra = state.fed > 0 ? S.food.arms : 0; };
  const food = new Food(state, {
    opened: () => { controls.letGo(); sound.wake(); runner.vel.set(0, 0, 0); runner.path = null; }, pay: f => { if (state.money + state.bank < f) return false; spend(f); return true; }, fed: setFed, puff: () => { puff = 1; if (puffed) { puffed = false; setFed(); } },
    ate: (name, id) => { goals.add('meals'); player.boing(1.3); sound.cheer(); crowd.speak(shops[id].staff, 'Enjoy!', 3); screen.tell(`${name}. Yum!`, 'You\'re full of beans: faster, and you can carry one more.', 4); saver.now(); },
    got: (name, id) => { goals.add('groceries'); sound.pick(3); if (Math.random() < 0.4) crowd.speak(shops[id].staff, 'Good choice!', 2); saver.soon(); }, cooked: used => { goals.add('dinners'); sale(S.food.cookStars); cheer(); player.boing(1.5); screen.tell('Dinner is served!', used.join(', ') + '.', 5); saver.now(); },
  }); setFed();
  const byKitchen = p => indoors.is(HOME, home.floor) && state.bought.has('kitchen') && gapTo(p, PAD_PLACES.kitchen.ix, PAD_PLACES.kitchen.iz, 1.25, 0.42) < 0.9;
  const arrowBtn = $('arrowbtn'), arrowSay = () => { arrowBtn.textContent = state.arrow ? 'Arrow: on' : 'Arrow: off'; arrowBtn.setAttribute('aria-pressed', state.arrow); extras.off = !state.arrow; }; arrowBtn.addEventListener('click', () => { state.arrow = !state.arrow; arrowSay(); saver.now(); }); arrowSay();
  const SHELVES = [[-30.6, 35.2, 1.55, 0.25], [-30.6, 38.2, 1.55, 0.25], [-38.2, 33, 0.3, 1.8]], byBooks = p => SHELVES.some(q => gapTo(p, ...q) < 0.8);
  const mat = () => { const q = bank.nearest(indoors.town(runner.pos)); return { x: q.x, y: 0.5, z: q.z, words: 'Stand on a blue mat to pay in', far: true }; };
  // ---------- day and night, closed roads, dressing up ----------
  const light = new Daylight(scene, world, state, indoors.sky);
  // ---------- the seasons ----------
  const gardens = (() => { const out = [], put = (x, z) => { if (out.every(q => Math.hypot(q[0] - x, q[1] - z) > 13) && world.treeList.every(t => Math.hypot(t.x - x, t.z - z) > 2) && BUILDINGS.every(b => Math.abs(x - (b.faces === 'e' ? b.x - b.d / 2 : b.x)) > (b.faces === 'e' ? b.d : b.w) / 2 + 1.2 || Math.abs(z - (b.faces === 'e' ? b.z : b.z - b.d / 2)) > (b.faces === 'e' ? b.w : b.d) / 2 + 1.2) && Object.values(ROOMS).every(r => x < r.x0 - 1 || x > r.x1 + 1 || z < r.z0 - 1 || z > r.z1 + 1)) out.push([x, z]); }; for (const b of BLOCKS) if (b[0] > -125 && b[2] < 165 && b[3] < 45 && b[1] > -64 && b[2] - b[0] > 3.2 && b[3] - b[1] > 3.2) for (let x = b[0] + 1.6; x <= b[2] - 1.6; x += 3.1) { put(x, b[3] - 1.7); put(x, b[1] + 1.7); } return out.slice(0, 46); })();
  const weather = new Weather(scene, world, clean, gardens, WATER); setSeason(seasonOf(state));
  const seasonBtn = $('seasonbtn'), seasonSay = () => { seasonBtn.textContent = state.season < 0 ? `Season: automatic (${season.name.toLowerCase()})` : `Season: always ${season.name.toLowerCase()}`; }; seasonBtn.addEventListener('click', () => { state.season = state.season >= 3 ? -1 : state.season + 1; setSeason(seasonOf(state)); seasonSay(); saver.now(); }); $('namesbtn').addEventListener('click', seasonSay); seasonSay();
  const exits = new Exits(scene, crowd, state, { seen: e => { screen.tell(e.title, e.why, 5); sound.till(0.5); saver.soon(); } });
  buildMirrors(scene, solids);
  let told = null; const dressup = new DressUp(state, {
    wear: look => { dress(look); player.boing(0.9); sound.hand(3); },
    done: (first, bought) => {
      camera.zoom = runner.ride ? runner.ride.zoomOut : 1; camera.lens(); camera.focus.set(runner.pos.x, 0.6, runner.pos.z); camera.place(); player.lastYaw = runner.yaw;
      if (bought) { goals.add('looks'); sound.till(); cheer(); const s = stores.find(q => inside(runner.pos, q.room)); if (s) { crowd.speak(s.boss, s.id === 'designer' ? 'Darling, it\'s YOU.' : 'Fresh! Love it.', 3.5); crowd.wave(s.boss, 2); } } if (first && told) { told(); told = null; } saver.now();
    },
  });
  // Your bed: sleep until morning, or have a nap until evening.
  let nap = null; const byBed = p => { const s = indoors.at && indoors.is(HOME, home.floor) && indoors.at.st; return s && Math.hypot(p.x - s.R - 1.6, p.z - s.N - 2) < 2; };
  // For testers: a few lines they can copy and send. Nothing is ever sent by the game itself.
  $('report').addEventListener('click', async () => {
    const o = $('reporttext'), ua = navigator.userAgent, kind = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iPhone or iPad' : 'Computer', w = Object.entries(state.when).map(([id, m]) => `${id} ${m}`).join(', ');
    o.value = `WiseWorld test report, version ${S.version}\n${kind}, screen ${innerWidth} x ${innerHeight}, ${fps.toFixed(0)} frames a second\nPlayed ${(state.played / 60).toFixed(0)} minutes, time in town ${light.words()}\n£${state.money} cash, £${state.bank} in the bank, ${state.rep} stars\nGoals done: ${goals.done.size}. Now on: ${goals.now.title}\nMinutes at each goal: ${w || 'none yet'}\nWhat I liked:\nWhat was confusing:\nAnything broken:`;
    o.hidden = false; let ok = false; try { await navigator.clipboard.writeText(o.value); ok = true; } catch { try { o.focus(); o.select(); ok = document.execCommand('copy'); } catch { /* they can still copy it by hand */ } } $('report').textContent = ok ? 'Copied! Paste it in a message' : 'Press and hold the text to copy'; setTimeout(() => { $('report').textContent = 'Copy test report'; }, 4000);
  });
  // ---------- extras round town ----------
  const favours = new Favours(crowd, indoors, state, {
    taken: () => saver.soon(), got: f => { screen.tell(`Got the ${f.item}!`, 'Now take it back.', 3.5); sound.pick(4); player.boing(1.1); saver.soon(); },
    done: (id, f) => { state.money += S.favours.pays; screen.addMoney(S.favours.pays); goals.add('favours'); sale(S.favours.stars); cheer(); player.boing(1.4); screen.tell('Favour done!', `${state.names[id]} says thank you. +£${S.favours.pays}`, 4); saver.now(); void f; },
  });
  const ramps = new Ramps(scene, world, { jumped: () => { sound.whoosh(); }, landed: t => { sound.thump(Math.min(1, t)); buzz(20); player.boing(1.6); extras.puff(runner.pos.x + 0.5, runner.pos.z); extras.puff(runner.pos.x - 0.5, runner.pos.z); if (t > 0.25) { goals.add('jumps'); saver.soon(); } } });
  const dash = new Dash(scene, solids, runner, rides, state.best, {
    go: () => { screen.tell('Go!', 'Ride through every ring.', 2.5); sound.cheer(); buzz(30); guide = null; }, ring: i => { sound.hand(i); buzz(12); player.boing(0.8); }, gaveUp: () => screen.tell('Dash stopped', 'Have another go whenever you like.', 4),
    done: r => { state.money += r.pay; screen.addMoney(r.pay); goals.add('dash'); if (r.medal[0] === 'gold') goals.add('gold'); sale(S.dash.stars); cheer(); player.boing(1.8); player.hello(2); screen.tell(`${r.medal[1]} medal! ${timeOf(r.t)}`, r.next ? `Beat ${timeOf(r.next)} for the next medal. +£${r.pay}` : r.record ? `Your best time! +£${r.pay}` : `Brilliant riding! +£${r.pay}`, 7); saver.now(); },
  });
  const race = new Races(scene, solids, crowd, runner, rides, state, dash, {
    ready: w => { guide = null; screen.tell(w.D.intro || (w.D.foot ? 'Once round the square!' : 'One big lap of the town!'), 'Through every ring, and back first.', 2.8); }, count: n => { if (n) { sound.blip(); sound.hand(0); } else { screen.tell('Go!', 'Follow the arrow.', 1.6); sound.cheer(); buzz(30); } }, ring: i => { sound.hand(i); buzz(12); player.boing(0.8); }, stopped: w => screen.tell('Race stopped', `${state.names[w.id]} is ready whenever you are.`, 4),
    done: (w, won, pay) => { state.money += pay; screen.addMoney(pay); const n = state.names[w.id]; if (won) { sale(S.races.stars); cheer(); player.boing(1.8); player.hello(2); screen.tell(`You beat ${n}!`, state.races[w.id] < S.races.pace.length ? `+£${pay}. ${n} will be quicker next time.` : `+£${pay}. What a champion!`, 6); } else { sound.till(0.5); screen.tell('So close!', `${n} got there first. +£${pay} for a great race.`, 5); } saver.now(); },
  });
  const paint = new Paint(scene, solids, rides, state, { painted: (id, name) => { goals.add('painted'); sound.wash(); sound.till(); buzz(15); shop.crowd.speak(shop.red, `${name}! Looking sharp.`, 3); saver.now(); }, helmet: () => { dress(); saver.now(); } });
  const helmets = new Helmets(scene, state, indoors, { found: (n, all) => { state.money += S.helmets.pays; screen.addMoney(S.helmets.pays); cheer(); player.boing(1.6); if (n === all) { state.gold = true; state.money += S.helmets.all; screen.addMoney(S.helmets.all); dress(); screen.tell('You found them all!', `Here's £${S.helmets.all}, and a golden helmet of your own.`, 9); } else screen.tell(`Golden helmet! ${n} of ${all}`, `+£${S.helmets.pays}. Keep looking...`, 4); saver.now(); } });
  const nearestFavour = () => { const a = Object.entries(favours.rest).filter(([, t]) => t <= 0).map(([id]) => favours.homeOf(id)).sort((x, y) => Math.abs(x.in.floor - (indoors.at ? indoors.at.floor : 0)) - Math.abs(y.in.floor - (indoors.at ? indoors.at.floor : 0)))[0]; return a ? { ...a, y: 1.8, words: 'See if a neighbour needs help', far: true } : null; };
  const nearestRamp = () => [...RAMPS].sort((a, b) => Math.hypot(a[0] - runner.pos.x, a[1] - runner.pos.z) - Math.hypot(b[0] - runner.pos.x, b[1] - runner.pos.z))[0];
  const side = () => (race.on ? [`Race with ${state.names[race.on.w.id]}`, race.words(), race.on.i / race.on.w.D.rings.length] : dash.on ? ['Delivery dash', dash.words(), dash.on.i / 12] : favours.now ? [favours.words(state.names[favours.now.id]), '', favours.now.f.fetch && favours.now.got ? 0.6 : 0.2] : null);
  const ring = () => { if (!rides.on) return; if (rides.on === 'bike') sound.bell(); else sound.horn(rides.on === 'car'); buzz(10); for (const q of crowd.people) if (q.body && Math.hypot(q.x - runner.pos.x, q.z - runner.pos.z) < 7) { q.body.hello(1.4); q.body.boing(1); } };
  $('bell').addEventListener('click', () => { sound.wake(); ring(); }); addEventListener('keydown', e => { if (e.code === 'KeyB' && !e.repeat && !(e.target instanceof HTMLInputElement)) ring(); });
  // ---------- your first job ----------
  const jobs = $('jobs'), JOB = { cafe: ['the coffee shop', TILL_FRONT, 'poppy'], warehouse: ['the warehouse', SEE_BOSS, 'bram'] };
  const hire = id => {
    const first = !state.work; state.work = id; state.aim = id; if (id === 'cafe' && first) cafe.firstCustomer(); cheer(); player.boing(1.5); player.hello(2); const q = id === 'cafe' ? cafe.poppy : ware.boss; crowd.speak(q, id === 'cafe' ? 'Lovely! Grab a coffee from the counter.' : 'Welcome aboard! Just match the colours.', 4); crowd.wave(q, 2);
    screen.tell(id === 'cafe' ? 'You work at the coffee shop!' : 'You work at the warehouse!', id === 'cafe' ? 'Your perk: free coffee from the red pot.' : 'Your perk: 15% off rides, sports, electronics and Little.', 6); for (const f of pads.faces) f.fill = -1; goals.now.title = goals.named(goals.now); goals.drawn = ''; saver.now();
  };
  const askJobs = () => { controls.letGo(); jobs.hidden = false; };
  for (const [b, id] of [['jobcafe', 'cafe'], ['jobware', 'warehouse']]) $(b).addEventListener('click', () => { jobs.hidden = true; state.aim = id; sound.wake(); sound.pick(3); screen.tell(`Off to ${JOB[id][0]}!`, 'Go out of the front door and follow the arrow.', 6); goals.unfold(6); saver.now(); });
  const jobSpot = () => { if (!state.aim) return { words: 'Pick a job from the paper' }; const q = JOB[state.aim][1]; return { x: q.x, y: 1.8, z: q.z, words: `Go and see the boss at ${JOB[state.aim][0]}`, far: true }; };
  const byBoss = p => Object.keys(JOB).find(id => state.work !== id && inside(p, ROOMS[id]) && Math.hypot(p.x - JOB[id][1].x, p.z - JOB[id][1].z) < (state.work ? 1.1 : 2.2) && !carry.arms.length);
  // The staff coffee pot
  const coffee = () => { const free = state.work === 'cafe'; if (!free && state.money + state.bank < S.coffee.price) return; if (!free) spend(S.coffee.price); food.eat(S.coffee.fills); player.boing(1.2); sound.brew(0); screen.tell(free ? 'Free coffee!' : 'Mmm, coffee', 'You\'re full of beans: faster, and you can carry one more.', 3.5); saver.soon(); };
  // ---------- trouble in town, and the police ----------
  const cops = BUILDINGS.find(b => b.id === 'cops'), peel = crowd.add({ helmet: '#f4f7fa', stripe: '#2f5fc9', top: '#22345e', legs: '#1a2444', scarf: '#2f5fc9', topStyle: 'vest' }, cops.x + 2.6, cops.z + 1.1, { id: 'peel', staff: true, yaw: 0.4 });
  const give = (n, stars) => { state.money += n; screen.addMoney(n); if (stars) sale(stars); cheer(); player.boing(1.6); saver.now(); }, TR = S.trouble;
  const copsAct = () => { goals.add('police'); crowd.wave(peel, 2); if (state.stolen) { const n = state.stolen; state.stolen = 0; give(n); crowd.speak(peel, 'We found this. Yours, I think?', 4); screen.tell(`You got £${n} back!`, 'The police caught up with him.', 5); } else { crowd.speak(peel, ['Keep big money in the bank. Robbers only want cash.', 'If someone rushes you to pay, say no.', 'See a thief? He tires quickly. Keep after him!', 'All quiet today. Lovely.'][Math.random() * 4 | 0], 5); saver.soon(); } };
  let trouble = null;
  // ---------- the gym ----------
  const gym = new Gym(scene, state, runner, {
    started: k => { controls.letGo(); screen.tell(k === 'lift' ? 'Lift!' : 'Run!', `Tap the button ${S.gym.reps} times.`, 2.5); }, rep: (k, n) => { sound.hand(n); player.boing(k === 'lift' ? 1.2 : 0.7); buzz(8); }, left: () => {},
    done: k => { cheer(); player.hello(1.6); player.boing(1.8); if (k === 'lift') { const was = carry.limit - carry.extra; carry.limit = gym.arms; screen.tell(gym.arms > was ? 'You got stronger!' : 'Good workout!', gym.arms > was ? `You can carry ${gym.arms} things now, for good.` : gym.nextLift ? `${gym.nextLift} more to carry ${gym.arms + 1}.` : 'You\'re as strong as can be!', 5); } else screen.tell('More puff!', `You can run for ${gym.puff} seconds before you tire.`, 5); saver.now(); },
  }); carry.limit = gym.arms;
  const join = () => { if (state.money + state.bank < S.gym.joins) return; spend(S.gym.joins); state.member = true; cheer(); player.boing(1.4); screen.tell('You\'ve joined the gym!', 'Use it as much as you like, for ever.', 5); saver.now(); };
  const gymAct = p => { if (gym.on) return { words: gym.words(), act: () => gym.tap() }; if (!inside(p, ROOMS.gym) || carry.arms.length) return null; const s = gym.near(p); if (!state.member) return s || gym.byDesk(p) ? { words: state.money + state.bank >= S.gym.joins ? `Join the gym: £${S.gym.joins}` : `It costs £${S.gym.joins} to join`, act: state.money + state.bank >= S.gym.joins ? join : undefined } : null; return s ? { words: s.kind === 'lift' ? 'Lift weights' : 'Run on the treadmill', act: () => gym.start(s) } : null; };
  // ---------- the pets ----------
  const walk = () => { const P = state.pets; dog.wear(DOGS[P.dog] || DOGS.gold); dog.away = !P.dog; if (P.cat) cat.wear(CATS[P.cat]); cat.away = !P.cat; light.cat = !!P.cat; }, beside = (q, s) => { q.pos.set(runner.pos.x + s, 0, runner.pos.z + 0.4); solids.push(q.pos, 0.18); q.vel.set(0, 0, 0); q.speed = 0; q.trail.length = 0; };
  const pets = new Pets(state, { opened: () => { controls.letGo(); sound.wake(); runner.vel.set(0, 0, 0); runner.path = null; }, pay: f => { if (state.money + state.bank < f) return false; spend(f); return true; },
    changed: () => { const had = [dog.away, cat.away]; walk(); if (had[0] && !dog.away) beside(dog, 0.8); if (had[1] && !cat.away) beside(cat, -0.8); saver.now(); },
    bought: (kind, name) => { cheer(); player.boing(1.6); player.hello(2); sound[kind === 'dog' ? 'bark' : 'meow'](); crowd.speak(shops.pets.staff, 'You two will get on well!', 3.5); screen.tell(`Meet ${state.names[kind]}!`, kind === 'dog' ? 'Your dog barks at wolves, which gives you time to run. Change the name in Settings.' : 'Your cat helps you see in the dark. Change the name in Settings.', 7); saver.now(); } });
  walk(); const petAct = p => (!rides.on && byPets(p) ? { words: 'Choose a pet', act: () => pets.show(true) } : null);
  // ---------- the woods ----------
  const ash = crowd.add({ helmet: '#c8402f', stripe: '#22252c', pattern: 'stripe', top: '#c8402f', legs: '#3c5a8a', scarf: '#ffd34a', topStyle: 'stripes' }, -146, -30.2, { id: 'ash', staff: true, yaw: 0.6 }); solids.circle(-146, -30.2, 0.3); let ashNext = 1;
  const woods = new Woods(scene, solids, carry, state, {
    chop: n => { sound.chop(n); buzz(10); player.boing(0.8); }, down: t => { sound.thump(1); buzz(25); extras.puff(t.x, t.z); saver.soon(); screen.tell('Timber!', woods.left ? `${woods.left} more trees today. Take the logs to the sawmill.` : 'That was your last tree for today.', 2.6); },
    enough: () => screen.tell('That\'s enough for today', `${S.wood.treesADay} trees a day, so the woods can grow back. Come back after 6 in the morning.`, 6), full: () => screen.tell('Your arms are full', 'Take the logs to the sawmill. You\'ll find it by the road.', 4),
    sold: () => { state.money += S.wood.price; screen.addMoney(S.wood.price); goals.add('logs'); sound.cash(1); buzz(6); if (goals.c.count.logs % 6 === 0) sale(1); saver.soon(); },
  });
  let rescued = null; const wolves = new Wolves(scene, solids, runner, camera, { bark: () => { if (!state.pets.dog || rescued) return false; sound.bark(); buzz(30); dog.woof = 2.2; player.boing(0.8); screen.tell(`${state.names.dog} scared them off!`, `Run! They'll be back in ${S.wolves.scaredFor} seconds.`, 4); return true; }, howl: () => sound.howl(), caught: () => { if (rescued) return; rescued = { t: 0 }; controls.letGo(); runner.vel.set(0, 0, 0); runner.path = null; sound.thump(1); buzz(60); player.boing(1.8); } });
  const night = () => state.clock >= S.wolves.from || state.clock < S.wolves.to;
  // ---------- the lake ----------
  const nell = crowd.add({ helmet: '#2fb0c0', stripe: '#ffffff', pattern: 'half', top: '#ffd23f', legs: '#1f5a78', scarf: '#ff8f4a', topStyle: 'vest' }, MARINA.x, MARINA.z - 2.35, { id: 'nell', staff: true, yaw: 0 }); let nellNext = 1;
  lake = new Lake(scene, solids, runner, state, {
    aboard: () => { controls.letGo(); sound.plop(); player.boing(1.2); screen.tell('All aboard!', 'Steer just like running. Stop anywhere to fish.', 4); }, landed: d => { controls.letGo(); sound.plop(); player.boing(1.2); dog.pos.set(runner.pos.x + 0.7, 0, runner.pos.z); if (d.id === 'isle') goals.add('isle'); saver.soon(); }, splash: (x, z) => { extras.puff(x, z); if (Math.random() < 0.3) sound.wash(); },
    cast: () => { controls.letGo(); sound.whoosh(); }, bite: () => { sound.plop(); sound.blip(); buzz(50); }, missed: early => screen.tell(early ? 'Too soon!' : 'It got away!', early ? 'Wait until the float dips.' : 'Tap quickly when the float dips.', 2.5),
    caught: (f, w, first) => { goals.add('fish'); cheer(); player.boing(1.4); player.hello(1); screen.tell(first ? `New: ${f[0].toLowerCase()}!` : `${f[0]}!`, `Worth £${w}. ${state.fish.length} of ${S.lake.bucket} in your bucket.`, 3.5); if (first) sale(1); saver.now(); },
  });
  const sellFish = () => { const n = lake.worth, k = state.fish.length; state.fish = []; goals.add('fishsold'); give(n, 0); crowd.speak(nell, pick2(['Lovely catch!', 'They\'re beauties.', 'Fresh as you like!']), 3); screen.tell(`Sold ${k} for £${n}`, 'Back to the water?', 3.5); }, pick2 = a => a[Math.random() * a.length | 0];
  const openChest = () => { const [a, b] = S.lake.chest, n = Math.round(a + Math.random() * (b - a)); state.chest = woods.day; give(n, 1); screen.tell(`Treasure! £${n}`, 'The chest fills up again tomorrow.', 5); };
  const lakeAct = p => { const d = lake.near; if (lake.line) return { words: lake.biting ? 'PULL!' : 'Wait for a bite...', act: () => lake.pull() }; if (lake.on) return d ? { words: `Get off at ${d.name}`, act: () => lake.land(d) } : state.fish.length >= S.lake.bucket ? { words: 'Your bucket is full' } : lake.canFish ? { words: 'Fish here', act: () => lake.cast() } : null; if (p.x < 290 || rides.on) return null; if (Math.hypot(p.x - MARINA.x, p.z - MARINA.z) < 2.2) return state.fish.length ? { words: `Sell your fish: £${lake.worth}`, act: sellFish } : { words: 'No fish to sell yet' }; if (Math.hypot(p.x - CHEST.x, p.z - CHEST.z) < 1.6) return state.chest === woods.day ? { words: 'Empty until tomorrow' } : { words: 'Open the chest', act: openChest }; return d && !carry.arms.length ? { words: 'Take the boat out', act: () => lake.board(d) } : null; };
  // ---------- sport at Greenside ----------
  const football = new Football(scene, crowd, runner, { kick: v => { sound.thump(Math.min(0.6, v / 14)); }, goal: () => { goals.add('scored'); const n = goals.c.count.scored; state.money += S.football.pays; screen.addMoney(S.football.pays); sound.cheer(); buzz(25); player.boing(1.7); player.hello(1.5); screen.tell('GOAL!', `That's ${n}. +£${S.football.pays}`, 2.6); if (n % S.football.starEvery === 0) sale(1); saver.soon(); } });
  const golf = new Golf(scene, runner, state, {
    hole: (n, par) => screen.tell(`Hole ${n}`, `Par ${par}. Tap once to start, and again on the yellow mark.`, 5), hit: (far, good) => { sound.thump(far ? 0.5 : 0.2); if (far) sound.whoosh(); if (good) screen.tell('Perfect shot!', '', 1.2); player.boing(1.1); }, splash: () => screen.tell('Splash!', 'The ducks threw it back.', 3),
    holed: (goes, par, inIt, n) => { sound.hand(6); if (inIt) sound.cheer(); screen.tell(!inIt ? 'Never mind!' : goes === 1 ? 'A hole in one!' : goes < par ? 'Under par!' : goes === par ? 'Par!' : 'In the hole!', `${goes} ${goes === 1 ? 'go' : 'goes'}. Now for hole ${n}.`, 4); },
    done: total => { const pay = Math.max(S.golf.least, S.golf.pays - S.golf.lessEach * (total - 3)), best = state.best.golf; goals.add('golf'); if (!best || total < best.t) state.best.golf = { t: total, m: 0 }; give(pay, S.golf.stars); player.hello(2); screen.tell(`All done in ${total} goes!`, `+£${pay}. ${!best || total < best.t ? 'Your best round yet!' : `Your best is ${best.t}.`}`, 6); },
  });
  const match = new Match(scene, crowd, football, runner, state, plate, {
    soon: q => { if (goals.c.count.tables >= 3) { screen.tell(`Match today, ${q.at.toLowerCase()}!`, `Our town plays ${q.team[0]} at the football pitch. Come and watch, or play!`, 7); sound.ding(); } }, kickOff: name => { screen.tell('Kick off!', `Our town is in red, against ${name}. Run on and join in! We're shooting east.`, 5); sound.horn(false); }, kick: v => { const d = Math.hypot(runner.pos.x - football.b.x, runner.pos.z - football.b.z); if (d < 16) sound.thump(Math.min(0.5, v / 20) * (1 - d / 20)); },
    goal: (home, me) => { sound[home ? 'cheer' : 'till'](); buzz(25); if (me && home) { goals.add('scored'); player.hello(2); player.boing(1.8); } screen.tell(home ? (me ? 'You scored!' : 'GOAL for our town!') : 'They scored', `${match.on.us} - ${match.on.them}`, 2.8); },
    over: o => { const r = o.us > o.them ? 2 : o.us === o.them ? 1 : 0, played = o.touches > 2, near = match.close && !indoors.at; if (played) { goals.add('matches'); give([S.match.lose, S.match.draw, S.match.win][r], r === 2 ? S.match.stars : 1); } else if (near && o.seen > 45) sale(1); if (near || played) { sound.horn(false); screen.tell(`Full time: ${o.us} - ${o.them}`, `${['They won this time.', 'A draw!', 'We won!'][r]}${played ? ` £${[S.match.lose, S.match.draw, S.match.win][r]} for playing.` : ''}`, 7); } saver.soon(); },
  });
  const closest = ids => { const q = indoors.town(runner.pos); return [...ids].map(id => ({ id, ...counterOf(id) })).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0]; };
  goals = new Goals({ side, petAt: () => { const P = state.pets, kind = ['dog', 'cat'].find(k => !P[k] && (P.own.length || state.money + state.bank >= S.pets[k] || k === 'cat')) || 'cat', has = P.own.some(q => q.startsWith(kind)); return has || state.money + state.bank >= S.pets[kind] ? { x: PETDESK.x, y: 1.8, z: PETDESK.z + 1, words: P.own.length ? `Get a ${kind} at the pet store` : 'Go to the pet store', far: true } : null; }, arms: () => gym.arms,
    gymAt: k => { if (!state.member) return state.money + state.bank < S.gym.joins ? null : { x: DESK.x, y: 1.8, z: DESK.z + 1, words: 'Join the gym', far: true }; const s = STANDS.find(q => q.kind === k); return { x: s.x, y: 2, z: s.z, words: k === 'lift' ? 'Lift some weights' : 'Use the treadmill', far: true }; },
    logAt: () => { if (carry.holding === 'log' && (carry.arms.length >= carry.limit || (!woods.left && !woods.loose.some(q => q.state === 'rest')))) return { x: SAWMILL.x, y: 1.4, z: SAWMILL.z, words: 'Take the logs to the sawmill', far: true }; if (night()) return { words: 'Wait for morning: wolves are about!' }; const b = woods.loose.find(q => q.state === 'rest'); if (b) return { x: b.x, y: 0.6, z: b.z, words: 'Pick up the logs', far: true }; if (!woods.left && carry.holding !== 'log') return { words: 'No more trees until tomorrow' }; const q = woods.inside(runner.pos) ? woods.nearest(runner.pos) : null; return q ? { x: q.t.x, y: 2.4, z: q.t.z + 0.9, words: 'Stand by a tree to chop it', far: true } : { x: -141, y: 1, z: -31.4, words: 'Go to the woods', far: true }; },
    boatAt: w => { const p = runner.pos; if (w === 'sell' && !lake.on && Math.hypot(p.x - 363, p.z + 36) > 9.5) return { x: MARINA.x, y: 1.9, z: MARINA.z, words: 'Sell your fish at the marina', far: true }; if (lake.on) { if (w === 'fish') return { words: 'Stop the boat and fish' }; const d = DOCKS.find(q => q.id === (w === 'isle' ? 'isle' : 'west')); return { x: d.water[0], y: 1.2, z: d.water[1], words: `Sail to ${d.name}`, far: true }; } const on = Math.hypot(p.x - 363, p.z + 36) < 9, d = DOCKS[on ? 1 : 0]; return { x: d.land[0], y: 1.2, z: d.land[1], words: 'Get in the boat', far: true }; },
    matchSay: () => { const q = match.nextUp(); return q.now ? 'On now!' : q.at.toLowerCase(); }, matchAt: () => { const q = match.nextUp(); if (match.on && match.close) return { x: football.b.x, y: 1.1, z: football.b.z, words: 'Run at the ball! Shoot to the right', far: true }; return q.soon || q.now ? { x: 201, y: 1.5, z: -42, words: q.now ? 'Get on the pitch!' : 'Go to the football pitch', far: true } : null; },
    ware, jobSpot, ball: () => ({ x: football.b.x, y: 1, z: football.b.z, words: 'Kick the ball into a goal', far: true }), tee: () => ({ x: HOLES[0].tee[0], y: 1, z: HOLES[0].tee[1], words: 'Go to the first tee', far: true }), cops: () => ({ x: peel.x, y: 2.2, z: peel.z + 0.6, words: 'Say hello at the police station', far: true }), tickets: () => { const q = indoors.town(runner.pos), s = STATIONS.filter(a => !a.open).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0]; return { x: s.x - 3.95, y: 2, z: s.z - 3.6, words: 'Get your card from the ticket machine', far: true }; },
    eat: () => ({ ...closest(['burger', 'fries', 'pizza', 'rice']), y: 1.7, words: 'Get something to eat', far: true }), shopAt: () => ({ ...closest(GROCERS), y: 1.7, words: 'Buy some groceries', far: true }),
    cooker: () => (state.cupboard.length < S.food.cookWith ? { ...closest(GROCERS), y: 1.7, words: 'Buy some groceries', far: true } : { x: PAD_PLACES.kitchen.ix, y: 1.6, z: PAD_PLACES.kitchen.iz + 1, words: 'Cook dinner at home', far: true }), shelf: { x: -30.6, y: 1.9, z: 36.2, words: 'Pick a book off the shelf', far: true }, station: () => { if (tube.here && tube.here.open) return { x: tube.here.x, y: 1.6, z: -68, words: 'Catch a train' }; if (tube.here) return { x: indoors.at.st.x0 + 8, y: 1.6, z: indoors.at.st.N + 5.2, in: { b: indoors.at.b, floor: 0 }, words: 'Catch a train' }; const q = runner.pos, s = [...STATIONS].sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0]; return { x: s.x, y: 1.6, z: s.z + 0.5, words: 'Go down to the underground', far: true }; }, find: () => { const q = finds.nearest(indoors.town(runner.pos)); return q ? { x: q.x, y: 1.4, z: q.z, words: 'Something to sell!', far: true } : null; }, racer: id => { const w = race.who[id]; return { x: w.D.x + 1, y: 2.4, z: w.D.z + 0.6, words: `${state.names[id]} wants a race`, far: true }; }, favours: { nearest: nearestFavour }, ramp: nearestRamp, paint: paint.spot, exit: () => { const e = exits.nearestUnseen(indoors.town(runner.pos)); return e ? { x: e.x, z: e.z, y: 1.8, words: `See what's up with the ${e.id === 'bridge' ? 'bridge' : 'road'}`, far: true } : null; }, mirror: () => { const q = indoors.town(runner.pos), m = [...MIRRORS].sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0]; return { x: m.x, z: m.z, y: 1.6, words: 'Find the mirror in a clothing store', far: true }; }, state, cafe, stores, rides, pads, bills, mat, p: runner.pos, here: null, parcels: () => deliveries.stand.filter(b => b && b.state === 'rest').length }, saved, {
    opened: () => { controls.letGo(); sound.wake(); }, changed: () => saver.now(),
    won: pay => { screen.addMoney(pay); cheer(); player.boing(1.5); },
    chapter: (i, ch, next) => screen.tell(next ? `Chapter ${i + 1} done!` : 'You did it all!', `People call you: ${ch.rank}.${next ? ` Next up: ${next.name}.` : ''}`, 7),
  });
  attempt(() => favours.restore(saved.favour));
  trouble = new Trouble(crowd, runner, rides, state, goals.c.count, {
    opened: () => { controls.letGo(); sound.wake(); runner.vel.set(0, 0, 0); runner.path = null; }, warn: () => { screen.tell('Look out, a robber!', 'Run away from him! He only wants the cash in your pocket.', 4.5); sound.horn(false); buzz(30); },
    robbed: n => { screen.tell('You\'ve been robbed!', `He took £${n}. Chase him to get it back!`, 5); sound.thump(0.8); buzz(40); player.boing(1.8); saver.now(); }, dodged: () => { sale(TR.spotStars); cheer(); screen.tell('You got away!', `He's worn out. +${TR.spotStars} star`, 4); },
    scammed: (why, n) => { screen.tell('It was a scam!', `${why} Catch him to get your £${n} back!`, 7); sound.thump(0.6); buzz(30); saver.now(); }, spotted: why => { sale(TR.spotStars); cheer(); player.boing(1.3); screen.tell('Well spotted!', `${why} +${TR.spotStars} star`, 6); saver.now(); },
    chase: q => { guide = null; if (q.kind === 'snatch') { screen.tell('Stop, thief!', 'Someone\'s bag has been stolen. Chase him!', 4); sound.horn(false); buzz(25); } },
    caught: q => { const n = q.loot; give(n ? n + TR.backReward : TR.reward, TR.stars); player.hello(1.5); screen.tell('Got him!', n ? `You got your £${n} back, plus £${TR.backReward} from the police.` : `The bag's owner gives you £${TR.reward} to say thank you.`, 6); if (q.victim && !q.victim.gone) { crowd.speak(q.victim, 'My hero! Thank you!', 4); crowd.wave(q.victim, 3); } },
    away: q => { screen.tell('He got away', q.loot ? 'The police will find your money. Ask at the police station.' : 'Never mind. You did your best!', 5); saver.now(); },
  });
  // Things you use by standing next to them: your PC, and the library computers.
  let using = null; const usebtn = $('usebtn');
  usebtn.addEventListener('click', () => { if (!using) return; controls.letGo(); sound.wake(); if (using.act) { using.act(); return; } if (using === 'pc') { device.show('pc'); return; } const fee = S.bills.library; if (!bills.due().length || state.money + state.bank < fee) return; const c = Math.min(fee, state.money); state.money -= c; state.bank -= fee - c; sound.till(); saver.soon(); device.show('library'); });
  function usable() {
    const p = runner.pos, pc = PAD_PLACES.pc, friend = favours.near(p), busy = nap || !jobs.hidden || (trouble && trouble.talking) || !food.panel.hidden || !pets.panel.hidden || tube.trip || !tube.panel.hidden || !books.panel.hidden || dressup.on || !device.panel.hidden || !paint.panel.hidden || !indoors.panel.hidden || indoors.busy;
    const boss = !busy && byBoss(p), wild = busy || race.on || dash.on || rescued ? null : lakeAct(p) || gymAct(p) || petAct(p), first = wild ? wild : busy || race.on || dash.on || lake.on ? null : golf.on && golf.fly ? { words: 'Nice and steady...' } : golf.on && (golf.byBall(p) || golf.meter) && !rides.on ? { words: golf.meter ? 'Hit it!' : 'Swing', act: () => { runner.vel.set(0, 0, 0); runner.path = null; golf.press(); } } : golf.on ? { words: 'Stop playing golf', act: () => { golf.stop(); } } : boss ? { words: state.work ? `Swap jobs: work at ${JOB[boss][0]}` : `Start work at ${JOB[boss][0]}`, act: () => hire(boss) } : rides.on || indoors.at ? null : golf.nearTee(p) ? { words: 'Play golf', act: () => golf.start() } : Math.hypot(p.x - peel.x, p.z - peel.z) < 2.3 ? { words: state.stolen ? `Get your £${state.stolen} back` : 'Talk to the police', act: copsAct } : state.fed < 20 && !carry.arms.length && Math.hypot(p.x - COFFEE.x, p.z - COFFEE.z) < 1.35 ? { words: state.work === 'cafe' ? 'Have a free coffee' : `Buy a coffee: £${S.coffee.price}`, act: coffee } : null;
    const rival = !busy && !indoors.at && !dash.on && race.near(p), offer = rival && race.offer(rival);
    const more = busy ? null : first ? first : race.on ? { words: 'Stop the race', act: () => { const w = race.on.w; race.stop(); screen.tell('Race stopped', `${state.names[w.id]} is ready whenever you are.`, 4); } } : tube.near(p) ? { words: 'Catch a train', act: () => tube.show(true) } : !indoors.at && !rides.on && tube.byMachine(p) ? { words: state.lobster ? 'Look at the line map' : 'Use the ticket machine', act: () => tube.show(true) } : !rides.on && !carry.arms.length && food.near(p) ? { words: GROCERS.includes(food.near(p)) ? 'Do some shopping' : 'Order some food', act: () => food.show(food.near(p)) } : byKitchen(p) ? (state.cupboard.length >= S.food.cookWith ? { words: 'Cook dinner', act: () => food.cook() } : { words: `Cooking needs ${S.food.cookWith} groceries` }) : offer ? { words: offer[0], act: offer[1] && (() => race.start(rival)) } : !rides.on && byBooks(p) ? { words: 'Read a book', act: () => books.show(true) } : dash.on ? { words: 'Stop the dash', act: () => { dash.stop(); } } : dash.near(p) ? (rides.on ? { words: 'Start the delivery dash', act: () => dash.start() } : { words: 'You need a ride for the dash' }) : friend ? { words: `Help ${state.names[friend.id]}`, act: () => favours.take(friend.id) } : paint.near(p) && Object.keys(rides.list).length ? { words: 'Paint your ride', act: () => paint.show(true) } : dressup.near(p) && !carry.arms.length ? { words: 'Change your look', act: () => { runner.vel.set(0, 0, 0); runner.path = null; dressup.open(dressup.near(p).id); } } : byBed(p) && !(state.bought.has('pc') && Math.hypot(p.x - pc.ix + 0.8, p.z - pc.iz) < 1) ? { words: light.late ? 'Sleep until morning' : 'Nap until evening', act: () => { nap = { t: 0 }; runner.vel.set(0, 0, 0); } } : null;
    if (more) { using = more.act ? more : null; if (usebtn.textContent !== more.words) usebtn.textContent = more.words; usebtn.hidden = false; usebtn.disabled = !more.act; return; }
    using = rides.on || busy ? null : state.bought.has('pc') && indoors.is(HOME, home.floor) && Math.hypot(p.x - pc.ix + 0.8, p.z - pc.iz) < 1 ? 'pc' : Math.abs(p.z - 31.6) < 0.8 && DESKS.some(x => Math.abs(p.x - x) < 0.9) ? 'library' : null;
    const words = !using || !device.panel.hidden ? '' : using === 'pc' ? 'Use your PC' : !bills.due().length ? 'No bills to pay today' : state.money + state.bank < S.bills.library ? `You need £${S.bills.library}` : `Use the computer: £${S.bills.library}`;
    if (usebtn.textContent !== words) usebtn.textContent = words; usebtn.hidden = !words; usebtn.disabled = /^(No|You)/.test(words);
  }
  $('hopoff').addEventListener('click', () => rides.hopOff());
  addEventListener('keydown', e => { if (e.code === 'KeyE' && !(e.target instanceof HTMLInputElement)) rides.hopOff(); });
  addEventListener('pagehide', () => saver.now());

  const title = new Title({
    played: state.rep || state.money || state.bought.size ? `${goals.rank()}  £${(state.money + state.bank).toLocaleString('en-GB')}\nNext: ${goals.now.title}` : '', wake: () => sound.wake(), fresh: () => { saver.forget(); location.reload(); },
    play: () => {
      camera.zoom = runner.ride ? runner.ride.zoomOut : 1; camera.lens(); camera.focus.set(runner.pos.x, 0.6, runner.pos.z); camera.place(); dog.pos.set(runner.pos.x + 0.9, 0, runner.pos.z + 0.3); dog.vel.set(0, 0, 0); dog.speed = 0; dog.trail.length = 0; solids.push(dog.pos, 0.18); player.lastYaw = runner.yaw; player.waveFor = 0;
      const news = () => { if (!(saved.refund > 0)) screen.tell(state.rep ? 'Welcome back!' : goals.chapter(), state.rep ? `Next: ${goals.now.title}` : 'Get a job, earn some money, and make a name for yourself.', 5); };
      const begin = fresh ? () => { if (state.aim) news(); else askJobs(); } : news; if (saved.look) begin(); else { told = begin; dressup.open(); }
      advance(1 / 60); world.update(0.5, runner.pos, camera); sound.cheer();
    },
  });
  player.onStep = run => {
    if (title.on) return;
    sound.step(run);
    if (run > 0.6) extras.puff(runner.pos.x - Math.sin(runner.yaw) * 0.25, runner.pos.z - Math.cos(runner.yaw) * 0.25);
  };
  const ground = {}, page = {};
  controls.onFirstTouch = () => sound.wake();
  controls.onTap = (x, y) => {
    if (dressup.on) return; if (mini.hit(x, y)) { map.show(true); return; }
    camera.toGround(x, y, ground);
    runner.walkTo(ground.x, ground.z); controls.hasSteered = true;
  };

  // ---------- keeping it smooth ----------
  let frames = 0, clock = 0, fps = 60, slowFor = 0, before = 0, locked = false;
  function watchSpeed(real) {
    frames++; clock += real;
    if (clock < 1) return;
    fps = frames / clock; frames = 0; clock = 0;
    if (!screen.fps.hidden) screen.fps.textContent = `${fps.toFixed(0)} frames a second | ${camera.pixW}x${camera.pixH} | ${renderer.info.render.calls} draws | ${(renderer.info.render.triangles / 1000).toFixed(0)}k triangles`;
    if (locked) return;
    if (before) {                          // did a chunkier picture help? If not, put it back.
      if (fps < before * 1.1) { camera.extra--; camera.resize(); locked = true; }
      before = 0; slowFor = 0; return;
    }
    slowFor = fps < S.picture.slowBelow ? slowFor + 1 : 0;
    if (slowFor >= 3 && camera.extra < S.picture.mostSteps) { before = fps; camera.extra++; camera.resize(); slowFor = 0; }
  }

  // ---------- what could you do next? ----------
  function nextJob() { return indoors.lead(todo()); }
  let chase = null;                         // once the arrow goes for some money it sticks with it, so it never dithers
  function todo() {
    if (tube.trip) return null; if (race.on) return race.next(); if (dash.on) return dash.next(); if (trouble.chasing && !indoors.at) return trouble.nextJob(); { const q = runner.pos, d = DOCKS[lake.on ? 0 : 1]; if (!indoors.at && (lake.on || Math.hypot(q.x - 363, q.z + 36) < 9.5) && !['isle', 'fish', 'sellfish', 'kinds'].includes(goals.now.id)) return lake.on ? { x: d.water[0], y: 1.2, z: d.water[1], words: 'Row back to the marina', far: true } : { x: d.land[0], y: 1.2, z: d.land[1], words: 'Get in the boat', far: true }; } if (night() && woods.inside(runner.pos) && !indoors.at) return { x: -129, y: 1.5, z: runner.pos.z < -36 ? -52 : runner.pos.z > 10 ? 30 : -21, words: 'Wolves! Get back to town!', far: true, must: true }; if (golf.on) return golf.next();
    const p = runner.pos, tp = indoors.town(p), at = (x, z, words, y = 1.6) => ({ x, y, z, words }), H = carry.holding, inCafe = inside(p, ROOMS.cafe), inWare = inside(p, ROOMS.warehouse), here = stores.find(s => inside(p, s.room) || (H && H === s.kind));
    if (H === 'log') return goals.now.id === 'logs' ? goals.at() : { x: SAWMILL.x, y: 1.4, z: SAWMILL.z, words: 'Sell your logs at the sawmill', far: true };
    if (H === 'bag') return deliveries.nextJob(indoors.at ? tp : p);
    const work = H === 'crate' || (inWare && state.work === 'warehouse') ? ware.nextJob(p) : inCafe || H === 'drink' || H === 'cup' ? cafe.nextJob(p) : here ? here.nextJob(p) : null;
    if (H) return work;                                            // finish what you're carrying first
    const same = chase && Math.hypot(chase.x - p.x, chase.z - p.z) < 32 && cash.items.some(q => q.key && q.hx === chase.x && q.hz === chase.z && (q.state === 'floor' || q.state === 'tossed')), money = chase = same ? chase : cash.nearest(p, 14); if (money) return work && /Collect/.test(work.words) ? work : { ...money, y: 0.3, words: 'Collect your money' };
    if (favours.now) return { ...favours.place(), y: 1.8, words: favours.words(state.names[favours.now.id]), far: true };
    const goal = nextGoal(); if (goal && state.rep >= goal.need) { const r = ROOMS[goal.id]; return here && here.id === goal.id ? work : at(r.door, r.z1 - 1, `See the boss at the ${goal.name.toLowerCase()}`); }
    goals.c.here = inCafe ? 'cafe' : inWare ? 'warehouse' : (stores.find(s => inside(p, s.room)) || {}).id; const aim = goals.at(); if (aim) return aim; if (goals.now.shop && (goals.now.shop === 'cafe' ? state.work : goals.now.shop) === goals.c.here) return null; if (!state.work) return jobSpot();      // quiet for a moment: wait here for the next customer
    // Something you can afford: worth a trip if it's quiet, or if you've got plenty.
    const buy = state.rep < 4 || goals.won || goals.now.saving ? null : pads.showing.filter(id => !pads.locked(id) && state.money + state.bank >= pads.left(id) * (work ? 1.5 : 1)).sort((a, b) => pads.left(a) - pads.left(b))[0];
    if (buy) { const q = PAD_PLACES[buy]; if (!pads.canPay(buy)) { const b = bank.nearest(tp); return at(b.x, b.z, 'Pay your cash in at the bank mat', 0.5); } return at(q.x, q.z, { flat: 'Spend it on your flat', terrace: 'Spend it on your roof terrace', move: `You can afford the ${q.name.toLowerCase()}!`, market: 'Something for you at the market', kicks: `Get yourself some ${q.name.toLowerCase()}`, rides: `Buy a ${q.name.toLowerCase()} at the rides shop`, sports: `Get a ${q.name.toLowerCase()} at the sports store`, tech: `Get a ${q.name.replace('for your flat', '').trim().replace('Laptop', 'laptop')} at the electronics store` }[q.area], 0.5); }
    if (here && here.hired) return work; if ((inCafe || inWare) && goals.c.here === state.work && !state.jobs.size) return work; if (work && !inCafe && !inWare) return work;      // once you've a better job, the café is just for parcels and coffee
    const best = [...state.jobs].pop() || state.work, r = ROOMS[best]; return at(r.door, r.z1 - 1, `Back to work at the ${best === 'cafe' ? 'café' : best === 'warehouse' ? 'warehouse' : best === 'sneakers' ? 'sneaker store' : 'designer store'}`);
  }

  // ---------- the woods, the lake and the gym, every frame ----------
  function wilds(dt, calm) {
    const p = runner.pos, out = !indoors.at, dark = night(), wood = out && woods.inside(p); woods.update(dt, runner, out); woods.sell(dt, runner); gym.update(dt); match.update(dt, out); sport.length = 0; lake.update(dt, calm, sport);
    light.woods = wood; if (dog.woof > 0) dog.woof -= dt; weather.update(dt, p, out && !Object.values(ROOMS).some(r => inside(p, r)), calm); if (setSeason(seasonOf(state))) { screen.tell(`${season.name} is here!`, ['The blossom is out all over town.', 'Long sunny days.', 'The leaves are turning gold.', 'Snow! Wrap up warm.'][season.i], 6); sound.cheer(); }
    wolves.update(rescued ? 0.0001 : dt, dark, out && woods.deep(p), sport);
    if (wood && !wasIn && dark) { screen.tell('It isn\'t safe at night!', 'If the wolves catch you, you lose all the cash on you. Go back to town!', 6); } if (wood && !dark && state.clock >= S.wolves.from - 1 && state.warned !== state.days) { state.warned = state.days; screen.tell('It\'s getting dark', 'Wolves come out at 8, and they take all the cash you\'re carrying. Head back to town!', 7); sound.howl(); } if (wood && dark && state.nightSaid !== state.days) { state.nightSaid = state.days; screen.tell('The wolves are out!', 'Run for town! Follow the arrow.', 5); } wasIn = wood;
    for (const [q, say, who] of [[ash, woods.left ? ['Lovely day for it. Mind your toes!', `You can take ${woods.left} more trees today.`, 'Back before dark, or the wolves will have your wages.', 'Five pounds a log. Fair and square.'] : ['That\'s your lot for today. Let them grow.', 'Come back in the morning!'], 0], [nell, ['Boat\'s on the jetty. Help yourself!', 'They say there\'s a golden carp in there.', 'Bring me your fish, I pay good money.', 'The island has a chest on it, you know.'], 1]]) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (!out || d > 7) continue; crowd.face(q, Math.atan2(p.x - q.x, p.z - q.z), dt); if ((who ? (nellNext -= dt) : (ashNext -= dt)) <= 0) { crowd.speak(q, say[Math.random() * say.length | 0], 3.6); crowd.wave(q, 1.4); if (who) nellNext = 12; else ashNext = 12; } }
    if (rescued) { rescued.t += dt; const c = indoors.cover; if (!rescued.on && rescued.t > 0.35) { rescued.on = true; c.textContent = ''; c.classList.add('on'); } if (!rescued.done && rescued.t > 1) { rescued.done = true; const n = carry.arms.filter(b => b.kind === 'log').length; woods.drop(); wolves.away(); if (rides.on) rides.hopOff(); const H = BUILDINGS.find(b => b.id === 'hospital').stand; runner.pos.set(H.x, 0, H.z + 0.7); runner.yaw = 0.3; runner.vel.set(0, 0, 0); beside(dog, 0.9); beside(cat, -0.9); rescued.lost = state.money; state.money = 0; if (state.clock > 12) state.days++; state.clock = 7; camera.focus.set(H.x, 0.6, H.z + 0.7); camera.ahead.set(0, 0, 0); camera.place(); rescued.n = n; } if (rescued.t > 1.5) { c.classList.remove('on'); screen.tell('You woke up at the hospital', `${rescued.lost ? `The wolves got the £${rescued.lost.toLocaleString('en-GB')} you were carrying` : 'You had no cash on you, so the wolves got nothing'}${rescued.n ? ', and your logs' : ''}. ${state.bank ? 'Your bank money is safe.' : 'Money in the bank is always safe.'}`, 9); rescued = null; saver.now(); } }
  }
  // ---------- one frame ----------
  const CATSEAT = { bike: [0, 0.66, -0.62], scooter: [0, 0.6, -0.72], car: [-0.36, 0.42, -0.95] }; let tidy = 0, puffShown = -1, wasIn = false; const sport = [];
  function advance(dt) {
    if (!(dt > 0)) return;                       // two pictures at the very same moment: nothing has moved
    dt = Math.max(dt, 0.001);
    const calm = calmQuery.matches;
    if (dressup.on) {                            // everything waits while you choose
      const yaw = dressup.view(dt, camera, runner.pos, calm); player.update(dt, { x: runner.pos.x, z: runner.pos.z, yaw, speed: 0, carrying: false }); dog.speed = 0; dog.update(dt, { still: 9 }); cat.speed = 0; cat.update(dt, { still: 9 }); extras.update(dt, runner, dog, false, null, calm, []); world.update(dt, runner.pos, camera); light.paint(dt, runner.pos, true, null, 0); screen.update(dt, state.money, state.bank); return;
    }
    state.played += dt; light.tick(dt); crowd.quiet = light.late;
    if (nap) { nap.t += dt; const c = indoors.cover; if (!nap.on) { nap.on = true; c.textContent = 'Zzz'; c.classList.add('on'); } if (nap.t > 0.9 && !nap.done) { nap.done = true; light.sleep(); } if (nap.t > 1.5) { c.classList.remove('on'); c.textContent = ''; nap = null; screen.tell(light.hour < 12 ? 'Good morning!' : 'Good evening!', light.hour < 12 ? 'You slept like a log.' : 'The street lamps are on.', 3.5); player.boing(1); saver.now(); } }
    // Small equal steps, so running is the same speed on fast and slow phones.
    const n = Math.max(1, Math.ceil(dt * 60 - 0.01)), h = dt / n;
    if (indoors.busy || nap || tube.locked || race.locked || golf.locked || gym.on || rescued || trouble.talking || !jobs.hidden) { runner.speed = 0; runner.path = null; } else for (let i = 0; i < n; i++) { runner.step(h, controls); if (!rides.on && !lake.on) { dog.step(h, runner); cat.pos.y = 0; if (Math.hypot(cat.pos.x - runner.pos.x, cat.pos.z - runner.pos.z) > 14) beside(cat, -0.8); cat.step(h, runner); const a = cat.pos.x - dog.pos.x, b = cat.pos.z - dog.pos.z, d = Math.hypot(a, b); if (!dog.away && d < 0.55 && d > 0.001) { cat.pos.x += a / d * (0.55 - d) * 0.3; cat.pos.z += b / d * (0.55 - d) * 0.3; solids.push(cat.pos, 0.16); } } }
    // Running outdoors uses up your puff. Rest, ride or go indoors to get it back.
    { const working = !runner.ride && runner.speed > 2.6 && !indoors.at && !race.on && !(match.on && match.close) && !Object.values(ROOMS).some(r => inside(runner.pos, r)); puff = Math.max(0, Math.min(1, puff + (working ? -dt / gym.puff : dt / S.stamina.refill))); if (!puffed && puff <= 0) { puffed = true; setFed(); if (!state.toldPuff) { state.toldPuff = true; screen.tell('Out of puff!', 'Slow down for a few seconds. The treadmill at the gym gives you more stamina.', 5); } } else if (puffed && puff >= S.stamina.ready) { puffed = false; setFed(); } const w = Math.round(puff * 100); if (w !== puffShown) { puffShown = w; $('stamfill').style.width = w + '%'; $('stam').classList.toggle('on', w < 96); $('stam').classList.toggle('low', puffed || w < 20); } }
    indoors.update(dt, calm);
    food.update(dt); wilds(dt, calm); tube.update(dt); finds.update(dt, runner.pos, !indoors.at, rides.on, calm); ibay.update(dt); race.update(dt, calm, !indoors.at); trouble.update(dt, !indoors.at && !!state.work && goals.c.count.tables >= 3 && !race.on && !dash.on && !golf.on && !lake.on && !match.on && !gym.on && !woods.inside(runner.pos) && !guide && map.panel.hidden && device.panel.hidden && goals.panel.hidden && food.panel.hidden && pets.panel.hidden && tube.panel.hidden && !tube.trip && !dressup.on, !indoors.at); golf.update(dt); football.update(dt, !indoors.at, sport); { const d = Math.hypot(runner.pos.x - peel.x, runner.pos.z - peel.z); if (d < 7) crowd.face(peel, Math.atan2(runner.pos.x - peel.x, runner.pos.z - peel.z), dt); }
    rides.update(dt, calm); const on = rides.on;
    player.update(dt, { x: runner.pos.x, z: runner.pos.z, yaw: runner.yaw, speed: on || lake.on ? 0 : gym.on && gym.on.s.kind === 'run' ? 2.5 + gym.on.up * 3.5 : runner.speed, carrying: !!on || lake.on || woods.chopping || !!lake.line || (!!gym.on && gym.on.s.kind === 'lift') || carry.arms.length > 0, sitting: !!on || lake.on });
    if (on) { rides.seat(player, dog, dt); const q = CATSEAT[on], s = Math.sin(runner.yaw), c = Math.cos(runner.yaw); cat.pos.set(runner.pos.x + s * q[2] + c * q[0], q[1], runner.pos.z + c * q[2] - s * q[0]); cat.yaw = runner.yaw; cat.speed = 0; cat.update(dt, runner, true); if (on !== 'bike' && runner.speed > 5 && Math.random() < dt * 9) extras.puff(runner.pos.x - Math.sin(runner.yaw) * 1.2, runner.pos.z - Math.cos(runner.yaw) * 1.2); } else if (lake.on) { lake.sit(player, dog, dt); const s = Math.sin(runner.yaw), c = Math.cos(runner.yaw); cat.pos.set(runner.pos.x - s * 1.05, 0.22, runner.pos.z - c * 1.05); cat.yaw = runner.yaw; cat.speed = 0; cat.update(dt, runner, true); } else { dog.update(dt, runner); cat.update(dt, runner); }
    const high = ramps.update(dt, runner, indoors.height(runner.pos)); if (high) { player.root.position.y += high; if (on) { dog.root.position.y += high; rides.list[on].g.position.y += high; } } carry.rise = high;
    exits.update(dt, runner.pos, !indoors.at, calm); light.paint(dt, runner.pos, !!indoors.at || Object.values(ROOMS).some(r => inside(runner.pos, r)), on, runner.yaw);
    dash.update(dt, calm); favours.update(dt, runner.pos, on); helmets.update(dt, runner.pos, camera, calm);
    sound.engine(on, runner.speed, dt); shop.update(dt, runner.pos); for (const s of Object.values(shops)) s.update(dt, runner.pos);
    cafe.update(dt, runner); ware.update(dt, runner, state.work === 'warehouse'); for (const s of stores) s.update(dt, runner); deliveries.update(dt, runner); home.update(dt); crowd.update(dt); race.seat(); player.root.visible = !tube.aboard; dog.root.visible = !tube.aboard && !dog.away; cat.root.visible = !tube.aboard && !cat.away; pads.update(dt, runner, cash); bank.update(dt, runner); bills.update(dt); device.badge(); usable(); goals.update(dt);
    carry.update(dt, runner, calm, camera, player.phase); cash.update(dt, runner, camera); world.update(dt, runner.pos, camera);

    // The arrow: always there for the first few jobs and whenever you have a parcel, otherwise only when you stand still.
    if (guide && !indoors.at && Math.hypot(guide.x - runner.pos.x, guide.z - runner.pos.z) < (guide.near || 4.5)) guide = null;
    const job = guide ? indoors.lead({ x: guide.x, z: guide.z, y: 1.9, words: `This way: ${guide.name}`, far: true }) : nextJob(), aim = job && job.x !== undefined ? job : null;
    const next = guide ? nextJob() : job; goals.point(runner.pos, next && next.x !== undefined ? next : null);
    const blobs = crowd.people.filter(p => p.body).map(p => [p.x, p.z, 1.1]);
    if (!cat.away && !on && !lake.on) blobs.push([cat.pos.x + 0.03, cat.pos.z - 0.03, 0.75]); blobs.push(...sport); if (inside(runner.pos, ROOMS.cafe)) cafe.shadows(blobs); if (inside(runner.pos, ROOMS.warehouse)) ware.shadows(blobs); for (const s of stores) if (inside(runner.pos, s.room)) s.shadows(blobs); if (indoors.is(HOME, home.floor)) home.shadows(blobs);
    for (const q of Object.values(rides.list)) if (q.id !== on) blobs.length < 50 && blobs.push([q.x, q.z, S.rides[q.id].size * 1.5 + 0.9]);
    extras.update(dt, runner, dog, carry.arms.length > 0 && !on, aim, calm, blobs);
    screen.showJob(aim ? aim.words : job && job.x === undefined ? job.words : null); screen.showRep(state.rep, nextGoal(), state.rep - state.starsSpent); map.draw({ ...(({ x, z }) => ({ x, z }))(indoors.town(runner.pos)), yaw: runner.yaw }, aim || (job && job.x !== undefined ? job : null), [state.work, ...state.jobs], Object.values(rides.list).filter(q => q.id !== on)); mini.draw(dt, runner.pos, runner.yaw, aim || (job && job.x !== undefined ? job : null), Object.values(rides.list).filter(q => q.id !== on), !map.panel.hidden || !device.panel.hidden || !goals.panel.hidden || !tube.panel.hidden || !food.panel.hidden || !pets.panel.hidden || !books.panel.hidden || !!indoors.at || !paint.panel.hidden || !indoors.panel.hidden);
    camera.update(dt, runner, calm);
    if (controls.hasSteered) screen.hideHint();
    words(); screen.update(dt, state.money, state.bank);
    if ((tidy += dt) > 5) { tidy = 0; saver.soon(); }
    saver.update(dt);
  }

  // ---------- names, speech, orders and prices ----------
  function words() {
    const put = (key, style, x, y, z, text, icon) => { camera.toPage(x, y, z, page); if (page.x > -60 && page.x < camera.w + 60 && page.y > 0 && page.y < camera.h + 60) {
      // Keep speech on the screen
      if (style === 'say') { if (text.length > 28) { let line = ''; const lines = []; for (const w of text.split(' ')) { if (line && (line + ' ' + w).length > 24) { lines.push(line); line = w; } else line = line ? line + ' ' + w : w; } text = [...lines, line].join('\n'); } const half = Math.min(camera.w / 2, Math.max(...text.split('\n').map(t => t.length)) * 4.9 + 16); page.x = Math.max(half, Math.min(camera.w - half, page.x)); page.y = Math.max(goals.small ? 150 : 210, page.y); }
      labels.put(key, style, page, text, icon);
    } };
    labels.begin();
    if (carry.arms.length >= carry.limit) put('full', 'full', carry.top.x, carry.top.y + carry.topHigh + 0.42, carry.top.z, 'Full');
    for (const c of crowd.people) {
      if (!c.body) continue; const key = 'c' + c.key;
      if (c.sayFor > 0) put(key, 'say', c.x, 1.95, c.z, c.say);
      else if (c.bubble) put(key, c.bubble.first ? 'order first' : 'order', c.x, c.sitting ? 1.9 : 1.95, c.z, c.bubble.words, c.bubble.icon);
      if (c.id) put(key + 'n', 'name', c.x, -0.42, c.z, state.names[c.id]);
    }
    deliveries.stand.forEach((b, i) => { if (b && Math.hypot(b.x - runner.pos.x, b.z - runner.pos.z) < 5) put('b' + i, 'small', b.x, 1.35 + i * 0.3, b.z, b.tag.name); });
    if (runner.still > 1 && !tube.trip && state.names.player !== S.names.first.player) put('me', 'name', runner.pos.x, -0.42, runner.pos.z, state.names.player);
    if (match.on && match.close && !indoors.at) put('ball', 'small', football.b.x, 1.3 + football.b.y, football.b.z, 'Ball');
    if (rides.close && !rides.on) { const q = rides.list[rides.close.id]; put('ride', 'small', q.x, 1.6, q.z, `Hop on the ${KIT[q.id].name.toLowerCase()}`); }
    if (dog.woof > 0 && !dog.away) put('woof', 'say', dog.pos.x, 1.3, dog.pos.z, 'WOOF! WOOF!'); if (runner.still > 1 && !rides.on && !tube.trip) { if (!dog.away) put('dog', 'name', dog.pos.x, -0.42, dog.pos.z, state.names.dog); if (!cat.away) put('cat', 'name', cat.pos.x, -0.42, cat.pos.z, state.names.cat); }
    for (const id of pads.showing) {
      const a = PAD_PLACES[id]; if (!camera.sees(a.x, a.z, 1)) continue; const near = Math.hypot(a.x - runner.pos.x, a.z - runner.pos.z) < 2.4;
      put('p' + id, pads.on === id ? 'price on' : 'price', a.x + 0.3, -0.42, a.z + 0.3, '£' + pads.left(id).toLocaleString('en-GB'));
      if (near) put('q' + id, 'name', a.x + 0.85, -0.55, a.z + 0.85, a.name + (pads.stars(id) ? `\n...and ${pads.stars(id)} stars` : pads.locked(id) ? '\nNeeds a rucksack' : needsBank(pads.price(id)) ? '\nFrom your bank' : ''));
    }
    if (bank.on || Math.hypot(bank.nearest(runner.pos).x - runner.pos.x, bank.nearest(runner.pos).z - runner.pos.z) < 2.6) { const q = bank.nearest(runner.pos); put('bank', 'name', q.x + 0.6, -0.5, q.z + 0.6, 'Pay in'); }
    if (ramps.show > 0 && ramps.last > 0.25) put('air', 'small', runner.pos.x, 2.3, runner.pos.z, `${ramps.last.toFixed(1)}s in the air!`);
    if (favours.now && favours.now.got && !rides.on) put('item', 'small', runner.pos.x, 2.05, runner.pos.z, favours.now.f.item);
    labels.end();
  }

  let last = 0, running = true;
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const real = last ? (now - last) / 1000 : 1 / 60; if (!(real > 0)) return; last = now;
    if (real < 0.5) watchSpeed(real);
    if (title.on) title.step(Math.min(real, 0.2), { player, dog, camera, world, crowd, extras, calm: calmQuery.matches }), light.paint(real, title.hero.pos, false, null, 0); else advance(Math.min(real, 0.2));
    renderer.render(scene, camera.cam);
  }

  // ---------- pausing, turning the phone ----------
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { saver.now(); running = false; controls.letGo(); sound.sleep(); }
    else if (!running) { running = true; last = 0; frames = clock = slowFor = 0; if (sound.ctx) sound.wake(); requestAnimationFrame(frame); }
  });
  let rs = 0; addEventListener('resize', () => { cancelAnimationFrame(rs); rs = requestAnimationFrame(() => { if (document.activeElement instanceof HTMLInputElement) return; camera.resize(); camera.place(); }); });
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());

  camera.place(); advance(1 / 60); world.update(0.5, runner.pos, camera); renderer.render(scene, camera.cam);
  $('loading').remove();
  requestAnimationFrame(frame);
  // For testing only.
  window.WiseWorld = { dog, cat, pets, weather, season, setSeason, map, gym, woods, wolves, lake, match, FISH, get puff() { return puff; }, set puff(v) { puff = v; }, get rescued() { return rescued; }, ware, trouble, football, golf, peel, hire, jobs, food, tube, race, finds, ibay, books, usebtn, STATIONS, light, exits, dressup, indoors, ramps, dash, paint, favours, helmets, HOME, S, state, saver, carry, crowd, cafe, stores, deliveries, home, pads, nextJob, bank, bills, device, shops, mini, goals, title, arrow: () => (extras.arrow.visible ? extras.turn : null), PAD_PLACES, rides, shop, map, setGuide: s => { guide = s; }, runner, dog, cash, camera, renderer, scene, controls, solids, world, get player() { return player; }, advance, draw: () => renderer.render(scene, camera.cam), pause: () => { running = false; }, resume: () => { running = true; last = 0; requestAnimationFrame(frame); }, get fps() { return fps; } };
}

try { start(); } catch (err) {
  console.error(err);
  const l = $('loading'); if (l) l.textContent = "Sorry, this phone or browser can't show 3D games. Try the latest Chrome or Safari.";
}
