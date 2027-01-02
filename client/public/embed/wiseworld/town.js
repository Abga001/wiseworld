// The town outside the square: roads, parked cars, the park, the market, the seafront and where each building goes.
import * as THREE from './lib/three.min.js';
import { box, tube, ball, paint, at, seeded, canvasTexture, nightFade } from './shapes.js';
import { ground, snowy } from './seasons.js';
import { plate } from './rooms.js';
import { buildWoods, woodTrees } from './woods.js';
import { buildLake, lakeTrees, WATER } from './lake.js';
import { buildStands } from './match.js';
import { buildGreen, greenTrees, greenBenches } from './green.js';
import { ALLEYS, cut, OUTER, YARDS, UP, STREETS, ACROSS, DOWN, ENDS, PAVEMENT, PARK, MARKET, PLAZA, MACHINES, BLOCKS, BUILDINGS, ROOMS } from './places.js';
import { flower, stoneWall, cobbles, PETALS } from './world.js';
import { buildingShapes, signMesh } from './buildings.js';
import { parkedCar } from './vehicles.js';
import { clean } from './things.js';
import { buildExits } from './exits.js';
import { windows } from './daylight.js';

const WOOD_D = '#7d4420', HALF_ROAD = 6 - PAVEMENT;

// Smoother, paler slabs for the streets
function paving() {
  const r = seeded(19), tones = ['#c3b6a0', '#b8ab95', '#cdc1ab', '#bfb29b', '#c8bba3'];
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#8b7f6d'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const X = x * 64 + 2, Y = y * 64 + 2;
      g.fillStyle = tones[(r() * 5) | 0]; g.fillRect(X, Y, 60, 60);
      g.fillStyle = 'rgba(255,248,225,.3)'; g.fillRect(X, Y, 60, 3); g.fillRect(X, Y, 3, 60);
      g.fillStyle = 'rgba(70,50,35,.18)'; g.fillRect(X, Y + 57, 60, 3);
      for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? 'rgba(90,70,50,.14)' : 'rgba(255,250,235,.2)'; g.fillRect(X + 5 + r() * 48, Y + 5 + r() * 48, 4, 3); }
    }
  }, { repeat: true });
}
function sand() {
  const r = seeded(41);
  return canvasTexture(128, 128, g => {
    g.fillStyle = '#ecd48f'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 160; i++) { g.fillStyle = ['#f6e3a8', '#dcc07a', '#e4ca84'][i % 3]; g.fillRect(r() * 124, r() * 124, 4, 2); }
  }, { repeat: true });
}

function tarmac() {
  const r = seeded(61);
  return canvasTexture(128, 128, g => { g.fillStyle = '#6c6b76'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 260; i++) { g.fillStyle = ['#75747f', '#63626c', '#6f6e79', '#7b7a85'][i % 4]; g.fillRect(r() * 124, r() * 124, 4, 3); } }, { repeat: true });
}

export function townGround(world) {
  // Patterns line up wherever two patches meet.
  const patch = (list, tex, rep, y, kind) => {
    const mat = ground(new THREE.MeshLambertMaterial({ map: tex }), kind);
    for (const [x0, z0, x1, z1] of list) {
      const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), P = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / rep, -P.getZ(i) / rep);
      world.scene.add(new THREE.Mesh(g, mat));
    }
  };
  const stones = cobbles(), h = HALF_ROAD, W = DOWN[0] - h, E = DOWN[DOWN.length - 1] + h;
  const OUT = [[410, 15, 442, 27]]; patch([...STREETS, ...OUT], paving(), 5, -0.008, 'pave'); patch([MARKET, PLAZA, ...YARDS, ...ALLEYS], stones, 7, -0.006, 'pave');
  // Roads: the long ones first, then the bits that join them up.
  patch([...ACROSS.map(z => [W, z - h, E, z + h]), ...DOWN.flatMap(x => [[x - h, ACROSS[1] + h, x + h, ACROSS[2] - h], [x - h, ACROSS[2] + h, x + h, ACROSS[3] - h]]), ...UP.map(x => [x - h, ACROSS[0] + h, x + h, ACROSS[1] - h]), [E, 17.5, 442, 24.5], [64, 50.5, 72, 64.2]], tarmac(), 4, -0.003, 'road');
  patch([[PARK[0], -1.7, PARK[2], 1.7], [-52.7, PARK[1], -49.3, PARK[3]]], stones, 7, -0.007, 'pave');      // paths through the park
  patch([[-290, 53, 450, 62]], sand(), 4, -0.012, 'sand');
}

// The park pond and the sea share the fountain's water.
export function townWater(world, mat) {
  const wide = (geo, x, z, y) => {
    const P = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) * 0.3, P.getY(i) * 0.3);
    const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); world.scene.add(m); return m;
  };
  (world.ponds ||= []).push(wide(new THREE.CircleGeometry(3.7, 30), POND.x, POND.z, 0.05)); wide(new THREE.CircleGeometry(1, 64).scale(WATER.a, WATER.b, 1), WATER.x, WATER.z, 0.02); wide(new THREE.PlaneGeometry(900, 40), 80, 82, -0.01); wide(new THREE.PlaneGeometry(19, 9), 68, 57.9, -0.009);
}
const POND = { x: -57.6, z: -8 };

