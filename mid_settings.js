/* =====================================================================
   GAME SETTINGS: change these numbers to tweak how the game plays
   ===================================================================== */
const CONFIG = {
  // your Dauntless dive bomber. Speeds are in metres per second (100 = about 225 mph)
  plane: {
    minSpeed: 48, maxSpeed: 112, // flying level with the throttle closed, and wide open
    fastest: 185,            // the most you can reach diving with the brakes shut
    stall: 42,               // slower than this and the nose drops
    pickUp: 0.3,             // how quickly the speed follows the throttle
    throttleRate: 0.5,       // how fast the throttle moves while you hold the key
    pitchRate: 0.85, rollRate: 2.2, turnRate: 0.62, // how fast the nose lifts, the plane banks, and a bank turns you
    maxBank: 1.15,           // steepest bank (1.15 = about 65 degrees)
    invertPitch: false,      // true = pushing up points the nose DOWN, like a real plane
  },
  dive: {
    speed: 124,              // speed in a dive with the dive brakes open
    angle: 70,               // how steep the plane tips over when you press DIVE, in degrees
    tipRate: 0.95,           // how fast it tips over
    dropAt: 750,             // the best height to drop the bomb, in metres (750 = about 2,500 feet)
    steer: 0.42,             // how fast you can move the nose in the dive (lower = calmer)
    help: 0.4,               // how much your plane helps you line up on the target (0 = none, 1 = a lot)
    mark: true,              // true = a ring on the sea shows where the bomb would land
    pullUp: true,            // true = the plane pulls out by itself before it is too late
    pullRate: 0.55,          // how hard it pulls out of the dive
    sightZoom: 24,           // how wide the bomb sight sees, in degrees (lower = closer)
  },
  look: { mouse: 1, touch: 1 }, // how fast looking around is
  sky: {
    clouds: 150,             // clouds in the sky (each is made of about 14 soft puffs; fewer = faster)
    cloudBase: 620,          // height of their flat undersides, in metres
    haze: 0.000052,          // how thick the haze is (higher = you see less far)
  },
  practice: { height: 3000, wingmen: 2, targetSpeed: 5 }, // where the practice dive starts; planes flying beside you; how fast the target moves
  fleet: {
    speed: 9,                // how fast the ships steam, in metres per second (9 = about 17 knots)
    zeros: 4,                // enemy fighters round the enemy fleet (they don't shoot yet)
    flak: 1,                 // how thick the shell bursts are near the enemy ships (0 = none, 2 = twice as many)
    deckPush: 7.2,           // how hard your engine pushes you down the deck
    wind: 17,                // wind over the deck, metres per second: it helps you get off
  },
  // the gunner's pair of machine guns
  rear: {
    rate: 20,                // shots per second (both guns together)
    speed: 760,              // bullet speed, metres per second
    reach: 480,              // how far away you can hit a Zero, in metres
    spread: 0.005,           // how much the bullets scatter
    hitSize: { easy: 5.5, normal: 4.4, hard: 3.6 }, // how close to a Zero a bullet must pass to hit, in metres
    toughness: { easy: 6, normal: 9, hard: 12 }, // hits to bring one down
    leadRing: { easy: true, normal: true, hard: false }, // a yellow ring that shows where to aim, ahead of the Zero
    help: 0.45,              // how much your aim is pulled toward the ring on a touch screen (0 = none; a mouse gets a third of it)
    hotAfter: 5.5, cool: 2.4, // seconds of steady firing before the guns get too hot, and seconds to cool down
    side: 1.1, up: 0.95, down: 0.42, // how far the guns swing (radians)
  },
  // Zeros attacking you
  zero: { hit: 0.5, damage: 4.5, slow: 1 }, // chance that a burst hits you, its damage (you have 100), and how slowly they come in (1.3 = slower, easier)
  // Part 1: The Search, 4 June 1942
  search: {
    fuel: { easy: 210, normal: 150, hard: 115 }, // seconds of fuel for the search
    joinWithin: 170,         // how close to the squadron counts as joined up, in metres
    arrowAfter: { easy: 4, normal: 9, hard: 18 }, // seconds before an arrow helps you find what your gunner has seen
    waves: { easy: [1, 2, 2], normal: [2, 3, 4], hard: [2, 3, 4] }, // Zeros in each attack
    passes: 2,               // how many times each Zero comes in before it gives up
    scoring: { zero: 600, spot: 1000, join: 400, health: 15, fuel: 8 },
    medals: { gold: 3 * 60 + 30, silver: 5 * 60, deathPenalty: 20 }, // gold needs this time AND no deaths; each death adds 20 s
  },
  // Part 2: The Dive
  strike: {
    height: 3400,            // how high you arrive, in metres (3400 = about 11,000 feet)
    closeEnough: { easy: 14, normal: 5, hard: 0 }, // a bomb this near the side of the carrier still counts, in metres
    shipTurn: { easy: 0, normal: 0.01, hard: 0.022 }, // how hard the carrier turns to dodge your bomb
    guns: { easy: 0.6, normal: 1, hard: 1.35 }, // how much the ships shoot at you
    shellDamage: 6, tracerDamage: 3, // what a near shell burst, and a machine gun hit, take from your plane (you have 100)
    lowHeight: 50,           // below this height the ships' guns can hardly hit you, in metres
    breaks: 3,               // how many times the Zero behind you attacks
    breakTime: { easy: 2.6, normal: 1.9, hard: 1.35 }, // seconds you have to bank away when Walt shouts
    zeroDamage: 14,          // what it costs when you are too slow
    away: 5200,              // how far you must get from the burning carrier, in metres
    scoring: { hit: 3000, middle: 1500, dodge: 400, zero: 600, health: 15 }, // middle: extra points for a bomb in the middle of the deck
    medals: { gold: 2 * 60 + 40, silver: 4 * 60, deathPenalty: 20 },
  },
  // Part 3: The Last Carrier
  last: {
    waves: { easy: [1, 2], normal: [2, 3], hard: [3, 4] }, // Zeros in each attack
    passes: 2,
    closeEnough: { easy: 14, normal: 5, hard: 0 }, // a bomb this near the side of the carrier still counts, in metres
    shipTurn: { easy: 0.006, normal: 0.02, hard: 0.032 }, // how hard she turns to dodge
    cough: { easy: 1, normal: 1.4, hard: 1.8 }, // how long the damaged engine stops each time, in seconds
    homeFuel: { easy: 170, normal: 120, hard: 95 }, // seconds of fuel for the way home
    // landing on the carrier
    help: { easy: 0.95, normal: 0.45, hard: 0.12 }, // how much your plane helps you stay on the path down (0 = none, 1 = a lot)
    wind: { easy: 0.8, normal: 1.7, hard: 2.4 }, // how much the wind pushes you about
    power: { easy: true, normal: true, hard: false }, // true = the engine keeps the right speed by itself
    across: { easy: 9, normal: 7, hard: 5.5 }, // how far off the middle line you may be at the stern, in metres
    upDown: { easy: 6, normal: 4.4, hard: 3.4 }, // how far too high or too low
    cutTime: { easy: 9, normal: 1.3, hard: 0.95 }, // seconds you have to cut the engine (on Easy it cuts by itself)
    tries: { easy: 9, normal: 3, hard: 2 }, // how often he may send you round again before the fuel is gone
    scoring: { hit: 3000, middle: 1500, zero: 600, health: 15 },
    medals: { gold: 4 * 60 + 30, silver: 6 * 60 + 30, deathPenalty: 20 },
  },
  air: { sea: 0.3, zero: 0.2, radio: 1 }, // how loud: the sea when you are low, a Zero roaring past, the click of the radio
  detail: 'auto',            // 'auto', or a number: 1 = full, 0.6 = faster
  sound: 0.8,                // 0 = silent, 1 = loud
};
/* ===================================================================== */
