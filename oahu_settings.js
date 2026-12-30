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
  look: { mouse: 1, touch: 1, zoom: 34 }, // how fast looking around is, and how wide you see with ZOOM, in degrees
  sky: {
    clouds: 90,              // clouds in the sky (fewer = faster)
    cloudBase: 1180,         // height of their flat undersides, in metres (the highest mountain is about 950)
    haze: 0.000058,          // how thick the haze is (higher = you see less far)
  },
  island: { trees: 1, cane: 1, smoke: 1 }, // how many trees and cane stalks grow round you, and how thick the smoke is (0.5 = half, faster)
  detail: 'auto',            // 'auto', or a number: 1 = full, 0.6 = faster
  sound: 0.8,                // 0 = silent, 1 = loud
};
/* ===================================================================== */
