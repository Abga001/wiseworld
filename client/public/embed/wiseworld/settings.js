// ============================================================
//  WISEWORLD SETTINGS
//  Every number you might want to tune lives here.
//  Change a number, save the file, reload the page.
//  Distances are in metres. Times are in seconds.
// ============================================================

export const SETTINGS = {
  version: 'Test 1',       // shown in the test report


  // ---------- THUMB CONTROL ----------
  joystick: {
    ringRadius: 56,        // size of the faint ring under the thumb, in screen pixels
    ignoreFirst: 8,        // thumb wobbles smaller than this (pixels) do nothing
    fullSpeedAt: 0.70,     // how far out the thumb goes for full running speed (0.70 = 70% of the ring)
    slowestWalk: 0.18,     // speed of the gentlest drag, as a share of full speed
    matchThumbAngle: true, // true = the player goes exactly the way the thumb points on the screen
    tapTime: 0.25,         // a touch shorter than this, without dragging, counts as "walk to here"
  },

  // ---------- RUNNING ----------
  player: {
    runSpeed: 4.5,         // running speed, metres a second
    speedUpTime: 0.10,     // time to go from standing to full speed
    sneakers: [1, 1.12, 1.25, 1.4],   // speed on foot: to begin with, then with each better pair (1.25 = 25% faster)
    sneakerColours: ["#2a2430", "#e8433a", "#3f86e0", "#ffc62e"],   // what colour they are
    stopTime: 0.10,        // time to stop from full speed
    turnTime: 0.12,        // time to turn to face a new direction
    bodyRadius: 0.32,      // how wide the player is when bumping into things
    startX: -4.6,          // where a new player starts: in the café (the fountain is at 0, 0)
    startZ: -32.9,
  },

  // ---------- CAMERA ----------
  camera: {
    viewWidth: 8,          // how many metres fit across a phone screen. Bigger = further away
    minViewHeight: 10,     // on a wide screen (computer), show at least this many metres up and down
    lookDown: 50,          // how steeply the camera looks down, in degrees
    softness: 0.15,        // how lazily the camera follows. Bigger = softer and slower
    lookAhead: 1.1,        // how far ahead of a running player the camera looks
    lookAheadSoftness: 0.35, // how gently that look-ahead swings round when you change direction
  },

  // ---------- PICKING UP AND CARRYING ----------
  carry: {
    limits: [3, 5, 8],     // how many things the player can hold: to begin with, then after each upgrade
    reach: 1.2,            // how close to a pile before things start hopping
    timeBetween: 0.08,     // gap between one box hopping and the next
    hopTime: 0.24,         // how long one hop takes
    hopHeight: 0.9,        // how high a hop goes
    swayAmount: 0.055,     // how far the stack leans when you run. 0 = stiff
    swaySpeed: 15,         // how quickly the stack springs back
    swaySettle: 0.30,      // how soon the wobble dies down (0.1 = very wobbly, 1 = no wobble)
    drinkHeight: 0.29,     // how much taller each coffee makes the stack
    cupHeight: 0.17,       // and each empty cup
    holdHeight: 0.60,      // how high off the ground the bottom box is held
  },

  // ---------- CASH ----------
  cash: {
    coinValue: 1,          // pounds for each coin
    pullFrom: 1.5,         // cash flies to the player from this far away
    flyTime: 0.28,         // how long it takes to fly in
    timeBetween: 0.035,    // gap between one note flying and the next
    comesBackAfter: 90,    // a collected coin appears again after this long
    comesBackIfFurther: 6, // ...but only if the player is at least this far away
  },

  // ---------- REPUTATION ----------
  // Every sale or delivery earns stars. Stars are never spent, and never go down.
  // ---------- THE CAFÉ: your first job. You keep the tips ----------
  cafe: {
    rep: 1,                // stars for looking after a table
    tip: 2,                // pounds for every table you serve...
    tipPerCup: 2,          // ...plus this much for each coffee they ordered
    drinkEvery: 4,         // each of the two machines makes a coffee this often
    trayHolds: 8,          // a machine stops when this many are waiting on its tray
    counterHolds: 12,      // staff stop filling the counter at about this many
    customerEvery: 4.6,    // seconds between customers, roughly
    queueLength: 3,        // most people waiting at the till
    orderTime: 1.1,        // how long ordering takes
    sitFor: 8,             // how long they drink for
    biggestOrder: 3,       // most coffees at one table
    staffHelpAfter: 14,    // if a table has waited this long, Nina serves it instead (and you get no tip)
    cupsClearedAfter: 12,  // Nina clears cups that have been left this long
  },

  // ---------- DELIVERIES round town ----------
  deliveries: {
    rep: 2,                // stars for each delivery
    tipBase: 5,            // pounds for any delivery...
    tipPerMetre: 0.11,     // ...plus this much for every metre from the café
    tipPerFloor: 0.8,      // ...plus this much for every floor up in an office tower
    newEvery: 9,           // seconds between new parcels (up to three wait at once)
    reach: 1.6,            // how close to the person you need to be
  },

  // ---------- THE SNEAKER STORE: better money ----------
  sneakers: {
    repNeeded: 60,         // stars you need before they'll hire you
    rep: 2,                // stars for each pair sold
    commission: 12,        // pounds for each pair sold
    customerEvery: 4.4,      // seconds between customers, roughly
    mostItems: 1,          // most pairs one customer wants
    staffHelpAfter: 15,    // the other sellers step in after this long
    patience: 70,          // customers leave after this long
    colours: ['#e8433a', '#3f86e0', '#ffc62e'],       // what each shelf sells
  },

  // ---------- THE DESIGNER STORE: the best money ----------
  designer: {
    repNeeded: 220,        // stars you need before they'll hire you
    rep: 3,                // stars for each thing sold
    commission: 30,        // pounds for each thing sold
    customerEvery: 5.5,      // seconds between customers, roughly
    mostItems: 2,          // most things one customer wants
    staffHelpAfter: 18,    // the other sellers step in after this long
    patience: 80,          // customers leave after this long
    colours: ['#3a3140', '#f07aa8', '#e6b93c'],       // what each shelf sells
  },

  // ---------- PEOPLE ----------
  people: {
    walkSpeed: 2.9,        // customers
    staffSpeed: 2.5,       // people you work with. Slower than you, so you're still worth hiring
    strollers: 12,         // people out for a walk near you
    strollersAtNight: 6,   // ...and after dark
  },

  // ---------- RIDES. speed: 2 = twice as fast as running in your first shoes ----------
  // speedUp and slowDown are seconds. turn: bigger = tighter corners. size: how wide it is when it bumps into things.
  // zoomOut: how much more of the town you see while riding.
  rides: {
    bike:    { speed: 1.6, speedUp: 0.35, slowDown: 0.30, turn: 7.5, size: 0.45, zoomOut: 1.10 },
    scooter: { speed: 2.2, speedUp: 0.50, slowDown: 0.40, turn: 6.0, size: 0.50, zoomOut: 1.25 },
    car:     { speed: 3.0, speedUp: 0.70, slowDown: 0.50, turn: 4.6, size: 0.90, zoomOut: 1.45 },
    hopOnAfter: 0.3,       // stand beside a ride this long to get on
  },

  // ---------- THE BANK ----------
  bank: {
    cardOver: 200,         // anything that costs more than this has to be paid for from the bank, not with cash
    payInTime: 1.2,        // seconds to pay in all your cash, however much you have
  },

  // ---------- BILLS: nothing bad happens if you leave them, they just wait ----------
  bills: {
    electric: 24, water: 16, internet: 20,   // pounds for each bill
    startAt: 10,           // stars you have before the first bills come
    first: 60,             // seconds after that until they do
    every: 600,            // seconds between bills (600 = ten minutes of playing)
    onlineSaves: 0.2,      // money off for paying on a laptop or PC (0.2 = 20%)
    stars: 1,              // stars for each bill you pay
    library: 3,            // pounds to use a library computer
  },

  // ---------- PADS: stand on one to buy it ----------
  pads: {
    size: 1.7,             // how wide a pad is
    standFor: 0.33,        // stand this long before money starts to pour
    fillTime: 1.1,         // time to fill a whole pad, whatever the price
    showAtOnce: 3,         // most unpaid pads showing in one place
    prices: {
      plant: 15, rug: 25, lamp: 40, record: 95, sofa: 180, telly: 250, fish: 300, kitchen: 450, arcade: 800,   // for your flat
      bigbed: 350, piano: 900, pool: 1400, telescope: 900, hottub: 2000,   // only fit in the bigger flats upstairs
      move1: 300, move2: 1200, move3: 4000,         // moving up to the 1st floor, 2nd floor and penthouse (they cost stars too, see HOME)
      carry5: 60, carry8: 250,                      // at the market
      kicks1: 120, kicks2: 400, kicks3: 1200,       // better sneakers, at the sneaker store
      bike: 180, scooter: 650, car: 2500,           // at the rides shop
      rucksack: 60, football: 20,                   // at the sports store
      laptop: 450, pc: 350,                         // at the electronics store
    },
    // The order they turn up in, for each place.
    order: { flat: ['plant', 'rug', 'lamp', 'record', 'sofa', 'telly', 'fish', 'kitchen', 'arcade', 'bigbed', 'piano', 'pool'], terrace: ['hottub', 'telescope'], move: ['move1', 'move2', 'move3'], market: ['carry5', 'carry8'], kicks: ['kicks1', 'kicks2', 'kicks3'], rides: ['bike', 'scooter', 'car'], sports: ['rucksack', 'football'], tech: ['laptop', 'pc'] },
  },

  // ---------- DAY AND NIGHT ----------
  day: {
    minutes: 120,          // how long a whole day and night lasts, in real minutes of playing
    startsAt: 8,           // the time of day when a new game begins (8 = 8 in the morning)
  },

  // ---------- CHANGING YOUR LOOK at the clothing stores ----------
  dress: {
    change: 10,            // pounds for each ordinary change
    fancy: 120,            // pounds for a designer colour or piece, the first time. After that it's yours
    zoom: 0.5,             // how close the camera comes. Smaller = closer
    higher: 0.2,           // how far above the middle of the screen you stand (0.2 = 20%)
  },

  // ---------- YOUR BUILDING ----------
  // Moving up spends stars as well as money. It never sets you back with a job: jobs count every star you have ever earned.
  home: { stars: { move1: 100, move2: 250, move3: 500 } },

  // ---------- LIFTS AND STAIRS ----------
  inside: {
    fade: 0.28,            // seconds for the screen to go dark and come back
    liftPerFloor: 0.11,    // extra seconds in the lift for each floor (never more than one and a half)
  },

  // ---------- RAMPS. Ride over one fast enough and you fly ----------
  ramps: {
    high: 0.75, long: 3.4, wide: 2.3,      // size in metres
    minSpeed: 4,           // slower than this and you just roll over it
    boost: 0.85,           // bigger = higher jumps
    most: 5.4,             // the hardest a ramp can throw you up
    gravity: 11,           // smaller = floatier
  },

  // ---------- THE DELIVERY DASH. Everyone gets a medal. Times suit whichever ride you're on ----------
  dash: {
    gold: 1.28, silver: 1.65,              // 1 = a perfect ride with no slowing down at all
    goldPays: 80, silverPays: 40, bronzePays: 20,    // pounds, the first time you win each medal on each ride
    again: 10,             // pounds for finishing again
    stars: 3,              // stars for finishing
  },

  // ---------- PAINT SHOP ----------
  paint: { price: 20 },    // pounds to change a colour

  // ---------- FAVOURS for your neighbours ----------
  favours: {
    pays: 35, stars: 3,    // pounds and stars for each favour
    rest: 120,             // seconds before the same neighbour asks again
  },

  // ---------- GOLDEN HELMETS ----------
  helmets: { pays: 15, all: 500 },         // pounds for each one, and for finding the lot

  // ---------- NAMES (players can change all of these in the game) ----------
  names: {
    longest: 12,           // most letters in a name
    first: { player: 'You', dog: 'Biscuit', poppy: 'Poppy', milo: 'Milo', nina: 'Nina', jax: 'Jax', lola: 'Lola', theo: 'Theo', vivi: 'Vivi', otis: 'Otis', clara: 'Clara', red: 'Red', tess: 'Tess', joss: 'Joss', gus: 'Gus', bea: 'Bea', penny: 'Penny', wren: 'Wren', ada: 'Ada', bolt: 'Bolt' },
  },

  // ---------- BISCUIT THE DOG ----------
  dog: {
    speed: 5.2,            // a bit quicker than the player, so he can catch up
    followGap: 1.25,       // how far behind he likes to be
    startFollowing: 1.9,   // he gets up when you are this far away
    sitAfter: 2.5,         // he sits down after you have stood still this long
  },

  // ---------- HELPFUL ARROW ----------
  hint: {
    size: 1.35,            // how big the arrow is
    gap: 1.75,             // how far from you it floats, in metres. It moves further out when you're riding
  },

  // ---------- GOALS (the goals themselves, and their rewards, are in goals.js) ----------
  goals: {
    showDone: 2.4,         // seconds "Done!" stays up before the next goal
  },

  // ---------- TITLE SCREEN ----------
  title: {
    zoom: 1.45,            // how far back the camera is. Bigger = more of the town
    lower: 0.08,           // how far below the middle the fountain sits (0.08 = 8% of the screen)
    circle: 4.1,           // how wide a circle you run round the fountain, in metres
    runSpeed: 3.8,         // how fast, metres a second
  },

  // ---------- LITTLE MAP in the corner ----------
  miniMap: {
    size: 118,             // how big it is, in screen pixels
    metres: 62,            // how much of the town it shows from side to side
    seeThrough: 0.62,      // 1 = solid, 0 = invisible
  },

  // ---------- PICTURE ----------
  picture: {
    pixelsAcross: 360,     // how many chunky pixels across a phone screen. Smaller = chunkier and faster
    slowBelow: 50,         // if frames a second drop below this, the picture gets chunkier to speed up
    mostSteps: 2,          // how many times it may get chunkier
  },

  // ---------- SOUND ----------
  sound: {
    volume: 0.5,           // overall loudness, 0 to 1
    footsteps: 0.10,       // loudness of footsteps, 0 to 1
  },

  // ---------- THE PLAYER'S LOOK (until the character maker in step 6) ----------
  look: {
    helmet: '#1f9f86',
    stripe: '#fff6e4',
    top:    '#f59a28',
    legs:   '#2b3a86',
    scarf:  '#fff3dc',
  },
};
