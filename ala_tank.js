/* =====================================================================
   YOUR SHERMAN: driving, the turret and gun, the shells, the dust and the noise. Settings: CONFIG.tank.
   Facing: yaw 0 looks toward +z; forward = (sin yaw, cos yaw). The view's yaw is half a turn on from that.
     tkBuild()   makes it (after alatank.glb is loaded)      tkPlace(x, z, yaw)   puts it somewhere
     tkUpdate(dt, go)   every frame; go = { drive, steer, lookX, lookY, fire, mg }      tkSwitch()   hatch <-> gun sight
   ===================================================================== */
const TK = CONFIG.tank, RAD = Math.PI / 180;
const tk = { ready: false, x: 0, z: 0, y: 0, vy: 0, yaw: Math.PI, speed: 0, turn: 0, pitch: 0, vp: 0, roll: 0, vr: 0, tur: 0, gun: 0, kick: 0, load: 0, mgT: 0, shots: 0, sight: false, zoom: 0, shake: 0, rev: 0, trod: 0, range: 0, far: false, view: { yaw: 0, pitch: 0 } };
const tkA = V(), tkB = V(), tkC = V(), tkQ = new THREE.Quaternion(), tkE = new THREE.Euler(0, 0, 0, 'YXZ'), tkUp = V(0, 1, 0);
const tkTurn = a => Math.atan2(Math.sin(a), Math.cos(a)), tkSpot = (u, v) => [tk.x + u * Math.cos(tk.yaw) + v * Math.sin(tk.yaw), tk.z - u * Math.sin(tk.yaw) + v * Math.cos(tk.yaw)]; // (u: to its left, v: toward its front)

// its paint: dust lying on top, bare metal and dirt where men climb and shells knock, weld lines and shade in the corners
const tkPaint = iwShader('vC = color; vP = position; vN = normalize(mat3(modelMatrix) * normal); vO = normal; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;', `
  vec3 N = normalize(vN), a = abs(vO), E = normalize(cameraPosition - vW); if (!gl_FrontFacing) N = -N; vec2 u = a.y > .6 ? vP.xz : a.x > a.z ? vP.zy : vP.xy; vec3 g1 = texture2D(grain, u / 1.7).rgb, g2 = texture2D(grain, u * 1.6 + .3).rgb, g3 = texture2D(grain, vec2(u.x * 2.3, u.y * .5)).rgb;
  float dark = smoothstep(.27, .2, dot(vC, vec3(.333))); vec3 c = vC * (.8 + .34 * g1.r + .16 * (g2.g - .5));
  c = mix(c, vec3(.2, .185, .15), smoothstep(.66, .8, g1.g * .45 + g2.r * .6) * .7 * (1. - dark));                                       // chipped to the old green and bare metal
  c = mix(c, c * .62, smoothstep(.5, .8, g3.r) * .45 * (1. - abs(vO.y)) * (1. - dark));                                                 // streaks
  c = mix(c, vec3(.56, .455, .315), clamp(max(vO.y, 0.) * (.18 + .5 * smoothstep(.4, .75, g1.r)) + dark * .22 * g2.r, 0., .7));          // dust
  vec3 b = vec3(g2.g - .5, g1.g - .5, g2.r - .5) * .16; N = normalize(N + b); vec4 im = texture2D(isle, (vW.xz - box.xy) * box.zw); float low = smoothstep(.1, 1.3, vP.y);
  vec3 L = skyC * (.42 + .36 * N.y) * (.45 + .55 * low) + vec3(.3, .235, .155) * sunC * (.42 - .4 * N.y) * (.5 + .5 * im.r) * (.6 + .4 * low) + sunC * max(dot(N, sun), 0.) * im.r + flare(N); vec3 o = c * L * .92 + sunC * im.r * .05 * pow(max(dot(N, normalize(E + sun)), 0.), 24.) + skyC * .05 * pow(1. - max(dot(N, E), 0.), 4.);
  vec3 f = flashL.xyz - vW; o += c * vec3(1., .7, .38) * flashL.w * max(dot(N, normalize(f)), 0.) / (1. + .1 * dot(f, f)); gl_FragColor = vec4(hazed(o, distance(vW, cameraPosition), 0.), 1.);`, { attr: 'attribute vec3 color;', vary: 'varying vec3 vC, vP, vN, vO;', more: { side: THREE.DoubleSide } });
