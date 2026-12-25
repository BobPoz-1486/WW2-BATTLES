/* =====================================================================
   PART 3: THE LAST PUSH. January 1943: a snowy street, the square with
   the sniper (or the sewer under it), and the department store where the
   German headquarters surrenders in the basement.
   A straight route toward -z, like Part 1.
   ===================================================================== */
const CP3 = CONFIG.push;
const PUSH_CPS = ['snow', 'plaza', 'store', 'cellar'];
const PUSH_GRID = { x0: -40, z0: -260, cs: 1, nx: 80, nz: 310, a: null };
const pushGroup = new THREE.Group(); pushGroup.visible = false; scene.add(pushGroup);
const pushAmb = new THREE.AmbientLight('#8a8c94', 0.35); pushGroup.add(pushAmb);
const TRAM_NEST = { x: 2, z: -67 };                 // the machine gun behind the burnt tram
const STORE_NEST = { x: 0, z: -199 };               // the last machine gun in the store
const SNIPER_POS = V(24, 0, -174.6), SNIPER_ELEV = 12;
const MANHOLE = V(-24, 0, -97), SEWER_EXIT = V(-26, 0, -168);
const STAIRS_DOWN = V(12, 0, -203), CELLAR_START = V(12, 0, -217.5);
const CELLAR_Z = -212;                               // south of this is the basement
const T34_STOP = V(-4.5, 0, -28);
let pushBuilt = false;
const pushMGs = [makeMG(TRAM_NEST.x, TRAM_NEST.z, 0, false), makeMG(STORE_NEST.x, STORE_NEST.z, 0, false)];
for (const m of pushMGs) { m.flash.visible = false; mgs.push(m); }
const inCellar = () => mapMode === 'push' && player.pos.z < CELLAR_Z;

