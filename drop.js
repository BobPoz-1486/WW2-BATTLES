/* =====================================================================
   PART 2: THE SUPPLY DROP. 23 December 1944: the sky clears. Mark the
   drop zone with orange smoke, grab the supply bundles as they come down
   under German fire, call in P-47s on the German half-tracks with red
   smoke, then fetch the medical supplies that landed by the German line.
   A field at the edge of town: the town is at +z, the Germans at -z.
   ===================================================================== */
const CD = CONFIG.drop;
const DROP_CPS = ['mark', 'drop', 'strike'];
const DROP_GRID = { x0: -100, z0: -210, cs: 1, nx: 200, nz: 280, a: new Uint8Array(200 * 280) };
const woodsGrid = { x0: GRID.x0, z0: GRID.z0, cs: GRID.cs, nx: GRID.nx, nz: GRID.nz, a: GRID.a }; // Part 1's walking map, kept for switching back
const dropGroup = new THREE.Group(); dropGroup.visible = false; scene.add(dropGroup);
const MARKS = [V(-32, 0, -42), V(0, 0, -64), V(32, 0, -42)];  // where the orange smoke goes
const JEEP = V(4, 0, 9);                                        // the jeep and trailer, behind the wall
const TREE_Z = -150;
const WALL_GAPS = [-62, -38, -16, 4, 24, 46, 68];                 // gateways in the stone wall (x); the jeep sits behind the one at 4                                            // the German side: the trees across the field
const DROP_HOLES = [];
for (const [x, z] of [[-40, -18], [-14, -22], [12, -20], [38, -24], [-28, -50], [20, -54], [-6, -78], [-42, -84], [34, -82], [8, -104], [-24, -108], [42, -112]]) DROP_HOLES.push([x, z]);
let dropBuilt = false;
const savedLight = { bg: new THREE.Color(), moon: moonLight.color.clone() };
const skyClouds = scene.children.filter(o => o.isSprite && o.position.y >= 480).map(c => ({ c, op: c.material.opacity })); // Part 1's heavy clouds
const dropMG = makeMG(-6, TREE_Z - 1, 0); mgs.push(dropMG);

