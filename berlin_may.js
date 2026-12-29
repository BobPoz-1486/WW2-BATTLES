/* =====================================================================
   2 MAY 1945: a short, quiet scene after the flag (Part 3). No shooting. The medal is decided and saved before it begins.
   The roof in the morning, down through the halls, the last Germans coming up from the cellar, and out into the sun.
   Settings: CONFIG.house.ending
   ===================================================================== */
const RE = CONFIG.house.ending, mayOn = () => foot.stage === 'may';
if (rkOn) ML_PLACES.may = { ...ML_PLACES.square, ground: null, set: { sun: RE.sun, sunColor: [1.0, 0.80, 0.57], sky: RE.sky, skyColor: [0.70, 0.84, 1.05], haze: 0.0046, clouds: 0.46, brightness: RE.brightness, glare: 0.16, eyes: 0.35, men: 0.5, sunHeight: 27, sunSide: RE.sunSide },
  haze: [[0.34, 0.355, 0.38], [0.92, 0.66, 0.41]], zenith: [0.17, 0.25, 0.40], glow: [1.1, 0.78, 0.45], disc: [18, 13, 7], cloudC: [0.62, 0.58, 0.56], stars: 0 };
const MAY_HATCH = { x: 16, z: -20.5 }, MAY_CELLAR = { x: 13.4, z: -23 }; // a ladder from the roof to the 2nd floor; the way up from the cellar (back room on the right)
const MAY_TANKS = [[-20, 15, 0.9], [27, 14, -0.7]];
let mayG = null, mayT = 0, mayStep = '', mayBirdT = 3, maySmokeT = 0;

/* ---------- The medal: decided the moment the flag flies ---------- */
function mayDecide() {
  const time = foot.runT + run.deaths * CM.deathPenalty, score = foot.score + Math.round(player.hp * GC.scoring.healthBonus), P = PARTS.house, medal = time <= P.gold && run.deaths === 0 ? 3 : time <= P.silver ? 2 : 1; let best = bests.house, newBest = false;
  if (medal > best.medal || (medal === best.medal && time < best.time)) { best = bests.house = { medal, time: Math.round(time), score }; newBest = true; try { localStorage.setItem(pk(P.key), JSON.stringify(best)); } catch (e) {} }
  foot.done = { time, score, medal, newBest, deaths: run.deaths }; campRecord('berlin-3', true, score, medal);
}

