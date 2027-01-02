// Starts the game and runs it, frame by frame.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { Controls, Solids, Runner, FollowCamera } from './movement.js';
import { World } from './world.js';
import { makePerson, Dog } from './people.js';
import { ROOMS, HOME, inside } from './places.js';
import { Inside, floorName } from './inside.js';
import { Daylight } from './daylight.js';
import { Exits } from './exits.js';
import { DressUp, MIRRORS, buildMirrors, checkLook } from './dressup.js';
import { Ramps, RAMPS, Dash, Paint, Favours, Helmets, HELMETS, clock as timeOf } from './fun.js';
import { Rides, KIT } from './vehicles.js';
import { RidesShop } from './ridesshop.js';
import { Carry, Cash, Extras } from './things.js';
import { Crowd } from './crowd.js';
import { Cafe } from './cafe.js';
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
  for (const [id, v] of Object.entries(saved.when || {})) if (Number.isFinite(v)) state.when[id] = v;
  if (!(state.clock >= 0)) state.clock = S.day.startsAt;
  state.starsSpent = Object.keys(S.home.stars).reduce((n, id) => n + (state.bought.has(id) ? S.home.stars[id] : 0), 0); S.player.runSpeed0 = S.player.runSpeed;
  for (const id of ['bike', 'scooter', 'car']) { if (/^#[0-9a-f]{6}$/i.test((saved.paint || {})[id])) state.paint[id] = saved.paint[id]; const q = (saved.best || {})[id]; if (q && q.t > 0 && q.m >= 0 && q.m <= 2) state.best[id] = { t: q.t, m: q.m }; }
  for (const id of ['gus', 'tess', 'joss', 'bea']) state.favN[id] = Math.max(0, Math.floor(num((saved.favN || {})[id], 0)));
  for (const id of ['electric', 'water', 'internet']) state.bills[id] = !!(saved.bills && saved.bills[id]);
  for (const [id, v] of Object.entries(saved.paid || {})) if (id in S.pads.prices && v > 0) state.paid[id] = Math.min(Math.floor(v), S.pads.prices[id] - 1);
  for (const [id, v] of Object.entries(saved.names || {})) if (id in state.names && typeof v === 'string' && v.trim()) state.names[id] = v.trim().slice(0, S.names.longest);

  const world = new World(scene, solids);
  const runner = new Runner(solids), camera = new FollowCamera(renderer, canvas);
  let player = null;
  const dog = new Dog(solids, 0, 0);
  scene.add(dog.root);

  const screen = new Screen(), sound = new Sound($('sound')), extras = new Extras(scene), labels = new Labels($('labels'));
  const controls = new Controls($('touch'), $('ring'), $('knob'));
  const carry = new Carry(scene, { picked: n => { sound.pick(n); buzz(8); }, landed: inArms => { if (inArms) player.boing(1.1); } });
  const cheer = () => { sound.cheer(); buzz(25); }, dropped = k => { sound.drop(k); buzz(8); };
  const cash = new Cash(scene, state, { cash: (worth, kind) => { screen.addMoney(worth); sound.cash(kind); buzz(5); saver.soon(); } });
  const crowd = new Crowd(scene, solids, camera);

  // ---------- indoors ----------
  const indoors = new Inside(scene, solids, crowd, camera, runner, dog, {
    opened: () => controls.letGo(), leaving: () => { controls.letGo(); saver.soon(); }, passing: () => sound.blip(), about: f => (f === home.floor ? ': your flat' : f > home.floor ? ': to let' : ''),
    left: a => { if (a && a.b !== HOME) { deliveries.left(); for (const q of cash.items) if (q.key && q.z < -100 && q.state !== 'gone') { state.money += q.worth; screen.addMoney(q.worth); q.state = 'gone'; q.key = null; q.gone = true; } cash.items = cash.items.filter(q => !q.gone); } },
    arrived: a => { if (a) { if (a.b !== HOME) deliveries.arrived(); sound.ding(); $('floor').textContent = `${a.b === HOME ? (a.floor === home.floor ? 'Your floor' : a.b.name) : a.b.name}\n${floorName(a.floor)}`; } $('floor').hidden = !a; },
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
  const cafe = new Cafe(scene, solids, carry, cash, crowd, camera, counting('tables'));
  const stores = JOBS.map(([id]) => new Store(id, scene, solids, carry, cash, crowd, state, counting(id)));
  const deliveries = new Deliveries(carry, cash, crowd, { ...counting('parcels'), upstairs: () => goals.add('upstairs') }, indoors), home = new Home(scene, solids);
  const shops = Object.fromEntries(['bank', 'library', 'tech', 'sports'].map(id => [id, new Shop(id, scene, solids, crowd)]));
  const shop = new RidesShop(scene, solids, crowd), runSpeed = S.player.runSpeed;
  const rides = new Rides(scene, solids, runner, state, {
    on: id => { sound.ride(id, true); buzz(15); carry.load = KIT[id].load; $('hopoff').hidden = false; $('hopoff').lastChild.textContent = 'Hop off'; $('bell').hidden = false; $('bell').setAttribute('aria-label', id === 'bike' ? 'Ring the bell' : 'Beep the horn'); },
    off: id => { sound.ride(id, false); carry.load = null; $('hopoff').hidden = $('bell').hidden = true; dog.pos.set(runner.pos.x - Math.sin(runner.yaw) * 0.8, 0, runner.pos.z - Math.cos(runner.yaw) * 0.8); solids.push(dog.pos, 0.18); dog.trail.length = 0; saver.soon(); },
  });
  // Your character, in whichever sneakers you own. Better ones make you faster on foot.
  function dress(look = state.look) {
    const pair = ['kicks1', 'kicks2', 'kicks3'].filter(id => state.bought.has(id)).length, steps = player && player.onStep; if (player) { scene.remove(player.root); player.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.skeleton) o.skeleton.dispose(); }); }
    player = makePerson({ ...look, ...(state.gold && state.helmets.size >= HELMETS.length ? { helmet: '#ffc62e', stripe: '#fff3c4', pattern: 'stripe' } : {}), boots: S.player.sneakerColours[pair], bag: state.bought.has('rucksack') ? '#2f6fc9' : null, laptop: state.bought.has('laptop') }); scene.add(player.root); if (steps) player.onStep = steps; S.player.runSpeed = runSpeed * S.player.sneakers[pair];
  }
  dress();
  const own = (id, atOnce) => {                  // what each thing you buy does
    if (id === 'carry5') carry.limit = Math.max(carry.limit, S.carry.limits[1]);
    else if (id === 'carry8') carry.limit = S.carry.limits[2];
    else if (id.startsWith('kicks')) dress();
    else if (id === 'rucksack') { dress(); if (!atOnce) { shops.sports.sold(id); screen.tell('You\'ve got a rucksack!', 'Now you can carry a laptop.', 6); } }
    else if (id === 'laptop') { dress(); $('laptopbtn').hidden = false; if (!atOnce) { shops.tech.sold(id); screen.tell('You\'ve got a laptop!', 'Tap its button any time. Bills are cheaper online.', 7); } }
    else if (S.home.stars[id]) { const f = +id.slice(-1); if (f > home.floor) { home.settle(f); if (pads) pads.shift(); indoors.labelFlats(f); } if (!atOnce) { state.starsSpent += S.home.stars[id]; screen.tell(f === 3 ? 'Welcome to the penthouse!' : 'You\'ve moved up!', f === 3 ? 'The whole roof terrace is yours.' : 'All your things are here already.', 7); } }
    else if (KIT[id]) { rides.own(id, atOnce && saved.rides && saved.rides[id]); if (!atOnce) { shop.sold(id); screen.tell(`Your ${KIT[id].name.toLowerCase()} is outside!`, 'Stand beside it to hop on.', 6); } }
    else { home.buy(id, atOnce); if (!atOnce && id === 'pc') { shops.tech.sold(id); screen.tell('Your PC is in your flat!', 'Stand by it to use it.', 6); } if (!atOnce && id === 'football') shops.sports.sold(id); }
  };
  const attempt = fn => { try { fn(); } catch { /* that part of the save is damaged: carry on without it */ } };
  let pads = null; indoors.labelFlats(0);
  for (const id of state.bought) own(id, true);
  if (saved.cafe) attempt(() => cafe.restore(saved.cafe)); else { cafe.restore({ counter: 5, trays: [3, 2] }); cafe.firstCustomer(); }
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
  camera.focus.set(runner.pos.x, 0.6, runner.pos.z); dog.pos.set(runner.pos.x + 0.9, 0, runner.pos.z + 0.3); solids.push(dog.pos, 0.18);
  attempt(() => deliveries.restore(saved.parcels, runner.pos));
  if (saved.refund > 0) screen.tell('You have a new job!', `You work at the café now, so £${saved.refund.toLocaleString('en-GB')} spent on it is back in your pocket.`, 10);

  // Money on the floor, plus what people who have already been served still owe you.
  const earned = () => { const o = cash.lying(); for (const part of [cafe.owed(), ...stores.map(s => s.owed())]) for (const [k, q] of Object.entries(part)) { if (o[k]) o[k].sum += q.sum; else o[k] = { ...q }; } return o; };
  const saver = new Saver(() => ({
    money: state.money, bank: state.bank, bills: state.bills, billsIn: Math.round(state.billsIn), ...goals.save(), rep: state.rep, jobs: [...state.jobs], bought: [...state.bought], paid: state.paid, names: state.names, cafe: cafe.save(), parcels: deliveries.save(), lying: earned(), rides: rides.save(), riding: rides.on, paint: state.paint, helmets: [...state.helmets], gold: state.gold, clock: +state.clock.toFixed(3), look: state.look, owned: [...state.owned], exits: [...state.exits], played: Math.round(state.played), when: state.when, favN: state.favN, favour: favours.save(), best: state.best,
    place: !Number.isFinite(runner.pos.x + runner.pos.z + runner.yaw) ? null : { x: +(indoors.at ? indoors.town().x : runner.pos.x).toFixed(2), z: +(indoors.at ? indoors.town().z + (indoors.at.b.faces === 's' ? 0.5 : 0) : runner.pos.z).toFixed(2), yaw: +runner.yaw.toFixed(2) },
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
  const device = new Device(state, bills, { opened: () => { controls.letGo(); sound.wake(); }, findCash: () => { const q = bank.nearest(indoors.town(runner.pos)); guide = { x: q.x, z: q.z, name: 'pay your money in', near: 1 }; } });
  const mat = () => { const q = bank.nearest(indoors.town(runner.pos)); return { x: q.x, y: 0.5, z: q.z, words: 'Stand on a blue mat to pay in', far: true }; };
  // ---------- day and night, closed roads, dressing up ----------
  const light = new Daylight(scene, world, state, indoors.sky);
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
  const paint = new Paint(scene, solids, rides, state, { painted: (id, name) => { goals.add('painted'); sound.wash(); sound.till(); buzz(15); shop.crowd.speak(shop.red, `${name}! Looking sharp.`, 3); saver.now(); }, helmet: () => { dress(); saver.now(); } });
  const helmets = new Helmets(scene, state, indoors, { found: (n, all) => { state.money += S.helmets.pays; screen.addMoney(S.helmets.pays); cheer(); player.boing(1.6); if (n === all) { state.gold = true; state.money += S.helmets.all; screen.addMoney(S.helmets.all); dress(); screen.tell('You found them all!', `Here's £${S.helmets.all}, and a golden helmet of your own.`, 9); } else screen.tell(`Golden helmet! ${n} of ${all}`, `+£${S.helmets.pays}. Keep looking...`, 4); saver.now(); } });
  const nearestFavour = () => { const a = Object.entries(favours.rest).filter(([, t]) => t <= 0).map(([id]) => favours.homeOf(id)).sort((x, y) => Math.abs(x.in.floor - (indoors.at ? indoors.at.floor : 0)) - Math.abs(y.in.floor - (indoors.at ? indoors.at.floor : 0)))[0]; return a ? { ...a, y: 1.8, words: 'See if a neighbour needs help', far: true } : null; };
  const nearestRamp = () => [...RAMPS].sort((a, b) => Math.hypot(a[0] - runner.pos.x, a[1] - runner.pos.z) - Math.hypot(b[0] - runner.pos.x, b[1] - runner.pos.z))[0];
  const side = () => (dash.on ? ['Delivery dash', dash.words(), dash.on.i / 12] : favours.now ? [favours.words(state.names[favours.now.id]), '', favours.now.f.fetch && favours.now.got ? 0.6 : 0.2] : null);
  const ring = () => { if (!rides.on) return; if (rides.on === 'bike') sound.bell(); else sound.horn(rides.on === 'car'); buzz(10); for (const q of crowd.people) if (q.body && Math.hypot(q.x - runner.pos.x, q.z - runner.pos.z) < 7) { q.body.hello(1.4); q.body.boing(1); } };
  $('bell').addEventListener('click', () => { sound.wake(); ring(); }); addEventListener('keydown', e => { if (e.code === 'KeyB' && !e.repeat && !(e.target instanceof HTMLInputElement)) ring(); });
  goals = new Goals({ side, favours: { nearest: nearestFavour }, ramp: nearestRamp, paint: paint.spot, exit: () => { const e = exits.nearestUnseen(indoors.town(runner.pos)); return e ? { x: e.x, z: e.z, y: 1.8, words: `See what's up with the ${e.id === 'bridge' ? 'bridge' : 'road'}`, far: true } : null; }, mirror: () => { const q = indoors.town(runner.pos), m = [...MIRRORS].sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0]; return { x: m.x, z: m.z, y: 1.6, words: 'Find the mirror in a clothing store', far: true }; }, state, cafe, stores, rides, pads, bills, mat, p: runner.pos, here: null, parcels: () => deliveries.stand.filter(b => b && b.state === 'rest').length }, saved, {
    opened: () => { controls.letGo(); sound.wake(); }, changed: () => saver.now(),
    won: pay => { screen.addMoney(pay); cheer(); player.boing(1.5); },
    chapter: (i, ch, next) => screen.tell(next ? `Chapter ${i + 1} done!` : 'You did it all!', `People call you: ${ch.rank}.${next ? ` Next up: ${next.name}.` : ''}`, 7),
  });
  attempt(() => favours.restore(saved.favour));
  // Things you use by standing next to them: your PC, and the library computers.
  let using = null; const usebtn = $('usebtn');
  usebtn.addEventListener('click', () => { if (!using) return; controls.letGo(); sound.wake(); if (using.act) { using.act(); return; } if (using === 'pc') { device.show('pc'); return; } const fee = S.bills.library; if (!bills.due().length || state.money + state.bank < fee) return; const c = Math.min(fee, state.money); state.money -= c; state.bank -= fee - c; sound.till(); saver.soon(); device.show('library'); });
  function usable() {
    const p = runner.pos, pc = PAD_PLACES.pc, friend = favours.near(p), busy = nap || dressup.on || !device.panel.hidden || !paint.panel.hidden || !indoors.panel.hidden || indoors.busy;
    const more = busy ? null : dash.on ? { words: 'Stop the dash', act: () => { dash.stop(); } } : dash.near(p) ? (rides.on ? { words: 'Start the delivery dash', act: () => dash.start() } : { words: 'You need a ride for the dash' }) : friend ? { words: `Help ${state.names[friend.id]}`, act: () => favours.take(friend.id) } : paint.near(p) && Object.keys(rides.list).length ? { words: 'Paint your ride', act: () => paint.show(true) } : dressup.near(p) && !carry.arms.length ? { words: 'Change your look', act: () => { runner.vel.set(0, 0, 0); runner.path = null; dressup.open(dressup.near(p).id); } } : byBed(p) && !(state.bought.has('pc') && Math.hypot(p.x - pc.ix + 0.8, p.z - pc.iz) < 1) ? { words: light.late ? 'Sleep until morning' : 'Nap until evening', act: () => { nap = { t: 0 }; runner.vel.set(0, 0, 0); } } : null;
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
      const news = () => { if (!(saved.refund > 0)) screen.tell(state.rep ? 'Welcome back!' : goals.chapter(), state.rep ? `Next: ${goals.now.title}` : 'Serve coffees, keep your tips, and make a name for yourself.', 5); };
      if (saved.look) news(); else { told = news; dressup.open(); }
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
    if (dash.on) return dash.next();
    const p = runner.pos, tp = indoors.town(p), at = (x, z, words, y = 1.6) => ({ x, y, z, words }), H = carry.holding, inCafe = inside(p, ROOMS.cafe), here = stores.find(s => inside(p, s.room) || (H && H === s.kind));
    if (H === 'bag') return deliveries.nextJob(indoors.at ? tp : p);
    const work = inCafe || H === 'drink' || H === 'cup' ? cafe.nextJob(p) : here ? here.nextJob(p) : null;
    if (H) return work;                                            // finish what you're carrying first
    const same = chase && Math.hypot(chase.x - p.x, chase.z - p.z) < 32 && cash.items.some(q => q.key && q.hx === chase.x && q.hz === chase.z && (q.state === 'floor' || q.state === 'tossed')), money = chase = same ? chase : cash.nearest(p, 14); if (money) return work && /Collect/.test(work.words) ? work : { ...money, y: 0.3, words: 'Collect your money' };
    if (favours.now) return { ...favours.place(), y: 1.8, words: favours.words(state.names[favours.now.id]), far: true };
    const goal = nextGoal(); if (goal && state.rep >= goal.need) { const r = ROOMS[goal.id]; return here && here.id === goal.id ? work : at(r.door, r.z1 - 1, `See the boss at the ${goal.name.toLowerCase()}`); }
    goals.c.here = inCafe ? 'cafe' : (stores.find(s => inside(p, s.room)) || {}).id; const aim = goals.at(); if (aim) return aim; if (goals.now.shop && goals.now.shop === goals.c.here) return null;      // quiet for a moment: wait here for the next customer
    // Something you can afford: worth a trip if it's quiet, or if you've got plenty.
    const buy = state.rep < 4 || goals.won || goals.now.saving ? null : pads.showing.filter(id => !pads.locked(id) && state.money + state.bank >= pads.left(id) * (work ? 1.5 : 1)).sort((a, b) => pads.left(a) - pads.left(b))[0];
    if (buy) { const q = PAD_PLACES[buy]; if (!pads.canPay(buy)) { const b = bank.nearest(tp); return at(b.x, b.z, 'Pay your cash in at the bank mat', 0.5); } return at(q.x, q.z, { flat: 'Spend it on your flat', terrace: 'Spend it on your roof terrace', move: `You can afford the ${q.name.toLowerCase()}!`, market: 'Something for you at the market', kicks: `Get yourself some ${q.name.toLowerCase()}`, rides: `Buy a ${q.name.toLowerCase()} at the rides shop`, sports: `Get a ${q.name.toLowerCase()} at the sports store`, tech: `Get a ${q.name.replace('for your flat', '').trim().replace('Laptop', 'laptop')} at the electronics store` }[q.area], 0.5); }
    if (here && here.hired) return work; if (inCafe && !state.jobs.size) return work; if (work && !inCafe) return work;      // once you've a better job, the café is just for parcels and coffee
    const best = [...state.jobs].pop() || 'cafe', r = ROOMS[best]; return at(r.door, r.z1 - 1, `Back to work at the ${best === 'cafe' ? 'café' : best === 'sneakers' ? 'sneaker store' : 'designer store'}`);
  }

  // ---------- one frame ----------
  let tidy = 0;
  function advance(dt) {
    if (!(dt > 0)) return;                       // two pictures at the very same moment: nothing has moved
    dt = Math.max(dt, 0.001);
    const calm = calmQuery.matches;
    if (dressup.on) {                            // everything waits while you choose
      const yaw = dressup.view(dt, camera, runner.pos, calm); player.update(dt, { x: runner.pos.x, z: runner.pos.z, yaw, speed: 0, carrying: false }); dog.speed = 0; dog.update(dt, { still: 9 }); extras.update(dt, runner, dog, false, null, calm, []); world.update(dt, runner.pos, camera); light.paint(dt, runner.pos, true, null, 0); screen.update(dt, state.money, state.bank); return;
    }
    state.played += dt; light.tick(dt); crowd.quiet = light.late;
    if (nap) { nap.t += dt; const c = indoors.cover; if (!nap.on) { nap.on = true; c.textContent = 'Zzz'; c.classList.add('on'); } if (nap.t > 0.9 && !nap.done) { nap.done = true; light.sleep(); } if (nap.t > 1.5) { c.classList.remove('on'); c.textContent = ''; nap = null; screen.tell(light.hour < 12 ? 'Good morning!' : 'Good evening!', light.hour < 12 ? 'You slept like a log.' : 'The street lamps are on.', 3.5); player.boing(1); saver.now(); } }
    // Small equal steps, so running is the same speed on fast and slow phones.
    const n = Math.max(1, Math.ceil(dt * 60 - 0.01)), h = dt / n;
    if (indoors.busy || nap) { runner.speed = 0; runner.path = null; } else for (let i = 0; i < n; i++) { runner.step(h, controls); if (!rides.on) dog.step(h, runner); }
    indoors.update(dt, calm);
    rides.update(dt, calm); const on = rides.on;
    player.update(dt, { x: runner.pos.x, z: runner.pos.z, yaw: runner.yaw, speed: on ? 0 : runner.speed, carrying: !!on || carry.arms.length > 0, sitting: !!on });
    if (on) { rides.seat(player, dog, dt); if (on !== 'bike' && runner.speed > 5 && Math.random() < dt * 9) extras.puff(runner.pos.x - Math.sin(runner.yaw) * 1.2, runner.pos.z - Math.cos(runner.yaw) * 1.2); } else dog.update(dt, runner);
    const high = ramps.update(dt, runner, indoors.height(runner.pos)); if (high) { player.root.position.y += high; if (on) { dog.root.position.y += high; rides.list[on].g.position.y += high; } } carry.rise = high;
    exits.update(dt, runner.pos, !indoors.at, calm); light.paint(dt, runner.pos, !!indoors.at || Object.values(ROOMS).some(r => inside(runner.pos, r)), on, runner.yaw);
    dash.update(dt, calm); favours.update(dt, runner.pos, on); helmets.update(dt, runner.pos, camera, calm);
    sound.engine(on, runner.speed, dt); shop.update(dt, runner.pos); for (const s of Object.values(shops)) s.update(dt, runner.pos);
    cafe.update(dt, runner); for (const s of stores) s.update(dt, runner); deliveries.update(dt, runner); home.update(dt); crowd.update(dt); pads.update(dt, runner, cash); bank.update(dt, runner); bills.update(dt); device.badge(); usable(); goals.update(dt);
    carry.update(dt, runner, calm, camera, player.phase); cash.update(dt, runner, camera); world.update(dt, runner.pos, camera);

    // The arrow: always there for the first few jobs and whenever you have a parcel, otherwise only when you stand still.
    if (guide && !indoors.at && Math.hypot(guide.x - runner.pos.x, guide.z - runner.pos.z) < (guide.near || 4.5)) guide = null;
    const job = guide ? indoors.lead({ x: guide.x, z: guide.z, y: 1.9, words: `This way: ${guide.name}`, far: true }) : nextJob(), aim = job && job.x !== undefined ? job : null;
    const next = guide ? nextJob() : job; goals.point(runner.pos, next && next.x !== undefined ? next : null);
    const blobs = crowd.people.filter(p => p.body).map(p => [p.x, p.z, 1.1]);
    if (inside(runner.pos, ROOMS.cafe)) cafe.shadows(blobs); for (const s of stores) if (inside(runner.pos, s.room)) s.shadows(blobs); if (indoors.is(HOME, home.floor)) home.shadows(blobs);
    for (const q of Object.values(rides.list)) if (q.id !== on) blobs.length < 50 && blobs.push([q.x, q.z, S.rides[q.id].size * 1.5 + 0.9]);
    extras.update(dt, runner, dog, carry.arms.length > 0 && !on, aim, calm, blobs);
    screen.showJob(aim ? aim.words : job && job.x === undefined ? job.words : null); screen.showRep(state.rep, nextGoal(), state.rep - state.starsSpent); map.draw({ ...(({ x, z }) => ({ x, z }))(indoors.town(runner.pos)), yaw: runner.yaw }, aim || (job && job.x !== undefined ? job : null), ['cafe', ...state.jobs], Object.values(rides.list).filter(q => q.id !== on)); mini.draw(dt, runner.pos, runner.yaw, aim || (job && job.x !== undefined ? job : null), Object.values(rides.list).filter(q => q.id !== on), !map.panel.hidden || !device.panel.hidden || !goals.panel.hidden || !!indoors.at || !paint.panel.hidden || !indoors.panel.hidden);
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
      if (style === 'say') { if (text.length > 28) { let line = ''; const lines = []; for (const w of text.split(' ')) { if (line && (line + ' ' + w).length > 24) { lines.push(line); line = w; } else line = line ? line + ' ' + w : w; } text = [...lines, line].join('\n'); } const half = Math.min(camera.w / 2, Math.max(...text.split('\n').map(t => t.length)) * 4.9 + 16); page.x = Math.max(half, Math.min(camera.w - half, page.x)); page.y = Math.max(232, page.y); }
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
    if (runner.still > 1 && state.names.player !== S.names.first.player) put('me', 'name', runner.pos.x, -0.42, runner.pos.z, state.names.player);
    if (rides.close && !rides.on) { const q = rides.list[rides.close.id]; put('ride', 'small', q.x, 1.6, q.z, `Hop on the ${KIT[q.id].name.toLowerCase()}`); }
    if (runner.still > 1 && !rides.on) put('dog', 'name', dog.pos.x, -0.42, dog.pos.z, state.names.dog);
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
  window.WiseWorld = { light, exits, dressup, indoors, ramps, dash, paint, favours, helmets, HOME, S, state, saver, carry, crowd, cafe, stores, deliveries, home, pads, nextJob, bank, bills, device, shops, mini, goals, title, arrow: () => (extras.arrow.visible ? extras.turn : null), PAD_PLACES, rides, shop, map, setGuide: s => { guide = s; }, runner, dog, cash, camera, renderer, scene, controls, solids, world, get player() { return player; }, advance, draw: () => renderer.render(scene, camera.cam), pause: () => { running = false; }, resume: () => { running = true; last = 0; requestAnimationFrame(frame); }, get fps() { return fps; } };
}

try { start(); } catch (err) {
  console.error(err);
  const l = $('loading'); if (l) l.textContent = "Sorry, this phone or browser can't show 3D games. Try the latest Chrome or Safari.";
}
