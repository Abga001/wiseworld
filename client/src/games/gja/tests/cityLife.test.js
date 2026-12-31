import test from 'node:test'
import assert from 'node:assert/strict'
import {buildNetwork,lanePose,nextJunction,pedestrianRoutes,sample,turnOptions,duskLevel} from '../game/cityLife.js'
import {F, flagsAt, ROADS} from '../game/map.js'
const lanes=buildNetwork()
test('all ten named roads connect to town network and all links are reciprocal',()=>{
  const visited=new Set(), todo=[lanes[0]]
  while(todo.length){const l=todo.pop();if(visited.has(l))continue;visited.add(l);for(const h of l.links)todo.push(h.to)}
  assert.equal(visited.size,ROADS.length)
  for(const l of lanes)for(const h of l.links)assert.ok(h.to.links.some(r=>r.to===l))
})
test('roundabout joins all five approaches and permits clockwise circulation only',()=>{
  const ring=lanes.find(l=>l.closed)
  assert.equal(ring.links.length,5)
  for(const l of lanes)for(const h of l.links.filter(h=>h.to===ring))assert.deepEqual(turnOptions(h).map(x=>x.dir),[1])
  assert.ok(nextJunction(ring,ring.len-1,1,100))
})
test('street turns respect destination vehicle restrictions and non-closed bounds',()=>{
  for(const l of lanes)for(const h of l.links){
    assert.deepEqual(turnOptions(h,['Not a road']),[])
    for(const d of turnOptions(h))assert.ok(d.s>=0&&d.s<=d.lane.len)
  }
})
test('left-hand lanes are on driveable road and sampled poses are finite',()=>{
  for(const l of lanes)for(let s=32;s<l.len-32;s+=24)for(const dir of l.closed?[1]:[-1,1]){
    const p=lanePose(l,s,dir);assert.ok(Number.isFinite(p.x+p.y+p.hx+p.hy));assert.ok(flagsAt(p.x,p.y)&F.ROAD)
  }
})
test('pedestrian routes include nine marked crossings and remain on paved areas',()=>{
  const routes=pedestrianRoutes(lanes)
  assert.equal(routes.filter(r=>r.kind==='crossing').length,9)
  assert.ok(routes.filter(r=>r.kind==='sidewalk').length>=25)
  for(const r of routes)for(let s=0;s<=r.len;s+=3){
    const p=sample(r,s),f=flagsAt(p.x,p.y)
    assert.ok(f&F.PAVE);assert.equal(f&F.BUILD,0)
    if(r.kind==='sidewalk')assert.equal(f&F.ROAD,0)
  }
})
test('clock fades smoothly to dusk',()=>{
  assert.equal(duskLevel(540),0);assert.equal(duskLevel(915),0);assert.ok(duskLevel(975)>0&&duskLevel(975)<1);assert.equal(duskLevel(1050),1);assert.equal(duskLevel(1200),1)
})
