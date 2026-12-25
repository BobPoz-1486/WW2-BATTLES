/* =====================================================================
   PART 2: THE HOUSE ON THE SQUARE. Storm a four-storey apartment block,
   hold it against attacks across the square, then stop the tanks.
   (The square is south of the house, +z. You start at its far side.)
   ===================================================================== */
const CH2 = CONFIG.house;
const HOUSE_CPS = ['square', 'hold', 'tanks'];
const FLOOR_H = 3.4, TOP_FLOOR = 3;
const HOUSE_GRID = { x0: -110, z0: -30, cs: 1, nx: 175, nz: 125, a: null };
const volgaGrid = { x0: GRID.x0, z0: GRID.z0, cs: GRID.cs, nx: GRID.nx, nz: GRID.nz, a: GRID.a };
const volgaObjs = [...volgaMapObjs, ...boats.map(b => b.mesh), beachBags, stuka.mesh, ...rocketGlow, greenFlare.sp, ...mgs.map(m => m.flash)]; // everything that belongs to Part 1
const houseGroup = new THREE.Group(); houseGroup.visible = false; scene.add(houseGroup);
houseGroup.add(new THREE.AmbientLight('#5a4a50', 0.4)); // (enough to see inside the dark rooms)
const FRONT_WIN = [-12.5, -5.5, 5.5, 12.5];        // window centres along the front, 3 m wide (and the door at x 0)
const UP_SPOT = V(-1.2, 0, -11.8), DOWN_SPOT = V(1.2, 0, -11.8); // the stairs (in the middle back room)
const AMMO_SPOTS = [V(-12, 0, -12), V(12, 0, -12)];           // ammo boxes in the back rooms (on every floor)
const PTRD_SPOT = V(12, 0, -10), PTRD_FLOOR = 2;             // the anti-tank rifle
const MG2 = { x: -82, z: 48 };                                // the German machine gun across the square
let pfloor = 0, pfy = 0, squareBuilt = false, ptrdItem = null;
const timers = [];
const later = (t, fn) => timers.push({ t, fn });

/* ---------- Floors: which level of the house a person is on ---------- */
const inHouse = (x, z) => mapMode === 'house' && x > -16 && x < 16 && z > -14 && z < 0;
const pFloorY = () => mapMode === 'house' ? pfy : 0;
const levelOf = s => inHouse(s.pos.x, s.pos.z) ? Math.round((s.elev || 0) / FLOOR_H) : -1; // -1 = outside
const playerLevel = () => inHouse(player.pos.x, player.pos.z) ? pfloor : -1;
const levelsMeet = (a, b) => a < 0 || b < 0 || a === b; // inside, floors and ceilings are in the way
const doorShut = (x, z, up) => mapMode === 'house' && up && x > -1.5 && x < 1.5 && z > -1.5 && z < 0.5; // upstairs there's a wall where the front door is below
const winBlock = (x, y, z) => { if (gridAt(x, z) !== 4) return false; const h = ((y % FLOOR_H) + FLOOR_H) % FLOOR_H; return h < 0.9 || h > 2.3; }; // a window: open only between the sill and the top of the frame
function shotBlocked(x, y, z) { // windows, and the floors and ceilings when you're inside
  if (mapMode !== 'house') return false;
  if (winBlock(x, y, z)) return true;
  return playerLevel() >= 0 && inHouse(x, z) && (y < pfy - 0.1 || y > pfy + FLOOR_H - 0.2);
}
function nadeFloor(x, y, z) { // what a grenade lands on: the floor it's above inside the house, otherwise the ground
  if (!inHouse(x, z)) return groundY(x, z);
  return clamp(Math.floor((y + 0.3) / FLOOR_H), 0, TOP_FLOOR) * FLOOR_H;
}
const sameFloor = (y1, y2) => mapMode !== 'house' || Math.abs(y1 - y2) < 2.6; // (for blasts inside the house)
function houseCover(s) { // in the house: floors stop shots between storeys, and a window gives some cover
  if (!s || mapMode !== 'house') return 1;
  if (!levelsMeet(levelOf(s), playerLevel())) return 0;
  return playerLevel() >= 0 && foot.crouch ? 0.35 : 1;
}

