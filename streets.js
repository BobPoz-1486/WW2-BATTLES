/* =====================================================================
   PART 2: INTO THE CITY. 28 April 1945, Moabit. Clear the windows ahead
   of your T-34 before the Panzerfaust men fire, blast your way through
   the houses round a barricade, then cross the Moltke Bridge at night.
   A straight route toward -z, like Part 1.
   (This takes the place of Stalingrad's Part 3 code: the engine still
   calls it the 'push' map.)
   ===================================================================== */
const CP3 = CONFIG.push;
const PUSH_CPS = ['street', 'houses', 'bridge'];
const PUSH_GRID = { x0: -40, z0: -320, cs: 1, nx: 80, nz: 370, a: null };
const pushGroup = new THREE.Group(); pushGroup.visible = false; scene.add(pushGroup);
const ST_W = 8;                                       // the street runs x -8..8
const TANK_STOPS = [16, -24, -62, -98];               // where your tank waits for you to clear the next stretch
const BARRICADE_Z = -115;                             // tram cars and rubble across the street
const BAR_NEST = { x: 0, z: -121 };                   // the machine gun behind it (facing up the street)
const HOUSE_DOOR = -101, HOUSE_EXIT = -131;           // the doors into and out of the houses on the left (z of each)
const WALLS = [{ z: -110.5, open: false, set: false }, { z: -124.5, open: false, set: false }]; // walls you blow holes through
const WALL_HOLE = { x0: -16, x1: -12.5 };            // where the hole goes (in each wall)
const QUAY_Z = -190, FAR_QUAY_Z = -262;               // the river banks
const BRIDGE_X = 6;                                   // the Moltke Bridge: x -6..6
const CRATER = { x0: -6, x1: 1.5, z0: -222, z1: -214 }; // where the Germans tried to blow up the bridge
const FAR_NEST = { x: 0, z: -254.5 };                 // the machine gun behind the far barricade
const FLAK = V(17, 0, -267);                          // a 20 mm anti-aircraft gun on the far bank, turned on the bridge
const MINISTRY_Z = -282;                              // the front of the big building across the river
let pushBuilt = false;
const pushMGs = [makeMG(BAR_NEST.x, BAR_NEST.z, 0, false), makeMG(FAR_NEST.x, FAR_NEST.z, 0, false)];
for (const m of pushMGs) { m.flash.visible = false; mgs.push(m); }
const wallMeshes = [];                                // the piece of each wall that the charge blows out

