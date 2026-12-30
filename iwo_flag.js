/* =====================================================================
   PART 3: THE FLAG, 23 February 1945. Up the winding path to the top of the volcano, with the island and the fleet below; find a length
   of water pipe, raise the flag, and hold the summit against men coming out of the caves in the crater.
   Stages: climb, high (grenades rolled down on you), top (the rim, the pipe, the flag), hold, won. Settings: CONFIG.flag.
   The tunnel mouths and charges are the ones from iwo_caves.js.
   ===================================================================== */
const FC = CONFIG.flag, flLevel = () => [FC.easy, FC.normal, FC.hard][DIFF.n] || FC.normal;
const FLAG_AT = { x: -361, z: -138 }, PIPE_AT = { x: -379, z: -111, a: 1.9 };
const pathAt = (k, side = 0) => { // a place on the path: how far up (0 to 1), and how many metres to the uphill side
  const L = iwPathLen[iwPathLen.length - 1] * k; let i = 1; while (i < iwPathLen.length - 1 && iwPathLen[i] < L) i++; const [ax, az] = IW_PATH[i - 1], [bx, bz] = IW_PATH[i], l = iwPathLen[i] - iwPathLen[i - 1], t = (L - iwPathLen[i - 1]) / l, x = ax + (bx - ax) * t, z = az + (bz - az) * t; let nx = -(bz - az) / l, nz = (bx - ax) / l;
  if (iwH0(x + nx * 7, z + nz * 7) < iwH0(x - nx * 7, z - nz * 7)) { nx = -nx; nz = -nz; } return [x + nx * side, z + nz * side, Math.atan2(-nx, -nz), Math.atan2(bx - ax, bz - az)]; // (then which way a cave there opens, and which way is up the path)
};
const FLAG_START = (() => { const at = k => { const [x, z, , a] = pathAt(k); return [x, z, a + Math.PI]; }; return { climb: at(0.012), high: at(0.5), top: at(0.87), hold: [-365, -141, 1.35] }; })();
const FLAG_USE = { pipe: 'PICK UP THE WATER PIPE', raise: 'RAISE THE FLAG' };
const FLAG_RETRY = { climb: 'Try again: up the path', high: 'Try again below the grenades', top: 'Try again near the top', hold: 'Try again: hold the summit' };
const FLAG_DEAD = { climb: 'You were killed on the path up the volcano.', high: 'You were killed on the upper path.', top: 'You were killed near the top.', hold: 'You were killed on the summit. The flag was still flying.' };
const FLAG_HISTORY = 'On the morning of 23 February 1945 a patrol of about 40 Marines climbed Mount Suribachi, expecting a fight at every bend. They met almost none. At about 10:20 they tied a small flag to a length of water pipe they found on the summit and raised it. Men cheered on the beaches and the ships sounded their horns; then a few Japanese soldiers came out of a cave and there was a short exchange of fire. This game makes the climb and that fight much bigger than they really were. About two hours later a larger flag took its place, and Joe Rosenthal\'s photograph of six Marines raising it became one of the most famous pictures of the war. Three of the six were killed on the island in the following weeks. The battle went on until 26 March. Nearly 7,000 Americans died, and of about 21,000 Japanese soldiers only about 1,000 lived to be taken prisoner. You and your squad are made up.';

const PEAK_MOUTHS = { P: [0.215], Q: [0.115, true], R: [0.445], S: [-408, -121], T: [-401, -159], U: [-425, -141], W: [-357, -166, true] }; // on the path: how far up; on the summit: across, toward the sea. true = hidden until it opens
const PEAK_LOGS = [[0.17, 1], [0.25, -1], [0.3, 1], [0.345, -1], [0.385, 1], [0.43, -1], [0.54, 1], [0.585, -1], [0.635, 1], [0.68, -1], [0.725, 1], [0.765, -1], [0.8, 1], [0.85, -1]]; // cover on the path: how far up, which side
const RIM_LOGS = [[-370.5, -127.5], [-372, -142], [-377, -134.5], [-384, -121], [-383.5, -145], [-392, -133], [-396, -114], [-402, -140], [-389, -157], [-411, -132]];
const PEAK_MEN = { climb: [0.357, 0.397, 0.442, 0.35, 0.46], high: [0.728, 0.785, 0.838, 0.62, 0.81, 0.67] }; // the first three of the second list roll the grenades
const FL = { up: 0, tilt: 0, raising: 0, rolls: [], rollT: 0, pole: null, pipe: null, arm: null, cloth: null, grips: [], open: 0, holdT: 0, relief: false };