/* ---------- Building the square and the house ---------- */
function buildSquare() {
  if (squareBuilt) return; squareBuilt = true;
  HOUSE_GRID.a = new Uint8Array(HOUSE_GRID.nx * HOUSE_GRID.nz);
  Object.assign(GRID, HOUSE_GRID);
  const G = houseGroup, walls = [], inner = [], slabs = [], rub = [], ruins = [], bags = [], wood = [];
  // the ground and the square
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), lambert('#2c2925')); gr.position.set(-20, 0, 20); G.add(gr);
  const sq = new THREE.Mesh(new THREE.PlaneGeometry(150, 80).rotateX(-Math.PI / 2), lambert('#38342e')); sq.position.set(-30, 0.01, 40); G.add(sq);
  for (let k = 0; k < 18; k++) { // shell craters
    const c = new THREE.Mesh(new THREE.CircleGeometry(rand(1.2, 2.6), 10).rotateX(-Math.PI / 2), lambert('#1c1a17')); c.position.set(rand(-95, 35), 0.02, rand(6, 78)); G.add(c);
  }
  // everything outside the square is blocked: ruins behind and beside the house, and around the square
  cellsRect(-110, 65, -30, 0, 1); cellsRect(40, 65, 0, 95, 1); cellsRect(-110, 65, 84, 95, 1);
  const jagged = (x, z, w, d, h) => { const n = Math.max(2, Math.round(w / 4)); for (let k = 0; k < n; k++) { const hh = h * rand(0.5, 1); ruins.push(tf(new THREE.BoxGeometry(w / n + 0.05, hh, d), x - w / 2 + (k + 0.5) * w / n, hh / 2, z)); } };
  for (let x = -100; x < 60; x += 22) { jagged(x, 92, 20, 12, rand(8, 18)); }                       // the ruins you start in (south)
  for (let z = 6; z < 84; z += 20) jagged(52, z, 22, 18, rand(9, 20));                              // east side
  for (const x of [-95, -70, -45, -24, 28, 50]) jagged(x, -18, 20, 18, rand(10, 22));               // behind the house
  for (let z = -10; z < 90; z += 24) jagged(-125, z, 20, 22, rand(10, 20));                          // west, beyond the street the Germans come down
  for (let k = 0; k < 40; k++) jagged(rand(-300, 250), rand(-200, -80), rand(15, 30), rand(10, 20), rand(10, 28)); // the city beyond
  // the house: four storeys, the same plan on every floor
  const wallRunX = (z, x0, x1, opens, y0, door) => { // a wall along x with window openings
    let a = x0;
    for (const [o0, o1] of [...opens, [x1, x1]]) {
      if (o0 > a) walls.push(tf(new THREE.BoxGeometry(o0 - a, FLOOR_H, 0.6), (a + o0) / 2, y0 + FLOOR_H / 2, z));
      if (o1 > o0) {
        const isDoor = door && o0 === -1;
        if (!isDoor) walls.push(tf(new THREE.BoxGeometry(o1 - o0, 0.9, 0.6), (o0 + o1) / 2, y0 + 0.45, z));
        walls.push(tf(new THREE.BoxGeometry(o1 - o0, FLOOR_H - 2.3, 0.6), (o0 + o1) / 2, y0 + 2.3 + (FLOOR_H - 2.3) / 2, z));
      }
      a = o1;
    }
  };
  const wallRunZ = (x, z0, z1, opens, y0) => {
    let a = z0;
    for (const [o0, o1] of [...opens, [z1, z1]]) {
      if (o0 > a) walls.push(tf(new THREE.BoxGeometry(0.6, FLOOR_H, o0 - a), x, y0 + FLOOR_H / 2, (a + o0) / 2));
      if (o1 > o0) { walls.push(tf(new THREE.BoxGeometry(0.6, 0.9, o1 - o0), x, y0 + 0.45, (o0 + o1) / 2), tf(new THREE.BoxGeometry(0.6, FLOOR_H - 2.3, o1 - o0), x, y0 + 2.3 + (FLOOR_H - 2.3) / 2, (o0 + o1) / 2)); }
      a = o1;
    }
  };
  const innerX = (z, x0, x1, gaps, y0) => { let a = x0; for (const [g0, g1] of [...gaps, [x1, x1]]) { if (g0 > a) inner.push(tf(new THREE.BoxGeometry(g0 - a, FLOOR_H - 0.3, 0.3), (a + g0) / 2, y0 + (FLOOR_H - 0.3) / 2, z)); a = g1; } };
  const innerZ = (x, z0, z1, y0) => inner.push(tf(new THREE.BoxGeometry(0.3, FLOOR_H - 0.3, z1 - z0), x, y0 + (FLOOR_H - 0.3) / 2, (z0 + z1) / 2));
  const FW = FRONT_WIN.map(x => [x - 1.5, x + 1.5]), DOOR = [-1, 1];
  for (let f = 0; f <= TOP_FLOOR; f++) {
    const y0 = f * FLOOR_H;
    wallRunX(-0.3, -16, 16, [FW[0], FW[1], DOOR, FW[2], FW[3]], y0, f === 0);
    wallRunX(-13.7, -16, 16, [[-12, -10], [10, 12]], y0, false);
    wallRunZ(-15.7, -14, 0, [[-11, -9], [-4, -2]], y0); wallRunZ(15.7, -14, 0, [[-11, -9], [-4, -2]], y0);
    innerX(-5.5, -15.4, 15.4, [[-12, -10], [-1, 1], [10, 12]], y0); innerX(-8.5, -15.4, 15.4, [[-10, -8], [-2, 2], [8, 10]], y0);
    innerZ(-7.5, -5.4, -1, y0); innerZ(7.5, -5.4, -1, y0); innerZ(-2.5, -13.4, -8.6, y0); innerZ(2.5, -13.4, -8.6, y0);
    if (f > 0) for (const [x0, x1, z0, z1] of [[-16, 16, -9, 0], [-16, -2, -14, -9], [2, 16, -14, -9]]) slabs.push(tf(new THREE.BoxGeometry(x1 - x0, 0.3, z1 - z0), (x0 + x1) / 2, y0 - 0.15, (z0 + z1) / 2)); // floors, with the stairwell open
    if (f < TOP_FLOOR) for (let i = 0; i < 8; i++) wood.push(tf(new THREE.BoxGeometry(1.6, 0.3, 0.5), -1.1, y0 + 0.2 + i * 0.42, -9.4 - i * 0.45)); // the stairs up
    for (const a of AMMO_SPOTS) wood.push(tf(new THREE.BoxGeometry(0.9, 0.5, 0.6), a.x, y0 + 0.25, a.z), tf(new THREE.BoxGeometry(0.9, 0.5, 0.6), a.x + 0.2, y0 + 0.75, a.z, 0, 0.3, 0)); // ammo boxes
    for (let k = 0; k < 6; k++) rub.push(tf(new THREE.BoxGeometry(rand(0.4, 1.2), rand(0.2, 0.5), rand(0.4, 1)), rand(-15, 15), y0 + 0.15, rand(-13, -1), 0, rand(0, 3), 0)); // broken furniture
  }
  slabs.push(tf(new THREE.BoxGeometry(32, 0.4, 14), 0, 4 * FLOOR_H, -7));                         // the roof
  for (let x = -16; x < 16; x += 2) walls.push(tf(new THREE.BoxGeometry(2, rand(0.3, 1.4), 0.6), x + 1, 4 * FLOOR_H + 0.5, -0.3)); // a broken parapet
  // the house on the walking map (one plan for every floor). 4 = window: you can see and shoot through it, not walk through it
  cellsRect(-16, 16, -14, 0, 0);
  cellsRect(-16, 16, -1, 0, 1); for (const [a, b] of FW) cellsRect(a, b, -1, 0, 4); cellsRect(-1, 1, -1, 0, 0);
  cellsRect(-16, 16, -14, -13, 1); cellsRect(-12, -10, -14, -13, 4); cellsRect(10, 12, -14, -13, 4);
  for (const x of [-16, 15]) { cellsRect(x, x + 1, -14, 0, 1); cellsRect(x, x + 1, -11, -9, 4); cellsRect(x, x + 1, -4, -2, 4); }
  cellsRect(-15, 15, -6, -5, 1); for (const [a, b] of [[-12, -10], [-1, 1], [10, 12]]) cellsRect(a, b, -6, -5, 0);
  cellsRect(-15, 15, -9, -8, 1); for (const [a, b] of [[-10, -8], [-2, 2], [8, 10]]) cellsRect(a, b, -9, -8, 0);
  cellsRect(-8, -7, -5, -1, 1); cellsRect(7, 8, -5, -1, 1); cellsRect(-3, -2, -13, -9, 1); cellsRect(2, 3, -13, -9, 1);
  // the square: heaps of rubble to hide behind, a burnt-out lorry, the German machine gun's sandbags
  for (const [x, z, r] of [[-6, 58, 1.4], [5, 48, 1.5], [-5, 36, 1.4], [6, 25, 1.5], [-4, 14, 1.3], [9, 8, 1.2], [-70, 30, 1.5], [-72, 62, 1.5], [-50, 20, 1.4], [-48, 50, 1.6], [-30, 14, 1.4], [-28, 58, 1.5], [-20, 32, 1.4], [-38, 70, 1.5], [-58, 40, 1.4], [20, 20, 1.3], [24, 60, 1.5]]) {
    rub.push(tf(new THREE.DodecahedronGeometry(r, 0), x, 0.2, z, 0, rand(0, 3), 0, 1.5, 0.7, 1), tf(new THREE.DodecahedronGeometry(r * 0.6, 0), x + 0.7, 0.85, z + 0.2));
    cellsRect(x - r, x + r, z - r * 0.6, z + r * 0.6, 3);
  }
  const lorry = mergeColored([[tf(new THREE.BoxGeometry(2.3, 1.2, 6), 0, 1, 0), '#262320'], [tf(new THREE.BoxGeometry(2.2, 1.5, 1.9), 0, 1.6, 3), '#1e1c19'], [tf(new THREE.BoxGeometry(2.4, 0.15, 6), 0, 1.65, -0.9), '#2e2a24']]);
  const lm = new THREE.Mesh(lorry, tColorMat); lm.position.set(-14, 0, 42); lm.rotation.set(0, 0.6, 0.1); G.add(lm);
  for (let k = -3; k <= 3; k++) cellsRect(-14 + Math.sin(0.6) * k - 1, -14 + Math.sin(0.6) * k + 1, 42 + Math.cos(0.6) * k - 0.6, 42 + Math.cos(0.6) * k + 0.6, 1);
  for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + k / 8 * Math.PI, bx = MG2.x + Math.cos(a) * 2, bz = MG2.z + Math.sin(a) * 2; for (const y of [0.22, 0.64]) bags.push(tf(new THREE.BoxGeometry(0.85, 0.42, 0.5), bx, y, bz, 0, Math.PI / 2 - a, 0)); cellsRect(bx - 0.4, bx + 0.4, bz - 0.4, bz + 0.4, 3); }
  G.add(new THREE.Mesh(mergeGeos(walls), lambert('#665e54')), new THREE.Mesh(mergeGeos(inner), lambert('#5a534a')), new THREE.Mesh(mergeGeos(slabs), lambert('#4a443e')),
new THREE.Mesh(mergeGeos(rub), lambert('#4d453c')),
    new THREE.Mesh(mergeGeos(ruins), lambert('#46413c')), new THREE.Mesh(mergeGeos(bags), lambert('#6a5e48')), new THREE.Mesh(mergeGeos(wood), lambert('#4a3a2a')));
  // the anti-tank rifle, leaning on a table upstairs
  ptrdItem = new THREE.Mesh(mergeColored([[tf(new THREE.CylinderGeometry(0.025, 0.03, 1.9, 6), 0, 0, 0), '#2a2b27'], [tf(new THREE.BoxGeometry(0.08, 0.5, 0.12), 0, -0.9, 0.03), '#5a3a24'], [tf(new THREE.BoxGeometry(0.1, 0.06, 0.12), 0, 0.92, 0), '#2a2b27']]), tColorMat);
  ptrdItem.position.set(PTRD_SPOT.x, PTRD_FLOOR * FLOOR_H + 1, PTRD_SPOT.z); ptrdItem.rotation.set(0.25, 0, 0.3); G.add(ptrdItem);
  // fires glowing in the ruins
  for (let k = 0; k < 14; k++) { const sp = glowSprite('#ff7a2a', rand(8, 16)); sp.material.opacity = 0.6; sp.position.set(rand(-250, 200), rand(4, 14), rand(-180, -60)); G.add(sp); }
}
function setMap(m) { // 'city' (Part 1, the river and the street), 'house' (Part 2, the square) or 'push' (Part 3, the snowy centre)
  if (m === mapMode) return;
  if (m === 'house') buildSquare();
  if (m === 'push') buildPush();
  mapMode = m;
  for (const o of volgaObjs) o.visible = m === 'city';
  houseGroup.visible = m === 'house'; pushGroup.visible = m === 'push';
  Object.assign(GRID, m === 'city' ? volgaGrid : m === 'house' ? HOUSE_GRID : PUSH_GRID);
  for (const mg of mgs) { mg.flash.material.opacity = 0; mg.burst = 0; mg.crew = null; }
  houseMG.flash.visible = m === 'house'; for (const p of pushMGs) p.flash.visible = m === 'push';
}
const houseMG = makeMG(MG2.x, MG2.z, 1.2, false); houseMG.flash.position.y = 0.9; houseMG.flash.visible = false; mgs.push(houseMG);

