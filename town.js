/* =====================================================================
   PART 2: THE TOWN. Knock out the machine gun covering the main street,
   kill the sniper in the church tower, clear the town hall
   (Same directions as Part 1: north is -z. The main street runs along x = 0 into the square.)
   ===================================================================== */
const CT = CONFIG.town;
const TOWN_CPS = ['street', 'sniper'];
const TOWN_GRID = { x0: -60, z0: -262, cs: 1, nx: 120, nz: 302, a: null }; // 1 m squares: rooms and doorways need the detail
const townGroup = new THREE.Group(); townGroup.visible = false; scene.add(townGroup);
townGroup.add(new THREE.AmbientLight('#b8b4aa', 0.45)); // soft daylight, so rooms aren't pitch black
const TOWN_NEST = { x: 0, z: -126 };
const TOWER = { x: 0, z: -216 }, HALL_DOOR = V(-16, 1.5, -174);
let townBuilt = false, sniperGlint = null;
const townMGs = [];

function cellsRect(x0, x1, z0, z1, v) { // mark whole 1 m squares (whole-number corners) on the town's walking map
  for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
    const i = x - GRID.x0, j = z - GRID.z0;
    if (i >= 0 && j >= 0 && i < GRID.nx && j < GRID.nz) GRID.a[j * GRID.nx + i] = v;
  }
}
function buildTown() {
  if (townBuilt) return; townBuilt = true;
  TOWN_GRID.a = new Uint8Array(TOWN_GRID.nx * TOWN_GRID.nz);
  const keep = { x0: GRID.x0, z0: GRID.z0, cs: GRID.cs, nx: GRID.nx, nz: GRID.nz, a: GRID.a };
  Object.assign(GRID, TOWN_GRID);
  const walls = [], roofs = [], wins = [], wood = [], stone = [];
  const WALLS = ['#8a8273', '#7d7666', '#958b78', '#76705f', '#8c8070', '#9a917f'];
  const roofGeo = () => new THREE.CylinderGeometry(1, 1, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);
  const roof = (x0, x1, z0, z1, h) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    roofs.push(w >= d ? tf(roofGeo(), cx, h + 1.4, cz, 0, 0, 0, w * 1.03, 2.8, d * 0.62) : tf(roofGeo(), cx, h + 1.4, cz, 0, Math.PI / 2, 0, d * 1.03, 2.8, w * 0.62));
  };
  const windows = (x0, x1, z0, z1, h, skip = () => false) => { // dark windows on all four sides
    for (const y of h > 5 ? [1.7, 4.6] : [1.7]) {
      for (let x = x0 + 2; x <= x1 - 1.5; x += 3) for (const z of [z0 - 0.03, z1 + 0.03]) if (!skip(x, z)) wins.push(tf(new THREE.BoxGeometry(1, 1.3, 0.06), x, y, z));
      for (let z = z0 + 2; z <= z1 - 1.5; z += 3) for (const x of [x0 - 0.03, x1 + 0.03]) if (!skip(x, z)) wins.push(tf(new THREE.BoxGeometry(0.06, 1.3, 1), x, y, z));
    }
  };
  const solid = (x0, x1, z0, z1, h = rand(6.5, 9.5)) => { // a building you can't go into
    walls.push([tf(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), (x0 + x1) / 2, h / 2, (z0 + z1) / 2), pick(WALLS)]);
    roof(x0, x1, z0, z1, h); windows(x0, x1, z0, z1, h); cellsRect(x0, x1, z0, z1, 1);
  };
  // a house you can go into: walls with doorways, two rooms, a ceiling, a wooden floor
  const house = (x0, x1, z0, z1, doors, part, h = 7) => {
    const col = pick(WALLS), T = 0.3;
    const side = (fixed, a, b, along, door) => { // one outside wall, split around its door
      const segs = door ? [[a, door[0]], [door[1], b]] : [[a, b]];
      for (const [s, e] of segs) if (e > s) {
        if (along === 'z') { walls.push([tf(new THREE.BoxGeometry(T, h, e - s), fixed.g, h / 2, (s + e) / 2), col]); cellsRect(fixed.c, fixed.c + 1, s, e, 1); }
        else { walls.push([tf(new THREE.BoxGeometry(e - s, h, T), (s + e) / 2, h / 2, fixed.g), col]); cellsRect(s, e, fixed.c, fixed.c + 1, 1); }
      }
      if (door) { // the wall above the doorway
        const len = door[1] - door[0], mid = (door[0] + door[1]) / 2;
        walls.push([along === 'z' ? tf(new THREE.BoxGeometry(T, h - 2.4, len), fixed.g, 2.4 + (h - 2.4) / 2, mid) : tf(new THREE.BoxGeometry(len, h - 2.4, T), mid, 2.4 + (h - 2.4) / 2, fixed.g), col]);
      }
    };
    side({ g: x0 + T / 2, c: x0 }, z0, z1, 'z', doors.w); side({ g: x1 - T / 2, c: x1 - 1 }, z0, z1, 'z', doors.e);
    side({ g: z0 + T / 2, c: z0 }, x0, x1, 'x', doors.n); side({ g: z1 - T / 2, c: z1 - 1 }, x0, x1, 'x', doors.s);
    if (part) { // the inside wall between the two rooms (ground floor height)
      const [a, b] = part.axis === 'x' ? [z0, z1] : [x0, x1];
      for (const [s, e] of [[a, part.door[0]], [part.door[1], b]]) if (e > s) {
        if (part.axis === 'x') { walls.push([tf(new THREE.BoxGeometry(T, 3.2, e - s), part.at + 0.5, 1.6, (s + e) / 2), col]); cellsRect(part.at, part.at + 1, s, e, 1); }
        else { walls.push([tf(new THREE.BoxGeometry(e - s, 3.2, T), (s + e) / 2, 1.6, part.at + 0.5), col]); cellsRect(s, e, part.at, part.at + 1, 1); }
      }
    }
    wood.push(tf(new THREE.BoxGeometry(x1 - x0 - 0.4, 0.06, z1 - z0 - 0.4), (x0 + x1) / 2, 0.03, (z0 + z1) / 2));   // floor
    wood.push(tf(new THREE.BoxGeometry(x1 - x0 - 0.4, 0.25, z1 - z0 - 0.4), (x0 + x1) / 2, 3.25, (z0 + z1) / 2));  // ceiling
    roof(x0, x1, z0, z1, h);
    const inDoor = (x, z) => [['w', x0, 'z'], ['e', x1, 'z'], ['n', z0, 'x'], ['s', z1, 'x']].some(([k, f, al]) => doors[k] && Math.abs((al === 'z' ? x : z) - f) < 0.2 && (al === 'z' ? z : x) > doors[k][0] - 1 && (al === 'z' ? z : x) < doors[k][1] + 1);
    windows(x0, x1, z0, z1, h, inDoor);
  };
  // the main street: rows of houses on both sides, with alleys between them and back lanes behind
  const east = [[-4, 12], 'E2', [-36, -22], [-52, -38], 'E5', [-84, -70], [-100, -86], [-116, -102], [-134, -118]];
  const west = [[-6, 12], [-22, -8], [-36, -24], 'W4', [-70, -54], [-88, -72], [-106, -90], [-134, -108]];
  for (const r of east) if (Array.isArray(r)) solid(6, 18, r[0], r[1]);
  for (const r of west) if (Array.isArray(r)) solid(-18, -6, r[0], r[1]);
  house(6, 18, -20, -6, { w: [-14, -11], e: [-14, -11] }, { axis: 'x', at: 12, door: [-10, -8] });
  house(6, 18, -68, -54, { w: [-62, -59], e: [-62, -59] }, { axis: 'x', at: 12, door: [-57, -55] });
  house(-18, -6, -52, -38, { w: [-46, -43], e: [-46, -43] }, { axis: 'x', at: -12, door: [-50, -48] });
  for (let z = 40; z > -150;) { const z1 = Math.max(-150, z - Math.round(rand(9, 14))); solid(24, 60, z1, z); solid(-60, -24, z1, z); z = z1; } // the blocks behind the lanes
  // the square: the town hall (you can go in), the church with its tower, houses all round
  house(-36, -16, -186, -160, { e: [-176, -172] }, { axis: 'z', at: -173, door: [-27, -24] }, 9);
  for (const [x0, x1, z0, z1] of [[36, 60, -262, -150], [-60, -36, -262, -150], [-36, -16, -262, -246], [-16, 36, -262, -246], [12, 36, -246, -226], [-36, -12, -246, -226], [-36, -16, -160, -150], [-36, -16, -226, -186]]) solid(x0, x1, z0, z1, rand(7, 10));
  walls.push([tf(new THREE.BoxGeometry(16, 13, 26), 0, 6.5, -233), '#8f8778']); roofs.push(tf(roofGeo(), 0, 15, -233, 0, Math.PI / 2, 0, 27, 5, 10)); cellsRect(-8, 8, -246, -220, 1);
  stone.push(tf(new THREE.BoxGeometry(8, 22, 8), TOWER.x, 11, TOWER.z), tf(new THREE.ConeGeometry(5.6, 14, 4), TOWER.x, 29, TOWER.z, 0, Math.PI / 4, 0)); cellsRect(-4, 4, -220, -212, 1);
  wins.push(tf(new THREE.BoxGeometry(1.6, 2.2, 0.06), TOWER.x, 16, TOWER.z + 4.03)); // the tower window the sniper uses
  // cover: rubble in the street, a fountain, a cart and a burnt-out truck in the square
  for (const [x, z] of [[-3, -20], [2, -45], [-2, -70], [3, -95], [-4, -108], [-20, -170], [26, -205]]) {
    for (let k = 0; k < 5; k++) stone.push(tf(new THREE.BoxGeometry(rand(0.6, 1.4), rand(0.4, 1.1), rand(0.6, 1.4)), x + 1 + rand(-0.7, 0.7), rand(0.2, 0.7), z + 1 + rand(-0.7, 0.7), rand(0, 1), rand(0, 3), 0));
    cellsRect(x, x + 2, z, z + 2, 1);
  }
  stone.push(tf(new THREE.CylinderGeometry(2.2, 2.4, 1, 12), 12, 0.5, -180), tf(new THREE.CylinderGeometry(0.4, 0.5, 2.4, 8), 12, 1.2, -180)); cellsRect(10, 14, -182, -178, 1);
  wood.push(tf(new THREE.BoxGeometry(3, 1, 2), -12.5, 1, -195), tf(new THREE.CylinderGeometry(0.6, 0.6, 0.15, 10).rotateZ(Math.PI / 2), -12.5, 0.6, -193.9)); cellsRect(-14, -11, -196, -194, 1);
  stone.push(tf(new THREE.BoxGeometry(2.4, 2.2, 6), 19.5, 1.1, -167, 0, 0.2, 0)); cellsRect(18, 21, -170, -164, 1);
  // the machine-gun nest in the street
  const bags = [];
  for (let k = 0; k <= 8; k++) {
    const a = k / 8 * Math.PI, bx = TOWN_NEST.x + Math.cos(a) * 2.4, bz = TOWN_NEST.z + Math.sin(a) * 2.4;
    for (const y of [0.22, 0.64]) bags.push(tf(new THREE.BoxGeometry(0.95, 0.42, 0.55), bx, y, bz, 0, Math.PI / 2 - a, 0));
    cellsRect(Math.floor(bx), Math.floor(bx) + 1, Math.floor(bz), Math.floor(bz) + 1, 2);
  }
  townGroup.add(new THREE.Mesh(mergeGeos(bags), lambert('#7a6e52')));
  townGroup.add(new THREE.Mesh(mergeColored([[tf(new THREE.BoxGeometry(0.09, 0.1, 0.75), TOWN_NEST.x, 0.98, TOWN_NEST.z + 1.9), '#1e1f1c'], [tf(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6).rotateX(Math.PI / 2), TOWN_NEST.x, 0.99, TOWN_NEST.z + 2.5), '#1e1f1c']]), tColorMat));
  const flash = dot('#ffd27a', 0.016, 0); flash.position.set(TOWN_NEST.x, 1.0, TOWN_NEST.z + 2.6); townGroup.add(flash);
  townMGs.push({ pos: V(TOWN_NEST.x, 1.0, TOWN_NEST.z + 2.6), flash, t: 1, burst: 0, len: 1, fireT: 0, aim: V(), aimFrom: V(), aimTo: V(), kind: 'spot', victim: null, crew: null });
  // little balconies under the upstairs windows Germans fire from
  for (const [x, z] of WINDOW_MEN) { stone.push(tf(new THREE.BoxGeometry(0.9, 0.15, 1.4), x, 3.25, z)); wins.push(tf(new THREE.BoxGeometry(0.06, 2, 1.1), x < 0 ? x - 0.37 : x + 0.37, 4.3, z)); cellsRect(Math.floor(x), Math.floor(x) + 1, Math.floor(z), Math.floor(z) + 1, 2); }
  cellsRect(0, 1, -212, -211, 2); // in front of the tower, under the sniper
  // ground: cobbles, with the street and square a little lighter
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), lambert('#4f4c44')); townGroup.add(gnd);
  const paving = mergeGeos([tf(new THREE.PlaneGeometry(12, 190).rotateX(-Math.PI / 2), 0, 0.01, -55), tf(new THREE.PlaneGeometry(72, 96).rotateX(-Math.PI / 2), 0, 0.01, -198)]);
  townGroup.add(new THREE.Mesh(paving, lambert('#6a655a')));
  townGroup.add(new THREE.Mesh(mergeColored(walls), tColorMat), new THREE.Mesh(mergeGeos(roofs), new THREE.MeshLambertMaterial({ color: '#3d3531', flatShading: true })),
    new THREE.Mesh(mergeGeos(wins), new THREE.MeshBasicMaterial({ color: '#161514' })), new THREE.Mesh(mergeGeos(wood), lambert('#5a4632')), new THREE.Mesh(mergeGeos(stone), lambert('#7c776c')));
  for (let i = 0; i < 16; i++) { // low grey clouds and smoke over the town
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: '#8b9096', depthWrite: false, transparent: true, opacity: rand(0.3, 0.55) }));
    s.scale.set(rand(300, 500), rand(90, 140), 1); s.position.set(rand(-900, 900), rand(220, 320), rand(-1000, 600)); townGroup.add(s);
  }
  sniperGlint = dot('#ffffff', 0.03, 0); sniperGlint.position.set(TOWER.x + 0.4, 16.2, TOWER.z + 4.4); townGroup.add(sniperGlint);
  Object.assign(GRID, keep);
}
const WINDOW_MEN = [[-5.6, -15], [5.6, -30], [-5.6, -62], [5.6, -92], [-5.6, -118], [-15.6, -180]]; // Germans at upstairs windows (the last one is the town hall)
const TOWN_VENTS = [V(-12, 9, -30), V(30, 10, -100), V(-24, 9, -205), V(40, 8, -60)];

