/* =====================================================================
   PART 2: THE CAVES, 20 to 22 February 1945. From the smashed ground on the neck to the foot of the volcano. Men come out of hidden
   tunnel mouths and keep coming until each one is sealed with a charge; a Sherman helps in the open; then a dark tunnel by flashlight.
   Stages: ash, tank, cave, out, won. Settings: CONFIG.caves. The tunnels lie far off to the side of the island (x over 2500), so the
   island can be hidden while you are down there. Shared things (soldiers' orders, medals, starting again) are in iwo_play.js.
   ===================================================================== */
const CA = CONFIG.caves, caLevel = () => [CA.easy, CA.normal, CA.hard][DIFF.n] || CA.normal;
const CAVE_START = { ash: [-91, -141, 1.75], tank: [-108, -141, 1.6], cave: [3000, -1.6, 0], out: [-182.5, -110, -1.75] }; // where you start: across, toward the sea, which way you look
const CAVE_USE = { seal: 'SEAL IT WITH A CHARGE', enter: 'GO INTO THE TUNNEL', fuse: 'SET THE CHARGE' };
const CAVE_RETRY = { ash: 'Try again', tank: 'Try again with the tank', cave: 'Try again in the tunnel', out: 'Try again at the foot of the volcano' };
const CAVE_DEAD = { ash: 'You were killed crossing the smashed ground.', tank: 'You were killed beside the tank.', cave: 'You were killed in the tunnels.', out: 'You were killed at the foot of the volcano.' };
const CAVE_HISTORY = 'It took the Marines about three days, from 20 to 22 February 1945, to fight their way to the foot of Mount Suribachi and around it, much of the time in rain. The Japanese had dug more than 11 miles (18 km) of tunnels under Iwo Jima, with many hidden openings, so men could fire from one place and come out again from another, often behind the Marines. Tanks, explosives, grenades and flamethrowers were used to close the openings one by one; many of the defenders never came out. They were ordinary men too, far from home, short of water, and told not to surrender. The last two gave themselves up in January 1949, almost four years later. You, your squad and these tunnels are made up; the tunnels, the hidden openings and the slow fight for the foot of the volcano are true.';

/* ---------- The weather: a grey sky over this part ---------- */
const WEATHER = { summit: [IW.sunColour, IW.sunPower, IW.shadeColour, IW.shadePower * 1.55, IW.haze, IW.hazeThick, IW.zenith, 0], clear: [IW.sunColour, IW.sunPower, IW.shadeColour, IW.shadePower, IW.haze, IW.hazeThick, IW.zenith, 0], grey: ['#fff2dc', 0.98, '#b9b7b1', 1.06, '#a0a6a9', 0.0017, '#737d85', 1] };
function iwWeather(k) { const [a, ap, b, bp, h, t, z, g] = WEATHER[k]; iwU.sunC.value.set(a).multiplyScalar(ap); iwU.skyC.value.set(b).multiplyScalar(bp); iwU.hazeC.value.set(h); iwU.haze.value = t; iwU.zenC.value.set(z); iwU.grey.value = g; }