/* ---------- The tanks ---------- */
const tankGeo = mergeColored([
  [tf(new THREE.BoxGeometry(2.9, 1.0, 5.6), 0, 0.95, 0), '#5c6058'], [tf(new THREE.BoxGeometry(2.6, 0.6, 3.4), 0, 1.7, -0.3), '#62665e'],
  ...[-1, 1].map(s => [tf(new THREE.BoxGeometry(0.55, 0.9, 5.9), s * 1.5, 0.45, 0), '#1e1f1c']),             // tracks
  ...[-1, 1].map(s => [tf(new THREE.BoxGeometry(0.1, 0.5, 5), s * 1.82, 1.1, 0), '#3e423d']),               // side skirts
]);
const turretGeo = mergeColored([[tf(new THREE.BoxGeometry(1.9, 0.85, 2.3), 0, 0.42, 0), '#62665e'], [tf(new THREE.CylinderGeometry(0.4, 0.4, 0.4, 10), 0, 0.95, -0.5), '#3e423d'],
  [tf(new THREE.CylinderGeometry(0.07, 0.08, 2.8, 8).rotateX(Math.PI / 2), 0, 0.42, 2.5), '#2a2b27'], [tf(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 8).rotateX(Math.PI / 2), 0, 0.42, 3.9), '#2a2b27']]);
