/* =====================================================================
   PART 3: CHRISTMAS DAY. 25 December 1944, before dawn: German tanks and
   infantry in white snow suits break into the line by a farm village.
   Get a bazooka at the command post, let the tanks roll past the woods
   and hit them in the side. Then 26 December: clear the German roadblock
   on the southern road so Patton's tanks can break through.
   The village street runs east-west at z 20; the Germans come from the
   north (-z); the road to the south (+z) is where the relief comes from.
   ===================================================================== */
const CX = CONFIG.xmas;
const XMAS_CPS = ['village', 'tanks', 'linkup'];
const XMAS_GRID = { x0: -110, z0: -200, cs: 1, nx: 220, nz: 400, a: new Uint8Array(220 * 400) };
const xmasGroup = new THREE.Group(); xmasGroup.visible = false; scene.add(xmasGroup);
const CP_SPOT = V(-42, 0, 25.5);       // the command post door, where you get the bazooka
const WOODS_X = 10;                     // the woods along the east side of the fields begin here
const XMAS_HOLES = [[7, -26], [7, -42], [7, -58], [7, -74], [7, -90], [7, -106]];
const ROCKET_CART = V(8.6, 0, -15);     // a handcart of bazooka rockets at the corner of the woods
const BLOCK_Z = 122;                    // the German roadblock on the southern road
let xmasBuilt = false;

/* ---------- Germans in white snow suits ---------- */
const DEW = { ...DEC, uni: '#d6dad7', helm: '#c9cdca', bread: '#b4b8b2' };
SG.dew = { body: [soldierBody(true, DEC.skin, DEW)],
  arm: mergeColored([[tf(new THREE.CylinderGeometry(0.056, 0.048, 0.56, 7), 0, -0.28, 0), DEW.uni], [tf(new THREE.SphereGeometry(0.048, 6, 5), 0, -0.6, 0), DEC.skin]]),
  thigh: mergeColored([[tf(new THREE.CylinderGeometry(0.085, 0.07, 0.44, 7), 0, -0.22, 0), DEW.uni]]), shin: SG.de.shin };
const deW = (role, x, z, o = {}) => deS(role, x, z, { white: true, ...o });

