/* =====================================================================
   PART 3: THE COUNTERATTACK. Hold a hedgerow south-west of Carentan
   against three German attacks and their assault guns, with a bazooka,
   until American tanks arrive. (You face north, toward -z.)
   ===================================================================== */
const CG = CONFIG.gulch;
const GULCH_CPS = ['line', 'tank', 'wave3'];
const GULCH_GRID = { x0: -80, z0: -240, cs: 1, nx: 160, nz: 310, a: null };
const LANE_X = 30;                                   // the dirt lane the assault guns come down
const CRATE = V(-3, 0, 7), BAZ_SPOT = V(24.5, 0, 3.4); // the ammo crate, and where the bazooka team is
const gulchGroup = new THREE.Group(); gulchGroup.visible = false; scene.add(gulchGroup);
gulchGroup.add(new THREE.AmbientLight('#c8c4b8', 0.4)); // daylight
const gulchMGs = [], vehicles = [], rockets = [], gulchShells = [];
let gulchBuilt = false, stugGeo = null, shermanGeo = null, bazItem = null;
const burntMat = lambert('#2c2a27');

function buildGulch() {
  if (gulchBuilt) return; gulchBuilt = true;
  GULCH_GRID.a = new Uint8Array(GULCH_GRID.nx * GULCH_GRID.nz);
  const keep = { x0: GRID.x0, z0: GRID.z0, cs: GRID.cs, nx: GRID.nx, nz: GRID.nz, a: GRID.a };
  Object.assign(GRID, GULCH_GRID);
  const earth = [], green = [], bush = [], misc = [];
  // one stretch of hedgerow. along: 'x' (runs east-west at z = at) or 'z' (runs north-south at x = at)
  const stretch = (a, b, at, along, low) => {
    const len = b - a, mid = (a + b) / 2, place = (u, y, w, h, d) => along === 'x' ? [u, y, at, w, h, d] : [at, y, u, d, h, w];
    const box = (u, y, w, h, d, list) => { const [x, yy, z, sx, sy, sz] = place(u, y, w, h, d); list.push(tf(new THREE.BoxGeometry(sx, sy, sz), x, yy, z)); };
    box(mid, low ? 0.5 : 0.6, len, low ? 1.0 : 1.2, 2.4, earth);                   // the earth bank
    if (!low) box(mid, 2.3, len, 2.4, 1.8, green);                                    // the thick hedge on top
    for (let u = a + 1; u < b - 0.5; u += low ? 2.6 : 3.2) {                          // bushes (sparse on your own bank, so you can see over it)
      if (low && Math.random() < 0.55) continue;
      const r = low ? rand(0.5, 0.9) : rand(1.2, 1.8), [x, y, z] = place(u + rand(-0.5, 0.5), low ? 1.1 : rand(3, 3.6), 0, 0, 0);
      bush.push(tf(new THREE.IcosahedronGeometry(1, 0), x, y, z + (along === 'x' ? rand(-0.4, 0.4) : 0), 0, rand(0, 3), 0, r, r * 0.8, r));
      if (!low && Math.random() < 0.18) { const t = rand(3, 4.5); bush.push(tf(new THREE.IcosahedronGeometry(1, 0), x, rand(8, 11), z, 0, rand(0, 3), 0, t, t * 1.2, t)); misc.push([tf(new THREE.CylinderGeometry(0.25, 0.35, 8, 6), x, 4, z), '#3a3026']); }
    }
    if (along === 'x') cellsRect(Math.round(a), Math.round(b), Math.round(at) - 1, Math.round(at) + 1, low ? 2 : 1);
    else cellsRect(Math.round(at) - 1, Math.round(at) + 1, Math.round(a), Math.round(b), 1);
  };
  const hedge = (a, b, at, along, gaps, low) => { let u = a; for (const [g0, g1] of gaps) { if (g0 > u) stretch(u, g0, at, along, low); u = g1; } if (b > u) stretch(u, b, at, along, low); };
  hedge(-70, 70, 0, 'x', [[LANE_X - 4, LANE_X + 4]], true);                     // YOUR hedgerow: a low bank you can shoot over
  hedge(-70, 22, -90, 'x', [[-49, -41], [-18, -12]]);                           // the middle hedge
  hedge(-70, 70, -160, 'x', [[-43, -37], [-8, -2], [LANE_X - 4, LANE_X + 4], [47, 53]]); // the far hedge the Germans come from
  hedge(-70, 70, 55, 'x', [[LANE_X - 4, LANE_X + 4]]);                          // the hedge behind you
  hedge(-240, 70, -71, 'z', []); hedge(-240, 70, 71, 'z', []);                  // the sides of the field
  // haystacks and a burnt-out cart for cover in the field
  for (const [x, z] of [[-30, -55], [10, -62], [48, -30], [-52, -112]]) { misc.push([tf(new THREE.CylinderGeometry(1.3, 1.5, 1.9, 10), x, 0.95, z), '#a38c4e'], [tf(new THREE.ConeGeometry(1.4, 0.9, 10), x, 2.3, z), '#8f7a42']); cellsRect(x - 1, x + 1, z - 1, z + 1, 1); }
  misc.push([tf(new THREE.BoxGeometry(2.2, 0.8, 3.4), -50, 0.7, -30, 0.1, 0.4, 0.2), '#2c2620'], [tf(new THREE.CylinderGeometry(0.6, 0.6, 0.12, 10).rotateZ(Math.PI / 2), -51.2, 0.6, -29, 0, 0.4, 0), '#2c2620']); cellsRect(-52, -48, -32, -28, 1);
  // the ammo crate behind your hedge, and the farm beyond the far hedge
  misc.push([tf(new THREE.BoxGeometry(1.1, 0.6, 0.65), CRATE.x, 0.3, CRATE.z, 0, 0.3, 0), '#4d5232'], [tf(new THREE.BoxGeometry(0.9, 0.4, 0.5), CRATE.x + 0.9, 0.2, CRATE.z + 0.5, 0, -0.2, 0), '#5a5f3a']);
  misc.push([tf(new THREE.BoxGeometry(16, 7, 9), -25, 3.5, -205), '#8d8574'], [tf(new THREE.BoxGeometry(10, 5, 8), 25, 2.5, -215), '#7c7262']); cellsRect(-33, -17, -210, -200, 1); cellsRect(20, 30, -219, -211, 1);
  const roofs = [tf(new THREE.CylinderGeometry(1, 1, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), -25, 8.4, -205, 0, 0, 0, 16.5, 2.8, 5.6), tf(new THREE.CylinderGeometry(1, 1, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), 25, 6.2, -215, 0, 0, 0, 10.5, 2.4, 5)];
  // Carentan's church spire behind you
  misc.push([tf(new THREE.BoxGeometry(7, 20, 7), 20, 10, 420), '#7a7568'], [tf(new THREE.ConeGeometry(5, 14, 4), 20, 27, 420, 0, Math.PI / 4, 0), '#4a4440']);
  // ground: fields, with the dirt lane
  gulchGroup.add(new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), lambert('#566e3b')));
  gulchGroup.add(new THREE.Mesh(mergeGeos([tf(new THREE.PlaneGeometry(7, 600).rotateX(-Math.PI / 2), LANE_X, 0.02, -50), tf(new THREE.PlaneGeometry(120, 150).rotateX(-Math.PI / 2), 0, 0.01, 130), tf(new THREE.PlaneGeometry(140, 70).rotateX(-Math.PI / 2), 0, 0.01, -195)]), lambert('#6b5d42')));
  gulchGroup.add(new THREE.Mesh(mergeGeos(earth), lambert('#4f4433')), new THREE.Mesh(mergeGeos(green), lambert('#2b3c20')),
    new THREE.Mesh(mergeGeos(bush), new THREE.MeshLambertMaterial({ color: '#2f4424', flatShading: true })), new THREE.Mesh(mergeColored(misc), tColorMat),
    new THREE.Mesh(mergeGeos(roofs), new THREE.MeshLambertMaterial({ color: '#3d3531', flatShading: true })));
  for (let i = 0; i < 14; i++) { // clouds
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: '#a4a9ad', depthWrite: false, transparent: true, opacity: rand(0.3, 0.55) }));
    s.scale.set(rand(300, 500), rand(90, 140), 1); s.position.set(rand(-900, 900), rand(220, 320), rand(-1000, 600)); gulchGroup.add(s);
  }
  // the German machine-gun nest in front of the far hedge
  const nest = { x: 44, z: -150 }, bags = []; // on the open right side, where the middle hedge doesn't block its view
  for (let k = 0; k <= 8; k++) {
    const a = k / 8 * Math.PI, bx = nest.x + Math.cos(a) * 2.4, bz = nest.z + Math.sin(a) * 2.4;
    for (const y of [0.22, 0.64]) bags.push(tf(new THREE.BoxGeometry(0.95, 0.42, 0.55), bx, y, bz, 0, Math.PI / 2 - a, 0));
    cellsRect(Math.floor(bx), Math.floor(bx) + 1, Math.floor(bz), Math.floor(bz) + 1, 2);
  }
  gulchGroup.add(new THREE.Mesh(mergeGeos(bags), lambert('#7a6e52')));
  const flash = dot('#ffd27a', 0.016, 0); flash.position.set(nest.x, 1.0, nest.z + 2.6); gulchGroup.add(flash);
  gulchMGs.push({ pos: V(nest.x, 1.0, nest.z + 2.6), flash, t: 2, burst: 0, len: 1, fireT: 0, aim: V(), aimFrom: V(), aimTo: V(), kind: 'spot', victim: null, crew: null, home: nest });
  // the bazooka the team leaves behind when they're hit
  bazItem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 8).rotateZ(Math.PI / 2), lambert('#4b5130')); bazItem.position.set(BAZ_SPOT.x, 0.12, BAZ_SPOT.z); bazItem.visible = false; gulchGroup.add(bazItem);
  // the vehicles: a German StuG assault gun and an American Sherman tank (both built facing +z)
  const C = (geo, col) => [geo, col];
  stugGeo = mergeColored([
    C(tf(new THREE.BoxGeometry(0.6, 0.95, 6.1), -1.2, 0.48, 0), '#2b2a26'), C(tf(new THREE.BoxGeometry(0.6, 0.95, 6.1), 1.2, 0.48, 0), '#2b2a26'), // tracks
    C(tf(new THREE.BoxGeometry(2.3, 0.9, 5.6), 0, 1.15, 0), '#8f7d4f'),                       // hull
    C(tf(new THREE.BoxGeometry(2.9, 0.08, 5.4), 0, 1.0, 0), '#7d6d44'),                        // track guards
    C(tf(new THREE.BoxGeometry(2.4, 0.85, 3.4), 0, 2.0, -0.4), '#8f7d4f'),                     // the low fighting compartment
    C(tf(new THREE.BoxGeometry(2.0, 0.6, 1.0), 0, 1.9, 1.6, 0.6, 0, 0), '#8f7d4f'),             // sloped front plate
    C(tf(new THREE.BoxGeometry(0.75, 0.55, 0.5), 0, 2.0, 1.55), '#7d6d44'),                    // gun mantlet
    C(tf(new THREE.CylinderGeometry(0.075, 0.09, 2.8, 8).rotateX(Math.PI / 2), 0, 2.0, 3.1), '#6e6140'), // the long gun
    C(tf(new THREE.BoxGeometry(0.05, 0.5, 4.2), -1.5, 1.05, -0.2), '#7d6d44'), C(tf(new THREE.BoxGeometry(0.05, 0.5, 4.2), 1.5, 1.05, -0.2), '#7d6d44'), // side skirts
    C(tf(new THREE.BoxGeometry(1.2, 0.86, 1.4), -0.6, 2.01, -0.9), '#4d5a35'), C(tf(new THREE.BoxGeometry(0.9, 0.92, 1.1), 0.7, 1.15, 1.6), '#4d5a35'), // green camouflage
    C(tf(new THREE.BoxGeometry(0.5, 0.2, 0.5), 0.6, 2.5, -1.2), '#2b2a26'),                    // hatch
  ]);
  shermanGeo = mergeColored([
    C(tf(new THREE.BoxGeometry(0.6, 1.0, 5.8), -1.25, 0.5, 0), '#2b2a26'), C(tf(new THREE.BoxGeometry(0.6, 1.0, 5.8), 1.25, 0.5, 0), '#2b2a26'),
    C(tf(new THREE.BoxGeometry(2.6, 1.3, 5.4), 0, 1.4, -0.1), '#4b5130'),                      // hull
    C(tf(new THREE.BoxGeometry(2.5, 0.9, 1.4), 0, 1.6, 2.4, 0.9, 0, 0), '#4b5130'),             // sloped front
    C(tf(new THREE.CylinderGeometry(1.0, 1.1, 0.9, 10), 0, 2.5, -0.3), '#4b5130'),              // turret
    C(tf(new THREE.BoxGeometry(0.8, 0.5, 0.5), 0, 2.5, 0.75), '#454a2c'),                       // mantlet
    C(tf(new THREE.CylinderGeometry(0.06, 0.07, 2.3, 8).rotateX(Math.PI / 2), 0, 2.5, 2.1), '#3c4026'),
    C(tf(new THREE.CylinderGeometry(0.45, 0.45, 0.02, 5).rotateZ(Math.PI / 2), -1.31, 1.5, -0.3), '#e8e6dc'), C(tf(new THREE.CylinderGeometry(0.45, 0.45, 0.02, 5).rotateZ(Math.PI / 2), 1.31, 1.5, -0.3), '#e8e6dc'), // white stars
    C(tf(new THREE.BoxGeometry(0.6, 0.3, 0.6), 0.4, 3.05, -0.5), '#3c4026'),                    // commander's hatch
  ]);
  Object.assign(GRID, keep);
}

