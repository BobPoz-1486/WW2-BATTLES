/* =====================================================================
   PART 3: THE REICHSTAG (30 April 1945). Cross the Königsplatz under
   fire, blow in the bricked-up main door, take the building floor by
   floor, and that night raise the red flag on the roof.
   (The Reichstag's front faces +z, toward the square. You start at the
   far side, by the ruined Ministry of the Interior, "Himmler's House".)
   ===================================================================== */
const CH3 = CONFIG.house;
const HOUSE_CPS = ['square', 'hall', 'roof'];
const FLOOR_H = 4.2, TOP_FLOOR = 3;                 // ground, 1st and 2nd floors, and the roof (level 3)
const RX = 20, RZ = -24;                            // the part of the building you fight through: x -20..20, z -24..0
const MAIN_DOOR = { x0: -2, x1: 2 };                     // the main door (bricked up until you blow it in)
const REICH_WINS = [-16, -11, -6, 6, 11, 16];             // window centres along the front, 2 m wide
const UP_SPOT = V(-17, 0, -17.6), DOWN_SPOT = V(-14, 0, -21.2); // the stairs, in the back room on the left
const STAIR_OUT = V(-12.5, 0, -19.5);               // where you stand after going up or down
const AMMO_SPOT = V(2.5, 0, -21);                   // ammo boxes in the middle back room (on every floor)
const FLAG_SPOT = V(0, 0, -2.2);                    // stand here on the roof to raise the flag on the statue
const FLOOD_DITCH = { z0: 99, z1: 104, gaps: [[-26, -22], [1, 5], [27, 31]] }; // the flooded ditch across the square, and where you can cross it
const STEPS_TRENCH_Z = 24;                                 // the German trench in front of the steps
const HOUSE_GRID = { x0: -62, z0: -40, cs: 1, nx: 124, nz: 215, a: null }; // z -40..175
const volgaGrid = { x0: GRID.x0, z0: GRID.z0, cs: GRID.cs, nx: GRID.nx, nz: GRID.nz, a: GRID.a };
const volgaObjs = [...volgaMapObjs, ...boats.map(b => b.mesh), beachBags, stuka.mesh, ...rocketGlow, greenFlare.sp, ...mgs.map(m => m.flash)]; // everything that belongs to Part 1
const houseGroup = new THREE.Group(); houseGroup.visible = false; scene.add(houseGroup);
houseGroup.add(new THREE.AmbientLight('#6a5a50', 0.35)); // (enough to see inside the dark rooms)
let pfloor = 0, pfy = 0, reichBuilt = false, doorBricks = null;
const timers = [];
const later = (t, fn) => timers.push({ t, fn });
function clearTanks() {}                             // (no tank fight in this part: the engine still asks)
function ptrdHit() { return false; }                 // (no anti-tank rifle in Berlin)

/* ---------- Floors: which level of the building a person is on ---------- */
const inHouse = (x, z) => mapMode === 'house' && x > -RX && x < RX && z > RZ && z < 0;
const pFloorY = () => mapMode === 'house' ? pfy : 0;
const levelOf = s => inHouse(s.pos.x, s.pos.z) ? Math.round((s.elev || 0) / FLOOR_H) : -1; // -1 = outside
const playerLevel = () => inHouse(player.pos.x, player.pos.z) ? pfloor : -1;
const levelsMeet = (a, b) => a < 0 || b < 0 || a === b; // inside, floors and ceilings are in the way
const doorShut = (x, z, up) => mapMode === 'house' && up && x > MAIN_DOOR.x0 + 0.5 && x < MAIN_DOOR.x1 - 0.5 && z > -1.5 && z < 0.5; // upstairs there's a wall (or the statue) where the door is below
const winBlock = (x, y, z) => { if (gridAt(x, z) !== 4) return false; const h = ((y % FLOOR_H) + FLOOR_H) % FLOOR_H; return h < 0.9 || h > 3.0; }; // a window: open only between the sill and the top
function shotBlocked(x, y, z) { // windows, and the floors and ceilings when you're inside (the roof has no ceiling)
  if (mapMode !== 'house') return false;
  if (winBlock(x, y, z)) return true;
  return playerLevel() >= 0 && inHouse(x, z) && (y < pfy - 0.1 || (pfloor < TOP_FLOOR && y > pfy + FLOOR_H - 0.2));
}
function nadeFloor(x, y, z) { // what a grenade lands on: the floor it's above inside the building, otherwise the ground
  if (!inHouse(x, z)) return groundY(x, z);
  return clamp(Math.floor((y + 0.3) / FLOOR_H), 0, TOP_FLOOR) * FLOOR_H;
}
const sameFloor = (y1, y2) => mapMode !== 'house' || Math.abs(y1 - y2) < 3; // (for blasts inside the building)
function houseCover(s) { // inside: floors stop shots between storeys, and crouching at a window gives some cover
  if (!s || mapMode !== 'house') return 1;
  if (!levelsMeet(levelOf(s), playerLevel())) return 0;
  if (playerLevel() < 0 && levelOf(s) >= 0) return throughFront(s) ? 1 : 0; // a German inside, you outside: only through a window or the door
  return playerLevel() >= 0 && foot.crouch ? 0.35 : 1;
}
function throughFront(s) { // does the line from his head to yours pass through an opening in the front wall (and not the wall below or above it)?
  const P = player.pos, hy = baseY(s) + (s.crouch ? 1.1 : 1.45), py = foot.crouch ? 1.0 : 1.5, wz = -0.5;
  if (P.z <= wz) return true;
  const t = (wz - s.pos.z) / (P.z - s.pos.z); if (t <= 0) return true;
  const x = s.pos.x + (P.x - s.pos.x) * t, y = hy + (py - hy) * t, c = gridAt(x, wz);
  return c === 4 ? !winBlock(x, y, wz) : c === 0 ? y < 3.4 : false;
}

