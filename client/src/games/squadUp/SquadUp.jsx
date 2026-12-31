// Squad Up: build your crew, pick the right gates and beat the giant interviewers.
import ArcadeShell from '../arcade/ArcadeShell'
import { ART, SPRITES } from './art'
import { createSquadUp, loadSave, readChallenge, track } from './engine'
import { FIELDS, LEVELS } from './settings'

const GAME = { create: createSquadUp, loadSave, readChallenge, track, art: ART, sprites: SPRITES, fields: FIELDS, levels: LEVELS }
const COPY = {
  title: ['SQUAD', 'UP'], go: 'LET’S GO', line: 'Pick your crew. Drag to move.', hint: 'Drag to move your crew',
  pick: 'Choose your crew', change: 'Change crew', label: 'A crew of small characters running up a bridge',
}
const LOOK = { '--title': 'min(18.2cqw, 11cqh)', '--sound-top': 'calc(54px + min(18.2cqw, 11cqh) * 0.95)', '--toast-top': '78px', '--low-top': '56cqh' }

export default function SquadUp() {
  return <ArcadeShell game={GAME} copy={COPY} look={LOOK} />
}
