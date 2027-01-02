// The three roads out of town. They're all closed for now, each for its own reason.
import * as THREE from './lib/three.min.js';
import { box, tube, ball, paint, at } from './shapes.js';
import { carShapes } from './vehicles.js';
import { signMesh } from './buildings.js';
import { clean } from './things.js';
import { pick } from './crowd.js';

const WORKER = (c = '#ff7a1a') => ({ helmet: '#ffd23f', stripe: '#ffffff', top: c, legs: '#2b3a5e', scarf: '#c8f04a', topStyle: 'vest' }), OFFICER = { helmet: '#f4f7fa', stripe: '#2f5fc9', top: '#22345e', legs: '#1a2444', scarf: '#2f5fc9', topStyle: 'vest' };
// x, z is where you stand to talk; people are [x, z, which way they face, what they wear].
export const EXITS = [
  { id: 'works', city: 'Glimmerton', name: 'Road to Glimmerton', x: 416.6, z: 21, title: 'Roadworks!', why: 'The road to Glimmerton is being dug up.', people: [[419.5, 18.2, -1.5, WORKER()], [419.6, 23.6, -1.7, WORKER('#ffb52e')], [423.6, 25, -2.2, WORKER()]], says: ['Road\'s closed, mate! Mind the hole.', 'Should be done by... some day.', 'Tea break\'s in five minutes.', 'Glimmerton? Not this way, not yet.', 'We found an old teapot down there!'] },
  { id: 'bridge', city: 'Port Bellamy', name: 'Bridge to Port Bellamy', x: 68, z: 61.4, title: 'The bridge is out!', why: 'Port Bellamy is just across the water.', people: [[65.3, 61.9, 2.6, WORKER('#ffb52e')]], says: ['Whoa there! There\'s no middle bit.', 'A very big wave had it.', 'The new piece is coming by boat.', 'Port Bellamy has lovely chips.', 'You can\'t jump it. Don\'t even look at it.'] },
  { id: 'police', city: 'New Harbour', name: 'Road to New Harbour', x: -252.4, z: -21, title: 'Police! Road closed', why: 'Nobody can get to New Harbour today.', people: [[-255.2, -19, 1.5, OFFICER], [-255.4, -23.4, 1.4, OFFICER]], says: ['Road closed. Nothing to see here.', 'Some ducks are crossing. Lots of ducks.', 'New Harbour is that way. But not today.', 'Lovely helmet. Move along, please.', 'Is that your dog? Good dog.'] },
];

const stripes = (len, a, b) => [...Array(6)].map((_, i) => box(len / 6, 0.24, 0.1, i % 2 ? a : b, -len / 2 + (i + 0.5) * len / 6, 0, 0));
const barrier = (len = 2.4, a = '#e8433a', b = '#ffffff') => [...stripes(len, a, b).map(g => g.translate(0, 0.92, 0)), ...stripes(len, b, a).map(g => g.translate(0, 0.56, 0)), ...[-1, 1].flatMap(s => [box(0.09, 1.1, 0.09, '#3a3a44', s * (len / 2 - 0.2), 0.55, 0), box(0.12, 0.08, 0.7, '#3a3a44', s * (len / 2 - 0.2), 0.04, 0)])];
const cone = () => [at(paint(new THREE.ConeGeometry(0.19, 0.6, 9), '#ff7a1a'), 0, 0.34, 0), tube(0.11, 0.14, 0.12, 9, '#ffffff', 0, 0.36, 0), box(0.44, 0.06, 0.44, '#2b2a32', 0, 0.03, 0)];
const policeCar = () => [...carShapes('#f4f7fa'), box(1.56, 0.16, 2.9, '#2f5fc9', 0, 0.56, 0), box(0.9, 0.06, 0.3, '#2b2a32', 0, 1.34, -0.2)];
const post = (x, z, w, y) => [-1, 1].map(s => tube(0.07, 0.07, y, 7, '#8a919c', x + s * (w / 2 - 0.3), y / 2, z));

