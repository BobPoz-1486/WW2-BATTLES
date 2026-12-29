/* =====================================================================
   ONLY FOR THIS LOOK-ROUND PAGE: puts Marines, Japanese soldiers and landing vehicles on the island, and keeps them busy. No fighting yet.
   ===================================================================== */
const mapMode = 'iwo', soldiers = [], player = { pos: V() }, tpos = t => t.pos, shUp = V(0, 1, 0), groundY = iwH, gridAt = () => 0, SG = { us: {}, de: {} };
//MEN_MOVES
const look = { ride: null, gun: null, ready: false, wait: null };
function lookMan(jp, x, z, o = {}) { // one man; o: yaw, body, gun, crouch, on (a vehicle) + at (his place in it), walk (a list of places), aim (a place he shoots at)
  const side = jp ? 'jp' : 'us', two = k => [IG[k], IG[k + '_m'] || IG[k]], body = two(o.body || (jp ? 'jp' : 'marine') + (o.b || 0)), S = { body, arm: two(side + '_arm'), fore: two(side + '_fore'), thigh: two(side + '_thigh'), shin: two(side + '_shin'), gun: o.gun ? [look.gun[o.gun], look.gun[o.gun + '_m']] : [look.gun.none, null] };
  const g = new THREE.Group(); g.rotation.order = 'YXZ'; const holder = geo => { const h = new THREE.Group(); h.add(new THREE.Mesh(geo, iwMats.soft)); g.add(h); return h; }; g.add(new THREE.Mesh(S.body[0], iwMats.soft)); holder(S.arm[0]); holder(S.arm[0]); holder(S.thigh[0]); holder(S.thigh[0]); g.add(new THREE.Mesh(S.gun[0], iwMats.soft)); const sh = new THREE.Group(); sh.add(new THREE.Mesh(S.shin[0], iwMats.soft));
  SG[jp ? 'de' : 'us'].fore = S.fore[0]; const s = { g, de: jp, shape: S, role: o.role || 'post', pos: V(x, 0, z), yaw: o.yaw || 0, alive: true, alerted: true, crouch: !!o.crouch, moving: 0, target: null, seen: false, fireT: 0, shinL: sh, on: o.on || null, at: o.at || null, walk: o.walk || null, wi: 0, speed: o.speed || 1.35, aim: o.aim || null, deadT: 0 };
  scene.add(g); mnRig(s); for (const c of g.children.slice()) if (c !== s.mm.g) g.remove(c); if (o.aim) { s.target = { pos: V(o.aim[0], 0, o.aim[1]) }; s.seen = true; } soldiers.push(s); return s;
}
const lvA = V(); const manY = (s, M) => s.on ? iwOnLvt(s.on, s.at[0], LV.deck, s.at[1], lvA).y : Math.max(iwH(s.pos.x, s.pos.z), -0.9);
function lookBuild() {
  iwMats.soft = iwSoftMat(); iwShadeBuild(scene, 60); const F = k => IG[k] && iwForHands(IG[k]); look.gun = { none: new THREE.BufferGeometry() }; for (const k of ['garand', 'carbine', 'bar', 'thompson', 'rifle99', 'rifle99b', 'lmg99', 'rifle99b_m', 'lmg99_m']) look.gun[k] = F(k); look.gun.rifle99_m = look.gun.rifle99b_m; { const e = look.gun.none, z = new THREE.BufferAttribute(new Float32Array(9), 3); e.setAttribute('position', z); e.setAttribute('normal', z); e.setAttribute('color', z); }
  for (const k of ['garand', 'carbine', 'bar', 'thompson']) look.gun[k + '_m'] = look.gun[k];
  // the vehicle you ride in, with your squad, and others alongside
  look.ride = iwLvt(scene); look.ride.path = 0; [[-0.62, -0.2, 0.2, 0], [0.6, -0.1, -0.3, 1], [-0.55, -1.0, 0.1, 2], [0.62, -1.05, -0.1, 0], [-0.6, -1.95, 0, 3], [0.55, -2.0, 0.15, 1], [-0.3, -2.8, 0.2, 2], [0.45, -2.9, -0.2, 0]].forEach(([x, z, y, b], i) => lookMan(false, 0, 0, { on: look.ride, at: [x, z], yaw: y, b, gun: ['garand', 'garand', 'bar', 'garand', 'carbine', 'garand', 'thompson', 'garand'][i], crouch: i === 7 }));
  look.more = [[-34, 26], [32, 12], [68, 40], [-72, 46]].map(([x, d]) => { const L = iwLvt(scene); L.dx = x; L.dz = d; for (const [a, b, k] of [[-0.55, -0.4, 1], [0.55, -0.6, 0], [-0.5, -1.7, 2], [0.5, -2, 3]]) lookMan(false, 0, 0, { on: L, at: [a, b], b: k, gun: 'garand' }); return L; });
  // one on the sand with its ramp down, and the men who came out of it
  const P = look.park = iwLvt(scene); P.rampGo = P.rampAt = 1; iwLvtMove(P, 30, -4.5, Math.PI + 0.12, 0); iwLvtMove(P, 30, -4.5, Math.PI + 0.12, 0);
  const M = (x, z, o) => lookMan(false, x, z, o), up = Math.PI;
  M(22.5, -9, { yaw: up - 0.3, b: 0, gun: 'garand' }); M(20.6, -10.2, { yaw: 1.2, b: 1, gun: 'thompson' }); M(24.2, -12.6, { yaw: up, b: 2, gun: 'bar', crouch: true }); M(19.4, -13.4, { yaw: up + 0.25, b: 3, gun: 'garand', aim: [8, -90] }); M(26.8, -14.6, { yaw: up, b: 1, gun: 'garand', aim: [40, -90], crouch: true }); M(17, -9.5, { yaw: up - 0.5, b: 2, gun: 'carbine' });
  M(12, -6, { b: 0, gun: 'garand', walk: [[12, -6], [8, -17], [10, -30], [16, -17]], speed: 1.25 }); M(38, -8, { b: 1, gun: 'garand', walk: [[38, -8], [44, -18], [40, -34], [36, -20]], speed: 1.3 }); M(4, -8, { b: 3, gun: 'bar', walk: [[4, -8], [-4, -34], [2, -36], [8, -12]], speed: 3 }); M(-4, -10, { b: 2, gun: 'garand', walk: [[-4, -10], [-12, -34], [-7, -36], [0, -12]], speed: 2.8 });
  // Japanese soldiers near the gun post at the foot of the volcano
  const [bx, bz, ba] = [-165, -80, 0], loc = (a, b) => [bx + a * Math.cos(ba) + b * Math.sin(ba), bz - a * Math.sin(ba) + b * Math.cos(ba)], J = (a, b, o) => { const [x, z] = loc(a, b); return lookMan(true, x, z, o); };
  const [gx, gz] = loc(8.5, 1.5), hm = new THREE.Mesh(IG.hmg92, iwMats.soft); hm.position.set(gx, iwH(gx, gz), gz); hm.rotation.y = 0.25; scene.add(hm); look.hmg = hm;
  J(8.25, 0.45, { yaw: 0.25, b: 1, crouch: true }); J(9.5, 0.5, { yaw: 0.1, b: 0, gun: 'rifle99', crouch: true }); J(6.6, 0.2, { yaw: 0.3, b: 2, gun: 'rifle99b' }); J(11.4, 0.6, { yaw: -0.2, b: 0, gun: 'rifle99b', aim: [10, -5] }); J(12.8, -0.8, { yaw: 0.2, b: 1, gun: 'lmg99', aim: [30, -8], crouch: true });
  J(13, -6, { b: 2, gun: 'rifle99b', walk: [loc(13, -6), loc(6, -7), loc(5, -11), loc(14, -10)], speed: 1.2 }); look.ready = true;
}
const lookWalk = (s, dt) => { const [x, z] = s.walk[s.wi], dx = x - s.pos.x, dz = z - s.pos.z, d = Math.hypot(dx, dz); if (d < 0.6) { s.wi = (s.wi + 1) % s.walk.length; return; } let turn = Math.atan2(dx, dz) - s.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); s.yaw += clamp(turn, -3 * dt, 3 * dt); s.pos.x += Math.sin(s.yaw) * s.speed * dt; s.pos.z += Math.cos(s.yaw) * s.speed * dt; s.moving = 1; };
function lookUpdate(dt) {
  if (!look.ready) return; const R = look.ride, z0 = 210; R.path = (R.path + dt * (iwH(R.x, R.z) > -0.4 ? 1.7 : 3.1)) % (z0 + 12); const z = z0 - R.path, at = z => [-14 + Math.sin(z / 40) * 2, z]; // out at sea, in to the beach, and again
  { const [x] = at(z); iwLvtMove(R, x, Math.max(z, 1.5), Math.PI, dt); R.rampGo = z < 1.5 ? 1 : 0; } look.more.forEach(L => iwLvtMove(L, L.dx + Math.sin(z / 31 + L.dx) * 2, Math.max(z + L.dz, 2.5), Math.PI, dt)); iwLvtMove(look.park, look.park.x, look.park.z, look.park.yaw, dt);
  for (const s of soldiers) {
    if (s.on) { iwOnLvt(s.on, s.at[0], LV.deck, s.at[1], lvA); s.pos.set(lvA.x, 0, lvA.z); if (s.yaw0 === undefined) s.yaw0 = s.yaw; s.yaw = s.on.yaw + s.yaw0; } else if (s.walk) lookWalk(s, dt);
    const d = Math.hypot(s.pos.x - camera.position.x, s.pos.z - camera.position.z), show = d < (s.on ? 90 : 220); s.g.visible = show; if (!show) continue; iwDetail(s, d < CONFIG.men.near); s.skip = (s.skip || 0) + dt; if (d > 60 && s.skip < 0.09) continue; menAnimate(s, s.skip); s.skip = 0; if (s.on) s.mm.x = s.pos.x, s.mm.z = s.pos.z;
  }
  for (const s of soldiers) if (!s.on && s.g.visible) iwShadeAdd(s.pos.x, s.pos.z, s.crouch ? 0.9 : 0.75, s.crouch ? 1.5 : 2.3); for (const L of LV.list) if (!L.afloat) iwShadeAdd(L.x, L.z, 5.2, 9.4, L.yaw, 0); iwShadeAdd(look.hmg.position.x, look.hmg.position.z, 1.1, 1.6); iwShadeDone();
}