/* ---------- Switching between the causeway and the town ---------- */
const causewayGrid = { x0: GRID.x0, z0: GRID.z0, cs: GRID.cs, nx: GRID.nx, nz: GRID.nz, a: GRID.a };
function setMap(m) { // switch between the causeway (Part 1), the town (Part 2) and the hedgerows (Part 3)
  if (m === mapMode) return;
  if (m === 'town') buildTown(); if (m === 'gulch') buildGulch();
  mapMode = m;
  for (const o of causewayObjs) o.visible = m === 'causeway';
  townGroup.visible = m === 'town'; gulchGroup.visible = m === 'gulch';
  Object.assign(GRID, m === 'causeway' ? causewayGrid : m === 'town' ? TOWN_GRID : GULCH_GRID);
  for (const mg of mgs) { mg.flash.material.opacity = 0; mg.burst = 0; }
  mgs = m === 'causeway' ? causewayMGs : m === 'town' ? townMGs : gulchMGs;
}
function townBurst(mg) { // the street gun: fires at you if it can see you, otherwise sprays the street
  mg.len = mg.burst = rand(0.9, 1.8); mg.fireT = 0; mg.kind = 'spot'; mg.victim = null;
  const sees = phase === 'foot' && player.pos.z > mg.pos.z && los(mg.pos.x, mg.pos.z, player.pos.x, player.pos.z);
  const allies = soldiers.filter(s => !s.de && s.alive && s.pos.z > mg.pos.z && los(mg.pos.x, mg.pos.z, s.pos.x, s.pos.z));
  if (sees && Math.random() < CT.mgAimChance) { mg.aimTo.copy(player.pos); mg.kind = 'player'; }
  else if (allies.length && Math.random() < 0.4) { mg.victim = pick(allies); mg.aimTo.copy(mg.victim.pos); }
  else mg.aimTo.set(rand(-5, 5), 0, rand(mg.pos.z + 8, 40));
  mg.aimFrom.copy(mg.aimTo).add(T2.set(rand(-2, 2), 0, -rand(4, 10))); // the strikes walk toward the target
}