/* ---------- Building the field, the wall and the edge of town ---------- */
function buildDrop() {
  if (dropBuilt) return; dropBuilt = true;
  Object.assign(GRID, DROP_GRID);
  const G = dropGroup, parts = [], dark = [];
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), lambert('#dde2e8')); gr.position.set(0, 0, -60); G.add(gr); // snow, bright in the sun
  const pine = (x, z, s = 1) => {
    const h = rand(8, 13) * s;
    parts.push([tf(new THREE.CylinderGeometry(0.12 * s, 0.22 * s, h, 5), x, h / 2, z), '#3e3228']);
    for (let k = 0; k < 3; k++) { const y = h * (0.42 + k * 0.2), r = (2.1 - k * 0.55) * s, ch = h * 0.34; parts.push([tf(new THREE.ConeGeometry(r, ch, 6), x, y, z, 0, rand(0, 3), 0), '#24321f'], [tf(new THREE.ConeGeometry(r * 0.78, ch * 0.45, 6), x, y + ch * 0.18, z, 0, rand(0, 3), 0), '#e8ecef']); }
  };
  // the edges: the German woods across the field, woods along both sides, the town behind you
  cellsRect(-100, 100, -210, TREE_Z, 1); cellsRect(-100, -82, -210, 70, 1); cellsRect(82, 100, -210, 70, 1); cellsRect(-100, 100, 55, 70, 1);
  for (let x = -96; x <= 96; x += 2.6) for (let z = TREE_Z - 1; z > TREE_Z - 30; z -= 2.6) if (z > TREE_Z - 8 || Math.random() < 0.25) pine(x + rand(-1, 1), z + rand(-1, 1), rand(0.85, 1.15));
  for (const s of [-1, 1]) for (let z = TREE_Z; z < 50; z += 2.6) for (let d = 0; d < 12; d += 2.6) if (d < 6 || Math.random() < 0.3) pine(s * (84 + d) + rand(-1, 1), z + rand(-1, 1), rand(0.85, 1.1));
  // the stone wall along the edge of the field (low cover), with a gap for the jeep
  for (let x = -80; x < 80; x += 2) {
    if (WALL_GAPS.some(g => Math.abs(x + 1 - g) < 2)) continue; // (a gateway)
    const h = rand(0.85, 1.05); parts.push([tf(new THREE.BoxGeometry(2.05, h, 0.7), x + 1, h / 2, 0.5), '#6e6a62'], [tf(new THREE.BoxGeometry(2.05, 0.12, 0.75), x + 1, h + 0.04, 0.5), '#eef1f4']);
    cellsRect(x, x + 2, 0, 1, 3);
  }
  // the edge of town: stone houses (some hit by shells) and the church, where the aid station is
  const house = (x, z, w, d, h, ruined) => {
    parts.push([tf(new THREE.BoxGeometry(w, h, d), x, h / 2, z), ruined ? '#6a645a' : '#7a7468']);
    if (!ruined) { parts.push([tf(new THREE.CylinderGeometry(0.01, w * 0.72, 3, 4, 1).rotateY(Math.PI / 4).scale(1, 1, d / w), x, h + 1.5, z), '#5a3a30'], [tf(new THREE.CylinderGeometry(0.01, w * 0.74, 2.2, 4, 1).rotateY(Math.PI / 4).scale(1, 1, d / w), x, h + 1.95, z), '#eef1f4']); }
    for (let k = -1; k <= 1; k++) dark.push(tf(new THREE.BoxGeometry(1, 1.3, 0.05), x + k * w * 0.3, h * 0.6, z - d / 2 - 0.03));
    cellsRect(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 1);
  };
  for (const [x, z, w, d, h, r] of [[-62, 34, 10, 8, 7, 0], [-46, 38, 9, 9, 6, 1], [-4, 40, 11, 8, 7, 0], [16, 36, 9, 8, 6, 0], [34, 40, 10, 9, 7, 1], [54, 35, 9, 8, 6, 0], [70, 40, 8, 8, 6, 0]]) house(x, z, w, d, h, r);
  // the church (the aid station): a nave and a square tower, with a red cross on a white sheet
  parts.push([tf(new THREE.BoxGeometry(10, 9, 16), -25, 4.5, 44), '#8a8478'], [tf(new THREE.BoxGeometry(5, 20, 5), -25, 10, 34.5), '#8a8478'], [tf(new THREE.ConeGeometry(3.8, 6, 4).rotateY(Math.PI / 4), -25, 23, 34.5), '#3e4a48']);
  parts.push([tf(new THREE.BoxGeometry(3.2, 3.2, 0.05), -25, 6, 31.95), '#f2f2ee'], [tf(new THREE.BoxGeometry(2.2, 0.6, 0.06), -25, 6, 31.9), '#b02020'], [tf(new THREE.BoxGeometry(0.6, 2.2, 0.06), -25, 6, 31.9), '#b02020']);
  cellsRect(-30, -20, 32, 52, 1);
  // haystacks and a broken shed out in the field (cover from the Germans)
  for (const [x, z] of [[-55, -60], [50, -66], [-12, -120], [24, -130], [-60, -125], [58, -100]]) { parts.push([tf(new THREE.CylinderGeometry(1.6, 2, 2.6, 8), x, 1.3, z), '#8a7448'], [tf(new THREE.ConeGeometry(2.1, 1.4, 8), x, 3.2, z), '#eef1f4']); cellsRect(x - 2, x + 2, z - 2, z + 2, 1); }
  parts.push([tf(new THREE.BoxGeometry(6, 3, 4), -66, 1.5, -30), '#5a4a38'], [tf(new THREE.BoxGeometry(6.4, 0.15, 4.4), -66, 3.05, -30, 0, 0, 0.15), '#eef1f4']); cellsRect(-69, -63, -32, -28, 1);
  // logs in front of the German machine gun at the edge of the trees
  for (const dx of [-1.5, 0, 1.5]) for (const y of [0.3, 0.8]) parts.push([tf(new THREE.CylinderGeometry(0.3, 0.3, 1.6, 7).rotateZ(Math.PI / 2), dropMG.home.x + dx, y, TREE_Z + 0.4), '#4a3a2c']);
  cellsRect(dropMG.home.x - 2, dropMG.home.x + 2, TREE_Z, TREE_Z + 1, 3);
  // foxholes dug out in the field
  for (const [x, z] of DROP_HOLES) {
    dark.push(tf(new THREE.CircleGeometry(0.95, 10).rotateX(-Math.PI / 2), x, 0.02, z));
    for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + Math.PI * (-0.65 + k / 8 * 1.3), px = x + Math.cos(a) * 1.45, pz = z + Math.sin(a) * 1.45; parts.push([tf(new THREE.DodecahedronGeometry(0.55, 0), px, 0.15, pz, 0, rand(0, 3), 0, 1.3, 0.55, 1), '#4e4034'], [tf(new THREE.DodecahedronGeometry(0.45, 0), px, 0.38, pz, 0, rand(0, 3), 0, 1.3, 0.3, 1), '#e4e8ec']); }
  }
  // the jeep and its trailer (its own mesh, so it can drive off)
  const jp = []; jp.push([tf(new THREE.BoxGeometry(1.6, 0.8, 3.2), JEEP.x, 0.75, JEEP.z), '#4d5238'], [tf(new THREE.BoxGeometry(1.5, 0.05, 1), JEEP.x, 1.5, JEEP.z - 0.6, 0.3, 0, 0), '#3a3e2c'],
    ...[[-0.8, -1.1], [0.8, -1.1], [-0.8, 1.1], [0.8, 1.1]].map(([x, z]) => [tf(new THREE.CylinderGeometry(0.38, 0.38, 0.25, 10).rotateZ(Math.PI / 2), JEEP.x + x, 0.38, JEEP.z + z), '#1e1e1c']),
    [tf(new THREE.BoxGeometry(1.4, 0.6, 2), JEEP.x, 0.65, JEEP.z + 3.2), '#4d5238'], ...[-0.8, 0.8].map(x => [tf(new THREE.CylinderGeometry(0.33, 0.33, 0.2, 10).rotateZ(Math.PI / 2), JEEP.x + x, 0.33, JEEP.z + 3.2), '#1e1e1c']));
  jeepG.add(new THREE.Mesh(mergeColored(jp), tColorMat));
  cellsRect(JEEP.x - 1, JEEP.x + 1, JEEP.z - 2, JEEP.z + 4, 1);
  G.add(new THREE.Mesh(mergeColored(parts), tColorMat), new THREE.Mesh(mergeGeos(dark), new THREE.MeshBasicMaterial({ color: '#16120e' })));
}
function setMap(m) { // 'woods' (Part 1) or 'drop' (Part 2)
  if (m === mapMode) return;
  if (m === 'drop') buildDrop(); if (m === 'xmas') buildXmas();
  mapMode = m;
  for (const o of woodsMapObjs) o.visible = m === 'woods';
  dropGroup.visible = m === 'drop'; xmasGroup.visible = m === 'xmas'; snow.visible = m === 'woods';
  Object.assign(GRID, m === 'woods' ? woodsGrid : m === 'drop' ? DROP_GRID : XMAS_GRID);
  moon.visible = moonHalo.visible = false;
  for (const mg of mgs) { mg.flash.material.opacity = 0; mg.burst = 0; mg.crew = null; }
  if (m === 'woods') { applyDawn(1); scene.fog.density = CWD.fog; moonLight.color.copy(savedLight.moon); for (const k of skyClouds) { k.c.material.color.set('#3c4864'); k.c.material.opacity = k.op; } }
}
function clearSky() { // a cold, clear, sunny morning
  applyDawn(1); scene.background.set('#9db4cc'); scene.fog.color.set('#b8c6d4'); scene.fog.density = CD.fog;
  hemi.intensity = 1.25; moonLight.intensity = 1.15; moonLight.color.set('#fff0d8');
  skyClouds.forEach((k, i) => { k.c.material.color.set('#f4f6fa'); k.c.material.opacity = i % 3 ? 0 : 0.45; }); // a few thin white clouds
}