/* ---------- The tunnel mouths: a mound of earth with a timbered hole in it. +z is the way out ---------- */
const MOUTHS = { // across, toward the sea, which way it opens, true = hidden under brushwood until it opens
  A: [-119, -157, 1.1], B: [-107, -131, 2.4, true], C: [-139, -156, 0.35], D: [-130, -121, 2.95], E: [-129, -153, 0.25, true],
  X: [-187, -110, 1.57], F: [-190, -132, 1.0], G: [-187, -93.5, 1.75], H: [-161, -121, -1.75, true],
};
const mouths = {}, sticks = []; // sticks = charges with a burning fuse
const mouthAt = (M, u, w, out) => out.set(M.x + u * Math.cos(M.a) + w * Math.sin(M.a), 0, M.z - u * Math.sin(M.a) + w * Math.cos(M.a));
function mouthShapes() {
  const L = [], wood = ['#54432f', '#46382a', '#5d4b35'], B = (w, h, d, x, y, z, c, rz = 0) => L.push([tf(new THREE.BoxGeometry(w, h, d), x, y, z, 0, 0, rz), c]);
  const mound = (seed, r, low) => { const g = new THREE.SphereGeometry(1, 20, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.3 * (iwNoise(x * 2.1 + seed, z * 2.1 + y + 40) - 0.5) + 0.12 * (iwNoise(x * 6 + seed, z * 6 + y * 5) - 0.5); p.setXYZ(i, x * k * r, y * k * 1.95 * low, z * k * r - 1.7); } g.computeVertexNormals(); return g; };
  const hood = () => { L.length = 0; for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) B(0.16, 0.36, 1.3, s * 0.78, 0.16 + k * 0.36, 0.35, wood[k % 3], rand(-0.04, 0.04)); B(0.2, 1.5, 0.2, s * 0.68, 0.72, 0.98, wood[1]); } for (let k = 0; k < 5; k++) L.push([tf(new THREE.CylinderGeometry(0.13, 0.13, 2, 7).rotateZ(Math.PI / 2), 0, 1.5 + (k % 2) * 0.03, -0.12 + k * 0.27), wood[k % 3]]); return mergeColored(L); };
  const bags = mergeColored([0, 1, 2, 3, 4, 5].map(k => [tf(new THREE.SphereGeometry(0.34, 8, 6), (k < 3 ? -1 : 1) * (1.05 + (k % 3) * 0.12), 0.12 + (k % 3) * 0.3, 1.0 + (k % 2) * 0.1, 0, k, 0, 1.25, 0.5, 0.8), ['#6d6450', '#7a705a', '#625a48'][k % 3]]));
  const rub = []; for (let k = 0; k < 15; k++) { const a = k * 2.4, r = 0.25 + (k % 5) * 0.24; rub.push([tf(iwRock(k + 3), Math.cos(a) * r * 1.2, 0.15 + (k % 4) * 0.28, 0.75 + Math.sin(a) * r, k, k * 2, 0, 0.42 + (k % 3) * 0.14, 0.36, 0.42), ['#4b443b', '#5a5146', '#3b352f'][k % 3]]); } for (let k = 0; k < 4; k++) rub.push([tf(new THREE.CylinderGeometry(0.09, 0.11, 1.7, 6), -0.7 + k * 0.45, 0.75, 1.1, 0.9 + k * 0.13, k * 1.7, 0.6 - k * 0.5), wood[k % 3]]);
  const lid = []; for (let k = 0; k < 9; k++) { const g = iwScrub(k + 2); lid.push([k, g]); }
  return { mound: [mound(3, 2.35, 1), mound(9, 2.55, 0.92)], hood: hood(), bags, rubble: mergeColored(rub), brush: iwScrub(4) };
}
let MS = null;
function mouthMake(k, [x, z, a, hidden]) {
  const g = new THREE.Group(), M = mouths[k] = { k, x, z, a, hidden: !!hidden, y: 0, g, open: false, sealed: false, t: 0, men: [], hush: 0, smokeT: 0 }, add = (geo, mat, o = g) => { const m = new THREE.Mesh(geo, mat); o.add(m); return m; };
  const p = V(); let y = 1e9; for (const [u, w] of [[0, 1.4], [-1.2, 0.6], [1.2, 0.6], [0, 0]]) { mouthAt(M, u, w, p); y = Math.min(y, iwH0(p.x, p.z)); } M.y = y; g.position.set(x, y, z); g.rotation.y = a; g.scale.y = 1.22; // tall enough for a man
  if (!MS.dirt) MS.dirt = MS.mound.map(m => { const q = m.clone(), n = q.attributes.position.count, c = new Float32Array(n * 3), A = new THREE.Color('#332d25'), B = new THREE.Color('#51483b'), C = new THREE.Color(); for (let i = 0; i < n; i++) { C.copy(A).lerp(B, iwNoise(q.attributes.position.getX(i) * 2.4, q.attributes.position.getZ(i) * 2.4 + 9)); c.set([C.r, C.g, C.b], i * 3); } q.setAttribute('color', new THREE.BufferAttribute(c, 3)); return q; });
  M.mound = add(MS.dirt[k.charCodeAt(0) % 2], iwMats.soft); M.hood = add(MS.hood, iwMats.soft); M.bags = add(MS.bags, iwMats.soft); M.hole = add(new THREE.PlaneGeometry(1.42, 1.5).translate(0, 0.72, 0.8), new THREE.MeshBasicMaterial({ color: '#070605' })); M.rubble = add(MS.rubble, iwMats.soft);
  M.lid = new THREE.Group(); g.add(M.lid); for (let i = 0; i < 9; i++) { const m = add(MS.brush, iwMats.lit, M.lid); m.position.set(-0.8 + (i % 3) * 0.8, 0.05 + Math.floor(i / 3) * 0.55, 1.05 - Math.floor(i / 3) * 0.16); m.rotation.set(0.6, i * 1.9, 0); m.scale.setScalar(1.15); }
  world.add(g); mouthShow(M);
}
function mouthShow(M) { const shut = M.hidden && !M.open && !M.sealed; M.lid.visible = shut; M.hood.visible = !shut && !M.sealed; M.bags.visible = !shut; M.hole.visible = !shut && !M.sealed; M.rubble.visible = M.sealed; M.mound.scale.y = M.sealed ? 0.8 : 1; }
function mouthOpen(k, shout) { // men start coming out
  const M = mouths[k]; if (M.open || M.sealed) return; M.open = true; M.out = 0; M.t = 0.2; mouthShow(M); if (M.hidden) { const p = mouthAt(M, 0, 1.2, V()); p.y = M.y + 0.8; for (let i = 0; i < 9; i++) puff(smokePool, p, { life: rand(0.8, 1.6), s0: 0.5, s1: 1.8, color: '#5f574a', op: 0.8, vx: rand(-2, 2), vy: rand(1, 3), vz: rand(-2, 2), grav: 4 }); noiseAt(0.4, 'lowpass', 500, 0.6, p); }
  if (shout) { callout(shout[1], true, shout[0]); calloutT = 3.2; }
}
function mouthMan(M, charge) {
  const p = mouthAt(M, 0, -0.9, V()), s = addSoldier(true, 'defend', p.x, p.z, { yaw: M.a, gun: charge ? 'none' : Math.random() < 0.14 ? 'lmg99' : 'rifle99b' }); s.alerted = true; s.out = { M, charge, w: -0.9 }; M.men.push(s); return s;
}
const foesNow = () => soldiers.reduce((n, s) => n + (s.de && s.alive ? 1 : 0), 0);
function mouthsTick(dt) {
  const L = part === 3 ? flLevel() : caLevel();
  for (const k in mouths) { const M = mouths[k]; if (M.sealed) { if ((M.smokeT -= dt) <= 0 && M.smokeFor > 0 && camera.position.distanceTo(M.g.position) < 110) { M.smokeFor -= 0.3; M.smokeT = 0.3 / DETAIL; puff(smokePool, mouthAt(M, rand(-0.6, 0.6), 0.9, T1).setY(M.y + 0.6), { life: rand(3, 5), s0: 0.6, s1: 3, color: '#4a453e', op: 0.5, vx: -0.8, vy: rand(0.7, 1.5) }); } continue; }
    if (!M.open || phase !== 'foot') continue; M.hush -= dt; M.men = M.men.filter(s => s.alive); if ((M.t -= dt) > 0) continue; M.t = L.every * rand(0.8, 1.25) * (M.out < L.men ? 0.3 : 1); // (the first few come out close together)
    if (M.hush > 0 || M.men.length >= L.men || foesNow() >= L.most) continue; M.out++; mouthMan(M, (part === 3 ? foot.stage === 'hold' && FL.fallen <= 0 : foot.stage === 'tank' && tank.on && !tank.done) && Math.random() < L.runners);
  }
}
function mouthRun(s, dt) { // out of the dark; then to cover, or at the tank with a charge
  if (s.out.pole !== undefined) return poleMan(s); const o = s.out, M = o.M; s.crouch = false; s.moving = 0; if (s.pinT > 0) s.pinT -= dt;
  if (o.w < 2.3) { o.w += 3.4 * dt; mouthAt(M, 0, o.w, s.pos); s.yaw = M.a; s.moving = 3.4; return; }
  if (o.charge && part === 3) return flagRush(s, dt); if (part === 3 && foot.stage === 'hold' && flagStorm(s, dt)) return;
  if (!o.charge || !tank.on || tank.done) { s.out = null; s.home.copy(s.pos); s.homeYaw = M.a; s.gbHome = null; s.heat = 3; s.gbNext = 0; s.fireT = rand(0.7, 1.4); return; }
  if (!o.told) { o.told = true; enemyShout('Totsugeki!'); callout('He\'s got a charge! Keep him off the tank!', true, 'Sgt. Dolan'); calloutT = 2.4; }
  moveSoldier(s, tank.x, tank.z, 4.3, dt, false); const d = Math.hypot(tank.x - s.pos.x, tank.z - s.pos.z);
  if (d < 3) { killSoldier(s, false); explosion(T1.set(s.pos.x, iwH(s.pos.x, s.pos.z) + 0.8, s.pos.z), 6); blastNear(s.pos.x, s.pos.z, 7, 60, false); tank.stuck = CA.repair; tank.hits++; callout('We\'re hit! The track\'s off! Cover us while we fix it!', true, 'Tank crew'); calloutT = 3; }
}
function blastNear(x, z, r, dmg, foes) { // what a blast does to people near it
  const d = Math.hypot(player.pos.x - x, player.pos.z - z); if (d < r) hitPlayerFoot(Math.pow(1 - d / r, 1.1) * dmg, V(x, 0, z)); if (d < 45) { shake = Math.max(shake, 1.2 - d / 40); if (d < 14) muffle(clamp(1 - d / 14, 0.2, 1)); }
  if (foes) for (const s of soldiers) if (s.de && s.alive && Math.hypot(s.pos.x - x, s.pos.z - z) < r) killSoldier(s, true);
}
function mouthSeal(M) { // the charge goes off and the way out is buried
  M.sealed = true; M.open = false; M.smokeFor = 9; mouthShow(M); const p = mouthAt(M, 0, 1, V()); p.y = M.y + 0.8; explosion(p, 6.5); for (let i = 0; i < 14; i++) puff(smokePool, p, { life: rand(1.4, 3), s0: 0.7, s1: 3, color: i % 3 ? '#4d463c' : '#2c2824', op: 0.9, vx: rand(-4, 4), vy: rand(3, 11), vz: rand(-4, 4), grav: 9 });
  blastNear(p.x, p.z, 6, 95, true); foot.score += CA.scoring.seal; msg('Sealed', 1.4); for (const s of soldiers) if (s.de && s.alive && s.out && s.out.M === M && s.out.w < 1.5) killSoldier(s, true);
}
const stickGeo = new THREE.BoxGeometry(0.34, 0.2, 0.26), stickMat = new THREE.MeshBasicMaterial({ color: '#2f2c22' });
function setCharge(M) { const p = mouthAt(M, 0.2, 1.15, V()); p.y = iwH(p.x, p.z) + 0.12; const m = new THREE.Mesh(stickGeo, stickMat); m.position.copy(p); m.rotation.y = 0.6; scene.add(m); sticks.push({ M, m, t: CA.fuse, tick: 0 }); M.hush = 99; M.fused = true; foot.throwT = 0.7; noise(0.3, 'highpass', 3500, 0.15); callout('Fire in the hole! Get back!', true, 'You'); calloutT = 2.4; }
function sticksTick(dt) { for (let i = sticks.length - 1; i >= 0; i--) { const s = sticks[i]; if ((s.tick -= dt) <= 0) { s.tick = 0.09; puff(glowPool, T1.copy(s.m.position).add(T2.set(0.1, 0.16, 0)), { life: 0.2, s0: 0.28, s1: 0.05, color: '#ffd9a0', vy: 1 }); noiseAt(0.08, 'highpass', 4200, 0.12, s.m.position); } if ((s.t -= dt) <= 0) { scene.remove(s.m); sticks.splice(i, 1); mouthSeal(s.M); } } }

