// Get Ahead! — a top-down desk racer. Engine ported from the standalone HTML game.
// Plain canvas + WebAudio, no libraries. The React page (GetAhead.jsx) owns the canvas and touch buttons.
// Tuning (laps, physics, track, props) lives in section 1 below.
'use strict';
/* ======================================================================
   1. CONFIG - everything you are likely to tweak lives here
   ====================================================================== */

/* Crop boxes [x, y, w, h], measured on a 1536 x 1536 sheet. Any other sheet
   size is scaled proportionally, and sprites (not tiles) are searched
   SLICE_PAD px beyond the box and trimmed to their real edges, so small
   offsets fix themselves. */
const SHEET_BASE = 1536;
const SLICE_PAD  = 8;
const SPRITES = {
  // Row 1 - vehicles, facing up
  carRed:[116,169,152,260],  carBlue:[345,167,154,262], carGreen:[576,167,154,262], carYellow:[806,167,154,262],
  boatRed:[1014,123,199,347], boatBlue:[1244,123,199,347],
  // Row 2 - props
  pencil:[84,598,444,61],    pen:[87,721,440,61],       screws:[588,589,161,109],   paperclip:[590,727,156,60],
  eraser:[794,595,85,195],   coffee:[920,591,178,210],  notebook:[1132,561,103,265], chalk:[1263,586,181,240],
  // Row 3 - tiles
  tWood:[78,923,304,304],    tMat:[436,923,304,304],    tEdge:[795,923,304,304],    tWater:[1154,923,304,304],
  // Row 4 - FX and icons
  skid:[92,1333,230,111],
  smoke1:[390,1355,71,66],   smoke2:[512,1336,90,100],  smoke3:[638,1329,118,117],  sparkle:[795,1338,88,99],
  icoRed:[945,1361,88,53],   icoBlue:[1081,1361,88,53], icoGreen:[1217,1361,89,53], icoYellow:[1353,1361,88,53]
};
/* Parts inside the 304 px tiles, as fractions of tile width */
const EDGE_LINE  = [0.415, 0.60];   // the white cracked line in tEdge
const EDGE_WOOD  = [0.00, 0.40];    // plain dark planks in tEdge
const WATER_DEEP = [0.86, 1.00];    // flat deep water in tWater

const LAPS = 3;
const WORLD = { w:2200, h:1500 };
const ROAD  = 68;                   // half width of the road, world px
const EDGE_W = 13;                  // drawn width of the white border
const CAR_SCALE = 0.62;             // car size relative to quarter-size art

const PHYS = {
  max:335, accel:330, brake:520, reverse:120, drag:0.55,
  turn:3.15, grip:9, gripDrift:2.1, gripSlick:3.4,
  boostMul:1.42, boostTime:1.15
};
const AI_SKILL = [0.975, 0.955, 0.935];   // top speed of the 3 rivals vs. yours
const RUBBER   = 0.09;                    // max rubber-band speed change

/* Closed centre line (Catmull-Rom). Point 0 is the finish line. */
const PATH = [[1000,1310],[1350,1312],[1700,1290],[1950,1150],[2020,900],[2010,600],[1990,360],[1840,205],
  [1590,190],[1410,320],[1370,560],[1270,790],[1040,860],[860,730],[830,480],[750,270],[540,175],[310,220],
  [195,410],[230,640],[350,830],[310,1030],[390,1220],[640,1308]];

/* The blue desk mat (slippery) and the water spill in the infield */
const MAT  = { x:60, y:50, w:640, h:660 };
const POND = { x:1700, y:760, rx:185, ry:285 };

/* f = fraction of a lap, lat = offset from centre (+ = right), rot = degrees
   relative to the track direction */
const PROPS = [
  {s:'pencil',   f:.105, lat:-50, rot:4},   {s:'screws',   f:.185, lat: 40, rot:20},
  {s:'eraser',   f:.262, lat:-46, rot:10},  {s:'coffee',   f:.300, lat: 22, rot:0, slick:1},
  {s:'pen',      f:.395, lat: 52, rot:-5},  {s:'chalk',    f:.455, lat:-44, rot:0},
  {s:'notebook', f:.535, lat: 50, rot:3},   {s:'paperclip',f:.605, lat:-42, rot:15},
  {s:'eraser',   f:.690, lat: 46, rot:-8},  {s:'screws',   f:.770, lat:-40, rot:70},
  {s:'pencil',   f:.850, lat: 50, rot:-4},  {s:'coffee',   f:.905, lat:-26, rot:90, slick:1}
];
const PUDDLES = [{f:.225, lat:-34, r:27}, {f:.500, lat:30, r:25}];
const PADS = [{f:.150, lat:-20}, {f:.350, lat:-14}, {f:.640, lat:22}, {f:.955, lat:10}];

const COLORS = [
  {name:'RED',   car:'carRed',   ico:'icoRed',   hex:'#f0402c'},
  {name:'BLUE',  car:'carBlue',  ico:'icoBlue',  hex:'#4a9cf4'},
  {name:'GREEN', car:'carGreen', ico:'icoGreen', hex:'#52c23a'},
  {name:'YELLOW',car:'carYellow',ico:'icoYellow',hex:'#ffc42e'}
];


/* ======================================================================
   The game instance. createGetAhead starts it; destroy() stops it and removes every listener.
   ====================================================================== */
