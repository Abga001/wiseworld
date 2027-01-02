
/* ============ 1. SETTINGS ============ */
const CONFIG = { site: location.origin, playUrl: location.origin + '/play/top-of-the-pile', perFloor: 8 };
// wide: width of the first CV. perfect: how close counts as perfect. speed: start, gain per CV, fastest. grow: width you win back on a streak of 3
const LEVELS = {
  gentle: { name: 'Gentle', wide: 84, perfect: 4.2, speed: [88, 1.1, 165], grow: 8 },
  normal: { name: 'Normal', wide: 74, perfect: 3.2, speed: [108, 1.6, 215], grow: 6 },
  hard: { name: 'Hard', wide: 60, perfect: 2.4, speed: [135, 2.1, 265], grow: 4 }
};
/* ============ 2. WORDS ============ */
const FLOORS = ['Reception', 'Open plan', 'Meeting room', 'Kitchen', 'Corner office', 'Boardroom', 'Rooftop', 'The clouds', 'Outer space'];
const RIPS = ['That was the only copy.', 'Straight into the shredder.', 'Back to the printer.', 'The recycling bin says thanks.', 'Nobody saw that. Everybody saw that.', 'Paper cuts for everyone.'];
const PRAISE = ['Perfect!', 'Nice layout!', 'No typos!', 'Shortlisted!', 'Top candidate!', 'Employee of the month!'];
const GUIDE = { cv: { url: '/guides/cv-writing', link: 'Read the CV guide' }, letters: { url: '/guides/applications-and-cover-letters', link: 'Read the guide' }, interview: { url: '/guides/interview-preparation', link: 'Get ready' } };
const FIELDS = {
  tech: { name: 'Tech', jobs: '/opportunities?field=computing&sort=closing', button: 'See tech jobs closing soon', tips: [{ text: 'Link to something you built, however small.', ...GUIDE.cv }, { text: 'Practise explaining your code out loud.', ...GUIDE.interview }] },
  med: { name: 'Medicine', jobs: '/opportunities?field=healthcare&sort=closing', button: 'See health jobs closing soon', tips: [{ text: 'Caring for family counts as experience.', ...GUIDE.cv }, { text: 'Match your statement to each point in the advert.', ...GUIDE.letters }] },
  eng: { name: 'Engineering', jobs: '/opportunities?field=engineering&sort=closing', button: 'See engineering jobs closing soon', tips: [{ text: 'Put numbers on it: size, cost, time saved.', ...GUIDE.cv }, { text: 'Bring a photo of something you made.', ...GUIDE.interview }] },
  biz: { name: 'Business', jobs: '/opportunities?q=business&sort=closing', button: 'See business jobs closing soon', tips: [{ text: 'Shop and bar work shows you can handle customers.', ...GUIDE.cv }, { text: 'Look up what the company sells before you go.', ...GUIDE.interview }] },
  special: { name: 'Special', jobs: '/calendar', button: 'See what’s closing soon', tips: [{ text: 'Changing career? Start before you’re ready.', ...GUIDE.cv }, { text: 'One careful application beats ten rushed ones.', ...GUIDE.letters }] }
};

/* ============ 3. THE GAME ============ */
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, pickOne = a => a[Math.random() * a.length | 0], ease = v => 1 - (1 - clamp(v, 0, 1)) ** 3;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const say = t => { $('#live').textContent = t; };
let save = { best: 0, bestGentle: 0, bestHard: 0, sound: true, level: 'normal', field: 'special', tries: 0 };
try { save = { ...save, ...JSON.parse(localStorage.getItem('topofthepile.v1') || '{}') }; } catch {}
if (!LEVELS[save.level]) save.level = 'normal'; if (!FIELDS[save.field]) save.field = 'special';
const BEST = { gentle: 'bestGentle', normal: 'best', hard: 'bestHard' }, level = () => LEVELS[save.level], field = () => FIELDS[save.field];
const store = () => { try { localStorage.setItem('topofthepile.v1', JSON.stringify(save)); } catch {} };
function track(event, data = {}) {
  const detail = { event, ...data }; window.dispatchEvent(new CustomEvent('topofthepile', { detail }));
  if (parent !== window) try { parent.postMessage({ type: 'topofthepile', ...detail }, CONFIG.site); } catch {}
}
/* a friend's challenge: ...#beat-32-hard-tech. It only counts on the level it was set on */
const challenge = () => { const m = location.hash.match(/^#beat-(\d{1,4})(?:-(gentle|normal|hard))?(?:-(tech|med|eng|biz|special))?$/); return m && +m[1] > 0 ? { score: +m[1], level: m[2] || 'normal', field: m[3] } : null; };
const target = () => { const c = challenge(); return c && c.level === save.level ? c.score : 0; };

let audio;
function beep(type, ...notes) {
  if (!save.sound) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); let t = audio.currentTime;
    for (const [f, to, len, vol = .11] of notes) { const o = audio.createOscillator(), v = audio.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(audio.destination); o.start(t); o.stop(t + len); t += len * .8; }
  } catch {}
}
/* a short burst of hiss: paper tearing */
function rip(len = .13) {
  if (!save.sound || !audio) return;
  try { const n = audio.sampleRate * len | 0, b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) * (i % 900 < 500 ? 1 : .35); const s = audio.createBufferSource(), v = audio.createGain(), f = audio.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1800; v.gain.value = .16; s.buffer = b; s.connect(f).connect(v).connect(audio.destination); s.start(); } catch {}
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const SFX = {
  tap: () => beep('triangle', [700, 700, .08]), go: () => beep('triangle', [523, 523, .08], [784, 784, .14]), land: () => { beep('triangle', [210, 120, .1, .12]); rip(); },
  perfect: n => { const f = 523 * 2 ** (SCALE[Math.min(n - 1, 10)] / 12); beep('triangle', [f, f, .16, .14], [f * 1.5, f * 1.5, .14, .07]); }, grow: () => beep('triangle', [784, 784, .07], [1047, 1047, .07], [1319, 1319, .16]),
  floor: () => beep('triangle', [1047, 1047, .1], [1319, 1319, .2]), lose: () => beep('sine', [950, 160, .75, .1], [120, 70, .22, .16]), best: () => beep('triangle', [523, 523, .09], [659, 659, .09], [784, 784, .09], [1047, 1047, .26])
};

const W = 195, CH = 23, GAP = 27, TRAY = 84, RANGE = 74, canvas = $('#c'), ctx = canvas.getContext('2d');
let H = 422, ready = false, g;
const hash = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
function resize() {
  const r = $('#game').getBoundingClientRect(), d = Math.min(2.5, devicePixelRatio || 1); H = clamp(W * r.height / r.width, 200, 480);
  canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); const k = canvas.width / W; if (k !== D) { D = k; for (const q in cels) delete cels[q]; }
}
/* x is measured from the middle of the screen, heights go up from the street */
function reset(mode = 'title') {
  const w = level().wide; g = { mode, t: 0, t2: 0, cups: [], base: w, w, cx: 0, n: 0, streak: 0, perfects: 0, cam: 0, bits: [], bad: null, next: null, shake: 0, lift: g?.lift || 0, floor: 0 };
  if (mode === 'title') for (const x of H < 360 ? [] : [0, 2]) { g.cups.push({ x, w, kind: g.cups.length, sq: 0, mood: 'ok' }); g.n++; g.cx = x; }
  spawn();
}
const topY = () => TRAY + g.cups.length * CH;
function spawn() { const s = g.n % 2 ? 1 : -1; g.next = { w: g.w, kind: g.n, side: s, p: 0, x: s * RANGE, v: -s, y: 0, drop: 0 }; }
const speed = () => { const [a, b, c] = level().speed; return Math.min(c, a + b * g.n); };
/* there and back at a steady pace */
const slide = (p, side) => { const q = (p / RANGE) % 4; return side * RANGE * (q < 2 ? 1 - q : q - 3); };
function drop() { if (g.mode === 'run' && g.next && !g.next.drop) { g.next.drop = 1e-6; return true; } }
function land() {
  const c = g.next, last = g.cups[g.cups.length - 1], px = last ? last.x : 0, pw = last ? last.w : level().wide, dx = c.x - px, L = level();
  const y = topY();
  if (Math.abs(dx) <= L.perfect) {
    g.streak++; g.perfects++; c.x = px; const was = g.w; if (g.streak >= 3) g.w = Math.min(L.wide, g.w + L.grow); const k = { x: px, w: g.w, from: was, kind: c.kind, sq: 1, mood: 'grin' };
    if (g.w > was) { const e = L.wide / 2 - g.w / 2; k.x = clamp(px, -e, e); SFX.grow(); } else SFX.perfect(g.streak);
    g.cups.push(k); g.bits.push({ ring: 1, x: k.x, y, w: g.w, t: .45, top: .45 }); g.say = { s: g.streak >= 3 ? (g.w > was ? 'New skill!' : PRAISE[Math.min(5, 1 + (g.streak / 3 | 0))]) : PRAISE[0], t: .9, k: g.streak };
  } else {
    const w = pw - Math.abs(dx); g.streak = 0;
    if (w < 3) return miss(c, dx, y);
    const x = px + dx / 2, s = Math.sign(dx), cut = c.w - w; g.w = w; g.cups.push({ x, w, kind: c.kind, sq: 1, mood: 'ok', drip: s });
    g.bits.push({ shard: 1, x: x + s * (w / 2 + cut / 2), y, w: cut, kind: c.kind, vx: s * 26, vy: 30, r: 0, vr: s * 3.4, t: 2 }); spill(x + s * w / 2, y + CH * .6, s, 7); SFX.land();
  }
  g.n++; g.cx = g.cups[g.cups.length - 1].x; const f = Math.min(FLOORS.length - 1, g.n / CONFIG.perFloor | 0);
  if (f > g.floor) { g.floor = f; toast(FLOORS[f]); SFX.floor(); track('floor', { floor: FLOORS[f], cups: g.n }); }
  const t = target(); if (t && g.n === t + 1) toast('You beat your friend!'); else if (!t && save[BEST[save.level]] > 4 && g.n === save[BEST[save.level]] + 1) toast('New best!');
  say(String(g.n)); paintHud(); spawn();
}
const spill = (x, y, s, n) => { for (let i = 0; i < n; i++) g.bits.push({ x, y, vx: s * (10 + Math.random() * 50) + (Math.random() - .5) * 30, vy: 20 + Math.random() * 60, r: 1 + Math.random() * 1.8, t: .9, drop: 1 }); };
function miss(c, dx, y) {
  const s = Math.sign(dx); g.bits.push({ shard: 1, whole: 1, x: c.x, y, w: c.w, kind: c.kind, vx: s * 20, vy: 26, r: 0, vr: s * 2.6, t: 3 }); spill(c.x, y + CH, s, 16);
  g.mode = 'end'; g.t2 = 0; g.next = null; g.streak = 0; if (!calm) g.shake = .25; for (const q of g.cups.slice(-14)) q.mood = 'fall'; SFX.lose();
}
let toastTimer;
function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { e.hidden = true; }, 1500); }