/* ---------- Building the street, the square and the store ---------- */
function buildPush() {
  if (pushBuilt) return; pushBuilt = true;
  PUSH_GRID.a = new Uint8Array(PUSH_GRID.nx * PUSH_GRID.nz);
  Object.assign(GRID, PUSH_GRID);
  const G = pushGroup, ruins = [], caps = [], walls = [], rub = [], wood = [], dark = [], metal = [];
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(800, 800).rotateX(-Math.PI / 2), lambert('#c9ccd2')); gr.position.set(0, 0, -100); G.add(gr); // snow
  // everything is blocked to start with; the route is opened up piece by piece
  cellsRect(-40, 40, -260, 50, 1);
  const ruin = (x, z, w, d, h) => { // a snowy ruin: jagged walls with snow on top
    const n = Math.max(1, Math.round(w / 4));
    for (let k = 0; k < n; k++) { const hh = h * rand(0.45, 1), cx = x - w / 2 + (k + 0.5) * w / n; ruins.push(tf(new THREE.BoxGeometry(w / n + 0.05, hh, d), cx, hh / 2, z)); caps.push(tf(new THREE.BoxGeometry(w / n + 0.1, 0.18, d + 0.1), cx, hh + 0.05, z)); }
  };
  // 1. the street (x -6..6, from z 40 to -90)
  cellsRect(-6, 6, -90, 40, 0);
  for (let z = 36; z > -92; z -= 8) { ruin(-10, z, 8, 8, rand(7, 13)); if (!(z < -34 && z > -82)) ruin(10, z, 8, 8, rand(7, 13)); }
  for (let z = 34; z > -92; z -= 6) dark.push(tf(new THREE.BoxGeometry(0.1, 1.3, 1.2), -5.98, rand(2.5, 4.5), z), tf(new THREE.BoxGeometry(0.1, 1.3, 1.2), 5.98, rand(2.5, 4.5), z)); // empty windows
  // the courtyard on the right: in at z -40, out behind the tram gun at z -76
  cellsRect(6, 20, -80, -34, 0); cellsRect(6, 7, -74, -40, 1); // its wall along the street
  for (const z of [-46, -58, -70]) ruin(22, z, 4, 12, rand(8, 12));
  ruin(13, -32, 14, 4, 9); ruin(13, -82, 14, 4, 9); ruin(6.5, -57, 1, 34, 5);
  for (const [x, z] of [[10, -50], [15, -62], [11, -68]]) { rub.push(tf(new THREE.DodecahedronGeometry(1.2, 0), x, 0.3, z, 0, rand(0, 3), 0, 1.5, 0.6, 1)); cellsRect(x - 1, x + 1, z - 0.6, z + 0.6, 3); }
  // the burnt tram across the left of the street, the gun behind it
  metal.push(tf(new THREE.BoxGeometry(5.6, 2.6, 9), -3, 1.6, -60), tf(new THREE.BoxGeometry(5.8, 0.2, 9.2), -3, 3, -60));
  caps.push(tf(new THREE.BoxGeometry(5.8, 0.15, 9.2), -3, 3.15, -60));
  cellsRect(-6, 0, -65, -55, 1);
  for (let k = 0; k <= 6; k++) { const a = Math.PI + k / 6 * Math.PI, bx = TRAM_NEST.x + Math.cos(a) * 1.8, bz = TRAM_NEST.z - Math.sin(a) * 1.8; for (const y of [0.22, 0.64]) rub.push(tf(new THREE.BoxGeometry(0.85, 0.42, 0.5), bx, y, bz, 0, a, 0)); cellsRect(bx - 0.4, bx + 0.4, bz - 0.4, bz + 0.4, 3); }
  for (const [x, z] of [[3, 20], [-3, 6], [4, -8], [-3, -20], [3, -38], [4, -50], [-3, -80]]) { rub.push(tf(new THREE.DodecahedronGeometry(1.3, 0), x, 0.25, z, 0, rand(0, 3), 0, 1.6, 0.6, 1)); caps.push(tf(new THREE.DodecahedronGeometry(1.0, 0), x, 0.55, z, 0, 0, 0, 1.6, 0.25, 1)); cellsRect(x - 1.3, x + 1.3, z - 0.7, z + 0.7, 3); }
  // the German strongpoint the T-34 blows apart: a ruin with a sandbagged window on the left
  dark.push(tf(new THREE.BoxGeometry(0.2, 1.6, 3), -5.95, 3.8, -50));
  // 2. the square (x -32..32, z -90..-177)
  cellsRect(-32, 32, -177, -90, 0);
  for (let x = -36; x <= 36; x += 9) if (Math.abs(x) > 8) ruin(x, -86, 9, 6, rand(6, 10)); // (leaving the gap where the street comes in)
  cellsRect(-6, 6, -91, -86, 0);
  for (let z = -95; z > -178; z -= 10) { ruin(-36, z, 8, 10, rand(8, 14)); ruin(36, z, 8, 10, rand(8, 14)); }
  { const f = []; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; f.push(tf(new THREE.BoxGeometry(1.3, 0.7, 0.4), Math.cos(a) * 3.2, 0.35, -130 + Math.sin(a) * 3.2, 0, -a, 0)); } walls.push(...f); cellsRect(-3.5, 3.5, -133.5, -126.5, 3); } // the fountain
  for (const [x, z] of [[-14, -104], [12, -108], [-22, -118], [20, -122], [-8, -140], [10, -138], [-20, -148], [22, -150], [-4, -156], [8, -160], [-14, -164], [16, -166], [-26, -132], [26, -104]]) {
    rub.push(tf(new THREE.DodecahedronGeometry(1.4, 0), x, 0.25, z, 0, rand(0, 3), 0, 1.6, 0.65, 1)); caps.push(tf(new THREE.DodecahedronGeometry(1.1, 0), x, 0.6, z, 0, 0, 0, 1.6, 0.25, 1)); cellsRect(x - 1.4, x + 1.4, z - 0.8, z + 0.8, 3);
  }
  // the manhole into the sewer, and where it comes up
  metal.push(tf(new THREE.CylinderGeometry(0.6, 0.6, 0.06, 12), MANHOLE.x, 0.03, MANHOLE.z), tf(new THREE.CylinderGeometry(0.6, 0.6, 0.06, 12), SEWER_EXIT.x + 1.2, 0.03, SEWER_EXIT.z));
  // the sniper's tower beside the store, with a little balcony
  walls.push(tf(new THREE.BoxGeometry(6, 18, 7), 24, 9, -178.5)); caps.push(tf(new THREE.BoxGeometry(6.2, 0.2, 7.2), 24, 18.1, -178.5));
  wood.push(tf(new THREE.BoxGeometry(2, 0.2, 1.2), SNIPER_POS.x, SNIPER_ELEV - 0.1, SNIPER_POS.z + 0.2)); dark.push(tf(new THREE.BoxGeometry(1.4, 2, 0.1), SNIPER_POS.x, SNIPER_ELEV + 1, -174.95));
  cellsRect(21, 28, -182, -175, 1);
  // 3. the department store: a big block, its shop windows smashed
  const SX = 18, SZ0 = -206, SZ1 = -177;
  walls.push(tf(new THREE.BoxGeometry(2 * SX, 14, 1), 0, 11, SZ1 - 0.5)); // the front above the shop windows
  for (const [a, b] of [[-18, -15], [-9, -2], [2, 9], [15, 18]]) walls.push(tf(new THREE.BoxGeometry(b - a, 4, 1), (a + b) / 2, 2, SZ1 - 0.5));
  for (const [a, b] of [[-15, -9], [9, 15]]) walls.push(tf(new THREE.BoxGeometry(b - a, 0.8, 1), (a + b) / 2, 0.4, SZ1 - 0.5)); // shop window sills
  walls.push(tf(new THREE.BoxGeometry(2 * SX, 18, 1), 0, 9, SZ0 + 0.5), tf(new THREE.BoxGeometry(1, 18, SZ1 - SZ0), -SX - 0.5, 9, (SZ0 + SZ1) / 2), tf(new THREE.BoxGeometry(1, 18, SZ1 - SZ0), SX + 0.5, 9, (SZ0 + SZ1) / 2));
  walls.push(tf(new THREE.BoxGeometry(2 * SX, 0.4, SZ1 - SZ0), 0, 4.2, (SZ0 + SZ1) / 2)); caps.push(tf(new THREE.BoxGeometry(2 * SX + 2, 0.3, SZ1 - SZ0 + 2), 0, 18.1, (SZ0 + SZ1) / 2));
  for (let y = 6; y < 17; y += 3.5) for (let x = -15; x <= 15; x += 5) dark.push(tf(new THREE.BoxGeometry(1.6, 1.8, 0.1), x, y, SZ1 + 0.02)); // upper windows
  cellsRect(-SX, SX, SZ0, SZ1, 0);
  cellsRect(-SX - 1, SX + 1, SZ1 - 1, SZ1, 1); cellsRect(-2, 2, SZ1 - 1, SZ1, 0); cellsRect(-15, -9, SZ1 - 1, SZ1, 3); cellsRect(9, 15, SZ1 - 1, SZ1, 3);
  cellsRect(-SX - 1, SX + 1, SZ0, SZ0 + 1, 1); cellsRect(-SX - 1, -SX, SZ0, SZ1, 1); cellsRect(SX, SX + 1, SZ0, SZ1, 1);
  for (const x of [-9, -4, 4, 9]) for (const z of [-185, -193]) { walls.push(tf(new THREE.BoxGeometry(1, 4, 1), x, 2, z)); cellsRect(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 1); } // pillars
  for (const [a, b, z] of [[-14, -7, -189], [7, 14, -189], [-3, 3, -196.5]]) { wood.push(tf(new THREE.BoxGeometry(b - a, 1, 0.8), (a + b) / 2, 0.5, z)); cellsRect(a, b, z - 0.5, z + 0.5, 3); } // shop counters
  walls.push(tf(new THREE.BoxGeometry(14, 4, 0.4), -11, 2, -201)); cellsRect(-18, -4, -201.5, -200.5, 1); // the back offices
  walls.push(tf(new THREE.BoxGeometry(4, 4, 0.4), 16, 2, -201)); cellsRect(14, 18, -201.5, -200.5, 1);
  dark.push(tf(new THREE.BoxGeometry(2.4, 0.05, 2), STAIRS_DOWN.x, 0.03, STAIRS_DOWN.z)); // the dark stairwell going down
  // 4. the basement (its own area south of the store, out of sight)
  const BX0 = -18, BX1 = 18, BZ0 = -250, BZ1 = -214, H = 2.8;
  cellsRect(BX0, BX1, BZ0, BZ1, 0);
  const bw = (x0, x1, z0, z1) => { walls.push(tf(new THREE.BoxGeometry(x1 - x0, H, z1 - z0), (x0 + x1) / 2, H / 2, (z0 + z1) / 2)); cellsRect(x0, x1, z0, z1, 1); };
  bw(BX0 - 1, BX1 + 1, BZ1, BZ1 + 1); bw(BX0 - 1, BX1 + 1, BZ0 - 1, BZ0); bw(BX0 - 1, BX0, BZ0, BZ1); bw(BX1, BX1 + 1, BZ0, BZ1);
  bw(8, 9, BZ0, -236); bw(8, 9, -234, -224); bw(8, 9, -222, BZ1);           // corridor wall, two doorways
  bw(BX0, -4, -230, -229); bw(-2, 8, -230, -229);                            // north room / south room
  bw(-8, -7, BZ0, -240); bw(-8, -7, -238, -230);                             // the headquarters room
  walls.push(tf(new THREE.BoxGeometry(BX1 - BX0 + 2, 0.3, BZ1 - BZ0 + 2), 0, H + 0.15, (BZ0 + BZ1) / 2)); // the ceiling
  for (const [x, z] of [[-3, -222], [4, -219], [0, -242], [-14, -236], [-11, -244], [13, -240]]) wood.push(tf(new THREE.BoxGeometry(rand(0.8, 1.6), 0.8, 0.7), x, 0.4, z, 0, rand(0, 3), 0)); // crates and tables
  wood.push(tf(new THREE.BoxGeometry(2.2, 0.8, 1.2), -13, 0.4, -239.5)); // the commander's table, with maps on it
  caps.push(tf(new THREE.BoxGeometry(1.6, 0.02, 1), -13, 0.82, -239.5));
  // the tram gun and store gun's sandbags are in "rub"; meshes:
  const snowMat = lambert('#e4e6ea');
  G.add(new THREE.Mesh(mergeGeos(ruins), lambert('#6a655e')), new THREE.Mesh(mergeGeos(caps), snowMat), new THREE.Mesh(mergeGeos(walls), lambert('#7a7268')),
    new THREE.Mesh(mergeGeos(rub), lambert('#6a6258')), new THREE.Mesh(mergeGeos(wood), lambert('#4a3a2a')), new THREE.Mesh(mergeGeos(dark), new THREE.MeshBasicMaterial({ color: '#141210' })),
    new THREE.Mesh(mergeGeos(metal), lambert('#3a3633')));
  // the city beyond
  const far = [], farCaps = [];
  for (let k = 0; k < 60; k++) { const x = rand(-300, 300), z = rand(-450, 150); if (Math.abs(x) < 45 && z > -260) continue; const w = rand(10, 30), h = rand(8, 26), d = rand(10, 25); far.push(tf(new THREE.BoxGeometry(w, h, d), x, h / 2, z)); farCaps.push(tf(new THREE.BoxGeometry(w + 0.3, 0.3, d + 0.3), x, h + 0.1, z)); }
  G.add(new THREE.Mesh(mergeGeos(far), lambert('#5e5a55')), new THREE.Mesh(mergeGeos(farCaps), snowMat));
  // a lamp hanging in the headquarters room
  const lamp = new THREE.PointLight('#ffcf80', 0.9, 11, 2); lamp.position.set(-12.5, 2.4, -240); G.add(lamp);
  const bulb = glowSprite('#ffd890', 0.8); bulb.position.copy(lamp.position); G.add(bulb);
  for (let k = 0; k < 10; k++) { const sm = glowSprite('#9a9a9a', rand(20, 40)); sm.material.opacity = 0.25; sm.material.blending = THREE.NormalBlending; sm.position.set(rand(-200, 200), rand(25, 45), rand(-350, 50)); G.add(sm); } // smoke drifting over the city
}

