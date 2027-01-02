// Shared pieces for the buildings you can go into: walls, floors, doorways and signs.
import * as THREE from './lib/three.min.js';
import { box, tube, ball, seeded, canvasTexture, dotFade } from './shapes.js';
import { clean } from './things.js';
import { VIEW } from './movement.js';

const lambert = new THREE.MeshLambertMaterial({ vertexColors: true });
export const meshOf = (scene, shapes, x = 0, z = 0) => { const m = new THREE.Mesh(clean(shapes), lambert); m.position.set(x, 0, z); scene.add(m); return m; };
export const moved = (shapes, x, z, turn = 0, y = 0) => shapes.map(g => { if (turn) g.rotateY(turn); return g.translate(x, y, z); });

// look: { wall: [a, b], dado, rail, low, cap, floor: [a, b], tile, sign, signInk, awning: [a, b] }
export function buildRoom(scene, solids, R, look, { sign = R.name, signSize = 40, extras = [] } = {}) {
  const { x0, z0, x1, z1, door } = R, w = x1 - x0, d = z1 - z0, gap = 1.2, r = seeded(Math.round(x0 * 7 + 400));
  const tex = canvasTexture(128, 128, g => {
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
      g.fillStyle = look.floor[(x + y) % 2]; g.fillRect(x * 64, y * 64, 64, 64);
      for (let i = 0; i < 22; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.13)' : 'rgba(40,20,10,.09)'; g.fillRect(x * 64 + r() * 58, y * 64 + r() * 60, look.planks ? 14 : 4, 3); }
      g.fillStyle = 'rgba(40,25,15,.22)'; g.fillRect(x * 64, y * 64, 64, 2); if (!look.planks) g.fillRect(x * 64, y * 64, 2, 64);
    }
  }, { repeat: true });
  const fg = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0.006, (z0 + z1) / 2), P = fg.attributes.position, uv = fg.attributes.uv;
  for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / look.tile, -P.getZ(i) / look.tile);
  scene.add(new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ map: tex })));

  // Tall walls on the two far sides, knee-high on the near ones so nothing hides the player.
  const tall = len => {
    const p = [box(len, 2.5, 0.2, look.dado, len / 2, 1.25, -0.08)], n = Math.round(len / 0.5), s = len / n;
    for (let i = 0; i < n; i++) p.push(box(s, 1.95, 0.05, look.wall[i % 2], (i + 0.5) * s, 1.5, 0.045));
    p.push(box(len, 0.56, 0.1, look.dado, len / 2, 0.28, 0.06), box(len, 0.07, 0.15, look.rail, len / 2, 0.58, 0.07), box(len + 0.02, 0.12, 0.34, look.cap, len / 2, 2.52, 0)); return p;
  };
  const low = (a, b, c, e) => { const lx = Math.abs(c - a) || 0.26, lz = Math.abs(e - b) || 0.26, x = (a + c) / 2, z = (b + e) / 2; return [box(lx, 0.5, lz, look.low, x, 0.25, z), box(lx + 0.03, 0.12, lz + 0.03, look.cap, x, 0.3, z), box(lx + 0.1, 0.09, lz + 0.1, look.rail, x, 0.54, z)]; };
  meshOf(scene, [...moved(tall(w), x0, z0), ...moved(tall(d), x0, z1, Math.PI / 2), ...low(x0, z1, door - gap, z1), ...low(door + gap, z1, x1 + 0.13, z1), ...low(x1, z0, x1, z1),
    box(2.3, 0.03, 0.7, look.awning[0], door, 0.02, z1 - 0.1), box(2.0, 0.035, 0.5, look.awning[1], door, 0.02, z1 - 0.1), ...extras]);
  solids.rect(x0 - 0.4, z0 - 1, x0 + 0.14, z1); solids.rect(x0 - 0.4, z0 - 1, x1 + 0.4, z0 + 0.15); solids.rect(x1 - 0.15, z0, x1 + 0.4, z1 + 0.1);
  solids.rect(x0 - 0.4, z1 - 0.15, door - gap, z1 + 0.15); solids.rect(door + gap, z1 - 0.15, x1 + 0.4, z1 + 0.15);
  return addSign(scene, door, z1 + 0.05, look, sign, signSize);
}