/* ---------- Building the village, the fields, the woods and the southern road ---------- */
function buildXmas() {
  if (xmasBuilt) return; xmasBuilt = true;
  Object.assign(GRID, XMAS_GRID);
  const G = xmasGroup, parts = [], dark = [];
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(800, 800).rotateX(-Math.PI / 2), lambert('#dde2e8')); gr.position.set(0, 0, 0); G.add(gr);
  const pine = (x, z, s = 1) => {
    const h = rand(8, 13) * s;
    parts.push([tf(new THREE.CylinderGeometry(0.12 * s, 0.22 * s, h, 5), x, h / 2, z), '#3e3228']);
    for (let k = 0; k < 3; k++) { const y = h * (0.42 + k * 0.2), r = (2.1 - k * 0.55) * s, ch = h * 0.34; parts.push([tf(new THREE.ConeGeometry(r, ch, 6), x, y, z, 0, rand(0, 3), 0), '#24321f'], [tf(new THREE.ConeGeometry(r * 0.78, ch * 0.45, 6), x, y + ch * 0.18, z, 0, rand(0, 3), 0), '#e8ecef']); }
  };
  // the edges of the world: woods all round, the woods strip east of the fields, the woods each side of the southern road
  cellsRect(-110, 110, -200, -178, 1); cellsRect(-110, -88, -200, 200, 1); cellsRect(88, 110, -200, 200, 1);
  cellsRect(WOODS_X, 88, -178, -6, 1);                       // the woods east of the fields (you fight from their edge)
  cellsRect(-88, -13, 42, 200, 1); cellsRect(13, 88, 42, 200, 1); // the southern road runs between woods
  for (let z = -176; z < -6; z += 2.6) for (let x = WOODS_X + 1; x < 40; x += 2.6) if (x < WOODS_X + 8 || Math.random() < 0.3) pine(x + rand(-0.8, 0.8), z + rand(-0.8, 0.8), rand(0.85, 1.15));
  for (let x = -86; x < 86; x += 2.6) for (let z = -178; z > -198; z -= 3) if (z > -184 || Math.random() < 0.3) pine(x + rand(-1, 1), z + rand(-1, 1));
  for (const s of [-1, 1]) for (let z = 44; z < 200; z += 2.6) for (let d = 0; d < 14; d += 2.6) if (d < 6 || Math.random() < 0.3) pine(s * (14 + d) + rand(-0.8, 0.8), z + rand(-0.8, 0.8), rand(0.85, 1.1));
  for (const s of [-1, 1]) for (let z = -176; z < 40; z += 3) pine(s * 87 + rand(-1, 1), z);
  // the village: stone farmhouses and barns along the street, with lanes between them out to the fields
  const house = (x, z, w, d, h, col, roof, burnt) => {
    parts.push([tf(new THREE.BoxGeometry(w, h, d), x, h / 2, z), col]);
    if (!burnt) parts.push([tf(new THREE.CylinderGeometry(0.01, w * 0.72, 3, 4, 1).rotateY(Math.PI / 4).scale(1, 1, d / w), x, h + 1.5, z), roof], [tf(new THREE.CylinderGeometry(0.01, w * 0.74, 2.2, 4, 1).rotateY(Math.PI / 4).scale(1, 1, d / w), x, h + 1.95, z), '#eef1f4']);
    const fz = z < 20 ? z + d / 2 + 0.03 : z - d / 2 - 0.03; // windows on the street side
    for (let k = -1; k <= 1; k += 2) dark.push(tf(new THREE.BoxGeometry(1, 1.2, 0.05), x + k * w * 0.28, h * 0.62, fz));
    dark.push(tf(new THREE.BoxGeometry(1.1, 2, 0.05), x, 1, fz));
    cellsRect(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 1);
  };
  const NORTH = [[50, 10, 10, 9, 6], [36, 8, 9, 10, 5.5], [8, 9, 12, 9, 6.5], [-8, 10, 9, 9, 6], [-28, 9, 11, 9, 6], [-48, 10, 10, 9, 6]];
  const SOUTH = [[52, 31, 9, 9, 6], [36, 32, 11, 9, 6.5], [18, 31, 9, 8, 6], [-14, 32, 10, 9, 6], [-28, 31, 9, 8, 5.5], [-42, 32, 11, 9, 7]];
  NORTH.forEach(([x, z, w, d, h], i) => house(x, z, w, d, h, i % 2 ? '#7a7468' : '#6e6a62', '#5a3a30', false));
  SOUTH.forEach(([x, z, w, d, h], i) => house(x, z, w, d, h, i % 2 ? '#7a7468' : '#827a6c', '#4e3a32', false));
  // two burning barns (wooden, one side open)
  for (const [x, z] of [[22, 8], [-20, 33]]) { parts.push([tf(new THREE.BoxGeometry(9, 4.5, 7), x, 2.25, z), '#3a2c22'], [tf(new THREE.BoxGeometry(9.4, 0.3, 7.4), x, 4.6, z, 0, 0, 0.12), '#1e1a18']); cellsRect(x - 4.5, x + 4.5, z - 3.5, z + 3.5, 1); }
  // the command post: sandbags by the door and a radio aerial
  for (let k = -2; k <= 2; k++) parts.push([tf(new THREE.BoxGeometry(0.7, 0.35, 0.45), CP_SPOT.x + k * 0.72, 0.18 + (k % 2 ? 0.35 : 0), CP_SPOT.z + 1.2), '#8a7a58']);
  parts.push([tf(new THREE.CylinderGeometry(0.02, 0.02, 7, 4), CP_SPOT.x + 4, 9.5, CP_SPOT.z + 4), '#2a2a28']);
  // stone walls and a few carts along the street (low cover)
  for (const [x0, x1, z] of [[-60, -54, 15], [56, 64, 25], [57, 63, 15], [26, 30, 25]]) { parts.push([tf(new THREE.BoxGeometry(x1 - x0, 1, 0.6), (x0 + x1) / 2, 0.5, z), '#6a665e'], [tf(new THREE.BoxGeometry(x1 - x0, 0.1, 0.65), (x0 + x1) / 2, 1.03, z), '#eef1f4']); cellsRect(x0, x1, z - 0.3, z + 0.3, 3); }
  for (const [x, z] of [[40, 17], [-34, 23]]) { parts.push([tf(new THREE.BoxGeometry(2.6, 0.9, 1.5), x, 0.9, z), '#4a3a2a'], ...[-1, 1].map(s => [tf(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 10).rotateX(Math.PI / 2), x, 0.55, z + s * 0.8), '#2a2420'])); cellsRect(x - 1.3, x + 1.3, z - 0.8, z + 0.8, 3); }
  // the edge of the woods: a ditch line of foxholes, logs, and the rocket cart
  for (const [x, z] of XMAS_HOLES) {
    dark.push(tf(new THREE.CircleGeometry(0.95, 10).rotateX(-Math.PI / 2), x, 0.02, z));
    for (let k = 0; k < 9; k++) { const a = Math.PI + Math.PI * (-0.65 + k / 8 * 1.3), px = x + Math.cos(a) * 1.45, pz = z + Math.sin(a) * 1.45; parts.push([tf(new THREE.DodecahedronGeometry(0.55, 0), px, 0.15, pz, 0, rand(0, 3), 0, 1.3, 0.55, 1), '#4e4034'], [tf(new THREE.DodecahedronGeometry(0.45, 0), px, 0.38, pz, 0, rand(0, 3), 0, 1.3, 0.3, 1), '#e4e8ec']); }
  }
  for (const z of [-34, -50, -66, -82, -98]) { parts.push([tf(new THREE.CylinderGeometry(0.3, 0.3, 4, 7).rotateX(Math.PI / 2), 5.5, 0.3, z), '#4a3a2c']); cellsRect(5, 6, z - 2, z + 2, 3); }
  parts.push([tf(new THREE.BoxGeometry(1.2, 0.6, 1.8), ROCKET_CART.x + 1, 0.7, ROCKET_CART.z), '#4d5238'], [tf(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 10).rotateZ(Math.PI / 2), ROCKET_CART.x + 1.65, 0.4, ROCKET_CART.z), '#2a2420']);
  for (let k = 0; k < 4; k++) parts.push([tf(new THREE.BoxGeometry(0.25, 0.25, 0.9), ROCKET_CART.x + 0.75 + (k % 2) * 0.3, 1.1 + Math.floor(k / 2) * 0.26, ROCKET_CART.z), '#5a5a3a']);
  cellsRect(ROCKET_CART.x + 0.4, ROCKET_CART.x + 1.6, ROCKET_CART.z - 0.9, ROCKET_CART.z + 0.9, 1);
  // haystacks and a few lone trees out in the fields
  for (const [x, z] of [[-30, -60], [-60, -95], [-18, -120], [-48, -40], [-70, -150]]) { parts.push([tf(new THREE.CylinderGeometry(1.6, 2, 2.6, 8), x, 1.3, z), '#8a7448'], [tf(new THREE.ConeGeometry(2.1, 1.4, 8), x, 3.2, z), '#eef1f4']); cellsRect(x - 2, x + 2, z - 2, z + 2, 1); }
  for (const [x, z] of [[-40, -110], [-66, -60], [-24, -30]]) { pine(x, z, 1.1); cellsRect(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 1); }
  // the southern road: ruts, and the German roadblock of felled trees
  for (const s of [-1.1, 1.1]) parts.push([tf(new THREE.BoxGeometry(0.35, 0.02, 160), s, 0.015, 120), '#b4b0a6']); // wheel ruts in the snow
  for (const [x, a] of [[-8, 0.15], [-1, -0.1], [7, 0.08]]) parts.push([tf(new THREE.CylinderGeometry(0.4, 0.45, 9, 7).rotateZ(Math.PI / 2), x, 0.45, BLOCK_Z + 2, 0, a, 0), '#3e3026'], [tf(new THREE.ConeGeometry(1.6, 3, 6).rotateZ(Math.PI / 2), x + 4.8, 1, BLOCK_Z + 2, 0, a, 0), '#24321f']);
  cellsRect(-13, 13, BLOCK_Z + 1, BLOCK_Z + 3, 3);
  for (const dx of [-1.4, 0, 1.4]) parts.push([tf(new THREE.BoxGeometry(1.2, 0.4, 0.5), xmasMG.home.x + dx, 0.2, BLOCK_Z - 0.6), '#8a7a58'], [tf(new THREE.BoxGeometry(1.2, 0.4, 0.5), xmasMG.home.x + dx, 0.6, BLOCK_Z - 0.6), '#7a6c4e']);
  G.add(new THREE.Mesh(mergeColored(parts), tColorMat), new THREE.Mesh(mergeGeos(dark), new THREE.MeshBasicMaterial({ color: '#16120e' })));
}
const xmasMG = makeMG(-6, BLOCK_Z - 1.4, 0); mgs.push(xmasMG); // the roadblock machine gun, facing south down the road