function tkBuild() {
  tk.g = new THREE.Group(); tk.g.rotation.order = 'YXZ'; tk.turret = new THREE.Group(); tk.barrel = new THREE.Group(); tk.barrel.position.set(0, 2.33, 1.2);
  const mesh = (geo, to) => { const m = new THREE.Mesh(geo, tkPaint); m.frustumCulled = false; to.add(m); return m; }; tk.parts = [mesh(IG.ala_hull, tk.g), mesh(IG.ala_turret, tk.turret), mesh(IG.ala_gun, tk.barrel)]; tk.turret.add(tk.barrel); tk.g.add(tk.turret); scene.add(tk.g);
  // the open hatch: a dark hole, a padded rim and two lids standing up
  const L = [[tf(new THREE.CylinderGeometry(0.235, 0.235, 0.02, 20), -0.42, 2.962, -0.1), '#0b0a08'], [tf(new THREE.TorusGeometry(0.25, 0.028, 6, 22).rotateX(Math.PI / 2), -0.42, 2.985, -0.1), '#3a3022']];
  for (const s of [-1, 1]) L.push([tf(new THREE.CylinderGeometry(0.24, 0.24, 0.035, 14, 1, false, 0, Math.PI), -0.42 + s * 0.3, 3.0, -0.1, 0, 0, s * -1.25).rotateY(0), '#8f7a56']);
  mesh(mergeColored(L), tk.turret);
  // its shadow: the tank itself pressed flat along the sunlight (each spot darkened only once)
  const dark = iwShader('vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; vec4 nr = projectionMatrix * vec4((viewMatrix * w).xyz * .985, 1.); gl_Position.z = nr.z / nr.w * gl_Position.w;', 'gl_FragColor = vec4(.03, .028, .035, .6);', { more: { transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp } });
  tk.flat = tk.parts.map(p => { const m = new THREE.Mesh(p.geometry, dark); m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 1; scene.add(m); return [m, p]; });
  iwShadeBuild(scene, 160); tkTrailBuild(); alaPuffBuild(); alaClodBuild(); tk.ready = true;
}
const tkPress = new THREE.Matrix4();
function tkShadow() {
  const n = tkA.set(0, 1, 0).applyQuaternion(tk.g.quaternion), s = tkB.copy(IW_SUN); s.y = Math.max(s.y, 0.42); s.normalize(); const d = -(n.x * tk.x + n.y * (tk.y + 0.07) + n.z * tk.z), k = n.dot(s);
  tkPress.set(k - s.x * n.x, -s.x * n.y, -s.x * n.z, -s.x * d, -s.y * n.x, k - s.y * n.y, -s.y * n.z, -s.y * d, -s.z * n.x, -s.z * n.y, k - s.z * n.z, -s.z * d, 0, 0, 0, k);
  for (const [m, p] of tk.flat) { m.matrix.multiplyMatrices(tkPress, p.matrixWorld); m.matrixWorld.copy(m.matrix); m.visible = !tk.sight || tk.zoom < 0.9; } iwShadeAdd(tk.x, tk.z, 4.3, 7.4, tk.yaw, 0);
}
function tkGround() { // how the ground lies under the tracks: [height, nose down, left side up]
  const h = (u, v) => iwH(...tkSpot(u, v)), a = h(1.25, 2), b = h(-1.25, 2), c = h(1.25, -2), d = h(-1.25, -2), m = Math.max(h(1.25, 0), h(-1.25, 0)), y = (a + b + c + d) / 4; return [y + Math.max(0, m - y) * 0.75, Math.atan2((c + d - a - b) / 2, 4), Math.atan2((a + c - b - d) / 2, 2.5)];
}
function tkPlace(x, z, yaw) { Object.assign(tk, { x, z, yaw, speed: 0, turn: 0, vy: 0, vp: 0, vr: 0, tur: 0, gun: 0, load: 0, kick: 0, sight: false, zoom: 0 }); [tk.y, tk.pitch, tk.roll] = tkGround(); tk.view.yaw = yaw + Math.PI; tk.view.pitch = -0.03; tkTrail.last = null; }
function tkSwitch() { tk.sight = !tk.sight; if (tk.sight) { const d = tkGunWay(tkA); tk.view.yaw = Math.atan2(-d.x, -d.z); tk.view.pitch = Math.asin(d.y); } sndClank(0.5); }
const tkGunWay = out => { tk.barrel.updateWorldMatrix(true, false); return out.set(0, 0, 1).transformDirection(tk.barrel.matrixWorld); }, tkMuzzle = out => { tk.barrel.updateWorldMatrix(true, false); return tk.barrel.localToWorld(out.set(0, 0, 1.95)); };

