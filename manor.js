/* =====================================================================
   PART 2: THE BATTERY AT BRECOURT MANOR (6 June 1944, about 8:30 AM).
   Four German guns, joined by a trench, are shelling the way off Utah
   Beach. Three ways in: a drainage ditch straight at them (short, and
   watched), a sunken lane round the west, a farm track round the east.
   (You start in the south, +z. The guns are to the north, -z.)
   ===================================================================== */
const CB = CONFIG.manor;
const MANOR_GRID = { x0: -80, z0: -110, cs: 1, nx: 160, nz: 160, a: null };
const manorGroup = new THREE.Group(); manorGroup.visible = false; scene.add(manorGroup);
const MANOR_START = { x: 0, z: 36 };
const GUN_SPOTS = [[-36, -44], [-12, -47], [12, -44], [36, -47]]; // the four guns, west to east
const MANOR_TRENCH = [[-60, -30], [-46, -38], [-32, -36], [-18, -40], [-4, -36], [8, -36], [22, -40], [34, -38], [46, -40], [60, -30]];
const MANOR_MGS = [[-23, -84], [3, -86], [28, -84]];              // machine guns in the far hedge, firing through the gaps
const MAP_SPOT = V(18, 0, -36.8);
const manorGuns = GUN_SPOTS.map(([x, z]) => ({ x, z, dead: false, t: rand(1, 4), kick: 0, g: null, tube: null, fuse: -1 }));
let manorBuilt = false, bestManor = 0, manorMap = null, manorUseKind = null, manorPlaceT = -1, manorPlaceGun = null, savedNormandy = null;
const hiddenForManor = [];
try { bestManor = +localStorage.getItem('ww2-dday-manor-best') || 0; } catch (e) {}
const gunBreech = g => V(g.x, 0, g.z + 3.4); // where you stand to blow it up

