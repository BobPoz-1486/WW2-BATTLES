/* =====================================================================
   GAME SETTINGS: change these numbers to tweak how the game plays
   ===================================================================== */
const CONFIG = {
  // you, on foot
  ground: {
    health: 100,
    regenDelay: 4,           // seconds out of fire before your health starts coming back
    regenPerSecond: 8,
    walkSpeed: 3.2, runSpeed: 5.8, crouchSpeed: 1.6, // metres per second
    waterSlow: 0.7,
    clip: 8, reloadTime: 2.2, // (the weapons below have their own numbers)
    mouseSensitivity: 1,
    enemySightDark: 32,      // how far Germans can spot you (in this fog, daylight counts as "lit")
    enemySightLit: 75,       // ...in the morning fog
    enemyRifleAccuracy: 0.2, enemyMgAccuracy: 0.05, // chance each shot hits you up close (less far away)
    enemyDamage: 22,
    allyAccuracy: 0.25,      // how well your squad shoots
    scoring: { kill: 100, healthBonus: 10 },
  },
  // your two weapons (Q or SWAP switches between them)
  weapons: {
    garand: { clip: 8,  spare: 48,  reload: 2.2, fireDelay: 0.28 },                       // M1 Garand rifle: one shot per click, "ping" when the clip is empty
    tommy:  { clip: 30, spare: 120, reload: 3.0, fireDelay: 0.085, longRangeKill: 0.4 },  // Thompson submachine gun: hold the trigger. Weak far away
    bazooka: { clip: 1,  spare: 5,   reload: 3.2, fireDelay: 0.6, speed: 75 },             // bazooka (Part 3): one rocket at a time; speed in metres per second
  },
  // Part 1, the foxhole line in the woods
  woods: {
    fog: 0.017,              // how thick the morning fog is (bigger = you see less far)
    snowflakes: 1200,        // falling snow (fewer = faster on slow phones)
    // the barrage
    quietMin: 4, quietMax: 6.5, // seconds of quiet between salvos: your time to run to the next hole
    salvoShells: 8,          // shells in each salvo
    salvoLength: 6,          // seconds a salvo lasts
    warning: 1.6,            // seconds from the first whistle to the first shell landing
    shellNear: 0.4,          // share of shells aimed close to you (the rest land around the line)
    shellDamage: 90,         // damage from a shell right next to you in the open
    treeBurstRange: 11,      // shells bursting in the treetops throw splinters this far (metres)
    groundBurstRange: 7,     // ...shells landing on the ground (the open field)
    holeProtect: 0.08,       // in a foxhole, only this share of the blast reaches you (crouching in it: half of that)
    holeDepth: 0.95,         // how deep the foxholes are (metres)
    // the attack
    waves: [7, 8, 7],        // Germans in each attack across the field
    waveEndsAt: 2,           // an attack breaks off when this few of its men are left
    mgAimChance: 0.35,       // chance a German machine-gun burst is aimed at you when it can see you
    mgBurstEvery: 2.6, mgHitChance: 0.12, mgDamage: 22,
    tankFireEvery: 8,        // seconds between the German tank's shots at the foxholes
    tankAim: 2,              // seconds its turret takes to swing onto your hole: your warning
    tankDamage: 80, tankBlast: 6,
    pickupRange: 1.8,        // walk this close to a fallen German to take his ammo
    pickupGarand: 8, pickupTommy: 20, // rounds you get each time (a clip, or part of a magazine)
    resupplyGarand: 16, resupplyTommy: 30, // ammo your squad gives you at each checkpoint
    scoring: { patrol: 1000, ammo: 2000, wave: 500, tank: 1500, held: 3000 },
    medals: { gold: 4.5 * 60, silver: 6.5 * 60, deathPenalty: 20 }, // gold needs this time AND no deaths; each death adds 20 s
  },
  // Part 2, the supply drop: 23 December 1944, clear skies
  drop: {
    fog: 0.004,              // a clear day: you can see a long way
    mortarsPerSecond: 0.22,  // German mortar shells landing near you on the field
    mortarMinDist: 6,        // the closest a mortar shell lands to you (metres)
    planes: 9,               // C-47 transport planes in the drop
    bundlesPerPlane: 3,      // supply bundles each one drops
    planeHeight: 85, planeSpeed: 55, fallSpeed: 8, // metres, metres per second
    bundlesNeeded: 4,        // bundles you must carry to the jeep
    carrySpeed: 0.7,         // carrying a bundle slows you to this share of your speed
    smokeRange: 60,          // how close you must get to the half-tracks to throw red smoke on them (metres)
    strikeInfantry: 6,       // Germans coming out of the trees with the half-tracks
    scoring: { mark: 300, bundle: 500, strike: 1500, med: 2500 },
    medals: { gold: 4.25 * 60, silver: 6 * 60 },
  },
  // Part 3, Christmas Day (and the link-up on the 26th)
  xmas: {
    fog: 0.009,              // a clear, cold night: you can see the tanks coming
    shellsPerSecond: 0.25,   // shells falling on the village before dawn
    shellMinDist: 7,         // the closest a shell lands to you (metres)
    tankCount: 5,            // German tanks in the attack (at most 6)
    firstTank: 12,           // seconds before the first tank sets off (time to get to the woods)
    tankGap: 9,              // seconds between one tank setting off and the next
    tankSpeed: 3.2,          // metres per second
    tankStopZ: -12,          // where they stop at the edge of the village
    tankFireEvery: 8,        // seconds between shots from each tank that can see you
    tankShotGap: 3,          // ...but only one tank fires every this many seconds
    tankRange: 110,          // how far a tank will shoot at you (metres)
    tankDamage: 55,          // a tank shell landing right next to you
    walkers: 8,              // German infantry crossing the fields on foot behind the tanks
    rockets: 5,              // bazooka rockets you carry (the cart refills them)
    rocketsLinkup: 2,        // rockets left for the 26th
    scoring: { tank: 1200, tanksDone: 2000, roadblock: 2000, linkup: 3000 },
    medals: { gold: 4.5 * 60, silver: 6.5 * 60 },
  },
  look: { touchSensitivity: 1 },
  polish: { // picture polish: painted surfaces, shadows, far-away soldiers
    textures: true,          // painted snow, earth and plaster walls (false = plain colours like before)
    textureStrength: 1,      // 0 = flat colour, 1 = normal, up to 1.5 = rougher
    shadows: true,           // soft dark patches under soldiers and tanks
    shadowDarkness: 0.55,    // 0 = invisible, 1 = black
    farSoldier: 40,          // metres: further away than this, a soldier is drawn as one piece (much faster, looks the same)
    vignette: 0.35,          // darkening at the screen edges (0 = off)
  },

  clockStart: 7 * 60 + 40, // 7:40 AM, 20 December 1944
  clockMinutesPerSecond: 0.1,
  detail: 'auto',          // 'auto', or a number from 0.3 (fast) to 1.5 (more particles)
};
/* ===================================================================== */
