/* =====================================================================
   HOW SOLDIERS MOVE in D-Day (Brécourt Manor, the paratrooper level and Omaha Beach): real human moves (manor_moves.js) put on the same soldiers.
   Only the look changes: speeds, aim, sight and how easily a man is hit stay the same. Far-away men are still drawn as one piece.
   In our figures the parts called "L" are at -x, which is the man's own RIGHT side. Settings are in CONFIG.men.
   ===================================================================== */
const MN = CONFIG.men, MN_MAPS = ['manor', 'normandy', 'beach'], MN_SPLIT = new Map(), MN_BODIES = [];
const mnClips = {}; // unpacked when first needed
function mnClip(k) {
  if (mnClips[k]) return mnClips[k]; const [d, n, b] = MEN_MOVES[k], raw = atob(b), u = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i);
  const v = new Int16Array(u.buffer), f = new Float32Array(v.length); for (let i = 0; i < v.length; i++) f[i] = v[i] / 8192; return mnClips[k] = { d, n, f };
}
// places in a pose: hips x y z, height off the ground, then one turn (4 numbers) for each part
const MQ = { hips: 4, chest: 8, head: 12, arm0: 16, fore0: 20, arm1: 24, fore1: 28, thigh0: 32, shin0: 36, foot0: 40, thigh1: 44, shin1: 48, foot1: 52, rifle: 56 }, MN_LOW = [0, 1, 2, 3, 4, 5, 6, 7, ...Array.from({ length: 24 }, (_, i) => 32 + i)], MN_UP = Array.from({ length: 24 }, (_, i) => 8 + i).concat([56, 57, 58, 59]);
function mnNorm(o) { for (let q = 4; q < 60; q += 4) { const l = 1 / Math.hypot(o[q], o[q + 1], o[q + 2], o[q + 3]); o[q] *= l; o[q + 1] *= l; o[q + 2] *= l; o[q + 3] *= l; } }
function mnMix(a, ai, b, bi, k, out) { // from pose a to pose b
  for (let i = 0; i < 4; i++) out[i] = a[ai + i] + (b[bi + i] - a[ai + i]) * k;
  for (let q = 4; q < 60; q += 4) { const s = a[ai + q] * b[bi + q] + a[ai + q + 1] * b[bi + q + 1] + a[ai + q + 2] * b[bi + q + 2] + a[ai + q + 3] * b[bi + q + 3] < 0 ? -k : k; for (let i = q; i < q + 4; i++) out[i] = a[ai + i] * (1 - k) + b[bi + i] * s; }
  mnNorm(out);
}
function mnAt(k, t, loop, out) { // the pose at a moment (0..1) of a move
  const c = mnClip(k), x = (loop ? t - Math.floor(t) : clamp(t, 0, 1)) * (c.n - 1), i = Math.min(Math.max(0, c.n - 2), Math.floor(x)); mnMix(c.f, i * 60, c.f, Math.min(c.n - 1, i + 1) * 60, x - i, out); return out;
}