function buildManor() {
  if (manorBuilt) return; manorBuilt = true;
  const keepGrid = { x0: GRID.x0, z0: GRID.z0, cs: GRID.cs, nx: GRID.nx, nz: GRID.nz, a: GRID.a };
  MANOR_GRID.a = new Uint8Array(MANOR_GRID.nx * MANOR_GRID.nz); Object.assign(GRID, MANOR_GRID);
  const G = manorGroup, parts = [], keep = [[MANOR_START.x, MANOR_START.z, 5], [-14, 27, 2], [14, 28, 2]];
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), lambert('#5a6e3c')); G.add(ground);
  // tall hedges all round the edge
  const edge = routeKit(G, { low: 2, grass: '#33451f' }); edge.wall('hedge', [-72, 44], [72, 44]).wall('hedge', [-72, 44], [-72, -98]).wall('hedge', [72, 44], [72, -98]).wall('hedge', [-72, -98], [72, -98]).done();
  for (const [x, z] of GUN_SPOTS) keep.push([x, z + 4.4, 2.4], [x, z, 3.6]);
  routeKit(G, { low: 2, earth: '#54452f', grass: '#3a4d24', keep })
    // the way in: hedges that hide one path from the next
    .wall('hedge', [-8, 24], [-48, 22]).wall('hedge', [-48, 22], [-47, -4]).wall('hedge', [-54, -14], [-38, -22]).wall('hedge', [-66, 4], [-58, 2]).wall('hedge', [-34, 12], [-34, -6]).wall('hedge', [-26, -24], [-14, -26])
    .wall('hedge', [16, 25], [50, 22]).wall('hedge', [50, 22], [49, 0]).wall('hedge', [40, -10], [53, -20]).wall('hedge', [60, -4], [68, -6]).wall('hedge', [32, 12], [30, -4]).wall('hedge', [16, -25], [28, -23])
    .wall('hedge', [-14, 14], [-14, -4]).wall('hedge', [13, 12], [13, -8]).wall('hedge', [-6, 24], [-2, 24])
    // behind the guns: a hedge with three gaps the far machine guns fire through
    .wall('hedge', [-70, -58], [-27, -58]).wall('hedge', [-19, -58], [-1, -58]).wall('hedge', [7, -58], [24, -58]).wall('hedge', [32, -58], [70, -58])
    // the ditch in the middle, the battery's trench, and the crawl trench to its west end
    .trench([[2, 18], [-5, 8], [4, -4], [-4, -16], [3, -26], [-1, -35]]).trench(MANOR_TRENCH).trench([[-62, -8], [-66, -20], [-59, -29]])
    .hole(-9, -12).hole(9, -14).hole(-8, -27).hole(9, -27).hole(56, 6).hole(-60, 14).hole(24, 2).hole(-24, 0).hole(-30, -14).hole(30, -14).done();
  // sandbags in front of the far machine guns, and round each big gun
  const bag = (x, z, a) => { for (const y of [0.2, 0.58]) parts.push([tf(new THREE.BoxGeometry(0.85, 0.38, 0.5), x, y, z, 0, a, 0), pick(['#7a6e52', '#867a5c'])]); };
  for (const [x, z] of MANOR_MGS) { for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI, bx = x + Math.cos(a) * 1.9, bz = z + Math.sin(a) * 1.9; bag(bx, bz, Math.PI / 2 - a); gridRect(bx, bz, 0.3, 0.3, 2); } }
  manorGuns.forEach((g, i) => {
    for (let k = 0; k <= 9; k++) { const a = Math.PI + k / 9 * Math.PI, bx = g.x + Math.cos(a) * 3.6, bz = g.z + Math.sin(a) * 3.6; bag(bx, bz, Math.PI / 2 - a); gridRect(bx, bz, 0.3, 0.3, 2); }
    // a 105 mm howitzer, pointing north-east toward the beach
    const L = [], o = '#5d5f4a', d = '#2b2c26';
    L.push([tf(new THREE.BoxGeometry(2.3, 1.15, 0.08), 0, 1.15, -0.35, -0.15, 0, 0), o], [tf(new THREE.BoxGeometry(0.6, 0.5, 1.2), 0, 0.95, 0.1), o]);
    for (const w of [-1, 1]) { L.push([tf(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 12), w * 1.1, 0.62, 0, 0, 0, Math.PI / 2), d], [tf(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 8), w * 1.12, 0.62, 0, 0, 0, Math.PI / 2), o], [tf(new THREE.BoxGeometry(0.16, 0.18, 3), w * 0.75, 0.35, 1.8, 0.12, w * 0.24, 0), o]); }
    const tube = new THREE.Group(); tube.position.set(0, 1.15, 0);
    tube.add(new THREE.Mesh(mergeColored([[tf(new THREE.CylinderGeometry(0.1, 0.13, 3, 9), 0, 0, -1.5, Math.PI / 2), d], [tf(new THREE.CylinderGeometry(0.16, 0.16, 0.35, 9), 0, 0, -3, Math.PI / 2), d], [tf(new THREE.BoxGeometry(0.4, 0.4, 0.7), 0, 0, 0.3), d]]), tColorMat)); tube.rotation.x = 0.32;
    g.g = new THREE.Group(); g.g.position.set(g.x, 0, g.z); g.g.rotation.y = -0.5; g.g.add(new THREE.Mesh(mergeColored(L), tColorMat), tube); g.tube = tube; G.add(g.g);
    gridRect(g.x, g.z, 1, 1, 1);
    for (let k = 0; k < 5; k++) parts.push([tf(new THREE.CylinderGeometry(0.07, 0.08, 0.5, 7), g.x + 2 + rand(-0.4, 0.4), 0.08, g.z + 2 + rand(-0.5, 0.5), 0, rand(0, 3), Math.PI / 2), '#8a7436']); // empty shell cases
    parts.push([tf(new THREE.BoxGeometry(1.1, 0.5, 0.7), g.x - 2.4, 0.25, g.z + 1.6, 0, 0.3, 0), '#4b4b34']);
  });
  // the camp table with the map on it
  parts.push([tf(new THREE.BoxGeometry(1.1, 0.07, 0.7), MAP_SPOT.x, 0.8, MAP_SPOT.z - 0.9), '#5a4630']); for (const dx of [-0.45, 0.45]) parts.push([tf(new THREE.BoxGeometry(0.07, 0.8, 0.6), MAP_SPOT.x + dx, 0.4, MAP_SPOT.z - 0.9), '#4a3a28']);
  manorMap = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.02, 0.5), new THREE.MeshLambertMaterial({ color: '#e6dcbc', emissive: '#4a4228' })); manorMap.position.set(MAP_SPOT.x, 0.85, MAP_SPOT.z - 0.9); G.add(manorMap);
  // the manor and its farm beyond the battery, with orchards and poplars out to the horizon
  const house = (x, z, w, h, d, c) => { parts.push([tf(new THREE.BoxGeometry(w, h, d), x, h / 2, z), c], [tf(new THREE.CylinderGeometry(0.02, 0.72, 1, 4, 1).rotateY(Math.PI / 4).scale(w, h * 0.55, d), x, h * 1.27, z), '#3c3a3e']); for (let k = -2; k <= 2; k++) for (const y of h > 6 ? [2, 5] : [1.8]) parts.push([tf(new THREE.BoxGeometry(0.9, 1.4, 0.06), x + k * w * 0.18, y, z + d / 2 + 0.03), '#1d1c1a']); };
  house(-30, -122, 26, 8, 10, '#a39a84'); house(-54, -114, 9, 5, 18, '#8f8772'); house(-4, -118, 10, 5, 9, '#948b76'); house(96, 0, 14, 5, 10, '#948b76'); house(-104, 20, 12, 6, 10, '#a39a84');
  for (let k = 0; k < 60; k++) { const a = rand(0, 6.28), r = rand(95, 260), x = Math.cos(a) * r, z = Math.sin(a) * r - 25; if (Math.abs(x + 30) < 32 && z < -100 && z > -135) continue; const h = rand(6, 13), pop = k % 3 === 0; parts.push([tf(new THREE.CylinderGeometry(0.2, 0.3, h * 0.5, 5), x, h * 0.25, z), '#4a3a28'], [tf(new THREE.IcosahedronGeometry(1, 0), x, h * 0.72, z, 0, k, 0, pop ? 1.6 : 3.2, pop ? h * 0.5 : 3, pop ? 1.6 : 3.2), pick(['#33481f', '#3d5426', '#2e411d'])]); }
  for (let k = -70; k <= 70; k += 11) for (const [x, z] of [[k, 45], [k + 4, -99], [-73, k * 0.95 - 27], [73, k * 0.95 - 27]]) { const h = rand(7, 11); parts.push([tf(new THREE.CylinderGeometry(0.2, 0.3, h * 0.7, 5), x, h * 0.35, z), '#4a3a28'], [tf(new THREE.IcosahedronGeometry(1, 0), x, h * 0.85, z, 0, k, 0, 2.8, 2.7, 2.8), '#33481f']); }
  G.add(new THREE.Mesh(mergeColored(parts), tColorMat));
  Object.assign(GRID, keepGrid);
}