/* ---------- Light: a cold, clear night before dawn, then the afternoon of the 26th ---------- */
function xmasNight() {
  applyDawn(0.42); scene.fog.density = CX.fog; moon.visible = true; moonHalo.visible = true;
  hemi.intensity = 0.75; moonLight.intensity = 0.75; moonLight.color.set('#b8c8ea');
  for (const k of skyClouds) { k.c.material.color.set('#2a3448'); k.c.material.opacity = k.op * 0.5; }
}
function xmasDay() { clearSky(); moon.visible = false; moonHalo.visible = false; }

/* ---------- The German tanks (several at once this time) ---------- */
const xtanks = [];
function makeXTank() {
  const g = new THREE.Group(), turret = new THREE.Mesh(turretGeo, tColorMat);
  g.add(new THREE.Mesh(tankGeo, tColorMat), turret); turret.position.set(0, 2.05, -0.2); g.visible = false; xmasGroup.add(g);
  const t = { g, turret, state: 'off', pos: V(), lane: 0, startT: 0, aimT: rand(0, 3), riders: [], rumbleT: 0, warned: false };
  xtanks.push(t); return t;
}
for (let k = 0; k < 6; k++) makeXTank();
const LANES = [-14, -34, -24, -52, -10, -42];
function startXTanks() {
  const n = Math.min(CX.tankCount, xtanks.length);
  xtanks.forEach((t, k) => {
    if (k >= n) { t.state = 'off'; t.g.visible = false; return; }
    t.state = 'wait'; t.startT = CX.firstTank + k * CX.tankGap; t.lane = LANES[k]; t.pos.set(t.lane, 0, -176); t.aimT = rand(0, 3); t.g.visible = false; t.turret.rotation.y = 0; t.riders = [];
  });
}
const tankAlive = t => t.state === 'drive' || t.state === 'stop';
function dismount(t) { // the riders jump down and go for the village on foot
  for (const s of t.riders) if (s.alive && s.elev) {
    s.elev = 0; s.role = 'advance'; s.alerted = true; s.pos.x += rand(-2, 2);
    s.wps = [V(s.pos.x + rand(-4, 4), 0, Math.min(-14, s.pos.z + 20)), V(s.pos.x * 0.6 + rand(-3, 3), 0, -9)]; s.wi = 0;
  }
  t.riders = [];
}
function killXTank(t, how) {
  t.state = 'dead'; dismount(t);
  explosion(V(t.pos.x, 1.8, t.pos.z), 8); shake = Math.max(shake, 0.6); sndBoom(0.9, true);
  addGroundFire(t.pos.x, 2.2, t.pos.z, 1.6, fireLights[xtanks.indexOf(t) % 2]);
  for (const s of soldiers) if (s.de && s.alive && Math.hypot(s.pos.x - t.pos.x, s.pos.z - t.pos.z) < 4) killSoldier(s, how === 'player');
  if (how === 'player') { foot.score += CX.scoring.tank; foot.tanksKilled = (foot.tanksKilled || 0) + 1; }
  const left = xtanks.filter(tankAlive).length + xtanks.filter(q => q.state === 'wait').length;
  msg(left ? `Tank knocked out · ${left} left` : 'The last tank is burning', 2);
}
let xTankCool = 0;
function updateXTanks(dt) {
  const st = foot.stage; xTankCool -= dt;
  for (const t of xtanks) {
    if (t.state === 'off') continue;
    if (t.state === 'wait') {
      if ((t.startT -= dt) > 0) continue;
      t.state = 'drive'; t.g.visible = true;
      for (const dx of [-0.7, 0.7]) { const s = deW('crew', t.pos.x + dx, t.pos.z, { yaw: 0 }); s.role = 'ride'; s.elev = 1.75; s.dx = dx; s.crouch = true; t.riders.push(s); }
      if (!foot.said.firstTank) { foot.said.firstTank = 1; later(1, () => callout("Tanks! Coming down across the field! Stay down, let 'em go by, then hit 'em in the side!", true, 'Sgt. Novak')); }
    }
    if (tankAlive(t)) {
      if ((t.rumbleT -= dt) <= 0) { t.rumbleT = 0.3; noiseAt(0.35, 'lowpass', 85, 0.8, t.pos); }
      if (t.state === 'drive') {
        t.pos.z += CX.tankSpeed * dt;
        if (Math.random() < dt * 5) puff(smokePool, T2.copy(t.pos).add(T1.set(0, 1, -3)), { life: 2, s0: 0.6, s1: 2, color: '#4a4846', op: 0.5, vy: 1 });
        if (t.pos.z >= CX.tankStopZ) { t.pos.z = CX.tankStopZ; t.state = 'stop'; }
        if (t.riders.length && (t.state === 'stop' || t.pos.z > -50)) dismount(t);
      }
      // the gun: swing onto you when it can see you, then fire
      const P = player.pos, d = Math.hypot(P.x - t.pos.x, P.z - t.pos.z), sees = d < CX.tankRange && los(t.pos.x, t.pos.z, P.x, P.z);
      const want = sees ? Math.atan2(P.x - t.pos.x, P.z - t.pos.z) : 0;
      let dif = want - t.turret.rotation.y; dif = Math.atan2(Math.sin(dif), Math.cos(dif));
      t.turret.rotation.y += dif * Math.min(1, dt * 0.9);
      t.aimT += dt;
      if (sees && Math.abs(dif) < 0.15 && t.aimT > CX.tankFireEvery - CWD.tankAim && !t.warned) { t.warned = true; if (!foot.said.tankAim) { foot.said.tankAim = 1; callout("That tank's turning its gun on you! Move!", true, 'Pvt. Russo'); } }
      if (t.aimT > CX.tankFireEvery) {
        t.aimT = rand(-1, 1); t.warned = false;
        if (sees && Math.abs(dif) < 0.2 && xTankCool <= 0) { xTankCool = CX.tankShotGap; // (one tank at a time)
          const a = t.turret.rotation.y, mz = T1.set(t.pos.x + Math.sin(a) * 4.2, 2.5, t.pos.z + Math.cos(a) * 4.2);
          explosion(mz.clone(), 1.2); puff(smokePool, mz, { life: 2.5, s0: 2, s1: 6, color: '#8a8680', op: 0.6, vy: 0.5 }); noiseAt(1.4, 'lowpass', 180, 1.3, t.pos);
          const r = rand(2.5, 7), b = rand(0, 6.28); incoming.push({ t: 0.25, x: P.x + Math.cos(b) * r, z: P.z + Math.sin(b) * r, kind: 'tank' });
        }
      }
      for (const s of t.riders) if (s.alive) s.pos.set(t.pos.x + s.dx, 0, t.pos.z - 1.2);
    } else if (t.state === 'dead' && Math.random() < dt * 8) puff(smokePool, T1.copy(t.pos).setY(2.5), { life: 5, s0: 1.5, s1: 6, color: '#1e1c1a', op: 0.7, vy: 2.5 });
    t.g.position.copy(t.pos);
  }
  // an American tank destroyer comes up and takes on one of the last tanks
  if (st === 'tanks' && !td.used && (foot.tanksKilled || 0) >= CX.tankCount - 2 && xtanks.some(tankAlive)) {
    td.used = true; td.g.visible = true; td.t = 0;
    later(1, () => callout("Tank destroyer coming up behind us! Give 'em hell!", true, 'Pvt. Hale'));
  }
  if (td.t >= 0) {
    td.t += dt; td.g.position.set(-30, 0, Math.min(-2, 12 - td.t * 4)); td.g.rotation.y = Math.PI;
    if (td.t > 5 && !td.fired) {
      const target = xtanks.filter(tankAlive).sort((a, b) => b.pos.z - a.pos.z)[0];
      if (target) { td.fired = true; const m = V(-30, 2.3, -6); explosion(m, 1.4); noiseAt(1.2, 'lowpass', 200, 1.3, m); tdShot.from.copy(m); tdShot.to.copy(target.pos).setY(1.6); tdShot.t = 0; tdShot.target = target; }
    }
  }
  if (tdShot.t >= 0) {
    tdShot.t += dt; const k = Math.min(1, tdShot.t / 0.35); tdShot.sp.position.lerpVectors(tdShot.from, tdShot.to, k); tdShot.sp.material.opacity = 1;
    if (k >= 1) { tdShot.t = -1; tdShot.sp.material.opacity = 0; if (tankAlive(tdShot.target)) killXTank(tdShot.target, 'td'); }
  }
}
// the M10 tank destroyer: an open-topped turret with a long gun
const tdGeo = mergeColored([
  [tf(new THREE.BoxGeometry(2.9, 1.3, 5.8), 0, 1.05, 0), '#4d5238'], [tf(new THREE.BoxGeometry(2.2, 0.6, 1.4), 0, 1.2, 3.1, 0.5, 0, 0), '#4d5238'],
  ...[-1, 1].map(s => [tf(new THREE.BoxGeometry(0.5, 0.9, 5.6), s * 1.45, 0.45, 0), '#2a2b27']),
  [tf(new THREE.CylinderGeometry(1.15, 1.25, 0.9, 6), 0, 2.15, -0.2), '#474c34'], [tf(new THREE.CylinderGeometry(0.08, 0.1, 4, 8).rotateX(Math.PI / 2), 0, 2.2, 2.6), '#2a2b27'],
  [tf(new THREE.CircleGeometry(0.5, 5).rotateY(Math.PI / 2), 1.73, 1.2, 0), '#e8e8e0'], [tf(new THREE.CircleGeometry(0.5, 5).rotateY(-Math.PI / 2), -1.73, 1.2, 0), '#e8e8e0'],
]);
const td = { g: new THREE.Mesh(tdGeo, tColorMat), t: -1, used: false, fired: false }; td.g.visible = false; xmasGroup.add(td.g);
const tdShot = { sp: glowSprite('#ffe0a0', 1), t: -1, from: V(), to: V(), target: null }; tdShot.sp.material.opacity = 0; xmasGroup.add(tdShot.sp);