function tkDrive(dt, go) {
  const [gy, gp, gr] = tkGround(), up = -gp / RAD, before = tk.speed, soft = alaSoft(tk.x, tk.z) * iwStep(4, 9, alaTrack(tk.x, tk.z)); // up = degrees uphill
  let want = go.drive >= 0 ? go.drive * TK.speed : go.drive * TK.reverse; want *= iwMix(1, TK.softSand, soft); const climb = up * Math.sign(want || tk.speed || 1);
  if (want && climb > 0) want *= clamp(1 - Math.pow(climb / TK.steepest, 1.6), 0, 1); else if (want) want *= 1 + Math.min(0.15, -climb * 0.008);
  want *= 1 - 0.22 * Math.abs(go.steer);
  const stop = !go.drive || Math.sign(want) !== Math.sign(tk.speed), rate = stop && Math.abs(tk.speed) > 0.15 ? (go.drive ? TK.brake : TK.brake * 0.45) : TK.pickUp * (1 - 0.45 * Math.abs(tk.speed) / TK.speed); tk.speed += clamp(want - tk.speed, -rate * dt, rate * dt);
  if (Math.abs(up) > TK.steepest) tk.speed -= Math.sign(up) * 5 * dt;                                    // too steep: it slides back
  tk.turn += (-go.steer * TK.turnRate * (1 - 0.3 * Math.abs(tk.speed) / TK.speed) * (1 - 0.25 * soft) - tk.turn) * Math.min(1, dt * 3.6); const spin = tk.turn * dt; tk.yaw += spin; if (!tk.sight && TK.viewTurns) tk.view.yaw += spin;
  let nx = tk.x + Math.sin(tk.yaw) * tk.speed * dt, nz = tk.z + Math.cos(tk.yaw) * tk.speed * dt;
  for (const [x, z, r] of iwSolids) { const dx = nx - x, dz = nz - z, R = r + 1.9, q = dx * dx + dz * dz; if (q > R * R || q < 0.001) continue; const d = Math.sqrt(q); if (Math.abs(tk.speed) > 1.2) { tk.shake = Math.max(tk.shake, 0.35); tk.vp += tk.speed * 0.05; sndClank(1); } nx = x + dx / d * R; nz = z + dz / d * R; tk.speed *= Math.exp(-dt * 9); }
  tk.far = Math.abs(nx) > ALA.x1 - 250 || nz < ALA.z0 + 250 || nz > ALA.z1 - 150; tk.x = clamp(nx, ALA.x0 + 220, ALA.x1 - 220); tk.z = clamp(nz, ALA.z0 + 220, ALA.z1 - 120);
  // weight: the hull rocks on its springs, squats when it sets off and dips when it stops
  const push = (tk.speed - before) / Math.max(dt, 0.001), n = dt > 0.022 ? 3 : 1, h = dt / n, bump = Math.min(1, Math.abs(tk.speed) / TK.speed);
  for (let i = 0; i < n; i++) { tk.vp += ((gp - clamp(push, -8, 8) * 0.011 - tk.pitch) * 70 - tk.vp * 8.5) * h; tk.pitch += tk.vp * h; tk.vr += ((gr + tk.turn * tk.speed * 0.006 - tk.roll) * 70 - tk.vr * 8.5) * h; tk.roll += tk.vr * h; tk.vy += ((gy - tk.y) * 160 - tk.vy * 20) * h; tk.y += tk.vy * h; }
  tk.y = Math.max(tk.y, gy - 0.12); tk.vp += (Math.random() - 0.5) * bump * dt * 5; tk.vr += (Math.random() - 0.5) * bump * dt * 5;
  tk.g.position.set(tk.x, tk.y, tk.z); tk.g.rotation.set(tk.pitch, tk.yaw, tk.roll); tk.rev += (Math.max(Math.abs(go.drive), Math.abs(go.steer) * 0.7, Math.abs(tk.speed) / TK.speed * 0.8) - tk.rev) * Math.min(1, dt * 2.5);
}
function tkAim(dt, go) {
  const w = tk.view, slow = tk.sight ? TK.sightZoom / 55 : 1; w.yaw -= go.lookX * slow; w.pitch = clamp(w.pitch - go.lookY * slow, -0.9, tk.sight ? 0.5 : 1.1);
  tkQ.setFromEuler(tkE.set(tk.pitch, tk.yaw, tk.roll)).invert(); const cp = Math.cos(w.pitch), d = tkA.set(-Math.sin(w.yaw) * cp, Math.sin(w.pitch), -Math.cos(w.yaw) * cp).applyQuaternion(tkQ), a = tkTurn(Math.atan2(d.x, d.z) - tk.tur), b = clamp(Math.asin(clamp(d.y, -1, 1)), -TK.gunDown * RAD, TK.gunUp * RAD) - tk.gun;
  const s = clamp(a * 7, -TK.turretRate, TK.turretRate) * dt; tk.tur = tkTurn(tk.tur + s); tk.gun += clamp(b * 8, -TK.gunRate, TK.gunRate) * dt; tk.whine = Math.min(1, Math.abs(s) / Math.max(dt, 0.001) / TK.turretRate);
  tk.kick *= Math.exp(-dt * 5.5); tk.turret.rotation.y = tk.tur; tk.barrel.rotation.x = -tk.gun; tk.barrel.position.z = 1.2 - tk.kick * 0.42;
  if (tk.sight) { const g = tkGunWay(tkB), dy = tkTurn(w.yaw - Math.atan2(-g.x, -g.z)), dp = w.pitch - Math.asin(g.y); w.yaw -= dy - clamp(dy, -0.12, 0.12); w.pitch -= dp - clamp(dp, -0.08, 0.08); } // (your aim never runs far ahead of the gun)
}
function tkCamera(dt) {
  tk.zoom = clamp(tk.zoom + (tk.sight ? dt : -dt) * 4.5, 0, 1); tk.shake *= Math.exp(-dt * 4.5); const k = tk.shake, t = performance.now() / 1000, jig = Math.min(1, Math.abs(tk.speed) / TK.speed) * 0.35 + 0.05;
  if (tk.zoom > 0.5) { // at the sight: you see exactly where the gun points
    const g = tkGunWay(tkA), m = tk.barrel.localToWorld(tkB.set(-0.2, 0.1, 1.98 + tk.kick * 0.42)); camera.position.copy(m); camera.rotation.set(Math.asin(g.y) + k * 0.02 * Math.sin(t * 47), Math.atan2(-g.x, -g.z) + k * 0.012 * Math.sin(t * 39), tk.roll * -0.5);
    if (camera.fov !== TK.sightZoom) { camera.fov = TK.sightZoom; camera.updateProjectionMatrix(); }
  } else { // standing in the hatch, elbows on the rim: your head takes up most of the rocking
    tk.turret.updateWorldMatrix(true, false); const p = tk.turret.localToWorld(tkB.set(-0.42, 3.44 - tk.zoom * 1.1, -0.2)); camera.position.copy(p); const c = Math.cos(tk.view.yaw - tk.yaw - Math.PI), s = Math.sin(tk.view.yaw - tk.yaw - Math.PI), tp = tk.pitch * c - tk.roll * s, tr = tk.roll * c + tk.pitch * s;
    camera.rotation.set(tk.view.pitch - tp * 0.3 + Math.sin(t * 23) * 0.0022 * jig + k * 0.035 * Math.sin(t * 41), tk.view.yaw + k * 0.02 * Math.sin(t * 33), -tr * 0.45 + Math.sin(t * 19) * 0.0018 * jig + k * 0.02 * Math.sin(t * 29)); const f = innerWidth < innerHeight ? 84 : 72; if (camera.fov !== f) { camera.fov = f; camera.updateProjectionMatrix(); }
  }
}