export function createGetAhead({ canvas, els, sheetUrl, onEvent = () => {} }){
const listeners=[];
function on(t,type,fn,opt){ if(!t) return; t.addEventListener(type,fn,opt); listeners.push([t,type,fn,opt]); }
/* ======================================================================
   2. HELPERS
   ====================================================================== */
const $ = id => els[id];
const TAU = Math.PI*2;
const clamp = (v,a,b) => v<a?a:v>b?b:v;
const lerp = (a,b,t) => a+(b-a)*t;
const mod = (a,n) => ((a%n)+n)%n;
const angDiff = (a,b) => mod(a-b+Math.PI,TAU)-Math.PI;
const rnd = (a,b) => a+Math.random()*(b-a);
function mk(w,h){ const c=document.createElement('canvas'); c.width=Math.max(1,Math.round(w)); c.height=Math.max(1,Math.round(h)); return c; }
function ctxOf(c,smooth){ const g=c.getContext('2d'); g.imageSmoothingEnabled=!!smooth; if(smooth) g.imageSmoothingQuality='high'; return g; }

/* ---- 5x7 bitmap font: each glyph is 7 base-32 digits, one per row ---- */
const FONT = {A:'ehhvhhh',B:'uhhuhhu',C:'ehggghe',D:'uhhhhhu',E:'vgguggv',F:'vgguggg',G:'ehgnhhf',H:'hhhvhhh',I:'e44444e',
  J:'72222ic',K:'hikokih',L:'ggggggv',M:'hrllhhh',N:'hhpljhh',O:'ehhhhhe',P:'uhhuggg',Q:'ehhhlid',R:'uhhukih',S:'fgge11u',
  T:'v444444',U:'hhhhhhe',V:'hhhhha4',W:'hhhllla',X:'hha4ahh',Y:'hhha444',Z:'v1248gv',0:'ehjlphe',1:'4c4444e',2:'eh1248v',
  3:'v2421he',4:'26aiv22',5:'vgu11he',6:'68guhhe',7:'v124888',8:'ehhehhe',9:'ehhf12c','!':'4444404','.':'00000cc',
  ',':'0000c48',':':'0cc0cc0','/':'01248g0','-':'000v000',"'":'c480000','(':'2488842',')':'8422248','+':'044v440',
  '?':'eh12404','<':'2488842','>':'8421248'};
const textW = (s,k=1) => (s.length*6-1)*k;
function glyphs(g,s,x,y,k,color){
  for(let i=0;i<s.length;i++){
    const d=FONT[s[i]]; if(!d) continue;
    for(let r=0;r<7;r++){
      const bits=parseInt(d[r],32); if(!bits) continue;
      g.fillStyle=typeof color==='string'?color:color[r];
      // merge horizontal runs into one rect
      for(let c=0;c<5;c++) if(bits>>(4-c)&1){ let n=1; while(c+n<5&&(bits>>(4-c-n)&1)) n++; g.fillRect(x+(i*6+c)*k,y+r*k,n*k,k); c+=n; }
    }
  }
}
/* Text with outline. align: 0 left, .5 centre, 1 right. Static strings are cached. */
const textCache = new Map();
function text(g,s,x,y,k=1,color='#fff2d8',align=0,outline='#1b100b'){
  s=String(s).toUpperCase();
  const key=s+'|'+k+'|'+color+'|'+outline, o=Math.max(1,Math.floor(k/2)+(k>3?1:0));
  let c=textCache.get(key);
  if(!c){
    c=mk(textW(s,k)+o*2,7*k+o*3); const t=ctxOf(c);
    for(const [dx,dy] of [[0,0],[1,0],[2,0],[0,1],[2,1],[0,2],[1,2],[2,2],[0,3],[1,3],[2,3]]) glyphs(t,s,dx*o,dy*o,k,outline);
    glyphs(t,s,o,o,k,color);
    if(textCache.size>300) textCache.clear();
    textCache.set(key,c);
  }
  g.drawImage(c,Math.round(x-textW(s,k)*align-o),Math.round(y-o));
}
const GOLD=['#fff6b8','#ffec7a','#ffdc4a','#ffc42e','#ffa51e','#f9831a','#e8611a'];
const ICE =['#ffffff','#f4fbff','#d6f0ff','#a9dcff','#7cc4fb','#55a8f0','#3f8ee0'];

/* ======================================================================
   3. SPRITE SHEET: key out magenta, slice, trim, fall back if missing
   ====================================================================== */
const ART = {};           // name -> small canvas, a quarter of the sheet size
let usedFallback = [];

function keyMagenta(img){
  const sc=Math.min(1,3072/Math.max(img.width,img.height));
  const c=mk(img.width*sc,img.height*sc), g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(img,0,0,c.width,c.height);
  const id=g.getImageData(0,0,c.width,c.height), p=id.data;
  for(let i=0;i<p.length;i+=4){
    const r=p[i],gr=p[i+1],b=p[i+2], m=Math.min(r,b)-gr;   // "magenta-ness"
    if(m>25 && Math.abs(r-b)<80){
      if(m>90) p[i+3]=0;                                    // background
      else { p[i]=r-m; p[i+2]=b-m; }                        // remove pink fringe
    }
  }
  g.putImageData(id,0,0);
  return c;
}
/* Skid marks are see-through on the sheet: turn darkness into alpha */
function keySkid(img,box){
  const c=mk(box[2],box[3]), g=c.getContext('2d',{willReadFrequently:true}), kx=img.width/SHEET_BASE, ky=img.height/SHEET_BASE;
  g.drawImage(img,box[0]*kx,box[1]*ky,box[2]*kx,box[3]*ky,0,0,c.width,c.height);
  const id=g.getImageData(0,0,c.width,c.height), p=id.data; let n=0;
  for(let i=0;i<p.length;i+=4){ const a=p[i+3]?clamp((235-p[i])*1.5,0,255):0; if(a>120) n++; p[i]=24;p[i+1]=15;p[i+2]=12;p[i+3]=a; }
  g.putImageData(id,0,0);
  const f=n/(c.width*c.height);
  return f>.03&&f<.9 ? c : null;
}
function hardAlpha(c){
  const g=c.getContext('2d'), id=g.getImageData(0,0,c.width,c.height), p=id.data;
  for(let i=3;i<p.length;i+=4) p[i]=p[i]>115?255:0;
  g.putImageData(id,0,0); return c;
}
function shrink(src,sx,sy,sw,sh,w,h){           // two-step box-like reduction
  const a=mk(w*2,h*2); ctxOf(a,1).drawImage(src,sx,sy,sw,sh,0,0,a.width,a.height);
  const b=mk(w,h);     ctxOf(b,1).drawImage(a,0,0,b.width,b.height); return b;
}
function slice(keyed,name){
  const [bx,by,bw,bh]=SPRITES[name], kx=keyed.width/SHEET_BASE, ky=keyed.height/SHEET_BASE;
  if(name[0]==='t') return shrink(keyed,bx*kx,by*ky,bw*kx,bh*ky,bw/4,bh/4);
  const x=Math.max(0,Math.floor((bx-SLICE_PAD)*kx)), y=Math.max(0,Math.floor((by-SLICE_PAD)*ky));
  const w=Math.min(keyed.width-x,Math.ceil((bw+SLICE_PAD*2)*kx)), h=Math.min(keyed.height-y,Math.ceil((bh+SLICE_PAD*2)*ky));
  if(w<4||h<4) return null;
  const p=keyed.getContext('2d').getImageData(x,y,w,h).data;
  const col=new Uint16Array(w), row=new Uint16Array(h); let n=0;
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) if(p[(j*w+i)*4+3]>128){ col[i]++; row[j]++; n++; }
  const fill=n/(w*h); if(fill<.05||fill>.97) return null;   // empty, or background was never removed
  let x0=0,x1=w-1,y0=0,y1=h-1;
  while(col[x0]<2&&x0<x1)x0++; while(col[x1]<2&&x1>x0)x1--; while(row[y0]<2&&y0<y1)y0++; while(row[y1]<2&&y1>y0)y1--;
  const tw=x1-x0+1, th=y1-y0+1;
  const out=hardAlpha(shrink(keyed,x+x0,y+y0,tw,th,tw/kx/4,th/ky/4));
  if(/^(smoke|sparkle)/.test(name)){          // tiny debris picks up pink from the background: drop it
    const g=out.getContext('2d'),id=g.getImageData(0,0,out.width,out.height),q=id.data;
    for(let i=0;i<q.length;i+=4) if(q[i+2]>q[i+1]+12) q[i+3]=0;
    g.putImageData(id,0,0);
  }
  return out;
}
/* Simple drawn stand-ins, used for any slice that fails */
function fallback(name){
  const [, , bw,bh]=SPRITES[name], w=Math.round(bw/4), h=Math.round(bh/4), c=mk(w,h), g=ctxOf(c);
  const R=(col,x,y,a,b)=>{ g.fillStyle=col; g.fillRect(Math.round(x*w),Math.round(y*h),Math.ceil(a*w),Math.ceil(b*h)); };
  const O=(col,x,y,r)=>{ g.fillStyle=col; g.beginPath(); g.arc(x*w,y*h,r*Math.min(w,h),0,TAU); g.fill(); };
  const hue=/Red/.test(name)?'#d8281c':/Blue/.test(name)?'#2f74d0':/Green/.test(name)?'#3b9a28':'#f0a81c';
  if(/^car/.test(name)){ R('#222',0,.14,1,.2);R('#222',0,.68,1,.2);R(hue,.1,0,.8,1);R('#fff2d8',.42,0,.16,1);R('#28323c',.22,.33,.56,.13);R('#28323c',.25,.66,.5,.14);R('#ffe98a',.16,.06,.14,.07);R('#ffe98a',.7,.06,.14,.07); }
  else if(/^boat/.test(name)){ g.fillStyle='#bfe6f7';g.fillRect(0,h*.8,w,h*.2);g.fillStyle=hue;g.beginPath();g.moveTo(w/2,0);g.lineTo(w*.8,h*.35);g.lineTo(w*.76,h*.85);g.lineTo(w*.24,h*.85);g.lineTo(w*.2,h*.35);g.fill();R('#5a1a10',.32,.42,.36,.3); }
  else if(/^ico/.test(name)){ O(hue,.3,.5,.48);R('#222',.3,.35,.25,.25);g.fillStyle=hue;g.beginPath();g.moveTo(w*.7,0);g.lineTo(w,h/2);g.lineTo(w*.7,h);g.fill(); }
  else if(name==='tWood'||name==='tEdge'){ R(name==='tWood'?'#d67a2e':'#54402f',0,0,1,1);for(let i=0;i<4;i++)R(name==='tWood'?'#9c4f18':'#33261c',0,i/4,1,.012);if(name==='tEdge')R('#e4ddd0',.415,0,.18,1); }
  else if(name==='tMat'){ R('#1a66a8',0,0,1,1);R('#2489cc',.05,.05,.9,.9); }
  else if(name==='tWater'){ R('#328ac2',0,0,1,1);R('#64b4d2',.3,0,.35,1);R('#d4f0f8',0,0,.38,1);for(let i=0;i<9;i++)O('#8fd0e8',.05+.3*((i*37%10)/10),i/9,.05); }
  else if(name==='pencil'||name==='pen'){ R(name==='pencil'?'#3b9a38':'#c8201c',.15,.1,.7,.8);R('#e4b878',.05,.3,.1,.4);R('#e88a98',.88,.1,.12,.8); }
  else if(name==='eraser'){ R('#e87f86',0,.35,1,.65);R('#f4f0ea',0,0,1,.36); }
  else if(name==='notebook'){ R('#f2ecdc',.25,0,.75,1);for(let i=0;i<6;i++)R('#777f88',0,.06+i*.155,.5,.05); }
  else if(name==='screws'){ O('#8f9aa4',.2,.3,.25);R('#6e7780',.16,.4,.08,.5);O('#8f9aa4',.55,.2,.2);R('#6e7780',.52,.2,.07,.6);O('#8f9aa4',.85,.6,.2); }
  else if(name==='paperclip'){ g.strokeStyle='#aab4be';g.lineWidth=2;g.strokeRect(2,2,w-4,h-4);g.strokeRect(w*.25,h*.3,w*.6,h*.4); }
  else if(name==='coffee'){ g.strokeStyle='#6a3216';g.lineWidth=3;g.beginPath();g.arc(w*.42,h*.36,w*.38,0,TAU);g.stroke();O('#4a200e',.66,.7,.22); }
  else if(name==='chalk'){ g.strokeStyle='#f6f2ea';g.lineWidth=8;g.beginPath();g.moveTo(w*.5,h*.36);g.lineTo(w*.92,h*.06);g.stroke();R('#e4ddd0',.38,.55,.18,.45); }
  else if(name==='skid'){ R('rgba(24,15,12,.8)',0,.3,1,.12);R('rgba(24,15,12,.8)',0,.8,1,.12); }
  else if(/^smoke/.test(name)){ O('#8f8a84',.5,.5,.48);O(name==='smoke1'?'#b8b2aa':'#ffb050',.5,.5,.3);if(name==='smoke3')O('#fff2d0',.5,.5,.2); }
  else { g.fillStyle='#ffe27a';g.beginPath();for(let i=0;i<8;i++){const r=i%2?.12:.5,a=i*TAU/8;g.lineTo(w/2+Math.sin(a)*r*w,h/2-Math.cos(a)*r*h);}g.fill(); }
  return c;
}
/* Pre-rotated frames keep rotated sprites crisp and cheap */
const FRAMES=64;
function bake(src,scale){
  const w=src.width*scale,h=src.height*scale,size=Math.ceil(Math.hypot(w,h))+4, out={size,img:[],shadow:[]};
  for(let i=0;i<FRAMES;i++){
    const c=mk(size,size), g=c.getContext('2d',{willReadFrequently:true}); g.imageSmoothingEnabled=true;
    g.translate(size/2,size/2); g.rotate(i/FRAMES*TAU); g.drawImage(src,-w/2,-h/2,w,h); hardAlpha(c);
    const s=mk(size,size), q=ctxOf(s); q.drawImage(c,0,0); q.globalCompositeOperation='source-in'; q.fillStyle='rgba(20,8,4,.42)'; q.fillRect(0,0,size,size);
    out.img.push(c); out.shadow.push(s);
  }
  return out;
}
const frameOf = heading => mod(Math.round((heading+Math.PI/2)/TAU*FRAMES),FRAMES);
const SPIN = {};
function buildArt(img){            // img may be null: everything is then drawn in code
  usedFallback=[];
  let keyed=null;
  if(img){ try{ keyed=keyMagenta(img); }catch(e){ console.warn('Sprite sheet could not be read',e); } }
  for(const name in SPRITES){
    let c=null;
    if(keyed){ try{ c=name==='skid'?keySkid(img,SPRITES.skid):slice(keyed,name); }catch(e){ console.warn('slice',name,e); } }
    if(!c){ c=fallback(name); usedFallback.push(name); }
    ART[name]=c;
  }
  // nearly nothing matched: this is not a Get Ahead! sheet, so don't trust its tiles either
  if(usedFallback.length>15) for(const n of ['tWood','tMat','tEdge','tWater']) if(!usedFallback.includes(n)){ ART[n]=fallback(n); usedFallback.push(n); }
  if(usedFallback.length) console.info('Drawn in code instead of sliced:',usedFallback.join(', '));
  for(const n of ['carRed','carBlue','carGreen','carYellow']) SPIN[n]=bake(ART[n],CAR_SCALE);
  for(const n of ['boatRed','boatBlue']) SPIN[n]=bake(ART[n],CAR_SCALE);
  // one short, nearly straight piece of tyre mark, pre-shrunk to wheel size
  const s=ART.skid, m=mk(12,4); ctxOf(m,1).drawImage(s,s.width*.12,s.height*.24,s.width*.2,s.height*.24,0,0,12,4); ART.mark=m;
}

