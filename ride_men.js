/* =====================================================================
   THE MEN WHO RIDE WITH YOU: in the landing craft at Omaha and in the plane before the jump. They keep their balance as it
   rolls, look about, duck when something bursts close by, stand and hook up one after another, and shuffle to the door.
   Uses the same body as manor_men.js. Looks only. Settings: CONFIG.men.rides
   ===================================================================== */
const RD_ON = () => MN.on && MN.rides, RQ = new THREE.Euler(), rdA = new Float32Array(60), rdB = new Float32Array(60);
let rdShake = 0;
function rdTurn(o, i, x, y = 0, z = 0) { mq2.setFromEuler(RQ.set(x, y, z, 'YXZ')); o[i] = mq2.x; o[i + 1] = mq2.y; o[i + 2] = mq2.z; o[i + 3] = mq2.w; }
function rdLook(o, y) { mq.setFromAxisAngle(shUp, y); mq2.set(o[12], o[13], o[14], o[15]).premultiply(mq); o[12] = mq2.x; o[13] = mq2.y; o[14] = mq2.z; o[15] = mq2.w; } // turns the head
function rdGlance(M, dt, span) { if (!span) M.lookTo = 0; else if ((M.lookT -= dt) <= 0) { M.lookT = rand(1.2, 5); M.lookTo = Math.random() < 0.45 ? 0 : rand(-span, span); } M.look += (M.lookTo - M.look) * (1 - Math.exp(-dt * 4)); return M.look; }
function rdBang() { const b = shake > rdShake + 0.25; rdShake = shake; return b; } // something just burst close by
function rdNeck(M, geo) { // a round neck, so nothing gapes when he bends his head right in front of you
  const p = geo.attributes.position, c = geo.attributes.color, col = [0.4, 0.28, 0.2]; let best = 9; for (let i = 0; i < p.count; i++) { const e = Math.abs(p.getY(i) - 1.56) + Math.abs(p.getX(i)) + Math.abs(p.getZ(i) - 0.11); if (e < best) { best = e; col[0] = c.getX(i); col[1] = c.getY(i); col[2] = c.getZ(i); } }
  const g = new THREE.CylinderGeometry(0.062, 0.07, 0.16, 9), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  const m = new THREE.Mesh(g, M.body.material); m.userData.painted = true; m.position.set(0, 1.47, -0.005); M.body.add(m);
}
function rdFresh(M) { Object.assign(M, { look: 0, lookT: rand(0, 3), lookTo: 0, duck: 9, key: '', k: 1, dead: false, t: rand(0, 9), two: 1, back: 0, drop: null, v: 0, sway: 0, walk: 0 }); M.g.visible = true; return M; }
function rdBlend(M, key, pose, dt, len) { // from one pose to the next without a jump
  if (key !== M.key) { M.from.set(M.now); M.k = M.key ? 0 : 1; M.key = key; M.len = len; }
  if (M.k < 1) { M.k = Math.min(1, M.k + dt / M.len); const e = M.k * M.k * (3 - 2 * M.k); mnMix(M.from, 0, pose, 0, e, M.now); } else M.now.set(pose);
}
function rdDuck(M, o, deep) { if (M.duck <= 0 || M.duck > 1.1) return; const w = Math.sin(Math.min(1, M.duck / 0.18) * 1.571) * (1 - clamp((M.duck - 0.45) / 0.65, 0, 1)); mnTip(o, 0.5 * w * deep, MN_CHEST); mnTip(o, 0.35 * w * deep, MN_HEAD); mnTip(o, 0.35 * w * deep, MN_GUN); }

