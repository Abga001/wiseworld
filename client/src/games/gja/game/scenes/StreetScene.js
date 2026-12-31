// Grand Job Auto: one playable high street. Walk, drive the car, and stop at a door to apply.
// Talks to the React page through `bridge` (see createGame.js).
import Phaser from 'phaser'
import { PHASE1_JOBS } from '../../data/phase1Jobs'

export default class StreetScene extends Phaser.Scene {
  constructor() {
    super('StreetScene')
  }

  init(data) {
    this.bridge = data.bridge // event bridge passed from createGame.js
    this.inCar = false
    this.activeJob = null
    this.inputState = { up: false, down: false, left: false, right: false }
    this.isPausedForUI = false
  }

  create() {
    const worldWidth = 960
    const worldHeight = 540
    this.physics.world.setBounds(0, 0, worldWidth, worldHeight)

    // 1. Background: high street pavement + tarmac road
    this.add.rectangle(worldWidth / 2, worldHeight / 2, worldWidth, worldHeight, 0x1a1a1d)
    this.add.rectangle(worldWidth / 2, 230, worldWidth, 120, 0x3a3a40) // north pavement
    this.add.rectangle(worldWidth / 2, 360, worldWidth, 140, 0x26262b) // road
    for (let x = 20; x < worldWidth; x += 64) this.add.rectangle(x, 360, 32, 6, 0xf2b705) // road markings

    // 2. Buildings you can't walk through, each with a door mat to stand on
    this.buildings = this.physics.add.staticGroup()
    this.jobZones = []
    PHASE1_JOBS.forEach((job) => {
      const bldg = this.add.rectangle(job.doorX, 130, 170, 150, 0x111114)
      bldg.setStrokeStyle(4, Phaser.Display.Color.HexStringToColor(job.color).color)
      this.physics.add.existing(bldg, true)
      this.buildings.add(bldg)

      this.add.text(job.doorX, 110, job.company.toUpperCase(), { fontFamily: 'Inter, sans-serif', fontSize: '13px', fontStyle: 'bold', color: '#ffffff', align: 'center' }).setOrigin(0.5)
      this.add.text(job.doorX, 135, `[${job.category}]`, { fontFamily: 'Inter, sans-serif', fontSize: '18px', color: job.color, fontStyle: 'bold' }).setOrigin(0.5)

      const mat = this.add.rectangle(job.doorX, job.doorY, 54, 24, 0xf2b705, 0.25)
      mat.setStrokeStyle(2, 0xf2b705)
      this.jobZones.push({ job, rect: mat })
    })

    // 3. The player: WiseWorld racer placeholder, red suit and white helmet with a visor
    this.player = this.add.container(100, 260)
    const body = this.add.rectangle(0, 4, 20, 22, 0xe8553d)
    const helmet = this.add.rectangle(0, -10, 18, 14, 0xffffff)
    const visor = this.add.rectangle(0, -10, 14, 6, 0x00d9ff)
    this.player.add([body, helmet, visor])
    this.physics.add.existing(this.player)
    this.player.body.setSize(20, 26)
    this.player.body.setOffset(-10, -13)
    this.player.body.setCollideWorldBounds(true)

    // 4. The car: chunky red and white hatchback
    this.car = this.add.container(220, 355)
    const chassis = this.add.rectangle(0, 0, 56, 30, 0xd62828)
    const stripe = this.add.rectangle(0, 0, 56, 8, 0xffffff)
    const windshield = this.add.rectangle(8, 0, 14, 22, 0x00d9ff)
    this.car.add([chassis, stripe, windshield])
    this.physics.add.existing(this.car)
    this.car.body.setSize(52, 28)
    this.car.body.setOffset(-26, -14)
    this.car.body.setCollideWorldBounds(true)

    this.physics.add.collider(this.player, this.buildings)
    this.physics.add.collider(this.car, this.buildings)

    // 5. The floating "[E] ..." prompt
    this.promptText = this.add.text(0, 0, '', {
      fontFamily: 'Inter, sans-serif', fontSize: '12px', fontStyle: 'bold', color: '#000000', backgroundColor: '#F2B705', padding: { x: 6, y: 3 },
    }).setOrigin(0.5).setVisible(false).setDepth(20)

    // 6. Camera
    this.cameras.main.setBounds(0, 0, worldWidth, worldHeight)
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12)