/* ---------- Switching to this map and back ---------- */
function enterManor() {
  if (mapMode === 'manor') return;
  leaveBeach(); mapMode = 'manor';
  poolSprites = poolSprites || new Set([...smokePool.list, ...glowPool.list].map(p => p.sp));
  for (const o of scene.children) { if (!o.visible || o.isLight || o === camera || o === manorGroup || o === shadows || poolSprites.has(o) || o.geometry === tracerGeo) continue; o.visible = false; hiddenForManor.push(o); }
  manorGroup.visible = true;
  savedNormandy = { grid: { x0: GRID.x0, z0: GRID.z0, cs: GRID.cs, nx: GRID.nx, nz: GRID.nz, a: GRID.a }, hemi: [hemi.color.clone(), hemi.groundColor.clone()], moon: [moonLight.color.clone(), moonLight.position.clone()] };
  Object.assign(GRID, MANOR_GRID);
  scene.background.set('#a9b6bf'); scene.fog.color.set('#a9b6bf'); scene.fog.density = 0.0034;
  hemi.color.set('#ccd6dc'); hemi.groundColor.set('#5e6244'); hemi.intensity = 0.85; moonLight.color.set('#fff0d4'); moonLight.intensity = 0.75; moonLight.position.set(500, 420, -300);
}
function leaveManor() {
  if (mapMode !== 'manor') return;
  mapMode = 'normandy';
  for (const o of hiddenForManor) o.visible = true; hiddenForManor.length = 0; manorGroup.visible = false;
  Object.assign(GRID, savedNormandy.grid);
  hemi.color.copy(savedNormandy.hemi[0]); hemi.groundColor.copy(savedNormandy.hemi[1]); moonLight.color.copy(savedNormandy.moon[0]); moonLight.position.copy(savedNormandy.moon[1]);
  scene.fog.density = 0.00042; clearSoldiers(); clearPools(); groundFires.length = 0; mark.on = mark.always = false; setManorUse(null); manorPlaceT = -1; $('fbUse').classList.remove('show');
  applyDawn(0);
}

