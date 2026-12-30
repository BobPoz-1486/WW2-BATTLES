/* =====================================================================
   THE PEOPLE AND THE LANDING CRAFT OF POINTE DU HOC (no fighting yet: this is for looking at them, and for company on the climb).
   phMan(german, x, z, o) puts a man somewhere; o.rope = he climbs that rope; o.on + o.at = he rides a craft; o.walk = he walks round these places.
   phCraft(G) makes a landing craft; phCraftMove(L, x, z, yaw, dt) puts it on the water (or on the beach). Its bow is +z. Settings: CONFIG.men.
   ===================================================================== */
const mapMode = 'pdh', soldiers = [], player = { pos: V() }, tpos = t => t.pos, shUp = V(0, 1, 0), groundY = iwH, gridAt = () => 0, SG = { us: {}, de: {} };
//MEN_MOVES
const ME = CONFIG.men, ph = { ready: false, gun: null, craft: [], group: null };
function phMan(de, x, z, o = {}) { // o: yaw, body, gun, crouch, rope, on, at, walk, speed, aim (a place he points his gun at), edge (he stands over the cliff)
  const side = de ? 'ger' : 'us', two = k => [IG[k], IG[k + '_m'] || IG[k]], gun = ph.gun[o.gun] || ph.gun.none, S = { body: two((de ? 'ger' : 'ranger') + (o.b || 0)), arm: two(side + '_arm'), fore: two(side + '_fore'), thigh: two(side + '_thigh'), shin: two(side + '_shin'), gun: [gun, null] };
  const g = new THREE.Group(); g.rotation.order = 'YXZ'; const part = geo => { const h = new THREE.Group(); h.add(new THREE.Mesh(geo, iwMats.soft)); g.add(h); }; g.add(new THREE.Mesh(S.body[0], iwMats.soft)); part(S.arm[0]); part(S.arm[0]); part(S.thigh[0]); part(S.thigh[0]); g.add(new THREE.Mesh(gun, iwMats.soft)); const sh = new THREE.Group(); sh.add(new THREE.Mesh(S.shin[0], iwMats.soft)); SG[de ? 'de' : 'us'].fore = S.fore[0];
  const s = Object.assign({ g, de, shape: S, role: 'post', pos: V(x, 0, z), yaw: 0, alive: true, alerted: true, crouch: false, moving: 0, target: null, seen: false, fireT: 0, shinL: sh, wi: 0, speed: 1.35, deadT: 0, t0: iwHash(soldiers.length, 3) }, o); s.yaw0 = s.yaw;
  (ph.group || scene).add(g); mnRig(s); for (const c of g.children.slice()) if (c !== s.mm.g) g.remove(c); if (o.aim) { s.target = { pos: V(o.aim[0], 0, o.aim[1]) }; s.seen = true; } soldiers.push(s); return s;
}
const phA = V(), phA2 = V(), craftSpot = (L, x, z, out) => { if (z <= 6) return phOn(L, x, LC.floor, z, out); const y = phOn(L, x, LC.floor, 6, phA2).y; phOn(L, x, LC.floor, z, out); out.y = y + (Math.max(iwH(out.x, out.z), -0.6) - y) * clamp((z - 6) / 2.3, 0, 1); return out; }; // a place in a craft, on its ramp, or just in front of it
const manY = s => s.drop !== undefined ? s.drop : s.on ? craftSpot(s.on, s.at[0], s.at[1], phA).y : Math.max(groundY(s.pos.x, s.pos.z), -0.9);

