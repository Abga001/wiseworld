// Characters: the helmeted people, and Biscuit the dog.
// Each one is a single shape with "bones" inside, so it costs the phone very little to draw.
import * as THREE from './lib/three.min.js';
import { box, tube, ball, pill, paint, at, join, outlineMaterial } from './shapes.js';
import { SETTINGS as S } from './settings.js';

const skinMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 55, specular: '#6b6257' });
const lineMat = outlineMaterial(0.02);

// bones: [name, parent, x, y, z]. parts: [bone name, shape].
export function makeRig(bones, parts, ready) {
  const B = {}, list = [], where = {};
  for (const [name, parent, x, y, z] of bones) {
    const b = new THREE.Bone(); B[name] = b; list.push(b); where[name] = [x, y, z];
    const p = parent ? where[parent] : [0, 0, 0];
    b.position.set(x - p[0], y - p[1], z - p[2]); b.userData.rest = b.position.clone();
    if (parent) B[parent].add(b);
  }
  const geo = ready || join(parts.map(([bone, g]) => {
    const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), k = bones.findIndex(b => b[0] === bone);
    for (let i = 0; i < n; i++) { si[i * 4] = k; sw[i * 4] = 1; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    g.deleteAttribute('uv');
    return g;
  }));
  const root = new THREE.Group(), body = new THREE.SkinnedMesh(geo, skinMat), line = new THREE.SkinnedMesh(geo, lineMat);
  root.add(list[0]); root.add(body); root.add(line);
  root.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(list);
  body.bind(sk); line.bind(sk);
  body.frustumCulled = line.frustumCulled = false;
  return { root, B, geo };
}
const shapes = new Map();          // one shape per look, shared by everyone who wears it

const PERSON = [
    ['root', null, 0, 0, 0], ['body', 'root', 0, 0.5, 0], ['head', 'body', 0, 1.05, 0],
    ['armL', 'body', 0.235, 0.96, 0], ['armR', 'body', -0.235, 0.96, 0],
    ['thighL', 'root', 0.115, 0.5, 0], ['shinL', 'thighL', 0.115, 0.32, 0],
    ['thighR', 'root', -0.115, 0.5, 0], ['shinR', 'thighR', -0.115, 0.32, 0],
    ['scarf1', 'body', 0.07, 1.05, -0.2], ['scarf2', 'scarf1', 0.07, 0.79, -0.24],
  ];