/* ---------- The Sherman ---------- */
const tank = { on: false, x: 0, z: 0, yaw: 0, turn: 0, speed: 0, i: 0, stuck: 0, hits: 0, gunT: 0, mgT: 0, mgLeft: 0, mgFoe: null, done: false, shells: 0, moving: false, g: null, tur: null };
const TANK_WAY = [[-88, -136.5], [-104, -136], [-121, -139], [-138, -140], [-151, -139.5]]; // it waits at the 2nd place for C and D, and at the 4th for E
const FORT = { x: -176, z: -152, a: 1.3, alive: true, gun: V() }; // the concrete post at the foot of the volcano; only the tank can crack it
function tankAt(i) { const [x, z] = TANK_WAY[i], [a, b] = TANK_WAY[Math.min(i + 1, TANK_WAY.length - 1)]; Object.assign(tank, { on: true, x, z, i: i + 1, yaw: i < TANK_WAY.length - 1 ? Math.atan2(a - x, b - z) : -1.7, turn: 0, speed: 0, stuck: 0, hits: 0, gunT: 2, mgT: 3, mgLeft: 0, done: false, shells: 0, moving: false }); }
const tankHum = () => part === 2 && tank.on ? 0.17 * clamp(1 - Math.hypot(player.pos.x - tank.x, player.pos.z - tank.z) / 75, 0, 1) * (tank.moving ? 1 : 0.55) : 0;
const inTank = (x, z, w, l) => { const dx = x - tank.x, dz = z - tank.z, s = Math.sin(tank.yaw), c = Math.cos(tank.yaw), u = dx * c - dz * s, v = dx * s + dz * c; return Math.abs(u) < w && Math.abs(v) < l ? [u, v] : null; };
function tankHides(from) { if (!tank.on) return false; for (let t = 0.05; t < 1; t += 0.04) if (inTank(from.x + (player.pos.x - from.x) * t, from.z + (player.pos.z - from.z) * t, 1.5, 2.9)) return true; return false; } // is it between you and him?
function tankPush(p, r) { const q = inTank(p.x, p.z, 1.6 + r, 3 + r); if (!q) return; let [u, v] = q; if (1.6 + r - Math.abs(u) < 3 + r - Math.abs(v)) u = Math.sign(u || 1) * (1.6 + r); else v = Math.sign(v || 1) * (3 + r); const s = Math.sin(tank.yaw), c = Math.cos(tank.yaw); p.x = tank.x + u * c + v * s; p.z = tank.z - u * s + v * c; }
function tankTick(dt) {
  tank.g.visible = tank.on; if (!tank.on) return; const T = tank; T.moving = false; let aim = 0;
  if (foot.stage === 'tank') {
    const go = T.i < TANK_WAY.length && (T.i < 2 || (mouths.C.sealed && mouths.D.sealed)) && (T.i < 4 || mouths.E.sealed), far = Math.hypot(player.pos.x - T.x, player.pos.z - T.z) > 32;
    if (T.stuck > 0) { T.stuck -= dt; if (Math.random() < dt * 4) puff(smokePool, T1.set(T.x, iwH(T.x, T.z) + 1.4, T.z), { life: 3, s0: 0.8, s1: 3.4, color: '#2a2725', op: 0.55, vy: 1.4, vx: -0.6 }); if (T.stuck <= 0) callout('Track\'s back on. Rolling!', true, 'Tank crew'); }
    else if (go && !far) { const [tx, tz] = TANK_WAY[T.i], dx = tx - T.x, dz = tz - T.z, d = Math.hypot(dx, dz); if (d < 0.6) T.i++; else { const w = Math.atan2(dx, dz), e = Math.atan2(Math.sin(w - T.yaw), Math.cos(w - T.yaw)); T.yaw += clamp(e, -0.5 * dt, 0.5 * dt); T.speed += (CA.tankSpeed - T.speed) * Math.min(1, dt); T.x += Math.sin(T.yaw) * T.speed * dt; T.z += Math.cos(T.yaw) * T.speed * dt; T.moving = true; if ((T.dust = (T.dust || 0) - dt) <= 0) { T.dust = 0.25 / DETAIL; puff(smokePool, T1.set(T.x - Math.sin(T.yaw) * 3 + rand(-1.4, 1.4), iwH(T.x, T.z) + 0.3, T.z - Math.cos(T.yaw) * 3), { life: 2.4, s0: 0.6, s1: 2.6, color: '#6b6357', op: 0.35, vy: 0.5 }); } } }
    if (!T.moving) T.speed = 0;
    if (T.i >= TANK_WAY.length && FORT.alive) { aim = Math.atan2(FORT.gun.x - T.x, FORT.gun.z - T.z) - T.yaw; const e = Math.atan2(Math.sin(aim - T.turn), Math.cos(aim - T.turn)); if (Math.abs(e) < 0.03 && (T.gunT -= dt) <= 0) tankShell(); }
  }
  // its machine gun helps against men in the open
  if (T.mgLeft > 0 && T.mgFoe) { const f = T.mgFoe; aim = Math.atan2(f.pos.x - T.x, f.pos.z - T.z) - T.yaw; if ((T.mgLeft -= dt) <= 0 && f.alive && Math.random() < caLevel().tankHits) killSoldier(f, false); if ((T.mgF = (T.mgF || 0) - dt) <= 0) { T.mgF = 0.11; const p = tankMuzzle(T3, 1.7, 0.35); T4.set(f.pos.x + rand(-0.6, 0.6), iwH(f.pos.x, f.pos.z) + rand(0.2, 1.3), f.pos.z + rand(-0.6, 0.6)).sub(p); const l = T4.length(); fireBullet(p, T4.normalize(), 620, false); const b = bullets[bullets.length - 1]; if (b.mesh) b.mesh.scale.set(0.08, 3, 0.08); b.life = Math.min(b.life, l / 620); recShot('bar', p); puff(glowPool, p, { life: 0.08, s0: 0.8, s1: 0.3, color: '#ffd27a' }); } }
  else if ((T.mgT -= dt) <= 0) { T.mgT = rand(3, 5); T.mgFoe = soldiers.filter(s => s.de && s.alive && !(s.out && s.out.w < 2) && Math.hypot(s.pos.x - T.x, s.pos.z - T.z) < 60 && los(T.x, T.z, s.pos.x, s.pos.z))[0] || null; if (T.mgFoe) T.mgLeft = 1.1; }
  const e = Math.atan2(Math.sin(aim - T.turn), Math.cos(aim - T.turn)); T.turn += clamp(e, -0.9 * dt, 0.9 * dt);
  // sits on the ground as it lies
  const s = Math.sin(T.yaw), c = Math.cos(T.yaw), h = (u, v) => iwH(T.x + u * c + v * s, T.z - u * s + v * c), f = (h(-1.2, 2) + h(1.2, 2)) / 2, b = (h(-1.2, -2) + h(1.2, -2)) / 2, l = (h(-1.2, 2) + h(-1.2, -2)) / 2, r = (h(1.2, 2) + h(1.2, -2)) / 2, k = Math.min(1, dt * 5) || 1;
  const G = T.g; G.position.set(T.x, G.position.y + ((f + b) / 2 - G.position.y) * k, T.z); G.rotation.set(G.rotation.x + (Math.atan2(b - f, 4) - G.rotation.x) * k, T.yaw, G.rotation.z + (Math.atan2(r - l, 2.4) - G.rotation.z) * k); T.tur.rotation.y = T.turn;
  for (const q of soldiers) if (q.alive && !q.out) tankPush(q.pos, 0.3); tankPush(player.pos, 0.35);
}
function tankMuzzle(out, z = 3.1, x = 0) { tank.tur.updateWorldMatrix(true, false); return tank.tur.localToWorld(out.set(x, 2.33, z)); }
function tankShell() { // the big gun at the concrete post
  tank.gunT = 2.6; tank.shells++; const p = tankMuzzle(V()); tankGun(p, 1.2); puff(glowPool, p, { life: 0.2, s0: 4, s1: 1.5, color: '#ffd48a' }); for (let i = 0; i < 6; i++) puff(smokePool, p, { life: rand(1, 2.4), s0: 0.8, s1: 3.2, color: '#8a8378', op: 0.6, vx: rand(-3, 1), vy: rand(0, 1.4), vz: rand(-1, 1) }); shake = Math.max(shake, 0.5);
  later(0.12, () => { explosion(T1.copy(FORT.gun), tank.shells >= 3 ? 9 : 5); if (tank.shells >= 3) fortOut(); });
}
function fortOut() { slowMoment(1.6); FORT.alive = false; tank.done = true; fortHole.visible = true; foot.score += CA.scoring.fort; msg('The gun post is cracked open', 2.2); callout("Look at that! There's a tunnel behind it. It goes right under the mountain.", true, 'Cpl. Reyes'); calloutT = 4; }
function cavesHit(p) { if (foot.stage === 'tank' && FORT.alive && FORT.gun.distanceTo(p) < 1.8) { fortMG.hush = 3; foot.hitMarker = 0.2; } }
function cavesBlast(p) { if (foot.stage === 'cave') return; for (const k in mouths) { const M = mouths[k]; if (M.open && Math.hypot(M.x - p.x, M.z - p.z) < 4) M.hush = CA.nadeHush; } if (FORT.alive && FORT.gun.distanceTo(p) < 5) fortMG.hush = 7; } // a grenade keeps them in for a while

