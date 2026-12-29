/* =====================================================================
   NEVADA'S RUN (upgrade step 4b). In the second wave USS Nevada casts off,
   swings round and steams down Battleship Row past Arizona's burning
   wreck, with you at your gun, until she runs aground at Hospital Point.
   Your aim is never moved for you: the ship turns under you. Plane waves,
   hits and scoring stay the same; planes and bombs meant for Nevada follow
   her. Settings are in CONFIG.nevadaRun.
   ===================================================================== */
const NV_WAY = [[318, 16], [372, 44], [392, 98], [352, 152], [262, 166], [130, 138], [0, 122], [-200, 112], [-430, 122], [-580, 158], [-700, 228], [-800, 318]]; // the way she steers: out into the harbour, round, and down the row
const nvSm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
function nvSail(V) { // the whole run worked out beforehand, a quarter of a second at a time: [x, z, heading, turning speed, speed]
  const dt = 0.25, piv = 15, out = []; let px = nvHome.x + piv, pz = 0, h = 0, w = 0, k = 0;
  for (let t = 0; t < 400; t += dt) {
    const v = V * nvSm(t / 16); const past = i => { const q = i ? NV_WAY[i - 1] : [nvHome.x, 0], g = NV_WAY[i]; return Math.hypot(g[0] - px, g[1] - pz) < 38 || (px - g[0]) * (g[0] - q[0]) + (pz - g[1]) * (g[1] - q[1]) > 0; }; while (k < NV_WAY.length - 1 && past(k)) k++;
    const g = NV_WAY[k]; let d = Math.atan2(g[1] - pz, g[0] - px) - h; d = Math.atan2(Math.sin(d), Math.cos(d)); w += (clamp(d * 0.35, -v / 78, v / 78) - w) * dt * 0.5; h += w * dt; px += Math.cos(h) * v * dt; pz += Math.sin(h) * v * dt;
    const x = px - Math.cos(h) * piv, z = pz - Math.sin(h) * piv + 32 * nvSm(t / 15); out.push([x, z, h, w, v]); // (first the tugs' work: she drifts clear of the quay)
    if (x + Math.cos(h) * 75 < NV_WAY[NV_WAY.length - 1][0] + 20) break; // (her bow is nearly at the shore)
  }
  return out;
}
function nvPlan() { let a = 5, b = 40; const want = Math.max(40, NV.ground - NV.start); for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (nvSail(m).length * 0.25 > want) a = m; else b = m; } nvRun.pts = nvSail(b); } // (as fast as it takes to get there on time)