/* ---------- Your bazooka (seen in your hands) ---------- */
const bazookaView = new THREE.Group(); bazookaView.visible = false; camera.add(bazookaView);
const bazTip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 8).rotateX(-Math.PI / 2), lambert('#6a6a5a'));
{
  const olive = lambert('#4b5130'), dark = lambert('#2a2b27'), glove = lambert('#4a3f2e');
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); bazookaView.add(m); return m; };
  add(new THREE.CylinderGeometry(0.034, 0.034, 1.3, 10).rotateX(Math.PI / 2), olive, 0, -0.07, -0.6); // the tube
  add(new THREE.CylinderGeometry(0.05, 0.038, 0.14, 10).rotateX(Math.PI / 2), dark, 0, -0.07, -1.25);   // the flared muzzle
  add(new THREE.BoxGeometry(0.05, 0.07, 0.1), dark, 0, -0.12, -0.12);                                     // shoulder rest
  add(new THREE.BoxGeometry(0.03, 0.1, 0.04), dark, 0, -0.13, -0.42);                                  // grip
  add(new THREE.BoxGeometry(0.01, 0.045, 0.016), dark, -0.045, -0.035, -0.75);                              // the sight
  add(new THREE.BoxGeometry(0.06, 0.06, 0.09), glove, 0, -0.15, -0.42); add(new THREE.BoxGeometry(0.06, 0.06, 0.09), glove, 0.01, -0.11, -0.85);
  bazTip.position.set(0, -0.07, -1.34); bazookaView.add(bazTip);
}
const BAZ_HIP = V(0.26, -0.12, -0.05), BAZ_AIM = V(0.12, -0.065, 0);
function swapWeapon() {
  if (phase !== 'foot' || !foot.hasBazooka) return;
  foot.weapon = foot.weapon === 'rifle' ? 'bazooka' : 'rifle'; foot.reloadT = 0; foot.throwT = 0.5;
  noise(0.08, 'bandpass', 900, 0.2); msg(foot.weapon === 'bazooka' ? 'Bazooka' : 'Rifle', 1);
}
fbtn('fbSwap', () => swapWeapon());
addEventListener('keydown', e => { if (e.code === 'KeyQ' && !e.repeat) swapWeapon(); });
function reloadRocket() {
  if (foot.rocketLoaded || foot.rocketT > 0) return;
  if (foot.rockets <= 0) { msg('No rockets left! Get more from the ammo crate', 2); return; }
  foot.rocketT = CG.rocketReload; noise(0.08, 'bandpass', 1500, 0.2, 0.4); noise(0.1, 'bandpass', 900, 0.3, CG.rocketReload - 0.4);
}
function fireRocket() {
  if (!foot.rocketLoaded) { reloadRocket(); return; }
  foot.rocketLoaded = false; foot.fireCool = 0.8; foot.kick = 1.6; foot.lastShot = mt;
  camera.getWorldDirection(T1);
  const p = camera.position.clone().addScaledVector(T1, 1.0);
  noise(0.7, 'lowpass', 420, 0.9); noise(0.35, 'highpass', 1400, 0.45);
  puff(smokePool, T2.copy(camera.position).addScaledVector(T1, -1.6), { life: 1.6, s0: 1, s1: 3, color: '#b6b2a8', op: 0.7 }); // the backblast
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6).rotateX(Math.PI / 2), lambert('#5a5a4a'));
  mesh.position.copy(p); gulchGroup.add(mesh);
  rockets.push({ p, v: T1.clone().multiplyScalar(CG.rocketSpeed), life: 3, mesh });
  if (foot.rockets > 0) setTimeout(() => { if (phase === 'foot' && foot.weapon === 'bazooka') reloadRocket(); }, 500);
}
function updateRockets(dt) {
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i]; r.life -= dt; r.v.y -= 2.5 * dt;
    let hit = r.life <= 0 ? 'gone' : null;
    for (let k = 0; k < 4 && !hit; k++) { // small steps, so it can't skip through a vehicle
      r.p.addScaledVector(r.v, dt / 4);
      for (const v of vehicles) {
        if (!v.alive || v.kind !== 'stug') continue;
        const dx = r.p.x - v.pos.x, dz = r.p.z - v.pos.z, s = Math.sin(v.yaw), c = Math.cos(v.yaw);
        if (Math.abs(dx * c - dz * s) < 1.55 && Math.abs(dx * s + dz * c) < 3.2 && r.p.y < 2.5) {
          const sp = Math.hypot(r.v.x, r.v.z), head = (r.v.x * s + r.v.z * c) / sp; // -1 = straight into its front
          hit = 'stug'; damageStug(v, head < -0.7 ? 1 : 2, head < -0.7); break;
        }
      }
      if (!hit && (r.p.y < groundY(r.p.x, r.p.z) || (r.p.y < 3.5 && gridAt(r.p.x, r.p.z) === 1))) hit = 'ground';
    }
    if (hit) {
      gulchGroup.remove(r.mesh); rockets.splice(i, 1);
      if (hit !== 'gone') {
        explosion(r.p.clone(), 3); lightFlash(r.p, 1.5);
        for (const s of soldiers) if (s.alive && s.de && s.pos.distanceTo(T5.set(r.p.x, 0, r.p.z)) < 3.2) killSoldier(s, true);
      }
      continue;
    }
    r.mesh.position.copy(r.p); r.mesh.lookAt(T2.copy(r.p).add(r.v));
    puff(smokePool, r.p, { life: 0.9, s0: 0.25, s1: 0.9, color: '#c9c5ba', op: 0.6 }); puff(glowPool, r.p, { life: 0.06, s0: 0.35, s1: 0.1, color: '#ffb060' });
  }
}
function damageStug(v, dmg, frontal) {
  v.hp -= dmg;
  if (v.hp > 0) { msg(frontal ? "Hit! But the front armor held. Get a shot at its side!" : 'Hit!', 2.5); if (frontal) callout('Hit it in the side! The front is too thick!', true, 'Sgt. Hollis'); return; }
  v.alive = false; v.mesh.material = burntMat; foot.stugs++; foot.score += CG.scoring.stug;
  explosion(V(v.pos.x, 1.5, v.pos.z), 7); setTimeout(() => explosion(V(v.pos.x, 2.5, v.pos.z), 5), 400); shake = Math.max(shake, 1);
  addGroundFire(v.pos.x, 2.2, v.pos.z, 2.6, null);
  msg('Assault gun destroyed!', 2.5); callout(pick(["It's burning! Good shot!", 'Got it! Scratch one assault gun!']), true, 'Sgt. Hollis');
  for (const s of soldiers) if (s.de && s.alive && s.pos.distanceTo(v.pos) < 5) killSoldier(s, true);
}

