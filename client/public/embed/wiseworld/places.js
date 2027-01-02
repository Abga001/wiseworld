// The town plan: where every street, building and door is, in metres.
// The fountain is at 0, 0. x runs west to east, z runs north to south.

export const AREA = { x0: -84.4, z0: -46, x1: 126.4, z1: 63.4 };

// Streets are 12 metres wide: a 7-metre road with a pavement each side.
export const PAVEMENT = 2.5;
export const ACROSS = [-21, 21, 47], DOWN = [-70, -21, 21, 68, 112];       // the middle line of each street
export const ENDS = { x0: -76, x1: 118, z0: -27, z1: 53 };
export const STREETS = [...ACROSS.map(z => [ENDS.x0, z - 6, ENDS.x1, z + 6]), ...DOWN.flatMap(x => [[x - 6, -15, x + 6, 15], [x - 6, 27, x + 6, 41]])];
export const PARK = [-64, -15, -38, 15], MARKET = [27, -15, 50, 15], PLAZA = [74, -15, 106, 15];

// Buildings you can go into. door is the middle of the doorway in the south wall.
export const ROOMS = {
  cafe: { x0: -22, z0: -45, x1: 0, z1: -27, door: -9.5, name: 'Café' },
  sneakers: { x0: 6, z0: -41, x1: 24, z1: -27, door: 11, name: 'Sneaker store' },
  designer: { x0: 33, z0: -43, x1: 55, z1: -27, door: 39, name: 'Designer store' },
  rides: { x0: 33, z0: 30, x1: 51, z1: 41, door: 37, name: 'Rides shop' },
  bank: { x0: 25.5, z0: -38, x1: 32, z1: -27, door: 28.7, name: 'Bank' },
  library: { x0: -38.5, z0: 30, x1: -27.5, z1: 41, door: -35, name: 'Library' },
  tech: { x0: 76, z0: 30, x1: 88, z1: 41, door: 79.5, name: 'Electronics store' },
  sports: { x0: 91, z0: 30, x1: 102, z1: 41, door: 94.5, name: 'Sports store' },
};
export const inside = (p, r) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1 + 0.2;

// Everything else with a front door. "faces": s = south, e = east. x, z is the middle of the front.
// w is how wide the front is, d is how deep the building goes.
const B = (id, kind, name, x, z, faces, w, d, no) => ({ id, kind, name, x, z, faces, w, d, no });
// Office towers. tall is how high they go, style is which design. They stand where there is nothing behind them to hide.
const T = (id, name, x, z, faces, w, d, tall, style, floors) => ({ ...B(id, 'office', name, x, z, faces, w, d), tall, style, floors });      // floors is how many floors the lift goes up
export const BUILDINGS = [
  B('home', 'home', 'Your building', -41, -27, 's', 10, 10),
  B('fire', 'fire', 'Fire station', -69.5, -27, 's', 11, 9), B('super', 'super', 'Supermarket', -55, -27, 's', 14, 9), B('h4', 'house', 'No. 4', -29, -27, 's', 6, 5.2, 4),
  B('bakery', 'bakery', 'Bakery', 115, -27, 's', 5, 6), B('cinema', 'cinema', 'Cinema', 67.6, -27, 's', 14, 10),
  B('school', 'school', 'School', -76, -6, 'e', 15, 8), B('hospital', 'hospital', 'Hospital', -76, 12, 'e', 14, 8),
  B('h1', 'house', 'No. 1', -27, -9.5, 'e', 6, 5.2, 1), B('h2', 'townhouse', 'No. 2', -27, 0, 'e', 5.4, 5.4, 2), B('h3', 'house', 'No. 3', -27, 9.5, 'e', 6, 5.2, 3),
  B('hotel', 'hotel', 'Hotel', 62, -7.5, 'e', 11, 6.5), B('h6', 'house', 'No. 6', 62, 5.5, 'e', 6, 5.2, 6),
  B('h7', 'townhouse', 'No. 7', 62, 12, 'e', 5.4, 5.4, 7), B('flats', 'flats', 'Seaview Flats', -58, 41, 's', 10, 7), B('gym', 'gym', 'Gym', -46, 41, 's', 10, 7.5),
  B('h8', 'townhouse', 'No. 8', -10.8, 41, 's', 5.4, 5.4, 8), B('fun', 'fun', 'Amusements', 0, 41, 's', 11, 8), B('h9', 'house', 'No. 9', 11, 41, 's', 6, 5.2, 9),
  B('h10', 'house', 'No. 10', 57, 41, 's', 6, 5.2, 10),
  T('o1', 'Brightwave', 81.5, -27, 's', 10, 10, 26, 0, 14), T('o2', 'Paperclip Ltd', 93, -27, 's', 10, 10, 19, 1, 10), T('o3', 'Cloud Nine', 105, -27, 's', 11, 10, 31, 2, 20),
  T('o4', 'Big Ideas', 91, 15, 's', 9, 9.5, 15.5, 3, 8), T('o5', 'Fizz and Co', 101, 15, 's', 8, 9.5, 12.5, 1, 6), T('o6', 'Harbour House', -76, 34, 'e', 11, 9, 20, 2, 12),
].map(b => ({ ...b, stand: b.faces === 's' ? { x: b.x, z: b.z + 0.85, yaw: 0 } : { x: b.x + 0.85, z: b.z, yaw: Math.PI / 2 } }));

export const HOME = BUILDINGS[0];

