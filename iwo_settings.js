/* =====================================================================
   GAME SETTINGS: change these numbers to tweak how the game plays
   ===================================================================== */
const CONFIG = {
  // you, on foot
  ground: {
    health: 100,
    regenDelay: 4,           // seconds out of fire before your health starts coming back
    regenPerSecond: 8,
    walkSpeed: 3.2, runSpeed: 5.6, crouchSpeed: 1.6, // metres per second, on firm ground
    waterSlow: 0.6,
    mouseSensitivity: 1,
    enemySight: 60,          // how far the Japanese soldiers can spot you, in metres
    enemyRifleAccuracy: 0.2, enemyMgAccuracy: 0.05, // chance each shot hits you up close (less far away)
    enemyDamage: 22,
    allyAccuracy: 0.16,      // how well your squad shoots
    scoring: { kill: 100, healthBonus: 10 },
  },
  // the loose black sand
  sand: {
    slow: 0.74,              // your speed on flat sand (1 = as fast as firm ground)
    bank: 0.3,               // your speed walking straight up a steep bank: lower = you slide back more
    hop: 0.95,               // ...and while you are in the air after a JUMP: hopping is the quick way up
    down: 1.15,              // sliding down a bank
    firmFrom: 72,            // metres inland where the ground gets firm
  },
  // jumping, and climbing over low things (Space, or the JUMP button)
  jump: {
    on: true,                // false = no jumping (Space fires again)
    height: 0.45,            // how high a hop is, in metres (you carry a heavy pack)
    wait: 0.3,               // seconds between landing and the next jump
    climbTime: 0.85,         // seconds to climb over something low (you can't shoot while you climb)
    climbRise: 0.65,         // how far your eyes go up on the way over, in metres
    climbReach: 0.7,         // how close you must be, in metres
    climbMax: 3.6,           // the widest thing you can climb over, in metres
  },
  // your two weapons (Q or SWAP switches between them)
  weapons: {
    garand: { clip: 8,  spare: 56,  reload: 2.2, fireDelay: 0.28 },                       // M1 Garand rifle: one shot per click, "ping" when the clip is empty
    tommy:  { clip: 30, spare: 120, reload: 3.0, fireDelay: 0.085, longRangeKill: 0.4 },  // Thompson submachine gun: hold the trigger. Weak far away
  },
  // Part 1: Black Sand, 19 February 1945
  beach: {
    rideFrom: 120,           // how far out the ride in starts, in metres (shorter = sooner on the beach)
    rideSpeed: 4.2,          // metres per second at sea
    quiet: 40,               // the longest the beach stays quiet, in seconds (it ends sooner when you reach the top of the first bank)
    // the shelling
    lull: [4.5, 7],          // seconds of quiet between salvos: your time to run to the next crater
    salvoShells: 7,          // shells in each salvo
    salvoLength: 5,          // seconds a salvo lasts
    warning: 1.7,            // seconds from the first whistle to the first shell landing
    shellNear: 0.5,          // share of shells aimed close to you (the rest land around the beach)
    shellDamage: 85, blast: 7.5, // damage right next to you, and how far a blast reaches (metres)
    craterDeep: 0.55,        // how deep (metres) a hollow must be to count as cover
    craterProtect: 0.12,     // in a crater, only this share of the blast reaches you (crouching: half of that)
    // machine guns
    mgAimChance: 0.55,       // chance a burst is aimed at you when the gun can see you
    mgBurstEvery: 2.4, mgHitChance: 0.16, mgDamage: 20,
    mgSide: 0.42,            // how far the gun in a concrete post can turn (1 = not at all, 0 = a quarter turn each way)
    mgHush: 3.5,             // seconds a gun stays silent when you hit its slit
    slitRange: 2.6,          // how close to the slit you must be to push a grenade in (metres)
    resupply: { garand: 16, tommy: 30, nades: 1 }, // what your squad gives you at each checkpoint
    // how the three levels differ here. lull: longer or shorter quiet spells · shells: more or fewer shells · enemies: how many of the soldiers inland are there
    easy:   { lull: 1.35, shells: 0.7, enemies: 0.65 },
    normal: { lull: 1,    shells: 1,   enemies: 0.85 },
    hard:   { lull: 0.85, shells: 1.2, enemies: 1 },
    scoring: { bank: 500, post: 2000, extraPost: 1500, nest: 1000, off: 3000 },
    medals: { gold: 2.75 * 60, silver: 4.25 * 60, deathPenalty: 20 }, // gold needs this time AND no deaths; each death adds 20 s
  },
  // Part 2: The Caves, 20 to 22 February 1945
  caves: {
    fuse: 3.6,               // seconds between setting a charge and the bang: get away from it
    sealRange: 2.4,          // how close to a tunnel mouth you must be to seal it (metres)
    nadeHush: 9,             // seconds a grenade keeps them inside
    tankSpeed: 2.1,          // metres per second
    repair: 9,               // seconds the tank is stuck when a man with a charge reaches it
    flashlight: 1,           // how bright your flashlight is
    // how the three levels differ here. men: most men out of one mouth at a time · every: seconds between them · most: most on the field at once
    // runners: share of them who run at the tank with a charge · tankHits: chance the tank's burst hits · inside: men in the tunnels · dugIn: share of the men waiting behind logs · fuse: seconds to get out of the tunnel
    easy:   { men: 2, every: 8.5, most: 5, dugIn: 0.4, runners: 0.2,  tankHits: 0.5,  inside: 6, fuse: 32 },
    normal: { men: 3, every: 6.5, most: 8, dugIn: 0.7, runners: 0.3,  tankHits: 0.35, inside: 8, fuse: 24 },
    hard:   { men: 4, every: 5,   most: 10, dugIn: 1, runners: 0.35, tankHits: 0.25, inside: 9, fuse: 18 },
    scoring: { seal: 600, fort: 1000, tunnel: 2000, path: 3000 },
    medals: { gold: 4.5 * 60, silver: 7 * 60, deathPenalty: 20 },
  },
  // Part 3: The Flag, 23 February 1945
  flag: {
    grenadeWait: 0.9,        // seconds a rolled grenade lies there before it goes off
    grenadeBlast: 6.5, grenadeDamage: 70, // how far its blast reaches (metres), and the damage right next to it
    raiseTime: 6,            // seconds it takes to raise the flag
    fallen: 7,               // seconds the flag is down when a man with a charge reaches it (the clock stops meanwhile)
    // how the three levels differ here. enemies: share of the men on the path · grenades: seconds between them · hold: seconds to hold the summit
    // men: most men out of one cave at a time · every: seconds between them · most: most on the field at once · runners: share who run for the flag with a charge
    easy:   { enemies: 0.5, grenades: 6.5, hold: 65, men: 2, every: 8,   most: 5,  runners: 0.1 },
    normal: { enemies: 0.7, grenades: 5.2, hold: 80, men: 3, every: 6,   most: 8,  runners: 0.18 },
    hard:   { enemies: 1,   grenades: 3.6, hold: 95, men: 4, every: 4.8, most: 11, runners: 0.25 },
    scoring: { half: 1500, rim: 1500, flag: 3000, hold: 3000 },
    medals: { gold: 6 * 60, silver: 9 * 60, deathPenalty: 20 },
  },
  men: {                     // how the soldiers move and look. Looks only
    on: true, falls: true, duck: true, // real human moves; several ways of falling; men flinch at near shots
    near: 9,                 // men closer than this are drawn in full detail, in metres (higher = nicer, slower)
    one: 34,                 // men farther than this who stand still are drawn as one piece (much faster)
  },
  brains: {                  // smarter enemies
    on: true,                // false = they hold one spot
    runs: 14, leash: 18,     // metres: the furthest one run goes, and how far a man strays from his post
    keen: 8,                 // seconds a man shoots quicker once he is in his new cover (0 = never)
    // movers: how many run at once · nerve: near misses before he moves (lower = sooner) · flank: chance each half second that he tries your side
    // rest: seconds between two moves · blind: shots at the place he last saw you
    easy:   { movers: 1, nerve: 2,   flank: 0,    rest: 14, blind: 1 },
    normal: { movers: 2, nerve: 1.5, flank: 0.03, rest: 9,  blind: 2 },
    hard:   { movers: 2, nerve: 0.9, flank: 0.08, rest: 6,  blind: 3 },
  },
  look: { touchSensitivity: 1 },
  surf: 0.3,                 // how loud the waves are at the water's edge (0 = off)
  clockStart: 8 * 60 + 56,   // 8:56 AM, 19 February 1945
  clockMinutesPerSecond: 0.1,
  detail: 'auto',            // 'auto', or a number from 0.3 (fast) to 1.5 (more smoke, rocks and bushes)
  island: {
    volcano: 128,            // height of Mount Suribachi, in metres
    craters: 420,            // shell craters on the beach and inland
    // craters put on purpose where you need them: across, toward the sea, size
    moreCraters: [[31, -29, 3.4], [21, -25, 3.1], [9, -28, 3.6], [-6, -26, 3.2], [27, -50, 3.6], [6, -53, 3.4], [-9, -56, 3.3], [-25, -55, 3.6], [-21, -72, 3], [-41, -95, 3.4], [-52, -104, 3.2], [-66, -126, 3.5], [-80, -140, 3.2],
      [-105, -144.5, 2.8], [-124, -146.5, 3], [-142, -147, 3], [-161, -137, 3], [-176, -124, 2.8]],
    stumps: 260,             // shattered trees
    scrub: 1300,             // low bushes
    pebbles: 800,            // small stones round your feet
    smoke: 9,                // puffs in each column of smoke
    sharpness: 1.05,         // how far off the ground stays finely shaped (higher = nicer, slower)
    thingsFar: 420,          // rocks and stumps farther than this aren't drawn, in metres
    sunFrom: [0.62, 0.5, 0.6], // where the sun stands (right, up, toward the sea): mid-morning, behind you as you land
    sunColour: '#fff0d8', sunPower: 1.75,
    shadeColour: '#a9bfd6', shadePower: 0.78,
    haze: '#b9c6cf', hazeThick: 0.00042, zenith: '#3f6f9f',
  },
};
/* ===================================================================== */

const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = list => list[Math.floor(Math.random() * list.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const T1 = V(), T2 = V(), T3 = V(), T4 = V(), T5 = V(); // reusable temp vectors (keeps the loop light)
const UP = V(0, 1, 0);
const DETAIL = CONFIG.detail === 'auto' ? (matchMedia('(pointer:coarse)').matches ? 0.75 : 1) : clamp(+CONFIG.detail || 1, 0.3, 1.5);

/* ---------- Renderer, scene, camera ---------- */
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, 0.08, 9000); camera.rotation.order = 'YXZ'; scene.add(camera);
const flashLight = { position: V(), intensity: 0 }; // (the island has its own light: this only keeps count of flashes)