// Market stalls. The first sells things you can use; the rest are for show.
export const STALLS = [[33, -5.5], [39, -8.5], [44, -11.2], [39, 6], [33, 3], [45, 1]];
export function stall() {
  const p = [box(2.5, 0.8, 0.8, '#9a5a2e', 0, 0.4, 0), box(2.6, 0.08, 0.95, '#d79a5c', 0, 0.84, 0)];
  for (const x of [-1.2, 1.2]) p.push(box(0.09, 2.1, 0.09, WOOD_D, x, 1.05, 0.38), box(0.09, 2.3, 0.09, WOOD_D, x, 1.15, -0.4));
  for (let i = 0; i < 8; i++) { const c = i % 2 ? '#fff6e4' : '#e0483a', x = -1.35 + (i + 0.5) * 2.7 / 8; p.push(box(2.7 / 8, 0.05, 1.25, c, x, 2.22, 0.05, 0.18), box(2.7 / 8, 0.2, 0.04, c, x, 2.02, 0.66)); }
  for (let i = 0; i < 10; i++) p.push(ball(0.12, ['#ef6a3a', '#ffd23f', '#6ab04a', '#d8322f', '#b06cf0'][(i / 2) | 0], -1 + i * 0.22, 0.96, i % 2 ? 0.16 : -0.12, 1, 1, 1, 6));
  return p;
}
function beachHut(n) {
  const c = ['#e8574a', '#3f8fd0', '#f2b92f', '#4fae7a'][n % 4], p = [];
  for (let i = 0; i < 6; i++) p.push(box(0.34, 1.8, 1.8, i % 2 ? '#fff6e4' : c, -0.85 + i * 0.34, 0.9, 0));
  const roof = new THREE.CylinderGeometry(0.001, 1.6, 0.9, 4); roof.rotateY(Math.PI / 4); p.push(at(paint(roof, c), 0, 2.2, 0)); return p;
}

