/* =====================================================================
   PART 1: THE FOXHOLE LINE. Come back from a patrol through the woods,
   run the length of the line through a German barrage (from foxhole to
   foxhole), then hold the line when the Germans attack out of the fog.
   ===================================================================== */
const CWD = CONFIG.woods, CM = CWD.medals;
const mark = { on: false, p: V(), label: '' };   // the orange marker showing where to go
const impacts = [], incoming = [], timers = [];
let shellT = 3, ambT = 1, saved = {}, pfy = 0;
const run = { deaths: 0 };                       // deaths in this run (each one adds time)
const SQUAD = [['Sgt. Novak', 0], ['Pvt. Russo', 1], ['Pvt. Hale', 2]];
const CPS = ['patrol', 'barrage', 'attack'];
const later = (t, fn) => timers.push({ t, fn });
const inHole = () => !!holeAt(player.pos.x, player.pos.z);
const pFloorY = () => pfy;                       // how far down you are (in a foxhole)

/* ---------- Machine guns (German MG42s) ---------- */
function makeMG(x, z, yaw) {
  const flash = dot('#ffd27a', 0.016, 0); flash.position.set(x + Math.sin(yaw) * 0.9, 1.0, z + Math.cos(yaw) * 0.9); scene.add(flash);
  return { pos: flash.position.clone(), flash, t: rand(0, 2), burst: 0, len: 1, fireT: 0, aim: V(), aimFrom: V(), aimTo: V(), kind: 'spot', victim: null, crew: null, home: V(x, 0, z), yaw };
}
const TRAIL_NEST = { x: 1, z: -48.4 }, FIELD_NEST = { x: -88.5, z: -213 };
let fieldLogs = null;
const mgs = [makeMG(TRAIL_NEST.x, TRAIL_NEST.z, 0), makeMG(FIELD_NEST.x, FIELD_NEST.z, Math.PI / 2)];
{ // logs in front of the gun out in the field
  const g = []; for (const dz of [-2, -0.7, 0.7, 2]) for (const y of [0.3, 0.8]) g.push([tf(new THREE.CylinderGeometry(0.3, 0.3, 1.5, 7).rotateX(Math.PI / 2), FIELD_NEST.x + 1.6, y, FIELD_NEST.z + dz, 0, rand(-0.1, 0.1), 0), '#4a3a2c']);
  fieldLogs = new THREE.Mesh(mergeColored(g), tColorMat); scene.add(fieldLogs); cellsRect(FIELD_NEST.x + 1, FIELD_NEST.x + 2.2, FIELD_NEST.z - 3, FIELD_NEST.z + 3, 3);
}
const mgLive = mg => mg.crew && mg.crew.alive && mg.crew.role === 'crew';
function startBurst(mg) {
  mg.len = mg.burst = rand(0.9, 1.8); mg.fireT = 0; mg.kind = 'spot'; mg.victim = null;
  const fx = Math.sin(mg.yaw), fz = Math.cos(mg.yaw);                         // the way the gun faces
  const ahead = (x, z) => (x - mg.pos.x) * fx + (z - mg.pos.z) * fz > 0;
  const sees = ahead(player.pos.x, player.pos.z) && Math.hypot(player.pos.x - mg.pos.x, player.pos.z - mg.pos.z) < 120 && los(mg.pos.x, mg.pos.z, player.pos.x, player.pos.z);
  const allies = soldiers.filter(s => !s.de && s.alive && ahead(s.pos.x, s.pos.z) && los(mg.pos.x, mg.pos.z, s.pos.x, s.pos.z));
  if (sees && Math.random() < CWD.mgAimChance) { mg.aimTo.copy(player.pos); mg.kind = 'player'; }
  else if (allies.length && Math.random() < 0.4) { mg.victim = pick(allies); mg.aimTo.copy(mg.victim.pos); }
  else { const r = rand(10, 60), side = rand(-8, 8); mg.aimTo.set(mg.pos.x + fx * r + fz * side, 0, mg.pos.z + fz * r - fx * side); }
  const back = rand(4, 10), side = rand(-3, 3);
  mg.aimFrom.copy(mg.aimTo).add(T2.set(-fx * back + fz * side, 0, -fz * back - fx * side)); // the strikes walk toward the target
}
function updateMGs(dt) {
  const firing = (phase === 'foot' || phase === 'footDead') && foot.stage !== 'won';
  for (const mg of mgs) {
    if (!firing || !mgLive(mg)) { mg.flash.material.opacity = 0; mg.burst = 0; continue; }
    if (mg.burst > 0) {
      mg.burst -= dt; mg.fireT -= dt;
      const k = 1 - mg.burst / mg.len;
      while (mg.fireT <= 0) {
        mg.fireT += 1 / 20; // the MG42 fires very fast
        mg.aim.lerpVectors(mg.aimFrom, mg.aimTo, clamp(k * 1.3 + rand(-0.05, 0.05), 0, 1)).add(T1.set(rand(-1, 1), 0, rand(-1, 1)).multiplyScalar(0.6));
        mg.aim.y = mg.kind === 'player' ? pFloorY() + 1.1 : 0;
        T2.subVectors(mg.aim, mg.pos); const d = T2.length(); T2.normalize();
        if (Math.random() < 0.4) { fireBullet(mg.pos, T2, 750, false); const b = bullets[bullets.length - 1]; if (b.mesh) b.mesh.scale.set(0.1, 4, 0.1); }
        impacts.push({ t: d / 750, pos: mg.aim.clone(), mg, kind: mg.kind, victim: mg.victim });
        noiseAt(0.04, 'bandpass', 950, 0.9, mg.pos);
      }
      mg.flash.material.opacity = Math.random() < 0.6 ? 1 : 0.25;
    } else {
      mg.flash.material.opacity = 0;
      if ((mg.t -= dt) <= 0) { mg.t = rand(0.6, 1.4) * CWD.mgBurstEvery; startBurst(mg); }
    }
  }
}
function coverFactor(from) { // how much cover you have from a shooter at "from" (1 = none, 0 = safe)
  if (!los(from.x, from.z, player.pos.x, player.pos.z)) return 0;
  if (inHole()) return foot.crouch ? 0.04 : 0.3;                 // in a foxhole: duck down and almost nothing can hit you
  return foot.crouch && lowCoverNear(from) ? 0.2 : 1;            // crouched behind a log
}
function lowCoverNear(from) { // is there a log just in front of you, between you and "from"?
  const dx = from.x - player.pos.x, dz = from.z - player.pos.z, d = Math.hypot(dx, dz);
  for (let t = 0.5; t <= 2.5; t += 0.5) if (gridAt(player.pos.x + dx / d * t, player.pos.z + dz / d * t) === 3) return true;
  return false;
}
function updateImpacts(dt) {
  for (let i = impacts.length - 1; i >= 0; i--) {
    const im = impacts[i]; if ((im.t -= dt) > 0) continue;
    impacts.splice(i, 1);
    const p = im.pos;
    if (phase === 'foot') {
      const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
      if (im.kind === 'player' && d < 1.6 && Math.random() < CWD.mgHitChance * coverFactor(im.mg.pos) * (foot.crouch ? 0.55 : 1)) { hitPlayerFoot(CWD.mgDamage, im.mg.pos); continue; }
      if (d < 4 && Math.random() < 0.5) sndCrack();
    }
    if (im.victim && im.victim.alive && !im.victim.name && !holeAt(im.victim.pos.x, im.victim.pos.z) && Math.hypot(p.x - im.victim.pos.x, p.z - im.victim.pos.z) < 1 && Math.random() < 0.15) killSoldier(im.victim, false);
    if (camera.position.distanceTo(p) < 120) puff(smokePool, p, { life: 0.8, s0: 0.3, s1: 1.0, color: '#e8ecf0', op: 0.8, vy: 1.5 }); // a kick of snow
  }
}

