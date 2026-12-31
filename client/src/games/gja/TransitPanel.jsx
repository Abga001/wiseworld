import {useEffect,useRef,useState} from 'react'
import {BUS_LINES,STATIONS,TRANSIT,TUBE_LINES,busOptions,tubeTrip,FARES} from './game/transit.js'
import s from './GrandJobAuto.module.css'

// A schematic original network diagram, not a reproduction of London's map.
const XY={'tube-tech':[54,32],'tube-health':[300,32],'tube-high':[178,113],'tube-park':[83,177],'tube-business':[290,177],'tube-docks':[83,242]}
// Label offsets chosen so no name sits on a line.
const LABEL={'tube-tech':[12,4,'start'],'tube-health':[-12,4,'end'],'tube-high':[14,4,'start'],'tube-park':[-12,4,'end'],'tube-business':[0,22,'middle'],'tube-docks':[12,4,'start']}
function NetworkDiagram({current}){
 return <svg viewBox="0 0 365 268" className={s.transitDiagram} role="img" aria-label="Meridian line: Tech Quarter, High Street, Parkside, Docks. Crosstown line: Hospital Campus, High Street, Business District. Change at High Street.">
  {TUBE_LINES.map(l=><polyline key={l.id} points={l.stops.map(id=>XY[id].join(',')).join(' ')} stroke={l.color} strokeWidth="7" fill="none" strokeLinejoin="round" strokeLinecap="round"/>)}
  {STATIONS.map(p=>{const [x,y]=XY[p.id],[lx,ly,anchor]=LABEL[p.id];return <g key={p.id}>
   <circle cx={x} cy={y} r={p.id==='tube-high'?8:6} fill={p.id===current?'#f2b705':'#f4f2e8'} stroke="#151c27" strokeWidth="2"/>
   <text x={x+lx} y={y+ly} textAnchor={anchor} fontSize="11" fontWeight="800" fill={p.id===current?'#f2b705':'#f4f2e8'} stroke="#17232d" strokeWidth="3" paintOrder="stroke">{p.name}</text>
  </g>})}
 </svg>
}
export function TransitChoose({point,run,onBus,onTube}){
 const isTube=point.mode==='tube', options=isTube?STATIONS.filter(p=>p.id!==point.id).map(p=>tubeTrip(point.id,p.id)):busOptions(point.id)
 return <>
  <div className={s.transitHeader}><span className={isTube?s.tubeIcon:s.busIcon}>{isTube?'T':'B'}</span><div><span className={s.eyebrow}>WISE TOWN {isTube?'UNDERGROUND':'BUSES'}</span><h2>{point.name}</h2><p>{isTube?'Station':'Bus stop'} · Budget £{run.money}</p></div></div>
  {isTube?<><NetworkDiagram current={point.id}/><div className={s.transitLegend}>{TUBE_LINES.map(l=><span key={l.id}><i style={{background:l.color}}/>{l.name}</span>)}</div><p>Choose a destination. Change lines at High Street if required. A single ticket costs £{FARES.tube}.</p></>:<><p>Choose a destination and wait here for a bus going that way. Board automatically when it arrives, then get off at your chosen stop.</p><div className={s.transitLegend}>{BUS_LINES.filter(l=>l.stops.includes(point.id)).map(l=><span key={l.id}><i style={{background:l.color}}/>{l.name}</span>)}</div></>}
  <div className={s.transitOptions}>{options.map(trip=>{
   const dest=TRANSIT[trip.to],line=isTube?TUBE_LINES.find(l=>l.id===trip.lines[0]):BUS_LINES.find(l=>l.id===trip.line)
   return <button key={trip.to+line.id} className={s.transitOption} disabled={run.money<trip.fare} onClick={()=>isTube?onTube(trip):onBus(trip)}>
    <span className={s.transitLine} style={{background:line.color}}>{isTube?line.name.slice(0,1):line.id}</span>
    <span><strong>{dest.name}</strong><small>{isTube?trip.minutes+' game min'+(trip.changes?' · Change at High Street':' · Direct'):trip.stops+' stop'+(trip.stops===1?'':'s')+' · '+line.name}</small></span><b>£{trip.fare}</b>
   </button>
  })}</div>
  {run.money<(isTube?FARES.tube:FARES.bus)&&<p className={s.transitWarning}>Not enough money for a ticket. You can still walk or drive.</p>}
 </>
}
export function TubeRide({trip,onArrive}){
 const [progress,setProgress]=useState(0),arriveRef=useRef(onArrive);arriveRef.current=onArrive
 useEffect(()=>{
  const duration=1100+trip.lines.length*1250+trip.changes*500,start=performance.now()
  let finished=false
  const t=setInterval(()=>{
   const p=Math.min(1,(performance.now()-start)/duration);setProgress(p)
   if(p>=1&&!finished){finished=true;clearInterval(t);arriveRef.current(trip)}
  },65)
  return ()=>clearInterval(t)
 },[trip])
 const index=Math.min(trip.lines.length-1,Math.floor(progress*trip.lines.length)),line=TUBE_LINES.find(l=>l.id===trip.lines[index])
 return <>
  <div className={s.transitHeader}><span className={s.tubeIcon}>T</span><div><span className={s.eyebrow}>ON THE UNDERGROUND</span><h2>{line.name} line</h2><p>To {TRANSIT[trip.to].name} · £{trip.fare}</p></div></div>
  <div className={s.tunnel} aria-hidden="true"><div className={s.tunnelLights}/><div className={s.railTrain}><div className={s.trainRoof}/><div className={s.trainWindows}><i/><i/><i/><i/></div><div className={s.trainStripe} style={{background:line.color}}/><div className={s.trainWheels}/></div><div className={s.rails}/></div>
  <div className={s.rideProgress}><div style={{width:(progress*100)+'%',background:line.color}}/></div>
  <ol className={s.rideStops}>{trip.stops.map((id,i)=><li key={id} className={i<=index?s.ridePassed:''}><i/>{TRANSIT[id].name}{i>0&&i<trip.lines.length&&trip.lines[i-1]!==trip.lines[i]&&<small>CHANGE</small>}</li>)}</ol>
  <p role="status">Next station: {TRANSIT[trip.stops[index+1]].name}</p>
 </>
}