/* ---------- Your bazooka: the rocket flies, a hit in the side or back kills, the front glances off ---------- */
const prockets = [];
const procketGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6).rotateX(Math.PI / 2);
function fireRocket() {
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const p = camera.position.clone().addScaledVector(dir, 0.8);
  const m = new THREE.Mesh(procketGeo, lambert('#3a3e2c')); m.position.copy(p); m.lookAt(p.clone().add(dir)); scene.add(m);
  prockets.push({ p, v: dir.clone().multiplyScalar(CW.bazooka.speed), m, t: 0 });
  // the back-blast and the whoosh
  puff(smokePool, camera.position.clone().addScaledVector(dir, -1.5), { life: 1.5, s0: 0.8, s1: 3, color: '#b8b6b0', op: 0.6, vy: 0.5 });
  explosion(camera.position.clone().addScaledVector(dir, -1.2), 0.8);
  noise(0.5, 'lowpass', 300, 0.9); noise(0.25, 'bandpass', 900, 0.5); foot.kick = 1.6; shake = Math.max(shake, 0.25);
  if (!foot.said.bazFirst) { foot.said.bazFirst = 1; setHint('Hits on the front of a tank glance off. Hit it in the side or the back.', 6); }
}
function rocketBlast(p, big) {
  explosion(p.clone(), big ? 3 : 2); noiseAt(0.8, 'lowpass', 160, 1.1, p); shake = Math.max(shake, 0.3);
  for (const s of soldiers) if (s.de && s.alive && s.pos.distanceTo(T1.set(p.x, 0, p.z)) < 3.5) killSoldier(s, true);
  if (pak.alive && Math.hypot(p.x - pak.pos.x, p.z - pak.pos.z) < 3) killPak();
  const dp = Math.hypot(p.x - player.pos.x, p.z - player.pos.z); if (dp < 4) hitPlayerFoot((1 - dp / 4) * 60, p);
}
function updateRockets(dt) {
  for (let i = prockets.length - 1; i >= 0; i--) {
    const r = prockets[i]; r.t += dt;
    const steps = 4, h = dt / steps; let done = false;
    for (let k = 0; k < steps && !done; k++) {
      r.v.y -= 0.9 * h; r.p.addScaledVector(r.v, h); // (a little drop over long range)
      // hit a tank? (in the tank's own frame: a box about 3.2 wide, 6 long, 2.7 high)
      for (const t of xtanks) {
        if (!tankAlive(t) && t.state !== 'dead') continue;
        const lx = r.p.x - t.pos.x, lz = r.p.z - t.pos.z;
        if (Math.abs(lx) < 1.7 && Math.abs(lz) < 3.1 && r.p.y > 0 && r.p.y < 2.8) {
          done = true;
          if (t.state === 'dead') { rocketBlast(r.p, false); break; }
          const vz = r.v.z / r.v.length(); // the tank faces +z: a rocket travelling toward -z hit it head on
          if (vz < -0.72) { // the front armour: it glances off
            explosion(r.p.clone(), 1.5); noiseAt(0.3, 'bandpass', 1800, 1.0, r.p);
            msg('It glanced off the front armour! Hit it from the side!', 2.2); foot.hitMarker = 0.15;
          } else { foot.hits++; killXTank(t, 'player'); }
          break;
        }
      }
      if (!done && (r.p.y < groundY(r.p.x, r.p.z) + 0.05 || (r.p.y < 8 && gridAt(r.p.x, r.p.z) === 1) || r.t > 4)) { done = true; if (r.t <= 4) rocketBlast(r.p, false); }
    }
    r.m.position.copy(r.p); r.m.lookAt(T1.copy(r.p).add(r.v));
    if (Math.random() < 0.9) puff(smokePool, r.p, { life: 1.4, s0: 0.25, s1: 1.1, color: '#c8c8c4', op: 0.5 });
    if (done) { scene.remove(r.m); prockets.splice(i, 1); }
  }
}