/* ---------- The tunnels ---------- */
const TX = 3000, TUN = [[0, 0.6, 1.4], [0, -12, 1.4], [-8, -18, 1.4], [-12, -25, 3.3], [-12, -36, 1.36], [-3, -42, 1.36], [2, -51, 3.5], [2, -61, 1.36], [-8, -66, 1.4], [-17, -70, 3.6], [-17, -81, 1.36], [-10, -91.5, 1.4]]; // a string of places, with half their width: narrow ones are passages, wide ones are rooms
const ALCOVE = [[-12, -34.5, 1], [-19.5, -37, 1.6]]; // the side hole where someone waits
const caveRoom = (x, z) => { // how far inside the tunnel this is (below 0 = rock)
  let best = -9; const seg = (A, B) => { const dx = B[0] - A[0], dz = B[1] - A[1], k = clamp(((x - A[0]) * dx + (z - A[1]) * dz) / (dx * dx + dz * dz), 0, 1); best = Math.max(best, Math.min(A[2], B[2]) - Math.hypot(x - A[0] - dx * k, z - A[1] - dz * k)); };
  for (let i = 1; i < TUN.length; i++) seg(TUN[i - 1], TUN[i]); seg(...ALCOVE); for (const [a, b, r] of [...TUN, ALCOVE[1]]) if (r > 1.5) { const q = Math.max(Math.abs(x - a), Math.abs(z - b)) * 0.6 + Math.hypot(x - a, z - b) * 0.4; best = Math.max(best, r - q); } return best;
};
const LAMPS = [[1.1, -13, 1.9, 0.9], [-9.8, -23, 2, 1.2], [-13.4, -27.6, 2, 0.8], [-3.2, -41, 1.9, 0.8], [3.9, -49, 2, 1.2], [0.2, -53.4, 2, 0.8], [-8.2, -65.2, 1.9, 0.8], [-15, -68, 2, 1.1], [-19.6, -72, 2, 0.9], [-16.2, -82, 1.9, 0.7], [0, 0.4, 1.2, -3.2], [-10, -91, 1.2, -4]]; // across, along, height, strength (below 0 = daylight)
let caveG = null, fortHole = null, fortMG = null; const maps = {};
function caveBuild() {
  iwUnder = (x, z) => 20 + Math.sin(z * 0.06) * 0.5 + (iwNoise(x / 2.2, z / 2.2) - 0.5) * 0.16; caveG = new THREE.Group(); scene.add(caveG); caveG.visible = false;
  // walls, floor and roof: half-metre squares inside, with the edge pulled smooth, then rounded walls between floor and roof
  const Q = 0.5, P = [], I = [], ids = new Map(), grad = (x, z) => { const e = 0.1, a = caveRoom(x + e, z) - caveRoom(x - e, z), b = caveRoom(x, z + e) - caveRoom(x, z - e), l = Math.hypot(a, b) || 1; return [a / l, b / l]; }, inside = (i, j) => caveRoom((i + 0.5) * Q, (j + 0.5) * Q) > 0, ROWS = 6;
  const corner = new Map(), at = (i, j) => { const k = i * 1000 + j; let c = corner.get(k); if (!c) { let x = i * Q, z = j * Q; const n = +inside(i, j) + inside(i - 1, j) + inside(i, j - 1) + inside(i - 1, j - 1), g = grad(x, z); if (n < 4) { const d = caveRoom(x, z); x -= g[0] * d; z -= g[1] * d; } const d = Math.max(0, caveRoom(x, z)), fl = iwH(TX + x, z); c = { x, z, g, fl, top: fl + 2.22 + 0.5 * iwStep(0, 1.4, d) + (iwNoise(x * 1.3, z * 1.3) - 0.5) * 0.3 }; corner.set(k, c); } return c; };
  const vert = (i, j, r) => { const k = i + ',' + j + ',' + r; let id = ids.get(k); if (id === undefined) { const c = at(i, j), t = r / ROWS, bulge = r === 0 || r === ROWS ? 0 : 0.24 * Math.sin(Math.PI * t) + (iwNoise(c.x * 1.7 + t * 3, c.z * 1.7 - t * 4) - 0.35) * 0.34 * Math.sin(Math.PI * t); id = P.length / 3; ids.set(k, id); P.push(TX + c.x - c.g[0] * bulge, c.fl + (c.top - c.fl) * t, c.z - c.g[1] * bulge); } return id; };
  const A = V(), B = V(), C = V(), tri = (a, b, c, dx, dy, dz) => { A.fromArray(P, a * 3); B.fromArray(P, b * 3).sub(A); C.fromArray(P, c * 3).sub(A); B.cross(C); if (B.x * dx + B.y * dy + B.z * dz < 0) I.push(a, c, b); else I.push(a, b, c); }, quad = (a, b, c, d, ...n) => { tri(a, b, c, ...n); tri(a, c, d, ...n); };
  for (let i = -50; i < 16; i++) for (let j = -192; j < 6; j++) { if (!inside(i, j)) continue; const f = r => [vert(i, j, r), vert(i + 1, j, r), vert(i + 1, j + 1, r), vert(i, j + 1, r)]; quad(...f(0), 0, 1, 0); quad(...f(ROWS), 0, -1, 0);
    for (const [di, dj, p, q] of [[-1, 0, [0, 0], [0, 1]], [1, 0, [1, 0], [1, 1]], [0, -1, [0, 0], [1, 0]], [0, 1, [0, 1], [1, 1]]]) if (!inside(i + di, j + dj)) for (let r = 0; r < ROWS; r++) quad(vert(i + p[0], j + p[1], r), vert(i + q[0], j + q[1], r), vert(i + q[0], j + q[1], r + 1), vert(i + p[0], j + p[1], r + 1), -di, 0, -dj); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const rock = new THREE.Mesh(g, iwShader('vN = normal; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);', `
    vec3 N = normalize(vN); vec2 p = abs(N.y) > .7 ? vW.xz : vec2(vW.x + vW.z, vW.y * 1.4); vec3 a = texture2D(grain, p / 5.3).rgb, b = texture2D(grain, p / 1.7).rgb, s = texture2D(grain, vec2(p.x * .55 + p.y * .8, p.y * .4) / .9).rgb;
    float marks = smoothstep(.45, .8, s.r) * (1. - step(.7, N.y)); vec3 c = mix(vec3(.2, .172, .14), vec3(.4, .35, .285), clamp(a.r * .7 + b.g * .35 + marks * .3 - .15, 0., 1.)); if (N.y > .7) c *= .72 + .3 * b.r;
    vec2 e = vec2(.008, 0.); vec3 up = abs(N.y) > .7 ? vec3(1., 0., 0.) : vec3(0., 1., 0.); N = normalize(N + up * (texture2D(grain, p / 1.7 + e.yx).r - b.r) * 4. + cross(N, up) * (texture2D(grain, p / 1.7 + e.xy).r - b.r) * 4.); gl_FragColor = vec4(c * caveLight(N), 1.);`, { vary: 'varying vec3 vN;', more: { side: THREE.DoubleSide } })); rock.frustumCulled = false; caveG.add(rock);
  // the walking map down here is finer: half-metre squares
  const nx = 72, nz = 200, M = maps.cave = { x0: TX - 26, z0: -96, cs: 0.5, nx, nz, a: new Uint8Array(nx * nz) }; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) M.a[j * nx + i] = caveRoom(-26 + (i + 0.5) * 0.5, -96 + (j + 0.5) * 0.5) > 0.12 ? 0 : 1; Object.assign(GRID, M);
  // timber, stores, bunks, lamps
  const L = [], wood = ['#5b4731', '#4b3a29', '#66523a'], B2 = (w, h, d, x, y, z, c, ry = 0, solid = 0) => { L.push([tf(new THREE.BoxGeometry(w, h, d), TX + x, iwH(TX + x, z) + y, z, 0, ry, 0), c]); if (solid) gridRect(TX + x, z, w * 0.42, d * 0.42, solid); }, barrel = (x, z, c = '#4a4a3f') => { L.push([tf(new THREE.CylinderGeometry(0.29, 0.29, 0.86, 12), TX + x, iwH(TX + x, z) + 0.43, z), c]); gridRect(TX + x, z, 0.2, 0.2, 2); };
  for (let i = 1; i < TUN.length; i++) { const [ax, az, ar] = TUN[i - 1], [bx, bz, br] = TUN[i], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, a = Math.atan2(ux, uz); for (let t = ar > 2 ? ar + 0.2 : 1.6; t < len - (br > 2 ? br : 0.8); t += 3.1) { const x = ax + ux * t, z = az + uz * t; for (const s of [-1, 1]) B2(0.17, 2.2, 0.17, x + uz * s * 1.16, 1.1, z - ux * s * 1.16, wood[i % 3], a); B2(2.7, 0.18, 0.2, x, 2.16, z, wood[(i + 1) % 3], a); } }
  const crate = (x, z, n, ry = 0) => { for (let k = 0; k < n; k++) { B2(0.85, 0.42, 0.5, x + k * 0.03, 0.21 + k * 0.43, z, ['#6b5a3c', '#5c4c33', '#756344'][k % 3], ry + k * 0.06, k ? 0 : n > 1 ? 2 : 3); B2(0.87, 0.05, 0.08, x + k * 0.03, 0.3 + k * 0.43, z, '#2e2a20', ry + k * 0.06); } };
  crate(-14.4, -23, 3); crate(-14.6, -23.9, 2, 0.2); crate(-9.6, -27, 2, 1.5); crate(-11.6, -24.8, 1, 0.4); barrel(-9.4, -24.4); barrel(-9.5, -25.2, '#3f4438'); barrel(-14.5, -26.6); for (let k = 0; k < 4; k++) L.push([tf(new THREE.SphereGeometry(0.42, 9, 7), TX - 13.7 + (k % 2) * 0.7, iwH(TX - 13.5, -27.9) + 0.18 + (k > 1 ? 0.32 : 0), -28 + (k > 1 ? 0.1 : 0), 0, k, 0, 1.2, 0.5, 0.75), '#8a7a58']);
  for (const [x, z] of [[4.4, -52.4], [4.4, -49.9], [-0.4, -49.6]]) { for (const y of [0.4, 1.25]) { B2(0.85, 0.07, 1.9, x, y, z, wood[1], 0, y < 1 ? 2 : 0); B2(0.75, 0.06, 1.7, x, y + 0.07, z, y < 1 ? '#6a6348' : '#5b5a4c'); } for (const s of [-1, 1]) for (const q of [-1, 1]) B2(0.07, 1.7, 0.07, x + s * 0.4, 0.85, z + q * 0.92, wood[0]); }
  B2(1.3, 0.06, 0.8, 3.8, 0.72, -48.2, wood[2], 0, 2); for (const s of [-1, 1]) B2(0.06, 0.7, 0.7, 3.8 + s * 0.55, 0.35, -48.2, wood[0]); B2(0.4, 0.28, 0.26, 4.1, 0.89, -48.3, '#3c4034'); B2(0.55, 0.01, 0.42, 3.5, 0.76, -48.2, '#c9bd98', 0.2); B2(0.16, 0.2, 0.02, 3.82, 0.85, -48.4, '#d9d2bd', 0.3); // a table with a radio, a map and somebody's family photograph
  crate(-19.6, -68, 3, 1.57); crate(-19.7, -69.1, 3, 1.5); crate(-14.4, -71.6, 2, 1.57); crate(-18.4, -72.6, 2); for (let k = 0; k < 14; k++) { const x = -18.7 + (k % 5) * 0.24 - (k > 9 ? 0.1 : 0), y = 0.12 + Math.floor(k / 5) * 0.2; L.push([tf(new THREE.CylinderGeometry(0.1, 0.1, 0.62, 9).rotateX(Math.PI / 2), TX + x, iwH(TX + x, -67.3) + y, -67.3), k % 3 ? '#7d6a3a' : '#5a5b45']); } gridRect(TX - 18.2, -67.3, 0.6, 0.35, 2); barrel(-20, -70.8);
  const props = new THREE.Mesh(mergeColored(L), iwMats.soft); props.frustumCulled = false; caveG.add(props);
  const glow = [], tin = []; for (const [x, z, y, w] of LAMPS) if (w > 0) { const f = iwH(TX + x, z); glow.push([new THREE.SphereGeometry(0.055, 8, 6).translate(TX + x, f + y, z), '#ffcf85']); tin.push([tf(new THREE.CylinderGeometry(0.03, 0.09, 0.09, 8), TX + x, f + y + 0.12, z), '#33302a'], [tf(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8), TX + x, f + y - 0.08, z), '#33302a'], [tf(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4), TX + x, f + y + 0.38, z), '#1b1916']); }
  caveG.add(new THREE.Mesh(mergeColored(glow), new THREE.MeshBasicMaterial({ vertexColors: true })), new THREE.Mesh(mergeColored(tin), iwMats.soft));
  const day = (x, z, a) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.6), new THREE.MeshBasicMaterial({ color: '#c6d0d6', side: THREE.DoubleSide })); m.position.set(TX + x, iwH(TX + x, z) + 1.1, z); m.rotation.y = a; caveG.add(m); }; day(0, 0.9, 0); day(-9.7, -92, -0.59);
  maps.cave.a = GRID.a;
}