/* ---------- The C-47s and the parachutes ---------- */
const c47Geo = mergeColored([
  [tf(new THREE.CylinderGeometry(1.25, 0.6, 19.5, 10).rotateX(Math.PI / 2), 0, 0, 0), '#4d5238'], [tf(new THREE.SphereGeometry(1.25, 10, 6), 0, 0, -9.7), '#4d5238'],
  [tf(new THREE.BoxGeometry(29, 0.35, 3.6), 0, -0.4, -1.5), '#474c34'], [tf(new THREE.BoxGeometry(10, 0.25, 2.2), 0, 0.3, 9), '#474c34'], [tf(new THREE.BoxGeometry(0.25, 3.4, 2.6), 0, 1.8, 9), '#474c34'],
  ...[-5, 5].map(x => [tf(new THREE.CylinderGeometry(0.75, 0.7, 3.4, 10).rotateX(Math.PI / 2), x, -0.3, -2.7), '#3e4230']),
  [tf(new THREE.BoxGeometry(2.5, 0.6, 0.05), 0, 0.2, -4), '#1a1c18'], // cockpit windows
]);
const planes = Array.from({ length: CD.planes }, () => { const m = new THREE.Mesh(c47Geo, tColorMat); m.visible = false; dropGroup.add(m); return { m, x: 0, z: 0, y: 0, t: -1, drops: [] }; });
const chuteGeo = new THREE.SphereGeometry(2.3, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
const bundleGeo = new THREE.BoxGeometry(0.7, 1.1, 0.7);
const CHUTE_COL = { ammo: '#b83a2c', food: '#3a5a9c', med: '#f2f2ee' }; // red for ammunition, blue for food, white for medical supplies
const chuteMats = {}; for (const k in CHUTE_COL) chuteMats[k] = new THREE.MeshLambertMaterial({ color: CHUTE_COL[k], side: THREE.DoubleSide });
const bundleMat = lambert('#6a5a3e');
const bundles = [];
function makeBundle(kind, land) { // a bundle, its parachute and the lines between them
  const g = new THREE.Group(), chute = new THREE.Mesh(chuteGeo, chuteMats[kind]), box = new THREE.Mesh(bundleGeo, bundleMat);
  chute.position.y = 4.5; box.position.y = 0.55; g.add(chute, box);
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([V(-2, 4.5, 0), V(0, 1.1, 0), V(2, 4.5, 0), V(0, 1.1, 0), V(0, 4.5, -2), V(0, 1.1, 0), V(0, 4.5, 2), V(0, 1.1, 0)]), new THREE.LineBasicMaterial({ color: '#3a3a36' }));
  g.add(lines); g.visible = false; dropGroup.add(g);
  const b = { g, chute, box, lines, kind, land, state: 'wait', y: 0, from: V(), sway: rand(0, 6) }; bundles.push(b); return b;
}
function clearDrop() {
  for (const b of bundles) dropGroup.remove(b.g); bundles.length = 0;
  for (const p of planes) { p.t = -1; p.m.visible = false; }
  for (const h of halftracks) { h.state = 'off'; h.g.visible = false; } p47s.forEach(p => { p.t = -1; p.m.visible = false; });
  carryView.visible = false; loadedView.children.forEach(c => c.visible = false);
  jeepG.position.set(0, 0, 0); jeepGo.t = -1; smokes.length = 0;
}
function startPlanes() { // three vees of C-47s, one after another, low over the field
  for (const b of bundles) dropGroup.remove(b.g); bundles.length = 0;
  planes.forEach((p, k) => {
    const vee = Math.floor(k / 3), slot = k % 3;
    p.x = [-35, 0, 35][vee % 3] + (slot - 1) * 22; p.z = 520 + vee * 260 + (slot ? 30 : 0); p.y = CD.planeHeight + slot * 6; p.t = 0; p.m.visible = true;
    p.drops = [];
    for (let i = 0; i < CD.bundlesPerPlane; i++) { // where its bundles will land
      const kind = Math.random() < 0.72 ? 'ammo' : 'food';
      p.drops.push(makeBundle(kind, V(clamp(p.x + rand(-14, 14), -70, 70), 0, rand(-18, -118))));
    }
  });
  const last = planes[planes.length - 1]; last.drops.push(makeBundle('med', V(30, 0, -132))); // the medical bundle drifts almost to the German line
}
function updatePlanes(dt) {
  let near = 1e9;
  for (const p of planes) {
    if (p.t < 0) continue;
    p.t += dt; p.z -= CD.planeSpeed * dt;
    p.m.position.set(p.x, p.y, p.z); p.m.rotation.set(0, 0, Math.sin(p.t * 0.7 + p.x) * 0.04);
    for (const b of p.drops) if (b.state === 'wait' && p.z <= b.land.z + 6) { b.state = 'fall'; b.y = p.y - 2; b.from.set(p.x, 0, p.z); b.g.visible = true; b.fallT = 0; }
    near = Math.min(near, camera.position.distanceTo(p.m.position));
    if (p.z < -900) { p.t = -1; p.m.visible = false; }
  }
  if (near < 500 && Math.random() < dt * 5) noise(0.4, 'lowpass', 110, clamp(1 - near / 500, 0, 1) * 0.7); // the drone of the engines
  for (const b of bundles) {
    if (b.state !== 'fall') continue;
    b.fallT += dt; b.y -= CD.fallSpeed * dt;
    const k = clamp(b.fallT * CD.fallSpeed / (CD.planeHeight - 2), 0, 1);
    b.g.position.set(b.from.x + (b.land.x - b.from.x) * k + Math.sin(mt * 1.3 + b.sway) * 0.8, Math.max(0, b.y), b.from.z + (b.land.z - b.from.z) * k);
    b.g.rotation.z = Math.sin(mt * 1.1 + b.sway) * 0.12;
    if (b.y <= 0) { // landed: the canopy collapses into the snow beside it
      b.state = 'ground'; b.g.position.set(b.land.x, 0, b.land.z); b.g.rotation.z = 0;
      b.chute.position.set(2.2, 0.2, 0); b.chute.scale.set(1, 0.15, 1); b.chute.rotation.z = -0.3; b.lines.visible = false;
      puff(smokePool, T1.copy(b.land).setY(0.3), { life: 1.2, s0: 0.6, s1: 1.8, color: '#eef1f4', op: 0.8, vy: 1.5 });
    }
  }
}