/* ---------- Vehicles: moving, engine sounds, firing ---------- */
function makeVehicle(kind, path) {
  const mesh = new THREE.Mesh(kind === 'stug' ? stugGeo : shermanGeo, tColorMat); gulchGroup.add(mesh);
  const v = { kind, mesh, pos: V(path[0][0], 0, path[0][1]), yaw: Math.atan2(path[1][0] - path[0][0], path[1][1] - path[0][1]), path, pi: 1,
    hp: 2, alive: true, fireT: rand(2, 4), engT: rand(0, 0.3), shots: 0, moving: false };
  mesh.position.copy(v.pos); mesh.rotation.y = v.yaw;
  vehicles.push(v); return v;
}
function clearVehicles() {
  for (const v of vehicles) gulchGroup.remove(v.mesh); vehicles.length = 0;
  for (const r of rockets) gulchGroup.remove(r.mesh); rockets.length = 0; gulchShells.length = 0;
}
function updateVehicles(dt) {
  for (const v of vehicles) {
    if (!v.alive) { if (Math.random() < dt * 3) puff(smokePool, T1.set(v.pos.x, 2.5, v.pos.z), { life: 7, s0: 2, s1: 9, color: '#1a1816', op: 0.7, vx: 1.2, vy: 3 }); continue; }
    const w = v.path[v.pi]; v.moving = false;
    if (w) {
      const dx = w[0] - v.pos.x, dz = w[1] - v.pos.z, d = Math.hypot(dx, dz);
      let dy = Math.atan2(dx, dz) - v.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      v.yaw += clamp(dy, -0.6 * dt, 0.6 * dt);
      if (Math.abs(dy) < 0.5) { const sp = Math.min(d, (v.kind === 'stug' ? CG.stugSpeed : CG.shermanSpeed) * dt); v.pos.x += Math.sin(v.yaw) * sp; v.pos.z += Math.cos(v.yaw) * sp; v.moving = true; }
      if (d < 1.5) v.pi++;
    }
    if ((v.engT -= dt) <= 0) { v.engT = 0.35; noiseAt(0.5, 'lowpass', 75, v.moving ? 0.6 : 0.3, v.pos); if (v.moving && Math.random() < 0.6) noiseAt(0.05, 'bandpass', 1700, 0.15, v.pos); } // engine and squeaking tracks
    if (v.moving && Math.random() < dt * 4) puff(smokePool, T1.set(v.pos.x - Math.sin(v.yaw) * 3, 1.3, v.pos.z - Math.cos(v.yaw) * 3), { life: 2, s0: 0.8, s1: 2.5, color: '#3a3632', op: 0.5, vy: 1.2 }); // exhaust
    if (v.kind === 'stug') stugFire(v, dt); else shermanFire(v, dt);
    v.mesh.position.set(v.pos.x, v.moving ? Math.sin(mt * 9) * 0.015 : 0, v.pos.z); v.mesh.rotation.y = v.yaw;
  }
  for (let i = gulchShells.length - 1; i >= 0; i--) { const s = gulchShells[i]; if ((s.t -= dt) <= 0) { gulchShells.splice(i, 1); gulchShellHit(s); } }
}
function gunFlash(v) {
  const m = T1.set(v.pos.x + Math.sin(v.yaw) * 4.3, v.kind === 'stug' ? 2.0 : 2.5, v.pos.z + Math.cos(v.yaw) * 4.3);
  puff(glowPool, m, { life: 0.2, s0: 3, s1: 1, color: '#ffd27a' }); puff(smokePool, m, { life: 2.2, s0: 1.5, s1: 4.5, color: '#8a8478', op: 0.7, vy: 0.5 });
  lightFlash(m, 2); noiseAt(0.9, 'lowpass', 260, 1.3, m); noiseAt(0.12, 'highpass', 1200, 0.5, m);
}
function stugFire(v, dt) {
  const dP = Math.hypot(player.pos.x - v.pos.x, player.pos.z - v.pos.z);
  if (dP > 170 || (v.fireT -= dt) > 0) return;
  v.fireT = CG.stugFireEvery * rand(0.8, 1.25); v.shots++;
  const team = soldiers.filter(s => s.bazTeam && s.alive);
  let tx, tz, isTeam = false;
  if (team.length && dP < 140) { tx = team[0].pos.x + 0.6; tz = team[0].pos.z; isTeam = true; } // it goes for the bazooka team first
  else if (phase === 'foot' && Math.random() < CG.stugAimAtYou && los(v.pos.x, v.pos.z, player.pos.x, player.pos.z)) {
    const miss = rand(CG.stugMissMin, CG.stugMissMax), a = rand(0, Math.PI * 2); tx = player.pos.x + Math.cos(a) * miss; tz = player.pos.z + Math.sin(a) * miss;
  } else {
    const men = soldiers.filter(s => !s.de && s.alive && !s.name);
    const t = men.length ? pick(men) : null; tx = t ? t.pos.x + rand(-3, 3) : rand(-50, 50); tz = t ? t.pos.z + rand(-3, 3) : rand(-4, 8);
  }
  gunFlash(v);
  if (!isTeam && Math.random() < 0.35) callout(pick(['Get down! Assault gun!', "It's firing! Down!", 'Incoming!']), true, pick(['Cpl. Duarte', 'Pvt. Mercer']));
  gulchShells.push({ t: 0.35, x: tx, z: tz, team: isTeam, ours: false, from: v.pos.clone() });
}
function shermanFire(v, dt) {
  if (v.pos.z > 20) return; // not until they're through the hedge
  const targets = soldiers.filter(s => s.de && s.alive && s.pos.z < v.pos.z - 8 && s.pos.distanceTo(v.pos) < 250);
  if (targets.length && Math.random() < dt * 5) { // the bow machine gun
    const t = pick(targets); T2.set(t.pos.x - v.pos.x, 1 - 1.6, t.pos.z - v.pos.z).normalize();
    fireBullet(T1.set(v.pos.x + Math.sin(v.yaw) * 2.6, 1.6, v.pos.z + Math.cos(v.yaw) * 2.6), T2, 750, false); noiseAt(0.05, 'bandpass', 900, 0.4, v.pos);
  }
  if ((v.fireT -= dt) > 0 || !targets.length) return;
  v.fireT = CG.shermanFireEvery * rand(0.7, 1.3);
  const t = pick(targets); gunFlash(v);
  gulchShells.push({ t: 0.3, x: t.pos.x + rand(-1, 1), z: t.pos.z + rand(-1, 1), team: false, ours: true, from: v.pos.clone() });
}
function gulchShellHit(sh) {
  const d = Math.hypot(sh.x - player.pos.x, sh.z - player.pos.z);
  explosion(V(sh.x, 0.5, sh.z), 5); lightFlash(T1.set(sh.x, 1, sh.z), 2.5);
  if (d < 40) { shake = Math.max(shake, 1.3 - d / 40); if (d < 14) muffle(clamp(1 - d / 14, 0.2, 1)); }
  if (sh.team) { // the bazooka team is hit: their bazooka is yours now
    for (const s of soldiers) if (s.bazTeam && s.alive) killSoldier(s, false);
    foot.bazDrop = true; bazItem.visible = true;
    callout("Bazooka team's down! Somebody grab that bazooka! Go!", true, 'Sgt. Hollis');
    setHint(usingMouse ? 'Run to the bazooka (the orange marker) and press E' : 'Run to the bazooka (the orange marker) and tap USE', 10);
  }
  if (phase === 'foot' && d < 7) {
    const banked = player.pos.z > 0 && player.pos.z < 3.5 && sh.z < 0 && foot.crouch; // crouched behind the bank, the earth takes most of the blast
    hitPlayerFoot((1 - d / 7) * CG.stugDamage * (banked ? 0.35 : 1) * (sh.ours ? 0.5 : 1), V(sh.from.x, 0, sh.from.z));
  }
  for (const s of soldiers) if (s.alive && !s.name && Math.hypot(s.pos.x - sh.x, s.pos.z - sh.z) < (s.de ? 4 : 3)) killSoldier(s, false);
}

