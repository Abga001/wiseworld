import {useCallback,useEffect,useMemo,useRef,useState} from 'react'
import {Link} from 'react-router-dom'
import {createGJAGame} from './game/createGame.js'
import {PLACES,POSITION,WORLD,START,ROADS,RIVERS,PONDS,PARKS,BUILDINGS,CARPARKS,DISTRICTS,PAVE,districtAt} from './game/map.js'
import {FIELDS,LOCATIONS,CLOTHES,DRESS,PHASE2_CONFIG as C,COPY,CATEGORIES} from './data/shiftContent.js'
import {action,clock,dateKey,dressed,freshShift,loadRecord,nextTarget,objective,questionsFor,saveRecord} from './data/shiftEngine.js'
import s from './GrandJobAuto.module.css'

const images=import.meta.glob('./assets/*.png',{eager:true,query:'?url',import:'default'})
const asset=(id)=>images['./assets/'+id+'.png']
const track=(event,data={})=>window.dispatchEvent(new CustomEvent('grandjobauto',{detail:{event,...data}}))
const cx=(...names)=>names.filter(Boolean).join(' ')
const PAD=[['up','↑'],['left','←'],['down','↓'],['right','→']]
const OFFICIAL='https://wiseworld.uk'
function SiteLink({to,preview,children,...props}){return preview?<a href={OFFICIAL+to} {...props}>{children}</a>:<Link to={to} {...props}>{children}</Link>}
function Btn({children,secondary=false,...props}){return <button type="button" className={cx(s.button,secondary&&s.secondary)} {...props}>{children}</button>}
function Heading({eyebrow,title,children}){return <div className={s.heading}><span className={s.eyebrow}>{eyebrow}</span><h2>{title}</h2>{children}</div>}
// The town map is drawn from the same Tiled data as the game, so it always matches.
const svgLine=pts=>pts.map((p,i)=>(i?'L':'M')+Math.round(p.x)+' '+Math.round(p.y)).join(' ')
const MAP_ART=<>
 <rect width={WORLD.width} height={WORLD.height} fill="#3f6549"/>
 {DISTRICTS.filter(d=>d.tint).map(d=><path key={d.name} d={svgLine(d.pts)+'Z'} fill={d.tint}/>)}
 {PARKS.map((p,i)=><path key={i} d={svgLine(p.pts)+'Z'} fill="#5b8f51"/>)}
 {RIVERS.map((r,i)=><path key={i} d={svgLine(r.pts)} stroke="#3b779e" strokeWidth={r.width} fill="none" strokeLinecap="round" strokeLinejoin="round"/>)}
 {PONDS.map((p,i)=><ellipse key={i} cx={p.cx} cy={p.cy} rx={p.rx} ry={p.ry} fill="#3b779e"/>)}
 {CARPARKS.map((c,i)=><rect key={'c'+i} x={c.x} y={c.y} width={c.w} height={c.h} fill="#4a505c"/>)}
 {ROADS.map((r,i)=><path key={'p'+i} d={svgLine(r.pts)+(r.closed?'Z':'')} stroke="#a3a497" strokeWidth={r.width+PAVE*2} fill="none" strokeLinecap="round" strokeLinejoin="round"/>)}
 {ROADS.map((r,i)=><path key={'r'+i} d={svgLine(r.pts)+(r.closed?'Z':'')} stroke="#30353f" strokeWidth={r.width} fill="none" strokeLinecap="round" strokeLinejoin="round"/>)}
 {BUILDINGS.filter(b=>b.style!=='notice').map((b,i)=><rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} fill={b.id?(LOCATIONS[b.id].color||'#b9c1bd'):'#6e7570'} stroke="#151a20" strokeWidth="6"/>)}