/* ---------- Shells: the barrage ---------- */
// Salvos come in with a few seconds of quiet between them. A whistle warns you; in a foxhole
// you're almost safe. Shells bursting in the treetops throw splinters down over a wide area.
const barrage = { on: false, quietT: 0, salvoT: 0, left: 0, nextT: 0, salvos: 0 };
function updateBarrage(dt) {
  if (!barrage.on || phase !== 'foot') return;
  if (barrage.salvoT > 0) {
    barrage.salvoT -= dt; barrage.nextT -= dt;
    if (barrage.left > 0 && barrage.nextT <= 0) { barrage.nextT = CWD.salvoLength / CWD.salvoShells * rand(0.4, 1.4); fireShell(barrage.left === CWD.salvoShells); barrage.left--; }
    if (barrage.salvoT <= 0) { barrage.quietT = rand(CWD.quietMin, CWD.quietMax); barrage.salvos++; if (barrage.stopAfter) { barrage.on = false; barrage.stopAfter = false; } }
  } else if ((barrage.quietT -= dt) <= 0) { // the next salvo: whistles first
    barrage.salvoT = CWD.salvoLength + CWD.warning; barrage.left = CWD.salvoShells; barrage.nextT = 0;
    if (!inHole()) { msg('INCOMING! GET IN A HOLE!', 1.6); foot.warnT = 1.6; }
  }
}
function fireShell(first) {
  let x, z;
  if (Math.random() < CWD.shellNear) { const a = rand(0, 6.28), r = rand(2.5, 9); x = player.pos.x + Math.cos(a) * r; z = player.pos.z + Math.sin(a) * r; }
  else { x = rand(-20, 8); z = player.pos.z + rand(-40, 30); }
  const t = first ? CWD.warning : rand(0.9, 1.2);
  incoming.push({ t, x, z, kind: 'shell' }); whistle(t);
}
function updateShells(dt) { // (plus a few far-off shells, just for the sound)
  if (phase === 'foot' && (shellT -= dt) <= 0) { shellT = rand(4, 9); const a = rand(0, 6.28), r = rand(60, 140); incoming.push({ t: 1, x: player.pos.x + Math.cos(a) * r, z: player.pos.z + Math.sin(a) * r, kind: 'far' }); }
  for (let i = incoming.length - 1; i >= 0; i--) { const s = incoming[i]; if ((s.t -= dt) <= 0) { incoming.splice(i, 1); shellHit(s.x, s.z, s.kind === 'tank' ? 'tank' : 'shell'); } }
}
function whistle(dur = 0.9) { // an incoming shell: a falling whistle that ends as it lands
  if (!ac) return;
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(420, t + dur * 0.95);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(dur > 1.2 ? 0.07 : 0.045, t + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.98);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur);
}
function shellHit(x, z, kind) {
  const d = Math.hypot(x - player.pos.x, z - player.pos.z);
  const tree = mapMode === 'woods' && x > EDGE_X && kind !== 'tank'; // in the woods, shells burst in the treetops
  const y = tree ? rand(6, 9) : 0.5, R = kind === 'tank' ? CWD.tankBlast : tree ? CWD.treeBurstRange : CWD.groundBurstRange;
  explosion(V(x, y, z), tree ? 5 : 4.5);
  if (camera.position.distanceTo(T1.set(x, y, z)) < 150) {
    if (tree) for (let i = 0; i < 10; i++) puff(smokePool, T1.set(x + rand(-4, 4), y + rand(-1, 2), z + rand(-4, 4)), { life: rand(1.5, 2.5), s0: 0.4, s1: 1.4, color: i % 2 ? '#f0f2f4' : '#3a2e24', op: 0.8, vy: -rand(1, 4), grav: 3 }); // snow and splinters falling from the trees
    else for (let i = 0; i < 6; i++) puff(smokePool, T1.set(x + rand(-1, 1), 0.3, z + rand(-1, 1)), { life: rand(1.2, 2), s0: 1, s1: 3, color: i % 2 ? '#eef0f2' : '#4a3c30', op: 0.85, vy: rand(4, 8), grav: 8 }); // snow and earth thrown up
  }
  if (d < 45) { shake = Math.max(shake, 1.2 - d / 40); if (d < 15) muffle(clamp(1 - d / 15, 0.2, 1)); }
  if (phase === 'foot' && d < R) {
    let dmg = Math.pow(1 - d / R, 1.2) * (kind === 'tank' ? (mapMode === 'xmas' ? CONFIG.xmas.tankDamage : CWD.tankDamage) : CWD.shellDamage);
    if (inHole()) dmg *= d < 1.3 ? 0.6 : CWD.holeProtect * (foot.crouch ? 0.5 : 1); // only a shell right on top of your hole really hurts
    if (dmg > 2) hitPlayerFoot(dmg, V(x, 0, z));
  }
  for (const s of soldiers) if (s.alive && !s.name && !holeAt(s.pos.x, s.pos.z) && Math.hypot(s.pos.x - x, s.pos.z - z) < R * 0.5) killSoldier(s, false);
}