/* ---------- The ground above: building it ---------- */
const CAVE_LOGS = [[-103, -148, 1.4], [-113, -146, 1.5], [-124, -133.5, 1.6], [-128, -147.5, 1.4], [-143, -133, 1.7], [-148, -149, 1.4], [-158, -133, 1.6], [-161, -146, 1.5], [-176, -118, 0.3], [-178, -103, -0.2]];
function cavesBuild() {
  maps.beach = { ...GRID, a: GRID0 }; const nx = 146, nz = 130, M = maps.foot = { x0: -230, z0: -202, cs: 1, nx, nz, a: new Uint8Array(nx * nz) }; Object.assign(GRID, M);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = M.x0 + i + 0.5, z = M.z0 + j + 0.5, steep = Math.hypot(iwH(x + 1, z) - iwH(x - 1, z), iwH(x, z + 1) - iwH(x, z - 1)) / 2; M.a[j * nx + i] = i < 3 || j < 3 || i > nx - 4 || j > nz - 4 || steep > 1.25 ? 1 : 0; }
  for (const [x, z, s, stump] of iwSolids) if (x > M.x0 && x < M.x0 + nx && z > M.z0 && z < M.z0 + nz && !TANK_WAY.some(([a, b]) => Math.hypot(a - x, b - z) < 3)) gridRect(x, z, stump ? 0.1 : s * 0.55, stump ? 0.1 : s * 0.55, stump ? 2 : s > 1.25 ? 1 : 3);
  for (const [x, z, a] of IW_BUNKERS) if (x < -100 && x > -200) { for (let u = -3; u <= 3; u += 0.4) for (let w = -2.4; w <= 2.4; w += 0.4) gridRect(x + u * Math.cos(a) + w * Math.sin(a), z - u * Math.sin(a) + w * Math.cos(a), 0.05, 0.05, 1); for (let k = 0; k < 40; k++) { const t = Math.PI + k / 39 * Math.PI, u = Math.cos(t) * 4.1, w = Math.sin(t) * 3.1 + 0.4; gridRect(x + u * Math.cos(a) + w * Math.sin(a), z - u * Math.sin(a) + w * Math.cos(a), 0.4, 0.4, 1); } }
  MS = mouthShapes(); for (const k in MOUTHS) mouthMake(k, MOUTHS[k]); const p = V(); for (const k in mouths) for (let u = -1.9; u <= 1.9; u += 0.4) for (let w = -3.4; w <= 0.6; w += 0.4) { mouthAt(mouths[k], u, w, p); gridRect(p.x, p.z, 0.05, 0.05, 1); }
  const S = [], L = []; for (const [x, z, a] of CAVE_LOGS) { for (let u = -2; u <= 2; u += 0.8) { const px = x + u * Math.cos(a), pz = z - u * Math.sin(a), g = new THREE.SphereGeometry(1, 11, 7); S.push([tf(g, px, iwH0(px, pz) - 0.12, pz, 0, u, 0, rand(0.85, 1.1), rand(0.55, 0.75), rand(0.85, 1.1)), pick(['#443d32', '#3b352b', '#4d4539'])]); gridRect(px, pz, 0.3, 0.3, 3); } L.push([tf(new THREE.CylinderGeometry(0.13, 0.15, 3.7, 6).rotateZ(Math.PI / 2), x, iwH0(x, z) + 0.6, z, 0, a, 0.03), '#4b3d2e']); }
  world.add(new THREE.Mesh(mergeColored(S), iwMats.soft), new THREE.Mesh(mergeColored(L), iwMats.lit)); maps.foot.a = GRID.a;
  // the concrete post the tank cracks open
  const dir = [Math.sin(FORT.a), Math.cos(FORT.a)], fy = iwH0(FORT.x, FORT.z); FORT.gun.set(FORT.x + dir[0] * 2.75, fy + 1.1, FORT.z + dir[1] * 2.75); fortMG = makeMG(FORT.gun.clone(), FORT.a, { live: () => part === 2 && foot.stage === 'tank' && FORT.alive && tank.i > 2 }); mgs.push(fortMG);
  const H = []; for (let k = 0; k < 22; k++) { const t = k * 2.4, r = 0.9 + (k % 5) * 0.28; H.push([tf(iwRock(k + 30), Math.cos(t) * r * 1.3, 0.1 + (k % 3) * 0.12 + (Math.abs(Math.cos(t)) > 0.75 ? 0.5 : 0), 2.9 + Math.sin(t) * r * 0.5, k, k, 0, 0.3 + (k % 4) * 0.13, 0.3, 0.36), ['#8a857b', '#6f6a60', '#58534a'][k % 3]]); } for (let k = 0; k < 5; k++) H.push([tf(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 4), -0.9 + k * 0.45, 1.5, 2.65, 0.6, k, 0.5 - k * 0.2), '#5c3a26']);
  fortHole = new THREE.Group(); fortHole.add(new THREE.Mesh(mergeColored(H), iwMats.lit), new THREE.Mesh(new THREE.CircleGeometry(1, 9).scale(1.05, 1.15, 1).translate(0, 0.85, 2.62), new THREE.MeshBasicMaterial({ color: '#050404' }))); fortHole.position.set(FORT.x, fy - 0.1, FORT.z); fortHole.rotation.y = FORT.a; fortHole.visible = false; world.add(fortHole);
  tank.g = new THREE.Group(); tank.g.rotation.order = 'YXZ'; tank.g.add(new THREE.Mesh(IG.sherman_hull, iwMats.soft)); tank.tur = new THREE.Group(); tank.tur.add(new THREE.Mesh(IG.sherman_turret, iwMats.soft)); tank.g.add(tank.tur); tank.g.visible = false; world.add(tank.g);
  caveBuild(); setGrid('beach');
}
function setGrid(k) { const { a, ...M } = maps[k]; Object.assign(GRID, M); GRID.a = a.slice(); }