/* ---------- Starting Part 2 ---------- */
function startTown(cp) {
  applyDawn(0.9); scene.fog.density = 0.0045;
  clockAdd = 24 * 60 + 7 * 60 - CONFIG.clockStart + (cp === 'sniper' ? 25 : 0); // 7:00 AM on 12 June
  foot.bayonet = true; bayonetMesh.visible = true; // still fixed from the charge
  const mg = townMGs[0]; mg.burst = 0; mg.t = 2; mg.crew = null;
  if (cp === 'street') {
    player.pos.set(0, 0, 32); spawnSquad(0, 32);
    mg.crew = addSoldier(true, 'crew', TOWN_NEST.x, TOWN_NEST.z - 0.8, { yaw: 0, crouch: true });
    addSoldier(true, 'defend', TOWN_NEST.x + 1.7, TOWN_NEST.z - 1.4, { yaw: 0 });                               // his loader
    for (const [x, z] of [[9, -17], [15, -9], [-10, -45], [10, -60], [15, -65]]) addSoldier(true, 'defend', x, z, { yaw: rand(0, 6) }); // inside the houses
    for (const [x, z] of [[21, -75], [-21, -95]]) addSoldier(true, 'defend', x, z, { yaw: 0 });                // in the back lanes
    msg('Carentan · 12 June 1944', 3.5);
    $('hint').textContent = usingMouse ? 'Doors are open: walk in. Shooting at a German right in front of you uses the bayonet' : 'Doors are open: walk in. FIRE at a German right in front of you uses the bayonet';
  } else {
    player.pos.set(21, 0, -138); spawnSquad(21, -134);
    const b = addSoldier(true, 'body', TOWN_NEST.x, TOWN_NEST.z - 0.8, { yaw: 0 }); b.alive = false; b.deadT = 10; animateSoldier(b, 0);
    $('hint').textContent = '';
  }
  WINDOW_MEN.forEach(([x, z], k) => {
    if (cp === 'sniper' && k < 5) return;
    const s = addSoldier(true, 'defend', x, z, { yaw: x < 0 ? Math.PI / 2 : -Math.PI / 2 }); s.elev = 3.3;
    if (k === 5) s.final = true;
  });
  for (const [x, z] of [[-20, -166], [-30, -167], [-25, -180], [24, -200], [-6, -207]]) { const s = addSoldier(true, 'defend', x, z, { yaw: 0 }); s.final = true; } // the town hall and the square
  const sn = addSoldier(true, 'sniper', TOWER.x + 0.4, TOWER.z + 4.4, { yaw: 0 }); sn.elev = 14.8; sn.fireT = 2;
  addGroundFire(12, 8, -78, 3, null); addGroundFire(-30, 7.5, -110, 2.5, null); // burning houses (no extra light in daylight)
  if (cp === 'sniper') enterSniperStage(true);
}
function enterSniperStage(fromCheckpoint) {
  foot.stage = 'sniper'; foot.stageT = 0; foot.checkpoint = 'sniper'; $('hint').textContent = '';
  if (!fromCheckpoint) saved.sniper = snapshot();
  mark.on = true; mark.p.set(TOWER.x, 17.5, TOWER.z + 4); mark.label = 'Church tower';
}

