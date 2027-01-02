// The town plan: where every street, building and door is, in metres.
// The fountain is at 0, 0. x runs west to east, z runs north to south.

export const AREA = { x0: -254.4, z0: -76.6, x1: 418.4, z1: 63.4 };

// Streets are 12 metres wide: a 7-metre road with a pavement each side.
export const PAVEMENT = 2.5;
export const ACROSS = [-69, -21, 21, 47], DOWN = [-126, -70, -21, 21, 68, 112, 168];       // the middle line of each street
export const UP = [-126, -70, 112, 168];       // the ones that carry on north, past the High Street
export const ENDS = { x0: -132, x1: 174, z0: -75, z1: 53 };
export const STREETS = [...ACROSS.map(z => [ENDS.x0, z - 6, ENDS.x1, z + 6]), ...DOWN.flatMap(x => [[x - 6, -15, x + 6, 15], [x - 6, 27, x + 6, 41]]), ...UP.map(x => [x - 6, -63, x + 6, -27]), [174, 15, 296, 27], [296, 15, 410, 27]];
// Greenside: the green end of town. What's in it is in green.js.
// The two wild places: the woods to the west (woods.js) and the lake to the east (lake.js).
export const WILD = { woods: { x0: -246, z0: -75, x1: -132, z1: 53 }, lake: { x0: 296, z0: -75, x1: 410, z1: 53 } };
// Alleyways you can nip through between the buildings.
export const ALLEYS = [[-25.9, -63, -22.9, -27], [56.6, -63, 59.4, -27], [-8, 27, -5.7, 41], [51.5, 27, 53.9, 41], [133.5, -15, 136.5, 15], [-107.5, -15, -104.5, 15]];
export const GREEN = { x0: 174, z0: -75, x1: 296, z1: 53 };
export const PARK = [-64, -15, -38, 15], MARKET = [27, -15, 50, 15], PLAZA = [74, -15, 106, 15];

// Buildings you can go into. door is the middle of the doorway in the south wall.
export const ROOMS = {
  cafe: { x0: -22, z0: -45, x1: 0, z1: -27, door: -9.5, name: 'Café' },
  sneakers: { x0: 6, z0: -41, x1: 24, z1: -27, door: 11, name: 'Sneaker store' },
  designer: { x0: 33, z0: -43, x1: 55, z1: -27, door: 39, name: 'Designer store' },
  rides: { x0: 33, z0: 30, x1: 51, z1: 41, door: 37, name: 'Rides shop' },
  bank: { x0: 25.5, z0: -38, x1: 32, z1: -27, door: 28.7, name: 'Bank' },
  library: { x0: -38.5, z0: 30, x1: -27.5, z1: 41, door: -35, name: 'Library' },
  gym: { x0: -51.5, z0: 30, x1: -40, z1: 41, door: -46, name: 'Gym' },
  pets: { x0: 127.2, z0: 30, x1: 139.4, z1: 41, door: 133, name: 'Pet store' },
  tech: { x0: 76, z0: 30, x1: 88, z1: 41, door: 79.5, name: 'Electronics store' },
  sports: { x0: 91, z0: 30, x1: 102, z1: 41, door: 94.5, name: 'Sports store' },
  little: { x0: -62, z0: -38, x1: -48, z1: -27, door: -55, name: 'Little' },
  wiserose: { x0: 126, z0: -40, x1: 144, z1: -27, door: 135, name: 'WiseRose' },
  warehouse: { x0: -105, z0: -41, x1: -90.5, z1: -27, door: -98, name: 'Warehouse' },
  butcher: { x0: -89, z0: -37, x1: -79.5, z1: -27, door: -84, name: 'Chop and Co' },
  rice: { x0: -118, z0: 4, x1: -108, z1: 15, door: -113, name: 'Rice Pot' },
  pizza: { x0: -104, z0: 4, x1: -92, z1: 15, door: -98, name: 'Pizza Shed' },
  burger: { x0: 121, z0: 4, x1: 133, z1: 15, door: 127, name: 'Burger Duke' },
  fries: { x0: 137, z0: 4, x1: 149, z1: 15, door: 143, name: 'Dandy Fries' },
};
export const inside = (p, r) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1 + 0.2;