/* ---------- Carrying a bundle ---------- */
const carryView = new THREE.Mesh(bundleGeo, bundleMat); carryView.position.set(0.22, -0.5, -0.75); carryView.scale.set(0.5, 0.36, 0.5); carryView.rotation.y = 0.3; carryView.visible = false; camera.add(carryView);
const jeepG = new THREE.Group(); dropGroup.add(jeepG);
const loadedView = new THREE.Group(); jeepG.add(loadedView); // bundles piled in the trailer
// (absolute positions: the group only moves when the jeep drives off)
for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(bundleGeo, bundleMat); m.scale.set(0.8, 0.6, 0.8); m.position.set(JEEP.x + (k % 2 - 0.5) * 0.7, 1.15 + Math.floor(k / 4) * 0.6, JEEP.z + 2.7 + (Math.floor(k / 2) % 2) * 0.9); m.visible = false; loadedView.add(m); }
function pickUp(b) {
  foot.carry = b; b.state = 'carried'; b.g.visible = false;
  carryView.visible = true; rifleView.visible = false; tommyView.visible = false; foot.trigger = false; foot.aimTouch = false;
  noise(0.1, 'bandpass', 600, 0.3); if (!foot.said.carry) { foot.said.carry = 1; setHint('Carrying slows you down and you can\'t shoot. Fire drops the bundle.', 6); }
}
function dropCarry(atPlayer) { // put it down (to fight, or when you're hit hard)
  const b = foot.carry; if (!b) return;
  foot.carry = null; carryView.visible = false; gunView().visible = true;
  if (atPlayer) { b.state = 'ground'; b.land.set(player.pos.x + 0.6, 0, player.pos.z + 0.6); b.g.position.copy(b.land); b.g.visible = true; } // (it stays where you dropped it)
}