function step(dt) {
  g.t += dt; g.shake = Math.max(0, g.shake - dt); if (g.say) { g.say.t -= dt; if (g.say.t <= 0) g.say = null; }
  for (const c of g.cups.slice(-4)) c.sq = Math.max(0, c.sq - dt * 4);
  for (const b of g.bits) { b.t -= dt; if (b.ring) continue; b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 330 * dt; if (b.shard) b.r += b.vr * dt; } g.bits = g.bits.filter(b => b.t > 0);
  const c = g.next;
  if (c) {
    if (!c.drop) { c.p += speed() * dt * (g.mode === 'title' ? .6 : 1); const x = slide(c.p, c.side); c.v = Math.sign(x - c.x) || c.v; c.x = x; }
    else { c.drop += dt / .1; if (c.drop >= 1) land(); }
  }
  const want = Math.max(0, topY() - (H - 44) * .5); if (g.mode !== 'end' && g.mode !== 'over') g.cam += (want - g.cam) * Math.min(1, dt * 7);
  if (g.mode === 'end') { g.t2 += dt; if (g.t2 > (g.n < 8 ? .9 : 1.9)) finish(); }
}

/* ---------- drawing ---------- */
const SKY = [[0, '#8fb9b3'], [1100, '#a9cfc6'], [1250, '#9cc4c0'], [1420, '#d9a878'], [1540, '#6d5a86'], [1660, '#262a4c'], [2400, '#14152c']];
function draw() {
  if (!g || !ready) return;
  const title = g.mode === 'title', tick = calm ? 2 : Math.floor(g.t * 12) / 12;
  /* at the end the camera pulls back to show the whole tower */
  const total = topY() + 46, fit = Math.min(1, (H - 112) / total), out = g.mode === 'end' || g.mode === 'over' ? (g.mode === 'over' ? 1 : ease((g.t2 - .35) / .9)) : 0, s = fit < 1 ? 1 / lerp(1, 1 / fit, out) : 1;
  const base = H - 20 - (title ? g.lift : 0), cam = g.cam * (1 - out), Y = y => base - (y - cam) * s, X = x => 97.5 + x * s;
  ctx.setTransform(D, 0, 0, D, 0, 0); ctx.save(); if (g.shake) ctx.translate(Math.sin(g.t * 90) * 2.4, Math.cos(g.t * 70) * 1.6);
  const sky = ctx.createLinearGradient(0, Y(0), 0, Y(2400)); for (const [y, c] of SKY) sky.addColorStop(y / 2400, c); ctx.fillStyle = sky; ctx.fillRect(-6, -6, W + 12, H + 12); ctx.lineCap = ctx.lineJoin = 'round';
  if (s < .97) { ctx.fillStyle = 'rgba(60,90,96,.35)'; for (let i = -12; i < 13; i++) { const h = 120 + hash(i + 40) * 260; if (abs(i) > 1) ctx.fillRect(X(i * 78 - 36), Y(h), 70 * s, h * s + 2); } }
  for (let i = Math.max(0, Math.floor((cam - 40 / s) / FH)); Y(i * FH) > -4; i++) { const q = cel('floor', 211, FH + 11, 1, i, c => { c.translate(-97.5, -5); storey(c, i); }); ctx.drawImage(q, X(0) - q.w / 2 * s, Y(i * FH) + 8 * s - q.h * s, q.w * s, q.h * s); }
  /* the street */
  if (Y(0) < H + 6) { ctx.fillStyle = '#8a7b6c'; ctx.fillRect(-6, Y(0), W + 12, H); ctx.fillStyle = '#efdcb0'; ctx.fillRect(-6, Y(0), W + 12, 5 * s); ctx.fillStyle = INK; ctx.fillRect(-6, Y(0) - .9, W + 12, 1.8 * s); ctx.fillRect(-6, Y(0) + 5 * s, W + 12, 1.2 * s); }
  const at = (x, y, f, k = 1) => { ctx.save(); ctx.translate(X(x), Y(y)); ctx.scale(k * s, k * s); f(ctx); ctx.restore(); };
  /* lines to beat */
  const line = (n, label, col) => { if (n < 3 || g.mode === 'title') return; const y = Y(TRAY + n * CH); if (y < 40 || y > H) return; ctx.setLineDash([5 * s, 4 * s]); ctx.lineWidth = 1.6 * s; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(W - 8, y); ctx.stroke(); ctx.setLineDash([]); ctx.font = `700 ${8.4 * Math.max(s, .8)}px "Josefin Sans",sans-serif`; const w = ctx.measureText(label).width + 8; pen = 1.2; box(ctx, 9, y - 13, w, 12, 3, CREAM); ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(label, 13, y - 6.2); };

  /* the tower sways a little. the sliding cup sways with it, so aim never changes */
  const sway = y => calm || out ? 0 : sin(g.t * 1.7) * Math.min(2.4, g.n * .06) * clamp((y - cam) / H, 0, 1);
  if (Y(0) < H + 110 * s || out) { ctx.fillStyle = 'rgba(29,21,18,.3)'; ctx.beginPath(); ctx.ellipse(X(0), Y(0) + 1, 24 * s, 4 * s, 0, 0, TAU); ctx.fill(); at(0, 0, c => waiter(c, save.field, tick, g.n > 14 || g.mode === 'end'), .6); at(0, TRAY, c => tray(c, 46)); }
  const lo = out ? 0 : Math.max(0, Math.floor((cam - 30 - TRAY) / CH)), tiny = s < .32;
  for (let i = lo; i < g.cups.length; i++) {
    const c = g.cups[i], y = TRAY + i * CH; if (Y(y) < -30) break; const q = c.sq * c.sq, w = c.from && c.sq > .5 ? lerp(c.w, c.from, (c.sq - .5) * 2) : c.w, x = c.x + sway(y);
    if (tiny) { ctx.fillStyle = SHEETS[c.kind % SHEETS.length][c.kind & 1]; ctx.fillRect(X(x - w / 2), Y(y + CH), w * s, CH * s); ctx.strokeStyle = INK; ctx.lineWidth = .5; ctx.strokeRect(X(x - w / 2), Y(y + CH), w * s, CH * s); continue; }
    const paint = (C, m, tt, lk) => { sheet(C, w, CH, c.kind, m, tt, lk, c.drip || 0); };
    if (i > g.cups.length - 4 && !out) at(x, y, C => { C.scale(1 + q * .07, 1 - q * .2); paint(C, c.sq > .55 ? 'squash' : c.mood, tick, clamp((g.next ? g.next.x - c.x : 0) / 50, -.9, .9)); });
    else {                       // CVs further down are kept as finished pictures, which is much quicker
      const key = c.mood + ((tick * .7 + c.kind * .37) % 3 < .1) + D; if (c.key !== key) { c.key = key; const u = c.pic ||= document.createElement('canvas'); u.w = w + 26; u.h = CH + 4; u.width = Math.ceil(u.w * D); u.height = Math.ceil(u.h * D); const C = u.getContext('2d'); C.scale(D, D); C.translate(u.w / 2, CH + 2); paint(C, c.mood, tick, 0); }
      ctx.drawImage(c.pic, X(x - c.pic.w / 2), Y(y + CH + 2), c.pic.w * s, c.pic.h * s);
    }
  }
  if (!out) { const tgt = target(); if (tgt) line(tgt, `Friend: ${tgt}`, RED); else line(save[BEST[save.level]], `Your best: ${save[BEST[save.level]]}`, CREAM); }
  const c = g.next; if (c) { const y = topY() + GAP * (1 - (c.drop ? c.drop * c.drop : 0)); at(c.x + sway(topY()), y, C => c.drop ? sheet(C, c.w, CH, c.kind, 'fall', tick, 0) : slider(C, c.w, CH, c.kind, tick, c.v)); }
  for (const b of g.bits) {
    if (b.ring) { const k = 1 - b.t / b.top; at(b.x, b.y, C => { C.globalAlpha = 1 - k * k; for (const [lw, col] of [[4.4, INK], [2.2, '#f2c04a']]) { C.lineWidth = lw * (1 - k * .6); C.strokeStyle = col; C.beginPath(); C.roundRect(-b.w / 2 - 3 - k * 12, -CH - 3 - k * 9, b.w + 6 + k * 24, CH + 6 + k * 18, 6); C.stroke(); } }); }
    else if (b.shard) at(b.x, b.y + CH / 2, C => { C.rotate(b.r); C.translate(0, CH / 2); sheet(C, Math.max(2, b.w), CH, b.kind, 'fall', 1, 0, b.whole ? 0 : b.vx > 0 ? -1 : 1); });
    else at(b.x, b.y, C => { C.rotate(b.t * 9 + b.r * 7); pen = .9; box(C, -b.r, -b.r * .8, b.r * 2, b.r * 1.6, 0, '#fff8e6'); });
  }
  ctx.restore();
  const write = (t, x, y, px, c = CREAM) => { ctx.font = `700 ${px}px Gorditas,"Arial Black",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = px * .28; ctx.strokeStyle = INK; ctx.strokeText(t, x, y); ctx.fillStyle = c; ctx.fillText(t, x, y); };
  if (g.mode === 'run' || g.mode === 'end') { const pop = g.cups.length && g.mode === 'run' ? g.cups[g.cups.length - 1].sq : 0; write(String(g.n), 97.5, 62, 40 * (1 + pop * .14), g.streak ? '#f2c04a' : CREAM); }
  if (g.say && g.mode === 'run') { const k = ease((.9 - g.say.t) / .15); ctx.save(); ctx.translate(97.5, 92); ctx.rotate(-.04); ctx.scale(k, k); ctx.globalAlpha = Math.min(1, g.say.t * 4); write(g.say.s + (g.say.k > 1 ? ` ×${g.say.k}` : ''), 0, 0, g.say.s.length > 15 ? 10.5 : 14.5); ctx.restore(); }
}
function paintHud() { const f = g.floor, last = f === FLOORS.length - 1; $('#stage').textContent = FLOORS[f]; $('#score').textContent = last ? '' : 'Next: ' + FLOORS[f + 1]; $('#bar').style.width = (last ? 100 : g.n % CONFIG.perFloor / CONFIG.perFloor * 100) + '%'; }

/* ---------- start and finish ---------- */
const iris = () => { const e = $('#iris'); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); };
let star = null, shownAt = 0;
function bow(now) { if (!star) return; const c = star.c.getContext('2d'), t = calm ? .25 : Math.floor((now - star.at) / 1000 * 12) / 12; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 420, 480); c.setTransform(3, 0, 0, 3, 210, 468); hero(c, save.field, t, star.happy); }
function run() {
  const first = g.mode === 'title'; reset('run'); star = null; if (first) iris();
  $('#start').hidden = $('#over').hidden = true; $('#hud').hidden = false; $('#toast').hidden = true; $('#hint').hidden = save.tries > 2; paintHud();
  save.tries++; store(); SFX.go(); say('Tap to drop the CV.'); track('run', { level: save.level, field: save.field, try: save.tries });
}
function finish() {
  if (g.mode === 'over') return; g.mode = 'over'; shownAt = performance.now(); draw();
  const key = BEST[save.level], old = save[key], isBest = g.n > old, t = target(), happy = isBest || (t && g.n > t); if (isBest) { save[key] = g.n; store(); SFX.best(); }
  track('run_end', { score: g.n, perfects: g.perfects, floor: FLOORS[g.floor], level: save.level, field: save.field });
  $('#hud').hidden = true; $('#over').hidden = false;
  $('#title').textContent = t && g.n > t ? 'YOU BEAT IT' : isBest && old ? 'NEW BEST' : g.n < 5 ? 'OOPS' : g.n < 20 ? 'PAPER JAM' : g.n < 40 ? 'NICE PILE' : 'WHAT A PILE';
  const short = !t && !isBest && old - g.n < 4 ? (old === g.n ? 'Level with your best. One more CV!' : `Just ${old - g.n + 1} more for a new best.`) : '';
  $('#why').textContent = t && g.n <= t ? `You need ${t + 1} to win the challenge.` : short || pickOne(RIPS);
  $('#who').innerHTML = '<canvas width="420" height="480"></canvas>'; star = { c: $('#who canvas'), at: performance.now(), happy }; bow(star.at);
  $('#sNow span').textContent = 'CVs'; $('#sNow b').textContent = g.n; $('#sBest span').textContent = save.level === 'normal' ? 'Your best' : `Your best, ${save.level}`; $('#sBest b').textContent = save[key]; $('#sBest').classList.toggle('new', isBest);
  $('#reached').innerHTML = `You reached: <b>${FLOORS[g.floor]}</b>. Perfect drops: <b>${g.perfects}</b>.`; $('#ladder').innerHTML = FLOORS.map((_, i) => `<i class="${i < g.floor ? 'on' : i === g.floor ? 'half' : ''}"></i>`).join('');
  $('#jobs').href = CONFIG.site + field().jobs; $('#jobs').textContent = field().button;
  const tip = field().tips[(save.tries >> 1) % 2], show = save.tries % 3 === 0 && $('#game').clientHeight > 700; $('#tip').hidden = !show; if (show) { $('#tip').innerHTML = `${tip.text} <a href="${CONFIG.site + tip.url}">${tip.link}</a>`; $('#tip a').onclick = e => { track('guide_click', { url: tip.url }); go(e, tip.url); }; }
  $('#share').textContent = 'Dare a friend'; $('#shared').hidden = true; say(`${$('#title').textContent}. ${g.n} CVs. ${$('#why').textContent}`); $('#again').focus({ preventScroll: true, focusVisible: false });
}
$('#jobs').onclick = e => { track('jobs_click', { url: field().jobs }); go(e, field().jobs); };
function go(e, url) { if (parent === window) return; e.preventDefault(); try { parent.postMessage({ type: 'topofthepile-go', url }, CONFIG.site); } catch {} }
$('#share').onclick = async () => {
  const url = CONFIG.playUrl + (g.n ? `#beat-${g.n}-${save.level}-${save.field}` : ''), text = `I stacked ${g.n} CVs in Top of the Pile${save.level === 'hard' ? ' on Hard' : ''}. Can you beat it?`; track('share', { score: g.n });
  if (navigator.share) try { return await navigator.share({ text, url }); } catch (e) { if (e.name === 'AbortError') return; }
  const all = text + '\n' + url;
  try { await navigator.clipboard.writeText(all); $('#share').textContent = 'Copied'; } catch { $('#shared').hidden = false; $('#shared').innerHTML = '<textarea rows="3" readonly aria-label="Dare to copy"></textarea>'; const a = $('#shared textarea'); a.value = all; a.select(); }
};

/* ---------- controls ---------- */
const SPEAKER = d => `<svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="${d}"/></svg>`;
function paintStart() {
  $('#sound').innerHTML = SPEAKER(save.sound ? 'M3 9v6h4l5 4V5L7 9zM16 8q4 4 0 8' : 'M3 9v6h4l5 4V5L7 9zM16 9l6 6M22 9l-6 6'); $('#sound').ariaLabel = save.sound ? 'Turn sound off' : 'Turn sound on';
  const c = challenge(), t = target(); $('#line').textContent = t ? `Your friend stacked ${t}${c.level === 'normal' ? '' : ' on ' + LEVELS[c.level].name}. Beat it.` : 'Tap to drop each CV. Don’t let it tear.';
  $$('#who5 button').forEach(b => { b.ariaPressed = b.dataset.f === save.field; }); $$('#levels button').forEach(b => { b.ariaPressed = b.dataset.l === save.level; });
}
$('#who5').innerHTML = Object.entries(FIELDS).map(([k, f]) => `<button data-f="${k}"><canvas width="162" height="162"></canvas><span>${f.name}</span></button>`).join('');
$('#levels').innerHTML = Object.entries(LEVELS).map(([k, l]) => `<button data-l="${k}">${l.name}</button>`).join('');
$$('#who5 button').forEach(b => b.onclick = () => { save.field = b.dataset.f; store(); paintStart(); SFX.tap(); say(b.textContent); });
$$('#levels button').forEach(b => b.onclick = () => { save.level = b.dataset.l; store(); paintStart(); reset(); lift(); SFX.tap(); });
function takeChallenge() { const c = challenge(); if (c) { save.level = c.level; if (c.field) save.field = c.field; } }
function title() { star = null; $('#over').hidden = $('#hud').hidden = true; $('#start').hidden = false; paintStart(); reset(); lift(); }
function lift() { if (g?.mode === 'title') g.lift = Math.max(0, $('.foot').offsetHeight * W / $('#game').clientWidth - 12); }
$('#sound').onclick = () => { save.sound = !save.sound; store(); paintStart(); SFX.tap(); };
$('#go').onclick = run; $('#change').onclick = title; $('#again').onclick = () => { if (performance.now() - shownAt > 350) run(); };
const press = () => { if (paused) return; if (g.mode === 'end' && g.t2 > .7) return finish(); if (drop()) $('#hint').hidden = true; };
$('#pad').addEventListener('pointerdown', e => { e.preventDefault(); press(); }); $('#pad').addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if ((g.mode === 'run' || g.mode === 'end') && !paused && [' ', 'Enter', 'ArrowDown'].includes(e.key) && document.activeElement !== $('#stop')) { e.preventDefault(); if (!e.repeat) press(); } });
let paused = false;
function pause() { if (g.mode === 'run') { paused = true; $('#pause').hidden = false; $('#pause').focus({ focusVisible: false }); } }
function resume() { paused = false; $('#pause').hidden = true; $('#pause').blur(); last = performance.now(); }
$('#pause').onclick = resume; $('#stop').onclick = e => { e.currentTarget.blur(); pause(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('hashchange', () => { takeChallenge(); paintStart(); }); addEventListener('resize', () => { resize(); lift(); draw(); });

let last = 0, bank = 0; const DT = 1 / 120;
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; if (star) bow(now);
  if (!paused && g.mode !== 'over') { bank += dt; while (bank >= DT) { step(DT); bank -= DT; } draw(); }
  requestAnimationFrame(loop);
}
/* ---------- ink and paint: every picture in the game is drawn here ---------- */
const INK = '#1d1512', CREAM = '#f6e9c8', PAPER = '#efdcb0', RED = '#c6402c', GOLD = '#e2a62a', BLUE = '#3a6ea3', TEAL = '#2d8f8a', WOOD = '#a8683a';
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const CREWS = {
  tech: { suit: '#7c58ad', legs: '#3c4f86', helmet: '#8159b8', stripe: CREAM }, med: { suit: '#2f9a97', legs: '#2f9a97', helmet: CREAM, stripe: '#2f9a97' },
  eng: { suit: '#dd7428', legs: '#3c4f86', helmet: '#eab02c', stripe: '#dd7428' }, biz: { suit: '#34477e', legs: '#34477e', helmet: '#34477e', stripe: '#eab02c' }, special: { suit: '#cb3a2e', legs: '#cb3a2e', helmet: '#cb3a2e', stripe: CREAM }
};
let pen = 3;
const oval = (c, x, y, rx, ry, fill, line = pen, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); } };
const shape = (c, d, fill, line = pen) => { const p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(p); } };
const box = (c, x, y, w, h, r, fill, line = pen) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); } };
const ink = (c, d, w = pen, col = INK) => { c.lineWidth = w; c.strokeStyle = col; c.stroke(new Path2D(d)); };
/* a bendy arm or leg: one curve, no elbow */
const hose = (c, x0, y0, cx, cy, x1, y1, w, col = INK) => { const d = `M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}`; ink(c, d, w + pen * 1.6); if (col !== INK) ink(c, d, w, col); };
function glove(c, x, y, r, rot = 0, pose = 'fist') {
  c.save(); c.translate(x, y); c.rotate(rot); const col = '#fff8e6', f = (a, b, rx, ry, q) => oval(c, a * r, b * r, rx * r, ry * r, col, pen * .8, q);
  if (pose === 'open') { f(-.62, -.75, .3, .58, -.45); f(0, -.98, .3, .62, 0); f(.62, -.75, .3, .58, .45); f(1, .05, .55, .28, -.5); }
  else if (pose === 'point') { f(0, -1.15, .3, .85, 0); f(.85, -.1, .45, .28, -.5); }
  else f(.72, -.35, .34, .5, .5);
  f(0, 0, .95, .88); box(c, -.78 * r, .62 * r, 1.56 * r, .48 * r, .22 * r, col, pen * .8);
  for (const q of [-.35, 0, .35]) ink(c, `M${q * r} ${-.28 * r}V${.18 * r}`, pen * .55); c.restore();
}
const shoe = (c, x, y, r, rot, col = '#7a4326') => { c.save(); c.translate(x, y); c.rotate(rot); oval(c, 0, -r * .55, r * 1.25, r * .8, col); c.restore(); };
/* the classic cartoon eye: a tall black pupil with a slice taken out */
function pie(c, x, y, rx, ry, look = -.7) { c.fillStyle = INK; c.beginPath(); c.ellipse(x, y, rx, ry, 0, look + .42, look - .42 + TAU); c.lineTo(x, y); c.fill(); }
function eyes(c, x, y, gap, rx, ry, blink, brow = 0, dx = 0) {
  for (const s of [-1, 1]) {
    if (blink) { ink(c, `M${x + s * gap - rx} ${y}q${rx} ${ry * .5} ${rx * 2} 0`, pen * 1.2); continue; }
    oval(c, x + s * gap, y, rx, ry, '#fff8e6'); pie(c, x + s * gap + dx, y + ry * .3, rx * .58, ry * .6, -.8);
    if (brow) ink(c, `M${x + s * (gap + rx)} ${y - ry * 1.12 - brow}Q${x + s * gap} ${y - ry * 1.5 - brow * .4} ${x + s * (gap - rx * .9)} ${y - ry * .95}`, pen * 1.9);
  }
}
const heart = (c, x, y, s, col = RED, line = pen * .6) => shape(c, `M${x} ${y + s}C${x - s * 1.9} ${y - s * .1} ${x - s * .9} ${y - s * 1.3} ${x} ${y - s * .35}C${x + s * .9} ${y - s * 1.3} ${x + s * 1.9} ${y - s * .1} ${x} ${y + s}Z`, col, line);

