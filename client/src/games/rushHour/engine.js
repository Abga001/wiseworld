// Rush Hour Interview: a PS1-style lane runner. Race the clock to a hospital shift, a site induction
// or an interview: dodge traffic, jump cones, slide under beams and grab coffee, CVs and bus passes.
// Engine ported from the standalone HTML game (software 3D renderer on a canvas, WebAudio, no libraries).
// Everything is drawn into the canvas, menus included. The React page (RushHour.jsx) supplies the
// elements and callbacks. Tuning lives in CONFIG, FEEL and RUN near the top.
export function createRushHour({ root, stage, canvas, live, copyBox, sheetUrl, artMap, search = '', onEvent = () => {}, onJobs = () => {} }) {
  let dead = false;
  /* =====================================================================
     RUSH HOUR INTERVIEW  -  WiseWorld (wiseworld.uk)
     Software-rasterised PS1-style lane runner. No libraries.

     Ported to a WiseWorld React page: scores stay on the player's device
     (localStorage 'rhi_*'), and the page passes in the canvas and callbacks.
     ===================================================================== */

  /* ---------- 1. TUNING ------------------------------------------------ */
  const CONFIG = {
    FORCE_4_3: false,       // true = always 320x240. false = upright phones reshape the same pixel budget
    FB_W: 320, FB_H: 240,
    PORTRAIT_MIN_W: 188, MAX_PIXELS: 76800,
    FOV: 65,                // horizontal degrees, landscape
    CAM_BACK: 5.5, CAM_Y: 2.9, CAM_FOLLOW: 0.62,
    NEAR: 0.9, DRAW: 92, FOG_START: 24, FOG_MAX: 0.9,
    SNAP: 1,                // vertex grid in framebuffer pixels: 0 off, 0.5 subtle, 1 PS1, 2 heavy
    STRIP: 4,               // road strip length. Longer = fewer polygons, more affine warp
    SPLIT_NEAR: 16,         // polygons closer than this are subdivided to calm the warp. 0 = raw affine
    DITHER: true,
    MAX_POLYS: 640,
    MAX_ENTITIES: 60,
    TOUCH_BUTTONS: false    // default for the on-screen buttons option
  };
  const FEEL = {
    LANE: 2.6, LANE_TIME: 0.15,        // lane width, seconds to change lane
    JUMP_TIME: 0.64, JUMP_H: 2.0,
    SLIDE_TIME: 0.62, FAST_FALL: 2.6,  // pressing down in the air speeds the fall
    BUFFER: 0.18,                      // an early press is remembered this long
    SWIPE_PX: 22,
    SPEED_MIN: 16, SPEED_MAX: 23, RAMP: 1200,
    BOOST: 1.35, BOOST_TIME: 4,
    HIT_SPEED: 0.35, SLIP_SPEED: 0.6, RECOVER: 1.1, INVULN: 1.6
  };
  const RUN = { LENGTH: 1400, TIME: 72, HITS: 3, LEG: 300, LEG_BONUS: 15 };
  const LANES = [-1, 0, 1];

  /* ---------- 2. ATLAS -------------------------------------------------
     Coordinates are pixels on a 2688 x 1512 sheet (your Gemini exports).
     Other sizes are scaled to match. [sheet, x, y, w, h, options]
       size  texture size in texels     hm    height in the world, metres
       trim  tighten to visible pixels  quad  four corners to straighten (TL TR BR BL)
       oval  cut an ellipse out         sky   key out pale blue as well as magenta */
  const SHEET_REF = { w: 2688, h: 1512 };
  const SHEETS = {
    world:  { label: 'Textures, traffic and pickups', on: [[250,230],[690,230],[1120,660],[1560,660],[2430,230]], off: [[1500,980],[1700,1420]] },
    people: { label: 'Commuters and rear-view traffic', on: [[622,70],[622,850],[622,1040],[622,1220],[1335,60]], off: [[250,230],[2430,230],[780,700]] },
    racer:  { label: 'Helmet runner', on: [[588,130],[1100,130],[588,620],[2100,620],[1595,1230]], off: [[250,230],[2430,230],[820,700]] }
  };
  const T64 = { size: [64, 64] };
  const ATLAS = {
    // textures
    tarmac:   ['world',   52,  26, 406, 406, T64],
    roadLine: ['world',  488,  26, 406, 406, T64],
    roadEdge: ['world', 1086,  26, 166, 406, { size: [32, 64] }],
    kerb:     ['world', 1258,  26,  30, 406, { size: [8, 64] }],
    zebra:    ['world', 1358,  26, 406, 406, T64],
    paving:   ['world', 1794,  26, 406, 406, T64],
    brick:    ['world', 2228,  26, 408, 406, T64],
    tiles:    ['world',   53, 461, 406, 406, T64],
    hazard:   ['world',  488, 476, 406, 376, T64],
    puddle:   ['world',  935, 530, 384, 272, { size: [64, 64], oval: 1 }],
    lift:     ['world', 1358, 461, 406, 406, T64],
    liftDoor: ['world', 1426, 508, 273, 350, T64],
    turnstile:['world', 1794, 461, 406, 406, T64],
    fence:    ['world', 2282, 612, 288, 257, { size: [128, 128], sky: 1 }],
    pothole:  ['world', 1884,1121, 247, 183, { size: [64, 64], oval: 1 }],
    // props and pickups
    cones:    ['world', 1361,1131, 232, 175, { hm: 1.15, px: 72, trim: 1 }],
    rail:     ['world', 1626,1144, 228, 138, { hm: 1.05, px: 62, trim: 1 }],
    wetSign:  ['world', 2197,1115, 143, 193, { hm: 1.2,  px: 72, trim: 1 }],
    coffee:   ['world',   96,1342, 102, 148, { hm: 0.95, px: 48, trim: 1 }],
    cv:       ['world',  261,1361, 151, 114, { hm: 0.85, px: 40, trim: 1 }],
    coin:     ['world',  472,1350, 125, 133, { hm: 0.62, px: 36, trim: 1 }],
    pass:     ['world',  653,1360, 147, 114, { hm: 0.85, px: 40, trim: 1 }],
    pedNurse: ['world',  106, 886, 120, 209, { hm: 1.8, px: 80, trim: 1 }],
    pedSite:  ['world',  331, 881, 153, 213, { hm: 1.8, px: 80, trim: 1 }],
    pedSuit:  ['world',  564, 884, 152, 210, { hm: 1.8, px: 80, trim: 1 }],
    pedLace:  ['world',  804, 902, 118, 185, { hm: 1.45,px: 70, trim: 1 }],
    // rear views and straightened sides, wrapped round 3D vehicle boxes
    taxiRear: ['people', 550, 785, 143, 142, { hm: 1.95, px: 96, trim: 1 }],
    busRear:  ['people', 566, 950, 112, 179, { hm: 3.75, px: 120,trim: 1 }],
    vanRear:  ['people', 548,1158, 148, 151, { hm: 2.35, px: 96, trim: 1 }],
    cyclist:  ['people', 588,1334,  68, 170, { hm: 1.9,  px: 88, trim: 1 }],
    taxiSide: ['people', 956, 792, 166, 142, { size: [64, 64], quad: [962,792, 1120,800, 1120,908, 956,932] }],
    busSide:  ['people', 935, 956, 177, 173, { size: [64, 64], quad: [935,957, 1108,967, 1112,1108, 938,1128] }],
    vanSide:  ['people', 933,1165, 187, 147, { size: [64, 64], quad: [934,1176, 1120,1168, 1120,1285, 936,1311] }]
  };
  // Runner poses: run, side-step, jump, crouch, stumble. hm is set from one shared scale per sheet.
  const CHAR_BOX = {
    nurse:   [[584,14,72,168],[933,16,105,161],[1264,11,164,151],[1662,55,84,125],[2022,18,103,162]],
    builder: [[577,203,85,167],[926,205,115,161],[1270,196,153,150],[1651,244,103,124],[2010,209,122,160]],
    suit:    [[581,394,85,164],[904,395,137,158],[1285,388,147,152],[1660,430,101,127],[2016,397,114,161]],
    student: [[580,581,80,167],[928,582,112,162],[1268,578,154,154],[1652,620,97,126],[2019,586,113,160]]
  };
  const POSES = ['run', 'side', 'jump', 'slide', 'stumble'];
  for (const c in CHAR_BOX) CHAR_BOX[c].forEach((b, i) => { ATLAS[c + '_' + POSES[i]] = ['people', ...b, { mpp: 1.95 / 167, tpp: 0.52, trim: 1 }]; });
  const RACER_BOX = { idle:[473,60,232,422], left:[990,56,200,426], right:[1500,56,200,426], land:[1969,102,261,374],
    run0:[479,561,250,430], run1:[974,564,228,424], run2:[1957,558,252,432], run3:[1487,573,229,418],
    jump:[402,1034,372,427], slide:[888,1178,403,302], crouch:[1485,1149,221,330], win:[1970,1071,275,413] };
  for (const p in RACER_BOX) ATLAS['racer_' + p] = ['racer', ...RACER_BOX[p], { mpp: 1.95 / 424, tpp: 0.205, trim: 1 }];

  const RUNNERS = {
    nurse:   { label: 'NURSE',   run: ['nurse_run'],   body: [108,170,215], legs: [96,150,200], head: [80,45,35] },
    builder: { label: 'BUILDER', run: ['builder_run'], body: [215,240,60],  legs: [35,45,80],   head: [255,190,20] },
    suit:    { label: 'SUIT',    run: ['suit_run'],    body: [45,45,55],    legs: [35,35,42],   head: [70,40,35], carry: 0.77 },
    student: { label: 'STUDENT', run: ['student_run'], body: [35,40,75],    legs: [60,95,150],  head: [70,40,35] },
    racer:   { label: 'RACER',   run: ['racer_run0','racer_run1','racer_run2','racer_run3'], body: [205,25,25], legs: [190,20,20], head: [240,240,240] }
  };
  const RUNNER_IDS = Object.keys(RUNNERS);

  /* ---------- 3. COMMUTES ---------------------------------------------- */
  const JOBS = {
    nhs: { name: 'NHS SHIFT', sub: 'HOSPITAL', runner: 'nurse', finish: 'lift', sign: [24,88,168], ink: [255,255,255], goal: 'WARD LIFT',
      zones: [[0.30,'terrace'],[0.58,'hospital'],[1,'corridor']] },
    site: { name: 'BUILDING SITE', sub: 'SITE INDUCTION', runner: 'builder', finish: 'turnstile', sign: [250,200,30], ink: [20,20,24], goal: 'SITE GATE',
      zones: [[0.28,'terrace'],[0.64,'works'],[1,'scaffold']] },
    office: { name: 'INTERVIEW', sub: 'CITY OFFICE', runner: 'suit', finish: 'lift', sign: [22,96,62], ink: [255,255,255], goal: 'OFFICE LIFT',
      zones: [[0.32,'high'],[0.68,'city'],[1,'lobby']] }
  };
  const JOB_IDS = ['nhs', 'site', 'office'];
  const MODES = ['standard', 'daily', 'overtime'];
  const MODE_LABEL = { standard: 'ON TIME', daily: 'DAILY COMMUTE', overtime: 'OVERTIME' };
  const INDOOR = { corridor: 1, lobby: 1 };
  const ENV = {
    terrace:  { traffic: 1, solid: ['taxi','van','cyclist','cyclist'], low: ['cones','rail'], flat: ['puddle','pothole'], high: ['branch'] },
    high:     { traffic: 1, solid: ['taxi','bus','cyclist','taxi'],    low: ['cones','rail'], flat: ['puddle','spill'],   high: ['beam'] },
    hospital: { traffic: 1, solid: ['van','taxi','cyclist','bus'],     low: ['cones','wet'],  flat: ['puddle','puddle'],  high: ['branch'] },
    city:     { traffic: 1, solid: ['taxi','bus','cyclist','van'],     low: ['rail','cones'], flat: ['spill','puddle'],   high: ['beam'] },
    works:    { traffic: 1, solid: ['van','skip','van'],               low: ['cones','rail','cones'], flat: ['pothole','puddle'], high: ['beam'] },
    scaffold: { traffic: 0, gate: 'hazard',    solid: ['skip','crates'], low: ['cones','rail'], flat: ['pothole','puddle'], high: ['beam','beam'] },
    corridor: { traffic: 0, gate: 'liftDoor',  solid: ['bed','crates'],  low: ['wet','wet','cones'], flat: ['spill','puddle'], high: ['hang'] },
    lobby:    { traffic: 0, gate: 'turnstile', solid: ['desk','crates'], low: ['wet','rail'], flat: ['spill'], high: ['hang'] }
  };
  // cls: solid = go round, low = jump, high = slide, flat = jump (slip only slows you), pick = collect
  const KIND = {
    taxi:    { cls:'solid', len:4.4, w:2.0, h:1.95 },
    van:     { cls:'solid', len:5.2, w:2.2, h:2.35 },
    bus:     { cls:'solid', len:9.0, w:2.35,h:3.75 },
    cyclist: { cls:'solid', len:1.2, k:-0.35, knock:1 },
    skip:    { cls:'solid', len:3.0, w:2.1, h:1.45, box:'skipTex' },
    crates:  { cls:'solid', len:1.6, w:2.0, h:1.9,  box:'crateTex' },
    bed:     { cls:'solid', len:2.4, w:1.5, h:1.25, box:'bedTex' },
    desk:    { cls:'solid', len:1.4, w:2.2, h:1.3,  box:'deskTex' },
    cones:   { cls:'low', hh:0.8, tex:'cones', knock:1 },
    rail:    { cls:'low', hh:0.8, tex:'rail', knock:1 },
    wet:     { cls:'low', hh:0.8, tex:'wetSign', knock:1 },
    pothole: { cls:'flat', hurt:1, tex:'pothole', d:2.0 },
    puddle:  { cls:'flat', tex:'puddle', d:2.6 },
    spill:   { cls:'flat', tex:'spillTex', d:1.8 },
    beam:    { cls:'high' }, branch: { cls:'high' }, hang: { cls:'high' },
    gate:    { cls:'gate' },
    coin:    { cls:'pick', pts:10 }, cv: { cls:'pick', pts:100 }, coffee: { cls:'pick', pts:25 }, pass: { cls:'pick', pts:300 }
  };

  /* ---------- 4. SMALL HELPERS ----------------------------------------- */
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - (1 - t) * (1 - t) * (1 - t);
  const rgb = (r, g, b) => (255 << 24) | (b << 16) | (g << 8) | r;   // ImageData byte order
  const rgba = a => rgb(a[0], a[1], a[2]);
  const css = a => 'rgb(' + a + ')';
  function hash(i, s) { let h = Math.imul(i | 0, 374761393) + Math.imul(s | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
  function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.ctx = c.getContext('2d', { willReadFrequently: true }); c.ctx.imageSmoothingEnabled = false; return c; }
  const listeners = [];
  function on(t, type, fn, opt) { if (!t) return; t.addEventListener(type, fn, opt); listeners.push([t, type, fn, opt]); }
  const store = { get(k, d) { try { const v = localStorage.getItem('rhi_' + k); return v === null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('rhi_' + k, v); } catch (e) {} } };

  /* ---------- 5. DAILY SEED -------------------------------------------- */
  const DailySeed = {
    today() { // everyone in the world shares the UK date
      try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
      catch (e) { return new Date().toISOString().slice(0, 10); }
    },
    valid: d => /^\d{4}-\d{2}-\d{2}$/.test(d || ''),
    hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; },
    job(date) { return JOB_IDS[this.hash('job' + date) % 3]; },   // the date picks the commute, so a dare link is the same course
    mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  };

  /* ---------- 6. WISEWORLD BRIDGE -------------------------------------- */
  const WiseWorldBridge = {
    base: location.origin,
    onScoreSubmitted(score, jobType, mode, dateSeed) { onEvent('finish', { score, jobType, mode, dateSeed, distance: Math.floor(G.dist) }); },
    shareDailyCommute(dateSeed, score) { return this.base + '/play/rush-hour?d=' + encodeURIComponent(dateSeed) + '&s=' + (score | 0); },
    openRealJobs() { onJobs(); }
  };

  /* ---------- 7. BITMAP FONT (5x7, column bytes) ------------------------ */
  const Font = {
    glyphs: {},
    src: "!00005F0000 '0008070300 (001C224100 )0041221C00 +08083E0808 ,0080703000 -0808080808 .0000606000 /2010080402 03E5149453E 100427F4000 27249494946 32141494D33 41814127F10 52745454539 63C4A494931 74121110907 83649494936 9464949291E :0000140000 ?0201590906 A7C1211127C B7F49494936 C3E41414122 D7F4141413E E7F49494941 F7F09090901 G3E41415173 H7F0808087F I00417F4100 J2040413F01 K7F08142241 L7F40404040 M7F021C027F N7F0408107F O3E4141413E P7F09090906 Q3E4151215E R7F09192946 S2649494932 T03017F0103 U3F4040403F V1F2040201F W3F4038403F X6314081463 Y0304780403 Z6159494D43 &3649562050 £487E494142 >08082A1C08 <081C2A0808 %2313086462 *0E1F3E1F0E",
  init() { for (const t of this.src.split(' ')) { const g = []; for (let k = 1; k < 11; k += 2) g.push(parseInt(t.substr(k, 2), 16)); this.glyphs[t.charCodeAt(0)] = g; } },
    width: (s, k) => s.length * 6 * k - k,
    toCanvas(ctx, s, x, y, k, col) { ctx.fillStyle = col; for (let i = 0; i < s.length; i++) { const g = this.glyphs[s.charCodeAt(i)]; if (g) for (let c = 0; c < 5; c++) for (let r = 0; r < 7; r++) if (g[c] >> r & 1) ctx.fillRect(x + (i * 6 + c) * k, y + r * k, k, k); } }
  };
  Font.init();

  /* ---------- 8. ASSET LOADER: key, slice, trim, straighten ------------- */
  class Texture {
    constructor(w, h) { // stored in a power-of-two page so lookups are mask + shift
      this.w = w; this.h = h; let s = 0; while ((1 << s) < w) s++; let t = 0; while ((1 << t) < h) t++;
      this.shift = s; this.um = (1 << s) - 1; this.vm = (1 << t) - 1; this.data = new Int32Array(1 << (s + t));
      this.alpha = false; this.hm = 1; this.wm = 1; this.ax = 0.5;
    }
    static fromCanvas(c) { const t = new Texture(c.width, c.height); const d = new Int32Array(c.ctx.getImageData(0, 0, c.width, c.height).data.buffer); t.fill(d); return t; }
    fill(d) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const p = d[y * this.w + x]; if ((p >>> 24) < 128) this.alpha = true; else this.data[(y << this.shift) + x] = (p & 0xf8f8f8) | ((p >>> 5) & 0x070707) | 0xff000000; } }
    toCanvas() { const c = makeCanvas(this.w, this.h), im = c.ctx.createImageData(this.w, this.h), d = new Int32Array(im.data.buffer); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) d[y * this.w + x] = this.data[(y << this.shift) + x]; c.ctx.putImageData(im, 0, 0); return c; }
  }
  const TEX = {};               // every texture by name
  class AssetLoader { // built-in art only: sprites.png plus ART_MAP (made by the original game's RHI.bake())
    async baked() {
      try {
        const im = new Image(); im.src = sheetUrl; await im.decode(); const c = makeCanvas(im.width, im.height); c.ctx.drawImage(im, 0, 0);
        for (const n in artMap) { const m = artMap[n], t = new Texture(m[2], m[3]); t.fill(new Int32Array(c.ctx.getImageData(m[0], m[1], m[2], m[3]).data.buffer)); t.hm = m[4]; t.wm = m[5]; t.ax = m[6]; TEX[n] = t; }
        return true;
      } catch (e) { return false; }
    }
  }

  /* ---------- 9. DRAWN TEXTURES: fallbacks, buildings, signs ------------ */
  const Painter = {
    tex(name, w, h, fn, hm) { const c = makeCanvas(w, h); fn(c.ctx, w, h); const t = Texture.fromCanvas(c); if (hm) { t.hm = hm; t.wm = hm * w / h; } TEX[name] = t; return t; },
    noise(g, w, h, base, amp, s) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = (hash(x + y * 131, s || 1) - 0.5) * amp; g.fillStyle = css([base[0] + n | 0, base[1] + n | 0, base[2] + n | 0]); g.fillRect(x, y, 1, 1); } },
    box(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); },
    figure(name, r, pose) { // plain-shape runner
      const jump = pose === 'jump', low = pose === 'slide' || pose === 'crouch', w = jump ? 56 : 36, h = low ? 60 : 88, lift = /1|3|side/.test(pose);
      this.tex(name, w, h, g => { const m = w / 2, b = this.box, skin = '#c98f6b';
        b(g, m - 9, 0, 18, 18, css(r.head)); b(g, m - 12, 19, 24, low ? 22 : 30, css(r.body)); b(g, m - 12, 24, 24, 3, 'rgba(255,255,255,.35)');
        if (jump) { b(g, 0, 20, m - 12, 7, css(r.body)); b(g, m + 12, 20, m - 12, 7, css(r.body)); b(g, 0, 20, 6, 7, skin); b(g, w - 6, 20, 6, 7, skin); }
        else { b(g, m - 18, 20, 6, 22, css(r.body)); b(g, m + 12, 20, 6, 22, css(r.body)); }
        const t = low ? 41 : 49, L = h - t; b(g, m - 11, t, 9, lift ? L : L - 12, css(r.legs)); b(g, m + 2, t, 9, lift ? L - 12 : L, css(r.legs));
        b(g, m - 11, t + (lift ? L : L - 12) - 5, 9, 5, '#e8e8e8'); b(g, m + 2, t + (lift ? L - 12 : L) - 5, 9, 5, '#e8e8e8');
      }, h * 1.95 / 88);
    },
    fallbacks() {
      const b = this.box, F = (n, w, h, fn, hm) => { if (!TEX[n]) { this.tex(n, w, h, fn, hm); TEX[n].fallback = true; } };
      const road = (g, w, h) => this.noise(g, w, h, [66, 67, 70], 16);
      F('tarmac', 64, 64, road);
      F('roadLine', 64, 64, (g, w, h) => { road(g, w, h); b(g, 30, 0, 4, 12, '#ddd'); b(g, 30, 22, 4, 20, '#ddd'); b(g, 30, 54, 4, 10, '#ddd'); });
      F('roadEdge', 32, 64, (g, w, h) => { road(g, w, h); b(g, 16, 0, 3, 64, '#d9b02c'); b(g, 22, 0, 3, 64, '#d9b02c'); });
      F('kerb', 8, 64, (g, w, h) => { this.noise(g, w, h, [140, 140, 138], 14); b(g, 0, 0, 8, 1, '#555'); b(g, 0, 32, 8, 1, '#555'); });
      F('zebra', 64, 64, (g, w, h) => { road(g, w, h); for (let i = 0; i < 4; i++) b(g, i * 16 + 4, 14, 8, 36, '#e4e4de'); });
      F('paving', 64, 64, (g, w, h) => { this.noise(g, w, h, [128, 126, 118], 12); b(g, 0, 0, 64, 1, '#555'); b(g, 0, 32, 64, 1, '#555'); b(g, 0, 0, 1, 64, '#555'); b(g, 32, 0, 1, 64, '#555'); });
      F('brick', 64, 64, (g, w, h) => { this.noise(g, w, h, [140, 72, 50], 22); for (let y = 0; y < 8; y++) { b(g, 0, y * 8, 64, 1, '#8d8378'); for (let x = 0; x < 4; x++) b(g, x * 16 + (y & 1) * 8, y * 8, 1, 8, '#8d8378'); } });
      F('tiles', 64, 64, (g, w, h) => { this.noise(g, w, h, [176, 208, 212], 10); for (let i = 0; i < 8; i++) { b(g, i * 8, 0, 1, 64, '#8fa5a8'); b(g, 0, i * 8, 64, 1, '#8fa5a8'); } });
      F('hazard', 64, 64, (g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) b(g, x, y, 1, 1, ((x + y) >> 3) % 2 ? '#dcb02c' : '#23231f'); });
      const oval = (g, c1, c2) => { g.fillStyle = c1; g.beginPath(); g.ellipse(32, 32, 29, 27, 0, 0, 7); g.fill(); g.fillStyle = c2; g.beginPath(); g.ellipse(30, 33, 19, 16, 0, 0, 7); g.fill(); };
      F('puddle', 64, 64, g => oval(g, '#4f5f6c', '#9fb4c2')); F('pothole', 64, 64, g => oval(g, '#565350', '#1d1a18'));
      F('liftDoor', 64, 64, g => { for (let i = 0; i < 64; i++) b(g, i, 0, 1, 64, css([120 + (i % 16) * 4, 124 + (i % 16) * 4, 128 + (i % 16) * 4])); b(g, 31, 0, 2, 64, '#333'); });
      F('lift', 64, 64, g => { b(g, 0, 0, 64, 64, '#a8a297'); b(g, 6, 0, 52, 64, '#8a8d90'); b(g, 11, 8, 42, 56, '#b4b8ba'); b(g, 31, 8, 2, 56, '#333'); b(g, 26, 1, 12, 4, '#222'); });
      F('turnstile', 64, 64, g => { b(g, 0, 0, 64, 64, '#2b2d30'); b(g, 0, 0, 64, 7, '#8a8d90'); b(g, 0, 0, 4, 64, '#8a8d90'); b(g, 60, 0, 4, 64, '#8a8d90'); b(g, 30, 7, 4, 57, '#9a9da0'); for (let y = 12; y < 62; y += 7) b(g, 8, y, 48, 3, '#a8abad'); });
      F('fence', 64, 64, g => { for (let i = -64; i < 64; i += 8) for (let k = 0; k < 64; k++) { b(g, i + k, k, 1, 1, '#666'); b(g, 63 - i - k, k, 1, 1, '#666'); } b(g, 0, 0, 64, 3, '#888'); b(g, 0, 0, 3, 64, '#888'); });
      F('cones', 92, 70, g => { for (const x of [0, 62]) { b(g, x, 62, 30, 8, '#333'); for (let i = 0; i < 52; i++) b(g, x + 15 - 2 - i / 6, 10 + i, 4 + i / 3, 1, i % 26 < 15 ? '#f06a1a' : '#eee'); } for (let i = 0; i < 6; i++) b(g, 16 + i * 10, 14, 10, 10, i & 1 ? '#eee' : '#f06a1a'); }, 1.15);
      F('rail', 104, 62, g => { b(g, 0, 8, 10, 54, '#888'); b(g, 94, 8, 10, 54, '#888'); for (let i = 0; i < 84; i++) b(g, 10 + i, 16, 1, 22, (i >> 3) & 1 ? '#dcb02c' : '#23231f'); }, 1.05);
      F('wetSign', 52, 72, g => { for (let i = 0; i < 72; i++) b(g, 14 - i / 6, i, 24 + i / 3, 1, '#f0c020'); b(g, 20, 6, 12, 6, '#333'); b(g, 24, 26, 4, 18, '#222'); b(g, 24, 48, 4, 4, '#222'); }, 1.2);
      F('coffee', 34, 48, g => { b(g, 2, 0, 30, 8, '#eee'); b(g, 5, 8, 24, 40, '#f4f0e6'); b(g, 5, 18, 24, 16, '#9a6a3c'); }, 0.95);
      F('cv', 52, 40, g => { b(g, 0, 0, 52, 40, '#f2f2ee'); b(g, 5, 6, 14, 18, '#5a86c0'); for (let i = 0; i < 4; i++) b(g, 24, 8 + i * 7, 22, 3, '#777'); }, 0.85);
      F('coin', 36, 36, g => { g.fillStyle = '#b8860b'; g.beginPath(); g.arc(18, 18, 18, 0, 7); g.fill(); g.fillStyle = '#ffd23e'; g.beginPath(); g.arc(18, 18, 13, 0, 7); g.fill(); }, 0.62);
      F('pass', 54, 40, g => { b(g, 0, 0, 54, 40, '#2c9bd0'); b(g, 34, 0, 20, 40, '#1c3f94'); b(g, 7, 15, 10, 8, '#e0b040'); }, 0.85);
      F('cyclist', 36, 88, g => { b(g, 11, 0, 14, 13, '#4a2c22'); b(g, 7, 14, 22, 26, '#46505c'); b(g, 9, 40, 7, 32, '#2c4066'); b(g, 20, 40, 7, 26, '#2c4066'); b(g, 16, 48, 4, 40, '#15171a'); b(g, 0, 36, 36, 3, '#888'); }, 1.9);
      const rear = (n, w, h, c, hm, top) => F(n, w, h, g => { b(g, 3, 0, w - 6, h - 8, c); b(g, 8, h * .09, w - 16, h * top, '#56616e'); b(g, 2, h - 26, w - 4, 8, '#777'); b(g, 4, h - 42, 8, 12, '#ff5a30'); b(g, w - 12, h - 42, 8, 12, '#ff5a30'); b(g, w / 2 - 12, h - 38, 24, 8, '#e0b030'); b(g, 7, h - 12, 14, 12, '#141414'); b(g, w - 21, h - 12, 14, 12, '#141414'); }, hm);
      rear('taxiRear', 96, 96, '#222326', 1.95, .3); rear('busRear', 76, 120, '#c02020', 3.75, .16); rear('vanRear', 94, 96, '#dcdcda', 2.35, .36);
      const side = (n, c, win) => F(n, 64, 64, g => { b(g, 0, 0, 64, 54, c); win(g); b(g, 8, 48, 13, 16, '#141414'); b(g, 44, 48, 13, 16, '#141414'); });
      side('taxiSide', '#222326', g => { g.clearRect(46, 0, 18, 26); b(g, 5, 5, 38, 18, '#56616e'); }); side('busSide', '#c02020', g => { for (let i = 0; i < 6; i++) { b(g, 3 + i * 10, 6, 8, 11, '#4c5661'); b(g, 3 + i * 10, 31, 8, 11, '#4c5661'); } b(g, 0, 24, 64, 2, '#e8cf9a'); }); side('vanSide', '#dcdcda', g => b(g, 46, 8, 13, 16, '#56616e'));
      for (const id of RUNNER_IDS) { const poses = id === 'racer' ? Object.keys(RACER_BOX) : POSES; for (const p of poses) if (!TEX[id + '_' + p]) { this.figure(id + '_' + p, RUNNERS[id], p); TEX[id + '_' + p].fallback = true; } }
      [['pedNurse','nurse'],['pedSite','builder'],['pedSuit','suit'],['pedLace','student']].forEach(p => { if (!TEX[p[0]]) { this.figure(p[0], RUNNERS[p[1]], p[0] === 'pedLace' ? 'crouch' : 'run1'); TEX[p[0]].fallback = true; } });
    },
    scenery() { // always drawn here, using the sheet's brick and tile where it helps
      const b = this.box, pat = (g, n, w, h) => { const c = TEX[n].toCanvas(); for (let y = 0; y < h; y += c.height) for (let x = 0; x < w; x += c.width) g.drawImage(c, x, y); };
      const sash = (g, x, y, w, h) => { b(g, x - 2, y - 2, w + 4, h + 4, '#e6e2d6'); b(g, x, y, w, h, '#2e3a46'); b(g, x, y, w, 4, '#5d6d7c'); b(g, x + w / 2 - 1, y, 2, h, '#e6e2d6'); b(g, x, y + h / 2 - 1, w, 2, '#e6e2d6'); b(g, x - 4, y + h + 2, w + 8, 3, '#b9b4a6'); };
      const house = (n, door, render) => this.tex(n, 128, 128, (g, w, h) => { pat(g, 'brick', w, h); if (render) { b(g, 0, 0, 128, 62, render); } b(g, 0, 60, 128, 4, '#c9c3b2'); b(g, 0, 0, 128, 4, '#3a3a3c');
        sash(g, 14, 16, 26, 34); sash(g, 82, 16, 26, 34); b(g, 8, 74, 52, 54, '#d8d2c2'); sash(g, 13, 80, 18, 34); sash(g, 37, 80, 18, 34); b(g, 80, 72, 30, 56, '#e6e2d6'); b(g, 84, 78, 22, 50, door); b(g, 87, 82, 16, 10, '#56616e'); b(g, 101, 102, 3, 3, '#e0c060'); });
      house('houseA', '#8a1f22'); house('houseB', '#1f4a7a', '#cfc8b6'); house('houseC', '#20503a');
      const shop = (n, name, c, ink) => this.tex(n, 128, 128, (g, w, h) => { pat(g, 'brick', w, h); sash(g, 12, 12, 22, 32); sash(g, 53, 12, 22, 32); sash(g, 94, 12, 22, 32);
        b(g, 0, 56, 128, 18, c); b(g, 0, 56, 128, 1, '#eee'); Font.toCanvas(g, name, 64 - Font.width(name, 2) / 2 | 0, 58, 2, ink);
        b(g, 0, 74, 128, 54, '#25282c'); b(g, 5, 79, 74, 40, '#7d919c'); b(g, 5, 79, 74, 9, '#f3dc9a'); b(g, 41, 79, 2, 40, '#25282c'); for (let i = 0; i < 9; i++) b(g, 8 + i * 8, 108 - (i * 5 % 7), 6, 11 + (i * 5 % 7), ['#c86a3a', '#e0c060', '#4a8a5a'][i % 3]); b(g, 86, 79, 32, 49, c); b(g, 91, 84, 22, 30, '#8fa3ae'); });
      shop('shop0', 'CHIPPY', '#1f5fa0', '#fff'); shop('shop1', 'TEA ROOM', '#2a6a4a', '#f4e6b0'); shop('shop2', 'NEWSAGENT', '#8c1d24', '#fff'); shop('shop3', 'BAKERY', '#e0b030', '#222');
      const ward = (n, name, c) => this.tex(n, 128, 128, (g, w, h) => { b(g, 0, 0, w, h, '#d9dfe0'); for (let y = 0; y < 128; y += 32) { b(g, 0, y + 7, 128, 17, '#37505f'); b(g, 0, y + 7, 128, 4, '#7f9db0'); for (let x = 0; x < 128; x += 16) b(g, x, y + 7, 2, 17, '#eef2f2'); b(g, 0, y + 27, 128, 1, '#a9b3b5'); } if (name) { b(g, 0, 64, 128, 28, c); Font.toCanvas(g, name, 64 - Font.width(name, 2) / 2 | 0, 71, 2, '#fff'); } });
      ward('wardA', 'HOSPITAL', '#1858a8'); ward('wardB'); ward('wardC', 'A & E', '#b3202a');
      const glass = (n, a, c) => this.tex(n, 64, 64, (g, w, h) => { b(g, 0, 0, w, h, a); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const r = hash(x + y * 9, n.charCodeAt(5)); b(g, x * 8 + 1, y * 8 + 1, 6, 6, r > .86 ? '#e8d898' : r > .5 ? c : '#3c4f5e'); b(g, x * 8 + 1, y * 8 + 1, 6, 1, '#9db2c0'); } });
      glass('glassA', '#8d9aa2', '#54707f'); glass('glassB', '#b9ab93', '#48606c'); glass('glassC', '#4a555e', '#5f7f90');
      this.tex('frame', 64, 64, g => { b(g, 0, 0, 64, 64, '#31353a'); for (let y = 0; y < 64; y += 32) { b(g, 0, y, 64, 6, '#9a9890'); b(g, 0, y + 6, 64, 2, '#6a6862'); } b(g, 0, 0, 6, 64, '#8e8c84'); b(g, 32, 0, 6, 64, '#8e8c84'); b(g, 14, 20, 12, 12, '#3f6ea8'); b(g, 42, 50, 16, 14, '#c86a2a'); });
      this.tex('scaffTex', 64, 64, g => { b(g, 2, 0, 3, 64, '#9aa0a6'); b(g, 34, 0, 3, 64, '#9aa0a6'); b(g, 0, 20, 64, 3, '#8a9096'); b(g, 0, 26, 64, 5, '#b58a4c'); b(g, 0, 31, 64, 2, '#6c4e26'); for (let i = 0; i < 30; i++) b(g, 5 + i, 62 - i, 2, 2, '#868c92'); });
      this.tex('slate', 32, 32, (g, w, h) => { this.noise(g, w, h, [78, 80, 90], 14); for (let y = 0; y < 4; y++) { b(g, 0, y * 8, 32, 1, '#3b3d46'); for (let x = 0; x < 4; x++) b(g, x * 8 + (y & 1) * 4, y * 8, 1, 8, '#3b3d46'); } });
      this.tex('mud', 64, 64, (g, w, h) => { this.noise(g, w, h, [112, 92, 70], 22, 3); for (const x of [10, 14, 48, 52]) for (let y = 0; y < 64; y += 4) b(g, x, y, 3, 2, '#54432f'); });
      this.tex('lino', 64, 64, (g, w, h) => { this.noise(g, w, h, [158, 176, 180], 8); b(g, 0, 0, 1, 64, '#7d9399'); b(g, 0, 0, 64, 1, '#8ca1a6'); });
      this.tex('linoLine', 64, 64, (g, w, h) => { this.noise(g, w, h, [158, 176, 180], 8); b(g, 28, 0, 8, 64, '#2a6fb8'); b(g, 0, 0, 1, 64, '#7d9399'); b(g, 0, 0, 64, 1, '#8ca1a6'); });
      this.tex('marble', 64, 64, (g, w, h) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) b(g, x * 32, y * 32, 32, 32, (x + y) & 1 ? '#6f6a64' : '#c2bbae'); for (let i = 0; i < 64; i++) b(g, i, (i * 7 + 5) % 64, 2, 1, '#9c958a'); });
      this.tex('ceiling', 64, 64, g => { b(g, 0, 0, 64, 64, '#c2c8ca'); b(g, 0, 0, 64, 1, '#8c9496'); b(g, 0, 32, 64, 1, '#8c9496'); b(g, 0, 0, 1, 64, '#8c9496'); b(g, 32, 0, 1, 64, '#8c9496'); b(g, 12, 8, 40, 16, '#fffdf0'); });
      this.tex('wallWard', 64, 64, g => { pat(g, 'tiles', 64, 64); b(g, 0, 30, 64, 5, '#2a6fb8'); b(g, 0, 58, 64, 6, '#51707c'); });
      this.tex('wallDoor', 64, 64, g => { pat(g, 'tiles', 64, 64); b(g, 12, 14, 40, 50, '#e8ecec'); b(g, 15, 17, 34, 47, '#7fa6bd'); b(g, 31, 17, 2, 47, '#456'); b(g, 20, 24, 7, 14, '#2e3a46'); b(g, 37, 24, 7, 14, '#2e3a46'); b(g, 14, 3, 36, 9, '#1858a8'); Font.toCanvas(g, 'WARD 7', 15, 4, 1, '#fff'); });
      this.tex('wallLobby', 64, 64, g => { b(g, 0, 0, 64, 64, '#b3a892'); b(g, 0, 0, 2, 64, '#8a8070'); b(g, 32, 0, 2, 64, '#8a8070'); b(g, 0, 56, 64, 8, '#5a5248'); b(g, 7, 14, 20, 26, '#2c4a44'); b(g, 9, 16, 16, 22, '#d0ab54'); b(g, 12, 20, 10, 13, '#7a3c2c'); b(g, 40, 8, 16, 3, '#fff2c0'); });
      this.tex('hoarding', 64, 64, g => { b(g, 0, 0, 64, 64, '#2b6a8c'); b(g, 0, 0, 1, 64, '#1c4860'); b(g, 32, 0, 1, 64, '#1c4860'); b(g, 0, 0, 64, 3, '#c8ccd0'); const h = TEX.hazard.toCanvas(); g.drawImage(h, 0, 10, 64, 12, 0, 52, 64, 12); b(g, 6, 12, 22, 26, '#f2f2ee'); b(g, 8, 14, 18, 8, '#e0b030'); b(g, 8, 25, 18, 2, '#555'); b(g, 8, 30, 14, 2, '#555'); });
      this.tex('beamTex', 64, 16, g => { g.drawImage(TEX.hazard.toCanvas(), 0, 20, 64, 20, 0, 0, 64, 16); b(g, 0, 0, 64, 1, '#eee'); b(g, 0, 15, 64, 1, '#222'); });
      this.tex('hangTex', 64, 24, g => { b(g, 0, 0, 64, 24, '#fff'); b(g, 2, 2, 60, 20, '#1858a8'); Font.toCanvas(g, 'MIND', 20, 4, 1, '#ffe060'); Font.toCanvas(g, 'YOUR HEAD', 5, 13, 1, '#fff'); });
      this.tex('leaves', 64, 48, (g, w, h) => { for (let i = 0; i < 260; i++) { const a = hash(i, 5) * 6.28, r = Math.sqrt(hash(i, 6)); g.fillStyle = ['#3f5a2c', '#55743a', '#2d4220', '#6b8a46'][i & 3]; g.fillRect(32 + Math.cos(a) * r * 28 | 0, 24 + Math.sin(a) * r * 20 | 0, 6, 5); } }, 2);
      this.tex('tree', 64, 96, (g, w, h) => { b(g, 28, 50, 8, 46, '#4a3a2c'); b(g, 34, 50, 2, 46, '#332820'); for (let i = 0; i < 300; i++) { const a = hash(i, 7) * 6.28, r = Math.sqrt(hash(i, 8)); g.fillStyle = ['#44602f', '#587a3c', '#30461f', '#6d8c48'][i & 3]; g.fillRect(31 + Math.cos(a) * r * 28 | 0, 30 + Math.sin(a) * r * 27 | 0, 6, 5); } }, 5.4);
      this.tex('postbox', 24, 48, g => { b(g, 2, 2, 20, 6, '#a01418'); b(g, 4, 0, 16, 3, '#c8242a'); b(g, 4, 8, 16, 34, '#c8242a'); b(g, 17, 8, 3, 34, '#92161a'); b(g, 7, 12, 10, 3, '#1a1a1a'); b(g, 7, 19, 9, 9, '#f2f2ee'); b(g, 2, 42, 20, 6, '#1a1a1a'); }, 1.6);
      this.tex('phoneTex', 32, 80, g => { b(g, 0, 0, 32, 80, '#c01c22'); b(g, 2, 4, 28, 7, '#f2f2ee'); b(g, 5, 15, 22, 52, '#4c5c66'); for (let y = 15; y < 70; y += 9) b(g, 5, y, 22, 2, '#c01c22'); b(g, 11, 15, 2, 52, '#c01c22'); b(g, 20, 15, 2, 52, '#c01c22'); b(g, 0, 74, 32, 6, '#1e1e1e'); });
      this.tex('busStop', 24, 96, g => { b(g, 11, 18, 3, 78, '#c8ccd0'); b(g, 0, 0, 24, 22, '#c8242a'); b(g, 2, 2, 20, 18, '#f2f2ee'); Font.toCanvas(g, 'BUS', 4, 4, 1, '#c8242a'); b(g, 4, 13, 16, 4, '#333'); b(g, 7, 40, 11, 22, '#e8e4d4'); b(g, 9, 43, 7, 2, '#555'); b(g, 9, 48, 7, 2, '#555'); }, 2.9);
      this.tex('belisha', 16, 96, g => { for (let y = 16; y < 96; y += 10) b(g, 7, y, 3, 10, (y - 16) / 10 & 1 ? '#f4f4f0' : '#1c1c1c'); g.fillStyle = '#ff9a1e'; g.beginPath(); g.arc(8.5, 9, 7, 0, 7); g.fill(); b(g, 4, 5, 4, 4, '#ffe0a0'); }, 2.9);
      this.tex('bin', 24, 36, g => { b(g, 1, 0, 22, 5, '#2b4a34'); b(g, 2, 5, 20, 29, '#3a6246'); b(g, 18, 5, 4, 29, '#2b4a34'); b(g, 3, 32, 5, 4, '#111'); b(g, 16, 32, 5, 4, '#111'); }, 1.15);
      this.tex('skipTex', 64, 32, g => { b(g, 0, 0, 64, 32, '#d8a41c'); for (let x = 4; x < 64; x += 14) b(g, x, 3, 3, 29, '#a67a10'); b(g, 0, 0, 64, 3, '#f0c850'); Font.toCanvas(g, 'SKIP', 20, 13, 1, '#222'); });
      this.tex('crateTex', 32, 32, g => { b(g, 0, 0, 32, 32, '#b98a52'); b(g, 0, 15, 32, 2, '#6b4a24'); b(g, 15, 0, 2, 32, '#6b4a24'); b(g, 0, 0, 32, 1, '#d8ac74'); b(g, 5, 4, 7, 7, '#e8e0cc'); b(g, 20, 21, 7, 7, '#e8e0cc'); });
      this.tex('bedTex', 32, 32, g => { b(g, 0, 0, 32, 32, '#e8ecee'); b(g, 0, 8, 32, 10, '#6fa8d0'); b(g, 0, 18, 32, 8, '#9aa6ac'); b(g, 2, 26, 4, 6, '#222'); b(g, 26, 26, 4, 6, '#222'); });
      this.tex('deskTex', 32, 32, g => { b(g, 0, 0, 32, 32, '#6e4a30'); b(g, 0, 0, 32, 4, '#d8d2c6'); for (let x = 6; x < 32; x += 8) b(g, x, 4, 1, 28, '#503420'); });
      this.tex('spillTex', 64, 64, g => { const el = (x, y, a, c, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, c, .3, 0, 7); g.fill(); }; el(32, 34, 27, 20, '#5a3518'); el(28, 32, 18, 12, '#7c4e26'); el(10, 12, 5, 4, '#5a3518'); el(24, 29, 8, 3, '#b08050'); b(g, 42, 14, 14, 9, '#f2eee2'); b(g, 46, 14, 5, 9, '#9a6a3c'); });
      this.tex('signalGo', 16, 16, g => { b(g, 0, 0, 16, 16, '#111'); b(g, 7, 2, 2, 8, '#4cf07a'); for (let i = 0; i < 5; i++) b(g, 3 + i, 8 + i, 10 - i * 2, 1, '#4cf07a'); });
      this.tex('signalStop', 16, 16, g => { b(g, 0, 0, 16, 16, '#111'); for (let i = 0; i < 10; i++) { b(g, 3 + i, 3 + i, 2, 1, '#ff4438'); b(g, 12 - i, 3 + i, 2, 1, '#ff4438'); } });
      this.tex('taxiFront', 64, 64, g => { b(g, 11, 4, 42, 24, '#1c1d20'); b(g, 24, 0, 16, 5, '#ffb020'); b(g, 14, 8, 36, 15, '#66757f'); b(g, 14, 8, 36, 4, '#a9bac4'); b(g, 3, 26, 58, 28, '#232428'); b(g, 20, 28, 24, 18, '#aab0b4'); for (let x = 22; x < 44; x += 4) b(g, x, 29, 2, 16, '#2a2a2c'); g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(11, 36, 6, 0, 7); g.arc(53, 36, 6, 0, 7); g.fill(); b(g, 1, 48, 62, 5, '#b4b8ba'); b(g, 22, 49, 20, 5, '#f2f2ee'); b(g, 6, 53, 11, 11, '#111'); b(g, 47, 53, 11, 11, '#111'); });
      this.tex('vanFront', 64, 64, g => { b(g, 4, 0, 56, 54, '#dcdcda'); b(g, 8, 7, 48, 20, '#56646f'); b(g, 8, 7, 48, 5, '#9fb0ba'); b(g, 18, 34, 28, 8, '#333'); b(g, 6, 34, 11, 9, '#fff6c8'); b(g, 47, 34, 11, 9, '#fff6c8'); b(g, 2, 46, 60, 9, '#4a4c4e'); b(g, 22, 47, 20, 5, '#f2f2ee'); b(g, 7, 55, 11, 9, '#111'); b(g, 46, 55, 11, 9, '#111'); });
      this.tex('busFront', 64, 96, g => { b(g, 1, 1, 62, 88, '#c02020'); b(g, 1, 1, 62, 3, '#e04040'); b(g, 6, 9, 52, 17, '#4c5a66'); b(g, 6, 9, 52, 4, '#90a4b0'); b(g, 31, 9, 2, 17, '#c02020'); b(g, 10, 31, 44, 11, '#151515'); Font.toCanvas(g, '9 WORK', 14, 33, 1, '#ffc030'); b(g, 1, 45, 62, 2, '#e8cf9a'); b(g, 5, 50, 54, 20, '#4c5a66'); b(g, 5, 50, 54, 4, '#90a4b0'); b(g, 6, 75, 9, 8, '#fff6c8'); b(g, 49, 75, 9, 8, '#fff6c8'); b(g, 24, 75, 16, 8, '#8a1414'); b(g, 7, 87, 12, 9, '#111'); b(g, 45, 87, 12, 9, '#111'); });
      this.tex('shade', 32, 16, (g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (x - 15.5) / 15, c = (y - 7.5) / 7; if (a * a + c * c < 1) b(g, x, y, 1, 1, '#101418'); } });
    }
  };

  /* ---------- 10. VERTEX SNAPPER: integer GPU coordinates, hence wobble --- */
  class VertexSnapper { constructor(step) { this.step = step; } snap(v) { const s = this.step; return s > 0 ? Math.round(v / s) * s : v; } }

  /* ---------- 11. TEXTURE MAPPER: affine, nearest-neighbour ------------- */
  class TextureMapper {
    target(fb, W, H) { this.fb = fb; this.W = W; this.H = H; }
    /* mode: 0 texture, 1 texture with holes, 2 flat colour, 3 flat colour at 50%, 4 texture shape as a 50% shadow.
       m = light (0-256), rb/gr = fog added per channel. No divide by depth anywhere: that is the PS1 warp. */
    tri(ax, ay, au, av, bx, by, bu, bv, cx, cy, cu, cv, tex, mode, m, rb, gr, flat) {
      let t;
      if (by < ay) { t = ax; ax = bx; bx = t; t = ay; ay = by; by = t; t = au; au = bu; bu = t; t = av; av = bv; bv = t; }
      if (cy < ay) { t = ax; ax = cx; cx = t; t = ay; ay = cy; cy = t; t = au; au = cu; cu = t; t = av; av = cv; cv = t; }
      if (cy < by) { t = bx; bx = cx; cx = t; t = by; by = cy; cy = t; t = bu; bu = cu; cu = t; t = bv; bv = cv; cv = t; }
      const W = this.W, H = this.H, fb = this.fb;
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (area === 0 || cy <= 0 || ay >= H) return;
      const inv = 1 / area, right = area > 0;
      const dux = ((bu - au) * (cy - ay) - (cu - au) * (by - ay)) * inv, dvx = ((bv - av) * (cy - ay) - (cv - av) * (by - ay)) * inv;
      const duy = ((cu - au) * (bx - ax) - (bu - au) * (cx - ax)) * inv, dvy = ((cv - av) * (bx - ax) - (bv - av) * (cx - ax)) * inv;
      const sac = (cx - ax) / (cy - ay), sab = by > ay ? (bx - ax) / (by - ay) : 0, sbc = cy > by ? (cx - bx) / (cy - by) : 0;
      const y0 = Math.max(0, Math.ceil(ay)), y1 = Math.min(H, Math.ceil(cy));
      const du = dux * 65536 | 0, dv = dvx * 65536 | 0;
      let data = null, um = 0, vm = 0, sh = 0; if (mode < 2 || mode === 4) { data = tex.data; um = tex.um; vm = tex.vm; sh = tex.shift; }
      for (let y = y0; y < y1; y++) {
        const long = ax + (y - ay) * sac, short = y < by ? ax + (y - ay) * sab : bx + (y - by) * sbc;
        let x0 = Math.ceil(right ? long : short), x1 = Math.ceil(right ? short : long);
        if (x0 < 0) x0 = 0; if (x1 > W) x1 = W; if (x0 >= x1) continue;
        let i = y * W + x0; const e = y * W + x1;
        if (mode < 2 || mode === 4) {
          let u = (au + (x0 - ax) * dux + (y - ay) * duy) * 65536 | 0, v = (av + (x0 - ax) * dvx + (y - ay) * dvy) * 65536 | 0;
          if (mode === 0) for (; i < e; i++) {
            const c = data[((v >> 16 & vm) << sh) | (u >> 16 & um)];
            fb[i] = ((Math.imul(c & 0xff00ff, m) >>> 8 & 0xff00ff) + rb) | ((Math.imul(c & 0xff00, m) >>> 8 & 0xff00) + gr); u += du; v += dv;
          } else if (mode === 4) for (; i < e; i++) { if (data[((v >> 16 & vm) << sh) | (u >> 16 & um)] !== 0) fb[i] = (fb[i] & 0xfefefe) >>> 1; u += du; v += dv; }
          else for (; i < e; i++) {
            const c = data[((v >> 16 & vm) << sh) | (u >> 16 & um)];
            if (c !== 0) fb[i] = ((Math.imul(c & 0xff00ff, m) >>> 8 & 0xff00ff) + rb) | ((Math.imul(c & 0xff00, m) >>> 8 & 0xff00) + gr); u += du; v += dv;
          }
        } else if (mode === 2) for (; i < e; i++) fb[i] = flat;
        else { const h = (flat & 0xfefefe) >>> 1; for (; i < e; i++) fb[i] = ((fb[i] & 0xfefefe) >>> 1) + h; }
      }
    }
  }

  /* ---------- 12. SOFTWARE 3D RENDERER ---------------------------------- */
  const OT = 1024, GROUND = OT + 2, LINES = OT + 1, DECAL = OT;
  class Software3DRenderer {
    constructor(canvas) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d', { alpha: false });
      this.mapper = new TextureMapper(); this.snapper = new VertexSnapper(CONFIG.SNAP);
      const N = CONFIG.MAX_POLYS; // polygon descriptors live in flat arrays, reused every frame
      this.px = new Float32Array(N * 4); this.py = new Float32Array(N * 4); this.pu = new Float32Array(N * 4); this.pv = new Float32Array(N * 4);
      this.ptex = new Array(N).fill(null); this.pmode = new Uint8Array(N); this.pm = new Int32Array(N); this.prb = new Int32Array(N); this.pgr = new Int32Array(N); this.pflat = new Int32Array(N);
      this.next = new Int32Array(N); this.head = new Int32Array(GROUND + 1); this.tail = new Int32Array(GROUND + 1);
      this.ix = new Float64Array(4); this.iy = new Float64Array(4); this.iz = new Float64Array(4); this.iu = new Float64Array(4); this.iv = new Float64Array(4);
      this.ox = new Float64Array(6); this.oy = new Float64Array(6); this.oz = new Float64Array(6); this.ou = new Float64Array(6); this.ov = new Float64Array(6);
      this.cam = { x: 0, y: 2.9, z: 0 }; this.bendX = 0; this.bendY = 0; this.fog = [168, 180, 190]; this.sky = [122, 138, 154];
      this.n = 0; this.polys = 0; this.zoom = 1; this.sx = 0; this.sy = 0; this.resize();
    }
    resize() {
      const vw = Math.max(1, this.canvas.parentNode.clientWidth), vh = Math.max(1, this.canvas.parentNode.clientHeight);
      let W = CONFIG.FB_W, H = CONFIG.FB_H; this.portrait = !CONFIG.FORCE_4_3 && vh > vw * 1.15;
      if (this.portrait) { W = clamp(Math.sqrt(CONFIG.MAX_PIXELS * vw / vh) | 0, CONFIG.PORTRAIT_MIN_W, 240) & ~1; H = Math.min(Math.round(W * vh / vw), CONFIG.MAX_PIXELS / W | 0) & ~1; }
      if (W !== this.W || H !== this.H) {
        this.W = W; this.H = H; this.canvas.width = W; this.canvas.height = H;
        this.img = this.ctx.createImageData(W, H); this.fb = new Int32Array(this.img.data.buffer); this.mapper.target(this.fb, W, H);
        this.f = this.portrait ? W * 1.02 : W / 2 / Math.tan(CONFIG.FOV * Math.PI / 360); this.hor = Math.round(H * (this.portrait ? 0.4 : 0.37));
      }
      const k = Math.min(vw / W, vh / H); this.canvas.style.width = Math.floor(W * k) + 'px'; this.canvas.style.height = Math.floor(H * k) + 'px';
    }
    begin() { this.n = 0; this.head.fill(-1); this.fz = this.f * this.zoom; this.hz = this.hor + this.sy; this.cxs = this.W / 2 + this.sx; }
    /* One quad, corners clockwise from top-left as seen on screen. u/v are in texture repeats.
       key = sort distance from camera (or GROUND / LINES / DECAL). cull drops faces pointing away. */
    quad(x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, u0, v0, u1, v1, tex, light, key, cull, mode, flat) {
      const c = this.cam, X = this.ix, Y = this.iy, Z = this.iz, U = this.iu, V = this.iv, near = CONFIG.NEAR;
      X[0] = x0 - c.x; Y[0] = y0 - c.y; Z[0] = z0 - c.z; X[1] = x1 - c.x; Y[1] = y1 - c.y; Z[1] = z1 - c.z;
      X[2] = x2 - c.x; Y[2] = y2 - c.y; Z[2] = z2 - c.z; X[3] = x3 - c.x; Y[3] = y3 - c.y; Z[3] = z3 - c.z;
      const zmax = Math.max(Z[0], Z[1], Z[2], Z[3]), zmin = Math.min(Z[0], Z[1], Z[2], Z[3]);
      if (zmax <= near || zmin > CONFIG.DRAW) return;
      const tw = tex ? tex.w - 0.02 : 1, th = tex ? tex.h - 0.02 : 1;
      U[0] = U[3] = u0 * tw; U[1] = U[2] = u1 * tw; V[0] = V[1] = v0 * th; V[2] = V[3] = v1 * th;
      const avg = Math.max(near, (Z[0] + Z[1] + Z[2] + Z[3]) / 4);
      if (zmin >= near) { this.emit(X, Y, Z, U, V, 0, 1, 2, 3, tex, light, key, avg, cull, mode, flat); return; }
      let n = 0; const A = this.ox, B = this.oy, C = this.oz, D = this.ou, E = this.ov; // clip to the near plane
      for (let i = 0; i < 4; i++) { const j = (i + 1) & 3, a = Z[i] >= near, b = Z[j] >= near;
        if (a) { A[n] = X[i]; B[n] = Y[i]; C[n] = Z[i]; D[n] = U[i]; E[n] = V[i]; n++; }
        if (a !== b) { const t = (near - Z[i]) / (Z[j] - Z[i]); A[n] = lerp(X[i], X[j], t); B[n] = lerp(Y[i], Y[j], t); C[n] = near; D[n] = lerp(U[i], U[j], t); E[n] = lerp(V[i], V[j], t); n++; } }
      if (n < 3) return; this.emit(A, B, C, D, E, 0, 1, 2, n > 3 ? 3 : 2, tex, light, key, avg, cull, mode, flat);
      if (n > 4) this.emit(A, B, C, D, E, 0, 3, 4, 4, tex, light, key, avg, cull, mode, flat);
    }
    emit(X, Y, Z, U, V, a, b, c, d, tex, light, key, avg, cull, mode, flat) {
      if (this.n >= CONFIG.MAX_POLYS) return;
      const i = this.n, o = i * 4, px = this.px, py = this.py, f = this.fz, s = this.snapper; let lo = 1e9, hi = -1e9, tp = 1e9, bt = -1e9;
      for (let k = 0; k < 4; k++) { const q = k === 0 ? a : k === 1 ? b : k === 2 ? c : d, z = Z[q], w = f / z, zz = z * z;
        const sx = s.snap(this.cxs + (X[q] + this.bendX * zz) * w), sy = s.snap(this.hz - (Y[q] + this.bendY * zz) * w);
        px[o + k] = sx; py[o + k] = sy; this.pu[o + k] = U[q]; this.pv[o + k] = V[q]; if (sx < lo) lo = sx; if (sx > hi) hi = sx; if (sy < tp) tp = sy; if (sy > bt) bt = sy; }
      if (hi <= 0 || lo >= this.W || bt <= 0 || tp >= this.H) return;
      if (cull && (px[o + 1] - px[o]) * (py[o + 2] - py[o]) - (px[o + 2] - px[o]) * (py[o + 1] - py[o]) <= 0) return;
      this.n++;
      const fg = clamp((avg - CONFIG.FOG_START) / (CONFIG.DRAW - CONFIG.FOG_START), 0, 1) * CONFIG.FOG_MAX, F = this.fog, m = Math.min(1, light) * (1 - fg) * 256 | 0;
      const fr = F[0] * fg | 0, fgn = F[1] * fg | 0, fbl = F[2] * fg | 0;
      this.pm[i] = m; this.prb[i] = (fbl << 16) | fr; this.pgr[i] = fgn << 8; this.ptex[i] = tex || null;
      const md = mode || (tex && tex.alpha ? 1 : 0); this.pmode[i] = md;
      if (md === 2 || md === 3) this.pflat[i] = ((Math.imul(flat & 0xff00ff, m) >>> 8 & 0xff00ff) + this.prb[i]) | ((Math.imul(flat & 0xff00, m) >>> 8 & 0xff00) + this.pgr[i]);
      const bk = key >= OT ? key : clamp(key * 10 | 0, 0, OT - 1); this.next[i] = -1;
      if (this.head[bk] < 0) this.head[bk] = i; else this.next[this.tail[bk]] = i; this.tail[bk] = i;
    }
    flush() { // ordering table, far to near: the PS1's own painter's algorithm
      const M = this.mapper, px = this.px, py = this.py, pu = this.pu, pv = this.pv; this.polys = this.n;
      for (let b = GROUND; b >= 0; b--) for (let i = this.head[b]; i >= 0; i = this.next[i]) { const o = i * 4, t = this.ptex[i], md = this.pmode[i], m = this.pm[i], r = this.prb[i], g = this.pgr[i], c = this.pflat[i];
        M.tri(px[o], py[o], pu[o], pv[o], px[o + 1], py[o + 1], pu[o + 1], pv[o + 1], px[o + 2], py[o + 2], pu[o + 2], pv[o + 2], t, md, m, r, g, c);
        M.tri(px[o], py[o], pu[o], pv[o], px[o + 2], py[o + 2], pu[o + 2], pv[o + 2], px[o + 3], py[o + 3], pu[o + 3], pv[o + 3], t, md, m, r, g, c); }
    }
    // helpers -----------------------------------------------------------
    floor(x0, x1, z0, z1, y, tex, u0, u1, v0, v1, light, key, mode) { this.quad(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0, u0, v1, u1, v0, tex, light, key, false, mode); }
    front(x0, x1, y0, y1, z, tex, u0, u1, v0, v1, light, key) { this.quad(x0, y1, z, x1, y1, z, x1, y0, z, x0, y0, z, u0, v0, u1, v1, tex, light, key === undefined ? z - this.cam.z : key, false); }
    flatFront(x0, x1, y0, y1, z, col, light, key, mode) { this.quad(x0, y1, z, x1, y1, z, x1, y0, z, x0, y0, z, 0, 0, 1, 1, null, light, key === undefined ? z - this.cam.z : key, false, mode || 2, col); }
    // wall running along the road. side -1 = left wall, 1 = right wall
    wall(side, x, z0, z1, y0, y1, tex, u0, u1, v0, v1, light, key) {
      if (key === undefined) key = z1 - this.cam.z;
      if (side < 0) this.quad(x, y1, z0, x, y1, z1, x, y0, z1, x, y0, z0, u0, v0, u1, v1, tex, light, key, true);
      else this.quad(x, y1, z1, x, y1, z0, x, y0, z0, x, y0, z1, u0, v0, u1, v1, tex, light, key, true);
    }
    // camera-facing sprite. ang leans it, pitch tips the top away, squash scales height
    sprite(t, x, y, z, flip, light, ang, pitch, squash, scale, key) {
      const s = scale || 1, h = t.hm * s * (squash || 1), w = t.wm * s, ax = flip ? 1 - t.ax : t.ax, l = -w * ax, r = l + w, ca = Math.cos(ang || 0), sa = Math.sin(ang || 0), pz = (pitch || 0) * h;
      this.quad(x + l * ca + h * sa, y + h * ca - l * sa, z + pz, x + r * ca + h * sa, y + h * ca - r * sa, z + pz, x + r * ca, y - r * sa, z, x + l * ca, y - l * sa, z, flip ? 1 : 0, 0, flip ? 0 : 1, 1, t, light, key === undefined ? z - this.cam.z : key, false);
    }
    box(x, z0, z1, w, y0, y1, tex, light, key) {
      const a = x - w / 2, b = x + w / 2; if (key === undefined) key = (z0 + z1) / 2 - this.cam.z;
      this.quad(a, y1, z1, b, y1, z1, b, y1, z0, a, y1, z0, 0, 0, 1, .3, tex, light * 1.0, key, true);
      this.wall(1, a, z0, z1, y0, y1, tex, 0, 1, 0, 1, light * .72, key); this.wall(-1, b, z0, z1, y0, y1, tex, 0, 1, 0, 1, light * .72, key);
      this.front(a, b, y0, y1, z0, tex, 0, 1, 0, 1, light * .9, key);
    }
    backdrop(z) { // overcast sky, distant skyline
      const W = this.W, H = this.H, fb = this.fb, F = this.fog, S = this.sky, h = clamp(Math.round(this.hz - this.bendY * CONFIG.DRAW * this.fz), 0, H);
      for (let y = 0; y < H; y++) { let t = y < h ? y / h : 1; t *= t; const c = rgb(lerp(S[0], F[0], t) | 0, lerp(S[1], F[1], t) | 0, lerp(S[2], F[2], t) | 0); fb.fill(c, y * W, y * W + W); }
      for (let k = 0; k < 9; k++) { // flat cloud slabs
        const cw = 50 + hash(k, 3) * 90, x0 = ((hash(k, 1) * 500 + this.bendX * 9000 + z * .05 * (1 + k % 3)) % 500 + 500) % 500 - 130 | 0, y0 = h * (.12 + hash(k, 2) * .6) | 0, ch = 3 + hash(k, 4) * 6 | 0;
        for (let y = 0; y < ch; y++) { const cut = Math.abs(y - ch * .4) * 5 | 0; for (let x = Math.max(0, x0 + cut); x < Math.min(W, x0 + cw - cut); x++) { const i = (y0 + y) * W + x; if (i >= 0 && i < fb.length) fb[i] = ((fb[i] & 0xfefefe) >>> 1) + 0x605c58; } } }
      const off = this.bendX * CONFIG.DRAW * this.fz; const far = rgb(F[0] * .86 | 0, F[1] * .87 | 0, F[2] * .9 | 0);
      for (let x = 0; x < W; x++) { const q = Math.floor((x - off + 4000) / 9); let t = 5 + hash(q, 11) * 13; if (hash(q, 12) > .9) t += 14; t = t * H / 240 | 0; for (let y = Math.max(0, h - t); y < h; y++) fb[y * W + x] = far; }
    }
    post() { // 15-bit colour with an ordered dither
      const fb = this.fb, W = this.W, H = this.H, B = Software3DRenderer.BAYER, on = CONFIG.DITHER;
      for (let y = 0, i = 0; y < H; y++) { const r = (y & 3) << 2; for (let x = 0; x < W; x++, i++) { let c = fb[i]; if (on) c = (c & 0xffffff) - (c >>> 5 & 0x070707) + B[r | (x & 3)]; fb[i] = (c & 0xf8f8f8) | (c >>> 5 & 0x070707) | 0xff000000; } }
    }
    present() { this.ctx.putImageData(this.img, 0, 0); }
    // 2D overlay, straight into the framebuffer -------------------------
    rect(x, y, w, h, c) { const W = this.W; x |= 0; y |= 0; const x1 = Math.min(W, x + w | 0), y1 = Math.min(this.H, y + h | 0); x = Math.max(0, x); if (x1 <= x) return; for (let j = Math.max(0, y); j < y1; j++) this.fb.fill(c, j * W + x, j * W + x1); }
    blend(x, y, w, h, c) { const W = this.W, fb = this.fb, q = (c & 0xfefefe) >>> 1; x |= 0; y |= 0; const x1 = Math.min(W, x + w | 0), y1 = Math.min(this.H, y + h | 0); for (let j = Math.max(0, y); j < y1; j++) for (let i = Math.max(0, x); i < x1; i++) { const k = j * W + i; fb[k] = ((fb[k] & 0xfefefe) >>> 1) + q | 0xff000000; } }
    glyph(ch, x, y, k, c, c2, slant) { const g = Font.glyphs[ch]; if (!g) return; for (let r = 0; r < 7; r++) { const col = c2 === undefined ? c : (r < 3 ? c : c2), s = slant ? (6 - r) * k * .3 | 0 : 0; for (let i = 0; i < 5; i++) if (g[i] >> r & 1) this.rect(x + i * k + s, y + r * k, k, k, col); } }
    text(s, x, y, c, k, align, c2, slant) { k = k || 1; if (align === 1) x -= Font.width(s, k) / 2; else if (align === 2) x -= Font.width(s, k); x |= 0; for (let i = 0; i < s.length; i++) this.glyph(s.charCodeAt(i), x + i * 6 * k, y, k, c, c2, slant); }
    shadowText(s, x, y, c, k, align) { this.text(s, x + (k || 1), y + (k || 1), rgb(12, 14, 18), k, align); this.text(s, x, y, c, k, align); }
    num(n, x, y, c, k, digits) { // right-aligned, no string garbage
      k = k || 1; n = Math.max(0, n | 0); let i = 0; do { x -= 6 * k; this.glyph(48 + n % 10, x, y, k, c); n = n / 10 | 0; i++; } while (n > 0 || i < (digits || 1)); return x; }
  }
  Software3DRenderer.BAYER = Int32Array.from([0, 4, 1, 5, 6, 2, 7, 3, 1, 5, 0, 4, 7, 3, 6, 2], v => v * 0x010101);

  /* ---------- 13. OBJECT POOL ------------------------------------------- */
  class ObjectPool {
    constructor(n, make) { this.items = []; for (let i = 0; i < n; i++) { const o = make(); o.active = false; this.items.push(o); } this.at = 0; }
    get() { const n = this.items.length; for (let i = 0; i < n; i++) { this.at = (this.at + 1) % n; const o = this.items[this.at]; if (!o.active) { o.active = true; return o; } } return null; }
    clear() { for (let i = 0; i < this.items.length; i++) this.items[i].active = false; }
    count() { let n = 0; for (let i = 0; i < this.items.length; i++) if (this.items[i].active) n++; return n; }
  }

  /* ---------- 14. ROAD GENERATOR: everything that does not hurt you ------ */
  const WHITE = rgb(235, 235, 228), DARK = rgb(28, 30, 34), STEEL = rgb(150, 156, 162), WOOD = rgb(170, 128, 72), ORANGE = rgb(255, 150, 40), LAMP = rgb(255, 236, 190);
  const ROAD = { E: 3.9, PAVE: 7.0, IN: 4.5, CEIL: 4.5 };
  class RoadGenerator {
    setup(job, mode) { this.job = JOBS[job]; this.end = mode === 'overtime' ? Infinity : RUN.LENGTH; this.leg = mode === 'overtime' ? RUN.LEG : 0; }
    zone(z) {
      const q = this.job.zones; if (z < 0) return q[0][1];
      if (this.leg) return q[Math.floor(z / this.leg) % 3][1];
      const t = z / this.end; for (let i = 0; i < q.length; i++) if (t < q[i][0]) return q[i][1]; return q[q.length - 1][1];
    }
    draw(R, lift) {
      const S = CONFIG.STRIP, cz = R.cam.z, E = ROAD.E, i1 = Math.floor((cz + CONFIG.DRAW) / S);
      let prev = this.zone((Math.floor(cz / S) - 1) * S);
      for (let i = Math.floor((cz + CONFIG.NEAR) / S); i <= i1; i++) {
        const z = i * S, zn = this.zone(z), far = z - cz; if (z >= this.end) break;
        if (zn !== prev && (INDOOR[zn] || zn === 'scaffold')) this.portal(R, z, zn); prev = zn;
        const cuts = far < CONFIG.SPLIT_NEAR * .4 ? 4 : far < CONFIG.SPLIT_NEAR ? 2 : 1;
        for (let c = 0; c < cuts; c++) this.ground(R, i, zn, z + c * S / cuts, z + (c + 1) * S / cuts, c / cuts, (c + 1) / cuts, far);
        if (INDOOR[zn]) this.indoor(R, i, zn, z, S);
        else { if (zn === 'scaffold') this.scaffold(R, i, z, S); if (i % 2 === 0) this.cell(R, i / 2, zn, z, S * 2); }
      }
      if (this.end - cz < CONFIG.DRAW) this.finish(R, lift);
    }
    ground(R, i, zn, z0, z1, v0, v1, far) {
      const L = FEEL.LANE, H = L / 2, E = ROAD.E;
      if (INDOOR[zn]) { const t = zn === 'lobby' ? TEX.marble : TEX.lino; for (let k = -1; k < 2; k++) R.floor((k - .5) * L, (k + .5) * L, z0, z1, 0, k === 0 && zn === 'corridor' ? TEX.linoLine : t, 0, 1, v0, v1, .95, GROUND); R.floor(-ROAD.IN, -E, z0, z1, 0, t, 0, .25, v0, v1, .8, GROUND); R.floor(E, ROAD.IN, z0, z1, 0, t, 0, .25, v0, v1, .8, GROUND); return; }
      if (zn === 'scaffold') { for (let k = -1; k < 2; k++) R.floor((k - .5) * L, (k + .5) * L, z0, z1, 0, TEX.mud, 0, 1, v0, v1, 1, GROUND); R.floor(-ROAD.PAVE, -E, z0, z1, 0, TEX.mud, 0, 1, v0, v1, .8, GROUND); R.floor(E, ROAD.PAVE, z0, z1, 0, TEX.mud, 0, 1, v0, v1, .8, GROUND); return; }
      if (i % 27 === 14) for (let k = -1; k < 2; k++) R.floor((k - .5) * L, (k + .5) * L, z0, z1, 0, TEX.zebra, 0, 1, v0, v1, 1.0, GROUND);
      else { const ln = zn === 'works' ? TEX.tarmac : TEX.roadLine; R.floor(-L, 0, z0, z1, 0, ln, 0, 1, v0, v1, 1, GROUND); R.floor(0, L, z0, z1, 0, TEX.roadLine, 0, 1, v0, v1, 1, GROUND); R.floor(-E, -L, z0, z1, 0, TEX.roadEdge, 1, 0, v0, v1, 1, GROUND); R.floor(L, E, z0, z1, 0, TEX.roadEdge, 0, 1, v0, v1, 1, GROUND); }
      const K = .16, a = E + .28, p = ROAD.PAVE + .3;
      if (far < 46) { R.wall(-1, -E, z0, z1, 0, K, TEX.kerb, v0, v1, 0, .5, .7, LINES); R.wall(1, E, z0, z1, 0, K, TEX.kerb, v0, v1, 0, .5, .7, LINES); R.floor(-a, -E, z0, z1, K, TEX.kerb, 0, 1, v0, v1, 1.0, LINES); R.floor(E, a, z0, z1, K, TEX.kerb, 0, 1, v0, v1, 1.0, LINES); }
      R.floor(-p, -a, z0, z1, K, TEX.paving, 0, 1, v0, v1, 1.0, GROUND); R.floor(a, p, z0, z1, K, TEX.paving, 0, 1, v0, v1, 1.0, GROUND);
    }
    longWall(R, s, x, z, len, y0, y1, tex, v0, v1, light) { // split so the warp and sorting behave
      const n = z - R.cam.z < CONFIG.SPLIT_NEAR * .4 ? 4 : 2, q = len / n; for (let i = 0; i < n; i++) { const a = z + i * q, u = s < 0 ? i / n : 1 - (i + 1) / n; R.wall(s, x, a, a + q, y0, y1, tex, u, u + 1 / n, v0, v1, light); }
    }
    end2(R, s, x, z, y0, y1, tex, v, light) { const a = s < 0 ? x - 8 : x, b = s < 0 ? x : x + 8; R.front(a, b, y0, y1, z, tex, 0, 1, 0, v, light, z - R.cam.z + .7); }
    cell(R, c, zn, z, S) {
      const cz = R.cam.z, d = z - cz, P = ROAD.PAVE + .2;
      for (let s = -1; s < 2; s += 2) {
        const h = hash(c, s + 20), h2 = hash(c, s + 40), lit = s < 0 ? .92 : 1;
        if (zn === 'terrace') {
          const t = h < .4 ? TEX.houseA : h < .7 ? TEX.houseB : TEX.houseC, gap = hash(c, s + 60) > .88;
          if (gap) { R.sprite(TEX.tree, s * 8.4, 0, z + 4, false, .95); this.longWall(R, s, s * P, z, S, 0, 1.3, TEX.brick, 0, .4, .85); }
          else { this.longWall(R, s, s * P, z, S, 0, 6.4, t, 0, 1, lit); this.end2(R, s, s * P, z, 0, 6.4, TEX.brick, 2, .62);
            const a = s * P, b = s * (P + 3.4); if (s < 0) R.quad(b, 8.6, z, b, 8.6, z + S, a, 6.4, z + S, a, 6.4, z, 0, 0, 2, 1, TEX.slate, .95, d + S, false); else R.quad(b, 8.6, z + S, b, 8.6, z, a, 6.4, z, a, 6.4, z + S, 0, 0, 2, 1, TEX.slate, 1, d + S, false);
            if (h2 > .5) R.front(s * (P + 2.6) - .5, s * (P + 2.6) + .5, 7.5, 9.6, z + 1, TEX.brick, 0, .5, 0, .8, .75, d + S + .2); }
        } else if (zn === 'high') {
          const t = TEX['shop' + (h * 4 | 0)], hh = 6.6 + (h2 * 3 | 0) * 1.1; this.longWall(R, s, s * P, z, S, 0, hh, t, 0, 1, lit); this.end2(R, s, s * P, z, 0, hh, TEX.brick, 2, .6);
          if (h2 > .45) { const y = hh * .43; if (s < 0) R.quad(s * P, y + .7, z + .6, s * P, y + .7, z + S - .6, s * (P - 1.1), y, z + S - .6, s * (P - 1.1), y, z + .6, 0, 0, 4, 1, null, 1, d + S - .1, false, 2, h > .5 ? rgb(200, 60, 50) : rgb(60, 110, 80)); else R.quad(s * P, y + .7, z + S - .6, s * P, y + .7, z + .6, s * (P - 1.1), y, z + .6, s * (P - 1.1), y, z + S - .6, 0, 0, 4, 1, null, 1, d + S - .1, false, 2, h > .5 ? rgb(60, 90, 150) : rgb(200, 150, 50)); }
        } else if (zn === 'hospital') {
          const t = h < .3 ? TEX.wardA : h < .82 ? TEX.wardB : TEX.wardC; this.longWall(R, s, s * (P + 1), z, S, 0, 9.5, t, 0, 1, lit); this.end2(R, s, s * (P + 1), z, 0, 9.5, TEX.wardB, 1, .7); this.longWall(R, s, s * (P - .1), z, S, 0, .75, TEX.leaves, .25, .7, .8);
        } else if (zn === 'city') {
          const hh = 11 + h * 15, t = h2 < .34 ? TEX.glassA : h2 < .67 ? TEX.glassB : TEX.glassC; this.longWall(R, s, s * P, z, S, 0, hh, t, 0, hh / 9, lit); this.end2(R, s, s * P, z, 0, hh, t, hh / 9, .68);
        } else if (zn === 'works' || zn === 'scaffold') {
          if (zn === 'works') { if (h < .62) this.longWall(R, s, s * (P - .6), z, S, 0, 2.6, TEX.hoarding, 0, 1, 1); else this.longWall(R, s, s * (P - .6), z, S, 0, 2.6, TEX.fence, 0, 1, 1); }
          const hh = 7 + h2 * 9, x = s * (P + 2.5); if (hash(c, s + 70) > .25) { this.longWall(R, s, x, z, S, 0, hh, h > .5 ? TEX.frame : TEX.scaffTex, 0, hh / 6, .9); this.end2(R, s, x, z, 0, hh, TEX.frame, hh / 6, .6); }
          if (c % 9 === 4 && s > 0) { R.flatFront(13.4, 14.1, 0, 27, z + 4, rgb(225, 165, 30), 1, d + S + .5); R.flatFront(3, 20, 25, 25.9, z + 4, rgb(225, 165, 30), 1, d + S + .5); R.flatFront(4.4, 4.55, 15, 25, z + 4, DARK, 1, d + S + .5); }
        }
        if (zn !== 'scaffold') this.furniture(R, c, s, zn, z, d);
      }
    }
    furniture(R, c, s, zn, z, d) {
      const x = s * 4.75, h = hash(c, s + 80), k = d + 2;
      if ((c + (s > 0 ? 1 : 0)) % 3 === 0) { R.flatFront(x - .06, x + .06, 0, 5.6, z + 2, DARK, 1, k); R.flatFront(Math.min(x, x - s * 1.5), Math.max(x, x - s * 1.5), 5.5, 5.64, z + 2, DARK, 1, k); R.flatFront(x - s * 1.5 - .3, x - s * 1.5 + .3, 5.36, 5.52, z + 2, LAMP, 1.05, k); }
      else if (h < .06) { R.front(x - .5, x + .5, .16, 2.7, z + 3, TEX.phoneTex, 0, 1, 0, 1, 1, d + 3); if (s < 0) R.wall(-1, x + .5, z + 3, z + 4, .16, 2.7, TEX.phoneTex, 0, 1, 0, 1, .7, d + 3.1); else R.wall(1, x - .5, z + 3, z + 4, .16, 2.7, TEX.phoneTex, 0, 1, 0, 1, .7, d + 3.1); }
      else if (h < .15) R.sprite(TEX.postbox, x, .16, z + 3, false, 1);
      else if (h < .27) R.sprite(TEX.busStop, x, .16, z + 3, false, 1);
      else if (h < .39) { R.sprite(TEX.bin, s * 6.3, .16, z + 2, false, .9); R.sprite(TEX.bin, s * 6.3, .16, z + 3.2, false, .9); }
      else if (h < .55 && zn !== 'works') R.sprite(TEX.tree, s * 5.3, .1, z + 4, s > 0, 1);
      else if (h < .86) { const n = h * 100 | 0, t = n % 4 === 0 ? TEX.pedLace : n % 4 === 1 ? TEX.pedNurse : n % 4 === 2 ? TEX.pedSuit : TEX.pedSite; R.sprite(t, s * 5.7, .16, z + 4, s < 0, .95); }
      const b = c * 2 % 27; if (b === 14 || b === 13) R.sprite(TEX.belisha, s * 4.35, .16, z + (b === 14 ? 0 : 3.6), false, 1);
    }
    indoor(R, i, zn, z, S) {
      const X = ROAD.IN, C = ROAD.CEIL, w = zn === 'lobby' ? TEX.wallLobby : null;
      R.wall(-1, -X, z, z + S, 0, C, w || (hash(i, 1) > .72 ? TEX.wallDoor : TEX.wallWard), 0, 1, 0, 1, .86); R.wall(1, X, z, z + S, 0, C, w || (hash(i, 2) > .72 ? TEX.wallDoor : TEX.wallWard), 0, 1, 0, 1, .98);
      R.quad(-X, C, z, X, C, z, X, C, z + S, -X, C, z + S, 0, 0, 3, 1, TEX.ceiling, i % 2 ? .82 : 1, z + S - R.cam.z, false);
    }
    scaffold(R, i, z, S) {
      const k = z - R.cam.z; for (let s = -1; s < 2; s += 2) { R.wall(s, s * 5.2, z, z + S, 0, 2.5, TEX.hoarding, 0, 1, 0, 1, 1); R.flatFront(s * 4.35 - .07, s * 4.35 + .07, 0, 5, z, STEEL, .95, k); }
      R.flatFront(-4.5, 4.5, 4.55, 4.68, z, STEEL, .9, k); if (i % 3) R.quad(-4.4, 4.8, z, 4.4, 4.8, z, 4.4, 4.8, z + S, -4.4, 4.8, z + S, 0, 0, 4, 1, TEX.crateTex, .62, k + S, false);
    }
    portal(R, z, zn) { // building or site entrance
      const k = z - R.cam.z + .1; if (k < 0) return;
      if (zn === 'scaffold') { R.front(-5.4, -4.3, 0, 6, z, TEX.hazard, 0, .4, 0, 2, 1, k); R.front(4.3, 5.4, 0, 6, z, TEX.hazard, 0, .4, 0, 2, 1, k); R.front(-5.4, 5.4, 4.9, 6.2, z, TEX.hazard, 0, 3, 0, .4, 1, k); return; }
      const t = zn === 'lobby' ? TEX.glassC : TEX.wardB, X = ROAD.IN, C = ROAD.CEIL; R.front(-14, -X, 0, C, z, t, 0, 1, .5, 1, 1, k); R.front(X, 14, 0, C, z, t, 0, 1, .5, 1, 1, k);
      R.front(-14, -X, C, 13, z, t, 0, 1, 0, 1, 1, k); R.front(X, 14, C, 13, z, t, 0, 1, 0, 1, 1, k); R.front(-X, X, C, 13, z, zn === 'lobby' ? t : TEX.wardA, 0, 1, 0, 1, 1, k);
    }
    door(R, x, z, w, h, open, tex, k) { // two sliding panels over a dark opening
      const a = x - w / 2, b = x + w / 2, p = w / 2 * (1 - open), u = .5 * (1 - open);
      R.flatFront(a, b, 0, h, z, rgb(20, 22, 26), 1, k); if (p > .02) { R.front(a, a + p, 0, h, z, tex, .5 - u, .5, 0, 1, 1, k); R.front(b - p, b, 0, h, z, tex, .5, .5 + u, 0, 1, 1, k); }
    }
    finish(R, lift) {
      const z = this.end, k = z - R.cam.z, L = FEEL.LANE, X = ROAD.IN, C = ROAD.CEIL; if (k < CONFIG.NEAR) return;
      if (this.job.finish === 'lift') { const t = this.job.zones[2][1] === 'lobby' ? TEX.wallLobby : TEX.tiles; R.front(-X, X, 0, C, z, t, 0, 2, 0, 1, .9, k); for (let n = -1; n < 2; n++) { R.front(n * L - 1.25, n * L + 1.25, 0, 3.5, z, TEX.lift, 0, 1, 0, 1, 1, k); this.door(R, n * L, z, 1.68, 3, lift, TEX.liftDoor, k); R.front(n * L - .3, n * L + .3, 3.55, 4.15, z, TEX.signalGo, 0, 1, 0, 1, 1.1, k); } }
      else { R.front(-X - 2, X + 2, 0, 5, z, TEX.hoarding, 0, 3, 0, 1, 1, k); for (let n = -1; n < 2; n++) { R.front(n * L - 1.2, n * L + 1.2, 0, 3.3, z, TEX.turnstile, 0, 1, 0, 1, 1, k); if (lift > .1) R.flatFront(n * L + .04, n * L + .04 + .9 * lift, 0, 2.8, z, rgb(20, 22, 26), 1, k); R.front(n * L - .3, n * L + .3, 3.5, 4.1, z, TEX.signalGo, 0, 1, 0, 1, 1.1, k); } }
    }
  }

  /* ---------- 15. SPAWN MANAGER: seeded, always passable ----------------- */
  class SpawnManager {
    constructor() { this.pool = new ObjectPool(CONFIG.MAX_ENTITIES, () => ({ kind: null, lane: 0, z: 0, row: 0, k: 0, len: 0, y: 0, safe: 0, back: false, done: false, hit: 0, side: 0, seed: 0, zone: '', bell: false })); }
    reset(seed, road, overtime) { this.rnd = DailySeed.mulberry32(seed); this.road = road; this.pool.clear(); this.z = 42; this.safe = 0; this.fixed = [0, 0, 0]; this.coffee = 190; this.pass = 420; this.gate = 120; this.n = 0; this.overtime = overtime; }
    put(kind, lane, z, y) { const e = this.pool.get(); if (!e) return null; const K = KIND[kind]; e.kind = kind; e.lane = lane; e.row = e.z = z; e.k = K.k || 0; e.len = K.len || 0; e.y = y || 0; e.safe = this.safe; e.back = e.done = e.bell = false; e.hit = 0; e.side = 0; e.seed = this.n++; e.zone = this.road.zone(z); return e; }
    pick(a) { return a[this.rnd() * a.length | 0]; }
    update(pz) {
      while (this.z < pz + CONFIG.DRAW + 12 && this.z < this.road.end - 26) this.row();
      const it = this.pool.items; for (let i = 0; i < it.length; i++) { const e = it[i]; if (!e.active) continue;
        // Moving traffic is tied to YOUR distance, so it always meets you at its row whatever your speed: fair, and identical for everyone on a seed.
        if (e.k) e.z = e.row + (e.row - pz) * e.k; if (e.z + e.len < pz - 8) e.active = false; }
    }
    row() {
      const r = this.rnd, z = this.z, zn = this.road.zone(z), env = ENV[zn], hard = clamp(z / 1300, 0, 1), old = this.safe;
      let extra = 0; const step = r(); let safe = clamp(old + (step < .36 ? -1 : step < .72 ? 1 : 0), -1, 1); this.safe = safe;
      const border = this.road.zone(z - 6) !== zn || this.road.zone(z + 12) !== zn;
      if (env.gate && z > this.gate && !border) { const e = this.put('gate', safe, z); if (e) e.tex = env.gate; this.gate = z + 130; extra = 4; this.trail(safe, z - 9, 4, 0); }
      else if (!border) {
        const roll = r(); let arc = 0;
        if (roll < .2 + hard * .1) { this.put(this.pick(env.low), safe, z); this.fixed[safe + 1] = z; arc = 1; }
        else if (roll < .36 + hard * .16) { this.put(this.pick(env.high), safe, z); this.fixed[safe + 1] = z; }
        else if (roll < .5 + hard * .14) { this.put(this.pick(env.flat), safe, z); arc = 1; }
        for (let l = -1; l < 2; l++) { if (l === safe) continue; const q = r(), p = r(); if (q > .6 + hard * .3) continue;
          if (l === 1 && env.traffic) { if (p < .72) { const e = this.put(p < .34 ? 'taxi' : p < .56 ? 'van' : 'bus', 1, z); if (e) { e.k = .8; e.back = true; } } else this.put(this.pick(env.flat), 1, z); continue; }
          if (p < .58) { let kd = this.pick(env.solid); if (kd === 'cyclist' && z - this.fixed[l + 1] < 34) kd = env.solid[0]; this.put(kd, l, z); const len = KIND[kd].len; extra = Math.max(extra, len); if (kd !== 'cyclist') this.fixed[l + 1] = z + len; }
          else if (p < .84) { this.put(this.pick(env.low), l, z); this.fixed[l + 1] = z; } else { this.put(this.pick(env.high), l, z); this.fixed[l + 1] = z; } }
        const t = r(); if (t < .5) this.trail(safe, z - 4.4, 5, arc);
      }
      const gap = lerp(19, 14.6, hard) + r() * 5, mid = z + extra * .6 + gap * .55, m = r();
      if (z > this.coffee) { this.put('coffee', safe, mid, .4); this.coffee = z + 230 + r() * 90; }
      else if (z > this.pass) { this.put('pass', safe, mid, .5); this.pass = z + 380 + r() * 120; }
      else if (m < .26) this.put('cv', safe, mid, .5);
      this.z = z + gap + extra * .75;
    }
    trail(l, z, n, arc) { for (let i = 0; i < n; i++) { const t = i / (n - 1); this.put('coin', l, z + i * 2.2, .55 + (arc ? 1.5 * 4 * t * (1 - t) : 0)); } }
    draw(R, pz, time) {
      const it = this.pool.items, L = FEEL.LANE; for (let i = 0; i < it.length; i++) { const e = it[i]; if (!e.active) continue;
        const d = e.z - R.cam.z; if (d > CONFIG.DRAW || d + e.len < CONFIG.NEAR) continue;
        const K = KIND[e.kind], x = e.lane * L, z = e.z; if (z < pz - 1.3 && (K.cls === 'high' || K.cls === 'low' || K.cls === 'gate')) continue; // never block the view from behind
        if (e.hit && K.knock) { const t = e.hit; if (t > .9) continue; R.sprite(TEX[K.tex || e.kind], x + e.side * t * 5, Math.max(0, 5 * t - 9 * t * t) + .2, z + t * 10, false, 1, t * 7 * (e.side || 1)); continue; }
        switch (K.cls) {
          case 'solid':
            if (e.kind === 'cyclist') { this.shade(R, x, z, .5); R.sprite(TEX.cyclist, x, Math.abs(Math.sin(time * 9)) * .04, z, false, 1, Math.sin(time * 4.5 + e.seed) * .07); break; }
            { const a = x - K.w * .56, b = x + K.w * .56, z0 = z - .2, z1 = z + K.len + .3; R.quad(a, .02, z1, b, .02, z1, b, .02, z0, a, .02, z0, 0, 0, 1, 1, null, 1, DECAL, false, 3, 0x181410); }
            if (K.box) R.box(x, z, z + K.len, K.w, 0, K.h, TEX[K.box], 1); else this.vehicle(R, e, K, x, z); break;
          case 'low': this.shade(R, x, z + .1, 1); R.sprite(TEX[K.tex], x, 0, z, false, 1); break;
          case 'flat': R.floor(x - 1.15, x + 1.15, z - K.d / 2 + .4, z + K.d / 2 + .4, .02, TEX[K.tex], 0, 1, 0, 1, e.kind === 'puddle' ? 1.1 : 1, DECAL); break;
          case 'high': this.high(R, e, x, z); break;
          case 'gate': this.drawGate(R, e, z, pz); break;
          case 'pick': { const t = TEX[e.kind], spin = Math.cos(time * 4 + e.row); if (e.kind === 'coin') { const w = t.wm / 2 * Math.max(.14, Math.abs(spin)); R.front(x - w, x + w, e.y, e.y + t.hm, z, t, 0, 1, 0, 1, 1.0); } else { this.shade(R, x, z, .4); R.sprite(t, x, e.y + Math.sin(time * 4 + e.row) * .12, z, false, 1, spin * .16, 0, 1, 1.25); } }
        }
      }
    }
    shade(R, x, z, w) { if (z - R.cam.z < 45) R.floor(x - w, x + w, z - .35, z + .45, .02, TEX.shade, 0, 1, 0, 1, 1, DECAL, 4); }
    vehicle(R, e, K, x, z) {
      const n = e.kind, t = e.back ? TEX[n + 'Front'] : TEX[n + 'Rear'], s = TEX[n + 'Side'], w = K.w / 2, b = w * .9, h = K.h, z1 = z + K.len, k = z + K.len / 2 - R.cam.z, roof = n === 'bus' ? rgb(190, 40, 34) : n === 'van' ? rgb(225, 225, 220) : rgb(52, 53, 58);
      const f = e.back, y0 = h * .1, ra = n === 'bus' ? 0 : f ? K.len * .3 : K.len * .05, rb = n === 'bus' ? K.len : f ? K.len * .95 : K.len * (n === 'taxi' ? .68 : .8);
      const top = h * (n === 'taxi' ? .95 : .98);
      R.quad(-b + x, top, z + rb, x + b, top, z + rb, x + b, top, z + ra, x - b, top, z + ra, 0, 0, 1, 1, null, 1, k, true, 2, roof);
      if (n !== 'bus') { const c = h * .55, q0 = f ? z + .1 : z + rb, q1 = f ? z + ra : z1; R.quad(x - b, f ? top : c, q1, x + b, f ? top : c, q1, x + b, f ? c : top, q0, x - b, f ? c : top, q0, 0, 0, 1, 1, null, .85, k, true, 2, f ? rgb(74, 88, 100) : roof); }
      // side art is drawn rear-to-front, so flip it per side and direction
      const a = f ? 1 : 0; R.wall(-1, x + b, z, z1, 0, h, s, a, 1 - a, 0, 1, .8, k); R.wall(1, x - b, z, z1, 0, h, s, 1 - a, a, 0, 1, .8, k);
      R.front(x - w, x + w, 0, h, z, t, 0, 1, 0, 1, 1, k);
    }
    high(R, e, x, z) {
      const w = FEEL.LANE / 2, k = z - R.cam.z;
      if (e.kind === 'branch') { R.flatFront(x - w, x - w + .22, 0, 2.6, z, rgb(74, 58, 42), 1, k); R.flatFront(x - w, x + w * .6, 1.75, 1.95, z, rgb(74, 58, 42), 1, k); R.front(x - w - .1, x + w + .1, 1.25, 2.9, z, TEX.leaves, 0, 1, 0, 1, 1, k); }
      else if (e.kind === 'hang') { R.flatFront(x - .9, x - .84, 2, ROAD.CEIL, z, STEEL, 1, k); R.flatFront(x + .84, x + .9, 2, ROAD.CEIL, z, STEEL, 1, k); R.front(x - w * .96, x + w * .96, 1.3, 2.3, z, TEX.hangTex, 0, 1, 0, 1, 1, k); R.front(x - w * .96, x + w * .96, 1.12, 1.3, z, TEX.beamTex, 0, 1, 0, 1, 1, k); }
      else { R.flatFront(x - w + .02, x - w + .14, 0, 2.9, z, STEEL, 1, k); R.flatFront(x + w - .14, x + w - .02, 0, 2.9, z, STEEL, 1, k); R.front(x - w, x + w, 1.25, 1.85, z, TEX.beamTex, 0, 1, 0, 1, 1, k); R.flatFront(x - w, x + w, 2.5, 2.66, z, WOOD, 1, k); }
    }
    drawGate(R, e, z, pz) {
      const L = FEEL.LANE, k = z - R.cam.z, X = ROAD.IN, close = clamp(1 - (z - pz) / 42, 0, 1), t = TEX[e.tex];
      for (let n = -1; n < 2; n++) { const x = n * L, a = x - L / 2, b = x + L / 2;
        if (n !== e.lane) R.front(a, b, 0, 3.1, z, t, 0, 1, 0, 1, .95, k);
        else if (e.tex === 'hazard') R.front(a, b, 2.1 + (1 - close) * .9, 3.1, z, t, 0, 1, .3 * close, 1, 1, k);
        else { const p = .1 + close * .42; R.front(a, a + p, 0, 3.1, z, TEX.liftDoor, .5 - p / L, .5, 0, 1, 1, k); R.front(b - p, b, 0, 3.1, z, TEX.liftDoor, .5, .5 + p / L, 0, 1, 1, k); }
        R.front(x - .4, x + .4, 3.3, 4.1, z, n === e.lane ? TEX.signalGo : TEX.signalStop, 0, 1, 0, 1, 1.1, k - .3); R.flatFront(a - .08, a + .08, 0, 3.1, z, STEEL, .9, k); }
      R.flatFront(-X, X, 3.1, e.tex === 'hazard' ? 4.3 : ROAD.CEIL, z, rgb(70, 76, 84), .9, k); R.flatFront(-X, -L * 1.5, 0, 3.1, z, rgb(70, 76, 84), .8, k); R.flatFront(L * 1.5, X, 0, 3.1, z, rgb(70, 76, 84), .8, k);
    }
  }

  /* ---------- 16. PLAYER CONTROLLER -------------------------------------- */
  class PlayerController {
    constructor() { this.reset(); }
    reset() { this.lane = 0; this.prev = 0; this.x = 0; this.from = 0; this.lt = 1; this.y = 0; this.jt = -1; this.st = 0; this.buf = null; this.bt = 0; this.speed = FEEL.SPEED_MIN; this.boost = 0; this.inv = 0; this.stum = 0; this.phase = 0; this.moved = 9; this.land = 0; this.fall = 0; }
    press(a) { // returns the sound to play
      if (a === 'left' || a === 'right') { const n = clamp(this.lane + (a === 'left' ? -1 : 1), -1, 1); if (n !== this.lane) { this.go(n); return 'lane'; } return null; }
      if (a === 'up') { if (this.jt < 0) { this.jt = 0; this.st = 0; return 'jump'; } this.buf = 'up'; this.bt = FEEL.BUFFER; return null; }
      if (a === 'down') { if (this.jt < 0) { this.st = FEEL.SLIDE_TIME; return 'slide'; } this.buf = 'down'; this.bt = 1; this.fast = true; return null; }
      return null;
    }
    go(n) { this.prev = this.lane; this.lane = n; this.from = this.x; this.lt = 0; this.moved = 0; this.dir = Math.sign(n * FEEL.LANE - this.x) || 1; }
    update(dt, dist) {
      const F = FEEL; this.lt = Math.min(1, this.lt + dt / F.LANE_TIME); this.x = lerp(this.from, this.lane * F.LANE, ease(this.lt)); this.moved += dt; let snd = null;
      if (this.jt >= 0) { this.jt += dt / F.JUMP_TIME * (this.fast ? F.FAST_FALL : 1); if (this.jt >= 1) { this.jt = -1; this.y = 0; this.fast = false; this.land = .1; } else this.y = 4 * F.JUMP_H * this.jt * (1 - this.jt); }
      if (this.st > 0) this.st -= dt; if (this.land > 0) this.land -= dt;
      if (this.buf) { this.bt -= dt; if (this.jt < 0) { const b = this.buf; this.buf = null; if (this.bt > 0) snd = this.press(b); } else if (this.bt <= 0) this.buf = null; }
      const want = lerp(F.SPEED_MIN, F.SPEED_MAX, clamp(dist / F.RAMP, 0, 1)) * (this.boost > 0 ? F.BOOST : 1); this.speed += clamp(want - this.speed, -30 * dt, want / F.RECOVER * dt);
      if (this.boost > 0) this.boost -= dt; if (this.inv > 0) this.inv -= dt; if (this.stum > 0) this.stum -= dt; this.phase += dt * this.speed * .55; return snd;
    }
    get sliding() { return this.st > 0; }
    draw(R, z, id, time, win) {
      if (this.inv > 0 && !this.fall && (time * 14 | 0) % 2) return;
      const racer = id === 'racer', T = n => TEX[id + '_' + n], x = this.x, y = this.y; let t, flip = false, ang = 0, pitch = 0, sq = 1, bob = 0, run = false;
      const sw = Math.max(.25, .62 - y * .12); R.floor(x - sw, x + sw, z - .3, z + .35, .03, TEX.shade, 0, 1, 0, 1, 1, DECAL, 4);
      if (this.fall) { t = T(racer ? 'slide' : 'stumble'); ang = racer ? 0 : clamp(this.fall * 3, 0, 1.35); }
      else if (win) { t = racer ? T('win') : T('jump'); bob = Math.abs(Math.sin(time * 7)) * .35; }
      else if (this.jt >= 0) { t = T('jump'); ang = (this.lt < 1 ? this.dir * .12 : 0); pitch = .1; }
      else if (this.st > 0) { t = T('slide'); pitch = racer ? 0 : -.25; sq = racer ? 1 : .9; }
      else if (this.stum > 0) { t = racer ? T('land') : T('stumble'); ang = Math.sin(this.stum * 24) * .16; }
      else if (this.land > 0 && racer) t = T('land');
      else if (this.lt < 1) { t = racer ? T(this.dir < 0 ? 'left' : 'right') : T('side'); flip = !racer && this.dir < 0; ang = this.dir * .13 * (1 - this.lt); }
      else { const p = this.phase | 0; run = true; bob = Math.abs(Math.sin(this.phase * Math.PI)) * .07; if (racer) t = T('run' + (p & 3)); else { t = T('run'); flip = (p & 1) === 1; } sq = this.land > 0 ? .9 : 1; }
      const c = RUNNERS[id].carry; if (run && flip && c && !t.fallback) this.mirrorLegs(R, t, x, y + bob, z, c, sq); else R.sprite(t, x, y + bob, z, flip, 1.02, ang, pitch, sq);
    }
    mirrorLegs(R, t, x, y, z, c, sq) { // keeps the briefcase in the same hand on alternate steps
      const w = t.wm, h = t.hm * sq, a = t.ax, k = z - R.cam.z, v = .53, u0 = 2 * a - c, L = u => x + (u - a) * w, y1 = y + h * (1 - v);
      R.front(L(0), L(1), y1, y + h, z, t, 0, 1, 0, v, 1.02, k); R.front(L(u0), L(c), y, y1, z, t, c, u0, v, 1, 1.02, k); R.front(L(c), L(1), y, y1, z, t, c, 1, v, 1, 1.02, k);
    }
  }

  /* ---------- 17. AUDIO: chip voices made with WebAudio ------------------- */
  class AudioManager {
    constructor() { this.on = store.get('sound', '1') === '1'; this.ctx = null; this.step = 0; this.next = 0; this.playing = false; this.job = 0; this.fast = 1; }
    unlock() { // browsers need a tap or key first
      if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { this.ctx = new C(); } catch (e) { return; }
        this.out = this.ctx.createGain(); this.out.gain.value = this.on ? .5 : 0; const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000; this.out.connect(lp); lp.connect(this.ctx.destination);
        this.mus = this.ctx.createGain(); this.mus.gain.value = .5; this.mus.connect(this.out); const n = this.ctx.sampleRate * .5 | 0; this.noise = this.ctx.createBuffer(1, n, this.ctx.sampleRate); const d = this.noise.getChannelData(0); let h = 0; for (let i = 0; i < n; i++) { if (i % 3 === 0) h = Math.random() * 2 - 1; d[i] = h; } }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    }
    toggle() { this.on = !this.on; store.set('sound', this.on ? '1' : '0'); this.unlock(); if (this.out) this.out.gain.value = this.on ? .5 : 0; }
    sleep() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); }
    tone(type, f0, f1, dur, vol, at, dest) { const c = this.ctx; if (!c) return; const t = at || c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(dest || this.out); o.start(t); o.stop(t + dur + .02); }
    hiss(f, dur, vol, at, dest) { const c = this.ctx; if (!c) return; const t = at || c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = .8; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(b); b.connect(g); g.connect(dest || this.out); s.start(t); s.stop(t + Math.min(dur, .48)); }
    sfx(n) {
      if (!this.ctx || !this.on) return; const t = this.ctx.currentTime;
      switch (n) {
        case 'lane': this.hiss(1800, .07, .25); break;
        case 'jump': this.tone('square', 220, 620, .16, .16); break;
        case 'slide': this.hiss(900, .3, .4); break;
        case 'coin': this.tone('square', 988, 988, .06, .12); this.tone('square', 1319, 1319, .14, .12, t + .06); break;
        case 'cv': for (let i = 0; i < 3; i++) this.tone('square', 660 * (1 + i * .25), 660 * (1 + i * .25), .09, .14, t + i * .06); break;
        case 'coffee': this.tone('sawtooth', 180, 900, .35, .16); this.hiss(3000, .3, .2, t + .1); break;
        case 'pass': for (let i = 0; i < 4; i++) this.tone('triangle', [523, 659, 784, 1047][i], [523, 659, 784, 1047][i], .14, .3, t + i * .08); break;
        case 'hit': this.hiss(400, .35, .9); this.tone('square', 160, 45, .3, .3); break;
        case 'slip': this.tone('sine', 900, 250, .3, .25); this.hiss(2400, .2, .35); break;
        case 'near': this.hiss(1200, .25, .4); this.tone('triangle', 1400, 1900, .1, .15); break;
        case 'bell': this.tone('sine', 2400, 2380, .25, .14); this.tone('sine', 2400, 2380, .3, .14, t + .13); break;
        case 'horn': this.tone('square', 330, 325, .32, .09); this.tone('square', 415, 410, .32, .09); break;
        case 'tick': this.tone('square', 1500, 1500, .03, .1); break;
        case 'count': this.tone('square', 440, 440, .12, .2); break;
        case 'go': this.tone('square', 880, 880, .4, .2); break;
        case 'select': this.tone('square', 520, 780, .07, .14); break;
        case 'win': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { this.tone('square', f, f, .2, .16, t + i * .11); this.tone('triangle', f / 2, f / 2, .2, .3, t + i * .11); }); break;
        case 'lose': [392, 370, 349, 330].forEach((f, i) => this.tone('square', f, i === 3 ? f * .7 : f, i === 3 ? .7 : .22, .16, t + i * .24)); break;
      }
    }
    music(on, job) { this.playing = on; if (job !== undefined) this.job = job; if (on && this.ctx) { this.next = this.ctx.currentTime + .05; this.step = 0; } }
    tick() { // looks a little ahead and queues sixteenth notes
      const c = this.ctx; if (!c || !this.playing || !this.on || c.state !== 'running') return; if (this.next < c.currentTime - .3) this.next = c.currentTime + .05;
      while (this.next < c.currentTime + .12) {
        const s = this.step++, b = s & 15, bar = s >> 4 & 7, t = this.next, root = [[45, 45, 41, 43, 45, 48, 41, 40], [40, 40, 43, 45, 40, 38, 36, 38], [43, 43, 46, 41, 43, 48, 46, 41]][this.job][bar], hz = n => 440 * Math.pow(2, (n - 69) / 12), M = this.mus;
        if (b === 0 || b === 10 || b === 7 && bar & 1) this.tone('sine', 150, 42, .13, .8, t, M); if (b === 4 || b === 12) this.hiss(1900, .13, .6, t, M); if (b % 2 === 0) this.hiss(7500, .03, .3, t, M);
        if ([1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0][b]) this.tone('triangle', hz(root), hz(root), .13, .6, t, M);
        const a = [0, 7, 12, 15, 19, 15, 12, 7][(b + bar * 3) & 7]; if (b % 2 === 0 || bar > 5) this.tone('square', hz(root + 24 + a), hz(root + 24 + a), .08, .07, t, M);
        if (bar > 1) { const m = [12, -1, -1, 15, -1, -1, 19, -1, 17, -1, 15, -1, 12, -1, 10, -1][b]; if (m >= 0) this.tone('square', hz(root + 24 + m), hz(root + 24 + m), .17, .12, t, M); }
        this.next += 60 / (this.fast > 1 ? 168 : 146) / 4;
      }
    }
  }

  /* ---------- 18. UI: drawn into the framebuffer ------------------------- */
  const C = { white: rgb(245, 245, 240), ink: rgb(14, 17, 22), amber: rgb(255, 176, 46), dim: rgb(120, 84, 26), red: rgb(232, 52, 44), green: rgb(70, 210, 110), grey: rgb(150, 160, 170), panel: rgb(16, 20, 26), heart: rgb(238, 60, 60), gone: rgb(70, 74, 82) };
  class UIController {
    constructor(R) { this.R = R; this.hits = []; this.focus = 'start'; this.pops = new ObjectPool(6, () => ({ s: '', t: 0, c: 0 })); this.toast = ''; this.tt = 0; }
    frame() { this.hits.length = 0; }
    pop(s, c) { const o = this.pops.get(); if (o) { o.s = s; o.t = 0; o.c = c; } }
    say(s) { if (live) live.textContent = s; }
    // UK road sign: coloured plate, rounded white border
    sign(x, y, w, h, bg, ink, hot) { const R = this.R; R.rect(x + 2, y + 3, w, h, C.ink); R.rect(x + 1, y, w - 2, h, bg); R.rect(x, y + 1, w, h - 2, bg); const i = hot ? 2 : 1; R.rect(x + 3, y + 2, w - 6, i, ink); R.rect(x + 3, y + h - 2 - i, w - 6, i, ink); R.rect(x + 2, y + 3, i, h - 6, ink); R.rect(x + w - 2 - i, y + 3, i, h - 6, ink); }
    btn(id, x, y, w, h, label, bg, ink, k) { this.sign(x, y, w, h, bg, ink, this.focus === id); this.R.text(label, x + w / 2, y + (h - 7 * (k || 1)) / 2, ink, k || 1, 1); this.hits.push({ id, x, y, w, h }); }
    option(id, x, y, w, label, value) { const R = this.R, hot = this.focus === id, h = 19; R.blend(x, y, w, h, C.ink); R.blend(x, y, w, h, C.ink); if (hot) { R.rect(x, y, w, 1, C.amber); R.rect(x, y + h - 1, w, 1, C.amber); } R.text(label, x + 5, y + 6, C.grey); R.text('<', x + w - 104, y + 6, hot ? C.amber : C.white); R.text('>', x + w - 9, y + 6, hot ? C.amber : C.white); R.text(value, x + w - 52, y + 6, C.white, 1, 1); this.hits.push({ id, x, y, w, h, opt: true }); }
    logo(x, y, k) { const R = this.R, top = rgb(255, 255, 255), low = rgb(150, 190, 225);
      for (const [s, dx, dy, kk] of [['RUSH', 0, 0, k], ['HOUR', Font.width('RUSH ', k), 0, k], ['INTERVIEW', 1, 7 * k + 4, Math.max(2, k - 1)]]) { R.text(s, x + dx + 2, y + dy + 2, C.ink, kk, 0, C.ink, true); R.text(s, x + dx + 1, y + dy + 1, rgb(160, 24, 24), kk, 0, rgb(120, 16, 16), true); R.text(s, x + dx, y + dy, s === 'INTERVIEW' ? C.amber : top, kk, 0, s === 'INTERVIEW' ? rgb(240, 120, 30) : low, true); } }
    title(g, time) {
      const R = this.R, P = R.portrait, W = R.W, H = R.H, w = P ? W - 24 : 158, x = P ? 12 : 10, k = 3; let y = P ? 30 : 8; // portrait: leave room for the page's close button
      this.logo(x + 1, y, k); if (!P) y += 46; else y = H - 196;
      const daily = g.mode === 'daily', gap = P ? 3 : 3, sh = P ? 27 : 25;
      for (const id of JOB_IDS) { const j = JOBS[id], on = g.job === id, dim = !on, bg = dim ? rgb(j.sign[0] * .5 | 0, j.sign[1] * .5 | 0, j.sign[2] * .5 | 0) : rgba(j.sign), ink = dim ? rgb(j.ink[0] * .6 + 20 | 0, j.ink[1] * .6 + 20 | 0, j.ink[2] * .6 + 20 | 0) : rgba(j.ink); this.sign(x, y, w, sh, bg, ink, this.focus === id || on); R.text(j.name, x + 9, y + 5, ink); R.text(j.sub, x + 9, y + 13, ink); if (on) R.text('>', x + w - 15 + (time * 3 & 1), y + 6, ink, 1); if (on && daily) R.text('DAILY', x + w - 50, y + 14, ink); this.hits.push({ id, x, y, w, h: sh }); y += sh + gap; }
      y += 1; this.option('mode', x, y, w, 'RUN', MODE_LABEL[g.mode]); y += 21; this.option('runner', x, y, w, 'AS', RUNNERS[g.runner].label); y += 21; this.option('pads', x, y, w, 'PAD', g.pads ? 'BUTTONS' : 'SWIPE / KEYS'); y += 23;
      this.btn('start', x, y, w, 24, g.target && daily ? 'BEAT ' + g.target : 'START RUNNING', C.amber, C.ink, 1);
      const best = g.best(); const bx = P ? W - 12 : W - 8; if (best) { R.shadowText('BEST ' + best, bx, P ? 62 : H - 14, C.white, 1, 2); }
      if (daily) R.shadowText(g.date, bx, P ? 74 : H - 25, C.amber, 1, 2); this.soundBtn(W - 27, P ? 46 : 6, g);
    }
    soundBtn(x, y, g) { const R = this.R; if (R.portrait && g.state === 'title') y = 82; R.blend(x, y, 21, 15, C.ink); const c = this.focus === 'sound' ? C.amber : C.white; R.rect(x + 4, y + 6, 3, 4, c); R.rect(x + 7, y + 4, 2, 8, c); R.rect(x + 9, y + 3, 1, 10, c); if (g.audio.on) { R.rect(x + 12, y + 5, 1, 6, c); R.rect(x + 15, y + 3, 1, 10, c); } else { for (let i = 0; i < 5; i++) { R.rect(x + 12 + i, y + 5 + i, 1, 1, C.red); R.rect(x + 16 - i, y + 5 + i, 1, 1, C.red); } } this.hits.push({ id: 'sound', x: x - 4, y: y - 4, w: 29, h: 23 }); }
    hud(g, time) {
      const R = this.R, W = R.W, mid = W / 2 | 0, low = g.left < 12 && g.state === 'run';
      for (let i = 0; i < RUN.HITS; i++) { R.glyph(42, 7 + i * 13, 7, 2, C.ink); R.glyph(42, 6 + i * 13, 6, 2, i < g.hits ? C.heart : C.gone); }
      R.rect(mid - 30, 4, 60, 15, C.panel); const t = low && time * 4 & 1 ? C.red : C.amber; // amber departure-board clock
      if (g.mode === 'overtime') { R.num(Math.ceil(g.left), mid + 6, 8, t, 1, 2); R.text('SEC', mid + 9, 8, C.dim); R.text('OT', mid - 24, 8, C.dim); }
      else { const s = (7 + JOB_IDS.indexOf(g.job)) * 3600 - Math.ceil(g.left); R.num(s % 60, mid + 25, 8, t, 1, 2); R.glyph(58, mid + 7, 8, 1, t); R.num((s / 60 | 0) % 60, mid + 7, 8, t, 1, 2); R.glyph(58, mid - 11, 8, 1, t); R.num(s / 3600 | 0, mid - 11, 8, t, 1, 2); }
      R.rect(mid - 30, 20, 60, 2, C.ink); R.rect(mid - 30, 20, 60 * clamp(g.left / g.limit, 0, 1), 2, low ? C.red : C.green); // late meter
      R.num(g.score, W - 5, 8, C.ink, 1, 5); R.num(g.score, W - 6, 7, C.white, 1, 5);
      const bw = W - 12, p = g.mode === 'overtime' ? g.dist % RUN.LEG / RUN.LEG : clamp(g.dist / RUN.LENGTH, 0, 1); // distance to go
      R.rect(6, 26, bw, 5, C.ink); R.rect(7, 27, (bw - 2) * p, 3, rgba(JOBS[g.job].sign)); R.rect(6 + (bw - 3) * p, 24, 3, 9, C.white);
      const yd = g.mode === 'overtime' ? RUN.LEG - g.dist % RUN.LEG : Math.max(0, RUN.LENGTH - g.dist); const gl = g.mode === 'overtime' ? 'NEXT STAGE' : JOBS[g.job].goal; R.shadowText(gl, 6, 35, C.white); const e = W - 6; R.num(yd * 1.094, e - 13, 36, C.ink); R.num(yd * 1.094, e - 14, 35, C.white); R.shadowText('YD', e, 35, C.white, 1, 2);
      if (g.target && g.mode === 'daily' && g.state === 'run') R.shadowText('BEAT ' + g.target, e, 46, C.amber, 1, 2);
      if (g.player.boost > 0) { const y = R.H - (g.pads ? 62 : 12); R.rect(mid - 42, y, 84, 8, C.ink); R.rect(mid - 41, y + 1, 82 * clamp(g.player.boost / FEEL.BOOST_TIME, 0, 1), 6, rgb(190, 110, 50)); R.text('COFFEE', mid, y + 0.5, C.white, 1, 1); }
      let n = 0; const ps = this.pops.items; for (let i = 0; i < ps.length; i++) { const o = ps[i]; if (!o.active) continue; R.shadowText(o.s, mid, (R.H * .25 | 0) + 6 - o.t * 16 + n * 10, o.c, 1, 1); n++; }
      if (g.pads) this.pads();
    }
    pads() { // layout is cached so holding the phone costs no garbage
      const R = this.R, W = R.W, H = R.H; if (this.padW !== W || this.padH !== H) { const s = R.portrait ? Math.min(46, (W - 22) / 4 | 0) : 38, y = H - s - 6; this.padW = W; this.padH = H; this.padHits = [['left', 6], ['right', 10 + s], ['down', W - 10 - s * 2], ['up', W - 6 - s]].map(a => ({ id: 'pad_' + a[0], x: a[1], y, w: s, h: s })); }
      for (let d = 0; d < 4; d++) { const b = this.padHits[d], x = b.x, y = b.y, s = b.w, cx = x + s / 2 | 0, cy = y + s / 2 | 0; R.blend(x, y, s, s, C.ink); R.rect(x, y, s, 1, C.white); R.rect(x, y + s - 1, s, 1, C.white); R.rect(x, y, 1, s, C.white); R.rect(x + s - 1, y, 1, s, C.white);
        for (let i = 0; i < 9; i++) { if (d === 0) R.rect(cx - 4 + i, cy - i, 1, i * 2 + 1, C.white); else if (d === 1) R.rect(cx + 4 - i, cy - i, 1, i * 2 + 1, C.white); else if (d === 2) R.rect(cx - i, cy + 4 - i, i * 2 + 1, 1, C.white); else R.rect(cx - i, cy - 4 + i, i * 2 + 1, 1, C.white); } this.hits.push(b); }
    }
    count(g) { const n = Math.ceil(g.timer), s = n > 0 ? String(n) : 'GO', R = this.R; R.shadowText(s, R.W / 2, R.H * .32, C.white, 6, 1); const t = g.touch ? 'SWIPE TO MOVE, JUMP, SLIDE' : 'ARROWS: MOVE, JUMP, SLIDE'; R.blend(R.W / 2 - 82, R.H * .32 + 52, 164, 15, C.ink); R.text(t, R.W / 2, R.H * .32 + 56, C.white, 1, 1); }
    end(g, time) {
      const R = this.R, W = R.W, H = R.H, P = R.portrait, w = Math.min(W - 16, 232), x = (W - w) / 2 | 0; let y = P ? Math.max(20, (H - 268) / 2 | 0) : 5;
      const good = g.result === 'made', k = 2, bh = P ? 124 : 106; R.rect(x + 2, y + 3, w, bh, C.ink); R.rect(x, y, w, bh, C.panel); R.rect(x, y, w, 1, C.grey);
      const head = g.mode === 'overtime' ? 'SHIFT OVER' : good ? 'MADE IT ON TIME!' : 'LATE!'; R.text(head, W / 2, y + 7, good || g.mode === 'overtime' ? C.green : C.red, Font.width(head, 2) > w - 8 ? 1 : k, 1); R.text(g.why, W / 2, y + 25, C.grey, 1, 1);
      const rows = [['DISTANCE', g.dist * 1.094 | 0, ' YD'], ['PICKUPS', g.picked, ''], ['NEAR MISSES', g.near, ''], ['TIME LEFT', Math.max(0, g.left) | 0, ' S']], st = P ? 13 : 11; let yy = y + 37; const shown = g.timer * 6;
      rows.forEach((r, i) => { if (shown < i) return; R.text(r[0], x + 10, yy, C.amber); R.text(r[1] + r[2], x + w - 10, yy, C.amber, 1, 2); for (let d = x + 14 + r[0].length * 6; d < x + w - 16 - (r[1] + r[2]).length * 6; d += 4) R.rect(d, yy + 6, 1, 1, C.dim); yy += st; });
      yy = y + 37 + st * 4 + 4; if (shown > 4) { R.text('SCORE', x + 10, yy + 4, C.white); R.text(String(g.score), x + w - 10, yy, C.white, 2, 2); }
      const msg = g.target && g.mode === 'daily' ? (g.score > g.target ? 'DARE BEATEN' : 'DARE: ' + g.target) : g.record ? 'NEW BEST' : ''; if (msg && shown > 5) R.text(msg, x + w / 2, yy + 4, C.green, 1, 1);
      y += bh + 7; const half = (w - 6) / 2 | 0; this.btn('again', x, y, half, 26, 'TRY AGAIN', C.amber, C.ink); this.btn('share', x + half + 6, y, half, 26, 'DARE A FRIEND', rgb(24, 88, 168), C.white); y += 32;
      const cta = rgb(22, 96, 62); this.sign(x, y, w, P ? 42 : 40, cta, C.white, this.focus === 'jobs'); R.text('FIND REAL OPPORTUNITIES', W / 2, y + 10, C.white, 1, 1); R.text('ON WISEWORLD > WISEWORLD.UK', W / 2, y + 22, C.white, 1, 1); this.hits.push({ id: 'jobs', x, y, w, h: 40 }); y += P ? 49 : 46;
      this.btn('menu', x, y, w, 21, 'CHANGE COMMUTE', rgb(70, 76, 84), C.white);
    }
    paused() { const R = this.R; R.blend(0, 0, R.W, R.H, C.ink); R.shadowText('PAUSED', R.W / 2, R.H * .36, C.white, 3, 1); const w = 130, x = (R.W - w) / 2 | 0, y = R.H * .36 + 34 | 0; this.btn('resume', x, y, w, 26, 'KEEP RUNNING', C.amber, C.ink); this.btn('menu', x, y + 32, w, 26, 'QUIT', rgb(70, 76, 84), C.white); this.soundBtn(R.W / 2 - 10, y + 68, { audio: G.audio, state: 'pause' }); }
    drawToast(dt) { if (this.tt <= 0) return; this.tt -= dt; const R = this.R, w = Font.width(this.toast, 1) + 14; R.rect((R.W - w) / 2, R.H - 24, w, 15, C.white); R.text(this.toast, R.W / 2, R.H - 20, C.ink, 1, 1); }
    note(s) { this.toast = s; this.tt = 2.4; this.say(s); }
    move(d) { const h = this.hits.filter(b => !b.id.startsWith('pad_')); if (!h.length) return; let i = h.findIndex(b => b.id === this.focus); i = i < 0 ? 0 : (i + d + h.length) % h.length; this.focus = h[i].id; }
    at(x, y) { for (let i = this.hits.length - 1; i >= 0; i--) { const b = this.hits[i]; if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return b; } return null; }
  }

  /* ---------- 19. GAME ---------------------------------------------------- */
  const G = {
    state: 'boot', job: 'nhs', mode: 'standard', runner: 'nurse', runnerSet: false, date: DailySeed.today(), target: 0, pads: CONFIG.TOUCH_BUTTONS, touch: false, debug: false,
    dist: 0, left: RUN.TIME, limit: RUN.TIME, hits: 3, score: 0, bonus: 0, picked: 0, near: 0, timer: 0, time: 0, shake: 0, lift: 1, result: '', why: '', record: false, calm: false, fps: 60,
    init() {
      this.calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.R = new Software3DRenderer(canvas); this.road = new RoadGenerator(); this.spawn = new SpawnManager(); this.player = new PlayerController(); this.audio = new AudioManager(); this.ui = new UIController(this.R); this.assets = new AssetLoader();
      this.parts = new ObjectPool(60, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, c: 0 })); this.rain = new Float32Array(40 * 2); for (let i = 0; i < 80; i++) this.rain[i] = Math.random();
      const q = new URLSearchParams(search), d = q.get('d'); if (DailySeed.valid(d)) { this.date = d; this.mode = 'daily'; this.job = DailySeed.job(d); this.target = clamp(parseInt(q.get('s'), 10) || 0, 0, 999999); this.dared = true; }
      this.pads = store.get('pads', this.pads ? '1' : '0') === '1'; this.runner = JOBS[this.job].runner; this.toTitle(); on(window, 'resize', () => this.R.resize());
    },
    best() { return +store.get('best_' + this.mode + '_' + (this.mode === 'daily' ? this.date : this.job), 0); },
    toTitle() { this.state = 'title'; this.road.setup(this.job, 'overtime'); this.road.leg = 900; this.spawn.reset(1, this.road, true); this.spawn.pool.clear(); this.player.reset(); this.dist = this.attract = 40 + JOB_IDS.indexOf(this.job) * 20; this.ui.focus = 'start'; this.audio.music(false); },
    setJob(id) { if (this.mode === 'daily' && id !== this.job) { this.mode = 'standard'; } this.job = id; if (!this.runnerSet) this.runner = JOBS[id].runner; this.road.setup(id, 'overtime'); this.road.leg = 900; },
    start() {
      hideCopy(); onEvent('start', { job: this.job, mode: this.mode, runner: this.runner });
      if (this.mode === 'daily') { if (!this.dared) this.date = DailySeed.today(); this.job = DailySeed.job(this.date); if (!this.runnerSet) this.runner = JOBS[this.job].runner; }
      const seed = this.mode === 'daily' ? DailySeed.hash('commute' + this.date) : (Math.random() * 4294967296) >>> 0;
      this.road.setup(this.job, this.mode); this.spawn.reset(seed, this.road, this.mode === 'overtime'); this.player.reset(); this.parts.clear(); this.ui.pops.clear();
      this.dist = 0; this.hits = RUN.HITS; this.limit = this.left = this.mode === 'overtime' ? 24 : RUN.TIME; this.score = this.bonus = this.picked = this.near = 0; this.legN = 0; this.lift = 1; this.shake = 0; this.record = false; this.sent = false; this.state = 'count'; this.timer = 3; this.lastN = 4; this.lastTick = 99; this.audio.fast = 1; this.audio.music(true, JOB_IDS.indexOf(this.job)); this.ui.say('Get ready');
    },
    burst(x, y, z, n, c, sp) { for (let i = 0; i < n; i++) { const p = this.parts.get(); if (!p) return; p.x = x; p.y = y; p.z = z; p.vx = (Math.random() - .5) * sp; p.vy = Math.random() * sp * .7 + 1; p.vz = this.player.speed * .6 + (Math.random() - .5) * sp; p.t = .5 + Math.random() * .3; p.c = c; } },
    act(a) { if (this.state !== 'run' && !(this.state === 'count')) return; if (this.state === 'count' && (a === 'up' || a === 'down')) return; const s = this.player.press(a); if (s) this.audio.sfx(s); if (s === 'slide') this.burst(this.player.x, .1, this.dist, 5, rgb(190, 186, 176), 3); },
    hit(e, K) {
      const p = this.player; if (p.inv > 0) return; this.hits--; p.inv = FEEL.INVULN; p.stum = .55; p.speed = FEEL.SPEED_MIN * FEEL.HIT_SPEED; p.boost = 0; e.hit = .001; e.side = (e.seed & 1) ? 1 : -1; this.shake = .35; this.audio.sfx('hit'); this.burst(p.x, 1, this.dist + .5, 12, C.white, 7); this.ui.pop('OOF!', C.red); if (navigator.vibrate) try { navigator.vibrate(60); } catch (x) {}
      if (K.cls === 'solid' && !K.knock) { const deep = this.dist - e.z > 1.4 && p.prev !== e.lane; p.go(deep ? p.prev : e.safe !== e.lane ? e.safe : e.lane === 0 ? (e.seed & 1 ? 1 : -1) : 0); } else if (K.cls === 'gate') p.go(e.lane);
      if (this.hits <= 0) { this.state = 'crash'; this.timer = 1.5; p.fall = .01; this.audio.music(false); }
    },
    collide(from) {
      const p = this.player, pz = this.dist, it = this.spawn.pool.items, L = FEEL.LANE;
      for (let i = 0; i < it.length; i++) {
        const e = it[i]; if (!e.active) continue; if (e.hit) { e.hit += this.dt; continue; } const K = KIND[e.kind], dx = Math.abs(e.lane * L - p.x), a = e.z - .45, b = e.z + e.len + .35, over = pz >= a && from <= b;
        if (K.cls === 'pick') { if (pz >= e.z - .8 && from <= e.z + .8 && dx < 1.25 && Math.abs(p.y + .8 - (e.y + .3)) < 1.35) { e.active = false; this.collect(e, K); } continue; }
        if (e.kind === 'cyclist' && !e.bell && e.z - pz < 26 && e.lane === p.lane) { e.bell = true; this.audio.sfx('bell'); } if (e.back && !e.bell && e.z - pz < 30 && e.lane === p.lane) { e.bell = true; this.audio.sfx('horn'); }
        if (over) {
          if (K.cls === 'gate') { if (Math.abs(e.lane * L - p.x) > 1.2 && pz >= e.z - .1) this.hit(e, K); }
          else if (dx < (K.cls === 'flat' ? .95 : 1.12)) {
            if (K.cls === 'solid') this.hit(e, K); else if (K.cls === 'low') { if (p.y < K.hh - .25) this.hit(e, K); else e.clean = true; } else if (K.cls === 'high') { if (!p.sliding) this.hit(e, K); else e.clean = true; }
            else if (p.y < .15) { if (K.hurt) this.hit(e, K); else if (p.inv <= 0) { e.hit = .001; p.stum = .4; p.speed *= FEEL.SLIP_SPEED; this.audio.sfx('slip'); this.ui.pop(e.kind === 'puddle' ? 'SPLASH!' : 'SLIPPY!', C.white); this.burst(p.x, .1, pz, 12, e.kind === 'puddle' ? rgb(190, 215, 235) : rgb(130, 84, 44), 7); } } else e.clean = true;
          }
        }
        if (!e.done && from > b) { e.done = true; if (e.clean) { e.clean = false; if (K.cls !== 'flat') this.nearMiss(e.kind === 'branch' || K.cls === 'high' ? 'DUCKED IT' : 'CLEARED IT', 25); } else if (K.cls === 'solid' && dx < L * 1.3 && p.prev === e.lane && p.moved < .85) this.nearMiss('NEAR MISS', 50); }
      }
    },
    nearMiss(s, n) { this.near++; this.bonus += n; this.ui.pop(s + ' +' + n, C.green); this.audio.sfx('near'); },
    collect(e, K) { this.picked++; this.bonus += K.pts; const n = e.kind; this.audio.sfx(n); this.burst(this.player.x, e.y + .5, this.dist + 1, 4, n === 'coin' ? rgb(255, 210, 70) : C.white, 4);
      if (n === 'coffee') { this.player.boost = FEEL.BOOST_TIME; this.ui.pop('COFFEE! GO GO GO', rgb(255, 200, 130)); } else if (n === 'cv') this.ui.pop('CV CARD +100', C.white); else if (n === 'pass') { this.left += 4; this.ui.pop('BUS PASS +300, 4 SEC', rgb(130, 210, 255)); } },
    finish(result, why) {
      this.result = result; this.why = why; this.state = 'end'; this.timer = 0; this.ui.focus = 'again'; if (result === 'made') { this.bonus += Math.max(0, this.left | 0) * 50 + this.hits * 100; } this.score = (this.dist | 0) + this.bonus;
      const b = this.best(); this.record = this.score > b; if (this.record) store.set('best_' + this.mode + '_' + (this.mode === 'daily' ? this.date : this.job), this.score);
      this.audio.music(false); this.audio.sfx(result === 'made' ? 'win' : 'lose'); this.ui.say((result === 'made' ? 'Made it on time. ' : 'Late. ') + 'Score ' + this.score);
      if (!this.sent) { this.sent = true; WiseWorldBridge.onScoreSubmitted(this.score, this.job, this.mode, this.mode === 'daily' ? this.date : null); }
    },
    update(dt) {
      this.dt = dt; this.time += dt; this.timer += this.state === 'end' ? dt : 0; const p = this.player; if (this.shake > 0) this.shake -= dt;
      const ps = this.parts.items; for (let i = 0; i < ps.length; i++) { const o = ps[i]; if (!o.active) continue; o.t -= dt; o.vy -= 18 * dt; o.x += o.vx * dt; o.y = Math.max(0, o.y + o.vy * dt); o.z += o.vz * dt; if (o.t <= 0) o.active = false; }
      const q = this.ui.pops.items; for (let i = 0; i < q.length; i++) if (q[i].active && (q[i].t += dt) > 1) q[i].active = false;
      if (this.state === 'title') { this.dist += dt * 9; p.speed = 9; p.phase += dt * 6; return; }
      if (this.state === 'count') { this.timer -= dt * 1.5; const n = Math.ceil(this.timer); if (n !== this.lastN) { this.lastN = n; this.audio.sfx(n > 0 ? 'count' : 'go'); } p.update(dt, 0); this.spawn.update(0); if (this.timer <= -.3) { this.state = 'run'; this.ui.say('Go'); } return; }
      if (this.state === 'crash') { this.timer -= dt; p.fall += dt; p.speed = 0; p.update(dt, 0); p.speed = 0; for (let i = 0; i < this.spawn.pool.items.length; i++) if (this.spawn.pool.items[i].hit) this.spawn.pool.items[i].hit += dt; if (this.timer <= 0) this.finish('late', this.mode === 'overtime' ? 'THREE KNOCKS. CLOCK OFF.' : 'THREE KNOCKS. BREATHE.'); return; }
      if (this.state === 'arrive') { this.timer -= dt; p.update(dt, this.dist); this.dist = Math.min(this.dist + dt * 5, RUN.LENGTH - .3); if (this.timer < 1.1) this.lift = clamp(this.timer - .1, 0, 1); if (this.timer <= 0) this.finish('made', this.left > 15 ? 'EARLY ENOUGH FOR A BREW.' : this.left > 6 ? 'CALM, COLLECTED, EMPLOYABLE.' : 'CUTTING IT FINE!'); return; }
      if (this.state !== 'run') return;
      const s = p.update(dt, this.dist); if (s) this.audio.sfx(s); const from = this.dist; this.dist += p.speed * dt; this.left -= dt; this.spawn.update(this.dist); this.collide(from); if (this.state !== 'run') return;
      this.score = (this.dist | 0) + this.bonus; const t = Math.ceil(this.left); if (t <= 10 && t !== this.lastTick && t > 0) { this.lastTick = t; this.audio.sfx('tick'); } this.audio.fast = this.left < 16 || p.boost > 0 ? 2 : 1;
      if (this.mode === 'overtime') { const g = this.dist / RUN.LEG | 0; if (g > this.legN) { this.legN = g; this.left += Math.max(7.5, RUN.LEG_BONUS + 1 - g * .6); this.limit = Math.max(this.limit, this.left); this.bonus += 250; this.ui.pop('STAGE ' + g + ' DONE +250', C.green); this.audio.sfx('pass'); } }
      else if (this.dist >= RUN.LENGTH - 8) { this.state = 'arrive'; this.timer = 2.6; p.st = 0; p.boost = 0; this.ui.pop('IN YOU GO!', C.green); return; }
      if (this.left <= 0) { this.left = 0; this.finish('late', this.mode === 'overtime' ? 'THE CLOCK CAUGHT YOU.' : 'THE DOORS HAVE CLOSED.'); }
    },
    render(dt) {
      const R = this.R, p = this.player, c = R.cam, title = this.state === 'title', u = this.ui; u.frame();
      const shown = this.paused ? 'pause' : this.state; if (root.dataset.state !== shown) root.dataset.state = shown; // the page hides its close button mid-run
      c.z = this.dist - CONFIG.CAM_BACK; c.y = CONFIG.CAM_Y; c.x = p.x * CONFIG.CAM_FOLLOW; if (title) { c.x = R.portrait ? 0 : -1.7; c.z = this.dist - (R.portrait ? 6.6 : 5); c.y = 2.5; } const in_ = INDOOR[this.road.zone(this.dist + 4)];
      const b = this.calm || in_ ? 0 : 1, tx = b * (Math.sin(this.dist * .0105) + Math.sin(this.dist * .0047 + 1)) * .0011, ty = b * Math.sin(this.dist * .013 + 2) * .0005; const e = 1 - Math.exp(-dt * 2); R.bendX += (tx - R.bendX) * e; R.bendY += (ty - R.bendY) * e;
      R.zoom += ((p.boost > 0 ? .86 : 1) - R.zoom) * (1 - Math.exp(-dt * 6)); const sh = this.shake > 0 && !this.calm ? this.shake * 14 : 0; R.sx = Math.sin(this.time * 71) * sh | 0; R.sy = (Math.cos(this.time * 83) * sh | 0) + (title && !R.portrait ? 6 : title ? -R.H * .14 : 0);
      R.snapper.step = CONFIG.SNAP; R.begin(); R.backdrop(c.z); this.road.draw(R, this.lift); if (!title) this.spawn.draw(R, this.dist, this.time);
      p.draw(R, this.state === 'arrive' ? Math.min(this.dist, RUN.LENGTH - .4) : this.dist, this.runner, this.time, this.state === 'arrive' && this.dist > RUN.LENGTH - 2 || this.state === 'end' && this.result === 'made');
      const ps = this.parts.items; for (let i = 0; i < ps.length; i++) { const o = ps[i]; if (o.active) R.flatFront(o.x - .05, o.x + .05, o.y, o.y + .1, o.z, o.c, 1); }
      R.flush(); if (!in_) this.drizzle(dt); if (p.boost > 0) this.streaks(); R.post();
      if (title) u.title(this, this.time); else if (this.state === 'end') u.end(this, this.time); else { u.hud(this, this.time); if (this.state === 'count') u.count(this); } if (this.state === 'run' && this.paused) u.paused(); u.drawToast(dt);
      if (this.debug) { R.rect(0, R.H - 9, 130, 9, C.ink); R.text('FPS ' + (this.fps | 0) + ' POLY ' + R.polys + ' ENT ' + this.spawn.pool.count(), 2, R.H - 8, C.green); } R.present();
    },
    drizzle(dt) { const R = this.R, r = this.rain, fb = R.fb; for (let i = 0; i < 80; i += 2) { r[i + 1] += dt * 1.9; if (r[i + 1] > 1) { r[i + 1] -= 1; r[i] = (r[i] * 7.31 + .137) % 1; } const x = r[i] * R.W | 0, y = r[i + 1] * R.H | 0; for (let k = 0; k < 5; k++) { const q = (y + k) * R.W + x; if (q < fb.length) fb[q] = ((fb[q] & 0xfefefe) >>> 1) + 0x6c6660; } } },
    streaks() { const R = this.R, cx = R.W / 2, cy = R.hor; for (let i = 0; i < 12; i++) { const a = hash(i, 3) * 6.28, t = (this.time * 2.4 + hash(i, 4)) % 1, d = 70 + t * 130; for (let k = 0; k < 12; k++) { const x = cx + Math.cos(a) * (d + k) | 0, y = cy + Math.sin(a) * (d + k) | 0; if (x >= 0 && x < R.W && y >= 0 && y < R.H) { const q = y * R.W + x; R.fb[q] = ((R.fb[q] & 0xfefefe) >>> 1) + 0x7f7f7f; } } } },
    choose(id, dir) { // a button, sign or option row was used
      const u = this.ui; u.focus = id; if (id.startsWith('pad_')) { this.act(id.slice(4)); return; } if (id === 'sound') { this.audio.toggle(); return; } this.audio.sfx('select');
      if (JOBS[id]) { if (this.job === id && dir === 0 && this.state === 'title') return this.start(); this.setJob(id); return; }
      switch (id) {
        case 'mode': { const n = (MODES.indexOf(this.mode) + (dir || 1) + 3) % 3; this.mode = MODES[n]; if (this.mode === 'daily') { const j = DailySeed.job(this.date); this.job = j; if (!this.runnerSet) this.runner = JOBS[j].runner; this.road.setup(j, 'overtime'); this.road.leg = 900; } break; }
        case 'runner': this.runnerSet = true; this.runner = RUNNER_IDS[(RUNNER_IDS.indexOf(this.runner) + (dir || 1) + RUNNER_IDS.length) % RUNNER_IDS.length]; break;
        case 'pads': this.pads = !this.pads; store.set('pads', this.pads ? '1' : '0'); break;
        case 'start': case 'again': this.start(); break;
        case 'menu': this.paused = false; hideCopy(); this.toTitle(); break;
        case 'resume': this.pause(false); break;
        case 'share': this.share(); break;
        case 'jobs': WiseWorldBridge.openRealJobs(); break;
      }
    },
    async share() { // only Daily runs carry a date and score, because only they can be replayed
      const daily = this.mode === 'daily', url = daily ? WiseWorldBridge.shareDailyCommute(this.date, this.score) : WiseWorldBridge.base + '/play/rush-hour', text = 'I scored ' + this.score + ' on Rush Hour Interview' + (daily ? ' (' + this.date + ')' : '') + '. Think you can beat that commute?';
      if (navigator.share && this.touch) { try { await navigator.share({ title: 'Rush Hour Interview', text, url }); } catch (e) {} return; }
      try { await navigator.clipboard.writeText(text + ' ' + url); this.ui.note('LINK COPIED'); } catch (e) { showCopy(text + ' ' + url); this.ui.note('COPY THE LINK BELOW'); }
    },
    pause(on) { if (this.state !== 'run' && this.state !== 'count') return; if (this.state === 'count') { if (on) return; } this.paused = on; if (on) { this.ui.focus = 'resume'; this.audio.sleep(); this.ui.say('Paused'); } else { this.audio.unlock(); } }
  };

  /* ---------- 20. INPUT ---------------------------------------------------- */
  const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down' };
  function bindInput() {
    const cv = G.R.canvas; let sx = 0, sy = 0, down = null, swiped = false;
    on(window, 'keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; G.audio.unlock(); const a = KEYS[e.code], play = (G.state === 'run' && !G.paused) || G.state === 'count'; if (a || e.code === 'Enter') e.preventDefault();
      if (e.repeat && play) return; if (e.code === 'KeyM') return G.audio.toggle(); if (e.code === 'F3') { e.preventDefault(); G.debug = !G.debug; return; } if (e.code === 'KeyP' || e.code === 'Escape') return G.pause(!G.paused);
      if (play) { if (a) G.act(a); return; }
      if (e.code === 'Enter' || e.code === 'Space') { if (!e.repeat) G.choose(G.ui.focus, 0); return; } const opt = ['mode', 'runner', 'pads'].includes(G.ui.focus);
      if (a === 'left' || a === 'right') { const d = a === 'left' ? -1 : 1; if (opt) G.choose(G.ui.focus, d); else G.ui.move(d); } else if (a) { G.ui.move(a === 'up' ? -1 : 1); if (JOBS[G.ui.focus] && G.mode !== 'daily') G.setJob(G.ui.focus); }
    });
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * G.R.W / r.width, (e.clientY - r.top) * G.R.H / r.height]; };
    stage.style.touchAction = 'none';
    on(stage, 'pointerdown', e => { if (e.pointerType !== 'mouse') G.touch = true; G.audio.unlock(); sx = e.clientX; sy = e.clientY; swiped = false; down = e.pointerId; const p = pos(e), b = G.ui.at(p[0], p[1]); if (b && b.id.startsWith('pad_') && !G.paused) { G.act(b.id.slice(4)); swiped = true; down = null; } });
    on(stage, 'pointermove', e => { // fires mid-swipe, not on release. One finger can chain swipes
      if (down !== e.pointerId || G.paused || (G.state !== 'run' && G.state !== 'count')) return; const dx = e.clientX - sx, dy = e.clientY - sy, ax = Math.abs(dx), ay = Math.abs(dy); if (Math.max(ax, ay) < FEEL.SWIPE_PX) return;
      const a = ax > ay ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); if (!swiped || a !== swiped || Math.max(ax, ay) > FEEL.SWIPE_PX * 3.2) { G.act(a); swiped = a; } sx = e.clientX; sy = e.clientY;
    });
    on(stage, 'pointerup', e => { const was = down; down = null; if (swiped || was !== e.pointerId) return; const p = pos(e), b = G.ui.at(p[0], p[1]); if (b && (G.state === 'title' || G.state === 'end' || G.paused)) G.choose(b.id, b.opt ? (p[0] < b.x + b.w - 52 && p[0] > b.x + b.w - 112 ? -1 : 1) : 0); });
    on(stage, 'pointercancel', () => { down = null; });
    on(document, 'visibilitychange', () => { if (document.hidden) { G.pause(true); G.audio.sleep(); stop(); } else { if (!G.paused) G.audio.ctx && G.audio.ctx.resume(); play(); } });
  }

  /* ---------- 21. LOOP ------------------------------------------------------ */
  let raf = 0, last = 0;
  function frame(t) { if (dead) return; raf = requestAnimationFrame(frame); const real = (t - last) / 1000, dt = Math.min(.05, Math.max(0, real)); last = t; if (real > 0) G.fps += (1 / real - G.fps) * .05; if (!G.paused) G.update(dt); G.render(G.paused ? 0 : dt); G.audio.tick(); }
  function play() { if (!dead && !raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  /* ---------- 22. START-UP --------------------------------------------------- */
  function showCopy(text) { if (!copyBox) return; copyBox.value = text; copyBox.hidden = false; copyBox.select(); }
  function hideCopy() { if (copyBox) copyBox.hidden = true; }
  (async () => {
    const assets = new AssetLoader(); await assets.baked(); if (dead) return;
    Painter.fallbacks(); Painter.scenery(); G.init(); bindInput(); play(); canvas.focus({ preventScroll: true });
    if (search.includes('debug=rushhour')) window.RHI = { G, CONFIG, FEEL, RUN, TEX };
  })();
  return {
    destroy() {
      dead = true; stop();
      for (const [t, type, fn, opt] of listeners) t.removeEventListener(type, fn, opt); listeners.length = 0;
      if (G.audio && G.audio.ctx) { G.audio.playing = false; G.audio.ctx.close().catch(() => {}); }
      if (window.RHI && window.RHI.G === G) delete window.RHI;
    }
  };
}