/* ---------- Firing ---------- */
const tkShells = [], tkTracers = []; // tk.kind = the shell in the gun: 'he' (for guns and men), 'ap' (for tanks), or nothing (does both)
function tkReach(p, d, max = 1900) { // how far until this line meets the ground or a target
  let last = 0; for (let s = 2; s < max; s += clamp(s * 0.02, 1.2, 12)) { const y = p.y + d.y * s, x = p.x + d.x * s, z = p.z + d.z * s; if (y < iwH0(x, z) || rangeHit(x, y, z, 0.2) || folkSeen(p, d, last, s)) { if (folk.at > 0) return folk.at; let a = last, b = s; for (let i = 0; i < 6; i++) { const m = (a + b) / 2, X = p.x + d.x * m, Y = p.y + d.y * m, Z = p.z + d.z * m; if (Y < iwH0(X, Z) || rangeHit(X, Y, Z, 0.2)) b = m; else a = m; } return b; } last = s; if (y > 90) break; } return max;
}
function tkLine(v) { // which way to send a shot so it lands where the gun points: a little high, for the drop on the way
  const g = tkGunWay(V()), eye = tk.barrel.localToWorld(V(-0.2, 0.1, 1.98)), m = tkMuzzle(V()), far = tkReach(eye, g), p = eye.addScaledVector(g, far); if (!TK.rangeHelp && TK.rangeHelp !== undefined) return [m, g]; const t = far / v; p.y += 4.905 * t * t; return [m, p.sub(m).normalize()];
}
function tkFire() {
  if (tk.load > 0) return false; const [m, d] = tkLine(TK.shellSpeed); tk.load = TK.reload; tk.shots++; tk.kick = 1; tk.shake = tk.sight ? 0.8 : 1; const c = Math.cos(tk.tur), s = Math.sin(tk.tur); tk.vp -= 0.62 * c; tk.vr += 0.45 * s; tk.speed -= 0.25 * c;
  tkShells.push({ p: m.clone(), v: d.clone().multiplyScalar(TK.shellSpeed), t: 0, kind: tk.kind }); sndGun(); iwU.flashL.value.set(m.x, m.y, m.z, 0.9);
  for (let i = 0; i < 6; i++) alaPuff(tkA.copy(m).addScaledVector(d, i * 0.38), { life: rand(0.06, 0.1), s0: [0.6, 1.1, 1.2, 1, 0.7, 0.4][i], s1: [0.9, 1.7, 1.9, 1.6, 1.1, 0.7][i], c: [2.6, 1.5 + i * 0.07, 0.6], a: 0.8, v: [d.x * 9, d.y * 9, d.z * 9], add: 1 }); const N = Math.round(9 * DETAIL);
  for (let i = 0; i < N; i++) { const a = rand(1, 9), q = rand(-1.6, 1.6); alaPuff(tkA.copy(m).addScaledVector(d, i * 0.35), { life: rand(0.9, 2.2), s0: 0.5, s1: rand(2, 3.6), c: [0.62, 0.58, 0.52], a: 0.42, v: [d.x * a + d.z * q, d.y * a + rand(0, 1), d.z * a - d.x * q], drag: 2.4 }); }
  const gy = iwH(m.x, m.z); if (m.y - gy < 4) for (let i = 0; i < N * 1.6; i++) { const a = rand(0, 6.28), q = rand(0.5, 3.4); alaPuff(tkA.set(m.x + Math.sin(a) * q, gy + 0.2, m.z + Math.cos(a) * q), { life: rand(1.2, 3), s0: 0.9, s1: rand(2.6, 4.6), c: ALA_DUST, a: 0.34, v: [Math.sin(a) * 4 + d.x * 2, rand(0.3, 1.3), Math.cos(a) * 4 + d.z * 2], drag: 2 }); } // the blast lifts the sand
  return true;
}
function tkMg(dt) {
  if ((tk.mgT -= dt) > 0) return; tk.mgT = 1 / TK.mgRate; const [m, d] = tkLine(760), p = tk.barrel.localToWorld(V(-0.34, 0.03, 0.55)); d.x += rand(-0.0035, 0.0035); d.y += rand(-0.003, 0.003); d.z += rand(-0.0035, 0.0035); tkTracers.push({ p, v: d.normalize().multiplyScalar(760), t: 0, show: (tk.mgN = (tk.mgN || 0) + 1) % 3 === 0 }); sndMg(); alaPuff(p, { life: 0.05, s0: 0.3, s1: 0.6, c: [5, 3.2, 1.4], a: 1, add: 1 }); iwU.flashL.value.set(p.x, p.y, p.z, Math.max(iwU.flashL.value.w, 0.25));
}
function tkFly(list, dt, land) {
  for (let i = list.length - 1; i >= 0; i--) { const s = list[i]; let done = false; const far = s.v.length() * dt, n = Math.max(1, Math.ceil(far / 5)), h = dt / n; for (let k = 0; k < n && !done; k++) { s.v.y -= 9.81 * h; fhA.copy(s.p); s.p.addScaledVector(s.v, h); s.t += h; const y = iwH0(s.p.x, s.p.z), F = folkHit(fhA, s.p), hit = F ? F.what : rangeHit(s.p.x, s.p.y, s.p.z, list === tkShells ? 0.55 : 0.15); if (F) s.p.lerpVectors(fhA, s.p, F.t); if (hit || s.p.y < y) { if (!hit) s.p.y = y; land(s, hit); done = true; } else if (s.t > 6) done = true; } if (done) list.splice(i, 1); }
}
function alaBlast(p, size = 1) { // a high-explosive shell going off in the sand
  const far = p.distanceTo(camera.position), N = Math.round(20 * DETAIL); iwU.flashL.value.set(p.x, p.y + 2, p.z, 1.5 * size); tk.shake = Math.max(tk.shake, clamp(1.1 - far / 60, 0, 1)); sndBoom(p, far);
  alaPuff(tkA.set(p.x, p.y + 1, p.z), { life: 0.13, s0: 3 * size, s1: 7 * size, c: [3.6, 1.9, 0.7], a: 1, add: 1 });
  for (let i = 0; i < N; i++) { const a = rand(0, 6.28), q = rand(0, 1), up = (1 - q) * rand(5, 15) * size; alaPuff(tkA.set(p.x, p.y + 0.6, p.z), { life: rand(1.6, 4.2), s0: rand(1, 2) * size, s1: rand(4, 8) * size, c: i % 3 ? ALA_DUST : [0.3, 0.26, 0.22], a: 0.62, v: [Math.sin(a) * q * 8, up, Math.cos(a) * q * 8], drag: 1.7, grav: 1.4 }); }
  for (let i = 0; i < 12 * DETAIL; i++) { const a = rand(0, 6.28), s = rand(3, 11); alaClod(p, Math.sin(a) * s, rand(5, 15), Math.cos(a) * s, rand(0.05, 0.2)); }
}