/* ---------- The German half-tracks, and the P-47 Thunderbolts ---------- */
const htGeo = mergeColored([
  [tf(new THREE.BoxGeometry(2.1, 1.2, 5.8), 0, 1.15, 0), '#9a9c94'], [tf(new THREE.BoxGeometry(1.7, 0.8, 1.8), 0, 1.4, 3.2, 0.35, 0, 0), '#9a9c94'],          // body and sloping nose
  ...[-1, 1].map(s => [tf(new THREE.BoxGeometry(0.45, 0.8, 3.8), s * 1.05, 0.45, -0.9), '#2a2b27']),                                                   // tracks at the back
  ...[-1, 1].map(s => [tf(new THREE.CylinderGeometry(0.42, 0.42, 0.25, 10).rotateZ(Math.PI / 2), s * 0.95, 0.42, 2.9), '#2a2b27']),                  // wheels at the front
  [tf(new THREE.BoxGeometry(0.6, 0.4, 0.08), 0, 2.05, 1.6), '#5a5c56'], [tf(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6).rotateX(Math.PI / 2), 0, 2.1, 2.1), '#2a2b27'], // the machine-gun shield and barrel
  ...[[0.5, -1.6], [-0.4, 0.8]].map(([x, z]) => [tf(new THREE.BoxGeometry(0.8, 0.05, 0.9), x, 1.77, z), '#5e6258']),
]);
const halftracks = [-22, 20].map(x => { const g = new THREE.Mesh(htGeo, tColorMat); g.visible = false; dropGroup.add(g); const mg = makeMG(x, TREE_Z, 0); mg.flash.position.y = 2.1; mgs.push(mg); return { g, mg, x0: x, pos: V(), state: 'off', crew: null }; });
function startHalftracks() {
  halftracks.forEach((h, k) => {
    h.pos.set(h.x0, 0, TREE_Z - 4); h.state = 'drive'; h.g.visible = true; h.stopZ = -84 - k * 8;
    h.crew = deS('crew', h.pos.x, h.pos.z, { yaw: 0 }); h.crew.elev = 1.0; h.crew.crouch = false; h.mg.crew = h.crew; h.mg.t = 4;
  });
  for (let k = 0; k < CD.strikeInfantry; k++) { // infantry behind the half-tracks
    const x = rand(-40, 40), z = TREE_Z - rand(1, 4);
    const s = deS('advance', x, z, { wps: [V(x * 0.8, 0, -125), V(x * 0.6, 0, -105), V(x * 0.5 + rand(-4, 4), 0, -96)] }); s.alerted = true; s.strike = true;
  }
  germanShout('Holt euch die Fallschirme! Vorwärts!');
}
function updateHalftracks(dt) {
  for (const h of halftracks) {
    if (h.state === 'off') continue;
    if (h.state === 'drive') {
      h.pos.z += 3.6 * dt; if (h.pos.z >= h.stopZ) { h.pos.z = h.stopZ; h.state = 'stop'; }
      if (Math.random() < dt * 4) puff(smokePool, T1.copy(h.pos).add(T2.set(0, 1, -3)), { life: 2, s0: 0.5, s1: 1.8, color: '#4a4846', op: 0.5, vy: 1 });
      if (Math.random() < dt * 3) noiseAt(0.3, 'lowpass', 110, 0.6, h.pos);
    } else if (h.state === 'dead' && Math.random() < dt * 6) puff(smokePool, T1.copy(h.pos).setY(2), { life: 5, s0: 1.2, s1: 5, color: '#1e1c1a', op: 0.7, vy: 2.5 });
    h.g.position.copy(h.pos);
    if (h.crew && h.crew.alive) { h.crew.pos.set(h.pos.x, 0, h.pos.z + 0.6); } // the gunner rides on top
    h.mg.pos.set(h.pos.x, 2.1, h.pos.z + 1.8); h.mg.flash.position.copy(h.mg.pos); h.mg.home.copy(h.pos);
  }
}
const p47Geo = mergeColored([
  [tf(new THREE.CylinderGeometry(0.85, 0.45, 10, 10).rotateX(Math.PI / 2), 0, 0, 0), '#4d5238'], [tf(new THREE.CylinderGeometry(0.9, 0.9, 1, 12).rotateX(Math.PI / 2), 0, 0, -5), '#3a3e2c'], // the fat body, the big round engine
  [tf(new THREE.BoxGeometry(12.4, 0.25, 2.4), 0, -0.3, -1), '#474c34'], [tf(new THREE.BoxGeometry(4.8, 0.2, 1.4), 0, 0.2, 4.4), '#474c34'], [tf(new THREE.BoxGeometry(0.2, 1.9, 1.6), 0, 1.0, 4.4), '#474c34'],
  ...[-1, 1].flatMap(s => [[tf(new THREE.BoxGeometry(1.6, 0.27, 2.45), s * 3.4, -0.29, -1), '#e8e8e0'], [tf(new THREE.BoxGeometry(0.4, 0.28, 2.46), s * 3.4, -0.29, -1), '#1a1a18']]), // white and black stripes on the wings
  [tf(new THREE.BoxGeometry(0.9, 0.5, 1.6), 0, 0.75, -1.2), '#2a3038'], // canopy
]);
const p47s = [0, 1].map(() => { const m = new THREE.Mesh(p47Geo, tColorMat); m.visible = false; dropGroup.add(m); return { m, t: -1, target: null, bombed: false }; });
function callStrike() {
  p47s.forEach((p, k) => { p.t = -k * 2.2; p.target = halftracks[k]; p.bombed = false; p.strafed = 0; p.m.visible = false; });
  later(1.5, () => callout("Thunderbolts! Here they come, right down on the red smoke!", true, 'Pvt. Russo'));
}
function updateP47s(dt) {
  for (const p of p47s) {
    if (p.t === -1 && !p.target) continue;
    p.t += dt; if (p.t < 0) continue;
    const T = p.target.pos, dur = 7;
    if (p.t > dur) { p.m.visible = false; p.target = null; p.t = -1; continue; }
    // dive in from behind the town, pull out low over the target, climb away over the German woods
    const k = p.t / dur, z = T.z + 360 - k * 620, y = k < 0.6 ? 160 - 142 * smooth01(k / 0.6) : 18 + (k - 0.6) * 300;
    p.m.position.set(T.x, y, z); p.m.lookAt(T.x, y + (k < 0.6 ? -8 : 6), z - 30);
    p.m.visible = true;
    const dz = p.m.position.z - T.z;
    if (Math.random() < dt * 6) noiseAt(0.3, 'lowpass', 220, 1.0, p.m.position);
    if (dz < 110 && dz > 20 && Math.random() < dt * 25) { // strafing: a line of strikes walking up to the half-track
      const hz = T.z + dz * 0.4 + rand(-3, 3), hx = T.x + rand(-2, 2);
      puff(smokePool, T1.set(hx, 0.3, hz), { life: 0.8, s0: 0.4, s1: 1.4, color: '#e4e8ec', op: 0.8, vy: 2 }); noiseAt(0.04, 'bandpass', 900, 0.8, T1);
      for (const s of soldiers) if (s.de && s.alive && Math.hypot(s.pos.x - hx, s.pos.z - hz) < 2.5) killSoldier(s, false);
    }
    if (!p.bombed && dz < 15) { // the bombs
      p.bombed = true;
      const h = p.target;
      later(0.6, () => {
        explosion(V(T.x, 1.5, T.z), 10); shake = Math.max(shake, 0.8); sndBoom(0.9, true);
        if (h) { h.state = 'dead'; if (h.crew) killSoldier(h.crew, false); addGroundFire(h.pos.x, 1.8, h.pos.z, 1.4, null); }
        for (const s of soldiers) if (s.de && s.alive && Math.hypot(s.pos.x - T.x, s.pos.z - T.z) < 14) killSoldier(s, false);
      });
    }
  }
}

