// The café: the building, customers, and the staff you work with. You're a waiter here: you carry coffees and keep your tips.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { box, tube, ball, paint, at, seeded, canvasTexture } from './shapes.js';
import { Copies, clean, gapTo } from './things.js';
import { pot } from './world.js';
import { addSign, fadeSign } from './rooms.js';
import { FRIENDS, Worker, pick } from './crowd.js';

const C = S.cafe;

// ---------- where everything stands (metres) ----------
const TRAYS = [{ x: -3.25, z: -38.4 }, { x: -4.75, z: -38.4 }], MACHINES = [{ x: -1.75, z: -38.4 }, { x: -6.25, z: -38.4 }];
const COUNTER = { x: -4.2, z: -34.75, hw: 2.0, hd: 0.45 }, STOCK = { x: -3.15, z: -34.75, hw: 0.75, hd: 0.45 };
const TILL = { x: -5.4, z: -35.85 }, SINK = { x: -0.6, z: -32.6, hw: 0.45, hd: 0.7 };
const QUEUE = [...Array(C.queueLength)].map((_, i) => ({ x: -5.4, z: -33.6 + i * 0.98 }));
const TABLES = { table1: [-8.4, -34], table2: [-2.9, -30.3], table3: [-8.1, -30.9], table4: [-9.9, -37.2], table5: [-15.4, -35.6], table6: [-15.6, -30.7], table7: [-17.5, -42.4], table8: [-11.5, -42.4] };
export const STAND = { x: -5.6, z: -27.9 };      // takeaway parcels
const DOOR = { x: -9.5, z: -27 };
export const COFFEE = { x: -0.62, z: -29 }, TILL_FRONT = { x: -5.4, z: -33.5 };

// ---------- looks ----------
const STAFF = {
  poppy: { helmet: '#f8a6c4', stripe: '#fff3f7', top: '#ffd049', legs: '#3c62c0', scarf: '#9fe0c0' },
  milo: { helmet: '#2f7f58', stripe: '#fff3dc', top: '#f4efe2', legs: '#3b2a20', scarf: '#2f7f58' },
  nina: { helmet: '#fff3dc', stripe: '#2f7f58', top: '#f4efe2', legs: '#3b2a20', scarf: '#2f7f58', pattern: 'half' },
};

const LINES = { thanks: ['Ta very much!', 'Lovely, that.', 'Smashing!', 'Just the job.', 'Ooh, proper coffee.'],
  red: ['Zero to latte in three seconds!'], tess: ['Coffee in, code out.'], joss: ['Best bit of my shift!'], gus: ['That\'ll hold me together.'], bea: ['Put me down for a meeting. With cake.'],
  poppy: ['Morning! Tables are waiting.', 'Keep those tips, love!', 'Parcels by the door want taking out.', 'You\'re a natural!', 'Mind the steam!', 'Busy today, isn\'t it?', 'I could hug that machine.'] };

const WOOD = '#8a4f2a', WOOD_L = '#c98a4f', CREAM = '#f3e9cf', GREEN = '#2f7f58', GREEN_L = '#3a9168', DARK = '#3b2417';
const lambert = new THREE.MeshLambertMaterial({ vertexColors: true });

export class Cafe {
  constructor(scene, solids, carry, cash, crowd, camera, hooks) {
    Object.assign(this, { scene, solids, carry, cash, crowd, camera, hooks });
    this.trays = [[], []]; this.making = [0, 0]; this.stock = []; this.guests = []; this.queue = []; this.nextIn = 0; this.time = 0;
    this.build(); this.furnish();
    this.tables = Object.entries(TABLES).map(([id, [x, z]]) => { solids.rect(x - 1.05, z - 0.5, x + 1.05, z + 0.5); return { id, x, z, cups: [], guest: null, dirtyFor: 0, claimed: false }; });
    this.tableCopies = new Copies(scene, this.tableShape(), 8);
    this.hire();
  }

  // ------------------------------------------------ the building
  mesh(shapes, parent = this.scene) { const m = new THREE.Mesh(clean(shapes), lambert); parent.add(m); return m; }

