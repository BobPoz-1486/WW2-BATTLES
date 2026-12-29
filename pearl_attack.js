/* =====================================================================
   THE ATTACK (upgrade step 4). Zeros, Vals and Kates built from real
   shapes that lose wings and tails when shot down, torpedo tracks, water
   columns, billowing fire and smoke, thin glowing tracers, flak, and a
   much bigger Arizona explosion.
   Only the look changes: flight paths, hits, damage and scoring stay the
   same. All smoke is now drawn in one go instead of puff by puff.
   Settings are in CONFIG.attack.
   ===================================================================== */
const AT = { ...CONFIG.attack, on: CONFIG.attack.on && PL.on && PS.on };
const atv = Array.from({ length: 6 }, () => V()), atm = new THREE.Matrix4(), atq = new THREE.Quaternion(), ate = new THREE.Euler();
const atLand = (x, z) => terrainHeight(x, z) > 1 || (x > -1250 && x < 450 && z < -38 && z > -620); // Ford Island, or the big island

/* ---------- Building the planes: nose towards +z, in real metres ---------- */
const AT_KIND = {
  fighter: { // Mitsubishi Zero
    up: '#b9b795', low: '#b3b29a', cowl: '#15171b', cowlR: 0.60, nose: 4.15, cowlEnd: 3.0, cut: -2.3,
    body: [[3.0, 0, 0.55, 0.57], [2.0, 0.02, 0.54, 0.64], [1.0, 0.04, 0.50, 0.68], [0, 0.05, 0.46, 0.64], [-1.2, 0.09, 0.38, 0.52], [-2.3, 0.13, 0.29, 0.39], [-3.3, 0.18, 0.19, 0.27], [-4.2, 0.23, 0.09, 0.15], [-4.8, 0.26, 0.02, 0.04]],
    glass: [[1.62, 0.60, 0.30, 0.02], [1.25, 0.60, 0.36, 0.40], [0.7, 0.62, 0.37, 0.52], [0.1, 0.60, 0.36, 0.52], [-0.6, 0.55, 0.31, 0.42], [-1.35, 0.50, 0.20, 0.06]], men: [0.45],
    wing: [[0, 2.15, -0.55, -0.44, 0.34], [2.2, 2.0, -0.34, -0.24, 0.27], [4.1, 1.80, 0.0, -0.05, 0.18], [5.2, 1.62, 0.28, 0.06, 0.11], [5.75, 1.42, 0.55, 0.115, 0.07], [6.0, 1.10, 0.85, 0.14, 0.02]],
    tail: [[0, -3.25, -4.4, 0.26, 0.11], [1.5, -3.5, -4.35, 0.27, 0.08], [2.05, -3.72, -4.22, 0.275, 0.05], [2.25, -3.92, -4.08, 0.28, 0.01]], fin: [[0.2, -2.9, -4.75, 0, 0.12], [1.0, -3.55, -4.85, 0, 0.09], [1.55, -3.95, -4.75, 0, 0.06], [1.78, -4.25, -4.5, 0, 0.01]],
    mark: [4.25, 0.95, 0.52], side: [0.12, -1.75, 0.34], band: -2.75, prop: 1.5 },
  dive: { // Aichi D3A "Val": round wings and wheels that never fold away
    up: '#a6a796', low: '#a9aa9f', cowl: '#17191d', cowlR: 0.72, nose: 4.75, cowlEnd: 3.4, cut: -2.6,
    body: [[3.4, 0, 0.62, 0.64], [2.2, 0.02, 0.58, 0.72], [1.0, 0.04, 0.54, 0.74], [-0.2, 0.05, 0.49, 0.70], [-1.4, 0.08, 0.41, 0.58], [-2.6, 0.13, 0.31, 0.44], [-3.7, 0.18, 0.21, 0.31], [-4.7, 0.23, 0.10, 0.17], [-5.35, 0.26, 0.02, 0.05]],
    glass: [[2.2, 0.66, 0.30, 0.02], [1.8, 0.66, 0.38, 0.42], [1.2, 0.68, 0.39, 0.50], [0, 0.66, 0.38, 0.48], [-1.1, 0.60, 0.34, 0.42], [-1.6, 0.55, 0.24, 0.10]], men: [1.1, -0.7],
    wing: [[0, 2.35, -0.75, -0.50, 0.40], [2.4, 2.25, -0.55, -0.34, 0.33], [4.4, 1.95, -0.15, -0.12, 0.22], [5.9, 1.55, 0.18, 0.05, 0.13], [6.8, 1.15, 0.48, 0.15, 0.07], [7.18, 0.86, 0.70, 0.19, 0.02]],
    tail: [[0, -3.7, -5.0, 0.24, 0.13], [1.4, -3.95, -4.95, 0.24, 0.09], [2.1, -4.2, -4.8, 0.24, 0.05], [2.4, -4.45, -4.6, 0.24, 0.01]], fin: [[0.2, -2.4, -5.3, 0, 0.12], [0.75, -3.7, -5.4, 0, 0.10], [1.5, -4.3, -5.35, 0, 0.07], [1.9, -4.7, -5.05, 0, 0.01]],
    mark: [4.8, 0.85, 0.60], side: [0.12, -2.05, 0.38], band: -3.15, prop: 1.55, spats: 1 },
  torpedo: { // Nakajima B5N "Kate": three men under one long canopy
    up: '#3a4a30', low: '#9ba197', cowl: '#15171b', cowlR: 0.70, nose: 4.85, cowlEnd: 3.5, cut: -2.7,
    body: [[3.5, 0, 0.62, 0.64], [2.3, 0.02, 0.59, 0.71], [1.0, 0.04, 0.55, 0.74], [-0.3, 0.05, 0.50, 0.70], [-1.5, 0.08, 0.42, 0.58], [-2.7, 0.13, 0.32, 0.44], [-3.8, 0.18, 0.21, 0.31], [-4.8, 0.23, 0.10, 0.17], [-5.45, 0.26, 0.02, 0.05]],
    glass: [[2.35, 0.66, 0.30, 0.02], [1.95, 0.66, 0.38, 0.40], [1.3, 0.68, 0.39, 0.46], [-0.2, 0.66, 0.38, 0.44], [-1.6, 0.58, 0.33, 0.36], [-2.15, 0.50, 0.22, 0.08]], men: [1.3, 0.1, -1.3],
    wing: [[0, 2.35, -0.85, -0.50, 0.38], [2.5, 2.2, -0.60, -0.42, 0.31], [5.0, 1.75, -0.12, -0.12, 0.20], [6.7, 1.42, 0.22, 0.09, 0.12], [7.45, 1.15, 0.48, 0.18, 0.06], [7.75, 0.92, 0.70, 0.215, 0.02]],
    tail: [[0, -3.8, -5.1, 0.24, 0.13], [1.8, -4.05, -5.05, 0.25, 0.09], [2.6, -4.3, -4.9, 0.26, 0.05], [2.9, -4.55, -4.75, 0.26, 0.01]], fin: [[0.2, -3.3, -5.4, 0, 0.12], [1.0, -4.0, -5.5, 0, 0.09], [1.65, -4.45, -5.4, 0, 0.06], [1.95, -4.75, -5.15, 0, 0.01]],
    mark: [5.3, 0.75, 0.66], side: [0.12, -2.15, 0.40], band: -3.25, prop: 1.6 },
};
AT_KIND.level = AT_KIND.torpedo;
const atPlain = 0, atSkin = 1, atGlass = 2, atCowl = 3; // (what the surface is: read by the paint below)
function atSurf(B, rows, closed, col, k, both = false) { // a smooth skin through rows of points
  const n = rows[0].length, m = rows.length, N = rows.map(r => r.map(() => [0, 0, 0])), F = []; let out = 0; const mid = rows.map(r => [0, 1, 2].map(c => r.reduce((s, p) => s + p[c], 0) / n));
  const tri = (a, b, c) => { const [p, q, r] = [a, b, c].map(([i, j]) => rows[i][j]), u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const [i, j] of [a, b, c]) for (let x = 0; x < 3; x++) N[i][j][x] += w[x]; const o = mid[a[0]]; out += w[0] * (p[0] - o[0]) + w[1] * (p[1] - o[1]) + w[2] * (p[2] - o[2]); F.push([a, b, c]); };
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < (closed ? n : n - 1); j++) { const l = (j + 1) % n; tri([i, j], [i, l], [i + 1, l]); tri([i, j], [i + 1, l], [i + 1, j]); }
  for (const r of N) for (const v of r) { const l = Math.hypot(...v) || 1; for (let x = 0; x < 3; x++) v[x] /= l * (out < 0 ? -1 : 1); }
  for (const f of F) { const g = out < 0 ? [f[0], f[2], f[1]] : f; B.raw(g.map(([i, j]) => rows[i][j]), g.map(([i, j]) => N[i][j]), col, k); if (both) { const h = [g[0], g[2], g[1]]; B.raw(h.map(([i, j]) => rows[i][j]), h.map(([i, j]) => N[i][j].map(x => -x)), col, k); } }
}
function atCap(B, ring, d, col, k) { const c = [0, 1, 2].map(x => ring.reduce((s, p) => s + p[x], 0) / ring.length); for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], u = [a[0] - c[0], a[1] - c[1], a[2] - c[2]], v = [b[0] - c[0], b[1] - c[1], b[2] - c[2]], w = (u[1] * v[2] - u[2] * v[1]) * d[0] + (u[2] * v[0] - u[0] * v[2]) * d[1] + (u[0] * v[1] - u[1] * v[0]) * d[2]; B.raw(w > 0 ? [c, a, b] : [c, b, a], [d, d, d], col, k); } }
const AT_FOIL = [[1, 0.03], [0.62, 0.62], [0.28, 1], [0.08, 0.66], [0, 0], [0.08, -0.38], [0.3, -0.52], [0.65, -0.32], [1, -0.03]];
const atFoil = (S, s, up) => S.map(([x, a, b, y, t]) => AT_FOIL.map(([c, h]) => up ? [h * t * 0.62, x, a + (b - a) * c] : [s * x, y + h * t * 0.62, a + (b - a) * c]));
const atHull = (R, n = 14) => R.map(([z, y, rx, ry]) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832; return [Math.cos(a) * rx, y + Math.sin(a) * ry, z]; }));
const atGeo = {};
function atBuild(type) {
  if (atGeo[type]) return atGeo[type]; const K = AT_KIND[type], B = psBench(true), body = K.body.filter(r => r[0] >= K.cut), aft = K.body.filter(r => r[0] <= K.cut), torn = '#1a1714', r = K.cowlR, w = K.wing;
  B.part(0); atSurf(B, atHull([[K.nose, 0, r * 0.70, r * 0.70], [K.nose - 0.05, 0, r * 0.86, r * 0.86], [K.nose - 0.25, 0, r * 0.98, r * 0.98], [K.nose - 0.7, 0, r, r], [K.cowlEnd, 0, r * 0.97, r * 0.97]], 18), true, K.cowl, atCowl); atCap(B, atHull([[K.nose - 0.12, 0, r * 0.72, r * 0.72]], 18)[0], [0, 0, 1], '#3a3c3e', atCowl); atCap(B, atHull([[K.cowlEnd, 0, r * 0.97, r * 0.97]], 18)[0], [0, 0, -1], torn, atPlain);
  B.bar([0, 0, K.nose - 0.15], [0, 0, K.nose + 0.28], 0.17, 0.15, 10, '#7d8082', atPlain); B.bar([0, 0, K.nose + 0.28], [0, 0, K.nose + 0.5], 0.15, 0.03, 10, '#7d8082', atPlain);
  atSurf(B, atHull(body), true, K.up, atSkin); atCap(B, atHull([body[body.length - 1]])[0], [0, 0, -1], torn, atPlain);
  for (const s of [-1, 1]) { atSurf(B, atFoil(w.slice(0, 2), s), true, K.up, atSkin); atCap(B, atFoil([w[1]], s)[0], [s, 0, 0], torn, atPlain); B.bar([s * 0.38, -0.34, K.cowlEnd - 0.05], [s * 0.52, -0.42, K.cowlEnd - 0.55], 0.07, 0.06, 6, '#4b3a30', atPlain); }
  if (K.spats) for (const s of [-1, 1]) { const x = s * 1.85, ring = ([y, z, rx, rz]) => Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.2832, c = Math.cos(a); return [x + Math.sin(a) * rx, y, z + c * rz * (c < 0 ? 1.5 : 1)]; }); atSurf(B, [[-0.38, 1.35, 0.14, 0.36], [-0.8, 1.42, 0.13, 0.30], [-1.1, 1.45, 0.17, 0.42], [-1.42, 1.45, 0.17, 0.42], [-1.62, 1.45, 0.10, 0.26]].map(ring), true, K.up, atSkin); B.bar([x - 0.07, -1.52, 1.45], [x + 0.07, -1.52, 1.45], 0.27, 0.27, 12, '#141414', atPlain, 0.8); B.box(s * 3.3, -0.62, 1.55, 1.7, 0.03, 0.12, K.low, atPlain); B.box(s * 3.3, -0.62, 1.38, 1.7, 0.03, 0.07, K.low, atPlain); for (const u of [2.7, 3.9]) B.bar([s * u, -0.4, 1.5], [s * u, -0.6, 1.5], 0.03, 0.03, 4, K.low, atPlain); }
  for (const z of K.men) { const y = K.glass[2][1]; B.drum(0, y - 0.06, z, 0.15, 0.17, '#4a3626', atPlain, 0.14, 8); B.drum(0, y + 0.11, z, 0.115, 0.20, '#5a4128', atPlain, 0.07, 8); B.box(0, y + 0.16, z + 0.10, 0.12, 0.06, 0.03, '#1b1b1b', atPlain); } // pilot and crew in leather helmets
  atSurf(B, K.glass.map(([z, y, rx, h]) => Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [Math.cos(a) * rx, y - 0.05 + Math.sin(a) * h, z]; })), false, '#8fb0c0', atGlass);
  { const z = K.glass[K.glass.length - 1][0], y = K.glass[1][1]; B.bar([0, y + 0.3, z + 0.2], [0, y + 0.95, z - 0.1], 0.03, 0.012, 5, '#40443c', atPlain); }
  if (K.men.length > 1) B.bar([0, 0.98, K.men[K.men.length - 1] - 0.5], [0, 1.16, K.men[K.men.length - 1] - 1.35], 0.025, 0.02, 5, '#1b1b1b', atPlain); // the rear gun
  if (type === 'fighter') for (const s of [-1, 1]) B.bar([s * 2.05, -0.22, 1.95], [s * 2.05, -0.22, 2.4], 0.04, 0.03, 6, '#1b1b1b', atPlain);
  for (const [p, s] of [[1, 1], [2, -1]]) { B.part(p); atSurf(B, atFoil(w.slice(1), s), true, K.up, atSkin); atCap(B, atFoil([w[1]], s)[0], [-s, 0, 0], torn, atPlain); const q = w[w.length - 2]; B.bar([s * q[0], q[3], q[1] - 0.1], [s * q[0], q[3], q[1] + 0.05], 0.05, 0.03, 5, s > 0 ? '#b0201c' : '#1f7a4a', atPlain); }
  B.part(3); atSurf(B, atHull(aft), true, K.up, atSkin); atCap(B, atHull([aft[0]])[0], [0, 0, 1], torn, atPlain); for (const s of [-1, 1]) atSurf(B, atFoil(K.tail, s), true, K.up, atSkin); atSurf(B, atFoil(K.fin, 1, true), true, K.up, atSkin);
  const g = B.done(); g.boundingSphere.radius = 9; return atGeo[type] = g;
}
const atHook = function (sh) { // paint: the red suns, panel lines, exhaust stains, bullet holes and fire
  plPatch(sh, false); Object.assign(sh.uniforms, psU, this.userData.u);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 psK; uniform vec4 atShow; varying vec3 vAtP, vAtN; varying float vAtK;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAtP = position; vAtN = normal; vAtK = psK.x; if ((psK.y < .5 ? atShow.x : psK.y < 1.5 ? atShow.y : psK.y < 2.5 ? atShow.z : atShow.w) < .5) transformed = vec3(0.);');
  sh.fragmentShader = sh.fragmentShader.replace('.035 * pow(max(dot(n, h), 0.), 22.)', '(vAtK > 1.5 ? .55 : .11) * pow(max(dot(n, h), 0.), vAtK > 1.5 ? 60. : 26.)')
    .replace('#include <common>', '#include <common>\nvarying vec3 vAtP, vAtN; varying float vAtK; uniform sampler2D psGrain; uniform vec3 atLow, atMark, atSide, atBandC; uniform vec2 atBand; uniform float atDmg, atBurn, psT;')
    .replace('#include <color_fragment>', `#include <color_fragment>
    vec3 atEmit = vec3(0.), q = vAtP, m = vAtN; float px = max(length(fwidth(q)), .001), near = 1. - smoothstep(.03, .16, px), g1 = texture2D(psGrain, vec2(q.x + q.y * .7, q.z) * .21).r, g2 = texture2D(psGrain, vec2(q.x - q.y, q.z) * 1.3 + .3).r, ax = abs(q.x);
    if (vAtK > .5 && vAtK < 1.5) {
      vec3 c = mix(atLow, diffuseColor.rgb, smoothstep(-.42, -.18, m.y + (g1 - .5) * .25)); c *= .86 + .28 * g1;
      float red = 0., e = px * .7; if (ax > 1.3) red = 1. - smoothstep(atMark.z - e, atMark.z + e, length(vec2(ax - atMark.x, q.z - atMark.y))); else if (abs(m.x) > .3) red = 1. - smoothstep(atSide.z - e, atSide.z + e, length(vec2(q.y - atSide.x, q.z - atSide.y)));
      if (ax < .5 && q.y < .62 && atBand.y > .5) { float b = 1. - smoothstep(.13, .13 + e, abs(q.z - atBand.x)); if (atBand.y > 1.5) b = max(b, 1. - smoothstep(.13, .13 + e, abs(q.z - atBand.x + .5))); c = mix(c, atBandC, b); }
      c = mix(c, vec3(.60, .055, .06) * (.85 + .3 * g1), red);
      float ln = ax > .75 ? min(abs(fract(ax / .92) - .5) * .92, abs(fract((q.z + .2) / .74) - .5) * .74) : abs(fract(q.z / .82) - .5) * .82; c *= 1. - .34 * near * (1. - smoothstep(.008, .008 + max(.018, px), ln)); // plates
      c = mix(c, vec3(.52, .53, .52), .7 * near * smoothstep(.80, .86, g2 + .05 * smoothstep(1., 2., q.z))); // chipped to bare metal
      c *= 1. - .55 * smoothstep(3.2, 1.2, q.z) * smoothstep(-2.5, 1.6, q.z) * smoothstep(.75, .35, ax) * smoothstep(.15, -.25, q.y) * (.5 + g1);  // exhaust
      float hole = smoothstep(.80 - .10 * atDmg, .84 - .10 * atDmg, texture2D(psGrain, vec2(q.x * .9 + q.y, q.z * .9) * 1.15 + .13).r) * .85 * step(.05, atDmg); c = mix(c, vec3(.03), hole); c *= 1. - .55 * atDmg * smoothstep(.35, .7, g1);
      diffuseColor.rgb = c;
    } else if (vAtK > 1.5 && vAtK < 2.5) { // canopy: many small panes
      float fr = min(abs(fract(q.z / .46) - .5) * .46, abs(ax - .22)); vec3 r = normalize(reflect(normalize(vPlP - plEye), normalize(vPlN))); vec3 c = mix(vec3(.10, .13, .14), vec3(.62, .74, .84), smoothstep(-.1, .7, r.y) * .75); diffuseColor.rgb = mix(c, vec3(.33, .36, .29), 1. - smoothstep(.022, .022 + px, fr));
    } else if (vAtK > 2.5) { if (m.z > .95) { float a = atan(q.y, q.x) * 9. / 6.2832, d = length(q.xy); diffuseColor.rgb *= d < .2 ? 1.6 : .35 + 1.3 * step(.25, abs(fract(a) - .5)) * (.7 + .3 * sin(d * 120.) * near); } else { diffuseColor.rgb *= .8 + .5 * g1; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.4), .5 * near * smoothstep(.72, .8, g2)); } }
    if (atBurn > .01) { float f = texture2D(psGrain, vec2(q.x + q.y, q.z * .5 + psT * 1.7) * .5).r, z = smoothstep(-2.5, 1.5, q.z) * smoothstep(1.9, .5, ax); atEmit = atBurn * z * mix(vec3(.9, .18, .02), vec3(1., .62, .2), f) * smoothstep(.42, .7, f) * 1.4; diffuseColor.rgb *= 1. - .8 * atBurn * z; }`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += atEmit;');
};
function atMat(type) {
  const K = AT_KIND[type], m = new THREE.MeshLambertMaterial({ vertexColors: true }), c = x => { const q = new THREE.Color(x); return V(q.r, q.g, q.b); }; m.extensions = { derivatives: true };
  m.userData.u = { atShow: { value: new THREE.Vector4(1, 1, 1, 1) }, atLow: { value: c(K.low) }, atMark: { value: V(...K.mark) }, atSide: { value: V(...K.side) }, atBand: { value: new THREE.Vector2(K.band, 1) }, atBandC: { value: V(0.6, 0.05, 0.05) }, atDmg: { value: 0 }, atBurn: { value: 0 } };
  m.onBeforeCompile = atHook; m.customProgramCacheKey = () => 'attack'; return m;
}
let atPropMat = null; const atFree = { fighter: [], dive: [], torpedo: [], level: [] };
function atPropDisc() { // the turning propeller: three soft blades melting into a disc
  if (atPropMat) return atPropMat; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64); g.fillStyle = 'rgba(40,42,44,.16)'; g.beginPath(); g.arc(0, 0, 62, 0, 7); g.fill();
  for (let b = 0; b < 3; b++) for (let i = 0; i < 26; i++) { g.save(); g.rotate(b * 2.0944 - i * 0.030); g.fillStyle = `rgba(30,32,34,${0.075 * (1 - i / 26)})`; g.beginPath(); g.ellipse(33, 0, 30, 5, 0, 0, 7); g.fill(); g.restore(); } g.strokeStyle = 'rgba(170,40,30,.30)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.stroke();
  return atPropMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
}
function atBombGeo(k) { // torpedo, or a bomb with fins
  if (atGeo['b' + k]) return atGeo['b' + k]; const B = psBench(true), t = k === 'torpedo', L = t ? 2.6 : k === 'level' ? 1.2 : 0.85, r = t ? 0.225 : k === 'level' ? 0.21 : 0.16, c = t ? '#5d6468' : '#6d716a';
  B.bar([0, 0, -L], [0, 0, -L * 0.45], r * 0.3, r, 12, c, atPlain); B.bar([0, 0, -L * 0.45], [0, 0, L * 0.72], r, r, 12, c, atPlain); B.bar([0, 0, L * 0.72], [0, 0, L * 0.92], r, r * 0.7, 12, t ? '#a08a52' : c, atPlain); B.bar([0, 0, L * 0.92], [0, 0, L], r * 0.7, r * 0.1, 12, t ? '#a08a52' : c, atPlain);
  for (const [x, y] of [[1, 0], [0, 1]]) B.box(0, y ? -r * 1.7 : -0.015, -L * 0.86, x ? r * 3.4 : 0.03, y ? r * 3.4 : 0.03, L * 0.22, t ? '#8a6a44' : c, atPlain); return atGeo['b' + k] = B.done();
}
const atPlainMat = new THREE.MeshLambertMaterial({ vertexColors: true });
function atPlane(type) { // stands in for the old simple plane; planes that have left are used again
  let g = atFree[type].find(q => !q.parent); const K = AT_KIND[type];
  if (!g) { g = new THREE.Group(); const m = new THREE.Mesh(atBuild(type), atMat(type)); g.add(m); const p = new THREE.Mesh(G('atdisc', () => new THREE.PlaneGeometry(2, 2)), atPropDisc()); p.scale.setScalar(K.prop); p.position.z = K.nose + 0.2; g.add(p); if (type !== 'fighter') { const b = new THREE.Mesh(atBombGeo(type), atPlainMat); b.position.set(0, type === 'torpedo' ? -1.0 : -0.98, type === 'torpedo' ? 0.5 : 1.0); g.add(b); } g.userData = { type, u: m.material.userData.u, prop: p }; atFree[type].push(g); }
  const u = g.userData.u; u.atShow.value.set(1, 1, 1, 1); u.atDmg.value = u.atBurn.value = 0; u.atBand.value.y = pick([0, 1, 1, 2]); u.atBandC.value.set(...pick([[0.6, 0.05, 0.05], [0.12, 0.2, 0.42], [0.85, 0.84, 0.78]])); for (const c of g.children) c.visible = true; g.userData.prop.visible = true;
  geoCache.torp = atBombGeo('torpedo'); geoCache.bomb = atBombGeo('dive'); scene.add(g); return g;
}