/* ---------- Building the street, the houses, the river and the bridge ---------- */
function buildPush() {
  if (pushBuilt) return; pushBuilt = true;
  PUSH_GRID.a = new Uint8Array(PUSH_GRID.nx * PUSH_GRID.nz);
  Object.assign(GRID, PUSH_GRID);
  const G = pushGroup, stucco = [], stucco2 = [], stone = [], dark = [], rub = [], wood = [], metal = [], floor = [], burnt = [];
  const grMat = lambert('#57544e'); // cobbles and asphalt, on both sides of the river (not over it)
  for (const [z0, z1] of [[QUAY_Z, 300], [-700, FAR_QUAY_Z]]) { const gr = new THREE.Mesh(new THREE.PlaneGeometry(900, z1 - z0).rotateX(-Math.PI / 2), grMat); gr.position.set(0, 0, (z0 + z1) / 2); G.add(gr); }
  cellsRect(-40, 40, -320, 50, 1); // everything is blocked to start with; the route is opened up piece by piece
  // a block of flats along the street: four or five floors, rows of empty windows, some of it shot away
  const block = (x0, x1, z0, z1, side) => {
    for (let z = z1; z > z0 + 0.1; z -= 12) {
      const za = Math.max(z0, z - 12), h = rand(14, 19), list = Math.random() < 0.5 ? stucco : stucco2, cx = (x0 + x1) / 2, cz = (za + z) / 2;
      list.push(tf(new THREE.BoxGeometry(x1 - x0, h, z - za), cx, h / 2, cz));
      stone.push(tf(new THREE.BoxGeometry(x1 - x0 + 0.4, 0.5, z - za + 0.05), cx, h - 0.6, cz)); // the cornice
      if (Math.random() < 0.4) { const bh = rand(3, 7); list.push(tf(new THREE.BoxGeometry((x1 - x0) * 0.6, bh, (z - za) * 0.5), cx, h + bh / 2, cz + rand(-2, 2))); } // a jagged shot-up top
      const fx = side < 0 ? x1 + 0.02 : x0 - 0.02;   // the face toward the street
      for (let y = 4.4; y < h - 2; y += 3.4) for (let k = za + 1.5; k < z - 1; k += 3) dark.push(tf(new THREE.BoxGeometry(0.1, 1.7, 1.1), fx, y, k));
      for (let k = za + 1.5; k < z - 1; k += 3) if (Math.random() < 0.6) dark.push(tf(new THREE.BoxGeometry(0.1, 0.6, 1.0), fx, 0.45, k)); // cellar windows
    }
  };
  // 1. the street (x -8..8, z 45 to the barricade, then on to the river)
  cellsRect(-ST_W, ST_W, -165, 45, 0);
  block(-24, -ST_W, -95, 45, -1); block(ST_W, 24, -165, 45, 1); block(-24, -ST_W, -165, -139, -1);
  for (let z = 40; z > -165; z -= 14) { // pavement edges, lamp posts, tram rails
    stone.push(tf(new THREE.BoxGeometry(0.3, 0.15, 14), -ST_W + 2.5, 0.07, z - 7), tf(new THREE.BoxGeometry(0.3, 0.15, 14), ST_W - 2.5, 0.07, z - 7));
    metal.push(tf(new THREE.BoxGeometry(0.08, 0.03, 14), -0.7, 0.02, z - 7), tf(new THREE.BoxGeometry(0.08, 0.03, 14), 0.7, 0.02, z - 7));
    if (Math.random() < 0.7) metal.push(tf(new THREE.CylinderGeometry(0.08, 0.1, 5, 6), ST_W - 1.2, 2.5, z - 3, 0, 0, Math.random() < 0.3 ? 0.4 : 0));
  }
  const pile = (x, z, sx = 1.6) => { rub.push(tf(new THREE.DodecahedronGeometry(1.3, 0), x, 0.25, z, 0, rand(0, 3), 0, sx, 0.6, 1)); stone.push(tf(new THREE.DodecahedronGeometry(0.9, 0), x + 0.3, 0.55, z, 0, 1, 0, sx * 0.9, 0.35, 0.9)); cellsRect(x - 1.3 * sx / 1.6, x + 1.3 * sx / 1.6, z - 0.7, z + 0.7, 3); };
  for (const [x, z] of [[-5, 6], [5, -6], [-5.5, -30], [4.5, -44], [-4.5, -56], [5, -72], [-5, -84], [4, -92], [-5.5, -106]]) pile(x, z); // rubble to take cover behind
  // a burnt car and an abandoned German half-track
  burnt.push(tf(new THREE.BoxGeometry(1.8, 1.0, 4.2), 6, 0.7, -16, 0, 0.2, 0), tf(new THREE.BoxGeometry(1.6, 0.7, 2), 6, 1.5, -16.3, 0, 0.2, 0)); cellsRect(4.8, 7.2, -18.2, -13.8, 1);
  burnt.push(tf(new THREE.BoxGeometry(2.2, 1.6, 5.5), -5.6, 1.0, -66, 0, -0.15, 0), tf(new THREE.BoxGeometry(2.3, 0.6, 2.6), -5.6, 2.0, -64.8, 0, -0.15, 0)); cellsRect(-7, -4.2, -69, -63, 1);
  // the sandbagged machine gun halfway down the street (a half-ring of bags)
  const bags = (cx, cz, r, from = Math.PI, to = 2 * Math.PI) => { for (let k = 0; k <= 6; k++) { const a = from + k / 6 * (to - from), bx = cx + Math.cos(a) * r, bz = cz - Math.sin(a) * r; for (const y of [0.22, 0.64]) rub.push(tf(new THREE.BoxGeometry(0.85, 0.42, 0.5), bx, y, bz, 0, a, 0)); cellsRect(bx - 0.4, bx + 0.4, bz - 0.4, bz + 0.4, 3); } };
  bags(STREET_NEST.x, STREET_NEST.z, 1.8);
  // the barricade: two tram cars on their sides, rubble and tree trunks, right across the street
  const bar = [[tf(new THREE.BoxGeometry(7, 2.8, 2.6), -4, 1.4, BARRICADE_Z, 0, 0.08, 0), '#3e3a36'], [tf(new THREE.BoxGeometry(7, 2.8, 2.6), 4.2, 1.4, BARRICADE_Z - 0.6, 0, -0.1, 0), '#4a3a30']];
  for (let k = 0; k < 9; k++) bar.push([tf(new THREE.DodecahedronGeometry(1.2, 0), -7 + k * 1.75, 2.6 + rand(0, 0.6), BARRICADE_Z + rand(-1, 1), 0, rand(0, 3), 0, 1.3, 0.8, 1), '#6a6258']);
  for (let k = 0; k < 4; k++) bar.push([tf(new THREE.CylinderGeometry(0.3, 0.35, 9, 7).rotateZ(Math.PI / 2), 0, 3.6 + k * 0.1, BARRICADE_Z + 1.2 - k * 0.7, rand(-0.1, 0.1), rand(-0.15, 0.15), 0), '#4a3a2a']);
  const barMesh = new THREE.Mesh(mergeColored(bar), tColorMat); barMesh.userData.barricade = true; G.add(barMesh); // (its own mesh: the sappers blow it up)
  cellsRect(-ST_W, ST_W, BARRICADE_Z - 2, BARRICADE_Z + 1.6, 1);
  bags(BAR_NEST.x, BAR_NEST.z, 1.8);
  // 2. the houses on the left: three ground-floor flats, with walls between them that you blow through
  const HX0 = -20, HX1 = -ST_W, HZ1 = -95, HZ0 = -139, CEIL = 3.2;
  cellsRect(HX0, HX1, HZ0, HZ1, 0); // (the front wall and its doorways are marked next)
  const wall = (list, x0, x1, z0, z1, h = CEIL) => { list.push(tf(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), (x0 + x1) / 2, h / 2, (z0 + z1) / 2)); cellsRect(x0, x1, z0, z1, 1); };
  wall(stucco, HX1 - 1, HX1, HZ0, HOUSE_EXIT - 1.2); wall(stucco, HX1 - 1, HX1, HOUSE_EXIT + 1.2, HOUSE_DOOR - 1.2); wall(stucco, HX1 - 1, HX1, HOUSE_DOOR + 1.2, HZ1); // the front, with two doorways
  wall(stucco, HX0 - 1, HX0, HZ0, HZ1); wall(stucco, HX0 - 1, HX1, HZ1, HZ1 + 1); wall(stucco, HX0 - 1, HX1, HZ0 - 1, HZ0); // back and ends
  stucco2.push(tf(new THREE.BoxGeometry(HX1 - HX0 + 4, 14, HZ1 - HZ0 + 1), (HX0 + HX1) / 2 - 2, CEIL + 7, (HZ0 + HZ1) / 2)); // the floors above
  floor.push(tf(new THREE.BoxGeometry(HX1 - HX0 - 1, 0.04, HZ1 - HZ0), (HX0 + HX1 - 1) / 2, 0.02, (HZ0 + HZ1) / 2));
  for (const z of [HOUSE_DOOR, HOUSE_EXIT]) wood.push(tf(new THREE.BoxGeometry(0.12, 2.3, 0.15), HX1 + 0.05, 1.15, z - 1.2), tf(new THREE.BoxGeometry(0.12, 2.3, 0.15), HX1 + 0.05, 1.15, z + 1.2)); // door frames
  for (const W of WALLS) { // each wall in three pieces: the middle one is blown out
    const z0 = W.z - 0.5, z1 = W.z + 0.5;
    wall(stucco, HX0, WALL_HOLE.x0, z0, z1); wall(stucco, WALL_HOLE.x1, HX1 - 1, z0, z1);
    const m = new THREE.Mesh(tf(new THREE.BoxGeometry(WALL_HOLE.x1 - WALL_HOLE.x0, CEIL, 1), (WALL_HOLE.x0 + WALL_HOLE.x1) / 2, CEIL / 2, W.z), lambert('#8a8274')); G.add(m); wallMeshes.push(m);
    cellsRect(WALL_HOLE.x0, WALL_HOLE.x1, z0, z1, 1);
    wood.push(tf(new THREE.BoxGeometry(1.6, 0.9, 0.05), (WALL_HOLE.x0 + WALL_HOLE.x1) / 2, 1.6, W.z + 0.53)); floor.push(tf(new THREE.BoxGeometry(1.35, 0.68, 0.06), (WALL_HOLE.x0 + WALL_HOLE.x1) / 2, 1.6, W.z + 0.54)); // a framed picture on the wall, where you'll put the charge
  }
  for (const [x, z, w, d] of [[-18, -99, 1.6, 0.8], [-12, -106, 1.2, 1.2], [-18.5, -116, 0.8, 2], [-11, -120, 2, 0.9], [-17, -130, 1.6, 1], [-12, -135, 1, 1]]) { wood.push(tf(new THREE.BoxGeometry(w, 0.85, d), x, 0.42, z)); cellsRect(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 3); } // tables, a wardrobe, a piano
  // 3. the riverside (x -40..40, from the end of the street to the river)
  cellsRect(-40, 40, QUAY_Z, -165, 0);
  block(-60, -ST_W, -170, -165, -1);
  for (const sx of [-1, 1]) { // buildings along the near embankment, either side of the street
    stucco.push(tf(new THREE.BoxGeometry(30, 16, 12), sx * 40, 8, -160)); stone.push(tf(new THREE.BoxGeometry(30.4, 0.5, 12.2), sx * 40, 15.4, -160));
  }
  for (const [x, z] of [[-20, -176], [16, -174], [-8, -184], [24, -184], [-30, -182]]) pile(x, z);
  // the river Spree, its stone quays, and the bridge
  const water = new THREE.Mesh(new THREE.PlaneGeometry(900, FAR_QUAY_Z - QUAY_Z).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#1c262a', emissive: '#0a1012' }));
  water.position.set(0, -2.6, (QUAY_Z + FAR_QUAY_Z) / 2); G.add(water);
  cellsRect(-40, 40, FAR_QUAY_Z, QUAY_Z, 2);
  for (const [z, dz] of [[QUAY_Z, -1], [FAR_QUAY_Z, 1]]) { stone.push(tf(new THREE.BoxGeometry(900, 2.7, 1), 0, -1.3, z + dz * 0.5)); stone.push(tf(new THREE.BoxGeometry(900, 0.6, 0.5), 0, 0.3, z - dz * 0.25)); } // quay walls and their low railing walls
  // the bridge: a stone deck on arches, a balustrade, and a hole blown in it
  cellsRect(-BRIDGE_X, BRIDGE_X, FAR_QUAY_Z, QUAY_Z, 0);
  cellsRect(-BRIDGE_X, BRIDGE_X, QUAY_Z - 0.5, QUAY_Z + 0.5, 0); cellsRect(-BRIDGE_X, BRIDGE_X, FAR_QUAY_Z - 0.5, FAR_QUAY_Z + 0.5, 0); // (gaps in the quay railings)
  const deck = (x0, x1, z0, z1) => stone.push(tf(new THREE.BoxGeometry(x1 - x0, 0.9, z1 - z0), (x0 + x1) / 2, -0.45, (z0 + z1) / 2));
  deck(-BRIDGE_X - 1.2, BRIDGE_X + 1.2, CRATER.z1, QUAY_Z); deck(-BRIDGE_X - 1.2, BRIDGE_X + 1.2, FAR_QUAY_Z, CRATER.z0); deck(CRATER.x1, BRIDGE_X + 1.2, CRATER.z0, CRATER.z1);
  cellsRect(CRATER.x0, CRATER.x1, CRATER.z0, CRATER.z1, 2);
  for (let k = 0; k < 7; k++) rub.push(tf(new THREE.DodecahedronGeometry(0.6, 0), CRATER.x0 + rand(0, 7.5), 0.05, Math.random() < 0.5 ? CRATER.z0 - 0.3 : CRATER.z1 + 0.3, 0, rand(0, 3), 0, 1.3, 0.5, 1)); // broken edges
  for (const z of [-205, -226, -247]) stone.push(tf(new THREE.BoxGeometry(BRIDGE_X * 2 + 1.6, 2.4, 6), 0, -1.6, z)); // the piers
  for (const sx of [-1, 1]) { // the balustrade (knee-high: you can crouch behind it, not climb it)
    stone.push(tf(new THREE.BoxGeometry(0.6, 1.0, FAR_QUAY_Z - QUAY_Z - 0.1), sx * (BRIDGE_X + 0.6), 0.5, (QUAY_Z + FAR_QUAY_Z) / 2));
    for (let z = QUAY_Z - 4; z > FAR_QUAY_Z; z -= 14) metal.push(tf(new THREE.CylinderGeometry(0.1, 0.12, 4.5, 6), sx * (BRIDGE_X + 0.6), 2.2, z, Math.random() < 0.4 ? 0.3 : 0, 0, 0));
  }
  // cover on the bridge: a barricade at the near end (with a gap), a burnt tram, sandbags, a wrecked car
  for (const [a, b] of [[-BRIDGE_X, -1.2], [1.6, BRIDGE_X]]) { rub.push(tf(new THREE.BoxGeometry(b - a, 1.0, 1.2), (a + b) / 2, 0.5, -195)); cellsRect(a, b, -195.6, -194.4, 3); }
  burnt.push(tf(new THREE.BoxGeometry(3, 2.6, 8.5), -3.6, 1.4, -207, 0, 0.06, 0), tf(new THREE.BoxGeometry(3.1, 0.15, 8.7), -3.6, 2.8, -207, 0, 0.06, 0)); cellsRect(-5.4, -1.8, -211.4, -202.6, 1);
  bags(3, -230, 1.4, Math.PI * 1.1, Math.PI * 1.9); bags(-3.5, -238, 1.4, Math.PI * 1.1, Math.PI * 1.9);
  burnt.push(tf(new THREE.BoxGeometry(1.8, 1.1, 4), 4, 0.6, -241, 0, 0.5, 0)); cellsRect(2.8, 5.3, -243, -239, 1);
  for (const [a, b] of [[-BRIDGE_X, 1.8], [4.6, BRIDGE_X]]) { rub.push(tf(new THREE.BoxGeometry(b - a, 1.1, 1.2), (a + b) / 2, 0.55, -251)); cellsRect(a, b, -251.6, -250.4, 3); } // the far barricade
  bags(FAR_NEST.x, FAR_NEST.z, 1.6);
  // 4. the far bank, the big building (the Ministry of the Interior) and the flak gun
  cellsRect(-40, 40, MINISTRY_Z + 0.5, FAR_QUAY_Z, 0);
  stucco2.push(tf(new THREE.BoxGeometry(56, 24, 30), -5, 12, MINISTRY_Z - 15)); stone.push(tf(new THREE.BoxGeometry(56.6, 1, 30.4), -5, 23.4, MINISTRY_Z - 15), tf(new THREE.BoxGeometry(56.2, 3, 0.6), -5, 1.5, MINISTRY_Z + 0.2));
  for (let y = 4.4; y < 22; y += 3.6) for (let x = -31; x < 22; x += 3.2) dark.push(tf(new THREE.BoxGeometry(1.3, 2, 0.1), x, y, MINISTRY_Z + 0.06));
  dark.push(tf(new THREE.BoxGeometry(4, 3.4, 0.1), -5, 1.7, MINISTRY_Z + 0.55)); // the front door
  stucco.push(tf(new THREE.BoxGeometry(40, 15, 26), -54, 7.5, MINISTRY_Z - 13)); // (the gap to the right looks across the Königsplatz)
  for (const [x, z] of [[-26, -268], [-12, -274], [10, -272], [30, -276], [-34, -275]]) pile(x, z);
  cellsRect(FLAK.x - 1.6, FLAK.x + 1.6, FLAK.z - 1.6, FLAK.z + 1.6, 3); bags(FLAK.x, FLAK.z + 0.2, 2.1, 0, Math.PI * 2);
  // burnt trees on the Königsplatz, and the Reichstag beyond it
  for (let k = 0; k < 14; k++) { const x = rand(30, 120), z = rand(-300, -380); burnt.push(tf(new THREE.CylinderGeometry(0.15, 0.3, rand(4, 9), 5), x, 3, z, rand(-0.2, 0.2), 0, rand(-0.2, 0.2))); }
  const mats = { stucco: lambert('#8a8274'), stucco2: lambert('#7a7268'), stone: lambert('#6e6a62'), rub: lambert('#6a6258'), wood: lambert('#4a3a2a'), metal: lambert('#3a3633'), floor: lambert('#5a4a38'), burnt: lambert('#242220') };
  G.add(new THREE.Mesh(mergeGeos(stucco), mats.stucco), new THREE.Mesh(mergeGeos(stucco2), mats.stucco2), new THREE.Mesh(mergeGeos(stone), mats.stone), new THREE.Mesh(mergeGeos(rub), mats.rub),
    new THREE.Mesh(mergeGeos(wood), mats.wood), new THREE.Mesh(mergeGeos(metal), mats.metal), new THREE.Mesh(mergeGeos(floor), mats.floor), new THREE.Mesh(mergeGeos(burnt), mats.burnt),
    new THREE.Mesh(mergeGeos(dark), new THREE.MeshBasicMaterial({ color: '#141210' })));
  G.add(flakGun.g); flakGun.g.position.copy(FLAK);
  // the Reichstag: a dark shape across the square, the bare steel frame of its burnt-out dome on top (it ignores the fog, so you can see it at night)
  const rt = new THREE.MeshBasicMaterial({ color: '#1c1a1a', fog: false }), rg = [];
  rg.push(tf(new THREE.BoxGeometry(137, 26, 94), 0, 13, 0), ...[-1, 1].flatMap(sx => [-1, 1].map(sz => tf(new THREE.BoxGeometry(22, 34, 22), sx * 58, 17, sz * 38)))); // the main block and its four corner towers
  rg.push(tf(new THREE.BoxGeometry(40, 6, 30), 0, 29, 0), tf(new THREE.BoxGeometry(24, 30, 4), 0, 15, -48));      // the roof under the dome, the portico
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI; rg.push(tf(new THREE.TorusGeometry(15, 0.35, 4, 16, Math.PI), 0, 32, 0, 0, a, 0)); } // ribs of the dome frame
  const reich = new THREE.Mesh(mergeGeos(rg), rt); reich.position.set(240, 0, -560); reich.rotation.y = -0.5; G.add(reich);
  const glow = glowSprite('#ff7a30', 160); glow.material.opacity = 0.25; glow.material.fog = false; glow.position.set(250, 20, -600); G.add(glow); // fires behind it
  // smoke drifting over the city
  for (let k = 0; k < 10; k++) { const sm = glowSprite('#8a847c', rand(20, 40)); sm.material.opacity = 0.25; sm.material.blending = THREE.NormalBlending; sm.position.set(rand(-200, 200), rand(25, 45), rand(-350, 50)); G.add(sm); }
}
const STREET_NEST = { x: -3, z: -88 };               // a machine gun behind sandbags halfway down the street

