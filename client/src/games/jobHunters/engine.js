// Job Hunters: a WiseWorld survivors game. Survive 4 minutes of rejection emails, scam adverts
// and interview panels while your attacks fire on their own; every level up is a skill choice.
// Engine ported from the standalone HTML game (plain canvas + WebAudio, no libraries).
// The React page (JobHunters.jsx) owns the DOM; this file fills the menus and runs the arena.
// Tuning: enemy stats (baseHP, speeds...), skills (names, effects, pairs) and END (run length).
import { ATLAS } from './atlas.js'

export function createJobHunters({ root, canvas, sheetUrl, search = '', onEvent = () => {}, onJobs = () => {} }) {
 const $=id=>root.querySelector('#'+id),ctx=canvas.getContext('2d',{alpha:false});
 const listeners=[];
 function on(t,type,fn,opt){if(!t)return;t.addEventListener(type,fn,opt);listeners.push([t,type,fn,opt])}
 let dead=false;
 const low=navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4;
 const TAU=2*Math.PI,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),sq=x=>x*x;
 // Source rectangles in 2048 × 2048 design pixels. The atlas also accepts proportional resizes.
 const SPRITES={
  racer:[44,30,420,670],medic:[540,30,450,670],engineer:[1050,30,440,670],grad:[1560,30,440,670],
  mail:[46,740,406,340],folder:[500,730,330,360],trial:[855,730,375,340],scam:[1270,750,340,325],phone:[1660,750,325,340],panel:[650,1095,750,485],
  cv:[45,1595,185,195],coffee:[260,1595,160,195],token:[440,1595,175,195],rocket:[630,1595,190,195],speech:[826,1595,195,195],shield:[1040,1595,165,195],heal:[1230,1595,185,195],gear:[1430,1595,175,195],bolt:[1620,1595,180,195],lens:[1810,1595,205,195]
 };
 for(let i=0;i<8;i++)SPRITES['skill'+i]=[45+250*i,1810,210,210];
 const CITY={sky:[44,44,1960,464],city:[42,540,1964,482],road:[44,1080,1960,325],lamp:[60,1470,85,330],box:[456,1520,160,280],bench:[1575,1670,205,130],cones:[770,1690,230,110]};
 const FLOOR={floor:[1540,798,452,452],tiles:[1046,146,450,390],plant:[540,1440,195,335]};
 const heroes=['racer','medic','engineer','grad'], foes=['mail','folder','trial','scam','phone','panel','stapler','bot','clock'];
 const frames={};
 for(let i=0;i<12;i++){
  const y=i<4?0:i<8?704:1380;
  frames[i]=[512*(i%4),y,512,i<4?704:i<8?676:668];
 }
 class AssetLoader{
  constructor(){this.art={};this.urls={};this.shapes=false}
  // One atlas image (sprites.webp) holds every sprite; ATLAS says where each one is.
  async loadAtlas(url,map){
   const img=new Image();img.src=url;await img.decode();
   for(const k in map){
    const [x,y,w,h]=map[k],a=document.createElement('canvas');a.width=w;a.height=h;
    a.getContext('2d').drawImage(img,x,y,w,h,0,0,w,h);this.art[k]=a
   }
  }
  // Picture for the menus (the roster, skill cards, result pose), made once per sprite.
  url(k){
   if(!this.urls[k]&&this.art[k])this.urls[k]=this.art[k].toDataURL('image/webp',.92);
   return this.urls[k]
  }
  cache(){
   this.anim={};
   for(const k of heroes.concat(foes))this.anim[k]=Array.from({length:12},(_,i)=>this.art[k+i]||this.art[k])
  }
  get(k,f=0){return this.shapes?null:this.anim?.[k]?.[f]||this.art[k]}
 }
 class DailySeed{
  static today(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/London'}).format(new Date())}
  static valid(d){return /^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)}
  static mulberry32(seed){return ()=>{
   seed=(seed+0x6D2B79F5)|0;
   let t=Math.imul(seed^seed>>>15,1|seed);
   t^=t+Math.imul(t^t>>>7,61|t);
   return ((t^t>>>14)>>>0)/4294967296
  }}
 }
 class AudioManager{
  enabled=true;
  init(){try{this.c??=new (window.AudioContext||window.webkitAudioContext)();this.c.resume();
   if(!this.voices)this.voices=Array.from({length:5},()=>{let o=this.c.createOscillator(),g=this.c.createGain();o.type='square';g.gain.value=0;o.connect(g).connect(this.c.destination);o.start();return {o,g}})
  }catch{this.enabled=false}}
  play(i,hz,end,len=.08){
   if(!this.enabled||!this.voices)return;
   const v=this.voices[i],t=this.c.currentTime;
   if(v.until>t)return;v.until=t+len;
   v.o.frequency.setValueAtTime(hz,t);v.o.frequency.exponentialRampToValueAtTime(end,t+len);
   v.g.gain.setValueAtTime(i===0?.012:.032,t);v.g.gain.exponentialRampToValueAtTime(.0001,t+len)
  }
 }
 // Fixed slot indices keep grid links valid even when a query removes an entity.
 class ObjectPool{
  constructor(n){
   this.a=Array.from({length:n},(_,id)=>({id,on:false,x:0,y:0,vx:0,vy:0,k:0,r:0,hp:0,max:0,life:0,hit:0,speed:0,value:0,colour:'',phase:0,mask:new Int32Array(6)}));
   this.free=new Int16Array(n);this.reset()
  }
  reset(){this.n=0;for(let i=0;i<this.a.length;i++){this.free[i]=i;this.a[i].on=false}}
  take(x,y,k=0){if(this.n===this.a.length)return null;let a=this.a[this.free[this.n++]];a.on=true;a.x=x;a.y=y;a.k=k;a.hit=0;return a}
  drop(a){if(a.on){a.on=false;this.free[--this.n]=a.id}}
 }
 class SpatialGrid{
  constructor(pool){this.pool=pool;this.head=new Int16Array(32*32);this.next=new Int16Array(pool.a.length);this.out=new Array(pool.a.length)}
  build(){
   this.head.fill(-1);
   for(let i=0;i<this.pool.a.length;i++){
    const a=this.pool.a[i];if(!a.on)continue;
    const key=(a.x>>6)+32*(a.y>>6);this.next[i]=this.head[key];this.head[key]=i
   }
  }
  near(x,y,r){
   let n=0;
   for(let b=Math.max(0,(y-r)>>6);b<=Math.min(31,(y+r)>>6);b++)
    for(let a=Math.max(0,(x-r)>>6);a<=Math.min(31,(x+r)>>6);a++)
     for(let j=this.head[a+b*32];j!==-1;j=this.next[j]){
      let obj=this.pool.a[j];if(obj.on)this.out[n++]=obj
     }
   return n
  }
 }
 const names=['Teamwork','Leadership','Excel','Public Speaking','First Aid','Networking','Time Management','Calm Under Pressure','Data Analysis'];
 const effects=['Handshake Aura hits nearby threats.','Boost all attack damage by 15%.','Add a Spreadsheet Rocket to each volley.','Send out a wider speech burst.','Restore health with a regular pulse.','Pull in XP from further away.','Move faster and fire more often.','Reduce incoming damage by 12%.','Add 15% critical hit chance.'];
 const tips=['Lead a team or support a medic.','Pair with Teamwork for Team Lead.','Analyse data to become an Analyst.','Stay calm to deliver a Keynote.','Teamwork unlocks NHS Hero.','Build contacts to find more opportunities.','Plan your time to meet deadlines.','Combine with Public Speaking for Keynote.','Use Excel to become an Analyst.'];
 const pairs=[[0,1,'Team Lead'],[2,8,'Analyst'],[3,7,'Keynote'],[4,0,'NHS Hero']];
 class UpgradeSystem{
  constructor(){this.l=new Uint8Array(9);this.e=new Uint8Array(4)}
  reset(seed,hero){this.l.fill(0);this.e.fill(0);this.l[[6,4,0,2][hero]]=1;this.rand=DailySeed.mulberry32(seed^31415)}
  cards(){
   const deck=[],choices=[];
   for(let i=0;i<9;i++)if(this.l[i]<5)deck.push(i);
   while(choices.length<3&&deck.length)choices.push(deck.splice(Math.floor(this.rand()*deck.length),1)[0]);
   while(choices.length<3)choices.push(9+choices.length);
   return choices
  }
  add(i){
   if(i>=9){if(i===9)game.hp=Math.min(100,game.hp+30);if(i===10)game.bonus+=500;if(i===11)game.safe=150;return}
   this.l[i]++;
   // Both partners must reach level 3. Each can still grow to 5.
   for(let j=0;j<pairs.length;j++){
    let a=pairs[j];if(!this.e[j]&&this.l[a[0]]>=3&&this.l[a[1]]>=3){
     this.e[j]=1;ui.say('EVOLVED ★ '+a[2]);audio.play(4,265,1560,.45)
    }
   }
  }
  collected(){return names.filter((_,i)=>this.l[i]).map(n=>n+' '+this.l[names.indexOf(n)]).join(' · ')}
  evolved(){return pairs.filter((_,i)=>this.e[i]).map(a=>a[2])}
 }
 const audio=new AudioManager(),assets=new AssetLoader(),skills=new UpgradeSystem(),L=skills.l,E=skills.e;
 const input={id:null,x:0,y:0,dx:0,dy:0,keys:Object.create(null),clear(){this.id=null;this.dx=this.dy=0;for(let k in this.keys)this.keys[k]=false}};
 const W=1440,H=1088,FPS=30,END=240*FPS;
 const baseHP=[10,53,30,24,34,220,25,50,32],speeds=[67,29,35,62,76,31,73,45,64],radii=[11,18,14,13,14,20,15,17,14],sizes=[48,55,53,52,54,110,54,58,53];
 class EntityManager{
  enemies=new ObjectPool(180);shots=new ObjectPool(180);loot=new ObjectPool(420);
  fx=new ObjectPool(low?100:280);numbers=new ObjectPool(low?32:72);
  grid=new SpatialGrid(this.enemies);items=new SpatialGrid(this.loot);
  reset(mode,date,hero){
   this.mode=mode;this.date=date;this.hero=hero;
   const seed=mode==='daily'?Number(date.replaceAll('-','')):Math.random()*4294967296|0;
   this.rand=DailySeed.mulberry32(seed);this.crit=DailySeed.mulberry32(seed^741);this.visual=DailySeed.mulberry32(seed^11);
   this.cap=low||mode==='daily'?110:180;
   skills.reset(seed,hero);
   for(const p of [this.enemies,this.shots,this.loot,this.fx,this.numbers])p.reset();
   this.x=W/2;this.y=H/2;this.hp=100;this.level=1;this.need=5;this.flip=false;this.walk=false;
   this.t=this.safe=this.kills=this.xp=this.bonus=this.parts=this.charge=this.fire=this.aura=this.wave=this.heal=this.queue=this.panels=0;
   for(let i=0;i<8;i++)this.spawn(i%5,155+i*18);
  }
  score(){return Math.floor(this.t/FPS)*5+this.kills*10+this.bonus+(this.t>=END?1000:0)}
  spawn(k,d){
   const a=this.rand()*TAU;
   let x=this.x+Math.cos(a)*d,y=this.y+Math.sin(a)*d;
   if(x<20||x>W-20)x=this.x-Math.cos(a)*d;
   if(y<20||y>H-20)y=this.y-Math.sin(a)*d;
   const e=this.enemies.take(clamp(x,20,W-20),clamp(y,20,H-20),k);if(!e)return;
   e.r=radii[k];e.max=e.hp=Math.floor(baseHP[k]*(1+this.t/6500+sq(this.t/5000)));e.speed=speeds[k]*(1+this.t/10600);e.phase=a
  }
  boss(){
   // Three independently destructible seats share a moving desk and attack timer.
   this.bx=clamp(this.x+(this.x<W/2?145:-145),64,W-64);this.by=this.y<H/2?this.y+130:this.y-130;
   this.parts=3;this.attack=60;this.charge=0;
   for(let i=-1;i<=1;i++){let e=this.enemies.take(this.bx+34*i,this.by,5);e.phase=i;e.r=20;e.hp=e.max=140+this.t/12}
   ui.say('INTERVIEW PANEL • Dodge the red marks');audio.play(4,160,44,.6)
  }
  panel(){
   if(!this.parts)return;
   let dx=this.x-this.bx,dy=this.y-this.by,d=Math.sqrt(dx*dx+dy*dy)||1;
   if(d>94){let v=Math.min(155,30+d*.24)/FPS;this.bx=clamp(this.bx+dx/d*v,56,W-56);this.by+=dy/d*v}
   if(--this.attack===0){this.tx=this.x;this.ty=this.y;this.charge=33;audio.play(3,190,590,.55)}
   if(this.charge&&!--this.charge){
    this.attack=72;
    // Each surviving seat launches a paper fan towards the marked position.
    const angle=Math.atan2(this.ty-this.by,this.tx-this.bx);
    for(let j=-this.parts;j<=this.parts;j++){
     const b=this.shots.take(this.bx,this.by,1);if(!b)break;
     b.vx=5.8*Math.cos(angle+j*.32);b.vy=5.8*Math.sin(angle+j*.32);b.life=90
    }
    for(let i=0;i<this.enemies.a.length;i++){
     let e=this.enemies.a[i];if(!e.on||e.k!==5)continue;
     let x=this.tx+e.phase*90,y=this.ty;
     if(sq(x-this.x)+sq(y-this.y)<sq(49))this.hurt(22);
     this.ring(x,y,49,'#ff674e');this.spark(x,y,'#ff9b44');
    }
   }
  }
  hurt(v){
   if(this.safe)return;
   this.hp=Math.max(0,this.hp-Math.ceil(v*(1-.12*L[7])));this.safe=this.t<1950?34:27;audio.play(2,140,38,.19)
  }
  ring(x,y,r,c){const a=this.fx.take(x,y,1);if(a){a.life=13;a.r=r;a.colour=c;a.vx=a.vy=0}}
  spark(x,y,c){for(let i=0;i<(low?3:7);i++){const a=this.fx.take(x,y);if(!a)return;a.vx=this.visual()*6-3;a.vy=this.visual()*6-3;a.life=10;a.colour=c}}
  damage(e,v){
   v=Math.round(v*(1+.15*L[1]+.35*E[0])*(this.crit()<.15*L[8]?2:1));
   e.hp-=v;e.hit=3;
   const a=this.numbers.take(e.x,e.y-16);if(a){a.life=15;a.value=v}
   if(e.hp>0)return;
   this.enemies.drop(e);this.kills++;this.spark(e.x,e.y,'#ffcb56');
   const k=e.k===5?2:this.kills%26===0?1:this.kills%6===0?2:0;
   const item=this.loot.take(e.x,e.y,k);
   if(item)item.value=e.k===5?12:k===2?4:2;else this.xp+=2;
   if(e.k===5&&!--this.parts){this.bonus+=400;this.panels++;this.charge=0;ui.say('Panel cleared  +400');this.hp=Math.min(100,this.hp+10)}
  }
  pulse(r,v,c){
   this.ring(this.x,this.y,r,c);
   let n=this.grid.near(this.x,this.y,r+20);
   for(let i=0;i<n;i++){const a=this.grid.out[i];if(sq(a.x-this.x)+sq(a.y-this.y)<=sq(r+a.r))this.damage(a,v)}
  }
  weapons(){
   if(L[0]&&--this.aura<=0){this.aura=16;this.pulse(49+9*L[0]+44*E[0],4+3*L[0],'#ffd85b')}
   if(L[3]&&--this.wave<=0){this.wave=112-10*L[3];this.pulse(E[2]?1900:96+24*L[3],E[2]?250:10+6*L[3],'#78ddff');audio.play(1,240,65,.17)}
   if(L[4]&&--this.heal<=0){this.heal=195;this.hp=Math.min(100,this.hp+L[4]+4*E[3]);this.pulse(E[3]?160:60,E[3]?55:4,'#71ffad')}
   if(--this.fire<=0){
    let n=this.grid.near(this.x,this.y,300),best=90000,target=null;
    for(let i=0;i<n;i++){let a=this.grid.out[i],d=sq(a.x-this.x)+sq(a.y-this.y);if(d<best){target=a;best=d}}
    if(target){
     const angle=Math.atan2(target.y-this.y,target.x-this.x);
     this.fire=11-L[6];audio.play(0,680,210);
     for(let j=0;j<=L[2];j++){
      let b=this.shots.take(this.x,this.y);if(!b)break;
      let t=angle+(j%2?1:-1)*Math.ceil(j/2)*.19;
      b.vx=Math.cos(t)*12;b.vy=Math.sin(t)*12;b.life=32;b.value=E[1]?8:1;b.mask.fill(0)
     }
    }
   }
   for(let i=0;i<this.shots.a.length;i++){
    let b=this.shots.a[i];if(!b.on)continue;b.x+=b.vx;b.y+=b.vy;
    if(b.k){
     if(sq(b.x-this.x)+sq(b.y-this.y)<256){this.hurt(16);this.shots.drop(b)}
     else if(!--b.life)this.shots.drop(b);
     continue
    }
    let n=this.grid.near(b.x,b.y,28);
    for(let j=0;j<n;j++){
     let e=this.grid.out[j],slot=e.id>>5,mask=1<<(e.id&31);
     if((b.mask[slot]&mask)||sq(e.x-b.x)+sq(e.y-b.y)>sq(e.r+7))continue;
     b.mask[slot]|=mask;this.damage(e,13+L[2]*2);if(!--b.value)break
    }
    if(!--b.life||!b.value)this.shots.drop(b)
   }
  }
  step(){
   this.t++;if(this.safe)this.safe--;
   const keys=input.keys;
   let mx=input.dx+(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),my=input.dy+(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
   let speed=(137+8*L[6])/FPS/Math.max(1,Math.sqrt(mx*mx+my*my));
   this.walk=!!(mx||my);if(mx)this.flip=mx<0;
   this.x=clamp(this.x+mx*speed,20,W-20);this.y=clamp(this.y+my*speed,22,H-22);
   if(this.t%1950===0){
    if(this.parts){for(let i=0;i<this.enemies.a.length;i++){let e=this.enemies.a[i];if(e.on&&e.k===5)this.enemies.drop(e)}}
    this.boss()
   }
   this.queue=Math.min(6,this.queue+(1.48+this.t/1140)/FPS);
   while(this.queue>=1&&this.enemies.n<this.cap-3){
    this.queue--;
    const r=this.rand();this.spawn(r<.46?0:r<.62?1:r<.74?2:r<.85?3:r<.91?4:6+Math.floor(this.rand()*3),330+this.rand()*85)
   }
   this.panel();
   for(let i=0;i<this.enemies.a.length;i++){
    const e=this.enemies.a[i];if(!e.on)continue;if(e.hit)e.hit--;
    if(e.k===5){e.x=this.bx+34*e.phase;e.y=this.by;continue}
    let dx=this.x-e.x,dy=this.y-e.y,d=Math.sqrt(dx*dx+dy*dy)||1;
    const wiggle=e.k===3||e.k===4?Math.sin(this.t*.21+e.phase)*1.6:0;
    let v=e.speed/FPS/d;
    e.x=clamp(e.x+(dx-dy*wiggle)*v,10,W-10);e.y=clamp(e.y+(dy+dx*wiggle)*v,10,H-10)
   }
   this.grid.build();
   // Spread packed swarms using only local neighbours. Reindex after movement.
   if(!(this.t%2)){
    for(let i=0;i<this.enemies.a.length;i++){
     const e=this.enemies.a[i];if(!e.on||e.k===5)continue;
     let n=this.grid.near(e.x,e.y,30),sx=0,sy=0;
     for(let j=0;j<n;j++){
      const b=this.grid.out[j];if(e===b)continue;
      let dx=e.x-b.x,dy=e.y-b.y,d=dx*dx+dy*dy;
      if(d>0&&d<sq((b.r+e.r)*.77)){let f=2/Math.sqrt(d);sx+=dx*f;sy+=dy*f}
     }
     e.x=clamp(e.x+clamp(sx,-4,4),10,W-10);e.y=clamp(e.y+clamp(sy,-4,4),10,H-10)
    }
    this.grid.build()
   }
   this.weapons();
   let n=this.grid.near(this.x,this.y,43);
   for(let i=0;i<n;i++){let e=this.grid.out[i];if(sq(e.x-this.x)+sq(e.y-this.y)<sq(e.r+(e.k===2?24:10)))this.hurt(e.k===2?5:e.k===5?18:11)}
   this.items.build();const radius=86+35*L[5];n=this.items.near(this.x,this.y,radius);
   for(let i=0;i<n;i++){
    let a=this.items.out[i],dx=this.x-a.x,dy=this.y-a.y,d=Math.sqrt(dx*dx+dy*dy);
    if(d<17){this.xp+=a.value;if(a.k===1&&this.hp>0)this.hp=Math.min(100,this.hp+6);this.loot.drop(a);audio.play(1,720,1150,.07)}
    else if(d<radius){a.x+=dx/d*10;a.y+=dy/d*10}
   }
   for(let i=0;i<this.fx.a.length;i++){let a=this.fx.a[i];if(a.on){a.x+=a.vx;a.y+=a.vy;if(!--a.life)this.fx.drop(a)}}
   for(let i=0;i<this.numbers.a.length;i++){let a=this.numbers.a[i];if(a.on){a.y--;if(!--a.life)this.numbers.drop(a)}}
   if(this.hp<=0||this.t>=END)ui.end(this.hp>0);
   else if(this.xp>=this.need){this.xp-=this.need;this.level++;this.need=4+this.level*2+Math.floor(this.level*this.level*.165);ui.upgrade()}
  }
 }
 const game=new EntityManager();
 const colours=['#ff5362','#ffcd6a','#f8ece0','#ba97ff','#ff794d','#ff4551','#f56442','#acb3cf','#ffe748'];
 class Renderer{
  resize(){
   let scale=Math.min(devicePixelRatio||1,low?1:2,(low?900:1536)/Math.max(innerWidth,innerHeight));
   canvas.width=Math.round(innerWidth*scale);canvas.height=Math.round(innerHeight*scale);
   this.zoom=Math.max(Math.min(canvas.width,canvas.height)/445,canvas.width/1120,canvas.height/980);
   this.w=canvas.width/this.zoom;this.h=canvas.height/this.zoom;
   ctx.imageSmoothingEnabled=false;
   if(ui.state==='home'||ui.state==='files')this.home();else if(game.level)this.draw()
  }
  home(){
   const w=canvas.width,h=canvas.height;ctx.setTransform(1,0,0,1,0,0);
   const grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#383d71');grad.addColorStop(.55,'#e89384');grad.addColorStop(1,'#16192f');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
   let sky=assets.get('sky'),city=assets.get('city'),road=assets.get('road'),sw=Math.max(w,h*1.85);
   if(sky)ctx.drawImage(sky,-(sw-w)*.19,0,sw,h*.56);
   if(city)ctx.drawImage(city,-(sw-w)*.28,h*.43,sw,h*.215);
   if(road)ctx.drawImage(road,-(sw-w)*.3,h*.59,sw,h*.21);
   if(!sky){for(let x=0;x<w;x+=52){let y=h*(.45+.14*Math.sin(x));ctx.fillStyle='#28294a';ctx.fillRect(x,y,50,h);ctx.fillStyle='#ffd887';for(let j=0;j<6;j++)ctx.fillRect(x+9,y+12+j*20,10,7)}}
  }
  circle(x,y,r,colour,fill=false){
   ctx.beginPath();ctx.arc(x,y,r,0,TAU);
   if(fill){ctx.fillStyle=colour;ctx.fill()}else{ctx.strokeStyle=colour;ctx.lineWidth=2;ctx.stroke()}
  }
  sprite(k,f,x,y,size,flip=false,colour='#fff'){
   const a=assets.get(k,f);
   if(!a){
    ctx.fillStyle=colour;ctx.fillRect(x-size*.31,y-size*.31,size*.62,size*.62);
    ctx.fillStyle='#14152a';ctx.fillText(k.charAt(0).toUpperCase(),x,y+4);return
   }
   let s=size/Math.max(a.width,a.height),w=a.width*s,h=a.height*s;
   if(flip){ctx.save();ctx.translate(x,y);ctx.scale(-1,1);ctx.drawImage(a,-w/2,-h/2,w,h);ctx.restore()}
   else ctx.drawImage(a,Math.round(x-w/2),Math.round(y-h/2),w,h)
  }
  draw(){
   let g=game,w=this.w,h=this.h,z=this.zoom;
   let x=clamp(g.x-w/2,-36,W-w+36),y=clamp(g.y-h/2,-85,H-h+36);
   ctx.setTransform(z,0,0,z,-Math.round(x*z),-Math.round(y*z));
   ctx.fillStyle='#14142c';ctx.fillRect(x-2,y-2,w+4,h+4);
   ctx.fillStyle='#454969';ctx.fillRect(0,0,W,H);
   const floor=assets.get('floor'),tile=assets.get('tiles');
   for(let i=0;i<W;i+=160)for(let j=0;j<H;j+=136){
    if(i+160<x||j+136<y||i>x+w||j>y+h)continue;
    let a=i===640?tile:floor;
    if(a)ctx.drawImage(a,i,j,160,136);else{ctx.fillStyle='#393e5e';ctx.fillRect(i,j,159,135)}
   }
   ctx.fillStyle='#141b42a3';ctx.fillRect(0,0,W,H);
   ctx.strokeStyle='#ffd373';ctx.lineWidth=3;ctx.strokeRect(0,0,W,H);
   ctx.textAlign='center';ctx.font='bold 13px monospace';
   ctx.globalAlpha=.68;
   for(let i=0;i<5;i++){
    this.sprite('box',0,80+i*313,55,92);this.sprite('lamp',0,155+i*313,H-48,100);
    this.sprite('bench',0,250+i*251,320,72);this.sprite('cones',0,98+i*287,795,61)
   }
   ctx.globalAlpha=1;
   let frame=(g.t>>2)&3;
   for(let i=0;i<g.loot.a.length;i++){
    let a=g.loot.a[i];if(!a.on||a.x<x-20||a.x>x+w+20||a.y<y-20||a.y>y+h+20)continue;
    this.circle(a.x,a.y,10,a.k?'#ffbd424f':'#63fff447',true);
    this.sprite(a.k===0?'cv':a.k===1?'coffee':'token',0,a.x,a.y,18,false,'#7affea')
   }
   if(g.parts){
    this.sprite('panel',g.charge?9:frame,g.bx,g.by,130);
    for(let i=0;i<g.enemies.a.length;i++){
     let a=g.enemies.a[i];if(!a.on||a.k!==5)continue;
     ctx.fillStyle='#160f25';ctx.fillRect(a.x-16,a.y-60,32,7);ctx.fillStyle='#ff535b';ctx.fillRect(a.x-15,a.y-59,30*a.hp/a.max,5);
     if(g.charge){let tx=g.tx+90*a.phase;this.circle(tx,g.ty,49,'#ff303d55',true);this.circle(tx,g.ty,49,'#ff4d47');this.circle(tx,g.ty,49*(1-g.charge/33),'#fff7a0');ctx.fillStyle='#fff';ctx.fillText('!',tx,g.ty+4)}
    }
   }
   for(let i=0;i<g.enemies.a.length;i++){
    let a=g.enemies.a[i];if(!a.on||a.k===5||a.x<x-40||a.x>x+w+40||a.y<y-40||a.y>y+h+40)continue;
    ctx.fillStyle='#0c0e234d';ctx.fillRect(a.x-a.r,a.y+a.r-2,a.r*2,6);
    this.sprite(foes[a.k],a.hit?10:4+((frame+i)&3),a.x,a.y,sizes[a.k],a.x>g.x,colours[a.k])
   }
   for(let i=0;i<g.shots.a.length;i++){
    let b=g.shots.a[i];if(!b.on)continue;
    if(b.k){this.circle(b.x,b.y,11,'#fe4a3d',true);this.sprite('cv',0,b.x,b.y,17);continue}
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx)+Math.PI/4);this.sprite('rocket',0,0,0,23,false,'#ffdc43');ctx.restore()
   }
   this.circle(g.x,g.y+13,18,'#62ffe58a',true);this.circle(g.x,g.y+13,18,'#80ffed');
   if(g.safe>17)ctx.globalAlpha=.65;
   this.sprite(heroes[g.hero],g.safe>19?10:g.walk?4+frame:frame,g.x,g.y-7,68,g.flip,'#67fff5');ctx.globalAlpha=1;
   for(let i=0;i<g.fx.a.length;i++){
    let a=g.fx.a[i];if(!a.on)continue;
    ctx.globalAlpha=a.life/13;
    if(a.k)this.circle(a.x,a.y,Math.min(a.r,600)*(14-a.life)/13,a.colour);
    else{ctx.fillStyle=a.colour;ctx.fillRect(a.x,a.y,4,4)}
   }
   ctx.globalAlpha=1;
   ctx.fillStyle='#fff0a1';
   for(let i=0;i<g.numbers.a.length;i++){let a=g.numbers.a[i];if(a.on)ctx.fillText(a.value,a.x,a.y)}
   if(input.id!==null){
    let p=canvas.width/innerWidth/z,ox=x+input.x*p,oy=y+input.y*p;
    this.circle(ox,oy,44*p,'#ffffff77');this.circle(ox+input.dx*36*p,oy+input.dy*36*p,18*p,'#ffffff99',true)
   }
  }
 }
 const render=new Renderer();
 // Scores stay on this device (localStorage), like the other WiseWorld games.
 const BEST_KEY='jobhunters.best';
 function saveBest(mode,date,score){
  let b={};try{b=JSON.parse(localStorage.getItem(BEST_KEY))||{}}catch{}
  const key=mode==='daily'?'daily:'+date:'classic',isNew=score>(b[key]||0);
  if(isNew)b[key]=score;
  const days=Object.keys(b).filter(k=>k.startsWith('daily:')).sort();while(days.length>30)delete b[days.shift()];
  try{localStorage.setItem(BEST_KEY,JSON.stringify(b))}catch{}
  return {best:b[key]||score,isNew}
 }
 const shareBase=location.origin+'/play/job-hunters';
 const params=new URLSearchParams(search),dateParam=params.get('d'),challenge=DailySeed.valid(dateParam);
 const clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
 const titles=['Racer','Medic','Engineer','Graduate'],starts=[6,4,0,2];
 class UIController{
  state='home';hero=0;mode=challenge?'daily':'classic';
  show(state,content){
   input.clear();this.state=state;root.dataset.state=state;$('overlay').hidden=false;$('hud').hidden=true;$('overlay').className=state;
   $('menu').innerHTML=content;$('overlay').scrollTop=0
  }
  icon(key,f=0,id=''){
   let url=assets.url(key+f)||assets.url(key);
   return assets.shapes||!url?'<b>◆</b>':'<img alt="" id="'+id+'" src="'+url+'">'
  }
  home(){
   render.home();let daily=this.mode==='daily';
   this.show('home',`<section><div class="tag">★ &nbsp; WISEWORLD ARCADE &nbsp; ★</div><h1>JOB<br><span>HUNTERS</span></h1>
   <div id="roster">${heroes.map((k,i)=>`<button class="actor ${i===this.hero?'active':''}" data-act="choose" data-i="${i}">${this.icon(k,i===this.hero?0:1,'a'+i)}${titles[i]}</button>`).join('')}</div></section>
   <section class="controls"><div class="tag" id="perk"></div>
   <div class="row"><button class="${!daily?'active':''}" data-act="mode" data-i="classic">Classic</button><button class="${daily?'active':''}" data-act="mode" data-i="daily">Daily Hunt</button></div>
   <button class="go" data-act="start">▶ &nbsp; Start shift</button>
   <p>${daily?(challenge?dateParam:DailySeed.today())+(challenge&&params.has('s')?' · Beat '+(Number(params.get('s'))||0)+' points':'')+'<br>':''}Survive 4 minutes. Collect CVs to level up.<br>Drag or use WASD / arrows. Attacks are automatic.</p>
   <button class="link" data-act="sound">Sound ${audio.enabled?'on':'off'}</button></section>`);
   this.choose(this.hero)
  }
  choose(i){
   this.hero=i;root.querySelectorAll('.actor').forEach((b,j)=>{b.classList.toggle('active',i===j);b.setAttribute('aria-pressed',i===j)});
   $('perk').textContent=titles[i]+' • '+names[starts[i]]+' Lv 1'
  }
  sound(el){audio.enabled=!audio.enabled;if(audio.enabled){audio.init();audio.play(1,400,880)}el.textContent='Sound '+(audio.enabled?'on':'off')}
  start(){
   audio.init();game.reset(this.mode,this.mode==='daily'&&challenge?dateParam:DailySeed.today(),this.hero);this.resume();this.say('Collect CVs • Survive until 04:00');onEvent('start',{mode:this.mode,hero:titles[this.hero]})
  }
  resume(){
   input.clear();this.state='play';root.dataset.state='play';$('overlay').hidden=true;$('hud').hidden=false;$('stack').innerHTML=names.map((_,i)=>L[i]?this.icon(i===8?'lens':'skill'+i)+'<b>'+L[i]+'</b>':'').join('');last=performance.now();acc=0;this.hud();render.draw()
  }
  say(msg){$('toast').textContent=msg;this.until=game.t+85}
  hud(){
   $('time').textContent=clock(game.t/FPS);$('level').textContent='LV '+game.level;
   $('kills').textContent='KO '+game.kills;$('hp').value=game.hp/100;$('xp').value=game.xp/game.need;
   if(game.t>=this.until&&$('toast').textContent)$('toast').textContent=''
  }
  pause(){
   if(this.state==='pause')return this.resume();
   if(this.state!=='play')return;
   this.show('pause',`<section class="panel"><div class="tag">${clock(game.t/FPS)} / 04:00</div><h2>Shift paused</h2><p>${skills.collected()}</p><p>Get both skills to level 3 to evolve.</p>${pairs.map(([i,j,name])=>`<p>${names[i]} + ${names[j]} → ${name}</p>`).join('')}<button class="go" data-act="resume">Resume</button><div class="row"><button data-act="start">Restart</button><button data-act="home">Roster</button><button data-act="sound">Sound ${audio.enabled?'on':'off'}</button></div></section>`)
  }
  upgrade(){
   audio.play(4,340,1250,.25);
   this.show('upgrade',`<section class="panel"><div class="tag">Level ${game.level} • Choose one</div><h2>Skill up!</h2>${skills.cards().map(i=>`<button class="card" data-act="pick" data-i="${i}">${this.icon(i<8?'skill'+i:i===8?'lens':'token')}<div>${i<9?names[i]+' · Lv '+(L[i]+1):['Recover 30 HP','Bonus 500 points','5s immunity'][i-9]}<span>${effects[i]||'One-time bonus'}</span><small>${tips[i]||''}</small></div></button>`).join('')}<p>Reach Lv 3 in both partner skills to evolve.</p></section>`)
  }
  pick(i){if(this.state!=='upgrade')return;skills.add(i);this.resume()}
  end(win){
   let g=game,s=g.score();audio.play(4,win?420:220,win?1650:45,.55);
   this.show('end',`<section class="panel">${this.icon(heroes[g.hero],win?8:11,'result')}<h2>${win?'Hired!':'Keep Going'}</h2><div class="tag">${s} pts · ${clock(g.t/FPS)} · ${g.kills} KO</div><p>Level ${g.level} · ${g.panels} panels cleared<br>${skills.collected()}</p><p>★ Evolutions · ${skills.evolved().join(' · ')||'None yet'}</p><button class="go" data-act="start">Play Again</button><div class="row"><button data-act="share">Dare a Friend</button><button data-act="home">Roster</button></div><p id="best"></p><button class="link" data-act="jobs">Find real opportunities on WiseWorld →</button></section>`);
   const saved=saveBest(g.mode,g.date,s);
   $('best').textContent=saved.isNew&&s>0?'★ New best!':'Best '+saved.best+' pts';
   onEvent('finish',{mode:g.mode,win,score:s,level:g.level,evolved:skills.evolved()})
  }
  async share(button){
   let g=game,url=g.mode==='daily'?shareBase+'?d='+g.date+'&s='+g.score():shareBase+'?s='+g.score();
   try{if(navigator.share)return await navigator.share({title:'Job Hunters',text:'Beat my '+g.score()+' points in Job Hunters on WiseWorld!',url});
    await navigator.clipboard.writeText(url);button.textContent='Link copied!'
   }catch(e){
    if(e.name==='AbortError')return;
    // No share sheet or clipboard: show the link so it can be copied by hand.
    let box=$('copy');if(!box){box=document.createElement('input');box.id='copy';box.readOnly=true;box.setAttribute('aria-label','Challenge link');button.parentNode.after(box)}
    box.value=url;box.select();button.textContent='Copy the link below'
   }
  }
  act(el){
   const a=el.dataset.act,i=el.dataset.i;
   if(a==='choose')this.choose(+i);else if(a==='mode'){this.mode=i;this.home()}
   else if(a==='start')this.start();else if(a==='resume')this.resume();else if(a==='home')this.home();
   else if(a==='sound')this.sound(el);else if(a==='pick')this.pick(+i);else if(a==='share')this.share(el);
   else if(a==='jobs')onJobs()
  }
 }
 const ui=new UIController();
 on($('pause'),'click',()=>ui.pause());
 on($('overlay'),'click',e=>{const b=e.target.closest('[data-act]');if(b&&!b.disabled)ui.act(b)});
 on(canvas,'pointerdown',e=>{
  if(input.id!==null||ui.state!=='play')return;
  try{canvas.setPointerCapture(e.pointerId)}catch{}input.id=e.pointerId;input.x=e.clientX;input.y=e.clientY
 });
 on(canvas,'pointermove',e=>{
  if(input.id!==e.pointerId)return;
  let dx=e.clientX-input.x,dy=e.clientY-input.y,r=Math.max(40,Math.hypot(dx,dy));input.dx=dx/r;input.dy=dy/r
 });
 const release=e=>{if(input.id===e.pointerId){input.id=null;input.dx=input.dy=0}};
 for(const t of ['pointerup','pointercancel','lostpointercapture'])on(canvas,t,release);
 on(window,'keydown',e=>{
  let k=e.key.toLowerCase();
  if(k==='escape'||k==='p'){if(!e.repeat)ui.pause();return}
  if(ui.state==='play'&&/^(arrow(up|down|left|right)|[wasd])$/.test(k)){e.preventDefault();input.keys[k]=true}
 });
 on(window,'keyup',e=>{input.keys[e.key.toLowerCase()]=false});
 on(window,'blur',()=>{if(ui.state==='play')ui.pause()});
 let last=0,acc=0,raf=0;
 function loop(now){
  if(document.hidden||dead)return;
  if(ui.state==='play'){
   acc+=Math.min(150,Math.max(0,now-last));
   let changed=false;
   while(acc>=1000/FPS&&ui.state==='play'){acc-=1000/FPS;game.step();changed=true}
   if(changed){render.draw();if(game.t%3===0)ui.hud()}
  }
  last=now;raf=requestAnimationFrame(loop)
 }
 on(document,'visibilitychange',()=>{
  cancelAnimationFrame(raf);
  if(document.hidden){if(ui.state==='play')ui.pause();audio.c?.suspend()}
  else{audio.c?.resume();last=performance.now();raf=requestAnimationFrame(loop)}
 });
 on(window,'resize',()=>render.resize());
 async function boot(){
  try{await assets.loadAtlas(sheetUrl,ATLAS)}catch{assets.shapes=true}
  if(dead)return;
  assets.cache();render.resize();ui.home();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)
 }
 boot();
 if(search.includes('debug=jobhunters'))window.__jh={game,ui,skills};
 return {destroy(){
  dead=true;cancelAnimationFrame(raf);
  for(const [t,type,fn,opt] of listeners)t.removeEventListener(type,fn,opt);listeners.length=0;
  audio.enabled=false;audio.c?.close().catch(()=>{});
  if(window.__jh?.game===game)delete window.__jh
 }}
}
