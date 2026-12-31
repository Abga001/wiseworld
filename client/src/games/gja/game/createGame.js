// Starts the Phaser game and returns a small event bridge, so React and the 60fps canvas never fight.
import Phaser from 'phaser'
import StreetScene from './scenes/StreetScene'

class SimpleBridge {
  constructor() { this.listeners = {} }
  on(event, fn) { (this.listeners[event] ||= []).push(fn) }
  off(event, fn) { if (this.listeners[event]) this.listeners[event] = this.listeners[event].filter((f) => f !== fn) }
  emit(event, payload) { (this.listeners[event] || []).forEach((fn) => fn(payload)) }
}

export function createGJAGame(parentElement) {
  const bridge = new SimpleBridge()
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: parentElement,
    width: 960,
    height: 540,
    backgroundColor: '#0c0c0f',
    pixelArt: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: { gravity: { y: 0 }, debug: false } },
    scene: [], // added below, so the scene starts with the bridge already in hand
    banner: false,
  })
  game.scene.add('StreetScene', StreetScene, true, { bridge })
  return { game, bridge }
}