/* ---------- Falling snow (a cloud of points that follows you) ---------- */
const SNOW_BOX = 40;
const snowGeo = new THREE.BufferGeometry(), snowPos = new Float32Array(CWD.snowflakes * 3);
for (let i = 0; i < CWD.snowflakes; i++) { snowPos[i * 3] = rand(-SNOW_BOX, SNOW_BOX); snowPos[i * 3 + 1] = rand(0, 20); snowPos[i * 3 + 2] = rand(-SNOW_BOX, SNOW_BOX); }
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.08, transparent: true, opacity: 0.85, depthWrite: false }));
snow.frustumCulled = false; scene.add(snow);
function updateSnow(dt) {
  const cx = camera.position.x, cz = camera.position.z, drift = Math.sin(mt * 0.3) * 0.6;
  for (let i = 0; i < CWD.snowflakes; i++) {
    const k = i * 3; snowPos[k + 1] -= dt * (1.0 + (i % 7) * 0.12); snowPos[k] += dt * drift;
    if (snowPos[k + 1] < 0) { snowPos[k + 1] = 20; snowPos[k] = cx + rand(-SNOW_BOX, SNOW_BOX); snowPos[k + 2] = cz + rand(-SNOW_BOX, SNOW_BOX); }
    if (Math.abs(snowPos[k] - cx) > SNOW_BOX) snowPos[k] = cx + rand(-SNOW_BOX, SNOW_BOX); // keep the snow around you as you walk
    if (Math.abs(snowPos[k + 2] - cz) > SNOW_BOX) snowPos[k + 2] = cz + rand(-SNOW_BOX, SNOW_BOX);
  }
  snowGeo.attributes.position.needsUpdate = true;
}

/* ---------- The German tank (a whitewashed Panzer IV) ---------- */
const tankGeo = mergeColored([
  [tf(new THREE.BoxGeometry(2.9, 1.0, 5.9), 0, 1.0, 0), '#9a9d96'], [tf(new THREE.BoxGeometry(2.4, 0.6, 4.6), 0, 1.75, -0.2), '#a4a69e'],
  ...[-1, 1].map(s => [tf(new THREE.BoxGeometry(0.55, 0.95, 6.2), s * 1.5, 0.5, 0), '#2a2b27']),
  ...[-1, 1].flatMap(s => [-2.2, -1.1, 0, 1.1, 2.2].map(z => [tf(new THREE.CylinderGeometry(0.33, 0.33, 0.15, 10).rotateZ(Math.PI / 2), s * 1.8, 0.45, z), '#3a3b36'])),
  ...[[0.8, -1.5], [-0.6, 1.2], [0.2, 2.4]].map(([x, z]) => [tf(new THREE.BoxGeometry(0.9, 0.05, 0.8), x, 2.07, z), '#5e6258']), // patches where the whitewash has worn off
]);
const turretGeo = mergeColored([[tf(new THREE.BoxGeometry(1.8, 0.8, 2.1), 0, 0.4, 0), '#a4a69e'], [tf(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 8).rotateX(Math.PI / 2), 0, 0.45, 2.6), '#3a3b36'], [tf(new THREE.BoxGeometry(1.9, 0.05, 2.2), 0, 0.82, 0), '#e8ecef']]);
const tank = { g: new THREE.Group(), turret: new THREE.Mesh(turretGeo, tColorMat), state: 'off', pos: V(), t: 0, aimT: 0, rumbleT: 0 };
tank.g.add(new THREE.Mesh(tankGeo, tColorMat), tank.turret); tank.turret.position.set(0, 2.05, -0.2); scene.add(tank.g); tank.g.visible = false;
const TANK_FROM = V(-128, 0, -196), TANK_STOP = V(-62, 0, -200);
function startTank() { tank.state = 'drive'; tank.pos.copy(TANK_FROM); tank.t = 0; tank.aimT = 0; tank.g.visible = true; tank.turret.rotation.y = 0; callout('TANK! Coming out of the trees!', true, 'Pvt. Russo'); }
function updateTank(dt) {
  if (tank.state === 'off') return;
  tank.t += dt;
  if (tank.state === 'drive' || tank.state === 'aim') {
    if ((tank.rumbleT -= dt) <= 0) { tank.rumbleT = 0.3; noiseAt(0.35, 'lowpass', 85, 0.8, tank.pos); }
  }
  if (tank.state === 'drive') {
    T1.subVectors(TANK_STOP, tank.pos); const d = T1.length();
    tank.pos.addScaledVector(T1.normalize(), Math.min(d, 3 * dt));
    if (Math.random() < dt * 5) puff(smokePool, T2.copy(tank.pos).add(T1.set(-3, 1, 0)), { life: 2, s0: 0.6, s1: 2, color: '#4a4846', op: 0.5, vy: 1 });
    if (d < 0.2) { tank.state = 'aim'; tank.t = 0; }
  } else if (tank.state === 'aim') { // swing the gun onto your hole, then fire
    const want = Math.atan2(player.pos.x - tank.pos.x, player.pos.z - tank.pos.z) - tank.g.rotation.y;
    tank.turret.rotation.y += (want - tank.turret.rotation.y) * Math.min(1, dt * 1.5);
    tank.aimT += dt;
    if (tank.aimT > CWD.tankFireEvery - CWD.tankAim && !tank.warned) { tank.warned = true; if (!foot.said.tankAim) { foot.said.tankAim = 1; callout("The tank's turning its gun on us! Keep your head down!", true, 'Sgt. Novak'); } }
    if (tank.aimT > CWD.tankFireEvery) {
      tank.aimT = 0; tank.warned = false;
      const a = tank.turret.rotation.y + tank.g.rotation.y, mz = T1.set(tank.pos.x + Math.sin(a) * 4.2, 2.5, tank.pos.z + Math.cos(a) * 4.2);
      for (let i = 0; i < 4; i++) puff(glowPool, mz, { life: 0.2, s0: 3, s1: 1, color: '#ffd27a' });
      puff(smokePool, mz, { life: 2.5, s0: 2, s1: 6, color: '#8a8680', op: 0.6, vy: 0.5 }); noiseAt(1.4, 'lowpass', 180, 1.3, tank.pos);
      const r = rand(1.5, 5), b = rand(0, 6.28); incoming.push({ t: 0.25, x: player.pos.x + Math.cos(b) * r, z: player.pos.z + Math.sin(b) * r, kind: 'tank' });
    }
  } else if (tank.state === 'dead' && Math.random() < dt * 8) puff(smokePool, T1.copy(tank.pos).setY(2.5), { life: 5, s0: 1.5, s1: 6, color: '#1e1c1a', op: 0.7, vy: 2.5 });
  tank.g.position.copy(tank.pos); tank.g.rotation.y = Math.PI / 2; // (facing +x, toward the line)
}
// Pvt. Hale's bazooka: a rocket from the line into the tank
const rocket = { sp: glowSprite('#ffd090', 1.2), t: -1, from: V(), to: V() }; scene.add(rocket.sp);
function fireBazooka() {
  const hale = soldiers.find(s => s.name === 'Pvt. Hale' && s.alive);
  rocket.from.copy(hale ? hale.pos : player.pos).setY(1.2); rocket.to.copy(tank.pos).setY(1.4); rocket.t = 0;
  noise(0.5, 'bandpass', 700, 0.6); callout('Bazooka! Back blast clear!', true, 'Pvt. Hale');
}
function updateRocket(dt) {
  if (rocket.t < 0) { rocket.sp.material.opacity = 0; return; }
  rocket.t += dt; const k = Math.min(1, rocket.t / 0.9);
  rocket.sp.position.lerpVectors(rocket.from, rocket.to, k); rocket.sp.material.opacity = 1;
  puff(smokePool, rocket.sp.position, { life: 1.2, s0: 0.3, s1: 1, color: '#c8c8c4', op: 0.5 });
  if (k >= 1) {
    rocket.t = -1; tank.state = 'dead'; explosion(V(tank.pos.x, 1.8, tank.pos.z), 8); shake = Math.max(shake, 0.6);
    addGroundFire(tank.pos.x, 2.2, tank.pos.z, 1.6, fireLights[0]);
    foot.score += CWD.scoring.tank; msg('The tank is burning', 2);
    later(1.5, () => callout("Got him! Right in the side!", true, 'Sgt. Novak'));
  }
}