/* ---------- Coming apart ---------- */
const atBits = [], atChunks = [], atLater = [], atBurns = []; const atSoon = (t, f) => atLater.push({ t, f });
function atBit(p, part) { // a wing or tail that has come off and tumbles down on its own
  const K = AT_KIND[p.mesh.userData.type]; let b = atBits.find(q => !q.live); if (!b) { if (atBits.length >= 10) b = atBits.reduce((a, q) => q.t > a.t ? q : a); else { b = { g: new THREE.Group(), m: new THREE.Mesh(), mats: {} }; b.g.add(b.m); atBits.push(b); } }
  const type = p.mesh.userData.type, mat = b.mats[type] || (b.mats[type] = atMat(type)), s = part === 1 ? 1 : -1, w = K.wing; b.m.geometry = atBuild(type); b.m.material = mat; const u = mat.userData.u, from = p.mesh.userData.u; u.atShow.value.set(0, part === 1 ? 1 : 0, part === 2 ? 1 : 0, part === 3 ? 1 : 0); u.atDmg.value = 0.45; u.atBurn.value = 0.5; u.atBand.value.copy(from.atBand.value); u.atBandC.value.copy(from.atBandC.value);
  const c = part === 3 ? atv[0].set(0, 0.3, K.cut - 1.4) : atv[0].set(s * (w[1][0] + w[4][0]) / 2, w[2][3], 0.9); b.m.position.copy(c).negate(); p.mesh.updateMatrixWorld(); b.g.position.copy(c); p.mesh.localToWorld(b.g.position); b.g.quaternion.copy(p.mesh.quaternion);
  b.v = V().copy(p.dir).multiplyScalar(p.cfg.speed * rand(0.55, 0.8)).add(atv[1].set(part === 3 ? rand(-6, 6) : s * rand(9, 16), rand(6, 14), 0).applyQuaternion(p.mesh.quaternion)); b.spin = V(rand(-3, 3), rand(-2, 2), part === 3 ? rand(-3, 3) : -s * rand(4, 8)); b.t = 0; b.s = 0; b.live = true; scene.add(b.g);
}
function atBreak(p) { // shot down: how does this one go?
  const u = p.mesh.userData.u; if (!u) return; const r = Math.random(), S = u.atShow.value; u.atBurn.value = 1; p.mesh.userData.prop.visible = r < 0.3;
  for (let i = 0; i < 10; i++) puff(glowPool, p.pos, { life: rand(0.5, 1.2), s0: 1.1, s1: 0.2, color: '#ffc36a', vx: p.dir.x * 40 + rand(-30, 30), vy: rand(-10, 30), vz: p.dir.z * 40 + rand(-30, 30), grav: 25 }); throwDebris(p.pos, Math.round(5 * DETAIL), 5); if (!AT.breakUp) return;
  const wing = () => { const s = Math.random() < 0.5 ? 1 : 2; atBit(p, s); if (s === 1) S.y = 0; else S.z = 0; p.spin = (s === 1 ? 1 : -1) * rand(4.5, 7.5); }, tail = () => { atBit(p, 3); S.w = 0; };
  if (p.armed && r < 0.4) { atExplode(p.pos, 13); wing(); tail(); } // (his own bomb goes off)
  else if (r < 0.55) wing(); else if (r < 0.75) tail(); 
}
function atCrash(p) { // into the harbour, or onto the island
  const x = p.pos.x, z = p.pos.z, at = atv[2].set(x, 0, z).clone(); if (atLand(x, z)) { at.y = 5; explosion(at, 12); for (let i = 0; i < 7; i++) puff(smokePool, at, { life: rand(2, 4), s0: 4, s1: 16, color: '#7a6248', op: 0.7, vx: rand(-14, 14), vy: rand(2, 9), vz: rand(-14, 14) }); }
  else { atColumn(at, 24); explosion(at, 9); } atBurns.push({ p: at.clone(), t: 0, left: rand(9, 16) }); if (atBurns.length > 7) atBurns.shift(); throwDebris(at, Math.round(8 * DETAIL), 8);
}