/* ---------- The landing craft ---------- */
function boatMenReset() { for (const s of [...myBoat.men, myBoat.cox]) if (s && s.mm) { rdFresh(s.mm); s.mm.g.position.set(0, 0, 0); } }
function boatRig(s) { // (made again when the detailed shapes have arrived)
  if (s.mm && s.mm.src !== s.g.children[0].geometry) { s.g.remove(s.mm.g); s.mm = null; }
  if (!s.mm) { s.far = false; mnRig(s); s.mm.src = s.g.children[0].geometry; rdFresh(s.mm); rdNeck(s.mm, s.mm.src); s.mm.nerve = rand(0, 1); } return s.mm;
}
function boatMen(dt) {
  if (!RD_ON() || !myBoat.men || mapMode !== 'beach' || Math.hypot(camera.position.x - myBoat.g.position.x, camera.position.z - myBoat.g.position.z) > 60) return;
  const bang = rdBang(), A = rideEnd(), t = ride.t, roll = myBoat.g.rotation.z, pitch = myBoat.g.rotation.x, brace = !ride.grounded && t > A - 3, low = ride.mg || ride.grounded, jolt = ride.grounded ? Math.exp(-ride.groundT * 2.2) * Math.sin(Math.min(ride.groundT * 4.5, 3.14)) : 0;
  myBoat.men.forEach((s, n) => {
    const M = boatRig(s); M.t += dt; M.duck += dt; if (bang && M.duck > 1 && !(jolt > 0)) M.duck = -rand(0, 0.22);
    if (!s.alive) { boatFall(s, M, dt); return; }
    s.g.position.set(s.home.x, 0, s.home.z); s.g.rotation.set(0, Math.PI, 0);
    const kneel = ride.rampDown || (ride.mg && s.crouchB) ? 'kneel' : 'stand', sick = n === 5 && t > 10.5 && t < 16;
    mnAt(kneel === 'kneel' ? 'kneel' : 'idle', kneel === 'kneel' ? 0 : M.t / mnClip('idle').d, kneel !== 'kneel', rdA); if (kneel === 'kneel') { mnAt('idle', M.t / mnClip('idle').d, true, rdB); for (const i of MN_UP) rdA[i] = rdB[i]; }
    mnTip(rdA, -0.45 - 0.25 * M.nerve, MN_GUN);                                                         // rifles held close, muzzle up
    if (kneel === 'stand') { const b = 0.16 + (low ? 0.2 : 0) + (brace ? 0.18 : 0); for (const i of [MQ.thigh0, MQ.thigh1]) mnTip(rdA, -b * (i === MQ.thigh0 ? 1 : 0.6), [i]); mnTip(rdA, b * 0.9, [MQ.shin0, MQ.shin1]); } // soft knees
    if (low) { mnTip(rdA, 0.28 + 0.18 * M.nerve, MN_CHEST); mnTip(rdA, 0.12, MN_HEAD); mnTip(rdA, 0.15, MN_GUN); }
    if (brace) { mnTip(rdA, -0.12, MN_CHEST); } if (sick) { mnTip(rdA, 0.75 + 0.12 * Math.sin(M.t * 5), MN_CHEST); mnTip(rdA, 0.35, MN_HEAD); mnTip(rdA, 0.6, MN_GUN); }
    rdBlend(M, kneel + (low ? 'low' : '') + (brace ? 'brace' : '') + (sick ? 'sick' : ''), rdA, dt, 0.35 + 0.35 * M.nerve);
    rdB.set(M.now); rdLook(rdB, rdGlance(M, dt, sick ? 0 : low ? 0.5 : 0.95)); if (jolt) mnTip(rdB, 0.45 * jolt, MN_CHEST); rdDuck(M, rdB, 1); mnBody(M, rdB, 1, false);
    M.sway += (roll - M.sway) * (1 - Math.exp(-dt * (2 + 2 * M.nerve))); s.g.rotation.z = roll * 0.75 - M.sway * 0.35 + Math.sin(M.t * 0.9 + s.lean) * 0.012; s.g.rotation.x = -pitch * 0.7 - 0.1 * jolt; // the deck tilts, they stay nearly upright
  });
  const c = myBoat.cox, M = c && boatRig(c); if (!M) return; M.t += dt; M.duck += dt; if (bang && M.duck > 1) M.duck = -rand(0, 0.1); M.rifle.visible = M.shin[0].visible = M.shin[1].visible = M.foot[0].visible = M.foot[1].visible = false; // the coxswain, hands on the wheel, legs down inside the cabin
  mnAt('idle', M.t / mnClip('idle').d, true, rdA); const w = Math.sin(M.t * 0.8) * 0.18; rdTurn(rdA, MQ.arm0, -0.75 + w, 0, -0.1); rdTurn(rdA, MQ.arm1, -0.75 - w, 0, 0.1); rdTurn(rdA, MQ.fore0, -1.45 + w, 0, 0.1); rdTurn(rdA, MQ.fore1, -1.45 - w, 0, -0.1);
  rdBlend(M, 'wheel', rdA, dt, 0.3); rdB.set(M.now); rdLook(rdB, rdGlance(M, dt, 0.6)); rdDuck(M, rdB, 0.7); mnBody(M, rdB, 0, false); c.g.rotation.set(-pitch * 0.6, Math.PI, roll * 0.6);
}
function boatFall(s, M, dt) { // cut down as the ramp drops; he stays inside the boat
  if (!M.dead) { M.dead = true; const fit = Object.keys(MN_FALLS).map(k => { const c = mnClip(k), i = (c.n - 1) * 60; mq.set(c.f[i + 8], c.f[i + 9], c.f[i + 10], c.f[i + 11]); mA.set(0, 0.8, 0).applyQuaternion(mq); return { k, out: Math.max(Math.abs(s.home.x - c.f[i]), Math.abs(s.home.x - c.f[i] - mA.x)) }; }).sort((a, b) => a.out - b.out); M.fall = pick(fit.slice(0, 2)).k; if (M.key) M.from.set(M.now); else mnAt('idle', 0, true, M.from); M.ft = MN_FALLS[M.fall].from; M.t = s.deadT > 4 ? 9 : 0; if (M.t) M.ft = 1; }
  s.deadT += dt; M.ft = Math.min(1, M.ft + dt * MN_FALLS[M.fall].rate / mnClip(M.fall).d); mnAt(M.fall, M.ft, false, rdA); const k = Math.min(1, M.t / 0.22); mnMix(M.from, 0, rdA, 0, k * k * (3 - 2 * k), M.now); mnBody(M, M.now, 1 - k, true);
  s.g.position.set(s.home.x * 0.8, 0, s.home.z); s.g.rotation.set(0, Math.PI, 0); M.down = true;
  const r = M.rifle; if (!M.drop && M.t > 0.28) { mA.set(0, 0, 1).applyQuaternion(r.quaternion); M.drop = { v: 0.4, y0: Math.max(0.1, r.position.y), q0: r.quaternion.clone(), q1: new THREE.Quaternion().setFromAxisAngle(shUp, Math.atan2(mA.x, mA.z) * 0.3).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 1.5)) }; } // the rifle slips from his hands and lands flat on the deck
  const D = M.drop; if (D && !D.done) { D.v -= 9.8 * dt; r.position.y += D.v * dt; r.position.x *= Math.exp(-dt * 2); if (r.position.y <= 0.045 || M.t > 5) { r.position.y = 0.045; D.done = true; } r.quaternion.copy(D.q0).slerp(D.q1, D.done ? 1 : clamp(1 - (r.position.y - 0.045) / D.y0, 0, 1)); }
}