/* ---------- Starting ---------- */
const MANOR_SQUAD = [['Sgt. Cole', ''], ['Cpl. Whitaker', ''], ['Pvt. Sandoval', ''], ['Pvt. Brandt', '']];
function startManor(cp = 'manor') {
  startGlideIn(); initAudio(); lastPart = 'manor';
  if (document.pointerLockElement) document.exitPointerLock();
  buildManor(); clearSoldiers(); hideFootUI();
  for (const b of bullets) if (b.mesh) { b.mesh.visible = false; tracerPool.push(b.mesh); } bullets.length = 0;
  enterManor(); clearPools(); groundFires.length = 0; fireLights.forEach(l => { l.intensity = 0; }); flare.t = 0;
  mt = 0; shake = 0; hurt = 0; screenFlash = 0; flashScore = 0;
  clockAdd = 8 * 60 + (cp === 'manor' ? 30 : 50) - CONFIG.clockStart;
  Object.assign(player, { hp: GC.health, dead: false, hits: 0, invuln: 0 });
  const again = cp === 'manorGuns';
  if (!again) { Object.assign(foot, { score: 0, kills: 0, shots: 0, hits: 0, gotMap: false }); manorGuns.forEach(g => setGun(g, false)); }
  else { foot.score = foot.manorSaved ? foot.manorSaved.score : 0; foot.gotMap = foot.manorSaved ? foot.manorSaved.map : false; manorGuns.forEach((g, i) => setGun(g, foot.manorSaved ? foot.manorSaved.guns[i] : i < 2)); }
  manorMap.visible = !foot.gotMap; manorPlaceT = -1; setManorUse(null);
  phase = 'foot';
  Object.assign(foot, { stage: again ? 'mguns' : 'min', stageT: 0, checkpoint: cp, crouch: false, aim: 0, ammo: 8, spare: 72, nades: 4, reloadT: 0, fireCool: 0, kick: 0, nadeCool: 0, throwT: 0, hitDirs: [], deadT: 0, lastHit: -99, lastShot: -99, aimTouch: false, yaw: 0, pitch: 0, eye: 1.65, found: 4, jumpScore: 0, rush: again });
  if (again) { const live = manorGuns.find(g => !g.dead) || manorGuns[3]; player.pos.set(live.x, 0, -31); for (let r = 0; r < 8 && blocked(player.pos.x, player.pos.z); r += 0.5) player.pos.z = -31 + r; }
  else player.pos.set(MANOR_START.x, 0, MANOR_START.z);
  touchLook.yaw = touchLook.pitch = 0; look.yaw = look.pitch = 0; camera.fov = 70; camera.updateProjectionMatrix();
  MANOR_SQUAD.forEach(([name], k) => { const s = addSoldier(false, 'follow', player.pos.x - 3 + k * 2, player.pos.z + 3 + k % 2, { name, yaw: Math.PI, slot: k }); s.found = true; });
  if (!again) for (const [x, z] of [[-14, 27], [14, 28]]) { const s = addSoldier(false, 'hold', x, z, { yaw: Math.PI }); s.found = true; s.homeYaw = Math.PI; } // the covering party, firing over the hedge
  spawnManorGermans();
  $('phaseName').textContent = 'Brécourt Manor'; $('againBtn').textContent = 'Attack again';
  show(null); $('hud').classList.remove('hide'); $('status').style.display = 'none'; $('water').style.opacity = 0;
  $('fade').style.transition = 'opacity 1.2s'; $('fade').style.opacity = 1; setTimeout(() => { $('fade').style.opacity = 0; }, 80);
  rifleView.visible = true; setPrompt(null); actBtn.classList.remove('show'); $('fbCricket').style.display = 'none';
  document.body.classList.add('foot'); objective.style.display = 'block'; $('ammo').style.display = 'block';
  mark.on = false; mark.always = false;
  if (!again) {
    msg('Brécourt Manor · 6 June 1944', 3.5);
    $('hint').textContent = usingMouse ? 'Find your own way to the guns · C crouch behind banks and in trenches · E to blow up a gun' : 'Find your own way to the guns · CROUCH behind banks and in trenches · USE to blow up a gun';
  } else { msg('Finish the guns', 3); $('hint').textContent = ''; }
}
function spawnManorGermans() {
  const de = (role, x, z, yaw = 0, o = {}) => addSoldier(true, role, x, z, { yaw, ...o });
  MANOR_MGS.forEach(([x, z]) => de('mg', x, z - 0.6, 0, { crouch: true }));
  manorGuns.forEach((g, i) => { if (g.dead) return; de('defend', g.x - 1.9, g.z + 2.6, 0); de('defend', g.x + 2, g.z + 2.4, 0.3); });              // the gun crews
  if (foot.checkpoint === 'manor') {
    for (const [x, z] of [[-9, -12], [9, -14], [-8, -27], [9, -27], [-2, -21]]) de('defend', x, z, 0, { crouch: true });                                // the short way: five men dug in along the ditch
    de('defend', -60, 14, 0.6); de('defend', -64, -17, 0);                                                                                             // the long ways round: two men each
    de('defend', 56, 6, -0.6); de('patrol', 58, -14, 0, { wps: [V(58, 0, -14), V(62, 0, -26)] });
    for (const [x, z] of [[-46, -38], [-25, -38], [-4, -36], [26, -39.4], [46, -40]]) de('defend', x, z, 0);                                             // in the trench
  } else for (const [x, z] of [[-4, -36], [26, -39.4], [46, -40]]) de('defend', x, z, 0);
}
function setGun(g, dead) { g.dead = dead; g.fuse = -1; g.kick = 0; g.tube.rotation.x = dead ? -0.28 : 0.32; g.tube.rotation.z = dead ? 0.15 : 0; g.tube.position.z = 0; g.g.scale.y = dead ? 0.88 : 1; }
function setManorUse(kind) {
  if (kind === manorUseKind) return;
  manorUseKind = kind;
  if (kind) setPrompt(kind === 'map' ? 'TAKE THE MAP' : 'DROP THE CHARGE DOWN THE BARREL', usingMouse ? 'Press E' : 'Tap USE'); else if (manorPlaceT < 0) setPrompt(null);
  $('fbUse').classList.toggle('show', !!kind);
}
function manorUse() {
  if (manorUseKind === 'map') {
    foot.gotMap = true; manorMap.visible = false; foot.score += CB.scoring.map; setManorUse(null); noise(0.1, 'highpass', 2500, 0.2);
    msg('German map taken', 2); callout("Look at this. Every gun position they've got. Get that back to headquarters!", true, 'Sgt. Cole');
  } else if (manorUseKind === 'gun' && manorPlaceGun) {
    manorPlaceT = 0; setManorUse(null); $('fbUse').classList.remove('show'); setPrompt('SETTING THE CHARGE...', 'Stay by the gun', true); noise(0.3, 'bandpass', 400, 0.2);
  }
}