// light = true makes a simpler shape, for crowds.
export function makePerson(look, light = false) {
  const made = light && shapes.get(JSON.stringify(look)); if (made) return new Person(makeRig(PERSON, null, made));
  const HY = 1.35, R = 0.35, n1 = light ? 9 : 14, n2 = light ? 6 : 9;
  // Helmet with a stripe running front to back over the top.
  const helmet = new THREE.SphereGeometry(R, light ? 14 : 24, light ? 10 : 18).toNonIndexed();
  helmet.rotateZ(Math.PI / 2);
  const P = helmet.attributes.position, a = new THREE.Color(look.helmet), b = new THREE.Color(look.stripe), col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i += 3) {
    const xs = [P.getX(i), P.getX(i + 1), P.getX(i + 2)], mx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const my = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, mz = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3, cx = (xs[0] + xs[1] + xs[2]) / 3, round = Math.atan2(mz, cx);
    const c = look.pattern === 'band' ? (my > 0.13 && my < 0.23 ? b : a) : look.pattern === 'check' ? ((Math.floor((round + 4) / (Math.PI / 6)) + Math.floor((my + 1) / 0.117)) % 2 ? b : a) : /plain|spots|star/.test(look.pattern) ? a : look.pattern === 'half' ? (mx < 0 ? b : a) : Math.abs(mx) < 0.108 ? b : a;
    for (let j = i; j < i + 3; j++) c.toArray(col, j * 3);
  }
  helmet.setAttribute('color', new THREE.BufferAttribute(col, 3));
  helmet.translate(0, HY, 0);

  const P2 = light ? 6 : 9, belt = '#7a4520', boot = look.boots || '#2a2430', glove = '#fbf7ee';
  const parts = [
    ['head', helmet],
    ['body', ball(0.27, look.top, 0, 0.82, 0, 0.98, 1.0, 0.82, n1)],
    ['body', ball(0.25, look.legs, 0, 0.56, 0, 0.98, 0.72, 0.84, n1)],
    ['body', at(paint(new THREE.CylinderGeometry(0.262, 0.258, 0.1, 14), belt), 0, 0, 0).scale(1, 1, 0.86).translate(0, 0.64, 0)],
    ['body', box(0.13, 0.12, 0.05, '#f6c33a', 0, 0.64, 0.225)],
    ['body', box(0.12, 0.13, 0.1, '#8f5427', -0.2, 0.6, 0.13, 0, -0.9)],
    ['body', at(paint(new THREE.TorusGeometry(0.175, 0.07, light ? 5 : 7, light ? 9 : 14), look.scarf), 0, 1.045, 0, Math.PI / 2 + 0.06)],
    ['scarf1', box(0.14, 0.27, 0.05, look.scarf, 0.07, 0.92, -0.24)],
    ['scarf2', box(0.14, 0.26, 0.045, look.scarf, 0.07, 0.67, -0.24)],
  ];
  if (look.extra === 'headphones') parts.push(['head', at(paint(new THREE.TorusGeometry(R + 0.03, 0.03, 5, 12, Math.PI), '#ffd23f'), 0, HY, 0)],
    ['head', ball(0.11, '#ffd23f', R + 0.01, HY, 0, 0.55, 1, 1, 8)], ['head', ball(0.11, '#ffd23f', -R - 0.01, HY, 0, 0.55, 1, 1, 8)]);
  const H = (...q) => parts.push(['head', ...q]), T = (...q) => parts.push(['body', ...q]), E = look.extra;
  if (look.pattern === 'spots') for (const [u, v] of [[0.3, 1.1], [1.5, 0.75], [2.7, 1.1], [3.7, 0.7], [4.6, 1.15], [5.6, 0.7], [1.5, 1.45], [4.6, 0.25], [3.5, 0.15], [5.9, 0.15]]) H(ball(0.085, look.stripe, Math.cos(u) * Math.cos(v) * R * 0.86, HY + Math.sin(v) * R * 0.86, Math.sin(u) * Math.cos(v) * R * 0.86, 1, 1, 1, 8));
  if (look.pattern === 'star') for (const [y, z, tip] of [[0.24, 0.24, -0.72], [0.16, -0.31, 0.5]]) for (let i = 0; i < 5; i++) { const k = i * 1.2566, g = paint(new THREE.ConeGeometry(0.05, 0.12, 4), look.stripe); g.translate(0, 0.06, 0); g.rotateZ(k); g.scale(1, 1, 0.45); g.rotateX(tip); g.translate(0, HY + y, z); H(g); }
  if (E === 'ears') for (const s of [-1, 1]) H(at(paint(new THREE.ConeGeometry(0.12, 0.24, 4), look.helmet), s * 0.19, HY + 0.37, 0.02, 0, 0.78, -s * 0.3)), H(at(paint(new THREE.ConeGeometry(0.07, 0.16, 4), '#ffb0c4'), s * 0.19, HY + 0.36, 0.06, 0, 0.78, -s * 0.3));
  if (E === 'mohawk') for (let i = 0; i < 7; i++) { const u = 0.55 + i * 0.36; H(box(0.07, 0.2, 0.13, look.stripe, 0, HY + Math.sin(u) * (R + 0.07), Math.cos(u) * (R + 0.07), Math.PI / 2 - u)); }
  if (E === 'bow') { for (const s of [-1, 1]) H(ball(0.12, '#ff5f8a', s * 0.12 + 0.12, HY + 0.37, 0.05, 1.1, 0.8, 0.5, 8)); H(ball(0.06, '#ffd23f', 0.12, HY + 0.37, 0.08, 1, 1, 1, 7)); }
  if (E === 'antenna') for (const s of [-1, 1]) H(tube(0.018, 0.018, 0.26, 5, '#2b2c33', s * 0.15, HY + 0.43, 0, 0, 0, -s * 0.3)), H(ball(0.065, '#8ff06a', s * 0.19, HY + 0.57, 0, 1, 1, 1, 8));
  if (E === 'crown') { H(tube(0.2, 0.18, 0.1, 12, '#ffc62e', 0, HY + 0.37, 0)); for (let i = 0; i < 6; i++) H(at(paint(new THREE.ConeGeometry(0.06, 0.15, 4), '#ffc62e'), Math.cos(i * 1.047) * 0.17, HY + 0.48, Math.sin(i * 1.047) * 0.17)), H(ball(0.03, i % 2 ? '#e8433a' : '#3f86e0', Math.cos(i * 1.047 + 0.52) * 0.2, HY + 0.37, Math.sin(i * 1.047 + 0.52) * 0.2, 1, 1, 1, 5)); }
  if (E === 'wings') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) H(box(0.05, 0.1, 0.3 - i * 0.06, i % 2 ? '#e8eef4' : '#ffffff', s * (R + 0.05), HY + 0.02 + i * 0.09, -0.08 - i * 0.03, 0.45));
  const Y = look.topStyle;
  if (Y === 'stripes') for (const [y, r] of [[0.74, 0.266], [0.86, 0.272], [0.97, 0.235]]) T(at(paint(new THREE.CylinderGeometry(r, r, 0.05, 14), '#ffffff'), 0, 0, 0).scale(1, 1, 0.84).translate(0, y, 0));
  if (Y === 'zip') T(box(0.035, 0.3, 0.05, '#f6c33a', 0, 0.84, 0.212)), T(box(0.1, 0.03, 0.05, '#2b2c33', 0.13, 0.76, 0.19)), T(box(0.1, 0.03, 0.05, '#2b2c33', -0.13, 0.76, 0.19));
  if (Y === 'number') for (const z of [0.215, -0.215]) T(box(0.2, 0.22, 0.03, '#ffffff', 0, 0.85, z)), T(box(0.045, 0.16, 0.045, '#d8322f', 0, 0.85, z)), T(box(0.12, 0.035, 0.045, '#d8322f', 0, 0.785, z));
  if (Y === 'vest') T(at(paint(new THREE.CylinderGeometry(0.274, 0.274, 0.055, 14), '#f4ff6a'), 0, 0, 0).scale(1, 1, 0.84).translate(0, 0.8, 0)), T(box(0.05, 0.3, 0.05, '#f4ff6a', 0.11, 0.9, 0.18)), T(box(0.05, 0.3, 0.05, '#f4ff6a', -0.11, 0.9, 0.18));
  if (Y === 'suit') { T(at(paint(new THREE.ConeGeometry(0.11, 0.26, 4), '#ffffff'), 0, 0.88, 0.17, Math.PI)); T(box(0.05, 0.2, 0.05, '#c8344a', 0, 0.87, 0.222)); for (const y of [0.72, 0.78]) T(ball(0.02, '#ffd23f', 0.05, y, 0.222, 1, 1, 1, 5)); for (const s of [-1, 1]) T(box(0.06, 0.2, 0.04, '#1a1a24', s * 0.1, 0.9, 0.2, 0, 0, s * 0.4)); }
  if (Y === 'jewels') for (let i = 0; i < 9; i++) T(ball(0.032, ['#ffd23f', '#5fe0f0', '#ff8fb0'][i % 3], Math.sin((i - 4) * 0.27) * 0.27, 0.82 + Math.abs(i - 4) * 0.03 - 0.06, Math.cos((i - 4) * 0.27) * 0.225, 1, 1, 1, 6));
  // A rucksack, with a laptop poking out of the top once there is one.
  if (look.bag) { parts.push(['body', box(0.38, 0.42, 0.2, look.bag, 0, 0.8, -0.31)], ['body', box(0.3, 0.2, 0.08, '#ffc62e', 0, 0.7, -0.44)], ['body', box(0.4, 0.1, 0.22, '#1f4a8a', 0, 1.0, -0.31)], ['body', box(0.06, 0.36, 0.06, look.bag, 0.16, 0.84, 0.2)], ['body', box(0.06, 0.36, 0.06, look.bag, -0.16, 0.84, 0.2)]); if (look.laptop) parts.push(['body', box(0.32, 0.18, 0.05, '#d3d8de', 0, 1.1, -0.35)]); }
  // Visor: a dark band across the front (the front is +z). Nothing is ever shown behind it.
  const visor = new THREE.SphereGeometry(R + 0.014, light ? 10 : 18, light ? 3 : 6, Math.PI * 0.07, Math.PI * 0.86, Math.PI * 0.335, Math.PI * 0.275);
  parts.push(['head', at(paint(visor, '#10131d'), 0, HY, 0)]);
  const glint = new THREE.SphereGeometry(R + 0.02, 5, 2, Math.PI * 0.62, 0.36, Math.PI * 0.385, 0.1);
  parts.push(['head', at(paint(glint, '#7fb6d8'), 0, HY, 0)]);

  for (const [n, s] of [['L', 1], ['R', -1]]) {
    parts.push(
      ['arm' + n, pill(0.082, 0.24, look.top, s * 0.27, 0.78, 0, 0, s * 0.16, P2)],
      ['arm' + n, ball(0.1, glove, s * 0.31, 0.57, 0, 1, 1, 1, n2)],
      ['thigh' + n, pill(0.1, 0.12, look.legs, s * 0.115, 0.42, 0, 0, 0, P2)],
      ['shin' + n, pill(0.092, 0.1, look.legs, s * 0.115, 0.24, 0, 0, 0, P2)],
      ['shin' + n, ball(0.115, boot, s * 0.118, 0.1, 0.035, 0.95, 0.85, 1.35, n2)],
    );
  }
  const rig = makeRig(PERSON, parts); if (light) shapes.set(JSON.stringify(look), rig.geo);
  return new Person(rig);
}

