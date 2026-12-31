// Ghosted: a one-tap race through a haunted office. They never replied. Punch back.
import ArcadeShell from '../arcade/ArcadeShell'
import { ART, SPRITES } from './art'
import { createGhosted, loadSave, readChallenge, track } from './engine'
import { FIELDS, LEVELS } from './settings'

const GAME = { create: createGhosted, loadSave, readChallenge, track, art: ART, sprites: SPRITES, fields: FIELDS, levels: LEVELS }
const COPY = {
  title: ['GHOSTED'], go: 'CLOCK OUT', line: 'Tap to jump. Tap in the air to punch.', hint: 'Tap to jump. Tap again to punch',
  pick: 'Choose your player', change: 'Change player', label: 'A character running through a haunted office',
}
const LOOK = { '--title': 'min(13.6cqw, 10cqh)', '--sound-top': 'calc(60px + min(13.6cqw, 10cqh))', '--toast-top': '116px', '--low-top': '116px' }

export default function Ghosted() {
  return <ArcadeShell game={GAME} copy={COPY} look={LOOK} />
}
