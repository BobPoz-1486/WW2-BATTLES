/* =====================================================================
   THE ROPE CLIMB up Pointe du Hoc.
   W climbs, A and D swing you along the wall, Space jumps to the next rope, Shift hauls hard. On a touch screen: the left thumb and the JUMP button.
   Climbing tires your arms; hanging still or standing on a ledge rests them. Swing away from grenades and falling rock.
   When a rope slips, hold still until it catches. When they cut yours, jump. All numbers: CONFIG.climb.
   Needs from the page: the land (pdh_land.js), iwSoftMat, me (your place and look), input() and the callbacks in CL (say, hurt, done, lost).
   ===================================================================== */
const CF = CONFIG.climb;
const CL = { ropes: [], on: false, state: 'foot', rope: null, y: 0, o: 0, vo: 0, grip: 100, hp: 100, time: 0, pull: 0, face: 0, level: CF.normal, say() {}, hurt() {}, done() {}, lost() {}, sound() {}, boom() {} }; // boom(place): a grenade went off
const clA = V(), clB = V(), clC = V(), clM = new THREE.Matrix4(), clQ = new THREE.Quaternion(), clE = new THREE.Euler();
const clSide = R => { const c = phLine(R.s); return [c[3], -c[2]]; }; // which way is "to your right" along the wall (x, z)
const wallOut = (s, y) => Math.max(cliffOut(s, y), cliffOut(s, y + 0.55), cliffOut(s + 0.35, y), cliffOut(s - 0.35, y), cliffOut(s, y - 0.5)); // nothing pokes into your face