const mix = (a, b, k) => a + (b - a) * k;

class Person {
  constructor({ root, B }) {
    this.root = root; this.B = B;
    this.phase = 0; this.run = 0; this.hold = 0; this.t = 0; this.lean = 0; this.lastYaw = 0;
    this.bounce = 0; this.bounceV = 0; this.scarf = 0; this.scarfV = 0;
    this.onStep = () => {};
    this.sit = 0; this.wave = 0; this.waveFor = 0;
  }
  hello(seconds = 1.6) { this.waveFor = seconds; }
  boing(v = 1.4) { this.bounceV -= v; }

  update(dt, { x, z, yaw, speed, carrying, sitting = false }) {
    const soft = Math.min(dt, 0.03);               // springs stay steady however slow the phone is
    const B = this.B, full = S.player.runSpeed;
    this.t += dt;
    this.root.position.set(x, 0, z); this.root.rotation.y = yaw;

    // 0 = standing, about 0.4 = walking, 1 = running. Blended, never switched.
    this.run = mix(this.run, Math.min(1.15, speed / full), 1 - Math.exp(-dt * 14));
    this.hold = mix(this.hold, carrying ? 1 : 0, 1 - Math.exp(-dt * 16));
    const run = this.run, moving = Math.min(1, run * 3.2);
    const before = Math.floor(this.phase / Math.PI);
    this.phase += speed * dt * Math.PI * 2 / mix(1.0, 1.65, Math.min(1, run));
    if (moving > 0.25 && Math.floor(this.phase / Math.PI) !== before) this.onStep(run);
    const s = Math.sin(this.phase), c = Math.cos(this.phase), swing = moving * mix(0.5, 1.0, run);

    // Lean into turns.
    let dy = yaw - this.lastYaw; this.lastYaw = yaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const turn = dt > 0 ? THREE.MathUtils.clamp(dy / dt * 0.035, -0.28, 0.28) * run : 0;
    this.lean = mix(this.lean, turn, 1 - Math.exp(-dt * 12));

    // A springy squash when things land in the arms.
    this.bounceV += (-this.bounce * 420 - this.bounceV * 20) * soft; this.bounce += this.bounceV * soft;
    const q = THREE.MathUtils.clamp(this.bounce, -0.14, 0.14);
    B.root.scale.set(1 - q * 0.6, 1 + q, 1 - q * 0.6);

    const breathe = Math.sin(this.t * 2.4) * 0.008 * (1 - moving);
    B.root.position.y = Math.abs(c) * 0.075 * swing + breathe;
    B.root.rotation.z = -this.lean;
    B.body.rotation.set(0.24 * run * (1 - this.hold * 0.75), -s * 0.16 * swing, c * 0.05 * swing);
    B.head.rotation.set(-0.16 * run * (1 - this.hold * 0.6) + Math.sin(this.t * 1.3) * 0.02, s * 0.12 * swing, -c * 0.06 * swing + this.lean * 0.5);

    for (const [n, k] of [['L', 1], ['R', -1]]) {
      const leg = s * k;
      B['thigh' + n].rotation.x = -leg * 0.95 * swing;
      B['shin' + n].rotation.x = Math.max(0, -c * k) * 1.5 * swing + 0.12 * run;
      B['arm' + n].rotation.set(mix(leg * 1.15 * swing, -1.02 + c * 0.05 * swing, this.hold), 0, mix(k * (0.1 + 0.18 * run), -k * 0.1, this.hold));
    }

    // Sitting down, and waving hello.
    this.sit = mix(this.sit, sitting ? 1 : 0, 1 - Math.exp(-dt * 11));
    this.waveFor -= dt; this.wave = mix(this.wave, this.waveFor > 0 ? 1 : 0, 1 - Math.exp(-dt * 12));
    if (this.sit > 0.01) for (const n of ['L', 'R']) { B['thigh' + n].rotation.x = mix(B['thigh' + n].rotation.x, -1.5, this.sit); B['shin' + n].rotation.x = mix(B['shin' + n].rotation.x, 1.35, this.sit); B['arm' + n].rotation.x = mix(B['arm' + n].rotation.x, -0.75, this.sit * (1 - this.hold)); }
    if (this.wave > 0.01) { B.armR.rotation.x *= 1 - this.wave; B.armR.rotation.z = mix(B.armR.rotation.z, -2.5 + Math.sin(this.t * 13) * 0.35, this.wave); }

    // The scarf streams out behind and settles when you stop.
    const aim = Math.min(1.35, run * 1.15);
    this.scarfV += ((aim - this.scarf) * 130 - this.scarfV * 11) * soft; this.scarf += this.scarfV * soft;
    const flap = Math.sin(this.t * 17) * 0.16 * run;
    B.scarf1.rotation.set(this.scarf * 0.85 + flap, 0, Math.sin(this.t * 9) * 0.12 * run);
    B.scarf2.rotation.set(this.scarf * 0.3 - flap * 1.6, 0, Math.sin(this.t * 9 - 1) * 0.16 * run);
  }
}