/* ---------- What is there only that morning ---------- */
function mayWriting(lines, seed) { // charcoal and chalk on the walls
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = seed < 20 ? '#f4efe2' : '#15110e'; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((t, i) => { const size = 60 - Math.max(0, t.length - 13) * 2; g.font = `bold ${size}px "Bradley Hand","Segoe Print","Comic Sans MS",sans-serif`; let x = 256 - g.measureText(t).width / 2; for (let k = 0; k < t.length; k++) { const w = g.measureText(t[k]).width; g.save(); g.translate(x + w / 2, 128 + (i - (lines.length - 1) / 2) * 66 + 7 * (gkHash(k, seed + i) - 0.5)); g.rotate(0.22 * (gkHash(k * 3, seed + i) - 0.5)); g.globalAlpha = 0.72 + 0.28 * gkHash(k, seed * 7); g.fillText(t[k], 0, 0); g.restore(); x += w; } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ color: seed < 20 ? '#b5ae9c' : '#ffffff', map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.userData.painted = true; return m;
}
function mayBuild() {
  if (mayG) return; mayG = new THREE.Group(); houseGroup.add(mayG); const L = [], T = bcTools(L), F = FLOOR_H, R = TOP_FLOOR * F, put = (list, mat) => { const m = new THREE.Mesh(mergeGeos(list), mat); m.userData.painted = true; mayG.add(m); return m; };
  // names on the walls: where they came from, who they were (all made up)
  const W = [['Дошли!', 'Сталинград - Берлин'], ['Орлов, Белов,', 'Ахмедов  2.V.45'], ['Мы из Саратова'], ['Маша, я живой!'], ['Киев - Варшава', '- Берлин'], ['Здесь были', 'сапёры'], ['От Волги', 'до Шпрее'], ['Тбилиси 1945']];
  [[-5.1, 2, 0], [5.1, 2, 1], [-15.6, 2, 0], [-11.9, 2, 1], [-5.1, 0, 0], [8.4, 0, 0], [-11.9, 0, 1], [4.9, 0, 1]].forEach(([x, f, back], i) => { const m = mayWriting(W[i], i * 2 + (i % 3 ? 0 : 1)); m.position.set(x, f * F + 2.25, back ? -16.13 : -6.87); if (!back) m.rotation.y = Math.PI; mayG.add(m); });
  [[3.7, 1.8, ['Конец войне!']], [-3.8, 1.9, ['Ростов - Берлин', '1943 - 1945']]].forEach(([x, y, t], i) => { const m = mayWriting(t, 20 + i * 2); m.position.set(x, y, 0.015); mayG.add(m); });
  // the ladder from the roof
  { const { x, z } = MAY_HATCH; T.B(1.7, 0.06, 1.7, x, R + 0.05, z, '#100e0c'); for (const e of [-1, 1]) { T.B(0.14, 0.3, 1.9, x + e * 0.9, R + 0.15, z, '#6d665a'); T.B(1.9, 0.3, 0.14, x, R + 0.15, z + e * 0.9, '#6d665a'); rkBeam(L, [x + e * 0.24, 2 * F, z + 1.1], [x + e * 0.24, R + 1.1, z - 0.1], 0.07, '#5a4630'); } for (let k = 1; k < 17; k++) { const u = k / 17; T.B(0.5, 0.045, 0.045, x, 2 * F + u * (F + 1.1), z + 1.1 - u * 1.2, '#6a5338'); } T.B(1.6, 0.03, 1.6, x, R - 0.37, z, '#0c0a09'); }
  // the way up from the cellar: an open door into the dark
  { const { x, z } = MAY_CELLAR; T.B(1.5, 2.3, 0.03, x, 1.15, z + 0.015, '#050404'); for (const e of [-1, 1]) T.B(0.16, 2.4, 0.14, x + e * 0.83, 1.2, z + 0.06, '#6d6353'); T.B(1.9, 0.2, 0.16, x, 2.45, z + 0.06, '#6d6353'); T.B(0.05, 2.2, 1.3, x + 0.84, 1.1, z + 0.75, '#3c2c1e'); T.B(1.0, 0.24, 0.03, x, 2.75, z + 0.03, '#b9b09a'); T.B(0.8, 0.05, 0.035, x, 2.75, z + 0.032, '#2a2622'); }
  // rifles, helmets and belts thrown on a heap by the main door
  for (let k = 0; k < 26; k++) { const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * 0.8, P = [], Q = bcTools(P); Q.B(0.05, 0.07, 0.72, 0, 0, -0.18, '#5a3d24'); Q.C(0.011, 0.011, 0.6, 0, 0.02, 0.4, '#1c1c1e', 'z', 6); Q.B(0.045, 0.13, 0.26, 0, -0.03, -0.52, '#51361f'); bcPut(L, P, 5.2 + Math.cos(a) * r, 0.08 + (0.85 - r) * 0.45 * Math.random(), -4 + Math.sin(a) * r, rand(0, 6.28), rand(-0.25, 0.25)); }
  for (let k = 0; k < 12; k++) { const a = rand(0, 6.28), r = rand(0.5, 1.4); L.push([tf(new THREE.SphereGeometry(0.15, 12, 6, 0, 6.29, 0, 1.75).scale(1, 0.92, 1.2), 5.2 + Math.cos(a) * r, 0.06 + (r < 0.8 ? 0.25 : 0), -4 + Math.sin(a) * r, rand(-0.7, 0.7), a, rand(-0.7, 0.7)), pick(['#3f463a', '#4a4f42', '#373d34'])]); }
  // on the steps and the square: a pot over a small fire, crates to sit on
  { const x = -7.5, z = 12.5; for (let k = 0; k < 5; k++) { const a = k * 1.257; rkBeam(L, [x + Math.cos(a) * 0.45, 0.05, z + Math.sin(a) * 0.45], [x, 0.22, z], 0.08, '#2a1f17'); } for (const e of [-1, 1]) T.C(0.025, 0.025, 1.1, x + e * 0.6, 0.55, z, '#2c2a28'); T.C(0.02, 0.02, 1.3, x, 1.08, z, '#2c2a28', 'x'); T.C(0.17, 0.15, 0.26, x, 0.72, z, '#3a3d38'); for (const [dx, dz, a] of [[-1.5, 0.3, 0.3], [0.4, 1.6, 1.2], [1.5, -0.4, 2]]) T.B(0.8, 0.4, 0.45, x + dx, 0.2, z + dz, '#5d553c', 0, a); }
  bcAdd(mayG, L);
  // two of our tanks have come right up to the steps
  const S = bcOn ? bcShapes || (bcShapes = bcT34()) : [t34Geo, t34TurretGeo]; for (const [x, z, a] of MAY_TANKS) { const h = new THREE.Mesh(S[0], bcOn ? bcTankMat(0, 0) : tColorMat), t = new THREE.Mesh(S[1], bcOn ? bcTankMat(1, 0) : tColorMat), g = new THREE.Group(); h.userData.painted = t.userData.painted = true; t.position.set(0, 1.85, 0.2); t.rotation.y = a * 0.6; g.add(h, t); g.position.set(x, GK_KP.h(x, z), z); g.rotation.y = a; mayG.add(g); }
  // a stable lamp by the cellar door
  { const P = [], Q = bcTools(P); Q.B(0.6, 0.62, 0.5, 11.9, 0.31, -21.6, '#5a4a34'); Q.C(0.09, 0.1, 0.06, 11.9, 0.65, -21.6, '#2c2a28'); Q.C(0.08, 0.06, 0.05, 11.9, 0.92, -21.6, '#2c2a28'); bcAdd(mayG, P); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.2, 10), new THREE.MeshBasicMaterial({ color: '#ffd592' })); m.userData.painted = true; m.position.set(11.9, 0.79, -21.6); mayG.add(m); }
  // red cloth on the columns
  const C = [], poles = [], cloth = (w, h, x, y, z, ry, hang) => { const g = new THREE.PlaneGeometry(w, h, 14, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5, v = 0.5 - p.getY(i) / h; if (hang) { p.setZ(i, 0.17 * Math.sin(u * 17 + v) * (0.35 + v)); p.setX(i, p.getX(i) * (1 - 0.12 * v)); } else { p.setZ(i, u * 0.16 * Math.sin(u * 8 + v * 2)); p.setY(i, p.getY(i) - u * u * 0.18); p.setX(i, p.getX(i) + w / 2); } } g.computeVertexNormals(); C.push(tf(g, x, y, z, 0, ry, 0).toNonIndexed()); };
  cloth(2.5, 6.2, 0, 8.9, 6.9, 0, true); for (const [x, y, r] of [[-6.5, 3.4, 0.5], [-1.6, 3.0, -0.3], [6.6, 3.6, 0.3], [10.4, 2.8, -0.5]]) { cloth(1.5, 0.95, x, y + 0.75, 7.0, -0.6 + r); rkLimb(poles, [x - 0.02, y - 0.9, 6.7], [x, y + 1.3, 7.0], 0.022, 0.018, '#5a4630'); }
  put(C, rkOn ? rkFlagMat() : new THREE.MeshLambertMaterial({ color: '#b3171b', side: THREE.DoubleSide })); bcAdd(mayG, poles);
}
function maySolid(on) { for (const [x, z] of MAY_TANKS) cellsRect(x - 3, x + 3, z - 2, z + 3, on ? 1 : 0); } // (the tanks: only there that morning)