/* ---------- Climbing: hands and boots on the rope, worked out joint by joint ---------- */
const clP = V(), clT = V(), clD = V(), clB2 = V(), clK = V(), clR = new THREE.Quaternion();
function phReach(a, b, from, to, bend, A, B) { // two bones from a place to a place; bend = which way the elbow or knee points
  clD.copy(to).sub(from); const D = Math.min(clD.length(), A + B - 0.004); clD.normalize(); clB2.copy(bend).addScaledVector(clD, -bend.dot(clD)).normalize(); const c = clamp((A * A + D * D - B * B) / (2 * A * D), -1, 1); clK.copy(clD).multiplyScalar(A * c).addScaledVector(clB2, A * Math.sqrt(1 - c * c));
  a.position.copy(from); a.quaternion.setFromUnitVectors(mDown, clT.copy(clK).normalize()); b.position.copy(from).add(clK); b.quaternion.setFromUnitVectors(mDown, clT.copy(clD).multiplyScalar(D).sub(clK).normalize());
}
const PH_ELBOW = [V(-0.7, -0.6, -0.2), V(0.7, -0.6, -0.2)], PH_KNEE = [V(-0.55, 0.2, 1), V(0.55, 0.2, 1)], phOut = V(), phSpot = V(), phFrom = V();
function phClimb(s, dt) { // the rope is s.rope; s.up = how high his hips are
  const R = CL.ropes[s.rope], M = s.mm; if (R.cut >= 1 || (CL.rope === R && CL.state !== 'foot' && CL.state !== 'top')) { s.g.visible = false; s.up = R.low + 0.9; return; }
  s.up ??= R.low + 1 + s.t0 * (R.top - R.low - 6); s.wait = (s.wait || 0) - dt; if (s.wait < 0) { s.up += ME.climbSpeed * (0.35 + 1.25 * Math.max(0, Math.sin(s.ph * 6.283 * 2))) * dt; s.ph += ME.climbSpeed * dt / 1.15; if (Math.random() < dt * 0.12) s.wait = rand(1, 3.5); } if (s.up > R.top - 1.2) s.up = R.low + 0.9; // over the top; the next man starts
  const c = phLine(R.s + clOff(R, s.up)), rope = ropeAt(R, s.up + 0.2, clA, 0), out = 0.44; s.pos.set(rope.x + c[2] * out, 0, rope.z + c[3] * out); s.g.position.set(s.pos.x, s.up, s.pos.z); s.g.rotation.set(0, Math.atan2(-c[2], -c[3]), 0); s.g.updateMatrixWorld(true);
  const sway = Math.sin(s.ph * 6.283) * 0.06, lean = 0.1, onRope = (h, side) => { ropeAt(R, s.up + h, clB, 0); s.g.worldToLocal(clB); clB.x += side; return clB; }, hips = clP.set(sway * 0.5, 0, 0); M.body.quaternion.setFromEuler(clE.set(lean, sway * 0.8, -sway)); M.body.position.copy(hips).add(phOut.set(0, -0.84, 0).applyQuaternion(M.body.quaternion));
  M.head.quaternion.setFromEuler(clE.set(-0.55 + 0.15 * Math.sin(s.ph * 3), 0.25 * Math.sin(s.ph * 2.1 + s.t0 * 9), 0)); M.head.position.copy(hips).add(phOut.set(0, 0.62, 0).applyQuaternion(M.body.quaternion)).add(phOut.set(0, -1.46, 0).applyQuaternion(M.head.quaternion));
  for (let i = 0; i < 2; i++) { const u = ((s.ph + i * 0.5) % 1 + 1) % 1, k = u < 0.3 ? iwStep(0, 0.3, u) : 1 - (u - 0.3) / 0.7, sx = i ? 1 : -1; // a hand goes up quickly, then holds while the body is pulled past it
    phFrom.set(sx * 0.2, 0.53, 0).applyQuaternion(M.body.quaternion).add(hips); phReach(M.arm[i], M.fore[i], phFrom, phSpot.copy(onRope(0.62 + k * 0.42, sx * 0.012)), PH_ELBOW[i], 0.3, 0.29);
    const v = ((s.ph + 0.25 + (1 - i) * 0.5) % 1 + 1) % 1, q = v < 0.3 ? iwStep(0, 0.3, v) : 1 - (v - 0.3) / 0.7; phFrom.set(sx * 0.1 + hips.x, -0.02, 0); onRope(-0.78 + q * 0.4, sx * 0.13); phSpot.set(clB.x, clB.y, Math.min(clB.z + 0.02, 0.62)); phReach(M.thigh[i], M.shin[i], phFrom, phSpot, PH_KNEE[i], 0.44, 0.42); M.foot[i].position.copy(M.shin[i].position).add(phOut.set(0, -0.38, 0).applyQuaternion(M.shin[i].quaternion)); M.foot[i].quaternion.setFromEuler(clE.set(-0.35, sx * -0.5 * -1, 0)); M.foot[i].position.add(phOut.set(0, 0.38, 0).applyQuaternion(M.foot[i].quaternion)); }
  M.rifle.quaternion.setFromEuler(clE.set(-1.25, 0, 0.5, 'YXZ')).premultiply(M.body.quaternion); M.rifle.position.copy(hips).add(phOut.set(-0.08, 0.32, -0.3).applyQuaternion(M.body.quaternion)); // his rifle slung across his back
}