/* ---------- Germans, your squad, the other men on the line ---------- */
const deS = (role, x, z, o = {}) => addSoldier(true, role, x, z, { yaw: 0, ...o });
function spawnSquad(x, z) {
  for (const [name, slot] of SQUAD) addSoldier(false, 'follow', x + (slot - 1) * 2, z + 3 + slot, { name, yaw: Math.PI, slot });
}
function spawnLine() { // paratroopers already in their holes along the line
  HOLES.forEach(([x, z], k) => { if (z < LINE_Z0 && k % 2 === 0 && !(x === MG_HOLE[0] && z === MG_HOLE[1])) { const s = addSoldier(false, 'hold', x, z, { yaw: -Math.PI / 2 }); s.home.set(x, 0, z); s.homeYaw = -Math.PI / 2; } });
  const gunner = addSoldier(false, 'hold', MG_HOLE[0], MG_HOLE[1], { yaw: -Math.PI / 2 }); gunner.home.set(MG_HOLE[0], 0, MG_HOLE[1]); gunner.gunner = true;
}
function spawnPatrolGermans() {
  for (const [x, z] of [[-6, -20], [8, -27], [-9, -36], [-5, -53], [7, -56]]) deS('defend', x, z, { crouch: true });
  mgs[0].crew = deS('crew', TRAIL_NEST.x, TRAIL_NEST.z - 0.8, { crouch: true }); mgs[0].burst = 0; mgs[0].t = 2;
}
function startWave(n) {
  foot.wave = n; foot.waveT = 0;
  for (let k = 0; k < CWD.waves[n - 1]; k++) {
    const z = rand(-160, -236), x = FAR_X + rand(4, 10), dz = rand(-6, 6);
    const wps = [V(-92, 0, z + dz * 0.3), V(-66, 0, z + dz * 0.6), V(-42, 0, z + dz), V(-26 + rand(-3, 3), 0, z + dz)];
    const s = deS('advance', x, z, { wps, yaw: Math.PI / 2 }); s.alerted = true; s.wave = n;
  }
  germanShout(pick(['Vorwärts! Angriff!', 'Los, los! Vorwärts!', 'Sturm! Vorwärts!']));
}
const waveLeft = n => soldiers.filter(s => s.de && s.alive && s.wave === n && s.role !== 'flee').length;