const ZEBRA = [[-9.5, -21], [11, -21], [39, -21], [0, 21], [0, 47], [37, 47], [-21, -3.5], [21, -1.5], [79.5, 47], [94.5, 47], [68, -6], [93, -21], [-55, -21], [-84, -21], [135, -21], [-98, 21], [135, 21], [-112, 47], [154, 47], [-126, -40], [168, -40], [-24, -69], [60, -69]], LAST = DOWN[DOWN.length - 1];
// White lines, kerbs, crossings and parked cars.
function roads(world, r) {
  const h = HALF_ROAD, line = (x, z, w, d) => world.add([box(w, 0.01, d, '#f0e8d4')], x, z, 0, 0.004);
  const nearCross = (v, list, gap) => list.some(c => Math.abs(v - c) < gap);
  // Kerbs, in short lengths, with gaps where streets meet.
  const kerb = (horizontal, mid, from, to, cross, ends) => {
    for (const side of [-1, 1]) {
      const spans = []; let a = from; for (const c of cross) { const open = ends(c, side); if (open) { spans.push([a, c - h]); a = c + h; } } spans.push([a, to]);
      for (const [p, q] of spans) for (let u = p; u < q - 0.05; u += 7) { const len = Math.min(7, q - u), m = u + len / 2, v = mid + side * h; world.add([box(horizontal ? len : 0.22, 0.09, horizontal ? 0.22 : len, '#d8d0bc', 0, 0.03, 0)], horizontal ? m : v, horizontal ? v : m); }
    }
  };
  ACROSS.forEach((z, i) => kerb(true, z, DOWN[0] - h, LAST + h, DOWN, (x, side) => (side < 0 ? i > 1 || (i === 1 && UP.includes(x)) : i === 0 ? UP.includes(x) : i < 3 || x === 68)));
  DOWN.forEach((x, i) => kerb(false, x, (UP.includes(x) ? ACROSS[0] : ACROSS[1]) - h, ACROSS[3] + h, UP.includes(x) ? ACROSS : ACROSS.slice(1), (z, side) => (side < 0 ? i > 0 || z === -21 : i < DOWN.length - 1 || z === 21)));
  for (let x = 173; x < 419; x += 3) line(x, 21, 1.4, 0.13); for (const z of [17.5, 24.5]) for (let x = 171.5; x < 425; x += 7) world.add([box(7, 0.09, 0.22, '#d8d0bc', 0, 0.03, 0)], x + 3.5, z); for (const x of [204, 245, 273]) for (let i = 0; i < 6; i++) line(x - 1.3 + i * 0.52, 21, 0.28, h * 2 - 0.4); for (let z = 52; z < 62; z += 3) line(68, z, 0.13, 1.4);
  for (const z of ACROSS) for (let x = DOWN[0] + 1; x < LAST; x += 3) if (!nearCross(x, DOWN, 6) && !ZEBRA.some(([a, b]) => b === z && Math.abs(a - x) < 2.2)) line(x, z, 1.4, 0.13);
  for (const x of DOWN) for (let z = (UP.includes(x) ? ACROSS[0] : ACROSS[1]) + 1; z < ACROSS[3]; z += 3) if (!nearCross(z, ACROSS, 6) && !ZEBRA.some(([a, c]) => a === x && Math.abs(c - z) < 2.2)) line(x, z, 0.13, 1.4);
  // Zebra crossings by the gates of the square and the shops
  for (const [x, z] of ZEBRA.filter(q => ACROSS.includes(q[1]))) for (let i = 0; i < 6; i++) line(x - 1.3 + i * 0.52, z, 0.28, h * 2 - 0.4);
  for (const [x, z] of ZEBRA.filter(q => !ACROSS.includes(q[1]))) for (let i = 0; i < 6; i++) line(x, z - 1.3 + i * 0.52, h * 2 - 0.4, 0.28);

  // Parked cars, tight to the kerb. Never in front of a door, a crossing or a corner.
  const doors = [...Object.values(ROOMS).map(q => [q.door, q.z1, 3.4]), ...BUILDINGS.map(b => [b.x, b.z, 2.6]), [-9.5, -15, 2.6], [0, 15, 2.6], [15, -1.5, 2.6], [-15, -3.5, 2.6], [42, 41, 9.5], [74, -6, 2.6], [-27, 2, 9], ...ALLEYS.flatMap(q => [[(q[0] + q[2]) / 2, q[1], 3], [(q[0] + q[2]) / 2, q[3], 3]]), ...MACHINES.map(m => [m.px, m.pz, 2.4])];
  const clear = (x, z) => doors.every(([a, b, gap]) => Math.hypot((x - a) * 1, (z - b) * 0.45) > gap);
  let n = 0;
  const park = (x, z, turn) => {
    const car = parkedCar(n++, r); world.add(car.shapes, x, z, turn); const a = Math.abs(Math.sin(turn)) > 0.5, l = car.long / 2 + 0.06, w = 0.84;
    world.solids.rect(x - (a ? l : w), z - (a ? w : l), x + (a ? l : w), z + (a ? w : l)); world.shade(x + 0.1, z - 0.1, a ? 2.2 : 1.2, a ? 1.2 : 2.2);
  };
  for (const z of ACROSS) for (let x = DOWN[0] + 7.5; x < LAST - 6; x += 4.6) {
    if (nearCross(x, DOWN, 7)) continue; const roll = r(), near = z - h + 1, far = z + h - 1;
    if (roll < 0.5 && clear(x, near) && clear(x, near - 2)) park(x, near, Math.PI / 2); else if (roll > 0.8 && clear(x, far)) park(x, far, -Math.PI / 2);
  }
  for (const x of DOWN) for (let z = (UP.includes(x) ? ACROSS[0] : ACROSS[1]) + 8; z < ACROSS[3] - 7; z += 4.6) {
    if (nearCross(z, ACROSS, 7.5)) continue; const roll = r(), near = x - h + 1, far = x + h - 1;
    if (roll < 0.5 && doors.every(([a, b, g]) => Math.abs(a - near) > 5 || Math.abs(b - z) > g)) park(near, z, 0); else if (roll > 0.8 && doors.every(([a, b, g]) => Math.abs(a - far) > 5 || Math.abs(b - z) > g)) park(far, z, Math.PI);
  }
}

