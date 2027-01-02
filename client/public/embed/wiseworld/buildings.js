// All the different buildings in town. Each one is made with its front door at 0, 0, facing south.
// Each function gives back shapes, and signs to put words on.
import * as THREE from './lib/three.min.js';
import { box, tube, ball, paint, at, canvasTexture, dotFade } from './shapes.js';

const PETALS = ['#ff5f7c', '#ffd23f', '#ffffff', '#b06cf0', '#ff8f3a', '#5fb0ff'];
const CREAM = '#f4ead2', GLASS = '#9fd4e6', GLASS2 = '#c4e8f0', DARK = '#2b2c33';

// ---------- handy parts ----------
const cone = (r, h, sides, c, x, y, z, turn = 0) => at(paint(new THREE.ConeGeometry(r, h, sides), c), x, y, z, 0, turn);
function pitched(w, d, h, c, x, y, z) { const g = new THREE.CylinderGeometry(0.001, d * 0.62, h, 4, 1); g.rotateY(Math.PI / 4); g.scale(w / d * 1.18, 1, 1.1); return at(paint(g, c), x, y + h / 2, z); }
// A plain block with a skirting, and a flat roof with a raised edge.
function body(w, h, d, wall, edge = CREAM, roof = '#8d8779') {
  const z = -d / 2 - 0.15;
  return [box(w, h, d, wall, 0, h / 2, z), box(w + 0.08, 0.4, d + 0.08, '#8d8272', 0, 0.2, z), box(w + 0.3, 0.3, d + 0.3, edge, 0, h + 0.1, z), box(w - 0.3, 0.06, d - 0.3, roof, 0, h + 0.27, z),
    box(0.9, 0.5, 0.7, '#b9b4a8', w * 0.25, h + 0.5, z - d * 0.2), box(0.5, 0.35, 0.5, '#a49f93', w * 0.25 - 1, h + 0.43, z - d * 0.1)];
}
function pane(x, y, w, h, frame = CREAM) { return [box(w + 0.16, h + 0.16, 0.08, frame, x, y, -0.12), box(w / 2 - 0.03, h / 2 - 0.03, 0.06, GLASS, x - w / 4, y + h / 4, -0.07), box(w / 2 - 0.03, h / 2 - 0.03, 0.06, GLASS2, x + w / 4, y + h / 4, -0.07), box(w / 2 - 0.03, h / 2 - 0.03, 0.06, GLASS2, x - w / 4, y - h / 4, -0.07), box(w / 2 - 0.03, h / 2 - 0.03, 0.06, GLASS, x + w / 4, y - h / 4, -0.07)]; }
const panes = (xs, ys, w, h, frame) => ys.flatMap(y => xs.flatMap(x => pane(x, y, w, h, frame)));
const door = (c, w = 1, x = 0, h = 2) => [box(w + 0.24, h + 0.12, 0.1, CREAM, x, h / 2 + 0.05, -0.12), box(w, h, 0.1, c, x, h / 2, -0.07), box(w * 0.55, h * 0.3, 0.04, GLASS2, x, h * 0.72, -0.01), ball(0.05, '#ffd23f', x + w * 0.36, h * 0.48, 0.01, 1, 1, 1, 6), box(w + 0.5, 0.1, 0.6, '#c9c0a9', x, 0.05, 0.15)];
const glassDoors = (x = 0, w = 2.2, c = DARK) => [box(w + 0.2, 2.3, 0.1, c, x, 1.15, -0.12), box(w / 2 - 0.08, 2.05, 0.06, GLASS2, x - w / 4, 1.1, -0.06), box(w / 2 - 0.08, 2.05, 0.06, GLASS, x + w / 4, 1.1, -0.06), box(0.05, 0.5, 0.08, '#e8e2d4', x - 0.12, 1.1, 0), box(0.05, 0.5, 0.08, '#e8e2d4', x + 0.12, 1.1, 0), box(w + 0.3, 0.04, 0.8, '#6b5a4a', x, 0.03, 0.3)];
function awning(w, y, a, b, x = 0, out = 0.9) { const n = Math.max(4, Math.round(w / 0.42)), s = w / n, p = []; for (let i = 0; i < n; i++) { const c = i % 2 ? b : a, X = x - w / 2 + (i + 0.5) * s; p.push(box(s, 0.05, out, c, X, y, out / 2 - 0.12, 0.45), box(s, 0.18, 0.04, c, X, y - 0.28, out - 0.16)); } return p; }
const flowers = (x, y, n, w = 1.3) => { const p = [box(w, 0.2, 0.28, '#9a5a2e', x, y, 0)]; for (let i = 0; i < 5; i++) p.push(ball(0.12, PETALS[(i + n) % 6], x - w * 0.4 + i * w * 0.2, y + 0.15, 0.02, 1, 0.9, 1, 5)); return p; };
function flags(w, y, n) { const c = ['#d8322f', '#f2b92f', '#2f6fc9', '#2c9a50'], k = Math.round(w / 0.68), p = []; for (let i = 0; i < k; i++) p.push(at(paint(new THREE.ConeGeometry(0.15, 0.3, 4), c[(i + n) % 4]), -w / 2 + 0.3 + i * (w - 0.6) / (k - 1), y - Math.sin(i / (k - 1) * Math.PI) * 0.2, 0.12, Math.PI, Math.PI / 4)); return p; }
const bulbs = (x0, x1, y, z, n) => [...Array(n)].map((_, i) => ball(0.07, i % 2 ? '#fff3b0' : '#ffd23f', x0 + (x1 - x0) * i / (n - 1), y, z, 1, 1, 1, 5));
const sign = (text, x, y, z, w, h, bg, ink, size = 44) => ({ text, x, y, z, w, h, bg, ink, size });
const board = s => box(s.w + 0.16, s.h + 0.16, 0.12, '#d8b25a', s.x, s.y, s.z - 0.08);