/* ---------- Starting (or restarting from a checkpoint) ---------- */
function snapshot() { return { score: foot.score, kills: foot.kills, shots: foot.shots, hits: foot.hits, taken: player.hits, runT: foot.runT, nades: foot.nades, mags: JSON.parse(JSON.stringify(foot.mags)) }; }
function startPart(cp = 'patrol') {
  initAudio(); if (document.pointerLockElement) document.exitPointerLock();
  clearSoldiers(); hideFootUI();
  for (const b of bullets) if (b.mesh) { b.mesh.visible = false; tracerPool.push(b.mesh); } bullets.length = 0;
  clearPools(); impacts.length = 0; incoming.length = 0; timers.length = 0;
  groundFires.length = 0; fireLights.forEach(l => l.intensity = 0);
  flare.t = 0; flareCool = 8; germanLineT = 0; shellT = 3; pfy = 0;
  mt = 0; shake = 0; hurt = 0; screenFlash = 0; flashScore = 0;
  Object.assign(barrage, { on: false, quietT: 0, salvoT: 0, left: 0, salvos: 0, stopAfter: false });
  tank.state = 'off'; tank.g.visible = false; rocket.t = -1;
  for (const mg of mgs) { mg.crew = null; mg.burst = 0; }
  if (cp === 'patrol' || cp === 'mark' || cp === 'village') run.deaths = 0;
  const drop = DROP_CPS.includes(cp), xmas = XMAS_CPS.includes(cp); setMap(drop ? 'drop' : xmas ? 'xmas' : 'woods'); foot.carry = null; carryView.visible = false; clearXmas();
  const s0 = cp === 'patrol' || cp === 'mark' || cp === 'village' ? null : saved[cp];
  const fresh = { garand: { ammo: CW.garand.clip, spare: CW.garand.spare }, tommy: { ammo: CW.tommy.clip, spare: CW.tommy.spare } };
  Object.assign(foot, { score: s0 ? s0.score : 0, kills: s0 ? s0.kills : 0, shots: s0 ? s0.shots : 0, hits: s0 ? s0.hits : 0, runT: s0 ? s0.runT : 0,
    mags: s0 ? JSON.parse(JSON.stringify(s0.mags)) : fresh, weapon: 'garand', trigger: false, swapT: 0, part: drop ? 'drop' : xmas ? 'xmas' : 'woods', wave: 0, waveT: 0, warnT: 0, boxT: 0 });
  ({ ammo: foot.ammo, spare: foot.spare } = foot.mags.garand);
  if (foot.ammo + foot.spare < 16) foot.spare += 16; // a couple of clips borrowed from the man next to you
  Object.assign(player, { hp: GC.health, dead: false, hits: s0 ? s0.taken : 0, invuln: 0 });
  Object.assign(foot, { stage: cp, stageT: 0, checkpoint: cp, crouch: false, aim: 0, nades: s0 ? Math.max(2, s0.nades) : 3, reloadT: 0, fireCool: 0, kick: 0, nadeCool: 0, throwT: 0,
    hitDirs: [], deadT: 0, lastHit: -99, lastShot: -99, aimTouch: false, yaw: 0, pitch: 0, eye: 1.65, said: {} });
  saved[cp] = snapshot();
  phase = 'foot'; show(null); $('hud').classList.remove('hide');
  $('fade').style.transition = 'opacity 1.2s'; $('fade').style.opacity = 1; setTimeout(() => { $('fade').style.opacity = 0; }, 80);
  rifleView.visible = true; tommyView.visible = false; document.body.classList.add('foot'); objective.style.display = 'block'; $('ammo').style.display = 'block'; $('fbSwap').classList.add('show');
  setPrompt(null); setUse(null); camera.fov = 70; camera.updateProjectionMatrix();
  applyDawn(1); scene.fog.density = CWD.fog;
  fireLights.forEach(l => l.distance = 40);
  if (drop) { startDrop(cp); return; }
  if (xmas) { startXmas(cp); return; }
  // where you start, and who is still out there
  const PH = HOLES[HOLES.length - 4], P = { patrol: [0, 44], barrage: [0, -60], attack: [PH[0], PH[1]] }[cp];
  clockAdd = { patrol: 0, barrage: 12, attack: 24 }[cp];
  player.pos.set(P[0], 0, P[1]); foot.yaw = cp === 'attack' ? Math.PI / 2 : 0; // (facing the field in the attack)
  spawnSquad(P[0], P[1]); spawnLine();
  if (cp === 'patrol') spawnPatrolGermans();
  if (cp === 'barrage') { barrage.on = true; barrage.quietT = 4; }
  if (cp === 'attack') { for (const s of soldiers) if (s.name) s.pos.set(PH[0] + 2, 0, PH[1] + 4 + s.slot * 3); startAttack(); }
  msg({ patrol: 'The Bois Jacques woods · 20 December 1944', barrage: 'The foxhole line', attack: 'Out of the fog' }[cp], 3.5);
  if (cp === 'patrol') setHint(usingMouse ? 'Click to grab the mouse · WASD move · Q switches Garand / Thompson · C crouch' : 'Left side: move · right side: look · SWAP switches Garand / Thompson', 10);
  else if (cp === 'barrage') setHint('When you hear shells whistling in, get into a foxhole (and crouch). Run to the next hole in the quiet between salvos.', 12);
  else setHint('', 0);
}
function startAttack() {
  for (const s of soldiers) if (s.name) { const h = HOLES[HOLES.length - 6 - s.slot]; s.role = 'hold'; s.home.set(h[0], 0, h[1]); s.homeYaw = -Math.PI / 2; } // your squad takes the holes next to yours
  mgs[1].crew = deS('crew', FIELD_NEST.x - 0.8, FIELD_NEST.z, { crouch: true, yaw: Math.PI / 2 }); mgs[1].crew.homeYaw = Math.PI / 2; mgs[1].t = 6;
  later(3, () => callout("Movement in the trees! Here they come, out of the fog!", true, 'Sgt. Novak'));
  later(5, () => startWave(1));
}
function hideFootUI() {
  document.body.classList.remove('foot'); $('obj').style.display = 'none'; $('ammo').style.display = 'none';
  rifleView.visible = false; tommyView.visible = false; $('fbSwap').classList.remove('show'); foot.aimTouch = false; foot.crouch = false; foot.trigger = false; $('fbAim').classList.remove('on'); $('fbCrouch').classList.remove('on');
  setUse(null); mark.on = false;
}
function setHint(text, secs) { $('hint').textContent = text; foot.hintT = secs; }
function say(key, t, text, who = 'Sgt. Novak') { key = foot.stage + ':' + key; if (!foot.said[key] && foot.stageT >= t) { foot.said[key] = 1; callout(text, true, who); } } // (each stage has its own lines)
function checkpoint(cp, text) {
  foot.stage = cp; foot.stageT = 0; foot.checkpoint = cp;
  // the squad shares out what ammo it has at each checkpoint
  foot.mags.garand.spare += CWD.resupplyGarand; foot.mags.tommy.spare += CWD.resupplyTommy; foot.spare += foot.weapon === 'tommy' ? CWD.resupplyTommy : foot.weapon === 'garand' ? CWD.resupplyGarand : 0;
  foot.mags[foot.weapon] = { ammo: foot.ammo, spare: foot.spare };
  saved[cp] = snapshot();
  msg(text, 2.5); setTimeout(() => { if (phase === 'foot') msg('Russo tosses you a couple of clips', 1.5); }, 2600);
}