/* crew, seen from behind, running. p goes 0 to 1 */
function runner(c, k, p) {
  const s = CREWS[k], a = p * TAU, bob = abs(sin(a)) * 5, lean = sin(a) * .07; pen = 3; c.save(); c.lineCap = c.lineJoin = 'round';
  for (const q of [-1, 1]) { const up = Math.max(0, q * sin(a)), y = -up * 15, x = q * (7 + up * 4); hose(c, q * 5, -19 - bob, q * (11 + up * 8), -10 - bob * .5, x, y - 5, 5, s.legs === INK ? INK : s.legs); oval(c, x, y - 4 + up * 1, 7.2, 4.6 + up * 2.4, up > .2 ? '#c98d55' : '#7a4326'); }
  c.translate(0, -bob); c.rotate(lean);
  for (const q of [-1, 1]) { const w = q * sin(a), hx = q * (21 - w * 1.5), hy = -27 - w * 11; hose(c, q * 10, -35, q * 23, -36 + w * 4, hx, hy, 5, s.suit); oval(c, hx, hy, 5.6, 5.6, '#fff8e6', 2.6); }
  shape(c, 'M-9 -40C-15 -30 -16 -18 -9 -15Q0 -11 9 -15C16 -18 15 -30 9 -40Z', s.suit);
  if (k === 'eng') { ink(c, 'M-13 -24Q0 -19 13 -24', 4, '#e6ef8a'); ink(c, 'M-6 -37V-17M6 -37V-17', 3, '#e6ef8a'); } if (k === 'biz') ink(c, 'M0 -34V-14', 2); if (k === 'special') ink(c, 'M-12 -22Q0 -18 12 -22', 3.5, CREAM); if (k === 'med') ink(c, 'M-12 -21Q0 -17 12 -21', 3, CREAM);
  lid(c, k, 0, -53, 19, lean, true); c.restore();
}
/* helmets: never a face, always the same five helmets */
function lid(c, k, x, y, r, rot = 0, back = false) {
  const s = CREWS[k], R = v => v * r; c.save(); c.translate(x, y); c.rotate(rot);
  c.beginPath(); c.ellipse(0, 0, R(1.04), R(1), 0, 0, TAU); c.fillStyle = s.helmet; c.fill(); c.save(); c.clip();
  c.fillStyle = s.stripe; if (k === 'biz') { c.fillRect(R(-.36), R(-1.1), R(.17), R(2.2)); c.fillRect(R(.19), R(-1.1), R(.17), R(2.2)); } else if (k === 'med') { c.fillRect(R(-1.1), R(-1.1), R(.62), R(2.2)); c.fillRect(R(.48), R(-1.1), R(.62), R(2.2)); } else c.fillRect(R(-.22), R(-1.1), R(.44), R(2.2));
  c.fillStyle = 'rgba(29,21,18,.16)'; c.beginPath(); c.ellipse(R(-.22), R(-.2), R(1.12), R(1.08), 0, 0, TAU); c.rect(R(1.3), R(-1.3), R(-2.6), R(2.6)); c.fill('evenodd');
  c.restore(); oval(c, 0, 0, R(1.04), R(1), null);
  ink(c, `M${R(-.72)} ${R(-.42)}Q${R(-.56)} ${R(-.74)} ${R(-.3)} ${R(-.8)}`, pen * 1.1, 'rgba(255,250,232,.85)');
  if (back) { if (k === 'med') heart(c, 0, R(-.05), R(.24)); ink(c, `M${R(-.72)} ${R(.62)}Q0 ${R(.95)} ${R(.72)} ${R(.62)}`, pen * .9); }
  else {
    shape(c, `M${R(-.82)} ${R(-.16)}Q0 ${R(-.46)} ${R(.82)} ${R(-.16)}Q${R(.96)} ${R(.3)} ${R(.66)} ${R(.46)}Q0 ${R(.66)} ${R(-.66)} ${R(.46)}Q${R(-.96)} ${R(.3)} ${R(-.82)} ${R(-.16)}Z`, '#2b3a46');
    shape(c, `M${R(.3)} ${R(-.2)}L${R(.56)} ${R(-.14)}L${R(.28)} ${R(.42)}L${R(.06)} ${R(.46)}Z`, 'rgba(246,233,200,.9)', 0); shape(c, `M${R(.66)} ${R(-.1)}L${R(.75)} ${R(-.08)}L${R(.5)} ${R(.38)}L${R(.41)} ${R(.4)}Z`, 'rgba(246,233,200,.9)', 0);
    ink(c, `M${R(-.2)} ${R(.78)}H${R(.2)}`, pen * .9); if (k === 'med') heart(c, 0, R(-.68), R(.17));
  }
  if (k === 'tech') { c.beginPath(); c.ellipse(0, R(.02), R(1.08), R(1.1), 0, Math.PI * 1.03, Math.PI * 1.97); c.lineWidth = R(.2) + pen * 1.4; c.strokeStyle = INK; c.stroke(); c.lineWidth = R(.2); c.strokeStyle = GOLD; c.stroke(); for (const q of [-1, 1]) oval(c, q * R(1.08), R(.1), R(.22), R(.38), GOLD); }
  c.restore();
}
/* the results screen: one of the crew, front on. box 120 wide, 150 tall */
function hero(c, k, t, happy) {
  const s = CREWS[k]; pen = 3.4; c.save(); c.lineCap = c.lineJoin = 'round'; const b = happy ? abs(sin(t * 6)) : 0, y = -b * 20, w = sin(t * 6), sq = happy ? 1 + (b < .25 ? (.25 - b) * .5 : 0) : 1;
  c.fillStyle = 'rgba(29,21,18,.3)'; c.beginPath(); c.ellipse(0, -2, 30 - b * 9, 5, 0, 0, TAU); c.fill();
  c.translate(0, y); c.scale(sq, 1 / sq);
  for (const q of [-1, 1]) { const fx = q * (happy ? 13 + b * 8 : 10), fy = happy ? b * 3 : 0; hose(c, q * 8, -40, q * (happy ? 20 + b * 6 : 8), -22, fx, fy - 8, 8, s.legs); shoe(c, fx + q * 4, fy, 11, happy ? q * b * .4 : 0); }
  if (!happy) { c.translate(sin(t * 2) * 1.5, 5); c.rotate(.05 + sin(t * 2) * .02); }
  const arm = q => happy ? [q * 18, -66, q * 52, -58 + q * w * 6, q * (46 + w * q * 5), -102] : [q * 17, -64, q * (30 + sin(t * 2) * 2), -44, q * 23, -14];
  for (const q of [-1, 1]) { const a = arm(q); hose(c, ...a, 8, s.suit); glove(c, a[4], a[5] - (happy ? 6 : -6), 10.5, happy ? q * .25 + w * .2 : Math.PI, happy ? 'open' : 'fist'); }
  shape(c, 'M-17 -74C-25 -56 -25 -40 -16 -34Q0 -27 16 -34C25 -40 25 -56 17 -74Z', s.suit);
  if (k === 'biz') { shape(c, 'M-9 -75L0 -50L9 -75Z', CREAM, 2.4); shape(c, 'M-3.4 -72H3.4L5 -56L0 -49L-5 -56Z', RED, 2.2); oval(c, 0, -41, 1.8, 1.8, GOLD, 1.4); }
  if (k === 'eng') { ink(c, 'M-21 -48Q0 -40 21 -48', 6, '#e6ef8a'); ink(c, 'M-9 -73V-35M9 -73V-35', 4.5, '#e6ef8a'); }
  if (k === 'med') heart(c, 9, -56, 6); if (k === 'tech') { ink(c, 'M-5 -72V-60M5 -72V-58', 2.6, CREAM); shape(c, 'M-11 -47H11V-38Q0 -34 -11 -38Z', '#6a4a98', 2.4); }
  if (k === 'special') { ink(c, 'M-21 -46Q0 -39 21 -46', 5, CREAM); ink(c, 'M-9 -62L-5 -54L0 -61L5 -54L9 -62', 3, CREAM); }
  lid(c, k, happy ? 0 : 3, happy ? -95 : -86, 29, happy ? w * .09 : .22); c.restore();
}
/* the five interviewers. box 176 by 168, feet at 0 */
function bossy(c, n, t) {
  pen = 3; c.save(); c.lineCap = c.lineJoin = 'round'; const w = sin(t * 3), talk = (sin(t * 11) + sin(t * 7.3)) / 4 + .5, bl = t % 3.1 < .14, dx = sin(t * .9) * 2.4, sq = 1 + sin(t * 6) * .015;
  const arms = col => { hose(c, -36, -62, -74, -76, -58, -40, 7, col); glove(c, -56, -40 - Math.max(0, sin(t * 12)) * 3, 9.5, -.3 + Math.PI * .5); hose(c, 36, -64, 74, -58, 66, -92 + w * 5, 7, col); glove(c, 66, -100 + w * 5, 9.5, w * .18, 'point'); };
  c.save(); c.translate(w * 2, 0); c.scale(sq, 1 / sq);
  if (n === 0) {                                   // the postbox that eats applications
    arms(INK); shape(c, 'M-36 -30V-118H36V-30Z', RED); c.fillStyle = 'rgba(29,21,18,.16)'; c.fillRect(20, -116, 14, 84); shape(c, 'M-42 -118Q-40 -150 0 -152Q40 -150 42 -118Z', RED); box(c, -44, -122, 88, 9, 4, '#a93323'); ink(c, 'M-28 -134Q-20 -144 -6 -145', 3, 'rgba(255,240,215,.7)');
    eyes(c, 0, -100, 13, 10.5, 14, bl, 4, dx); const h = 7 + talk * 9; box(c, -25, -78, 50, h, 5, INK); c.save(); c.beginPath(); c.roundRect(-25, -78, 50, h, 5); c.clip(); for (let i = -3; i < 4; i++) box(c, i * 8 - 4, -80, 8, 6, 2, '#fff8e6', 1.4); c.restore();
    c.save(); c.translate(6, -76 + h * .6); c.rotate(.18 + w * .05); box(c, -12, -2, 24, 15, 1.5, '#fff8e6', 2.2); ink(c, 'M-12 -1L0 6L12 -1', 1.8); c.restore(); box(c, -14, -54, 28, 18, 2, CREAM, 2.2); ink(c, 'M-9 -48H9M-9 -42H5', 1.8);
  }
  if (n === 1) {                                   // the telephone that never rings back
    hose(c, 34, -104, 70, -128, 62, -92 + w * 3, 3, '#5a3b26'); hose(c, -8, -62, -66, -74, -54, -40, 7, INK); glove(c, -52, -40 - Math.max(0, sin(t * 12)) * 3, 9.5, -.3 + Math.PI * .5); hose(c, 8, -62, 46, -50, 62, -78 + w * 3, 7, INK);
    shape(c, 'M-34 -34Q-30 -52 -9 -54V-84H9V-54Q30 -52 34 -34Z', '#2f2622'); ink(c, 'M-4 -80V-56', 2.6, 'rgba(246,233,200,.6)'); oval(c, 0, -58, 15, 5, GOLD); oval(c, 0, -112, 41, 37, '#3b302a'); ink(c, 'M-32 -122Q-26 -140 -8 -144', 3.4, 'rgba(246,233,200,.7)'); eyes(c, 0, -122, 13.5, 11.5, 14.5, bl, 4, dx);
    oval(c, 0, -91, 24, 15, GOLD); oval(c, 0, -91, 16 + talk * 3, 7 + talk * 4, INK, 0); oval(c, 0, -86, 8, 2.6, RED, 0); box(c, -7, -158, 14, 9, 4, GOLD); c.save(); c.translate(64, -94 + w * 3); c.rotate(.2); box(c, -7, -18, 14, 34, 6, '#2f2622'); shape(c, 'M-7 -14L-15 -24H15L7 -14Z', GOLD); c.restore(); glove(c, 62, -84 + w * 3, 9, 0);
  }
  if (n === 2) {                                   // the clock that is always against you
    const s = sin(t * 30) * 1.2; arms(INK); for (const q of [-1, 1]) { ink(c, `M${q * 22} -128L${q * 28} -140`, 5); c.save(); c.translate(q * 30 + s, -142); c.rotate(q * .6); shape(c, 'M-17 4Q-16 -14 0 -14Q16 -14 17 4Z', GOLD); c.restore(); } ink(c, `M0 -134L${s * 5} -154`, 4); oval(c, s * 5, -155, 5, 5, RED);
    oval(c, 0, -88, 52, 51, GOLD); oval(c, 0, -88, 43, 42, '#fff8e6'); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, r = i % 3 ? 37 : 34; ink(c, `M${cos(a) * r} ${-88 + sin(a) * r}L${cos(a) * 39.5} ${-88 + sin(a) * 39}`, i % 3 ? 2 : 3.6); }
    eyes(c, 0, -100, 12, 9.5, 13, bl, 3, dx); shape(c, `M-14 -70Q0 -66 14 -70Q12 ${-60 + talk * 8} 0 ${-58 + talk * 8}Q-12 ${-60 + talk * 8} -14 -70Z`, INK); oval(c, 0, -60 + talk * 6, 6, 2.8, RED, 0);
    c.save(); c.translate(0, -78); c.rotate(w * .06); shape(c, 'M0 -2C-10 -8 -22 -4 -31 -11C-28 2 -12 6 0 3C12 6 28 2 31 -11C22 -4 10 -8 0 -2Z', INK, 2); oval(c, 0, 0, 4.4, 4.4, RED, 2); c.restore();
  }
  if (n === 3) {                                   // the lamp that wants the truth
    c.fillStyle = 'rgba(255,226,130,.3)'; c.beginPath(); c.moveTo(-44, -104); c.lineTo(44, -104); c.lineTo(84, -34); c.lineTo(-84, -34); c.fill(); hose(c, -2, -50, -60, -84, -58, -40, 7, '#4a6b4f'); glove(c, -56, -40 - Math.max(0, sin(t * 12)) * 3, 9.5, 1.27); hose(c, 2, -50, 70, -42, 72, -84 + w * 5, 7, '#4a6b4f'); glove(c, 72, -92 + w * 5, 9.5, w * .18, 'point'); oval(c, 0, -36, 34, 10, '#4a6b4f'); hose(c, 0, -38, 18 + w * 3, -54, 0, -76, 8, GOLD);
    oval(c, 0, -88, 36, 34, '#ffe79a'); eyes(c, 0, -88, 12.5, 9.5, 12, bl, 3, dx); shape(c, `M-12 -69Q0 ${-75 + talk * 3} 12 -69Q9 ${-65 + talk * 6} 0 ${-64 + talk * 6}Q-9 ${-65 + talk * 6} -12 -69Z`, INK);
    shape(c, 'M-60 -112C-52 -120 -32 -126 -26 -148Q0 -157 26 -148C32 -126 52 -120 60 -112Q0 -101 -60 -112Z', '#4f7d5b'); ink(c, 'M-34 -122Q-20 -130 -17 -143', 3.4, 'rgba(246,233,200,.7)'); box(c, -9, -162, 18, 12, 4, GOLD);
  }
  if (n === 4) {                                   // the big cheese
    arms('#2b2740'); shape(c, 'M-44 -30C-46 -62 -30 -74 0 -74C30 -74 46 -62 44 -30Z', '#2b2740'); shape(c, 'M-15 -74L0 -36L15 -74Z', CREAM, 2.4); oval(c, 0, -44, 2, 2, INK, 0);
    shape(c, 'M-47 -84Q-52 -72 -38 -71H38Q52 -72 47 -84L36 -124Q34 -130 26 -130H-26Q-34 -130 -36 -124Z', '#efb93a'); for (const [x, y, r] of [[-34, -82, 5], [37, -96, 5], [30, -79, 3.4], [-31, -112, 4.4], [27, -121, 3.4]]) { oval(c, x, y, r, r * .85, '#c98a1e', 2); }
    eyes(c, 0, -104, 12.5, 9.6, 12.5, bl, 3, dx); oval(c, 12.5, -104, 13.5, 15.5, 'rgba(255,255,255,.22)', 3.4); ink(c, `M25 -98Q36 -84 ${31 + w * 2} -66`, 1.8); const m = talk * 7; shape(c, `M-15 -82Q0 -79 15 -82Q12 ${-76 + m} 0 ${-75 + m}Q-12 ${-76 + m} -15 -82Z`, INK); shape(c, 'M0 -88C-9 -94 -18 -84 -27 -91C-24 -80 -9 -79 0 -84C9 -79 24 -80 27 -91C18 -84 9 -94 0 -88Z', INK, 1.5);
    shape(c, 'M0 -66L-15 -74V-57ZM0 -66L15 -74V-57Z', RED, 2.6); oval(c, 0, -66, 4, 4.6, RED, 2.2); c.save(); c.translate(0, -128 - talk * 3); c.rotate(-.06 + w * .02); shape(c, 'M-25 0L-28 -37Q0 -43 28 -37L25 0Z', '#2b2740'); ink(c, 'M-25 -8Q0 -4 25 -8', 8, RED); oval(c, 0, 0, 42, 6.5, '#2b2740'); ink(c, 'M-21 -32L-19 -15', 3, 'rgba(246,233,200,.55)'); c.restore();
  }
  c.restore();
  box(c, -84, -40, 168, 12, 5, '#c58347'); box(c, -78, -28, 156, 28, 3, WOOD); ink(c, 'M-26 -27V-2M26 -27V-2', 2.2); ink(c, 'M-68 -18Q-56 -22 -42 -17M38 -10Q52 -14 66 -9M-14 -14Q0 -18 12 -13', 1.6, 'rgba(29,21,18,.45)'); oval(c, -52, -15, 2.6, 2.6, GOLD, 1.6); oval(c, 52, -18, 2.6, 2.6, GOLD, 1.6);
  box(c, -17, -47, 34, 7, 2, '#fff8e6', 2); ink(c, 'M-11 -43.5H10', 1.6); c.restore();
}
/* each picture is drawn once at the size it is needed, then reused */
let D = 2; const cels = {};
function cel(name, w, h, k, i, paint) {       // w, h: box in drawing units. k: game dots per drawing unit
  const key = name + i; let q = cels[key]; if (q) return q;
  q = cels[key] = document.createElement('canvas'); q.w = w * k; q.h = h * k; q.width = Math.ceil(q.w * D); q.height = Math.ceil(q.h * D); const c = q.getContext('2d'); c.scale(k * D, k * D); c.translate(w / 2, h - 3); paint(c); return q;
}
/* ---------- top of the pile pictures ---------- */
const LINE = '#6b4f3a';
/* whoever you picked, holding the tray up. feet at 0, tray at -138 */
function waiter(c, k, t, strain) {
  const s = CREWS[k], j = strain ? sin(t * 38) * .8 : 0, b = sin(t * 4) * 1.5; pen = 3.4; c.save(); c.lineCap = c.lineJoin = 'round'; c.translate(j, 0);
  for (const q of [-1, 1]) { hose(c, q * 8, -38 + b, q * (17 + b), -20, q * 12, -8, 8, s.legs); shoe(c, q * 15, 0, 11, 0); }
  c.translate(0, b);
  shape(c, 'M-17 -74C-25 -56 -25 -40 -16 -34Q0 -27 16 -34C25 -40 25 -56 17 -74Z', s.suit);
  if (k === 'biz') { shape(c, 'M-9 -75L0 -50L9 -75Z', CREAM, 2.4); shape(c, 'M-3.4 -72H3.4L5 -56L0 -49L-5 -56Z', RED, 2.2); } if (k === 'eng') { ink(c, 'M-21 -48Q0 -40 21 -48', 6, '#e6ef8a'); ink(c, 'M-9 -73V-35M9 -73V-35', 4.5, '#e6ef8a'); }
  if (k === 'med') heart(c, 9, -56, 6); if (k === 'tech') shape(c, 'M-11 -47H11V-38Q0 -34 -11 -38Z', '#6a4a98', 2.4); if (k === 'special') { ink(c, 'M-21 -46Q0 -39 21 -46', 5, CREAM); ink(c, 'M-9 -62L-5 -54L0 -61L5 -54L9 -62', 3, CREAM); }
  lid(c, k, 0, -95, 27, sin(t * 2) * .05); c.translate(0, -b);
  for (const q of [-1, 1]) { hose(c, q * 18, -66 + b, q * 64, -74, q * 47, -124, 8, s.suit); glove(c, q * 47, -127, 9.5, q * .15, 'open'); }
  c.restore();
}
function tray(c, w) { pen = 2; c.lineJoin = 'round'; shape(c, `M${-w} -2H${w}L${w - 5} 4H${-w + 5}Z`, '#b9bfb2'); box(c, -w - 3, -4, w * 2 + 6, 4, 2, '#dde0d0'); }
/* one CV, any width. bottom at 0, h tall. cut: -1 torn on the left, 1 torn on the right, 0 whole */
const SHEETS = [['#fbf3dd', '#c6402c'], ['#cfe3df', '#2d8f8a'], ['#f8e2a6', '#c97f1c'], ['#f4cdbd', '#a93323'], ['#ddd0ec', '#7c58ad'], ['#cadbea', '#3a6ea3'], ['#f7d3b0', '#dd7428'], ['#d5e3bd', '#5f8a5a']];
function sheet(c, w, h, kind, mood, t = 0, look = 0, cut = 0) {
  const [a, b] = SHEETS[kind % SHEETS.length], x = w / 2, f = Math.min(6, w * .12), T = -h + .6; pen = 1.5; c.save(); c.lineCap = c.lineJoin = 'round';
  const rip = (s, up) => { let d = ''; const n = 6; for (let i = 1; i < n; i++) { const k = up ? i / n : 1 - i / n; d += `L${s * (x - (i % 2 ? 1.9 : 0) * Math.min(1, w / 12)) } ${T * k}`; } return d; };
  /* a corner is folded over, unless that side has been torn off */
  const d = `M${-x} 0` + (cut < 0 ? rip(-1, true) : '') + `L${-x} ${T}` + (cut > 0 ? `L${x} ${T}` + rip(1, false) : `L${x - f} ${T}L${x} ${T + f}`) + `L${x} 0Z`, body = new Path2D(d);
  c.fillStyle = a; c.fill(body); c.save(); c.clip(body); c.fillStyle = b; c.fillRect(-x, T, w, 5.2);
  c.fillStyle = 'rgba(29,21,18,.13)'; c.fillRect(-x, -3.4, w, 4); c.restore(); ink(c, `M${-x + 1.5} -3.4H${x - 1.5}`, .8, 'rgba(29,21,18,.55)');
  if (w > 46) { ink(c, `M${-x + 5} -12.5H${-x + 15}M${-x + 5} -9.5H${-x + 12}M${-x + 5} -6.5H${-x + 14}`, 1.2, b); ink(c, `M${x - 15} -12.5H${x - 5}M${x - 15} -9.5H${x - 7}M${x - 15} -6.5H${x - 5}`, 1.2, b); }
  if (w > 30) ink(c, `M${-Math.min(13, x * .5)} ${T + 2.7}H${Math.min(13, x * .5)}`, 1.5, '#fff8e6');
  c.lineWidth = pen; c.strokeStyle = INK; c.stroke(body); if (cut <= 0 && w > 10) shape(c, `M${x - f} ${T}V${T + f}H${x}Z`, '#fff8e6', 1.1);
  const e = w > 24 ? [-1, 1] : w > 9 ? [0] : [], gap = Math.min(6.2, w * .17), ey = -h * .5, bl = (t * .7 + kind * .37) % 3 < .1;
  for (const s of e) { const X = s * gap; if (bl || mood === 'squash') { ink(c, `M${X - 2} ${ey + .5}q2 ${mood === 'squash' ? -2.4 : 1.6} 4 0`, 1.3); continue; } oval(c, X, ey, 3.1, 4, '#fff', 1.1); pie(c, X + look, ey + (mood === 'fall' ? 1 : .3), 1.8, 2.6, -.8); }
  if (e.length === 2) { const y = ey + 4.9; if (mood === 'fall') oval(c, 0, y, 1.5, 1.7, INK, 0); else ink(c, mood === 'grin' ? `M-3.4 ${y - 1.2}Q0 ${y + 2.8} 3.4 ${y - 1.2}` : `M-2 ${y - .5}Q0 ${y + 1.2} 2 ${y - .5}`, 1.3); }
  c.restore();
}
/* the CV that slides: it has arms and legs, and it is not happy about this */
function slider(c, w, h, kind, t, v) {
  const x = w / 2, k = sin(t * 14); pen = 1.3; c.save(); c.lineCap = c.lineJoin = 'round';
  for (const q of [-1, 1]) { const lx = q * Math.min(9, x * .5); hose(c, lx, -1, lx + q * 3 - v * 2, 4, lx - v * 4 + q * k * 2, 7.5, 1.7, INK); oval(c, lx - v * 4 + q * k * 2 + v, 8.4, 2.9, 1.9, '#7a4326', 1.1); if (w > 16) { hose(c, q * x, -h * .5, q * (x + 6), -h * .5 - 2, q * (x + 6) - v * 2, -h - 1 + q * k * 2, 1.7, INK); oval(c, q * (x + 6) - v * 2, -h - 2 + q * k * 2, 2.3, 2.3, '#fff8e6', 1.1); } }
ink(c, v > 0 ? `M${-x - 12} ${-h + 1}h-5M${-x - 11} -4h-8` : `M${x + 12} ${-h + 1}h5M${x + 11} -4h8`, 1.3, 'rgba(255,248,230,.85)');
  sheet(c, w, h, kind, 'fall', t, v * .8); c.restore();
}
/* ---------- the floors you climb past. each is 195 wide and 184 tall, floor at 0 ---------- */
const FH = 184;
const WALLS = ['#d9b98a', '#a9bfa9', '#d3a58c', '#b9c6b8', '#c9ab7a', '#a3646a'];
function windowPane(c, x, y, w, h, sky = '#9cc4c0') { box(c, x, y, w, h, 2, sky); ink(c, `M${x + w / 2} ${y}V${y + h}M${x} ${y + h * .45}H${x + w}`, 1.4, LINE); box(c, x - 3, y + h - 1, w + 6, 4, 1, '#efdcb0'); }
function plant(c, x, y = 0, s = 1) { c.save(); c.translate(x, y); c.scale(s, s); for (const a of [-1, -.5, 0, .5, 1]) { c.save(); c.rotate(a * .7); shape(c, 'M0 -12Q-7 -28 0 -42Q7 -28 0 -12Z', '#5f8a5a', 1.4); c.restore(); } shape(c, 'M-9 -14H9L6 0H-6Z', '#c0663a'); c.restore(); }
function desk(c, x, w, h = 24) { box(c, x, -h, w, 4, 1.5, '#c58347'); box(c, x + 2, -h + 4, 13, h - 4, 1, WOOD); ink(c, `M${x + w - 4} ${-h + 4}V0`, 2.4); }
function typewriter(c, x, y) { box(c, x - 9, y - 9, 18, 9, 2, '#3b302a'); box(c, x - 6, y - 17, 12, 9, 1, '#fff8e6'); ink(c, `M${x - 11} ${y - 9}H${x + 11}`, 2.4); }
function frameOf(c, x, y, w, h, f = '#fff8e6') { box(c, x, y, w, h, 1.5, GOLD); box(c, x + 3, y + 3, w - 6, h - 6, 1, f, 1.2); }
function cloud(c, x, y, s, face) { c.save(); c.translate(x, y); c.scale(s, s); shape(c, 'M-26 0C-38 0 -38 -14 -26 -15C-25 -27 -8 -30 -3 -21C4 -30 21 -27 21 -14C34 -14 34 0 24 0Z', '#fff8e6', 1.8); if (face) { pie(c, -6, -11, 1.9, 3.4); pie(c, 4, -11, 1.9, 3.4); ink(c, 'M-4 -5Q-1 -3 2 -5', 1.3); } c.restore(); }
const PLACES = [
  c => { box(c, 20, -96, 52, 96, 2, '#9c6a44'); ink(c, 'M46 -96V0', 1.6); for (const x of [25, 50]) box(c, x, -88, 17, 50, 2, '#9cc4c0', 1.4); oval(c, 42, -32, 1.8, 1.8, GOLD, 1); oval(c, 50, -32, 1.8, 1.8, GOLD, 1); box(c, 118, -34, 62, 34, 3, WOOD); box(c, 114, -39, 70, 6, 2, '#c58347'); oval(c, 134, -42, 5, 3.4, GOLD); oval(c, 148, -132, 14, 14, '#fff8e6'); ink(c, 'M148 -132V-141M148 -132L155 -129', 1.8); plant(c, 92, 0, 1.1); frameOf(c, 86, -142, 32, 26, '#7fb0ab'); },
  c => { for (const x of [18, 76, 134]) windowPane(c, x, -146, 42, 50); desk(c, 14, 62, 30); typewriter(c, 46, -30); desk(c, 120, 62, 30); typewriter(c, 152, -30); shape(c, 'M164 -34V-52L176 -58L180 -48L166 -44', GOLD, 1.6); box(c, 84, -58, 30, 58, 2, '#8c9a86'); for (const y of [-53, -35, -17]) { box(c, 87, y, 24, 14, 1, '#a5b29c', 1.2); ink(c, `M96 ${y + 7}H102`, 2); } },
  c => { box(c, 22, -138, 74, 66, 2, '#fff8e6'); ink(c, 'M32 -84L48 -100L60 -94L84 -122', 3, RED); ink(c, 'M30 -130V-80H90', 1.6); ink(c, 'M36 -72L28 0M82 -72L90 0', 2.2); windowPane(c, 122, -146, 54, 56); box(c, 96, -32, 88, 6, 3, '#c58347'); ink(c, 'M112 -26V0M168 -26V0', 3); for (const x of [108, 140, 172]) { box(c, x - 8, -58, 16, 22, 5, '#4f7d5b'); } },
  c => { box(c, 16, -104, 42, 104, 4, '#dfe3d2'); ink(c, 'M16 -66H58', 1.6); ink(c, 'M50 -92V-76M50 -58V-38', 2.6); box(c, 74, -36, 108, 36, 2, '#9cb0a0'); box(c, 70, -41, 116, 6, 2, '#efdcb0'); ink(c, 'M110 -35V0M146 -35V0', 1.4); box(c, 84, -74, 32, 33, 4, RED); box(c, 90, -68, 20, 8, 2, CREAM, 1.2); ink(c, 'M100 -58V-52', 3); box(c, 76, -112, 104, 5, 1, WOOD); ['#c6402c', '#e2a62a', '#3a6ea3', '#8fb06a', '#7c58ad'].forEach((q, i) => { box(c, 82 + i * 20, -126, 12, 14, 2, q, 1.4); box(c, 81 + i * 20, -129, 14, 4, 1, '#fff8e6', 1.2); }); shape(c, 'M148 -41V-56H168V-41Z', '#fff8e6', 1.6); },
  c => { box(c, 64, -150, 112, 96, 3, '#f0c98a'); c.save(); c.beginPath(); c.rect(66, -148, 108, 92); c.clip(); oval(c, 142, -112, 15, 15, '#e88a4a', 1.4); for (let i = 0; i < 9; i++) box(c, 64 + i * 13, -56 - 20 - (i * 37 % 34), 12, 70, 0, '#a8745c', 1); c.restore(); ink(c, 'M120 -150V-54', 2); box(c, 16, -52, 34, 32, 8, '#a93323'); box(c, 12, -32, 42, 22, 6, RED); ink(c, 'M18 -10V0M48 -10V0', 3); plant(c, 172, 0, 1.1); frameOf(c, 18, -134, 30, 34, '#d9c9ea'); desk(c, 78, 74, 30); },
  c => { frameOf(c, 58, -158, 80, 92, '#7fb0ab'); c.save(); c.beginPath(); c.rect(62, -154, 72, 84); c.clip(); c.translate(98, -48); c.scale(.62, .62); bossy(c, 4, 1.6); c.restore(); pen = 2; for (const x of [32, 163]) { box(c, x - 4, -116, 8, 14, 2, GOLD); oval(c, x, -122, 7, 8, '#ffe79a'); } box(c, 20, -34, 155, 8, 4, '#7a4326'); ink(c, 'M44 -26V0M150 -26V0', 5); for (const x of [34, 66, 98, 130, 162]) box(c, x - 9, -60, 18, 25, 6, '#2b2740'); },
  c => { box(c, 0, -30, 195, 30, 0, '#a8683a'); box(c, -4, -36, 203, 8, 1, '#efdcb0'); for (let y = -24; y < -2; y += 8) for (let x = (y / 8 & 1) * 9; x < 195; x += 18) box(c, x, y, 18, 8, 0, null, .7); ink(c, 'M140 -36V-66M176 -36V-66M140 -50L176 -66M176 -50L140 -66', 2.4); box(c, 134, -108, 48, 42, 3, '#9c6a44'); ink(c, 'M150 -108V-66M166 -108V-66', 1.2); shape(c, 'M128 -107L158 -130L188 -107Z', '#4f7d5b'); ink(c, 'M34 -36V-128', 3); shape(c, 'M35 -126Q52 -134 66 -125Q56 -117 66 -106Q50 -112 35 -104Z', RED); cloud(c, 92, -140, .7); },
  c => { cloud(c, 36, -30, .9, true); cloud(c, 160, -74, 1.05, true); cloud(c, 48, -132, .75); cloud(c, 150, -160, .6); c.save(); c.translate(96, -96); c.rotate(-.25); shape(c, 'M-16 4L18 -8L2 10L-2 4Z', '#fff8e6', 1.6); ink(c, 'M-2 4L18 -8', 1.3); c.restore(); },
  c => { starry(c, 3); oval(c, 148, -118, 27, 27, '#f2d98a', 2.2); oval(c, 136, -104, 4, 3, '#dcbb62', 1.2); oval(c, 163, -128, 5, 4, '#dcbb62', 1.2); oval(c, 156, -98, 3, 2.4, '#dcbb62', 1.2); pie(c, 142, -122, 3, 5.4); pie(c, 154, -122, 3, 5.4); ink(c, 'M142 -110Q148 -105 154 -110', 1.8); c.save(); c.translate(42, -44); c.rotate(-.15); oval(c, 0, -5, 11, 10, '#9cc4c0', 1.8); oval(c, 0, 0, 24, 7, '#c6402c', 1.8); for (const x of [-13, 0, 13]) oval(c, x, 1, 2, 2, GOLD, 1); c.restore(); },
  c => { starry(c, 8); oval(c, 46, -120, 17, 17, '#dd7428', 2.2); c.save(); c.translate(46, -120); c.rotate(-.35); c.beginPath(); c.ellipse(0, 0, 32, 7, 0, .15, Math.PI - .15); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#f2d98a'; c.stroke(); c.restore(); oval(c, 160, -46, 10, 10, '#2d8f8a', 2); }
];
function starry(c, s) { for (let i = 0; i < 34; i++) { const x = hash(i + s * 50) * 190 + 2, y = -hash(i * 1.7 + s * 31) * 186, r = .6 + hash(i * 3.1 + s) * 1.2; c.fillStyle = i % 4 ? '#fff8e6' : '#f2c04a'; c.beginPath(); if (i % 5) c.arc(x, y, r, 0, TAU); else for (let k = 0; k < 8; k++) { const a = k * TAU / 8, q = k % 2 ? r : r * 3.2; c.lineTo(x + cos(a) * q, y + sin(a) * q); } c.fill(); } }
function storey(c, n) {
  c.lineCap = c.lineJoin = 'round'; pen = 1.8; const i = n < PLACES.length ? n : PLACES.length - 1 - (n % 2);
  if (n < 6) {
    c.fillStyle = WALLS[n]; c.fillRect(-1, -FH, 197, FH); c.fillStyle = 'rgba(255,248,230,.16)'; for (let x = 6; x < 195; x += 24) c.fillRect(x, -FH, 12, FH);
    c.fillStyle = 'rgba(90,50,32,.3)'; c.fillRect(-1, -12, 197, 12); ink(c, 'M0 -12H195', 1.2, LINE);
  }
  PLACES[i](c);
  if (n < 6) { c.globalAlpha = .34; c.fillStyle = WALLS[n]; c.fillRect(-1, -FH, 197, FH); c.globalAlpha = 1; pen = 1.8; for (const x of [-3, 188]) { box(c, x, -FH, 10, FH, 0, '#b5613f', 1.2); for (let y = -FH; y < 0; y += 12) ink(c, `M${x} ${y}H${x + 10}`, .8); } box(c, -6, -5, 207, 9, 1, '#efdcb0'); }
  else { c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .18; c.fillStyle = n > 7 ? '#3c4668' : '#9cc4c0'; c.fillRect(0, -FH, 195, FH); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
}
/* dust and scratches for the old-film look */
function dust() {
  const q = document.createElement('canvas'); q.width = q.height = 256; const c = q.getContext('2d'), r = Math.random;
  for (let i = 0; i < 900; i++) { c.fillStyle = r() < .5 ? `rgba(40,22,10,${r() * .2})` : `rgba(255,246,220,${r() * .26})`; c.fillRect(r() * 256, r() * 256, 1.4, 1.4); }
  c.strokeStyle = 'rgba(40,22,10,.5)'; c.lineWidth = 1; for (let i = 0; i < 3; i++) { const x = r() * 240, y = r() * 240; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y + r() * 12, x + r() * 14, y + 9); c.stroke(); }
  $('#dust').style.backgroundImage = `url(${q.toDataURL()})`;
}
async function boot() {
  takeChallenge(); dust();
  $$('#who5 button').forEach(b => { const c = b.querySelector('canvas').getContext('2d'); pen = 3; c.scale(162 / 96, 162 / 96); c.translate(48, 50); lid(c, b.dataset.f, 0, 0, 36); });
  $('#start h1').innerHTML = '<span class="sr">Top of the Pile</span>' + ['TOP OF', 'THE PILE!'].map((w, n) => `<${n ? 'b' : 'i'} aria-hidden="true" style="font-style:normal">` + [...w].map((ch, i) => { const m = i - (w.length - 1) / 2; return `<span style="--r:${m * 3}deg;--y:${(m * m * .028).toFixed(3)}em;--d:${-(i + n * 3) * .17}s">${ch}</span>`; }).join('') + `</${n ? 'b' : 'i'}>`).join('');
  resize(); title();
  await Promise.all(['700 20px Gorditas', '700 20px "Josefin Sans"'].map(f => document.fonts?.load(f).catch(() => {}))); ready = true; lift();
  requestAnimationFrame(t => { last = t; loop(t); });
}

boot();
