import {useEffect,useRef} from 'react'

// Low-resolution title illustration. Fixed seed keeps the skyline steady on driver swaps.
export default function Skyline(){
 const canvas=useRef(null)
 useEffect(()=>{
  const ctx=canvas.current.getContext('2d')
  let seed=13
  const roll=n=>Math.floor(n*((seed=seed*16807%2147483647)/2147483647))
  const box=(colour,x,y,w,h)=>{ctx.fillStyle=colour;ctx.fillRect(Math.floor(x),Math.floor(y),w,h)}
  const ink='#111831',light='#ffdf96'
  const sky=ctx.createLinearGradient(0,0,0,106)
  ;['#5954a0','#c86899','#ff9068','#ffd386'].forEach((c,i)=>sky.addColorStop(i/3,c))
  box(sky,0,0,400,140)
  for(let y=-31;y<=31;y++){
   const w=Math.round(Math.sqrt(961-y*y))
   if(y<5||y%5)box('#fff1af',303-w,52+y,w*2,1)
  }
  for(let i=0;i<26;i++){
   const x=roll(400),y=roll(55)+3
   for(let j=0;j<4;j++)box('#ffd1ac66',x+roll(24),y+roll(4),roll(35)+6,1)
  }
  for(let i=0;i<7;i++){
   const x=225+roll(45),y=9+roll(22)
   box(ink,x,y,2,1);box(ink,x+2,y+1,1,1);box(ink,x+3,y,2,1)
  }
  for(const [layer,col] of ['#ab5679','#593f70','#29294e'].entries()){
   for(let x=0;x<400;){
    const w=8+roll(18),y=48+layer*17+roll(30)
    box(col,x,y,w,115-y);box(col,x+2,y-3,w-6,4)
    if(roll(3)===0)box(col,x+4,y-11,1,10)
    for(let j=x+2;j<x+w-1;j+=4)for(let k=y+3;k<100;k+=5)if(roll(3)===0)box(layer?light:'#ffad83',j,k,2,2)
    x+=w+roll(3)
   }
  }
  // Clock tower and elevated railway
  box(ink,356,34,19,68);box(ink,354,33,23,4);box(ink,365,4,1,28)
  for(let i=0;i<10;i++)box(ink,365-i,12+i*2,i*2+1,3)
  for(let i=-6;i<=6;i++){const w=Math.round(Math.sqrt(36-i*i));box(light,365-w,45+i,2*w+1,1)}
  box(ink,365,40,1,6);box(ink,365,45,4,1)
  for(let i=359;i<374;i+=4)box('#bb7583',i,56,2,28)
  box(ink,0,96,400,6)
  for(let x=0;x<400;x+=28)box(ink,x,102,5,14)
  for(let x=186;x<340;x+=38){
   box('#eb6550',x,85,37,10);box('#fee6b3',x+1,84,35,2)
   for(let j=2;j<34;j+=6)box(ink,x+j,87,4,4)
  }
  box(ink,0,110,400,30)
  for(let x=0;x<400;x+=40)box('#916078',x,121,22,2)
  box('#f6b66c',0,135,400,2)
 },[])
 return <canvas ref={canvas} className={styles.skyline} width="400" height="140" aria-hidden="true"/>
}
import styles from './GrandJobAuto.module.css'