/* ---------- The stages of the mission ---------- */
function updateStage(dt) {
  foot.stageT += dt;
  const st = foot.stage, z = player.pos.z, S = CWD.scoring;
  if (st !== 'won') foot.runT += dt;
  $('phaseName').textContent = (foot.part === 'drop' ? 'The supply drop · ' : foot.part === 'xmas' ? (foot.stage === 'linkup' || (foot.stage === 'won' && foot.met) ? '26 December · ' : 'Christmas Day · ') : 'Bastogne · ') + fmtTime(foot.runT + run.deaths * CM.deathPenalty);
  if (foot.hintT > 0 && (foot.hintT -= dt) <= 0) $('hint').textContent = '';
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); }
  // in a foxhole you sink down below the edge (smoothly)
  const want = inHole() ? (foot.crouch ? 0.45 - foot.eye : -CWD.holeDepth) : 0; pfy += (want - pfy) * Math.min(1, dt * 7); // (crouched in a hole, your eyes are just at the rim)
  // men in holes sit low; in the barrage your squad dives for the nearest holes during a salvo
  const salvo = barrage.on && barrage.salvoT > 0;
  for (const s of soldiers) if (!s.de && s.alive) {
    if (s.name && st === 'barrage') {
      if (salvo && s.role === 'follow') { const h = nearestHole(s.pos.x, s.pos.z, 25); if (h) { s.role = 'hold'; s.home.set(h[0] + (s.slot - 1) * 0.3, 0, h[1]); } }
      else if (!salvo && s.role === 'hold') s.role = 'follow';
    }
    s.elev = holeAt(s.pos.x, s.pos.z) ? -CWD.holeDepth * 0.75 : 0;
  }
  if (foot.warnT > 0) foot.warnT -= dt;
  if (foot.part === 'drop') { updateDropStage(dt); return; }
  if (foot.part === 'xmas') { updateXmasStage(dt); return; }
  if (st === 'patrol') {
    const gun = mgLive(mgs[0]);
    setObjective(gun ? 'Get back to the line: knock out the machine gun on the trail' : `Get back to the foxhole line: ${Math.max(0, Math.round(z - LINE_Z0))} m`);
    mark.on = true;
    if (gun) { mark.p.set(TRAIL_NEST.x, 1.5, TRAIL_NEST.z); mark.label = 'Machine gun'; } else { mark.p.set(0, 1.5, LINE_Z0); mark.label = 'The line'; }
    say('a', 2, "Quiet now. Krauts got in behind us in the night. The line's straight down this trail.");
    say('b', 12, "Machine gun on the trail! Work around it through the trees, either side!", 'Pvt. Russo');
    if (!gun && !foot.said.mg) { foot.said.mg = 1; msg('Machine gun silenced', 2); foot.score += 500; }
    if (z < LINE_Z0 + 2) {
      foot.score += S.patrol; checkpoint('barrage', 'The foxhole line');
      barrage.on = true; barrage.quietT = 2.5;
      callout("Here it comes! Artillery! Get in a hole, get in a hole!", true, 'Sgt. Novak');
      later(9, () => callout("The machine gun at the north end is nearly out of ammo. Take them this box. Hole to hole, between the salvos!", true, 'Sgt. Novak'));
      setHint('When you hear shells whistling in, get into a foxhole (and crouch). Run to the next hole in the quiet between salvos.', 12);
    }
  } else if (st === 'barrage') {
    const dist = Math.round(Math.hypot(player.pos.x - MG_HOLE[0], z - MG_HOLE[1]));
    setObjective(`Take the ammo to the machine gun at the north end of the line: ${dist} m`);
    mark.on = true; mark.p.set(MG_HOLE[0], 1, MG_HOLE[1]); mark.label = 'Machine gun';
    setUse(dist < 2.2 ? 'ammo' : null);
  } else if (st === 'attack') {
    const n = foot.wave;
    foot.waveT += dt;
    setObjective(n > 0 ? `Hold the line: attack ${n} of ${CWD.waves.length} · ${waveLeft(n)} Germans` : n < 0 ? 'Hold on: the tank is still out there' : 'Get ready: watch the edge of the field');
    const PH = HOLES[HOLES.length - 4], dh = Math.hypot(player.pos.x - PH[0], z - PH[1]);
    mark.on = dh > 10; mark.p.set(PH[0], 1, PH[1]); mark.label = 'Your hole';
    setUse(dh < 2.4 && foot.boxT <= 0 ? 'box' : null); foot.boxT -= dt;
    if (n > 0) { // (0 = between attacks, -1 = all of them beaten)
      const left = waveLeft(n);
      if ((left <= CWD.waveEndsAt && foot.waveT > 10) || foot.waveT > 90) { // the attack breaks: the rest run back into the trees
        for (const s of soldiers) if (s.de && s.alive && s.wave === n) s.role = 'flee';
        foot.score += S.wave; msg(`Attack ${n} beaten back`, 2);
        if (n < CWD.waves.length) { foot.wave = 0; later(6, () => startWave(n + 1)); callout(n === 1 ? "They're falling back! Stay down, they'll come again." : "Here comes another lot!", true, 'Sgt. Novak'); }
        else foot.wave = -1;
        if (n === 1) later(4, startTank);
      }
    }
    if (tank.state === 'aim' && tank.t > 22 && rocket.t < 0 && !foot.said.baz) { foot.said.baz = 1; callout('Hale! Get that bazooka on the tank! Hit it in the side!', true, 'Sgt. Novak'); later(3, fireBazooka); }
    if (foot.wave === -1 && tank.state === 'dead' && rocket.t < 0) {
      foot.stage = 'won'; foot.stageT = 0; foot.score += S.held; mark.on = false;
      msg('The line held', 3); callout("That's it, they've had enough. We held. Nobody's getting through here today.", true, 'Sgt. Novak');
    }
  } else if (st === 'won') {
    setObjective('The line held');
    if (foot.stageT > 7) endPart(true);
  }
}
const USE_LABEL = { ammo: 'HAND OVER THE AMMO', box: 'TAKE AMMO FROM THE BOX', mark0: 'SET OFF ORANGE SMOKE', mark1: 'SET OFF ORANGE SMOKE', mark2: 'SET OFF ORANGE SMOKE', take: 'PICK UP THE BUNDLE', load: 'LOAD IT ON THE TRAILER', loadmed: 'LOAD THE MEDICAL SUPPLIES', red: 'THROW RED SMOKE AT THE HALF-TRACKS', cp: 'TAKE THE BAZOOKA', rockets: 'TAKE BAZOOKA ROCKETS', meet: 'MEET THE LEAD TANK' };
function setUse(kind) { // show or hide the "press E" prompt
  if (kind === foot.useKind) return;
  foot.useKind = kind;
  if (kind) setPrompt(USE_LABEL[kind], usingMouse ? 'Press E' : 'Tap USE'); else setPrompt(null);
  $('fbUse').classList.toggle('show', !!kind);
}
function useAction() {
  if (phase !== 'foot' || !foot.useKind) return;
  const kind = foot.useKind; setUse(null);
  if (foot.part === 'drop') { dropUse(kind); return; }
  if (foot.part === 'xmas') { xmasUse(kind); return; }
  if (kind === 'ammo') {
    foot.score += CWD.scoring.ammo; noise(0.2, 'bandpass', 600, 0.4);
    callout("Ammo! You're a lifesaver. Get in here, the shelling's lifting. That means they're coming.", true, 'Machine gunner');
    barrage.stopAfter = true; if (barrage.salvoT <= 0) barrage.on = false;
    checkpoint('attack', 'Hold the line'); startAttack();
  } else if (kind === 'box') { // a crate of ammo by the machine gun: once per attack
    foot.boxT = 25; foot.mags.garand.spare += 16; foot.mags.tommy.spare += 30; foot.spare += foot.weapon === 'tommy' ? 30 : 16;
    foot.nades = Math.min(4, foot.nades + 1); noise(0.08, 'bandpass', 1800, 0.2); msg('Took ammo and a grenade', 1.5);
  }
}