/* ---------- Starting Part 2 (or a checkpoint in it) ---------- */
function startDrop(cp) {
  foot.part = 'drop'; foot.stage = cp; foot.carry = null; foot.loaded = 0; foot.marked = 0; foot.smokeT = 0; foot.strikeCalled = false;
  clearDrop(); clearSky(); fireLights.forEach(l => l.distance = 40);
  const P = { mark: [0, 8], drop: [-6, 6], strike: [0, 4] }[cp];
  clockAdd = { mark: 4 * 60 + 40, drop: 4 * 60 + 52, strike: 5 * 60 + 8 }[cp]; // (the morning of 23 December)
  player.pos.set(P[0], 0, P[1]); foot.yaw = 0;
  spawnSquad(P[0], P[1] + 2);
  for (const x of [-60, -40, -20, 25, 45, 65]) { const s = addSoldier(false, 'hold', x, 3, { yaw: Math.PI }); s.home.set(x, 0, 2); s.homeYaw = Math.PI; } // other men along the wall
  for (const [x, z] of [[-50, -153], [-30, -155], [-14, -152], [16, -154], [36, -152], [56, -155]]) deS('defend', x, z, { crouch: true });
  if (cp !== 'mark') { dropMG.crew = deS('crew', dropMG.home.x, dropMG.home.z - 0.8, { crouch: true }); dropMG.t = 4; }
  if (cp === 'drop') { foot.marked = 3; for (const m of MARKS) smokeAt(m, 'orange'); later(3, startPlanes); }
  if (cp === 'strike') { // the bundles are down; the medical one is out by the Germans
    foot.marked = 3; foot.loaded = CD.bundlesNeeded;
    for (let k = 0; k < 14; k++) { const b = makeBundle(Math.random() < 0.7 ? 'ammo' : 'food', V(rand(-60, 60), 0, rand(-40, -120))); landBundle(b); }
    landBundle(makeBundle('med', V(30, 0, -132)));
    later(4, startHalftracks);
  }
  for (let k = 0; k < Math.min(foot.loaded, 6); k++) loadedView.children[k].visible = true;
  msg({ mark: 'Bastogne · 23 December 1944', drop: 'The drop', strike: 'Thunderbolts' }[cp], 3.5);
  if (cp === 'mark') setHint('Run out to the three markers and set off the orange smoke (E / USE). Mortars: use the foxholes.', 10); else setHint('', 0);
}
function landBundle(b) { b.state = 'ground'; b.g.visible = true; b.g.position.copy(b.land); b.chute.position.set(2.2, 0.2, 0); b.chute.scale.set(1, 0.15, 1); b.chute.rotation.z = -0.3; b.lines.visible = false; }
const smokes = []; // coloured smoke pouring from a canister: orange marks the drop zone, red marks a target
function smokeAt(p, color) { smokes.push({ p: p.clone(), color: color === 'red' ? '#c0392b' : '#e8892a', t: color === 'red' ? 40 : 600 }); }
function updateSmokes(dt) {
  for (let i = smokes.length - 1; i >= 0; i--) {
    const s = smokes[i]; if ((s.t -= dt) <= 0) { smokes.splice(i, 1); continue; }
    if (Math.random() < dt * 9 * DETAIL) puff(smokePool, T1.copy(s.p).setY(0.3), { life: rand(4, 6), s0: 0.4, s1: 3.2, color: s.color, op: 0.55, vx: rand(0.5, 1.2), vz: rand(-0.3, 0.3), vy: rand(1.5, 2.5) });
  }
}