/* ---------- The T-34s (the same shape as at Seelow) ---------- */
const t34Geo = mergeColored([
  [tf(new THREE.BoxGeometry(2.9, 1.0, 5.8), 0, 0.95, 0), '#4a5a3a'], [tf(new THREE.BoxGeometry(2.7, 0.5, 4.2), 0, 1.6, -0.2, -0.12, 0, 0), '#526240'],
  ...[-1, 1].map(s => [tf(new THREE.BoxGeometry(0.6, 0.95, 6.1), s * 1.5, 0.48, 0), '#1e1f1c']),
  ...[-1, 1].flatMap(s => [-2, -1, 0, 1, 2].map(z => [tf(new THREE.CylinderGeometry(0.4, 0.4, 0.15, 10).rotateZ(Math.PI / 2), s * 1.82, 0.45, z * 1.1), '#2a2b27'])),
  [tf(new THREE.CylinderGeometry(0.25, 0.25, 1.2, 8).rotateZ(Math.PI / 2), 0, 1.25, 3.0), '#3a3a34'], // spare fuel drums on the back
]);
const t34TurretGeo = mergeColored([[tf(new THREE.CylinderGeometry(0.95, 1.15, 0.8, 8), 0, 0.4, 0), '#526240'], [tf(new THREE.CylinderGeometry(0.08, 0.09, 3, 8).rotateX(Math.PI / 2), 0, 0.45, 2.3), '#2a2b27']]);
const burntT34 = lambert('#262422');
function makeT34() {
  const g = new THREE.Group(), hull = new THREE.Mesh(t34Geo, tColorMat), turret = new THREE.Mesh(t34TurretGeo, tColorMat);
  g.add(hull, turret); turret.position.set(0, 1.85, 0.2); g.rotation.y = Math.PI; g.visible = false; pushGroup.add(g);
  const star = new THREE.Mesh(new THREE.CircleGeometry(0.25, 5), new THREE.MeshBasicMaterial({ color: '#b02020' })); star.position.set(1.0, 0.4, 0); star.rotation.y = Math.PI / 2; turret.add(star);
  return { g, hull, turret, x: 0, z: 0, goal: 0, hp: 0, on: false, dead: false, fireT: 0, rumbleT: 0, aimYaw: 0 };
}
const lead = makeT34();                               // the first tank: the Panzerfaust gets it, to show you what you're up against
const tank = makeT34();                               // your tank: keep it alive
const wreck = makeT34();                              // where your tank was knocked out (if it was)
function setBurnt(t, burnt) { t.hull.material = t.turret.material = burnt ? burntT34 : tColorMat; t.turret.children[0].visible = !burnt; }
function placeT34(t) {
  t.g.position.set(t.x, 0, t.z);
  const dx = player.pos.x - t.x, dz = player.pos.z - t.z; // don't walk through a tank
  if (t.g.visible && Math.abs(dx) < 1.9 && Math.abs(dz) < 3.4) player.pos.x = t.x + Math.sign(dx || 1) * 1.9;
}
function knockOut(t, quiet) { // a Panzerfaust (or two) has done its work
  t.dead = true; t.on = false; setBurnt(t, true); t.turret.rotation.set(0.12, t.turret.rotation.y + 0.5, 0.08);
  if (!quiet) explosion(V(t.x, 1.6, t.z), 8); addGroundFire(t.x, 1.8, t.z, 2.2, null); lightFlash(V(t.x, 2, t.z), 2);
  if (!quiet) for (let i = 0; i < 6; i++) puff(smokePool, T1.set(t.x + rand(-1, 1), rand(2, 4), t.z + rand(-2, 2)), { life: rand(4, 7), s0: 2, s1: 7, color: '#1e1c1a', op: 0.8, vy: 1.5 });
}
function updateTank(t, dt) {
  if (!t.g.visible) return;
  if (t.on && !t.dead) {
    const dz = t.goal - t.z;
    if (Math.abs(dz) > 0.05) { // driving
      t.z += Math.sign(dz) * Math.min(Math.abs(dz), CP3.tankSpeed * dt);
      if ((t.rumbleT -= dt) <= 0) { t.rumbleT = 0.3; noiseAt(0.35, 'lowpass', 90, 0.8, T1.set(t.x, 1, t.z)); }
      if (Math.random() < dt * 6) puff(smokePool, T1.set(t.x, 1.2, t.z + 3.2), { life: 2, s0: 0.6, s1: 2, color: '#4a4846', op: 0.5, vy: 1 });
    } else if (t === tank && foot.stage !== 'bridge' && (t.fireT -= dt) <= 0) { // waiting: firing at Germans it can see up ahead (it can't spot the Panzerfaust men)
      t.fireT = CP3.tankFireEvery * rand(0.8, 1.2);
      const target = soldiers.find(s => s.de && s.alive && !s.pf && s.role !== 'surrender' && s.pos.z < t.z - 6 && s.pos.z > t.z - 55 && los(t.x, t.z, s.pos.x, s.pos.z));
      if (target) {
        t.aimYaw = Math.atan2(target.pos.x - t.x, target.pos.z - t.z) - Math.PI; // (the tank faces -z)
        const a = t.aimYaw + Math.PI, mz = T1.set(t.x + Math.sin(a) * 3.8, 2.3, t.z + Math.cos(a) * 3.8);
        for (let i = 0; i < 4; i++) puff(glowPool, mz, { life: 0.2, s0: 3, s1: 1, color: '#ffd27a' });
        puff(smokePool, mz, { life: 2.5, s0: 2, s1: 6, color: '#7a7670', op: 0.6, vy: 0.5 }); noiseAt(1.6, 'lowpass', 180, 1.4, T1.set(t.x, 2, t.z)); shake = Math.max(shake, 0.4);
        later(0.25, () => { if (!target.alive) return; explosion(V(target.pos.x, baseY(target) + 1, target.pos.z), 5); killSoldier(target, false);
          for (const s of soldiers) if (s.de && s.alive && s !== target && Math.hypot(s.pos.x - target.pos.x, s.pos.z - target.pos.z) < 2.5) killSoldier(s, false); });
      }
    }
    t.turret.rotation.y += (t.aimYaw - t.turret.rotation.y) * Math.min(1, dt * 1.5);
  }
  placeT34(t);
}