// Everything that stands still. Called while the town is being built.
export function buildExits(world) {
  const S = world.solids, put = (shapes, x, z, turn = 0) => world.add(shapes, x, z, turn), sign = (lines, x, z, w, bg = '#1f7a4a') => { put(post(0, 0, w, 3.3), x, z); put([box(w + 0.16, 0.66 * lines.length + 0.2, 0.1, '#ffffff', 0, 3.3, 0)], x, z); lines.forEach((text, i) => { const m = signMesh({ text, w, h: 0.66, bg, ink: '#ffffff', size: 34 }); m.position.set(x, 3.3 + (lines.length / 2 - 0.5 - i) * 0.66, z + 0.07); world.scene.add(m); }); };
  // East: roadworks
  for (const z of [16.7, 19.5, 22.5, 25.3]) put(barrier(2.5, '#ff7a1a'), 418.3, z, Math.PI / 2); for (const [x, z] of [[416.6, 16], [415.4, 15.8], [416.8, 26.1], [415.2, 26.3], [420.6, 20.9]]) put(cone(), x, z);
  put([tube(1.9, 1.9, 0.02, 18, '#2a2028', 0, 0.02, 0), tube(2.2, 2.3, 0.1, 18, '#7a5a3a', 0, 0.01, 0), ...[...Array(10)].map((_, i) => ball(0.34, i % 2 ? '#8a6440' : '#74522f', Math.cos(i * 0.63) * 2.2, 0.08, Math.sin(i * 0.63) * 2.2, 1, 0.6, 1, 6))], 422.2, 21.6);
  put([at(paint(new THREE.ConeGeometry(1.7, 1.5, 9), '#8a6440'), 0, 0.72, 0), at(paint(new THREE.ConeGeometry(1.1, 0.9, 8), '#9a7350'), 1.2, 0.42, 0.9)], 424.4, 17.2); put([box(1.8, 0.16, 0.5, '#d79a5c', 0, 0.1, 0), box(1.8, 0.16, 0.5, '#c98d4e', 0.1, 0.26, 0.06), box(1.8, 0.16, 0.5, '#d79a5c', -0.05, 0.42, 0)], 420.8, 26);
  sign(['GLIMMERTON', 'ROAD CLOSED'], 413.6, 14.9, 4.2); for (const [x, z] of [[416.6, 16], [415.4, 15.8], [416.8, 26.1], [415.2, 26.3]]) S.circle(x, z, 0.24);
  // South: the broken bridge
  const B = 68, deck = [];
  for (const s of [-1, 1]) { const x = s * 4.05; deck.push(box(0.3, 0.55, 11.6, '#8a919c', x, 0.1, 58.9), box(0.12, 0.1, 10.8, '#d8433a', x, 1.05, 58.6), box(0.1, 0.08, 10.8, '#d8433a', x, 0.66, 58.6)); for (let i = 0; i < 8; i++) deck.push(box(0.12, 0.9, 0.12, '#b8352e', x, 0.6, 53.6 + i * 1.45)); deck.push(box(0.6, 3.6, 0.6, '#d8433a', x, 1.8, 53.5), box(0.8, 0.2, 0.8, '#fff3d8', x, 3.7, 53.5), ball(0.2, '#ffd23f', x, 3.95, 53.5, 1, 1, 1, 8)); }
  deck.push(box(7.6, 0.24, 0.3, '#d8433a', 0, 3.3, 53.5)); for (let i = 0; i < 9; i++) deck.push(box(0.8, 0.14, 0.5 + (i * 7 % 5) * 0.28, i % 2 ? '#74737e' : '#67666f', -3.55 + i * 0.89, 0.0, 64.6 + (i * 7 % 5) * 0.13, (i % 3 - 1) * 0.16 + 0.1));
  for (let i = 0; i < 3; i++) deck.push(box(0.5, 0.12, 1.7, '#8a919c', -2.4 + i * 2.5, 0.0, 65.8 + i * 0.3, 0.35, 0.3 * (i - 1)));
  deck.push(box(8, 0.5, 9, '#74737e', 0, 0, 77.5), box(8.3, 0.3, 9.2, '#8a919c', 0, -0.15, 77.5)); for (const s of [-1, 1]) deck.push(box(0.12, 0.1, 9, '#d8433a', s * 4.05, 1.25, 77.5)); for (let i = 0; i < 9; i++) deck.push(box(0.8, 0.14, 0.9 + (i * 5 % 4) * 0.25, '#67666f', -3.55 + i * 0.89, 0.12, 72.7 - (i * 5 % 4) * 0.12));
  put(deck, B, 0); for (const x of [65.6, 68, 70.4]) put(barrier(2.2), x, 62.7); put([...post(0, 0, 3.4, 1.9), box(3.5, 0.8, 0.1, '#ffffff', 0, 1.75, 0)], B, 63.2); const m = signMesh({ text: 'BRIDGE OUT', w: 3.3, h: 0.62, bg: '#d8322f', ink: '#ffffff', size: 40 }); m.position.set(B, 1.75, 63.27); world.scene.add(m); for (const x of [64.9, 71.1]) put(cone(), x, 60.6);
  put([box(1.3, 0.5, 2.6, '#f4efe2', 0, 0.2, 0), box(1.1, 0.5, 0.9, '#2f6fc9', 0, 0.65, -0.3), box(1.34, 0.14, 2.64, '#d8433a', 0, 0.4, 0), box(0.9, 0.3, 1.3, '#8a919c', 0, 0.6, 0.8)], 74.9, 66.4, 0.7);           // a little boat
  // West: police
  put(policeCar(), -256.6, -23.6, 0.25); put(policeCar(), -257, -18.6, 2.9); for (const z of [-25.3, -22.5, -19.5, -16.7]) put(barrier(2.5, '#2f5fc9'), -254.1, z, Math.PI / 2); for (const [x, z] of [[-252, -26.3], [-250.6, -26.4], [-252, -15.8], [-250.6, -15.7]]) { put(cone(), x, z); S.circle(x, z, 0.24); }
  sign(['NEW HARBOUR', 'ROAD CLOSED'], -249.4, -27.1, 4.2);
  for (const [x, z, a, b] of [[422, 21, 3, 3], [-256.6, -21, 2.4, 4.5], [68, 58, 4, 5]]) world.shade(x, z, a, b, 0.2);
}

