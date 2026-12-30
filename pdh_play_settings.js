/* ---------- The game itself (pointe.html only; the tryout page doesn't use these) ---------- */
Object.assign(CONFIG, {
  ground: {                  // you, on foot
    health: 100,
    regenDelay: 4,           // seconds out of fire before your health starts coming back
    regenPerSecond: 8,
    walkSpeed: 3.2, runSpeed: 5.6, crouchSpeed: 1.6, // metres per second
    waterSlow: 0.6, shingleSlow: 0.88, // your speed in water, and on the loose stones of the beach (1 = full speed)
    mouseSensitivity: 1,
    enemySight: 60,          // how far the Germans can spot you, in metres
    enemyRifleAccuracy: 0.12, enemyMgAccuracy: 0.05, // chance each shot hits you up close (less far away)
    enemyDamage: 20,
    allyAccuracy: 0.13,      // how well your squad shoots
    scoring: { kill: 100, healthBonus: 10 },
  },
  jump: {                    // jumping, and climbing over low things (Space, or the JUMP button)
    on: true, height: 0.45, wait: 0.3, // how high a hop is (metres); seconds between two hops
    climbTime: 0.85, climbRise: 0.65, climbReach: 0.7, climbMax: 3.6, // seconds; how far your eyes go up; how close you must be; the widest thing you can climb over (metres)
  },
  weapons: {                 // Q or SWAP switches between them
    garand: { clip: 8,  spare: 56,  reload: 2.2, fireDelay: 0.28 },
    tommy:  { auto: true, clip: 30, spare: 120, reload: 3.0, fireDelay: 0.085, longRangeKill: 0.4 }, // longRangeKill: chance a hit beyond 45 m stops a man
    kar:    { clip: 5,  spare: 10,  reload: 2.6, fireDelay: 1.25 },  // the three German guns you can pick up in Part 3
    mp40:   { auto: true, clip: 32, spare: 32, reload: 2.8, fireDelay: 0.115, longRangeKill: 0.4 },
    mg42:   { auto: true, clip: 50, spare: 50, reload: 4.5, fireDelay: 0.055, longRangeKill: 0.9 },
  },
  mg: {                      // the German machine gun
    aimChance: 0.5,          // chance a burst is aimed at you when the gun can see you
    burstEvery: 2.6, hitChance: 0.1, damage: 16, // seconds between bursts; chance each round near you hits; damage
    side: 0.3,               // how far it can turn at the edge (1 = not at all, 0 = a quarter turn each way)
    craterDeep: 0.45,        // how deep (metres) a hollow must be to count as cover
  },
  // Part 1: The Cliff, 6 June 1944
  cliff: {
    rideSpeed: 5, rangeSpeed: 3.4, // the landing craft, metres per second: along the cliffs, and while you aim the rockets
    rocketFrom: 72,          // metres from the cliff where you take the rocket switch
    rocketRange: [56, 39],   // the rockets reach the top between these two distances. Sooner they fall short, later you are too close
    edgeShift: 2,            // seconds an edge man stays down before he looks over again (longer = easier)
    edgeAim: 0.6,            // chance a man at the edge picks you when he looks over, not one of the others
    nadeReach: 4.6, nadeDamage: 70, // grenades on the beach: how far the blast reaches (metres), damage right next to it
    fewer: 0.35,             // each man you shoot off the edge makes grenades and rocks on the rope this much rarer
    resupply: { garand: 16, tommy: 30, nades: 1 }, // what your squad gives you at each checkpoint
    // how the three levels differ. edge: men at the edge at one time · edgeAll: how many come in all · nade: seconds between grenades on the beach · top: share of the men on the clifftop
    easy:   { edge: 3, edgeAll: 5,  nade: 9,   top: 0.55 },
    normal: { edge: 4, edgeAll: 8,  nade: 6.5, top: 0.7 },
    hard:   { edge: 5, edgeAll: 11, nade: 4.5, top: 1 },
    scoring: { rope: 500, edge: 150, climb: 2000, gun: 2500 },
    medals: { gold: 3 * 60, silver: 4.5 * 60, deathPenalty: 20 }, // gold needs this time AND no deaths; a fall from the rope counts as a death
  },
  // Part 2: The Guns
  guns: {
    mgEvery: 0.5,            // pauses between bursts of the two machine guns here (1 = as long as on the clifftop, lower = busier)
    mortarReach: 5.5, mortarDamage: 75, // mortar bombs in the field: how far the blast reaches (metres), damage right next to it
    sight: 34,               // how far a German who doesn't know you are there can notice you, in metres
    crouchHides: 0.38,       // how fast he notices you when you crouch (1 = as fast as standing)
    freeze: 3.4,             // crouched and quite still, nobody farther than this notices you, in metres
    hearShot: 70, shoutReach: 75, // metres: a shot nearer than this wakes him; how far his shout carries
    clubReach: 2.8,          // how close you must be to knock a man out
    thermiteTime: 1.5,       // seconds to put the grenade in the breech
    // how the three levels differ. men: share of the riflemen · mortar: seconds between bombs · eyes: how fast they notice you · patrol, lane, guards, group: how many men on the road, in the lane, round the guns, with the officer
    easy:   { men: 0.5, mortar: 7,   eyes: 0.5, patrol: 6,  lane: 1, guards: 1, group: 4 },
    normal: { men: 0.7, mortar: 5,   eyes: 0.85, patrol: 8,  lane: 1, guards: 2, group: 5 },
    hard:   { men: 1,   mortar: 3.6, eyes: 1.4, patrol: 10, lane: 2, guards: 4, group: 7 },
    scoring: { nest: 1000, gun: 1500, sight: 200, quiet: 300, unseen: 2500 }, // unseen: bonus if nobody ever raised the alarm
    medals: { gold: 5 * 60, silver: 7 * 60, deathPenalty: 20 } // sneaking takes longer than fighting, so gold leaves time for it,
  },
  // Part 3: Hold On
  hold: {
    garand: 16, tommy: 20,   // rounds you start with, besides the clip in the Garand
    moon: [0.4, 0.5, 0.7], dark: [0.2, 0.255, 0.37], // how bright the moon and the night sky are (red, green, blue): higher = easier to see
    flareEvery: 22, flareTime: 19, flareHigh: 58, flareLight: 0.85, // German flares: seconds between them, seconds they burn, metres up, how bright
    sight: 42, sightFlare: 70, // how far they can see you in the dark, and under a flare (metres)
    squadAim: 0.6,           // how well your own men shoot in the dark (1 = as by day)
    rush: 4.6, stop: [2.4, 5], close: 11, // attackers: metres per second, seconds they stay down between rushes, how near they come
    nadeFuse: 2.3, nadeReach: 5, nadeDamage: 80, // their stick grenades: seconds on the ground, metres, damage right next to it
    lull: 45, firstTime: 110, secondTime: 80, overrun: [32, 24, 4], // seconds to search the dead; longest the first attack lasts; longest the second attack lasts before you must fall back; or after 32 s, as soon as 4 men are within 24 m of you
    farthest: -204,          // how far out you may go to search (metres inland)
    dash: 0.32, lampAim: 0.09, // the signal lamp: seconds that make a long flash; how exactly you must aim at the ship
    salvo: 5, shellReach: 7, callWait: 20, // the destroyer: shells each time, how far each one reaches, seconds between calls
    // how the three levels differ. first, second, last: men in each attack · max: at one time · nade: seconds between a man's grenades · chase, flank: men behind you and beside you on the way back
    easy:   { first: 8,  second: 12, last: 10, max: 5, nade: 16, chase: 2, flank: 2 },
    normal: { first: 11, second: 18, last: 15, max: 7, nade: 12, chase: 4, flank: 4 },
    hard:   { first: 14, second: 22, last: 18, max: 8, nade: 10,  chase: 6, flank: 6 },
    scoring: { wave: 1500, lamp: 1500, shelled: 50, flag: 500, relief: 1000 },
    medals: { gold: 5 * 60, silver: 7 * 60, deathPenalty: 20 },
  },
  sounds: { sea: 0.3, wind: 0.05, motor: 0.1 }, // how loud the waves, the wind on the cliff and the landing craft's motor are (0 = off)
  brains: {                  // smarter enemies on the clifftop
    on: true, runs: 14, leash: 18, keen: 8, // false = they hold one spot; metres they run and stray; seconds a man shoots quicker from new cover
    easy:   { movers: 1, nerve: 2,   flank: 0,    rest: 14, blind: 1 }, // movers: how many run at once · nerve: near misses before he moves · flank: chance he tries your side · rest: seconds between moves · blind: shots at where he last saw you
    normal: { movers: 2, nerve: 1.5, flank: 0.03, rest: 9,  blind: 2 },
    hard:   { movers: 2, nerve: 0.9, flank: 0.08, rest: 6,  blind: 3 },
  },
  look: { touchSensitivity: 1 },
  clockStart: 7 * 60 + 2,    // 7:02 AM
  clockMinutesPerSecond: 0.1,
});