/* ---------- Things you can use ---------- */
function dropUseKind() {
  const P = player.pos, near = (v, r) => Math.hypot(P.x - v.x, P.z - v.z) < r, st = foot.stage;
  if (st === 'mark') for (let k = 0; k < 3; k++) if (!(foot.marked >> k & 1) && near(MARKS[k], 2.2)) return 'mark' + k;
  if (foot.carry) return near(JEEP, 4.5) ? (foot.carry.kind === 'med' ? 'loadmed' : 'load') : null;
  if (st === 'drop' || (st === 'strike' && foot.strikeDone)) for (const b of bundles) if (b.state === 'ground' && near(b.land, 2) && (b.kind === 'med' ? st === 'strike' : st === 'drop')) return 'take';
  if (st === 'strike' && !foot.strikeCalled && halftracks.some(h => h.state !== 'off' && h.state !== 'dead' && near(h.pos, CD.smokeRange) && los(P.x, P.z, h.pos.x, h.pos.z))) return 'red';
  return null;
}
function dropUse(kind) {
  const S = CD.scoring;
  if (kind.startsWith('mark')) {
    const k = +kind[4]; foot.marked |= 1 << k; smokeAt(MARKS[k], 'orange'); noise(0.6, 'bandpass', 900, 0.4); foot.score += S.mark;
    const n = [0, 1, 2].filter(i => foot.marked >> i & 1).length; msg(`Drop zone marked (${n}/3)`, 1.5);
  } else if (kind === 'take') {
    const b = bundles.find(b => b.state === 'ground' && Math.hypot(player.pos.x - b.land.x, player.pos.z - b.land.z) < 2); if (b) pickUp(b);
  } else if (kind === 'load' || kind === 'loadmed') {
    const b = foot.carry; foot.carry = null; carryView.visible = false; gunView().visible = true; b.state = 'loaded';
    noise(0.15, 'lowpass', 400, 0.4);
    if (kind === 'loadmed') {
      foot.score += S.med; foot.stage = 'won'; foot.stageT = 0; mark.on = false;
      msg('The medical supplies are in', 3); callout("Plasma, morphine, bandages. Doc's going to cry. Get it to the aid station, go, go!", true, 'Sgt. Novak');
      later(1.5, () => { jeepGo.t = 0; });
    } else {
      if (foot.loaded < 6) loadedView.children[foot.loaded].visible = true;
      foot.loaded++; foot.score += S.bundle; msg(`Bundle loaded (${foot.loaded}/${CD.bundlesNeeded})`, 1.5);
    }
  } else if (kind === 'red') { // throw a red smoke can toward the half-tracks: the P-47s will dive on it
    foot.strikeCalled = true; const h = halftracks.find(h => h.state !== 'dead' && h.state !== 'off');
    noise(0.3, 'bandpass', 1200, 0.3); smokeAt(V(h.pos.x + rand(-3, 3), 0, h.pos.z + 6), 'red');
    callout('Red smoke out! Come on, flyboys...', true, 'Sgt. Novak'); later(4, callStrike);
  }
}
const jeepGo = { t: -1 }; // the jeep driving off to the aid station with the medical supplies