/* ---------- Falling snow (a cloud of points that follows you) ---------- */
const SNOW_BOX = 40;
const snowGeo = new THREE.BufferGeometry(), snowPos = new Float32Array(CP3.snowflakes * 3);
for (let i = 0; i < CP3.snowflakes; i++) { snowPos[i * 3] = rand(-SNOW_BOX, SNOW_BOX); snowPos[i * 3 + 1] = rand(0, 20); snowPos[i * 3 + 2] = rand(-SNOW_BOX, SNOW_BOX); }
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.09, transparent: true, opacity: 0.85, depthWrite: false }));
snow.frustumCulled = false; snow.visible = false; scene.add(snow);
function updateSnow(dt) {
  snow.visible = mapMode === 'push' && !inCellar() && (phase === 'foot' || phase === 'footDead');
  if (!snow.visible) return;
  const cx = camera.position.x, cz = camera.position.z, drift = Math.sin(mt * 0.3) * 0.6;
  for (let i = 0; i < CP3.snowflakes; i++) {
    const k = i * 3; snowPos[k + 1] -= dt * (1.2 + (i % 7) * 0.12); snowPos[k] += dt * drift;
    if (snowPos[k + 1] < 0) { snowPos[k + 1] = 20; snowPos[k] = cx + rand(-SNOW_BOX, SNOW_BOX); snowPos[k + 2] = cz + rand(-SNOW_BOX, SNOW_BOX); }
    if (Math.abs(snowPos[k] - cx) > SNOW_BOX) snowPos[k] = cx + rand(-SNOW_BOX, SNOW_BOX); // keep the snow around you as you walk
    if (Math.abs(snowPos[k + 2] - cz) > SNOW_BOX) snowPos[k + 2] = cz + rand(-SNOW_BOX, SNOW_BOX);
  }
  snowGeo.attributes.position.needsUpdate = true;
}

