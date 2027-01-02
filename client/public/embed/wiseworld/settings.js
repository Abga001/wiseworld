// ============================================================
//  WISEWORLD SETTINGS
//  Every number you might want to tune lives here.
//  Change a number, save the file, reload the page.
//  Distances are in metres. Times are in seconds.
// ============================================================

export const SETTINGS = {
  version: 'Test 6',       // shown in the test report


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
    limits: [3],           // how many things the player can hold to begin with. The gym takes it further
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
    farWalking: 95, farRiding: 290,   // how far away parcels can be going, in metres, on foot and once you own a ride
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
    order: { flat: ['plant', 'rug', 'lamp', 'record', 'sofa', 'telly', 'fish', 'kitchen', 'arcade', 'bigbed', 'piano', 'pool'], terrace: ['hottub', 'telescope'], move: ['move1', 'move2', 'move3'], market: [], kicks: ['kicks1', 'kicks2', 'kicks3'], rides: ['bike', 'scooter', 'car'], sports: ['rucksack', 'football'], tech: ['laptop', 'pc'] },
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

  // ---------- THE UNDERGROUND (where the stations are is in places.js) ----------
  underground: {
    cardAfter: 6,          // finish this many goals and you can have a Lobster card
    fare: 2,               // pounds for any journey
    per100m: 2,            // and this much more for every 100 metres
    arrives: 1.9,          // seconds for the train to pull in
    leaves: 1.7,           // seconds for it to pull away
  },

  // ---------- THE WAREHOUSE: the other first job ----------
  warehouse: {
    colours: ['#ff5f4a', '#ffd23f', '#4f8fe8'],   // the three sorts of box
    boxEvery: 1.5,         // seconds between boxes rolling in
    boxHigh: 0.38,         // how tall each box makes the stack
    mostBoxes: 4,          // most boxes one van wants
    vanBack: 3,            // seconds before the next van is ready
    tip: 2, perBox: 1.5,   // pounds for every van you load, plus this much a box
    rep: 1,                // stars for each van
    discount: 0.15,        // staff discount: 0.15 is 15% off...
    at: ['tech', 'sports', 'rides', 'little'],   // ...in these shops
  },
  coffee: { price: 3, fills: 45 },   // the staff coffee in the café: free if you work there. fills = seconds it keeps you going

  // ---------- STAMINA: the little green bar that shows when you've been running outdoors ----------
  stamina: {
    start: 45,             // seconds of running before you're puffed out, to begin with
    perRun: 7,             // extra seconds for every go on the treadmill
    most: 150,             // the most it can ever be
    refill: 9,             // seconds of rest (or riding, or being indoors) to fill right up again
    puffed: 0.78,          // how fast you go when you're puffed out (0.78 = 78% of normal)
    ready: 0.3,            // you get your speed back once the bar is this full
  },
  // ---------- THE GYM ----------
  gym: {
    joins: 30,             // pounds to join, once and for all
    reps: 10,              // taps in each workout
    fastest: 0.16,         // the least time between taps, in seconds
    levels: [1, 3, 6, 10, 15],   // after this many weights workouts you can carry one more thing each time (3 to begin with, 8 at the end)
  },

  // ---------- THE WOODS ----------
  wood: {
    treesADay: 20,         // how many trees you may cut down each day (a new day starts at 6 in the morning)
    chops: 4, chopTime: 0.42,   // swings for each tree, and seconds for each swing
    logsATree: 2, price: 5,     // logs from each tree, and pounds for each log at the sawmill
  },
  wolves: {
    from: 20, to: 6,       // they come out at 8 in the evening and go home at 6 in the morning
    howMany: 3, speed: 4.1, dashes: 5.6, barkAt: 4, scaredFor: 9, dogRests: 14, runsOff: 6.5,   // metres a second, and when they make a dash (you run at 4.5 to begin with). barkAt: your dog barks when one is this close. scaredFor: seconds they run away. dogRests: seconds before he can do it again
  },
  // ---------- THE LAKE ----------
  lake: {
    boat: { speed: 1.15, speedUp: 0.9, slowDown: 1.1, turn: 3.2, size: 0.85, zoomOut: 1.25 },   // like the rides above
    bucket: 10,            // how many fish you can keep before you sell them
    waitLeast: 2, waitMore: 5,   // seconds before a fish bites: at least, and up to this much longer
    pullWithin: 1.3,       // seconds to tap once it bites
    chest: [25, 60],       // pounds in the island's chest, least and most. It fills up again every day
  },
  // ---------- FOOTBALL MATCHES against the other towns ----------
  match: {
    kickOffs: [9, 11, 13, 15, 17, 19],   // what time of day they start
    hours: 0.6,            // how long they last, in game hours (0.6 is 3 real minutes)
    callBefore: 0.5,       // you hear about it this many game hours before
    speed: 3.5, pass: 6.5, shot: 10.5,   // how fast they run and kick
    win: 40, draw: 20, lose: 10, stars: 3,   // pounds if you played, and stars for a win
  },

  // ---------- TROUBLE: the robber, the thief and the scammer ----------
  trouble: {
    first: 200,            // seconds of play out in the street before the first one
    every: 170,            // and about this long between them
    share: 0.2,            // a robber takes this much of the cash in your pocket (never the bank)...
    mostRobbed: 40,        // ...but never more than this many pounds
    leastCash: 20,         // he leaves you alone if you have less than this
    robberTires: 13,       // run away for this long and he gives up
    mostScam: 20,          // the most a scammer asks for
    thiefSpeed: 0.84,      // how fast they run away, compared with you
    headStart: 1.4,        // seconds he gets to dash off before you can grab him
    fromRide: 0.6,         // the same, when you chase them on a ride (rides turn more slowly)
    tiredSpeed: 0.78,      // after a while they get tired and slow down to this much of that
    chaseFor: 45,          // seconds before they get away
    reward: 25, backReward: 10,   // pounds for catching someone's thief, and extra when you win back your own money
    stars: 3, spotStars: 1,       // stars for catching one, and for spotting a scam or dodging a robber
  },

  // ---------- SPORT at Greenside ----------
  football: { aim: 0.7, kick: 2.2, slows: 0.85, keeper: 1.5, pays: 2, starEvery: 5 },   // how much the game helps you aim (0 = not at all), how hard you kick, how soon the ball slows, how fast the keepers are, pounds a goal, goals for a star
  golf: {
    clubs: [9, 22, 50],    // how far each club can hit, in metres
    barTime: 1.1,          // seconds for the bar to fill
    perfect: 0.05,         // how close to the yellow mark counts as perfect
    holeSize: 1.1,         // how close to the hole counts as in
    mostGoes: 8,           // after this many goes you move on to the next hole
    pays: 45, lessEach: 4, least: 10,   // pounds for 3 goes in all, less this for every extra one, but never under this
    stars: 2,
  },

  // ---------- FOOD (what each place sells, and the prices, are in food.js) ----------
  food: {
    faster: 1.12,          // how much faster you run when you're full
    arms: 1,               // how many more things you can carry when you're full
    longest: 420,          // the longest you can be full for, in seconds
    cupboard: 12,          // how many groceries you can keep at home
    cookWith: 3,           // how many groceries make a dinner
    homeCooked: 1.3,       // dinner at home keeps you full for this much longer than the food on its own
    cookStars: 1,          // stars for cooking dinner
  },

  // ---------- IBAY: selling things you find ----------
  ibay: {
    name: 'Ibay',          // what the app is called
    around: 18,            // how many things are lying round town at once
    newEvery: 25,          // seconds before another one turns up
    pockets: 6, rucksack: 14,   // how many things you can carry, without and with a rucksack
    most: 4,               // how many you can have for sale at once
    // what they ask compared with what it's worth, how many seconds it takes to sell, and the words on the button
    prices: { quick: [0.7, 15, 'Quick'], fair: [1, 60, 'Fair'], cheeky: [1.5, 180, 'Cheeky'] },
    oldSneakers: 0.4,      // your old sneakers are worth this much of what they cost
    stars: 1,              // stars for each sale
  },

  // ---------- RACES against Zip and Blaze (the way round is in race.js) ----------
  races: {
    pace: [0.68, 0.74, 0.80, 0.84],   // how fast they go compared with you: first race, then after each win
    waits: 0.8,            // if they get far ahead they ease off to this much of their speed
    pays: [30, 45, 60, 25],   // pounds for your first win, second, third, then every one after
    goodTry: 5,            // pounds just for finishing second
    stars: 3,              // stars for a win
    callEvery: 14,         // seconds between them calling out to you
  },

  // ---------- LIBRARY BOOKS (the books are in books.js) ----------
  books: { stars: 2 },     // stars the first time you finish each book

  // ---------- NAMES (players can change all of these in the game) ----------
  names: {
    longest: 12,           // most letters in a name
    first: { player: 'You', dog: 'Biscuit', cat: 'Mittens', fern: 'Fern', poppy: 'Poppy', milo: 'Milo', nina: 'Nina', jax: 'Jax', lola: 'Lola', theo: 'Theo', vivi: 'Vivi', otis: 'Otis', clara: 'Clara', red: 'Red', tess: 'Tess', joss: 'Joss', gus: 'Gus', bea: 'Bea', penny: 'Penny', wren: 'Wren', ada: 'Ada', bolt: 'Bolt', zip: 'Zip', blaze: 'Blaze', duke: 'Duke', dot: 'Dot', enzo: 'Enzo', mei: 'Mei', hank: 'Hank', pip: 'Pip', rosa: 'Rosa', bram: 'Bram', spoke: 'Spoke', peel: 'Sergeant Peel', max: 'Max', ash: 'Ash', nell: 'Nell' },
  },

  // ---------- THE PET STORE ----------
  pets: { dog: 80, cat: 60 },          // pounds for each
  cat: {
    speed: 5.4, followGap: 1.7, startFollowing: 2.4, sitAfter: 2,   // like the dog's, just below
    size: 0.82,            // how big the cat is
    sees: 0.95,            // how much brighter the night is with a cat (0 = no difference)
  },
  darkWoods: 0.6,         // how bright the woods are at night without a cat (1 = the same as town)

  // ---------- THE SEASONS ----------
  seasons: {
    days: 2,               // game days each season lasts. Sleeping till morning counts as a day
    falling: 110,          // how many snowflakes at once (petals and leaves are about a third of this)
  },

  // ---------- THE DOG ----------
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
    openFor: 4,            // seconds the goal box stays open before it folds away to the left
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