export function buildTown(world, r) {
  const { solids } = world;
  for (const b of BLOCKS) solids.rect(...b);
  const slots = (faces, at2) => MACHINES.filter(m => m.faces === faces && (faces === 's' ? m.z : m.x) === at2).map(m => (faces === 's' ? [m.x - 0.55, m.x + 0.55] : [m.z - 0.55, m.z + 0.55]));

  // Low hedges round the gardens, with gaps for buildings.
  const hedge = (x0, z0, x1, z1) => {
    const bits = cut([x0, z0, x1, z1], ALLEYS.map(q => [q[0] - 0.1, q[1] - 1, q[2] + 0.1, q[3] + 1])); if (bits.length !== 1 || bits[0][0] !== x0 || bits[0][2] !== x1) { for (const b of bits) if (b[2] - b[0] > 0.3) hedge(...b); return; }
    const wide = x1 - x0 > z1 - z0, len = wide ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(len / 8)), step = len / n;
    for (let i = 0; i < n; i++) world.leafy.push(at(paint(new THREE.BoxGeometry(wide ? step : x1 - x0, 0.72, wide ? z1 - z0 : step), '#4d9440', (p, m, q) => p.getY(q) > 0 ? 1.15 : 0.6), wide ? x0 + (i + 0.5) * step : (x0 + x1) / 2, 0.36, wide ? (z0 + z1) / 2 : z0 + (i + 0.5) * step));
  };
  const gaps = (from, to, holes, put) => { let a = from; for (const [p, q] of [...holes.sort((u, v) => u[0] - v[0]), [to, to]]) { if (Math.min(to, p) - a > 0.8) put(a, Math.min(to, p)); a = Math.max(a, q); } };
  const across = (z, x0, x1, front) => gaps(x0, x1, front === undefined ? [] : [...BUILDINGS.filter(b => b.faces === 's' && b.z === front).map(b => [b.x - b.w / 2 - 0.3, b.x + b.w / 2 + 0.3]), ...Object.values(ROOMS).filter(q => q.z1 === front).map(q => [q.x0 - 0.3, q.x1 + 0.3]), ...slots('s', front)], (a, b) => hedge(a, z - 0.35, b, z + 0.35));
  const down = (x, z0, z1, front) => gaps(z0, z1, front === undefined ? [] : [...BUILDINGS.filter(b => b.faces === 'e' && b.x === front).map(b => [b.z - b.w / 2 - 0.3, b.z + b.w / 2 + 0.3]), ...slots('e', front)], (a, b) => hedge(x - 0.35, a, x + 0.35, b));
  across(-27.4, -64, 106, -27); across(-62.6, -64, 106); for (const x of [-63.6, 105.6]) down(x, -62.2, -27.8); across(-75.4, -132, 174, -75); buildGreen(world, r); buildStands(world); buildWoods(world, r, plate); buildLake(world, r, plate); alleys(world, r); down(61.6, -15, 15, 62); down(50.4, -15, 15);
  // The blocks round the outside, with gaps for the shops, houses and station yards
  const yard = (side, v) => YARDS.filter(q => q[side] === v).map(q => (side % 2 ? [q[0], q[2]] : [q[1], q[3]]));
  for (const [x0, z0, x1, z1] of OUTER) {
    const row = (z, side, front) => gaps(x0, x1, [...yard(side, side === 3 ? z1 : z0).filter(q => q[0] >= x0 && q[1] <= x1), ...(front ? [...BUILDINGS.filter(b => b.faces === 's' && b.z === z1).map(b => [b.x - b.w / 2 - 0.3, b.x + b.w / 2 + 0.3]), ...Object.values(ROOMS).filter(q => q.z1 === z1).map(q => [q.x0 - 0.3, q.x1 + 0.3]), ...slots('s', z1)].filter(q => q[0] > x0 - 1 && q[1] < x1 + 1) : [])], (a, b) => hedge(a, z - 0.35, b, z + 0.35));
    row(z0 + 0.4, 1, false); row(z1 - 0.4, 3, true);
    for (const [x, edge, side] of [[x0 + 0.4, x0, 0], [x1 - 0.4, x1, 2]]) gaps(z0 + 0.8, z1 - 0.8, [...yard(side, edge).filter(q => q[0] >= z0 - 1 && q[1] <= z1 + 1), ...BUILDINGS.filter(b => b.faces === 'e' && b.x === edge).map(b => [b.z - b.w / 2 - 0.3, b.z + b.w / 2 + 0.3]), ...slots('e', edge)].filter(q => q[0] > z0 - 1 && q[1] < z1 + 1), (a, b) => hedge(x - 0.35, a, x + 0.35, b));
  }
  // Hedges round the back and sides of each station yard
  for (const [x0, z0, x1, z1] of YARDS) { hedge(x0, z0 - 0.7, x1, z0); if (x0 === 146) hedge(145.3, z0, 146, z1); if (x1 === -104) hedge(-104, z0, -103.3, z1); if (z1 === -45) hedge(x0, z1, x1, z1 + 0.7); }
  across(-14.6, -37.6, -27.4); down(-37.6, -15, -6.6); down(-27.4, -15, -6.6);
  for (const [a, b] of [[50.8, 61.2]]) { across(-14.6, a, b); across(14.6, a, b); }
  for (const [a, b] of [[-64, -27], [-15, 15], [27, 62], [74, 106]]) { across(27.4, a, b); across(40.6, a, b, 41); down(a + 0.4, 27.8, 40.2); down(b - 0.4, 27.8, 40.2); }
  for (const [a, b] of [[-75, -53.6], [-50.4, -27], [-15, 28.4], [31.6, 53]]) down(-132.4, a, b); down(-246.4, -75, -27); down(-246.4, -15, 53); hedge(410.8, 14.25, 442, 14.95); hedge(410.8, 27.05, 442, 27.75); down(410.4, -75, 15); down(410.4, 27, 53); for (const [a, b] of [[-69.9, -48], [-42, -5], [0, 15], [27, 35.6], [41.4, 53]]) down(174.4, a, b); down(296.4, -69.9, -25.6); down(296.4, -22.4, 15); down(296.4, 27, 33); down(296.4, 41, 53); across(-75.4, 296, 410); across(-75.4, -246, -132);
  world.add(stoneWall(-132, 53.2, 0, 53.2, 0.45, r), 0, 0); world.add(stoneWall(-246, 53.2, -132, 53.2, 0.45, r), 0, 0); world.add(stoneWall(296, 53.2, 410, 53.2, 0.45, r), 0, 0); world.add(stoneWall(0, 53.2, 63.7, 53.2, 0.45, r), 0, 0); world.add(stoneWall(72.3, 53.2, 296, 53.2, 0.45, r), 0, 0);

  roads(world, r);

  // Every building, and its signs
  const lit = seeded(8);
  for (const b of BUILDINGS) {
    const e = b.faces === 'e', turn = e ? Math.PI / 2 : 0, { shapes, signs = [] } = buildingShapes(b), fade = { value: 1 };
    // Each building is its own shape, so it can turn see-through when you're behind it.
    const geo = windows(clean(shapes), b.kind === 'office' ? ['#5aa9d6', '#8fd0ea', '#3f6a86', '#a8d8e6', '#7fc4dc', '#b9e6f0', '#4f9a94', '#a6dcd2'] : ['#9fd4e6', '#c4e8f0'], lit, b.kind === 'office'); if (turn) geo.rotateY(turn); geo.translate(b.x, 0, b.z); geo.computeBoundingBox();
    world.scene.add(new THREE.Mesh(geo, snowy(nightFade(new THREE.MeshLambertMaterial({ vertexColors: true }), fade, world.night))));
    world.tall.push({ x0: e ? b.x - b.d : b.x - b.w / 2, x1: e ? b.x : b.x + b.w / 2, z0: e ? b.z - b.w / 2 : b.z - b.d, z1: e ? b.z + b.w / 2 : b.z, high: geo.boundingBox.max.y, fade });
    for (const s of signs) { const m = signMesh(s, fade), c = Math.cos(turn), q = Math.sin(turn); m.position.set(b.x + s.x * c + s.z * q, s.y, b.z - s.x * q + s.z * c); m.rotation.y = turn; world.scene.add(m); }
    world.shade(b.x + (e ? 0.3 : b.w * 0.15), b.z + (e ? -b.w * 0.15 : 0.1), e ? 1.1 : b.w * 0.6, e ? b.w * 0.6 : 0.9);
  }

  // Flowers in the gardens
  const beds = BLOCKS.filter(b => b[0] > -125 && b[2] < 165 && b[2] - b[0] > 3 && b[3] - b[1] > 3);
  for (let i = 0; i < 620; i++) {
    const b = beds[(r() * beds.length) | 0], x0 = b[0], x1 = b[2], z0 = b[1], z1 = b[3];
    world.add(flower(0, 0, 0, r, PETALS[(r() * 6) | 0]), x0 + 1 + r() * (x1 - x0 - 2), z0 + 1 + r() * (z1 - z0 - 2));
  }

  // The park: a pond with ducks, flowers, and a little climbing frame
  const pond = [];
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; pond.push(ball(0.42, i % 3 ? '#b0a791' : '#9a917d', Math.cos(a) * 3.8, 0.1, Math.sin(a) * 3.8, 1.1, 0.6, 1, 6)); }
  for (const [x, z, t] of [[-1.2, 0.6, 0], [1.3, -0.9, 2], [0.3, 1.9, 4]]) pond.push(ball(0.28, '#fffaf0', x, 0.18, z, 1.25, 0.7, 0.9, 8), ball(0.15, t ? '#3a8a5a' : '#fffaf0', x + 0.26, 0.42, z + 0.08, 1, 1, 1, 7), box(0.14, 0.05, 0.1, '#f08a2a', x + 0.42, 0.4, z + 0.12));
  world.add(pond, POND.x, POND.z); solids.circle(POND.x, POND.z, 4.0);
  const play = [box(1.4, 0.12, 1.4, '#e8b23a', 0, 1.3, 0), box(0.9, 0.1, 2.3, '#3f86e0', 0, 0.72, 1.7, 0.56), box(0.08, 0.3, 2.3, '#2f6fc9', -0.45, 0.86, 1.7, 0.56), box(0.08, 0.3, 2.3, '#2f6fc9', 0.45, 0.86, 1.7, 0.56)];
  for (const [x, z] of [[-0.62, -0.62], [0.62, -0.62], [-0.62, 0.62], [0.62, 0.62]]) play.push(tube(0.07, 0.07, 2.3, 7, '#e8433a', x, 1.15, z)); for (let i = 0; i < 4; i++) play.push(box(0.08, 0.08, 1.3, '#4fae7a', -0.72, 0.28 + i * 0.3, 0));
  const top = new THREE.CylinderGeometry(0.001, 1.25, 0.8, 4); top.rotateY(Math.PI / 4); play.push(at(paint(top, '#e8433a'), 0, 2.65, 0)); world.add(play, -44, 8); solids.rect(-44.8, 7.2, -43.2, 10.8); world.shade(-43.8, 8.6, 1.6, 2.2);
  for (let i = 0; i < 110; i++) { const x = -63 + r() * 24, z = -14 + r() * 28; if (Math.hypot(x - POND.x, z - POND.z) > 5 && Math.abs(z) > 2.3 && Math.abs(x + 51) > 2.3) world.add(flower(0, 0, 0, r, PETALS[(r() * 6) | 0]), x, z); }

  // The market: crates of fruit
  for (const [x, z] of [[28.6, 12.6], [48.6, 12.4], [48.4, -4], [29, -13.2], [41.6, 1.8]]) {
    const c = [box(0.8, 0.6, 0.8, '#b97c40', 0, 0.3, 0), box(0.86, 0.08, 0.86, '#8a5a2c', 0, 0.58, 0), box(0.6, 0.5, 0.6, '#c98d4e', 0.1, 0.87, 0, 0, 0.5)];
    for (let i = 0; i < 5; i++) c.push(ball(0.13, ['#ef6a3a', '#6ab04a', '#ffd23f'][i % 3], 0.1 + Math.cos(i * 1.3) * 0.17, 1.15, Math.sin(i * 1.3) * 0.17, 1, 1, 1, 6));
    world.add(c, x, z); solids.rect(x - 0.48, z - 0.48, x + 0.5, z + 0.48); world.shade(x + 0.2, z - 0.2, 0.9);
  }
  plaza(world, r);
  for (const m of MACHINES) { world.add(cashMachine(), m.x, m.z, m.faces === 'e' ? Math.PI / 2 : 0); world.shade(m.x + 0.2, m.z + 0.1, 0.8, 0.7); }
  // The beach beyond the wall: huts, deckchairs and parasols
  buildExits(world);
  for (let i = 0; i < 80; i++) { const x = -244 + i * 8.3 + r(), z = 58.6 + r() * 0.8; if (Math.abs(x - 68) > 11.5) world.add(beachHut(i), x, z); }
  for (let i = 0; i < 88; i++) {
    const x = -246 + i * 7.5 + r() * 2, c = PETALS[i % 6]; if (Math.abs(x - 68) < 12) continue;
    world.add([tube(0.05, 0.05, 1.5, 5, '#f4ead2', 0, 0.75, 0), at(paint(new THREE.ConeGeometry(0.95, 0.45, 8), c), 0, 1.55, 0), box(0.6, 0.06, 1.3, '#fff6e4', 1.1, 0.25, 0, -0.25), box(0.22, 0.065, 1.3, c, 1.1, 0.255, 0, -0.25)], x, 60.8 + r() * 0.8);
  }
}

