import test from 'node:test'
import assert from 'node:assert/strict'
import {action,freshShift,dateKey,hiringFor,questionsFor,dressed,nextTarget,clock} from '../data/shiftEngine.js'
import {LOCATIONS,DRESS,PHASE2_CONFIG as C} from '../data/shiftContent.js'
const day='2026-12-31'
const make=(field)=>freshShift(field,day)
const qualify=(s)=>{s=action(s,{type:'PRINT'});for(const id of s.hiring.slice(0,3))s=action(s,{type:'APPLY',id});return action(s,{type:'WAIT'})}
test('daily mix is deterministic and date uses local calendar',()=>{assert.equal(dateKey(new Date(2026,11,31)),day);assert.deepEqual(hiringFor(day),hiringFor(day));assert.equal(new Set(hiringFor(day)).size,5)})
test('fresh shift uses correct budget and library target',()=>{const s=make('tech');assert.equal(s.money,18);assert.equal(s.cvs,0);assert.equal(clock(s.minute),'09:00');assert.equal(nextTarget(s),'library')})
test('cannot apply without CV, duplicate applications give no reputation',()=>{let s=make();assert.equal(action(s,{type:'APPLY',id:'cafe'}),s);s=action(s,{type:'PRINT'});s=action(s,{type:'APPLY',id:'cafe'});assert.equal(s.cvs,4);assert.equal(s.rep,5);assert.equal(action(s,{type:'APPLY',id:'cafe'}),s)})
test('three applications + call-back create invitation and affordable dress code',()=>{let s=qualify(make());assert.ok(s.invitation);assert.equal(nextTarget(s),'charity');for(const options of DRESS[LOCATIONS[s.invitation.id].dress].needs)s=action(s,{type:'BUY',id:options[0]});assert.ok(dressed(s));assert.ok(s.money>=0);assert.equal(nextTarget(s),s.invitation.id)})
test('winning requires timely interview, correct kit and at least two correct answers',()=>{let s=qualify(make());const id=s.invitation.id;assert.equal(action(s,{type:'INTERVIEW',id,calm:100,correct:3}),s);for(const group of DRESS[LOCATIONS[id].dress].needs)s=action(s,{type:'BUY',id:group[0]});s=action(s,{type:'WAIT'});const won=action(s,{type:'INTERVIEW',id,calm:100,correct:3});assert.equal(won.status,'won');assert.equal(won.rep,65);assert.equal(action(won,{type:'INTERVIEW',id,calm:100,correct:3}),won)})
test('missed interview expires and later candidates remain available',()=>{let s=qualify(make());let id=s.invitation.id;s=action(s,{type:'TICK',minutes:s.invitation.time-s.minute+C.late+1});assert.ok(s.closed.includes(id));assert.equal(s.invitation,null);assert.ok(s.callbackAt)})
test('scam report is once only, no negative budget',()=>{let s=action(make(),{type:'SCAM',report:true});assert.equal(s.rep,15);assert.equal(s.money,18);assert.equal(action(s,{type:'SCAM',report:true}),s);s=action(make(),{type:'SCAM',report:false});assert.equal(s.money,0);assert.equal(s.rep,0)})
test('clock ends at 17:30 and no further actions apply',()=>{let s=action(make(),{type:'TICK',minutes:999});assert.equal(s.status,'ended');assert.equal(clock(s.minute),'17:30');assert.equal(action(s,{type:'PRINT'}),s)})
test('interviews include 3 questions and one correct choice each',()=>{for(const id of make().hiring){const q=questionsFor(id,day);assert.equal(q.length,3);for(const item of q)assert.equal(item.options.filter(o=>o.correct).length,1)}})
import {routeThroughTown,START,POSITION} from '../game/map.js'
test('route assist can reach all destinations from home on foot and by car',()=>{for(const id of ['library','charity','cafe','tech','care','works','lab','hotel','council','garage','scam']){let p=POSITION[id];assert.ok(routeThroughTown(START,{x:p.doorX,y:p.doorY}).length);assert.ok(routeThroughTown(START,{x:p.doorX,y:p.doorY+30},true).length)}})

// ---- the Tiled town (stage 1)
import {BUILDINGS,PLACES,CAR_START,canOccupy,flagsAt,F,CELL,districtAt} from '../game/map.js'
test('no building sits on a road or pavement',()=>{for(const b of BUILDINGS){if(b.style==='notice')continue;for(let y=b.y+CELL;y<b.y+b.h-CELL;y+=CELL)for(let x=b.x+CELL;x<b.x+b.w-CELL;x+=CELL)assert.ok(!(flagsAt(x,y)&(F.ROAD|F.PAVE|F.WATER)),'building at '+b.x+','+b.y+' overlaps road/water')}})
test('every door, the start and the parked car are on usable ground',()=>{for(const p of PLACES)assert.ok(canOccupy(p.doorX,p.doorY,false),p.id+' door is blocked');assert.ok(canOccupy(START.x,START.y,false));assert.ok(canOccupy(CAR_START.x,CAR_START.y,true),'car start is not on a road')})
test('every interactive place is named in a district',()=>{for(const p of PLACES)assert.notEqual(districtAt(p.doorX,p.doorY),'Wise Town',p.id)})