/* ---------- Hospital Point: a low spit of land across the channel ---------- */
const NV_PT = { x: -868, z: 402, a: 98, b: 80 };
function nvLand(x, z) { const d = Math.hypot((x - NV_PT.x) / NV_PT.a, (z - NV_PT.z) / NV_PT.b); return NV.on && d < 0.93; }
if (NV.on) {
  const g = new THREE.CircleGeometry(1.25, 40), N = 9, P = [], C = [], I = [], c = new THREE.Color(), n = (x, z) => Math.sin(x * 0.11 + z * 0.07) * 0.5 + Math.sin(x * 0.047 - z * 0.13) * 0.5; g.dispose();
  for (let r = 0; r <= N; r++) for (let i = 0; i < 48; i++) { const a = i / 48 * 6.28318, k = r / N * 1.22, x = NV_PT.x + Math.cos(a) * k * NV_PT.a, z = NV_PT.z + Math.sin(a) * k * NV_PT.b, u = k + n(x, z) * 0.05, y = u < 0.7 ? 2.6 + n(x, z) * 0.3 : 2.6 - (u - 0.7) * 9.5; P.push(x, y, z); c.set(u < 0.74 ? (n(z, x) > 0.1 ? '#6f8450' : '#7f8c55') : u < 0.93 ? '#c3b288' : '#8a7a58'); C.push(c.r, c.g, c.b); if (r) { const p = (r - 1) * 48 + i, q = (r - 1) * 48 + (i + 1) % 48; I.push(p, q, p + 48, q, q + 48, p + 48); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I); G.computeVertexNormals(); if (G.attributes.normal.getY(200) < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; G.setIndex(I); G.computeVertexNormals(); }
  scene.add(new THREE.Mesh(G, new THREE.MeshLambertMaterial({ vertexColors: true })));
  const B = [], add = (w, h, d, x, y, z, col, ry = 0) => B.push([hTf(new THREE.BoxGeometry(w, h, d), NV_PT.x + x, y, NV_PT.z + z, 0, ry), col]); // the naval hospital: white wings, red roofs, open verandas
  for (const [x, z, w] of [[-26, -6, 46], [-40, 26, 38]]) { add(w, 7, 12, x, 6, z, '#e4e0d2'); add(w + 2, 0.5, 14.5, x, 9.7, z, '#9c4a34'); add(w - 4, 1.4, 8, x, 10.5, z, '#a5533b'); add(w - 10, 1, 3, x, 11.6, z, '#a5533b'); for (let i = 0; i < w / 4 - 1; i++) for (const y of [4.6, 7.6]) add(1.5, 1.7, 0.2, x - w / 2 + 3.5 + i * 4, y, z - 6.05, '#39444a'); }
  add(0.3, 15, 0.3, 8, 9, -18, '#e8e6da'); add(5, 2.6, 0.1, 10.6, 15, -18, '#b4473f');
  for (const [x, z] of [[-58, -28], [-50, -34], [-20, -30], [-66, 4], [-14, 34], [-64, 36], [-34, 46]]) { add(0.6, 8, 0.6, x, 6, z, '#6e5a42'); for (let i = 0; i < 6; i++) add(0.8, 0.12, 4.4, x + Math.sin(i * 1.05) * 1.7, 9.6 - (i % 2) * 0.4, z + Math.cos(i * 1.05) * 1.7, i % 2 ? '#3f6a34' : '#4f7a3c', i * 1.05); }
  scene.add(new THREE.Mesh(hMerge(B), new THREE.MeshLambertMaterial({ vertexColors: true })));
}

/* ---------- The water she pushes aside: foam round the hull, and the wake behind her ---------- */
const NV_W = 60; let nvWake = null, nvHull = null, nvMud = null;
function nvWater() {
  const mat = (vs, fs, u) => new THREE.ShaderMaterial({ uniforms: { ...plU, go: { value: 0 }, ...u }, transparent: true, depthWrite: false, vertexShader: vs, fragmentShader: `uniform float go; ${AT_WATER_FS} ${fs}` });
  { const g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NV_W + 1) * 6), 3)); g.setAttribute('w', new THREE.BufferAttribute(new Float32Array((NV_W + 1) * 6), 3)); for (let i = 0; i < NV_W; i++) { const a = i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2, a, a + 3, a + 1, a, a + 2, a + 3); } g.setIndex(I);
    nvWake = new THREE.Mesh(g, mat('attribute vec3 w; varying vec3 vP; varying vec4 vQ; void main() { vP = position; vQ = vec4(w, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      'void main() { float e = abs(vQ.x), k = vQ.y, h = texture2D(plGrain, vP.xz * .055).r, g = texture2D(plGrain, vP.xz * .013 + .3).r, m = smoothstep(.62, .1, e + (g - .5) * .5) * (1. - k), arm = smoothstep(.16, .0, abs(e - .86)) * .8, a = max(m, arm * smoothstep(1., .1, k)); a *= smoothstep(.28 + k * .35, .62 + k * .3, h + .25 * (1. - k)) * smoothstep(1., .7, k) * vQ.z; gl_FragColor = lit(clamp(a, 0., .85)); }')); }
  { const g = new THREE.PlaneGeometry(200, 90, 1, 1).rotateX(-Math.PI / 2); nvHull = new THREE.Mesh(g, mat('varying vec3 vP; varying vec4 vQ; void main() { vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vQ = vec4(position.x, position.z, 0., 0.); gl_Position = projectionMatrix * viewMatrix * p; }',
      `void main() { float x = vQ.x, z = abs(vQ.y), u = clamp((x - 37.) / 38., 0., 1.), w = x < -75. ? 9. : 12. * (1. - u * u), h = texture2D(plGrain, vec2(x * .035 + plTime * .10 * go, vQ.y * .07)).r, g = texture2D(plGrain, vP.xz * .02).r, back = 75. - x, d = z - w; if (back < -3.) discard;
        float side = smoothstep(2.2 + 5. * u + 3. * g, 0., d) * (.45 + .55 * u), L = 2. + back * .24, arm = smoothstep(1.2 + back * .035, 0., abs(z - L - (g - .5) * 5.)) * smoothstep(120., 10., back), a = max(side, arm) * smoothstep(.25, .6, h + .3 * u) * go * step(-1., d) * smoothstep(-100., -70., x); gl_FragColor = lit(clamp(a, 0., .9)); }`)); }
  nvMud = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: SOFT, color: '#5e4f33', transparent: true, opacity: 0, depthWrite: false }));
  for (const m of [nvWake, nvHull, nvMud]) { m.frustumCulled = false; m.renderOrder = 7; m.visible = false; scene.add(m); } nvMud.renderOrder = 6;
}
function nvWakeFill(dt) {
  const R = nvRun, g = nvWake.geometry, P = g.attributes.position.array, W = g.attributes.w.array, G = nevada.group, L = R.trail, sx = nevada.x + Math.cos(R.h) * -72, sz = nevada.z + Math.sin(R.h) * -72;
  for (const q of L) q[4] += dt; if (!L.length || (R.go > 0.3 && Math.hypot(L[0][0] - sx, L[0][1] - sz) > 8)) { L.unshift([sx, sz, R.h, clamp(R.go / 9, 0, 1), 0]); if (L.length > NV_W) L.pop(); }
  for (let i = 0; i <= NV_W; i++) { const q = i ? L[Math.min(i - 1, L.length - 1)] : [sx, sz, R.h, clamp(R.go / 9, 0, 1), 0], k = clamp(q[4] / 48, 0, 1), half = 9 + q[4] * 0.95, nx = -Math.sin(q[2]), nz = Math.cos(q[2]); for (const s of [0, 1]) { const a = (i * 2 + s) * 3, e = s ? 1 : -1; P[a] = q[0] + nx * half * e; P[a + 1] = 0.19; P[a + 2] = q[1] + nz * half * e; W[a] = e; W[a + 1] = k; W[a + 2] = q[3]; } }
  g.attributes.position.needsUpdate = g.attributes.w.needsUpdate = true; nvWake.visible = true;
  nvHull.position.set(nevada.x, 0.21, nevada.z); nvHull.rotation.y = G.rotation.y; nvHull.material.uniforms.go.value = clamp(R.go / 9, 0, 1); nvHull.visible = R.go > 0.2;
}

