// Movement and camera: the thumb control, running, bumping into things, and the camera.
import * as THREE from './lib/three.min.js';
import { SETTINGS as S } from './settings.js';
import { AREA, zoneOf } from './places.js';

const NONE = [];

// ------------------------------------------------------------
//  Which way is "up the screen"? The camera looks north-west and never turns.
// ------------------------------------------------------------
const H = Math.SQRT1_2;
const pitch = THREE.MathUtils.degToRad(S.camera.lookDown);
export const VIEW = {
  right: new THREE.Vector3(H, 0, -H),
  forward: new THREE.Vector3(-H * Math.cos(pitch), -Math.sin(pitch), -H * Math.cos(pitch)),
  up: new THREE.Vector3(-H * Math.sin(pitch), Math.cos(pitch), -H * Math.sin(pitch)),
};

// Turn a direction on the screen (right, up) into a direction on the ground.
function screenToGround(right, up, out) {
  const u = S.joystick.matchThumbAngle ? up / Math.sin(pitch) : up;
  out.x = right * H - u * H;
  out.z = -right * H - u * H;
  const len = Math.hypot(out.x, out.z) || 1;
  out.x /= len; out.z /= len;
  return out;
}

// ------------------------------------------------------------
//  Thumb, mouse and keyboard
// ------------------------------------------------------------
export class Controls {
  constructor(area, ringEl, knobEl) {
    this.area = area; this.ring = ringEl; this.knob = knobEl;
    this.id = null;            // which finger is steering
    this.cx = this.cy = 0;     // middle of the ring
    this.x = this.y = 0;       // where the thumb is
    this.downX = this.downY = 0;
    this.downAt = 0;
    this.dragged = false;
    this.keys = new Set();
    this.onTap = () => {};
    this.onFirstTouch = () => {};
    this.hasSteered = false;

    area.addEventListener('pointerdown', e => this.down(e));
    area.addEventListener('pointermove', e => this.move(e));
    area.addEventListener('pointerup', e => this.up(e, true));
    area.addEventListener('pointercancel', e => this.up(e, false));
    area.addEventListener('lostpointercapture', e => this.up(e, false));
    for (const t of ['touchstart', 'touchmove']) {
      area.addEventListener(t, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    }
    for (const t of ['contextmenu', 'selectstart', 'dragstart', 'gesturestart', 'dblclick']) {
      document.addEventListener(t, e => { if (!(e.target instanceof HTMLInputElement)) e.preventDefault(); });
    }
    const wanted = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
    window.addEventListener('keydown', e => {
      if (e.target instanceof HTMLInputElement || !wanted.has(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault(); this.keys.add(e.code); this.hasSteered = true; this.onFirstTouch();
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.letGo());
  }

  down(e) {
    if (this.id !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
    this.id = e.pointerId;
    try { this.area.setPointerCapture(e.pointerId); } catch { /* not vital */ }
    this.cx = this.x = this.downX = e.clientX;
    this.cy = this.y = this.downY = e.clientY;
    this.downAt = performance.now();
    this.dragged = false;
    this.draw();
    this.onFirstTouch();
  }

  move(e) {
    if (e.pointerId !== this.id) return;
    this.x = e.clientX; this.y = e.clientY;
    if (Math.hypot(this.x - this.downX, this.y - this.downY) > S.joystick.ignoreFirst) {
      this.dragged = this.hasSteered = true;
    }
    // If the thumb goes past the ring, the ring follows it.
    const dx = this.x - this.cx, dy = this.y - this.cy, d = Math.hypot(dx, dy), R = S.joystick.ringRadius;
    if (d > R) { this.cx += dx * (1 - R / d); this.cy += dy * (1 - R / d); }
    this.draw();
  }

  up(e, lifted) {
    if (e.pointerId !== this.id) return;
    const quick = performance.now() - this.downAt < S.joystick.tapTime * 1000;
    const wasTap = lifted && quick && !this.dragged;
    this.id = null;
    this.draw();
    this.onFirstTouch();
    if (wasTap) this.onTap(e.clientX, e.clientY);
  }

  letGo() { this.id = null; this.keys.clear(); this.draw(); }

  draw() {
    const on = this.id !== null;
    this.ring.classList.toggle('on', on);
    if (!on) return;
    this.ring.style.transform = `translate(${this.cx}px,${this.cy}px)`;
    this.knob.style.transform = `translate(${this.x - this.cx}px,${this.y - this.cy}px)`;
  }

  // Fills out.x, out.z with the way to go and returns the speed, 0 to 1.
  read(out) {
    if (this.id !== null) {
      const dx = this.x - this.cx, dy = this.y - this.cy, d = Math.hypot(dx, dy);
      const near = S.joystick.ignoreFirst, full = S.joystick.ringRadius * S.joystick.fullSpeedAt;
      if (d <= near) return 0;
      screenToGround(dx / d, -dy / d, out);
      const k = Math.min(1, (d - near) / (full - near));
      return S.joystick.slowestWalk + (1 - S.joystick.slowestWalk) * k;
    }
    const k = this.keys;
    const r = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    const u = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    if (!r && !u) return 0;
    const l = Math.hypot(r, u);
    screenToGround(r / l, u / l, out);
    return 1;
  }
}

// ------------------------------------------------------------
//  Solid things. Circles and upright rectangles. Anything that overlaps one is
//  pushed straight out, which is what makes the player slide along walls.
// ------------------------------------------------------------
export class Solids {
  constructor() { this.list = []; this.version = 0; this.area = AREA; this.cells = new Map(); }
  // Solid things are filed by 4-metre patches of ground, so a big town is as quick as a small one.
  file(s, add) {
    const [x0, z0, x1, z1] = s.r !== undefined ? [s.x - s.r, s.z - s.r, s.x + s.r, s.z + s.r] : [s.x0, s.z0, s.x1, s.z1];
    for (let x = Math.floor((x0 - 1.1) / 4); x <= Math.floor((x1 + 1.1) / 4); x++) for (let z = Math.floor((z0 - 1.1) / 4); z <= Math.floor((z1 + 1.1) / 4); z++) {
      const k = x * 1000 + z, c = this.cells.get(k);
      if (!add) { if (c) c.splice(c.indexOf(s), 1); } else if (c) c.push(s); else this.cells.set(k, [s]);
    }
  }
  near(x, z) { return this.cells.get(Math.floor(x / 4) * 1000 + Math.floor(z / 4)) || NONE; }
  clear() { this.list = []; this.cells.clear(); this.version++; }
  circle(x, z, r) { return this.keep({ x, z, r }); }
  rect(x0, z0, x1, z1) { return this.keep({ x0, z0, x1, z1 }); }
  keep(s) { this.list.push(s); this.file(s, true); this.version++; return s; }
  remove(s) { const i = this.list.indexOf(s); if (i >= 0) { this.list.splice(i, 1); this.file(s, false); this.version++; } }

  // Moves p out of anything solid. Also removes speed going into the wall.
  push(p, radius, vel) {
    for (let pass = 0; pass < 3; pass++) {
      let hit = false;
      for (const s of this.near(p.x, p.z)) {
        let nx, nz, depth;
        if (s.r !== undefined) {
          const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz);
          depth = s.r + radius - d;
          if (depth <= 0) continue;
          nx = d > 1e-5 ? dx / d : 1; nz = d > 1e-5 ? dz / d : 0;
        } else {
          const qx = Math.max(s.x0, Math.min(p.x, s.x1)), qz = Math.max(s.z0, Math.min(p.z, s.z1));
          const dx = p.x - qx, dz = p.z - qz, d2 = dx * dx + dz * dz;
          if (d2 >= radius * radius) continue;
          if (d2 > 1e-9) {
            const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; depth = radius - d;
          } else {                       // right inside: leave by the nearest side
            const a = p.x - s.x0, b = s.x1 - p.x, c = p.z - s.z0, d = s.z1 - p.z, m = Math.min(a, b, c, d);
            nx = m === a ? -1 : m === b ? 1 : 0; nz = nx ? 0 : m === c ? -1 : 1; depth = m + radius;
          }
        }
        p.x += nx * depth; p.z += nz * depth; hit = true;
        if (vel) {
          const into = vel.x * nx + vel.z * nz;
          if (into < 0) { vel.x -= into * nx; vel.z -= into * nz; }
        }
      }
      if (!hit) break;
    }
  }

  free(x, z, r) {
    for (const s of this.near(x, z)) {
      if (s.r !== undefined) { if (Math.hypot(x - s.x, z - s.z) < s.r + r) return false; }
      else {
        const qx = Math.max(s.x0, Math.min(x, s.x1)), qz = Math.max(s.z0, Math.min(z, s.z1));
        if (Math.hypot(x - qx, z - qz) < r) return false;
      }
    }
    return true;
  }

  clearLine(ax, az, bx, bz, r) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.15);
    for (let i = 1; i <= n; i++) if (!this.free(ax + (bx - ax) * i / n, az + (bz - az) * i / n, r)) return false;
    return true;
  }

  // A map of which spots are free, worked out once and kept until something solid changes.
  grid(r, A = this.area) {
    const key = r.toFixed(2) + A.x0; this.grids ||= {};
    let g = this.grids[key];
    if (!g || g.version !== this.version) {
      const step = 0.4, w = Math.round((A.x1 - A.x0) / step) + 1, h = Math.round((A.z1 - A.z0) / step) + 1, ok = new Uint8Array(w * h);
      for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) ok[z * w + x] = this.free(A.x0 + x * step, A.z0 + z * step, r) ? 1 : 0;
      g = this.grids[key] = { version: this.version, step, w, h, ok };
    }
    return g;
  }

  // For "tap to walk" and for customers: find a way round things. Returns a list of points.
  route(ax, az, bx, bz, r) {
    if (this.free(bx, bz, r) && this.clearLine(ax, az, bx, bz, r)) return [{ x: bx, z: bz }];
    const { step, w, h: tall, ok } = this.grid(r, zoneOf(ax, az)), A = zoneOf(ax, az);
    const ix = v => Math.max(0, Math.min(w - 1, Math.round((v - A.x0) / step))), iz = v => Math.max(0, Math.min(tall - 1, Math.round((v - A.z0) / step)));
    const X = k => A.x0 + (k % w) * step, Z = k => A.z0 + ((k / w) | 0) * step;
    const from = new Int32Array(w * tall).fill(-1); let start = iz(az) * w + ix(ax);
    if (!ok[start]) { let near = Infinity; const sx = ix(ax), sz = iz(az); for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) { const x = sx + dx, z = sz + dz, k = z * w + x; if (x < 0 || z < 0 || x >= w || z >= tall || !ok[k]) continue; const d = Math.hypot(X(k) - ax, Z(k) - az) + (this.clearLine(ax, az, X(k), Z(k), 0.24) ? 0 : 3); if (d < near) { near = d; start = k; } } }
    const q = [start], begin = { x: X(start), z: Z(start) };
    from[start] = start;
    let best = start, bestD = Infinity;
    for (let h = 0; h < q.length; h++) {
      const cur = q[h], cx = cur % w, cz = (cur / w) | 0, d = Math.hypot(X(cur) - bx, Z(cur) - bz);
      if (d < bestD) { bestD = d; best = cur; if (d < step * 0.8) break; }
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx, z = cz + dz, k = z * w + x;
        if ((!dx && !dz) || x < 0 || z < 0 || x >= w || z >= tall || from[k] !== -1 || !ok[k]) continue;
        if (dx && dz && !(ok[cz * w + x] && ok[z * w + cx])) continue;     // no cutting corners
        from[k] = cur; q.push(k);
      }
    }
    const pts = [];
    for (let k = best; k !== start; k = from[k]) pts.unshift({ x: X(k), z: Z(k) }); if (Math.hypot(begin.x - ax, begin.z - az) > step) pts.unshift(begin);
    if (bestD < step && this.free(bx, bz, r)) pts.push({ x: bx, z: bz });
    // Straighten the path out.
    const out = []; let cx = ax, cz = az, i = 0;
    while (i < pts.length) {
      let j = pts.length - 1;
      while (j > i && !this.clearLine(cx, cz, pts[j].x, pts[j].z, r)) j--;
      out.push(pts[j]); cx = pts[j].x; cz = pts[j].z; i = j + 1;
    }
    return out;
  }
}