/* ---------- Building the Königsplatz and the Reichstag ---------- */
function buildReichstag() {
  if (reichBuilt) return; reichBuilt = true;
  HOUSE_GRID.a = new Uint8Array(HOUSE_GRID.nx * HOUSE_GRID.nz);
  Object.assign(GRID, HOUSE_GRID);
  const G = houseGroup, stone = [], inner = [], slabs = [], rub = [], ruins = [], bags = [], wood = [], dark = [], iron = [], trees = [], water = [];
  const FH = FLOOR_H, ROOF = TOP_FLOOR * FH;
  // the ground: churned-up earth, the paved square, shell holes
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), lambert('#332e28')); gr.position.set(0, 0, 60); G.add(gr);
  const sq = new THREE.Mesh(new THREE.PlaneGeometry(116, 150).rotateX(-Math.PI / 2), lambert('#3d3832')); sq.position.set(0, 0.01, 85); G.add(sq);
  for (let k = 0; k < 34; k++) { const c = new THREE.Mesh(new THREE.CircleGeometry(rand(1.2, 3), 10).rotateX(-Math.PI / 2), lambert('#1e1b18')); c.position.set(rand(-55, 55), 0.02, rand(12, 155)); G.add(c); }
  // ---- the edges of the map: the ministry behind you, the Tiergarten on the left, the Kroll Opera on the right
  cellsRect(-62, 62, 163, 175, 1); cellsRect(-62, -57, -40, 175, 1); cellsRect(57, 62, -40, 175, 1);
  const jagged = (x, z, w, d, h, list = ruins) => { const n = Math.max(2, Math.round(w / 4)); for (let k = 0; k < n; k++) { const hh = h * rand(0.55, 1); list.push(tf(new THREE.BoxGeometry(w / n + 0.05, hh, d), x - w / 2 + (k + 0.5) * w / n, hh / 2, z)); } };
  for (let x = -60; x < 60; x += 15) jagged(x + 7.5, 171, 15, 14, rand(14, 22));                      // the Ministry of the Interior ("Himmler's House"): you start at its foot
  for (let x = -54; x < 56; x += 4.5) for (let f = 0; f < 4; f++) if (Math.random() < 0.8) dark.push(tf(new THREE.BoxGeometry(1.6, 2.2, 0.1), x, 2.5 + f * 4, 163.9));
  for (let z = 10; z < 160; z += 26) jagged(-60, z + 13, 4, 26, rand(1.5, 3), rub);                    // rubble along the left edge
  for (let z = 10; z < 160; z += 26) jagged(60, z + 13, 4, 26, rand(1.5, 3), rub);
  for (let k = 0; k < 70; k++) { // the Tiergarten: shattered, burnt trees
    const x = k < 55 ? rand(-140, -60) : rand(-56, -46), z = k < 55 ? rand(-60, 170) : rand(10, 150), h = rand(4, 11);
    trees.push(tf(new THREE.CylinderGeometry(0.12, 0.3, h, 5), x, h / 2, z, rand(-0.1, 0.1), 0, rand(-0.1, 0.1)));
    if (Math.random() < 0.6) trees.push(tf(new THREE.CylinderGeometry(0.05, 0.1, h * 0.45, 4), x + 0.6, h * 0.7, z, 0, 0, rand(0.6, 1.1)));
    if (k >= 55) cellsRect(Math.floor(x), Math.floor(x) + 1, Math.floor(z), Math.floor(z) + 1, 1);
  }
  jagged(92, 70, 40, 46, 16); jagged(92, 40, 30, 14, 9); jagged(80, 100, 20, 20, 12);                // the Kroll Opera House, a burnt-out shell
  for (let k = 0; k < 30; k++) jagged(rand(-260, 260), rand(-260, -120), rand(15, 35), rand(10, 20), rand(10, 26)); // the city beyond, burning
  // ---- the flooded ditch across the square (an unfinished U-Bahn tunnel), with three ways across
  let a = -62;
  for (const [g0, g1] of [...FLOOD_DITCH.gaps, [62, 62]]) {
    if (g1 > a) { cellsRect(a, g0, FLOOD_DITCH.z0, FLOOD_DITCH.z1, 2); water.push(tf(new THREE.BoxGeometry(g0 - a, 0.05, FLOOD_DITCH.z1 - FLOOD_DITCH.z0), (a + g0) / 2, -0.7, (FLOOD_DITCH.z0 + FLOOD_DITCH.z1) / 2)); for (const z of [FLOOD_DITCH.z0, FLOOD_DITCH.z1]) dark.push(tf(new THREE.BoxGeometry(g0 - a, 0.8, 0.12), (a + g0) / 2, -0.35, z), tf(new THREE.BoxGeometry(g0 - a, 0.06, 0.9), (a + g0) / 2, 0.03, z + (z === FLOOD_DITCH.z0 ? -0.45 : 0.45))); }
    a = g1;
  }
  const [gA, gB, gC] = FLOOD_DITCH.gaps;
  for (let k = 0; k < 7; k++) wood.push(tf(new THREE.BoxGeometry(0.5, 0.12, FLOOD_DITCH.z1 - FLOOD_DITCH.z0 + 1.6), gA[0] + 0.5 + k * 0.5, 0.08, (FLOOD_DITCH.z0 + FLOOD_DITCH.z1) / 2, 0, rand(-0.05, 0.05), 0)); // planks laid across
  for (let k = 0; k < 9; k++) rub.push(tf(new THREE.DodecahedronGeometry(rand(0.6, 1.0), 0), rand(gB[0] + 0.5, gB[1] - 0.5), 0.05, rand(FLOOD_DITCH.z0, FLOOD_DITCH.z1), 0, rand(0, 3), 0, 1.3, 0.35, 1)); // filled with rubble
  for (let k = 0; k < 2; k++) iron.push(tf(new THREE.BoxGeometry(0.3, 0.3, FLOOD_DITCH.z1 - FLOOD_DITCH.z0 + 2), gC[0] + 1 + k * 2, 0.15, (FLOOD_DITCH.z0 + FLOOD_DITCH.z1) / 2)), wood.push(tf(new THREE.BoxGeometry(3.6, 0.1, 0.4), (gC[0] + gC[1]) / 2, 0.33, FLOOD_DITCH.z0 + 1 + k * 3)); // a steel girder bridge
  // ---- cover on the square: rubble heaps, a burnt half-track, a burnt T-34, sandbags
  for (const [x, z, r] of [[-8, 146, 1.4], [9, 140, 1.5], [-22, 132, 1.5], [18, 126, 1.4], [-4, 122, 1.5], [-35, 116, 1.4], [30, 114, 1.5], [12, 110, 1.3], [-14, 108, 1.4],
    [-28, 90, 1.5], [6, 88, 1.5], [26, 92, 1.4], [-10, 80, 1.5], [36, 70, 1.4], [-36, 66, 1.5], [14, 64, 1.4], [-4, 56, 1.5], [-22, 46, 1.4], [24, 44, 1.5], [6, 38, 1.4], [-38, 36, 1.4], [40, 30, 1.3]]) {
    rub.push(tf(new THREE.DodecahedronGeometry(r, 0), x, 0.2, z, 0, rand(0, 3), 0, 1.5, 0.7, 1), tf(new THREE.DodecahedronGeometry(r * 0.6, 0), x + 0.7, 0.85, z + 0.2));
    cellsRect(Math.round(x - r), Math.round(x + r), Math.round(z - r * 0.6), Math.round(z + r * 0.6), 3);
  }
  const ht = mergeColored([[tf(new THREE.BoxGeometry(2.2, 1.3, 5.6), 0, 1.1, 0), '#262320'], [tf(new THREE.BoxGeometry(2.3, 0.8, 1.8), 0, 1.4, 2.4), '#1e1c19'], ...[-1, 1].map(s => [tf(new THREE.BoxGeometry(0.4, 0.8, 3.6), s * 1.05, 0.4, -0.8), '#141312'])]);
  const hm = new THREE.Mesh(ht, tColorMat); hm.position.set(-18, 0, 64); hm.rotation.set(0, 0.5, 0.06); G.add(hm); cellsRect(-21, -15, 61, 67, 1);
  const tk = new THREE.Mesh(t34Geo, burntT34); tk.position.set(24, 0, 80); tk.rotation.y = -0.4; G.add(tk);
  const tt = new THREE.Mesh(t34TurretGeo, burntT34); tt.position.set(24, 2.0, 80); tt.rotation.set(0.15, 1.1, 0.2); G.add(tt); cellsRect(21, 27, 77, 83, 1);
  // the German trench in front of the steps: sandbags, with gaps
  for (const [x0, x1] of [[-46, -30], [-27, -1], [3, 27], [30, 46]]) {
    for (let x = x0 + 0.45; x < x1; x += 0.9) for (const y of [0.22, 0.64]) bags.push(tf(new THREE.BoxGeometry(0.85, 0.42, 0.55), x, y, STEPS_TRENCH_Z + 0.5, 0, rand(-0.06, 0.06), 0));
    cellsRect(x0, x1, STEPS_TRENCH_Z, STEPS_TRENCH_Z + 1, 3);
  }
  dark.push(tf(new THREE.BoxGeometry(92, 0.05, 2), 0, 0.02, STEPS_TRENCH_Z - 1));
  // ---- the Reichstag. The wings, the corner towers and the back are solid; you fight through the middle
  cellsRect(-50, 50, -40, 0, 1); cellsRect(-50, -38, 0, 3, 1); cellsRect(38, 50, 0, 3, 1);
  for (const s of [-1, 1]) {
    stone.push(tf(new THREE.BoxGeometry(28, ROOF + 0.8, 40), s * 34, (ROOF + 0.8) / 2, -20));                 // the wings
    stone.push(tf(new THREE.BoxGeometry(28.6, 0.6, 0.8), s * 34, ROOF + 0.9, 0.1));                         // their cornices
    for (let x = 22; x < 39; x += 3.4) for (let f = 0; f < 3; f++) dark.push(tf(new THREE.BoxGeometry(1.4, 2.1, 0.1), s * x, f * FH + 1.95, 0.03));
    stone.push(tf(new THREE.BoxGeometry(10, ROOF + 7, 10), s * 44, (ROOF + 7) / 2, -2));                    // the corner towers
    stone.push(tf(new THREE.BoxGeometry(11, 0.8, 11), s * 44, ROOF + 7.2, -2));
    for (const dx of [-4, 4]) stone.push(tf(new THREE.BoxGeometry(1.6, 3, 1.6), s * 44 + dx, ROOF + 9, 2.2));
    for (let f = 0; f < 4; f++) dark.push(tf(new THREE.BoxGeometry(1.6, 2.6, 0.1), s * 44, f * FH + 2, 3.05));
  }
  stone.push(tf(new THREE.BoxGeometry(40, ROOF + 0.8, 16), 0, (ROOF + 0.8) / 2, -32));                       // the back of the middle part
  // the dome: only its steel skeleton is left, the glass long gone
  iron.push(tf(new THREE.CylinderGeometry(8.5, 8.5, 3, 24, 1, true), 0, ROOF + 2.3, -32));
  for (let k = 0; k < 12; k++) iron.push(tf(new THREE.TorusGeometry(8, 0.14, 4, 18, Math.PI), 0, ROOF + 3.8, -32, 0, k / 12 * Math.PI, 0));
  for (const an of [0.35, 0.75, 1.15]) iron.push(tf(new THREE.TorusGeometry(8 * Math.cos(an), 0.12, 4, 24), 0, ROOF + 3.8 + 8 * Math.sin(an), -32, Math.PI / 2, 0, 0));
  iron.push(tf(new THREE.CylinderGeometry(1, 1.4, 2.4, 8), 0, ROOF + 12.9, -32));
  // the middle part, floor by floor: the walls you fight through
  const wallX = (z, x0, x1, opens, y0, h, th, list) => { // a wall along x with openings [from, to, sill, top]
    let p = x0;
    for (const [o0, o1, sill, top] of [...opens, [x1, x1, 0, 0]]) {
      if (o0 > p) list.push(tf(new THREE.BoxGeometry(o0 - p, h, th), (p + o0) / 2, y0 + h / 2, z));
      if (o1 > o0) { if (sill > 0) list.push(tf(new THREE.BoxGeometry(o1 - o0, sill, th), (o0 + o1) / 2, y0 + sill / 2, z)); if (top < h) list.push(tf(new THREE.BoxGeometry(o1 - o0, h - top, th), (o0 + o1) / 2, y0 + (top + h) / 2, z)); }
      p = o1;
    }
  };
  const wallZ = (x, z0, z1, gaps, y0, h, th, list) => { let p = z0; for (const [g0, g1] of [...gaps, [z1, z1]]) { if (g0 > p) list.push(tf(new THREE.BoxGeometry(th, h, g0 - p), x, y0 + h / 2, (p + g0) / 2)); p = g1; } };
  const GAPS_A = [[-14, -12], [-2, 2], [12, 14]], GAPS_B = [[-9, -7], [-1, 1], [7, 9]]; // doorways from the front rooms and back rooms into the hall
  const HEAPS = [[-12, -11.5, 1.2], [1, -12.5, 1.3], [12, -10.5, 1.2]];             // heaps of fallen ceiling in the hall (on every floor)
  for (let f = 0; f <= TOP_FLOOR; f++) {
    const y0 = f * FH, roof = f === TOP_FLOOR, h = roof ? 1.1 : FH, ih = roof ? 1 : FH - 0.3;
    const front = REICH_WINS.map(x => [x - 1, x + 1, 0.9, 3.0]);
    if (!roof) front.splice(3, 0, f === 0 ? [MAIN_DOOR.x0, MAIN_DOOR.x1, 0, 3.4] : [MAIN_DOOR.x0, MAIN_DOOR.x1, 0.9, 3.0]); // the door below, a window above
    wallX(-0.5, -RX, RX, roof ? [] : front, y0, h, 1, stone);                           // the front
    wallX(RZ + 0.5, -RX, RX, [], y0, h, 1, stone);                                       // the back
    wallZ(-RX + 0.5, RZ, 0, [], y0, h, 1, stone); wallZ(RX - 0.5, RZ, 0, [], y0, h, 1, stone);
    const stub = () => roof ? rand(0.75, 1.05) : ih;                                     // (on the roof the inner walls are broken stumps, low enough to shoot over)
    for (const [list, z, gaps] of [[inner, -6.5, GAPS_A], [inner, -16.5, GAPS_B]]) { let p = -RX + 1; for (const [g0, g1] of [...gaps, [RX - 1, RX - 1]]) { for (let x = p; x < g0; x += 3) { const w = Math.min(3, g0 - x), hh = stub(); list.push(tf(new THREE.BoxGeometry(w, hh, 0.7), x + w / 2, y0 + hh / 2, z)); } p = g1; } }
    for (const x of [-8.5, 8.5]) for (const [z0, z1] of [[-6, -4], [-2, -1]]) { const hh = stub(); inner.push(tf(new THREE.BoxGeometry(0.7, hh, z1 - z0), x, y0 + hh / 2, (z0 + z1) / 2)); }
    for (const x of [-4.5, 4.5]) { const hh = stub(); inner.push(tf(new THREE.BoxGeometry(0.7, hh, 6), x, y0 + hh / 2, -20)); }
    if (f > 0) for (const [x0, x1, z0, z1] of roof ? [[-RX, RX, RZ, 0]] : [[-RX, RX, -18, 0], [-15.4, RX, RZ, -18], [-RX, -18.8, RZ, -18]]) slabs.push(tf(new THREE.BoxGeometry(x1 - x0, 0.35, z1 - z0), (x0 + x1) / 2, y0 - 0.17, (z0 + z1) / 2)); // floors, open over the stairs
    if (!roof) {
      for (let i = 0; i < 10; i++) wood.push(tf(new THREE.BoxGeometry(3, 0.3, 0.6), -17.1, y0 + 0.2 + i * 0.42, -18.3 - i * 0.46)); // the stairs up
      wood.push(tf(new THREE.BoxGeometry(0.9, 0.55, 0.6), AMMO_SPOT.x, y0 + 0.28, AMMO_SPOT.z), tf(new THREE.BoxGeometry(0.9, 0.55, 0.6), AMMO_SPOT.x + 0.2, y0 + 0.83, AMMO_SPOT.z, 0, 0.3, 0)); // ammo boxes
      for (let k = 0; k < 7; k++) wood.push(tf(new THREE.BoxGeometry(rand(0.6, 1.6), rand(0.15, 0.5), rand(0.4, 0.9)), rand(-18, 18), y0 + 0.15, rand(-15.5, -7.5), 0, rand(0, 3), rand(-0.3, 0.3))); // smashed benches and desks
      dark.push(tf(new THREE.BoxGeometry(38, 0.02, 22), 0, y0 + 0.02, -12)); // soot on the floor
    }
    for (const [x, z, r] of HEAPS) rub.push(tf(new THREE.DodecahedronGeometry(r, 0), x, y0 + 0.2, z, 0, rand(0, 3), 0, 1.6, 0.6, 1), tf(new THREE.DodecahedronGeometry(r * 0.6, 0), x + 0.5, y0 + 0.7, z + 0.2));
  }
  slabs.push(tf(new THREE.BoxGeometry(2.2, 0.05, 2.2), -13, ROOF + 0.02, -21.5)); // the hatch you climb out of
  // the walking map for the middle part (one plan for every floor). 4 = window: see and shoot through, can't walk through
  cellsRect(-RX, RX, RZ, 0, 0);
  cellsRect(-RX, RX, -1, 0, 1); for (const x of REICH_WINS) cellsRect(x - 1, x + 1, -1, 0, 4);       // the front (the door stays shut until you blow it)
  cellsRect(-RX, RX, RZ, RZ + 1, 1); cellsRect(-RX, -RX + 1, RZ, 0, 1); cellsRect(RX - 1, RX, RZ, 0, 1);
  innerCells(1);
  for (const [x, z, r] of HEAPS) cellsRect(Math.round(x - r), Math.round(x + r), Math.round(z - 0.7), Math.round(z + 0.7), 3);
  // the bricks across the main door
  doorBricks = new THREE.Mesh(new THREE.BoxGeometry(MAIN_DOOR.x1 - MAIN_DOOR.x0, 3.4, 0.9), lambert('#6a4a3a')); doorBricks.position.set(0, 1.7, -0.5); G.add(doorBricks);
  // the portico: six columns, the pediment, and the words DEM DEUTSCHEN VOLKE ("to the German people")
  for (const x of [-10, -6, -2, 2, 6, 10]) { stone.push(tf(new THREE.CylinderGeometry(0.65, 0.75, ROOF, 10), x, ROOF / 2, 6)); stone.push(tf(new THREE.BoxGeometry(1.8, 0.5, 1.8), x, 0.25, 6)); cellsRect(x - 1, x + 1, 5, 7, 1); }
  stone.push(tf(new THREE.BoxGeometry(25, 1.6, 8), 0, ROOF + 0.8, 3.4));
  const ped = new THREE.Shape(); ped.moveTo(-12.5, 0); ped.lineTo(12.5, 0); ped.lineTo(0, 3.6); ped.lineTo(-12.5, 0);
  stone.push(tf(new THREE.ExtrudeGeometry(ped, { depth: 1, bevelEnabled: false }), 0, ROOF + 1.6, 6.4));
  for (let k = 0; k < 3; k++) stone.push(tf(new THREE.BoxGeometry(26 - k * 1.2, 0.2, 2.4 - k * 0.6), 0, 0.1 + k * 0.2, 8.4 - k * 0.3)); // steps
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#6a6256'; g.fillRect(0, 0, 1024, 64); g.fillStyle = '#2a2622'; g.font = 'bold 44px Georgia, serif'; g.textAlign = 'center'; g.fillText('DEM  DEUTSCHEN  VOLKE', 512, 48);
    const tx = new THREE.CanvasTexture(c), pl = new THREE.Mesh(new THREE.PlaneGeometry(18, 1.12), new THREE.MeshLambertMaterial({ map: tx })); pl.position.set(0, ROOF + 0.8, 7.42); G.add(pl); }
  // the statue on the roof, above the door: where the flag goes
  const st = mergeColored([[tf(new THREE.BoxGeometry(3, 1.2, 1.4), 0, 0.6, 0), '#5a544a'], [tf(new THREE.BoxGeometry(2.2, 1, 0.9), 0, 2.1, 0), '#2e3a30'], ...[[-0.8, 0.3], [0.8, 0.3], [-0.8, -0.3], [0.8, -0.3]].map(([x, z]) => [tf(new THREE.BoxGeometry(0.22, 1.1, 0.22), x, 1.3, z), '#2e3a30']),
    [tf(new THREE.BoxGeometry(0.4, 0.9, 0.6), 1.2, 2.6, 0, 0, 0, -0.6), '#2e3a30'], [tf(new THREE.CylinderGeometry(0.25, 0.32, 1.4, 8), -0.2, 3.2, 0), '#2e3a30'], [tf(new THREE.SphereGeometry(0.24, 8, 6), -0.2, 4.05, 0), '#2e3a30'], [tf(new THREE.BoxGeometry(0.14, 1.2, 0.14), -0.55, 4.1, 0, 0, 0, 0.35), '#2e3a30']]);
  const stm = new THREE.Mesh(st, tColorMat); stm.position.set(0, ROOF + 1.1, -0.5); G.add(stm);
  flag.g.position.set(-0.85, ROOF + 1.1 + 4.4, -0.5); G.add(flag.g);
  // fires: in the building, and the city burning all round
  for (let k = 0; k < 12; k++) { const sp = glowSprite('#ff7a2a', rand(10, 18)); sp.material.opacity = 0.55; sp.position.set(rand(-250, 250), rand(4, 14), rand(-230, -110)); G.add(sp); }
  const M = (list, c) => list.length && G.add(new THREE.Mesh(mergeGeos(list), lambert(c)));
  M(stone, '#7a7266'); M(inner, '#5e574e'); M(slabs, '#4a443e'); M(rub, '#4d453c'); M(ruins, '#4a453f'); M(bags, '#6a5e48'); M(wood, '#3e3024'); M(dark, '#141210'); M(iron, '#262726'); M(trees, '#1c1814');
  M(water, '#4e5c5e');
}
function innerCells(v) { // the inner walls on the walking map: 1 = walls (the floors), 3 = low stumps you can shoot over (the roof)
  const GAPS_A = [[-14, -12], [-2, 2], [12, 14]], GAPS_B = [[-9, -7], [-1, 1], [7, 9]];
  cellsRect(-RX + 1, RX - 1, -7, -6, v); for (const [g0, g1] of GAPS_A) cellsRect(g0, g1, -7, -6, 0);
  cellsRect(-RX + 1, RX - 1, -17, -16, v); for (const [g0, g1] of GAPS_B) cellsRect(g0, g1, -17, -16, 0);
  for (const x of [-9, 8]) { cellsRect(x, x + 1, -6, -4, v); cellsRect(x, x + 1, -2, -1, v); }
  for (const x of [-5, 4]) cellsRect(x, x + 1, RZ + 1, -17, v);
}
const flag = (() => { // the red flag: a pole and a cloth that waves
  const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.4, 6), lambert('#5a4a34'));
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.1, 8, 1), new THREE.MeshLambertMaterial({ color: '#b3171b', side: THREE.DoubleSide }));
  cloth.position.set(0.86, 1.1, 0); g.add(pole, cloth); g.visible = false;
  return { g, cloth, base: cloth.geometry.attributes.position.array.slice(), up: 0 };
})();
function updateFlag(dt) {
  if (!flag.g.visible) return;
  flag.up = Math.min(1, flag.up + dt / 2.5); flag.g.position.y = TOP_FLOOR * FLOOR_H + 1.1 + 4.4 - (1 - flag.up) * 3; // (pushed up from the statue's hand)
  const p = flag.cloth.geometry.attributes.position, b = flag.base;
  for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.array[i * 3 + 2] = Math.sin(mt * 5 + x * 3) * 0.12 * (x + 0.85); }
  p.needsUpdate = true;
}
function setMap(m) { // 'city' (Part 1), 'push' (Part 2, the streets and the bridge) or 'house' (Part 3, the Reichstag)
  if (m === mapMode) return;
  if (m === 'house') buildReichstag();
  if (m === 'push') buildPush();
  mapMode = m;
  for (const o of volgaObjs) o.visible = m === 'city';
  houseGroup.visible = m === 'house'; pushGroup.visible = m === 'push';
  Object.assign(GRID, m === 'city' ? volgaGrid : m === 'house' ? HOUSE_GRID : PUSH_GRID);
  for (const mg of mgs) { mg.flash.material.opacity = 0; mg.burst = 0; mg.crew = null; }
  for (const r of reichMGs) r.flash.visible = m === 'house'; for (const p of pushMGs) p.flash.visible = m === 'push';
}
// the machine guns: one in a 1st-floor window left of the door, one in the trench in front of the steps
const winMG = makeMG(-11, -1.2, 0, false); winMG.flash.position.set(-11, FLOOR_H + 1.5, -0.1); winMG.pos.copy(winMG.flash.position); mgs.push(winMG);
const trenchMG = makeMG(16, STEPS_TRENCH_Z - 1.4, 0, false); trenchMG.flash.position.y = 0.95; trenchMG.pos.copy(trenchMG.flash.position); mgs.push(trenchMG);
const reichMGs = [winMG, trenchMG]; for (const r of reichMGs) r.flash.visible = false;