// ------------------------------------------------------------
//  Biscuit
// ------------------------------------------------------------
export class Dog {
  get D() { return S.dog; }
  // Change into another dog (or cat), in the same place.
  become(rig, size = 1) { const old = this.root, home = old && old.parent; Object.assign(this, rig); this.root.scale.setScalar(size); if (old) { this.root.visible = old.visible; if (home) { home.remove(old); home.add(this.root); } old.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.skeleton) o.skeleton.dispose(); }); } }
  constructor(solids, x, z, look) { this.solids = solids; this.pos = new THREE.Vector3(x, 0, z); this.vel = new THREE.Vector3(); this.yaw = 0.9; this.trail = []; this.phase = 0; this.run = 0; this.sit = 0; this.t = 0; this.speed = 0; this.going = false; this.wear(look); }
  wear({ g: gold, d: dark, c: cream, ears, spots } = { g: '#f3b958', d: '#cf7d2c', c: '#fff0d2' }) {
    const parts = [
      ['body', pill(0.155, 0.36, gold, 0, 0.42, 0, Math.PI / 2)], ['body', ball(0.13, cream, 0, 0.38, 0.2, 0.9, 1, 0.8, 8)],
      ['head', ball(0.2, gold, 0, 0.67, 0.34, 1, 0.96, 1, 12)], ['head', ball(0.1, cream, 0, 0.61, 0.5, 1.05, 0.8, 1, 9)],
      ['head', ball(0.048, '#1a1418', 0, 0.645, 0.59, 1.15, 0.9, 1, 7)],
      ['head', ball(0.03, '#1a1418', 0.085, 0.72, 0.505, 1, 1, 1, 6)], ['head', ball(0.03, '#1a1418', -0.085, 0.72, 0.505, 1, 1, 1, 6)],
      ['earL', ears ? box(0.11, 0.2, 0.05, dark, 0.13, 0.9, 0.32) : box(0.055, 0.21, 0.12, dark, 0.2, 0.65, 0.32)], ['earR', ears ? box(0.11, 0.2, 0.05, dark, -0.13, 0.9, 0.32) : box(0.055, 0.21, 0.12, dark, -0.2, 0.65, 0.32)],
      ...(spots ? [['body', ball(0.1, dark, 0.09, 0.47, -0.05, 0.9, 0.9, 1.2, 7)], ['body', ball(0.08, dark, -0.1, 0.45, -0.17, 0.8, 1, 1.1, 7)], ['head', ball(0.09, dark, 0.1, 0.74, 0.4, 1, 1, 0.9, 7)]] : []),
      ['body', at(paint(new THREE.TorusGeometry(0.135, 0.028, 6, 12), '#d8322f'), 0, 0.53, 0.24, 0.9)],
      ['tail', pill(0.04, 0.2, gold, 0, 0.64, -0.36, -0.25)],
    ];
    const legs = [['fl', 0.09, 0.19], ['fr', -0.09, 0.19], ['bl', 0.09, -0.2], ['br', -0.09, -0.2]];
    for (const [n, lx, lz] of legs) parts.push([n, pill(0.052, 0.2, gold, lx, 0.19, lz)], [n, ball(0.062, cream, lx, 0.06, lz + 0.015, 1, 0.8, 1.15, 7)]);
    const rig = makeRig([
      ['root', null, 0, 0, 0], ['body', 'root', 0, 0.4, 0], ['head', 'body', 0, 0.55, 0.26], ['earL', 'head', 0.19, 0.74, 0.32], ['earR', 'head', -0.19, 0.74, 0.32],
      ['tail', 'body', 0, 0.5, -0.32], ...legs.map(([n, lx, lz]) => [n, 'body', lx, 0.35, lz]),
    ], parts);
    this.become(rig);
  }

  step(dt, runner) {
    if (!(dt > 0)) return;
    const D = this.D, P = runner.pos, T = this.trail;
    // Follow the player's footprints, so he can never get stuck behind the fountain.
    const end = T[T.length - 1];
    if (!end || Math.hypot(P.x - end.x, P.z - end.z) > 0.35) T.push({ x: P.x, z: P.z });
    if (T.length > 400) T.shift();
    for (let i = T.length - 1; i > 0; i--) {          // skip ahead if he can cut the corner
      if (T.length - i > 14) break;
      if (Math.hypot(T[i].x - this.pos.x, T[i].z - this.pos.z) < 0.5) { T.splice(0, i); break; }
    }
    const gap = Math.hypot(P.x - this.pos.x, P.z - this.pos.z);
    if (gap > D.startFollowing) this.going = true;
    if (gap < D.followGap) this.going = false;
    let tx = 0, tz = 0;
    if (this.going) {
      let aim = P;
      if (!this.solids.clearLine(this.pos.x, this.pos.z, P.x, P.z, 0.2)) {
        while (T.length > 1 && Math.hypot(T[0].x - this.pos.x, T[0].z - this.pos.z) < 0.35) T.shift();
        aim = T[0] || P;
      } else T.length = 0;
      const dx = aim.x - this.pos.x, dz = aim.z - this.pos.z, d = Math.hypot(dx, dz) || 1;
      const v = Math.min(D.speed * (gap > 5 ? 1.35 : 1), 1.2 + (gap - D.followGap) * 4.5);
      tx = dx / d * v; tz = dz / d * v;
    } else if (gap < 0.62 && gap > 0.001) { tx = (this.pos.x - P.x) / gap * 2.2; tz = (this.pos.z - P.z) / gap * 2.2; }
    const k = 1 - Math.exp(-dt * 12);
    this.vel.x += (tx - this.vel.x) * k; this.vel.z += (tz - this.vel.z) * k;
    const ox = this.pos.x, oz = this.pos.z;
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    this.solids.push(this.pos, 0.18, this.vel);
    this.speed = Math.hypot(this.pos.x - ox, this.pos.z - oz) / dt;
    const facing = this.speed > 0.35 ? Math.atan2(this.vel.x, this.vel.z) : gap > 0.7 ? Math.atan2(P.x - this.pos.x, P.z - this.pos.z) : this.yaw;
    const d = Math.atan2(Math.sin(facing - this.yaw), Math.cos(facing - this.yaw));
    this.yaw += d * (1 - Math.exp(-dt * (this.speed > 0.35 ? 13 : 5)));
  }

  update(dt, runner, aboard = false) {
    const B = this.B; this.t += dt;
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
    this.run = mix(this.run, Math.min(1, this.speed / 4.5), 1 - Math.exp(-dt * 12));
    this.sit = mix(this.sit, aboard || (runner.still > this.D.sitAfter && this.speed < 0.2) ? 1 : 0, 1 - Math.exp(-dt * 8));
    this.phase += this.speed * dt * Math.PI * 2 / 0.95;
    const p = this.phase, r = Math.min(1, this.run * 2), g = this.run, sit = this.sit;
    B.root.position.y = Math.abs(Math.sin(p)) * 0.09 * g;
    B.body.position.y = 0.4 - 0.07 * sit;
    B.body.rotation.x = Math.sin(p) * 0.16 * g - 0.55 * sit;
    B.head.rotation.set(-Math.sin(p) * 0.12 * g + 0.5 * sit - 0.05, Math.sin(this.t * 0.9) * 0.15 * (1 - r), Math.sin(this.t * 0.6) * 0.1 * (1 - r));
    const front = Math.sin(p) * 0.85 * r, back = Math.sin(p + 2.6) * 0.85 * r;
    B.fl.rotation.x = front + 0.5 * sit; B.fr.rotation.x = Math.sin(p + 0.6) * 0.85 * r + 0.5 * sit;
    B.bl.rotation.x = back - 0.9 * sit; B.br.rotation.x = Math.sin(p + 3.2) * 0.85 * r - 0.9 * sit;
    B.earL.rotation.z = 0.15 + Math.abs(Math.sin(p)) * 0.6 * g; B.earR.rotation.z = -B.earL.rotation.z;
    B.tail.rotation.set(-0.35 * g, 0, Math.sin(this.t * (8 + g * 8)) * 0.55);
  }
}
