/* =====================================================================
   GAME SETTINGS: change these numbers to tweak how the game plays
   ===================================================================== */
const CONFIG = {
  // your P-40 fighter. Speeds are in metres per second (100 = about 225 mph)
  plane: {
    minSpeed: 52, maxSpeed: 142, // flying level with the throttle closed, and wide open
    fastest: 205,            // the most you can reach in a dive
    stall: 44,               // slower than this and the nose drops
    pickUp: 0.36,            // how quickly the speed follows the throttle
    throttleRate: 0.6,       // how fast the throttle moves while you hold the key
    pitchRate: 1.0, rollRate: 3.1, turnRate: 0.74, // how fast the nose lifts, the plane banks, and a bank turns you
    maxBank: 1.25,           // steepest bank (1.25 = about 72 degrees)
    invertPitch: false,      // true = pushing up points the nose DOWN, like a real plane
    groundHelp: 0.8,         // how much the plane pulls up by itself when a hill is coming (0 = never, 1 = a lot)
  },
  // taking off and landing
  field: { push: 8.4, liftOff: 47, softLanding: 7.5, brake: 7 }, // how hard the engine pushes, speed to get off the ground, how hard you may touch down, and how strong the wheel brakes are
  // your six machine guns
  guns: {
    rate: 34,                // bullets per second (all six guns together)
    speed: 860,              // bullet speed, metres per second
    reach: 1.15,             // how many seconds a bullet flies
    spread: 0.0035,          // how much the bullets scatter
    hitSize: 5.2,            // how close to a plane a bullet must pass to hit, in metres
    help: 0.5, helpTouch: 0.75, // how much your bullets are pulled toward the yellow ring, with a mouse and on a touch screen (0 = none)
    leadRing: true,          // a yellow ring that shows where to aim, ahead of the enemy
  },
  practice: { zeros: 3, speed: 80, toughness: 14, again: 7, wingmen: 1 }, // tame enemy planes, how fast they fly, hits to bring one down, seconds until a new one comes; friends beside you
  // running to your plane
  foot: { speed: 7, back: 4.5, eyes: 1.68 }, // metres per second, and how high your eyes are
  // Zeros shooting up the airfield
  strafe: {
    speed: 88,               // how fast they come in, metres per second
    warn: 1.5,               // seconds between the first bullets hitting the ground and the line of bullets reaching you
    width: { easy: 2, normal: 2.7, hard: 3.4 }, // how near the line of bullets hurts you, in metres
    damage: 34,              // what one pass takes from you (you have 100)
  },
  // enemy planes in the air
  enemy: {
    val: { speed: 74, turn: 0.4, tough: { easy: 9, normal: 14, hard: 20 } }, // the dive bomber: speed, how fast it turns, hits to bring it down
    zero: { speed: 98, turn: { easy: 0.36, normal: 0.46, hard: 0.58 }, tough: { easy: 8, normal: 12, hard: 16 } },
    kate: { speed: 64, turn: 0.4, tough: { easy: 7, normal: 11, hard: 16 } }, // the torpedo bomber
    hit: { easy: 0.35, normal: 0.55, hard: 0.7 }, damage: 7, // chance that a burst from a Zero hits you, and what it takes from your plane (you have 100)
    gunner: 2.5,             // what the dive bomber's rear gunner takes
  },
  // Part 1: Scramble, 7 December 1941
  scramble: {
    zeros: { easy: 1, normal: 2, hard: 3 }, // Zeros that jump you after your first kill
    rescue: { easy: 5, normal: 9, hard: 99 }, // seconds with a Zero on your tail before your friend chases it off
    scoring: { zero: 600, val: 1000, dash: 500, health: 15 },
    medals: { gold: 3 * 60 + 15, silver: 4 * 60 + 45, deathPenalty: 20 }, // gold needs this time AND no deaths; each death adds 20 s
  },
  // Part 2: Battleship Row
  row: {
    flak: { easy: 2.1, normal: 1.6, hard: 1.2 }, flakDamage: 7, // seconds between shell bursts aimed at you by your own side, and what one takes
    torpedo: [{ easy: 2, normal: 2, hard: 3 }, { easy: 2, normal: 3, hard: 4 }], // torpedo bombers in the two waves
    dive: [{ easy: 1, normal: 2, hard: 3 }, { easy: 2, normal: 3, hard: 3 }],    // dive bombers in the two waves
    zeros: { easy: 0, normal: 1, hard: 2 },  // Zeros that guard the dive bombers
    away: 3500,              // how far out they start, in metres (more = more time for you)
    drop: 430,               // how near a torpedo bomber comes before it drops
    torpedoSpeed: 44,        // metres per second
    ray: { easy: [1, 1, 1, 1], normal: [0, 1, 0, 1], hard: [0, 0, 0, 0] }, // attackers your friend Ray shoots down himself in each of the four waves
    lose: { easy: 6, normal: 5, hard: 5 }, hitTime: 10, // this many ships hit and the part is lost; seconds added to your time for each hit
    scoring: { zero: 600, val: 800, kate: 800, saved: 300, health: 15 },
    medals: { gold: 4 * 60 + 30, silver: 6 * 60, deathPenalty: 20 },
  },
  // Part 3: Out of ammo
  ammo: {
    pair: 5.5,               // seconds the crew needs to load two of your six guns
    strafeDamage: 16,        // what a Zero takes from your plane if you are still parked in its way
    ace: { tough: { easy: 16, normal: 26, hard: 36 }, turn: { easy: 0.42, normal: 0.55, hard: 0.68 }, speed: 99 }, // the ace: hits to bring him down, how fast he turns and flies
    limp: 0.45,              // how much power your damaged engine still gives (1 = all)
    sink: 2.2,               // how fast the damaged plane sinks, metres per second
    scoring: { zero: 600, ace: 2500, load: 500, land: 1000, health: 15 },
    medals: { gold: 4 * 60 + 30, silver: 6 * 60 + 30, deathPenalty: 20 },
  },
  look: { mouse: 1, touch: 1, zoom: 34 }, // how fast looking around is, and how wide you see with ZOOM, in degrees
  sky: {
    clouds: 90,              // clouds in the sky (fewer = faster)
    cloudBase: 1180,         // height of their flat undersides, in metres (the highest mountain is about 950)
    haze: 0.000058,          // how thick the haze is (higher = you see less far)
  },
  island: { trees: 1, cane: 1, smoke: 1 }, // how many trees and cane stalks grow round you, and how thick the smoke is (0.5 = half, faster)
  detail: 'auto',            // 'auto', or a number: 1 = full, 0.6 = faster
  engine: 1, radio: 1, surf: 0.5, // how loud your engine, the click of the radio and the sea near you are (0 = none)
  sound: 0.8,                // 0 = silent, 1 = loud
};
/* ===================================================================== */