/* ---------- The landing craft ---------- */
const LC = { floor: 0.03, sink: 0.12, list: [] };
function phCraft(G, rockets = true) {
  const g = new THREE.Group(), mesh = (geo, p = g) => { const m = new THREE.Mesh(geo, iwMats.soft); m.userData.painted = true; p.add(m); return m; }; g.rotation.order = 'YXZ'; const near = mesh(IG.lca), far = mesh(IG.lca_far), ramp = mesh(IG.lca_ramp); ramp.position.set(0, 0.06, 6.06); far.visible = false;
  if (rockets) { const I = new THREE.InstancedMesh(IG.grapnel, iwMats.soft, 6), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.75, 0, 0)); let n = 0; for (const z of [2.75, 0.3, -2.95]) for (const s of [-1, 1]) I.setMatrixAt(n++, clM.compose(V(s * 1.24, 1.44, z - 0.08), q, V(1, 1, 1))); I.frustumCulled = false; near.add(I); }
  const foam = new THREE.Mesh(LC.foamGeo || (LC.foamGeo = new THREE.PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2)), LC.foamMat || (LC.foamMat = phFoam())); foam.frustumCulled = false; foam.renderOrder = 1; G.add(foam); const L = { g, near, far, ramp, foam, rampAt: 0, rampGo: 0, x: 0, z: 0, yaw: 0, v: 0, t: iwHash(LC.list.length, 5) * 9 }; G.add(g); LC.list.push(L); return L;
}
function phCraftMove(L, x, z, yaw, dt) {
  const gone = Math.hypot(x - L.x, z - L.z), sx = Math.sin(yaw), sz = Math.cos(yaw); L.v = dt > 0 && gone < 5 ? gone / dt : 0; L.x = x; L.z = z; L.yaw = yaw; L.t += dt; const rough = ME.waves, far = Math.hypot(camera.position.x - x, camera.position.z - z);
  const wave = d => (Math.sin(L.t * 1.15 + (z + sz * d) * 0.24) * 0.17 + Math.sin(L.t * 1.9 + (x + sx * d) * 0.4) * 0.06) * rough, spot = d => Math.max(wave(d) + LC.sink, iwH(x + sx * d, z + sz * d) + 0.52), a = spot(5), b = spot(-4.6), k = gone > 5 || !dt ? 1 : 1 - Math.exp(-dt * 5); L.aground = iwH(x + sx * 5, z + sz * 5) + 0.52 > LC.sink + 0.1;
  const pitch = -Math.atan2(a - b, 9.6), roll = Math.sin(L.t * 0.85) * 0.035 * rough * (L.aground ? 0.3 : 1); L.g.position.set(x, L.g.position.y + ((a * 4.6 + b * 5) / 9.6 - L.g.position.y) * k, z); L.g.rotation.set(L.g.rotation.x + (pitch - L.g.rotation.x) * k, yaw, L.g.rotation.z + (roll - L.g.rotation.z) * k); L.g.updateMatrixWorld(true);
  L.rampAt += clamp(L.rampGo - L.rampAt, -dt * 0.8, dt * 0.8); L.ramp.rotation.x = L.rampAt * L.rampAt * (3 - 2 * L.rampAt) * 1.86 + 0.02; L.near.visible = far < 55; L.far.visible = !L.near.visible; if (far < (LC.dryD ?? 1e9)) { LC.dryD = far; iwU.dry.value.set(x, z, sx, sz); } // (keeps the sea out of the nearest one)
  const wet = clamp(L.v / 3, 0, 1); L.foam.visible = wet > 0.02; if (L.foam.visible) { L.foam.position.set(x - sx * 13, 0.04, z - sz * 13); L.foam.rotation.y = yaw; L.foam.scale.set(12, 1, 40); }
}
const phOn = (L, x, y, z, out) => L.g.localToWorld(out.set(x, y, z)); // a place in the craft, in the world
function phFoam() { // white water at the bow and behind
  return iwShader('vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z -= .0004 * gl_Position.w;', `
    float x = abs(vU.x - .5) * 12., z = (1. - vU.y) * 40. - .6; vec3 a = texture2D(grain, vW.xz / 7.3 + time * .03).rgb, b = texture2D(grain, vW.xz / 2.4 - time * .05).rgb; float n = a.r * .55 + b.r * .5, hull = z < 13.2 ? 1.5 : 0.;
    float side = (1. - smoothstep(.0, .5 + z * .05, abs(x - 1.5 - z * .1))) * smoothstep(-.2, 2., z), mid = (1. - smoothstep(.7, 2., x)) * smoothstep(12.8, 14., z); float f = (side * .95 + mid * .85) * smoothstep(.36, .72, n) * (1. - smoothstep(16., 40., z)); if (x < hull) f = 0.;
    gl_FragColor = vec4(hazed(vec3(.86, .9, .9) * (skyC * .62 + sunC * .45), distance(vW, cameraPosition), 0.), clamp(f * 1.3, 0., .92));`, { vary: 'varying vec2 vU;', more: { transparent: true, depthWrite: false } });
}