/* ======================================================================
   4. TRACK: smooth centre line + everything baked into one big canvas
   ====================================================================== */
const T = {x:[],y:[],tx:[],ty:[],k:[],n:0,step:6,len:0};
(function buildPath(){
  const P=PATH,N=P.length,raw=[];
  for(let i=0;i<N;i++){
    const a=P[(i+N-1)%N],b=P[i],c=P[(i+1)%N],d=P[(i+2)%N];
    for(let j=0;j<80;j++){ const t=j/80,t2=t*t,t3=t2*t, f=q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t2+(3*b[q]-a[q]-3*c[q]+d[q])*t3); raw.push([f(0),f(1)]); }
  }
  const L=[0]; for(let i=0;i<raw.length;i++){ const a=raw[i],b=raw[(i+1)%raw.length]; L.push(L[i]+Math.hypot(b[0]-a[0],b[1]-a[1])); }
  T.len=L[raw.length]; T.n=Math.round(T.len/6); T.step=T.len/T.n;
  let j=0;
  for(let i=0;i<T.n;i++){ const s=i*T.step; while(L[j+1]<s)j++; const u=(s-L[j])/(L[j+1]-L[j]),a=raw[j],b=raw[(j+1)%raw.length]; T.x.push(lerp(a[0],b[0],u)); T.y.push(lerp(a[1],b[1],u)); }
  for(let i=0;i<T.n;i++){ const a=mod(i-2,T.n),b=(i+2)%T.n,dx=T.x[b]-T.x[a],dy=T.y[b]-T.y[a],l=Math.hypot(dx,dy); T.tx.push(dx/l); T.ty.push(dy/l); }
  const k=[]; for(let i=0;i<T.n;i++){ const b=(i+1)%T.n; k.push((T.tx[i]*T.ty[b]-T.ty[i]*T.tx[b])/T.step); }
  for(let i=0;i<T.n;i++){ let s=0; for(let q=-12;q<=12;q++) s+=k[mod(i+q,T.n)]; T.k.push(s/25); }
})();
/* Track coordinates -> world. lat is positive to the right of travel. */
function at(i,lat){ i=mod(Math.round(i),T.n); return {x:T.x[i]-T.ty[i]*lat, y:T.y[i]+T.tx[i]*lat, a:Math.atan2(T.ty[i],T.tx[i]), i}; }
const inMat=(x,y)=>x>MAT.x&&x<MAT.x+MAT.w&&y>MAT.y&&y<MAT.y+MAT.h;