export const TOWN_BENCHES = [[-46, -3, 0], [-57, 3.2, Math.PI], [-54.4, 8, -Math.PI / 2], [-43, 13.6, Math.PI], [37, 12.9, Math.PI], [-58, 14, Math.PI], [-54, 52.2, Math.PI], [-18, 52.2, Math.PI], [10, 52.2, Math.PI], [48, 52.2, Math.PI], [30.6, -8.8, Math.PI / 2], [78, -13.4, 0], [84.6, -13.4, 0], [103.5, -13.4, 0], [85.3, 9, -Math.PI / 2], [75.2, 10, Math.PI / 2], [86, 52.2, Math.PI], [104, 52.2, Math.PI], [-116, 52.2, Math.PI], [-90, 52.2, Math.PI], [128, 52.2, Math.PI], [148, 52.2, Math.PI], [-37.2, 11, Math.PI / 2], [-118.8, -47.5, Math.PI / 2], [160.8, -47.5, -Math.PI / 2], [-118.8, 32, Math.PI / 2], [160.8, 32, -Math.PI / 2], ...greenBenches];
const lamps = (z, xs) => xs.map(x => [x, z]);
export const TOWN_LAMPS = [...lamps(-16.9, [-60, -44, -30, -14, 3, 32, 46, 60, 76, 90, 104]), ...lamps(17.1, [-56, -40, -8, 8, 36, 54, 76, 96]), ...lamps(-25.1, [-62.5, -48, -33, -0.6, 24.4, 57, 87.5, 99, 111.5]), ...lamps(25.1, [-50, -32, 6, 34, 52, 82, 98]), ...lamps(43.1, [-64, -52, -39.6, -6.4, 6.6, 27.6, 53, 90.8]), ...lamps(50.9, [-60, -36, -6, 20, 58, 90]),
  [-16.9, 6], [16.9, 8], [-25.1, 4.6], [25.1, -11], [-65.9, 3], [63.9, 0], [-16.9, 32], [25.1, 34], [-53.6, -4], [-48.4, 4], [36, -3.6], [46.5, 6.5], [-250.5, -24.9], [-249.5, -17.1], [413, 24.9], [412, 17.1], ...lamps(17.2, [306, 330, 354, 378, 400]), ...lamps(24.8, [300, 342, 366, 390]), [300, -10], [300, 5], [306.6, -26.6], [402.6, 0], ...lamps(17.2, [186, 208, 232, 259, 290]), ...lamps(24.8, [180, 198, 222, 250, 276]), ...lamps(36.6, [190, 218, 242, 266, 286]), ...lamps(-65.2, [184, 222, 244, 258, 292]), ...[-54, -30, -8, 32, 46].map(z => [232.4, z]), [182, -47], [181, 0.6], ...lamps(-73.1, [-112, -88, -64, -41, -18, 6, 30, 54, 82, 106, 133, 148]), ...lamps(-64.9, [-100, -76.5, -40, -12, 16, 44, 70, 90, 122, 150]), ...lamps(-25.1, [-109.5, -90.2, -77.5, 125, 139, 162]), ...lamps(-16.9, [-110, -92, 128, 142, 154]), ...lamps(17.1, [-106, -90, 135, 152]), ...lamps(25.1, [-104, -84, 126, 146]), ...lamps(43.1, [-95, -87, 127, 137.5]), ...lamps(50.9, [-124, -100, -78, 120, 140, 166]), ...[-54, -34, -4, 12, 33].flatMap(z => [[-130.1, z], [172.1, z]]), ...[-36, -8, 10].flatMap(z => [[-121.9, z], [163.9, z]]), ...[-52, -36].flatMap(z => [[-74.1, z], [116.1, z]]), [64.7, 56.5], [71.3, 59.5]].map(([x, z]) => {
  // Every lamp stands right at the kerb, so there's room to drive between it and the hedge.
  const snap = (v, list) => { const c = list.find(q => Math.abs(v - q) > 3.5 && Math.abs(v - q) < 6); return c === undefined ? v : c + Math.sign(v - c) * 3.78; }, a = snap(z, ACROSS);
  return a !== z ? [x, a] : [snap(x, DOWN), z];
});