/* ---------- Building it ---------- */
const POLE = 5.6, CLOTH = { nx: 16, ny: 9, w: 2.35, h: 1.35 };
function flagBuild() {
  const nx = 276, nz = 150, M = { x0: -452, z0: -222, cs: 1, nx, nz, a: new Uint8Array(nx * nz) }; Object.assign(GRID, M);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = M.x0 + i + 0.5, z = M.z0 + j + 0.5, r = Math.hypot(x - VOLC.x, z - VOLC.z), top = r < 51 && x < -352, on = top || iwOnPath(x, z)[0] < 4.4 || Math.hypot(x + 196, z + 120) < 9; M.a[j * nx + i] = on && Math.hypot(iwH0(x + 1, z) - iwH0(x - 1, z), iwH0(x, z + 1) - iwH0(x, z - 1)) / 2 < (top ? 1.2 : 1.6) ? 0 : 2; } // (2 = you can't walk there, but you can see and shoot across)
  for (const [x, z, s, stump] of iwSolids) if (x < -190 && x > M.x0) gridRect(x, z, stump ? 0.1 : s * 0.55, stump ? 0.1 : s * 0.55, stump ? 2 : s > 1.25 ? 1 : 3);
  for (const k in PEAK_MOUTHS) { const [a, b, c] = PEAK_MOUTHS[k]; if (a > 0) { const [x, z, yaw] = pathAt(a, 4.1); mouthMake(k, [x, z, yaw, b]); } else mouthMake(k, [a, b, Math.atan2(FLAG_AT.x - a, FLAG_AT.z - b), c]); const p = V(); for (let u = -1.9; u <= 1.9; u += 0.4) for (let w = -3.4; w <= 0.6; w += 0.4) { mouthAt(mouths[k], u, w, p); gridRect(p.x, p.z, 0.05, 0.05, 1); } }
  const S = [], heap = (x, z, a, n) => { for (let u = -(n - 1) / 2; u <= (n - 1) / 2; u++) { const px = x + u * 0.72 * Math.sin(a), pz = z + u * 0.72 * Math.cos(a), g = iwRock(Math.round(Math.abs(px * 3 + pz))); S.push([tf(g, px, iwH0(px, pz) + 0.2, pz, u, u * 2, 0, rand(0.62, 0.85), rand(0.5, 0.72), rand(0.62, 0.85)), pick(['#5a5146', '#4d463c', '#6a6052'])]); gridRect(px, pz, 0.3, 0.3, 3); } };
  for (const [k, side] of PEAK_LOGS) { const [x, z, , a] = pathAt(k, side * 1.35); heap(x, z, a + Math.PI / 2, 4); } for (const [x, z] of RIM_LOGS) heap(x, z, Math.atan2(x - VOLC.x, z - VOLC.z) + Math.PI / 2, 5);
  world.add(new THREE.Mesh(mergeColored(S), iwMats.lit)); maps.peak = { ...M, a: GRID.a };
  // the pipe, first lying in the crater, then on your shoulder, then the flagpole
  const tube = () => mergeColored([[new THREE.CylinderGeometry(0.03, 0.03, POLE, 8).translate(0, POLE / 2, 0), '#6d6a63'], [new THREE.CylinderGeometry(0.042, 0.042, 0.14, 8).translate(0, POLE * 0.52, 0), '#54483a']]), T = tube(), mesh = p => { const m = new THREE.Mesh(T, iwMats.soft); p.add(m); m.frustumCulled = false; return m; };
  FL.pipe = mesh(world); FL.pipe.position.set(PIPE_AT.x, iwH0(PIPE_AT.x, PIPE_AT.z) + 0.12, PIPE_AT.z); { const a = PIPE_AT.a, dx = Math.sin(a), dz = Math.cos(a), dy = (iwH0(PIPE_AT.x + dx * POLE, PIPE_AT.z + dz * POLE) - iwH0(PIPE_AT.x, PIPE_AT.z)) / POLE; FL.pipe.quaternion.setFromUnitVectors(UP, V(dx, dy, dz).normalize()); }
  FL.arm = new THREE.Group(); camera.add(FL.arm); const m = mesh(FL.arm); m.quaternion.setFromUnitVectors(UP, V(-0.07, 0.13, -1).normalize()); m.position.set(0.36, -0.42, 0.9);
  FL.pole = new THREE.Group(); world.add(FL.pole); mesh(FL.pole); FL.pole.position.set(FLAG_AT.x, iwH0(FLAG_AT.x, FLAG_AT.z) - 0.25, FLAG_AT.z);
  for (let i = 0; i < 3; i++) { const d = new THREE.Group(); d.rotation.z = Math.PI / 2; FL.pole.add(d); FL.grips.push(d); }
  for (let k = 0; k < 7; k++) { const a = k * 0.9, g = new THREE.Mesh(iwRock(k + 4), iwMats.stone || (iwMats.stone = iwMats.soft)), c = new Float32Array(g.geometry.attributes.position.count * 3).fill(0.24); g.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.position.set(FLAG_AT.x + Math.sin(a) * 0.33, iwH0(FLAG_AT.x, FLAG_AT.z) + 0.05, FLAG_AT.z + Math.cos(a) * 0.33); g.scale.setScalar(0.13); world.add(g); }
  // the flag: a little sheet of squares that ripples in the wind; 13 stripes and 48 stars are painted by the shader
  const C = new THREE.PlaneGeometry(1, 1, CLOTH.nx, CLOTH.ny); FL.cloth = new THREE.Mesh(C, iwShader('vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;', `
    vec3 N = normalize(cross(dFdx(vW), dFdy(vW))), c = mod(floor(vU.y * 13.), 2.) < .5 ? vec3(.6, .045, .07) : vec3(.86, .84, .79);
    if (vU.x < .4 && vU.y > 6. / 13.) { c = vec3(.035, .055, .19); vec2 p = vec2(vU.x / .4 * 8., (vU.y - 6. / 13.) / (7. / 13.) * 6.), f = fract(p) - .5; float a = atan(f.x, f.y), s = 6.2832 / 5., q = abs(mod(a + s * .5, s) - s * .5), r = length(f), e = .36 * .4 / max(.4 * cos(q) + .75 * sin(q), .01); c = mix(c, vec3(.88, .87, .84), 1. - smoothstep(-fwidth(r), fwidth(r), r - e)); }
    float l = dot(N, sun), through = .3; vec3 L = sunC * mix(abs(l) * .75, .5, through) + skyC * .75; gl_FragColor = vec4(hazed(c * L, distance(vW, cameraPosition), vW.y), 1.);`, { vary: 'varying vec2 vU;', more: { side: THREE.DoubleSide } })); FL.cloth.frustumCulled = false; world.add(FL.cloth); flagShow(false);
}
function flagShow(on) { FL.pole.visible = FL.cloth.visible = on; }
const clothT = V(), clothD = V(), clothS = V(), clothP = V();
function clothMove() { // the sheet hangs from the top of the pipe and streams out as it goes up
  const P = FL.cloth.geometry.attributes.position, { nx, ny, w, h } = CLOTH, t = performance.now() / 1000, o = FL.open; clothT.set(0, 1, 0).applyQuaternion(FL.pole.quaternion); clothD.set(-0.94 * o, -(1.05 - o) - 0.1 - 0.05 * Math.sin(t * 1.3), -0.34 * o).normalize(); clothS.crossVectors(clothT, clothD).normalize();
  for (let j = 0, k = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, k++) { const u = i / nx, v = j / ny, wave = (Math.sin(u * 7.5 - t * 7.2 + v * 1.4) * 0.13 + Math.sin(u * 15 - t * 11 + v * 4) * 0.035) * Math.sqrt(u) * (0.35 + 0.65 * o); clothP.copy(FL.pole.position).addScaledVector(clothT, POLE - 0.08 - v * h).addScaledVector(clothD, u * w * (0.97 - 0.05 * o)).addScaledVector(clothS, wave); clothP.y -= u * u * 0.16 * v; P.setXYZ(k, clothP.x, clothP.y, clothP.z); }
  P.needsUpdate = true;
}
const LEAN = [-0.6, -0.8]; // the pipe comes up from this side
function poleTilt(up) { FL.up = up; const a = 0.2 + up * (Math.PI / 2 - 0.23), dir = clothT.set(LEAN[0] * Math.cos(a), Math.sin(a), LEAN[1] * Math.cos(a)); FL.pole.quaternion.setFromUnitVectors(UP, dir); } // 0 = nearly on the ground, 1 = standing