// ---------- indoors ----------
// Every floor is built far to the north of the town, in its own patch 50 metres wide. SOUTH is the front wall.
// x0 is the left-hand wall, L where the landing (lift and stairs) starts, R where the main room starts, w how wide that is, N the back wall.
export const SOUTH = -200;
const patch = (i, left, w, d, top = 0) => { const cell = -70 + i * 50, x0 = cell + 6; return { cell, x0, L: x0 + left, R: x0 + left + 7, w, N: SOUTH - d, top }; };
export const HOME_FLOORS = [patch(0, 8, 10, 10), patch(1, 8, 12, 10), patch(2, 8, 14, 11), patch(3, 8, 14, 12, 9)];       // your building: ground floor to penthouse
export const OFFICE_FLOORS = [4, 5, 6, 7, 8].map(i => patch(i, 0, 14, 12));                                               // lobby, three sorts of office, roof garden
export const zoneOf = (x, z) => { if (z > -100) return AREA; const i = Math.floor((x + 70) / 50); return (ZONES[i] ||= { x0: -70 + i * 50, z0: SOUTH - 14, x1: -20 + i * 50, z1: SOUTH + 2 }); };
const ZONES = [];

// Cash machines, set into the garden hedges. Stand in front of one to pay your money in.
export const MACHINES = [[-33.8, -27, 's'], [3, -27, 's'], [-76, 3.2, 'e'], [6.8, 41, 's'], [29.8, 41, 's'], [89.5, 41, 's'], [74.9, -27, 's']]
  .map(([x, z, faces]) => ({ x, z, faces, px: faces === 's' ? x : x + 1.15, pz: faces === 's' ? z + 1.15 : z }));

// Blocks you can't run through: buildings, gardens and hedges between the streets.
export const BLOCKS = [
  [-84, -50, -46.2, -27], [-35.8, -50, -22, -27], [0.1, -50, 5.8, -27], [55.2, -50, 128, -27],   // north of the High Street
  [-38, -15, -27, 15], [50, -15, 62, 15],                                                                       // by the square, and out east
  [-64, 27, -38.7, 41], [-15, 27, 15, 41], [27, 27, 32.8, 41], [51.2, 27, 62, 41], [32, 27, 52, 29.8],             // between South Street and the seafront
  [74, 27, 106, 29.8], [85.9, 4.8, 106, 15], [24.2, -50, 25.4, -27], [32.1, -50, 32.8, -27], [24.2, -50, 32.8, -38.2], [-39, 27, -27, 29.8], [-27.3, 27, -27, 41], [74, 27, 75.8, 41], [88.2, 27, 90.8, 41], [102.2, 27, 106, 41], [-46.2, -50, -35.8, -27],
  [-100, -50, -76, -27], [-100, -15, -76, 60], [-100, -27, -83.8, -15], [118, -50, 140, 15], [118, 27, 140, 60], [125.9, 15, 140, 27], [-100, 53, 64.15, 80], [71.85, 53, 140, 80], [64, 62.35, 72, 80],                                                    // the edges
];

// Spots on the pavements and in the open where people wander, and where customers come from (never while you're looking).
const along = (z, xs) => xs.map(x => [x, z]), upDown = (x, zs) => zs.map(z => [x, z]);
export const WANDER = [
  ...along(-25.6, [-72, -62, -50, -41, -32, -24, -12, -3, 3, 11, 20, 28, 39, 50, 62, 71, 80, 92, 104, 115]), ...along(-16.2, [-60, -45, -30, -9.5, 6, 30, 45, 64, 78, 92, 104]),
  ...along(16.2, [-58, -42, -28, -8, 0, 9, 30, 46, 64, 78, 91, 102]), ...along(25.8, [-60, -44, -30, -12, 0, 12, 30, 46, 58, 76, 90, 104]), ...along(42.3, [-66, -56, -48, -38, -28, -12, 2, 12, 28, 42, 56, 64, 74, 84, 97, 105]), ...along(51.8, [-60, -40, -20, 0, 22, 44, 62, 80, 98]),
  ...upDown(-25.8, [-9, 0, 9, 32]), ...upDown(-16.2, [-6, 5, 34]), ...upDown(16.2, [-8, 6, 34]), ...upDown(25.8, [-9, 5]), ...upDown(-74.8, [-10, 2, 14, 33]), ...upDown(63.3, [-8, 6, 34]), ...upDown(107.2, [-8, 4, 34]), ...upDown(116.8, [-4, 12, 34]), ...upDown(72.8, [-9, 6, 34]),
  [-3, -11], [9, -2], [-7.5, 2], [2, 9], [-51, -9], [-46, 6], [-58, 9], [-44, -9], [35, 8], [44, 9], [38, -3], [30.5, 2], [78, -9], [84, -2], [79, 9], [96, -8], [103, -4], [90, 1],
];
export const COINS = [
  ...along(-25.4, [-66, -52, -39, -26, 1.5, 17, 30, 46, 59, 86, 98, 110]), ...along(-16.4, [-54, -34, 14, 36, 56]), ...along(16.4, [-50, -32, 12, 34, 58]), ...along(25.6, [-56, -36, -6, 8, 40, 56]),
  ...along(42.6, [-63, -42, -30, -5, 7, 22, 47, 60, 80, 99]), ...along(51.6, [-66, -50, -30, -10, 11, 33, 54, 68, 88, 106]), ...upDown(-16.5, [-12, 10, 32]), ...upDown(25.6, [-12, 11]), ...upDown(-74.6, [-14, 4, 26, 40]), ...upDown(63.5, [-13, 12, 33]), ...upDown(72.4, [-18, 0, 20, 38]),
  [-60, 11], [-50, -6], [-50, 9], [-42, 1], [-40, 12], [-56, 4.6], [30, 9], [37, 1], [46, 9.4], [42, -5], [47, -12.6], [77, 3], [84, -12], [99, -11], [104.6, 1],
];