/* ---------- The torch, for the dark basement ---------- */
const torch = new THREE.SpotLight('#fff1d6', 0, 32, 0.5, 0.55, 1.4); torch.position.set(0.2, -0.2, 0); camera.add(torch);
const torchAim = new THREE.Object3D(); torchAim.position.set(0, -0.15, -5); camera.add(torchAim); torch.target = torchAim;
function setCellarLight(dark) { // in the basement only your torch, the lamp and the muzzle flashes light anything
  torch.intensity = dark ? 2.2 : 0;
  if (dark) { hemi.intensity = 0.06; moonLight.intensity = 0.03; pushAmb.intensity = 0.04; }
  else { applyDawn(foot.dawn); pushAmb.intensity = 0.35; }
}

/* ---------- The Soviet T-34 ---------- */
const t34Geo = mergeColored([
  [tf(new THREE.BoxGeometry(2.9, 1.0, 5.8), 0, 0.95, 0), '#4a5a3a'], [tf(new THREE.BoxGeometry(2.7, 0.5, 4.2), 0, 1.6, -0.2, -0.12, 0, 0), '#526240'],
  ...[-1, 1].map(s => [tf(new THREE.BoxGeometry(0.6, 0.95, 6.1), s * 1.5, 0.48, 0), '#1e1f1c']),
  ...[-1, 1].flatMap(s => [-2, -1, 0, 1, 2].map(z => [tf(new THREE.CylinderGeometry(0.4, 0.4, 0.15, 10).rotateZ(Math.PI / 2), s * 1.82, 0.45, z * 1.1), '#2a2b27'])),
  [tf(new THREE.BoxGeometry(2.8, 0.06, 5.9), 0, 1.47, 0), '#dfe2e6'], // snow on the hull
]);
const t34TurretGeo = mergeColored([[tf(new THREE.CylinderGeometry(0.95, 1.15, 0.8, 8), 0, 0.4, 0), '#526240'], [tf(new THREE.CylinderGeometry(0.08, 0.09, 3, 8).rotateX(Math.PI / 2), 0, 0.45, 2.3), '#2a2b27'],
  [tf(new THREE.CylinderGeometry(0.9, 1.0, 0.05, 8), 0, 0.82, 0), '#dfe2e6']]);