// ------------------------------------------------------------
//  The player's running
// ------------------------------------------------------------
export class Runner {
  constructor(solids) {
    this.solids = solids;
    this.pos = new THREE.Vector3(S.player.startX, 0, S.player.startZ);
    this.vel = new THREE.Vector3();
    this.yaw = Math.PI * 0.25;      // facing the camera to begin with
    this.speed = 0;                 // how fast they are really going
    this.still = 0;                 // seconds spent standing still
    this.path = null;
    this.dir = { x: 0, z: 0 };
    this.stuck = 0;
    this.ride = null;               // what they're riding, if anything
    this.push = 0;
    this.base = S.player.runSpeed;
  }

  walkTo(x, z) {
    this.path = this.solids.route(this.pos.x, this.pos.z, x, z, (this.ride ? this.ride.size : S.player.bodyRadius) + 0.03);
    this.stuck = 0;
    return this.path[this.path.length - 1];
  }

  // Riding: you point, it turns and goes. Bigger things take wider corners.
  drive(dt, controls) {
    const V = this.ride, top = Math.max(V.speed * this.base, S.player.runSpeed * 1.15); let want = controls.read(this.dir);
    if (want > 0) this.path = null;
    else if (this.path && this.path.length) {
      const t = this.path[0], dx = t.x - this.pos.x, dz = t.z - this.pos.z, d = Math.hypot(dx, dz), last = this.path.length === 1;
      if (d < (last ? 0.9 : 1.6)) this.path.shift();
      else { this.dir.x = dx / d; this.dir.z = dz / d; want = last ? Math.min(1, Math.max(0.2, d / 6)) : 0.75; this.stuck = this.speed < 0.4 ? this.stuck + dt : 0; if (this.stuck > 0.7) this.path = null; }
    }
    let d = 0;
    if (want > 0) {
      d = Math.atan2(this.dir.x, this.dir.z) - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      const turn = d * (1 - Math.exp(-dt * 11)), most = V.turn * dt; this.yaw += Math.max(-most, Math.min(most, turn)); this.still = 0;
    } else this.still += dt;
    const aim = want * top * Math.max(0.3, 1 - Math.abs(d) / Math.PI * 0.8), step = top / (aim > this.push ? V.speedUp : V.slowDown) * dt;
    this.push += Math.max(-step, Math.min(step, aim - this.push));
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), ox = this.pos.x, oz = this.pos.z; this.vel.x = fx * this.push; this.vel.z = fz * this.push;
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.solids.push(this.pos, V.size, this.vel);
    this.speed = Math.hypot(this.pos.x - ox, this.pos.z - oz) / dt; this.push = Math.min(this.push, Math.max(this.vel.x * fx + this.vel.z * fz, this.speed * 0.9)); this.want = want;
  }

  step(dt, controls) {
    if (!(dt > 0)) return;              // no time has passed: nothing to do (and never divide by it)
    if (this.ride) { this.drive(dt, controls); return; }
    const P = S.player;
    let want = controls.read(this.dir);
    if (want > 0) this.path = null;
    else if (this.path && this.path.length) {
      const t = this.path[0], dx = t.x - this.pos.x, dz = t.z - this.pos.z, d = Math.hypot(dx, dz);
      const last = this.path.length === 1;
      if (d < (last ? 0.08 : 0.2)) { this.path.shift(); }
      else {
        this.dir.x = dx / d; this.dir.z = dz / d;
        want = last ? Math.min(1, Math.max(0.15, d / 0.5)) : 1;
        this.stuck = this.speed < 0.3 ? this.stuck + dt : 0;
        if (this.stuck > 0.5) this.path = null;
      }
    }

    // Speed up, slow down and change direction by the same steady amount.
    const tx = this.dir.x * want * P.runSpeed, tz = this.dir.z * want * P.runSpeed;
    const dx = tx - this.vel.x, dz = tz - this.vel.z, gap = Math.hypot(dx, dz);
    const most = P.runSpeed / (want > 0 ? P.speedUpTime : P.stopTime) * dt;
    const k = gap > most ? most / gap : 1;
    this.vel.x += dx * k; this.vel.z += dz * k;

    const ox = this.pos.x, oz = this.pos.z;
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    this.solids.push(this.pos, P.bodyRadius, this.vel);
    this.speed = Math.hypot(this.pos.x - ox, this.pos.z - oz) / dt;

    if (want > 0) {
      const aim = Math.atan2(this.dir.x, this.dir.z);
      let d = (aim - this.yaw) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
      this.yaw += d * (1 - Math.exp(-dt * 2.3 / P.turnTime));
      this.still = 0;
    } else this.still += dt;
    this.want = want;
  }
}