/* ---------- Putting everything back, and starting ---------- */
function flagReset(cp) { // called for every start, in every part
  for (const r of FL.rolls) scene.remove(r.m); FL.rolls.length = 0; Object.assign(FL, { raising: 0, rollT: 3, holdT: 0, relief: false, open: 0, fallen: 0, over: 0 }); foot.carry = foot.fixed = false; FL.arm.visible = false; const n = ['climb', 'high', 'top', 'hold'].indexOf(cp);
  if (n >= 0) { setGrid('peak'); iwWeather('summit'); // (the shadows a little lighter, up in the open)
  'PQR'.split('').forEach(k => { const M = mouths[k]; M.sealed = n >= 1; mouthShow(M); }); } const up = n === 3 || n < 0 && false; poleTilt(up ? 1 : 0); FL.open = up ? 1 : 0; flagShow(up); FL.pipe.visible = !up;
}
function peakSquad(x, z, back) { for (const [name, slot] of SQUAD) { const a = back + (slot - 1) * 0.3; addSoldier(false, 'follow', x + Math.sin(a) * (2 + slot), z + Math.cos(a) * (2 + slot), { name, slot, b: slot, yaw: back + Math.PI, gun: ['thompson', 'bar', 'garand'][slot] }); } }
function peakMen(kind) { const L = PEAK_MEN[kind], n = Math.max(3, Math.round(L.length * flLevel().enemies)); L.slice(0, n).forEach((k, i) => { const [x, z, , a] = pathAt(k, i % 2 ? 1.2 : -1.2), s = addSoldier(true, 'defend', x, z, { yaw: a + Math.PI, crouch: true, gun: kind === 'climb' && i === 2 ? 'lmg99' : 'rifle99b' }); if (kind === 'high' && i < 3) s.roller = true; }); }
function leaveBehind() { for (const s of soldiers) if (s.de && s.alive && Math.hypot(s.pos.x - player.pos.x, s.pos.z - player.pos.z) > 24 && !inView(s.pos)) { s.alive = false; s.gone = true; s.g.visible = false; } } // men far back down the path stay there
function flagStart(cp) {
  const [x, z, yaw] = FLAG_START[cp]; player.pos.set(x, 0, z); clockAdd = { climb: -26, high: 40, top: 62, hold: 84 }[cp]; boatsAt(true); for (const P of POSTS) P.alive = false; war.on = barrage.on = false; camera.position.set(x, iwH(x, z) + 1.65, z); setObjective(''); peakSquad(x, z, yaw);
  if (cp === 'climb') { msg('Iwo Jima · 23 February 1945', 3); later(0.1, () => peakMen('climb')); for (const k of [0.02, 0.035]) { const [a, b, , c] = pathAt(k, 1.4); addSoldier(false, 'hold', a, b, { yaw: c }); } }
  if (cp === 'high') { msg('Halfway up', 2.2); peakMen('high'); } if (cp === 'top') msg('Near the top', 2.2);
  if (cp === 'hold') { msg('Hold the summit', 2.2); FL.holdT = 0; }
}