/* ---------- The ropes ---------- */
const CL_N = 26; // bends in each rope
function clBuild(G) {
  const mat = iwMats.lit, rope = iwLitMat(), before = rope.onBeforeCompile; CL.G = G;
  rope.onBeforeCompile = sh => { before(sh); const f = sh.fragmentShader, k = f.lastIndexOf('}'); sh.fragmentShader = f.slice(0, k) + ' float tw = vW.y * 95. + (vW.x + vW.z) * 60., soft = clamp(1.6 - fwidth(tw) * .7, 0., 1.); gl_FragColor.rgb *= 1. + soft * (.32 * sin(tw) - .12); }'; }; // the twist of the strands
  CF.ropes.forEach((x, i) => {
    const s = cliffS(x), top = phRim(s) + 0.12, ladder = i === CF.ladder, R = { i, s, top, ladder, cut: 0, slip: 0, o: 0, vo: 0, fall: 0, wet: i % 2 }; const c = phLine(s); R.low = phSheet[0](c[0] + c[2] * 2.6, c[1] + c[3] * 2.6);
    const lines = ladder ? 2 : 1, sides = 8, P = new Float32Array(CL_N * sides * lines * 3 + (ladder ? 0 : 0)), col = new Float32Array(P.length), I = []; R.lines = lines;
    for (let l = 0; l < lines; l++) for (let j = 0; j < CL_N; j++) for (let k = 0; k < sides; k++) { const n = (l * CL_N + j) * sides + k, v = 0.75 + 0.35 * iwHash(j * 3 + k, i); col[n * 3] = 0.4 * v; col[n * 3 + 1] = 0.34 * v; col[n * 3 + 2] = 0.24 * v; if (j < CL_N - 1) { const a = n, b = (l * CL_N + j) * sides + (k + 1) % sides; I.push(a, b, a + sides, b, b + sides, a + sides); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length), 3)); g.setIndex(I); R.m = new THREE.Mesh(g, rope); R.m.frustumCulled = false; G.add(R.m);
    if (ladder) { R.rungs = new THREE.InstancedMesh(mergeColored([[new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6).rotateZ(Math.PI / 2), '#8a7350']]), mat, 66); R.rungs.frustumCulled = false; G.add(R.rungs); }
    else { R.togs = new THREE.InstancedMesh(mergeColored([[new THREE.SphereGeometry(0.031, 9, 7).scale(1, 1.25, 1), '#5e503a']]), mat, 40); R.togs.frustumCulled = false; G.add(R.togs); } // knots
    // the grapnel, biting into the edge
    const H = [[new THREE.CylinderGeometry(0.035, 0.045, 0.8, 7).rotateX(Math.PI / 2), '#4c4a46']]; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; H.push([new THREE.TorusGeometry(0.17, 0.018, 5, 8, 2.4).rotateY(Math.PI / 2).translate(0, 0.17, -0.42).rotateZ(a), '#5a5751']); } R.hook = new THREE.Mesh(mergeColored(H), mat); R.hook.position.set(c[0] - c[2] * 1.5, top + 0.06, c[1] - c[3] * 1.5); R.hook.rotation.set(0.12, Math.atan2(c[2], c[3]) + 0.1, 0.4 * i); G.add(R.hook);
    CL.ropes.push(R);
  });
  clHands(G); clStuff(G); clReset();
}
function ropeAt(R, y, v, more = 0) { // the rope's place at a height
  const o = clOff(R, y); cliffAt(R.s + o, y, 0, v); const c = phLine(R.s + o), n = R.outAt(y) - cliffOut(R.s + o, y) + more; v.x += c[2] * n; v.z += c[3] * n; return v;
}
function clOff(R, y) { // how far it swings sideways at a height
  const mine = CL.rope === R && CL.state === 'rope', hold = mine ? CL.y + 0.5 : R.low + 1; const o = mine ? CL.o : R.o; if (y >= hold) return o * (R.top - y) / Math.max(1, R.top - hold); return o + (R.vo || 0) * (hold - y) * -0.035;
}
function ropeDraw(R, t) {
  const P = R.m.geometry.attributes.position, N = CL_N, mine = CL.rope === R && CL.state === 'rope', bottom = R.cut >= 1 ? R.low - 0.1 : R.low + 0.05, top = R.cut >= 1 ? Math.max(bottom + 0.3, R.top - R.fall) : R.top; if (R.still > 0 && !mine && R.cut < 1 && Math.abs(R.vo) < 0.01 && Math.abs(R.o) < 0.01 && t - R.still < 0.4) return; R.still = t;
  // out from the wall: the rope hangs straight from one bulge to the next
  const H = R.H || (R.H = []); const near = mine ? clamp((CL.y + 0.4 - bottom) / (top - bottom), 0.05, 0.97) : -1; for (let j = 0; j < N; j++) { const k = j / (N - 1), y = top + (bottom - top) * k, o = clOff(R, y); H[j] = [y, cliffOut(R.s + o, y) + 0.07, o]; } let lean = H[0][1];
  for (let j = 1; j < N; j++) { lean = Math.max(H[j][1], lean - (H[0][0] - H[1][0]) * 0.16); H[j][1] = lean; } if (mine) { const y0 = CL.y + 0.45, out = CL.out - 0.58; for (const h of H) { const k = Math.exp(-Math.pow((h[0] - y0) / 1.5, 2)); h[1] = Math.max(h[1], h[1] + (out - h[1]) * k); } }
  R.outAt = y => { const f = clamp((H[0][0] - y) / Math.max(0.01, H[0][0] - H[N - 1][0]), 0, 1) * (N - 1), i = Math.min(N - 2, Math.floor(f)); return H[i][1] + (H[i + 1][1] - H[i][1]) * (f - i); };
  const pt = (j, v) => { const h = H[j], c = phLine(R.s + h[2]); return v.set(c[0] + c[2] * h[1], h[0], c[1] + c[3] * h[1]); }, w = R.ladder ? 0.21 : 0, r0 = R.ladder ? 0.014 : 0.018, [rx, rz] = clSide(R);
  for (let l = 0; l < R.lines; l++) for (let j = 0; j < N; j++) { pt(j, clA); if (R.cut >= 1) { clA.x += Math.sin(j * 1.7) * 0.12 * Math.min(1, R.fall / 6); clA.z += 0.25 * Math.min(1, R.fall / 9); } const sx = (l ? 1 : -1) * w; const r = Math.max(r0, camera.position.distanceTo(clA) * 0.0011); for (let k = 0; k < 8; k++) { const a = k * 0.7854; P.setXYZ((l * N + j) * 8 + k, clA.x + rx * (sx + Math.cos(a) * r) + -rz * Math.sin(a) * r, clA.y, clA.z + rz * (sx + Math.cos(a) * r) + rx * Math.sin(a) * r); } }
  P.needsUpdate = true; const I = R.rungs || R.togs, step = R.ladder ? 0.42 : 0.75; let n = 0; clQ.setFromEuler(clE.set(0, Math.atan2(-rz, rx), 0));
  for (let y = R.top - 0.7; y > R.low + 0.3 && n < I.instanceMatrix.count; y -= step) { if (y > top) continue; const c = phLine(R.s + clOff(R, y)), o = R.outAt(y); I.setMatrixAt(n++, clM.compose(clA.set(c[0] + c[2] * o, y, c[1] + c[3] * o), clQ, clB.set(1, 1, 1))); } I.count = n; I.instanceMatrix.needsUpdate = true;
}