/* ---------- Who is there ---------- */
function mayMen() {
  const F = FLOOR_H, man = (x, z, f, yaw, crouch, write) => { const s = addSoldier(false, 'hold', x, z, { yaw, crouch: !!crouch }); atLevel(s, f); s.homeYaw = yaw; s.may = { way: [], i: 0, wait: 0, yaw, write: write && !crouch }; s.crouch = !!crouch; return s; }, P = Math.PI;
  man(-9.5, -2.2, 3, 0.1); man(9.6, -2.3, 3, -0.4);                                                                     // on the roof, looking out over the square
  man(-6.1, -7.4, 2, 0, 0, 1); man(4.1, -15.55, 2, P, 0, 1); man(-15, -13.4, 2, 1.2, 1); man(2.4, -9.4, 2, -1.2, 1);                 // 2nd floor: writing on the walls, sitting down
  man(11.2, -20.4, 0, 0.9); man(3.3, -2.4, 0, -1.4); man(-6.1, -7.4, 0, 0, 0, 1); man(6.6, -5.2, 0, -0.6, 1);                  // ground floor: at the cellar door, by the heap of rifles
  man(-6, 14.1, 0, -2.4, 1); man(-9.2, 12.6, 0, 1.6, 1); man(-6.4, 11.3, 0, -0.8); man(6.2, 10.6, 0, 1.2); man(17.6, 15.5, 0, -1.9); // outside: round the pot, guarding
  for (let k = 0; k < RE.prisoners; k++) { const s = addSoldier(true, 'defend', MAY_CELLAR.x, MAY_CELLAR.z - 1.5, { yaw: 0 }); atLevel(s, 0); if (k === 0 || k === 6) addFlag(s); makeSurrender(s, null, true); s.may = { wait: 1 + k * RE.gap, i: 0, yaw: -1.9 + 0.2 * Math.sin(k * 3), way: [[MAY_CELLAR.x, -21.4], [8 + 0.3 * Math.sin(k), -16.5], [4.6, -10.2], [0.3 * Math.sin(k * 2), -6.5], [0.4 * Math.sin(k * 5), 0.3], [0, 7.5], [8.2 + (k % 5) * 1.6, 12.2 + Math.floor(k / 5) * 1.7]] }; }
}
function mayMan(s, dt) { // everyone that morning: he walks his way, slowly, or simply stands there
  mayDt = dt;
  const m = s.may, w = m.way[m.i]; s.moving = 0;
  if (w && (!s.de || mayStep === 'ground' || mayStep === 'out') && (m.wait -= dt) <= 0) {
    if (m.i === 0) { const d = w[1] - s.pos.z; s.pos.z += Math.min(d, 1.1 * dt); s.moving = 1.1; s.yaw = 0; if (d < 0.05) m.i++; } // out of the dark
    else { moveSoldier(s, w[0], w[1], 1.35, dt, true); if (Math.hypot(w[0] - s.pos.x, w[1] - s.pos.z) < 0.5) m.i++; }
  } else if (!w) { const a = m.yaw - s.yaw; s.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 2); }
  animateSoldier(s, dt);
  if (s.de && !s.mm) { s.armL.rotation.set(-2.9, 0, 0.25); s.armR.rotation.set(-2.9, 0, -0.25); }
}