// The alleyways: brick walls, bins, a washing line, and the odd cat.
function alleys(world, r) {
  ALLEYS.forEach(([x0, z0, x1, z1], k) => {
    const len = z1 - z0 - 1.2, n = Math.round(len / 3), step = len / n, w = x1 - x0;
    for (let i = 0; i < n; i++) { const z = z0 + 0.6 + (i + 0.5) * step; world.add([box(0.2, 1.9, step, i % 2 ? '#a8543c' : '#b05c42', 0, 0.95, 0), box(0.3, 0.1, step, '#d9c9a8', 0, 1.94, 0), box(0.02, 0.06, step, '#8a4030', 0.11, 0.6, 0), box(0.02, 0.06, step, '#8a4030', 0.11, 1.2, 0)], x0 - 0.16, z); world.add([box(0.16, 0.8, step, i % 2 ? '#a8543c' : '#b05c42', 0, 0.4, 0), box(0.26, 0.09, step, '#d9c9a8', 0, 0.84, 0)], x1 + 0.14, z); }
    const bin = c => [tube(0.3, 0.26, 0.75, 10, c, 0, 0.38, 0), tube(0.33, 0.33, 0.08, 10, '#4a4f5c', 0, 0.78, 0), box(0.16, 0.06, 0.06, '#4a4f5c', 0, 0.85, 0)], cat = c => [ball(0.16, c, 0, 0.18, 0, 1, 1, 1.3, 8), ball(0.12, c, 0, 0.38, 0.14, 1, 0.95, 1, 8), box(0.05, 0.08, 0.03, c, 0.06, 0.5, 0.14), box(0.05, 0.08, 0.03, c, -0.06, 0.5, 0.14), tube(0.025, 0.03, 0.36, 5, c, 0, 0.3, -0.24, -0.7), box(0.02, 0.02, 0.02, '#8ff06a', 0.05, 0.4, 0.26), box(0.02, 0.02, 0.02, '#8ff06a', -0.05, 0.4, 0.26)];
    for (let i = 0; i < (len > 20 ? 3 : 2); i++) { const z = z0 + len * (0.22 + i * 0.3); world.add(bin(['#3f7a5a', '#7a7f8c', '#3f6f9a'][(i + k) % 3]), x0 + 0.34, z); world.solids.circle(x0 + 0.3, z, 0.24); world.shade(x0 + 0.5, z, 0.5); }
    world.add(cat(['#22252c', '#f0894a', '#e8e4da'][k % 3]).map(g => g.translate(0, 1.98, 0)), x0 - 0.16, z0 + len * 0.62, 1.2); for (const q of [0.35, 0.8]) { if (len < 20 && q > 0.5) continue; const z = z0 + len * q; world.add([box(w + 0.3, 0.03, 0.03, '#f4f0e6', 0, 2.6, 0), ...[0, 1, 2].map(i => box(0.5, 0.56 - (i % 2) * 0.16, 0.03, ['#ff8fb0', '#8fd0ff', '#ffd23f', '#ffffff'][(i + k) % 4], -w * 0.3 + i * w * 0.3, 2.3, 0)), tube(0.04, 0.04, 2.7, 5, '#7a4a2a', w / 2 + 0.14, 1.35, 0)], (x0 + x1) / 2, z); }
    if (k % 2) world.add([box(0.7, 0.5, 0.6, '#b97c40', 0, 0.25, 0), box(0.5, 0.4, 0.5, '#c98d4e', 0.05, 0.7, 0, 0, 0.4)], x0 + 0.5, z1 - 2.2); if (k % 2) world.solids.rect(x0, z1 - 2.5, x0 + 0.85, z1 - 1.9); void r;
  });
}