/* ---------- Panzerfaust men: they aim at your tank, and you have a few seconds to stop them ---------- */
const pfTubeGeo = mergeColored([[tf(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 6).rotateX(Math.PI / 2), 0, 0, 0), '#4a4a34'], [tf(new THREE.ConeGeometry(0.11, 0.3, 7).rotateX(Math.PI / 2), 0, 0, 0.6), '#3e3e2a']]);
function makePF(x, z, elev, leg) { // a German with a Panzerfaust, at a window (elev = height of the floor) or behind rubble
  const s = deS('defend', x, z, { yaw: 0 }); s.elev = elev; s.pf = true; s.pfT = 0; s.leg = leg; s.crouch = elev === 0;
  const tube = new THREE.Mesh(pfTubeGeo, tColorMat); tube.position.set(0.2, 1.55, 0.05); s.g.add(tube); s.tube = tube;
  return s;
}
const rocket = { on: false, from: V(), to: V(), t: 0, target: null, sp: glowSprite('#ffc070', 1.2) };
rocket.sp.visible = false; scene.add(rocket.sp);
function firePF(s, t, from) { // (from: a hidden spot instead of a soldier)
  if (s) { s.pf = false; s.tube.visible = false; } // (a Panzerfaust fires once)
  rocket.on = true; rocket.t = 0; rocket.target = t; if (s) rocket.from.set(s.pos.x, baseY(s) + 1.5, s.pos.z); else rocket.from.copy(from); rocket.to.set(t.x, 1.4, t.z);
  noiseAt(0.5, 'bandpass', 500, 1.2, rocket.from); puff(smokePool, rocket.from, { life: 2.5, s0: 1.5, s1: 4, color: '#9a948a', op: 0.7, vy: 0.4 });
}
function updatePF(dt) {
  if (rocket.on) { // the rocket in flight
    rocket.t += dt / 0.45; rocket.sp.visible = true; rocket.sp.position.lerpVectors(rocket.from, rocket.to, Math.min(1, rocket.t));
    if (Math.random() < 0.8) puff(smokePool, rocket.sp.position, { life: 1.6, s0: 0.5, s1: 1.6, color: '#b0aaa0', op: 0.5 });
    if (rocket.t >= 1) {
      rocket.on = false; rocket.sp.visible = false; const t = rocket.target;
      if (!t.dead) { t.hp--; if (t.hp <= 0) tankLost(t); else { explosion(V(t.x, 1.6, t.z), 4); callout("We're hit! Armour held, but one more and we're done! Find him!", true, 'Tank commander'); } }
    }
  }
  for (const s of soldiers) {
    if (!s.pf) continue;
    if (!s.alive) { s.pf = false; if (s.tube) s.tube.visible = false; continue; }
    const t0 = s.forLead ? lead : tank, t = t0.on && !t0.dead && t0.g.visible ? t0 : null; // (the first one waits for the first tank)
    const sees = t && s.pos.z < t.z + 4 && Math.hypot(s.pos.x - t.x, s.pos.z - t.z) < CP3.pfRange && los(s.pos.x, s.pos.z, t.x, t.z);
    if (sees) { s.pfT += dt; s.yaw = Math.atan2(t.x - s.pos.x, t.z - s.pos.z); s.crouch = false; }
    else s.pfT = Math.max(0, s.pfT - dt * 0.5);
    if (sees && !foot.said.pfWarn && t === tank) { foot.said.pfWarn = 1; callout('Panzerfaust! He\'s aiming at the tank! Kill him!', true, 'Lt. Orlov'); }
    if (s.pfT >= (s.quick || CP3.pfAim) && !rocket.on) firePF(s, t);
  }
}
function tankLost(t) {
  knockOut(t);
  if (t === lead) return;
  foot.score -= CP3.tankLostPenalty; msg(`Our tank is burning! (-${CP3.tankLostPenalty})`, 2.5);
  callout('They got the tank! Another one is coming up. Clear those windows first this time!', true, 'Lt. Orlov');
  // leave the wreck where it was and send up a new tank (in the middle of the street, past the wreck)
  wreck.g.visible = true; wreck.x = t.x; wreck.z = t.z; wreck.turret.rotation.copy(t.turret.rotation); setBurnt(wreck, true); placeT34(wreck);
  const goal = t.goal; t.g.visible = false; t.dead = false; t.on = false;
  later(CP3.newTankWait, () => { if (foot.part !== 'push') return; Object.assign(t, { x: t.x > 1 ? 0 : 3.5, z: 50, goal, hp: CP3.tankHits, on: true, dead: false }); setBurnt(t, false); t.turret.rotation.set(0, 0, 0); t.aimYaw = 0; t.g.visible = true; });
}
function pfAhead(leg) { return soldiers.filter(s => s.alive && s.pf && s.leg <= leg).length; } // Panzerfaust men still covering this stretch
function drawStreetMarks() { // a red warning over each Panzerfaust man who's aiming at the tank
  for (const s of soldiers) if (s.alive && s.pf && s.pfT > 0.2) {
    const left = Math.max(0, (s.quick || CP3.pfAim) - s.pfT);
    screenMark(T1.set(s.pos.x, baseY(s) + 2.2, s.pos.z), `PANZERFAUST ${left.toFixed(1)}`, `rgba(255,${left < 2 ? 60 : 120},70,${0.7 + 0.3 * Math.sin(mt * 12)})`);
  }
}