/* ---------- The sniper in the church tower ---------- */
function updateSniper(s, dt) {
  const awake = foot.stage === 'sniper' || foot.stage === 'hall';
  const d = Math.hypot(player.pos.x - s.pos.x, player.pos.z - s.pos.z);
  const sees = awake && phase === 'foot' && d < CT.sniperRange && los(s.pos.x, s.pos.z, player.pos.x, player.pos.z);
  if (sees) { faceTo(s, player.pos.x, player.pos.z); if (!foot.said.sniper) { foot.said.sniper = 1; callout('Sniper! In the church tower! Get to cover!', true, 'Sgt. Hollis'); } }
  s.crouch = false;
  if (s.glintT > 0) { // he's aiming: the sun catches his scope
    s.glintT -= dt;
    sniperGlint.material.opacity = Math.sin(mt * 28) > 0 ? 1 : 0.35;
    if (!sees) { s.glintT = 0; s.fireT = 1.2; }
    else if (s.glintT <= 0) {
      s.fireT = CT.sniperReload;
      noiseAt(0.5, 'lowpass', 900, 1.6, T1.copy(s.pos).setY(16)); puff(glowPool, T1, { life: 0.12, s0: 1.2, s1: 0.4, color: '#ffd27a' });
      const k = CT.sniperHitChance * (foot.crouch ? 0.7 : 1) * (foot.speedNow > 2 ? 0.6 : 1) * (foot.speedNow > 4.5 ? 0.6 : 1);
      if (Math.random() < k) hitPlayerFoot(CT.sniperDamage, s.pos); else sndCrack();
    }
  } else {
    sniperGlint.material.opacity = 0;
    if (sees && (s.fireT -= dt) <= 0) s.glintT = CT.sniperAimTime;
  }
}