// Everything else with a front door. "faces": s = south, e = east. x, z is the middle of the front.
// w is how wide the front is, d is how deep the building goes.
const B = (id, kind, name, x, z, faces, w, d, no) => ({ id, kind, name, x, z, faces, w, d, no });
// Office towers. tall is how high they go, style is which design. They stand where there is nothing behind them to hide.
const T = (id, name, x, z, faces, w, d, tall, style, floors) => ({ ...B(id, 'office', name, x, z, faces, w, d), tall, style, floors });      // floors is how many floors the lift goes up
export const BUILDINGS = [
  B('home', 'home', 'Your building', -41, -27, 's', 10, 10),
  B('fire', 'fire', 'Fire station', -113, -27, 's', 11, 9), B('h4', 'house', 'No. 4', -29, -27, 's', 6, 5.2, 4),
  B('bakery', 'bakery', 'Bakery', 121.5, -27, 's', 5, 6), B('cinema', 'cinema', 'Cinema', 67.6, -27, 's', 14, 10),
  B('school', 'school', 'School', -76, -6, 'e', 15, 8), B('hospital', 'hospital', 'Hospital', 273, 15, 's', 14, 8), B('cops', 'cops', 'Police station', 245, 15, 's', 14, 8.5),
  B('h1', 'house', 'No. 1', -87, 15, 's', 6, 5.2, 1), B('h2', 'townhouse', 'No. 2', -80.4, 15, 's', 5.4, 5.4, 2), B('h3', 'house', 'No. 3', 156, 15, 's', 6, 5.2, 3),
  B('hotel', 'hotel', 'Hotel', 62, -7.5, 'e', 11, 6.5), B('h6', 'house', 'No. 6', 62, 5.5, 'e', 6, 5.2, 6),
  B('h7', 'townhouse', 'No. 7', 62, 12, 'e', 5.4, 5.4, 7), B('flats', 'flats', 'Seaview Flats', -58, 41, 's', 10, 7),
  B('h8', 'townhouse', 'No. 8', -10.8, 41, 's', 5.4, 5.4, 8), B('fun', 'fun', 'Amusements', 0, 41, 's', 11, 8), B('h9', 'house', 'No. 9', 11, 41, 's', 6, 5.2, 9),
  B('h10', 'house', 'No. 10', 57, 41, 's', 6, 5.2, 10),
  T('o1', 'Brightwave', 81.5, -27, 's', 10, 10, 26, 0, 14), T('o2', 'Paperclip Ltd', 93, -27, 's', 10, 10, 19, 1, 10), T('o3', 'Cloud Nine', 96, -75, 's', 11, 10, 31, 2, 20),
  T('o4', 'Big Ideas', 91, 15, 's', 9, 9.5, 15.5, 3, 8), T('o5', 'Fizz and Co', 101, 15, 's', 8, 9.5, 12.5, 1, 6), T('o6', 'Harbour House', -76, 34, 'e', 11, 9, 20, 2, 12), T('o7', 'Moonbeam', -95, -75, 's', 10, 10, 21, 1, 11), T('o8', 'Top Hat', 140, -75, 's', 10, 10, 18, 3, 9),
  // Houses in the new streets
  ...[[-118, -75], [-107, -75, 1], [-82, -75], [-58, -75, 1], [-46, -75], [-35, -75], [-24, -75, 1], [-12, -75], [0, -75], [12, -75, 1], [24, -75], [36, -75], [48, -75, 1], [60, -75], [76, -75], [126, -75, 1], [155, -75], [151, -27], [158, -27, 1], [-98.5, 41], [-91, 41, 1], [123, 41]]
    .map(([x, z, tall], i) => B('h' + (i + 11), tall ? 'townhouse' : 'house', 'No. ' + (i + 11), x, z, 's', tall ? 5.4 : 6, tall ? 5.4 : 5.2, i + 11)),
].map(b => ({ ...b, stand: b.faces === 's' ? { x: b.x, z: b.z + 0.85, yaw: 0 } : { x: b.x + 0.85, z: b.z, yaw: Math.PI / 2 } }));