</>
function TownMap({position,target,run,onTarget,large=false}){
 const pins=PLACES.filter(p=>p.id!=='scam')
 return <div className={cx(s.map,large&&s.mapLarge)} aria-label="Town map. Choose a destination to mark it in the world.">
  <svg className={s.mapSvg} viewBox={'0 0 '+WORLD.width+' '+WORLD.height} preserveAspectRatio="xMidYMid meet" aria-hidden="true">{MAP_ART}</svg>
  {pins.map(p=>{const done=run.applications.includes(p.id);return <button key={p.id} type="button" className={cx(s.mapPin,p.id===target&&s.mapSelected,done&&s.mapDone,run.invitation?.id===p.id&&s.mapInvite)} style={{left:(p.doorX/WORLD.width*100)+'%',top:(p.doorY/WORLD.height*100)+'%'}} onClick={()=>onTarget(p.id)} aria-label={'Navigate to '+p.name} aria-pressed={p.id===target}><i/>{large&&<span>{p.sign}{done?' ✓':''}</span>}</button>})}
  <span className={s.youDot} style={{left:(position.x/WORLD.width*100)+'%',top:(position.y/WORLD.height*100)+'%'}} aria-label="Your position"/>
 </div>
}
function Progress({run}){
 const steps=[['Print CVs',run.printed],['Apply to three employers',run.applications.length>=C.applyGoal],['Receive an interview invitation',!!run.invitation||run.status==='won'],['Prepare the right kit',dressed(run)||run.status==='won'],['Secure a job offer',run.status==='won']]
 const current=steps.findIndex(([,done])=>!done)
 return <ol className={s.progress}>{steps.map(([text,done],i)=><li key={text} className={cx(done&&s.done,i===current&&s.current)}><span className={s.stepMark}>{done?'✓':i===current?'›':'·'}</span>{text}</li>)}</ol>
}
function direction(position,target){
 const p=POSITION[target];if(!p)return ''
 const dx=p.doorX-position.x,dy=p.doorY-position.y;if(Math.hypot(dx,dy)<55)return 'Nearby'
 return (Math.abs(dy)>25?(dy<0?'N':'S'):'')+(Math.abs(dx)>25?(dx<0?'W':'E'):'')
}
export default function GrandJobAutoPage({preview=false}){
 const initial=useMemo(loadRecord,[])
 const [run,setRun]=useState(()=>initial.run||freshShift())
 const [best,setBest]=useState(initial.best)
 const [resumeRun,setResumeRun]=useState(initial.run)
 const [field,setField]=useState(initial.run?.field||'driver')
 const [panel,setPanel]=useState({type:'start'})
 const [ready,setReady]=useState(false)
 const [near,setNear]=useState(null)
 const [routing,setRouting]=useState(false)
 const [position,setPosition]=useState({...START,inCar:false})
 const [manualTarget,setManualTarget]=useState(null)
 const [crt,setCrt]=useState(false)
 const [quiz,setQuiz]=useState(null)
 const [shareStatus,setShareStatus]=useState('')
 const [challenge]=useState(()=>{const m=location.hash.match(/^#beat-(\d{1,5})$/);return m?Number(m[1]):null})
 const containerRef=useRef(null), bridgeRef=useRef(null), dialogRef=useRef(null), readyRef=useRef(false), runRef=useRef(run), inputRef=useRef({})
 runRef.current=run
 const target=manualTarget||nextTarget(run)
 const activeField=panel?.type==='start'?field:run.field
 const pause=!!panel||run.status!=='playing'
 const dispatch=useCallback((a)=>setRun(prev=>action(prev,a)),[])
 const close=()=>{setPanel(null);setQuiz(null)}
 useEffect(()=>{
  const node=containerRef.current;if(!node)return
  const {game,bridge}=createGJAGame(node,{field:runRef.current.field})
  bridgeRef.current=bridge
  const handlers={
   READY:()=>{readyRef.current=true;setReady(true);bridge.emit('SHIFT_STATE',runRef.current);bridge.emit('TARGET',nextTarget(runRef.current))},
   NEAR:setNear,POSITION:setPosition,ROUTING:setRouting,
   OPEN_JOB_CARD:id=>{setQuiz(null);setPanel({type:'place',id});bridge.emit('UI_PAUSE',true);track('job_card',{job:id})},
   CRASH:()=>dispatch({type:'CRASH'})
  }
  for(const [event,fn] of Object.entries(handlers))bridge.on(event,fn)
  return ()=>{readyRef.current=false;for(const [event,fn] of Object.entries(handlers))bridge.off(event,fn);game.destroy(true);bridgeRef.current=null}
 },[dispatch])
 useEffect(()=>{if(ready){bridgeRef.current?.emit('UI_PAUSE',pause);inputRef.current={}}},[ready,pause])
 useEffect(()=>{if(ready)bridgeRef.current?.emit('FIELD',activeField)},[ready,activeField])
 useEffect(()=>{if(ready)bridgeRef.current?.emit('TARGET',target)},[ready,target])
 useEffect(()=>{if(ready)bridgeRef.current?.emit('SHIFT_STATE',run)},[ready,run.applications,run.invitation,run.scam])
 useEffect(()=>{if(!ready||pause)return;const t=setInterval(()=>{if(!document.hidden)dispatch({type:'TICK',minutes:1})},C.secondsPerMinute*1000);return()=>clearInterval(t)},[ready,pause,dispatch])
 useEffect(()=>{if(panel?.type==='start')return;saveRecord(run,best);if(run.rep>best)setBest(run.rep)},[run,best,panel?.type])
 useEffect(()=>{if(run.status!=='playing'&&panel?.type!=='end'){setPanel({type:'end'});setQuiz(null);track(run.status==='won'?'offer':'shift_end',{job:run.offer,score:run.rep})}},[run.status,run.offer,run.rep,panel?.type])
 useEffect(()=>{if(panel)dialogRef.current?.focus();},[panel?.type,panel?.id,quiz?.index,quiz?.feedback])
 useEffect(()=>{if(!panel)return;const key=e=>{if(e.key==='Escape'&&!['start','end','interview'].includes(panel.type)){e.preventDefault();close()}if(e.key==='Tab'){const focusable=dialogRef.current?.querySelectorAll('button:not([disabled]),a[href],input:not([disabled])');if(!focusable?.length)return;const first=focusable[0],last=focusable[focusable.length-1];if(e.shiftKey&&(document.activeElement===first||document.activeElement===dialogRef.current)){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[panel?.type])
 useEffect(()=>{if(run.invitation)setManualTarget(null)},[run.invitation?.id])
 const start=(resume=false)=>{
  const next=resume&&resumeRun?resumeRun:freshShift(field)
  setResumeRun(null)
  setRun(next);setManualTarget(null);setPosition({...START,inCar:false});setNear(null);setPanel(null);setQuiz(null);setShareStatus('')
  bridgeRef.current?.emit('RESET',{field:next.field})
  track('start',{field:next.field,day:next.day,resumed:resume})
 }
 const setDir=(dir,value)=>{inputRef.current={...inputRef.current,[dir]:value};bridgeRef.current?.emit('MOBILE_INPUT',{[dir]:value})}
 const chooseTarget=id=>{setManualTarget(id);if(panel?.type==='map')close()}
 const wait=()=>{dispatch({type:'WAIT'});setManualTarget(null);close()}
 const beginInterview=(id)=>{
  if(!dressed(run)||!run.invitation||run.invitation.id!==id||run.minute<run.invitation.time||run.minute>run.invitation.time+C.late)return
  setQuiz({id,questions:questionsFor(id,run.day),index:0,calm:70,correct:0,feedback:null});setPanel({type:'interview',id})
 }
 const answer=opt=>{if(!quiz||quiz.feedback)return;setQuiz({...quiz,calm:Math.max(0,Math.min(100,quiz.calm+opt.delta)),correct:quiz.correct+Number(opt.correct),feedback:opt.feedback})}
 const nextQuestion=()=>{
  if(quiz.index===quiz.questions.length-1||quiz.calm===0){
   const passed=quiz.calm>=50&&quiz.correct>=2
   dispatch({type:'INTERVIEW',id:quiz.id,calm:quiz.calm,correct:quiz.correct})
   track('interview',{job:quiz.id,passed,calm:quiz.calm})
   setQuiz(null);setPanel(null);setManualTarget(null)
  }else setQuiz({...quiz,index:quiz.index+1,feedback:null})
 }
 const share=async()=>{
  const url=location.origin+(preview?'/':C.playPath)+'#beat-'+run.rep
  const text='Can you beat my '+run.rep+' REP in Grand Job Auto?'
  try{if(navigator.share)await navigator.share({title:'Grand Job Auto',text,url});else if(navigator.clipboard){await navigator.clipboard.writeText(url);setShareStatus('Challenge link copied!')}else setShareStatus(url)}catch(e){if(e?.name!=='AbortError')setShareStatus(url)}
 }
 const onAct=()=>{if(ready&&!pause)bridgeRef.current?.emit('MOBILE_ACTION')}
 const isWaiting=run.callbackAt!=null&&!run.invitation
 const canWait=(run.callbackAt!=null&&!run.invitation)||(run.invitation&&run.minute<run.invitation.time)
 const nearLabel=near==='car'?'Drive':near==='exit'?'Exit car':near?LOCATIONS[near]?.sign:'ACT'
 const targetPlace=LOCATIONS[target]
 const fieldInfo=FIELDS.find(f=>f.id===run.field)||FIELDS[0]
 const modalPlace=panel?.type==='place'?LOCATIONS[panel.id]:null
 const canAct=!!near||position.inCar
 const modalTitle=panel?.type==='start'?'Grand Job Auto':panel?.type==='end'?'Shift complete':panel?.type==='map'?'Town map':panel?.type==='help'?'How to play':panel?.type==='interview'?'Interview':modalPlace?.name||'Shift'
 return <div className={s.page}>
  <div className={s.stripe} aria-hidden="true"><i/><i/><i/><i/></div>
  <header className={s.top}>
   <div className={s.brand}><SiteLink to="/play" preview={preview} className={s.closeLink} aria-label="Back to WiseWorld games">×</SiteLink><div><strong>WISEWORLD<span className={s.brandPlay}> / PLAY</span></strong><h1>GRAND JOB AUTO</h1></div></div>
   <div className={s.topActions}><button type="button" className={s.smallBtn} onClick={()=>setPanel({type:'help'})} aria-label="How to play">?</button><button type="button" className={cx(s.smallBtn,crt&&s.selected)} onClick={()=>setCrt(!crt)} aria-pressed={crt}>CRT</button><button type="button" className={s.smallBtn} onClick={()=>setPanel({type:'map'})}>MAP</button></div>
  </header>
  <div className={s.hud}>
   <div><span>TIME</span><strong className={s.time}>{clock(run.minute)}</strong></div>
   <div><span>BUDGET</span><strong>£{run.money}</strong></div>
   <div><span>CVs</span><strong>{run.cvs}<small>/{C.cvsPerPrint}</small></strong></div>
   <div><span>REP</span><strong>{run.rep}</strong></div>
   <div className={s.shiftHud}><span>SHIFT</span><strong>{run.applications.length}<small>/3 APPS</small></strong></div>
   <div className={s.dayBar}><div style={{width:Math.min(100,((run.minute-C.dayStart)/(C.dayEnd-C.dayStart))*100)+'%'}}/></div>
  </div>
  <main className={s.main}>
   <section className={s.worldArea} aria-label="Playable town">
    <div className={s.world}>
     <div ref={containerRef} className={s.canvas}/>
     {!ready&&<div className={s.loading}>Loading town…</div>}
     {crt&&<div aria-hidden="true" className={s.scanlines}/>}
     <div className={s.worldTop}><span className={s.locationLabel}><span className={s.liveDot}/> {position.inCar?'DRIVING':'ON FOOT'} <b>·</b> {districtAt(position.x,position.y).toUpperCase()}</span><span className={s.compass}>N<br/><b>▲</b></span></div>
     <div className={s.waypoint}><span className={s.destinationIcon}>◇</span><div><span>{manualTarget?'WAYPOINT':'NEXT STOP'}</span><strong>{targetPlace?.sign||'TOWN'}</strong></div><b>{direction(position,target)}</b><button type="button" onClick={()=>bridgeRef.current?.emit('ROUTE',target)} disabled={pause||!ready} aria-label={routing?'Stop route':'Travel to waypoint'}>{routing?'STOP':'GO'}</button></div>
    </div>
    <div className={s.objectiveMobile}><span className={s.eyebrow}>CURRENT MISSION</span><strong>{objective(run)}</strong>{isWaiting&&<button onClick={wait}>WAIT FOR CALL</button>}</div>
   </section>
   <aside className={s.sidebar}>
    <div className={s.profile}><img src={asset(run.field+'-0')} alt="Helmeted driver"/><div><span className={s.eyebrow}>YOUR SHIFT</span><h2>{fieldInfo.name}</h2><span>{dateKey()===run.day?'Today’s shift':run.day} · Best {best} REP</span></div></div>
    <div className={s.mission}><span className={s.eyebrow}>CURRENT MISSION</span><h2>{objective(run)}</h2><Progress run={run}/>{canWait&&<Btn onClick={wait}>{isWaiting?'Wait for call-back':'Wait until interview'}</Btn>}</div>
    <div className={s.mapWrap}><div className={s.sectionTitle}><span>TOWN MAP</span><button onClick={()=>setPanel({type:'map'})} aria-label="Expand town map">+</button></div><TownMap position={position} target={target} run={run} onTarget={chooseTarget}/><p>Choose a place to set your waypoint.</p><button className={s.scamNav} onClick={()=>chooseTarget('scam')}>NOTICE BOARD · PARK</button></div>
    {run.invitation&&<div className={s.callout}><span className={s.eyebrow}>INTERVIEW INVITATION</span><strong>{LOCATIONS[run.invitation.id].name} · {clock(run.invitation.time)}</strong><span>{DRESS[LOCATIONS[run.invitation.id].dress].name}</span></div>}
   </aside>
  </main>
  <footer className={s.bottom}>
   <div className={s.notice} role="status"><div className={s.noticeIcon}>WW</div><div><span>{run.invitation?'RECRUITMENT UPDATE':'SHIFT UPDATE'}</span><p>{run.notice}</p></div></div>
   <div className={s.controls}>
    <div className={s.pad} aria-label="Movement controls">{PAD.map(([dir,arrow])=><button key={dir} type="button" className={s.padBtn} style={{gridArea:dir}} aria-label={'Move '+dir} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);setDir(dir,true);bridgeRef.current?.emit('MOBILE_STEP',dir)}} onPointerUp={()=>setDir(dir,false)} onLostPointerCapture={()=>setDir(dir,false)} onPointerCancel={()=>setDir(dir,false)} onClick={e=>{if(e.detail===0)bridgeRef.current?.emit('MOBILE_STEP',dir)}} onContextMenu={e=>e.preventDefault()}>{arrow}</button>)}</div>
    <span className={s.desktopHelp}>WASD / ARROWS<br/><small>HOLD TO MOVE</small></span>
    <button type="button" className={cx(s.act,!canAct&&s.actQuiet)} disabled={!canAct||pause||!ready} onClick={onAct}><b>{nearLabel||'ACT'}</b><span>E / SPACE</span></button>
   </div>
  </footer>
  {panel&&<div className={s.overlay} role="presentation">
   <div ref={dialogRef} className={cx(s.dialog,panel.type==='start'&&s.intro,panel.type==='end'&&s.end,panel.type==='map'&&s.mapDialog)} tabIndex={-1} role="dialog" aria-modal="true" aria-label={modalTitle}>
    {!['start','end','interview'].includes(panel.type)&&<button type="button" className={s.modalClose} onClick={close} aria-label="Close panel">×</button>}
    {panel.type==='start'&&<>
     <div className={s.introMain}>
      <div className={s.introContent}><div className={s.gameLogo}><span>WISEWORLD PRESENTS</span><h2>GRAND<br/>JOB <em>AUTO</em></h2><div className={s.racingStripe}/></div><p>{COPY.intro}</p><div className={s.shiftStart}><span>09:00 — 17:30</span><span>£18 STARTING BUDGET</span></div></div>
      <div className={s.artwork} aria-hidden="true"><div className={s.artHalo}/><img className={s.heroCar} src={asset('car-3')}/><img className={s.heroDriver} src={asset(field+'-0')}/><span>WW</span></div>
     </div>
     {challenge!==null&&<div className={s.challenge}>Friend challenge: beat {challenge} REP.</div>}
     <span className={s.eyebrow}>CHOOSE YOUR DRIVER</span>
     <div className={s.fieldGrid}>{FIELDS.map(f=><button type="button" key={f.id} className={cx(s.field,field===f.id&&s.fieldSelected)} aria-pressed={field===f.id} onClick={()=>setField(f.id)}><img src={asset(f.id+'-0')} alt=""/><span style={{color:f.colour}}>{f.name}</span></button>)}</div>
     <div className={s.introActions}><Btn disabled={!ready} onClick={()=>start(false)}>{ready?'START SHIFT':'LOADING TOWN…'}</Btn>{resumeRun&&<Btn secondary disabled={!ready} onClick={()=>start(true)}>CONTINUE SHIFT</Btn>}<SiteLink preview={preview} to="/play" className={s.textLink}>Back to Play</SiteLink></div>
     <p className={s.disclaimer}>{COPY.fictional}</p>
    </>}
    {panel.type==='map'&&<><Heading eyebrow="WISE TOWN" title="Choose a destination"><p>Mark a location and follow its compass direction. Walk or drive there yourself, or use GO on the waypoint to follow the route.</p></Heading><TownMap large position={position} target={target} run={run} onTarget={chooseTarget}/><div className={s.mapLegend}><span><i/> You</span><span>Yellow = waypoint</span><span>Green = CV delivered</span><span>Red ring = interview</span></div><Btn secondary onClick={()=>chooseTarget('scam')}>Find the notice board</Btn><Btn secondary onClick={()=>{setManualTarget(null);close()}}>Follow mission route</Btn></>}
    {panel.type==='help'&&<><Heading eyebrow="HOW TO PLAY" title="Find your way in"><p>{COPY.travel}</p></Heading><Progress run={run}/><p>{COPY.fictional}</p><Btn onClick={close}>Back to shift</Btn></>}
    {modalPlace&&panel.type==='place'&&<>
     <Heading eyebrow={modalPlace.employer?CATEGORIES[modalPlace.category]:modalPlace.sign} title={modalPlace.name}>{modalPlace.employer&&<p>{modalPlace.role}</p>}</Heading>
     {modalPlace.id==='library'&&<><p>{modalPlace.instruction}</p><div className={s.statBox}><span>Copies in bag</span><strong>{run.cvs}/5</strong></div><Btn disabled={run.cvs>=5} onClick={()=>{dispatch({type:'PRINT'});setManualTarget(null);close()}}>PRINT CVs · FREE</Btn></>}
     {modalPlace.id==='charity'&&<>
      <p>{modalPlace.instruction}</p>
      {run.invitation&&<div className={s.tip}><strong>Required: {DRESS[LOCATIONS[run.invitation.id].dress].name}</strong><span>{DRESS[LOCATIONS[run.invitation.id].dress].tip}</span></div>}
      <div className={s.statBox}><span>Available budget</span><strong>£{run.money}</strong></div>
      <div className={s.shop}>{Object.entries(CLOTHES).map(([id,item])=>{const owned=run.outfit[item.slot]===id;return <button type="button" key={id} className={cx(s.shopItem,owned&&s.equipped)} disabled={owned?false:run.money<item.price} onClick={()=>dispatch(owned?{type:'REMOVE',slot:item.slot}:{type:'BUY',id})}><span className={s.swatch} style={{background:item.color}}/><span><strong>{item.name}</strong><small>{owned?'Equipped · remove':item.tags.map(t=>t==='site'?'Site kit':t==='casual'?'Smart casual':t==='smart'?'Smart':'Not interview kit').join(' / ')}</small></span><b>{owned?'✓':'£'+item.price}</b></button>})}</div>
      <Btn onClick={()=>{setManualTarget(null);close()}}>BACK TO TOWN</Btn>
     </>}
     {modalPlace.id==='scam'&&<><div className={s.fakeAdvert}><span>HIRING IMMEDIATELY</span><strong>YOUR DREAM JOB!</strong><p>{modalPlace.instruction}</p></div><p>{run.scam?run.notice:'Is this advert legitimate?'}</p>{!run.scam?<><Btn onClick={()=>{dispatch({type:'SCAM',report:true});close()}}>REPORT ADVERT</Btn><Btn secondary onClick={()=>{dispatch({type:'SCAM',report:false});close()}}>PAY RESERVATION FEE</Btn></>:<Btn onClick={close}>BACK TO TOWN</Btn>}<p className={s.disclaimer}>{run.scam?modalPlace.tip:''}</p></>}
     {modalPlace.id==='home'&&<><p>{modalPlace.instruction}</p><Progress run={run}/>{canWait&&<Btn onClick={wait}>WAIT {isWaiting?'FOR CALL-BACK':'UNTIL INTERVIEW'}</Btn>}<Btn secondary onClick={close}>BACK TO TOWN</Btn></>}
     {modalPlace.employer&&<>
      <div className={s.tip}><strong>CV tip</strong><span>{modalPlace.cvHint}</span></div>
      {run.invitation?.id===modalPlace.id?<><div className={s.callInfo}><strong>Interview · {clock(run.invitation.time)}</strong><span>Dress code: {DRESS[modalPlace.dress].name}</span><span>{dressed(run)?DRESS[modalPlace.dress].good:COPY.dressBad}</span></div>
       {!dressed(run)?<Btn onClick={()=>{setManualTarget('charity');close()}}>FIND CHARITY SHOP</Btn>:run.minute<run.invitation.time?<Btn onClick={()=>dispatch({type:'WAIT'})}>WAIT UNTIL {clock(run.invitation.time)}</Btn>:<Btn onClick={()=>beginInterview(modalPlace.id)}>START INTERVIEW</Btn>}
      </>:run.applications.includes(modalPlace.id)?<><p>{run.closed.includes(modalPlace.id)?'You have already interviewed here. Try another employer.':'CV already delivered. Keep applying while you wait.'}</p><Btn secondary onClick={close}>BACK TO TOWN</Btn></>:<><p>{run.cvs?'Hand in a CV to express your interest.':'You need a CV. Visit the library to print copies.'}</p><Btn onClick={()=>{if(run.cvs){dispatch({type:'APPLY',id:modalPlace.id});track('application',{job:modalPlace.id});setManualTarget(null)}else setManualTarget('library');close()}}>{run.cvs?'HAND IN CV':'FIND LIBRARY'}</Btn></>}
     </>}
    </>}
    {panel.type==='interview'&&quiz&&<>
     <Heading eyebrow={LOCATIONS[quiz.id].name} title="Interview"/>
     <div className={s.calm}><span>CALM METER</span><strong>{quiz.calm}%</strong><div><i style={{width:quiz.calm+'%',background:quiz.calm>=50?'#7cd9a5':'#e8553d'}}/></div></div>
     <span className={s.eyebrow}>QUESTION {quiz.index+1} / {quiz.questions.length}</span>
     <h3>{quiz.questions[quiz.index].q}</h3>
     {quiz.feedback?<><div className={s.tip}><strong>Feedback</strong><span>{quiz.feedback}</span></div><Btn onClick={nextQuestion}>{quiz.index===quiz.questions.length-1||quiz.calm===0?'FINISH INTERVIEW':'NEXT QUESTION'}</Btn></>:<div className={s.options}>{quiz.questions[quiz.index].options.map((opt,i)=><button type="button" key={i} onClick={()=>answer(opt)}><span>{String.fromCharCode(65+i)}</span>{opt.text}</button>)}</div>}
    </>}
    {panel.type==='end'&&<>
     <div className={s.endSplash}><img src={asset(run.field+'-8')} alt="Helmeted WiseWorld racer"/><div><span className={s.eyebrow}>SHIFT COMPLETE</span><h2>{run.status==='won'?'OFFER SECURED!':'DAY OVER'}</h2><p>{run.offer?LOCATIONS[run.offer].name+' · '+LOCATIONS[run.offer].role:clock(run.minute)}</p></div></div>
     <div className={s.endStats}><div><span>SCORE</span><strong>{run.rep}</strong></div><div><span>BEST</span><strong>{Math.max(best,run.rep)}</strong></div><div><span>APPLICATIONS</span><strong>{run.applications.length}</strong></div></div>
     <p>{run.notice}</p>{challenge!==null&&<p>{run.rep>challenge?'Challenge beaten!':'Friend’s target: '+challenge+' REP.'}</p>}
     <Btn onClick={()=>{setField(run.field);setPanel({type:'start'});setShareStatus('');setRun(freshShift(run.field))}}>PLAY AGAIN</Btn><Btn secondary onClick={share}>DARE A FRIEND</Btn>{shareStatus&&<p className={s.share} role="status">{shareStatus}</p>}
     <div className={s.endLinks}><SiteLink preview={preview} to="/opportunities">Search real jobs</SiteLink><SiteLink preview={preview} to="/guides/interview-preparation">Interview guide</SiteLink><SiteLink preview={preview} to="/play">All games</SiteLink></div>
    </>}
   </div>
  </div>}
 </div>
}