/* ---------- Dust and smoke: one lot of soft puffs drawn in one go ---------- */
const ALA_DUST = [0.86, 0.7, 0.5], alaP = { n: 0, i: 0, list: [], m: null };
function alaPuffBuild() {
  const n = alaP.n = Math.round(300 * clamp(DETAIL, 0.5, 1.2)), q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); alaP.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); alaP.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); alaP.c = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); for (const k of ['a', 'b', 'c']) alaP[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute('pa', alaP.a); g.setAttribute('pb', alaP.b); g.setAttribute('pc', alaP.c); g.instanceCount = 0;
  const mat = iwShader(`vC = pb; vA = pc.x; vS = pc.y; float s = sin(pc.y), c = cos(pc.y); vec2 r = vec2(position.x * c - position.y * s, position.x * s + position.y * c); vU = position.xy; vec4 e = viewMatrix * vec4(pa.xyz, 1.); vF = smoothstep(.6, 1., -e.z / max(pa.w, 1.5)); vD = r.y; e.xy += r * pa.w; vW = pa.xyz; gl_Position = projectionMatrix * e;`, `
    float d = length(vU) * 2., n = texture2D(grain, vU * .23 + vec2(vS * .37, vS * .61)).r, a = smoothstep(1., .25, d + (n - .5) * 1.1) * smoothstep(1., .72, d) * vC.a * vF; if (a < .004) discard;
    vec3 c = vA > .5 ? vC.rgb : vC.rgb * (skyC * .8 + sunC * (.42 + .3 * vD + .22 * (n - .5))); if (vA < .5) c = hazed(c, distance(vW, cameraPosition), 0.); gl_FragColor = vec4(c * a, a * (1. - vA));`, { attr: 'attribute vec4 pa, pb; attribute vec2 pc;', vary: 'varying vec4 vC; varying vec2 vU; varying float vA, vF, vS, vD;', more: { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } });
  alaP.m = new THREE.Mesh(g, mat); alaP.m.frustumCulled = false; alaP.m.renderOrder = 5; scene.add(alaP.m); for (let i = 0; i < n; i++) alaP.list.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
}
function alaPuff(p, o) { // o: life, s0 and s1 (size at the start and end), c colour, a how thick, v speed, drag, grav, add = it glows
  const L = alaP.list; if (!L.length) return; const q = L[alaP.i++ % L.length], v = o.v || [0, 0, 0]; q.on = true; q.x = p.x; q.y = p.y; q.z = p.z; q.vx = v[0]; q.vy = v[1]; q.vz = v[2]; q.t = 0; q.life = o.life; q.s0 = o.s0; q.s1 = o.s1; q.c = o.c; q.a = o.a; q.drag = o.drag || 0; q.grav = o.grav || 0; q.add = o.add || 0; q.r = Math.random() * 6.28;
}
function alaPuffs(dt) { // the wind blows gently from the north-west
  const A = alaP.a.array, B = alaP.b.array, C = alaP.c.array; let n = 0; for (const q of alaP.list) { if (!q.on) continue; if ((q.t += dt) >= q.life) { q.on = false; continue; } const k = q.t / q.life, f = Math.exp(-q.drag * dt); q.vx = q.vx * f; q.vz = q.vz * f; q.vy = q.vy * f - q.grav * dt; q.x += (q.vx + (q.add ? 0 : 0.9)) * dt; q.y += q.vy * dt; q.z += (q.vz + (q.add ? 0 : 0.5)) * dt;
    const s = q.s0 + (q.s1 - q.s0) * (1 - (1 - k) * (1 - k)); A[n * 4] = q.x; A[n * 4 + 1] = q.y; A[n * 4 + 2] = q.z; A[n * 4 + 3] = s; B[n * 4] = q.c[0]; B[n * 4 + 1] = q.c[1]; B[n * 4 + 2] = q.c[2]; B[n * 4 + 3] = q.a * (q.add ? 1 - k : Math.min(1, k * 9) * Math.pow(1 - k, 1.3)); C[n * 2] = q.add; C[n * 2 + 1] = q.r + k * 0.4; n++; }
  alaP.m.geometry.instanceCount = n; for (const k of ['a', 'b', 'c']) { alaP[k].updateRange.count = n * alaP[k].itemSize; alaP[k].needsUpdate = true; }
}
const alaClods = { m: null, list: [], i: 0 };
function alaClodBuild() { alaClods.m = new THREE.InstancedMesh(paint(iwRock(4, 0.8), '#7a6446'), iwMats.lit, 60); alaClods.m.frustumCulled = false; alaClods.m.count = 0; scene.add(alaClods.m); for (let i = 0; i < 60; i++) alaClods.list.push({ on: false }); }
function alaClod(p, vx, vy, vz, s) { Object.assign(alaClods.list[alaClods.i++ % 60], { on: true, x: p.x, y: p.y + 0.3, z: p.z, vx, vy, vz, s, t: 0, r: rand(0, 6) }); }
const alaCM = new THREE.Matrix4(), alaCP = V(), alaCS = V();
function alaClodsMove(dt) { let n = 0; for (const c of alaClods.list) { if (!c.on) continue; c.t += dt; c.vy -= 9.81 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; if (c.y < iwH0(c.x, c.z) - 0.2 || c.t > 5) { c.on = false; continue; } alaClods.m.setMatrixAt(n++, alaCM.compose(alaCP.set(c.x, c.y, c.z), tkQ.setFromEuler(tkE.set(c.r + c.t * 7, c.r, c.t * 5)), alaCS.setScalar(c.s))); } alaClods.m.count = n; alaClods.m.instanceMatrix.needsUpdate = true; }