const t34 = { g: new THREE.Group(), turret: new THREE.Mesh(t34TurretGeo, tColorMat), state: 'off', pos: V(), t: 0, shots: 0, rumbleT: 0 };
t34.g.add(new THREE.Mesh(t34Geo, tColorMat), t34.turret); t34.turret.position.set(0, 1.85, 0.2); pushGroup.add(t34.g); t34.g.visible = false;
{ const star = new THREE.Mesh(new THREE.CircleGeometry(0.25, 5), new THREE.MeshBasicMaterial({ color: '#b02020' })); star.position.set(1.0, 0.4, 0); star.rotation.y = Math.PI / 2; t34.turret.add(star); } // a red star on the turret
function updateT34(dt) {
  if (t34.state === 'off') return;
  t34.t += dt;
  if (t34.state === 'drive') {
    const dz = T34_STOP.z - t34.pos.z, step = Math.min(Math.abs(dz), 4 * dt);
    t34.pos.z += Math.sign(dz) * step; t34.pos.x += (T34_STOP.x - t34.pos.x) * Math.min(1, dt);
    if ((t34.rumbleT -= dt) <= 0) { t34.rumbleT = 0.3; noiseAt(0.35, 'lowpass', 90, 0.8, t34.pos); }
    if (Math.random() < dt * 6) puff(smokePool, T1.copy(t34.pos).add(T2.set(0, 1, 3)), { life: 2, s0: 0.6, s1: 2, color: '#4a4846', op: 0.5, vy: 1 });
    if (Math.abs(dz) < 0.2) { t34.state = 'aim'; t34.t = 0; cellsRect(-6, -3, -31, -25, 2); }
  } else if (t34.state === 'aim') {
    t34.turret.rotation.y += (Math.atan2(-5.95 - t34.pos.x, -50 - t34.pos.z) - Math.PI - t34.turret.rotation.y) * Math.min(1, dt * 1.5); // turn toward the strongpoint (the hull faces -z)
    if (t34.t > 2.5 + t34.shots * 3 && t34.shots < CP3.t34Shots) { // fire
      t34.shots++;
      const a = t34.turret.rotation.y + Math.PI, mz = T1.set(t34.pos.x + Math.sin(a) * 3.8, 2.3, t34.pos.z + Math.cos(a) * 3.8);
      for (let i = 0; i < 4; i++) puff(glowPool, mz, { life: 0.2, s0: 3, s1: 1, color: '#ffd27a' });
      puff(smokePool, mz, { life: 2.5, s0: 2, s1: 6, color: '#7a7670', op: 0.6, vy: 0.5 }); noiseAt(1.6, 'lowpass', 180, 1.4, t34.pos); shake = Math.max(shake, 0.5);
      later(0.2, () => {
        explosion(V(-6, 3.8, -50), 8); for (let i = 0; i < 8; i++) puff(smokePool, T1.set(-6 + rand(-2, 1), rand(2, 6), -50 + rand(-2, 2)), { life: rand(3, 6), s0: 2, s1: 6, color: '#7a7066', op: 0.8, vy: 0.4 });
        for (const s of soldiers) if (s.de && s.alive && s.strong) killSoldier(s, false);
        if (t34.shots === 1) callout('Ha! Good shooting, tankers!', true, 'Pvt. Belov');
      });
    }
  }
  t34.g.position.copy(t34.pos); t34.g.rotation.y = Math.PI; // (driving toward -z)
}

/* ---------- Surrendering Germans ---------- */
function makeSurrender(s, walkTo, noShoot) { // hands up, rifle dropped
  s.role = 'surrender'; s.walkTo = walkTo || null; s.noShoot = !!noShoot; s.alerted = false; s.target = null; s.crouch = false;
  s.g.children[s.g.children.length - 1].visible = false; // (the rifle is the last part of the model)
}
function updateSurrender(s, dt) { // called for each German with his hands up
  if (s.walkTo) { moveSoldier(s, s.walkTo.x, s.walkTo.z, 1.3, dt, true); if (Math.hypot(s.walkTo.x - s.pos.x, s.walkTo.z - s.pos.z) < 0.5) { s.walkTo = null; s.yaw = s.homeYaw; } }
  animateSoldier(s, dt);
  if (s.general) { s.armL.rotation.set(0, 0, 0.1); s.armR.rotation.set(0, 0, -0.1); } // (the commander stands with his arms at his sides)
  else { s.armL.rotation.set(-2.9, 0, 0.25); s.armR.rotation.set(-2.9, 0, -0.25); }
  if (s.flag) s.flag.visible = true;
  if (s.gone2 && s.pos.z > 38) { s.alive = false; s.gone = true; s.g.visible = false; }
}
function addFlag(s) { // a white cloth on a stick
  const f = new THREE.Group(); const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 5), lambert('#5a4a34')); stick.position.y = 0.4; f.add(stick);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35), new THREE.MeshLambertMaterial({ color: '#f0f0ea', side: THREE.DoubleSide })); cloth.position.set(0.25, 0.8, 0); f.add(cloth);
  f.position.set(0, -0.55, 0); s.armR.add(f); s.flag = f;
}