/* ---------- Grenades rolling down the slope ---------- */
function rollGrenade(s) { const m = new THREE.Mesh(nadeGeo, nadeMat); m.scale.setScalar(1.5); scene.add(m); const v = foot.speedNow > 1 ? 2.2 : 0, bx = player.pos.x - Math.sin(foot.yaw) * v + rand(-2, 2), bz = player.pos.z - Math.cos(foot.yaw) * v + rand(-2, 2); FL.rolls.push({ m, ax: s.pos.x, az: s.pos.z, bx, bz, t: 0, len: clamp(Math.hypot(bx - s.pos.x, bz - s.pos.z) / 16, 1.7, 4), tick: 0 }); noiseAt(0.06, 'highpass', 3600, 0.4, s.pos); if (!foot.said.roll) { foot.said.roll = 1; callout('Grenades! They\'re rolling them down on us! MOVE!', true, 'Sgt. Dolan'); calloutT = 3; setHint('When a red GRENADE mark comes at you, run clear of it', 8); } }
function rollsTick(dt) {
  for (let i = FL.rolls.length - 1; i >= 0; i--) { const r = FL.rolls[i]; r.t += dt; const k = Math.min(1, r.t / r.len), e = k * (0.6 + 0.4 * k), x = r.ax + (r.bx - r.ax) * e, z = r.az + (r.bz - r.az) * e, hop = k < 1 ? Math.abs(Math.sin(r.t * 7)) * 0.5 * (1 - k * 0.7) : 0; r.m.position.set(x, iwH(x, z) + 0.07 + hop, z); if (k < 1 && (r.tick -= dt) <= 0) { r.tick = 0.4; noiseAt(0.05, 'bandpass', 1500, 0.3, r.m.position); puff(smokePool, r.m.position, { life: 0.7, s0: 0.15, s1: 0.6, color: '#6b6357', op: 0.4, vy: 0.5 }); }
    if (r.t > r.len + FC.grenadeWait) { scene.remove(r.m); FL.rolls.splice(i, 1); explosion(T1.set(x, iwH(x, z) + 0.6, z), 5); blastNear(x, z, FC.grenadeBlast, FC.grenadeDamage, false); } }
}
function flagOverlay() { for (const r of FL.rolls) if (Math.hypot(r.bx - player.pos.x, r.bz - player.pos.z) < 16) screenMark(T1.copy(r.m.position).setY(r.m.position.y + 0.5), 'GRENADE', 'rgba(255,80,60,.95)'); }