/* ---------- Your hands ---------- */
const clMirror = g0 => { const g = g0.clone().scale(-1, 1, 1); for (const a of [g.attributes.position, g.attributes.normal, g.attributes.color]) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < 3; k++) { const o = (i + 1) * 3 + k, q = a.array[o]; a.array[o] = a.array[o + 3]; a.array[o + 3] = q; } return g; };
function clHands(G) {
  const skin = '#b98a6c', dark = '#8d6650', cloth = '#6e6a4b', cuff = '#5b583d', L = [];
  for (let k = 0; k < 4; k++) { const y = 0.036 - k * 0.0235, r = 0.036 + (k === 1 || k === 2 ? 0.002 : 0); L.push([tf(new THREE.TorusGeometry(r, 0.0132, 8, 14, 4.3), 0, y, 0, Math.PI / 2, 0, 2.5), skin]); for (const a of [2.5, 6.8]) L.push([tf(new THREE.SphereGeometry(0.0134, 10, 8), Math.cos(a) * r, y, Math.sin(a) * r), skin]); L.push([tf(new THREE.SphereGeometry(0.008, 8, 6), Math.cos(2.62) * (r + 0.007), y, Math.sin(2.62) * (r + 0.007), 0, 0, 0, 1, 0.8, 1), '#c99f84']); L.push([tf(new THREE.SphereGeometry(0.0152, 8, 6), 0.036, y + 0.001, -0.03), skin]); }
  L.push([tf(new THREE.SphereGeometry(1, 14, 10), 0.05, -0.002, 0.012, 0, 0.35, 0, 0.026, 0.053, 0.046), skin], [tf(new THREE.CylinderGeometry(0.0125, 0.015, 0.062, 8), 0.022, 0.046, 0.038, 0.5, 0, 1.15), skin], [tf(new THREE.SphereGeometry(0.0128, 8, 6), -0.008, 0.057, 0.045), dark]);
  const arm = (a, b, r0, r1, col, seg = 12) => { const A = V(...a), B = V(...b), l = A.distanceTo(B), g = new THREE.CylinderGeometry(r1, r0, l, seg, 3).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()))); L.push([tf(g, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2), col]); };
  arm([0.058, -0.03, 0.02], [0.088, -0.12, 0.068], 0.029, 0.026, skin); arm([0.08, -0.096, 0.055], [0.098, -0.145, 0.082], 0.043, 0.046, cuff); // a loose sleeve with creases, long enough to reach past the edge of the picture
  { const A = V(0.092, -0.125, 0.07), B = V(0.4, -1.02, 0.52), g = new THREE.CylinderGeometry(0.095, 0.0505, 1, 16, 44, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const h = p.getY(i) + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), fold = Math.sin(h * 62 + Math.sin(a + h * 9) * 2.2) * 0.005 + Math.sin(h * 27 - Math.cos(a * 2 + h * 5) * 1.7) * 0.008, k = 1 + fold * Math.min(1, h * 7) / 0.055; p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); } g.computeVertexNormals(); L.push([tf(g.applyMatrix4(new THREE.Matrix4().compose(V(), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()), V(1, A.distanceTo(B), 1))), (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2), cloth]); }
  const g = mergeColored(L); CL.hand = [1, -1].map(side => { const m = new THREE.Mesh(side > 0 ? g : clMirror(g), iwMats.soft); m.frustumCulled = false; m.visible = false; G.add(m); return m; });
}
function handsDraw() {
  const on = CL.state === 'rope' || CL.state === 'jump'; for (const [i, m] of CL.hand.entries()) {
    m.visible = on; if (!on) continue; const u = ((CL.pull + i * 0.5) % 1 + 1) % 1, reach = u < 0.36 ? iwStep(0, 0.36, u) : 1 - (u - 0.36) / 0.64, y = CL.y + 0.4 + reach * 0.46 + (CL.state === 'jump' ? 0.12 : 0); // up quickly to a new hold, then the body is pulled past it
    if (CL.state === 'rope') { ropeAt(CL.rope, y, m.position, 0); if (CL.rope.ladder) { const [rx, rz] = clSide(CL.rope), k = i ? -0.2 : 0.2; m.position.x += rx * k; m.position.z += rz * k; } } else { m.position.copy(CL.pos); const [rx, rz] = clSide(CL.rope), k = i ? -0.16 : 0.16; m.position.x += rx * k - CL.nx * 0.56; m.position.z += rz * k - CL.nz * 0.56; m.position.y = y; }
    const off = u < 0.36 && CL.state === 'rope' && !CL.rest ? Math.sin(u / 0.36 * Math.PI) * 0.05 : 0; m.position.x += CL.nx * off; m.position.z += CL.nz * off; m.rotation.set(0, Math.atan2(CL.nx, CL.nz) , (i ? -1 : 1) * (0.05 + off * 2));
  }
}