const burntMat = lambert('#252321');
const tanks = [];
function makeTank(path, delay) {
  const g = new THREE.Group(), hull = new THREE.Mesh(tankGeo, tColorMat), turret = new THREE.Mesh(turretGeo, tColorMat);
  turret.position.set(0, 2.0, -0.3); g.add(hull, turret); houseGroup.add(g);
  const t = { g, hull, turret, path, seg: 0, pos: path[0].clone(), yaw: Math.PI / 2, tyaw: 0, hp: CH2.tankHp, dead: false, delay, fireT: CH2.tankFireEvery * 0.6, aimT: 0, target: null, rumbleT: 0 };
  g.position.copy(t.pos); g.rotation.y = t.yaw; tanks.push(t); return t;
}
function clearTanks() { for (const t of tanks) houseGroup.remove(t.g); tanks.length = 0; }
function tankTarget(t) { // where the tank shoots: your window if you're at the front of the house, otherwise any window
  if (phase === 'foot' && inHouse(player.pos.x, player.pos.z) && player.pos.z > -4 && Math.random() < 0.75) return V(player.pos.x, pfy + 1.4, 0.2);
  if (phase === 'foot' && !inHouse(player.pos.x, player.pos.z)) return V(player.pos.x, 1, player.pos.z);
  return V(pick(FRONT_WIN), rand(0, TOP_FLOOR) * FLOOR_H + 1.5, 0.2);
}
function updateTanks(dt) {
  for (const t of tanks) {
    if (t.dead) { if (Math.random() < dt * 8) puff(smokePool, T1.copy(t.pos).setY(2.5), { life: 6, s0: 1.5, s1: 6, color: '#141210', op: 0.7, vy: 3, vx: 0.6 }); continue; }
    if ((t.delay -= dt) > 0) continue;
    const w = t.path[t.seg + 1];
    if (w) { // driving
      const dx = w.x - t.pos.x, dz = w.z - t.pos.z, d = Math.hypot(dx, dz), step = Math.min(d, CH2.tankSpeed * dt);
      t.pos.x += dx / d * step; t.pos.z += dz / d * step; t.yaw = Math.atan2(dx, dz);
      if (d < 0.3) t.seg++;
      if ((t.rumbleT -= dt) <= 0) { t.rumbleT = 0.3; noiseAt(0.35, 'lowpass', 90, 0.8, t.pos); }
      if (Math.random() < dt * 6) puff(smokePool, T1.copy(t.pos).add(T2.set(-Math.sin(t.yaw) * 3, 1, -Math.cos(t.yaw) * 3)), { life: 2, s0: 0.6, s1: 2, color: '#3a3836', op: 0.5, vy: 1 });
    }
    t.g.position.copy(t.pos); t.g.rotation.y = t.yaw;
    // the gun: pick a target, swing the turret onto it, fire
    if (!t.target && (t.fireT -= dt) <= 0) {
      t.target = tankTarget(t); t.aimT = CH2.tankAimTime;
      if (t.target.z > -1 && Math.abs(t.target.x - player.pos.x) < 4 && Math.abs(t.target.y - pfy - 1.4) < 1) { // aimed at your window
        if (!foot.said.turret) { foot.said.turret = 1; callout("That tank's turret is swinging onto your window! MOVE!", true, 'Sgt. Orlov'); } else msg('The turret is turning onto your window!', 2);
      }
      noiseAt(1.5, 'bandpass', 220, 0.3, t.pos); // the turret motor whining
    }
    if (t.target) {
      const want = Math.atan2(t.target.x - t.pos.x, t.target.z - t.pos.z) - t.yaw;
      let dy = Math.atan2(Math.sin(want - t.tyaw), Math.cos(want - t.tyaw)); t.tyaw += clamp(dy, -dt * 0.9, dt * 0.9);
      t.turret.rotation.y = t.tyaw;
      if ((t.aimT -= dt) <= 0) tankShoot(t);
    }
  }
}
function tankShoot(t) {
  const a = t.yaw + t.tyaw, mz = T1.set(t.pos.x + Math.sin(a) * 4.2, 2.45, t.pos.z + Math.cos(a) * 4.2);
  for (let i = 0; i < 4; i++) puff(glowPool, mz, { life: 0.2, s0: 3, s1: 1, color: '#ffd27a' });
  puff(smokePool, mz, { life: 2.5, s0: 2, s1: 6, color: '#6a6660', op: 0.6, vy: 0.5 }); lightFlash(mz, 3);
  noiseAt(1.6, 'lowpass', 180, 1.2, t.pos);
  const p = t.target; t.target = null; t.fireT = CH2.tankFireEvery * rand(0.8, 1.2);
  setTimeout(() => { // the shell arrives a moment later
    if (phase !== 'foot' && phase !== 'footDead') return;
    explosion(p.clone(), 6); shake = Math.max(shake, 0.8);
    for (let i = 0; i < 6; i++) puff(smokePool, T1.copy(p).add(T2.set(rand(-2, 2), rand(-1, 1), rand(0, 2))), { life: rand(3, 5), s0: 2, s1: 7, color: '#6a625a', op: 0.8, vy: 0.4 });
    const d = camera.position.distanceTo(p);
    if (d < CH2.tankBlast) hitPlayerFoot(CH2.tankDamage * (1 - d / CH2.tankBlast), p);
    if (d < 14) muffle(clamp(1 - d / 14, 0.2, 1));
    for (const s of soldiers) if (!s.de && s.alive && !s.name && Math.hypot(s.pos.x - p.x, s.pos.z - p.z) < 3 && Math.abs(baseY(s) + 1 - p.y) < 2) killSoldier(s, false);
  }, 250);
}
function ptrdHit(o, dir, maxT) { // an anti-tank rifle round: does it hit a tank, and where?
  for (const t of tanks) {
    if (t.dead || t.delay > 0) continue;
    for (let k = 1; k < maxT; k += 0.4) {
      const px = o.x + dir.x * k - t.pos.x, py = o.y + dir.y * k, pz = o.z + dir.z * k - t.pos.z;
      const c = Math.cos(-t.yaw), s = Math.sin(-t.yaw), lx = px * c + pz * s, lz = -px * s + pz * c; // (into the tank's own frame)
      if (Math.abs(lx) < 1.7 && Math.abs(lz) < 3 && py < 2.5 && py > 0.2) {
        const hp = V(o.x + dir.x * k, py, o.z + dir.z * k); // (a new vector: "dir" may be one of the shared temporaries)
        for (let i = 0; i < 6; i++) puff(glowPool, hp, { life: 0.25, s0: 0.6, s1: 0.1, color: '#ffe0a0', vx: rand(-4, 4), vy: rand(1, 5), vz: rand(-4, 4) });
        const fx = Math.sin(t.yaw), fz = Math.cos(t.yaw), dl = Math.hypot(dir.x, dir.z) || 1;
        if ((dir.x * fx + dir.z * fz) / dl < -0.7 && dir.y > -0.45) { noise(0.15, 'highpass', 3000, 0.5); msg('Bounced off the front armour! Hit the side or back', 1.8); return true; }
        noise(0.3, 'lowpass', 400, 0.8); t.hp--;
        if (t.hp > 0) { msg('Hit! One more!', 1.5); puff(smokePool, hp, { life: 3, s0: 1, s1: 3, color: '#2a2826', op: 0.7, vy: 1 }); }
        else {
          t.dead = true; explosion(V(t.pos.x, 2, t.pos.z), 9); shake = Math.max(shake, 1); foot.score += CH2.scoring.tank; foot.tanks++;
          t.hull.material = burntMat; t.turret.material = burntMat; t.turret.rotation.z = 0.25;
          addGroundFire(t.pos.x, 2.2, t.pos.z, 1.6, null); msg('Tank destroyed!', 2.5); callout(pick(['It\'s burning! Good shot!', 'Got him! That one\'s finished!']), true, 'Pvt. Belov');
        }
        return true;
      }
    }
  }
  return false;
}