/* ---------- The flag goes up ---------- */
function shipHorns() { if (!ac) return; const t0 = ac.currentTime; [[98, 0.3, 3.4], [123, 1.1, 2.8], [82, 1.9, 4.2], [147, 2.7, 2.4], [110, 3.8, 3.6], [92, 5.4, 3.8]].forEach(([f, at, len]) => { const g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(0.055, t0 + at + 0.35); g.gain.setValueAtTime(0.055, t0 + at + len); g.gain.linearRampToValueAtTime(0, t0 + at + len + 0.9); for (const q of [1, 1.26]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * q; o.connect(lp); o.start(t0 + at); o.stop(t0 + at + len + 1); } lp.connect(g); g.connect(master); }); } // far below, every ship sounds its horn
function squadToPole(on) { const L = soldiers.filter(s => s.name && s.alive); L.forEach((s, i) => { s.out = on ? { pole: i } : null; s.gripAt = on ? FL.grips[i] : null; s.mm.rifle.visible = !on; s.crouch = false; s.target = null; }); }
function poleMan(s) { // each man holds the pipe where it is at the height of his hands, and walks in as it goes up
  const i = s.out.pole, a = 0.2 + FL.up * (Math.PI / 2 - 0.23), along = Math.min(4.3 - i * 1.15, (1.42 - i * 0.12) / Math.sin(a)), out = Math.max(along * Math.cos(a), [0.5, 0.12, -0.36][i]), side = i % 2 ? 1 : -1, off = i === 2 ? 0.34 : 0.46, [dx, dz] = LEAN; const x = FLAG_AT.x + dx * out - dz * side * off, z = FLAG_AT.z + dz * out + dx * side * off, d = Math.hypot(x - s.pos.x, z - s.pos.z);
  s.moving = d > 0.02 ? 0.8 : 0; const k = d > 3 ? 1 : 0.2; s.pos.x += (x - s.pos.x) * k; s.pos.z += (z - s.pos.z) * k; s.yaw = Math.atan2(dz * side, -dx * side); const g = FL.grips[i]; g.position.set(0.55, along, 0); g.rotation.set(0, 0, Math.PI / 2); s.crouch = false;
  g.updateWorldMatrix(true, false); // (turn the handles to face the man, so his hands close round the pipe)
}
function startRaise() { foot.carry = false; FL.arm.visible = false; FL.raising = 0.001; foot.fixed = true; foot.still = true; player.invuln = 99; flagShow(true); poleTilt(0); squadToPole(true); gunUp(false); foot.toX = FLAG_AT.x - 4.2; foot.toZ = FLAG_AT.z + 3.1; // (from here the island lies behind the flag)
  callout('All together now. Heave!', true, 'Sgt. Dolan'); calloutT = 3; }
