/* =====================================================================
   THE SEELOW HEIGHTS BEFORE DAWN (Part 1): the barrage flashing on the clouds, searchlights as real beams with long shadows, wet mud,
   earth banks, trenches with timber, and a sunrise once the 88 is gone. Works together with the light above.
   Settings: CONFIG.light.seelow
   ===================================================================== */
const SN = ML.seelow, beOn = ML.on && SN.on;
const mlTone1 = v => { const k = (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14); return Math.pow(Math.min(1, Math.max(0, k)), 1 / 2.2); }; // (the same curve as in ML_TONE)
const BE_DIR = (() => { const h = SN.lightHeight * Math.PI / 180; return V(0.22 * Math.cos(h), Math.sin(h), 0.975 * Math.cos(h)).normalize(); })(); // the searchlights stand behind you in the east, and that is where the sun comes up too: one direction, so the shadows are worked out once
const ML_PLACES = {
  seelow: { map: 'city', set: { sun: 0, sunColor: [1, 1, 1], sky: SN.sky, skyColor: [0.42, 0.58, 1.05], haze: SN.haze, clouds: SN.clouds, brightness: SN.brightness, glare: 0, eyes: 0.35, men: 0.4 }, dir: () => BE_DIR, wide: 190, high: 116, mid: [0, 9, -140], box: [-200, -345, 400],
    haze: [[0.010, 0.013, 0.024], [0.05, 0.02, 0.008]], zenith: [0.003, 0.005, 0.013], glow: [0, 0, 0], disc: [0, 0, 0], cloudC: [0.030, 0.033, 0.046], stars: 1,
    kit: () => ({ x0: SL_BOX.x0, z0: SL_BOX.z0, nx: SL_BOX.x1 - SL_BOX.x0 + 1, nz: SL_BOX.z1 - SL_BOX.z0 + 1, group: GK_SL.group }), roots: () => volgaMapObjs },
};
// the sky in any direction (also mirrored in the water): haze, dark blue, smoke clouds, shell bursts and gun flashes that light the clouds, stars, the sun
const beBang = { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4(0, 0, 1, 0)) };
const ML_SKY = `
  uniform vec4 beB[6];
  float mlStar(vec3 v) { vec3 p = v * 95., i = floor(p), f = fract(p) - .5; float h = fract(sin(dot(i, vec3(127.1, 311.7, 74.7))) * 43758.5453); return step(.982, h) * smoothstep(.34, .05, length(f)) * (.25 + 20. * (h - .982) * 2.5); }
  vec3 mlSkyAt(vec3 v) { float y = max(v.y, 0.), k = max(dot(v, s), 0.); vec3 hz = mlHaze(v, s); float lit = smoothstep(-.5, .9, dot(v, mlHzD));
    vec3 c = mix(hz, zen, 1. - exp(-y * mix(7., 5.5, lit))) + glow * (.30 * pow(k, 10.) + .8 * pow(k, 200.));
    vec4 q = texture2D(cl, vec2(atan(v.x, v.z) / 6.28318 + .5 + t * .0003, y)); vec3 w = cloudC * mix(vec3(.50, .56, .66), vec3(1.02, .98, .92), q.g) * (1. + .5 * pow(k, 6.)) + mlHzB * lit * (1.2 - .5 * q.g) * exp(-y * 4.2) + glow * .5 * pow(k, 3.) * (1.1 - q.g);
    if (stars > .01) c += vec3(.75, .85, 1.) * mlStar(v) * smoothstep(.06, .4, y) * .5 * stars;
    c = mix(c, mix(hz, w, smoothstep(.01, .22, y)), q.r * .9);
    for (int i = 0; i < 6; i++) if (beB[i].w > .01) { float d = max(dot(v, beB[i].xyz), 0.); d *= d; d *= d; d *= d; c += vec3(1., .52, .20) * beB[i].w * (d * d * d * .55 + pow(d, 14.) * 1.5) * (.30 + 1.1 * q.r * (1.35 - q.g)) * exp(-y * 1.6); }
    return c + disc * smoothstep(.9994, .9997, k) * (1. - .6 * q.r); }`;
/*TAKE place*/
/*TAKE lamp*/
const beFlame = V();
function beRedAt() { let b = reds[0]; for (const r of reds) if (r.t > b.t) b = r; return beFlame.set(b.x, Math.max(6, b.y), b.z); }