/* ---------- The Germans ---------- */
function atLevel(s, f) { s.elev = f * FLOOR_H; s.noFall = true; return s; }
function spawnSquare() { // out on the square, and in the trench
  for (const [x, z] of [[-10, 77.5], [14, 62], [-22, 44], [6, 36]]) deS('defend', x, z, { crouch: true, yaw: Math.PI }); // (each just behind a rubble heap)
  for (const x of [-38, -20, -8, 8, 36]) { const s = deS('defend', x, STEPS_TRENCH_Z - 1.2, { crouch: true, yaw: Math.PI }); s.homeYaw = Math.PI; }
  trenchMG.crew = deS('crew', 16, STEPS_TRENCH_Z - 1.6, { crouch: true, yaw: Math.PI }); trenchMG.crew.homeYaw = Math.PI; trenchMG.t = 4;
}
function spawnWindows(withMG) { // at the front windows, every floor
  for (const [x, f] of [[-16, 0], [6, 0], [16, 1], [6, 1], [-16, 2], [11, 2]]) { const s = atLevel(deS('defend', x, -1.7, { yaw: Math.PI }), f); s.crouch = false; s.homeYaw = Math.PI; }
  if (withMG) { winMG.crew = atLevel(deS('crew', -11, -1.8, { yaw: Math.PI }), 1); winMG.crew.homeYaw = Math.PI; winMG.t = 3; }
  else atLevel(deS('defend', -11, -1.8, { yaw: Math.PI }), 1).homeYaw = Math.PI;
}
function spawnInside() { // deeper in: the hall, the back rooms, on every floor
  for (const [x, z, f] of [[-12, -13.5, 0], [5, -10, 0], [14, -14, 0], [0, -21, 0], [-15, -4, 1], [10, -12, 1], [-6, -10, 1], [14, -20, 1], [-13, -4, 2], [14, -4, 2], [0, -10.5, 2], [-14, -13.5, 2], [8, -21, 2]]) {
    const s = atLevel(deS('defend', x, z, { yaw: Math.PI }), f); s.crouch = Math.random() < 0.4;
  }
}
function spawnRoof() { // on the roof, behind the broken walls
  for (const [x, z, c] of [[-15, -4, 1], [14, -3, 0], [-3, -10, 1], [9, -13.5, 1], [1, -20, 0], [15, -20, 1]]) { const s = atLevel(deS('defend', x, z, { yaw: Math.PI, crouch: !!c }), TOP_FLOOR); s.alerted = true; }
}
const insideLeft = () => { const n = [0, 0, 0, 0]; for (const s of soldiers) if (s.de && s.alive && s.role !== 'flee') { const l = levelOf(s); if (l >= 0) n[l]++; } return n; };
function cellarAttack() { // Germans from the cellars come up the stairs behind you
  if (foot.stage !== 'hall') return;
  const f = pfloor; germanShout('Aus dem Keller! Gegenangriff!');
  later(0.8, () => callout('Behind us! They came up from the cellars!', true, 'Cpl. Belov'));
  for (let k = 0; k < CH3.cellarAttack; k++) { const s = atLevel(deS('advance', -17 + k * 0.8, -19 - k * 0.6, { wps: [V(-12, 0, -19), V(player.pos.x, 0, player.pos.z)] }), f); s.alerted = true; s.waitT = k * 0.7; }
}
function gunShot() { // one of our guns firing over open sights at a window (they keep German heads down)
  const at = soldiers.filter(s => s.de && s.alive && levelOf(s) >= 0 && s.pos.z > -3 && s !== winMG.crew);
  const s = at.length && Math.random() < 0.7 ? pick(at) : null, x = s ? s.pos.x : pick(REICH_WINS), f = s ? levelOf(s) : Math.floor(rand(0, 3));
  noiseAt(1.2, 'lowpass', 160, 0.5, V(x * 0.3, 0, 175)); lightFlash(V(rand(-30, 30), 4, 168), 1.5);
  setTimeout(() => {
    if (phase !== 'foot' || mapMode !== 'house') return;
    const p = V(x, f * FLOOR_H + 1.8, 0.3); explosion(p, 6); sndBoom(0.6, true);
    for (let i = 0; i < 6; i++) puff(smokePool, T1.copy(p).add(T2.set(rand(-2, 2), rand(-1, 2), rand(0, 2))), { life: rand(3, 5), s0: 2, s1: 6, color: '#7a7066', op: 0.8, vy: 0.4 });
    for (const g of soldiers) if (g.de && g.alive && levelOf(g) === f && Math.abs(g.pos.x - x) < 2.2 && g.pos.z > -3 && g !== winMG.crew && Math.random() < 0.6) killSoldier(g, false);
  }, 400);
}