  wallShapes(len, r) {                        // a tall striped wall, facing south, starting at 0
    const p = [box(len, 2.5, 0.2, '#256547', len / 2, 1.25, -0.08)], n = Math.round(len / 0.5), w = len / n;
    for (let i = 0; i < n; i++) p.push(box(w, 1.95, 0.05, i % 2 ? GREEN : GREEN_L, (i + 0.5) * w, 1.5, 0.045));
    p.push(box(len, 0.56, 0.1, WOOD, len / 2, 0.28, 0.06), box(len, 0.07, 0.15, '#a8683a', len / 2, 0.58, 0.07), box(len + 0.02, 0.12, 0.34, '#e9dcbc', len / 2, 2.52, 0));
    for (let i = 0; i < len / 1.0 - 0.5; i++) p.push(box(0.05, 0.5, 0.03, DARK, i + 0.5, 0.28, 0.115));
    void r; return p;
  }
  windowShapes(x, y = 1.55) { return [box(1.5, 1.1, 0.08, WOOD, x, y, 0.1), box(0.62, 0.43, 0.04, '#dff3f6', x - 0.34, y + 0.24, 0.14), box(0.62, 0.43, 0.04, '#f4fbf3', x + 0.34, y + 0.24, 0.14), box(0.62, 0.43, 0.04, '#bfe4ee', x - 0.34, y - 0.24, 0.14), box(0.62, 0.43, 0.04, '#dff3f6', x + 0.34, y - 0.24, 0.14), box(1.7, 0.08, 0.24, '#a8683a', x, y - 0.58, 0.16)]; }
  shelfShapes(x, y) {
    const p = [box(1.9, 0.07, 0.3, '#a8683a', x, y, 0.2)], tones = ['#fff3dc', '#ef6a3a', '#ffd23f', '#5a9fd0', '#8a5a3a', '#e0402f'];
    for (let i = 0; i < 6; i++) p.push(tube(0.09, 0.09, 0.22 + (i % 3) * 0.05, 7, tones[(i * 5 + (y * 10 | 0)) % 6], x - 0.75 + i * 0.3, y + 0.15 + (i % 3) * 0.025, 0.2)); return p;
  }
  lowWall(x0, z0, x1, z1) {
    const lx = Math.abs(x1 - x0) || 0.26, lz = Math.abs(z1 - z0) || 0.26, x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    return [box(lx, 0.5, lz, '#2f7f58', x, 0.25, z), box(lx + 0.03, 0.12, lz + 0.03, CREAM, x, 0.3, z), box(lx + 0.1, 0.09, lz + 0.1, WOOD_L, x, 0.54, z)];
  }