/* ---------- Night, searchlights, first grey light, sunrise: everything that changes, once a frame ---------- */
const BE_SKY = { // [night, first grey light, sun up]: haze, low in the east, straight up, clouds, soft light and how much of it
  a: [[0.010, 0.013, 0.024], [0.060, 0.072, 0.098], [0.30, 0.285, 0.285]], b: [[0.012, 0.012, 0.018], [0.150, 0.110, 0.100], [1.15, 0.62, 0.30]], zen: [[0.003, 0.005, 0.013], [0.030, 0.045, 0.080], [0.16, 0.20, 0.29]],
  cloud: [[0.030, 0.033, 0.046], [0.080, 0.080, 0.095], [0.42, 0.34, 0.31]], sky: [[0.42, 0.56, 1.0], [0.52, 0.64, 1.0], [0.74, 0.80, 1.0]], much: [0.20, 0.70, 0.74],
};
const beAt = (l, t) => { const i = t < 1 ? 0 : 1, f = clamp(t - i, 0, 1), a = l[i], b = l[i + 1]; return typeof a === 'number' ? a + (b - a) * f : a.map((v, n) => v + (b[n] - v) * f); };
let beSun = 0, beLit = 0, beTime = 0;
function beBangs() { // the brightest shell bursts and gun flashes light up the sky behind them
  const e = camera.position, L = bFlashes.filter(f => f.t > 0 && f.s.position.distanceTo(e) > 90).sort((a, b) => b.t / b.life * b.s.scale.x - a.t / a.life * a.s.scale.x); let west = 0;
  beBang.value.forEach((v, i) => { const f = L[i]; if (!f) { v.w = 0; return; } T1.copy(f.s.position).sub(e); T1.y = Math.max(T1.y, 0) + 14; T1.normalize(); const k = f.t / f.life * f.s.scale.x / 26 * SN.barrage; v.set(T1.x, T1.y, T1.z, k); if (T1.z < 0) west += k; });
  return Math.min(1.6, west);
}
function beLight(dt) { // before the shadows and the picture
  const st = foot.stage, p = mlPlace, s = p.set, u = mlU; beTime += dt; const grey = clamp(foot.dawn / 0.25, 0, 1);
  if (st === 'won') beSun = Math.min(1, beSun + dt / SN.sunriseSecs * (foot.stageT > 1.2 ? 1 : 0)); else beSun = 0; const sun = gkSmooth(beSun), now = grey * (st === 'won' ? 1 : 0.9) + sun, z = camera.position.z;
  beLit = lights.k * (z > SLOPE_Z0 ? 1 : 1 - 0.5 * gkSmooth((SLOPE_Z0 - z) / 90)); const L = beLit * (0.97 + 0.03 * Math.sin(beTime * 1.7)), bang = beBangs();
  const S = SN.searchlight * L, D = SN.sun * sun, warm = [1.15, 0.52 + 0.20 * sun, 0.22 + 0.24 * sun]; u.mlSunC.value.setRGB(0.90 * S + warm[0] * D, 0.98 * S + warm[1] * D, 1.08 * S + warm[2] * D); s.men = Math.min(0.55, 0.6 * L + 0.5 * sun); mlMen.material.opacity = Math.max(0.01, s.men); s.glare = 0.35 * sun;
  s.skyColor = beAt(BE_SKY.sky, now); s.sky = beAt(BE_SKY.much, now) * SN.sky + 0.10 * L + 0.05 * bang; s.brightness = SN.brightness * (1 - 0.30 * sun); u.mlHazeD.value = SN.haze * (1 + SN.smoke * L + 0.4 * sun);
  const A = beAt(BE_SKY.a, now), B = beAt(BE_SKY.b, now), east = lights.on || L > 0.01 || grey > 0.05; u.mlHzD.value.set(0, 0, east ? 1 : -1); if (east) u.mlHzD.value.set(BE_DIR.x, 0, BE_DIR.z).normalize();
  p.haze[0] = [A[0] + 0.009 * L + 0.030 * bang, A[1] + 0.0105 * L + 0.014 * bang, A[2] + 0.013 * L + 0.006 * bang]; p.haze[1] = east ? [B[0] + 0.070 * L, B[1] + 0.078 * L, B[2] + 0.092 * L] : [0.05 + 0.50 * bang, 0.018 + 0.20 * bang, 0.007 + 0.06 * bang]; // (before the searchlights the west glows under the barrage; then the smoke behind you turns white)
  mlBg.setRGB(...p.haze[0].map(v => mlTone1(v) * 0.9));
  if (mlSky) { const q = mlSky.material.uniforms; q.zen.value.set(...beAt(BE_SKY.zen, now)); q.cloudC.value.set(...beAt(BE_SKY.cloud, now)); q.stars.value = Math.max(0, 1 - grey * 1.2 - L * 0.35); q.glow.value.set(0.05 * L + 1.5 * sun, 0.056 * L + 0.78 * sun, 0.068 * L + 0.30 * sun); q.disc.value.set(26 * sun, 13 * sun, 4.5 * sun); }
  for (const g of cityGlows) g.sp.material.opacity *= 0.4 * (1 - 0.8 * sun);
  for (const b of lights.beams) { b.lamp.scale.setScalar(7 + 2 * Math.sin(beTime * 2 + b.sway)); }
  if (st === 'won' && SN.watchSunrise && phase === 'foot' && foot.stageT > 2 && foot.stageT < 5.5 && !calmMotion()) { const w = Math.atan2(-BE_DIR.x, -BE_DIR.z), k = Math.min(1, dt * 1.6); foot.yaw += Math.atan2(Math.sin(w - foot.yaw), Math.cos(w - foot.yaw)) * k; foot.pitch += (0.10 - foot.pitch) * k; } // you turn to watch it come up
}

