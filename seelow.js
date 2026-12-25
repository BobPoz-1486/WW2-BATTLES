/* =====================================================================
   SEELOW SET PIECES: the barrage, the searchlights, the red flares,
   our T-34s rolling across the valley, and the German 88 firing at them.
   ===================================================================== */
const SL = CONFIG.city;

/* ---------- The barrage: thousands of guns firing at the heights ---------- */
const barrage = { level: 0, t: 0 };     // level: 1 = the full barrage, 0.25 = after it lifts to the German rear, 0 = over
const bFlashes = Array.from({ length: 24 }, () => { const s = glowSprite('#ffc070', 1); scene.add(s); return { s, t: 0 }; }); // shell bursts far away, and our guns firing behind us
function startBarrage() { barrage.level = 1; noise(2.5, 'lowpass', 120, 0.9); }
function liftBarrage() { barrage.level = 0.25; }
function bFlash(x, y, z, size, life) { const f = bFlashes.find(f => f.t <= 0) || bFlashes[0]; f.s.position.set(x, y, z); f.s.scale.set(size, size, 1); f.t = f.life = life; }
function updateBarrage(dt) {
  for (const f of bFlashes) { if (f.t > 0) f.t -= dt; f.s.material.opacity = f.t > 0 ? f.t / f.life : 0; }
  const L = barrage.level * DETAIL;
  if (L <= 0) return;
  barrage.t -= dt;
  if (barrage.t > 0) return;
  barrage.t = rand(0.03, 0.09) / Math.max(0.15, L);
  if (Math.random() < 0.55) { // a shell bursting on the heights (beyond the trenches, away from the route)
    const x = rand(-260, 260), z = rand(-300, -520), y = landY(x, z);
    bFlash(x, y + 4, z, rand(18, 34), rand(0.2, 0.45));
    if (Math.random() < 0.25 * DETAIL) puff(smokePool, T1.set(x, y + 6, z), { life: rand(5, 9), s0: 8, s1: 26, color: '#2e2a26', op: 0.7, vy: 2 });
    if (Math.random() < 0.3) sndBoom(rand(0.08, 0.2) * barrage.level, Math.random() < 0.3);
  } else { // one of our guns firing, back along the river
    bFlash(rand(-300, 300), 3, rand(140, 340), rand(10, 20), 0.12);
    if (Math.random() < 0.15) sndBoom(rand(0.05, 0.12) * barrage.level, false);
  }
  if (barrage.level > 0.5 && Math.random() < 0.08) { const x = (Math.random() < 0.5 ? -1 : 1) * rand(40, 120), z = rand(-240, -300); explosion(V(x, landY(x, z) + 0.5, z), 6); } // big ones you can see land
  if (barrage.level > 0.5) shake = Math.max(shake, 0.12); // the ground trembles
}

/* ---------- The searchlights: they were meant to blind the Germans, but they lit up the smoke behind our men ---------- */
const lights = { on: false, k: 0, beams: [] };
{
  const geo = new THREE.CylinderGeometry(0.6, 16, 420, 12, 1, true); geo.translate(0, 210, 0); geo.rotateX(-Math.PI / 2); // (points toward -z)
  for (let k = 0; k < 12; k++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#dfe6ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    const x = -55 + k * 10 + rand(-2, 2); m.position.set(x, 2.5, 50 + rand(0, 8)); m.rotation.set(rand(0.02, 0.12), rand(-0.12, 0.12), 0); m.visible = false; scene.add(m);
    const lamp = glowSprite('#f4f6ff', 5); lamp.position.copy(m.position); scene.add(lamp);
    lights.beams.push({ m, lamp, sway: rand(0, 6) });
  }
}
const SMOKE_LIT = new THREE.Color('#44443f');
function setLights(on) { if (on && !lights.on) noise(0.25, 'lowpass', 300, 0.6); lights.on = on; }
const lightsOnYou = () => lights.k > 0.5 && player.pos.z > SLOPE_Z0; // (used by the Germans' eyes: in the searchlights they can see you)
function updateLights(dt) {
  lights.k += ((lights.on ? 1 : 0) - lights.k) * Math.min(1, dt * (lights.on ? 4 : 0.6));
  for (const b of lights.beams) {
    b.m.visible = lights.k > 0.01; b.m.material.opacity = 0.09 * lights.k; b.lamp.material.opacity = lights.k;
    b.m.rotation.y = Math.sin(mt * 0.07 + b.sway) * 0.08;
  }
  // the beams light up the smoke: the night goes milky grey and you can't see far
  if (mapMode === 'city') {
    const k = lights.k * (camera.position.z > SLOPE_Z0 ? 1 : 0.35);
    scene.fog.color.copy(scene.background).lerp(SMOKE_LIT, k * 0.6);
    scene.fog.density = 0.0026 + k * 0.0032;
  }
}

