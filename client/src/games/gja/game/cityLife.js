// Living city: pure geometry, navigation and time-of-day helpers. No Phaser dependency.
import { ROADS, PATHS, PROPS, PAVE, WORLD, F, flagsAt } from './map.js'
const distance = (a, b) => Math.hypot(a.x-b.x, a.y-b.y)
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
export function measure(r) {
  const cum=[0]; for(let i=1;i<r.pts.length;i++) cum.push(cum[i-1]+distance(r.pts[i-1],r.pts[i]))
  return {...r,cum,len:cum.at(-1),links:[]}
}
export function sample(lane,s) {
  s=lane.closed ? ((s%lane.len)+lane.len)%lane.len : clamp(s,0,lane.len)
  let lo=0,hi=lane.cum.length-1
  while(lo<hi-1){const mid=(lo+hi)>>1;if(lane.cum[mid]<=s)lo=mid;else hi=mid}
  const a=lane.pts[lo],b=lane.pts[hi],seg=lane.cum[hi]-lane.cum[lo]||1,k=(s-lane.cum[lo])/seg
  return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,tx:(b.x-a.x)/seg,ty:(b.y-a.y)/seg}
}
export function nearest(lane,p) {
  let best=null
  for(let i=0;i<lane.pts.length-1;i++){
    const a=lane.pts[i],b=lane.pts[i+1],dx=b.x-a.x,dy=b.y-a.y
    const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1)
    const x=a.x+dx*t,y=a.y+dy*t,d=Math.hypot(p.x-x,p.y-y)
    if(!best||d<best.d)best={x,y,d,s:lane.cum[i]+t*(lane.cum[i+1]-lane.cum[i])}
  }return best
}
const cross=(ax,ay,bx,by)=>ax*by-ay*bx
// Pair close endpoints and actual line intersections. Links are rebuilt from the editable Tiled map.
export function buildNetwork(roads=ROADS) {
  const lanes=roads.map(measure)
  for(let a=0;a<lanes.length;a++)for(let b=a+1;b<lanes.length;b++){
    const l=lanes[a],r=lanes[b],hits=[]
    const add=(s,z,x,y)=>{
      if(hits.some(h=>distance(h,{x,y})<42))return
      const h={s,z,x,y};hits.push(h)
      l.links.push({s,to:r,at:z,x,y});r.links.push({s:z,to:l,at:s,x,y})
    }
    for(let i=0;i<l.pts.length-1;i++)for(let j=0;j<r.pts.length-1;j++){
      const p=l.pts[i],q=r.pts[j],u=l.pts[i+1],v=r.pts[j+1]
      const dx=u.x-p.x,dy=u.y-p.y,ex=v.x-q.x,ey=v.y-q.y,den=cross(dx,dy,ex,ey)
      if(Math.abs(den)<0.001)continue
      const t=cross(q.x-p.x,q.y-p.y,ex,ey)/den,w=cross(q.x-p.x,q.y-p.y,dx,dy)/den
      if(t>=0&&t<=1&&w>=0&&w<=1)add(l.cum[i]+t*(l.cum[i+1]-l.cum[i]),r.cum[j]+w*(r.cum[j+1]-r.cum[j]),p.x+t*dx,p.y+t*dy)
    }
    if(!l.closed)for(const s of [0,l.len]){const p=sample(l,s),h=nearest(r,p);if(h.d<28)add(s,h.s,(p.x+h.x)/2,(p.y+h.y)/2)}
    if(!r.closed)for(const z of [0,r.len]){const p=sample(r,z),h=nearest(l,p);if(h.d<28)add(h.s,z,(p.x+h.x)/2,(p.y+h.y)/2)}
  }return lanes
}
export function lanePose(lane,s,dir) {
  const p=sample(lane,s),hx=p.tx*dir,hy=p.ty*dir
  return {x:p.x+hy*lane.width/4,y:p.y-hx*lane.width/4,hx,hy}
}
export function turnOptions(link, allowed) {
  const l=link.to
  if(allowed&&!allowed.includes(l.name))return []
  return (l.closed?[1]:[-1,1]).filter(d=>l.closed||(link.at+d*28>=0&&link.at+d*28<=l.len))
    .map(dir=>({lane:l,dir,s:l.closed?((link.at+dir*28)%l.len+l.len)%l.len:clamp(link.at+dir*28,0,l.len)}))
}
export function nextJunction(lane,s,dir,look) {
  return lane.links.map(link=>{
    let gap=(link.s-s)*dir
    if(lane.closed&&gap<0)gap+=lane.len
    return {link,gap}
  }).filter(h=>h.gap>=0&&h.gap<=look).sort((a,b)=>a.gap-b.gap)[0]
}
function isWalk(p,road=false){
  if(p.x<10||p.y<10||p.x>WORLD.width-10||p.y>WORLD.height-10)return false
  const f=flagsAt(p.x,p.y)
  return !(f&F.BUILD)&&(!(f&F.WATER)||!!(f&F.PAVE))&&!!(f&F.PAVE)&&(road||!(f&F.ROAD))
}
function validSegment(a,b,road=false){
  const n=Math.ceil(distance(a,b)/4)
  for(let i=0;i<=n;i++){const t=i/(n||1);if(!isWalk({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},road))return false}
  return true
}
// Sidewalk routes always stay on paved space. Explicit marked crossings have their own path.
export function pedestrianRoutes(lanes=ROADS.map(measure)) {
  const routes=[]
  const add=(pts,kind,min=45)=>{if(pts.length>1){const l=measure({pts,kind});if(l.len>=min)routes.push(l)}}
  for(const l of lanes)for(const side of [-1,1]){
    let run=[]
    for(let s=12;s<l.len-10;s+=8){
      const p=sample(l,s),o=l.width/2+PAVE/2,q={x:p.x-p.ty*side*o,y:p.y+p.tx*side*o}
      if(isWalk(q)&&(!run.length||validSegment(run.at(-1),q)))run.push(q)
      else{add(run,'sidewalk',80);run=isWalk(q)?[q]:[]}
    }add(run,'sidewalk',80)
  }
  for(const pr of PROPS.filter(p=>p.type==='crossing')){
    const h=lanes.map(l=>({...nearest(l,pr),l})).sort((a,b)=>a.d-b.d)[0]
    const p=sample(h.l,h.s),off=h.l.width/2+PAVE/2
    const a={x:p.x-p.ty*off,y:p.y+p.tx*off},b={x:p.x+p.ty*off,y:p.y-p.tx*off}
    if(isWalk(a)&&isWalk(b)&&validSegment(a,b,true))add([a,b],'crossing')
  }
  return routes
}
export function duskLevel(minute) { return clamp((minute-15*60-15)/135,0,1) }
export function signalGreen(minute,phase) { return ((minute+phase)%20+20)%20<12 }