/* ---------- Bursts, water and fire: what each one is made of ---------- */
function atExplode(pos, size) {
  puff(glowPool, pos, { life: 0.16, s0: size * 1.6, s1: size * 3.4, color: '#ffe2a8' });
  for (let i = 0; i < 7; i++) { const a = rand(0, 6.28), v = size * rand(0.25, 0.75); puff(smokePool, atv[0].copy(pos).add(atv[1].set(Math.cos(a), rand(0, 0.9), Math.sin(a)).multiplyScalar(size * 0.28)), { life: rand(1.5, 3), s0: size * 0.55, s1: size * rand(1.5, 2.2), color: '#2b2622', op: 0.95, hot: rand(1.2, 1.8), vx: Math.cos(a) * v, vy: size * rand(0.25, 0.8), vz: Math.sin(a) * v }); }
  for (let i = 0; i < 3; i++) puff(smokePool, pos, { life: rand(4, 7), s0: size * 0.7, s1: size * 3.2, color: '#2f2b27', op: 0.75, hot: 0.4, vx: rand(1, 4), vy: rand(4, 9), vz: rand(-3, 3) });
  for (let i = 0; i < Math.round(12 * DETAIL); i++) puff(glowPool, pos, { life: rand(0.5, 1.3), s0: Math.max(0.5, size * 0.07), s1: 0.15, color: '#ffc46a', vx: rand(-1, 1) * size * 2.6, vy: rand(0.3, 2) * size * 1.7, vz: rand(-1, 1) * size * 2.6, grav: 30 });
  throwDebris(pos, Math.round((size > 15 ? 9 : 4) * DETAIL), size); if (size > 13) for (let i = 0; i < 3; i++) atChunk(pos, size * 2);
}
function atColumn(pos, h) { // a torpedo or near miss throws up a white pillar, muddy at the foot
  h *= AT.columns; const g = 13, v0 = Math.sqrt(2 * g * h), n = Math.round(24 * DETAIL); 
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; puff(smokePool, atv[0].set(pos.x + rand(-1, 1) * h * 0.05, 0.5, pos.z + rand(-1, 1) * h * 0.05), { life: rand(3.0, 4.2) * Math.sqrt(h / 40), s0: h * 0.17, s1: h * (0.62 - 0.26 * k), color: k < 0.3 ? '#a3a090' : '#eef3f3', op: 0.95, k: 1, vx: rand(-1, 1) * h * 0.05, vy: v0 * (0.22 + 0.80 * k), vz: rand(-1, 1) * h * 0.05, grav: g }); }
  for (let i = 0; i < Math.round(9 * DETAIL); i++) { const a = rand(0, 6.28), v = h * rand(0.22, 0.42); puff(smokePool, atv[0].set(pos.x, 1, pos.z), { life: rand(2, 3.2), s0: h * 0.16, s1: h * 0.46, color: '#dfe5e3', op: 0.8, k: 1, vx: Math.cos(a) * v, vy: rand(0.05, 0.16) * h, vz: Math.sin(a) * v, grav: h * 0.12 }); }
  for (let i = 0; i < 2; i++) puff(smokePool, atv[0].set(pos.x, h * 0.35, pos.z), { life: rand(4, 6), s0: h * 0.4, s1: h * 1.1, color: '#e4eaea', op: 0.26, k: 1, vx: 2.5, vy: 1 }); atFoam(pos.x, pos.z, h * 0.62, 14, 0);
}
function atSplash(pos, size) {
  for (let i = 0; i < 9; i++) { const a = rand(0, 6.28); puff(smokePool, atv[0].set(pos.x, 0.3, pos.z), { life: rand(0.9, 1.6), s0: size * 0.22, s1: size * 0.8, color: '#edf3f3', op: 0.9, k: 1, vx: Math.cos(a) * size * 0.25, vy: size * rand(0.7, 1.9), vz: Math.sin(a) * size * 0.25, grav: size * 1.7 }); } atFoam(pos.x, pos.z, size * 0.8, 7, 0);
}
function atFlame(p, b) { if (Math.random() < AT.fire) puff(glowPool, atv[0].set(p.x + rand(-4, 4) * b, p.y + rand(-1, 1.5), p.z + rand(-3, 3) * b), { life: rand(0.5, 1), s0: 6.5 * b, s1: 8.5 * b, color: '#ff9a3c', vx: rand(0, 2), vy: rand(5, 9) * b }); if (Math.random() < 0.3) puff(glowPool, p, { life: rand(1.5, 3), s0: 0.45 * b, s1: 0.2, color: '#ffb45a', vx: rand(1, 6), vy: rand(8, 18), vz: rand(-3, 3), grav: 2 }); }
function atFlak(pos) {
  puff(glowPool, pos, { life: 0.12, s0: 7, s1: 15, color: '#ffd68a' }); for (let i = 0; i < 3; i++) puff(smokePool, atv[0].copy(pos).add(atv[1].set(rand(-3, 3), rand(-3, 3), rand(-3, 3))), { life: rand(4, 7), s0: 5, s1: rand(13, 22), color: '#17171a', op: 0.92, hot: 0.5, vx: 2.2, vy: rand(-0.5, 1) });
  for (let i = 0; i < 4; i++) puff(glowPool, pos, { life: 0.35, s0: 0.7, s1: 0.2, color: '#ffcf80', vx: rand(-70, 70), vy: rand(-50, 70), vz: rand(-70, 70), grav: 10 });
}
function atChunk(pos, size) { // a burning lump that draws a trail of smoke through the air
  if (atChunks.length > 18) atChunks.shift(); const a = rand(0, 6.28), v = size * rand(0.5, 1.2); atChunks.push({ p: pos.clone(), v: V(Math.cos(a) * v, size * rand(0.8, 1.7), Math.sin(a) * v), t: 0, s: clamp(size * 0.03, 0.5, 2.4) });
}
function atMega(pos, k) { // a whole magazine goes up
  k *= AT.arizona; const D = DETAIL; plBlast(pos, 80 * k); const at = pos.clone();
  puff(glowPool, pos, { life: 0.4, s0: 150 * k, s1: 420 * k, color: '#ffe6b4' }); puff(glowPool, pos, { life: 1.4, s0: 90 * k, s1: 260 * k, color: '#ff9a45', vy: 30 });
  for (let i = 0; i < Math.round(26 * D); i++) { const a = rand(0, 6.28), u = Math.random(), r = (1 - u * 0.6) * rand(8, 26) * k; puff(smokePool, atv[0].copy(pos).add(atv[1].set(Math.cos(a) * 10 * k, u * 30 * k, Math.sin(a) * 7 * k)), { life: rand(3.2, 6), s0: 26 * k, s1: rand(70, 115) * k, color: '#221d1a', op: 0.97, hold: 1, hot: rand(1.7, 2.6), vx: Math.cos(a) * r, vy: (14 + u * 62) * k, vz: Math.sin(a) * r }); }
  for (let i = 0; i < Math.round(20 * D); i++) puff(smokePool, atv[0].copy(pos).add(atv[1].set(rand(-14, 14) * k, rand(0, 20), rand(-9, 9) * k)), { life: rand(10, 17), s0: 34 * k, s1: rand(120, 190) * k, color: '#1a1715', op: 0.94, hold: 1, hot: rand(0.4, 1), vx: rand(-4, 10), vy: rand(16, 62) * k, vz: rand(-9, 9) });
  for (let i = 0; i < Math.round(16 * D); i++) { const a = i / 16 / D * 6.28, v = rand(38, 58) * k; puff(smokePool, atv[0].set(pos.x + Math.cos(a) * 20, 3, pos.z + Math.sin(a) * 16), { life: rand(2, 3.4), s0: 9 * k, s1: 44 * k, color: '#b9b3a6', op: 0.7, k: 1, vx: Math.cos(a) * v, vy: rand(2, 7), vz: Math.sin(a) * v }); } // the shock rolls out over the water
  for (let i = 0; i < Math.round(46 * D); i++) puff(glowPool, pos, { life: rand(1.2, 3), s0: rand(0.8, 2), s1: 0.3, color: '#ffc87a', vx: rand(-1, 1) * 100, vy: rand(30, 130), vz: rand(-1, 1) * 100, grav: 38 });
  for (let i = 0; i < 9; i++) atChunk(at, rand(40, 72)); atFoam(pos.x, pos.z, 300 * k, 3.2, 1); atFoam(pos.x, pos.z, 90 * k, 14, 0); throwDebris(pos, Math.round(34 * D), 27 * k);
  for (const t of [0.9, 1.7, 2.9, 4.6, 7]) atSoon(t, () => { atExplode(atv[4].set(at.x + rand(-28, 28), at.y + rand(-3, 8), at.z + rand(-7, 7)), rand(14, 24) * k); sndBoom(0.6, true); shake = Math.max(shake, 0.8); });
  if (mission === 1) for (let i = 0; i < 12; i++) atSoon(rand(2.6, 9), () => { const x = PLAYER.x + rand(-60, 110), z = PLAYER.z + rand(22, 120); atSplash(atv[4].set(x, 0, z), rand(3, 9)); }); // bits of her come down all round you
}