/* ---------- The roadblock's anti-tank gun ---------- */
const pakGeo = mergeColored([
  [tf(new THREE.BoxGeometry(1.8, 1.1, 0.06), 0, 0.95, 0.4, -0.15, 0, 0), '#8e9088'], [tf(new THREE.CylinderGeometry(0.06, 0.08, 3.4, 8).rotateX(Math.PI / 2), 0, 0.95, 2), '#3a3c36'],
  ...[-1, 1].map(s => [tf(new THREE.CylinderGeometry(0.42, 0.42, 0.15, 10).rotateZ(Math.PI / 2), s * 0.8, 0.42, 0.2), '#2a2420']),
  ...[-1, 1].map(s => [tf(new THREE.BoxGeometry(0.1, 0.1, 2.2), s * 0.5, 0.2, -1, 0, s * 0.3, 0), '#5a5c56']),
]);
const pak = { g: new THREE.Mesh(pakGeo, tColorMat), pos: V(5, 0, BLOCK_Z - 1.5), alive: true, crew: [], fireT: 3 }; pak.g.position.copy(pak.pos); xmasGroup.add(pak.g);
function killPak() { if (!pak.alive) return; pak.alive = false; explosion(V(pak.pos.x, 1, pak.pos.z), 3); pak.g.rotation.set(0.3, 0.4, 0.2); for (const s of pak.crew) killSoldier(s, true); }