/* ---------- Starting, and going from place to place ---------- */
function cavesDaylight() { iwU.caveOn.value = 0; world.visible = true; caveG.visible = false; }
function cavesReset(cp) { // puts everything back for this checkpoint ('' or a Part 1 one = the beach)
  setGrid(cp === 'cave' ? 'cave' : CAVE_START[cp] ? 'foot' : 'beach'); iwWeather(CAVE_START[cp] ? 'grey' : 'clear'); const under = cp === 'cave'; iwU.caveOn.value = under ? 1 : 0; world.visible = !under; caveG.visible = under;
  for (const s of sticks) scene.remove(s.m); sticks.length = 0; tank.on = false; tank.g.visible = false; foot.fuse = 0; foot.still = false; foot.leaving = 0; const order = ['ash', 'tank', 'cave', 'out'], n = order.indexOf(cp);
  FORT.alive = n < 2; fortHole.visible = n >= 2; fortMG.hush = 0; fortMG.t = 1; for (const k in mouths) { const M = mouths[k]; M.open = false; M.men = []; M.hush = 0; M.fused = false; M.smokeFor = 0; M.sealed = 'AB'.includes(k) ? n >= 1 : 'CDE'.includes(k) ? n >= 2 : k === 'X' && n >= 3; mouthShow(M); }
}
const DUG_IN = { ash: [[-124, -143], [-113.5, -145.5], [-128, -150]], tank: [[-143, -131.5], [-148, -150.5], [-128.5, -148.5], [-158, -134.5], [-161, -147.5], [-124, -132]], out: [[-177, -119.5], [-179, -101.5], [-176, -88]] }; // men waiting behind logs and in craters
function dugIn(cp) { const L = DUG_IN[cp], n = Math.max(1, Math.round(L.length * caLevel().dugIn)); L.slice(0, n).forEach(([x, z], i) => addSoldier(true, 'defend', x, z, { yaw: cp === 'out' ? -1.2 : 1.4, crouch: true, gun: i === 2 ? 'lmg99' : 'rifle99b' })); }
const CROWD = { ash: [[-94, -146], [-97, -135], [-101, -150], [-103, -139], [-99, -128]], tank: [[-96, -133], [-95, -141], [-112, -151], [-100, -130], [-106, -128]], out: [[-170, -108], [-172, -115], [-168, -101], [-171, -124], [-165, -112]] };
function cavesStart(cp) {
  const [x, z] = CAVE_START[cp], wx = x; player.pos.set(wx, 0, z); clockAdd = { ash: 60 * 25, tank: 60 * 25 + 40, cave: 60 * 50, out: 60 * 50 + 25 }[cp]; boatsAt(true); for (const P of POSTS) P.alive = false; war.on = false; barrage.on = false; camera.position.set(wx, iwH(wx, z) + 1.65, z); setObjective('');
  if (cp === 'cave') { addSoldier(false, 'follow', wx, z + 1.2, { name: 'Sgt. Dolan', slot: 1, b: 0, yaw: Math.PI, gun: 'thompson' }); caveMen(); msg('The tunnel', 2.5); setHint('Your flashlight is on. Listen for them round the corners.', 6); return; }
  const back = foot.yaw; for (const [name, slot] of SQUAD) { const a = back + (slot - 1) * 0.6; addSoldier(false, 'follow', x + Math.sin(a) * 3, z + Math.cos(a) * 3, { name, slot, b: slot, yaw: back + Math.PI, gun: ['thompson', 'bar', 'garand'][slot] }); }
  for (const [a, b] of CROWD[cp]) { const s = addSoldier(false, 'hold', a, b, { yaw: back + Math.PI }); s.speed = rand(2.2, 3); }
  dugIn(cp); if (cp === 'ash') { msg('Iwo Jima · 20 February 1945', 3); mouthsShowHint(); } if (cp === 'tank') { tankAt(0); msg('The Sherman', 2.2); } if (cp === 'out') { tankAt(4); Object.assign(tank, { x: -163, z: -131, yaw: -1.35, done: true }); msg('22 February', 2.2); later(0.6, () => { const M = mouths.X, p = mouthAt(M, 0, 1.2, V()); p.y = M.y + 0.8; explosion(p, 8); M.smokeFor = 14; shake = 1.2; muffle(0.7); }); }
}
const mouthsShowHint = () => setHint(document.body.classList.contains('touch') ? 'Get to a tunnel mouth and tap USE to seal it. A grenade keeps them inside for a while.' : 'Get to a tunnel mouth and press E to seal it. A grenade keeps them inside for a while.', 10);
let nextPlace = ''; // (done at the start of the next picture, when nothing else is going on)
function goTo(cp) { // a short fade, then the next place, keeping your score and time
  if (foot.leaving) return; foot.leaving = 1; const f = $('fade'); f.style.transition = 'opacity .6s'; f.style.opacity = 1; setUse(null); player.invuln = 2; foot.still = true; later(0.7, () => { nextPlace = cp; });
}
const CAVE_MEN = [[-6.8, -17.4, 0.9], [-10.2, -26.6, 0.5], [-14, -25.4, 0.3], [-3, -41.6, -0.9], [0.6, -52.8, -0.3], [3.2, -53.4, 0.1], [2, -60.4, 0], [-18.6, -70.6, 1.2], [-16.2, -72.2, 0.8]]; // where they wait: across, along, which way they look. Easy leaves some out
function caveMen() { const n = caLevel().inside; CAVE_MEN.forEach(([x, z, a], i) => { if (n < 9 && [2, 5, 8][i % 3] === i && 9 - n > [2, 5, 8].indexOf(i)) return; const s = addSoldier(true, 'crewless', TX + x, z, { yaw: a, crouch: i % 2 === 0, gun: 'rifle99' }); s.role = 'defend'; }); const s = addSoldier(true, 'defend', TX - 19, -37, { yaw: 1.3, gun: 'rifle99' }); s.role = 'crew'; s.lurk = true; }