// ------------------------------------------------------------
//  The camera. It moves in whole chunky pixels so the ground never shimmers,
//  and the finished picture is nudged by the leftover amount so it still glides.
// ------------------------------------------------------------
export class FollowCamera {
  constructor(renderer, canvas) {
    this.renderer = renderer; this.canvas = canvas;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 90);
    this.cam.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(VIEW.right, VIEW.up, VIEW.forward.clone().negate()));
    this.focus = new THREE.Vector3(S.player.startX, 0.6, S.player.startZ);
    this.ahead = new THREE.Vector3();
    this.zoom = 1;                  // bigger = further away, used when riding
    this.extra = 0;                 // how many times the picture has been made chunkier
    this.resize();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight, dpr = window.devicePixelRatio || 1;
    const C = S.camera;
    this.w = w; this.h = h; this.dpr = dpr;
    this.viewW = Math.max(C.viewWidth, C.minViewHeight * w / h);
    // One chunky pixel is always a whole number of real screen pixels.
    const perMetre = S.picture.pixelsAcross / C.viewWidth;
    const ideal = w * dpr / (this.viewW * perMetre);
    this.scale = Math.max(1, Math.round(ideal)) + this.extra;
    const W = Math.ceil(w * dpr / this.scale) + 4, Ht = Math.ceil(h * dpr / this.scale) + 4;
    this.pixW = W; this.pixH = Ht;
    this.near = this.viewW;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(W, Ht, false);
    this.canvas.style.width = W * this.scale / dpr + 'px';
    this.canvas.style.height = Ht * this.scale / dpr + 'px';
    this.left = Math.round((w * dpr - W * this.scale) / 2); this.top = Math.round((h * dpr - Ht * this.scale) / 2);
    this.lens();
  }

  // How much of the world fits in the picture.
  lens() {
    const { w, h, pixW: W, pixH: Ht } = this; this.viewW = this.near * this.zoom;
    this.ppm = w * this.dpr / this.scale / this.viewW;     // chunky pixels in a metre
    this.cssPerM = w / this.viewW;                         // page pixels in a metre
    Object.assign(this.cam, { left: -W / 2 / this.ppm, right: W / 2 / this.ppm, top: Ht / 2 / this.ppm, bottom: -Ht / 2 / this.ppm });
    this.cam.updateProjectionMatrix();
    // How much ground is on screen, with a margin, so things far away can be skipped.
    this.half = { x: this.viewW / 2 + 2, z: h / this.cssPerM / 2 / Math.sin(pitch) + 5 };
  }

  update(dt, runner, calm) {
    const C = S.camera;
    const a = 1 - Math.exp(-dt / C.lookAheadSoftness), f = 1 - Math.exp(-dt / C.softness);
    const far = runner.ride ? runner.ride.zoomOut : 1; if (Math.abs(far - this.zoom) > 0.002) { this.zoom += (far - this.zoom) * (1 - Math.exp(-dt * 3)); if (Math.abs(far - this.zoom) < 0.004) this.zoom = far; this.lens(); }
    const fast = Math.hypot(runner.vel.x, runner.vel.z), k = calm ? 0 : C.lookAhead / (runner.ride ? runner.base : S.player.runSpeed) * Math.min(1, 12 / Math.max(fast, 0.01));
    this.ahead.x += (runner.vel.x * k - this.ahead.x) * a;
    this.ahead.z += (runner.vel.z * k - this.ahead.z) * a;
    this.focus.x += (runner.pos.x + this.ahead.x - this.focus.x) * f;
    this.focus.z += (runner.pos.z + this.ahead.z - this.focus.z) * f;
    this.place();
  }

  place() {
    const a = this.focus.dot(VIEW.right), b = this.focus.dot(VIEW.up);
    const sa = Math.round(a * this.ppm) / this.ppm, sb = Math.round(b * this.ppm) / this.ppm;
    this.a = a; this.b = b;
    this.cam.position.copy(this.focus)
      .addScaledVector(VIEW.right, sa - a).addScaledVector(VIEW.up, sb - b).addScaledVector(VIEW.forward, -40);
    const k = this.ppm * this.scale;
    const ox = this.left + Math.round((sa - a) * k), oy = this.top + Math.round((b - sb) * k);
    this.canvas.style.transform = `translate3d(${ox / this.dpr}px,${oy / this.dpr}px,0)`;
  }

  // Is this spot on the ground (give or take some metres) in the picture?
  sees(x, z, extra = 0) {
    const dx = x - this.focus.x, dz = z - this.focus.z;
    return Math.abs(dx - dz) * H < this.viewW / 2 + extra && Math.abs(dx + dz) * H < this.h / this.cssPerM / 2 / Math.sin(pitch) + extra;
  }

  // A point in the world -> a point on the page.
  toPage(x, y, z, out) {
    const R = VIEW.right, U = VIEW.up;
    out.x = this.w / 2 + (x * R.x + z * R.z - this.a) * this.cssPerM;
    out.y = this.h / 2 - (x * U.x + y * U.y + z * U.z - this.b) * this.cssPerM;
    return out;
  }

  // A point on the page -> a point on the ground.
  toGround(px, py, out) {
    const r = (px - this.w / 2) / this.cssPerM + this.a, u = ((this.h / 2 - py) / this.cssPerM + this.b) / Math.sin(pitch);
    out.x = r * H - u * H; out.z = -r * H - u * H;
    return out;
  }
}