/* ---------- Patton's Shermans ---------- */
const shermanGeo = mergeColored([
  [tf(new THREE.BoxGeometry(2.6, 1.3, 5.8), 0, 1.05, 0), '#4d5238'], [tf(new THREE.BoxGeometry(2.4, 0.8, 1.6), 0, 1.45, 2.6, -0.6, 0, 0), '#4d5238'],
  ...[-1, 1].map(s => [tf(new THREE.BoxGeometry(0.55, 1, 6), s * 1.45, 0.5, 0), '#2a2b27']),
  [tf(new THREE.CylinderGeometry(1, 1.1, 0.9, 10), 0, 2.15, -0.3), '#474c34'], [tf(new THREE.CylinderGeometry(0.07, 0.08, 2.4, 8).rotateX(Math.PI / 2), 0, 2.2, 1.7), '#2a2b27'],
  [tf(new THREE.CircleGeometry(0.42, 5).rotateY(Math.PI / 2), 1.73, 1.1, -0.6), '#e8e8e0'], [tf(new THREE.CircleGeometry(0.42, 5).rotateY(-Math.PI / 2), -1.73, 1.1, -0.6), '#e8e8e0'],
  [tf(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 8), 0, 2.75, -0.5), '#474c34'],
]);
const shermans = [0, 1, 2].map(k => { const m = new THREE.Mesh(shermanGeo, tColorMat); m.visible = false; m.rotation.y = Math.PI; xmasGroup.add(m); return { m, z: 0, stopZ: BLOCK_Z + 9 + k * 13 }; }); // (facing north, up the road)
function startShermans() { shermans.forEach((s, k) => { s.z = 250 + k * 16; s.m.visible = true; s.m.position.set(k % 2 ? 1.8 : -1.2, 0, s.z); }); foot.shermansT = 0; }
function updateShermans(dt) {
  if (foot.shermansT === undefined) return;
  foot.shermansT += dt;
  for (const s of shermans) {
    if (!s.m.visible) continue;
    if (s.z > s.stopZ) { s.z = Math.max(s.stopZ, s.z - 8 * dt); if (Math.random() < dt * 4) puff(smokePool, T1.set(s.m.position.x, 1, s.z + 3), { life: 2, s0: 0.6, s1: 2, color: '#4a4846', op: 0.5, vy: 1 }); if (Math.random() < dt * 3) noiseAt(0.3, 'lowpass', 90, 0.7, s.m.position); }
    s.m.position.z = s.z;
  }
}