/* ---------- The plane ---------- */
function rdSeat(o, M, n) { // sitting on the bench: four ways of waiting
  const f = M.t; o[0] = 0; o[1] = 0.52; o[2] = 0; o[3] = 0; const jog = n % 3 === 0 ? Math.max(0, Math.sin(f * 11)) * 0.035 * (Math.sin(f * 0.5 + n) > 0 ? 1 : 0) : 0;
  rdTurn(o, MQ.hips, 0); for (const i of [0, 1]) { const q = i ? 1 : -1; rdTurn(o, MQ['thigh' + i], -1.5 - (i ? jog : 0), 0, q * 0.12); rdTurn(o, MQ['shin' + i], [0.06, -0.12, 0.16, 0.02][n % 4], 0, q * 0.03); rdTurn(o, MQ['foot' + i], i ? jog * 4 : 0, 0, 0); }
  const S = [[0.1, 0.05, -0.55, -1.0, 0.14], [0.5, 0.5, -0.95, -1.35, 0.42], [-0.1, -0.12, -0.35, -0.95, 0.3], [0.28, 0.35, -0.75, -1.75, 0.5]][n % 4], br = Math.sin(f * 1.6 + n) * 0.015; // chest, head, arm, forearm, hands in
  rdTurn(o, MQ.chest, S[0] + br); rdTurn(o, MQ.head, S[1]); for (const i of [0, 1]) { const q = i ? 1 : -1; rdTurn(o, MQ['arm' + i], S[2] + br, 0, q * 0.1); rdTurn(o, MQ['fore' + i], S[3], 0, -q * S[4]); }
  rdTurn(o, MQ.rifle, 0);
}
function rdStand(o, M, kind) { // on his feet: hooked up, checking the man in front, in the door, or going out
  o[0] = 0; o[1] = 0.8; o[2] = 0; o[3] = 0; rdTurn(o, MQ.hips, 0); rdTurn(o, MQ.rifle, 0); const f = M.t, d = kind === 'door', b = d ? 0.45 : 0.16;
  rdTurn(o, MQ.thigh0, -b * 1.2, 0, -0.07); rdTurn(o, MQ.shin0, b * 0.9); rdTurn(o, MQ.thigh1, -b * (d ? 0.2 : 0.8), 0, 0.07); rdTurn(o, MQ.shin1, b); rdTurn(o, MQ.foot0, 0); rdTurn(o, MQ.foot1, 0);
  rdTurn(o, MQ.chest, d ? 0.35 : 0.1); rdTurn(o, MQ.head, d ? 0.05 : 0.03);
  rdTurn(o, MQ.arm0, -0.45, 0, -0.12); rdTurn(o, MQ.fore0, -1.35, 0, 0.55);                                 // one hand on the reserve parachute
  if (kind === 'stand') { rdTurn(o, MQ.arm1, -0.45, 0, 0.12); rdTurn(o, MQ.fore1, -1.35, 0, -0.55); } else if (kind === 'point') { rdTurn(o, MQ.arm1, -1.35 + 0.12 * Math.sin(f * 7), 0, 0.35); rdTurn(o, MQ.fore1, -1.5 + 0.25 * Math.sin(f * 7), 0, 0.4); }
  else if (d) { rdTurn(o, MQ.arm0, -0.75, 0, -0.75); rdTurn(o, MQ.fore0, -1.2, 0, -0.5); rdTurn(o, MQ.arm1, -0.75, 0, 0.75); rdTurn(o, MQ.fore1, -1.2, 0, 0.5); } else if (kind === 'out') { rdTurn(o, MQ.arm1, -0.5, 0, 0.1); rdTurn(o, MQ.fore1, -1.6, 0, -0.6); rdTurn(o, MQ.chest, 0.4); rdTurn(o, MQ.head, 0.6); }
  else { rdTurn(o, MQ.arm1, -2.55 + 0.05 * Math.sin(f * 2), 0, 0.1); rdTurn(o, MQ.fore1, -2.95, 0, 0); if (kind === 'check') { const p = Math.sin(f * 6); rdTurn(o, MQ.arm0, -0.95 + 0.12 * p, 0, -0.05); rdTurn(o, MQ.fore0, -1.3 + 0.3 * p, 0, 0.1); rdTurn(o, MQ.head, 0.3); } } // left hand on the hooked line, the other going over the next man's pack
}
function planeRig(t) {
  const old = [t.g.children[0], t.armL, t.armR, t.thighL, t.thighR]; if (t.mm && t.mm.src !== old[0].geometry) { t.g.remove(t.mm.g); t.mm = null; } if (t.mm) return t.mm;
  const g = new THREE.Group(), mat = old[0].material, add = geo => { const m = new THREE.Mesh(geo, mat); m.userData.painted = true; g.add(m); return m; }, [head, body] = mnCut(old[0].geometry, 1.485), arm = t.armL.children[0].geometry, thigh = t.thighL.children[0].geometry, [shin, foot] = mnCut(t.shinL.children[0].geometry, -0.345), gun = new THREE.Object3D();
  t.mm = rdFresh({ g, src: old[0].geometry, body: add(body), head: add(head), arm: [add(arm), add(arm)], fore: [add(TG.fore), add(TG.fore)], thigh: [add(thigh), add(thigh)], shin: [add(shin), add(shin)], foot: [add(foot), add(foot)], rifle: gun, now: new Float32Array(60), from: new Float32Array(60), len: 0.3, nerve: rand(0, 1), x: 0, z: 0 });
  g.add(gun); for (const o of old) o.visible = false; t.g.add(g); rdNeck(t.mm, t.mm.src); return t.mm;
}
function planeMen(dt) { // after the game has put everyone in his place
  if (!RD_ON()) return; const bang = rdBang();
  const one = (t, kind, n) => {
    const M = planeRig(t), P = t.g.position, step = Math.hypot(P.x - M.x, P.z - M.z); M.x = P.x; M.z = P.z; M.t += dt; M.duck += dt; if (bang && M.duck > 1) M.duck = -rand(0, 0.25);
    const seat = kind === 'seat'; if (seat) { P.y = 0.03; rdSeat(rdA, M, n); } else rdStand(rdA, M, kind);
    if (dt > 0 && step < 0.5) M.v += (step / dt - M.v) * (1 - Math.exp(-dt / 0.15)); M.walk += (clamp(M.v / 0.5, 0, 1) - M.walk) * (1 - Math.exp(-dt * 8));
    if (!seat && kind !== 'out' && M.walk > 0.02) { M.ph = ((M.ph || 0) + step / 0.75) % 1; mnAt('walk', M.ph, true, rdB); for (let i = 32; i < 56; i += 4) { mq.set(rdA[i], rdA[i + 1], rdA[i + 2], rdA[i + 3]); mq2.set(rdB[i], rdB[i + 1], rdB[i + 2], rdB[i + 3]); mq.slerp(mq2, M.walk * 0.75); rdA[i] = mq.x; rdA[i + 1] = mq.y; rdA[i + 2] = mq.z; rdA[i + 3] = mq.w; } } // shuffling forward
    rdBlend(M, kind, rdA, dt, seat || kind === 'out' ? 0.25 : 0.55 + 0.45 * M.nerve); rdB.set(M.now); rdLook(rdB, rdGlance(M, dt, kind === 'out' || kind === 'check' ? 0 : seat ? 0.9 : 0.5));
    M.lu = (M.lu || 0) + (lurch - (M.lu || 0)) * (1 - Math.exp(-dt * 7)); if (M.lu > 0.01) mnTip(rdB, 0.35 * M.lu * Math.sin(M.t * 5 + n), MN_CHEST); rdDuck(M, rdB, seat ? 1 : 0.7); mnBody(M, rdB, 0, false);
  };
  for (const t of troopers) if (t.g.visible) one(t, t.out > 0 ? 'out' : mt < TL.standUp + t.slot * 0.07 ? 'seat' : t.slot - jumpedCount === 0 && mt >= TL.redLight ? 'door' : mt < TL.hookUp + t.slot * 0.06 ? 'stand' : mt > TL.checkEquipment && mt < TL.soundOff ? 'check' : 'hook', t.slot);
  one(jumpmaster, mt > TL.redLight ? 'point' : 'hook', 0);
}