let worldImg=null, miniImg=null;
const solids=[], slicks=[], puddles=[], pads=[];
/* Collision capsules in quarter-size art px, from the sprite centre */
function capsuleFor(name){
  const c=ART[name], w=c.width,h=c.height;
  if(name==='chalk') return [w*.02,-h*.13,w*.4,-h*.42,5];
  if(name==='screws') return [-w*.28,0,w*.28,0,h*.42];
  const r=Math.min(w,h)*.46; return w>h?[-w/2+r,0,w/2-r,0,r]:[0,-h/2+r,0,h/2-r,r];
}
function placeHazards(){
  solids.length=slicks.length=puddles.length=pads.length=0;
  for(const p of PROPS){
    const q=at(p.f*T.n,p.lat); q.s=p.s; q.lat=p.lat; q.rot=q.a+p.rot*Math.PI/180;
    if(p.s==='eraser'||p.s==='notebook') q.rot+=Math.PI/2;
    if(p.slick){ q.r=24; slicks.push(q); continue; }
    const [x1,y1,x2,y2,r]=capsuleFor(p.s), c=Math.cos(q.rot), s=Math.sin(q.rot);
    q.x1=q.x+x1*c-y1*s; q.y1=q.y+x1*s+y1*c; q.x2=q.x+x2*c-y2*s; q.y2=q.y+x2*s+y2*c; q.r=r;
    // sideways extent on the road, so the AI can steer around it
    const l=(x,y)=>-(x-q.x)*T.ty[q.i]+(y-q.y)*T.tx[q.i]+p.lat, a=l(q.x1,q.y1), b=l(q.x2,q.y2);
    q.lo=Math.min(a,b)-r; q.hi=Math.max(a,b)+r; q.half=Math.hypot(q.x2-q.x1,q.y2-q.y1)/2+r;
    solids.push(q);
  }
  for(const p of PUDDLES) puddles.push(Object.assign(at(p.f*T.n,p.lat),{r:p.r,lat:p.lat}));
  for(const p of PADS)    pads.push(Object.assign(at(p.f*T.n,p.lat),{lat:p.lat}));
}
function mirrorTile(src,sx,sw){          // mirrored copy hides the left/right seam
  const h=src.height,c=mk(sw*2,h),g=ctxOf(c);
  g.drawImage(src,sx,0,sw,h,0,0,sw,h); g.translate(sw*2,0); g.scale(-1,1); g.drawImage(src,sx,0,sw,h,0,0,sw,h); return c;
}
function roadPath(g){ g.beginPath(); for(let i=0;i<T.n;i++) g.lineTo(T.x[i],T.y[i]); g.closePath(); }
/* Wrap a vertical strip of a tile along a closed curve */
function ribbon(g,tile,sx,sw,pts,width,offset){
  let v=0;
  for(let i=0;i<pts.length;i++){
    const a=pts[i],b=pts[(i+1)%pts.length],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy); if(l<.01) continue;
    const ux=dx/l,uy=dy/l;
    for(let s=0;s<l;s+=1){ g.setTransform(-uy,ux,ux,uy,a[0]+ux*s,a[1]+uy*s); g.drawImage(tile,sx,Math.floor(v)%tile.height,sw,1,offset,-.6,width,2.2); v+=1; }
  }
  g.setTransform(1,0,0,1,0,0);
}
function water(g,cx,cy,rx,ry,foam){
  const pts=[],n=Math.round((rx+ry)*.9);
  for(let i=0;i<n;i++){ const a=i/n*TAU,w=1+.05*Math.sin(a*3+1)+.035*Math.sin(a*5); pts.push([cx+Math.cos(a)*rx*w,cy+Math.sin(a)*ry*w]); }
  const t=ART.tWater,x0=Math.floor(t.width*WATER_DEEP[0]),deep=mirrorTile(t,x0,Math.floor(t.width*WATER_DEEP[1])-x0);
  g.save(); g.shadowColor='rgba(10,5,2,.6)'; g.shadowBlur=5; g.beginPath(); pts.forEach(p=>g.lineTo(p[0],p[1])); g.closePath(); g.fillStyle=g.createPattern(deep,'repeat'); g.fill(); g.restore();
  ribbon(g,t,0,t.width,pts,foam,0);
}
function drawProp(g,name,x,y,rot,scale=1,shadow=3){
  const c=ART[name],w=c.width*scale,h=c.height*scale;
  if(shadow){ const s=mk(c.width,c.height),q=ctxOf(s); q.drawImage(c,0,0); q.globalCompositeOperation='source-in'; q.fillStyle='rgba(20,8,4,.4)'; q.fillRect(0,0,s.width,s.height);
    g.save(); g.translate(x+shadow,y+shadow); g.rotate(rot); g.drawImage(s,-w/2,-h/2,w,h); g.restore(); }
  g.save(); g.translate(x,y); g.rotate(rot); g.drawImage(c,-w/2,-h/2,w,h); g.restore();
}
function buildWorld(){
  placeHazards();
  const W=WORLD.w,H=WORLD.h,c=mk(W,H),g=ctxOf(c), eW=ART.tEdge.width;
  // dark desk planks (off-road)
  const dark=mirrorTile(ART.tEdge,Math.floor(eW*EDGE_WOOD[0]),Math.floor(eW*(EDGE_WOOD[1]-EDGE_WOOD[0])));
  g.fillStyle=g.createPattern(dark,'repeat'); g.fillRect(0,0,W,H);
  // blue desk mat: nine-slice frame with a tiled middle
  const m=ART.tMat,b=6,mw=m.width,mh=m.height; g.fillStyle='rgba(12,6,3,.5)'; g.fillRect(MAT.x+5,MAT.y+6,MAT.w,MAT.h);
  const mid=mk((mw-2*b)*2,(mh-2*b)*2),q=ctxOf(mid),iw=mw-2*b,ih=mh-2*b;
  for(const [fx,fy] of [[1,1],[-1,1],[1,-1],[-1,-1]]){ q.setTransform(fx,0,0,fy,fx<0?iw*2:0,fy<0?ih*2:0); q.drawImage(m,b,b,iw,ih,0,0,iw,ih); }
  g.save(); g.translate(MAT.x,MAT.y); g.fillStyle=g.createPattern(mid,'repeat'); g.fillRect(b,b,MAT.w-2*b,MAT.h-2*b);
  const X=[[0,b,0,b],[b,iw,b,MAT.w-2*b],[mw-b,b,MAT.w-b,b]],Y=[[0,b,0,b],[b,ih,b,MAT.h-2*b],[mh-b,b,MAT.h-b,b]];
  X.forEach((u,i)=>Y.forEach((v,j)=>{ if(i!==1||j!==1) g.drawImage(m,u[0],v[0],u[1],v[1],u[2],v[2],u[3],v[3]); })); g.restore();
  // infield spill and loose stationery (scenery only)
  water(g,POND.x,POND.y,POND.rx,POND.ry,64);
  const decor=[['notebook',470,480,.12,1.9],['pencil',430,1035+80,0,0],['pen',700,1090,-.25,1.7],['pencil',1010,1085,.12,1.7],['coffee',1290,1080,.4,1.5],
    ['eraser',1490,1130,1.1,1.5],['screws',620,930,.5,1.3],['paperclip',850,985,.6,1.4],['chalk',1120,330,.2,1.8],['pen',1090,590,1.35,1.7],
    ['paperclip',1230,170,-.4,1.4],['coffee',1000,150,2,1.3],['screws',120,1290,1,1.4],['pencil',95,960,1.5,1.5],['eraser',2110,130,.5,1.4],['paperclip',2090,1370,.8,1.4],['screws',1230,480,2.2,1.2]];
  for(const [s,x,y,r,k] of decor) if(k) drawProp(g,s,x,y,r,k,s==='coffee'?0:5);
  // road
  g.lineJoin='round';
  g.save(); g.translate(3,4); roadPath(g); g.strokeStyle='rgba(12,6,3,.45)'; g.lineWidth=(ROAD+EDGE_W)*2+4; g.stroke(); g.restore();
  g.save(); g.beginPath(); g.rect(0,0,W,H); g.rect(MAT.x,MAT.y,MAT.w,MAT.h); g.clip('evenodd');
  roadPath(g); g.strokeStyle=g.createPattern(mirrorTile(ART.tWood,0,ART.tWood.width),'repeat'); g.lineWidth=ROAD*2+4; g.stroke(); g.restore();
  g.save(); g.beginPath(); g.rect(MAT.x,MAT.y,MAT.w,MAT.h); g.clip(); roadPath(g); g.strokeStyle='#2f97d8'; g.lineWidth=ROAD*2+4; g.stroke();
  g.globalAlpha=.55; g.translate(MAT.x,MAT.y); g.strokeStyle=g.createPattern(mid,'repeat'); g.translate(-MAT.x,-MAT.y); roadPath(g); g.stroke(); g.restore();
  // cracked white border on both sides
  const lx=Math.round(eW*EDGE_LINE[0]),lw=Math.round(eW*(EDGE_LINE[1]-EDGE_LINE[0]));
  for(const side of [-1,1]){ const pts=[]; for(let i=0;i<T.n;i++){ const p=at(i,side*(ROAD+EDGE_W/2)); pts.push([p.x,p.y]); } ribbon(g,ART.tEdge,lx,lw,pts,EDGE_W,-EDGE_W/2); }
  // chequered finish line
  const f=at(0,0); g.save(); g.translate(f.x,f.y); g.rotate(f.a); const sq=ROAD*2/16;
  for(let i=0;i<3;i++) for(let j=0;j<16;j++){ g.fillStyle=(i+j)&1?'#1f1712':'#f6f0e2'; g.fillRect(Math.round((i-1.5)*sq),Math.round(-ROAD+j*sq),Math.ceil(sq),Math.ceil(sq)); }
  // grid boxes
  g.fillStyle='rgba(246,240,226,.8)'; for(let i=0;i<4;i++){ const x=-GRID[i][0]+23,y=GRID[i][1]; g.fillRect(x,y-14,3,28); g.fillRect(x-10,y-14,10,2); g.fillRect(x-10,y+12,10,2); }
  g.restore();
  for(const s of slicks) drawProp(g,s.s,s.x,s.y,s.rot,1.05,0);
  for(const p of puddles) water(g,p.x,p.y,p.r*1.15,p.r*.95,p.r*.62);
  for(const s of solids) drawProp(g,s.s,s.x,s.y,s.rot);
  // darken the rim of the desk
  g.strokeStyle='rgba(12,6,3,.55)'; g.lineWidth=16; g.strokeRect(0,0,W,H);
  worldImg=c;
  // minimap
  const k=.042,mc=mk(W*k,H*k),mg=ctxOf(mc,1); mg.scale(k,k); mg.lineJoin='round'; roadPath(mg); mg.strokeStyle='#1b100b'; mg.lineWidth=190; mg.stroke(); mg.strokeStyle='#e8a35c'; mg.lineWidth=95; mg.stroke();
  mg.fillStyle='#fff'; mg.fillRect(f.x-14,f.y-60,28,120); miniImg=mc; miniImg.k=k;
}

/* ======================================================================
   5. GAME STATE
   ====================================================================== */
const GRID=[[48,-30],[84,30],[120,-30],[156,30]];   // [distance behind line, lateral]
const G={state:'title',t:0,time:0,count:0,choice:0,cars:[],player:null,parts:[],marks:[],cam:{x:0,y:0},shake:0,
  paused:false,toast:'',toastT:0,rank:4,wrong:0,finishT:0,best:null,newBest:false};
try{ G.best=parseFloat(localStorage.getItem('getahead.best'))||null; }catch(e){}

function makeCar(color,slot,isPlayer,skill){
  const p=at(-GRID[slot][0]/T.step,GRID[slot][1]);
  return {color,isPlayer,ai:!isPlayer,skill,x:p.x,y:p.y,a:p.a,vx:0,vy:0,idx:p.i,dist:-GRID[slot][0]/T.step,lat:GRID[slot][1],
    boost:0,spin:0,spinDir:1,hit:0,stuck:0,markD:0,puff:0,padCd:0,slick:0,finish:0,lane:GRID[slot][1]*.6,
    laneBias:rnd(-14,14),wob:rnd(0,TAU),likesPads:Math.random()<.6,rank:slot+1};
}
function setupRace(attract){
  G.cars=[]; G.parts=[]; G.marks=[]; G.time=0; G.shake=0; G.toastT=0; G.wrong=0; G.newBest=false; G.paused=false;
  const others=[0,1,2,3].filter(c=>c!==G.choice);
  others.forEach((c,i)=>G.cars.push(makeCar(c,i,false,AI_SKILL[i])));
  G.player=makeCar(G.choice,3,!attract,1); if(attract){ G.player.ai=true; G.player.skill=.95; }
  G.cars.push(G.player); G.rank=4;
  G.cam.x=G.player.x; G.cam.y=G.player.y;
}
function toTitle(){ setupRace(true); G.state='title'; G.t=0; }
function startRace(){ initAudio(); setupRace(false); onEvent('start',{car:COLORS[G.choice].name}); G.state='count'; G.count=3.6; G.t=0; G.beep=4; }