export const HOME = BUILDINGS[0];

// ---------- indoors ----------
// Every floor is built far to the north of the town, in its own patch 50 metres wide. SOUTH is the front wall.
// x0 is the left-hand wall, L where the landing (lift and stairs) starts, R where the main room starts, w how wide that is, N the back wall.
export const SOUTH = -200;
const patch = (i, left, w, d, top = 0) => { const cell = -70 + i * 50, x0 = cell + 6; return { cell, x0, L: x0 + left, R: x0 + left + 7, w, N: SOUTH - d, top }; };
export const HOME_FLOORS = [patch(0, 8, 10, 10), patch(1, 8, 12, 10), patch(2, 8, 14, 11), patch(3, 8, 14, 12, 9)];       // your building: ground floor to penthouse
export const OFFICE_FLOORS = [4, 5, 6, 7, 8].map(i => patch(i, 0, 14, 12));                                               // lobby, three sorts of office, roof garden
// The underground. Each station is a wide flight of steps down from the street (x, z is the front of the steps). They all share one platform.
export const STATION_FLOOR = patch(9, 0, 23, 13);
// u, v is where it sits on the line map, which is 320 wide and 190 tall.
export const STATIONS = [['central', 'Central', -32.5, -1, 121, 92], ['northgate', 'Northgate', -112, -51, 42, 36], ['highfield', 'Highfield', 154, -51, 200, 36], ['saltway', 'Saltway', -112, 35, 42, 148], ['eastcliff', 'Eastcliff', 154, 35, 200, 148]]
  .map(([id, name, x, z, u, v]) => ({ id, name, x, z, u, v, kind: 'station', faces: 's', wide: 2.5, floors: 0, stand: { x, z: z + 0.85, yaw: 0 } }))
  // The two little railway stations at Greenside are out in the open. x is the middle of the platform.
  .concat([['meadow', 'Meadow Park', 203, 300, 64], ['fairway', 'Fairway', 276, 300, 120]].map(([id, name, x, u, v]) => ({ id, name, x, z: -68.6, u, v, kind: 'station', open: true, faces: 's', floors: 0, stand: { x, z: -67.4, yaw: 0 } })));
// The lines: a name, a colour, the stations in order, and the way the line is drawn on the map.
export const LINES = [
  { name: 'Claw line', colour: '#f0604a', stops: ['northgate', 'central', 'eastcliff'], path: [[42, 36], [90, 88], [152, 88], [200, 148]] },
  { name: 'Tide line', colour: '#2bb0a4', stops: ['saltway', 'central', 'highfield'], path: [[42, 148], [90, 96], [152, 96], [200, 36]] },
  { name: 'Garden line', colour: '#5fae4a', stops: ['highfield', 'meadow', 'fairway', 'eastcliff'], path: [[200, 36], [272, 36], [300, 64], [300, 120], [272, 148], [200, 148]] },
  { name: 'Ring line', colour: '#e8b23a', stops: ['northgate', 'highfield', 'eastcliff', 'saltway'], path: [[42, 36], [200, 36], [200, 148], [42, 148], [42, 36]] },
];
export const zoneOf = (x, z) => { if (z > -100) return AREA; const i = Math.floor((x + 70) / 50); return (ZONES[i] ||= { x0: -70 + i * 50, z0: SOUTH - 14, x1: -20 + i * 50, z1: SOUTH + 2 }); };
const ZONES = [];