// A cash machine, set in a hedge, facing south.
function cashMachine() {
  return [box(1.0, 1.9, 0.7, '#2f6fc9', 0, 0.95, -0.3), box(1.14, 0.36, 0.84, '#1f4a8a', 0, 1.98, -0.28), box(0.5, 0.2, 0.04, '#ffd23f', 0, 1.99, 0.15), box(0.72, 0.5, 0.05, '#1b2430', 0, 1.34, 0.06), box(0.6, 0.38, 0.03, '#8ff0c0', 0, 1.34, 0.09), box(0.78, 0.08, 0.3, '#d8d4cc', 0, 0.94, 0.14, 0.25), box(0.5, 0.05, 0.05, '#1b2430', 0, 0.74, 0.06), box(0.3, 0.02, 0.18, '#7fd08a', 0, 0.72, 0.12)];
}

// The plaza between the office towers: a big shiny apple, and planters to run between.
function plaza(world, r) {
  const S = world.solids, x = 95, z = -5;
  world.add([tube(1.5, 1.7, 0.4, 20, '#c9c0a9', 0, 0.2, 0), ball(1.15, '#e0403a', 0, 1.45, 0, 1, 0.95, 1, 16), ball(0.34, '#b02c28', 0, 2.45, 0, 1, 0.4, 1, 9), tube(0.07, 0.1, 0.6, 6, '#7a4520', 0.05, 2.72, 0, 0, 0, -0.2), ball(0.34, '#56a341', 0.38, 2.86, 0, 1.3, 0.3, 0.7, 8)], x, z); S.circle(x, z, 1.7); world.shade(x + 0.6, z - 0.6, 2.2);
  for (const [a, b, w, d] of [[88, -12.6, 5, 1.2], [98.5, -12.6, 5, 1.2], [78.2, 12.6, 4.6, 1.2], [88.5, 2.6, 4, 1]]) {
    world.add([box(w, 0.5, d, '#d8d0bc', 0, 0.25, 0), box(w - 0.24, 0.06, d - 0.24, '#5a3a22', 0, 0.5, 0)], a, b); S.rect(a - w / 2, b - d / 2, a + w / 2, b + d / 2); world.shade(a + 0.2, b - 0.2, w / 2 + 0.3, d / 2 + 0.35);
    for (let i = 0; i < w * 5; i++) { const u = a - w / 2 + 0.3 + r() * (w - 0.6), v = b - d / 2 + 0.28 + r() * (d - 0.56); if (i % 3) world.add(flower(0, 0.5, 0, r, PETALS[i % 6]), u, v); else world.add([ball(0.24, i % 2 ? '#4d9440' : '#5fae4a', 0, 0.62, 0, 1, 0.9, 1, 6)], u, v); }
  }
}

