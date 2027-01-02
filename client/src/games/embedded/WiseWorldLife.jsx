import EmbeddedGame from './EmbeddedGame.jsx'
// The WiseWorld life game is an early test: the bar at the top says so.
export default function WiseWorldLife() {
  return <EmbeddedGame src="/embed/wiseworld/index.html" title="WiseWorld (early test)" event="wiseworld" early />
}
