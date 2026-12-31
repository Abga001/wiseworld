import Phaser from 'phaser'
import StreetScene from './scenes/StreetScene.js'
class Bridge {
 constructor(){this.listeners=new Map()}
 on(event,fn){if(!this.listeners.has(event))this.listeners.set(event,new Set());this.listeners.get(event).add(fn)}
 off(event,fn){this.listeners.get(event)?.delete(fn)}
 emit(event,payload){this.listeners.get(event)?.forEach(fn=>fn(payload))}
}
export function createGJAGame(parent,initial={}){
 const bridge=new Bridge()
 const game=new Phaser.Game({
  type:Phaser.AUTO,parent,width:480,height:360,backgroundColor:'#273d31',pixelArt:true,roundPixels:true,
  scale:{mode:Phaser.Scale.RESIZE,autoCenter:Phaser.Scale.CENTER_BOTH},
  physics:{default:'arcade',arcade:{gravity:{y:0},debug:false,fixedStep:false}},scene:[],banner:false,audio:{noAudio:true},loader:{imageLoadType:'HTMLImageElement'}
 })
 game.scene.add('StreetScene',StreetScene,true,{bridge,initial})
 return {game,bridge}
}