// Trees: some in stone boxes, some on the park grass, the rest in gardens and along the edges.
export function townTrees(world, r) {
  const list = [[-9.3, -10.9], [9.6, -8.6], [-9.2, 6.4], [11.4, 10.4], [4.2, 11.2], [-11.4, 0.4], [30, 8], [46.5, -7.5], [36, -12.4], [80.5, 4], [90, -9], [100.5, -2], [81, -6.5]].map(([x, z]) => ({ x, z, s: 1, inside: true }));
  for (const [x, z] of [[-61, 5], [-55, 11.4], [-47, 12], [-41, 4], [-45, -11], [-54, -13], [-62, -2.9], [-40.6, -6], [-47.4, -6.6]]) { list.push({ x, z, s: 1 + r() * 0.3 }); world.solids.circle(x, z, 0.3); }
  for (const [x, z] of [[-35.4, -13.4], [-35.6, 4.8], [-35.4, -4.6], [-35.6, 13.2], [53, -14], [52.6, -0.6], [53, 11], [59, 13], [-33.8, -32], [-24.4, -31], [-48, -32], [76, -40],
    [-61, 31], [-55, 33], [-52, 30], [-44, 31], [-13, 31], [-5, 30], [4, 30.4], [13, 32], [29.4, 32], [54, 31.5], [60, 33],
    [-100, -56], [-92, -50], [-84, -56], [-80, -46], [-96, -43], [-110, -42], [126, -56], [134, -50], [141, -57], [122, -46], [152, -40], [-112, -8], [-103, -2], [-96, -10], [-88, -3], [-88, 5], [124, -8], [132, -1], [140, -9], [148, -2], [156, -8], [157, 5], [-98, 32], [-90, 33], [124, 32], [132, 31], [140, 33], [-35.5, -11], [-30, -12], [-60, -56], [-50, -54], [-32, -55], [-18, -54], [3, -56], [15, -53], [28, -55], [44, -54], [60, -55], [84, -54], [98, -56]]) list.push({ x, z, s: 0.95 + r() * 0.3 });
  greenTrees(list, r, world.solids); lakeTrees(list, r, world.solids); woodTrees(list, world.solids);
  for (let i = 0; i < 115; i++) list.push({ x: -250 + i * 5.8 + r() * 2, z: -88.5 - r() * 2.5, s: 1 + r() * 0.5, kind: i < 22 && i % 3 ? 'pine' : undefined });
  for (let i = 0; i < 20; i++) { list.push({ x: -250.5 - r() * 2, z: -74 + i * 6.3, s: 1 + r() * 0.4 }); list.push({ x: 414 + r() * 2, z: -74 + i * 6.3, s: 1 + r() * 0.4 }); }
  return list.filter(t => t.wood || (!(t.x < -246 && Math.abs(t.z + 21) < 9) && !(t.x > 410 && Math.abs(t.z - 21) < 9) && !ALLEYS.some(q => t.x > q[0] - 1.3 && t.x < q[2] + 1.3 && t.z > q[1] && t.z < q[3]) && !(t.x > -53 && t.x < -39 && t.z > 28 && t.z < 41) && !(t.x > 125.8 && t.x < 140.8 && t.z > 28 && t.z < 41)));
}