/* ---------- Tracks pressed into the sand behind you ---------- */
const tkTrail = { m: null, i: 0, n: 0, max: 620, last: null };
function tkTrailBuild() {
  const T = tkTrail, g = new THREE.BufferGeometry(), I = []; T.p = new THREE.BufferAttribute(new Float32Array(T.max * 12), 3); T.u = new THREE.BufferAttribute(new Float32Array(T.max * 12), 3); for (let i = 0; i < T.max; i++) I.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); g.setAttribute('position', T.p); g.setAttribute('tu', T.u); g.setIndex(I); g.setDrawRange(0, 0);
  T.m = new THREE.Mesh(g, iwShader('vU = tu; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); vec4 nr = projectionMatrix * vec4((viewMatrix * vec4(position, 1.)).xyz * .99, 1.); gl_Position.z = nr.z / nr.w * gl_Position.w;', 'float d = distance(vW, cameraPosition), e = 1. - smoothstep(.55, 1., abs(vU.x)), near = 1. - smoothstep(14., 45., d), bar = smoothstep(.1, .45, sin(vU.y * 41.)) * smoothstep(1., .8, abs(vU.x)); gl_FragColor = vec4(mix(vec3(.17, .125, .08), vec3(.46, .37, .25), bar * near * .32) * (skyC * .7 + sunC * .7), e * (.34 + .16 * near) * vU.z * (1. - smoothstep(120., 260., d)));', { attr: 'attribute vec3 tu;', vary: 'varying vec3 vU;', more: { transparent: true, depthWrite: false } })); T.m.frustumCulled = false; scene.add(T.m);
}
function tkTrailAdd() {
  const T = tkTrail, now = [1.27, -1.27].map(u => tkSpot(u, -1.4)), w = 0.24, cx = Math.cos(tk.yaw) * w, cz = -Math.sin(tk.yaw) * w; if (!T.last) { T.last = { at: now, cx, cz, d: 0 }; return; } const L = T.last, step = Math.hypot(now[0][0] - L.at[0][0], now[0][1] - L.at[0][1]) + Math.hypot(now[1][0] - L.at[1][0], now[1][1] - L.at[1][1]); if (step < 1.1) return; const lift = 0.035;
  for (const k of [0, 1]) { const i = T.i++ % T.max, [ax, az] = L.at[k], [bx, bz] = now[k], len = Math.hypot(bx - ax, bz - az); [[ax - L.cx, az - L.cz, -1, L.d], [ax + L.cx, az + L.cz, 1, L.d], [bx - cx, bz - cz, -1, L.d + len], [bx + cx, bz + cz, 1, L.d + len]].forEach(([x, z, s, d], j) => { T.p.setXYZ(i * 4 + j, x, iwH(x, z) + lift, z); T.u.setXYZ(i * 4 + j, s, d, 1); }); }
  T.n = Math.min(T.max, T.n + 2); T.m.geometry.setDrawRange(0, T.n * 6); T.p.needsUpdate = T.u.needsUpdate = true; T.last = { at: now, cx, cz, d: (L.d + step / 2) % 1000 };
}
function tkDust(dt) { // the tracks throw it up behind; more when you go fast or over soft sand
  const v = Math.abs(tk.speed) + Math.abs(tk.turn) * 2.5; if (v < 0.8) return; tk.trod += dt * (3 + v * 2.1) * CONFIG.dust * DETAIL; while (tk.trod > 1) { tk.trod--; const s = Math.random() < 0.5 ? 1.25 : -1.25, back = tk.speed >= 0 ? -2.7 : 2.7, [x, z] = tkSpot(s + rand(-0.3, 0.3), back + rand(-0.4, 0.4)), k = clamp(v / TK.speed, 0.15, 1); alaPuff(tkA.set(x, iwH(x, z) + 0.35, z), { life: rand(2, 4.4) * (0.6 + 0.4 * k), s0: 0.8, s1: rand(3, 6.2) * (0.5 + 0.5 * k), c: ALA_DUST, a: 0.5 * (0.35 + 0.65 * k), v: [-Math.sin(tk.yaw) * tk.speed * 0.12 + rand(-0.5, 0.5), rand(0.5, 1.7) * k + 0.2, -Math.cos(tk.yaw) * tk.speed * 0.12 + rand(-0.5, 0.5)], drag: 0.8 }); }
}