/* ---------- Starting Part 3 (or a checkpoint in it) ---------- */
function clearXmas() {
  for (const t of xtanks) { t.state = 'off'; t.g.visible = false; t.riders = []; }
  for (const r of prockets) scene.remove(r.m); prockets.length = 0;
  td.g.visible = false; td.t = -1; td.used = false; td.fired = false; tdShot.t = -1; tdShot.sp.material.opacity = 0;
  pak.alive = true; pak.crew = []; pak.g.rotation.set(0, 0, 0);
  for (const s of shermans) s.m.visible = false; foot.shermansT = undefined;
}
function giveBazooka(rockets) {
  foot.mags.bazooka = { ammo: 1, spare: rockets - 1 };
  if (foot.weapon !== 'bazooka') selectWeapon('bazooka', true);
}
function startXmas(cp) {
  foot.part = 'xmas'; foot.stage = cp; foot.tanksKilled = 0; foot.met = false; foot.shellT = 3; foot.tanksDone = false; foot.blockClear = false; foot.tanksStarted = false;
  clearXmas(); fireLights.forEach(l => l.distance = 50);
  if (cp === 'linkup') xmasDay(); else xmasNight();
  clockAdd = { village: -110, tanks: -96, linkup: 530 }[cp]; // 5:50 on Christmas morning; 4:30 in the afternoon on the 26th
  const P = { village: [56, 20], tanks: [7, -14], linkup: [0, 46] }[cp];
  player.pos.set(P[0], 0, P[1]); foot.yaw = { village: Math.PI / 2, tanks: 0, linkup: Math.PI }[cp];
  spawnSquad(P[0], P[1]);
  if (cp !== 'linkup') { addGroundFire(22, 4, 8, 2.2, fireLights[0]); addGroundFire(-20, 4, 33, 2.2, fireLights[1]); }
  if (cp === 'village') {
    for (const [x, z, yaw] of [[30, 20, -Math.PI / 2], [14, 17, -Math.PI / 2], [-4, 22, -Math.PI / 2], [-18, 18, -Math.PI / 2]]) deW('defend', x, z, { yaw, crouch: Math.random() < 0.5 });
    for (const [x, gz] of [[44, -20], [0, -24], [-38, -18]]) { const s = deW('advance', x, gz, { wps: [V(x, 0, 2), V(x - 2, 0, 18)] }); s.alerted = true; } // coming in from the fields through the lanes
    later(2, () => callout("They're in the village! Krauts in white, all over the place! Get to the CP, go!", true, 'Sgt. Novak'));
  }
  if (cp === 'tanks') { giveBazooka(CX.rockets); startTanksSection(); }
  if (cp === 'linkup') {
    giveBazooka(CX.rocketsLinkup); selectWeapon('garand', true);
    xmasMG.crew = deS('crew', xmasMG.home.x, xmasMG.home.z - 0.8, { crouch: true, yaw: 0 }); xmasMG.t = 3;
    pak.crew = [[3.6, BLOCK_Z - 2.8], [6.4, BLOCK_Z - 2.8], [5, BLOCK_Z - 4]].map(([x, z]) => deS('defend', x, z, { crouch: true, yaw: 0 }));
    for (const [x, z] of [[-10, BLOCK_Z - 6], [-3, BLOCK_Z - 9], [9, BLOCK_Z - 7], [11, BLOCK_Z - 12], [-9, BLOCK_Z - 16], [2, BLOCK_Z - 20]]) deS('defend', x, z, { crouch: Math.random() < 0.6, yaw: Math.PI });
    later(3, () => callout("Patton's tanks are fighting up from the south. There's a Kraut roadblock on the road, an AT gun and an MG. We clear it, they come through.", true, 'Sgt. Novak'));
  }
  msg({ village: 'Christmas Day · 25 December 1944', tanks: 'Let them pass', linkup: '26 December 1944 · the road south' }[cp], 3.5);
  setHint(cp === 'village' ? 'Fight through the village to the command post (E / USE at the door).' : cp === 'tanks' ? 'Q / SWAP switches to the bazooka. Wait for a tank to pass, then hit it in the side.' : 'Clear the roadblock: the machine gun, the anti-tank gun and the men around them.', 9);
}
function startTanksSection() {
  for (const s of soldiers) if (s.name) { const h = XMAS_HOLES[1 + s.slot]; s.role = 'hold'; s.home.set(h[0], 0, h[1]); s.homeYaw = -Math.PI / 2; }
  for (const [x, z] of [XMAS_HOLES[0], XMAS_HOLES[4], XMAS_HOLES[5]]) { const s = addSoldier(false, 'hold', x, z, { yaw: -Math.PI / 2 }); s.home.set(x, 0, z); s.homeYaw = -Math.PI / 2; }
  startXTanks(); td.used = false; foot.tanksStarted = true;
  for (let k = 0; k < CX.walkers; k++) { const x = rand(-70, -6), z = rand(-176, -165); const s = deW('advance', x, z, { wps: [V(x, 0, -100 + rand(-10, 10)), V(x * 0.8, 0, -40), V(x * 0.6, 0, -12)] }); s.alerted = true; s.waitT = rand(4, 40); } // (they wait their turn in the trees)
}

/* ---------- Things you can use ---------- */
function xmasUseKind() {
  const P = player.pos, near = (v, r) => Math.hypot(P.x - v.x, P.z - v.z) < r, st = foot.stage;
  if (st === 'village' && near(CP_SPOT, 2.5)) return 'cp';
  if (st === 'tanks' && foot.mags.bazooka && near(ROCKET_CART, 2.6) && (foot.weapon === 'bazooka' ? foot.spare + foot.ammo : foot.mags.bazooka.spare + foot.mags.bazooka.ammo) < CX.rockets) return 'rockets';
  if (st === 'linkup' && foot.blockClear && !foot.met && shermans[0].z <= shermans[0].stopZ + 0.5 && Math.hypot(P.x - shermans[0].m.position.x, P.z - shermans[0].z) < 11) return 'meet';
  return null;
}
function xmasUse(kind) {
  if (kind === 'cp') {
    noise(0.2, 'lowpass', 300, 0.5); giveBazooka(CX.rockets);
    callout("Take the bazooka, Hale's got the other. Tanks are coming across the field. Get in the woods line and let them go past you, then hit 'em in the side. Go!", true, 'Sgt. Novak');
    checkpoint('tanks', 'Let them pass'); later(1, startTanksSection);
    setHint('Q / SWAP switches weapons. Wait for a tank to pass you, then hit it in the side or the back.', 9);
  } else if (kind === 'rockets') {
    if (foot.weapon === 'bazooka') { foot.ammo = 1; foot.spare = CX.rockets - 1; foot.reloadT = 0; } else foot.mags.bazooka = { ammo: 1, spare: CX.rockets - 1 }; // (one goes straight in the tube)
    noise(0.15, 'lowpass', 400, 0.4); msg('Bazooka rockets: full', 1.5);
  } else if (kind === 'meet') {
    foot.met = true; foot.score += CX.scoring.linkup; foot.stage = 'won'; foot.stageT = 0; mark.on = false;
    msg('The siege is broken', 3);
    callout("Fourth Armored. Where's the 101st? We heard you could use a hand.", true, 'Tank commander');
    later(3.5, () => callout("Took you long enough. Merry Christmas, Lieutenant.", true, 'Sgt. Novak'));
  }
}