/* ---------- The German machine gun ---------- */
function gulchBurst(mg) {
  mg.len = mg.burst = rand(1, 2); mg.fireT = 0; mg.kind = 'spot'; mg.victim = null;
  const men = soldiers.filter(s => !s.de && s.alive && !s.name);
  if (phase === 'foot' && Math.random() < CG.mgAimChance && los(mg.pos.x, mg.pos.z, player.pos.x, player.pos.z)) { mg.aimTo.copy(player.pos); mg.kind = 'player'; }
  else if (men.length && Math.random() < 0.35) { mg.victim = pick(men); mg.aimTo.copy(mg.victim.pos); }
  else mg.aimTo.set(rand(-55, 55), 0, rand(-3, 1)); // raking your hedge
  mg.aimFrom.copy(mg.aimTo).add(T2.set(rand(-6, 6), 0, -rand(4, 12)));
}

/* ---------- German infantry attacks ---------- */
function startWave(n) {
  const count = CG['wave' + n];
  for (let k = 0; k < count; k++) {
    const x = rand(-60, 60), wps = [];
    if (x < 20) { // through a gap in the middle hedge
      const g = Math.abs(x + 45) < Math.abs(x + 15) ? -45 : -15;
      wps.push({ x: x * 0.7 + g * 0.3, z: rand(-125, -110) }, { x: g + rand(-1.5, 1.5), z: -97 }, { x: g + rand(-1.5, 1.5), z: -83 });
    } else wps.push({ x: x + rand(-5, 5), z: rand(-125, -105) }, { x: rand(24, 60), z: rand(-85, -70) });
    wps.push({ x: rand(-55, 58), z: rand(-62, -48) }, { x: rand(-55, 58), z: rand(-36, -24) });
    const s = addSoldier(true, 'advance', x, rand(-155, -150), { yaw: 0, wps }); s.wave = n; s.waitT = rand(0, 10); s.alerted = true;
  }
  if (n > 1) { const mg = gulchMGs[0]; if (!mg.crew || !mg.crew.alive) { mg.crew = addSoldier(true, 'crew', mg.home.x, mg.home.z - 0.8, { yaw: 0, crouch: true }); mg.crew.wave = 0; } } // a new crew takes over the gun
}
const waveLeft = n => soldiers.filter(s => s.de && s.alive && s.wave === n && s.role !== 'flee').length;
function waveFlee(n) { for (const s of soldiers) if (s.de && s.alive && (n === 'all' || s.wave === n)) { s.role = 'flee'; s.crouch = false; } }
function setHint(text, secs) { $('hint').textContent = text; foot.hintT = secs; }