  build() {
    // Green and cream tiles
    const r = seeded(17), tiles = canvasTexture(128, 128, g => {
      for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
        g.fillStyle = (x + y) % 2 ? '#3f8a66' : '#efe6cd'; g.fillRect(x * 64, y * 64, 64, 64);
        for (let i = 0; i < 26; i++) { g.fillStyle = (x + y) % 2 ? (i % 2 ? '#357a59' : '#4d9a74') : (i % 2 ? '#e2d6b6' : '#fbf5e3'); g.fillRect(x * 64 + r() * 60, y * 64 + r() * 60, 4, 3); }
        g.fillStyle = 'rgba(40,30,20,.28)'; g.fillRect(x * 64, y * 64, 64, 2); g.fillRect(x * 64, y * 64, 2, 64);
      }
    }, { repeat: true });
    const floorMat = new THREE.MeshLambertMaterial({ map: tiles });
    const floor = (x0, z0, x1, z1) => {
      const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0.006, (z0 + z1) / 2), P = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / 1.7, -P.getZ(i) / 1.7);
      const m = new THREE.Mesh(g, floorMat); this.scene.add(m); return m;
    };
    floor(-12, -39, 0, -27);
    floor(-22, -39, -12, -27); floor(-22, -45, 0, -39);

    // Tall walls on the two far sides
    const north = this.north = new THREE.Group(), west = this.west = new THREE.Group(); north.position.z = -45; west.position.x = -22; this.scene.add(north, west);
    const a = this.mesh([...this.wallShapes(12), ...this.windowShapes(3.2), ...this.shelfShapes(6.1, 1.35), ...this.shelfShapes(6.1, 1.9), ...this.menuShapes(9.1), ...this.shelfShapes(11, 1.75)], north); a.position.x = -12;
    const a2 = this.mesh([...this.wallShapes(10), ...this.windowShapes(2.6), ...this.windowShapes(6.6)], north); a2.position.x = -22;
    const turn = m => { m.rotation.y = Math.PI / 2; return m; };
    const b = turn(this.mesh([...this.wallShapes(12), ...this.windowShapes(3), ...this.windowShapes(8.6), ...this.shelfShapes(5.8, 1.7)], west)); b.position.z = -27;
    const b2 = turn(this.mesh([...this.wallShapes(6), ...this.windowShapes(3)], west)); b2.position.z = -39;
    // Knee-high walls on the two near sides, and the doorway.
    const door = 1.2;
    this.mesh([...this.lowWall(DOOR.x + door, -27, 0.13, -27), ...this.lowWall(0, -39, 0, -27), ...this.lowWall(-12.1, -27, DOOR.x - door, -27), box(2.3, 0.03, 0.7, '#b0443a', DOOR.x, 0.02, -27.1), box(2.0, 0.035, 0.5, '#d86a4a', DOOR.x, 0.02, -27.1)]);
    this.mesh([...this.lowWall(-22, -27, -12.1, -27), ...this.lowWall(0, -45, 0, -39)]);
    // A low screen behind the coffee machines
    this.mesh([box(7.4, 1.35, 0.16, GREEN, -3.6, 0.675, -38.99), box(7.5, 0.09, 0.26, WOOD_L, -3.6, 1.38, -38.99)]);
    const R = (x0, z0, x1, z1) => this.solids.rect(x0, z0, x1, z1);
    R(DOOR.x + door, -27.15, 0.4, -26.85); R(-22.4, -27.15, DOOR.x - door, -26.85); R(-0.15, -46, 0.4, -26.9);
    R(-22.6, -46, -21.86, -26.9); R(-23, -46.4, 0.4, -44.85); R(-7.3, -39.1, 0, -38.8);

    // The sign and awning over the door. It fades if you stand behind it.
    this.sign = addSign(this.scene, DOOR.x, -26.95, { rail: WOOD, sign: '#1f5c3f', signInk: '#fff1cf', awning: ['#36a063', '#fff6e4'] }, 'CAFÉ', 50);
  }

  menuShapes(x) {
    const p = [box(1.7, 1.15, 0.08, WOOD_L, x, 1.6, 0.1), box(1.54, 1.0, 0.04, '#22302a', x, 1.6, 0.14)];
    for (let i = 0; i < 5; i++) p.push(box(0.7 + (i % 2) * 0.16, 0.05, 0.02, i ? '#f4eeda' : '#ffd23f', x - 0.26, 1.96 - i * 0.18, 0.17), box(0.2, 0.05, 0.02, '#9fe0a8', x + 0.55, 1.96 - i * 0.18, 0.17)); return p;
  }

  tableShape() {
    const p = [tube(0.56, 0.56, 0.07, 16, '#d79a5c', 0, 0.72, 0), tube(0.5, 0.5, 0.01, 16, '#e6b077', 0, 0.76, 0), tube(0.07, 0.07, 0.66, 7, '#33251f', 0, 0.35, 0), tube(0.3, 0.34, 0.07, 10, '#33251f', 0, 0.035, 0)];
    for (const x of [-0.84, 0.84]) p.push(tube(0.23, 0.23, 0.1, 11, '#d8392f', x, 0.45, 0), tube(0.05, 0.05, 0.4, 6, '#33251f', x, 0.2, 0), tube(0.18, 0.2, 0.05, 9, '#33251f', x, 0.025, 0)); return clean(p);
  }
  machineShapes() {
    return [box(1.3, 0.88, 0.85, WOOD, 0, 0.44, 0), box(1.36, 0.07, 0.92, WOOD_L, 0, 0.9, 0), box(1.1, 0.78, 0.62, '#d8392f', 0, 1.32, -0.04), box(1.0, 0.1, 0.56, '#f4efe2', 0, 1.75, -0.04), box(0.94, 0.4, 0.04, '#2b2025', 0, 1.24, 0.28),
      box(0.16, 0.12, 0.16, '#cfc8ba', -0.24, 1.36, 0.34), box(0.16, 0.12, 0.16, '#cfc8ba', 0.24, 1.36, 0.34), ball(0.045, '#8ff06a', 0.42, 1.58, 0.29, 1, 1, 1, 6), ball(0.045, '#ffd23f', 0.28, 1.58, 0.29, 1, 1, 1, 6), box(1.0, 0.05, 0.3, '#8f8a80', 0, 0.96, 0.24)];
  }
  trayShapes() { return [box(1.3, 0.8, 0.85, WOOD, 0, 0.4, 0), box(1.36, 0.06, 0.92, WOOD_L, 0, 0.83, 0), box(1.14, 0.04, 0.72, '#b9b6ae', 0, 0.875, 0), box(1.04, 0.03, 0.62, '#d9d6ce', 0, 0.89, 0)]; }

  furnish() {
    const put = (shapes, x, z) => shapes.map(g => g.translate(x, 0, z)), all = [], r = seeded(8);
    all.push(...put(this.machineShapes(), MACHINES[0].x, MACHINES[0].z), ...put(this.trayShapes(), TRAYS[0].x, TRAYS[0].z));
    // Counter, till, cakes and the metal shelf where coffees wait
    const c = [box(4.0, 0.84, 0.82, WOOD, 0, 0.42, 0), box(4.14, 0.08, 1.0, '#dca066', 0, 0.88, 0)];
    for (let i = 0; i < 8; i++) c.push(box(0.4, 0.58, 0.04, '#a4602f', -1.75 + i * 0.5, 0.44, 0.42));
    c.push(box(1.5, 0.03, 0.72, '#d9d6ce', 1.05, 0.935, 0));
    c.push(box(0.5, 0.22, 0.42, '#f0cf55', -1.25, 1.03, 0), box(0.4, 0.26, 0.06, '#2b2c33', -1.25, 1.26, 0.1, -0.35), box(0.32, 0.05, 0.16, '#c9a437', -1.25, 1.15, -0.12));
    c.push(tube(0.3, 0.2, 0.05, 12, '#fffaf0', -0.2, 0.95, 0)); for (let i = 0; i < 6; i++) { const a = i * 1.05; c.push(ball(0.1, i % 2 ? '#e0a050' : '#f0b8c8', -0.2 + Math.cos(a) * 0.15, 1.03, Math.sin(a) * 0.15, 1, 0.75, 1, 7)); } c.push(ball(0.1, '#e8b468', -0.2, 1.13, 0, 1, 0.75, 1, 7));
    all.push(...put(c, COUNTER.x, COUNTER.z));
    const s = [box(0.86, 0.84, 1.36, WOOD, 0, 0.42, 0), box(0.94, 0.07, 1.46, '#e9e4d6', 0, 0.87, 0), box(0.62, 0.03, 0.86, '#7fc4d8', -0.04, 0.905, 0), box(0.07, 0.3, 0.07, '#b9b6ae', 0.34, 1.04, 0), box(0.3, 0.06, 0.06, '#b9b6ae', 0.22, 1.18, 0)];
    all.push(...put(s, SINK.x, SINK.z));
    for (const [x, z] of [[-0.55, -27.6], [-11.4, -27.6], [-0.55, -36.4]]) all.push(...put(pot(r), x, z));
    this.mesh(all);
    all.length = 0; all.push(...put(this.machineShapes(), MACHINES[1].x, MACHINES[1].z), ...put(this.trayShapes(), TRAYS[1].x, TRAYS[1].z));
    for (const [x, z] of [[-21.3, -27.7], [-21.3, -44.2], [-0.7, -44.2], [-6.5, -44.2]]) all.push(...put(pot(r), x, z));
    // The staff coffee pot, by the east wall
    all.push(...put([box(0.7, 0.78, 0.7, WOOD, 0, 0.39, 0), box(0.78, 0.07, 0.78, WOOD_L, 0, 0.81, 0), tube(0.17, 0.2, 0.36, 9, '#d8392f', 0, 1.03, 0), tube(0.06, 0.06, 0.08, 6, '#2b2025', 0, 1.25, 0), box(0.05, 0.2, 0.05, '#2b2025', 0.23, 1.05, 0), tube(0.08, 0.06, 0.13, 7, '#fbf6ea', -0.22, 0.91, 0.2)], COFFEE.x, COFFEE.z)); this.solids.rect(COFFEE.x - 0.4, COFFEE.z - 0.4, 0, COFFEE.z + 0.4);
    // The takeaway stand by the door, where deliveries wait
    all.push(...put([box(1.5, 0.74, 0.62, '#2f7f58', 0, 0.37, 0), box(1.6, 0.07, 0.72, WOOD_L, 0, 0.77, 0), box(1.1, 0.4, 0.03, '#fff1cf', 0, 0.42, 0.32), box(0.7, 0.07, 0.02, '#1f5c3f', 0, 0.5, 0.34), box(0.5, 0.07, 0.02, '#1f5c3f', 0, 0.36, 0.34)], STAND.x, STAND.z));
    this.mesh(all); this.solids.rect(STAND.x - 0.8, STAND.z - 0.36, STAND.x + 0.8, STAND.z + 0.5);

    const solid = (o, hw, hd) => this.solids.rect(o.x - hw, o.z - hd, o.x + hw, o.z + hd);
    this.solids.rect(-7.0, -38.95, 0, -37.95); solid(COUNTER, 2.05, 0.48); this.solids.rect(SINK.x - 0.48, SINK.z - 0.72, 0, SINK.z + 0.72);
    this.furniture = [[COUNTER.x - 1.1, COUNTER.z, 2.3], [COUNTER.x + 1.1, COUNTER.z, 2.3], [SINK.x, SINK.z, 1.9], [-0.55, -27.6, 1], [-11.4, -27.6, 1]];

  }

  // ------------------------------------------------ places for things
  onTray(k, n) { const t = TRAYS[k]; return { x: t.x - 0.39 + (n % 4) * 0.26, y: 0.905 + (n / 8 | 0) * S.carry.drinkHeight, z: t.z + ((n / 4 | 0) % 2 ? -0.15 : 0.15) }; }
  onCounter(n) { return { x: STOCK.x - 0.48 + (n % 4) * 0.32, y: 0.95 + (n / 8 | 0) * S.carry.drinkHeight, z: STOCK.z + ((n / 4 | 0) % 2 ? -0.16 : 0.16) }; }
  onTable(t, n) { return { x: t.x + [-0.2, 0.16, -0.02][n % 3], y: 0.765 + (n / 3 | 0) * 0.17, z: t.z + [0.1, 0.14, -0.2][n % 3], yaw: n }; }
  freeTable() { const f = this.tables.filter(t => !t.guest && !t.cups.length); return f.length ? pick(f) : null; }

  // ------------------------------------------------ customers
  invite() {
    const h = this.crowd.hidden(-9.5, -25, 45); if (!h) return;
    const n = Math.random(); this.join(this.crowd.someone(h[0], h[1]), n < 0.5 ? 1 : n < 0.85 ? 2 : 3);
  }
  join(c, want) { Object.assign(c, { doing: 'coming', want: Math.min(C.biggestOrder, want), t: 0, wait: 0, slot: -1, table: null, claimed: false, mine: false }); this.guests.push(c); this.queue.push(c); return c; }
  // A brand new player finds somebody already sitting down and waiting.
  firstCustomer() {
    const t = this.tables[1]; if (t.guest || t.cups.length) return; const c = this.join(this.crowd.add(FRIENDS.joss, t.x - 0.84, t.z, { id: 'joss', yaw: Math.PI / 2 }), 1); this.queue.pop();
    Object.assign(c, { doing: 'waiting', sitting: true, table: t, wait: -40 }); t.guest = c; c.bubble = { icon: 'mug', words: 1, first: true }; this.nextIn = 6;
  }
  waiting() { return this.guests.filter(c => c.doing === 'waiting' && c.got.length < c.want); }
  // How many coffees still need somebody to carry them?
  need() { return this.waiting().reduce((n, c) => n + (c.claimed ? 0 : c.want - c.got.length), 0); }

  guest(c, dt) {
    const W = this.crowd;
    if (c.doing === 'coming' || c.doing === 'queue') {
      const k = this.queue.indexOf(c); if (k !== c.slot) { c.slot = k; W.goTo(c, QUEUE[k].x, QUEUE[k].z); }
      const there = W.walk(c, dt); c.doing = there ? 'queue' : 'coming'; if (!there) return;
      W.face(c, Math.PI, dt); if (k) return;
      if ((c.t += dt) > C.orderTime) { const t = this.freeTable(); if (t) { c.table = t; t.guest = c; this.queue.shift(); c.doing = 'toTable'; W.goTo(c, t.x - 1.38, t.z); this.hooks.ordered(Math.hypot(this.camera.focus.x - c.x, this.camera.focus.z - c.z)); } }
    } else if (c.doing === 'toTable') { if (W.walk(c, dt)) { c.doing = 'sitDown'; c.t = 0; c.ox = c.x; c.oz = c.z; } }
    else if (c.doing === 'sitDown') {
      c.t += dt / 0.3; const k = Math.min(1, c.t); c.x = c.ox + (c.table.x - 0.84 - c.ox) * k; c.z = c.oz + (c.table.z - c.oz) * k; c.speed = 1; W.face(c, Math.PI / 2, dt);
      if (k >= 1) { c.doing = 'waiting'; c.wait = 0; c.speed = 0; c.sitting = true; }
    } else if (c.doing === 'waiting') {
      W.face(c, Math.PI / 2, dt); c.wait += dt; const left = c.want - c.got.length; c.bubble = left ? { icon: 'mug', words: left, first: !c.claimed } : null;
      if (!left && c.got.every(b => b.state === 'rest')) { c.doing = 'drinking'; c.t = 0; if (c.mine) { W.wave(c, 1); W.speak(c, pick(c.id && Math.random() < 0.6 ? LINES[c.id] : LINES.thanks)); } }
    } else if (c.doing === 'drinking') { c.t += dt; if (c.t > C.sitFor) this.finish(c); }
  }

  // A coffee lands on their table.
  setDown(c, b, mine) { const n = c.got.length; c.got.push(b); if (mine) c.mine = true; return () => this.onTable(c.table, n); }
  // They go, leaving their cups, and a tip if you were the one who looked after them.
  finish(c) {
    const t = c.table; c.got.forEach(b => this.carry.remove(b)); c.got = [];
    for (let i = 0; i < c.want; i++) { const b = this.carry.make('cup', this.onTable(t, i)); if (b) t.cups.push(b); } t.dirtyFor = 0;
    if (c.mine) this.cash.leave(t.id, C.tip + C.tipPerCup * c.want, t.x + 0.15, t.z + 1.02, { x: t.x, y: 0.9, z: t.z });
    t.guest = null; c.sitting = false; c.x = t.x - 1.38; this.guests.splice(this.guests.indexOf(c), 1); this.crowd.leave(c);
  }

  // ------------------------------------------------ staff
  hire() {
    const W = this.crowd, K = this.carry;
    this.poppy = W.add(STAFF.poppy, TILL.x, TILL.z, { id: 'poppy', staff: true, yaw: 0 }); this.poppyNext = 1.2;
    // Milo carries coffees from the machines to the counter.
    this.milo = new Worker(W, STAFF.milo, 'milo', { x: -3.9, z: -36.7, yaw: 0 }, w => {
      const k = this.trays[0].length >= this.trays[1].length ? 0 : 1, p = w.p; if (!this.trays[k].length || this.stock.length >= C.counterHolds - 2) return false;
      w.plan({ go: { x: TRAYS[k].x, z: -37.5 } }, { turn: Math.PI, wait: 0.35, act: () => { while (p.got.length < 3 && this.trays[k].length && this.trays[k][this.trays[k].length - 1].state === 'rest') { const b = this.trays[k].pop(), n = p.got.length; p.got.push(b); K.send(b, () => W.hands(p, n, S.carry.drinkHeight), q => K.hold(q, () => W.hands(p, n, S.carry.drinkHeight))); } } },
        { wait: 0.35 }, { go: { x: STOCK.x, z: -35.75 } }, { turn: 0, wait: 0.25, act: () => { for (const b of p.got.splice(0).reverse()) { const a = this.onCounter(this.stock.length); this.stock.push(b); K.send(b, () => a); } } }, { wait: 0.3 }); return true;
    });
    // Nina looks after anyone who has waited a while, and clears cups nobody else has.
    this.nina = new Worker(W, STAFF.nina, 'nina', { x: -6.9, z: -33.2, yaw: 0.8 }, w => {
      const p = w.p, c = this.waiting().filter(q => !q.claimed && q.wait > C.staffHelpAfter && this.stock.length >= q.want - q.got.length).sort((a, b) => b.wait - a.wait)[0];
      if (c) {
        c.claimed = true;
        w.plan({ go: { x: STOCK.x, z: -33.7 } }, { turn: Math.PI, wait: 0.3, act: () => { for (let i = c.want - c.got.length; i > 0 && this.stock.length; i--) { const b = this.stock.pop(), n = p.got.length; p.got.push(b); K.send(b, () => W.hands(p, n, S.carry.drinkHeight), q => { if (p.got.includes(q)) K.hold(q, () => W.hands(p, n, S.carry.drinkHeight)); }); } } },
          { wait: 0.3 }, { go: { x: c.table.x, z: c.table.z + 0.95 } }, { turn: Math.PI, wait: 0.2, act: () => { for (const b of p.got.splice(0)) if (c.doing === 'waiting' && c.got.length < c.want) K.send(b, this.setDown(c, b, false)); else K.vanish(b); c.claimed = false; } }, { wait: 0.4 }); return true;
      }
      const t = this.tables.filter(q => q.cups.length && !q.claimed && q.dirtyFor > C.cupsClearedAfter).sort((a, b) => b.dirtyFor - a.dirtyFor)[0];
      if (t) {
        t.claimed = true;
        w.plan({ go: { x: t.x, z: t.z + 0.95 } }, { turn: Math.PI, wait: 0.3, act: () => { t.claimed = false; for (const b of t.cups.splice(0)) { const n = p.got.length; p.got.push(b); K.send(b, () => W.hands(p, n, S.carry.cupHeight), q => K.hold(q, () => W.hands(p, n, S.carry.cupHeight))); } } },
          { wait: 0.35 }, { go: { x: -1.5, z: SINK.z } }, { turn: Math.PI / 2, wait: 0.2, act: () => { for (const b of p.got.splice(0)) K.send(b, () => ({ x: SINK.x, y: 0.85, z: SINK.z }), q => K.remove(q)); } }, { wait: 0.3 }); return true;
      }
      return false;
    });
  }

  // ------------------------------------------------ every frame
  update(dt, runner) {
    this.time += dt; const K = this.carry, p = runner.pos, W = this.crowd;
    // Machines fill their trays.
    for (const k of [0, 1]) {
      const t = this.trays[k];
      if (t.length < C.trayHolds && (this.making[k] += dt) >= C.drinkEvery) { this.making[k] = 0; const b = K.make('drink', this.onTray(k, t.length), 0.7); if (b) { t.push(b); this.hooks.brewed(Math.hypot(p.x - TRAYS[k].x, p.z - TRAYS[k].z)); } }
    }
    // You only pick up as many coffees as people are waiting for. If someone else gets there first, the spare goes back.
    const need = this.need(), have = K.holding === 'drink' ? K.arms.length : 0, byCounter = gapTo(p, STOCK.x, STOCK.z, STOCK.hw, STOCK.hd) <= S.carry.reach;
    const mine = this.hooks.works(); if (mine && have < need) {
      const top = this.stock[this.stock.length - 1]; if (byCounter && top && top.state === 'rest' && K.room('drink')) { this.stock.pop(); K.take(top); }
      for (const k of [0, 1]) { const t = this.trays[k], b = t[t.length - 1]; if (b && b.state === 'rest' && K.room('drink') && gapTo(p, TRAYS[k].x, TRAYS[k].z, 0.65, 0.45) <= S.carry.reach) { t.pop(); K.take(b); } }
    } else if (have > need && byCounter && K.wait <= 0) { const a = this.onCounter(this.stock.length); this.stock.push(K.give(() => a)); this.hooks.dropped(0); }
    // Coffees hop off onto the table of anyone who is waiting.
    if (K.holding === 'drink' && K.wait <= 0) { const c = this.waiting().find(q => gapTo(p, q.table.x, q.table.z, 1.05, 0.5) <= S.carry.reach * 0.8); if (c) { const b = K.top0(), to = this.setDown(c, b, true); K.giveThis(b, to); this.hooks.handed(c.got.length); if (c.got.length === c.want) this.hooks.sale(1); } }
    // Empty cups: from tables into your arms, then into the sink.
    if (mine && K.room('cup')) for (const t of this.tables) if (t.cups.length && !t.claimed && gapTo(p, t.x, t.z, 1.05, 0.5) <= S.carry.reach * 0.75) { const b = t.cups[t.cups.length - 1]; if (b.state === 'rest') { t.cups.pop(); K.take(b); break; } }
    if ((K.holding === 'cup' || K.holding === 'drink') && K.wait <= 0 && gapTo(p, SINK.x, SINK.z, SINK.hw, SINK.hd) <= S.carry.reach) K.give(() => ({ x: SINK.x, y: 0.85, z: SINK.z }), b => { K.remove(b); this.hooks.washed(); });

    for (const t of this.tables) if (t.cups.length) t.dirtyFor += dt;
    if ((this.nextIn -= dt) <= 0) { this.nextIn = C.customerEvery * (0.7 + Math.random() * 0.6); if (this.queue.length < C.queueLength) this.invite(); }
    for (const c of [...this.guests]) this.guest(c, dt);
    this.milo.update(dt); this.nina.update(dt);

    // Poppy runs the till and has a word for everyone.
    const q = this.poppy, d = Math.hypot(p.x - q.x, p.z - q.z); W.face(q, 0, dt);
    if ((this.poppyNext -= dt) <= 0 && d < 7) { W.speak(q, this.met ? pick(LINES.poppy) : LINES.poppy[0], 3); if (!this.met) W.wave(q, 1.8); this.met = true; this.poppyNext = 24 + Math.random() * 20; }
    this.tableCopies.begin(this.camera.focus, this.camera.half); for (const t of this.tables) this.tableCopies.set(t.x, 0, t.z, 0, 1); this.tableCopies.done();
    fadeSign(this.sign, p, dt);
  }

  shadows(o) { o.push(...this.furniture); for (const t of this.tables) o.push([t.x, t.z, 1.7], [t.x - 0.84, t.z, 0.8], [t.x + 0.84, t.z, 0.8]); }

  // What should the arrow point to while you're in the café?
  nextJob(p) {
    const K = this.carry, byDistance = (a, b) => Math.hypot(a.table.x - p.x, a.table.z - p.z) - Math.hypot(b.table.x - p.x, b.table.z - p.z), people = this.waiting().filter(c => !c.claimed).sort(byDistance), counter = { x: STOCK.x, y: 1.3, z: STOCK.z };
    if (K.holding === 'cup') return { ...SINK, y: 1.1, words: 'Cups go in the sink' };
    if (K.holding === 'drink') { const full = K.arms.length >= Math.min(K.limit, this.need()); return people.length ? (full || !this.stock.length || gapTo(p, STOCK.x, STOCK.z, STOCK.hw, STOCK.hd) > S.carry.reach ? { x: people[0].table.x, y: 1, z: people[0].table.z, words: 'Take the coffee to the table' }   : { ...counter, words: 'Pick up a coffee' }) : { ...counter, words: 'Pop that back on the counter' }; }
    const money = this.cash.nearest(p, 14); if (money) return { ...money, y: 0.3, words: 'Collect your tip' };
    if (this.hooks.works() && people.length && (this.stock.length || this.trays[0].length)) return { ...counter, words: 'Pick up a coffee' };
    return null;
  }

  save() { return { counter: this.stock.length, trays: this.trays.map(t => t.length) }; }
  owed() { const o = {}; for (const c of this.guests) if (c.mine && c.table && c.got.length === c.want) o[c.table.id] = { x: c.table.x + 0.15, z: c.table.z + 1.02, sum: C.tip + C.tipPerCup * c.want }; return o; }
  restore(d) {
    (Array.isArray(d.trays) ? d.trays : []).slice(0, 2).forEach((n, k) => { for (let i = 0; i < Math.min(n, C.trayHolds); i++) this.trays[k].push(this.carry.make('drink', this.onTray(k, i))); });
    for (let i = 0; i < Math.min(d.counter || 0, 16); i++) this.stock.push(this.carry.make('drink', this.onCounter(i)));
  }
}