/* ---------- The searchlight beams: brightest in the middle, thinning out, with smoke drifting through ---------- */
const beBeamMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, t: mlU.mlTime, eye: mlU.mlEye, g: mlU.mlGrain },
  vertexShader: 'varying vec3 w, m; varying float a; void main() { vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; m = mat3(modelMatrix) * normal; a = -position.z / 420.; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: `varying vec3 w, m; varying float a; uniform float k, t; uniform vec3 eye; uniform sampler2D g;
    void main() { vec3 e = eye - w; float d = length(e), f = abs(dot(normalize(m), e / d)); float s = texture2D(g, vec2(w.x * .021 + w.y * .017, w.z * .008 + t * .006)).r, q = texture2D(g, vec2(w.x * .05 - t * .01, w.z * .02 + w.y * .04)).r;
      float c = k * f * sqrt(f) * (.095 * exp(-a * 6.) + .050 * exp(-a * 1.2)) * smoothstep(1., .55, a) * clamp(.8 + ((s * .6 + q * .4) - .73) * 2.6, .5, 1.25) * smoothstep(1., 9., d); gl_FragColor = vec4(vec3(.80, .89, 1.) * c * 7.0, 1.); }` });
function beBeams() { if (!beOn) return; const g = new THREE.CylinderGeometry(6.5, 0.55, 420, 18, 1, true); g.translate(0, 210, 0); g.rotateX(-Math.PI / 2); // (narrow at the lamp, wide far off; the old ones were the wrong way round)
  lights.beams.forEach((b, i) => { b.m.material.dispose(); b.m.material = beBeamMat(); b.m.geometry = g; b.m.renderOrder = 940; b.m.frustumCulled = false; b.m.userData.painted = true;
  b.m.rotation.x = [0.07, 0.17, 0.10, 0.26, 0.06, 0.20, 0.13, 0.08, 0.24, 0.11, 0.18, 0.07][i]; b.aim = [0.16, -0.05, 0.10, 0.20, -0.02, 0.06, -0.12, 0.05, -0.16, -0.05, -0.20, -0.12][i]; b.m.rotation.y = b.aim; }); }

/* ---------- The water: flooded fields, ditches and full shell holes mirror the sky, the flashes and the fires ---------- */
let beWaterM = null, beOldM = null, beMesh = null; const beF = { value: [[-11, 2.6, -32, 1.5], [22, 1.6, -79, 1], [-110, 3, -20, 1.6], [120, 3, 10, 1.6]].map(a => new THREE.Vector4(...a)) };
function beWater(on) {
  const m = beMesh || (beMesh = volgaMapObjs.find(o => o.isMesh && o.material.type === 'MeshPhongMaterial')); if (!m) return; beOldM = beOldM || m.material; m.userData.painted = true;
  if (!on) { m.material = beOldM; return; }
  if (!beWaterM) beWaterM = new THREE.ShaderMaterial({ uniforms: Object.assign({ fires: beF }, mlU), vertexShader: 'varying vec3 w; void main() { vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `
    varying vec3 w; uniform sampler2D cl, mlGrain; uniform vec4 fires[4]; uniform vec3 s, zen, glow, disc, cloudC, mlEye, mlSunC, mlSkyC, mlFlP, mlFlC; uniform float t, stars, mlExp, mlHazeD, mlFlW; ${ML_TONE}${ML_SKY}
    float g(vec2 q) { return texture2D(mlGrain, q).r; }
    vec3 lamp(vec3 r, vec3 at, vec3 c, float wide) { vec3 v = r - normalize(at - w); v.y *= .22; float k = dot(v, v); k /= wide; return c * (2.6 / (1. + k * k * 90000.) + .34 / (1. + k * 70. + k * k * 2500.)); }
    void main() {
      vec3 e = mlEye - w; float d = length(e); e /= d; vec2 q = w.xz; float T = t * .02;
      vec2 a = 1.2 * (vec2(g(q * .16 + T), g(q * .16 + .71 - T * .8)) - .73) + (d < 90. ? .8 * (vec2(g(q * .6 - T * 2.), g(q * .6 + .2 + T * 2.)) - .73) : vec2(0.));
      float calm = .55 / (1. + d * .007); vec3 n = normalize(vec3(a.x * .22 * calm, 1., a.y * .22 * calm)), r = reflect(-e, n); r.y = abs(r.y) + .004; r = normalize(r); // still water: only a breath of wind
      vec3 sk = mlSkyAt(r); if (r.z < 0.) { float b = atan(r.x, -r.z) * 9., h = 26. / max(40., w.z + 250.) + .02 * g(vec2(floor(b * 2.) * .173, .3)); sk = mix(sk, mlHaze(r, s) * .30, .85 * smoothstep(h + .02, h - .01, r.y)); } // the dark heights standing in it
      for (int i = 0; i < 4; i++) sk += lamp(r, fires[i].xyz, vec3(1., .34, .08) * fires[i].w * .30 * (.85 + .15 * sin(t * (5. + float(i)) + float(i) * 2.)), 1.);
      sk += lamp(r, w + s * 100., mlSunC * .5, 2.5) + (mlFlW > 100. ? lamp(r, mlFlP, mlFlC, 2.) : vec3(0.));
      float f = .05 + .95 * pow(1. - max(dot(e, n), 0.), 4.); vec3 mud = (mlSkyC + mlSunC * .22 + (mlFlW > 100. ? mlFlC * .12 : vec3(0.))) * vec3(.085, .070, .048);
      vec3 c = mix(mud, sk, f); c += mlSunC * .02 * smoothstep(.80, .90, g(q * .9)) * step(d, 60.);  // straw and scum afloat
      c = mix(mlHaze(-e, s), c * mlExp, exp(-pow(d * mlHazeD, 1.5))); gl_FragColor = vec4(mlTone(c), 1.);
    }` });
  const su = mlSky.material.uniforms; for (const k of ['cl', 's', 'zen', 'glow', 'disc', 'cloudC', 'stars', 't', 'beB']) beWaterM.uniforms[k] = su[k]; m.material = beWaterM;
}
// (part of the ground's colour) puddles and shining mud on the level parts of the valley
const beMud = `
    float pool = 0.; if (vMlP.y < 2.5 && dist < 110. && n.y > .955) { vec2 q = vMlP.xz; float g1 = texture2D(mlGrain, q * .052).r * .62 + texture2D(mlGrain, q * .27 + .4).r * .38, low = smoothstep(2.5, .6, vMlP.y) * smoothstep(.955, .99, n.y); pool = smoothstep(.768, .792, g1) * low * step(.01, BE_MUD) * smoothstep(110., 80., dist); float damp = smoothstep(.70, .77, g1) * low * BE_MUD * smoothstep(110., 80., dist); a *= 1. - .45 * damp; if (dist < 30.) n = normalize(n + (1. - pool) * (1. - dist / 30.) * (texture2D(mlGrain, q * .8).r - .73) * vec3(1.1, 0., -1.1) * BE_MUD); }`;
const beShine = `
    if (pool > .01) { vec3 r = reflect(-eye, normalize(vec3(n.x, 3., n.z))); float up = max(dot(eye, vec3(0., 1., 0.)), 0.), f = .04 + .96 * pow(1. - up, 5.); vec3 k = mlHaze(r, mlDir) * 1.15 + mlSkyC * .10 + mlSunC * sh * .5 * pow(max(dot(r, mlDir), 0.), 60.) + (fd < mlFlW ? mlFlC * .8 * pow(max(dot(r, f), 0.), 24.) : vec3(0.)); c = mix(c, c * .35 + k * f, pool); }`.replace(/\bf = \.04/, 'fr = .04').replace('k * f, pool', 'k * fr, pool');

/* ---------- Earth: banks that follow the walking map, heaps, parapets ---------- */
/*TAKE mound*/
function beGrid(P, C, nA, nB) { // a sheet of nA x nB corners
  const I = [], g = new THREE.BufferGeometry(); for (let i = 0; i < nA - 1; i++) for (let j = 0; j < nB - 1; j++) { const a = i * nB + j; I.push(a, a + 1, a + nB, a + 1, a + nB + 1, a + nB); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function beRidge(ax, az, bx, bz, w, h, base) { // a long heap of thrown-up earth from a to b
  const L = Math.hypot(bx - ax, bz - az), nA = Math.max(4, Math.round(L / 0.45)), nB = 9, P = [], C = [], ux = (bx - ax) / L, uz = (bz - az) / L;
  for (let i = 0; i < nA; i++) { const t = i / (nA - 1) * (L + 0.6) - 0.3, end = gkSmooth(Math.min(t + 0.3, L + 0.3 - t) / 0.7); for (let j = 0; j < nB; j++) { const q = j / (nB - 1) * 2 - 1, x0 = ax + ux * t, z0 = az + uz * t, n = gkNoise(x0 * 1.1 + j, z0 * 1.1 + 3), x = x0 - uz * q * w * (0.85 + 0.3 * n), z = z0 + ux * q * w * (0.85 + 0.3 * n), y = h * Math.pow(Math.cos(q * Math.PI / 2), 0.75) * (0.72 + 0.5 * n) * end, k = 0.72 + 0.45 * gkNoise(x * 3.1, z * 3.1);
    P.push(x, base(x, z) + y - 0.07, z); C.push(0.40 * k, 0.345 * k, 0.275 * k); } }
  const m = new THREE.Mesh(beGrid(P, C, nA, nB), snEarthMat); m.userData.painted = true; return m;
}
function beBanks(add) { // the walls of the sunken road and the gully (called while only they are on the walking map there)
  const S = 0.5, X0 = -26, Z0 = TOP_Z - 5, NX = 111, NZ = Math.round((SLOPE_Z0 + 9 - Z0) / S) + 1, D = new Float32Array(NX * NZ), at = (i, j) => j * NX + i;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * S, z = Z0 + j * S; D[at(i, j)] = z < TOP_Z - 1 || z > SLOPE_Z0 + 4 || [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]].some(([a, b]) => gridAt(x + a, z + b) !== 1) ? 0 : 99; } // how far from the nearest place you can walk
  const r2 = Math.SQRT2; for (let k = 0; k < 2; k++) { for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) D[at(i, j)] = Math.min(D[at(i, j)], D[at(i - 1, j)] + S, D[at(i, j - 1)] + S, D[at(i - 1, j - 1)] + S * r2, D[at(i + 1, j - 1)] + S * r2); for (let j = NZ - 2; j > 0; j--) for (let i = NX - 2; i > 0; i--) D[at(i, j)] = Math.min(D[at(i, j)], D[at(i + 1, j)] + S, D[at(i, j + 1)] + S, D[at(i + 1, j + 1)] + S * r2, D[at(i - 1, j + 1)] + S * r2); }
  for (let k = 0; k < 2; k++) { const B = D.slice(); for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) { const c = at(i, j); if (D[c] > 0) B[c] = (D[c] * 4 + D[c - 1] + D[c + 1] + D[c - NX] + D[c + NX]) / 8; } D.set(B); }
  const H = new Float32Array(NX * NZ), nv = V(), P = [], NR = [], C = [], I = [], id = new Int32Array(NX * NZ).fill(-1);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * S, z = Z0 + j * S, d0 = D[at(i, j)]; if (d0 <= 0 || d0 > 50) { H[at(i, j)] = -0.25; continue; } const rib = gkNoise(x / 1.6 + 20, z / 1.6), d = Math.max(0, d0 - 0.9 * rib * rib), top = 3.7 + 1.7 * gkNoise(x / 9 + 3, z / 9) + 0.6 * gkNoise(x / 2.4, z / 2.4 + 8);
    H[at(i, j)] = -0.1 + (0.8 * gkSmooth(d / 1) + (top - 0.8) * gkSmooth((d - 0.3) / 1.7)) * (1 - gkSmooth((d0 - 3) / 5.5)) * gkSmooth((x - X0) / 3) * gkSmooth((X0 + (NX - 1) * S - x) / 3) + 0.10 * gkNoise(x * 1.9, z * 1.9) * gkSmooth(d) - 0.3 * gkSmooth((d0 - 7) / 1.5); } // steep and washed out on the road side, easing back into the hillside behind
  const y = (i, j) => slopeY(Z0 + j * S) + H[at(i, j)], vert = (i, j) => { const c = at(i, j); if (id[c] >= 0) return id[c]; const x = X0 + i * S, z = Z0 + j * S, i0 = Math.max(0, i - 1), i1 = Math.min(NX - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(NZ - 1, j + 1); nv.set(y(i0, j) - y(i1, j), 2 * S, y(i, j0) - y(i, j1)).normalize(); P.push(x, y(i, j), z); NR.push(nv.x, nv.y, nv.z);
    const h = H[c], lay = 0.5 + 0.5 * Math.sin(h * 2.6 + 1.4 * gkNoise(x / 7, z / 7)), k = (0.66 + 0.34 * gkSmooth(h / 1.8)) * (0.80 + 0.32 * lay) * (0.88 + 0.24 * gkNoise(x * 1.1 + 5, z * 1.1)), grass = gkSmooth((nv.y - 0.70) / 0.2) * gkSmooth((D[c] - 1.4) / 1.2); C.push((0.415 + 0.05 * lay - 0.07 * grass) * k, (0.355 + 0.035 * lay + 0.005 * grass) * k, (0.28 + 0.01 * lay - 0.05 * grass) * k); return id[c] = P.length / 3 - 1; };
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const q = [D[at(i, j)], D[at(i + 1, j)], D[at(i, j + 1)], D[at(i + 1, j + 1)]]; if (Math.max(...q) <= 0 || Math.min(...q) > 9) continue; const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1); if ((i + j) % 2) I.push(a, c, b, b, c, d); else I.push(a, c, d, a, d, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NR, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = new THREE.Mesh(g, snEarthMat); m.userData.painted = true; add(m);
  const bits = []; for (let k = 0; k < 2200; k++) { const x = rand(X0 + 3, X0 + 52), z = rand(TOP_Z + 1, SLOPE_Z0 + 2), i = Math.round((x - X0) / S), j = Math.round((z - Z0) / S), d = D[at(i, j)], Y = y(i, j); if (d > 0.05 && d < 0.8) { const s = rand(0.08, 0.28); bits.push([tf(new THREE.DodecahedronGeometry(s, 0), x, Y + s * 0.2, z, rand(0, 3), rand(0, 3), 0, 1.3, 0.75, 1), pick(['#6d5a45', '#5b4a39', '#776a5a'])]); } else if (d > 1.5 && d < 2.4 && H[at(i, j)] > 3) bits.push([tf(new THREE.CylinderGeometry(0.012, 0.03, rand(0.6, 1.4), 4), x, Y - 0.25, z, rand(-0.9, 0.9), 0, rand(-0.9, 0.9)), '#2e241b']); } // clods and stones at the foot, roots hanging out
  const b = new THREE.Mesh(mergeColored(bits), tColorMat); b.userData.painted = true; add(b);
}
const beLogs = (x, y, z, w) => { const L = []; for (const [dy, dz, r] of [[0.2, -0.32, 0.22], [0.19, 0.2, 0.21], [0.56, -0.08, 0.2], [0.13, 0.62, 0.13]]) L.push([tf(new THREE.CylinderGeometry(r * 0.9, r, w * rand(0.92, 1.12), 9).rotateZ(Math.PI / 2), x + rand(-0.15, 0.15), y + dy, z + dz, 0, rand(-0.09, 0.09), rand(-0.03, 0.03)), pick(['#4a4036', '#554a3d', '#3f372e'])]); return L; }; // felled trunks across the road

/* ---------- Timber in the trenches ---------- */
function beTimber(add) {
  const L = [], wood = ['#584d40', '#4c4338', '#635748', '#433b31'], c = () => pick(wood);
  // the German trench: planks and posts along both sides, duckboards on the floor
  for (const T of [GTRENCH, COMM]) for (let i = 1; i < T.length; i++) { const [ax, az] = T[i - 1], [bx, bz] = T[i], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, ang = -Math.atan2(uz, ux), n = Math.floor(len / 1.9);
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n * len, fx = ax + ux * t, fz = az + uz * t, fy = groundY(fx, fz);
      if (fy > HEIGHTS - 0.8) continue; for (let b = 0; b < 4; b++) L.push([tf(new THREE.BoxGeometry(0.1, 0.05, 0.75), fx + ux * (b - 1.5) * 0.42, fy + 0.07, fz + uz * (b - 1.5) * 0.42, 0, ang + rand(-0.05, 0.05), 0), c()]);
      for (const s of [-1, 1]) { const off = d => [fx - uz * s * d, fz + ux * s * d], [qx, qz] = off(1.02); if (Math.min(lineDist(qx, qz, GTRENCH), lineDist(qx, qz, COMM)) < 0.92) continue;
        for (let r = 0; r < 4; r++) { if (Math.random() < 0.08) continue; const [x, z] = off(0.98 + r * 0.055); L.push([tf(new THREE.BoxGeometry(len / n + 0.06, 0.24, 0.05), x, HEIGHTS - 1.13 + r * 0.265, z, 0, ang, rand(-0.012, 0.012)), c()]); }
        const [px, pz] = off(0.93); L.push([tf(new THREE.CylinderGeometry(0.05, 0.06, 1.35, 6), px, HEIGHTS - 0.68, pz, rand(-0.04, 0.04), 0, rand(-0.04, 0.04)), '#4b3c2b']); } } }
  // your own trench: boards along the front, duckboards
  for (let x = -40; x < 40; x += 6) { for (let r = 0; r < 2; r++) L.push([tf(new THREE.BoxGeometry(4.4, 0.24, 0.05), x + 2.3, -0.26 + r * 0.26, TRENCH_Z - 1.72, 0, rand(-0.01, 0.01), rand(-0.01, 0.01)), c()]); for (const e of [0.4, 2.3, 4.2]) L.push([tf(new THREE.CylinderGeometry(0.05, 0.06, 1, 6), x + e, 0, TRENCH_Z - 1.66, rand(-0.05, 0.05), 0, rand(-0.05, 0.05)), '#4b3c2b']); }
  for (let x = -40; x < 40; x += 0.45) if (Math.abs((x + 400) % 13 - 6) > 1) L.push([tf(new THREE.BoxGeometry(0.12, 0.05, 1.1), x, groundY(x, TRENCH_Z) + 0.07, TRENCH_Z + 0.1, 0, rand(-0.05, 0.05), 0), c()]);
  const m = new THREE.Mesh(mergeColored(L), tColorMat); m.userData.painted = true; add(m);
}
function beDugout(add) { // a roof of logs under a heap of earth
  const L = []; for (let k = 0; k < 15; k++) L.push([tf(new THREE.CylinderGeometry(0.21, 0.23, 5.5, 9).rotateX(Math.PI / 2), -23.2 + k * 0.457, HEIGHTS + 0.62 + rand(-0.03, 0.03), -266), pick(['#4a4036', '#554a3d', '#3f372e'])]);
  for (const e of [-1, 1]) { L.push([tf(new THREE.CylinderGeometry(0.13, 0.14, 1.5, 8), -20 + e * 0.85, HEIGHTS + 0.1, -263.35), '#5a4934']); for (let r = 0; r < 3; r++) L.push([tf(new THREE.CylinderGeometry(0.17, 0.18, 2.5, 8).rotateZ(Math.PI / 2), -20 + e * 2.2, HEIGHTS - 0.02 + r * 0.3, -263.4), pick(['#554a3d', '#3f372e'])]); for (let r = 0; r < 3; r++) L.push([tf(new THREE.CylinderGeometry(0.17, 0.18, 5.2, 8).rotateX(Math.PI / 2), -20 + e * 3.35, HEIGHTS - 0.02 + r * 0.3, -266), pick(['#554a3d', '#3f372e'])]); }
  const m = new THREE.Mesh(mergeColored(L), tColorMat); m.userData.painted = true; add(m); const h = snMound(-20, -266.2, 3.9, 0.95, 2.9); h.position.y = HEIGHTS + 0.72; add(h);
}