/* ---------- The mission ---------- */
function updateManorStage(dt) {
  foot.stageT += dt;
  const P = player.pos, left = manorGuns.filter(g => !g.dead).length;
  if (foot.stageT > 14 && $('hint').textContent) $('hint').textContent = '';
  for (const g of manorGuns) if (g.fuse >= 0 && (g.fuse -= dt) < 0) blowGun(g);
  if (foot.stage === 'min') {
    if (!foot.said1 && foot.stageT > 1.5) { foot.said1 = true; callout("Four guns past those hedges, and they're hitting the beach road. The ditch goes straight at them. They'll be watching it.", true, 'Sgt. Cole'); }
    if (foot.said1 && !foot.said2 && foot.stageT > 8) { foot.said2 = true; callout('There has to be a way round the sides. Look for gaps in the hedge.', true, 'Cpl. Whitaker'); }
    setObjective('Find a way through the hedgerows to the German guns');
    if (P.z < -27) { foot.stage = 'mguns'; foot.stageT = 0; foot.said1 = foot.said2 = false; msg('Into the trench!', 2); callout('Use the trench! Work your way along to each gun!', true, 'Sgt. Cole'); }
  } else if (foot.stage === 'mguns') {
    setObjective(left ? `Destroy the guns: ${left} of 4 still firing` : 'All four guns are silent');
    let kind = null; manorPlaceGun = manorPlaceT >= 0 ? manorPlaceGun : null;
    if (manorPlaceT < 0) {
      const g = manorGuns.find(q => !q.dead && q.fuse < 0 && Math.hypot(P.x - q.x, P.z - q.z) < 4.6);
      if (g) { manorPlaceGun = g; kind = 'gun'; }
      else if (!foot.gotMap && Math.hypot(P.x - MAP_SPOT.x, P.z - MAP_SPOT.z) < 1.8) kind = 'map';
      setManorUse(kind);
    } else {
      manorPlaceT += dt; $('cutFill').style.width = Math.min(100, manorPlaceT / CB.chargeTime * 100) + '%';
      if (Math.hypot(P.x - manorPlaceGun.x, P.z - manorPlaceGun.z) > 5) { manorPlaceT = -1; setPrompt(null); msg('Stay by the gun to set the charge', 1.6); }
      else if (manorPlaceT >= CB.chargeTime) { manorPlaceT = -1; setPrompt(null); manorPlaceGun.fuse = CB.fuseTime; callout('Fire in the hole!', true, 'You'); msg('Get clear!', 1.5); }
    }
    const near = manorGuns.filter(g => !g.dead).sort((a, b) => Math.hypot(P.x - a.x, P.z - a.z) - Math.hypot(P.x - b.x, P.z - b.z))[0];
    mark.on = !!near; if (near) { mark.p.set(near.x, 1.6, near.z + 2); mark.label = 'Gun'; }
    if (left <= 2 && !foot.rush && foot.checkpoint === 'manor') {
      foot.rush = true; foot.checkpoint = 'manorGuns'; foot.manorSaved = { score: foot.score, map: foot.gotMap, guns: manorGuns.map(g => g.dead) };
      foot.nades = Math.max(foot.nades, 3); foot.spare += 24;
      for (let k = 0; k < 4; k++) addSoldier(true, 'attack', 25 + k * 1.6, -72 - k * 2, { dest: V(24 + k * 3, 0, -51 + (k % 2) * 2), yaw: 0 }); // men run in from the manor
      callout("More of them coming through the hedge! Keep going, two guns left!", true, 'Cpl. Whitaker');
    }
    if (!left) {
      foot.stage = 'mout'; foot.stageT = 0; setManorUse(null); msg('The guns are silent!', 3);
      callout("That's all four! Machine guns are zeroing in. Pull back the way we came!", true, 'Sgt. Cole');
      mark.on = true; mark.always = false; mark.p.set(MANOR_START.x, 1.5, MANOR_START.z - 4); mark.label = 'Pull back';
    }
  } else if (foot.stage === 'mout') {
    setObjective(`Pull back to the hedge you started from${foot.gotMap ? ', with the map' : ''}`);
    if (P.z > 25) { foot.stage = 'mwon'; foot.stageT = 0; mark.on = false; foot.score += CB.scoring.out; msg('Back behind the hedge', 2.5); callout("Nobody's shelling that beach now. Good work.", true, 'Sgt. Cole'); }
  } else if (foot.stage === 'mwon') { setObjective('The battery is destroyed'); if (foot.stageT > 4.5) endManor(true); }
}
function blowGun(g) {
  g.fuse = -1; setGun(g, true); foot.score += CB.scoring.gun;
  explosion(V(g.x, 1.2, g.z), 7); addGroundFire(g.x, 0.8, g.z, 1.4, null);
  const d = Math.hypot(player.pos.x - g.x, player.pos.z - g.z); shake = Math.max(shake, 1.3 - d / 30); if (d < 14) muffle(clamp(1 - d / 14, 0.2, 1));
  if (d < 4) hitPlayerFoot((1 - d / 4) * 60, V(g.x, 0, g.z));
  for (const s of soldiers) if (s.de && s.alive && Math.hypot(s.pos.x - g.x, s.pos.z - g.z) < 5) killSoldier(s, true);
  const n = manorGuns.filter(q => !q.dead).length; msg(n ? `Gun destroyed! ${n} to go` : 'Gun destroyed!', 2.5);
}
function updateManorFrame(dt) {
  if (phase === 'paused' || phase === 'menu') return;
  mt += dt; player.invuln -= dt; shake = Math.max(0, shake - dt * 2);
  flashScore *= Math.exp(-dt * 8); flashLight.intensity *= Math.exp(-dt * 9);
  if (phase !== 'end') {
    if (phase === 'foot') { updateFoot(dt); if (phase === 'foot') { updateSoldiers(dt); updateNades(dt); } }
    else if (phase === 'footDead') { updateFootDead(dt); if (phase === 'footDead') updateSoldiers(dt); }
    for (const g of manorGuns) { // the guns firing at the beach
      g.kick = Math.max(0, g.kick - dt * 1.6); if (!g.dead) g.tube.position.z = g.kick * 0.7;
      if (g.dead || g.fuse >= 0 || (g.t -= dt) > 0) continue;
      const crew = soldiers.some(s => s.de && s.alive && Math.hypot(s.pos.x - g.x, s.pos.z - g.z) < 5); g.t = CB.gunEvery * rand(0.8, 1.3); if (!crew) continue; // nobody left to load it
      g.kick = 1; const m = g.tube.localToWorld(V(0, 0, -3.4)); lightFlash(m, 3); sndBoom(clamp(1 - Math.hypot(player.pos.x - g.x, player.pos.z - g.z) / 110, 0.2, 0.9), true);
      puff(glowPool, m, { life: 0.2, s0: 4, s1: 1, color: '#ffd27a' }); for (let k = 0; k < 4; k++) puff(smokePool, T1.copy(m).add(T2.set(rand(-1, 1), rand(0, 1), rand(-1, 1))), { life: rand(2, 4), s0: 1.2, s1: 4.5, color: '#b9b6ac', op: 0.6, vy: 0.8, vx: 1 });
      if (Math.hypot(player.pos.x - g.x, player.pos.z - g.z) < 25) shake = Math.max(shake, 0.4);
    }
    if ((ambT -= dt) <= 0) { ambT = rand(1.5, 4); sndBoom(rand(0.03, 0.08), true); } // the landings, a few miles off
    updateHUD(dt);
  }
  updateBullets(dt); updateFires(dt); updatePool(smokePool, dt); updatePool(glowPool, dt);
}
const MANOR_HISTORY = 'On the morning of 6 June 1944, First Lieutenant Dick Winters led a small party from Easy Company, 506th Parachute Infantry, against a German battery near Brécourt Manor that was shelling a causeway leading off Utah Beach. Outnumbered several times over, they fought from trench to trench and destroyed the guns one by one with explosives and grenades. A map found at the battery showed German gun positions across the area. The attack is still studied as a model of a small unit taking a fixed position. (The voices in this mission are invented.)';
function endManor(success) {
  phase = 'end'; document.exitPointerLock?.(); hideFootUI(); setManorUse(null); setPrompt(null); manorPlaceT = -1; $('fbUse').classList.remove('show');
  camera.fov = 70; camera.updateProjectionMatrix();
  const n = manorGuns.filter(g => g.dead).length, score = foot.score + (success ? Math.round(player.hp * CB.scoring.healthBonus) : 0);
  if (score > bestManor) { bestManor = score; try { localStorage.setItem('ww2-dday-manor-best', String(bestManor)); } catch (e) {} }
  $('endTitle').textContent = success ? 'The guns are silent' : 'Killed in action';
  $('endText').textContent = success ? 'Four guns wrecked, and the road off Utah Beach is open. You slip back through the hedgerows the way you came.' : n ? `You fell in the trenches with ${n} of the 4 guns destroyed.` : 'You were killed before you could reach the guns.';
  const acc = foot.shots ? Math.round(foot.hits / foot.shots * 100) : 0;
  $('endStats').innerHTML = [[score.toLocaleString(), 'Score'], [n + ' of 4', 'Guns destroyed'], [foot.gotMap ? 'Yes' : 'No', 'Map taken'], [foot.kills, 'Germans hit'], [acc + '%', 'Accuracy'], [bestManor.toLocaleString(), 'Best score']].map(([b, t]) => `<div><b>${b}</b><span>${t}</span></div>`).join('');
  $('endHistory').textContent = MANOR_HISTORY;
  $('endNext').textContent = success ? 'Coming next: Part 3, Omaha Beach.' : '';
  $('retryBtn').classList.toggle('hide', success); $('retryBtn').textContent = foot.checkpoint === 'manorGuns' ? 'Try again in the trench' : 'Try again from the hedge';
  $('hud').classList.add('hide'); setSound(0, 0); $('fade').style.transition = 'opacity 1.2s'; $('fade').style.opacity = 0.4;
  show('end'); showBest();
}