/* ---------- The sniper in the tower ---------- */
const sniper = { s: null, aimT: 0, warned: false, glint: dot('#ffffff', 0.03, 0) };
sniper.glint.visible = false; scene.add(sniper.glint);
function updateSniper(dt) {
  const s = sniper.s;
  if (!s || !s.alive || phase !== 'foot') { sniper.glint.visible = false; sniper.aimT = 0; return; }
  const head = T3.set(s.pos.x, SNIPER_ELEV + 1.5, s.pos.z), d = Math.hypot(player.pos.x - s.pos.x, player.pos.z - s.pos.z);
  const sees = d < CP3.sniperRange && player.pos.z > -177 && player.pos.z > SNIPER_POS.z && !inCellar() && los(s.pos.x, s.pos.z, player.pos.x, player.pos.z);
  sniper.aimT = sees ? sniper.aimT + dt : Math.max(0, sniper.aimT - dt * 2);
  sniper.glint.position.copy(head);
  sniper.glint.visible = sniper.aimT > 0.4 && Math.sin(mt * 9) > -0.3; // the scope glints while he takes aim
  if (sniper.aimT > 0.4 && !foot.said.snipe) { foot.said.snipe = 1; callout('Sniper! In the tower by the store! Get down behind the rubble!', true, 'Sgt. Orlov'); }
  sniper.glint.material.opacity = clamp(sniper.aimT / CP3.sniperAim, 0.3, 1);
  if (sniper.aimT >= CP3.sniperAim) {
    sniper.aimT = rand(0, 0.6);
    puff(glowPool, head, { life: 0.12, s0: 1.2, s1: 0.4, color: '#ffd27a' }); noiseAt(0.4, 'lowpass', 600, 1.2, head);
    const chance = CP3.sniperHit * (foot.crouch ? (lowCoverNear(s.pos) ? 0.1 : 0.55) : 1) * (foot.speedNow > 4.5 ? 0.5 : 1);
    if (sniper.warned && Math.random() < chance) hitPlayerFoot(CP3.sniperDamage, s.pos); else sndCrack(); // (his first shot always misses: a warning)
    sniper.warned = true;
  }
}

/* ---------- Starting Part 3 (or a checkpoint in it) ---------- */
function startPush(cp) {
  boat.on = false; foot.part = 'push'; foot.stage = cp; foot.useBusy = false;
  timers.length = 0; t34.state = 'off'; t34.g.visible = false; t34.shots = 0; t34.turret.rotation.y = 0;
  cellsRect(-6, -3, -31, -25, 0); // (where the T-34 stops)
  applyDawn(0.95); scene.fog.density = 0.011; setCellarLight(false);
  fireLights.forEach(l => l.distance = 30);
  addGroundFire(-3, 3.2, -60, 1.4, fireLights[0]);   // the tram still smouldering
  addGroundFire(28, 0.3, -140, 1.6, null); addGroundFire(-30, 0.3, -110, 1.2, null);
  const at = { snow: [0, 34], plaza: [0, -86], store: [0, -170], cellar: [CELLAR_START.x, CELLAR_START.z] }[cp];
  clockAdd = { snow: 570, plaza: 580, store: 590, cellar: 596 }[cp]; // about 7 AM, 31 January 1943
  player.pos.set(at[0], 0, at[1]); foot.yaw = 0;
  if (cp !== 'cellar') spawnSquad(at[0], at[1]);
  else { spawnSquad(at[0], at[1] + 3); for (const s of soldiers) if (!s.de) s.pos.set(CELLAR_START.x + rand(-1, 1), 0, CELLAR_START.z + 1.5 + rand(0, 1)); }
  // the Germans along the way (only those still ahead of you)
  if (cp === 'snow') {
    for (const [x, z] of [[-4, -30], [4, -34], [-4.5, -44]]) deS('defend', x, z, { crouch: true });
    for (const [x, z] of [[-5.5, -48], [-5.5, -51.5]]) { const s = deS('defend', x, z); s.elev = 3.4; s.strong = true; } // in the strongpoint
    pushMGs[0].crew = deS('crew', TRAM_NEST.x, TRAM_NEST.z - 0.8, { crouch: true });
    for (const [x, z] of [[-3, -72], [4, -78], [14, -66]]) deS('defend', x, z);
  } else pushMGs[0].crew = null;
  if (cp === 'snow' || cp === 'plaza') {
    for (const [x, z] of [[-14, -151], [-4, -159], [8, -163], [16, -152], [-12, -166], [2, -170], [24, -165]]) deS('defend', x, z, { crouch: true }); // (none right by the sewer exit at x -26)
    sniper.warned = false; sniper.s = deS('sniper', SNIPER_POS.x, SNIPER_POS.z); sniper.s.elev = SNIPER_ELEV; sniper.s.crouch = false;
  } else sniper.s = null;
  if (cp !== 'cellar') {
    for (const [x, z] of [[-12, -186], [12, -187], [-6, -192], [6, -194], [-15, -198], [15, -197]]) deS('defend', x, z);
    pushMGs[1].crew = deS('crew', STORE_NEST.x, STORE_NEST.z - 0.6, { crouch: true });
  } else pushMGs[1].crew = null;
  spawnCellar();
  msg({ snow: 'Central Stalingrad · 31 January 1943', plaza: 'The square', store: 'The department store', cellar: 'The basement' }[cp], 3.5);
  if (cp === 'snow') setHint(usingMouse ? 'Some Germans will surrender: don\'t shoot men with their hands up · Q switches weapons' : 'Some Germans will surrender: don\'t shoot men with their hands up · SWAP switches weapons', 10);
  else setHint('', 0);
  if (cp === 'cellar') setCellarLight(true);
}
function spawnCellar() {
  for (const [x, z] of [[12, -232], [-2, -220], [4, -226], [0, -236], [-4, -245], [5, -242]]) deS('defend', x, z, { yaw: Math.PI / 2 });
  const gen = deS('defend', -13, -241.5, { yaw: 0 }); makeSurrender(gen, null, true); gen.general = true; gen.homeYaw = 0;
  gen.armL.rotation.set(0, 0, 0.1); gen.armR.rotation.set(0, 0, -0.1);
}
function pushCheckpoint(cp, text) {
  foot.stage = cp; foot.stageT = 0; foot.checkpoint = cp; resupply(); saved[cp] = snapshot();
  msg(text, 2.5); setTimeout(() => { if (phase === 'foot') msg('Belov hands you more ammo', 1.5); }, 2600);
}

