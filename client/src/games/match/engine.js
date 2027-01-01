// It's a Match! A match-3 game about getting your first job.
// Engine ported from the standalone HTML game: plain canvas + WebAudio, no libraries.
// The React page (Match.jsx) owns the menu, HUD and result panel; this file runs the board.
// Tuning: TARGET (daily score target), tile colours and tips are near the top of createMatch.
// Sprite sheet: 1536x1536, magenta background; tile centres and widths are in AssetLoader.load.

export function createMatch({ canvas, els, sheetUrl, search = "", onEvent = () => {} }) {
  const $ = (id) => els[id],
    ctx = canvas.getContext("2d");
  const listeners = [];
  function on(t, type, fn, opt) {
    if (!t) return;
    t.addEventListener(type, fn, opt);
    listeners.push([t, type, fn, opt]);
  }
  const colours = [
    "#ef4252",
    "#358cff",
    "#4ec85d",
    "#ffd032",
    "#ff8939",
    "#a763ea",
    "#26d3da",
    "#ff78aa",
    "#ffc539",
  ];
  const tips = [
    ["Briefcase", "Try a short placement to explore a role."],
    ["Graduation cap", "Check graduate scheme deadlines early."],
    ["CV", "Show the impact of your work with numbers."],
    ["Idea", "Build a small project to demonstrate a skill."],
    ["Calendar", "Set a reminder two days before the deadline."],
    ["Search", "Try different job titles for the same skill."],
    ["Interview", "Describe the situation, task, action and result."],
    ["Shield", "Never pay to apply for a job."],
    ["WISE Orb", "Swap with any neighbour to clear a 3 × 3 area."],
  ];
  const TARGET = 3000,
    fmt = (n) => n.toLocaleString("en-GB"),
    clamp = (n) => Math.max(0, Math.min(1, n));
  const X = (i) => i % 8,
    Y = (i) => Math.floor(i / 8),
    near = (a, b) =>
      a >= 0 && b >= 0 && a < 64 && b < 64 && Math.abs(X(a) - X(b)) + Math.abs(Y(a) - Y(b)) === 1;
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  function surface(w, h = w) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  function box(c, x, y, w, h, r, colour) {
    c.fillStyle = colour;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function glow(c, x, y, r, colour) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, colour);
    g.addColorStop(1, colour.slice(0, 7) + "00");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  class AssetLoader {
    constructor() {
      this.images = colours.map((colour, i) => {
        const s = surface(160),
          c = s.getContext("2d"),
          g = c.createLinearGradient(0, 0, 0, 155);
        g.addColorStop(0, "white");
        g.addColorStop(0.24, colour);
        g.addColorStop(1, "#172051");
        box(c, 3, 3, 154, 154, i === 8 ? 77 : 29, g);
        box(c, 10, 10, 140, 140, 32, colour + "99");
        box(c, 16, 13, 128, 56, 22, "#ffffff42");
        c.fillStyle = "white";
        c.textAlign = "center";
        c.font = "bold 60px sans-serif";
        c.fillText(["JOB", "ED", "CV", "!", "31", "?", "…", "♥", "★"][i], 80, 104);
        return s;
      });
    }
    async load(url) {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (Math.abs(img.width / img.height - 1) > 0.08) throw Error("Use a square sheet");
      const s = surface(1536),
        c = s.getContext("2d", { willReadFrequently: true });
      c.drawImage(img, 0, 0, 1536, 1536);
      const pixels = c.getImageData(0, 0, 1536, 1536),
        d = pixels.data;
      if (d[0] < 170 || d[1] > 90 || d[2] < 170) throw Error("Use a magenta background");
      // Soft key against compressed pink. Green is the opacity signal for additive light sprites.
      for (let p = 0; p < d.length; p += 4) {
        const r = d[p],
          g = d[p + 1],
          b = d[p + 2],
          y = p / 6144,
          x = (p / 4) % 1536;
        if (y >= 1024 && x > 400) {
          d[p + 3] = Math.max(0, g - 4);
          d[p] = 255;
          d[p + 1] = 250;
          d[p + 2] = x > 770 && x < 1120 ? 255 : 185;
        } else {
          const a = clamp((196 - (Math.min(r, b) - g)) / 95);
          d[p + 3] = 255 * a;
          if (a > 0 && a < 1) {
            d[p] = (r - 255 * (1 - a)) / a;
            d[p + 1] = g / a;
            d[p + 2] = (b - 255 * (1 - a)) / a;
          }
        }
      }
      c.putImageData(pixels, 0, 0);
      this.images = range(12).map((i) => {
        const out = surface(256),
          o = out.getContext("2d"),
          row = i >> 2,
          w = [316, 316, 302, 350, 346, 340][row < 2 ? row : i - 6];
        o.imageSmoothingQuality = "high";
        o.drawImage(
          s,
          [231, 589, 947, 1305][i % 4] - w / 2,
          [388, 776, 1208][row] - w / 2,
          w,
          w,
          0,
          0,
          256,
          256,
        );
        return out;
      });
    }
  }
  class DailySeed {
    static today() {
      return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/London" }).format(new Date());
    }
    static mulberry32(key) {
      let a = 0;
      for (const ch of key) a = (Math.imul(a, 31) + ch.charCodeAt(0)) | 0;
      return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
  }
  // Board uses stable tile objects so animations can follow a tile through gravity.
  class Board {
    constructor(random) {
      this.random = random;
      this.cells = [];
      this.fill();
    }
    tile() {
      return { type: Math.floor(this.random() * 8) };
    }
    fill() {
      do {
        const a = (this.cells = []);
        for (let i = 0; i < 64; i++) {
          let t;
          do {
            t = this.tile();
          } while (
            [1, 8].some(
              (d) =>
                (d === 1 ? X(i) : Y(i)) >= 2 && a[i - d].type === t.type && a[i - d * 2].type === t.type,
            )
          );
          a.push(t);
        }
      } while (!this.move());
    }
    swap(i, j) {
      const a = this.cells;
      [a[i], a[j]] = [a[j], a[i]];
    }
    groups() {
      const a = this.cells,
        out = [];
      for (const step of [1, 8])
        for (let line = 0; line < 8; line++) {
          const start = step === 1 ? line * 8 : line;
          for (let k = 0; k < 8;) {
            const i = start + k * step,
              type = a[i].type,
              ids = [i];
            k++;
            while (k < 8 && a[start + k * step].type === type) ids.push(start + k++ * step);
            if (type === 8 || ids.length < 3) continue;
            // Merge intersecting runs without merging parallel, touching runs.
            const set = new Set(ids);
            let cross = false;
            for (let n = out.length - 1; n >= 0; n--)
              if (ids.some((v) => out[n].set.has(v))) {
                for (const v of out[n].set) set.add(v);
                out.splice(n, 1);
                cross = true;
              }
            out.push({ set, cross, step });
          }
        }
      return out;
    }
    move() {
      const a = this.cells;
      for (let i = 0; i < 64; i++)
        for (const j of [i + 1, i + 8]) {
          if (!near(i, j)) continue;
          if (a[i].type === 8 || a[j].type === 8) return [i, j];
          if (a[i].type === a[j].type) continue;
          this.swap(i, j);
          const valid = this.groups().length;
          this.swap(i, j);
          if (valid) return [i, j];
        }
    }
    shuffle() {
      const a = this.cells;
      for (let attempt = 0; attempt < 100; attempt++) {
        for (let i = 63; i > 0; i--) this.swap(i, Math.floor(this.random() * (i + 1)));
        if (!this.groups().length && this.move()) return;
      }
      const powers = a.filter((t) => t.line).map((t) => t.line);
      this.fill();
      powers.forEach((line, i) => (this.cells[i].line = line));
    }
    resolve(pair = []) {
      const a = this.cells,
        hit = new Set(),
        created = new Map(),
        fx = [];
      for (const { set, cross, step } of this.groups()) {
        for (const i of set) hit.add(i);
        if (set.size < 4) continue;
        const ids = [...set],
          i = pair.find((v) => set.has(v)) ?? ids[ids.length >> 1];
        created.set(i, cross || set.size >= 5 ? { type: 8 } : { type: a[i].type, line: step });
      }
      pair.forEach((i) => {
        if (a[i].type === 8) hit.add(i);
      });
      // Set iteration visits newly added cells once, including chained specials.
      for (const i of hit) {
        const t = a[i];
        if (t.type === 8) {
          fx.push([i, "orb"]);
          for (let j = 0; j < 64; j++)
            if (Math.abs(X(i) - X(j)) <= 1 && Math.abs(Y(i) - Y(j)) <= 1) hit.add(j);
        } else if (t.line) {
          fx.push([i, t.line]);
          for (let k = 0; k < 8; k++) hit.add(t.line === 1 ? Y(i) * 8 + k : k * 8 + X(i));
        }
      }
      return { hit, created, fx };
    }
    fall({ hit, created }) {
      const a = this.cells;
      for (const i of hit) a[i] = created.get(i) || null;
      for (let col = 0; col < 8; col++) {
        let dest = 56 + col;
        for (let i = dest; i >= 0; i -= 8)
          if (a[i]) {
            const t = a[i];
            t.drop = (dest - i) / 8;
            a[dest] = t;
            dest -= 8;
          }
        const count = Y(dest) + 1;
        for (; dest >= 0; dest -= 8) a[dest] = { ...this.tile(), drop: count };
      }
    }
  }
  class AudioManager {
    enabled = true;
    start() {
      if (!this.enabled || !window.AudioContext) return;
      if (this.c) {
        this.c.resume();
        return;
      }
      const c = (this.c = new AudioContext()),
        master = (this.master = c.createGain());
      master.gain.value = 0.55;
      master.connect(c.destination);
      for (const f of [110, 164.81, 220.5]) {
        const o = c.createOscillator(),
          v = c.createGain();
        o.frequency.value = f;
        v.gain.value = 0.013;
        o.connect(v).connect(master);
        o.start();
      }
    }
    tone(f, d = 0.25, delay = 0, amp = 0.13, end = f) {
      if (!this.c || !this.enabled) return;
      const c = this.c,
        t = c.currentTime + delay,
        o = c.createOscillator(),
        v = c.createGain();
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(end, t + d);
      v.gain.setValueAtTime(0, t);
      v.gain.linearRampToValueAtTime(amp, t + 0.012);
      v.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(v).connect(this.master);
      o.start(t);
      o.stop(t + d);
    }
    whoosh() {
      if (!this.enabled || !this.c) return;
      const c = this.c,
        t = c.currentTime,
        b = c.createBuffer(1, Math.floor(c.sampleRate * 0.4), c.sampleRate);
      const samples = b.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] = (Math.random() - 0.5) * Math.sin((Math.PI * i) / samples.length) * 0.18;
      const noise = c.createBufferSource(),
        filter = c.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(400, t);
      filter.frequency.exponentialRampToValueAtTime(4800, t + 0.4);
      noise.buffer = b;
      noise.connect(filter).connect(this.master);
      noise.start();
    }
    chime(chain, plan) {
      const f = 480 * 2 ** (Math.min(chain, 10) / 8);
      this.tone(f, 0.55);
      this.tone(f * 1.5, 0.45, 0.06, 0.07);
      if (plan.created.size) this.whoosh();
      if (
        plan.fx.some(([, kind]) => kind === "orb") ||
        [...plan.created.values()].some((t) => t.type === 8)
      )
        this.tone(148, 1.3, 0, 0.28);
    }
    toggle() {
      this.enabled = !this.enabled;
      if (this.enabled) this.start();
      else this.c?.suspend();
    }
  }
  class FXSystem {
    constructor() {
      this.items = [];
    }
    burst(plan, chain, board) {
      const push = (i, kind, life, extra = {}) =>
        this.items.push({ x: X(i) + 0.5, y: Y(i) + 0.5, kind, life, t: 0, ...extra });
      const ids = [...plan.hit],
        centre = ids[ids.length >> 1];
      for (const i of ids) {
        push(i, 9, 0.36);
        for (let k = 0; k < 5 && this.items.length < 260; k++)
          push(i, "dust", 0.42 + Math.random() * 0.5, {
            vx: Math.random() * 5 - 2.5,
            vy: -Math.random() * 4,
            colour: colours[board.cells[i].type],
          });
      }
      for (const [i, kind] of plan.fx) push(i, kind === "orb" ? 10 : kind, 0.54);
      for (const i of plan.created.keys()) push(i, 11, 0.75);
      if (ids.length >= 5 || chain >= 3) this.shake = 0.32;
      push(centre, "text", 0.85, {
        label: ["NICE!", "GREAT!", "BRILLIANT!", "WISE!"][
          Math.min(3, chain - 1 + (ids.length >= 5 ? 1 : 0))
        ],
      });
    }
    draw(c, u, dt, images) {
      this.shake = Math.max(0, (this.shake || 0) - dt);
      for (const f of this.items) {
        f.t += dt;
        const p = clamp(f.t / f.life),
          x = f.x * u,
          y = f.y * u;
        c.save();
        c.globalAlpha = 1 - p * p;
        c.globalCompositeOperation = "lighter";
        if (f.kind === "dust") {
          glow(c, x + f.vx * f.t * u, y + (f.vy * f.t + 4 * f.t * f.t) * u, u * 0.11 * (1 - p), f.colour);
        } else if (f.kind === "text") {
          c.globalCompositeOperation = "source-over";
          c.translate(Math.max(2.3 * u, Math.min(5.7 * u, x)), y - p * u);
          const s = 0.7 + 0.3 * back(clamp(p * 4));
          c.scale(s, s);
          c.font = "italic 1000 " + u * 0.56 + "px Arial";
          c.textAlign = "center";
          c.lineWidth = u * 0.08;
          c.strokeStyle = "#222064";
          c.strokeText(f.label, 0, 0);
          const g = c.createLinearGradient(0, -u * 0.4, 0, 0);
          g.addColorStop(0, "white");
          g.addColorStop(1, "#ffbe37");
          c.fillStyle = g;
          c.shadowColor = "#ffb03a";
          c.shadowBlur = 12;
          c.fillText(f.label, 0, 0);
        } else if (f.kind === 1 || f.kind === 8) {
          c.translate(x, y);
          if (f.kind === 8) c.rotate(Math.PI / 2);
          box(c, -8 * u, -u * 0.19, 16 * u, 0.38 * u, 0, "#53ccff77");
          box(c, -8 * u, -u * 0.05, 16 * u, 0.1 * u, 0, "white");
        } else {
          const w = u * (f.kind === 10 ? 1 + 4 * p : 0.65 + 1.6 * p);
          if (images[f.kind]) c.drawImage(images[f.kind], x - w / 2, y - w / 2, w, w);
          else glow(c, x, y, w / 2, "#fffacd");
        }
        c.restore();
      }
      this.items = this.items.filter((f) => f.t < f.life);
    }
  }
  const back = (p) => 1 + 2.70158 * (p - 1) ** 3 + 1.70158 * (p - 1) ** 2;
  const cubic = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
  class Renderer {
    constructor(assets) {
      this.assets = assets;
      this.bloom = true;
      this.stars = range(125).map(() => [Math.random(), Math.random(), Math.random()]);
      this.resize();
      on(window, "resize", () => this.resize());
    }
    resize() {
      const w = (this.w = innerWidth),
        h = (this.h = innerHeight),
        d = (this.d = Math.min(2, devicePixelRatio || 1));
      canvas.width = w * d;
      canvas.height = h * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      const size = (this.size =
        h < 510 && w > 630 ? Math.min(h - 28, w - 385) : Math.max(120, Math.min(704, w - 26, h - 225)));
      this.u = size / 8;
      this.left = (w - size) / 2;
      this.top = (h - size) / 2 + (h < 510 && w > 630 ? 0 : 35);
      els.root.style.setProperty("--top", this.top - 84 + "px");
      els.root.style.setProperty("--size", size + "px");
      this.light = surface(Math.ceil(size / 3));
      const bg = (this.bg = surface(w * d, h * d)),
        c = bg.getContext("2d");
      c.scale(d, d);
      c.fillStyle = "#040824";
      c.fillRect(0, 0, w, h);
      glow(c, 0.42 * w, 0.35 * h, Math.max(w, h) * 0.7, "#26388c");
      glow(c, 0.04 * w, 0.62 * h, w * 0.47, "#472594cc");
      glow(c, 0.96 * w, 0.36 * h, w * 0.47, "#004b83d6");
      c.globalCompositeOperation = "lighter";
      for (let k = 0; k < 68; k++) {
        const p = k / 68;
        c.beginPath();
        c.moveTo(-20, h * (0.52 + p * 0.28));
        c.bezierCurveTo(
          w * 0.36,
          h * (0.08 + p * 0.6),
          w * 0.63,
          h * (1.06 - p * 0.21),
          w + 20,
          h * (0.18 + p * 0.3),
        );
        c.lineWidth = k % 13 === 0 ? 1 : 3;
        c.strokeStyle = k % 13 === 0 ? "#74dfff33" : "#347aff06";
        c.stroke();
      }
      c.globalCompositeOperation = "source-over";
      const v = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2);
      v.addColorStop(0.48, "#02051b00");
      v.addColorStop(1, "#02051bc9");
      c.fillStyle = v;
      c.fillRect(0, 0, w, h);
    }
    point(e) {
      const x = Math.floor((e.clientX - this.left) / this.u),
        y = Math.floor((e.clientY - this.top) / this.u);
      return x >= 0 && x < 8 && y >= 0 && y < 8 ? y * 8 + x : -1;
    }
    draw(game, t, dt) {
      const c = ctx,
        {
          w,
          h,
          u,
          size,
          assets: { images },
        } = this;
      c.drawImage(this.bg, 0, 0, w, h);
      for (const [a, b, z] of this.stars) {
        const x = w * a + 8 * Math.sin(t * 0.35 + b * 31),
          y = h * ((b + 1 - ((t * (0.003 + 0.012 * z)) % 1)) % 1);
        if (z > 0.79) glow(c, x, y, z * 32, "#63bcff24");
        else {
          c.fillStyle = "rgba(183,223,255," + (0.44 + 0.34 * Math.cos(t + 42 * b)) + ")";
          c.fillRect(x, y, 1 + z, 1 + z);
        }
      }
      if (game.phase === "menu") {
        const compact = w < 780,
          R = Math.min(105, w * 0.095, h * 0.14);
        for (let i = 0; i < 8; i++) {
          const side = i % 2 ? 1 : -1,
            k = i >> 1;
          const x =
            w / 2 + side * (compact ? w * 0.43 : Math.min(w * 0.39, 265 + R * 0.75 + Math.sin(k * 2) * 60));
          const y = h * (0.15 + k * 0.234) + Math.sin(t + i) * 9;
          c.save();
          c.translate(x, y);
          c.rotate(side * (0.23 * Math.sin(i * 7 + t * 0.5) + 0.21));
          c.globalAlpha = compact ? 0.52 : 0.85;
          glow(c, 0, 0, R, colours[i] + "88");
          c.drawImage(images[i], -R / 2, -R / 2, R, R);
          c.restore();
        }
        const r = Math.min(w * 0.19, h * 0.107, 104),
          y = h / 2 - $("menu").offsetHeight / 2 - 6 + 4 * Math.cos(t * 2);
        if (y > r * 0.65) {
          glow(c, w / 2, y, r, "#ffbb4488");
          c.drawImage(images[8], (w - r) / 2, y - r * 0.56, r, r);
        }
        return;
      }
      const { phase, p, fx, board, pair, plan } = game;
      const shake = fx.shake || 0;
      c.save();
      c.translate(this.left + Math.sin(t * 117) * shake * 12, this.top + Math.cos(t * 86) * shake * 8);
      box(c, -7, -7, size + 14, size + 14, 18, "#98cbff55");
      box(c, -6, -6, size + 12, size + 12, 17, "#080e31ef");
      for (let i = 0; i < 64; i++)
        box(
          c,
          X(i) * u + 1,
          Y(i) * u + 1,
          u - 2,
          u - 2,
          u * 0.13,
          (X(i) + Y(i)) % 2 ? "#192657" : "#141e46",
        );
      c.beginPath();
      c.rect(-6, -6, size + 12, size + 12);
      c.clip();
      const light = this.light,
        l = light.getContext("2d"),
        q = light.width / size;
      l.setTransform(q, 0, 0, q, 0, 0);
      l.clearRect(0, 0, size, size);
      let bloom = false;
      for (let i = 0; i < 64; i++) {
        const tile = board.cells[i],
          sel = i === game.sel;
        let x = X(i) + 0.5,
          y = Y(i) + 0.5,
          s = 0.925;
        if (phase === "spawn") s *= back(clamp(p * 1.65 - (X(i) + Y(i)) * 0.045));
        if (phase === "shuffle") s *= Math.abs(Math.cos(p * Math.PI));
        if (phase === "clear" && plan.hit.has(i)) s *= Math.max(0, 1 - p * p);
        if (phase === "fall" && tile.drop)
          y -= p < 0.8 ? tile.drop * (1 - (p / 0.8) ** 2) : -0.065 * Math.sin((p - 0.8) * Math.PI * 5);
        if ((phase === "swap" || phase === "return") && pair.includes(i)) {
          const j = pair[0] + pair[1] - i;
          x += (X(j) - X(i)) * cubic(p);
          y += (Y(j) - Y(i)) * cubic(p);
          if (phase === "return") x += 0.035 * Math.sin(p * 24);
        }
        x *= u;
        y = y * u + Math.sin(t * 1.8 + i) * u * 0.008;
        if (sel) {
          s += 0.07 + 0.05 * Math.sin(t * 9);
          glow(c, x, y, u * 0.88, "#79ffff");
        }
        if (game.cursor === i || sel) {
          box(c, x - u * 0.5, y - u * 0.5, u, u, u * 0.14, sel ? "#91fff7" : "white");
        }
        if (game.hint?.includes(i)) s += 0.06 * Math.sin(t * 7);
        if (s <= 0) continue;
        const r = (s * u) / 2;
        box(c, x - r * 0.95, y - r * 0.86, r * 1.9, r * 1.96, r * 0.25, "#03051e99");
        c.drawImage(images[tile.type], x - r, y - r, r * 2, r * 2);
        const shine = Math.pow(Math.max(0, Math.sin(t * 1.3 - X(i) * 0.57 - Y(i) * 0.36)), 22);
        if (shine > 0.02)
          glow(
            c,
            x - r * 0.45,
            y - r * 0.65,
            r * 0.55,
            "#ffffff" +
              Math.round(shine * 130)
                .toString(16)
                .padStart(2, "0"),
          );
        if (tile.line) {
          c.save();
          c.translate(x, y);
          if (tile.line === 8) c.rotate(Math.PI / 2);
          for (const sign of [-1, 1]) {
            box(c, -r * 0.81, sign * r * 0.7 - r * 0.08, r * 1.62, r * 0.16, r * 0.08, "#fff");
          }
          c.restore();
        }
        if (this.bloom && (sel || tile.line || tile.type === 8 || (phase === "clear" && plan.hit.has(i)))) {
          bloom = true;
          l.drawImage(images[tile.type], x - r, y - r, r * 2, r * 2);
        }
      }
      fx.draw(c, u, dt, images);
      if (this.bloom && (bloom || fx.items.length)) {
        for (const f of fx.items) if (f.kind !== "dust") glow(l, f.x * u, f.y * u, u * 0.83, "#ffd67777");
        c.save();
        c.globalCompositeOperation = "lighter";
        c.globalAlpha = 0.38;
        c.filter = "blur(" + Math.round(u * this.d * 0.18) + "px)";
        c.drawImage(light, 0, 0, size, size);
        c.restore();
        if (shake) {
          glow(c, 0, size / 2, size, "#ff227744");
          glow(c, size, size / 2, size, "#00eeff44");
        }
      }
      if (phase === "shuffle") {
        box(c, 0, size * 0.43, size, size * 0.14, 0, "#101440dd");
        c.textAlign = "center";
        c.font = "bold " + u * 0.4 + "px system-ui";
        c.fillStyle = "white";
        c.fillText("Shuffling…", size / 2, size * 0.52);
      }
      c.restore();
    }
  }
  // Scores stay on this device (localStorage), like the other WiseWorld games.
  const BEST_KEY = "match.best";
  function loadBest() {
    try {
      const b = JSON.parse(localStorage.getItem(BEST_KEY));
      return b && typeof b === "object" ? b : {};
    } catch {
      return {};
    }
  }
  function saveBest(mode, dateSeed, score) {
    const b = loadBest(),
      key = mode === "daily" ? "daily:" + dateSeed : "classic";
    const isNew = score > (b[key] || 0);
    if (isNew) b[key] = score;
    // keep the daily entries from growing forever
    const days = Object.keys(b).filter((k) => k.startsWith("daily:")).sort();
    while (days.length > 30) delete b[days.shift()];
    try {
      localStorage.setItem(BEST_KEY, JSON.stringify(b));
    } catch {}
    return { best: b[key] || score, isNew };
  }
  const shareBase = location.origin + "/play/match";
  const params = new URLSearchParams(search);
  const validDate = (s) =>
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s;
  class UIController {
    constructor() {
      this.audio = new AudioManager();
      this.assets = new AssetLoader();
      this.view = new Renderer(this.assets);
      this.challenge =
        validDate(params.get("d")) && /^\d{1,8}$/.test(params.get("s")) ? params.get("d") : null;
      this.menu();
      this.bind();
      if (params.get("mode") === "classic") $("classic").focus();
      this.load(sheetUrl);
      let last = performance.now();
      const frame = (now) => {
        const dt = Math.min(0.09, (now - last) / 1000);
        last = now;
        if (this.phase !== "menu" && this.phase !== "end") this.update(now, dt);
        this.view.draw(this, now / 1000, dt);
        this.raf = requestAnimationFrame(frame);
      };
      this.raf = requestAnimationFrame(frame);
    }
    async load(url) {
      const n = (this.request = (this.request || 0) + 1);
      const next = new AssetLoader();
      try {
        await next.load(url);
        if (n !== this.request) return;
        this.assets.images = next.images;
        this.sheetOk = true;
      } catch {
        // keep the tiles drawn in code
        this.sheetOk = false;
      }
    }
    menu() {
      this.phase = "menu";
      $("menu").hidden = false;
      $("end").hidden = true;
      $("goal").textContent = this.challenge
        ? "Beat " + fmt(+params.get("s")) + " · " + this.challenge
        : "60 seconds · Target " + fmt(TARGET) + " points";
    }
    start(daily) {
      this.audio.start();
      this.audio.tone(560);
      this.daily = daily;
      this.date = (daily && this.challenge) || DailySeed.today();
      this.target = this.challenge && daily ? Number(params.get("s")) + 1 : TARGET;
      this.board = new Board(daily ? DailySeed.mulberry32(this.date) : Math.random);
      this.fx = new FXSystem();
      this.sel = this.cursor = this.hover = -1;
      this.drag = this.hint = null;
      this.score = this.display = this.moves = this.best = this.chain = 0;
      this.deadline = Infinity;
      this.exiting = false;
      $("end").hidden = $("menu").hidden = true;
      $("hud").hidden = $("tip").hidden = $("stop").hidden = false;
      $("mode").textContent = daily ? "Daily Match" : "Classic";
      $("date").textContent = daily ? this.date : "Endless";
      $("unit").textContent = daily ? "SEC" : "MOVES";
      canvas.focus();
      onEvent("start", { mode: daily ? "daily" : "classic" });
      this.go("spawn", 0.65);
      this.tip();
    }
    go(phase, duration = 1) {
      this.phase = phase;
      this.duration = duration;
      this.p = 0;
      this.elapsed = 0;
    }
    ready() {
      if (this.exiting || performance.now() >= this.deadline) return this.finish();
      this.solution = this.board.move();
      if (!this.solution) return this.go("shuffle", 0.72);
      this.go("idle");
      this.tip();
    }
    attempt(i, j) {
      if (this.exiting || this.phase !== "idle" || !near(i, j) || performance.now() >= this.deadline)
        return;
      this.sel = this.hover = -1;
      this.hint = null;
      this.chain = 0;
      this.pair = [i, j];
      this.drag = null;
      this.audio.tone(710, 0.16, 0, 0.09, 1050);
      this.go("swap", 0.17);
      this.tip();
    }
    choose(i) {
      if (i < 0 || this.phase !== "idle") return;
      if (near(this.sel, i)) return this.attempt(this.sel, i);
      this.sel = i === this.sel ? -1 : i;
      this.audio.tone(660, 0.14);
      this.tip();
    }
    tip() {
      const i = this.sel >= 0 ? this.sel : this.hover >= 0 ? this.hover : this.cursor;
      const tile = this.board.cells[i],
        info = tile ? tips[tile.type] : null;
      $("tip").innerHTML = info
        ? "<b>" +
          info[0] +
          "</b> — " +
          (tile.line ? "Match to clear this " + (tile.line === 1 ? "row." : "column.") : info[1])
        : (this.daily ? "Target <b>" + fmt(this.target) + "</b> · " : "") +
          "Swipe or select two neighbouring tiles.";
    }
    resolve(first) {
      const plan = (this.plan = this.board.resolve(first ? this.pair.slice().reverse() : []));
      if (!plan.hit.size) {
        if (!first) return this.ready();
        this.audio.tone(120, 0.18, 0, 0.18, 60);
        return this.go("return", 0.18);
      }
      if (first) this.moves++;
      this.best = Math.max(this.best, ++this.chain);
      this.score += (plan.hit.size * 50 + plan.created.size * 100 + plan.fx.length * 150) * this.chain;
      this.audio.chime(this.chain, plan);
      this.fx.burst(plan, this.chain, this.board);
      this.go("clear", 0.24);
    }
    update(now, dt) {
      this.elapsed += dt;
      const before = this.p;
      this.p = clamp(this.elapsed / this.duration);
      switch (this.phase) {
        case "idle":
          if (now >= this.deadline || this.exiting) return this.finish();
          if (this.elapsed > 6) this.hint = this.solution;
          break;
        case "spawn":
          if (this.p === 1) {
            if (this.daily) this.deadline = now + 60000;
            this.ready();
          }
          break;
        case "swap":
          if (this.p === 1) {
            this.board.swap(...this.pair);
            this.resolve(true);
          }
          break;
        case "return":
          if (this.p === 1) {
            this.board.swap(...this.pair);
            this.ready();
          }
          break;
        case "clear":
          if (this.p === 1) {
            this.board.fall(this.plan);
            this.go("fall", 0.35);
          }
          break;
        case "fall":
          if (this.p === 1) this.resolve(false);
          break;
        case "shuffle":
          if (before < 0.5 && this.p >= 0.5) this.board.shuffle();
          if (this.p === 1) this.ready();
          break;
      }
      const seconds = Math.max(0, Math.min(60, Math.ceil((this.deadline - now) / 1000)));
      $("clock").style.setProperty("--time", (this.daily ? seconds * 6 : 360) + "deg");
      $("time").textContent = this.daily ? seconds : this.moves;
      this.display += (this.score - this.display) * (1 - Math.exp(-dt * 12));
      $("score").textContent = fmt(Math.round(this.display));
      $("score").style.transform = "scale(" + (1 + 0.1 * clamp((this.score - this.display) / 100)) + ")";
      $("combo").textContent = "×" + Math.max(1, this.chain);
    }
    finish() {
      this.go("end");
      this.drag = null;
      $("hud").hidden = $("tip").hidden = $("stop").hidden = $("copy").hidden = true;
      $("end").hidden = false;
      $("outcome").textContent = this.daily
        ? this.score >= this.target
          ? "TARGET REACHED"
          : "DAILY MATCH · " + this.date
        : "CLASSIC · " + this.moves + " MOVES";
      $("rank").textContent =
        this.score >= 5000 ? "WiseWorld Legend" : this.score >= 1500 ? "Graduate" : "Intern";
      $("total").textContent = fmt(this.score);
      $("stats").textContent =
        "Best combo ×" + this.best + (this.daily ? "  ·  Target " + fmt(this.target) : "");
      $("share").textContent = "Dare a Friend";
      $("again").focus();
      if (this.score >= this.target)
        [523, 659, 784, 1046].forEach((f, i) => this.audio.tone(f, 0.8, i * 0.11));
      else this.audio.tone(392, 0.8);
      const mode = this.daily ? "daily" : "classic",
        saved = saveBest(mode, this.date, this.score);
      $("stats").textContent += saved.isNew && this.score > 0 ? "  ·  New best!" : "  ·  Best " + fmt(saved.best);
      onEvent("finish", { mode, score: this.score, combo: this.best, best: saved.best });
    }
    async share() {
      const url = this.daily
        ? shareBase + "?d=" + this.date + "&s=" + this.score
        : shareBase + "?mode=classic";
      const text =
        "I scored " +
        fmt(this.score) +
        " in It's a Match! " +
        (this.daily ? "Daily Match" : "Classic") +
        ". Can you beat me? " +
        url;
      try {
        await navigator.clipboard.writeText(text);
        $("share").textContent = "Challenge copied ✓";
      } catch {
        $("copy").hidden = false;
        $("copy").value = text;
        $("copy").select();
        $("share").textContent = "Copy the selected challenge";
      }
    }
    bind() {
      on($("daily"), "click", () => this.start(true));
      on($("classic"), "click", () => this.start(false));
      on($("again"), "click", () => this.start(this.daily));
      on($("home"), "click", () => this.menu());
      on($("stop"), "click", () => {
        this.exiting = true;
        canvas.focus();
      });
      on($("share"), "click", () => this.share());
      on($("bloom"), "click", (e) => {
        e.currentTarget.setAttribute("aria-pressed", (this.view.bloom = !this.view.bloom));
        canvas.focus();
      });
      on($("sound"), "click", (e) => {
        this.audio.toggle();
        e.currentTarget.setAttribute("aria-pressed", this.audio.enabled);
        $("slash").style.display = this.audio.enabled ? "none" : "block";
        canvas.focus();
      });
      on(document, "visibilitychange", () => {
        if (document.hidden) this.audio.c?.suspend();
        else if (this.audio.enabled) this.audio.c?.resume();
      });
      on(canvas, "pointerdown", (e) => {
        if (!e.isPrimary || this.phase !== "idle") return;
        const i = this.view.point(e);
        if (i < 0) return;
        canvas.focus();
        canvas.setPointerCapture(e.pointerId);
        this.cursor = -1;
        this.drag = { i, x: e.clientX, y: e.clientY, id: e.pointerId };
      });
      const onMove = (e) => {
        if (!e.isPrimary || this.phase !== "idle") return;
        if (!this.drag) {
          if (e.pointerType === "mouse") {
            this.hover = this.view.point(e);
            this.tip();
          }
          return;
        }
        const { i, x, y } = this.drag,
          dx = e.clientX - x,
          dy = e.clientY - y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > this.view.u * 0.32) {
          this.drag = null;
          this.attempt(i, i + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 8 * Math.sign(dy)));
        }
      };
      on(canvas, "pointermove", onMove);
      on(canvas, "pointerup", (e) => {
        if (this.drag?.id === e.pointerId) {
          onMove(e);
          if (this.drag) this.choose(this.drag.i);
          this.drag = null;
        }
      });
      on(canvas, "pointercancel", () => (this.drag = null));
      on(canvas, "pointerleave", () => {
        if (this.phase === "idle") {
          this.hover = -1;
          this.tip();
        }
      });
      on(canvas, "keydown", (e) => {
        if (this.phase !== "idle") return;
        const d = { ArrowUp: -8, ArrowDown: 8, ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!d && e.key !== "Enter" && e.key !== "Escape") return;
        e.preventDefault();
        this.hover = -1;
        if (this.cursor < 0) this.cursor = 0;
        if (d && near(this.cursor, this.cursor + d)) this.cursor += d;
        if (e.key === "Enter" && !e.repeat) this.choose(this.cursor);
        if (e.key === "Escape") this.sel = -1;
        this.tip();
      });
    }
  }
    

  const game = new UIController();
  if (search.includes("debug=match")) window.__match = game;
  return {
    destroy() {
      cancelAnimationFrame(game.raf);
      for (const [t, type, fn, opt] of listeners) t.removeEventListener(type, fn, opt);
      listeners.length = 0;
      game.audio.enabled = false;
      game.audio.c?.close().catch(() => {});
      if (window.__match === game) delete window.__match;
    },
  };
}
