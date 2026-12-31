// Wise Town Transit. Original fictional network; positions are in town world coordinates.
import { POSITION } from './map.js'
import { buildNetwork, nearest, sample, lanePose, measure } from './cityLife.js'

export const FARES = { bus: 1, tube: 2 }
const point=(id,name,mode,x,y)=>({id,name,mode,doorX:x,doorY:y,x,y,sign:mode==='tube'?name.toUpperCase()+' STN':name.toUpperCase()+' BUS'})
export const STATIONS = [
  point('tube-park','Parkside','tube',655,1180),
  point('tube-high','High Street','tube',730,742),
  point('tube-tech','Tech Quarter','tube',790,320),
  point('tube-health','Hospital Campus','tube',1830,225),
  point('tube-business','Business District','tube',1943,1013),
  point('tube-docks','Docks','tube',518,1826)
]
export const BUS_STOPS = [
  point('bus-park','Parkside','bus',800,1214),
  point('bus-west','High Street West','bus',615,747),
  point('bus-east','High Street East','bus',1699,696),
  point('bus-business','Business District','bus',2010,1033),
  point('bus-tech','Tech Quarter','bus',772,400),
  point('bus-health','Hospital Campus','bus',1829,307),
  point('bus-docks','Docks West','bus',519,1732),
  point('bus-garage','Docks East','bus',1944,1710)
]
export const TRANSIT_POINTS = [...STATIONS,...BUS_STOPS]
export const TRANSIT = Object.fromEntries(TRANSIT_POINTS.map(p=>[p.id,p]))
export const TARGETS = {...POSITION,...TRANSIT}
export const TUBE_LINES = [
  {id:'meridian',name:'Meridian',color:'#65c7ff',stops:['tube-tech','tube-high','tube-park','tube-docks']},
  {id:'cross-town',name:'Crosstown',color:'#ffbf55',stops:['tube-health','tube-high','tube-business']}
]
export const BUS_LINES = [
  {id:'12',name:'12 · Town Link',color:'#ef655b',stops:['bus-park','bus-west','bus-east','bus-business']},
  {id:'24',name:'24 · North–Docks',color:'#ae91ff',stops:['bus-tech','bus-health','bus-east','bus-docks','bus-garage']}
]
// Return ordered station IDs and each segment's line; crossing the interchange costs two additional minutes.
export function tubeTrip(from,to){
  if(from===to||TRANSIT[from]?.mode!=='tube'||TRANSIT[to]?.mode!=='tube')return null
  const queue=[{stops:[from],lines:[]}],seen=new Set([from])
  for(let i=0;i<queue.length;i++){
    const p=queue[i],here=p.stops.at(-1)
    if(here===to){
      const changes=p.lines.filter((l,i)=>i&&l!==p.lines[i-1]).length
      return {...p,from,to,changes,minutes:4+p.lines.length*4+changes*2,fare:FARES.tube}
    }
    for(const l of TUBE_LINES){const j=l.stops.indexOf(here);if(j<0)continue
      for(const next of [l.stops[j-1],l.stops[j+1]])if(next&&!seen.has(next)){seen.add(next);queue.push({stops:[...p.stops,next],lines:[...p.lines,l.id]})}
    }
  }return null
}
export function busOptions(from) {
  return BUS_LINES.filter(l=>l.stops.includes(from)).flatMap(line=>line.stops.filter(to=>to!==from).map(to=>({line:line.id,from,to,fare:FARES.bus,stops:Math.abs(line.stops.indexOf(to)-line.stops.indexOf(from))})))
}
export function validBusTrip(from,to,line){return busOptions(from).find(p=>p.to===to&&p.line===line)||null}