// Cash machines, set into the garden hedges. Stand in front of one to pay your money in.
export const MACHINES = [[-33.8, -27, 's'], [3, -27, 's'], [-76, 3.2, 'e'], [6.8, 41, 's'], [29.8, 41, 's'], [89.5, 41, 's'], [74.9, -27, 's'], [-106, -27, 's'], [145.6, -27, 's'], [-102.5, 41, 's'], [142.6, 41, 's'], [-70, -75, 's'], [86, -75, 's'], [256, 15, 's']]
  .map(([x, z, faces]) => ({ x, z, faces, px: faces === 's' ? x : x + 1.15, pz: faces === 's' ? z + 1.15 : z }));

// The bigger town: the blocks round the outside. front says which building line runs along each side.
export const OUTER = [[-120, -63, -76, -27], [118, -63, 162, -27], [-120, -15, -76, 15], [118, -15, 162, 15], [-120, 27, -76, 41], [118, 27, 162, 41]];
// Open paved yards in front of the stations.
export const YARDS = [[-120, -56.6, -104, -45], [146, -56.6, 162, -45], [-120, 29.4, -104, 41], [146, 29.4, 162, 41], [-38, -6.6, -27, 15]];
// What's left of a block once the open parts are cut out of it
export const cut = ([x0, z0, x1, z1], holes) => {
  const xs = [...new Set([x0, x1, ...holes.flatMap(h => [h[0], h[2]]).filter(x => x > x0 && x < x1)])].sort((a, b) => a - b), out = [];
  for (let i = 0; i < xs.length - 1; i++) { const m = (xs[i] + xs[i + 1]) / 2; let z = z0; for (const h of holes.filter(q => q[0] < m && q[2] > m && q[3] > z0 && q[1] < z1).sort((a, b) => a[1] - b[1])) { if (h[1] > z) out.push([xs[i], z, xs[i + 1], h[1]]); z = Math.max(z, h[3]); } if (z < z1) out.push([xs[i], z, xs[i + 1], z1]); }
  return out;
};
const OPEN = [...YARDS, ...Object.values(ROOMS).map(r => [r.x0, r.z0, r.x1, r.z1])];

// Blocks you can't run through: buildings, gardens and hedges between the streets.
export const BLOCKS = [
  [-64, -50, -62, -27], [-48, -50, -46.2, -27], [-35.8, -50, -22, -27], [0.1, -50, 5.8, -27], [55.2, -50, 106, -27],   // north of the High Street
  [-38, -15, -27, -6.6], [50, -15, 62, 15],                                                                       // by the square, and out east
  [-64, 27, -38.7, 41], [-15, 27, 15, 41], [27, 27, 32.8, 41], [51.2, 27, 62, 41], [32, 27, 52, 29.8],             // between South Street and the seafront
  [74, 27, 106, 29.8], [85.9, 4.8, 106, 15], [24.2, -50, 25.4, -27], [32.1, -50, 32.8, -27], [24.2, -50, 32.8, -38.2], [-39, 27, -27, 29.8], [-27.3, 27, -27, 41], [74, 27, 75.8, 41], [88.2, 27, 90.8, 41], [102.2, 27, 106, 41], [-46.2, -50, -35.8, -27],
  [-64, -63, 106, -45.2], [-62.2, -46, -47.8, -38.3], [5.6, -46, 24.4, -41.3], [32.6, -46, 55.4, -43.3],     // the gardens behind the shops
  ...OUTER.flatMap(b => cut(b, OPEN)),
  [-300, -110, 460, -75], [-300, -110, -246, -27], [-300, -15, -246, 60], [-300, -27, -253.8, -15], [-132.8, -75, -132, -53.6], [-132.8, -50.4, -132, -27], [-132.8, -15, -132, 28.4], [-132.8, 31.6, -132, 53], [174, -75, 174.8, -48], [174, -42, 174.8, -5], [174, 0, 174.8, 15], [174, 27, 174.8, 35.6], [174, 41.4, 174.8, 53],   // the hedge along Greenside, with gaps
  [238, 6.5, 252, 15], [266, 7, 280, 15], [255.4, 14.2, 256.6, 15], [296, -75, 296.8, -25.6], [296, -22.4, 296.8, 15], [296, 27, 296.8, 33], [296, 41, 296.8, 53], [410, -110, 460, 15], [410, 27, 460, 60], [417.9, 15, 460, 27], [-300, 53, 64.15, 80], [71.85, 53, 460, 80], [64, 62.35, 72, 80],   // the edges
].flatMap(b => cut(b, [...ALLEYS, [ROOMS.gym.x0, ROOMS.gym.z0, ROOMS.gym.x1, ROOMS.gym.z1]]));