/* ---------- Every frame ---------- */
const tkBeam = { m: null };
function tkTracerDraw() { // bright streaks for the machine gun and the shell's glowing base
  if (!tkBeam.m) { tkBeam.m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 5).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffcf7a' }), 40); tkBeam.m.frustumCulled = false; scene.add(tkBeam.m); }
  let n = 0; for (const [list, w, l] of [[tkShells, 4, 7], [tkTracers, 1.3, 9]]) for (const s of list) { if (n > 39 || s.show === false || s.t < 0.012) continue; const d = s.p.distanceTo(camera.position), z = tk.zoom > 0.5 ? 0.3 : 1; tkQ.setFromUnitVectors(tkC.set(0, 0, 1), tkB.copy(s.v).normalize()); tkBeam.m.setMatrixAt(n++, alaCM.compose(s.p, tkQ, alaCS.set(w * (1 + d * 0.012 * z), w * (1 + d * 0.012 * z), Math.min(l, s.t * 400)))); } tkBeam.m.count = n; tkBeam.m.instanceMatrix.needsUpdate = true;
}
function tkUpdate(dt, go) {
  if (!tk.ready) return; tkDrive(dt, go); tkAim(dt, go); const was = tk.load; tk.load = Math.max(0, tk.load - dt); if (was > TK.reload * 0.35 && tk.load <= TK.reload * 0.35) sndClank(0.8); if (was > 0 && !tk.load) sndClank(1.2);
  if (go.fire) tkFire(); if (go.mg) tkMg(dt); tkFly(tkShells, dt, (s, hit) => { const ap = s.kind === 'ap', tank = hit && hit.tur && !hit.D.soft; alaBlast(s.p, ap ? 0.4 : 1); rangeBlast(s.p, TK.blast, hit && hit.up !== undefined ? hit : null); if (s.kind === 'he' && tank && hit.alive && !hit.mate) { folkBlast(s.p, TK.blast, null, s.v); crewSay('Reid', 'High explosive won\'t go through him! Load armour piercing!', 3.5); } else folkBlast(s.p, ap ? 1.6 : TK.blast, hit, s.v); }); tkFly(tkTracers, dt, (s, hit) => { alaPuff(s.p, { life: 0.5, s0: 0.2, s1: 1.1, c: ALA_DUST, a: 0.5, v: [0, 1.6, 0], drag: 2 }); if (hit) (hit.up !== undefined ? rangeShot : folkShot)(hit, s.p); });
  tkDust(dt); tkTrailAdd(); tkCamera(dt); tkTracerDraw(); tk.g.updateMatrixWorld(true); tkShadow(); alaPuffs(dt); alaClodsMove(dt); sndEngine();
}