/* ---------- Foam on the water, and the torpedo tracks ---------- */
const AT_FOAMS = 24, atFoams = [], atTracks = []; let atFoamMesh = null, atTime = 0;
function atFoam(x, z, r, life, kind) { if (atLand(x, z)) return; if (atFoams.length >= AT_FOAMS) atFoams.shift(); atFoams.push({ x, z, r, life, kind, t: 0 }); }
const AT_WATER_FS = `uniform sampler2D plGrain; uniform float plTime, plHz, plExp, plSmk, atTime; uniform vec3 plEye, plSun, plSunC, plSkyC; varying vec3 vP; varying vec4 vQ; ${PL_TONE}
  vec4 lit(float a) { vec3 e = vP - plEye; float d = length(e); vec3 c = vec3(.66, .72, .70) * (plSunC * (.12 + plSun.y) + plSkyC) * plExp; a *= exp(-pow(d * plHz, 1.35)); return vec4(plTone(c), a); }`;
function atTrack(x, z) {
  let q = atTracks.find(q => q.dead); if (!q) { const g = new THREE.BufferGeometry(), P = [], I = []; for (let i = 0; i <= 24; i++) { P.push(i / 24, 0, -1, i / 24, 0, 1); if (i) { const a = i * 2 - 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2, a, a + 3, a + 1, a, a + 2, a + 3); } } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const u = { ...plU, a: { value: new THREE.Vector2() }, b: { value: new THREE.Vector2() }, late: { value: 0 }, life: { value: AT.trackSeconds } };
    q = { u, m: new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `uniform vec2 a, b; uniform float late; uniform vec3 plEye; varying vec3 vP; varying vec4 vQ; void main() { float L = max(length(b - a), .01), age = late + L * (1. - position.x) / 24.; vec2 d = (b - a) / L, n = vec2(-d.y, d.x), c = mix(a, b, position.x); float D = distance(plEye, vec3(c.x, 0., c.y)), wide = min(.0024 * D * D / max(plEye.y, 4.), 6.5); vec2 p = c + n * position.z * max(.8 + min(age, 16.) * .17, wide); // (seen from low down it still shows)
 vP = vec3(p.x, .22, p.y); vQ = vec4(position.z, age, L * position.x, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      fragmentShader: `uniform float life; ${AT_WATER_FS} void main() { float g = texture2D(plGrain, vec2(vQ.z * .06, vQ.x * .22)).r, h = texture2D(plGrain, vec2(vQ.z * .31, vQ.x * .7 + plTime * .05)).r, k = vQ.y / life; float a = smoothstep(1., .45, abs(vQ.x) + (h - .5) * .7) * (.55 + .6 * g) * smoothstep(1., .25, k) * smoothstep(0., .5, vQ.y) * (.35 + .75 * smoothstep(.30 + k * .3, .55 + k * .3, h + .3 * (1. - k))) * 1.25; gl_FragColor = lit(clamp(a, 0., .92)); }` })) }; q.m.frustumCulled = false; q.m.renderOrder = 7; atTracks.push(q); }
  q.dead = false; q.t = 0; q.end = false; q.u.a.value.set(x, z); q.u.b.value.set(x, z); q.u.late.value = 0; scene.add(q.m); return q;
}
function atFoamBuild() {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iF', new THREE.InstancedBufferAttribute(new Float32Array(AT_FOAMS * 4), 4)); g.setAttribute('iG', new THREE.InstancedBufferAttribute(new Float32Array(AT_FOAMS), 1)); g.instanceCount = 0;
  atFoamMesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...plU }, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 iF; attribute float iG; varying vec3 vP; varying vec4 vQ; void main() { vP = vec3(iF.x + position.x * iF.z, .2, iF.y + position.z * iF.z); vQ = vec4(position.xz, iF.w, iG); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
    fragmentShader: `${AT_WATER_FS} void main() { float r = length(vQ.xy), k = vQ.z, h = texture2D(plGrain, vP.xz * .06).r, g = texture2D(plGrain, vP.xz * .017 + .4).r, a; if (r > 1.) discard; if (vQ.w > .5) a = smoothstep(.72, .95, r) * smoothstep(1., .95, r) * (1. - k) * (.3 + .7 * h); else a = smoothstep(1., .35, r + (g - .5) * .9) * smoothstep(.25 + k * .45, .5 + k * .45, h + .12) * (1. - k) * .85; gl_FragColor = lit(a); }` })); atFoamMesh.frustumCulled = false; atFoamMesh.renderOrder = 7; scene.add(atFoamMesh);
}

/* ---------- All the smoke, spray and fire in two draws ---------- */
function atCloudTex() { // four puffs built from many small balls: which way each spot faces, and how thick it is
  const T = 128, N = T * 2, px = new Uint8Array(N * N * 4);
  for (let v = 0; v < 4; v++) { const S = []; for (let i = 0; i < 34; i++) { const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * 0.60, r = rand(0.13, 0.36) * (1.15 - d * 0.6), k = Math.min(1, (0.93 - r) / Math.max(d, 0.01)); S.push([Math.cos(a) * d * k, Math.sin(a) * d * k, rand(-0.25, 0.25) * (1 - d), r]); }
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const X = (x + 0.5) / T * 2 - 1, Y = (y + 0.5) / T * 2 - 1; let w = 0, nx = 0, ny = 0, th = 0, top = -1; for (const [a, b, c, r] of S) { const p = (X - a) / r, q = (Y - b) / r, d = p * p + q * q; if (d >= 1) continue; const z = Math.sqrt(1 - d), e = Math.exp((c + z * r) * 14) * z; w += e; nx += p * e; ny += q * e; th += z * r; top = Math.max(top, c + z * r); }
      const i = (((v >> 1) * T + y) * N + (v & 1) * T + x) * 4, e = 1 - Math.exp(-th * 2.6); if (w > 0) { nx /= w; ny /= w; } px[i] = (nx * 0.5 + 0.5) * 255; px[i + 1] = (ny * 0.5 + 0.5) * 255; px[i + 2] = e * 255; px[i + 3] = clamp(top * 1.25 + 0.25, 0, 1) * 255; } }
  const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const atPools = [], atTrail = makePool(AT.on ? Math.round(300 * DETAIL) : 0, false);
function atPoolBuild(pool, glow, tex, noise) { // (all that is the same for a whole puff is worked out once per corner, not once per dot: smoke covers a lot of screen)
  const n = pool.list.length, g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 6.28319; P.push(Math.cos(a) * 1.083, Math.sin(a) * 1.083, 0); if (i > 1) I.push(0, i - 1, i); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const A = {}; for (const [k, s] of [['iP', 4], ['iC', 4], ['iR', 4], ['iV', 3]]) { A[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); A[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, A[k]); } g.instanceCount = 0;
  pool.list.forEach(p => { scene.remove(p.sp); p.r = rand(0, 6.28); p.tile = Math.floor(rand(0, 4)); });
  const VARY = 'varying vec2 vU; varying vec4 vC, vR, vH; varying vec3 vX, vY, vZ, vB;';
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...plU, tex: { value: tex }, noise: { value: noise } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 iP, iC, iR; attribute vec3 iV; ${VARY} uniform vec3 plEye, plSun, plSunC, plSkyC; uniform float plHz, plExp, plSmk; ${PL_TONE}
      void main() { vec3 X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), Z = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); vec2 q = position.xy; float s = iP.w * .5, close = smoothstep(.22, .85, distance(plEye, iP.xyz) / iP.w);
        if (close * iC.a < .012) { gl_Position = vec4(2., 2., 2., 1.); return; } // (never a wall of smoke right in your face)
        ${glow ? 'if (iR.z > .5) { vec3 d = iV - Z * dot(iV, Z); float l = length(d); if (l > 4.) { Y = d / l; X = normalize(cross(Y, Z)); } X *= .22; Y *= clamp(l * .055 / max(iP.w, .05), .3, 4.); } else { Y = normalize(mix(Y, vec3(0., 1., 0.), .7)); Y *= 1.35; }' : 'float c = cos(iR.x), n = sin(iR.x); vec3 X0 = X; X = X0 * c + Y * n; Y = Y * c - X0 * n;'}
        vec3 w = iP.xyz + (X * q.x + Y * q.y) * s, e = w - plEye; float d = length(e); e /= max(d, .01); vU = q; vR = iR; vX = X; vY = Y; vZ = Z; vC = vec4(pow(max(iC.rgb, 0.), vec3(2.2)), iC.a * close);
        ${glow ? 'vH = vec4(0.); vB = vec3(0.);' : 'float code = floor(iR.w + .5), water = step(.5, iR.z); vR.w = mod(code, 2.); vR.z = floor(mod(code, 4.) / 2.); vC.rgb = (vC.rgb * (water > .5 ? 1. : 1.5) + .008) * plExp; vB = vec3(water, (w.y + .5) / iP.w, pow(max(dot(e, plSun), 0.), 5.) * (water > .5 ? 1.6 : .9)); vH = vec4(plHaze(e, plSun, plSmk), exp(-pow(d * plHz, 1.35))); vR.x = floor(code / 4. + .001) * .02 * pow(1. - iR.y, 3.2);'}
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `uniform sampler2D tex, noise; uniform vec3 plSun, plSunC, plSkyC; uniform float plTime, plMirror; ${VARY} ${PL_TONE}
      vec3 hotCol(float h) { return vec3(1.5, .34, .045) * smoothstep(0., .55, h) + vec3(1.2, .95, .22) * smoothstep(.45, 1.3, h) + vec3(.3, .7, 1.) * smoothstep(1.3, 2.4, h); }
      void main() { float rr = dot(vU, vU), k = vR.y; if (rr > 1.) discard; ${glow ? `
        if (vR.z > .5) { float a = 1. - sqrt(rr); a *= a * vC.a; gl_FragColor = vec4(plTone(vC.rgb * 3.) * a, a * .5); return; }
        if (vR.x > 90.) { float a = pow(1. - sqrt(rr), 1.6) * vC.a; gl_FragColor = vec4(plTone(vC.rgb * 5. * a) * min(1., a * 2.), a * .55); return; }
        float n = texture2D(noise, vec2(vU.x * .16 + vR.x, vU.y * .13 - plTime * .55 + vR.x * 3.)).r, n2 = texture2D(noise, vec2(vU.x * .4 - vR.x, vU.y * .3 - plTime * 1.1)).r, y = vU.y * .5 + .5, w = abs(vU.x + (n - .5) * .8 * y) / mix(.85, .22, y), f = (1. - w) * smoothstep(0., .22, y) * (1.15 - y) + (n - .5) * .9 + (n2 - .5) * .5; f = smoothstep(.12, .8, f) * vC.a * smoothstep(1., .52, rr);
        gl_FragColor = vec4(plTone(hotCol(f * 1.45) * f * 1.7) * min(1., f * 1.6), min(1., f * .85));` : `
        vec2 T = clamp(vU * .5 + .5, .03, .97); vec4 t = texture2D(tex, (vR.wz + T) * .5); if (t.z < .05) discard; vec2 gg = texture2D(noise, T * .55 + vR.wz * .37 + vec2(vC.a * .3, -k * .25)).rg; float water = vB.x;
        float a = water > .5 ? smoothstep(.16 + k * .55, .75 + k * .3, t.z * (.30 + .9 * gg.r + .5 * gg.g)) * .92 : smoothstep(.06 + k * .36, .56 + k * .46, t.z * (.55 + .56 * gg.r + .34 * gg.g)); a *= vC.a * smoothstep(1., .64, rr) * smoothstep(-.02, .10, vB.y); if (a < .006) discard;
        vec3 n = vec3(t.xy * 2. - 1., 0.); n.z = sqrt(max(.05, 1. - dot(n.xy, n.xy))); vec3 N = vX * n.x + vY * n.y + vZ * n.z; float ao = (.42 + .62 * t.w) * (.72 + .56 * gg.g), l = smoothstep(-.35, 1., dot(N, plSun));
        vec3 c = vC.rgb * (plSunC * (l * (water > .5 ? .80 : .95) * ao + vB.z * (1. - t.z)) + plSkyC * (.55 + .45 * N.y) * ao);
        if (vR.x > .01) { float h = vR.x, b = h * (.10 + .55 * t.w * t.w + 1.1 * (gg.r - .38) + 1.0 * (gg.g - .42)); c += hotCol(max(b, 0.)) * smoothstep(0., .25, b) + vec3(.9, .22, .03) * h * .16 * (1. - .6 * t.w); }
        gl_FragColor = vec4(plTone(mix(vH.rgb, c, vH.a)) * a, a);`}
      }` })); m.frustumCulled = false; m.renderOrder = glow ? 9 : 8; scene.add(m); atPools.push({ pool, g, A, glow, key: new Float32Array(n) });
}
function atPoolFill(q) {
  const L = q.pool.list, P = q.A.iP.array, C = q.A.iC.array, R = q.A.iR.array, W = q.A.iV.array, key = q.key; camera.getWorldDirection(atv[3]); const f = atv[3], c = camera.position; let n = 0, idx = [];
  for (let i = 0; i < L.length; i++) { const p = L[i]; if (p.life <= 0) continue; const s = p.sp.position, z = (s.x - c.x) * f.x + (s.y - c.y) * f.y + (s.z - c.z) * f.z; if (z < -p.sp.scale.x) continue; key[i] = z; idx.push(i); } // (behind you: no need)
  if (!q.glow) idx.sort((a, b) => key[b] - key[a]); // far ones first
  for (const i of idx) { const p = L[i], s = p.sp, k = 1 - p.life / p.max, a = n * 4, col = s.material.color; P[a] = s.position.x; P[a + 1] = s.position.y; P[a + 2] = s.position.z; P[a + 3] = s.scale.x * (q.glow ? 1 : 1.25); C[a] = col.r; C[a + 1] = col.g; C[a + 2] = col.b;
    const spark = q.glow && p.s0 <= 2.2; C[a + 3] = q.glow ? p.op * Math.min(1, k * 8) * (1 - k * k) : p.op * Math.min(1, k * 10 + 0.15) * Math.min(1, (1 - k) * 2.2); R[a] = q.glow && !spark && p.max < 0.45 ? 100 + p.r : p.r + (i & 1 ? 1 : -1) * k * 0.5; R[a + 1] = k; R[a + 2] = q.glow ? (spark ? 1 : 0) : p.k; R[a + 3] = p.tile + 4 * Math.round((p.hot || 0) * 50); W[n * 3] = p.vel.x; W[n * 3 + 1] = p.vel.y; W[n * 3 + 2] = p.vel.z; n++; }
  q.g.instanceCount = n; for (const k in q.A) { q.A[k].updateRange.count = n * q.A[k].itemSize; q.A[k].needsUpdate = n > 0; }
}

/* ---------- Tracers: thin streaks of light ---------- */
const AT_SHOTS = 420; let atShots = null, atBurnT = 0, atDebris = null;
function atShotBuild() {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]); for (const k of ['iA', 'iB']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(AT_SHOTS * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = 0;
  atShots = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...plU, px: { value: 0.002 }, wide: { value: AT.tracerWidth } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 iA, iB; uniform float px, wide; varying vec2 vU; varying float vK, vF; void main() { vec3 a = (viewMatrix * vec4(iA.xyz, 1.)).xyz, b = (viewMatrix * vec4(iB.xyz, 1.)).xyz; vU = position.xy; vK = iB.w; vF = 0.;
      if (a.z > -1.5 && b.z > -1.5) { gl_Position = vec4(2., 2., 2., 1.); return; } if (a.z > -1.5) a = mix(b, a, (-1.5 - b.z) / (a.z - b.z)); if (b.z > -1.5) b = mix(a, b, (-1.5 - a.z) / (b.z - a.z));
      vec3 p = mix(a, b, position.x), d = b - a; vec3 n = cross(d, p); n = length(n) > .0001 ? normalize(n) : vec3(1., 0., 0.); float D = -p.z, w = max(wide * iA.w, px * D * 1.5); vF = smoothstep(1.5, 9., D); p += n * w * position.y * 1.8; p += normalize(d + vec3(0., 0., .0001)) * w * (position.x > .5 ? 1.5 : 0.); gl_Position = projectionMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec2 vU; varying float vK, vF; void main() { float x = abs(vU.y), core = smoothstep(.55, .10, x), a = (core + .38 * pow(1. - x, 2.)) * (.12 + .88 * vU.x * vU.x) * vF; vec3 c = vK < .5 ? vec3(1., .66, .22) : vK < 1.5 ? vec3(1., .36, .20) : vec3(1., .86, .56); c = mix(c, vec3(1., .97, .86), core * .7 * vU.x); gl_FragColor = vec4(c * a, a * .75); }` })); atShots.frustumCulled = false; atShots.renderOrder = 10; scene.add(atShots);
}
function atShotFill() {
  const A = atShots.geometry.attributes.iA, B = atShots.geometry.attributes.iB; let n = 0; atShots.material.uniforms.px.value = 2 * Math.tan(camera.fov * 0.00873) / renderer.domElement.height;
  for (const b of bullets) { if (n >= AT_SHOTS) break; const v = b.vel.length(), far = ((b.friendly ? 2.6 : 1.7) - b.life) * v, L = Math.min(b.mesh.scale.y * (b.enemy ? 1.3 : 1.15), far); if (L < 0.5) continue; const i = n * 4, k = L / v; A.array[i] = b.pos.x - b.vel.x * k; A.array[i + 1] = b.pos.y - b.vel.y * k; A.array[i + 2] = b.pos.z - b.vel.z * k; A.array[i + 3] = b.friendly ? 1.3 : 1; B.array[i] = b.pos.x; B.array[i + 1] = b.pos.y; B.array[i + 2] = b.pos.z; B.array[i + 3] = b.friendly ? 2 : b.enemy ? 1 : 0; n++; }
  atShots.geometry.instanceCount = n; A.needsUpdate = B.needsUpdate = true;
}