// Spots on the pavements and in the open where people wander, and where customers come from (never while you're looking).
const along = (z, xs) => xs.map(x => [x, z]), upDown = (x, zs) => zs.map(z => [x, z]);
export const WANDER = [
  ...along(-25.6, [-72, -62, -50, -41, -32, -24, -12, -3, 3, 11, 20, 28, 39, 50, 62, 71, 80, 92, 104, 115]), ...along(-16.2, [-60, -45, -30, -9.5, 6, 30, 45, 64, 78, 92, 104]),
  ...along(16.2, [-58, -42, -28, -8, 0, 9, 30, 46, 64, 78, 91, 102]), ...along(25.8, [-60, -44, -30, -12, 0, 12, 30, 46, 58, 76, 90, 104]), ...along(42.3, [-66, -56, -48, -38, -28, -12, 2, 12, 28, 42, 56, 64, 74, 84, 97, 105]), ...along(51.8, [-60, -40, -20, 0, 22, 44, 62, 80, 98]),
  ...upDown(-25.8, [-9, 0, 9, 32]), ...upDown(-16.2, [-6, 5, 34]), ...upDown(16.2, [-8, 6, 34]), ...upDown(25.8, [-9, 5]), ...upDown(-74.8, [-10, 2, 14, 33]), ...upDown(63.3, [-8, 6, 34]), ...upDown(107.2, [-8, 4, 34]), ...upDown(116.8, [-4, 12, 34]), ...upDown(72.8, [-9, 6, 34]),
  ...along(-73.9, [-128, -112, -101, -88, -74, -64, -52, -40, -29, -18, -6, 6, 18, 30, 42, 54, 68, 86, 104, 116, 132, 148, 164]), ...along(-64.1, [-110, -90, -50, -25, 0, 25, 50, 75, 100, 125, 145]),
  ...along(-25.6, [-110, -92, -80, 123, 131, 148, 158]), ...along(-16.2, [-112, -96, -84, 124, 140, 156]), ...along(16.2, [-116, -102, -94, -84, 124, 136, 147, 158]), ...along(25.8, [-112, -96, -84, 122, 138, 154]), ...along(42.3, [-114, -95, -84, 126, 140, 156]), ...along(51.8, [-122, -104, -84, 116, 134, 152, 170]),
  ...upDown(-130.9, [-58, -38, -6, 10, 34]), ...upDown(-121.1, [-40, -8, 8, 31]), ...upDown(-74.9, [-56, -36]), ...upDown(-65.1, [-50, -32]), ...upDown(107.1, [-56, -36]), ...upDown(116.9, [-50, -34]), ...upDown(163.1, [-38, -6, 10, 32]), ...upDown(172.9, [-58, -38, -8, 8, 34]),
  ...along(-16.4, [-140, -158, -176, -200, -222, -240]), ...along(-25.6, [-138, -150, -170, -196, -214, -236]), ...upDown(-190, [-68, -52, -38, -4, 12, 30, 46]), ...along(30, [-138, -152, -170, -206, -226]), ...along(-52, [-140, -160, -176, -206, -226]), [-214, 17], [-162, 40], [-222, -56],
  ...along(16.4, [302, 322, 344, 366, 388, 406]), ...along(25.6, [300, 318, 338, 360, 382, 404]), [302, -6], [302, 8], [300.5, -24], [400.5, -24], [400.5, -6], [330, 40], [356, 42], [384, 40], [404, 44], [304, 40],
  [-24.4, -38], [-24.4, -54], [58, -40], [58, -56], [-6.8, 34], [52.7, 34], [135, -8], [135, 6], [-106, -8], [-106, 6],
  ...along(16.2, [182, 200, 218, 236, 258, 288]), ...along(25.8, [178, 196, 214, 232, 250, 270, 290]), ...along(38.5, [178, 192, 226, 246, 264, 282, 293]), ...along(-66.6, [192, 212, 250, 266, 286]), ...upDown(230.3, [-58, -44, -28, -12, 4, 33, 48]), [188, 50], [215, 50.5], [250, 50], [272, 51], [292, 50], [182, -18], [181, -30], [200, -34], [215, -62], [220, -36], [244, -3], [262, -3], [288, -3], [294, -40], [256, -58],
  [-106, -47], [148, -47], [-106, 39], [148, 39], [-29, 8], [-36, 12],
  [-3, -11], [9, -2], [-7.5, 2], [2, 9], [-51, -9], [-46, 6], [-58, 9], [-44, -9], [35, 8], [44, 9], [38, -3], [30.5, 2], [78, -9], [84, -2], [79, 9], [96, -8], [103, -4], [90, 1],
];
export const COINS = [
  ...along(-25.4, [-66, -52, -39, -26, 1.5, 17, 30, 46, 59, 86, 98, 110]), ...along(-16.4, [-54, -34, 14, 36, 56]), ...along(16.4, [-50, -32, 12, 34, 58]), ...along(25.6, [-56, -36, -6, 8, 40, 56]),
  ...along(42.6, [-63, -42, -30, -5, 7, 22, 47, 60, 80, 99]), ...along(51.6, [-66, -50, -30, -10, 11, 33, 54, 68, 88, 106]), ...upDown(-16.5, [-12, 10, 32]), ...upDown(25.6, [-12, 11]), ...upDown(-74.6, [-14, 4, 26, 40]), ...upDown(63.5, [-13, 12, 33]), ...upDown(72.4, [-18, 0, 20, 38]),
  [-24.4, -33], [-24.4, -45], [-24.4, -58], [58, -34], [58, -48], [-6.9, 31], [52.7, 38], [135, -12], [135, 0], [135, 11], [-106, -11], [-106, 2], ...along(30, [-146, -180, -216]), ...along(-52, [-150, -214]), ...upDown(-190, [-60, 20, 40]), [-216, 15], [-162, 42], ...along(16.6, [-150 + 460, 352, 392]), [302, 2], [301, -28], [401, -10], [346, 42], [376, 38],
  ...along(16.4, [190, 226, 284]), ...along(25.6, [186, 206, 240, 262]), ...along(38.5, [186, 234, 256, 276]), ...upDown(230.3, [-52, -34, -18, -4]), [222, -56], [180, -52], [205, 8], [181, -6], [252, -28], [292, -20], [266, -60], [200, 51], [262, 51], [284, 42], [204, -66.4], [277, -66.4],
  ...along(-73.6, [-122, -84, -60, -34, -10, 15, 39, 64, 110, 144]), ...along(-64.4, [-100, -40, 10, 60, 130]), ...along(-25.4, [-88, 128, 154]), ...along(16.4, [-106, -90, 130, 152]), ...along(42.6, [-88, 132]), ...along(51.6, [-112, -94, 126, 144, 164]), ...upDown(-130.6, [-50, -2, 30]), ...upDown(172.6, [-50, 0, 30]), ...upDown(-74.6, [-46]), ...upDown(107.4, [-46]), [-107, -48], [149, -48], [-34, 9], [-28.4, 3],
  [-60, 11], [-50, -6], [-50, 9], [-42, 1], [-40, 12], [-56, 4.6], [30, 9], [37, 1], [46, 9.4], [42, -5], [47, -12.6], [77, 3], [84, -12], [99, -11], [104.6, 1],
];