/* ---------- The body ---------- */
function mnCut(geo, y) { // one shape as two (above and below a line), sharing the same points so it costs no memory
  if (MN_SPLIT.has(geo)) return MN_SPLIT.get(geo);
  const p = geo.attributes.position, n = geo.index ? geo.index.count : p.count, at = i => geo.index ? geo.index.getX(i) : i, ix = [[], []];
  for (let i = 0; i < n; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2); ix[(p.getY(a) + p.getY(b) + p.getY(c)) / 3 > y ? 0 : 1].push(a, b, c); }
  const r = ix.map(l => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(l); g.userData.shared = true; return g; }); MN_SPLIT.set(geo, r); return r;
}
const menOn = s => MN.on && MN_MAPS.includes(mapMode) && (s.mm || (SG[s.de ? 'de' : 'us'].fore && s.g.children.length >= 6 && s.role !== 'boat' && mnRig(s)));
function mnRig(s) { // the same pieces, free to move on their own; the old figure stays hidden, for drawing him far away
  const old = s.g.children.slice(0, 6), mat = old[0].material, g = new THREE.Group(), add = geo => { const m = new THREE.Mesh(geo, mat); m.userData.painted = true; g.add(m); return m; };
  const [head, body] = mnCut(old[0].geometry, 1.485), arm = old[1].children[0].geometry, thigh = old[3].children[0].geometry, [shin, foot] = mnCut(s.shinL.children[0].geometry, -0.345), fore = SG[s.de ? 'de' : 'us'].fore;
  s.mm = { g, body: add(body), head: add(head), arm: [add(arm), add(arm)], fore: [add(fore), add(fore)], thigh: [add(thigh), add(thigh)], shin: [add(shin), add(shin)], foot: [add(foot), add(foot)], rifle: add(old[5].geometry),
    now: new Float32Array(60), from: new Float32Array(60), k: 1, len: 0.25, key: '', want: '', wantT: 0, t: rand(0, 9), ph: Math.random(), v: 0, x: s.pos.x, z: s.pos.z, two: 1, shot: 9, kick: 1, shots: Math.floor(rand(0, 4)), load: 0, loadFor: 1, loadIn: 0, duck: 9, tall: 1.8, kneel: false, dead: false, down: false };
  for (const o of old) o.visible = false; g.visible = !s.far; s.g.add(g); return true;
}

const mP = V(), mA = V(), mB = V(), mC = V(), mD = V(), mE = V(), mq = new THREE.Quaternion(), mq2 = new THREE.Quaternion(), mDown = V(0, -1, 0), mX = V(1, 0, 0);
function mnBody(M, o, two, dying) { // puts every piece in its place for this pose. two = how firmly the left hand holds the gun
  const q = (m, i) => m.quaternion.set(o[i], o[i + 1], o[i + 2], o[i + 3]), off = (v, x, y, z, m) => v.set(x, y, z).applyQuaternion(m.quaternion); let low = 9; const touch = y => { if (y < low) low = y; };
  mP.set(o[0], o[1], o[2]); q(M.body, MQ.chest); q(M.head, MQ.head); M.body.position.copy(mP).add(off(mA, 0, -0.84, 0, M.body));
  mB.copy(mP).add(off(mA, 0, 0.62, 0, M.body)); M.head.position.copy(mB).add(off(mA, 0, -1.46, 0, M.head)); const headY = mB.y + off(mA, 0, 0.13, 0, M.head).y;
  if (dying) { touch(headY - 0.14); touch(mP.y - 0.13); touch(mP.y + off(mA, 0, 0.4, 0, M.body).y - 0.15); }
  for (let i = 0; i < 2; i++) {
    const sx = i ? 1 : -1, a = M.arm[i], f = M.fore[i], t = M.thigh[i], c = M.shin[i], b = M.foot[i];
    q(a, MQ['arm' + i]); q(f, MQ['fore' + i]); a.position.copy(mP).add(off(mA, sx * 0.215, 0.52, 0, M.body)); f.position.copy(a.position).add(off(mA, 0, -0.3, 0, a));
    mq.set(o[4], o[5], o[6], o[7]); q(t, MQ['thigh' + i]); q(c, MQ['shin' + i]); q(b, MQ['foot' + i]); t.position.set(sx * 0.1, 0, 0).applyQuaternion(mq).add(mP);
    c.position.copy(t.position).add(off(mA, 0, -0.44, 0, t)); mB.copy(c.position).add(off(mA, 0, -0.38, 0, c)); b.position.copy(mB).add(off(mA, 0, 0.38, 0, b)); // (the boot turns at the ankle)
    touch(mB.y + off(mA, 0, -0.07, -0.05, b).y); touch(mB.y + off(mA, 0, -0.07, 0.13, b).y); touch(c.position.y - 0.075); if (dying) touch(f.position.y + off(mA, 0, -0.28, 0, f).y - 0.05);
  }
  if (!M.drop) { q(M.rifle, MQ.rifle); M.rifle.position.copy(M.fore[0].position).add(off(mA, 0, -0.28, 0.01, M.fore[0])).add(off(mA, 0, 0.03, 0.02 - 0.05 * M.back, M.rifle)); }
  if (two > 0.01 && !M.drop) { // the left hand reaches for the gun: shoulder, elbow and hand make a triangle
    const a = M.arm[1], f = M.fore[1], A = 0.3, B = 0.28; mD.copy(M.rifle.position).add(off(mA, 0, -0.03, 0.3, M.rifle)).sub(a.position); const D = Math.min(mD.length(), A + B - 0.003); mD.normalize();
    mE.copy(f.position).sub(a.position); mE.addScaledVector(mD, -mE.dot(mD)); if (mE.length() < 0.02) mE.set(0.2, -1, 0); mE.normalize();
    const ca = clamp((A * A + D * D - B * B) / (2 * A * D), -1, 1); mB.copy(mD).multiplyScalar(A * ca).addScaledVector(mE, A * Math.sqrt(1 - ca * ca)); // the elbow, from the shoulder
    mq.setFromUnitVectors(mDown, mC.copy(mB).normalize()); mq2.setFromUnitVectors(mDown, mC.copy(mD).multiplyScalar(D).sub(mB).normalize());
    a.quaternion.slerp(mq, two); f.quaternion.slerp(mq2, two); f.position.copy(a.position).add(off(mA, 0, -0.3, 0, a));
  }
  const up = (dying ? 0 : o[3]) - low; for (const m of M.g.children) if (m !== M.rifle || !M.drop) m.position.y += up; M.tall = headY + up + 0.2;
}
function mnTip(o, a, from) { mq.setFromAxisAngle(mX, a); for (const i of from) { mq2.set(o[i], o[i + 1], o[i + 2], o[i + 3]).premultiply(mq); o[i] = mq2.x; o[i + 1] = mq2.y; o[i + 2] = mq2.z; o[i + 3] = mq2.w; } } // leans parts forward (+) or back (-)
const MN_CHEST = [MQ.chest, MQ.head], MN_GUN = [MQ.arm0, MQ.fore0, MQ.arm1, MQ.fore1, MQ.rifle], MN_HEAD = [MQ.head];