/* ---------- Every frame ---------- */
let atReady = false;
function atReset() { for (const p of atTrail.list) p.life = 0; for (const b of atBits) if (b.live) { b.live = false; scene.remove(b.g); } atChunks.length = atLater.length = atBurns.length = atFoams.length = 0; for (const q of atTracks) { q.dead = true; scene.remove(q.m); } }
function atFrame(dt) {
  if (!AT.on) return;
  if (!atReady) { atReady = true; const t = atCloudTex(), nz = plNoise(256, (h, x, y) => { const f = v => clamp((v - 0.5) * 2.2 + 0.5, 0, 1); return [f(h[y * 256 + x]), f(h[(y * 3 % 256) * 256 + x * 3 % 256]), 0]; }); atPoolBuild(smokePool, false, t, nz); atPoolBuild(atTrail, false, t, nz); atPoolBuild(glowPool, true, t, nz); atShotBuild(); atFoamBuild(); const g = new THREE.IcosahedronGeometry(0.62, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const h = Math.abs(Math.sin(P.getX(i) * 31 + P.getY(i) * 57 + P.getZ(i) * 91)); P.setXYZ(i, P.getX(i) * (0.6 + h), P.getY(i) * (0.35 + h * 0.3), P.getZ(i) * (0.5 + h * 0.8)); } g.computeVertexNormals(); atDebris = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: '#35322e' }), debris.length); atDebris.frustumCulled = false; atDebris.count = 0; scene.add(atDebris); for (const d of debris) scene.remove(d.m); }
  if (phase === 'paused') dt = 0; atTime += dt;
  for (const p of planes) { const g = p.mesh, q = g.userData; if (!q.u) continue; const hurtK = 1 - Math.max(0, p.hp) / p.cfg.hp, fall = p.state === 'fall'; q.u.atDmg.value = fall ? 0.6 : hurtK * 0.6; if (!fall) q.u.atBurn.value = hurtK >= 0.5 ? 0.3 : 0; q.prop.rotation.z += dt * (fall ? 9 : 31); if (q.type !== 'fighter') g.children[2].visible = p.armed;
    if (fall && dt > 0) { const sp = p.cfg.speed * dt, m = Math.min(4, Math.floor((p.gap = (p.gap || 0) + sp) / 2.4)); for (let j = 0; j < m; j++) { atv[5].copy(p.pos).addScaledVector(p.dir, -2 - sp * j / m); puff(atTrail, atv[5], { life: rand(1.1, 1.9), s0: 3, s1: 9, color: '#1f1c1a', op: 0.75, hot: 1.5, vx: p.dir.x * 12, vy: 2, vz: p.dir.z * 12 }); } if (m) p.gap = 0; } } // (a burning ribbon behind him, without gaps)
  for (let i = atLater.length - 1; i >= 0; i--) if ((atLater[i].t -= dt) <= 0) atLater.splice(i, 1)[0].f();
  for (const b of atBits) { if (!b.live) continue; b.t += dt; b.v.y -= 9.8 * dt; b.v.multiplyScalar(Math.exp(-dt * 0.35)); b.g.position.addScaledVector(b.v, dt); ate.set(b.spin.x * dt, b.spin.y * dt, b.spin.z * dt); b.g.quaternion.multiply(atq.setFromEuler(ate)); if (b.t < 3.5) { const st = b.v.length() * dt, m = Math.min(4, Math.floor((b.s += st) / 1.5)); for (let j = 0; j < m; j++) puff(atTrail, atv[5].copy(b.g.position).addScaledVector(b.v, -dt * j / m), { life: rand(0.9, 1.5), s0: 2, s1: 5.5, color: '#2a2725', op: 0.5, hot: b.t < 0.7 ? 0.9 : 0.1, vy: 1 }); b.s = m ? 0 : b.s; } if (b.g.position.y < (atLand(b.g.position.x, b.g.position.z) ? 4 : 0)) { if (b.g.position.y < 1) atSplash(b.g.position, 9); b.live = false; scene.remove(b.g); } }
  for (let i = atChunks.length - 1; i >= 0; i--) { const c = atChunks[i]; c.t += dt; c.v.y -= 20 * dt; c.p.addScaledVector(c.v, dt); c.go = (c.go || 0) + c.v.length() * dt; const gap = 3.2 * c.s / DETAIL, m = Math.min(3, Math.floor(c.go / gap)); for (let j = 0; j < m; j++) puff(atTrail, atv[5].copy(c.p).addScaledVector(c.v, -dt * j / m), { life: rand(1.0, 1.5), s0: 2.6 * c.s, s1: 6.5 * c.s, color: '#2f2a27', op: 0.6, hot: Math.max(0, 1.3 - c.t * 0.5) }); if (m) c.go = Math.min(gap, c.go - m * gap); if (m === 0 && dt > 0) puff(glowPool, c.p, { life: 0.3, s0: 2, s1: 1, color: '#ffa04a' }); if (c.p.y < 0) { if (!atLand(c.p.x, c.p.z)) atSplash(c.p, 5 * c.s); atChunks.splice(i, 1); } }
  if ((atBurnT -= dt) <= 0) { atBurnT = 0.2 / DETAIL; for (let i = atBurns.length - 1; i >= 0; i--) { const b = atBurns[i]; b.left -= 0.2 / DETAIL; if (b.left <= 0) { atBurns.splice(i, 1); continue; } atv[5].set(b.p.x + rand(-4, 4), b.p.y + 1.2, b.p.z + rand(-4, 4)); puff(glowPool, atv[5], { life: rand(0.5, 0.9), s0: 5, s1: 6, color: '#ff9a3c', vy: 4 }); puff(smokePool, atv[5], { life: rand(3, 5), s0: 3.5, s1: 19, color: '#211e1b', op: 0.75, hot: 0.4, vx: rand(1, 4), vy: rand(6, 10) }); } }
  for (const o of ordnance) { // a torpedo drops, goes under, and only its track shows; bombs point where they fall
    if (o.kind === 'torpedo') { if (!o.at) o.at = { t: 0, y: 13 }; const a = o.at; a.t += dt; if (!a.track) { const y = a.y - 4.9 * a.t * a.t; o.mesh.position.y = y; o.mesh.rotateX(Math.min(0.5, a.t * 0.35)); if (y <= 0) { a.track = atTrack(o.pos.x, o.pos.z); atSplash(o.pos, 9); o.mesh.visible = false; } } else { a.track.u.b.value.set(o.pos.x, o.pos.z); if ((a.b = (a.b || 0) - dt) <= 0) { a.b = 0.12; puff(atTrail, atv[5].set(o.pos.x + rand(-0.5, 0.5), 0.3, o.pos.z), { life: rand(1.2, 2.2), s0: 0.8, s1: 2.8, color: '#f2f7f7', op: 0.7, k: 1, vy: rand(0.5, 1.4), grav: 0.8 }); } } if (a.track) a.track.seen = atTime; }
    else { const m = o.mesh.position; if (o.last) { atv[0].subVectors(m, o.last); if (atv[0].lengthSq() > 0.0001) o.mesh.lookAt(atv[1].copy(m).add(atv[0])); } (o.last || (o.last = V())).copy(m); }
  }
  for (const q of atTracks) if (!q.dead) { if (q.seen < atTime - 0.001) q.u.late.value += dt; q.t += dt; if (q.u.late.value > AT.trackSeconds) { q.dead = true; scene.remove(q.m); } }
  { const F = atFoamMesh.geometry.attributes.iF, K = atFoamMesh.geometry.attributes.iG; for (let i = atFoams.length - 1; i >= 0; i--) if ((atFoams[i].t += dt) > atFoams[i].life) atFoams.splice(i, 1); atFoams.forEach((f, i) => { const k = f.t / f.life; F.setXYZW(i, f.x, f.z, f.r * (f.kind ? 0.08 + 0.92 * Math.pow(k, 0.7) : 0.45 + 0.55 * Math.min(1, f.t / 1.8)), k); K.setX(i, f.kind); }); atFoamMesh.geometry.instanceCount = atFoams.length; F.needsUpdate = K.needsUpdate = true; }
  { let n = 0; for (const d of debris) if (d.life > 0) { d.m.updateMatrix(); atDebris.setMatrixAt(n++, d.m.matrix); } atDebris.count = n; if (n) atDebris.instanceMatrix.needsUpdate = true; }
  updatePool(atTrail, dt); atPools.forEach(atPoolFill); atShotFill();
}
