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
  detail: 'auto',            // 'auto', or a number: 1 = full, 0.6 = faster
  sound: 0.8,                // 0 = silent, 1 = loud
};
/* ===================================================================== */