/* ---------- Medals, and the end of the part ---------- */
const fmtTime = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const MEDALS = ['', 'Bronze', 'Silver', 'Gold'];
// each part has its own medal times and its own saved best
const PARTS = { woods: { key: 'ww2-bastogne-p1', name: 'Part 1', gold: CM.gold, silver: CM.silver, first: 'patrol' }, drop: { key: 'ww2-bastogne-p2', name: 'Part 2', gold: CONFIG.drop.medals.gold, silver: CONFIG.drop.medals.silver, first: 'mark' }, xmas: { key: 'ww2-bastogne-p3', name: 'Part 3', gold: CONFIG.xmas.medals.gold, silver: CONFIG.xmas.medals.silver, first: 'village' } };
const bests = {};
for (const k in PARTS) { bests[k] = { medal: 0, time: 0, score: 0 }; try { bests[k] = { ...bests[k], ...JSON.parse(localStorage.getItem(PARTS[k].key) || '{}') }; } catch (e) {} }
function showBest() {
  const line = k => { const b = bests[k], P = PARTS[k]; return b.medal ? `${P.name} best: ${MEDALS[b.medal]} · ${fmtTime(b.time)} · ${b.score.toLocaleString()} pts` : `${P.name}: Gold under ${fmtTime(P.gold)} with no deaths · Silver under ${fmtTime(P.silver)}`; };
  $('bestLine').innerHTML = line('woods') + '<br>' + line('drop') + '<br>' + line('xmas');
}
showBest();
const HISTORY = 'On 16 December 1944 the Germans launched a huge surprise attack through the snowy Ardennes forest in Belgium and Luxembourg: the Battle of the Bulge. The town of Bastogne, where seven roads met, was vital. The 101st Airborne Division was rushed there in open trucks on 18–19 December, many men without winter coats, helmets or enough ammunition. By 21 December the Germans had surrounded the town. Men of the 506th Parachute Infantry Regiment dug foxholes in the frozen ground of the Bois Jacques woods near Foy and held the line there for weeks in bitter cold. German artillery bursting in the treetops showered splinters down, and the foxholes were often the only safety. The squad and the fights in this part are made up, but the foxhole line in the woods is real.';
const HISTORY2 = 'For days, fog and low cloud kept Allied planes on the ground while the surrounded men in Bastogne ran short of everything: rifle and mortar rounds, food, and above all medical supplies for the wounded crowding the aid stations. On 23 December 1944 the sky cleared. Pathfinders parachuted in to mark the drop zones, and that afternoon about 240 C-47 transport planes flew in low through German flak and dropped over 140 tons of supplies on coloured parachutes. More drops followed over the next days, and gliders brought in surgeons. With the clear sky came P-47 Thunderbolt fighter-bombers, which attacked German tanks, vehicles and positions all around the town. The squad and the fights in this part are made up, but the drop and the air attacks are real.';
const HISTORY3 = 'Before dawn on Christmas Day 1944, German tanks and infantry in white snow suits attacked the north-west side of the Bastogne perimeter, around the village of Champs and near Hemroulle. The paratroopers of the 502nd Parachute Infantry let the tanks roll past their positions and then knocked them out from the side and behind with bazookas, helped by tank destroyers; nearly every German tank that broke in was destroyed. Three days before, the German commander had sent a demand that Bastogne surrender. General Anthony McAuliffe\'s reply was a single word: "NUTS!" On the afternoon of 26 December, Sherman tanks of the 4th Armored Division, part of General Patton\'s Third Army, broke through from the south, and the siege was over, though weeks of hard fighting in the snow followed. The squad and the fights in this part are made up; the battle is real.';
const RETRY = { patrol: 'Try again on the trail', barrage: 'Try again at the line', attack: 'Try again at the machine gun', mark: 'Try again at the wall', drop: 'Try again at the drop', strike: 'Try again: the half-tracks', village: 'Try again in the village', tanks: 'Try again: the tanks', linkup: 'Try again at the roadblock' };
function endPart(success) {
  phase = 'end'; document.exitPointerLock?.();
  hideFootUI(); camera.fov = 70; camera.updateProjectionMatrix();
  if (!success) run.deaths++;
  const time = foot.runT + run.deaths * CM.deathPenalty;
  const score = foot.score + (success ? Math.round(player.hp * GC.scoring.healthBonus) : 0);
  const P = PARTS[foot.part];
  const medal = !success ? 0 : time <= P.gold && run.deaths === 0 ? 3 : time <= P.silver ? 2 : 1;
  let newBest = false, best = bests[foot.part];
  if (medal && (medal > best.medal || (medal === best.medal && time < best.time))) { best = bests[foot.part] = { medal, time: Math.round(time), score }; newBest = true; try { localStorage.setItem(P.key, JSON.stringify(best)); } catch (e) {} }
  const st = foot.stage;
  $('endTitle').textContent = success ? `${MEDALS[medal]} medal` : 'Killed in action';
  $('endTitle').style.color = ['', '#d9a066', '#d8dde3', '#f0c850'][medal] || '';
  const p2 = foot.part === 'drop', p3 = foot.part === 'xmas';
  if (p3) $('endText').textContent = success ? 'The German tanks are burning in the fields, the roadblock is gone, and Patton\'s tanks are in. The siege of Bastogne is broken.' + (newBest ? ' A new best!' : '')
    : st === 'village' ? 'You were killed in the village.' : st === 'tanks' ? 'You were killed fighting the tanks.' : 'You were killed at the roadblock.';
  else if (p2) $('endText').textContent = success ? 'The bundles are in, the half-tracks are burning, and the medical supplies are on their way to the aid station. Bastogne can hold on.' + (newBest ? ' A new best!' : '')
    : st === 'mark' ? 'You were killed marking the drop zone.' : st === 'drop' ? 'You were killed out on the drop zone.' : 'You were killed going for the medical supplies.';
  else $('endText').textContent = success ? 'The Germans have pulled back into the trees and their tank is burning in the field. The line in the woods held.' + (newBest ? ' A new best!' : '')
    : st === 'patrol' ? 'You were killed on the trail, before you ever reached the line.' : st === 'barrage' ? 'You were caught in the open by the shelling.' : 'You were killed holding the line.';
  const rows = success
    ? [[fmtTime(time), 'Time'], [run.deaths, 'Deaths (+' + CM.deathPenalty + ' s each)'], [score.toLocaleString(), 'Score'], [foot.kills, 'Germans hit'], [foot.shots ? Math.round(foot.hits / foot.shots * 100) + '%' : '—', 'Shots on target'], [best.medal ? MEDALS[best.medal] + ' · ' + fmtTime(best.time) : '—', 'Your best']]
    : [[fmtTime(time), 'Time so far'], [run.deaths, 'Deaths'], [foot.kills, 'Germans hit'], [best.medal ? MEDALS[best.medal] + ' · ' + fmtTime(best.time) : '—', 'Your best']];
  $('endStats').innerHTML = rows.map(([b, t]) => `<div><b>${b}</b><span>${t}</span></div>`).join('');
  $('endHistory').textContent = success ? (p3 ? HISTORY3 : p2 ? HISTORY2 : HISTORY) : '';
  $('endNext').textContent = success ? `Gold: under ${fmtTime(P.gold)} with no deaths · Silver: under ${fmtTime(P.silver)}. ` + (p3 ? 'That\'s the end of Bastogne. Thanks for playing!' : p2 ? 'Next: Part 3, Christmas Day.' : 'Next: Part 2, the supply drop.') : 'Retrying keeps your time so far, plus ' + CM.deathPenalty + ' seconds.';
  $('retryBtn').classList.toggle('hide', success); $('nextBtn').classList.toggle('hide', !success || p3); $('nextBtn').textContent = p2 ? 'Part 3: Christmas Day' : 'Part 2: The Supply Drop';
  $('retryBtn').textContent = RETRY[foot.checkpoint] || 'Try again';
  $('hud').classList.add('hide'); setSound(0, 0);
  $('fade').style.transition = 'opacity 1.2s'; $('fade').style.opacity = 0.4;
  show('end'); showBest();
}