function mayPose(s, M, o) { // our men that morning: the gun slung on the back, arms at rest (or a hand up, writing on the wall)
  if (!M.mayGun) { M.mayGun = new THREE.Mesh(M.rifle.geometry, M.body.material); M.mayGun.userData.painted = true; M.mayGun.position.set(-0.04, 1.16, -0.25); M.mayGun.rotation.set(-1.45, 0, 0.35, 'ZXY'); M.body.add(M.mayGun); M.g.remove(M.rifle); M.drop = { done: true }; }
  const write = s.may && s.may.write, sit = M.kneel, br = 0.02 * Math.sin(M.t * 1.5), go = M.legs === 'stroll' || M.legs === 'go' ? 0.42 * Math.min(1, M.v / 1.3) * Math.sin(M.ph * 6.283) : 0;
  for (const i of [0, 1]) { const q = i ? 1 : -1, sw = go * q, up = write && i === 0; rdTurn(o, MQ['arm' + i], up ? -2.25 + 0.05 * Math.sin(M.t * 7) : sit ? -0.55 : 0.05 + br + sw, 0, q * (up ? 0.5 + 0.12 * Math.sin(M.t * 1.1) : 0.1)); rdTurn(o, MQ['fore' + i], up ? -2.7 + 0.08 * Math.sin(M.t * 9) : sit ? -1.25 : -0.18 + br + sw * 0.8 - Math.abs(sw) * 0.4, 0, q * (sit ? -0.25 : up ? 0.3 : 0.02)); }
  if (!write && !(M.v > 0.3)) rdLook(o, rdGlance(M, mayDt, 0.6)); else if (write) mnTip(o, -0.15, MN_HEAD);
}
let mayDt = 0;