/* ---------- Sound: recordings for the gun, made-up sound for the engine and tracks ---------- */
const snd = { ac: null, out: null, rec: {}, on: true };
function sndStart() { // browsers only allow sound after a tap or a key
  if (snd.ac) { if (snd.ac.state !== 'running') snd.ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const ac = snd.ac = new A(), lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; snd.out = ac.createGain(); snd.out.gain.value = CONFIG.sound; snd.out.connect(lim); lim.connect(ac.destination);
  for (const f of ['tank_shot1', 'tank_shot2', 'tank_boom', 'gun_rifle', 'gun_bolt']) fetch(f + '.wav').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b, d => { snd.rec[f] = d; }, () => {})).catch(() => {});
  const n = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = n.getChannelData(0); let p = 0; for (let i = 0; i < d.length; i++) { p = p * 0.86 + (Math.random() * 2 - 1) * 0.5; d[i] = p; } snd.noise = n;
  const gain = v => { const g = ac.createGain(); g.gain.value = v; return g; }, filt = (t, f, q = 0.7) => { const x = ac.createBiquadFilter(); x.type = t; x.frequency.value = f; x.Q.value = q; return x; }, loop = () => { const s = ac.createBufferSource(); s.buffer = n; s.loop = true; s.start(); return s; };
  const E = snd.eng = { all: gain(0), tone: filt('lowpass', 240, 1.2), a: ac.createOscillator(), b: ac.createOscillator(), beat: ac.createOscillator(), beatV: gain(0.35), chug: gain(0.65), rough: loop(), roughF: filt('bandpass', 170, 0.6), roughV: gain(0.9), trk: loop(), trkF: filt('bandpass', 1500, 1.1), trkV: gain(0), trkB: ac.createOscillator(), trkD: gain(0), whine: ac.createOscillator(), whineV: gain(0) };
  E.a.type = E.b.type = 'sawtooth'; E.beat.type = 'sine'; E.trkB.type = 'square'; E.whine.type = 'triangle'; const mix = gain(0.5); E.a.connect(mix); E.b.connect(mix); mix.connect(E.tone); E.rough.connect(E.roughF); E.roughF.connect(E.roughV); E.roughV.connect(E.chug); E.tone.connect(E.chug); E.beat.connect(E.beatV); E.beatV.connect(E.chug.gain); E.chug.connect(E.all); E.all.connect(snd.out); E.trk.connect(E.trkF); E.trkF.connect(E.trkV); E.trkB.connect(E.trkD); E.trkD.connect(E.trkV.gain); E.trkV.connect(snd.out); E.whine.connect(E.whineV); E.whineV.connect(snd.out); for (const k of ['a', 'b', 'beat', 'trkB', 'whine']) E[k].start();
}
function sndEngine() {
  const E = snd.eng; if (!E) return; const t = snd.ac.currentTime, s = (p, v) => p.setTargetAtTime(v, t, 0.09), r = tk.rev, f = 27 + r * 34, inside = tk.sight ? 0.75 : 1, v = Math.min(1, Math.abs(tk.speed) / TK.speed + Math.abs(tk.turn) * 0.5);
  s(E.a.frequency, f); s(E.b.frequency, f * 1.503); s(E.beat.frequency, f / 2.5); s(E.tone.frequency, (190 + r * 420) * inside); s(E.roughF.frequency, 130 + r * 190); s(E.all.gain, (0.16 + r * 0.16) * (snd.on ? 1 : 0)); s(E.trkV.gain, v * 0.05 * inside * (snd.on ? 1 : 0)); s(E.trkD.gain, v * 0.035 * (snd.on ? 1 : 0)); s(E.trkB.frequency, 2 + v * 15); s(E.trkF.frequency, 1000 + v * 900); s(E.whine.frequency, 240 + (tk.whine || 0) * 190); s(E.whineV.gain, (tk.whine || 0) * 0.018 * (snd.on ? 1 : 0));
}
function sndPlay(name, vol, rate = 1, low = 0) { const b = snd.rec[name]; if (!b || !snd.on) return; const s = snd.ac.createBufferSource(), g = snd.ac.createGain(); s.buffer = b; s.playbackRate.value = rate * rand(0.96, 1.04); g.gain.value = vol * rand(0.85, 1.1); let e = s; if (low) { const f = snd.ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; s.connect(f); e = f; } e.connect(g); g.connect(snd.out); s.start(); }
const sndGun = () => { sndPlay(Math.random() < 0.5 ? 'tank_shot1' : 'tank_shot2', 1, tk.sight ? 0.9 : 1); }, sndMg = () => sndPlay('gun_rifle', 0.42, 1.25), sndClank = v => sndPlay('gun_bolt', 0.5 * v, 0.55), sndBoom = (p, far) => setTimeout(() => sndPlay('tank_boom', clamp(1.1 - far / 900, 0.12, 0.9), 0.95, 400 + 7000 / (1 + far / 60)), Math.min(2500, far / 0.34)); // (sound takes about three seconds to come a kilometre)