/* ---------- The stages of Part 2 ---------- */
function updateDropStage(dt) {
  const st = foot.stage, S = CD.scoring, P = player.pos;
  updatePlanes(dt); updateHalftracks(dt); updateP47s(dt); updateSmokes(dt);
  setUse(dropUseKind());
  // mortar shells on the field
  if (st !== 'won' && phase === 'foot' && (foot.mortarT = (foot.mortarT || 3) - dt) <= 0) {
    foot.mortarT = rand(0.6, 1.4) / CD.mortarsPerSecond;
    const a = rand(0, 6.28), r = rand(CD.mortarMinDist, 30), x = P.x + Math.cos(a) * r, z = Math.min(-4, P.z + Math.sin(a) * r);
    if (z > TREE_Z + 5 && !gridAt(x, z)) { incoming.push({ t: 1, x, z, kind: 'shell' }); whistle(1); }
  }
  if (foot.carry && player.hp < 35) { dropCarry(true); msg('You drop the bundle', 1.2); }
  if (st === 'mark') {
    const left = [0, 1, 2].filter(i => !(foot.marked >> i & 1));
    setObjective(`Mark the drop zone with orange smoke: ${3 - left.length}/3`);
    mark.on = left.length > 0; if (left.length) { const m = MARKS[left.sort((a, b) => Math.hypot(P.x - MARKS[a].x, P.z - MARKS[a].z) - Math.hypot(P.x - MARKS[b].x, P.z - MARKS[b].z))[0]]; mark.p.set(m.x, 1, m.z); mark.label = 'Marker'; }
    say('a', 2, "Sky's clear for the first time in a week. The supply planes are coming. Get that smoke out on the field!");
    if (!left.length) {
      checkpoint('drop', 'The drop'); later(4, startPlanes);
      later(2, () => callout("Listen... engines. Lots of them.", true, 'Pvt. Hale'));
      dropMG.crew = deS('crew', dropMG.home.x, dropMG.home.z - 0.8, { crouch: true }); dropMG.t = 6;
    }
  } else if (st === 'drop') {
    setObjective(foot.carry ? 'Carry the bundle back to the jeep' : `Bring supply bundles to the jeep: ${foot.loaded}/${CD.bundlesNeeded}`);
    mark.on = true;
    if (foot.carry) { mark.p.set(JEEP.x, 1.5, JEEP.z); mark.label = 'Jeep'; }
    else { let best = null, bd = 1e9; for (const b of bundles) if (b.state === 'ground' && b.kind !== 'med') { const d = Math.hypot(P.x - b.land.x, P.z - b.land.z); if (d < bd) { bd = d; best = b; } } mark.on = !!best; if (best) { mark.p.set(best.land.x, 1, best.land.z); mark.label = 'Bundle'; } }
    if (bundles.some(b => b.state === 'fall') && !foot.said.look) { foot.said.look = 1; callout("Look at 'em! Look at all those chutes! Red ones are ammo!", true, 'Pvt. Russo'); }
    if (bundles.some(b => b.kind === 'med' && b.state === 'ground') && !foot.said.med) { foot.said.med = 1; later(2, () => callout("The white chute, the medical supplies, it came down way out by the Krauts. We'll get it, but not yet.", true, 'Sgt. Novak')); }
    if (foot.loaded >= CD.bundlesNeeded && !foot.carry) {
      checkpoint('strike', 'Thunderbolts'); later(3, startHalftracks);
      later(5, () => callout("Half-tracks coming out of the trees! They want those bundles. Get close and throw red smoke on them, the fighters will do the rest!", true, 'Sgt. Novak'));
    }
  } else if (st === 'strike') {
    const alive = halftracks.filter(h => h.state !== 'off' && h.state !== 'dead');
    if (!foot.strikeDone && halftracks.every(h => h.state === 'dead')) {
      foot.strikeDone = true; foot.score += S.strike; msg('The half-tracks are burning', 2.5);
      for (const s of soldiers) if (s.de && s.alive && s.strike) s.role = 'flee';
      later(2.5, () => callout("Beautiful! Now go get that medical bundle, the white chute!", true, 'Sgt. Novak'));
    }
    const med = bundles.find(b => b.kind === 'med');
    if (!foot.strikeDone) {
      setObjective(foot.strikeCalled ? 'Take cover: the P-47s are coming in' : alive.length ? `Get within ${CD.smokeRange} m of the half-tracks and throw red smoke (E / USE)` : 'Watch the trees');
      mark.on = alive.length > 0 && !foot.strikeCalled; if (mark.on) { mark.p.set(alive[0].pos.x, 2, alive[0].pos.z); mark.label = 'Half-track'; }
    } else {
      setObjective(foot.carry ? 'Carry the medical supplies back to the jeep' : 'Fetch the medical bundle (the white chute) by the German line');
      mark.on = true; if (foot.carry) { mark.p.set(JEEP.x, 1.5, JEEP.z); mark.label = 'Jeep'; } else if (med) { mark.p.set(med.land.x, 1, med.land.z); mark.label = 'Medical bundle'; }
    }
  } else if (st === 'won') {
    setObjective('The medical supplies are on their way to the aid station');
    if (foot.stageT > 7) endPart(true);
  }
  if (jeepGo.t >= 0) { // the jeep drives off into town, toward the church
    jeepGo.t += dt;
    if (jeepGo.t < 2.6) jeepG.position.z += 5 * dt; else if (jeepG.position.x > -28) { jeepG.position.x -= 6 * dt; jeepG.rotation.y = 0; }
    if (Math.random() < dt * 8) noiseAt(0.2, 'lowpass', 160, 0.5, T1.copy(JEEP).add(jeepG.position));
  }
}