/* ---------- The 20 mm flak gun on the far bank: it fires bursts along the bridge ---------- */
const flakGun = { g: new THREE.Group(), barrel: null, crew: null, t: 4, burst: 0, shotT: 0, warned: false };
{ const m = mergeColored([[tf(new THREE.CylinderGeometry(1.4, 1.5, 0.3, 10), 0, 0.15, 0), '#3e3e36'], [tf(new THREE.BoxGeometry(1.2, 0.9, 1.0), 0, 0.75, 0), '#4a4c40'], [tf(new THREE.BoxGeometry(1.4, 0.8, 0.08), 0, 1.1, 0.6), '#4a4c40']]);
  flakGun.g.add(new THREE.Mesh(m, tColorMat));
  flakGun.barrel = new THREE.Mesh(tf(new THREE.CylinderGeometry(0.06, 0.07, 2.4, 6).rotateX(Math.PI / 2), 0, 1.25, 1.4), lambert('#2a2a26')); flakGun.g.add(flakGun.barrel); }
const flakLive = () => flakGun.crew && flakGun.crew.alive && flakGun.crew.role === 'crew';
function updateFlak(dt) {
  if (!flakLive() || phase !== 'foot' || foot.part !== 'push') return;
  const p = player.pos, sees = p.z < QUAY_Z + 22 && los(FLAK.x, FLAK.z, p.x, p.z);
  flakGun.g.rotation.y += (Math.atan2(p.x - FLAK.x, p.z - FLAK.z) - flakGun.g.rotation.y) * Math.min(1, dt * 1.2);
  if (flakGun.burst > 0) {
    flakGun.burst -= dt; flakGun.shotT -= dt;
    if (flakGun.shotT <= 0) {
      flakGun.shotT = 0.22;
      flakGun.barrel.getWorldPosition(T1); puff(glowPool, T1, { life: 0.12, s0: 1.4, s1: 0.5, color: '#ffd27a' }); noiseAt(0.12, 'lowpass', 400, 1.1, T1);
      const miss = !flakGun.warned || foot.crouch && lowCoverNear(FLAK) ? rand(2.5, 5) : rand(0.6, 3.5), a = rand(0, 6.28);
      const hx = p.x + Math.cos(a) * miss, hz = p.z + Math.sin(a) * miss;
      T2.set(hx - T1.x, 0.8 - T1.y, hz - T1.z).normalize(); fireBullet(T1, T2, 600, false);
      setTimeout(() => { if (phase !== 'foot') return; bFlash(hx, 0.9, hz, 2.5, 0.1); puff(smokePool, T3.set(hx, 0.8, hz), { life: 1.2, s0: 0.6, s1: 2, color: '#6a645c', op: 0.6 }); noiseAt(0.2, 'lowpass', 600, 0.9, T3); }, 120);
      if (flakGun.warned && miss < 1.6 && sees) hitPlayerFoot(CP3.flakDamage, FLAK);
      for (const s of soldiers) if (!s.de && s.alive && !s.name && Math.hypot(s.pos.x - hx, s.pos.z - hz) < 1.2) killSoldier(s, false);
    }
    if (flakGun.burst <= 0) flakGun.warned = true; // (its first burst always misses: your warning)
  } else if (sees && (flakGun.t -= dt) <= 0) {
    flakGun.t = CP3.flakEvery * rand(0.8, 1.2); flakGun.burst = 1.1; flakGun.shotT = 0;
    if (!foot.said.flak) { foot.said.flak = 1; callout('Flak gun on the far bank! Get behind cover between its bursts!', true, 'Cpl. Belov'); }
  }
}

/* ---------- Surrendering Germans (old men of the Volkssturm, this time) ---------- */
function makeSurrender(s, walkTo, noShoot) { // hands up, rifle dropped
  s.role = 'surrender'; s.walkTo = walkTo || null; s.noShoot = !!noShoot; s.alerted = false; s.target = null; s.crouch = false;
  s.g.children[s.g.children.length - 1].visible = false; // (the rifle is the last part of the model)
}
function updateSurrender(s, dt) { // called for each German with his hands up
  if (s.walkTo) { moveSoldier(s, s.walkTo.x, s.walkTo.z, 1.3, dt, true); if (Math.hypot(s.walkTo.x - s.pos.x, s.walkTo.z - s.pos.z) < 0.5) { s.walkTo = null; s.yaw = s.homeYaw; } }
  animateSoldier(s, dt);
  if (s.general) {} // (no German general in this part)
  else { s.armL.rotation.set(-2.9, 0, 0.25); s.armR.rotation.set(-2.9, 0, -0.25); }
  if (s.flag) s.flag.visible = true;
  if (s.gone2 && s.pos.z > 40) { s.alive = false; s.gone = true; s.g.visible = false; }
}
function addFlag(s) { // a white cloth on a stick
  const f = new THREE.Group(); const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 5), lambert('#5a4a34')); stick.position.y = 0.4; f.add(stick);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35), new THREE.MeshLambertMaterial({ color: '#f0f0ea', side: THREE.DoubleSide })); cloth.position.set(0.25, 0.8, 0); f.add(cloth);
  f.position.set(0, -0.55, 0); s.armR.add(f); s.flag = f;
}
// (left over from Stalingrad's Part 3, which the rest of the engine still asks about)
const sniper = { s: null, glint: dot('#ffffff', 0.03, 0) }; sniper.glint.visible = false; scene.add(sniper.glint);
const torch = new THREE.SpotLight('#fff1d6', 0, 32, 0.5, 0.55, 1.4); camera.add(torch);
function updateSnow() {}