/* ---------- The stages of Part 2 ---------- */
function updateTownStage(dt) {
  const st = foot.stage, S = CT.scoring;
  if (foot.stageT > 14 && $('hint').textContent) $('hint').textContent = '';
  const mg = townMGs[0];
  if (st === 'street') {
    say('a', 2, "That gun has the whole street covered. Get off the street! Go through the houses and the back lanes.");
    say('b', 12, 'Watch the upstairs windows!', 'Cpl. Duarte');
    setObjective('Knock out the machine gun covering the main street');
    mark.on = true; mark.p.set(TOWN_NEST.x, 1.5, TOWN_NEST.z); mark.label = 'Machine gun';
    if (!mgLive(mg)) {
      foot.score += S.mg; msg('Machine gun knocked out!', 2.5);
      callout('Gun is down! Push on to the square!', true, 'Sgt. Hollis');
      enterSniperStage(false);
    }
  } else if (st === 'sniper') {
    setObjective('Kill the sniper in the church tower (aim with your sights)');
    const sn = soldiers.find(s => s.role === 'sniper');
    if (!sn || !sn.alive) {
      foot.score += S.sniper; sniperGlint.material.opacity = 0; msg('Sniper down!', 2.5);
      callout("The last of them are holed up in the town hall. Clear it out!", true, 'Sgt. Hollis');
      foot.stage = 'hall'; foot.stageT = 0;
      mark.on = true; mark.p.copy(HALL_DOOR); mark.label = 'Town hall';
    }
  } else if (st === 'hall') {
    const left = soldiers.filter(s => s.de && s.alive && s.final).length;
    setObjective(`Clear the town hall and the square: ${left} German${left === 1 ? '' : 's'} left`);
    if (left === 0) {
      foot.stage = 'won'; foot.stageT = 0; mark.on = false; foot.score += S.hall;
      msg('Carentan is ours!', 3); callout("That's the last of them. The town is ours!", true, 'Sgt. Hollis');
    }
  } else if (st === 'won') {
    setObjective('Carentan is ours!');
    if (foot.stageT > 5) endPart(true);
  }
  if (Math.random() < dt * 2) { const v = pick(TOWN_VENTS); puff(smokePool, v, { life: 9, s0: 5, s1: 18, color: '#4a4846', op: 0.6, vx: rand(1.5, 3), vy: rand(2, 3.5) }); } // smoke from burning houses
}