function raiseTick(dt) {
  FL.raising += dt; const t = FL.raising, k = iwStep(1, FC.raiseTime, t); poleTilt(k); FL.open += ((k > 0.45 ? 1 : 0.12) - FL.open) * Math.min(1, dt * 1.1); const p = player.pos, q = Math.min(1, dt * 2.4); p.x += (foot.toX - p.x) * q; p.z += (foot.toZ - p.z) * q;
  if (t < FC.raiseTime + 1) { const w = Math.atan2(-(FLAG_AT.x - p.x), -(FLAG_AT.z - p.z)), e = Math.atan2(Math.sin(w - foot.yaw), Math.cos(w - foot.yaw)); foot.yaw += e * Math.min(1, dt * 2.5); foot.pitch += (0.08 + k * 0.52 - foot.pitch) * Math.min(1, dt * 2); }
  if (t > FC.raiseTime && !foot.said.up) { foot.said.up = 1; msg('The flag is up', 3); shipHorns(); foot.score += FC.scoring.flag; callout('Listen to that. Every ship out there can see it.', true, 'Pvt. Whitlock'); calloutT = 4; noise(0.25, 'lowpass', 170, 0.5); }
  if (t > FC.raiseTime + 5.5) { FL.raising = 0; squadToPole(false); foot.fixed = foot.still = false; player.invuln = 1; gunUp(true); $('fbUse').style.visibility = ''; checkpoint('hold', ''); FL.holdT = 0; }
}
const STORM = [[-371, -126], [-372.5, -143], [-377.5, -133], [-375, -120], [-374, -151], [-369, -119]], STORM_W = [[-352, -153], [-361, -152], [-366, -154]]; // where men coming out of the crater try to get to
function flagStorm(s, dt) { // up out of the crater to some cover on the rim. False = he is there
  const o = s.out; if (!o.to) { const g = pick(o.M.k === 'W' ? STORM_W : STORM); o.to = [g[0] + rand(-1.5, 1.5), g[1] + rand(-1.5, 1.5)]; o.t = 26; } if ((o.t -= dt) < 0 || Math.hypot(o.to[0] - s.pos.x, o.to[1] - s.pos.z) < 1.2) return false; moveSoldier(s, o.to[0], o.to[1], s.pinT > 0 ? 2.4 : 3.9, dt, false); return true;
}
function flagRush(s, dt) { // a man runs for the flag with a charge
  const o = s.out; if (!o.told) { o.told = true; enemyShout('Totsugeki!'); callout("He's going for the flag! Stop him!", true, 'Cpl. Reyes'); calloutT = 2.4; } moveSoldier(s, FLAG_AT.x, FLAG_AT.z, 4.2, dt, false);
  if (Math.hypot(FLAG_AT.x - s.pos.x, FLAG_AT.z - s.pos.z) < 2.4) { killSoldier(s, false); explosion(T1.set(s.pos.x, iwH(s.pos.x, s.pos.z) + 0.8, s.pos.z), 5); blastNear(s.pos.x, s.pos.z, 6, 60, false); FL.fallen = FC.fallen; callout('The flag\'s down! Get it back up!', true, 'Sgt. Dolan'); calloutT = 3; }
}

