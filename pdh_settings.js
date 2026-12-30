/* =====================================================================
   SETTINGS: change these numbers to tweak Pointe du Hoc
   ===================================================================== */
const CONFIG = {
  detail: 'auto',            // 'auto', or a number: 1 = full, 0.5 = fewer stones and tufts (for slow devices)
  climb: {
    ropes: [-8.6, -4.2, 0.2, 4.6, 9, 13.4], // where the ropes hang, across the wall in metres (about 4.4 apart)
    ladder: 4,               // which of them is the rope ladder (0 = the first)
    speed: 0.95, haul: 1.55, down: 1.6, // metres per second: climbing, hauling hard, going down
    ladderSpeed: 1.2,        // the ladder is this much faster
    tire: 5, tireHaul: 17,   // strength lost each second climbing, and hauling hard (you have 100)
    rest: 17, restLedge: 45, // strength back each second hanging still, and on a ledge
    push: 6.5, pullBack: 1.7, swing: 2.7, ladderSwing: 1.5, // sideways: how hard you push off, how hard the rope pulls back, how far you can go (metres)
    jumpReach: 3.3, jumpTime: 0.6, // how near the next rope must be (metres), and how long the jump takes
    fromWall: 1.2, lookUp: 0.74, // how far your eyes are from the rock, and how far up you look
    grenadeDamage: 60, grenadeReach: 1.9, rockDamage: 13, fallPenalty: 10, // reach in metres; penalty in seconds
    // the three levels. grenadeEvery, rocksEvery: seconds between them · cutTime: seconds to get off a rope they are cutting · cutAt: how far up they cut it (0 to 1)
    easy:   { damage: 0.6, grenadeEvery: 11, rocksEvery: 17, cutTime: 8, cutAt: [0.5] },
    normal: { damage: 1,   grenadeEvery: 8,  rocksEvery: 12, cutTime: 6, cutAt: [0.44, 0.8] },
    hard:   { damage: 1.3, grenadeEvery: 5.5, rocksEvery: 9, cutTime: 4.5, cutAt: [0.4, 0.62, 0.84] },
  },
  walk: { speed: 3, run: 5.4 }, // metres per second
  men: {                     // the soldiers and the landing craft
    on: true, falls: true, duck: true, // real human moves; several ways of falling; men flinch at near shots
    near: 8,                 // men closer than this are drawn in full detail, in metres (higher = nicer, slower)
    one: 30,                 // still men farther than this are drawn as one simple shape (quicker)
    far: 130, farCraft: 70,  // men farther than this aren't drawn (on land, and in the landing craft)
    climbSpeed: 0.62,        // how fast the others climb, metres per second
    craftSpeed: 3.4, waves: 1, // the landing craft: metres per second; how much they pitch and roll (0 = flat sea)
  },
  site: {                    // the bunkers, the lane and the orchard
    leavesFar: 330,          // hedges and trees farther than this aren't drawn, in metres
  },
  land: {
    craters: 210,            // bomb and shell craters
    banks: [[12.5, -8, 1.2], [19, -13.5, 1.4], [26, -7.5, 1.5], [31, -13, 1.35], [37.5, -8, 1.6], [39, -17, 1.2], [28, -23, 0.9], [17, -23, 1.1], [57.6, -150, 0], [44, -131, 0.3], [75, -121, -0.25], [55, -84, 0.2]], // heaps of thrown-up earth on the clifftop to hide behind: across, toward the sea, which way they lie
    beachCraters: [[2.2, 24, 2.7], [-7, 18.5, 2.6], [10.5, 17.5, 2.9], [0.5, 13, 2.4], [17.5, 11.5, 2.6], [-12, 10.5, 2.5], [8, 8.5, 2.2]], // craters put on purpose on the beach below the ropes: across, toward the sea, size (3.2 at most)
    foxholes: [[57.6, -147.4, 1.7], [49.8, -151.2, 1.6], [65, -150, 1.6], [42, -153.4, 1.6], [70, -147.4, 1.5]], // holes dug beside the coast road (Part 3)
    grass: 3600,             // tufts of grass near the edge
    pebbles: 900,            // stones round your feet
    smoke: 13,               // puffs in each column of smoke
    sharpness: 1.05,         // how far off the ground stays finely shaped (higher = nicer, slower)
    thingsFar: 330,          // stones farther than this aren't drawn, in metres
    sunFrom: [-0.78, 0.42, 0.42], // where the sun stands (right, up, toward the sea): early, low in the east
    sunColour: '#ffe9cb', sunPower: 1.5,
    shadeColour: '#a9b9c6', shadePower: 0.8,
    haze: '#b3bdc2', hazeThick: 0.0006, zenith: '#6d8496', cloud: 0.72, // cloud: 0 = broken cloud, 1 = grey all over
  },
};
/* ===================================================================== */