/* ---------- The stages of Part 3 ---------- */
function updateXmasStage(dt) {
  const st = foot.stage, P = player.pos;
  updateXTanks(dt); updateRockets(dt); updateShermans(dt);
  setUse(xmasUseKind());
  // shelling on the village before dawn
  if ((st === 'village' || st === 'tanks') && phase === 'foot' && (foot.shellT -= dt) <= 0) {
    foot.shellT = rand(0.7, 1.3) / CX.shellsPerSecond;
    const a = rand(0, 6.28), r = rand(CX.shellMinDist, 34), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
    if (!gridAt(x, z)) { incoming.push({ t: 1, x, z, kind: 'shell' }); whistle(1); }
  }
  if (st === 'village') {
    setObjective('Get to the command post at the west end of the village');
    mark.on = true; mark.p.set(CP_SPOT.x, 1.5, CP_SPOT.z); mark.label = 'Command post';
  } else if (st === 'tanks') {
    const alive = xtanks.filter(t => tankAlive(t) || t.state === 'wait').length;
    const rockets = foot.mags.bazooka ? (foot.weapon === 'bazooka' ? foot.ammo + foot.spare : foot.mags.bazooka.ammo + foot.mags.bazooka.spare) : 0;
    setObjective(alive ? `Knock out the tanks: ${alive} left · ${rockets} rockets` : 'The tanks are finished');
    const near = xtanks.filter(tankAlive).sort((a, b) => Math.hypot(P.x - a.pos.x, P.z - a.pos.z) - Math.hypot(P.x - b.pos.x, P.z - b.pos.z))[0];
    if (!rockets && alive) { mark.on = true; mark.p.set(ROCKET_CART.x, 1.2, ROCKET_CART.z); mark.label = 'Rockets'; }
    else if (near) { mark.on = true; mark.p.set(near.pos.x, 3, near.pos.z); mark.label = 'Tank'; }
    else mark.on = false;
    if (rockets === 0 && alive && !foot.said.noRockets) { foot.said.noRockets = 1; callout("Out of rockets? There's a cart of 'em at the corner of the woods!", true, 'Pvt. Russo'); }
    if (!alive && foot.tanksStarted && !foot.tanksDone) {
      foot.tanksDone = true; mark.on = false;
      for (const s of soldiers) if (s.de && s.alive) s.role = 'flee';
      germanShout('Zurück! Zurück!');
      later(2, () => callout("That's all of 'em! Look at 'em burn! Merry Christmas, Fritz!", true, 'Pvt. Russo'));
      later(8, () => { if (phase !== 'foot' || foot.stage !== 'tanks') return; $('fade').style.transition = 'opacity 1.2s'; $('fade').style.opacity = 1; });
      later(9.5, () => { if (phase !== 'foot' || foot.stage !== 'tanks') return; foot.score += CX.scoring.tanksDone; checkpointTo('linkup'); });
    }
  } else if (st === 'linkup') {
    const left = soldiers.filter(s => s.de && s.alive && s.role !== 'flee' && s.pos.z > BLOCK_Z - 30).length;
    if (!foot.blockClear) {
      setObjective(`Clear the roadblock: ${left} Germans${pak.alive ? ' · the anti-tank gun' : ''}`);
      mark.on = true; mark.p.set(0, 1.5, BLOCK_Z - 2); mark.label = 'Roadblock';
      if (pak.alive && pak.crew.length && pak.crew.every(s => !s.alive)) pak.alive = false; // (no crew, no gun)
      if (pak.alive && (pak.fireT -= dt) <= 0) { pak.fireT = rand(5, 9); const m = V(pak.pos.x, 1, pak.pos.z + 3.6); explosion(m, 1.2); noiseAt(1.2, 'lowpass', 220, 1.2, m); shellHit(rand(-6, 6), BLOCK_Z + rand(60, 90), 'shell'); }
      if (left === 0 && !pak.alive) {
        foot.blockClear = true; foot.score += CX.scoring.roadblock; msg('The roadblock is clear', 2.5);
        later(1.5, () => callout("Road's open! Listen... engines. Ours this time!", true, 'Pvt. Hale')); later(3, startShermans);
      }
    } else {
      setObjective(foot.shermansT !== undefined && shermans[0].z <= shermans[0].stopZ + 0.5 ? 'Meet the lead tank (E / USE)' : 'Here come the Shermans');
      mark.on = true; mark.p.set(shermans[0].m.position.x, 3.2, shermans[0].z); mark.label = 'Sherman';
    }
  } else if (st === 'won') {
    setObjective('The siege of Bastogne is broken');
    if (foot.stageT > 9) endPart(true);
  }
}
function checkpointTo(cp) { // the jump to the 26th: a fresh scene, the same run
  foot.mags[foot.weapon] = { ammo: foot.ammo, spare: foot.spare };
  clearSoldiers(); for (const s of smokes) s.t = 0; groundFires.length = 0; fireLights.forEach(l => l.intensity = 0); incoming.length = 0;
  foot.checkpoint = cp; startXmas(cp); foot.stageT = 0;
  foot.mags.garand.spare += CWD.resupplyGarand; foot.mags.tommy.spare += CWD.resupplyTommy;
  ({ ammo: foot.ammo, spare: foot.spare } = foot.mags[foot.weapon]);
  saved[cp] = snapshot();
  setTimeout(() => { $('fade').style.opacity = 0; }, 200);
}
