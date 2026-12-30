/* =====================================================================
   GAME SETTINGS: change these numbers to tweak how the game plays
   ===================================================================== */
const CONFIG = {
  // your Sherman
  tank: {
    speed: 9, reverse: 3.5,  // top speeds, in metres per second
    pickUp: 2.6, brake: 7,   // how quickly it gets going, and stops
    turnRate: 0.62,          // how fast it turns (radians per second; 0.62 = about 35 degrees)
    softSand: 0.72,          // share of its speed left in soft sand
    steepest: 34,            // the steepest slope it can climb, in degrees
    viewTurns: true,         // true = your view swings round with the tank (easier to steer). In the gun sight your aim always stays put
    turretRate: 0.8, gunRate: 0.55, // how fast the turret turns and the gun lifts (radians per second)
    gunDown: 10, gunUp: 25,  // how far the gun can point down and up, in degrees
    reload: 3.4,             // seconds to load the next shell
    shellSpeed: 480,         // metres per second. Slower = you have to aim further ahead of moving targets
    rangeHelp: true,         // true = the gunner sets the distance for you: put the cross on it and fire. false = use the lines in the sight
    blast: 7,                // how far a high-explosive shell reaches, in metres
    mgRate: 9,               // machine gun: shots per second
    sightZoom: 15,           // how wide the gun sight sees, in degrees (lower = closer)
  },
  men: {                     // the soldiers
    on: true, falls: true, duck: true, // real human moves; several ways of falling; men duck when a shell lands near
    near: 13,                // men closer than this are drawn in full detail, in metres (higher = nicer, slower)
    seen: 420,               // men farther than this aren't drawn
  },
  enemy: {                   // enemy tanks and guns (on the tryout page they aim at you but don't fire yet)
    frontHits: 2,            // hits needed on the thick front armour (one is enough from the side or back)
    speed: 4.2,              // how fast enemy tanks drive, metres per second
    sees: 520,               // how far away they notice you
  },
  look: { mouse: 1, touch: 1 }, // how quickly you look round
  sound: 0.8,                // 0 = silent, 1 = loud
  dust: 1,                   // how much dust there is (0.5 = half; lower is faster on a slow device)
  detail: 'auto',            // 'auto', or a number from 0.3 (fast) to 1.5 (more stones and bushes)
  island: {                  // the desert
    craters: 150,            // shell craters
    scrub: 1500,             // low thorn bushes
    stones: 900,             // rocks lying about
    pebbles: 800,            // small stones close to you
    smoke: 9,                // puffs in each column of smoke
    sharpness: 1.05,         // how far off the ground stays finely shaped (higher = nicer, slower)
    thingsFar: 420,          // rocks and bushes farther than this aren't drawn, in metres
    // where the light comes from (right, up, behind you), its strength, the shade, and the haze
    sunFrom: [0.72, 0.62, 0.5], sunColour: '#fff0d2', sunPower: 1.85, shadeColour: '#b3c1d2', shadePower: 0.74, haze: '#d9cdb4', hazeThick: 0.00062, zenith: '#4f86b8',
  },
  times: {                   // the other times of day
    dawn: { sunFrom: [0.35, 0.17, 0.92], sunColour: '#ffb877', sunPower: 2.5, shadeColour: '#9aa2bd', shadePower: 0.86, haze: '#dfa878', hazeThick: 0.0008, zenith: '#46618f' },
    moon: { sunFrom: [-0.5, 0.62, 0.35], sunColour: '#a9c0ea', sunPower: 0.62, shadeColour: '#5f729f', shadePower: 0.5, haze: '#1f2a42', hazeThick: 0.0009, zenith: '#070c1a' },
  },
};
/* ===================================================================== */