/* ---------- German attacks across the square ---------- */
function startWave2(n, count) {
  germanShout(pick(['Vorwärts! Das Haus muss fallen!', 'Los, los! Angriff!', 'Hurra!']));
  for (let k = 0; k < count; k++) {
    let z0 = rand(10, 78); if (Math.abs(z0 - MG2.z) < 6) z0 += 12;
    const lane = clamp(z0 + rand(-15, 15), 8, 75);
    const wps = [V(-64 + rand(-5, 5), 0, lane), V(-50 + rand(-6, 6), 0, clamp(lane - 10, 8, 70)), V(-34 + rand(-6, 6), 0, clamp(lane - 18, 8, 60)), V(rand(-24, 14), 0, rand(8, 30))];
    const s = deS('advance', -104 + rand(-3, 3), z0, { wps }); s.wave = n; s.alerted = true; s.homeYaw = -Math.PI / 2;
    s.waitT = k * 0.6;
  }
}
const waveLeft2 = n => soldiers.filter(s => s.de && s.alive && s.wave === n && s.role !== 'flee').length;
function waveFlee2(n) { for (const s of soldiers) if (s.de && s.alive && (n === 'all' || s.wave === n)) { s.role = 'flee'; s.crouch = false; } }

/* ---------- Starting Part 2 (or a checkpoint in it) ---------- */
function startHouse(cp) {
  timers.length = 0; clearTanks(); boat.on = false; foot.part = 'house'; foot.tanks = foot.tanks || 0;
  pfloor = 0; pfy = 0; foot.stage = cp; foot.waveN = 0;
  scene.fog.density = 0.0032; applyDawn(cp === 'tanks' ? 0.35 : 0); foot.ammoCool = 0;
  fireLights.forEach(l => l.distance = 60);
  addGroundFire(-14, 1.6, 42, 2, fireLights[0]);   // the burning lorry in the square
  addGroundFire(38, 2, 30, 2.4, fireLights[1]);   // a building burning on the east side
  addGroundFire(-60, 0.4, 70, 1.4, null);
  ptrdItem.visible = !foot.hasPtrd;
  if (cp === 'square') {
    clockAdd = 300; foot.tanks = 0; // (the clock reads about 2:30 AM) foot.hasPtrd = false; ptrdItem.visible = true;
    player.pos.set(0, 0, 74); spawnSquad(0, 74);
    // the Germans holding the house: some at the front windows, some deeper inside
    for (const [x, z, f] of [[-12.5, -1.6, 0], [5.5, -1.6, 0], [-11, -11, 0], [-5.5, -1.6, 1], [12.5, -1.6, 1], [-12.5, -1.6, 2], [5.5, -1.6, 2], [-5.5, -1.6, 3], [11, -11, 3]]) {
      const s = deS('defend', x, z); s.elev = f * FLOOR_H; s.crouch = false; s.noFall = true;
    }
    msg('The square · Night of 27 September 1942', 3.5);
    setHint(usingMouse ? 'Cross the square from cover to cover · inside, E at the stairs to go up or down' : 'Cross the square from cover to cover · inside, USE at the stairs to go up or down', 12);
  } else {
    clockAdd = cp === 'hold' ? 320 : 470;
    player.pos.set(cp === 'hold' ? 0 : 10, 0, cp === 'hold' ? -3 : -9); pfloor = pfy = cp === 'hold' ? 1 : 2;
    if (cp === 'tanks') { foot.hasPtrd = true; ptrdItem.visible = false; selectWeapon('ptrd', true); }
    manTheHouse();
    msg(cp === 'hold' ? 'The house is yours. Hold it.' : 'Dawn · The tanks are coming', 3);
    setHint('', 0);
  }
}
function manTheHouse() { // your squad and the men who came in after you take up the windows
  const posts = [[-5.5, -1.6, 1, 'Sgt. Orlov'], [12.5, -1.6, 2, 'Pvt. Belov'], [-12.5, -1.6, 3, 'Pvt. Akhmedov'], [12.5, -1.6, 1, ''], [-12.5, -1.6, 0, ''], [5.5, -1.6, 3, ''], [-12, -12.5, 2, '']];
  const old = soldiers.filter(s => !s.de);
  for (const [x, z, f, name] of posts) {
    let s = name && old.find(o => o.name === name && o.alive);
    if (!s) s = addSoldier(false, 'hold', x, z, { yaw: 0, name });
    s.role = 'hold'; s.home.set(x, 0, z); s.pos.set(x, 0, z); s.elev = f * FLOOR_H; s.found = true; s.noFall = true; s.homeYaw = 0;
    if (name === 'Pvt. Akhmedov') s.dp = true; // with the light machine gun on the top floor
  }
}
function enterHold() {
  foot.stage = 'hold'; foot.stageT = 0; foot.checkpoint = 'hold';
  foot.score += CH2.scoring.house; resupply(); saved.hold = snapshot();
  manTheHouse();
  msg('The house is ours!', 2.5);
  callout("The house is ours! They'll come back across the square. Everyone to a window! Ammo in the back rooms.", true, 'Sgt. Orlov');
}
function enterTanks() {
  foot.stage = 'tanks'; foot.stageT = 0; foot.checkpoint = 'tanks';
  resupply(); saved.tanks = snapshot();
  clockAdd = Math.max(clockAdd, 470 - Math.floor(mt * CONFIG.clockMinutesPerSecond)); // first light, about 5:20 AM
  msg('Dawn', 2);
}
function resupply() { foot.mags.ppsh.spare += CS.resupplyPPSh; foot.mags.mosin.spare += CS.resupplyMosin; foot.spare += foot.weapon === 'ppsh' ? CS.resupplyPPSh : foot.weapon === 'mosin' ? CS.resupplyMosin : 0; }