/* ---------- Things that fall, burst and drift ---------- */
const clBits = { rocks: [], puffs: [], bombs: [] };
function clStuff(G) {
  clBits.m = new THREE.InstancedMesh(mergeColored([[iwRock(9, 0.85), '#7a705d']]), iwMats.soft, 70); clBits.m.frustumCulled = false; G.add(clBits.m);
  const g = mergeColored([[new THREE.CylinderGeometry(0.055, 0.055, 0.13, 10).translate(0, 0.16, 0), '#4d5347'], [new THREE.CylinderGeometry(0.02, 0.02, 0.26, 7).translate(0, -0.03, 0), '#8d7348']]);
  clBits.bomb = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(g, iwMats.lit); m.visible = false; m.scale.setScalar(1.5); G.add(m); return m; });
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); for (let k = 0; k < 24; k++) { const a = iwHash(k, 5) * 6.3, r = 6 + iwHash(k, 7) * 11, d = iwHash(k, 6) * 15, q = x.createRadialGradient(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 0, 32 + Math.cos(a) * d, 32 + Math.sin(a) * d, r); q.addColorStop(0, 'rgba(255,255,255,.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); }
  const map = new THREE.CanvasTexture(c); for (let k = 0; k < 64; k++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; G.add(m); clBits.puffs.push({ m, life: 0 }); }
  clBits.fire = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: '#ffd28a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); G.add(clBits.fire); clBits.fireT = 0;
}
function puff(p, size, col, life = 1.6, vx = 0, vy = 0.6, vz = 0, op = 0.7) { let b = clBits.puffs[0]; for (const q of clBits.puffs) if (q.life < b.life) b = q; Object.assign(b, { life, max: life, size, op, vx, vy, vz }); b.m.position.copy(p); b.m.material.color.set(col); b.m.material.rotation = Math.random() * 6; b.m.visible = true; }
function rockFall(s, y, size, vs = 0) { if (clBits.rocks.length >= 70) clBits.rocks.shift(); clBits.rocks.push({ s, y, o: cliffOut(s, y) + 0.3 + size, vs, vy: -rand(0, 1), vo: rand(0.1, 0.9), size, spin: rand(3, 9), a: rand(0, 6), hit: false, kick: rand(0, 1) }); }
function blast(p, big = 1) { for (let k = 0; k < 7 * big; k++) puff(clC.set(p.x + rand(-0.6, 0.6) * big, p.y + rand(-0.5, 0.7) * big, p.z + rand(-0.6, 0.6) * big), rand(1.4, 2.6) * big, k % 3 ? '#8a7c67' : '#3f3a34', rand(0.9, 2), rand(-1.5, 1.5) * big, rand(0.3, 2.4) * big, rand(0, 1.5) * big, 0.8); clBits.fire.position.copy(p); clBits.fire.scale.setScalar(3.4 * big); clBits.fireT = 0.16; }
function clShake(v) { CL.shake = Math.max(CL.shake || 0, v); }
function takeHit(d, why) { if (CL.state !== 'rope' && CL.state !== 'foot') return; CL.hp -= d * CL.level.damage; CL.hurtT = 0; clShake(0.5 + d / 60); CL.hurt(d); if (CL.hp <= 0) loseGrip(why); }
function bitsUpdate(dt) {
  let n = 0; const L = clBits.rocks, meS = CL.state === 'rope' ? CL.rope.s + CL.o : -999;
  for (let i = L.length - 1; i >= 0; i--) { const r = L[i]; r.vy -= 9.8 * dt; r.vy = Math.max(r.vy, -17); r.vo -= 2.2 * dt; r.y += r.vy * dt; r.s += r.vs * dt; r.o += r.vo * dt; r.a += r.spin * dt; const w = cliffOut(r.s, r.y) + r.size * 0.8; if (r.o < w) { r.o = w; r.vo = rand(0.6, 1.8); r.vs += rand(-0.8, 0.8); r.vy *= 0.75; if (r.size > 0.13) { cliffAt(r.s, r.y, 0.2, clA); puff(clA, 0.7 + r.size, '#a39479', 0.8, 0, 0, 0.4, 0.55); if (Math.abs(r.y - me.y) < 9) CL.sound('rock', r.size); } }
    if (!r.hit && r.size > 0.13 && Math.abs(r.s - meS) < 0.42 + r.size && r.y < CL.y + 1 && r.y > CL.y - 0.7 && r.o < CL.out + 0.8) { r.hit = true; r.vs = (Math.sign(r.s - meS) || 1) * 2; r.vo = 2; CL.grip = Math.max(0, CL.grip - 14); takeHit(CF.rockDamage, 'A falling rock knocked you off.'); }
    if (r.y < 0.5) { L.splice(i, 1); continue; } const c = phLine(r.s); clM.compose(clA.set(c[0] + c[2] * r.o, r.y, c[1] + c[3] * r.o), clQ.setFromEuler(clE.set(r.a, r.a * 0.7, 0)), clB.setScalar(r.size)); if (n < 70) clBits.m.setMatrixAt(n++, clM); }
  clBits.m.count = n; clBits.m.instanceMatrix.needsUpdate = true;
  for (let i = clBits.bombs.length - 1; i >= 0; i--) { const b = clBits.bombs[i]; b.vy = Math.max(b.vy - 6 * dt, -9); b.y += b.vy * dt; b.o += b.vo * dt; b.vo -= 1.6 * dt; const w = cliffOut(b.s, b.y) + 0.14; if (b.o < w) { b.o = w; b.vo = 1.1; b.vy *= 0.45; CL.sound('clink'); } b.fuse -= dt; const c = phLine(b.s); b.m.position.set(c[0] + c[2] * b.o, b.y, c[1] + c[3] * b.o); b.m.rotation.set(b.fuse * 7, b.fuse * 3, 0);
    if (b.y <= CL.y + 0.5 && b.fuse > 0.32) b.fuse = 0.32; if (b.fuse <= 0 || b.y < 1.5) { blast(b.m.position); CL.boom(b.m.position); CL.sound('grenade'); clShake(0.5); const d = Math.hypot(b.s - meS, (b.y - CL.y - 0.2) * 0.8); if (CL.state === 'rope') { if (d < CF.grenadeReach) takeHit(CF.grenadeDamage * (1 - 0.6 * d / CF.grenadeReach), 'A grenade caught you.'); else if (d < CF.grenadeReach + 1.6) CL.say('Close one!', 1.2); CL.vo += Math.sign(meS - b.s) * Math.max(0, 3 - d); } for (let k = 0; k < 5; k++) rockFall(b.s + rand(-0.8, 0.8), b.y, rand(0.04, 0.09), rand(-2, 2)); b.m.visible = false; clBits.bombs.splice(i, 1); } }
  for (const b of clBits.puffs) if (b.life > 0) { b.life -= dt; const t = 1 - b.life / b.max; b.m.position.x += b.vx * dt; b.m.position.y += b.vy * dt; b.m.position.z += b.vz * dt; b.vx *= 1 - dt; b.vy *= 1 - dt; b.m.scale.setScalar(b.size * (0.5 + t * 1.5)); b.m.material.opacity = b.op * Math.min(1, t * 9) * (1 - t); if (b.life <= 0) b.m.visible = false; }
  clBits.fireT -= dt; clBits.fire.material.opacity = Math.max(0, clBits.fireT / 0.16);
}

/* ---------- What happens on the way up ---------- */
function clReset(fromLedge = -1) { // -1 = back on the beach
  for (const R of CL.ropes) { Object.assign(R, { cut: R.gone ? 1 : 0, slip: 0, fall: R.gone ? 99 : 0, o: 0, vo: 0, still: 0, slipped: false }); R.outAt = R.outAt || (() => 1); R.m.visible = R.hook.visible = (R.rungs || R.togs).visible = !R.gone; } // (gone = this rope never got up there)
  clBits.rocks.length = 0; for (const b of clBits.bombs) b.m.visible = false; clBits.bombs.length = 0; for (const p of clBits.puffs) { p.life = 0; p.m.visible = false; }
  Object.assign(CL, { hp: 100, grip: 100, o: 0, vo: 0, pull: 0, shake: 0, hurtT: 9, cutting: null, slipT: 0, rest: true, jumpT: 0, over: 0, nadeT: CL.level.grenadeEvery * 0.7, rockT: CL.level.rocksEvery, quietT: 0, tilt: 0 });
  if (fromLedge < 0) Object.assign(CL, { state: 'foot', rope: null, time: 0, falls: 0, best: 0, did: {}, ledge: -1 }); else { CL.falls++; CL.time += CF.fallPenalty; const R = CL.ropes[CL.startRope]; CL.rope = R; CL.state = 'rope'; CL.y = (fromLedge < CL.ledges.length ? CL.ledges[fromLedge] : R.low) + 0.4; CL.face = 0; }
  for (const R of CL.ropes) ropeDraw(R, 1);
}
CL.ledges = PH_LEDGE.slice();
function grab(R) { // from the beach
  CL.rope = R; CL.startRope = R.i; CL.state = 'rope'; CL.y = R.low + 0.75; CL.o = CL.vo = 0; CL.rest = true; me.yaw = Math.atan2(-phLine(R.s)[2] * -1, -phLine(R.s)[3] * -1); me.pitch = CF.lookUp; CL.sound('grab'); CL.say('Climb! Hand over hand!', 2.6);
}
function loseGrip(why) { if (CL.state === 'fall') return; CL.state = 'fall'; CL.fallT = 0; CL.fallV = 0; CL.why = why; CL.sound('fall'); CL.say(why, 2.5); }
function cutRope(R) { CL.cutting = { R, t: CL.level.cutTime }; CL.say("They're cutting your rope! Jump to another!", 3); CL.sound('saw'); }
const freeNext = R => CL.ropes.some(Q => Math.abs(Q.i - R.i) === 1 && Q.cut < 1);
function salvo() { CL.salvo = 0.01; CL.quietT = 11; CL.say('Destroyer: "Firing on the clifftop. Heads down!"', 3.2); }
function events(dt) {
  const R = CL.rope, f = (CL.y - R.low) / (R.top - R.low), D = CL.did, V0 = CL.level; CL.nadeT -= dt; CL.rockT -= dt; CL.quietT = Math.max(0, CL.quietT - dt);
  if (f > 0.1 && f < 0.93 && CL.nadeT <= 0 && !CL.quietT && CL.state === 'rope') { CL.nadeT = V0.grenadeEvery * rand(0.8, 1.25); const m = clBits.bomb.find(b => !b.visible); if (m) { const s = R.s + CL.o; m.visible = true; const y = Math.min(R.top, CL.y + 13); clBits.bombs.push({ m, s, y, o: cliffOut(s, y) + 0.3, vo: 0.6, vy: -0.5, fuse: 9 }); CL.say('Grenade! Swing clear!', 1.6); CL.sound('shout'); } }
  if (f > 0.2 && CL.rockT <= 0 && CL.state === 'rope') { CL.rockT = V0.rocksEvery * rand(0.8, 1.3); shower(R.s + CL.o, 5); CL.say('Rocks!', 1.2); }
  if (!R.ladder && !D.slip && f > 0.27 && CL.state === 'rope' && !CL.cutting) { D.slip = 1; R.slip = 1; CL.slipT = 0; CL.say('The hook is slipping! HOLD STILL!', 2.4); CL.sound('creak'); }
  V0.cutAt.forEach((c, k) => { if (f > c && !D['cut' + k] && !CL.cutting && CL.state === 'rope' && !R.slip) { D['cut' + k] = 1; if (freeNext(R)) cutRope(R); } });
  if (f > 0.62 && !D.salvo) { D.salvo = 1; salvo(); }
}
function shower(s, n, big = 1) { const y = Math.min(PH_TOP, CL.y + 14); for (let k = 0; k < n; k++) rockFall(s + (k ? rand(-3.4, 3.4) : rand(-0.2, 0.2)), y + rand(0, 4), rand(0.12, 0.27) * big, rand(-0.4, 0.4)); for (let k = 0; k < n * 2; k++) rockFall(s + rand(-4, 4), y + rand(0, 5), rand(0.03, 0.08), rand(-0.6, 0.6)); cliffAt(s, y, 0.6, clA); puff(clA, 3.5, '#a2947c', 2.4, 0.4, -1.8, 0.4, 0.6); }
function salvoUpdate(dt) { // the destroyer: a flash out at sea, a rushing sound, three shells on the edge above you
  if (!CL.salvo) return; const a = CL.salvo, b = CL.salvo += dt, at = t => a < t && b >= t; for (let k = 0; k < 3; k++) { if (at(0.8 + k * 0.5)) CL.sound('gun'); if (at(2.2 + k * 0.9)) CL.sound('rush'); if (at(3 + k * 0.9)) { const s = (CL.rope ? CL.rope.s : PH_S[0] + 16) + [-7, 8, 1.5][k], c = phLine(s); clA.set(c[0] + c[2] * 0.6, phRim(s) + 0.8, c[1] + c[3] * 0.6); blast(clA, 2.6); for (let j = 0; j < 6; j++) puff(clC.set(clA.x + rand(-2, 2), clA.y + rand(0, 2), clA.z), rand(5, 8), j % 2 ? '#6b6152' : '#38332d', rand(2.5, 4), rand(-0.5, 0.9), rand(1.5, 5), 0.4, 0.85); CL.sound('shell'); clShake(1.1); for (let j = 0; j < 7; j++) rockFall(s + rand(-3, 3), PH_TOP - rand(0, 1), rand(0.1, 0.34), rand(-1.4, 1.4)); } }
  if (b > 6.5) { CL.salvo = 0; CL.say("That's cleared them back. Go, go!", 2.6); }
}
function clUpdate(dt, I) { // I: up (-1 to 1), side (-1 to 1), haul, jump
  const t = performance.now() / 1000; salvoUpdate(dt); CL.shake = Math.max(0, (CL.shake || 0) - dt * 1.9); CL.hurtT += dt; if (CL.hurtT > 4) CL.hp = Math.min(100, CL.hp + 7 * dt); if (CL.state !== 'foot' && CL.state !== 'top') CL.time += dt; const R = CL.rope;
  if (CL.state === 'rope') {
    const len = Math.max(6, R.top - CL.y), lad = R.ladder, wide = lad ? CF.ladderSwing : CF.swing, up = Math.abs(I.up) > 0.12 ? I.up : 0; // sideways: a push of the feet, and the rope pulls you back under its hook
    CL.vo += (I.side * CF.push - CL.o * CF.pullBack / len * 7) * dt; CL.vo *= Math.exp(-dt * (Math.abs(I.side) > 0.1 ? 0.9 : 1.7)); CL.o += CL.vo * dt; if (Math.abs(CL.o) > wide) { CL.o = Math.sign(CL.o) * wide; CL.vo *= 0.4; }
    let v = 0; const ledge = CL.ledges.findIndex(q => Math.abs(CL.y - 0.4 - q) < 0.45); CL.onLedge = ledge >= 0; if (ledge > CL.ledge) { CL.ledge = ledge; CL.say(ledge ? 'Second ledge. Nearly there!' : 'A ledge! Rest your arms here.', 2.2); }
    if (up > 0) v = up * (I.haul ? CF.haul : CF.speed) * (lad ? CF.ladderSpeed : 1); else if (up < 0) v = up * CF.down; if (R.slip) { // the hook drags: keep still and it catches
      CL.slipT += dt; const calm = Math.abs(up) < 0.12 && Math.abs(I.side) < 0.3; v = calm ? -0.5 : -2.6; R.slip -= dt * (calm ? 0.75 : 0.12); clShake(calm ? 0.12 : 0.35); if (CL.slipT > 4.5) R.slip = 0; if (Math.random() < dt * 14) rockFall(R.s + rand(-0.5, 0.5), Math.min(R.top, CL.y + 9), rand(0.03, 0.08)); if (R.slip <= 0) { R.slip = 0; CL.say('It caught. Keep going!', 1.8); CL.sound('grab'); } }
    else if (CL.tired > 0) { CL.tired -= dt; v = -2.3; }
    CL.rest = Math.abs(v) < 0.05; const haul = up > 0 && I.haul; CL.grip = clamp(CL.grip + (CL.rest ? (CL.onLedge ? CF.restLedge : CF.rest) : up > 0 ? -(haul ? CF.tireHaul : CF.tire) * (lad ? 0.5 : 1) : 4) * dt, 0, 100); if (CL.grip <= 0 && !(CL.tired > 0) && !CL.onLedge) { CL.tired = 0.9; CL.grip = 38; CL.say('Arms are burning! Rest a moment.', 2); CL.sound('creak'); clShake(0.4); }
    const u = CL.pull % 0.5 / 0.5, beat = v > 0 ? 0.45 + 1.1 * Math.sin(Math.min(1, u * 1.15) * Math.PI) : 1; const y0 = CL.y; CL.y = Math.max(R.low + 0.75, CL.y + v * beat * dt); const p0 = CL.pull; CL.pull += v > 0 ? v * beat * dt / 1.0 : 0; if (Math.floor(p0 * 2) !== Math.floor(CL.pull * 2)) CL.sound('pull', haul); R.o = CL.o; R.vo = CL.vo; if (up < 0 && CL.y === y0 && CL.y < R.low + 0.8) { CL.state = 'foot'; const c = phLine(R.s); me.x = c[0] + c[2] * 4; me.z = c[1] + c[3] * 4; CL.rope = null; return; }
    const w = wallOut(R.s + CL.o, CL.y) + CF.fromWall; CL.out = CL.out0 === R ? CL.out + (w - CL.out) * Math.min(1, dt * 5) : w; CL.out = Math.max(CL.out, w - 0.25); CL.out0 = R;
    if (CL.cutting && CL.cutting.R === R) { CL.cutting.t -= dt; if (Math.random() < dt * 5) { clShake(0.18); CL.sound('saw'); } if (CL.cutting.t <= 0) { R.cut = 1; CL.cutting = null; loseGrip('Your rope was cut.'); } }
    if (I.jump && CL.state === 'rope') clJump(I.side); if (CL.state === 'rope') { events(dt); if (CL.y > R.top - 0.75) { CL.state = 'over'; CL.over = 0; CL.sound('pull', true); CL.say('Over the top!', 2); } }
  } else if (CL.state === 'jump') {
    CL.jumpT += dt / CF.jumpTime; const k = Math.min(1, CL.jumpT), e = k * k * (3 - 2 * k); cliffAt(CL.js0 + (R.s + CL.jo1 - CL.js0) * e, CL.jy0 + Math.sin(k * Math.PI) * 0.35 - k * 0.35, 0, CL.pos); const c = phLine(CL.js0 + (R.s + CL.jo1 - CL.js0) * e), out = CL.jo + (wallOut(R.s + CL.jo1, CL.jy0) + CF.fromWall - CL.jo) * e + Math.sin(k * Math.PI) * 0.45; CL.pos.x = c[0] + c[2] * out; CL.pos.z = c[1] + c[3] * out; CL.y = CL.pos.y; CL.out = out; CL.out0 = R;
    if (k >= 1) { CL.state = 'rope'; CL.o = CL.jo1; CL.vo = CL.jdir * 1.6; CL.y = Math.max(R.low + 0.75, CL.y); CL.sound('grab'); clShake(0.3); CL.startRope = R.i; if (CL.praise) { CL.praise = false; CL.say('Got it!', 1.2); } }
  } else if (CL.state === 'over') { CL.over += dt / 1.7; if (CL.over >= 1) { CL.state = 'top'; const c = phLine(R.s); me.x = c[0] - c[2] * 3.4; me.z = c[1] - c[3] * 3.4; me.pitch = 0; CL.done(); } }
  else if (CL.state === 'fall') { CL.fallT += dt; CL.fallV = Math.min(13, CL.fallV + 9 * dt); CL.y = Math.max(1, CL.y - CL.fallV * dt); if (CL.fallT > 1.25) { CL.lost(CL.why); clReset(CL.ledge < 0 ? 9 : CL.ledge); CL.did = Object.assign({}, CL.did); CL.quietT = 3; } }
  for (const Q of CL.ropes) { if (Q !== CL.rope) { Q.vo += (-Q.o * 1.1 + Math.sin(t * 0.7 + Q.i) * 0.03) * dt; Q.vo *= 1 - dt * 0.25; Q.o += Q.vo * dt; } if (Q.cut >= 1) Q.fall += (4 + Q.fall * 2) * dt; if (Q.cut < 1 || Q.fall < 60) ropeDraw(Q, t); }
  if (CL.cutting && CL.cutting.R !== CL.rope && CL.state !== 'jump') { CL.cutting.t -= dt * 2.5; if (CL.cutting.t <= 0) { CL.cutting.R.cut = 1; CL.cutting = null; CL.sound('creak'); } }
  bitsUpdate(dt); clCamera(dt); handsDraw();
}
function clJump(side) {
  const R = CL.rope, dir = Math.abs(side) > 0.25 ? Math.sign(side) : Math.abs(CL.vo) > 0.3 ? Math.sign(CL.vo) : Math.sign(CL.o); if (!dir) { CL.say('Swing left or right, then jump', 1.6); return; }
  const Q = CL.ropes[R.i + dir]; if (!Q || Q.cut >= 1) { CL.say('No rope on that side!', 1.4); return; } if (Math.abs(Q.s - (R.s + CL.o)) > CF.jumpReach) { CL.say('Too far. Swing closer!', 1.4); return; }
  CL.pos = CL.pos || V(); CL.js0 = R.s + CL.o; CL.jo = CL.out; CL.jy0 = CL.y; CL.jdir = dir; CL.jo1 = -dir * 0.35; CL.jumpT = 0; CL.praise = !!CL.cutting; R.vo = -dir * 2; R.slip = 0; CL.rope = Q; CL.state = 'jump'; CL.tired = 0; CL.sound('jump');
}

/* ---------- Your eyes on the rope ---------- */
function clCamera(dt) {
  if (CL.state === 'foot' || CL.state === 'top') return; const R = CL.rope, c = phLine(CL.state === 'jump' ? CL.js0 + (R.s + CL.jo1 - CL.js0) * Math.min(1, CL.jumpT) : R.s + CL.o); CL.nx = c[2]; CL.nz = c[3]; const base = Math.atan2(c[2], c[3]); // facing the wall
  let x = c[0] + c[2] * CL.out, z = c[1] + c[3] * CL.out, y = CL.y + 0.32, tilt = clamp(-CL.vo * 0.045 - CL.o * 0.02, -0.2, 0.2); const beat = Math.sin(CL.pull * Math.PI * 2), [rx, rz] = clSide(R);
  if (CL.state === 'rope') { x += rx * beat * 0.045; z += rz * beat * 0.045; tilt += beat * 0.018; }
  if (CL.state === 'over') { const k = CL.over, a = iwStep(0, 0.5, k), b = iwStep(0.3, 1, k), top = R.top, i = -3.4 - CL.out; y += (top + 0.55 - CL.y) * a; x += c[2] * i * b; z += c[3] * i * b; y += (iwH(x, z) + 1.65 - y) * iwStep(0.55, 1, k); tilt += Math.sin(k * 9) * 0.07 * (1 - k); me.pitch += (-0.05 - me.pitch) * Math.min(1, dt * 2.4); CL.look = (CL.look || 0) * (1 - dt * 3); }
  if (CL.state === 'fall') { tilt = CL.fallT * 0.9; const k = CL.fallT; x += c[2] * k * 1.4; z += c[3] * k * 1.4; me.pitch = Math.min(1.1, me.pitch + dt * 0.8); }
  CL.look = clamp(CL.look || 0, -2.7, 2.7); if (!me.drag) CL.look *= 1 - Math.min(1, dt * 0.8); if (!me.drag && CL.state !== 'over' && CL.state !== 'fall') me.pitch += (CF.lookUp - me.pitch) * Math.min(1, dt * 0.7); CL.tilt += (tilt - CL.tilt) * Math.min(1, dt * 6);
  const sh = CL.shake * 0.035, n = performance.now() / 1000; camera.position.set(x + Math.sin(n * 41) * sh, y + Math.sin(n * 53) * sh, z); me.x = x; me.y = y; me.z = z; me.yaw = base + CL.look; camera.rotation.set(me.pitch + Math.sin(n * 47) * sh * 0.6, me.yaw, CL.tilt + Math.sin(n * 37) * sh * 0.5);
}