/* ---------- Every frame of the battle, before the planes move ---------- */
const nvA = V(), nvB = V(), nvLast = V();
function nvPlace() { // put the ship, your gun and everything aimed at her where they belong
  const G = nevada.group, ox = nevada.x, oz = nevada.z || 0; nvLast.copy(PLAYER); nevada.x = G.position.x; nevada.z = G.position.z; const turn = G.rotation.y - nvH; nvH = G.rotation.y; G.updateMatrixWorld(true); PLAYER.copy(GUN_LOCAL).applyMatrix4(G.matrixWorld); PLAYER.y -= G.position.y;
  const dx = nevada.x - ox, dz = nevada.z - oz, gx = PLAYER.x - nvLast.x, gz = PLAYER.z - nvLast.z;
  for (const p of planes) { if (p.ground || p.state !== 'fly') continue; const you = p.type === 'fighter' || p.fly; if (!you && p.target !== nevada) continue; for (let i = p.wi; i < p.wps.length; i++) { const q = p.wps[i].p; q.x += you ? gx : dx; q.z += you ? gz : dz; } }
  for (const o of ordnance) if (o.ship === nevada && o.to && !o.ground) { nvA.set(o.to.x - ox, 0, o.to.z - oz).applyAxisAngle(nvUp, turn); o.to.x = nevada.x + nvA.x; o.to.z = nevada.z + nvA.z; }
}
function nvTurn(v) { return nvH ? v.applyAxisAngle(nvUp, nvH) : v; } // from the ship's directions to the harbour's
function nvAim(s, v) { return s === nevada && nvRun.t > 0 ? nvTurn(v.set(v.x - s.x, v.y, v.z)).add(nvA.set(s.x, 0, s.z)) : v; } // a bomb meant for her deck, wherever she now lies
const nvBusy = () => NV.on && mission === 1 && waveIndex === 1 && !nevada.sunk && nvRun.on && !(nvRun.dry > 3); // (the wave doesn't end while she is still under way)
function nvSay(k, at, f) { if (!nvRun.said[k] && nvRun.t >= at) { nvRun.said[k] = true; f(); } }
function nvFrame(dt) {
  if (!NV.on || mission !== 1 || waveIndex !== 1 || !AT.on) return; const R = nvRun, G = nevada.group;
  if (!R.pts) nvPlan(); if (!nvWake) nvWater();
  if (waveTime < NV.start) return; if (!R.on) { R.on = true; for (const b of boats) if (b.z < 340) b.z = 340 + (b.z - 150) * 0.6; if (plSh) plSh.t2 = 0; } // (the small boats keep out of her way)
  R.k = nevada.sunk ? Math.max(0, R.k - dt / 4) : Math.min(1, R.k + dt); R.t += dt * R.k;
  const n = R.pts.length - 1, f = R.t / 0.25, i = Math.min(n, Math.floor(f)), a = R.pts[i], b = R.pts[Math.min(n, i + 1)], u = i < n ? f - i : 0, end = Math.max(0, R.t - n * 0.25), slide = 1.3 * (1 - Math.exp(-end / 1.3)), sp = b[4], h = a[2] + (b[2] - a[2]) * u, x = a[0] + (b[0] - a[0]) * u + Math.cos(h) * sp * slide, z = a[1] + (b[1] - a[1]) * u + Math.sin(h) * sp * slide;
  R.h = h; R.go = (a[4] + (b[4] - a[4]) * u) * (end > 0 ? Math.exp(-end / 1.3) : 1) * R.k; const w = (a[3] + (b[3] - a[3]) * u) * (end > 0 ? Math.exp(-end) : 1), up = 1 - Math.exp(-end / 1.3);
  G.position.x = x; G.position.z = z; G.rotation.y = -h; G.rotation.z = 0.013 * up; if (!nevada.sunk) G.rotation.x = -w * 0.22 + Math.sin(R.t * 0.8) * 0.003 * clamp(R.go / 9, 0, 1) + 0.02 * up; // she leans in the turns, and settles a little when aground
  nvPlace(); nvWakeFill(dt); const near = x => Math.abs(nevada.x - x) < 6;
  // what the crew says
  nvSay('off', 0.01, () => { msg("Nevada is casting off! She's making a run for the sea!", 3.5); callout("We're under way! Stay on that gun!", true); noise(2.6, 'lowpass', 190, 0.5); noise(2.2, 'lowpass', 150, 0.4, 0.3); });
  if (nevada.x < 95 && h > 2) nvSay('ari', 0, () => callout("There's Arizona... Dear God. Keep firing!", true));
  if (nevada.x < -130 && h > 2) nvSay('cheer', 0, () => callout('Hear that? The men in the water are cheering us!', true));
  if (nevada.x < -300 && h > 2) nvSay('chan', 0, () => callout("They want to sink us in the channel! Don't let them!", true));
  // near misses all round her (only for show)
  if (R.go > 5 && NV.nearMisses > 0 && (R.miss -= dt) <= 0) { R.miss = rand(3.2, 6.5) / NV.nearMisses; const s = Math.random() < 0.5 ? -1 : 1; nvTurn(nvA.set(rand(-60, 85), 0, s * rand(34, 75))).add(nvB.set(x, 0, z)); if (!atLand(nvA.x, nvA.z) && (nvA.z > 60 || nvA.x > 120)) { const d = nvA.distanceTo(PLAYER); waterColumn(nvA.clone(), rand(22, 38)); sndBoom(clamp(60 / d, 0.15, 0.6), false); shake = Math.max(shake, clamp(26 / d, 0, 0.5)); } }
  // steam up: smoke from her funnel, spray at the bow, embers when she passes the fires
  if ((R.fun -= dt) <= 0) { R.fun = 0.22 / DETAIL; nvA.set(2, 29, 0).applyMatrix4(G.matrixWorld); puff(smokePool, nvA, { life: rand(3.5, 5), s0: 5, s1: 24, color: '#3b3835', op: 0.5, vx: rand(1, 4), vy: rand(6, 9), vz: rand(-1, 1) }); }
  if (R.go > 3 && (R.bow -= dt) <= 0) { R.bow = 0.09 / DETAIL; for (const s of [-1, 1]) { nvA.set(rand(66, 73), 0.6, s * rand(1, 5)).applyMatrix4(G.matrixWorld); nvTurn(nvB.set(-1, 0, s * 3.5)); puff(atTrail, nvA, { life: rand(0.7, 1.3), s0: 1.2, s1: 4.5, color: '#eef4f4', op: 0.6, k: 1, vx: nvB.x + Math.cos(h) * R.go * 0.5, vy: rand(2, 4.2), vz: nvB.z + Math.sin(h) * R.go * 0.5, grav: 7 }); } }
  const da = Math.hypot(PLAYER.x - arizona.x, PLAYER.z - 40); if (da < 230 && (R.emb -= dt) <= 0) { R.emb = 0.10 / DETAIL; puff(glowPool, nvA.set(PLAYER.x + rand(-22, 22), PLAYER.y + rand(-3, 9), PLAYER.z - rand(4, 26)), { life: rand(1.4, 2.8), s0: 0.16, s1: 0.05, color: '#ff9a3a', vx: rand(1, 4), vy: rand(-0.5, 1.5), vz: rand(1, 4) }); if (Math.random() < 0.12) plBlast(nvB.set(arizona.x + 10, 20, 30), 34); } // (their light flickers over your tub)
  // aground
  if (end > 0) { R.dry += dt; if (!R.said.dry) { R.said.dry = true; shake = Math.max(shake, 1.5); noise(3.2, 'lowpass', 130, 0.8); noise(2.4, 'bandpass', 320, 0.25); msg("Nevada runs aground at Hospital Point. The channel stays open!", 4.5); callout("She's on the mud! She won't sink now. Keep at it!", true); for (let j = 0; j < 14; j++) { nvA.set(rand(45, 76), 0.5, rand(-12, 12)).applyMatrix4(G.matrixWorld); puff(smokePool, nvA, { life: rand(1.5, 2.8), s0: 3, s1: 11, color: '#8a7a58', op: 0.7, k: 1, vx: rand(-5, 5), vy: rand(3, 8), vz: rand(-5, 5), grav: 7 }); } }
    nvA.set(52, 0, 0).applyMatrix4(G.matrixWorld); nvMud.visible = true; nvMud.position.set(nvA.x, 0.16, nvA.z); nvMud.rotation.y = -h; nvMud.scale.set(120 * (0.4 + 0.6 * up), 1, 80 * (0.4 + 0.6 * up)); nvMud.material.opacity = 0.75 * nvSm(R.dry / 5); }
}
/* the shadows round your gun are only drawn every second frame: slide them along with the ship in between */
const nvM0 = new THREE.Matrix4(), nvS0 = new THREE.Matrix4(), nvM = new THREE.Matrix4();
function nvShade(fresh) { if (!nvRun.on) return; if (fresh) { nvM0.copy(plU.plM1.value); nvS0.copy(nevada.group.matrixWorld); } else plU.plM1.value.copy(nvM0).multiply(nvS0).multiply(nvM.copy(nevada.group.matrixWorld).invert()); }
/* the closing shot: from her stern, rising, with Hospital Point ahead of her */
function nvEnd() { const p = (x, y, z) => V(x, y, z).applyMatrix4(nevada.group.matrixWorld); return moveShot(p(-84, 26, 30), p(-150, 66, 120), p(-10, 14, 0), p(20, 8, 0)); }