/* ======================================================================
   6. INPUT
   ====================================================================== */
const keys={}, touch={l:0,r:0,gas:0,drift:0};
const loaderOpen=()=>false;
on(window,'keydown',e=>{
  if(loaderOpen()||e.ctrlKey||e.metaKey||e.altKey) return;
  if(/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  if(e.repeat) return;
  keys[e.code]=1;
  const go=e.code==='Enter'||e.code==='NumpadEnter'||e.code==='Space';
  if(e.code==='KeyM') setMute(!muted);
  if(G.state==='title'){
    if(e.code==='ArrowLeft'||e.code==='KeyA') chooseCar(G.choice+3);
    else if(e.code==='ArrowRight'||e.code==='KeyD') chooseCar(G.choice+1);
    else if(go) startRace();
    return;
  }
  if(e.code==='KeyR'){ startRace(); return; }
  if(e.code==='KeyP'||e.code==='Escape'){ if(G.state==='finish') toTitle(); else G.paused=!G.paused; return; }
  if(G.paused&&e.code==='KeyT') toTitle();
  else if(G.paused&&e.code==='Enter') G.paused=false;
  else if(G.state==='finish'&&G.finishT>1.2&&e.code==='Enter') startRace();
});
on(window,'keyup',e=>{ keys[e.code]=0; });
function releaseAll(){ for(const k in keys) keys[k]=0; for(const k in touch) touch[k]=0; [els.tL,els.tR,els.tGas,els.tDrift].forEach(b=>b&&b.classList.remove('down')); }
on(window,'blur',releaseAll);
on(document,'visibilitychange',()=>{ if(document.hidden){ releaseAll(); if(G.state==='race'||G.state==='count') G.paused=true; } });
on(canvas,'contextmenu',e=>e.preventDefault()); on(els.touch,'contextmenu',e=>e.preventDefault());
function chooseCar(c){ c=mod(c,4); if(c===G.choice) return; G.choice=c; blip(520,.05); setupRace(true); }

let touchOn=false;
function enableTouch(){ touchOn=true; els.touch.dataset.on='1'; }
if(matchMedia('(pointer:coarse)').matches) enableTouch();
on(window,'pointerdown',e=>{ if(e.pointerType==='touch') enableTouch(); },true);
(function touchButtons(){
  const pad=$('steer'),set=(k,el,v)=>{ touch[k]=v?1:0; el.classList.toggle('down',!!v); };
  let steerId=null;
  const steer=e=>{ const r=pad.getBoundingClientRect(),left=e.clientX<r.left+r.width/2; set('l',$('tL'),left); set('r',$('tR'),!left); };
  on(pad,'pointerdown',e=>{ steerId=e.pointerId; pad.setPointerCapture(e.pointerId); steer(e); e.preventDefault(); });
  on(pad,'pointermove',e=>{ if(e.pointerId===steerId) steer(e); });
  const end=e=>{ if(e.pointerId!==steerId) return; steerId=null; set('l',$('tL'),0); set('r',$('tR'),0); };
  on(pad,'pointerup',end); on(pad,'pointercancel',end);
  for(const [id,k] of [['tGas','gas'],['tDrift','drift']]){ const el=$(id);
    on(el,'pointerdown',e=>{ el.setPointerCapture(e.pointerId); set(k,el,1); e.preventDefault(); });
    for(const n of ['pointerup','pointercancel']) on(el,n,()=>set(k,el,0)); }
})();
function playerInput(){
  const left=keys.ArrowLeft||keys.KeyA||touch.l, right=keys.ArrowRight||keys.KeyD||touch.r;
  const gas=keys.ArrowUp||keys.KeyW||touch.gas, hb=keys.Space||touch.drift;
  return {steer:(right?1:0)-(left?1:0), gas:gas?1:0, brake:(keys.ArrowDown||keys.KeyS||(touch.drift&&!touch.gas))?1:0, hb:hb?1:0};
}
const cv=canvas, ctx=cv.getContext('2d',{alpha:false});
let VW=640,VH=360,PX=1,HY=0;        // HY: room at the top left for the page's close button           // view size in game px, CSS px per game px
let carBoxes=[];
on(cv,'pointerdown',e=>{
  if(loaderOpen()) return;
  const x=e.clientX/PX,y=e.clientY/PX;
  if(G.paused){ G.paused=false; return; }
  if(G.state==='title'){
    for(const b of carBoxes) if(x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h){ if(b.i===G.choice) startRace(); else chooseCar(b.i); return; }
    startRace();
  } else if(G.state==='finish'&&G.finishT>1.2) startRace();
});

/* ======================================================================
   7. SOUND (tiny WebAudio synth, M to mute)
   ====================================================================== */
let AC=null,eng=null,master=null,muted=false;
function initAudio(){
  if(AC){ AC.resume&&AC.resume(); return; }
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)(); master=AC.createGain(); master.gain.value=muted?0:.5; master.connect(AC.destination);
    const o=AC.createOscillator(),o2=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();
    o.type='sawtooth'; o2.type='square'; f.type='lowpass'; f.frequency.value=500; g.gain.value=0; o.connect(f); o2.connect(f); f.connect(g); g.connect(master); o.start(); o2.start(); eng={o,o2,f,g};
  }catch(e){ AC=null; }
}
function setMute(m){ muted=m; if(master) master.gain.value=m?0:.5; toast(m?'SOUND OFF':'SOUND ON'); }
function blip(freq,dur,type='square',vol=.14,to){
  if(!AC) return; const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime; o.type=type; o.frequency.setValueAtTime(freq,t); if(to) o.frequency.exponentialRampToValueAtTime(to,t+dur);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+dur); o.connect(g); g.connect(master); o.start(); o.stop(t+dur);
}
function crash(v){
  if(!AC) return; const n=AC.sampleRate*.18|0,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*(1-i/n);
  const s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter(); f.type='lowpass'; f.frequency.value=1400; g.gain.value=clamp(v/600,.08,.4); s.buffer=b; s.connect(f); f.connect(g); g.connect(master); s.start();
}
function engineSound(){
  if(!eng) return; const p=G.player,on=!G.paused&&(G.state==='race'||G.state==='count')&&p&&!p.ai, sp=p?Math.hypot(p.vx,p.vy)/PHYS.max:0, t=AC.currentTime;
  const f=48+sp*105+(p&&p.boost>0?35:0); eng.o.frequency.setTargetAtTime(f,t,.04); eng.o2.frequency.setTargetAtTime(f*.5,t,.04); eng.f.frequency.setTargetAtTime(350+sp*700,t,.05); eng.g.gain.setTargetAtTime(on?.07+sp*.05:0,t,.06);
}
function toast(s){ G.toast=s; G.toastT=1.3; }

/* ======================================================================
   8. SIMULATION
   ====================================================================== */
