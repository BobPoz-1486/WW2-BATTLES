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
  // you, on foot
  foot: {
    walk: 3.1, run: 5.2, crouch: 1.7, // metres per second
    jump: 0.5,               // how high a jump is, in metres
    health: 100, healAfter: 4, healRate: 9, // seconds out of fire before you recover, and how fast
  },
  // your Thompson submachine gun and grenades
  gun: { clip: 30, spare: 120, reload: 2.8, rate: 11, spread: 0.012, grenades: 4, grenadeReach: 5.5 },
  // your tank's armour in battle
  armour: { strength: 100, front: 20, side: 34, enemyReload: 7.5 }, // damage from a hit on the front, and on the side or back; seconds between an enemy tank's shots
  // enemy soldiers
  foes: { sees: 62, seesLit: 120, accuracy: 0.24, damage: 13 }, // how far they spot you in the dark and under a flare (metres); chance to hit up close; damage per hit
  // Part 1: The Devil's Garden, 23 October 1942
  garden: {
    moonlight: 1.35,         // how bright the night is
    quiet: 9,                // seconds of silence before the guns open fire
    laneHalf: 3.2,           // half the width of the cleared lane, in metres
    mineWarn: 0.4, mineBang: 1.7, // metres past the tape: when you are warned, and when a mine goes off
    liftTime: 2.6,           // seconds to lift a mine
    flareLit: 8.5, flareDark: 5.5, // seconds a flare burns, and seconds of darkness between flares
    mgHit: 0.1, mgDamage: 14, // the machine gun: chance each bullet hits you in the open under a flare, and its damage
    foes: { easy: 4, normal: 6, hard: 8 }, // soldiers round the gun nest
    scoring: { mine: 400, lane: 1000, foe: 100, nest: 2000, tank: 1500, health: 10 },
    medals: { gold: 4.5 * 60, silver: 6.5 * 60, deathPenalty: 20 }, // gold needs this time AND no deaths; each death adds 20 s
  },
  // Part 2: The Gun Line, 2 November 1942
  gunline: {
    light: 1.5,              // how bright the shade is before and after sunrise
    mates: 6,                // Shermans that charge with you
    wall: 3.6,               // how fast the wall of shellfire moves ahead of you, metres per second
    wallGap: 70,             // how far ahead of you it starts, in metres
    guns: { easy: 4, normal: 5, hard: 7 }, // guns in the first line
    guns2: { easy: 3, normal: 4, hard: 5 }, // guns in the second line (two of them are the big 88s)
    panzers: { easy: 3, normal: 4, hard: 4 }, // tanks in the counter-attack
    gunReload: 8, bigReload: 10, // seconds between an anti-tank gun's shots, and an 88's
    hit: 0.62,               // chance a gun hits you when you stand still in the open close by
    pak: 13, big: 26,        // damage on the front from an anti-tank gun, and from an 88 (the side takes 1.6 times as much)
    fireChance: 0.4, fireDamage: 3.5, douse: 2.2, // chance a hit starts a fire, damage per second while it burns, seconds to put it out
    mendTime: 5,             // seconds to mend the track
    mateHits: 0.07,          // chance that a shot the others fire on their own hits
    callEvery: 11, callHits: 0.7, // seconds before you can call another target, and the chance the others hit it
    scoring: { foe: 50, gun: 600, big: 1200, tank: 1500, mend: 800, mate: 400, health: 10 },
    medals: { gold: 5 * 60, silver: 7.5 * 60, deathPenalty: 20 },
  },
  // Part 3: Breakout, 4 November 1942
  breakout: {
    mates: 4,                // Shermans fighting beside you
    foes: { easy: 4, normal: 5, hard: 6 }, // tanks hunting you in the dust
    hill: { easy: 2, normal: 3, hard: 4 }, // Panzers dug in on the hill
    guards: { easy: 1, normal: 2, hard: 3 }, // tanks guarding the lorries on the coast road
    slowFire: 2,             // how much longer these tanks take between shots than in Part 2
    dust: 1,                 // how thick the dust storm is (0 = clear, 1 = thick, up to 1.5)
    gust: 26,                // seconds from one thick patch of dust to the next
    lorries: 8,              // lorries in the column
    lorrySpeed: { easy: 2.4, normal: 3, hard: 3.6 }, // how fast the column gets away, metres per second
    scoring: { foe: 50, tank: 1500, thick: 2000, gun: 600, lorry: 250, column: 2500, mate: 400, health: 10 },
    medals: { gold: 5 * 60, silver: 7.5 * 60, deathPenalty: 20 },
  },
  wind: { calm: 0.12, dust: 0.45, sea: 0.4 }, // how loud: the desert wind, the wind in the dust storm, the waves (0 = off)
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