    // 7. Keyboard. Global capture is off, so Space and Enter still work on the page's buttons.
    this.cursors = this.input.keyboard.createCursorKeys()
    this.keys = this.input.keyboard.addKeys('W,A,S,D,E,SPACE')
    this.input.keyboard.disableGlobalCapture()
    this.input.keyboard.on('keydown-E', () => this.handleAction())
    this.input.keyboard.on('keydown-SPACE', () => this.handleAction())

    // 8. Messages from React: the touch buttons, and pausing while a panel is open
    this.onMobileInput = (dir) => { this.inputState = { ...this.inputState, ...dir } }
    this.onMobileAction = () => this.handleAction()
    this.onUiPause = (paused) => {
      this.isPausedForUI = paused
      if (paused) {
        this.player.body.setVelocity(0, 0)
        this.car.body.setVelocity(0, 0)
        this.inputState = { up: false, down: false, left: false, right: false }
      }
    }
    this.bridge.on('MOBILE_INPUT', this.onMobileInput)
    this.bridge.on('MOBILE_ACTION', this.onMobileAction)
    this.bridge.on('UI_PAUSE', this.onUiPause)
    this.events.once('shutdown', () => {
      this.bridge.off('MOBILE_INPUT', this.onMobileInput)
      this.bridge.off('MOBILE_ACTION', this.onMobileAction)
      this.bridge.off('UI_PAUSE', this.onUiPause)
    })
  }

  handleAction() {
    if (this.isPausedForUI) return

    // first: open the job card if you're standing at a door on foot
    if (!this.inCar && this.activeJob) {
      this.bridge.emit('OPEN_JOB_CARD', this.activeJob)
      return
    }
    // then: get in or out of the car
    if (this.inCar) {
      this.inCar = false
      this.player.setPosition(this.car.x, this.car.y - 36)
      this.player.setVisible(true)
      this.car.body.setVelocity(0, 0)
      this.cameras.main.startFollow(this.player, true, 0.12, 0.12)
    } else {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.car.x, this.car.y)
      if (dist < 64) {
        this.inCar = true
        this.player.setVisible(false)
        this.player.body.setVelocity(0, 0)
        this.cameras.main.startFollow(this.car, true, 0.12, 0.12)
      }
    }
  }

  update() {
    if (this.isPausedForUI) return

    const up = this.cursors.up.isDown || this.keys.W.isDown || this.inputState.up
    const down = this.cursors.down.isDown || this.keys.S.isDown || this.inputState.down
    const left = this.cursors.left.isDown || this.keys.A.isDown || this.inputState.left
    const right = this.cursors.right.isDown || this.keys.D.isDown || this.inputState.right

    const activeActor = this.inCar ? this.car : this.player
    const speed = this.inCar ? 270 : 145
    let vx = 0, vy = 0
    if (left) vx = -1
    if (right) vx = 1
    if (up) vy = -1
    if (down) vy = 1
    if (vx !== 0 && vy !== 0) { vx *= 0.7071; vy *= 0.7071 }
    activeActor.body.setVelocity(vx * speed, vy * speed)

    // the prompt: at a door, next to the car, or in it
    this.activeJob = null
    if (!this.inCar) {
      for (const z of this.jobZones) {
        const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, z.job.doorX, z.job.doorY)
        if (d < 46) {
          this.activeJob = z.job
          this.promptText.setText(`[E] ${z.job.title}`).setPosition(z.job.doorX, z.job.doorY - 26).setVisible(true)
          this.bridge.emit('NEAR', z.job.title)
          return
        }
      }
      const carDist = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.car.x, this.car.y)
      if (carDist < 64) {
        this.promptText.setText('[E] DRIVE').setPosition(this.car.x, this.car.y - 30).setVisible(true)
        this.bridge.emit('NEAR', 'Drive')
        return
      }
    } else {
      this.promptText.setText('[E] EXIT CAR').setPosition(this.car.x, this.car.y - 30).setVisible(true)
      this.bridge.emit('NEAR', 'Get out')
      return
    }
    this.promptText.setVisible(false)
    this.bridge.emit('NEAR', null)
  }
}