/* ---------- Day and night: the street in the smoky afternoon, the bridge after dark ---------- */
function setStreetLight(night) {
  if (night) { applyDawn(0.06); scene.fog.density = 0.0045; fireLights.forEach(l => l.distance = 40); }
  else { applyDawn(0.82); scene.fog.density = 0.0085; scene.fog.color.lerp(new THREE.Color('#8a7a66'), 0.5); scene.background.copy(scene.fog.color); } // brown smoke over the city
}

/* ---------- Starting Part 2 (or a checkpoint in it) ---------- */
function startPush(cp) {
  boat.on = false; foot.part = 'push'; foot.stage = cp; foot.useBusy = false;
  timers.length = 0; rocket.on = false; rocket.sp.visible = false;
  for (const t of [lead, tank, wreck]) { t.on = false; t.dead = false; t.g.visible = false; setBurnt(t, false); t.turret.rotation.set(0, 0, 0); t.aimYaw = 0; }
  WALLS.forEach((W, k) => { W.set = false; W.open = cp === 'bridge'; wallMeshes[k].visible = !W.open; cellsRect(WALL_HOLE.x0, WALL_HOLE.x1, W.z - 0.5, W.z + 0.5, W.open ? 0 : 1); });
  cellsRect(-ST_W, ST_W, BARRICADE_Z - 2, BARRICADE_Z + 1.6, cp === 'bridge' ? 0 : 1); // (blown up by the time you reach the bridge)
  barricadeMesh(cp !== 'bridge');
  flakGun.crew = null; flakGun.t = 5; flakGun.burst = 0; flakGun.warned = false;
  setStreetLight(cp === 'bridge');
  addGroundFire(-3.6, 2.8, -207, 1.4, fireLights[0]);   // the tram on the bridge, still burning
  addGroundFire(-30, 0.5, -178, 1.6, fireLights[1]); addGroundFire(26, 0.4, -268, 1.4, null);
  const at = { street: [-2.5, 36], houses: [-5, -97], bridge: [0, -168] }[cp];
  clockAdd = { street: 12 * 60, houses: 12 * 60 + 12, bridge: 20 * 60 + 30 }[cp]; // (added to the 3 AM start) the afternoon of 28 April, then that night
  player.pos.set(at[0], 0, at[1]); foot.yaw = 0;
  spawnSquad(at[0], at[1]);
  // your tank (and, at the start, the one in front that doesn't make it)
  const stop = cp === 'street' ? 0 : 3;
  Object.assign(tank, { x: 3.5, z: cp === 'street' ? 62 : TANK_STOPS[3], goal: cp === 'street' ? TANK_STOPS[0] : TANK_STOPS[3], hp: CP3.tankHits, on: true, fireT: 4 }); tank.g.visible = true; tank.stop = stop;
  if (cp === 'bridge') { tank.x = -4; tank.z = -176; tank.goal = -176; }
  if (cp === 'street') { Object.assign(lead, { x: -3.5, z: 30, goal: -12, hp: 1, on: true }); lead.g.visible = true; }
  else { Object.assign(lead, { x: -3.5, z: -12 }); lead.g.visible = true; knockOut(lead, true); }
  // the Germans along the way (only those still ahead of you; the bridge's are placed when you get there)
  for (const m of pushMGs) m.crew = null;
  if (cp === 'street') spawnStreet();
  if (cp !== 'bridge') spawnHouses();
  else spawnBridge();
  msg({ street: 'Moabit, Berlin · 28 April 1945', houses: 'The barricade', bridge: 'The Moltke Bridge · that night' }[cp], 3.5);
  if (cp === 'street') setHint('Panzerfaust men hide in the windows: shoot them before they fire at the tank', 10);
  else setHint('', 0);
}
const streetMG = makeMG(STREET_NEST.x, STREET_NEST.z, 0, false); streetMG.flash.visible = false; mgs.push(streetMG); pushMGs.push(streetMG); // (shown only on this map)
function spawnStreet() {
  // stretch 1 (the tank waits at z 16): a Panzerfaust man upstairs on the right, one behind the rubble
  makePF(7.4, -36, 3.4, 1); makePF(-5.5, -32, 0, 1);
  for (const [x, z] of [[4.5, -46], [-7.4, -40]]) deS('defend', x, z, { crouch: true });
  // stretch 2 (the tank waits at z -24)
  makePF(-7.4, -70, 6.8, 2); makePF(7.4, -78, 3.4, 2);
  { const s = deS('defend', 7.4, -58); s.elev = 6.8; } deS('defend', 5, -74, { crouch: true });
  streetMG.crew = deS('crew', STREET_NEST.x, STREET_NEST.z - 0.8, { crouch: true }); streetMG.burst = 0; streetMG.t = 3;
  // stretch 3 (the tank waits at z -62)
  makePF(7.4, -104, 3.4, 3); makePF(-5.5, -106 + 1.4, 0, 3);
  { const s = deS('defend', -7.4, -92); s.elev = 3.4; }
}
function spawnHouses() {
  pushMGs[0].crew = deS('crew', BAR_NEST.x, BAR_NEST.z - 0.8, { crouch: true }); pushMGs[0].burst = 0; pushMGs[0].t = 2;
  for (const [x, z] of [[-4.5, -122], [4.5, -123], [6, -128]]) deS('defend', x, z, { crouch: true }); // behind the barricade
  for (const [x, z] of [[-17.5, -114], [-11, -117], [-15, -121]]) deS('defend', x, z, { yaw: Math.PI / 2 }); // in the middle flat
  for (const [x, z] of [[-18, -128], [-10.5, -134]]) deS('defend', x, z, { yaw: Math.PI / 2 }); // in the last flat
  { const s = deS('defend', 7.4, -126); s.elev = 3.4; } // upstairs across the street
}
function spawnBridge() { // across the river: the far barricade, the bank, the windows of the big building, the flak gun
  pushMGs[1].crew = deS('crew', FAR_NEST.x, FAR_NEST.z - 0.8, { crouch: true }); pushMGs[1].burst = 0; pushMGs[1].t = 3;
  for (const [x, z] of [[-4, -253], [4.5, -255], [-2, -256], [6, -253]]) deS('defend', x, z, { crouch: true });
  for (const [x, z] of [[-20, -266], [-8, -270], [8, -273], [24, -270]]) deS('defend', x, z, { crouch: true });
  for (const [x, e] of [[-21, 3.4], [-8, 7.0], [5, 3.4], [14, 7.0]]) { const s = deS('defend', x, MINISTRY_Z + 0.6); s.elev = e; }
  flakGun.crew = deS('crew', FLAK.x, FLAK.z - 1.0, { crouch: true, yaw: 0 });
}
function barricadeMesh(show) { pushGroup.children.forEach(m => { if (m.userData.barricade) m.visible = show; }); barricadeRuin.visible = !show; }
const barricadeRuin = new THREE.Mesh(mergeGeos(Array.from({ length: 10 }, (_, k) => tf(new THREE.DodecahedronGeometry(1.1, 0), -7 + k * 1.6, 0.2, BARRICADE_Z + rand(-2, 2), 0, rand(0, 3), 0, 1.4, 0.45, 1.2))), lambert('#5a5248'));
barricadeRuin.visible = false; pushGroup.add(barricadeRuin);
function pushCheckpoint(cp, text) {
  foot.stage = cp; foot.stageT = 0; foot.checkpoint = cp; resupply(); saved[cp] = snapshot();
  msg(text, 2.5); setTimeout(() => { if (phase === 'foot') msg('Belov hands you more ammo', 1.5); }, 2600);
}