/* ---------- Who stands where ---------- */
function phGuns(G) { // the shadows, and every gun turned round and set in a man's hands
  iwShadeBuild(G, 70); ph.gun = { none: new THREE.BufferGeometry() }; { const e = ph.gun.none, z = new THREE.BufferAttribute(new Float32Array(9), 3); for (const k of ['position', 'normal', 'color']) e.setAttribute(k, z); } for (const k of ['garand', 'carbine', 'bar', 'thompson', 'kar98k', 'mp40', 'mg42']) ph.gun[k] = iwForHands(IG[k]);
}
function phMenBuild(G) {
  phGuns(G);
  const up = Math.PI, US = (x, z, o) => phMan(false, x, z, o), DE = (x, z, o) => phMan(true, x, z, o);
  [[0, 0, 'garand'], [2, 1, 'thompson'], [3, 3, 'garand'], [5, 2, 'bar']].forEach(([rope, b, gun], i) => US(CF.ropes[rope], 2, { rope, b, gun, t0: [0.55, 0.18, 0.8, 0.36][i], ph: i * 0.3 })); // men on the ropes beside yours
  // the craft on the beach, two coming in behind it, and one you can look round out at sea
  const land = phCraft(G, false); land.rampGo = land.rampAt = 1; land.home = [-24, 33.5, up + 0.06]; phCraftMove(land, ...land.home, 0); phCraftMove(land, ...land.home, 0); const sea = [[-14, 200, true], [17, 236, true], [46, 215, true]].map(([x, z]) => { const L = phCraft(G); L.x0 = x; L.z0 = z; return L; });
  const seats = [[-0.79, 3.1, 1.2, 0], [0.79, 3.2, -1.2, 1], [-0.79, 2.2, 1.4, 2], [0.79, 2.1, -1.3, 3], [-0.8, 1.2, 1.1, 1], [0.8, 1.0, -1.4, 0], [-0.9, 0.1, 1.2, 3], [0.9, -0.2, -1.3, 2]], arms = ['garand', 'thompson', 'garand', 'bar', 'garand', 'carbine', 'garand', 'garand'];
  sea.forEach((L, i) => seats.slice(0, i ? 4 : 8).forEach(([x, z, yaw, b], k) => US(0, 0, { on: L, at: [x * 0.52, z], yaw: up * 0 + (k % 3 ? yaw * 0.25 : yaw * 0.8), b: (b + i) % 4, gun: arms[(k + i) % 8], crouch: k % 3 !== 1 }))); phCraftMoveAll(0);
  US(-21, 24, { yaw: up, b: 0, gun: 'garand', walk: [[-23.6, 27.4], [-15, 16], [-6, 9], [-14, 22]], speed: 2.9 }); US(-27, 18, { b: 3, gun: 'bar', walk: [[-24, 27], [-20, 13], [-9, 8], [-20, 20]], speed: 2.6 }); US(-24, 24, { b: 1, gun: 'thompson', walk: [[-24.4, 26.5], [-30, 14], [-26, 9], [-29, 19]], speed: 2.7 });
  US(-10.5, 6.2, { yaw: up - 0.3, b: 1, gun: 'thompson' }); US(-6.2, 6.4, { yaw: up + 0.5, b: 2, gun: 'garand' }); US(15.6, 6.4, { yaw: up + 0.3, b: 0, gun: 'garand' }); US(-13, 11, { yaw: up, b: 3, gun: 'garand', crouch: true, aim: [-10, -4] }); US(19, 12.6, { yaw: up, b: 2, gun: 'bar', crouch: true, aim: [20, -4] }); US(11, 8.4, { yaw: 1.2, b: 3, gun: 'carbine' });
  // Germans at the edge above the ropes; at the lookout, the gun pits and the hidden guns; a patrol on the coast road
  ph.edge = [-9.4, 3, 10.8, 16.5].map((x, i) => { const p = phLine(cliffS(x)); return DE(p[0] - p[2] * 0.9, p[1] - p[3] * 0.9, { yaw: Math.atan2(p[2], p[3]), b: i % 3, gun: i === 1 ? 'mp40' : 'kar98k', crouch: i === 2, edge: true, aim: [p[0] + p[2] * 9, p[1] + p[3] * 9] }); });
  const by = (o, a, b, m) => { const [x, z] = phLocal(o, a, b); return DE(x, z, m); }, P2 = PH_SITE.pit[1], P1 = PH_SITE.pit[2], C = PH_SITE.casemate[1]; by(P1, -2.6, 3.7, { b: 1, gun: 'mg42', crouch: true, yaw: 0.2, aim: phLocal(P1, -3, 60) }); by(P1, -1.3, 3.3, { b: 0, gun: 'kar98k', crouch: true, yaw: 0.5 }); by(P2, 2.6, 3.4, { b: 1, gun: 'kar98k', yaw: 0.3, aim: phLocal(P2, 6, 50) });
  by(C, -1.6, 3.2, { b: 2, gun: 'mp40', yaw: 0.4 }); by(C, 1.4, 1.8, { b: 0, gun: 'kar98k', yaw: -0.6 }); by(C, 9.6, 2, { b: 1, gun: 'kar98k', walk: [phLocal(C, 9.6, 2), phLocal(C, 9.6, -9), phLocal(C, -3, -10.5), phLocal(C, 9.4, -9.4)], speed: 1.15 });
  const G0 = PH_SITE.gun, g = (i, a, b, m) => by(G0[i], a, b, m); g(0, 2.6, -1.8, { b: 2, gun: 'mp40', yaw: 0.6 }); g(0, 2.4, -3.2, { b: 0, gun: 'kar98k', yaw: 2.4 }); g(1, -2.3, -2.6, { b: 1, gun: 'kar98k', yaw: 2.2, crouch: true }); g(2, 2.3, 1.4, { b: 0, gun: 'kar98k', yaw: 0.8 }); g(3, -2.2, -1.2, { b: 1, gun: 'kar98k', yaw: -2 });
  { const way = [[96, 0], [30, 0], [-20, 0], [30, 1.2]].map(([x, o]) => [x, phRoad(x) + o]); for (let i = 0; i < 3; i++) { const o = i * 2.2, w = way.map(([x, z]) => [x + o, z + (i % 2 ? 0.9 : -0.9)]); DE(w[0][0], w[0][1], { b: (i + 1) % 3, gun: i === 1 ? 'mp40' : 'kar98k', walk: w, speed: 1.3 }); } } ph.ready = true;
}
let phClock = 0; function phCraftMoveAll(dt) { // the craft come in from the sea, then start again far out
  phClock += dt; LC.dryD = 1e9; iwU.dry.value.set(1e6, 1e6, 0, 1); for (const L of LC.list) { if (L.home) { phCraftMove(L, ...L.home, dt); continue; } const span = L.z0 - 62, z = L.z0 - (phClock * ME.craftSpeed) % span; phCraftMove(L, L.x0 + Math.sin(z / 30 + L.x0) * 2, z, Math.PI + Math.cos(z / 30 + L.x0) * -0.066, dt); }
}
const phWalk = (s, dt) => { const [x, z] = s.walk[s.wi], dx = x - s.pos.x, dz = z - s.pos.z, d = Math.hypot(dx, dz); if (d < 0.6) { s.wi = (s.wi + 1) % s.walk.length; return; } let turn = Math.atan2(dx, dz) - s.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); s.yaw += clamp(turn, -4 * dt, 4 * dt); const v = s.speed * (Math.abs(turn) > 1.2 ? 0.25 : 1) * dt; s.pos.x += Math.sin(s.yaw) * v; s.pos.z += Math.cos(s.yaw) * v; s.moving = 1; };
let phOnes = 0; function phOne(s, d) { // far off and standing still: drawn as one simple shape. true = done
  const pose = s.crouch ? 1 : 2, one = !s.moving && d > ME.one; if (one && s.onePose !== pose && phOnes > 0) { phOnes--; const G = oneShape(s); if (!s.one) { s.one = new THREE.Mesh(G, iwMats.soft); s.g.add(s.one); } s.one.geometry = G; s.onePose = pose; }
  const now = one && s.onePose === pose; if (s.one) s.one.visible = now; s.mm.g.visible = !now; if (now) { s.g.position.set(s.pos.x, manY(s), s.pos.z); s.g.rotation.set(0, s.yaw, 0); } return now;
}
function phMenUpdate(dt) {
  if (!ph.ready) return; phOnes = 1; phCraftMoveAll(dt); const E = camera.position, quiet = CL.salvo > 2.9 || (CL.did && CL.did.salvo && !CL.salvo) || CL.state === 'over' || CL.state === 'top'; // the destroyer clears the edge above you
  for (const s of soldiers) {
    if (s.on) { phOn(s.on, s.at[0], LC.floor, s.at[1], phA); s.pos.set(phA.x, 0, phA.z); s.yaw = s.on.yaw + s.yaw0; } else if (s.walk) phWalk(s, dt); const d = Math.hypot(s.pos.x - E.x, (s.rope !== undefined ? (s.up || 0) : iwH(s.pos.x, s.pos.z)) - E.y, s.pos.z - E.z);
    s.g.visible = d < (s.on ? ME.farCraft : ME.far) && !(s.de && !s.edge && E.y < PH_TOP - 5) && !(s.edge && quiet) && d > 0.7; if (!s.g.visible) continue; iwDetail(s, d < ME.near); s.skip = (s.skip || 0) + dt; if (d > 45 && s.skip < 0.1) continue; if (s.rope !== undefined) phClimb(s, s.skip); else if (!phOne(s, d)) menAnimate(s, s.skip); s.skip = 0; if (s.on) { s.mm.x = s.pos.x; s.mm.z = s.pos.z; }
  }
  for (const s of soldiers) if (!s.on && s.rope === undefined && s.g.visible) iwShadeAdd(s.pos.x, s.pos.z, s.crouch ? 0.9 : 0.75, s.crouch ? 1.5 : 2.3); iwShadeDone();
}
