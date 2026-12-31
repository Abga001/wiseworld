import { tubeTrip, validBusTrip, FARES, TRANSIT } from '../game/transit.js'
import { PHASE2_CONFIG as C, LOCATIONS, CLOTHES, DRESS, REPLY_HIRING, REPLY_NOT, COPY, interviewFor, FIELDS } from './shiftContent.js'
export const EMPLOYERS = Object.values(LOCATIONS).filter(p=>p.employer).map(p=>p.id)
export const STORE = 'gja.v1'
export function dateKey(d=new Date()) {return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function seeded(key) {
 let h=2166136261; for (const c of key) h=Math.imul(h^c.charCodeAt(0),16777619)
 return ()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
}
export function shuffle(arr,random) {const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function hiringFor(day) {return shuffle(EMPLOYERS,seeded(day+'-hiring')).slice(0,5)}
export function freshShift(field='driver',day=dateKey()) {
 return {day,field:FIELDS.some(x=>x.id===field)?field:'driver',minute:C.dayStart,money:C.startMoney,cvs:0,printed:false,applications:[],hiring:hiringFor(day),outfit:{},rep:0,invitation:null,callbackAt:null,closed:[],scam:null,notice:'Print your CVs at the library.',status:'playing',offer:null}
}
export function clock(minute) {const n=Math.floor(minute); return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
export function dressed(state) {if(!state.invitation)return false; const items=Object.values(state.outfit);return !items.includes('partyhat') && DRESS[LOCATIONS[state.invitation.id].dress].needs.every(group=>group.some(id=>items.includes(id)))}
export function remainingCandidates(s) {return s.applications.filter(id=>s.hiring.includes(id)&&!s.closed.includes(id))}
function resolve(s) {
 if(s.status!=='playing')return s
 if(s.minute>=C.dayEnd)return {...s,minute:C.dayEnd,status:'ended',notice:COPY.noOffer}
 if(s.invitation && s.minute>s.invitation.time+C.late) {
   const id=s.invitation.id;s={...s,closed:[...s.closed,id],invitation:null,callbackAt:null,notice:'Missed interview at '+LOCATIONS[id].name+'. Give yourself travel time and let an employer know if you are running late.'}
 }
 if(!s.invitation&&s.applications.length>=C.applyGoal&&remainingCandidates(s).length) {
   if(s.callbackAt==null) s={...s,callbackAt:s.minute+C.callDelay}
   else if(s.minute>=s.callbackAt){
     const id=remainingCandidates(s)[0]; const time=Math.max(s.minute,Math.min(s.minute+C.interviewIn,C.dayEnd-12))
     s={...s,invitation:{id,time},callbackAt:null,notice:'Call-back from '+LOCATIONS[id].name+'! Interview at '+clock(time)+'. Check the dress code.'}
   }
 }
 return s
}
const advance=(s,mins)=>resolve({...s,minute:Math.min(C.dayEnd,s.minute+mins)})
export function action(s,a) {
 if(!s||s.status!=='playing')return s
 switch(a.type){
  case 'TICK':return advance(s,a.minutes??1)
  case 'BUS_FARE': {
    const trip=validBusTrip(a.from,a.to,a.line)
    if(!trip||s.money<FARES.bus)return s
    return {...s,money:s.money-FARES.bus,notice:'Bus '+trip.line+' fare paid. Enjoy the ride.'}
  }
  case 'BUS_ARRIVE':return TRANSIT[a.id]?.mode==='bus'?{...s,notice:'You have arrived at '+TRANSIT[a.id].name+'.'}:s
  case 'TUBE_TRIP': {
    const trip=tubeTrip(a.from,a.to)
    if(!trip||s.money<trip.fare)return s
    return advance({...s,money:s.money-trip.fare,notice:'Underground fare paid. You have arrived at your station.'},trip.minutes)
  }
  case 'PRINT':return s.cvs>=C.cvsPerPrint?s:advance({...s,cvs:C.cvsPerPrint,printed:true,notice:'CVs printed. Visit at least three employers.'},C.minutes.print)
  case 'APPLY':{
    const id=a.id;if(!EMPLOYERS.includes(id)||s.cvs<1||s.applications.includes(id))return s
    const r=seeded(s.day+id);const reply=s.hiring.includes(id)?REPLY_HIRING[Math.floor(r()*REPLY_HIRING.length)]:REPLY_NOT[Math.floor(r()*REPLY_NOT.length)]
    return advance({...s,cvs:s.cvs-1,applications:[...s.applications,id],rep:s.rep+5,notice:typeof reply==='string'?reply:reply.text+' '+reply.tip},C.minutes.handIn)
  }
  case 'WAIT': {
    let until=s.invitation?s.invitation.time:s.callbackAt
    if(until==null||until<=s.minute)return s
    return advance(s,until-s.minute)
  }
  case 'BUY':{
    const item=CLOTHES[a.id];if(!item||s.money<item.price||s.outfit[item.slot]===a.id)return s
    return advance({...s,money:s.money-item.price,outfit:{...s.outfit,[item.slot]:a.id},notice:item.name+' equipped.'},C.minutes.shop)
  }
  case 'REMOVE':{const outfit={...s.outfit};delete outfit[a.slot];return {...s,outfit}}
  case 'SCAM':return s.scam?s:advance({...s,scam:a.report?'reported':'paid',money:a.report?s.money:0,rep:s.rep+(a.report?15:0),notice:a.report?COPY.scamReport:COPY.scamLoss},8)
  case 'CRASH':return advance({...s,notice:'Traffic bump. You lost eight minutes. Give other road users room.'},C.minutes.crash)
  case 'INTERVIEW':{
    if(!s.invitation||s.invitation.id!==a.id||s.minute<s.invitation.time||s.minute>s.invitation.time+C.late||!dressed(s))return s
    const pass=a.calm>=50&&a.correct>=2
    if(pass)return {...s,rep:s.rep+50,status:'won',offer:a.id,closed:[...s.closed,a.id],notice:COPY.offer}
    return advance({...s,rep:s.rep+5,closed:[...s.closed,a.id],invitation:null,callbackAt:null,notice:'Interview finished. Review the feedback and keep applying.'},15)
  }
  default:return s
 }
}
export function questionsFor(id,day){
 const r=seeded(day+id+'interview')
 return interviewFor(id,arr=>shuffle(arr,r)).map(x=>({...x,options:shuffle(x.a.map(([text,feedback],i)=>({text,feedback,correct:i===0,delta:i===0?18:i===1?-18:-30})),r)}))
}
export function nextTarget(s){
 if(!s.printed||(!s.cvs&&s.applications.length<C.applyGoal))return 'library'
 if(s.invitation)return dressed(s)?s.invitation.id:'charity'
 if(s.applications.length>=C.applyGoal&&s.callbackAt)return 'home'
 if(!s.cvs)return 'library'
 return EMPLOYERS.find(id=>!s.applications.includes(id))||'home'
}
export function objective(s) {
 if(s.status==='won')return 'Job offer secured!'
 if(s.status==='ended')return 'Shift complete'
 if(!s.printed)return 'Print five CVs at the library'
 if(s.invitation)return !dressed(s)?'Get your interview outfit':'Attend your interview at '+LOCATIONS[s.invitation.id].name
 if(s.callbackAt)return 'Wait for your call-back'
 if(s.applications.length<C.applyGoal)return 'Hand in '+(C.applyGoal-s.applications.length)+' more CV'+(C.applyGoal-s.applications.length===1?'':'s')
 return 'Try more employers'
}
export function loadRecord(){
 try{const x=JSON.parse(localStorage.getItem(STORE)||'{}');return {best:Number(x.best)||0,reputation:Number(x.reputation)||0,run:x.run?.day===dateKey()&&Array.isArray(x.run.applications)&&x.run.status==='playing'?x.run:null}}catch{return {best:0,reputation:0,run:null}}
}
export function saveRecord(s,best){try{localStorage.setItem(STORE,JSON.stringify({best:Math.max(best,s.rep),reputation:s.rep,run:s.status==='playing'?s:null}))}catch{}}
