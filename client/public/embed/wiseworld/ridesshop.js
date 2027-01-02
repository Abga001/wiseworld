// The rides shop, run by Red. Stand on a pad to buy what's beside it.
import { box, tube, ball } from './shapes.js';
import { ROOMS, inside } from './places.js';
import { buildRoom, fadeSign, meshOf, moved, plantShapes } from './rooms.js';
import { rideMesh } from './vehicles.js';
import { FRIENDS, pick } from './crowd.js';

const LOOK = { wall: ['#2f6fc9', '#3a7cd6'], dado: '#1f3f78', rail: '#ffc62e', low: '#2f6fc9', cap: '#f4efe2', floor: ['#c9ccd4', '#b4b8c2'], tile: 1.8, sign: '#17305e', signInk: '#ffd23f', awning: ['#2f6fc9', '#fff6e4'] };
const SAYS = { hello: ['Zoom zoom!', 'Fancy a set of wheels?', 'Everything here goes fast.', 'I only know one speed.'], bike: 'Pedal to the metal!', scooter: 'Ooh, lovely choice.', car: 'Now THAT is a motor!' };

export class RidesShop {
  constructor(scene, solids, crowd) {
    const R = ROOMS.rides, all = []; this.crowd = crowd; this.room = R; this.next = 0;
    this.sign = buildRoom(scene, solids, R, LOOK, { sign: 'RIDES', signSize: 50 });
    // Show models on little stands, behind each pad
    for (const [id, x, z, turn, r] of [['bike', 37.5, 33.2, 0.9, 1], ['scooter', 42.2, 33.2, 0.9, 1], ['car', 47.2, 33.2, 0.9, 2.05]]) {
      const g = rideMesh(id); g.position.set(x, 0.16, z); g.rotation.y = turn; scene.add(g);
      all.push(...moved([tube(r, r + 0.08, 0.16, 20, '#17305e', 0, 0.08, 0), tube(r - 0.08, r - 0.08, 0.02, 20, '#ffc62e', 0, 0.165, 0)], x, z)); solids.circle(x, z, r);
    }
    all.push(...moved([box(0.9, 0.84, 1.8, '#1f3f78', 0, 0.42, 0), box(1.02, 0.08, 1.94, '#ffc62e', 0, 0.88, 0), box(0.4, 0.22, 0.44, '#f0cf55', 0, 1.03, -0.3), ball(0.16, '#dc2f2c', 0, 1.06, 0.45, 1, 1, 1, 9), tube(0.1, 0.14, 0.12, 8, '#e8b23a', 0, 0.94, 0.45)], 34.6, 37)); solids.rect(34.1, 36.1, 35.1, 37.9);
    for (const [x, z] of [[33.6, 40.4], [50.4, 40.4], [50.4, 30.7]]) all.push(...moved(plantShapes(), x, z));
    for (let i = 0; i < 4; i++) all.push(...moved([tube(0.34, 0.34, 0.2, 12, '#23222a', 0, 0.1 + i * 0.2, 0), tube(0.18, 0.18, 0.21, 10, '#d8d4cc', 0, 0.1 + i * 0.2, 0)], 34, 31.2));
    meshOf(scene, all); this.red = crowd.add(FRIENDS.red, 33.9, 35.2, { id: 'red', staff: true, yaw: 0.8 }); solids.circle(33.9, 35.2, 0.3);
  }
  sold(id) { this.crowd.speak(this.red, SAYS[id], 3.5); this.crowd.wave(this.red, 2.5); this.next = 12; }
  update(dt, p) {
    const q = this.red, d = Math.hypot(p.x - q.x, p.z - q.z); this.crowd.face(q, d < 9 ? Math.atan2(p.x - q.x, p.z - q.z) : 0.8, dt);
    if ((this.next -= dt) <= 0 && inside(p, this.room)) { this.crowd.speak(q, pick(SAYS.hello), 3); this.crowd.wave(q, 1.5); this.next = 16 + Math.random() * 12; }
    fadeSign(this.sign, p, dt);
  }
}