/* ---------- Things you can use: the stairs, ammo boxes, the anti-tank rifle ---------- */
function houseUse(kind) {
  if (kind === 'up' || kind === 'down') {
    pfloor += kind === 'up' ? 1 : -1; player.pos.set(0, 0, -10); foot.yaw = Math.PI; // (facing the front of the house)
    noise(0.12, 'lowpass', 300, 0.25); noise(0.12, 'lowpass', 280, 0.25, 0.25); noise(0.12, 'lowpass', 300, 0.25, 0.5); // footsteps on the stairs
    msg(['Ground floor', '1st floor', '2nd floor', '3rd floor (top)'][pfloor], 1.2);
    for (const s of soldiers) if (!s.de && s.alive && s.role === 'follow') { s.pos.set(rand(-1, 1), 0, -10.5 - rand(0, 1.5)); s.elev = pfloor * FLOOR_H; s.noFall = true; } // your squad comes with you
  } else if (kind === 'ammo') {
    foot.mags.ppsh.spare = Math.max(foot.mags.ppsh.spare, CW.ppsh.spare); foot.mags.mosin.spare = Math.max(foot.mags.mosin.spare, CW.mosin.spare);
    if (foot.hasPtrd) foot.mags.ptrd.spare = Math.max(foot.mags.ptrd.spare, CW.ptrd.spare);
    foot.spare = Math.max(foot.spare, CW[foot.weapon].spare); foot.nades = Math.max(foot.nades, 4);
    noise(0.1, 'bandpass', 1500, 0.3); msg('Ammo and grenades restocked', 1.5); foot.ammoCool = 4;
  } else if (kind === 'ptrd') {
    foot.hasPtrd = true; ptrdItem.visible = false; selectWeapon('ptrd', true);
    msg('PTRD anti-tank rifle · Q to switch weapons', 2.5);
    callout('Aim for the side or the back. The front armour is too thick!', true, 'Sgt. Orlov');
  }
}
function houseUseKind() {
  const P = player.pos, near = (v, r) => Math.hypot(P.x - v.x, P.z - v.z) < r;
  if (!foot.hasPtrd && pfloor === PTRD_FLOOR && near(PTRD_SPOT, 1.6) && (foot.stage === 'tanks')) return 'ptrd';
  if (near(UP_SPOT, 0.9) && pfloor < TOP_FLOOR) return 'up';
  if (near(DOWN_SPOT, 0.9) && pfloor > 0) return 'down';
  if (playerLevel() >= 0 && !(foot.ammoCool > 0) && AMMO_SPOTS.some(a => near(a, 1.6))) return 'ammo';
  return null;
}