/* ---------- Things you can use: the sewer, the stairs, the surrender ---------- */
function pushUseKind() {
  const P = player.pos, near = (v, r) => Math.hypot(P.x - v.x, P.z - v.z) < r;
  if (foot.useBusy) return null; // (in the middle of climbing down)
  if (foot.stage === 'plaza' && !foot.sewer && near(MANHOLE, 1.6)) return 'sewer';
  if (foot.stage === 'store' && near(STAIRS_DOWN, 1.8) && !storeLeft()) return 'down3';
  if (foot.stage === 'surrender') { const g = soldiers.find(s => s.general); if (g && near(g.pos, 2.6)) return 'accept'; }
  return null;
}
function pushUse(kind) {
  if (kind === 'sewer') {
    $('fade').style.transition = 'opacity .5s'; $('fade').style.opacity = 1; foot.runT += CP3.sewerTime; foot.sewer = true; foot.useBusy = true;
    noise(1.2, 'lowpass', 250, 0.4);
    setTimeout(() => {
      if (phase !== 'foot' && phase !== 'paused') return;
      foot.useBusy = false; player.pos.copy(SEWER_EXIT); foot.yaw = Math.PI / 2; // (facing along the German line)
      for (const s of soldiers) if (!s.de && s.alive) s.pos.set(SEWER_EXIT.x + rand(-1, 1), 0, SEWER_EXIT.z + rand(1, 3));
      $('fade').style.opacity = 0; msg(`Through the sewer (+${CP3.sewerTime} s)`, 2);
      callout("We're behind them! They're all looking the other way. Now!", true, 'Sgt. Orlov');
    }, 900);
  } else if (kind === 'down3') {
    foot.useBusy = true; $('fade').style.transition = 'opacity .4s'; $('fade').style.opacity = 1; noise(0.12, 'lowpass', 300, 0.25); noise(0.12, 'lowpass', 280, 0.25, 0.3);
    setTimeout(() => {
      foot.useBusy = false; player.pos.copy(CELLAR_START); foot.yaw = 0;
      for (const s of soldiers) if (!s.de && s.alive) s.pos.set(CELLAR_START.x + rand(-1, 1), 0, CELLAR_START.z + 1.5 + rand(0, 1));
      $('fade').style.opacity = 0; pushCheckpoint('cellar', 'The basement'); setCellarLight(true);
      callout("It's dark down here. Torches on. Their headquarters is down here somewhere.", true, 'Sgt. Orlov');
    }, 500);
  } else if (kind === 'accept') {
    foot.stage = 'won'; foot.stageT = 0; foot.score += CP3.scoring.surrender; mark.on = false;
    msg('The German commander surrenders', 3.5);
    callout('It\'s over. Tell them upstairs: the headquarters has surrendered.', true, 'Sgt. Orlov');
    const g = soldiers.find(s => s.general); if (g) { g.walkTo = V(-5, 0, -239); }
  }
}
const storeLeft = () => soldiers.filter(s => s.de && s.alive && s.role !== 'surrender' && s.role !== 'flee' && s.pos.z < -177 && s.pos.z > -207).length;
const cellarLeft = () => soldiers.filter(s => s.de && s.alive && s.role !== 'surrender' && s.pos.z < CELLAR_Z).length;