/* ---------- Starting Part 3 ---------- */
function startGulch(cp) {
  applyDawn(1); scene.fog.density = 0.0034;
  clearVehicles();
  clockAdd = 24 * 60 + { line: 9 * 60 + 30, tank: 11 * 60 + 50, wave3: 14 * 60 + 10 }[cp] - CONFIG.clockStart; // 13 June
  Object.assign(foot, { weapon: cp === 'wave3' ? 'bazooka' : 'rifle', hasBazooka: cp === 'wave3', rockets: cp === 'wave3' ? CG.rockets - 1 : 0, rocketLoaded: cp === 'wave3', rocketT: 0, bazDrop: cp === 'wave3', hintT: 0, crateT: 0 });
  bazItem.visible = false;
  player.pos.set(4, 0, 2.2); foot.yaw = 0;
  for (const [name, x] of [['Sgt. Hollis', 9], ['Cpl. Duarte', -9], ['Pvt. Mercer', 15]]) { const s = addSoldier(false, 'hold', x, 1.8, { name, yaw: Math.PI }); s.found = true; s.crouch = true; }
  for (const x of [-52, -40, -30, -20, -2, 38, 47, 58]) { const s = addSoldier(false, 'hold', x + rand(-1, 1), 1.8, { yaw: Math.PI }); s.found = true; s.crouch = true; }
  if (cp !== 'wave3') for (const x of [BAZ_SPOT.x - 1.2, BAZ_SPOT.x + 1.2]) { const s = addSoldier(false, 'hold', x, 1.8, { yaw: Math.PI, name: 'Bazooka team' }); s.found = true; s.crouch = true; s.bazTeam = true; }
  const mg = gulchMGs[0]; mg.burst = 0; mg.t = 4; mg.crew = addSoldier(true, 'crew', mg.home.x, mg.home.z - 0.8, { yaw: 0, crouch: true }); mg.crew.wave = 0;
  foot.stage = cp; foot.stageT = 0; foot.checkpoint = cp;
  if (cp === 'line') {
    startWave(1); msg('South-west of Carentan · 13 June 1944', 3.5);
    setHint(usingMouse ? 'C crouch behind the bank for cover · stand up to shoot over it · E at the ammo crate behind you' : 'CROUCH behind the bank for cover · stand up to shoot over it · USE at the ammo crate behind you', 14);
  } else if (cp === 'tank') enterTank(true); else enterWave3(true);
}
function enterTank(fromCheckpoint) {
  foot.stage = 'tank'; foot.stageT = 0; foot.checkpoint = 'tank';
  if (!fromCheckpoint) saved.tank = snapshot();
  makeVehicle('stug', [[LANE_X, -235], [LANE_X, -160], [LANE_X, -50]]);
  startWave(2);
}
function enterWave3(fromCheckpoint) {
  foot.stage = 'wave3'; foot.stageT = 0; foot.checkpoint = 'wave3';
  if (!fromCheckpoint) saved.wave3 = snapshot();
  makeVehicle('stug', [[LANE_X, -235], [LANE_X, -160], [LANE_X, -60]]);
  makeVehicle('stug', [[-45, -235], [-45, -125], [-45, -84], [-36, -45]]);
  startWave(3);
  if (fromCheckpoint) setHint(usingMouse ? 'Q switches between rifle and bazooka · hit the assault guns in the side or back' : 'SWAP switches between rifle and bazooka · hit the assault guns in the side or back', 10);
}
function gulchUse(kind) {
  if (kind === 'bazooka') {
    foot.hasBazooka = true; foot.bazDrop = false; bazItem.visible = false;
    foot.rockets = CG.rockets - 1; foot.rocketLoaded = true; foot.weapon = 'bazooka'; foot.reloadT = 0;
    noise(0.1, 'bandpass', 900, 0.3); msg('Bazooka', 1.5);
    callout("Hit it in the side or the back! The front's too thick!", true, 'Sgt. Hollis');
    setHint(usingMouse ? 'Q switches between rifle and bazooka · right-click to aim · the rocket drops a little over distance' : 'SWAP switches between rifle and bazooka · AIM, then FIRE · the rocket drops a little over distance', 12);
  } else if (kind === 'ammo') {
    foot.spare = 64; foot.nades = 3; if (foot.hasBazooka) foot.rockets = CG.rockets - (foot.rocketLoaded ? 1 : 0);
    noise(0.1, 'bandpass', 700, 0.3); noise(0.08, 'bandpass', 1500, 0.2, 0.3); msg('Ammo taken', 1.5);
  }
}