/* ---------- The scene ---------- */
function mayBegin() { // from the flag in the night to that morning
  mayDecide(); foot.stage = 'may'; foot.stageT = 0; mayStep = 'fade'; foot.checkpoint = 'may'; foot.useBusy = true; foot.trigger = false; saved.may = snapshot(); mark.on = false; setObjective('');
  $('fade').style.transition = 'opacity 1.6s'; $('fade').style.opacity = 1;
  setTimeout(() => { if ((phase === 'foot' || phase === 'paused') && mayOn()) mayMorning(); }, 2400);
}
function mayMorning() {
  clearSoldiers(); groundFires.length = 0; fireLights.forEach(l => { l.intensity = 0; }); clearPools(); incoming.length = 0; timers.length = 0; flare.t = 0;
  setStreetLight(false); groundFires.push({ p: V(11.9, 0.35, -21.6), size: RE.lamp, t: 1e9, light: null }); clockAdd = 7.5 * 60 - mt * CONFIG.clockMinutesPerSecond; mayBuild(); mayG.visible = true; mlKey = ''; rkKey = ''; doorOpen(true); innerCells(3); maySolid(true); for (const m of reichMGs) m.crew = null;
  pfloor = TOP_FLOOR; pfy = pfloor * FLOOR_H; player.pos.set(5.4, 0, -5.2); foot.yaw = Math.atan2(5.4, -4.7); foot.pitch = 0.42; foot.crouch = false; foot.aim = 0; foot.useBusy = false; player.invuln = 1e9; flag.g.visible = true; flag.up = 1;
  mayMen(); spawnSquad(8, -5); [[7.6, -3.4], [2.6, -3], [9.4, -4.6]].forEach(([x, z], i) => { const s = soldiers.filter(q => q.role === 'follow')[i]; if (s) { s.pos.set(x, 0, z); atLevel(s, TOP_FLOOR); } });
  gunView().visible = false; document.body.classList.add('quiet'); mayTo('roof'); $('fade').style.transition = 'opacity 3s'; $('fade').style.opacity = 0; msg('2 May 1945 · morning', 5); setHint('Your medal is safe. No more fighting: take your time.', 9);
}
function mayTo(step) { mayStep = step; mayT = 0; foot.useBusy = false; }
function mayUse() { const P = player.pos, near = (x, z, r) => Math.hypot(P.x - x, P.z - z) < r; if (mayStep === 'roof' && near(MAY_HATCH.x, MAY_HATCH.z, 1.9)) return 'mayHatch'; if (mayStep === 'floor' && near(DOWN_SPOT.x, DOWN_SPOT.z, 1.3)) return 'mayDown'; return null; }
function mayGo(kind) { // down a ladder or the stairs, with a short dip to black
  foot.useBusy = true; $('fade').style.transition = 'opacity .45s'; $('fade').style.opacity = 1; for (const t of [0, 0.3, 0.6, 0.9]) noise(0.12, 'lowpass', 290, 0.2, t);
  setTimeout(() => { if ((phase !== 'foot' && phase !== 'paused') || !mayOn()) return; const top = kind === 'mayHatch', f = top ? 2 : 0;
    pfloor = f; pfy = f * FLOOR_H; innerCells(1); maySolid(true); if (top) player.pos.set(13.4, 0, -19.2); else player.pos.copy(STAIR_OUT); foot.yaw = Math.PI; foot.pitch = 0;
    let i = 0; for (const s of soldiers) if (s.role === 'follow') { s.pos.set((top ? 14.6 : -13.4) + 0.8 * (i % 2), 0, -20.6 - 0.7 * Math.floor(i / 2)); i++; atLevel(s, f); }
    mayTo(top ? 'floor' : 'ground'); $('fade').style.transition = 'opacity .8s'; $('fade').style.opacity = 0; }, 650);
}
function mayBird() { // the first birds you've heard in weeks
  if (!ac || ac.state !== 'running') return; const n = 2 + Math.floor(Math.random() * 4), f0 = rand(2300, 3300), pan = ac.createStereoPanner ? ac.createStereoPanner() : null, v = 0.028 * (mayStep === 'roof' || mayStep === 'out' ? 1 : 0.35); if (pan) { pan.pan.value = rand(-0.8, 0.8); pan.connect(master); }
  for (let k = 0; k < n; k++) { const t = ac.currentTime + k * rand(0.13, 0.2), o = ac.createOscillator(), g = ac.createGain(), f = f0 * rand(0.8, 1.25); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * rand(0.75, 1.35), t + 0.1); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13); o.connect(g); g.connect(pan || master); o.start(t); o.stop(t + 0.15); }
}
const mayOut = () => soldiers.filter(s => s.de && s.may && s.pos.z > 6).length;
function mayStage(dt) {
  mayT += dt; if (mayStep === 'fade') return; const P = player.pos, line = (t, who, text) => { const k = 'may' + mayStep + t; if (mayT >= t && !foot.said[k]) { foot.said[k] = 1; callout(text, true, who); } }, to = (x, y, z, label) => { mark.on = true; mark.p.set(x, y, z); mark.label = label; };
  player.hp = Math.max(player.hp, 60); if ((mayBirdT -= dt) <= 0) { mayBirdT = rand(1.8, 6); mayBird(); }
  if ((maySmokeT -= dt) <= 0) { maySmokeT = 0.5; const [x, y, z] = pick([[26, 2.2, 80], [-34, 14, -30], [80, 12, 60], [-7.5, 0.9, 12.5]]), pot = z === 12.5; puff(smokePool, T1.set(x, y, z), { life: pot ? 2.5 : 7, s0: pot ? 0.12 : 1.2, s1: pot ? 0.6 : 6, color: '#6f6a64', op: pot ? 0.2 : 0.35, vy: pot ? 0.6 : 1.5, vx: 0.5 }); }
  if (mayStep === 'roof') {
    line(3, 'Lt. Orlov', 'Listen.'); line(6, 'Cpl. Belov', "I don't hear anything, Lieutenant."); line(9.5, 'Lt. Orlov', "That's right. Not one gun. Berlin gave up this morning. It's over."); line(15, 'Lt. Orlov', "Come on, Sergeant. Let's walk down. Through the front door, this time.");
    setObjective(mayT < 9 ? '' : 'The guns are silent. Climb down when you are ready'); if (mayT > 9) to(MAY_HATCH.x, pfy + 1, MAY_HATCH.z, 'Ladder down'); else mark.on = false;
  } else if (mayStep === 'floor') {
    line(1.5, 'Cpl. Belov', "Look at that. Everyone's writing his name on the wall."); if (P.x < 0 && P.z > -17 && !foot.said.mayName) { foot.said.mayName = 1; callout('Stalingrad to Berlin. I wrote yours up there too, Sergeant.', true, 'Pvt. Akhmedov'); }
    setObjective('Walk through the hall to the stairs'); if (P.x > 7 || P.z < -16.6 && P.x > -6) to(P.z < -16.6 ? 8 : 0, pfy + 1.4, P.z < -16.6 ? -16 : -11.5, 'The hall'); else to(DOWN_SPOT.x, pfy + 1.2, DOWN_SPOT.z, 'Stairs down');
  } else if (mayStep === 'ground') {
    line(1, 'Lt. Orlov', "Germans on the cellar stairs. Guns down, everyone. They're giving up."); line(5.5, 'German soldier', 'Nicht schießen! Wir kommen raus!'); line(14, 'Cpl. Belov', "Look at them. They're as tired as we are."); line(21, 'Pvt. Akhmedov', 'Here. Water. Go on, drink.');
    setObjective('The last Germans are coming up from the cellar. Walk out with them'); to(0, 1.6, 0, 'Main door'); if (P.z > 3) mayTo('out');
  } else if (mayStep === 'out') {
    line(1.5, 'Cpl. Belov', "The sun's out. I'd forgotten what that looks like."); line(7, 'Lt. Orlov', 'Two weeks ago we were lying in the mud by the Oder.'); line(12.5, 'Lt. Orlov', "Remember the ones who didn't get this far."); 
    setObjective('Stand in the sun for a moment'); mark.on = false; if (mayT > 19 && (mayOut() >= Math.min(3, RE.prisoners) || mayT > 45)) endPart(true);
  }
}