// Build a directed road graph from the current Tiled road geometry, at junctions/stops.
// The roundabout is clockwise; non-roundabout roads can be travelled in both directions.
// Use lane centres between graph nodes, with road-centre joins at intersections and stops.
export function buildBusRoutes(lanes=buildNetwork()) {
  const hits=Object.fromEntries(BUS_STOPS.map(p=>{
    const h=lanes.map(l=>({...nearest(l,p),lane:l})).sort((a,b)=>a.d-b.d)[0]
    return [p.id,h]
  }))
  const nodes=[],byLane=new Map(),edges=new Map()
  const add=(lane,s)=>{
    const list=byLane.get(lane)||[],n=list.find(n=>Math.abs(n.s-s)<.001)
    if(n)return n
    const v={id:nodes.length,lane,s,...sample(lane,s)}
    nodes.push(v);list.push(v);byLane.set(lane,list);edges.set(v.id,[]);return v
  }
  const connect=(a,b,cost,dir=0)=>edges.get(a.id).push({a,b,cost,dir})
  for(const lane of lanes){add(lane,0);add(lane,lane.len);for(const q of lane.links)add(lane,q.s)}
  for(const h of Object.values(hits))h.node=add(h.lane,h.s)
  for(const lane of lanes){
    const list=byLane.get(lane).sort((a,b)=>a.s-b.s)
    for(let i=1;i<list.length;i++){
      const a=list[i-1],b=list[i];connect(a,b,b.s-a.s,1);if(!lane.closed)connect(b,a,b.s-a.s,-1)
    }
    if(lane.closed)connect(list.at(-1),list[0],.001)
    for(const q of lane.links){const a=add(lane,q.s),b=add(q.to,q.at);connect(a,b,Math.max(.01,Math.hypot(a.x-b.x,a.y-b.y)))}
  }
  function path(from,to){
    const start=hits[from].node,goal=hits[to].node,d=new Map([[start.id,0]]),parent=new Map(),done=new Set()
    while(!done.has(goal.id)){
      let best=null,score=Infinity
      for(const n of nodes){const dist=d.get(n.id);if(!done.has(n.id)&&dist!=null&&dist<score){best=n;score=dist}}
      if(!best)throw new Error('Bus route disconnected: '+from+' → '+to)
      done.add(best.id)
      for(const edge of edges.get(best.id)){const nd=score+edge.cost;if(nd<(d.get(edge.b.id)??Infinity)){d.set(edge.b.id,nd);parent.set(edge.b.id,edge)}}
    }
    const route=[];let node=goal;while(node.id!==start.id){const e=parent.get(node.id);route.unshift(e);node=e.a}
    const pts=[{x:start.x,y:start.y}]
    const push=p=>{if(Math.hypot(pts.at(-1).x-p.x,pts.at(-1).y-p.y)>.4)pts.push({x:p.x,y:p.y})}
    for(const e of route){
      if(e.dir){
        const length=Math.abs(e.b.s-e.a.s),n=Math.max(1,Math.ceil(length/14))
        for(let i=1;i<n;i++){
          const s=e.a.s+(e.b.s-e.a.s)*i/n
          const pose=lanePose(e.a.lane,s,e.dir),mid=sample(e.a.lane,s)
          // Fade lane offset at nodes so the service goes through junctions rather than cutting corners.
          const blend=Math.min(1,(length*i/n)/28,(length*(1-i/n))/28)
          push({x:mid.x+(pose.x-mid.x)*blend,y:mid.y+(pose.y-mid.y)*blend})
        }
      }
      push(e.b)
    }
    return measure({pts,from,to})
  }
  return BUS_LINES.map(l=>{
    const stops=[...l.stops,...l.stops.slice(1,-1).reverse()]
    const legs=stops.map((from,i)=>path(from,stops[(i+1)%stops.length]))
    return {...l,cycle:stops,legs}
  })
}
export function busWillReach(route,index,to){
  const here=route.stops.indexOf(route.cycle[index]),goal=route.stops.indexOf(to)
  const next=route.stops.indexOf(route.cycle[(index+1)%route.cycle.length])
  return here>=0&&goal>=0&&goal!==here&&Math.sign(next-here)===Math.sign(goal-here)
}
export function nextBusStop(bus){return bus.route.cycle[(bus.index+1)%bus.route.cycle.length]}