const WALLS = ['#f0c9a0', '#a9cfd8', '#f3dfa8', '#e8a79a', '#bcd6a6', '#d9c3e0', '#f4e6cf'], ROOFS = ['#b8503a', '#4c6f8f', '#8a4f6a', '#5d7f4e', '#a8632f'], DOORS = ['#2f6fc9', '#d8392f', '#2f8f58', '#7a4fc0', '#e08a2a'];

// ---------- the buildings ----------
const KINDS = {
  // Office towers. The windows wrap all the way round, in bands.
  office({ w, d, tall: H, style, name }) {
    const L = [['#e8ecea', '#5aa9d6', '#8fd0ea', '#2f6fc9'], ['#b8684a', '#3f6a86', '#a8d8e6', '#7a3a28'], ['#3f5a78', '#7fc4dc', '#b9e6f0', '#22364e'], ['#e6cf9a', '#4f9a94', '#a6dcd2', '#8a5a2a']][style], z = -d / 2 - 0.15, floors = Math.floor((H - 4.4) / 2.5), y0 = 3.9;
    const s = sign(name.toUpperCase(), 0, 3.15, 0.5, Math.min(w - 1.6, 6.4), 0.72, L[3], '#fff6e0', 40), p = [box(w, H, d, L[0], 0, H / 2, z), box(w + 0.14, 0.6, d + 0.14, L[3], 0, 0.3, z), box(w + 0.4, 0.5, d + 0.4, L[3], 0, H, z), box(w - 0.4, 0.06, d - 0.4, '#8d8779', 0, H + 0.27, z), box(w * 0.62, 1.3, 1.1, L[3], 0, 3.1, -0.1), board(s), ...glassDoors(0, 2.6, L[3])];
    for (let i = 0; i < floors; i++) { const y = y0 + 0.9 + i * 2.5; p.push(box(w + 0.07, 1.5, d + 0.07, i % 2 ? L[1] : L[2], 0, y, z), box(w + 0.1, 0.5, d + 0.1, i % 2 ? L[2] : L[1], 0, y + 0.2, z)); }
    const nx = Math.round(w / (style % 2 ? 1.5 : 2.4)), nz = Math.round(d / (style % 2 ? 1.5 : 2.4)), up = H - y0 + 0.1;
    for (let i = 0; i <= nx; i++) p.push(box(0.26, up, 0.16, L[0], -w / 2 + 0.13 + i * (w - 0.26) / nx, y0 + up / 2, 0 - 0.08));
    for (let i = 0; i <= nz; i++) p.push(box(0.16, up, 0.26, L[0], w / 2, y0 + up / 2, z - d / 2 + 0.13 + i * (d - 0.26) / nz));
    for (const x of [-w / 2 + 1.3, w / 2 - 1.3]) p.push(...pane(x, 1.5, 1.5, 1.7, L[3]), tube(0.3, 0.24, 0.5, 8, '#d8d0bc', x, 0.25, 0.55), ball(0.38, '#3f8a35', x, 0.8, 0.55, 1, 1.25, 1, 8));
    if (style === 2) p.push(box(w * 0.55, 3, d * 0.55, L[0], 0, H + 1.5, z), tube(0.05, 0.12, 5, 6, '#d8d4cc', 0, H + 5.4, z), ball(0.2, '#e8433a', 0, H + 8, z, 1, 1, 1, 7)); else p.push(box(2, 1.3, 1.6, '#b9b4a8', w * 0.2, H + 0.8, z), tube(0.7, 0.7, 1.2, 10, '#a5713f', -w * 0.22, H + 0.9, z));
    return { signs: [s], shapes: p };
  },
  house({ w, d, no }) {
    const h = 2.7, z = -d / 2 - 0.15, n = no;
    return { shapes: [box(w, h, d, WALLS[n % 7], 0, h / 2, z), box(w + 0.06, 0.4, d + 0.06, '#8d8272', 0, 0.2, z), pitched(w, d, 1.9, ROOFS[n % 5], 0, h, z), box(w + 0.5, 0.14, d + 0.5, CREAM, 0, h + 0.02, z),
      box(0.6, 1.1, 0.6, '#a5553f', 1.5, h + 1.3, z - 0.9), box(0.72, 0.14, 0.72, '#d9c9b0', 1.5, h + 1.9, z - 0.9), ...door(DOORS[n % 5]), ...panes([-1.95, 1.95], [1.55], 1.05, 1.0), ...flowers(-1.95, 0.84, n), ...flowers(1.95, 0.84, n + 2), ...flags(w, h - 0.22, n)] };
  },
  townhouse({ w, d, no }) {
    const h = 4.9, z = -d / 2 - 0.15, n = no, wall = ['#b5654a', '#c98a5c', '#8fa9b8'][n % 3];
    return { shapes: [box(w, h, d, wall, 0, h / 2, z), box(w + 0.06, 0.5, d + 0.06, CREAM, 0, 0.25, z), box(w + 0.16, 0.16, d + 0.16, CREAM, 0, 2.55, z), pitched(w, d, 1.5, '#5a5f6e', 0, h, z), box(w + 0.4, 0.16, d + 0.4, CREAM, 0, h + 0.02, z),
      box(0.55, 1.2, 0.9, '#a5553f', -1.7, h + 1.0, z), ...door(DOORS[(n + 1) % 5], 1, -1.4), ...panes([1.0], [1.45], 1.9, 1.2), ...panes([-1.4, 1.0], [3.7], 1.1, 1.3), ...flowers(1.0, 0.66, n, 2), ...flowers(-1.4, 2.88, n + 1), ...flowers(1.0, 2.88, n + 3), box(0.06, 1.4, 0.06, DARK, -2.3, 0.7, 0.5), box(0.06, 1.4, 0.06, DARK, -0.5, 0.7, 0.5)] };
  },
  bakery({ w, d }) {
    const h = 3.4, s = sign('BAKERY', 0, 2.95, 0.02, 3.6, 0.7, '#c2456a', '#fff3dc');
    return { signs: [s], shapes: [...body(w, h, d, '#f6bfc9', '#fff3ec', '#c98a94'), board(s), ...door('#8a3f5a', 1, 1.5), ...panes([-0.7], [1.3], 2.4, 1.4, '#8a3f5a'), ...awning(w - 0.2, 2.4, '#e8698a', '#fff3ec'),
      box(2.3, 0.08, 0.3, '#c98a4f', -0.7, 0.62, 0), ball(0.16, '#e0a050', -1.4, 0.78, 0, 1.3, 0.8, 1, 7), ball(0.16, '#c9803a', -0.9, 0.78, 0, 1.5, 0.7, 0.8, 7), ball(0.15, '#f0b8c8', -0.4, 0.78, 0, 1, 1, 1, 7), ball(0.16, '#e0a050', 0.1, 0.78, 0, 1.3, 0.8, 1, 7),
      // a giant cupcake on the roof
      tube(0.8, 0.55, 0.8, 10, '#e0a050', -1, h + 0.66, -2), ball(0.85, '#fff3ec', -1, h + 1.25, -2, 1, 0.6, 1, 10), ball(0.6, '#ffb3c8', -1, h + 1.6, -2, 1, 0.7, 1, 9), ball(0.2, '#e0303f', -1, h + 2.1, -2, 1, 1, 1, 7)] };
  },
  bank({ w, d }) {
    const h = 4.2, s = sign('BANK', 0, 3.72, 0.34, 3, 0.62, '#d9d2c0', '#3a4a5a'), p = [...body(w, h, d, '#e3dcca', '#cfc7b2', '#a39c8a'), ...glassDoors(0, 1.5, '#4a3a2a'), box(w, 0.3, 0.9, '#cfc7b2', 0, 0.15, 0.3), box(w - 0.6, 0.16, 1.2, '#dcd4c0', 0, 0.06, 0.5), box(w + 0.1, 0.9, 0.5, '#d9d2c0', 0, 3.72, 0.05)];
    for (const x of [-2.9, -1.5, 1.5, 2.9]) p.push(tube(0.24, 0.27, 3, 9, '#f4eee0', x, 1.75, 0.35), box(0.62, 0.16, 0.62, '#f4eee0', x, 3.22, 0.35), box(0.62, 0.16, 0.62, '#f4eee0', x, 0.34, 0.35));
    const t = new THREE.CylinderGeometry(w * 0.56, w * 0.56, 0.5, 3); t.rotateX(Math.PI / 2); t.scale(1.05, 0.28, 1); p.push(at(paint(t, '#f4eee0'), 0, 4.85, -0.05), tube(0.34, 0.34, 0.1, 14, '#e8b23a', 0, 4.8, 0.24, Math.PI / 2));
    return { signs: [s], shapes: p };
  },
  super({ w, d }) {
    const h = 3.5, s = sign('SUPERMARKET', 0, 3.0, 0.06, 7.4, 0.9, '#2f8f4a', '#ffffff', 34), p = [...body(w, h, d, '#f2eee2', '#2f8f4a', '#9aa39a'), board(s), ...glassDoors(0, 2.8), ...panes([-5.2, -3, 3, 5.2], [1.25], 1.8, 1.7, '#2f8f4a')];
    for (let i = 0; i < 4; i++) p.push(box(0.5, 0.36, 0.7, '#cfd3d8', -6.1 + i * 0.28, 0.66, 0.9), box(0.5, 0.05, 0.05, '#d8322f', -6.1 + i * 0.28, 0.92, 1.28));
    for (const [x, c] of [[4.2, '#ef6a3a'], [5.1, '#6ab04a'], [6, '#ffd23f']]) { p.push(box(0.8, 0.5, 0.6, '#b97c40', x, 0.25, 0.7)); for (let i = 0; i < 4; i++) p.push(ball(0.14, c, x - 0.24 + (i % 2) * 0.46, 0.58, 0.58 + (i > 1 ? 0.26 : 0), 1, 1, 1, 6)); }
    return { signs: [s], shapes: p };
  },
  fire({ w, d }) {
    const h = 3.9, s = sign('FIRE STATION', -1, 3.35, 0.04, 6, 0.66, '#8a1f1c', '#ffe9b0', 36), p = [...body(w, h, d, '#c8402f', '#f4ead2', '#8a7a70'), board(s)];
    for (const x of [-3.5, 0.2]) { p.push(box(3.2, 2.7, 0.1, CREAM, x, 1.35, -0.12)); for (let i = 0; i < 5; i++) p.push(box(2.9, 0.46, 0.08, i === 3 ? GLASS2 : (i % 2 ? '#d8d2c4' : '#e6e0d2'), x, 0.3 + i * 0.5, -0.05)); p.push(box(3.2, 0.03, 1.6, '#e8c23a', x, 0.03, 0.9)); }
    p.push(...door('#8a1f1c', 1, 3.6), box(2, 7, 2, '#c8402f', 4.2, 3.5, -3), box(2.3, 0.25, 2.3, CREAM, 4.2, 7, -3), pitched(2, 2, 1, '#5a5f6e', 4.2, 7.1, -3), ball(0.34, '#ffd23f', 4.2, 5.9, -1.95, 1, 1, 0.5, 8));
    return { signs: [s], shapes: p };
  },
  cops({ w, d }) {
    const h = 4.2, s = sign('POLICE', 0, 3.4, 0.06, 4.6, 0.8, '#1f3f8a', '#ffffff', 48), p = [...body(w, h, d, '#dfe5ee', '#3f6fd0', '#5a6478'), board(s), ...glassDoors(0, 2.4, '#1f3f8a')];
    for (const x of [-5.2, -3, 3, 5.2]) p.push(box(1.5, 1.5, 0.1, CREAM, x, 1.6, -0.08), box(1.26, 1.26, 0.06, GLASS2, x, 1.6, -0.02), box(1.6, 0.12, 0.2, '#3f6fd0', x, 0.8, 0.02));
    for (const x of [-1.9, 1.9]) p.push(tube(0.07, 0.07, 2.4, 6, '#22344e', x, 1.2, 0.7), ball(0.24, '#4f8fff', x, 2.5, 0.7, 1, 1, 1, 9)); p.push(box(w, 0.18, 0.08, '#3f6fd0', 0, 2.72, 0.03), box(2.4, 1.1, 2, '#c9d2de', 3.4, h + 0.5, -4), box(0.08, 2.6, 0.08, '#8a919c', -4, h + 1.2, -3), box(0.9, 0.08, 0.08, '#8a919c', -4, h + 2.2, -3));
    return { signs: [s], shapes: p };
  },
  cinema({ w, d }) {
    const h = 5.2, s = sign('CINEMA', 0, 4.55, 0.1, 6.4, 1.1, '#3a1a4a', '#ffd23f', 48), t = sign('NOW SHOWING', 0, 2.82, 1.42, 4.6, 0.5, '#fff6e0', '#b0303a', 34), p = [...body(w, h, d, '#8a2f4a', '#ffd23f', '#5a3040'), board(s), ...glassDoors(0, 3, '#ffd23f')];
    p.push(box(7, 0.8, 1.5, '#b0303a', 0, 2.82, 0.6), box(7.1, 0.1, 1.6, '#ffd23f', 0, 3.25, 0.6), box(7.1, 0.1, 1.6, '#ffd23f', 0, 2.4, 0.6), ...bulbs(-3.4, 3.4, 3.26, 1.42, 13), ...bulbs(-3.4, 3.4, 2.38, 1.42, 13));
    for (const x of [-5.6, 5.6]) p.push(box(1.7, 2.3, 0.1, '#ffd23f', x, 1.6, -0.08), box(1.5, 2.1, 0.06, x < 0 ? '#2f5a8a' : '#2f7a5a', x, 1.6, -0.02), ball(0.4, x < 0 ? '#ffd23f' : '#ff8f4a', x, 1.9, 0, 1, 1, 0.2, 9), box(0.9, 0.16, 0.05, CREAM, x, 0.95, 0.02));
    p.push(box(0.5, 3.2, 0.8, '#3a1a4a', -3.9, 5.9, -0.4), box(0.5, 3.2, 0.8, '#3a1a4a', 3.9, 5.9, -0.4), ball(0.45, '#ffd23f', -3.9, 7.7, -0.4, 1, 1, 1, 8), ball(0.45, '#ffd23f', 3.9, 7.7, -0.4, 1, 1, 1, 8));
    return { signs: [s, t], shapes: p };
  },
  school({ w, d }) {
    const h = 3.6, s = sign('SCHOOL', 0, 3.05, 0.16, 3.2, 0.6, '#f4ead2', '#8a3f2a'), z = -d / 2 - 0.15, p = [...body(w, h, d, '#c9764a', CREAM, '#8a6a5a'), ...panes([-6.2, -4.2, 4.2, 6.2], [1.8], 1.4, 1.9), box(4, 4.6, 1.2, '#b5623a', 0, 2.3, -0.5), ...door('#2f6fc9', 1.7).map(g => g.translate(0, 0, 0.2)), board(s)];
    p.push(box(1.9, 2.4, 1.9, '#c9764a', 0, h + 1.6, z + 2), box(2.2, 0.2, 2.2, CREAM, 0, h + 2.8, z + 2), pitched(1.9, 1.9, 1.5, '#4c6f8f', 0, h + 2.9, z + 2), tube(0.55, 0.55, 0.1, 16, '#fff8e8', 0, h + 1.9, z + 2.98, Math.PI / 2), box(0.06, 0.38, 0.04, DARK, 0, h + 2.02, z + 3.05), box(0.28, 0.06, 0.04, DARK, 0.1, h + 1.9, z + 3.05));
    for (let i = 0; i < 7; i++) p.push(box(0.5, 0.04, 0.5, i % 2 ? '#ffd23f' : '#fff', 4.6, 0.03, 0.5 + i * 0.26).scale(1, 1, 0.5));
    return { signs: [s], shapes: p };
  },
  hospital({ w, d }) {
    const h = 5.4, s = sign('HOSPITAL', 0, 4.75, 0.06, 5.2, 0.8, '#2f6fc9', '#ffffff', 40), p = [...body(w, h, d, '#eef2f0', '#8fc4d8', '#a8b4b4'), board(s), ...glassDoors(0, 2.8, '#2f6fc9'), ...panes([-5.4, -3.2, 3.2, 5.4], [1.4, 3.5], 1.5, 1.2, '#8fc4d8')];
    p.push(box(4.6, 0.25, 2, '#2f6fc9', 0, 2.65, 0.8), tube(0.09, 0.09, 2.6, 7, '#d8d4cc', -2.1, 1.3, 1.6), tube(0.09, 0.09, 2.6, 7, '#d8d4cc', 2.1, 1.3, 1.6), tube(1.6, 1.6, 0.1, 20, '#5a6a72', -3.4, h + 0.33, -4), box(0.3, 0.04, 1.6, '#fff', -3.9, h + 0.4, -4), box(0.3, 0.04, 1.6, '#fff', -2.9, h + 0.4, -4), box(0.9, 0.04, 0.3, '#fff', -3.4, h + 0.4, -4));
    return { signs: [s], shapes: p };
  },
  library({ w, d }) {
    const h = 4, s = sign('LIBRARY', 0, 3.5, 0.3, 4, 0.66, '#5a3f2a', '#ffe9b0'), p = [...body(w, h, d, '#d8b98a', '#8a5a3a', '#9a8a72'), box(w, 0.9, 0.4, '#8a5a3a', 0, 3.5, 0.02), board(s), ...door('#3a6a4a', 1.7, 0, 2.3), ...panes([-3.8, 3.8], [1.7], 1.9, 2.2, '#8a5a3a')];
    for (const x of [-1.7, 1.7]) p.push(tube(0.22, 0.25, 2.9, 9, CREAM, x, 1.45, 0.3));
    // A stack of giant books on the roof
    for (const [i, c, a] of [[0, '#c8402f', 0.1], [1, '#2f6fc9', -0.15], [2, '#e8b23a', 0.25]]) p.push(box(2.6 - i * 0.3, 0.5, 1.8, c, -2.4, h + 0.55 + i * 0.52, -3.6, 0, a), box(2.5 - i * 0.3, 0.36, 1.7, '#fff8e8', -2.36, h + 0.55 + i * 0.52, -3.5, 0, a));
    return { signs: [s], shapes: p };
  },
  hotel({ w, d }) {
    const h = 5.6, s = sign('HOTEL', 0, 5.0, 0.06, 3.6, 0.7, '#1f4a5a', '#ffe9b0'), p = [...body(w, h, d, '#f0dcae', '#2f7a8a', '#9a8a72'), board(s), ...glassDoors(0, 2, '#1f4a5a'), ...awning(3.2, 2.9, '#2f7a8a', '#fff6e4', 0, 1.5), ...panes([-4, -2.2, 2.2, 4], [1.4, 3.6], 1.1, 1.4, '#2f7a8a')];
    for (const x of [-4, -2.2, 2.2, 4]) p.push(box(1.5, 0.08, 0.5, CREAM, x, 2.75, 0.1), box(1.5, 0.3, 0.05, '#1f4a5a', x, 2.92, 0.33));
    for (const x of [-1.5, 1.5]) p.push(tube(0.26, 0.2, 0.44, 8, '#d0662f', x, 0.22, 0.6), ball(0.34, '#3f8a35', x, 0.75, 0.6, 1, 1.2, 1, 8));
    p.push(box(0.8, 0.03, 1.8, '#b0303a', 0, 0.06, 0.9)); return { signs: [s], shapes: p };
  },
  // Your building: four floors and a roof terrace
  home({ w, d }) {
    const h = 11.4, s = sign('YOUR BUILDING', 0, 2.95, 0.55, 4.6, 0.6, '#8a3f1f', '#fff1cf', 32), p = [...body(w, h, d, '#e0875a', '#fbeed2', '#b98a5a'), ...glassDoors(0, 2, '#8a3f1f'), box(5, 0.8, 0.8, '#8a3f1f', 0, 2.95, 0.1), ...awning(3, 2.45, '#e8743a', '#fff6e4', 0, 1.2)];
    for (const y of [3.7, 6.3, 8.9]) { p.push(box(w + 0.16, 0.22, d + 0.16, '#fbeed2', 0, y, -d / 2 - 0.15)); for (const x of [-3.2, 0, 3.2]) p.push(...pane(x, y + 1.35, 1.5, 1.4, '#8a4a28'), box(1.9, 0.3, 0.45, '#8a5a34', x, y + 0.48, 0.14), ball(0.2, '#56a341', x - 0.5, y + 0.72, 0.18, 1, 1, 1, 6), ball(0.2, '#ff8fb0', x, y + 0.72, 0.18, 1, 1, 1, 6), ball(0.2, '#4d9440', x + 0.5, y + 0.72, 0.18, 1, 1, 1, 6)); }
    p.push(...panes([-3.5, 3.5], [1.5], 1.7, 1.4, '#8a4a28'), tube(0.05, 0.05, 2, 6, '#f4ead2', 2, h + 1, -4), at(paint(new THREE.ConeGeometry(1.4, 0.6, 10), '#ff8f4a'), 2, h + 2.1, -4), box(2, 0.5, 0.7, '#8a5a34', -2.6, h + 0.35, -2), ball(0.5, '#56a341', -3, h + 0.9, -2, 1, 1, 1, 8), ball(0.45, '#4d9440', -2.1, h + 0.85, -2, 1, 1, 1, 8)); return { signs: [s], shapes: p };
  },
  flats({ w, d }) {
    const h = 7.6, s = sign('SEAVIEW FLATS', 0, 2.62, 0.5, 4.2, 0.5, '#2f5a6a', '#ffffff', 32), p = [...body(w, h, d, '#dfe6e2', '#e8874a', '#9aa39f'), ...glassDoors(0, 1.7, '#2f5a6a'), box(4.6, 0.7, 0.7, '#2f5a6a', 0, 2.62, 0.1)];
    for (const y of [3.9, 6.1]) for (const x of [-3.4, 0, 3.4]) p.push(...pane(x, y, 1.8, 1.3, '#e8874a'), box(2.5, 0.1, 0.9, CREAM, x, y - 0.85, 0.3), box(2.5, 0.42, 0.06, ['#5ab0c0', '#f2c46a', '#e8874a'][(x + y * 2 + 20 | 0) % 3], x, y - 0.56, 0.72), ball(0.15, '#4d9440', x - 0.9, y - 0.62, 0.45, 1, 1.3, 1, 6));
    p.push(...panes([-3.4, 3.4], [1.35], 1.8, 1.2, '#e8874a')); return { signs: [s], shapes: p };
  },
  gym({ w, d }) {
    const h = 3.8, s = sign('GYM', 0, 3.2, 0.06, 2.8, 0.8, DARK, '#8ff06a', 50), p = [...body(w, h, d, '#4a4f5c', '#8ff06a', '#3a3e48'), board(s), ...glassDoors(0, 2), ...panes([-3.3, 3.3], [1.5], 2.6, 2, DARK)];
    p.push(tube(0.16, 0.16, 4.6, 9, '#d8d4cc', 0, h + 1.35, -3.2, 0, 0, Math.PI / 2)); for (const x of [-1.9, 1.9]) p.push(tube(1, 1, 0.5, 16, '#e8433a', x, h + 1.35, -3.2, 0, 0, Math.PI / 2), tube(0.72, 0.72, 0.4, 14, '#2b2c33', x + Math.sign(x) * 0.42, h + 1.35, -3.2, 0, 0, Math.PI / 2));
    return { signs: [s], shapes: p };
  },
  fun({ w, d }) {
    const h = 3.7, s = sign('AMUSEMENTS', 0, 3.15, 0.3, 7, 0.9, '#5a2fb0', '#ffe14a', 38), p = [...body(w, h, d, '#ff8fb0', '#ffe14a', '#8a5a9a'), box(w, 1.1, 0.4, '#5a2fb0', 0, 3.15, 0.02), ...bulbs(-5.2, 5.2, 3.75, 0.26, 17), ...bulbs(-5.2, 5.2, 2.56, 0.26, 17), ...glassDoors(0, 3, '#5a2fb0')];
    for (const [x, c] of [[-4, '#2fb0c0'], [-2.7, '#e8433a'], [2.7, '#3f86e0'], [4, '#6ab04a']]) p.push(box(0.9, 1.6, 0.5, c, x, 0.8, 0.1), box(0.66, 0.5, 0.05, '#16202c', x, 1.2, 0.36), box(0.2, 0.12, 0.05, '#7dff8a', x - 0.1, 1.28, 0.38), box(0.8, 0.1, 0.3, '#2b2050', x, 0.86, 0.42, 0.2), ball(0.06, '#ffd23f', x - 0.2, 0.96, 0.45, 1, 1, 1, 5));
    p.push(cone(1.5, 1.8, 12, '#e8433a', -3, h + 1.2, -3), ball(0.24, '#ffe14a', -3, h + 2.2, -3, 1, 1, 1, 7), cone(1.5, 1.8, 12, '#3f86e0', 3, h + 1.2, -3), ball(0.24, '#ffe14a', 3, h + 2.2, -3, 1, 1, 1, 7)); return { signs: [s], shapes: p };
  },
};
export const buildingShapes = b => KINDS[b.kind](b);

export function signMesh(s, fade) {
  const k = 62, tex = canvasTexture(Math.round(s.w * k), Math.round(s.h * k), (g, w, h) => {
    g.fillStyle = s.bg; g.fillRect(0, 0, w, h); g.fillStyle = s.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${Math.min(s.size, h * 0.84)}px "Arial Black", "Helvetica Neue", Arial, sans-serif`; g.fillText(s.text, w / 2, h / 2 + h * 0.05, w * 0.94);
  }, { smooth: true });
  return new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), fade ? dotFade(new THREE.MeshBasicMaterial({ map: tex }), fade) : new THREE.MeshBasicMaterial({ map: tex }));
}