/* ---------- Every frame ---------- */
const mnA = new Float32Array(60), mnB = new Float32Array(60);
function menAnimate(s, dt) {
  const M = s.mm, gy = groundY(s.pos.x, s.pos.z); if (!s.alive) return mnFall(s, dt, gy);
  s.g.position.set(s.pos.x, gy, s.pos.z); s.g.rotation.set(0, s.yaw, 0);
  const gone = Math.hypot(s.pos.x - M.x, s.pos.z - M.z); M.x = s.pos.x; M.z = s.pos.z; if (dt > 0 && gone < 1) M.v += (gone / dt - M.v) * (1 - Math.exp(-dt / 0.12)); // how fast he really goes
  M.t += dt; M.shot += dt; M.duck += dt;
  const fight = !!(s.target && s.seen) || s.role === 'mg'; if (M.loadIn > 0 && (M.loadIn -= dt) <= 0) M.load = M.loadFor; else if (M.load > 0) M.load -= dt;
  const calm = s.de && !s.alerted && mapMode === 'normandy', sea = mapMode === 'beach' && !s.de, water = sea ? beachDepth(s.pos.x, s.pos.z) : 0, pinned = sea && (s.role === 'cover' || (s.role === 'wade' && s.waitT > 0)), hiding = (s.role === 'hide' && !s.found) || pinned; // (at night, men who suspect nothing take it easy; your lost squad mates keep their heads down)
  const legs = s.moving > 0.2 && M.v > 0.12 ? (calm ? 'stroll' : 'go') : s.crouch && water < 0.45 ? 'kneel' : fight ? 'aim' : calm ? 'stand' : 'idle', up = hiding && legs !== 'go' ? 'hide' : legs === 'go' ? (water > 0.3 || (M.up === 'wade' && water > 0.15) ? 'wade' : 'go') : M.load > 0 ? 'reload' : fight || M.shot < 0.8 ? 'aim' : 'idle', key = legs + up;
  if (key !== M.want) { M.want = key; M.wantT = 0; } else M.wantT += dt; // (a change must last a moment, so nobody twitches)
  if (key !== M.key && (M.wantT > 0.09 || !M.key)) { const big = M.key && (legs === 'kneel') !== M.kneel; M.from.set(M.now); M.k = M.key ? 0 : 1; M.len = big ? 0.42 : 0.24; M.key = key; M.legs = legs; M.up = up; M.kneel = legs === 'kneel'; }
  // steps fit the ground he covers, so his boots don't slide
  const run = clamp((M.v - 1.6) / 1.1, 0, 1), stride = (1.26 + 0.74 * run) * Math.pow(Math.max(1, M.v / (1.2 + 1.33 * run)), 0.6); if (gone < 1) M.ph = (M.ph + gone / stride) % 1;
  if (s.far) return;
  if (M.legs === 'go') { mnAt('walk', M.ph, true, mnA); if (run > 0) { mnAt('run', M.ph, true, mnB); mnMix(mnA, 0, mnB, 0, run, mnA); }
    if (M.up === 'wade') { mnAt('idle', M.t / mnClip('idle').d, true, mnB); mnTip(mnB, 0.22, MN_CHEST); mnTip(mnB, -0.75 + 0.06 * Math.sin(M.ph * 12.57), MN_GUN); for (const i of MN_UP) mnA[i] = mnB[i]; } } // pushing through the water, rifle held up out of it
  else {
    if (M.legs === 'stroll') mnAt('stroll', M.ph, true, mnA); else if (M.legs === 'kneel' || M.legs === 'stand') mnAt(M.legs, 0, false, mnA); else mnAt(M.legs, M.legs === 'aim' ? 0 : M.t / mnClip('idle').d, true, mnA);
    if (M.up === 'reload') mnAt('reload', 1 - M.load / M.loadFor, false, mnB); else if (M.up === 'aim') mnAt('aim', Math.min(1, M.shot / 1.2), false, mnB); else mnAt('idle', M.t / mnClip('idle').d, true, mnB);
    if (M.up === 'hide') { mnTip(mnB, pinned ? 0.62 + 0.12 * Math.sin(M.t * 0.7) : 0.5, MN_CHEST); mnTip(mnB, -0.35, MN_HEAD); mnTip(mnB, -0.2, MN_GUN); } // hunched over, eyes up
    for (const i of MN_UP) mnA[i] = mnB[i];
    if (M.up === 'aim' && s.target) { const t = tpos(s.target), d = Math.hypot(t.x - s.pos.x, t.z - s.pos.z), a = -clamp((groundY(t.x, t.z) - gy) / Math.max(d, 3), -0.4, 0.4); mnTip(mnA, a * 0.5, MN_CHEST); mnTip(mnA, a, MN_GUN); } // up or down the slope
  }
  if (M.k < 1) { M.k = Math.min(1, M.k + dt / M.len); const e = M.k * M.k * (3 - 2 * M.k); mnMix(M.from, 0, mnA, 0, e, M.now); } else M.now.set(mnA);
  M.two += ((M.up === 'reload' ? 0 : 1) - M.two) * (1 - Math.exp(-dt * 9));
  // the gun kicks, and a close bullet makes him duck (these are added on top, so the pose underneath stays clean)
  mnB.set(M.now); M.back = M.shot < 0.6 ? Math.exp(-M.shot * 11) * M.kick : 0; if (M.back > 0.01) { mnTip(mnB, -0.05 * M.back, MN_CHEST); mnTip(mnB, -0.09 * M.back, MN_GUN); }
  if (M.duck > 0 && M.duck < 0.7) { const w = Math.sin(Math.min(1, M.duck / 0.16) * 1.571) * (1 - clamp((M.duck - 0.25) / 0.45, 0, 1)); mnTip(mnB, 0.42 * w, MN_CHEST); mnTip(mnB, 0.3 * w, MN_HEAD); mnTip(mnB, 0.5 * w, MN_GUN); }
  mnBody(M, mnB, M.two, false);
}
function menShot(s, mg) { // called when he fires
  const M = s.mm; if (!M) return; M.shot = 0; M.kick = mg ? 0.35 : 1; M.load = 0; if (mg) return;
  if (++M.shots >= (s.de ? 5 : 8) && s.fireT > 2.1) { M.shots = 0; M.loadIn = 0.45; M.loadFor = Math.min(mnClip('reload').d, s.fireT - 0.75); } // a clip is empty: he reloads in the pause he takes anyway
}
function menNearMiss(o, dir, far) { // your bullet went close by
  if (!MN.duck) return; for (const s of soldiers) { const M = s.mm; if (!M || !s.de || !s.alive || M.duck < 1.4) continue; mA.set(s.pos.x, groundY(s.pos.x, s.pos.z) + (s.crouch ? 0.9 : 1.3), s.pos.z).sub(o); const t = mA.dot(dir); if (t > 0 && t < far + 1.5 && mA.addScaledVector(dir, -t).length() < 1.3) M.duck = 0; }
}
function menMuzzle(s, out) { // where the flash belongs: the end of the gun he is really holding
  const M = s.mm; if (!M || s.far || M.up !== 'aim' || M.k < 0.6) return false; out.set(0, 0.05, 0.8).applyQuaternion(M.rifle.quaternion).add(M.rifle.position).applyQuaternion(s.g.quaternion).add(s.g.position); return true;
}