/* ---------- Starting Part 3 (or a checkpoint in it) ---------- */
function doorOpen(open) { cellsRect(MAIN_DOOR.x0, MAIN_DOOR.x1, -1, 0, open ? 0 : 1); if (doorBricks) doorBricks.visible = !open; }
function startHouse(cp) {
  boat.on = false; foot.part = 'house'; foot.stage = cp; foot.useBusy = false; foot.doorSet = cp !== 'square'; foot.gunT = 4; foot.cellar = false;
  timers.length = 0; pfloor = pfy = cp === 'roof' ? TOP_FLOOR : 0;
  doorOpen(cp !== 'square'); innerCells(1); flag.g.visible = false; flag.up = 0;
  for (const m of reichMGs) m.crew = null;
  setStreetLight(cp === 'roof');
  addGroundFire(26, 2.2, 80, 1.4, fireLights[0]);   // the burnt-out T-34
  addGroundFire(-14, 0.5, -12, 1.3, fireLights[1]); // a fire in the hall
  addGroundFire(15, 0.4, -20, 1, null);
  clockAdd = { square: 10 * 60, hall: 11 * 60 + 30, roof: 19 * 60 + 10 }[cp]; // (added to the 3 AM start) 1 PM on 30 April; 2:30 PM; 10:10 PM
  if (cp === 'square') {
    player.pos.set(0, 0, 156); foot.yaw = 0; spawnSquad(0, 155);
    spawnWave(152); spawnSquare(); spawnWindows(true);
    msg('The Königsplatz, Berlin · 30 April 1945', 3.5);
    setHint('Run from cover to cover · crouch behind rubble · cross the ditch where the planks are', 10);
  } else if (cp === 'hall') {
    player.pos.set(0, 0, 4); foot.yaw = 0; spawnSquad(0, 4);
    spawnWindows(false); spawnInside();
    msg('Inside the Reichstag', 3); setHint(usingMouse ? 'E at the stairs to go up or down' : 'USE at the stairs to go up or down', 8);
  } else { setupRoof(); msg('The roof · that night', 3); setHint('', 0); }
}
function setupRoof() {
  innerCells(3);                                                                  // (up here the walls are only stumps)
  addGroundFire(9, TOP_FLOOR * FLOOR_H + 0.3, -9.5, 1.3, fireLights[0]); addGroundFire(-7, TOP_FLOOR * FLOOR_H + 0.3, -13, 1.1, fireLights[1]); // burning beams on the roof
  pfloor = pfy = TOP_FLOOR; player.pos.copy(STAIR_OUT); foot.yaw = Math.PI;
  for (const s of soldiers) if (!s.de && s.alive && s.role === 'follow') { s.pos.set(-13 + rand(-1, 1), 0, -21.5 + rand(-0.5, 0.5)); atLevel(s, TOP_FLOOR); }
  if (!soldiers.some(s => !s.de && s.alive)) { spawnSquad(-14, -23); for (const s of soldiers) if (!s.de) atLevel(s, TOP_FLOOR); }
  spawnRoof();
}
function houseCheckpoint(cp, text) {
  foot.stage = cp; foot.stageT = 0; foot.checkpoint = cp; resupply(); saved[cp] = snapshot();
  msg(text, 2.5); setTimeout(() => { if (phase === 'foot') msg('Belov hands you more ammo', 1.5); }, 2600);
}
function resupply() { foot.mags.ppsh.spare += CS.resupplyPPSh; foot.mags.mosin.spare += CS.resupplyMosin; foot.spare += foot.weapon === 'ppsh' ? CS.resupplyPPSh : foot.weapon === 'mosin' ? CS.resupplyMosin : 0; }

