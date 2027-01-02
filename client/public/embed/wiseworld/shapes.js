// Small helpers for making coloured 3D shapes in code and joining them together.
import * as THREE from './lib/three.min.js';

// A repeatable "random" so the town looks the same every time.
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const c = new THREE.Color();

// Give a shape one colour. shade() can change it point by point.
export function paint(geo, colour, shade) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  c.set(colour);
  for (let i = 0; i < n; i++) {
    const k = shade ? shade(g.attributes.position, g.attributes.normal, i) : 1;
    col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export function at(geo, x, y, z, rx = 0, ry = 0, rz = 0) {
  if (rx) geo.rotateX(rx);
  if (rz) geo.rotateZ(rz);
  if (ry) geo.rotateY(ry);
  return geo.translate(x, y, z);
}

export const box = (w, h, d, colour, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
  at(paint(new THREE.BoxGeometry(w, h, d), colour), x, y, z, rx, ry, rz);

export const tube = (rTop, rBottom, h, sides, colour, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
  at(paint(new THREE.CylinderGeometry(rTop, rBottom, h, sides), colour), x, y, z, rx, ry, rz);

export function ball(r, colour, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, detail = 12) {
  const g = new THREE.SphereGeometry(r, detail, Math.ceil(detail * 0.7));
  g.scale(sx, sy, sz);
  return at(paint(g, colour), x, y, z);
}

export const pill = (r, len, colour, x = 0, y = 0, z = 0, rx = 0, rz = 0, sides = 9) =>
  at(paint(new THREE.CapsuleGeometry(r, len, sides < 9 ? 2 : 3, sides), colour), x, y, z, rx, 0, rz);

// Join many shapes into one, so the phone draws them in a single go.
export function join(list) {
  const parts = list.map(g => (g.index ? g.toNonIndexed() : g));
  const total = parts.reduce((a, g) => a + g.attributes.position.count, 0);
  const out = new THREE.BufferGeometry();
  const names = ['position', 'normal', 'color'];
  if (parts.every(g => g.attributes.uv)) names.push('uv');
  if (parts.every(g => g.attributes.skinIndex)) names.push('skinIndex', 'skinWeight');
  for (const name of names) {
    const size = parts[0].attributes[name].itemSize;
    const Type = name === 'skinIndex' ? Uint16Array : Float32Array;
    const arr = new Type(total * size);
    let o = 0;
    for (const g of parts) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  return out;
}

// A dark line round things, like the old art: the same shape, slightly fatter, seen from inside.
export function outlineMaterial(width = 0.022) {
  const m = new THREE.MeshBasicMaterial({ color: '#1c1018', side: THREE.BackSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>\n transformed += normalize(normal) * ${width.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => 'outline' + width;
  return m;
}

// A picture drawn in code, used as a surface.
export function canvasTexture(w, h, draw, { repeat = false, smooth = false } = {}) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// Lets a shape turn see-through in a dotted pattern. fade.value: 1 = solid, 0 = gone.
export function dotFade(mat, fade) {
  mat.onBeforeCompile = s => {
    s.uniforms.uFade = fade;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFade;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        if (uFade < 0.99) { vec2 q = floor(mod(gl_FragCoord.xy, 4.0));
          float b = mod(q.x + q.y * 2.0, 4.0) * 4.0 + mod(q.y + floor(q.x * 0.5) * 2.0, 4.0); if (uFade * 16.0 < b + 0.5) discard; }`);
  };
  mat.customProgramCacheKey = () => 'dotFade';
  return mat;
}

// The same, for buildings: windows light up after dark. night.value: 0 = day, 1 = night.
export function nightFade(mat, fade, night) {
  dotFade(mat, fade); const first = mat.onBeforeCompile;
  mat.onBeforeCompile = s => {
    first(s); s.uniforms.uNight = night;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow; varying vec3 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow; vSpot = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; varying float vGlow; varying vec3 vSpot;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (uNight > 0.01 && vGlow > 0.5) { float on = 1.0; if (vGlow > 1.5) { vec3 c = floor(vec3(vSpot.x / 1.25, vSpot.y / 2.5, vSpot.z / 1.25)); on = step(0.52, fract(sin(dot(c, vec3(12.9, 78.2, 37.7))) * 4375.5)); }
          diffuseColor.rgb *= 1.0 - 0.55 * uNight; totalEmissiveRadiance += vec3(1.0, 0.66, 0.26) * 0.85 * uNight * on; }`);
  };
  mat.customProgramCacheKey = () => 'nightFade'; return mat;
}