function puff(x,y,kind,n=1,spread=40){
  for(let i=0;i<n;i++){ if(G.parts.length>220) G.parts.shift(); const a=rnd(0,TAU),s=rnd(.2,1)*spread;
    G.parts.push({x:x+rnd(-4,4),y:y+rnd(-4,4),vx:Math.cos(a)*s,vy:Math.sin(a)*s,s:kind,t:0,life:kind==='drop'?.4:rnd(.3,.6),k:rnd(.55,1)}); }
}
function aiInput(c,dt){
  const sp=Math.hypot(c.vx,c.vy);
  // racing line: lean to the inside of the coming bend, plus personal wobble
  const look=c.idx+14; c.wob+=dt*.7;
  let lane=clamp(T.k[mod(look+8,T.n)]*5200,-34,34)+c.laneBias+Math.sin(c.wob)*7;
  if(c.likesPads) for(const p of pads){ const d=mod(p.i-c.idx,T.n); if(d>0&&d<42) lane=p.lat; }
  for(const s of puddles){ const d=mod(s.i-c.idx,T.n); if(d<34&&Math.abs(lane-s.lat)<s.r+12) lane=s.lat+(s.lat>0?-1:1)*(s.r+16); }
  // swing wide around slower cars, then around solid props (props win)
  for(const o of G.cars){ if(o===c) continue; const d=o.dist-c.dist; if(d>0&&d<14&&Math.abs(o.lat-lane)<22&&Math.hypot(o.vx,o.vy)<sp-4) lane=o.lat+(o.lat>0?-26:26); }
  for(const s of solids){ const d=mod(s.i-c.idx+10,T.n)-10; if(d<38+s.half/T.step&&d>-s.half/T.step-3&&lane>s.lo-17&&lane<s.hi+17) lane=s.lat>0?s.lo-19:s.hi+19; }
  lane=clamp(lane,-ROAD+14,ROAD-14); c.lane+=clamp(lane-c.lane,-95*dt,95*dt);
  const tgt=at(c.idx+10+sp*.035,c.lane), diff=angDiff(Math.atan2(tgt.y-c.y,tgt.x-c.x),c.a);
  let kmax=0; for(let i=6;i<34;i+=4) kmax=Math.max(kmax,Math.abs(T.k[mod(c.idx+i,T.n)]));
  const want=Math.min(1e3,2.55/Math.max(kmax,.001));
  return {steer:clamp(diff*4,-1,1),gas:sp<want&&Math.abs(diff)<1.2?1:.25,brake:sp>want*1.12?1:0,hb:0};
}
function spinOut(c,time){ if(c.spin>0) return; c.spin=time; c.spinT=time; c.spinDir=Math.random()<.5?-1:1; }
function bump(c,v){ // shared feedback for any knock
  if(c.hit>0) return; c.hit=.25;
  puff(c.x,c.y,v>190?'smoke3':v>90?'smoke2':'smoke1',v>90?3:1,50);
  if(c.isPlayer&&G.state!=='title'){ G.shake=clamp(v/45,1,5); crash(v); }
}
function stepCar(c,inp,dt){
  const P=PHYS; c.hit-=dt; c.padCd-=dt; c.slick-=dt;
  if(c.spin>0){ c.spin-=dt; inp={steer:0,gas:0,brake:0,hb:1}; }
  let ca=Math.cos(c.a),sa=Math.sin(c.a), f=c.vx*ca+c.vy*sa, s=-c.vx*sa+c.vy*ca;
  const onEdge=Math.abs(c.lat)>ROAD-6; let top=P.max*c.skill, slip=c.slick>0||inMat(c.x,c.y), wet=false;
  if(c!==G.player&&G.state==='race') top*=1+clamp((G.player.dist-c.dist)*T.step/1500,-1,1)*RUBBER;
  for(const q of puddles) if((c.x-q.x)**2+(c.y-q.y)**2<q.r*q.r) wet=true;
  if(wet) top*=.5; if(onEdge) top*=.62;
  if(c.boost>0){ c.boost-=dt; top*=P.boostMul; }
  // throttle, brake, drag
  if(inp.gas&&f<top) f=Math.min(top,f+P.accel*(c.boost>0?2.4:1)*inp.gas*(1-.55*clamp(f/top,0,1))*dt);
  if(inp.brake){ if(f>0) f=Math.max(0,f-P.brake*dt); else f=Math.max(-P.reverse,f-P.accel*.7*dt); }
  if(inp.hb) f-=f*1.1*dt;
  if(f>top) f-=(f-top)*3.2*dt;
  if(!inp.gas) f-=f*P.drag*(inp.brake?0:1.6)*dt;
  // steering grows with speed, then eases off a little at the top
  const sp=Math.abs(f), auth=clamp(sp/85,0,1)*(1-.22*clamp(sp/P.max,0,1));
  c.a+=inp.steer*P.turn*auth*(inp.hb?1.4:1)*Math.sign(f||1)*dt;
  s*=Math.exp(-(inp.hb?P.gripDrift:slip?P.gripSlick:P.grip)*dt);
  // old heading for the velocity: turning the car makes it slide a touch
  c.vx=f*ca-s*sa; c.vy=f*sa+s*ca;
  c.x+=c.vx*dt; c.y+=c.vy*dt;
  c.slide=Math.abs(s);

  // where are we on the track?
  let best=1e9,bi=c.idx; for(let q=-8;q<=8;q++){ const i=mod(c.idx+q,T.n),d=(T.x[i]-c.x)**2+(T.y[i]-c.y)**2; if(d<best){best=d;bi=i;} }
  let d=bi-c.idx; if(d>T.n/2) d-=T.n; if(d<-T.n/2) d+=T.n; c.dist+=d; c.idx=bi;
  const nx=-T.ty[bi],ny=T.tx[bi]; c.lat=(c.x-T.x[bi])*nx+(c.y-T.y[bi])*ny;
  // outer edge: push back in, bounce, lose speed, nudge the nose along the track
  const lim=ROAD+3;
  if(Math.abs(c.lat)>lim){
    const side=Math.sign(c.lat), over=Math.abs(c.lat)-lim, vn=(c.vx*nx+c.vy*ny)*side;
    c.x-=nx*side*over; c.y-=ny*side*over; c.lat=side*lim;
    if(vn>0){ const k=1.45*vn*side; c.vx=(c.vx-nx*k)*(1-clamp(vn/900,0,.3)); c.vy=(c.vy-ny*k)*(1-clamp(vn/900,0,.3)); if(vn>35) bump(c,vn);
      const ta=Math.atan2(T.ty[bi],T.tx[bi]), e=angDiff(ta,c.a); if(Math.abs(e)<1.5) c.a+=e*clamp(vn/500,.02,.3); }
  }
  // solid props: nose and tail circles against capsules
  for(const o of solids){
    if(Math.abs(o.x-c.x)>95||Math.abs(o.y-c.y)>95) continue;
    for(const e of [10,-10]){
      const px=c.x+Math.cos(c.a)*e,py=c.y+Math.sin(c.a)*e,ax=o.x2-o.x1,ay=o.y2-o.y1,l=ax*ax+ay*ay,t=l?clamp(((px-o.x1)*ax+(py-o.y1)*ay)/l,0,1):0;
      let dx=px-o.x1-ax*t,dy=py-o.y1-ay*t,D=Math.hypot(dx,dy)||.01,R=o.r+9; if(D>=R) continue;
      dx/=D;dy/=D; c.x+=dx*(R-D); c.y+=dy*(R-D); const vn=-(c.vx*dx+c.vy*dy);
      if(vn>0){ c.vx=(c.vx+dx*vn*1.6)*.72; c.vy=(c.vy+dy*vn*1.6)*.72; if(vn>25) bump(c,vn+40); if(vn>130) spinOut(c,.55); }
    }
  }
  for(const o of slicks) if((c.x-o.x)**2+(c.y-o.y)**2<o.r*o.r) c.slick=.45;
  for(const o of pads) if(c.padCd<=0&&(c.x-o.x)**2+(c.y-o.y)**2<24*24){ c.boost=P.boostTime; c.padCd=1; puff(c.x,c.y,'sparkle',5,80); if(c.isPlayer&&G.state!=='title') blip(300,.35,'sawtooth',.12,1200); }

  // tyre marks and smoke
  const v=Math.hypot(c.vx,c.vy), skid=v>70&&(c.slide>62||(inp.hb&&v>90)||c.spin>0||(inp.brake&&f>140));
  c.markD+=v*dt;
  if(skid&&c.markD>7){ c.markD=0; const h=Math.atan2(c.vy,c.vx); for(const w of [-8,8]) G.marks.push({x:c.x-Math.cos(c.a)*11-Math.sin(c.a)*w,y:c.y-Math.sin(c.a)*11+Math.cos(c.a)*w,a:h,t:0}); if(G.marks.length>800) G.marks.splice(0,2); }
  c.puff-=dt;
  if(c.puff<=0){ const bx=c.x-Math.cos(c.a)*17,by=c.y-Math.sin(c.a)*17;
    if(c.boost>0){ puff(bx,by,'smoke2',1,18); c.puff=.05; } else if(wet&&v>40){ puff(c.x,c.y,'drop',3,90); c.puff=.05; } else if(skid){ puff(bx,by,'smoke1',1,18); c.puff=.07; } }
  // stuck rivals get put back on the road
  if(c.ai&&(G.state==='race'||G.state==='finish'||G.state==='title')){ c.stuck=v<22?c.stuck+dt:0; if(c.stuck>1.4){ const p=at(c.idx+8,0); c.x=p.x;c.y=p.y;c.a=p.a;c.lane=0;c.vx=c.vy=0;c.stuck=0;c.spin=0; } }
}
function carsCollide(dt){
  const C=G.cars;
  for(let i=0;i<C.length;i++) for(let j=i+1;j<C.length;j++){
    const a=C[i],b=C[j]; if(Math.abs(a.x-b.x)>44||Math.abs(a.y-b.y)>44) continue;
    let D=1e9,nx=0,ny=0;
    for(const e of [9,-9]) for(const q of [9,-9]){ const dx=b.x+Math.cos(b.a)*q-a.x-Math.cos(a.a)*e,dy=b.y+Math.sin(b.a)*q-a.y-Math.sin(a.a)*e,d=Math.hypot(dx,dy); if(d<D){D=d;nx=dx/(d||1);ny=dy/(d||1);} }
    const R=21; if(D>=R) continue; const o=(R-D)/2; a.x-=nx*o;a.y-=ny*o;b.x+=nx*o;b.y+=ny*o;
    const v=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny; if(v>0){ const k=v*.75; a.vx-=nx*k;a.vy-=ny*k;b.vx+=nx*k;b.vy+=ny*k; if(v>45){ bump(a,v); bump(b,v); } }
  }
}
function rankCars(){ const r=[...G.cars].sort((a,b)=>(a.finish&&b.finish)?a.finish-b.finish:a.finish?-1:b.finish?1:b.dist-a.dist); r.forEach((c,i)=>c.rank=i+1); return r; }

