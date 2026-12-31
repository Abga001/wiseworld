import test from 'node:test'
import assert from 'node:assert/strict'
import {FARES,STATIONS,BUS_STOPS,BUS_LINES,TRANSIT_POINTS,TRANSIT,tubeTrip,busOptions,validBusTrip,buildBusRoutes,busWillReach,nextBusStop} from '../game/transit.js'
import {F,flagsAt,canOccupy,routeThroughTown,START,districtAt} from '../game/map.js'
import {sample} from '../game/cityLife.js'
import {action,freshShift} from '../data/shiftEngine.js'

test('six stations connect all districts; each entrance and bus stop can be reached on foot',()=>{
 assert.equal(new Set(STATIONS.map(p=>districtAt(p.x,p.y))).size,6)
 assert.equal(new Set(TRANSIT_POINTS.map(p=>p.id)).size,TRANSIT_POINTS.length)
 for(const p of TRANSIT_POINTS){assert.ok(canOccupy(p.x,p.y,false),p.id);assert.ok(!(flagsAt(p.x,p.y)&F.ROAD),p.id);assert.ok(routeThroughTown(START,p,false).length,p.id)}
})
test('every pair of tube stations has a valid connected trip',()=>{
 for(const a of STATIONS)for(const b of STATIONS){if(a===b){assert.equal(tubeTrip(a.id,b.id),null);continue}const t=tubeTrip(a.id,b.id);assert.equal(t.stops[0],a.id);assert.equal(t.stops.at(-1),b.id);assert.equal(t.lines.length,t.stops.length-1);assert.equal(t.fare,FARES.tube);assert.ok(t.minutes>0)}
 const transfer=tubeTrip('tube-tech','tube-business');assert.equal(transfer.changes,1);assert.ok(transfer.stops.includes('tube-high'))
})
test('two bus services cover all stops and each ordered leg remains on roads or pavement',()=>{
 const routes=buildBusRoutes()
 assert.equal(routes.length,BUS_LINES.length)
 for(const stop of BUS_STOPS)assert.ok(routes.some(r=>r.cycle.includes(stop.id)))
 for(const r of routes)for(let i=0;i<r.legs.length;i++){
  const l=r.legs[i];assert.equal(l.from,r.cycle[i]);assert.equal(l.to,r.cycle[(i+1)%r.cycle.length]);assert.ok(l.len>30)
  for(let s=0;s<=l.len;s+=4){const p=sample(l,s),f=flagsAt(p.x,p.y);assert.equal(f&F.BUILD,0);assert.ok(f&(F.ROAD|F.PAVE),r.id+' '+l.from+' '+l.to)}
  const end=sample(l,l.len),start=sample(r.legs[(i+1)%r.legs.length],0);assert.ok(Math.hypot(end.x-start.x,end.y-start.y)<1)
 }
})
test('board only in the right direction and each stop serves the advertised destinations',()=>{
 for(const r of buildBusRoutes())for(const from of r.stops)for(const to of r.stops){if(from===to)continue
  assert.ok(validBusTrip(from,to,r.id))
  assert.ok(r.cycle.some((p,i)=>p===from&&busWillReach(r,i,to)))
 }
 const r=buildBusRoutes()[0];assert.equal(busWillReach(r,1,'bus-business'),true);assert.equal(busWillReach(r,4,'bus-business'),false)
 assert.equal(nextBusStop({route:r,index:r.cycle.length-1}),r.cycle[0])
 assert.equal(validBusTrip('bus-park','bus-tech','12'),null)
 assert.ok(busOptions('bus-east').length>3)
})
test('valid bus fare charges once for one action and does not advance the already-running shift clock',()=>{
 const old=freshShift(),next=action(old,{type:'BUS_FARE',from:'bus-park',to:'bus-west',line:'12'})
 assert.equal(next.money,old.money-FARES.bus);assert.equal(next.minute,old.minute)
 assert.equal(action(old,{type:'BUS_FARE',from:'bus-park',to:'bus-tech',line:'12'}),old)
 const broke={...old,money:0};assert.equal(action(broke,{type:'BUS_FARE',from:'bus-park',to:'bus-west',line:'12'}),broke)
})
test('tube charges exact fictional fare and journey time, rejects invalid or unaffordable tickets',()=>{
 const old=freshShift(),from='tube-park',to='tube-tech',trip=tubeTrip(from,to)
 const next=action(old,{type:'TUBE_TRIP',from,to});assert.equal(next.money,old.money-FARES.tube);assert.equal(next.minute,old.minute+trip.minutes)
 const broke={...old,money:1};assert.equal(action(broke,{type:'TUBE_TRIP',from,to}),broke)
 assert.equal(action(old,{type:'TUBE_TRIP',from,to:'bus-west'}),old)
})