/* ---------- Things you can use: the charges for the walls ---------- */
function pushUseKind() {
  if (foot.useBusy || foot.stage !== 'houses') return null;
  const P = player.pos;
  for (const W of WALLS) if (!W.open && !W.set && P.x < WALL_HOLE.x1 + 1.5 && P.x > WALL_HOLE.x0 - 1.5 && P.z > W.z && P.z < W.z + 3.2) return 'blast';
  return null;
}
function pushUse(kind) {
  if (kind !== 'blast') return;
  const W = WALLS.find(W => !W.open && !W.set && player.pos.z > W.z && player.pos.z < W.z + 3.2); if (!W) return;
  W.set = true; noise(0.3, 'bandpass', 1400, 0.3); msg('Charge set! Get back!', 2);
  callout(W === WALLS[0] ? 'Charge on the wall! Back, back! Into the corner!' : 'Again! Stand clear!', true, 'Lt. Orlov');
  later(CP3.blastFuse, () => blowWall(W));
}
function blowWall(W) { // the charge blows a hole into the next flat, and stuns (or kills) the Germans right behind it
  if (foot.part !== 'push') return;
  W.open = true; wallMeshes[WALLS.indexOf(W)].visible = false; cellsRect(WALL_HOLE.x0, WALL_HOLE.x1, W.z - 0.5, W.z + 0.5, 0);
  const p = V((WALL_HOLE.x0 + WALL_HOLE.x1) / 2, 1.4, W.z);
  explosion(p, 7); lightFlash(p, 2); sndBoom(1, true);
  for (let i = 0; i < 10; i++) puff(smokePool, T1.set(p.x + rand(-2, 2), rand(0.5, 2.8), p.z + rand(-3, 3)), { life: rand(3, 5), s0: 1.5, s1: 4, color: '#9a9084', op: 0.7, vy: 0.2 });
  const d = Math.hypot(player.pos.x - p.x, player.pos.z - p.z); shake = Math.max(shake, clamp(1.6 - d / 8, 0.3, 1.6)); if (d < 8) muffle(clamp(1 - d / 8, 0.2, 1));
  if (d < 3.5) hitPlayerFoot((1 - d / 3.5) * 90, p); // too close!
  for (const s of soldiers) if (s.de && s.alive) { const sd = Math.hypot(s.pos.x - p.x, s.pos.z - p.z); if (sd < 3.2) killSoldier(s, false); else if (sd < 9) { s.fireT = 2.5; s.alerted = true; } } // (the others are dazed for a moment)
  foot.score += CP3.scoring.wall;
  callout(W === WALLS[0] ? 'Through the hole! Go, go! PPSh, short bursts!' : 'In! Clear it!', true, 'Lt. Orlov');
}