function update(dt){
  G.t+=dt; if(G.toastT>0) G.toastT-=dt; G.shake=Math.max(0,G.shake-dt*14);
  if(G.state==='count'){
    G.count-=dt; const n=Math.ceil(G.count); if(n<G.beep&&n<=3){ G.beep=n; if(n>0) blip(440,.14); }
    if(G.count<=0){ G.state='race'; G.t=0; blip(880,.45); }
  } else {
    if(G.state==='race'||G.state==='finish') G.time+=dt;
    if(G.state==='finish') G.finishT+=dt;
    for(const c of G.cars) stepCar(c,c.ai?aiInput(c,dt):playerInput(),dt);
    carsCollide(dt);
    const order=rankCars();
    if(G.state!=='title') for(const c of order) if(!c.finish&&c.dist>=LAPS*T.n){ c.finish=G.time+c.rank*1e-6; for(let i=0;i<3;i++) puff(c.x,c.y,'sparkle',4,120); if(c===G.player) playerDone(); }
    if(G.state==='race'){
      const p=G.player; if(p.rank<G.rank&&G.time>2) { toast(p.rank===1?'YOU ARE AHEAD!':'GETTING AHEAD!'); blip(660,.1); } G.rank=p.rank;
      const back=(p.vx*T.tx[p.idx]+p.vy*T.ty[p.idx])<-25&&Math.cos(p.a)*T.tx[p.idx]+Math.sin(p.a)*T.ty[p.idx]<-.2; G.wrong=back?G.wrong+dt:0;
    }
  }
  for(let i=G.parts.length-1;i>=0;i--){ const p=G.parts[i]; p.t+=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vx*=1-2.5*dt; p.vy*=1-2.5*dt; if(p.t>p.life) G.parts.splice(i,1); }
  for(const m of G.marks) m.t+=dt; while(G.marks.length&&G.marks[0].t>9) G.marks.shift();
  // camera looks ahead in the direction of travel
  const p=G.player, k=1-Math.exp(-5*dt); G.cam.x+=(p.x+p.vx*.28-G.cam.x)*k; G.cam.y+=(p.y+p.vy*.24-G.cam.y)*k;
}
function playerDone(){
  const p=G.player; rankCars(); G.state='finish'; G.finishT=0; p.ai=true; p.skill=.85; p.lane=p.lat;
  onEvent('finish',{rank:p.rank,time:+p.finish.toFixed(2)});
  if(!G.best||p.finish<G.best){ G.best=p.finish; G.newBest=true; try{ localStorage.setItem('getahead.best',p.finish.toFixed(3)); }catch(e){} }
  (p.rank===1?[523,659,784,1046]:[523,494,440]).forEach((f,i)=>setTimeout(()=>blip(f,.22),i*130));
}

/* ======================================================================
   9. RENDERING
   ====================================================================== */
const ORD=['1ST','2ND','3RD','4TH'];
function clock(t){ const cs=Math.floor(t*100+1e-6); return String(Math.floor(cs/6000)).padStart(2,'0')+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+'.'+String(cs%100).padStart(2,'0'); }
function resize(){
  const dpr=window.devicePixelRatio||1, w=Math.round(innerWidth*dpr), h=Math.round(innerHeight*dpr);
  // whole device pixels per game pixel keeps the art crisp
  const s=Math.max(1,w>h?Math.round(Math.min(w,h*1.78)/640):Math.round(w/390));
  VW=Math.ceil(w/s); VH=Math.ceil(h/s); PX=s/dpr; HY=Math.ceil(52/PX); cv.width=VW; cv.height=VH; cv.style.width=VW*PX+'px'; cv.style.height=VH*PX+'px'; ctx.imageSmoothingEnabled=false;
}
on(window,'resize',resize);
function sprite(set,heading,x,y,shadow){ const i=frameOf(heading),o=set.size/2; if(shadow) ctx.drawImage(set.shadow[i],Math.round(x-o+3),Math.round(y-o+4)); ctx.drawImage(set.img[i],Math.round(x-o),Math.round(y-o)); }
function box(x,y,w,h,a=.55){ ctx.fillStyle='rgba(27,16,11,'+a+')'; ctx.fillRect(x|0,y|0,w|0,h|0); }