/* ---------- Red flares: the signal to attack ---------- */
const reds = Array.from({ length: 4 }, () => { const s = glowSprite('#ff4030', 9); scene.add(s); return { s, t: 0, x: 0, z: 0, vy: 0 }; });
const redLight = new THREE.PointLight('#ff3020', 0, 200, 1.6); scene.add(redLight);
function redFlares() { reds.forEach((r, k) => { r.t = 7 + k * 0.4; r.x = player.pos.x - 30 + k * 20; r.z = TRENCH_Z + 4; r.y = 1; r.vy = 32; }); noise(0.4, 'bandpass', 700, 0.4); }
function updateReds(dt) {
  let bright = 0;
  for (const r of reds) {
    if (r.t <= 0) { r.s.material.opacity = 0; continue; }
    r.t -= dt; r.vy = Math.max(-2, r.vy - 12 * dt); r.y += r.vy * dt;
    r.s.position.set(r.x, r.y, r.z); r.s.material.opacity = Math.min(1, r.t); bright = Math.max(bright, Math.min(1, r.t));
    if (Math.random() < 0.3) puff(smokePool, r.s.position, { life: 2.5, s0: 0.8, s1: 2.5, color: '#6a4a44', op: 0.35 });
  }
  redLight.position.set(player.pos.x, 40, TRENCH_Z); redLight.intensity = 1.6 * bright;
}

/* ---------- Our T-34s: rolling across the valley behind you, then stuck at the canal ---------- */
const tanks34 = [];
for (const [x, stopZ] of [[-36, -14], [-18, -58], [-8, -92], [38, -96]]) {
  const g = new THREE.Group(), turret = new THREE.Mesh(t34TurretGeo, tColorMat);
  g.add(new THREE.Mesh(t34Geo, tColorMat), turret); turret.position.set(0, 1.85, 0.2); g.rotation.y = Math.PI; // (the model faces +z: turn it to face the heights)
  g.visible = false; scene.add(g);
  tanks34.push({ g, turret, x, stopZ, z: 70, on: false, burning: false, fireT: rand(4, 8), rumbleT: 0, fire: null });
}
function startTanks() { tanks34.forEach((t, k) => { t.on = true; t.z = 70 + k * 8; t.g.visible = true; }); }
function updateTanks(dt) {
  for (const t of tanks34) {
    if (!t.on) continue;
    if (!t.burning) {
      if (t.z > t.stopZ) { // driving (slowly: the valley floor is soft mud)
        t.z = Math.max(t.stopZ, t.z - SL.tankSpeed * dt);
        if ((t.rumbleT -= dt) <= 0) { t.rumbleT = 0.3; noiseAt(0.35, 'lowpass', 90, 0.7, T1.set(t.x, 1, t.z)); }
        if (Math.random() < dt * 5) puff(smokePool, T1.set(t.x, 1.2, t.z + 3), { life: 2, s0: 0.6, s1: 2, color: '#4a4846', op: 0.5, vy: 1 });
      } else if ((t.fireT -= dt) <= 0) { // stuck: firing at the heights
        t.fireT = rand(5, 9);
        T1.set(t.x, 2.2, t.z - 4); bFlash(T1.x, T1.y, T1.z, 5, 0.12); lightFlash(T1, 0.8); noiseAt(0.5, 'lowpass', 160, 0.9, T1);
        const x = (Math.random() < 0.5 ? -1 : 1) * rand(30, 70), z = rand(-235, -290); setTimeout(() => { if (phase === 'foot') explosion(V(x, landY(x, z) + 0.5, z), 4); }, 500);
      }
    }
    t.g.position.set(t.x, groundY(t.x, t.z) * 0.3, t.z); t.g.rotation.x = t.z <= t.stopZ && !t.burning ? 0.04 : 0; // (nose down in the mud once stuck)
    // don't walk through a tank
    const dx = player.pos.x - t.x, dz = player.pos.z - t.z;
    if (Math.abs(dx) < 1.9 && Math.abs(dz) < 3.4) player.pos.x = t.x + Math.sign(dx || 1) * 1.9;
  }
}
function hitTank(t, quiet) { // the 88 knocks out a T-34
  t.burning = true; if (!quiet) explosion(V(t.x, 1.5, t.z), 7); addGroundFire(t.x, 1.8, t.z, 2.2, null);
  t.turret.rotation.set(0.15, 0.6, 0.1);
}