/* ---------- The stages ---------- */
function sealing(keys2) { // offer the charge at an open mouth you are standing at; how many are sealed
  let near = null, n = 0; for (const k of keys2) { const M = mouths[k]; if (M.sealed) n++; else if (M.open && !M.fused && Math.hypot(mouthAt(M, 0, 1.3, T1).x - player.pos.x, T1.z - player.pos.z) < CA.sealRange) near = M; } foot.mouth = near; setUse(near ? 'seal' : null); return n;
}
function markMouth(keys2) { let best = null, bd = 1e9; for (const k of keys2) { const M = mouths[k]; if (!M.open || M.sealed) continue; const d = Math.hypot(M.x - player.pos.x, M.z - player.pos.z); if (d < bd) { bd = d; best = M; } } mark.on = !!best; if (best) { mark.p.set(best.x, best.y + 2.5, best.z); mark.label = best.fused ? 'Get back!' : 'Tunnel mouth'; } return best; }
function cavesStage(dt) {
  const st = foot.stage, { x, z } = player.pos, t = foot.stageT;
  if (st === 'ash') {
    const n = sealing(['A', 'B']); setObjective(mouths.A.open || n ? `Seal the tunnel mouths: ${n} of 2` : 'Move up toward the volcano'); if (!markMouth(['A', 'B'])) { mark.on = !n; mark.p.set(-112, 15.6, -147); mark.label = 'Move up'; }
    say('a', 1.2, 'That mountain is full of tunnels. Watch the ground. They can come up anywhere.'); if (x < -99 || t > 14) mouthOpen('A', ['Cpl. Reyes', "There! They're coming out of the ground!"]);
    if (mouths.A.open) say('b', 6, 'They\'ll keep coming till that hole is shut. Get a charge on it!'); if (mouths.A.sealed && !foot.bT) foot.bT = t + 2.2; if (foot.bT && t > foot.bT) { mouthOpen('B', ['Pvt. Whitlock', 'Behind us! They\'re behind us!']); }
    if (n === 2) { foot.bT = 0; checkpoint('tank', 'Both sealed'); tankAt(0); dugIn('tank'); for (const s of soldiers) if (s.role === 'hold') s.home.set(tank.x - rand(3, 9), 0, tank.z + rand(-6, 6)); later(1.5, () => { callout("Here comes our Sherman. Stay close to it, and don't let anyone near it with a charge!", true, 'Sgt. Dolan'); calloutT = 4; }); }
  } else if (st === 'tank') {
    if (FORT.alive) {
      const n = sealing(['C', 'D', 'E']); if (tank.x < -97) { mouthOpen('C', ['Cpl. Reyes', 'Two more holes! Left and right!']); mouthOpen('D'); } if (n >= 2 && tank.x < -133) mouthOpen('E', ['Pvt. Whitlock', 'Another one, back there! It was right under us!']);
      const M = markMouth(['C', 'D', 'E']); setObjective(tank.stuck > 0 ? `Guard the tank while they fix the track: ${Math.ceil(tank.stuck)}` : M ? `Seal the tunnel mouths so the tank can roll: ${n} of 3` : tank.i >= TANK_WAY.length ? 'The tank is firing on the gun post' : 'Move up with the tank'); if (!M) { mark.on = true; mark.p.set(tank.x, iwH(tank.x, tank.z) + 3.6, tank.z); mark.label = 'Sherman'; }
      if (tank.i > 2) say('g', 3, 'Machine gun in the concrete post ahead! Keep the tank between you and it!', 'Cpl. Reyes');
    } else { const d = Math.hypot(x - FORT.gun.x, z - FORT.gun.z); mark.on = true; mark.p.copy(FORT.gun); mark.p.y += 1.8; mark.label = 'Tunnel'; setObjective('Go into the broken gun post'); if (!foot.said.go) { foot.said.go = t; } if (t > foot.said.go + 5) say('h', 0, "I'm going in with you. Reyes, Whitlock, hold them here. Flashlight on."); setUse(d < 3 ? 'enter' : null); }
    for (const s of soldiers) if (s.role === 'hold') { s.bx = s.bx ?? rand(-1, 1); const q = s.bx < 0 ? -1 : 1; s.home.set(tank.x - Math.sin(tank.yaw) * (2 + s.bx * 3) + Math.cos(tank.yaw) * q * (3.6 + Math.abs(s.bx) * 3), 0, tank.z - Math.cos(tank.yaw) * (2 + s.bx * 3) - Math.sin(tank.yaw) * q * (3.6 + Math.abs(s.bx) * 3)); }
  } else if (st === 'cave') {
    const lx = x - TX; mark.on = false; if (z < -30 && !foot.said.lurk) { foot.said.lurk = 1; } for (const s of soldiers) if (s.lurk && z < -35.2) { s.lurk = false; s.role = 'defend'; s.alerted = true; s.out = null; s.target = 'P'; later(0.2, () => callout('On your left!', true, 'Sgt. Dolan')); }
    say('a', 1.5, 'Stay quiet. Short bursts, and watch the corners.'); if (z < -22) say('b', 0, 'Food, water... they could live down here for months.'); if (z < -46.5) say('c', 0, "They slept here. There's a photograph. Somebody's family."); if (z < -66.5 && lx < -12) say('d', 0, "That's all shells and powder. Set a charge and we'll bring the whole place down.");
    if (!foot.fuse) { const d = Math.hypot(lx + 17, z + 70); setObjective('Find the way through: ' + (z > -62 ? 'follow the tunnel' : 'the ammunition store')); setUse(d < 2.6 ? 'fuse' : null); if (z < -66 && lx < -11) { mark.on = true; mark.p.set(TX - 17, 21.6, -70); mark.label = 'Ammunition'; } if (z < -76) { setHint('Go back and set the charge in the ammunition store', 3); } }
    else { foot.fuse -= dt; setObjective(`Get out! ${Math.max(0, Math.ceil(foot.fuse))}`); mark.on = true; mark.p.set(TX - 10, 21.4, -91); mark.label = 'Way out'; if (Math.random() < dt * 3) noise(0.05, 'highpass', 4000, 0.05); if (z < -88.6) { foot.score += CA.scoring.tunnel; foot.fuse = 99; goTo('out'); } else if (foot.fuse <= 0 && !foot.leaving) { screenFlash = 1; shake = 2; hitPlayerFoot(999, V(TX - 17, 0, -70)); } }
  } else if (st === 'out') {
    const L = ['F', 'G', 'H'], n = sealing(L), M = markMouth(L); say('a', 2.6, 'That whole tunnel just went. Good work!'); if (t > 4.5) mouthOpen('F', ['Cpl. Reyes', 'Up on the slope! Two more!']); if (t > 5.5) mouthOpen('G'); if (n >= 1 && !foot.hT) foot.hT = t + 3; if (foot.hT && t > foot.hT) mouthOpen('H', ['Pvt. Whitlock', 'Behind you! By the tank!']);
    const d = Math.hypot(x + 197, z + 121.5); setObjective(n < 3 ? `Seal the last tunnel mouths: ${n} of 3` : 'Reach the path up the volcano'); if (n === 3) { mark.on = true; mark.p.set(-198, iwH(-198, -121) + 2, -121); mark.label = 'The path'; say('b', 0, "That's the last one. Now where's the way up this thing?");
      if (d < 5) { foot.hT = 0; foot.stage = 'won'; foot.stageT = 0; foot.score += CA.scoring.path; mark.on = false; msg('The foot of the volcano', 3); callout('There it is. A path, all the way to the top. Get some sleep. We climb in the morning.', true, 'Sgt. Dolan'); calloutT = 5; } }
  } else if (st === 'won') { setObjective('The foot of the volcano'); if (foot.stageT > 6.5) winPart(); }
}
function cavesUse(kind) { if (kind === 'seal' && foot.mouth) setCharge(foot.mouth); else if (kind === 'enter') goTo('cave'); else if (kind === 'fuse') { foot.fuse = caLevel().fuse; foot.throwT = 0.7; callout('It\'s lit! Run!', true, 'You'); calloutT = 2.5; for (const s of soldiers) s.alerted = true; } }
const lampNear = [];
function cavesUpdate(dt) { // every frame in this part
  mouthsTick(dt); sticksTick(dt); tankTick(dt); if (!iwU.caveOn.value) return;
  // the flashlight on your chest, the four nearest lamps, and gun flashes
  camera.getWorldDirection(iwU.torchD.value); iwU.torchP.value.copy(camera.position).add(T1.set(0.12, -0.25, 0).applyQuaternion(camera.quaternion)); iwU.torchC.value.setRGB(2.5, 2.35, 2).multiplyScalar(CA.flashlight);
  lampNear.length = 0; for (const L of LAMPS) lampNear.push([Math.hypot(TX + L[0] - camera.position.x, L[1] - camera.position.z), L]); lampNear.sort((a, b) => a[0] - b[0]); for (let i = 0; i < 4; i++) { const [d, [x, z, y, w]] = lampNear[i], k = 1 - iwStep(17, 23, d); iwU.lamps.value[i].set(TX + x, 20 + y, z, w * k * (w > 0 ? 0.88 + 0.12 * Math.sin(mt * 9 + x * 5) * Math.sin(mt * 5.3 + z) : 1)); }
  iwU.flashL.value.set(flashLight.position.x, flashLight.position.y, flashLight.position.z, flashScore * 1.6);
}