/* ---------- The stages of Part 2 ---------- */
const flatLeft = (z0, z1) => soldiers.filter(s => s.de && s.alive && s.role !== 'surrender' && s.pos.x < -ST_W && s.pos.z <= z0 && s.pos.z >= z1).length;
function updatePushStage(dt) {
  const st = foot.stage, z = player.pos.z, S = CP3.scoring;
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); }
  updateTank(lead, dt); updateTank(tank, dt); updateTank(wreck, dt); updatePF(dt); updateFlak(dt);
  setUse(pushUseKind());
  if (st === 'street') {
    // the tank moves on to its next stop once the Panzerfaust men who can hit it where it is are dead, and you've gone ahead of it
    const next = tank.stop + 1, clear = !pfAhead(tank.stop); // (each stop is in range of the next windows: the men there start aiming as soon as it arrives)
    if (tank.on && !tank.dead && Math.abs(tank.goal - tank.z) < 0.1 && next < TANK_STOPS.length && clear && z < tank.z - 6) { tank.stop = next; tank.goal = TANK_STOPS[next]; if (next > 1) callout(pick(['Street clear, tank moving up!', 'Moving up! Keep ahead of us, infantry!', 'Clear! Rolling!']), true, 'Tank commander'); }
    const left = pfAhead(Math.min(TANK_STOPS.length - 1, tank.stop + 1)), gun = mgLive(streetMG);
    setObjective(left ? `Clear the windows ahead of the tank: ${left} Panzerfaust ${left === 1 ? 'man' : 'men'}` + (gun ? ' · machine gun' : '') : `Lead the tank down the street to the barricade: ${Math.max(0, Math.round(z - HOUSE_DOOR))} m`);
    const pfs = soldiers.find(s => s.alive && s.pf && s.pfT > 0.2);
    mark.on = true;
    if (pfs) mark.on = false; // (the red warning over him is enough)
    else if (gun && z < -40) { mark.p.set(STREET_NEST.x, 1.5, STREET_NEST.z); mark.label = 'Machine gun'; } else { mark.p.set(-ST_W, 1.5, HOUSE_DOOR); mark.label = 'Barricade'; }
    say('a', 1.5, "Berlin. The fascist lair. Stay close to the tanks, and watch the windows. Every window!");
    say('b', 7, 'The tankers can\'t see the men with Panzerfausts. That\'s our job. If they fire, the tank burns.', 'Cpl. Belov');
    if (lead.on && !lead.dead && lead.z < 4 && !foot.said.ambush) { foot.said.ambush = 1; firePF(null, lead, V(-7.6, 0.6, -24)); } // a Panzerfaust from a cellar window you never saw: the first tank burns
    if (lead.dead && !foot.said.leadHit) { foot.said.leadHit = 1; later(1.2, () => callout('The first tank! A Panzerfaust from the cellar window! Watch every window!', true, 'Lt. Orlov')); }
    if (z < -38 && !foot.said.rush) { // Germans rush out of a doorway on the right
      foot.said.rush = 1; germanShout('Los! Los! Raus auf die Straße!');
      for (let k = 0; k < 3; k++) { const s = deS('advance', 7.6, -56 - k * 1.5, { wps: [V(3 - k * 2, 0, -50 + k), V(1 - k * 2, 0, z + 12)] }); s.alerted = true; }
    }
    if (!gun && streetMG.crew && !foot.said.mg) { foot.said.mg = 1; foot.score += S.mg; msg('Machine gun silenced', 2); }
    if (tank.stop === 3 && !foot.said.pf3 && !pfAhead(3)) { foot.said.pf3 = 1; foot.score += S.street; }
    if (z < HOUSE_DOOR + 6 && z > -112) {
      pushCheckpoint('houses', 'The barricade');
      callout("A barricade right across the street. The tank can't get past. Through the houses on the left! We'll blast our way through the walls.", true, 'Lt. Orlov');
      if (tank.stop < 3 && !tank.dead) { tank.stop = 3; tank.goal = TANK_STOPS[3]; }
    }
  } else if (st === 'houses') {
    const w = WALLS.findIndex(W => !W.open), barLeft = germansLeft(BARRICADE_Z, -130) - flatLeft(BARRICADE_Z, -130);
    const inside = player.pos.x < -ST_W;
    if (w >= 0) {
      setObjective(inside ? `Blast through the wall into the next flat (${w + 1} of 2)` : 'Go into the houses on the left, past the barricade');
      mark.on = true; if (inside) { mark.p.set((WALL_HOLE.x0 + WALL_HOLE.x1) / 2, 1.5, WALLS[w].z + 0.6); mark.label = 'Wall'; } else { mark.p.set(-ST_W, 1.5, HOUSE_DOOR); mark.label = 'Door'; }
      if (inside) say('a', 0, 'Put the charge against the wall, by the picture. Then get back!', 'Cpl. Belov');
    } else if (barLeft || mgLive(pushMGs[0])) {
      setObjective(`Clear the barricade from behind: ${barLeft} German${barLeft === 1 ? '' : 's'} left`);
      mark.on = true; mark.p.set(BAR_NEST.x, 1.5, BAR_NEST.z); mark.label = 'Barricade gun';
      say('b', 1, 'Out the door at the end, and hit them from behind!');
    } else {
      foot.stage = 'blowBar'; foot.stageT = 0; foot.score += S.barricade; mark.on = false;
      callout('Barricade clear! Sappers, blow it! Everyone get back!', true, 'Lt. Orlov');
    }
  } else if (st === 'blowBar') {
    setObjective('The sappers are blowing up the barricade'); mark.on = false;
    if (foot.stageT > 4 && !foot.said.bar) {
      foot.said.bar = 1; barricadeMesh(false); cellsRect(-ST_W, ST_W, BARRICADE_Z - 2, BARRICADE_Z + 1.6, 0);
      const p = V(0, 1.5, BARRICADE_Z); explosion(p, 10); explosion(V(-4, 2, BARRICADE_Z), 7); explosion(V(4, 2, BARRICADE_Z), 7); lightFlash(p, 3); sndBoom(1, true);
      for (let i = 0; i < 12; i++) puff(smokePool, T1.set(rand(-7, 7), rand(1, 5), BARRICADE_Z + rand(-3, 3)), { life: rand(4, 7), s0: 2, s1: 7, color: '#8a8278', op: 0.75, vy: 0.6 });
      const d = Math.hypot(player.pos.x, player.pos.z - BARRICADE_Z); shake = Math.max(shake, clamp(2 - d / 15, 0.3, 2)); if (d < 6) hitPlayerFoot((1 - d / 6) * 80, p);
      if (!tank.dead && tank.on) { tank.goal = -150; tank.stop = 4; }
      for (const [x, zz] of [[6, -140], [7, -142]]) { const s = deS('defend', x, zz, { yaw: 0 }); makeSurrender(s, V(x - 1, 0, 45), false); s.gone2 = true; if (x === 6) addFlag(s); } // two old Volkssturm men give up
      later(1.5, () => germanShout('Nicht schießen! Nicht schießen! Volkssturm! Wir ergeben uns!'));
      later(4, () => callout("Hold your fire! Old men in armbands, giving up. Let them go back.", true, 'Lt. Orlov'));
    }
    if (foot.stageT > 6) {
      setObjective(`On to the river: ${Math.max(0, Math.round(z + 165))} m`); mark.on = true; mark.p.set(0, 1.5, -165); mark.label = 'The river';
      if (z < -163) { // nightfall: the attack on the bridge goes in after dark
        foot.stage = 'night'; foot.useBusy = true; $('fade').style.transition = 'opacity .8s'; $('fade').style.opacity = 1;
        setTimeout(() => {
          if (phase !== 'foot' && phase !== 'paused') return;
          foot.useBusy = false; setStreetLight(true); clockAdd = 20 * 60 + 30; player.pos.set(0, 0, -168); foot.yaw = 0;
          for (const s of soldiers) if (!s.de && s.alive) s.pos.set(rand(-3, 3), 0, -166 + rand(0, 3));
          for (const s of soldiers) if (s.de && s.alive && s.role !== 'surrender') { s.alive = false; s.gone = true; s.g.visible = false; } // (anyone left behind has gone)
          tank.x = -4; tank.z = -176; tank.goal = -176; tank.on = !tank.dead; tank.g.visible = !tank.dead;
          spawnBridge(); $('fade').style.opacity = 0;
          pushCheckpoint('bridge', 'The Moltke Bridge · that night');
        }, 900);
      }
    }
  } else if (st === 'bridge') {
    const gun = mgLive(pushMGs[1]), flak = flakLive();
    setObjective(gun ? 'Cross the Moltke Bridge: the machine gun behind the far barricade' + (flak ? ' · the flak gun on the right' : '') : `Cross the bridge: ${Math.max(0, Math.round(z - FAR_QUAY_Z))} m`);
    mark.on = true; if (gun) { mark.p.set(FAR_NEST.x, 1.5, FAR_NEST.z); mark.label = 'Machine gun'; } else { mark.p.set(0, 1.5, FAR_QUAY_Z); mark.label = 'Far bank'; }
    say('a', 1, 'The Moltke Bridge. They tried to blow it up, but it\'s still standing. Across it, and the Reichstag is just beyond!');
    say('b', 7, "There's a hole in the middle. Keep to the right side. Use the tram and the sandbags for cover!", 'Pvt. Akhmedov');
    if (z < -212 && !foot.said.counter) { // they come out onto the bridge at you
      foot.said.counter = 1; germanShout('Gegenangriff! Werft sie zurück!'); later(1, () => callout('Counterattack! Coming over the barricade!', true, 'Cpl. Belov'));
      for (let k = 0; k < 4; k++) { const x0 = -4 + k * 2.6, s = deS('advance', x0, -262, { wps: [V(3.2, 0, -256), V(3.2, 0, -248), V(x0 * 0.5 + 2, 0, -240)] }); s.alerted = true; }
    }
    if (!gun && !foot.said.mg2) { foot.said.mg2 = 1; foot.score += S.mg; msg('Machine gun silenced', 2); }
    if (!flak && flakGun.crew && !foot.said.fl) { foot.said.fl = 1; foot.score += S.flak; msg('Flak gun silenced', 2); callout('The flak gun is quiet!', true, 'Cpl. Belov'); }
    if (tank.on && !tank.dead && (tank.fireT -= dt) <= 0) { // our tank on the near bank shells the windows across the river
      tank.fireT = CP3.tankFireEvery * rand(0.9, 1.4);
      const target = pick(soldiers.filter(s => s.de && s.alive && s.elev > 1));
      if (target) { tank.aimYaw = Math.atan2(target.pos.x - tank.x, target.pos.z - tank.z) - Math.PI; later(0.8, () => { if (!target.alive) return; T1.set(tank.x, 2.3, tank.z - 3.5); for (let i = 0; i < 3; i++) puff(glowPool, T1, { life: 0.2, s0: 3, s1: 1, color: '#ffd27a' }); noiseAt(1.6, 'lowpass', 180, 1.4, T1); later(0.3, () => { if (target.alive) { explosion(V(target.pos.x, baseY(target) + 1, target.pos.z), 6); killSoldier(target, false); } }); }); }
    }
    if (z < FAR_QUAY_Z + 8 && !gun) { foot.score += S.bridge; pushCheckpoint('bank', 'The far bank'); callout("We're across! Clear the bank, then into that building!", true, 'Lt. Orlov'); }
  } else if (st === 'bank') {
    const left = germansLeft(FAR_QUAY_Z + 14, -300);
    setObjective(left ? `Clear the far bank: ${left} German${left === 1 ? '' : 's'} left` : 'The bridgehead is ours!');
    mark.on = !!left && flakLive(); if (mark.on) { mark.p.set(FLAK.x, 1.5, FLAK.z); mark.label = 'Flak gun'; }
    if (left && left <= 2 && foot.stageT > 25 && !foot.said.hunt) { // the last ones come out at you
      foot.said.hunt = 1;
      for (const s of soldiers) if (s.de && s.alive && s.pos.z < FAR_QUAY_Z) { s.role = 'advance'; s.elev = 0; s.wps = [V(player.pos.x + rand(-4, 4), 0, player.pos.z + rand(-4, 4))]; s.wi = 0; s.waitT = 0; s.alerted = true; }
    }
    if (!left) { foot.stage = 'won'; foot.stageT = 0; foot.score += S.bank; mark.on = false; msg('The bridgehead is taken', 3.5); }
  } else if (st === 'won') {
    setObjective('Across the Spree');
    say('w', 2, "We're across. Look, over there, past the square. The Reichstag. That's where this ends.");
    if (foot.stageT > 8) endPart(true);
  }
}