// The sign and awning over a door. It fades if you stand behind it.
export function addSign(scene, x, z, look, text, size) {
  const fade = { value: 1 }, g = new THREE.Group(), p = []; g.position.set(x, 0, z); scene.add(g);
  for (const a of [-1.32, 1.32]) p.push(box(0.16, 2.5, 0.16, look.rail, a, 1.25, 0), ball(0.1, '#e8b23a', a, 2.95, 0, 1, 1, 1, 8));
  p.push(box(3.0, 0.72, 0.14, look.sign, 0, 2.55, 0), box(3.12, 0.07, 0.2, '#d8b25a', 0, 2.93, 0), box(3.12, 0.07, 0.2, '#d8b25a', 0, 2.17, 0));
  for (let i = 0; i < 9; i++) p.push(box(3.0 / 9, 0.05, 0.75, look.awning[i % 2 ? 1 : 0], -1.5 + (i + 0.5) / 3, 1.98, 0.4, 0.5), box(3.0 / 9, 0.16, 0.04, look.awning[i % 2 ? 1 : 0], -1.5 + (i + 0.5) / 3, 1.74, 0.74));
  g.add(new THREE.Mesh(clean(p), dotFade(new THREE.MeshLambertMaterial({ vertexColors: true }), fade)));
  const words = canvasTexture(256, 64, (c, w, h) => { c.fillStyle = look.sign; c.fillRect(0, 0, w, h); c.fillStyle = look.signInk; c.font = `900 ${size}px "Arial Black", "Helvetica Neue", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 4, w - 14); }, { smooth: true });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.66), dotFade(new THREE.MeshBasicMaterial({ map: words }), fade)); face.position.set(0, 2.55, 0.08); g.add(face);
  return { x, z, fade };
}
export function fadeSign(s, p, dt) {
  const { right: R, up: U, forward: F } = VIEW, dx = p.x - s.x, dz = p.z - s.z, side = dx * R.x + dz * R.z, up = dx * U.x + dz * U.z + (0.9 - 2.2) * U.y, deep = dx * F.x + dz * F.z + (0.9 - 2.2) * F.y;
  const hide = deep > 0 && Math.abs(side) < 2 && Math.abs(up) < 1.9; s.fade.value += ((hide ? 0.2 : 1) - s.fade.value) * (1 - Math.exp(-dt * 9));
}
export const plantShapes = () => { const p = [tube(0.3, 0.22, 0.5, 9, '#f4ead2', 0, 0.25, 0), tube(0.26, 0.26, 0.03, 9, '#4a2f1c', 0, 0.5, 0)]; for (let i = 0; i < 7; i++) { const a = i * 0.9; p.push(ball(0.24, ['#3f8a35', '#56a341', '#2f7430'][i % 3], Math.cos(a) * 0.2, 0.8 + (i % 3) * 0.17, Math.sin(a) * 0.2, 1, 1.25, 1, 7)); } return p; };
// A sign whose words can change.
export function plate(scene, x, y, z, w, h) {           // a sign you can rewrite
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = Math.round(256 * h / w); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(x, y, z); scene.add(m);
  return (text, bg = '#1f3a5e', ink = '#ffe9b0') => { const g = cv.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 256, cv.height); g.strokeStyle = '#d8b25a'; g.lineWidth = 8; g.strokeRect(4, 4, 248, cv.height - 8); g.fillStyle = ink; g.font = `900 ${Math.round(cv.height * 0.55)}px "Arial Black", "Helvetica Neue", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, cv.height / 2 + 3, 232); tex.needsUpdate = true; m.visible = !!text; };
}