/* ---------- The stages of Part 3 ---------- */
function updatePushStage(dt) {
  const st = foot.stage, z = player.pos.z, S = CP3.scoring;
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); }
  updateT34(dt); updateSniper(dt);
  setUse(pushUseKind());
  const dark = inCellar(); if (dark !== !!foot.wasDark) { foot.wasDark = dark; setCellarLight(dark); }
  if (st === 'snow') {
    const gun = mgLive(pushMGs[0]);
    setObjective(gun ? 'Knock out the machine gun behind the tram' : `Push on to the square: ${Math.max(0, Math.round(z + 90))} m`);
    mark.on = true;
    if (gun) { mark.p.set(TRAM_NEST.x, 1.5, TRAM_NEST.z); mark.label = 'Machine gun'; } else { mark.p.set(0, 1.5, -90); mark.label = 'The square'; }
    say('a', 2, "This is it, brothers. They're surrounded and starving. One more push and Stalingrad is ours.");
    say('b', 9, "Machine gun in the old tram ahead. Go round through the courtyard on the right!");
    if (z < 10 && !foot.said.sur) { // Germans coming out with their hands up
      foot.said.sur = 1;
      for (const [x, zz] of [[-3, -20], [-1, -21], [1.5, -20.5]]) { const s = deS('defend', x, zz, { yaw: 0 }); makeSurrender(s, V(x, 0, 45), false); s.gone2 = true; }
      germanShout('Nicht schießen! Nicht schießen! Wir ergeben uns!');
      later(2.5, () => callout("Hold your fire! Those ones are giving up. Let them through.", true, 'Sgt. Orlov'));
    }
    if (z < -12 && t34.state === 'off') {
      t34.state = 'drive'; t34.pos.set(0, 0, 50); t34.g.visible = true; t34.t = 0;
      callout('One of ours! A T-34! Let it through!', true, 'Pvt. Akhmedov');
    }
    if (!gun && !foot.said.mg) { foot.said.mg = 1; foot.score += S.mg; msg('Machine gun silenced', 2); }
    if (z < -88) { pushCheckpoint('plaza', 'The square'); callout('The square. The store is on the far side. That tower by it... careful.', true, 'Sgt. Orlov'); }
  } else if (st === 'plaza') {
    const snip = sniper.s && sniper.s.alive;
    setObjective(snip ? 'Cross the square: kill the sniper in the tower, or go through the sewer (manhole on the left)' : `Cross the square to the store: ${Math.max(0, Math.round(z + 172))} m`);
    mark.on = true;
    if (snip && !foot.sewer) { mark.p.set(MANHOLE.x, 0.8, MANHOLE.z); mark.label = 'Sewer'; } else { mark.p.set(0, 1.5, -176); mark.label = 'The store'; }
    say('a', 3, "There's a manhole on the left. The sewer runs under the square, right behind their line!", 'Pvt. Belov');
    if (sniper.s && !sniper.s.alive && !foot.said.sn) { foot.said.sn = 1; foot.score += S.sniper; msg('Sniper killed', 2); callout('Got the sniper!', true, 'Pvt. Akhmedov'); }
    if (z < -172) { foot.score += S.plaza; pushCheckpoint('store', 'The department store'); callout("That's their headquarters. Clear the shop floor, then find the way down!", true, 'Sgt. Orlov'); }
  } else if (st === 'store') {
    const left = storeLeft(), gun = mgLive(pushMGs[1]);
    setObjective(left ? `Clear the shop floor: ${left} German${left === 1 ? '' : 's'} left` : 'Find the stairs down to the basement (back right)');
    mark.on = !left || z > -177;
    if (z > -177 && left) { mark.p.set(0, 1.5, -177); mark.label = 'Door'; } else { mark.p.set(STAIRS_DOWN.x, 1, STAIRS_DOWN.z); mark.label = 'Stairs down'; }
    if (!gun && !foot.said.mg2 && z < -150) { foot.said.mg2 = 1; foot.score += S.mg; msg('Machine gun silenced', 2); }
    if (!left && !foot.said.clr) { foot.said.clr = 1; foot.score += S.store; callout('Shop floor clear! The stairs to the basement, at the back on the right!', true, 'Sgt. Orlov'); }
  } else if (st === 'cellar') {
    const left = cellarLeft();
    setObjective(left ? `Clear the basement: ${left} German${left === 1 ? '' : 's'} left` : 'Find the German headquarters');
    mark.on = false;
    if (!left) {
      foot.stage = 'surrender'; foot.stageT = 0;
      const o = deS('defend', -9, -239, { yaw: Math.PI / 2 }); makeSurrender(o, V(-4, 0, -239), true); addFlag(o); o.officer = true;
      germanShout('Nicht schießen! Nicht schießen! Der General will sich ergeben!');
      later(2.5, () => callout("Hold your fire! A white flag! Their commander wants to surrender. Go in. You take it.", true, 'Sgt. Orlov'));
    }
  } else if (st === 'surrender') {
    setObjective('Go into the headquarters room and take the German commander\'s surrender');
    const g = soldiers.find(s => s.general);
    mark.on = !!g; if (g) { mark.p.set(g.pos.x, 2, g.pos.z); mark.label = 'German commander'; }
  } else if (st === 'won') {
    setObjective('Stalingrad is ours');
    if (foot.stageT > 7) endPart(true);
  }
}