function drawWorld(){
  const now=performance.now()/1000;
  let cx=clamp(G.cam.x-VW/2,0,Math.max(0,WORLD.w-VW)), cy=clamp(G.cam.y-VH/2,0,Math.max(0,WORLD.h-VH));
  if(VW>WORLD.w) cx=(WORLD.w-VW)/2; if(VH>WORLD.h) cy=(WORLD.h-VH)/2;
  if(G.shake>0&&!G.paused){ cx+=rnd(-1,1)*G.shake; cy+=rnd(-1,1)*G.shake; }
  cx=Math.round(cx); cy=Math.round(cy);
  ctx.fillStyle='#17100c'; ctx.fillRect(0,0,VW,VH); ctx.drawImage(worldImg,-cx,-cy);
  const seen=(x,y,m)=>x>cx-m&&x<cx+VW+m&&y>cy-m&&y<cy+VH+m;
  // toy boats circling the spill
  [['boatRed',0],['boatBlue',Math.PI]].forEach(([n,o])=>{ const a=now*.28+o,x=POND.x+Math.cos(a)*POND.rx*.42,y=POND.y+Math.sin(a)*POND.ry*.55; if(seen(x,y,40)) sprite(SPIN[n],Math.atan2(Math.cos(a)*POND.ry*.55,-Math.sin(a)*POND.rx*.42),x-cx,y-cy+Math.sin(now*3+o)); });
  // skid marks
  for(const m of G.marks) if(seen(m.x,m.y,10)){ ctx.globalAlpha=.75*clamp((9-m.t)/3,0,1); ctx.setTransform(Math.cos(m.a),Math.sin(m.a),-Math.sin(m.a),Math.cos(m.a),Math.round(m.x-cx),Math.round(m.y-cy)); ctx.drawImage(ART.mark,-5,-2,10,4); }
  ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=1;
  // boost pads: running chevrons under a pulsing sparkle
  for(const p of pads) if(seen(p.x,p.y,40)){
    ctx.save(); ctx.translate(Math.round(p.x-cx),Math.round(p.y-cy)); ctx.rotate(p.a);
    ctx.fillStyle='rgba(27,16,11,.6)'; ctx.fillRect(-25,-20,50,40); ctx.strokeStyle='#ffd23c'; ctx.lineWidth=2; ctx.strokeRect(-25,-20,50,40);
    for(let i=0;i<3;i++){ const on=Math.floor(now*9)%3===i; ctx.fillStyle=on?'#fff0a0':'#f58a1c'; const x=-20+i*13; ctx.beginPath(); ctx.moveTo(x,-14);ctx.lineTo(x+6,-14);ctx.lineTo(x+15,0);ctx.lineTo(x+6,14);ctx.lineTo(x,14);ctx.lineTo(x+9,0);ctx.fill(); }
    ctx.restore(); const s=ART.sparkle,k=1+.25*Math.sin(now*6+p.i),w=Math.round(s.width*k),h=Math.round(s.height*k); ctx.globalAlpha=.9; ctx.drawImage(s,Math.round(p.x-cx-w/2),Math.round(p.y-cy-h/2),w,h); ctx.globalAlpha=1;
  }
  // finish line twinkles
  for(const side of [-1,1]){ const p=at(0,side*(ROAD+6)); if(seen(p.x,p.y,20)&&Math.sin(now*5+side)>-.3) ctx.drawImage(ART.sparkle,Math.round(p.x-cx-11),Math.round(p.y-cy-12)); }
  const low=[...G.cars].sort((a,b)=>a.y-b.y);
  for(const c of low) if(seen(c.x,c.y,40)){ const extra=c.spin>0?c.spinDir*(c.spin/c.spinT)*TAU:0; sprite(SPIN[COLORS[c.color].car],c.a+extra,c.x-cx,c.y-cy,true); }
  for(const p of G.parts) if(seen(p.x,p.y,30)){
    const q=p.t/p.life; if(p.s==='drop'){ ctx.fillStyle=q<.5?'#e6f8ff':'#7cc4e4'; ctx.fillRect(Math.round(p.x-cx),Math.round(p.y-cy),2,2); continue; }
    const s=ART[p.s],k=p.k*(p.s==='sparkle'?1-q*.8:.6+q*.7),w=Math.ceil(s.width*k),h=Math.ceil(s.height*k); ctx.globalAlpha=1-q*q; ctx.drawImage(s,Math.round(p.x-cx-w/2),Math.round(p.y-cy-h/2),w,h); }
  ctx.globalAlpha=1;
  // marker over the player at the start
  if(G.state==='count'||(G.state==='race'&&G.time<1.5)){ const p=G.player; text(ctx,'YOU',p.x-cx,p.y-cy-34+Math.round(Math.sin(now*8)*2),1,'#ffd23c',.5); }
}
function drawHUD(){
  const order=rankCars(), p=G.player;
  box(6,6+HY,92,74); order.forEach((c,i)=>{ const y=11+HY+i*17, me=c===p; if(me){ ctx.fillStyle='rgba(255,210,60,.28)'; ctx.fillRect(8,y-3,88,17); }
    text(ctx,ORD[i],12,y+2,1,me?'#ffd23c':'#fff2d8'); ctx.drawImage(ART[COLORS[c.color].ico],34,y-1); text(ctx,me?'YOU':COLORS[c.color].name,59,y+2,1,COLORS[c.color].hex); });
  const lap=clamp(Math.floor(p.dist/T.n)+1,1,LAPS), R=VW-8; box(VW-110,6,104,45);
  text(ctx,'LAP '+lap+'/'+LAPS,R-3,11,2,lap===LAPS?'#ffd23c':'#fff2d8',1); text(ctx,clock(p.finish||G.time),R-3,34,1,'#fff2d8',1);
  if(G.best) text(ctx,'BEST '+clock(G.best),R-3,55,1,'#d8bf9d',1);
  // minimap
  const mx=VW-miniImg.width-12,my=72,k=miniImg.k; box(mx-6,my-4,miniImg.width+12,miniImg.height+8,.55); ctx.globalAlpha=.85; ctx.drawImage(miniImg,mx,my); ctx.globalAlpha=1;
  for(const c of [...order].reverse()){ const s=c===p?5:4,x=Math.round(mx+c.x*k-s/2),y=Math.round(my+c.y*k-s/2); ctx.fillStyle=c===p?'#fff':'#1b100b'; ctx.fillRect(x-1,y-1,s+2,s+2); ctx.fillStyle=COLORS[c.color].hex; ctx.fillRect(x,y,s,s); }
  if(G.state==='finish') return;
  if(p.boost>0) text(ctx,'BOOST!',VW/2,VH*.27,2,'#ffd23c',.5);
  else if(G.wrong>.7) text(ctx,'WRONG WAY',VW/2,VH*.27,3,'#ff6a4a',.5);
  else if(G.toastT>0) text(ctx,G.toast,VW/2,VH*.27,2,'#fff2d8',.5);
}
function drawTitle(){
  ctx.fillStyle='rgba(23,14,9,.62)'; ctx.fillRect(0,0,VW,VH);
  const k=clamp(Math.floor((VW-24)/60),4,8)-(VH<330?1:0), top=Math.max(20,Math.round(VH*(VH>VW?.16:.1)));
  text(ctx,'WISEWORLD',VW/2,top-12,1,'#d8bf9d',.5);
  text(ctx,'GET',VW/2-textW('GET AHEAD!',k)/2,top+6,k,ICE,0); text(ctx,'AHEAD!',VW/2+textW('GET AHEAD!',k)/2,top+6,k,GOLD,1);
  let y=top+7*k+22; text(ctx,'GET AHEAD! - RACE TO THE FINISH LINE',VW/2,y,1,'#fff2d8',.5);
  y+=24; text(ctx,'CHOOSE YOUR CAR',VW/2,y,1,'#ffd23c',.5); y+=16;
  const bw=clamp(Math.floor((VW-24)/4)-6,48,76), bh=88, total=bw*4+18; carBoxes=[];
  COLORS.forEach((c,i)=>{ const x=Math.round(VW/2-total/2+i*(bw+6)),on=i===G.choice; carBoxes.push({x,y,w:bw,h:bh,i}); box(x,y,bw,bh,on?.85:.55); ctx.strokeStyle=on?'#ffd23c':'#7d5236'; ctx.lineWidth=2; ctx.strokeRect(x+1,y+1,bw-2,bh-2);
    const a=ART[c.car]; ctx.globalAlpha=on?1:.6; ctx.drawImage(a,Math.round(x+bw/2-a.width/2),y+6+(on?Math.round(Math.abs(Math.sin(performance.now()/180))*-2):0)); ctx.globalAlpha=1; text(ctx,c.name,x+bw/2,y+bh-13,1,on?c.hex:'#b89a7c',.5); });
  y+=bh+16; const touchy=touchOn;
  if(performance.now()%1000<680) text(ctx,touchy?'TAP TO RACE':'PRESS ENTER TO RACE',VW/2,y,2,'#ffffff',.5);
  if(!touchy){ y+=26; const lines=VW>500?['ARROWS / WASD DRIVE   SPACE DRIFT   R RESTART   P PAUSE   M MUTE']:['ARROWS / WASD DRIVE   SPACE DRIFT','R RESTART   P PAUSE   M MUTE']; lines.forEach((s,i)=>text(ctx,s,VW/2,y+i*12,1,'#d8bf9d',.5)); }
}
function drawFinish(){
  const p=G.player,e=clamp(G.finishT/.4,0,1),won=p.rank===1; ctx.fillStyle='rgba(23,14,9,'+.6*e+')'; ctx.fillRect(0,0,VW,VH);
  const head=won?'YOU GOT AHEAD!':ORD[p.rank-1]+' PLACE', k=clamp(Math.floor((VW-24)/(head.length*6)),2,won?6:7);
  let y=Math.round(lerp(-60,VH*(VH>VW?.2:.13),1-(1-e)**3)); text(ctx,head,VW/2,y,k,won?GOLD:ICE,.5); y+=7*k+14;
  text(ctx,won?'1ST PLACE':'SO CLOSE. GET AHEAD NEXT TIME!',VW/2,y,won?2:1,'#fff2d8',.5); y+=won?24:18;
  text(ctx,'TIME '+clock(p.finish),VW/2,y,2,'#ffffff',.5); y+=20; if(G.newBest) text(ctx,'NEW BEST TIME!',VW/2,y,1,'#ffd23c',.5); y+=16;
  box(VW/2-95,y,190,76,.7); rankCars().forEach((c,i)=>{ const yy=y+6+i*17,me=c===p; text(ctx,ORD[i],VW/2-86,yy+3,1,me?'#ffd23c':'#fff2d8'); ctx.drawImage(ART[COLORS[c.color].ico],Math.round(VW/2-60),yy); text(ctx,me?'YOU':COLORS[c.color].name,VW/2-32,yy+3,1,COLORS[c.color].hex); text(ctx,c.finish?clock(c.finish):'RACING',VW/2+86,yy+3,1,'#fff2d8',1); });
  y+=92; if(G.finishT>1.2&&performance.now()%1000<680) text(ctx,'PRESS R / TAP TO RACE AGAIN',VW/2,y,VW>520?2:1,'#ffffff',.5);
}
function render(){
  drawWorld();
  if(G.state==='title'){ drawTitle(); return; }
  if(G.state!=='finish') drawHUD();
  if(G.state==='count'&&G.count<=3){ const n=Math.ceil(G.count),q=1-(n-G.count); text(ctx,String(n),VW/2,VH*.09,9+Math.round(q*3),GOLD,.5); }
  if(G.state==='race'&&G.time<.9) text(ctx,'GO!',VW/2,VH*.09,12,ICE,.5);
  if(G.state==='finish') drawFinish();
  if(G.paused){ ctx.fillStyle='rgba(23,14,9,.65)'; ctx.fillRect(0,0,VW,VH); text(ctx,'PAUSED',VW/2,VH/2-40,5,GOLD,.5); text(ctx,'P OR TAP TO RESUME',VW/2,VH/2+14,1,'#fff2d8',.5); text(ctx,'R RESTART   T TITLE',VW/2,VH/2+30,1,'#d8bf9d',.5); }
}

/* ======================================================================
   10. MAIN LOOP AND START-UP
   ====================================================================== */
const STEP=1/120; let last=0,acc=0,rafId=0,dead=false;
function frame(now){
  if(dead) return;
  rafId=requestAnimationFrame(frame);
  const dt=Math.min(.1,(now-last)/1000||0); last=now;
  if(!worldImg) return;
  if(!G.paused&&!loaderOpen()||G.state==='title'){ acc+=dt; while(acc>=STEP){ update(STEP); acc-=STEP; } }
  $('touch').style.visibility=(G.state==='count'||G.state==='race')&&!G.paused?'visible':'hidden';
  engineSound(); render();
}
function applySheet(img){ buildArt(img); buildWorld(); textCache.clear(); toTitle(); }
function loadImage(src){ return new Promise((ok,no)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=()=>no(new Error('not an image')); i.src=src; }); }

if(location.search.includes('debug=getahead')) window.__getahead={G,startRace,get fallback(){ return usedFallback; }}; // test hook
resize();
// The sprite sheet ships with the site. If it fails to load, every sprite is drawn in code.
loadImage(sheetUrl).then(img=>{ if(!dead) applySheet(img); },()=>{ if(!dead) applySheet(null); })
  .then(()=>{ if(!dead) rafId=requestAnimationFrame(frame); });

return {
  destroy(){
    dead=true; cancelAnimationFrame(rafId);
    for(const [t,type,fn,opt] of listeners) t.removeEventListener(type,fn,opt);
    try{ AC&&AC.close(); }catch(e){}
  }
};
}