/* ---------- Pause, restart, menu ---------- */
let pausedAt = 0;
function pauseGame() { prevPhase = phase; phase = 'paused'; pausedAt = performance.now(); show('pause'); setSound(0, 0); foot.trigger = false; if (document.pointerLockElement) document.exitPointerLock(); }
function resumeGame() { phase = prevPhase; show(null); }
function restartGame() { show(null); run.deaths++; startPart(foot.checkpoint); }
function toMenu() {
  if (document.pointerLockElement) document.exitPointerLock();
  clearSoldiers(); hideFootUI(); clearDrop(); clearXmas(); setMap('woods'); foot.carry = null; timers.length = 0; barrage.on = false; tank.state = 'off'; tank.g.visible = false; rocket.t = -1; pfy = 0;
  camera.fov = 70; camera.updateProjectionMatrix(); applyDawn(1); scene.fog.density = CWD.fog;
  phase = 'menu'; mt = 0; $('hud').classList.add('hide'); setSound(0, 0); $('fade').style.opacity = 0; show('menu');
}
$('startBtn').onclick = () => startPart('patrol');
$('part2Btn').onclick = () => startPart('mark');
$('nextBtn').onclick = () => startPart(foot.part === 'drop' ? 'village' : 'mark');
$('part3Btn').onclick = () => startPart('village');
$('againBtn').onclick = () => startPart(PARTS[foot.part].first);
$('restartBtn').onclick = restartGame;
$('retryBtn').onclick = () => startPart(foot.checkpoint);
$('resumeBtn').onclick = resumeGame;
$('menuBtn').onclick = toMenu;
$('endMenuBtn').onclick = toMenu;
$('pauseBtn').onclick = () => { if (isPlaying()) pauseGame(); };

/* ---------- The set pieces, every frame ---------- */
function updateSetPieces(dt) { updateSnow(dt); updateBarrage(dt); updateTank(dt); updateRocket(dt); }

/* ---------- Behind the menu: the line in the snowy woods, shells bursting far off ---------- */
applyDawn(1); scene.fog.density = CWD.fog; moon.visible = false; moonHalo.visible = false; // (a grey winter morning: no moon)
function updateMenuView(dt) {
  mt += dt;
  updateBullets(dt); updatePool(smokePool, dt); updatePool(glowPool, dt); updateSnow(dt); updateShells(dt);
  flashLight.intensity *= Math.exp(-dt * 9); flashScore *= Math.exp(-dt * 8);
  if ((ambT -= dt) <= 0) { ambT = rand(2, 4); shellHit(rand(-10, 8), rand(-200, -120), 'shell'); }
  const t = mt * 0.04;
  camera.position.set(-2 + Math.sin(t) * 3, 1.7, -100 - (mt * 0.6) % 60); camera.lookAt(-60, 3, camera.position.z - 30);
}