/* ---------- The 88: turned against our tanks once you're on the slope ---------- */
function update88(dt) {
  gun88.flash.material.opacity *= Math.exp(-dt * 14);
  if (!gun88.alive || phase !== 'foot' || !['slope', 'top', 'charge'].includes(foot.stage)) return;
  const live = tanks34.filter(t => t.on && !t.burning), target = live[0] || tanks34.find(t => t.on);
  if (!target) return;
  const want = Math.atan2(target.x - GUN88.x, target.z - GUN88.z); // turn toward the tank (the gun points +z)
  gun88.top.rotation.y += (want - gun88.top.rotation.y) * Math.min(1, dt * 0.8);
  if ((gun88.fireT -= dt) > 0) return;
  gun88.fireT = SL.gun88Every * rand(0.8, 1.2);
  gun88.flash.material.opacity = 1; gun88.barrel.getWorldPosition(T1); lightFlash(T1, 1.2);
  const d = camera.position.distanceTo(T1); sndBoom(clamp(1.2 - d / 300, 0.15, 1), true); if (d < 30) shake = Math.max(shake, 0.8);
  puff(smokePool, T1.add(T2.set(Math.sin(gun88.top.rotation.y) * 6, 0, Math.cos(gun88.top.rotation.y) * 6)), { life: 2.5, s0: 2, s1: 6, color: '#8a847a', op: 0.6, vy: 1 });
  if (live.length && Math.random() < 0.6) setTimeout(() => { if (phase === 'foot' && !target.burning) { hitTank(target); if (!foot.said.tankHit) { foot.said.tankHit = 1; callout("They got another one! That gun is murdering our tanks!", true, 'Pvt. Akhmedov'); } } }, 900);
}
function blow88() { // the charge goes off: the gun is finished
  gun88.alive = false; gun88.g.visible = false; gun88.wreck.visible = true;
  const p = V(GUN88.x, HEIGHTS + 1.5, GUN88.z);
  explosion(p, 12); explosion(p.clone().add(V(1, 1.5, -1)), 8); lightFlash(p, 3); sndBoom(1, true); setTimeout(() => sndBoom(0.6, true), 250);
  for (let i = 0; i < 14; i++) puff(smokePool, T1.set(GUN88.x + rand(-3, 3), HEIGHTS + rand(0, 4), GUN88.z + rand(-3, 3)), { life: rand(4, 7), s0: 3, s1: 10, color: '#2a2622', op: 0.85, vy: 2 });
  addGroundFire(GUN88.x, HEIGHTS + 0.8, GUN88.z, 2.0, fireLights[1]);
  const d = Math.hypot(player.pos.x - GUN88.x, player.pos.z - GUN88.z);
  shake = Math.max(shake, clamp(2 - d / 15, 0.4, 2)); if (d < 15) muffle(clamp(1 - d / 15, 0.2, 1));
  if (d < 10) hitPlayerFoot((1 - d / 10) * 120, p); // too close!
  for (const s of soldiers) if (s.alive && Math.hypot(s.pos.x - GUN88.x, s.pos.z - GUN88.z) < 7) killSoldier(s, false);
  msg('The 88 is destroyed', 3);
}

/* ---------- Every frame, and resetting ---------- */
function updateSeelow(dt) {
  if (mapMode !== 'city') return;
  updateBarrage(dt); updateLights(dt); updateReds(dt); updateTanks(dt); update88(dt);
}
function resetSeelow(cp) {
  const menu = cp === 'menu';
  barrage.level = menu ? 0.45 : cp === 'barrage' ? 0 : cp === 'top' ? 0 : 0.25; barrage.t = 0;
  lights.on = menu || cp === 'plain' || cp === 'canal'; lights.k = lights.on ? 1 : 0;
  for (const r of reds) r.t = 0;
  gun88.alive = true; gun88.g.visible = true; gun88.wreck.visible = false; gun88.fireT = 6; gun88.top.rotation.y = 0;
  const started = !menu && cp !== 'barrage';
  tanks34.forEach((t, k) => { // from a checkpoint, the tanks are where they would be by then
    t.on = started; t.g.visible = started; t.burning = false; t.turret.rotation.set(0, 0, 0); t.fireT = rand(3, 8);
    t.z = cp === 'plain' ? 70 + k * 8 : t.stopZ;
  });
  if (cp === 'top') { hitTank(tanks34[2], true); hitTank(tanks34[0], true); } // the 88 has already hit two of them
}