/* ---------- Things you can use: the door charge, the stairs, ammo, the flag ---------- */
function houseUseKind() {
  if (foot.useBusy) return null;
  const P = player.pos, st = foot.stage, near = (v, r) => Math.hypot(P.x - v.x, P.z - v.z) < r;
  if (st === 'door' && !foot.doorSet && Math.abs(P.x) < 2.8 && P.z > 0 && P.z < 3.4) return 'door';
  if (playerLevel() < 0) return null;
  if (near(UP_SPOT, 1) && pfloor < 2) return 'up';
  if (near(UP_SPOT, 1) && pfloor === 2 && st === 'up') return 'roof';
  if (near(DOWN_SPOT, 1) && pfloor > 0 && pfloor < TOP_FLOOR) return 'down';
  if (st === 'flag' && pfloor === TOP_FLOOR && near(FLAG_SPOT, 2.2)) return 'flag';
  if (pfloor < TOP_FLOOR && !(foot.ammoCool > 0) && near(AMMO_SPOT, 1.6)) return 'ammo';
  return null;
}
function houseUse(kind) {
  if (kind === 'up' || kind === 'down') {
    pfloor += kind === 'up' ? 1 : -1; player.pos.copy(STAIR_OUT); foot.yaw = Math.PI;
    noise(0.12, 'lowpass', 300, 0.25); noise(0.12, 'lowpass', 280, 0.25, 0.25); noise(0.12, 'lowpass', 300, 0.25, 0.5); // footsteps on the stairs
    msg(['Ground floor', '1st floor', '2nd floor'][pfloor], 1.2);
    for (const s of soldiers) if (!s.de && s.alive && s.role === 'follow') { s.pos.set(-13 + rand(-1, 1), 0, -21.5 + rand(-0.5, 0.5)); atLevel(s, pfloor); } // your squad comes with you
    if (pfloor === 1 && !foot.cellar) { foot.cellar = true; later(9, cellarAttack); }
  } else if (kind === 'roof') {
    foot.useBusy = true; foot.stage = 'night'; $('fade').style.transition = 'opacity .8s'; $('fade').style.opacity = 1;
    setTimeout(() => {
      if (phase !== 'foot' && phase !== 'paused') return;
      foot.useBusy = false; setStreetLight(true); clockAdd = 19 * 60 + 10;
      for (const s of soldiers) if (s.de && s.alive) { s.alive = false; s.gone = true; s.g.visible = false; }
      setupRoof(); $('fade').style.opacity = 0;
      houseCheckpoint('roof', 'The roof · hours later, 10:10 PM');
      callout('Out onto the roof! Keep your head down, they\'re up here too!', true, 'Lt. Orlov');
    }, 900);
  } else if (kind === 'door') {
    foot.doorSet = true; noise(0.3, 'bandpass', 1400, 0.3); msg('Charge set! Get back!', 2);
    callout('Charge on the door! Back behind the columns! Down!', true, 'Lt. Orlov');
    spawnInside(); later(CH3.doorFuse, blowDoor);
  } else if (kind === 'ammo') {
    foot.mags.ppsh.spare = Math.max(foot.mags.ppsh.spare, CW.ppsh.spare); foot.mags.mosin.spare = Math.max(foot.mags.mosin.spare, CW.mosin.spare);
    foot.spare = Math.max(foot.spare, CW[foot.weapon].spare); foot.nades = Math.max(foot.nades, 4);
    noise(0.1, 'bandpass', 1500, 0.3); msg('Ammo and grenades restocked', 1.5); foot.ammoCool = 4;
  } else if (kind === 'flag') raiseFlag();
}
function blowDoor() {
  if (foot.part !== 'house') return;
  doorOpen(true);
  const p = V(0, 1.6, -0.3); explosion(p, 8); lightFlash(p, 2.5); sndBoom(1, true);
  for (let i = 0; i < 12; i++) puff(smokePool, T1.set(rand(-3, 3), rand(0.5, 3), rand(-3, 4)), { life: rand(3, 6), s0: 1.5, s1: 5, color: '#9a9084', op: 0.75, vy: 0.3 });
  const d = Math.hypot(player.pos.x - p.x, player.pos.z - p.z); shake = Math.max(shake, clamp(1.8 - d / 10, 0.3, 1.8)); if (d < 10) muffle(clamp(1 - d / 10, 0.2, 1));
  if (d < CH3.doorBlast) hitPlayerFoot((1 - d / CH3.doorBlast) * 95, p); // too close!
  for (const s of soldiers) if (s.de && s.alive) {
    const sd = Math.hypot(s.pos.x - p.x, s.pos.z - p.z);
    if (levelOf(s) <= 0 && sd < 5) killSoldier(s, false); else if (levelOf(s) === 0 && sd < 12) { s.fireT = 2.5; s.alerted = true; } // (the others are dazed for a moment)
    else if (levelOf(s) < 0) { s.role = 'flee'; s.crouch = false; } // the Germans still outside run for it
  }
  if (trenchMG.crew && trenchMG.crew.alive) trenchMG.crew.role = 'flee';
  foot.score += CH3.scoring.door; pushWave(10);
  callout('The door\'s down! In, in! Grenade first, then the PPSh!', true, 'Lt. Orlov');
  houseCheckpoint('hall', 'Inside the Reichstag');
}
function raiseFlag() {
  foot.stage = 'raise'; foot.stageT = 0; flag.g.visible = true; flag.up = 0; foot.score += CH3.scoring.flag;
  noise(0.4, 'bandpass', 900, 0.2);
  callout('Higher! Tie it on tight! Let all of Berlin see it!', true, 'Lt. Orlov');
  later(3, () => { msg('The red flag flies over the Reichstag', 4); callout('Hurrah! Hurrah!', true, 'Cpl. Belov'); });
  for (let k = 0; k < 14; k++) later(1 + k * 0.45, () => { // flares go up all over the city
    const p = V(rand(-160, 160), 2, rand(-150, 140)), c = pick(['#ff4a3a', '#5aff6a', '#ffffff']);
    for (let i = 0; i < 3; i++) puff(glowPool, p, { life: 3.5, s0: 3, s1: 1.2, color: c, vy: rand(16, 22), vx: rand(-2, 2), grav: 4 });
  });
}