function menShellNear(x, z, r) { // a shell bursts: everyone near it ducks
  if (MN.duck) for (const s of soldiers) if (s.mm && s.alive && s.mm.duck > 1 && Math.hypot(s.pos.x - x, s.pos.z - z) < r) s.mm.duck = rand(-0.15, 0);
}

/* ---------- Falling ---------- */
const MN_FALLS = { fallA: { from: 0.34, kneel: 0.50, rate: 1.5 }, fallB: { from: 0, rate: 1 }, fallD: { from: 0.05, kneel: 0.42, rate: 1 } };
const mnSlope = (x, z, out) => out.set(groundY(x - 0.5, z) - groundY(x + 0.5, z), 1, groundY(x, z - 0.5) - groundY(x, z + 0.5)).normalize(); // which way the ground faces
function mnLie(s, k) { // where would this fall leave him?
  const c = mnClip(k), i = (c.n - 1) * 60; mq.set(c.f[i + 8], c.f[i + 9], c.f[i + 10], c.f[i + 11]); mA.set(0, 0.45, 0).applyQuaternion(mq); const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw), px = c.f[i], pz = c.f[i + 2], at = (x, z) => [s.pos.x + x * cy + z * sy, s.pos.z - x * sy + z * cy], [hx, hz] = at(px + mA.x, pz + mA.z), [lx, lz] = at(px - mA.x, pz - mA.z);
  let bad = 0; for (const [x, z] of [[hx, hz], [lx, lz]]) { bad += Math.max(0, Math.abs(groundY(x, z) - groundY(s.pos.x, s.pos.z)) - 0.35); if (gridAt(x, z) === 1) bad += 1; }
  return { k, bad, x: (hx + lx) / 2, z: (hz + lz) / 2, yaw: Math.atan2(hx - lx, hz - lz) };
}
function mnFall(s, dt, gy) {
  const M = s.mm;
  if (!M.dead) { // pick one of the falls that leaves him on clear ground
    M.dead = true; M.from.set(M.key ? M.now : mnAt('idle', 0, true, mnA)); const all = (MN.falls ? Object.keys(MN_FALLS).filter(k => !M.kneel || MN_FALLS[k].kneel) : ['fallD']).map(k => mnLie(s, k)).sort((a, b) => a.bad - b.bad), ok = all.filter(l => l.bad <= all[0].bad + 0.1);
    M.lie = pick(ok); const f = MN_FALLS[M.lie.k]; M.ft = M.kneel ? f.kneel : f.from; M.rate = f.rate / mnClip(M.lie.k).d; M.t = 0; M.back = 0; M.g.visible = true;
    M.tilt = new THREE.Quaternion().setFromUnitVectors(shUp, mnSlope(M.lie.x, M.lie.z, mA)); mA.set(M.lie.x - s.pos.x, 0, M.lie.z - s.pos.z).applyQuaternion(M.tilt); M.dy = groundY(M.lie.x, M.lie.z) - gy - mA.y;
    if (s.deadT >= 5) { for (let i = 0; i < 150 && !M.still; i++) mnFall(s, 1 / 15, gy); return; } // he fell before you got here: lying still already
  }
  s.deadT += dt; if (M.still) return; M.t += dt; M.ft = Math.min(1, M.ft + dt * M.rate);
  const e = clamp(M.t / 0.9, 0, 1), k = e * e * (3 - 2 * e); s.g.quaternion.setFromAxisAngle(shUp, s.yaw); mq.identity().slerp(M.tilt, k); s.g.quaternion.premultiply(mq); s.g.position.set(s.pos.x, gy + M.dy * k, s.pos.z); // he ends up lying along the slope
  mnAt(M.lie.k, M.ft, false, mnA); const w = Math.min(1, M.t / 0.22); mnMix(M.from, 0, mnA, 0, w * w * (3 - 2 * w), M.now);
  if (!M.drop && M.t > 0.28) { // the gun slips from his hand and lands flat
    const r = M.rifle; mA.set(0, 0, 1).applyQuaternion(r.quaternion); M.drop = { v: 0.4, q0: r.quaternion.clone(), q1: new THREE.Quaternion().setFromAxisAngle(shUp, Math.atan2(mA.x, mA.z)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 1.5)), y0: Math.max(0.1, r.position.y), x: rand(-0.5, -0.2), z: rand(0, 0.4) };
  }
  mnBody(M, M.now, 1 - w, true);
  if (M.drop && !M.drop.done) { const r = M.rifle, D = M.drop; D.v -= 9.8 * dt; r.position.y += D.v * dt; r.position.x += D.x * dt; r.position.z += D.z * dt; if (r.position.y <= 0.045) { r.position.y = 0.045; D.done = true; } r.quaternion.copy(D.q0).slerp(D.q1, D.done ? 1 : clamp(1 - (r.position.y - 0.045) / D.y0, 0, 1)); }
  M.down = M.tall < 0.75; if (M.ft >= 1 && M.drop && M.drop.done) mnRest(s);
}
function mnRest(s) { // he won't move again: melt him into one shape, which is much quicker to draw
  const M = s.mm, pos = [], nor = [], col = [], n3 = new THREE.Matrix3(); M.still = true;
  for (const m of M.g.children) { m.updateMatrix(); n3.getNormalMatrix(m.matrix); const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, N = g.index ? g.index.count : p.count;
    for (let j = 0; j < N; j++) { const i = g.index ? g.index.getX(j) : j; mA.fromBufferAttribute(p, i).applyMatrix4(m.matrix); pos.push(mA.x, mA.y, mA.z); mA.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); nor.push(mA.x, mA.y, mA.z); col.push(c.getX(i), c.getY(i), c.getZ(i)); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.userData.shared = true;
  const mat = M.body.material; M.g.clear(); const one = new THREE.Mesh(G, mat); one.userData.painted = true; M.g.add(one); MN_BODIES.push(G);
}
function menClear() { for (const g of MN_BODIES) g.dispose(); MN_BODIES.length = 0; } // a new level: let go of the old shapes