/* ---------- The stages ---------- */
const myWay = () => { const { x, z } = player.pos, [d, k] = iwOnPath(x, z); return x < -375 || (d > 12 && x < -340) ? 1 : k; };
function markPath(k) { mark.on = true; const [a, b] = pathAt(Math.min(1, k)); mark.p.set(a, iwH(a, b) + 1.8, b); }
function flagStage(dt) {
  const st = foot.stage, { x, z } = player.pos, t = foot.stageT, k = myWay(), L = flLevel();
  if (st === 'climb') {
    const near = sealing(['P', 'Q', 'R']); setObjective(`Climb the path: ${Math.round(iwH(x, z))} of ${Math.round(iwH(FLAG_AT.x, FLAG_AT.z))} m`); markPath(k + 0.07); mark.label = 'Up the path'; say('a', 1.5, "Keep your eyes open and your voices down. We're going to the top."); say('b', 9, "It's too quiet. Same as the beach.", 'Cpl. Reyes');
    if (k > 0.165) mouthOpen('P', ['Pvt. Whitlock', 'Cave! Right beside the path!']); if (k > 0.27) mouthOpen('Q', ['Cpl. Reyes', 'Behind us! Another one, below us!']); if (k > 0.4) mouthOpen('R', ['Sgt. Dolan', 'One more hole, up ahead!']); if (near === 1) say('c', 0, "That one's shut. Keep climbing!");
    if (k > 0.5) { foot.score += FC.scoring.half; checkpoint('high', 'Halfway up'); for (const q of 'PQR') { const M = mouths[q]; M.open = false; } leaveBehind(); peakMen('high'); setUse(null); later(1.2, () => { callout('Turn round a second. Look at that. The whole island, and the whole Navy.', true, 'Pvt. Whitlock'); calloutT = 4; }); }
  } else if (st === 'high') {
    const R = soldiers.filter(s => s.roller && s.alive); setObjective(R.length ? `Get up to the men rolling grenades: ${3 - R.length} of 3` : 'Climb to the rim'); if (R.length) { const s = R[0]; mark.on = true; mark.p.set(s.pos.x, iwH(s.pos.x, s.pos.z) + 2.2, s.pos.z); mark.label = 'Up there'; } else { markPath(k + 0.07); mark.label = 'Up the path'; }
    if (R.length && k > 0.53 && (FL.rollT -= dt) <= 0) { FL.rollT = L.grenades * rand(0.8, 1.25); rollGrenade(pick(R)); } if (!R.length) say('n', 0, "That's the last of them. Go on, up!"); if (k > 0.87 && !R.length) { checkpoint('top', 'Near the top'); leaveBehind(); }
  } else if (st === 'top') {
    const d = Math.hypot(x - FLAG_AT.x, z - FLAG_AT.z), q = Math.hypot(x - PIPE_AT.x - 1, z - PIPE_AT.z - 1);
    if (FL.raising) { setObjective('Raise the flag'); mark.on = false; raiseTick(dt); return; }
    if (!foot.step) { setObjective('Reach the rim of the volcano'); mark.on = true; mark.p.set(FLAG_AT.x, iwH(FLAG_AT.x, FLAG_AT.z) + 1.8, FLAG_AT.z); mark.label = 'The rim'; if (d < 7) { foot.step = 1; foot.score += FC.scoring.rim; callout('We made it. Reyes has the flag. Find us something to tie it to, a pole, a pipe, anything!', true, 'Sgt. Dolan'); calloutT = 4.5; } }
    else if (foot.step === 1) { setObjective('Find something to use as a flagpole'); mark.on = true; mark.p.set(PIPE_AT.x + 1, iwH(PIPE_AT.x, PIPE_AT.z) + 1.4, PIPE_AT.z + 1); mark.label = 'Water pipe'; setUse(q < 3 ? 'pipe' : null); }
    else { setObjective('Carry the pipe back to the rim'); mark.p.set(FLAG_AT.x, iwH(FLAG_AT.x, FLAG_AT.z) + 1.8, FLAG_AT.z); mark.label = 'Raise it here'; setUse(d < 3.4 ? 'raise' : null); }
  } else if (st === 'hold') {
    const M = ['S', 'T', 'U', 'W'], n = sealing(M); if (FL.fallen <= 0 && !FL.over) FL.holdT += dt; const h = FL.holdT, left = L.hold - h;
    if (h > 3) mouthOpen('S', ['Cpl. Reyes', "The crater! They're coming out of the crater!"]); if (h > 7) mouthOpen('T'); if (h > 24 || (mouths.S.sealed && mouths.T.sealed && h > 12)) mouthOpen('U', ['Pvt. Whitlock', 'Another cave, far side!']); if (h > 40 || (mouths.U.sealed && h > 26)) mouthOpen('W', ['Sgt. Dolan', 'On the rim! Right behind the flag!']);
    if (!FL.over && (left <= 0 || n === 4)) { FL.over = 0.01; for (const q of M) mouths[q].hush = 999; foot.score += FC.scoring.hold; callout("That's the rest of the company coming up! Hold on!", true, 'Sgt. Dolan'); calloutT = 3.5; for (let i = 0; i < 6; i++) { const [a, b] = pathAt(0.955 - i * 0.008, i % 2 ? 1 : -1), s = addSoldier(false, 'hold', a, b, { yaw: -1.5 }); s.home.set(FLAG_AT.x - 1 + (i % 3) * 2, 0, FLAG_AT.z + (i < 3 ? -6 - i : 5 + i)); s.speed = 4.6; } }
    if (FL.over) { FL.over += dt; setObjective('Hold on: more Marines are coming up'); mark.on = false; setUse(null); if (FL.over > 5 && (FL.clearT = (FL.clearT || 0) - dt) <= 0) { FL.clearT = 1; const s = soldiers.find(s => s.de && s.alive); if (s) killSoldier(s, false); else { foot.stage = 'won'; foot.stageT = 0; msg('The summit is ours', 3); callout('It\'s quiet. Look at it fly.', true, 'Sgt. Dolan'); calloutT = 5; } } return; }
    setObjective(FL.fallen > 0 ? 'The flag is down! Cover the squad while they raise it again' : `Hold the summit: ${fmtTime(Math.max(0, Math.ceil(left)))} · caves sealed ${n} of 4`); markMouth(M); say('a', 14, 'Seal those caves and it\'s over sooner! Watch for men with charges!');
  } else if (st === 'won') { setObjective('The summit of Mount Suribachi'); mark.on = false; if (foot.stageT > 8.5) endPart(true); }
}
function flagUse(kind) {
  if (kind === 'seal') return cavesUse('seal'); if (kind === 'pipe') { foot.step = 2; foot.carry = true; FL.pipe.visible = false; FL.arm.visible = true; gunUp(false); foot.aimTouch = false; noise(0.2, 'bandpass', 900, 0.2); callout("That'll do. It weighs a ton. Bring it up here!", true, 'Cpl. Reyes'); calloutT = 3; } if (kind === 'raise') startRaise();
}
function flagUpdate(dt) { // every frame in this part
  rollsTick(dt); if (FL.fallen > 0) { FL.fallen -= dt; const k = FC.fallen - FL.fallen, up = k < 1 ? 1 - 0.75 * iwStep(0, 1, k) : 0.25 + 0.75 * iwStep(3, FC.fallen, k); poleTilt(up); FL.open = 0.25 + 0.75 * up; if (FL.fallen <= 0) { poleTilt(1); FL.open = 1; callout("It's back up!", true, 'Cpl. Reyes'); } } if (FL.cloth.visible) clothMove();
}
