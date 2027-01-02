// The title screen: the real town behind a big chunky logo, with you and Biscuit running round the fountain.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';

const $ = id => document.getElementById(id), T = S.title;
// Each letter is drawn on a little grid. # is a block.
const LETTERS = {
  W: ['##.....##', '##.....##', '##..#..##', '##.###.##', '#########', '.###.###.', '.##...##.'], I: ['####', '.##.', '.##.', '.##.', '.##.', '.##.', '####'], S: ['.######', '##.....', '##.....', '.#####.', '.....##', '.....##', '######.'],
  E: ['######', '##....', '##....', '#####.', '##....', '##....', '######'], R: ['######.', '##...##', '##...##', '######.', '##.##..', '##..##.', '##...##'], L: ['##....', '##....', '##....', '##....', '##....', '##....', '######'], D: ['#####..', '##..##.', '##...##', '##...##', '##...##', '##..##.', '#####..'],
  // The O is a helmet: g = green, c = stripe, k = visor, b = shine
  O: ['..gccg..', '.ggccgg.', 'gggccggg', 'kkkkkkkk', 'kkbkkkkk', 'gkkkkkkg', '.ggccgg.'],
};
function logo() {
  const back = [], side = [], face = [], cell = (x, y, c, l, w = 1, h = 1) => l.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`);
  const word = (text, x0, y0) => { let x = x0; for (const ch of text) { const L = LETTERS[ch]; L.forEach((row, y) => [...row].forEach((v, i) => { if (v === '.') return; const X = x + i, Y = y0 + y;
    cell(X - 0.6, Y - 0.6, '#1c110b', back, 2.2, 3.1); cell(X, Y + 0.2, v === '#' ? '#a8501c' : '#14564a', side, 1.03, 1.7);
    cell(X, Y, v === '#' ? ['#fffaf0', '#fff3d8', '#ffe9ae', '#ffdc7c', '#ffce52', '#fbbb36', '#f3a52a'][y] : { g: y < 2 ? '#35c3a6' : '#1f9f86', c: '#fff6e4', k: '#14202e', b: '#8fd0ff' }[v], face, 1.03, 1.03); })); x += L[0].length + 1; } };
  word('WISE', 6.5, 1); word('WORLD', 1, 10.6);
  return `<svg viewBox="0 0 43 20" shape-rendering="crispEdges" role="img" aria-label="WiseWorld">${back.join('')}${side.join('')}${face.join('')}</svg>`;
}

export class Title {
  constructor(hooks) {
    this.hooks = hooks; this.on = true; this.a = 0.6; this.hero = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, speed: 0, still: 0 }; document.body.classList.add('title');
    $('logo').innerHTML = logo(); const old = hooks.played; $('play').textContent = old ? 'Continue' : 'Play'; $('titleinfo').textContent = old || ''; $('titleinfo').hidden = !old; $('fresh').hidden = !old;
    $('play').addEventListener('click', () => { if (this.going) return; this.going = true; hooks.wake(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) { this.play(); return; } $('curtain').classList.add('on'); setTimeout(() => { this.play(); $('curtain').classList.remove('on'); }, 300); });
    let sure = -1e9; $('fresh').addEventListener('click', () => { if (performance.now() - sure < 4000) hooks.fresh(); else { sure = performance.now(); $('fresh').textContent = 'Tap again to wipe everything'; setTimeout(() => { $('fresh').textContent = 'Start a new game'; }, 4000); } });
  }
  play() { if (!this.on) return; this.on = false; document.body.classList.remove('title'); $('title').hidden = true; this.hooks.play(); }

  step(dt, { player, dog, camera, world, crowd, extras, calm }) {
    if (!(dt > 0)) return; const h = this.hero, R = T.circle; h.speed = calm ? 0 : T.runSpeed; this.a += h.speed / R * dt; const a = this.a;
    if (calm) { h.pos.set(3.2, 0, 3.2); h.yaw = Math.PI / 4; player.waveFor = 1; } else { h.pos.set(Math.sin(a) * R, 0, Math.cos(a) * R); h.yaw = a + Math.PI / 2; }
    player.update(dt, { x: h.pos.x, z: h.pos.z, yaw: h.yaw, speed: h.speed, carrying: false });
    const b = a - 1.5 / R; dog.pos.set(calm ? 4.2 : Math.sin(b) * R, 0, calm ? 2.9 : Math.cos(b) * R); dog.yaw = calm ? h.yaw : b + Math.PI / 2; dog.speed = h.speed; h.still = calm ? 9 : 0; dog.update(dt, h);
    if (camera.zoom !== T.zoom) { camera.zoom = T.zoom; camera.lens(); } const down = camera.h / camera.cssPerM * T.lower / 0.766 * Math.SQRT1_2; camera.focus.set(-down, 0.6, -down); camera.place();
    crowd.update(dt); extras.update(dt, h, dog, false, null, calm, crowd.people.filter(p => p.body).map(p => [p.x, p.z, 1.1])); world.update(dt, h.pos, camera);
  }
}