/* ---------- Every frame of Part 3 ---------- */
let gulchSmokeT = 0;
function updateGulch(dt) {
  const st = foot.stage, S = CG.scoring;
  if (foot.hintT > 0 && (foot.hintT -= dt) <= 0) $('hint').textContent = '';
  updateVehicles(dt); updateRockets(dt);
  // the weapon in your hands
  if (foot.rocketT > 0 && (foot.rocketT -= dt) <= 0) { foot.rocketLoaded = true; foot.rockets--; }
  rifleView.visible = foot.weapon === 'rifle'; bazookaView.visible = foot.weapon === 'bazooka';
  bazTip.visible = foot.rocketLoaded;
  bazookaView.position.lerpVectors(BAZ_HIP, BAZ_AIM, foot.aim);
  bazookaView.position.y -= (foot.rocketT > 0 ? Math.sin(Math.min(1, 1 - foot.rocketT / CG.rocketReload) * Math.PI) * 0.3 : 0) + (foot.throwT > 0 ? 0.3 : 0);
  bazookaView.position.z += foot.kick * 0.08; bazookaView.rotation.x = foot.kick * 0.06;
  $('fbSwap').classList.toggle('show', foot.hasBazooka);
  // E / USE: pick up the bazooka, or take ammo from the crate
  const near = p => Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 2.6;
  const needAmmo = foot.spare < 64 || foot.nades < 3 || (foot.hasBazooka && foot.rockets + (foot.rocketLoaded ? 1 : 0) < CG.rockets);
  setUse(foot.bazDrop && !foot.hasBazooka && near(BAZ_SPOT) ? 'bazooka' : needAmmo && near(CRATE) ? 'ammo' : null);
  // the orange marker
  const stugs = vehicles.filter(v => v.kind === 'stug' && v.alive);
  const noRockets = foot.hasBazooka && !foot.rocketLoaded && foot.rocketT <= 0 && foot.rockets <= 0;
  mark.on = true;
  if (foot.bazDrop && !foot.hasBazooka) { mark.p.set(BAZ_SPOT.x, 1, BAZ_SPOT.z); mark.label = 'Bazooka'; }
  else if (stugs.length && noRockets) { mark.p.set(CRATE.x, 1, CRATE.z); mark.label = 'Ammo crate'; }
  else if (stugs.length) { const v = stugs.reduce((a, b) => a.pos.distanceTo(player.pos) < b.pos.distanceTo(player.pos) ? a : b); mark.p.set(v.pos.x, 3.4, v.pos.z); mark.label = 'Assault gun'; }
  else mark.on = false;
  if ((gulchSmokeT -= dt) <= 0) { gulchSmokeT = 0.6; puff(smokePool, T1.set(rand(-60, 60), 1, rand(-230, -170)), { life: 10, s0: 4, s1: 16, color: '#5a5650', op: 0.45, vx: 1.5, vy: 1.5 }); } // smoke drifting over the far fields
  // the stages
  if (st === 'line') {
    say('a', 1.5, "Here they come! Hold this hedgerow! Nobody falls back!");
    say('b', 9, "Pick your targets! Make every shot count!", 'Cpl. Duarte');
    const left = waveLeft(1);
    setObjective(`Hold the hedgerow: ${left} German${left === 1 ? '' : 's'} attacking`);
    if (foot.stageT > 12 && left <= CG.waveEndsAt) { waveFlee(1); foot.score += S.wave; msg('First attack beaten off!', 2.5); callout("They're pulling back! Reload, check your ammo!", true, 'Sgt. Hollis'); foot.stage = 'lull1'; foot.stageT = 0; }
  } else if (st === 'lull1') {
    setObjective('Get ready. Restock at the ammo crate behind you');
    if (foot.stageT > 7) enterTank(false);
  } else if (st === 'tank') {
    say('a', 2, "Listen... tracks! Assault gun, coming down the lane!", 'Pvt. Mercer');
    say('b', 6, 'Bazooka team! Wait till it gets close!');
    const v = vehicles.find(v => v.kind === 'stug');
    setObjective(!foot.bazDrop && !foot.hasBazooka ? 'Hold the line. The bazooka team will take the assault gun' : !foot.hasBazooka ? 'Grab the bazooka!' : v && v.alive ? 'Knock out the assault gun. Hit it in the side or the back' : `Beat off the attack: ${waveLeft(2)} Germans left`);
    if (v && !v.alive && waveLeft(2) <= CG.waveEndsAt) { waveFlee(2); foot.score += S.wave; msg('Second attack beaten off!', 2.5); callout("They're falling back again! Get more rockets, they'll be back!", true, 'Sgt. Hollis'); foot.stage = 'lull2'; foot.stageT = 0; }
  } else if (st === 'lull2') {
    setObjective('Get ready. Restock at the ammo crate behind you');
    if (foot.stageT > 7) enterWave3(false);
  } else if (st === 'wave3') {
    say('a', 2, "Two of them this time! One on the lane, one on the left!");
    say('b', 9, "We can't hold much longer! Where's that armor?", 'Cpl. Duarte');
    setObjective(stugs.length ? `Knock out the assault guns: ${stugs.length} left` : 'Hold on!');
    if (!stugs.length) {
      foot.stage = 'armor'; foot.stageT = 0;
      makeVehicle('sherman', [[LANE_X, 95], [LANE_X, -12], [38, -32]]);
      makeVehicle('sherman', [[LANE_X, 112], [LANE_X, -12], [10, -58]]);
      makeVehicle('sherman', [[LANE_X, 129], [LANE_X, -12], [52, -62]]);
    }
  } else if (st === 'armor') {
    say('a', 1, "Listen! Engines! Behind us!", 'Cpl. Duarte');
    say('b', 4, "Those are Shermans! The 2nd Armored's here!");
    setObjective('The tanks are here! Keep firing!');
    if (foot.stageT > 9 && !foot.said.flee) { foot.said.flee = 1; waveFlee('all'); germanLineT = 0; germanShout('Panzer! Amerikanische Panzer! Zurück!'); }
    if (foot.stageT > 9 && (soldiers.every(s => !s.de || !s.alive) || foot.stageT > 30)) {
      foot.stage = 'won'; foot.stageT = 0; foot.score += S.held;
      msg('The line held!', 3); callout("They're running! We held! By God, we held!", true, 'Sgt. Hollis');
    }
  } else if (st === 'won') {
    setObjective('The line held!');
    if (foot.stageT > 6) endPart(true);
  }
}