/* ---------- The stages of Part 2 ---------- */
function updateHouseStage(dt) {
  const st = foot.stage, S = CH2.scoring;
  pfy += (pfloor * FLOOR_H - pfy) * Math.min(1, 7 * dt);
  foot.ammoCool -= dt;
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); }
  updateTanks(dt);
  setUse(houseUseKind());
  if (st === 'square') {
    const inside = soldiers.filter(s => s.de && s.alive && levelOf(s) >= 0);
    const per = [0, 1, 2, 3].map(f => inside.filter(s => levelOf(s) === f).length);
    setObjective(inside.length ? `Take the house: ${inside.length} left (ground ${per[0]} · 1st ${per[1]} · 2nd ${per[2]} · 3rd ${per[3]})` : 'The house is ours!');
    const lvl = playerLevel();
    mark.on = true;
    if (lvl < 0) { mark.p.set(0, 1.5, 0); mark.label = 'Door'; }
    else if (per.some((n, f) => n && f > pfloor)) { mark.p.set(UP_SPOT.x, pfy + 1.2, UP_SPOT.z); mark.label = 'Stairs up'; }
    else if (per.some((n, f) => n && f < pfloor)) { mark.p.set(DOWN_SPOT.x, pfy + 1.2, DOWN_SPOT.z); mark.label = 'Stairs down'; }
    else mark.on = false;
    say('a', 2, "That's the house. Four floors, and the Germans are in every one. Rubble to rubble, then in through the door!");
    say('b', 14, 'Watch the windows! Muzzle flashes, top floor!', 'Pvt. Akhmedov');
    if (lvl >= 0 && !foot.said.in) { foot.said.in = 1; callout('Inside! Clear it room by room, then up the stairs!', true, 'Sgt. Orlov'); }
    if (!inside.length) enterHold();
  } else if (st === 'hold') {
    const W = foot.waveN;
    if (foot.dawn < 0.3) applyDawn(Math.min(0.3, foot.dawn + dt * 0.0018)); // the sky slowly greys toward dawn
    mark.on = false;
    if (W === 0) {
      setObjective('Get to a window at the front and get ready');
      if (foot.stageT > 9) { foot.waveN = 1; foot.waveT = 0; startWave2(1, CH2.wave1); callout("Here they come! Across the square! Fire!", true, 'Sgt. Orlov'); }
    } else {
      foot.waveT += dt;
      const left = waveLeft2(W);
      setObjective(left ? `Hold the house: attack ${W} of 2 · ${left} Germans left` : 'Get ready, they\'ll be back');
      if (W === 2 && foot.waveT > 4 && !foot.said.mg) { foot.said.mg = 1; houseMG.crew = deS('crew', MG2.x - 0.8, MG2.z, { crouch: true, yaw: 1.2 }); houseMG.crew.homeYaw = 1.2; houseMG.t = 3; callout('Machine gun! Far side of the square, in the sandbags. Use your rifle!', true, 'Pvt. Belov'); }
      if (W === 2 && foot.waveT > 16 && !foot.said.wall) { // a shell is about to blow in the wall by your window
        foot.said.wall = 1;
        const p = inHouse(player.pos.x, player.pos.z) && player.pos.z > -4 ? V(player.pos.x, pfy + 1.4, 0) : V(pick(FRONT_WIN), 1 * FLOOR_H + 1.4, 0);
        whistle(); callout('Incoming! Get away from that window!', true, 'Sgt. Orlov');
        later(1.8, () => {
          explosion(p.clone(), 7); shake = Math.max(shake, 1.3); screenFlash = 0.5;
          for (let i = 0; i < 10; i++) puff(smokePool, T1.copy(p).add(T2.set(rand(-2, 2), rand(-1, 1), rand(-3, 1))), { life: rand(3, 6), s0: 2, s1: 6, color: '#7a7066', op: 0.85, vy: 0.3 });
          const d = camera.position.distanceTo(p); if (d < 3.5) hitPlayerFoot(CH2.wallBlastDamage * (1 - d / 3.5), p); if (d < 12) muffle(1 - d / 12);
        });
      }
      if ((left <= CH2.waveEndsAt && foot.waveT > 8) || (foot.waveT > CH2.waveMaxTime && left <= 4) || foot.waveT > CH2.waveMaxTime * 1.6) {
        if (!foot.said['fled' + W]) { foot.said['fled' + W] = 1; waveFlee2(W); foot.score += S.wave; callout(W === 1 ? "They're running! Reload, get more ammo. They'll be back." : "They're pulling back! We held!", true, 'Sgt. Orlov'); foot.restT = 0; }
        foot.restT += dt;
        if (W === 1 && foot.restT > 9) { foot.waveN = 2; foot.waveT = 0; startWave2(2, CH2.wave2); callout('Second attack! More of them this time!', true, 'Pvt. Belov'); }
        if (W === 2 && foot.restT > 6 && (!houseMG.crew || !mgLive(houseMG) || foot.restT > 20)) { if (houseMG.crew && houseMG.crew.alive) houseMG.crew.role = 'flee'; enterTanks(); }
      }
    }
  } else if (st === 'tanks') {
    if (foot.dawn < 0.55) applyDawn(Math.min(0.55, foot.dawn + dt * 0.05));
    if (foot.stageT > 3 && !foot.said.t) {
      foot.said.t = 1;
      makeTank([V(-118, 0, 30), V(-30, 0, 30)], 0); makeTank([V(-118, 0, 52), V(6, 0, 52)], 9);
      later(6, () => startWave2(3, CH2.wave3));
      callout(foot.hasPtrd ? 'Tanks! Two of them, coming down the street from the west!' : 'Tanks! Two of them! There\'s a PTRD anti-tank rifle on the 2nd floor, back room on the right. Get it!', true, 'Sgt. Orlov');
    }
    const live = tanks.filter(t => !t.dead).length;
    setObjective(!foot.hasPtrd ? 'Get the anti-tank rifle: 2nd floor, back room on the right' : live ? `Knock out the tanks: ${live} left. Hit them in the side!` : 'The tanks are burning!');
    mark.on = !foot.hasPtrd;
    if (!foot.hasPtrd) {
      const P = pfloor < PTRD_FLOOR ? UP_SPOT : pfloor > PTRD_FLOOR ? DOWN_SPOT : PTRD_SPOT;
      mark.p.set(P.x, pfy + 1.2, P.z); mark.label = pfloor === PTRD_FLOOR ? 'Anti-tank rifle' : pfloor < PTRD_FLOOR ? 'Stairs up' : 'Stairs down';
    }
    if (foot.stageT > 5 && tanks.length && !live) {
      foot.stage = 'won'; foot.stageT = 0; waveFlee2('all'); foot.score += S.held;
      msg('The house held!', 3); callout("Both tanks burning, and they're running! The house is ours, brothers. Let them try again!", true, 'Sgt. Orlov');
    }
  } else if (st === 'won') {
    setObjective('The house held');
    if (foot.stageT > 6) endPart(true);
  }
}