/* ---------- The stages of Part 3 ---------- */
function updateHouseStage(dt) {
  const st = foot.stage, P = player.pos, S = CH3.scoring;
  pfy += (pfloor * FLOOR_H - pfy) * Math.min(1, 7 * dt);
  foot.ammoCool -= dt;
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); }
  setUse(houseUseKind()); updateFlag(dt);
  if (st === 'square' || st === 'door') {
    if (P.z < 145 && (foot.gunT -= dt) <= 0) { foot.gunT = CH3.gunEvery * rand(0.7, 1.3); gunShot(); }
    for (const [z, to] of [[135, 120], [112, 92], [92, 70], [68, 46], [44, 30]]) if (P.z < z && !foot.said['w' + z]) { foot.said['w' + z] = 1; pushWave(to); } // the rest of the company moves up with you
    const gun = mgLive(winMG), tg = mgLive(trenchMG), trench = soldiers.filter(s => s.de && s.alive && s.role !== 'flee' && levelOf(s) < 0 && s.pos.z < STEPS_TRENCH_Z + 2).length;
    if (gun && !foot.said.mg && P.z < 135) { foot.said.mg = 1; callout('Machine gun! First floor, the window left of the door! Shoot into the window!', true, 'Cpl. Belov'); }
    if (!gun && foot.said.mg && !foot.said.mgDown) { foot.said.mgDown = 1; foot.score += S.mg; msg('Machine gun silenced', 1.5); }
    if (gun && P.z < 92 && !foot.said.mgShell) { foot.said.mgShell = 1; later(14, () => { if (mgLive(winMG)) { foot.said.mgDown = 1; gunShotAt(winMG.crew); callout('Our gun got that machine gun! Go!', true, 'Lt. Orlov'); } }); }
    if (!tg && trenchMG.crew && foot.said.tmg !== 1) { foot.said.tmg = 1; foot.score += S.mg; }
    if (st === 'square') say('a', 1.5, "There it is, the Reichstag. When I say go, run from hole to hole and don't stop in the open. GO!");
    if (st === 'square') say('b', 9, 'Our guns are firing straight into the windows! Keep moving while their heads are down!', 'Cpl. Belov');
    if (P.z < 122 && !foot.said.ditch) { foot.said.ditch = 1; callout('The ditch is full of water! Cross on the planks on the left, the rubble in the middle, or the girders on the right!', true, 'Lt. Orlov'); }
    if (P.z < 64 && trench && !foot.said.trench) { foot.said.trench = 1; callout('Trench in front of the steps! Grenades, then go in!', true, 'Lt. Orlov'); }
    if (st === 'square') {
      setObjective(P.z > 40 ? `Cross the Königsplatz to the Reichstag: ${Math.round(P.z)} m` + (gun ? ' · machine gun in the window' : '') : `Get to the main door${trench ? ` · trench in front of the steps: ${trench} left` : ''}` + (tg ? ' · machine gun' : ''));
      mark.on = true; mark.p.set(0, 1.6, 1); mark.label = 'Main door';
      if (P.z < 12) { foot.stage = 'door'; foot.stageT = 0; callout("It's bricked up! Sergeant, the charge! On the door!", true, 'Lt. Orlov'); }
    } else {
      setObjective(foot.doorSet ? 'Get back from the door!' : 'Blow in the bricked-up main door');
      mark.on = !foot.doorSet; mark.p.set(0, 1.6, 1); mark.label = 'Door';
    }
  } else if (st === 'hall' || st === 'up') {
    const n = insideLeft(), left = n[0] + n[1] + n[2];
    if (st === 'hall') {
      setObjective(left ? `Take the Reichstag floor by floor: ${left} left (ground ${n[0]} · 1st ${n[1]} · 2nd ${n[2]})` : 'The floors are ours!');
      for (let f = 0; f < 3; f++) if (!n[f] && !foot.said['fl' + f] && foot.stageT > 1) { foot.said['fl' + f] = 1; foot.score += S.floor; msg(['Ground floor clear', '1st floor clear', '2nd floor clear'][f], 2); }
      mark.on = true;
      const lvl = playerLevel();
      if (lvl < 0) { mark.p.set(0, 1.5, -1); mark.label = 'Door'; }
      else if (n.some((k, f) => k && f > pfloor && f < 3)) { mark.p.set(UP_SPOT.x, pfy + 1.2, UP_SPOT.z); mark.label = 'Stairs up'; }
      else if (n.some((k, f) => k && f < pfloor)) { mark.p.set(DOWN_SPOT.x, pfy + 1.2, DOWN_SPOT.z); mark.label = 'Stairs down'; }
      else mark.on = false;
      say('a', 2, 'Room by room! Grenade in, then the PPSh. Watch the doorways!');
      if (lvl > 0 && !foot.said.up1) { foot.said.up1 = 1; callout('Up here too! Clear every room!', true, 'Cpl. Belov'); }
      if (!left && foot.stageT > 2) {
        foot.stage = 'up'; foot.stageT = 0;
        callout('The floors are ours! Now the roof. Sergeant, you take the flag. Get it up there!', true, 'Lt. Orlov');
        later(2, () => msg('Lt. Orlov hands you the red flag', 2));
      }
    } else {
      setObjective('Take the flag up to the roof');
      mark.on = true; mark.p.set(UP_SPOT.x, pfy + 1.2, UP_SPOT.z); mark.label = pfloor === 2 ? 'Up to the roof' : 'Stairs up';
      if (playerLevel() < 0) { mark.p.set(0, 1.5, -1); mark.label = 'Door'; }
    }
  } else if (st === 'night') {
    setObjective('');
  } else if (st === 'roof' || st === 'flag') {
    const left = insideLeft()[3];
    if (st === 'roof') say('a', 3, "See the statue above the entrance? That's where the flag goes!", 'Lt. Orlov');
    if (st === 'roof') {
      setObjective(left ? `Clear the roof: ${left} Germans left` : 'The roof is ours!');
      mark.on = false;
      if (!left && foot.stageT > 1) { foot.stage = 'flag'; foot.stageT = 0; foot.score += S.roof; callout('The roof is ours! Now, Sergeant! The flag, on the statue!', true, 'Lt. Orlov'); }
    } else {
      setObjective('Raise the red flag on the statue above the entrance');
      mark.on = true; mark.p.set(0, TOP_FLOOR * FLOOR_H + 2.5, -0.5); mark.label = 'Statue';
    }
  } else if (st === 'raise') {
    setObjective('The red flag over the Reichstag'); mark.on = false;
    if (foot.stageT < 2.5) { // the camera turns up to watch the flag go up
      const fp = flag.g.position, dx = fp.x + 0.8 - P.x, dz = fp.z - P.z, dy = fp.y + 0.6 - (pfy + foot.eye), k = Math.min(1, dt * 3);
      const wantYaw = Math.atan2(-dx, -dz); foot.yaw += Math.atan2(Math.sin(wantYaw - foot.yaw), Math.cos(wantYaw - foot.yaw)) * k;
      foot.pitch += (Math.atan2(dy, Math.hypot(dx, dz)) - foot.pitch) * k;
    }
    if (foot.stageT > 4) { foot.stage = 'won'; foot.stageT = 0; }
  } else if (st === 'won') {
    setObjective('The red flag over the Reichstag'); mark.on = false;
    say('w', 1, 'Look at it, brothers. From the Volga to Berlin. We made it.', 'Lt. Orlov');
    if (foot.stageT > 6) endPart(true);
  }
}
function gunShotAt(s) { // our gun hits one particular window
  const p = V(s.pos.x, baseY(s) + 1.5, 0.3); explosion(p, 6); sndBoom(0.7, true); killSoldier(s, false);
  for (let i = 0; i < 6; i++) puff(smokePool, T1.copy(p).add(T2.set(rand(-2, 2), rand(-1, 2), rand(0, 2))), { life: rand(3, 5), s0: 2, s1: 6, color: '#7a7066', op: 0.8, vy: 0.4 });
}