export class Exits {
  constructor(scene, crowd, state, hooks) {
    Object.assign(this, { crowd, state, hooks }); this.t = 0; this.next = 0; this.people = {};
    for (const e of EXITS) this.people[e.id] = e.people.map(([x, z, yaw, look]) => crowd.add(look, x, z, { staff: true, yaw, home: yaw }));
    const lamp = (c, x, y, z, w = 0.36) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, 0.24), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); scene.add(m); return m; };
    const on = (x, z, yaw) => [-0.24, 0.24].map((s, i) => lamp('#3f7fff', x + Math.cos(yaw) * s + Math.sin(yaw) * -0.2, 1.44, z - Math.sin(yaw) * s + Math.cos(yaw) * -0.2, 0.34) && { i }); void on;
    this.blue = [[-256.6, -23.6, 0.25], [-257, -18.6, 2.9]].flatMap(([x, z, yaw], k) => [-0.24, 0.24].map((s, i) => ({ m: lamp('#3f7fff', x + Math.cos(yaw) * s - Math.sin(yaw) * 0.2, 1.44, z - Math.sin(yaw) * s - Math.cos(yaw) * 0.2), i: (i + k) % 2 })));
    this.amber = [16.7, 19.5, 22.5, 25.3].flatMap((z, i) => [{ m: lamp('#ffb52e', 418.3, 1.2, z - 1, 0.2), i: i % 2 }]).concat([65.6, 70.4].map((x, i) => ({ m: lamp('#ffb52e', x, 1.2, 62.7, 0.2), i })));
    // A digger whose arm swings to and fro
    const body = [box(1.7, 0.5, 2.3, '#2b2a32', 0, 0.3, 0), box(1.5, 0.9, 1.9, '#ffc62e', 0, 1.0, -0.2), box(1.0, 1.0, 1.0, '#ffc62e', -0.2, 1.9, -0.1), box(1.04, 0.6, 0.8, '#a9d8e6', -0.2, 1.95, -0.06)], arm = [box(0.3, 0.3, 2.2, '#ffc62e', 0.45, 1.9, 1.5, -0.55), box(0.26, 0.26, 1.7, '#f0b020', 0.45, 1.75, 3.0, 0.85), box(0.7, 0.5, 0.6, '#3a3a44', 0.45, 0.95, 3.5)];
    this.digger = new THREE.Mesh(clean([...body, ...arm]), new THREE.MeshLambertMaterial({ vertexColors: true })); this.digger.position.set(425.2, 0, 21.4); this.digger.rotation.y = -1.5; scene.add(this.digger);
  }
  near(p) { return EXITS.find(e => Math.hypot(p.x - e.x, p.z - e.z) < 5.5); }
  nearestUnseen(p) { return [...EXITS].filter(e => !this.state.exits.has(e.id)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; }
  update(dt, p, outside, calm) {
    this.t += dt; const beat = calm ? 1 : (this.t * 3 | 0) % 2; for (const q of this.blue) q.m.material.color.set(q.i === beat ? '#7fb0ff' : '#1c3a8a'); const slow = calm ? 1 : (this.t * 1.4 | 0) % 2; for (const q of this.amber) q.m.material.color.set(q.i === slow ? '#ffd45a' : '#8a5a14');
    if (!calm) this.digger.rotation.y = -1.5 + Math.sin(this.t * 0.5) * 0.3; if (!outside) return;
    const e = this.near(p); if (!e) { this.at = null; return; }
    for (const q of this.people[e.id]) this.crowd.face(q, Math.atan2(p.x - q.x, p.z - q.z), dt);
    if (this.at !== e) { this.at = e; this.next = 0.2; if (!this.state.exits.has(e.id)) { this.state.exits.add(e.id); this.hooks.seen(e); } }
    if ((this.next -= dt) <= 0) { const q = pick(this.people[e.id]); this.crowd.speak(q, pick(e.says), 3.4); this.crowd.wave(q, 1.4); this.next = 5 + Math.random() * 3; }
  }
}
