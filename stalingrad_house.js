/* =====================================================================
   THE HOUSE ON THE SQUARE (Part 2): moonlight that turns into a sunrise when the tanks come, rooms lit through their windows and by
   small oil lamps, wallpaper and broken plaster, furniture, better tanks. Works together with the light above.
   Settings: CONFIG.light.square
   ===================================================================== */
const SH = ML.square, shOn = ML.on && SH.on, SH_MOON = V(-0.42, 0.52, 0.62).normalize(), SH_SUN = (() => { const h = SH.sunHeight * Math.PI / 180, a = SH.sunSide * Math.PI / 180; return V(Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h)); })();
let shNow = 0, shDay = false, shDir = SH_MOON; const shGlowSprites = []; // shNow: 0 = night, 0.3 = the darkest grey of dawn, 1 = the sun is up
const SH_SKY = { // the sky at four moments: [when, haze, glow low in the sky, straight up, round the sun or moon, clouds]
  k: [0, 0.3, 0.55, 1],
  a: [[0.012, 0.017, 0.032], [0.042, 0.055, 0.085], [0.13, 0.14, 0.18], [0.30, 0.275, 0.27]], b: [[0.30, 0.108, 0.033], [0.085, 0.060, 0.060], [0.66, 0.27, 0.12], [1.05, 0.60, 0.30]],
  zen: [[0.003, 0.006, 0.016], [0.018, 0.028, 0.055], [0.05, 0.075, 0.13], [0.15, 0.18, 0.25]], glow: [[0.10, 0.13, 0.20], [0.02, 0.02, 0.03], [0.55, 0.26, 0.10], [1.2, 0.72, 0.34]],
  cloud: [[0.040, 0.044, 0.062], [0.06, 0.065, 0.085], [0.24, 0.17, 0.17], [0.40, 0.34, 0.32]], sky: [[0.42, 0.58, 1.05], [0.52, 0.64, 1.0], [0.66, 0.70, 0.95], [0.74, 0.80, 1.0]], much: [0.20, 0.27, 0.42, 0.62],
};
const shAt = (list, t) => { const k = SH_SKY.k; let i = 0; while (i < k.length - 2 && t > k[i + 1]) i++; const f = clamp((t - k[i]) / (k[i + 1] - k[i]), 0, 1), a = list[i], b = list[i + 1]; return typeof a === 'number' ? a + (b - a) * f : a.map((v, n) => v + (b[n] - v) * f); };
if (shOn) ML_PLACES.square = { map: 'house', set: { sun: SH.moon, sunColor: SH.moonColor, sky: 0.2, skyColor: SH_SKY.sky[0], haze: SH.haze, clouds: SH.clouds, brightness: SH.brightness, glare: 0, eyes: SH.eyes, men: 0.35 }, dir: () => shDir, wide: 230, high: 190, mid: [-28, 0, 30], box: [-130, -75, 200],
  haze: [SH_SKY.a[0].slice(), SH_SKY.b[0].slice()], zenith: SH_SKY.zen[0], glow: SH_SKY.glow[0], disc: [1.5, 1.45, 1.25], cloudC: SH_SKY.cloud[0], stars: 1, haveDir: V(-0.5, 0, -0.86),
  kit: () => ({ x0: -120, z0: 0, nx: 161, nz: 85, group: GK_SQ.group }), roots: () => [houseGroup] };

/* ---------- Light inside: worked out once on the plan of the house, how much sky each spot sees through the windows, and the oil lamps ---------- */
const SH_LAMPS = [[-6.6, -7.9], [6.6, -7.9], [-3.35, -11.4], [0, -12.6]]; // two in the corridor, one in the back room, one over the stairs
function shRoomLight() {
  const S = 4, W = 32 * S, H = 14 * S, px = new Uint8Array(W * H * 4), R = new Float32Array(W * H), L = new Float32Array(W * H), wall = (x, z) => gridAt(x, z) === 1;
  const wins = []; for (const x of FRONT_WIN) for (const d of [-1.1, 0, 1.1]) wins.push([x + d, -0.95, 0, -1]); for (const x of [-11, 11]) for (const d of [-0.5, 0.5]) wins.push([x + d, -13.05, 0, 1]); for (const z of [-10, -3]) for (const d of [-0.5, 0.5]) wins.push([-15.05, z + d, 1, 0], [15.05, z + d, -1, 0]);
  const sees = (x0, z0, x1, z1) => { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.2); for (let k = 1; k < n; k++) if (wall(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n)) return false; return true; };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = -16 + (i + 0.5) / S, z = -14 + (j + 0.5) / S, c = j * W + i; if (wall(x, z)) { R[c] = L[c] = -1; continue; }
    for (const [wx, wz, nx, nz] of wins) { const dx = x - wx, dz = z - wz, d2 = dx * dx + dz * dz, d = Math.sqrt(d2) || 0.01, cs = (dx * nx + dz * nz) / d; if (cs > 0 && d < 16 && sees(x, z, wx, wz)) R[c] += (0.35 + 0.65 * cs) * 0.42 / (1 + d2 * 0.16); }
    for (const [lx, lz] of SH_LAMPS) { const d = Math.hypot(x - lx, z - lz); if (d < 9 && sees(x, z, lx, lz)) L[c] += Math.pow(1 - d / 9, 1.5) / (1 + d * d * 0.45); } }
  for (let n = 0; n < 9; n++) for (const A of [R, L]) { const B = A.slice(); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const c = j * W + i, near = [i ? c - 1 : -1, i < W - 1 ? c + 1 : -1, j ? c - W : -1, j < H - 1 ? c + W : -1].filter(q => q >= 0 && A[q] >= 0); if (A[c] < 0) { if (near.length) B[c] = near.reduce((s, q) => s + A[q], 0) / near.length; } else if (n < 3 && near.length) B[c] = (A[c] * 2 + near.reduce((s, q) => s + A[q], 0)) / (2 + near.length); } A.set(B); } // the light on a wall is the light beside it; then softened
  for (let c = 0; c < W * H; c++) { px[c * 4] = 255 * Math.min(1, Math.sqrt(Math.max(0, R[c] * 0.75 + 0.02))); px[c * 4 + 1] = 255 * Math.min(1, Math.sqrt(Math.max(0, L[c]))); px[c * 4 + 3] = 255; }
  const t = new THREE.DataTexture(px, W, H, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; mlU.shRoom.value = t;
}

/* ---------- Walls, floors and ceilings: wallpaper, painted corridors, plaster fallen off the bricks, soot, bullet marks ---------- */
const shWallCode = `
    { vec3 w = abs(n), p = vMlP; bool flat_ = w.y > max(w.x, w.z); vec2 q = flat_ ? p.xz : vec2(w.x > w.z ? p.z : p.x, p.y); float fl = floor((p.y + .02) / 3.4), y = p.y - fl * 3.4;
      float t1 = texture2D(mlGrain, q * .16 + .13 * fl).r, t2 = texture2D(mlGrain, q * .83 + .3).r; vec3 b0 = vec3(0.); vec2 s = vec2(q.x * 4., q.y * 13.); s.x += .5 * mod(floor(s.y), 2.); vec2 f = fract(s);
      vec3 brick = vec3(.50, .29, .21) * (.62 + .6 * mlHash(vec3(floor(s), 2.))) * mix(.62, 1., step(.09, f.x) * step(.14, f.y)); vec3 plaster = vec3(.60, .57, .50) * (.55 + .6 * t2);
      if (shIn > .5) {
        if (flat_ && n.y > 0.) { float r = q.y * 5.5, id = floor(r); vec2 b = vec2(q.x * .33 + mlHash(vec3(id, fl, 1.)), r); float one = mlHash(vec3(floor(b), fl)), gap = step(.05, fract(b.y)) * step(.006, fract(b.x)); // floor boards, worn, with plaster dust
          a = vec3(.42, .31, .21) * (.62 + .5 * one) * (.7 + .4 * t2) * mix(.35, 1., gap); a = mix(a, vec3(.52, .49, .43) * (.6 + .5 * t2), .75 * smoothstep(.70, .84, t1)); }
        else if (flat_) { a = vec3(.62, .60, .55) * (.7 + .38 * t1); a = mix(a, vec3(.40, .33, .24) * (.6 + .5 * step(.2, fract(q.x * 9.))), smoothstep(.815, .825, t1 * .8 + t2 * .2)); }                  // ceiling, the laths showing where it has come down
        else {
          float room = p.z > -5.5 ? (abs(p.x) < 7.5 ? 0. : p.x < 0. ? 1. : 2.) : p.z > -8.5 || abs(p.x) < 2.5 ? 9. : p.x < 0. ? 3. : 4., pick_ = floor(mlHash(vec3(room + 2., fl + 5., 3.)) * 4.);
          if (room > 8.) a = mix(vec3(.30, .40, .36), vec3(.66, .65, .58), step(1.5, y)) * mix(.5, 1., step(.03, abs(y - 1.5)));                                                                        // corridor and stairs: green oil paint below, whitewash above
          else { vec3 c1 = pick_ < 1. ? vec3(.55, .46, .32) : pick_ < 2. ? vec3(.42, .50, .47) : pick_ < 3. ? vec3(.55, .38, .33) : vec3(.44, .46, .56), c2 = c1 * 1.32; vec2 g = q * vec2(5., 5.); g.x += .5 * mod(floor(g.y), 2.); vec2 h = fract(g) - .5;
            float fig = pick_ < 1. || pick_ > 2.5 ? step(.5, fract(q.x * 6.)) * .55 + step(.94, fract(q.x * 6.)) * .5 : smoothstep(.20, .14, length(h) + .07 * sin(atan(h.y, h.x) * 5.)) ;
            a = mix(c1, c2, fig); a = mix(a, vec3(.66, .64, .57), step(2.62, y)); a *= mix(.55, 1., step(.025, abs(y - 2.62))); }                                                                     // wallpaper, with a border under the whitewash
          a = mix(a, vec3(.27, .19, .12), step(y, .16)); a *= .66 + .46 * t1; b0.x = t1 * .74 + t2 * .26 + .012 * sin(q.x * 1.7 + fl * 3.);
          a = mix(a, plaster, smoothstep(.786, .792, b0.x) * step(.16, y)); a = mix(a, brick, smoothstep(.818, .826, b0.x) * step(.16, y)); a *= 1. - .35 * smoothstep(.02, 0., abs(b0.x - .789));     // torn paper, bare plaster, then brick
          a *= mix(.55, 1., smoothstep(0., .9, y + (t2 - .73) * 2.)); }
      } else if (!flat_) { // outside: grey-yellow render, brick where it was hit
        a = mix(vec3(.60, .54, .42), vec3(.50, .47, .42), t1) * (.62 + .5 * t2); a *= mix(1., .80, step(p.y, 3.2) * step(.06, fract(p.y / .8)) * .6 + .4 * step(fract(p.y / .8), .06) * step(p.y, 3.2));
        float hit = texture2D(mlGrain, q * .04 + .2).r * .62 + t1 * .26 + t2 * .12; a = mix(a, brick, smoothstep(.800, .806, hit)); a *= 1. - .4 * smoothstep(.010, 0., abs(hit - .800));
        vec2 c = floor(q * 2.6), o = fract(q * 2.6) - .5; float h = mlHash(vec3(c, 7.)); a *= 1. - .65 * step(.72, h) * smoothstep(.12, .07, length(o - .5 * (vec2(mlHash(vec3(c, 1.)), mlHash(vec3(c, 4.))) - .5)));                 // bullet marks
        if (w.z > w.x) { float at = abs(abs(p.x) - 9.) - 3.5, burnt = step(.45, mlHash(vec3(floor((p.x + 16.) / 8.), fl, 9.))); a *= 1. - .82 * burnt * smoothstep(1.9, .5, abs(at) + (t2 - .73) * 1.5) * max(smoothstep(2.0, 2.4, y) * smoothstep(4.4, 2.6, y), smoothstep(1., 0., y) * .7); } // soot licking up from burnt windows
        a *= mix(.5, 1., smoothstep(0., 1.6, p.y + (t1 - .73) * 5.)); }
      else a *= .55 + .6 * t2; }`;
let shWallM = null;
function shWallMat() { if (!shWallM) { shWallM = new THREE.MeshLambertMaterial({ color: '#8a8478' }); shWallM.onBeforeCompile = function (sh) { mlPatch(sh, false, this); sh.fragmentShader = sh.fragmentShader.replace('/*WALLS*/', shWallCode); }; } return shWallM; }
const shMesh = (geos, color) => { const m = new THREE.Mesh(mergeGeos(geos), shOn ? shWallMat() : lambert(color)); if (shOn) m.userData.painted = true; return m; };

/* ---------- Furniture and wreckage. Big pieces stand in the same corners on every floor, because the walking map has one plan for all of them ---------- */
const SH_SPOTS = [['a', -14, -4.55, 1], ['a', 14, -4.55, 1], ['b', -5.2, -4.55, 1], ['b', 5.2, -4.55, 1], ['c', -5.6, -12.5, -1], ['c', 5.6, -12.5, -1], ['a', -13.9, -9.45, 1], ['b', 13.9, -9.45, 1]]; // kind, x, z, which wall it stands against (1 = north wall behind it)
function shFurnish(G) {
  const L = [], B = (w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0) => L.push([tf(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz), c]), C = (r0, r1, h, x, y, z, c, rx = 0, rz = 0, n = 10) => L.push([tf(new THREE.CylinderGeometry(r0, r1, h, n), x, y, z, rx, 0, rz), c]);
  const W = ['#5a4128', '#4a3420', '#6a4c2e', '#3e2c1c'], w = () => pick(W);
  const legs = (x, y, z, a, b, h, c) => { for (const s of [-1, 1]) for (const e of [-1, 1]) B(0.05, h, 0.05, x + s * a, y + h / 2, z + e * b, c); };
  const kinds = {
    wardrobe(x, y, z, s) { const c = w(); B(1.5, 2.05, 0.03, x, y + 1.05, z - s * 0.27, c); for (const e of [-1, 0, 1]) B(0.04, 2.05, 0.55, x + e * 0.73, y + 1.05, z, c); for (const h of [0.08, 2.08]) B(1.56, 0.06, 0.6, x, y + h, z, w()); B(0.72, 1.9, 0.03, x - 0.37, y + 1.07, z + s * 0.28, c); B(0.03, 1.9, 0.7, x + 0.76, y + 1.07, z + s * 0.58, c, 0, 0.3 * s); B(0.68, 0.03, 0.5, x + 0.37, y + 1.6, z, c); B(0.3, 0.9, 0.12, x + 0.3, y + 1.1, z, '#4b4f45'); B(0.22, 0.8, 0.12, x + 0.55, y + 1.1, z, '#6a4a40'); B(0.6, 0.12, 0.4, x + 0.35, y + 0.17, z, '#7d7460'); },
    bed(x, y, z, s) { const m = '#3c4044'; for (const e of [-1, 1]) { for (const d of [-0.36, 0.36]) C(0.022, 0.022, e > 0 ? 1.1 : 0.85, x + e * 0.92, y + (e > 0 ? 0.55 : 0.42), z + d, m); for (let k = -2; k <= 2; k++) C(0.012, 0.012, 0.5, x + e * 0.92, y + (e > 0 ? 0.8 : 0.58), z + k * 0.13, m); B(0.04, 0.04, 0.74, x + e * 0.92, y + (e > 0 ? 1.08 : 0.84), z, m); } B(1.84, 0.05, 0.74, x, y + 0.36, z, m); B(1.78, 0.16, 0.7, x, y + 0.46, z, '#8d8571', 0, 0.03, 0.02); B(0.42, 0.13, 0.56, x + 0.62, y + 0.6, z, '#a49c88', 0, 0.2); B(0.9, 0.06, 0.8, x - 0.4, y + 0.56, z + s * 0.05, '#5d5a4a', 0.04, 0.1, 0.03); B(0.7, 0.5, 0.03, x - 0.45, y + 0.32, z + s * 0.42, '#5d5a4a', -0.15 * s); },
    sofa(x, y, z, s) { const c = pick(['#5b3b30', '#46503c', '#54452f']); B(1.8, 0.28, 0.66, x, y + 0.3, z, c); B(1.8, 0.6, 0.18, x, y + 0.68, z - s * 0.28, c, s * -0.12); for (const e of [-1, 1]) L.push([tf(new THREE.CylinderGeometry(0.12, 0.12, 0.66, 10).rotateX(Math.PI / 2), x + e * 0.88, y + 0.56, z), c], [tf(new THREE.BoxGeometry(0.2, 0.42, 0.66), x + e * 0.88, y + 0.33, z), c]); B(0.76, 0.12, 0.54, x - 0.4, y + 0.49, z + s * 0.05, c, 0, 0, 0.03); B(0.3, 0.05, 0.22, x + 0.4, y + 0.47, z, '#a59b82', 0, 0.6); legs(x, y, z, 0.8, 0.26, 0.16, '#2c2118'); },
    piano(x, y, z, s) { const c = '#2a1c14'; B(1.5, 1.25, 0.34, x, y + 0.63, z - s * 0.15, c); B(1.56, 0.05, 0.42, x, y + 1.27, z - s * 0.13, '#35241a'); B(1.44, 0.1, 0.32, x, y + 0.7, z + s * 0.15, c); B(1.3, 0.03, 0.15, x, y + 0.77, z + s * 0.2, '#cfc7b0'); for (let k = 0; k < 14; k++) if (k % 7 !== 2 && k % 7 !== 6) B(0.04, 0.035, 0.09, x - 0.6 + k * 0.092, y + 0.795, z + s * 0.17, '#15110e'); for (const e of [-1, 1]) B(0.08, 0.68, 0.08, x + e * 0.66, y + 0.34, z + s * 0.26, c); for (const e of [-0.45, 0.5]) C(0.025, 0.03, 0.16, x + e, y + 1.38, z - s * 0.1, '#8c7a4a'); },
    dresser(x, y, z, s) { const c = w(); B(1.5, 0.9, 0.46, x, y + 0.45, z - s * 0.05, c); B(1.56, 0.04, 0.52, x, y + 0.92, z - s * 0.04, w()); for (const e of [-1, 0, 1]) { B(0.44, 0.2, 0.02, x + e * 0.48, y + 0.74, z + s * 0.19, w()); C(0.02, 0.02, 0.03, x + e * 0.48, y + 0.74, z + s * 0.21, '#8c7a4a', Math.PI / 2); } for (const e of [-1, 1]) B(0.04, 0.95, 0.24, x + e * 0.72, y + 1.42, z - s * 0.16, c); for (const h of [1.25, 1.6, 1.9]) B(1.46, 0.03, 0.24, x, y + h, z - s * 0.16, c); for (let k = 0; k < 5; k++) if (k !== 1) L.push([tf(new THREE.CylinderGeometry(0.1, 0.1, 0.015, 12).rotateX(Math.PI / 2 - s * 0.2), x - 0.55 + k * 0.27, y + 1.37, z - s * 0.2), '#a9a593']); C(0.09, 0.07, 0.14, x + 0.4, y + 1.0, z, '#7f8c86'); C(0.035, 0.04, 0.24, x + 0.1, y + 1.05, z, '#2f4030'); },
    table(x, y, z, s) { const c = w(); B(1.6, 0.05, 0.8, x, y + 0.76, z, c); legs(x, y, z, 0.7, 0.32, 0.74, c); C(0.12, 0.1, 0.05, x - 0.3, y + 0.81, z, '#9b9785'); C(0.035, 0.04, 0.26, x + 0.15, y + 0.91, z - 0.1, '#2f4030'); C(0.045, 0.045, 0.09, x + 0.35, y + 0.83, z + 0.1, '#7c7f7c'); B(0.3, 0.012, 0.42, x + 0.5, y + 0.79, z, '#b3a98d', 0, 0.4); B(0.42, 0.04, 0.4, x - 0.45, y + 0.46, z - s * 0.62, c, 0, 0.3); B(0.4, 0.5, 0.03, x - 0.45, y + 0.75, z - s * 0.82, c, 0, 0.3); legs(x - 0.45, y, z - s * 0.62, 0.17, 0.16, 0.45, c); },
    stove(x, y, z, s) { B(0.85, 1.7, 0.6, x - 0.35, y + 0.85, z - s * 0.1, '#8c8675'); B(0.92, 0.08, 0.68, x - 0.35, y + 1.72, z - s * 0.08, '#9a9482'); for (let k = 0; k < 5; k++) B(0.86, 0.012, 0.61, x - 0.35, y + 0.3 + k * 0.3, z - s * 0.1, '#5c5748'); B(0.3, 0.24, 0.03, x - 0.35, y + 0.5, z + s * 0.21, '#1d1b1a'); C(0.08, 0.08, 1.4, x - 0.35, y + 2.4, z - s * 0.1, '#26231f'); for (let k = 0; k < 6; k++) C(0.05, 0.06, 0.45, x + 0.42 + (k % 3) * 0.11, y + 0.06 + (k > 2 ? 0.1 : 0), z, w(), Math.PI / 2, 0, 7); },
    shelf(x, y, z, s) { const c = w(); for (const e of [-1, 1]) B(0.04, 1.9, 0.3, x + e * 0.7, y + 0.95, z - s * 0.12, c); for (const h of [0.1, 0.55, 1.0, 1.45, 1.88]) B(1.4, 0.03, 0.3, x, y + h, z - s * 0.12, c); for (let r = 0; r < 4; r++) { let u = -0.64; while (u < 0.55) { const t = rand(0.03, 0.07), h = rand(0.2, 0.3); if (Math.random() < 0.62) B(t, h, 0.2, x + u, y + 0.13 + r * 0.45 + h / 2, z - s * 0.12, pick(['#5d2f28', '#33453c', '#6b5a38', '#3b3f55', '#8a7f68']), 0, 0, Math.random() < 0.15 ? 0.2 : 0); u += t + 0.006; } } },
  };
  const what = { a: ['wardrobe', 'bed', 'shelf', 'stove'], b: ['sofa', 'dresser', 'piano', 'shelf'], c: ['table', 'bed', 'table', 'dresser'] };
  for (let f = 0; f <= TOP_FLOOR; f++) { const y = f * FLOOR_H;
    SH_SPOTS.forEach(([k, x, z, s], i) => kinds[what[k][(f + i) % 4]](x, y, z, s));
    // wreckage underfoot: bricks, plaster, splinters, paper, glass below the windows (too low to stop anyone)
    for (let k = 0; k < 170; k++) { const x = rand(-15, 15), z = Math.random() < 0.6 ? rand(-4.8, -1.1) : rand(-12.8, -1.1); if (gridAt(x, z) === 1 || (Math.abs(x) < 2.2 && z < -8.6)) continue; const r = Math.random();
      if (r < 0.35) B(0.24, 0.07, 0.11, x, y + 0.035, z, pick(['#6e3f2e', '#7c4a36', '#5c3628']), 0, rand(0, 3), rand(-0.2, 0.2)); else if (r < 0.7) L.push([tf(new THREE.DodecahedronGeometry(rand(0.04, 0.13), 0), x, y + 0.02, z, rand(0, 3), rand(0, 3), 0, 1.4, 0.5, 1), pick(['#8d8778', '#7b7566', '#99937f'])]); else if (r < 0.85) B(rand(0.4, 1.1), 0.03, 0.07, x, y + 0.03, z, w(), 0, rand(0, 3), rand(-0.05, 0.05)); else B(0.21, 0.004, 0.3, x, y + 0.012, z, pick(['#b9b19a', '#a89f86']), 0, rand(0, 3)); }
    for (const x of FRONT_WIN) for (let k = 0; k < 14; k++) L.push([tf(new THREE.CylinderGeometry(rand(0.03, 0.08), 0.02, 0.006, 3), x + rand(-1.5, 1.5), y + 0.012, rand(-2.2, -1), 0, rand(0, 3), 0), '#93a5a6']);
    // window frames with a few broken bars left in them, sills, rags of curtain
    const frame = (x, z, wide, alongX, out) => { const at = (u, d) => alongX ? [x + u, z + d] : [x + d, z + u], bar = (wu, h, u, yy, rz = 0) => { const [px, pz] = at(u, 0); B(alongX ? wu : 0.07, h, alongX ? 0.07 : wu, px, y + yy, pz, '#7d776a', alongX ? 0 : rz, 0, alongX ? rz : 0); };
      bar(wide, 0.07, 0, 0.94); bar(wide, 0.07, 0, 2.27); for (const s of [-1, 1]) bar(0.07, 1.36, s * (wide / 2 - 0.035), 1.6); const h = 0.2 + 0.5 * gkHash(x * 3 + f, z); bar(0.05, h, -wide / 6, 2.25 - h / 2); bar(0.05, 0.75 - h * 0.6, wide / 6, 2.25 - (0.75 - h * 0.6) / 2, 0.03);
      const [sx, sz] = at(0, out * 0.38); B(alongX ? wide + 0.3 : 0.24, 0.09, alongX ? 0.24 : wide + 0.3, sx, y + 0.86, sz, '#857f70'); const [lx, lz] = at(0, out * 0.34); B(alongX ? wide + 0.4 : 0.1, 0.24, alongX ? 0.1 : wide + 0.4, lx, y + 2.44, lz, '#857f70'); };
    for (const x of FRONT_WIN) { frame(x, -0.3, 3, true, 1); if (gkHash(x, f + 3) > 0.35) { const s = gkHash(x, f) > 0.5 ? 1 : -1; for (let k = 0; k < 4; k++) B(0.13, rand(0.9, 1.7), 0.03, x + s * (1.62 + k * 0.1), y + 1.75 + rand(-0.1, 0.1), -0.68 - (k % 2) * 0.05, pick(['#6d3b32', '#75443a']), 0, rand(-0.3, 0.3)); B(3.6, 0.04, 0.04, x, y + 2.6, -0.68, '#4a3a22'); } }
    for (const x of [-11, 11]) frame(x, -13.7, 2, true, -1); for (const s of [-1, 1]) for (const z of [-10, -3]) frame(s * 15.7, z, 2, false, s);
    // door frames between the rooms, some doors hanging open
    for (const [z, gaps] of [[-5.5, [[-12, -10], [-1, 1], [10, 12]]], [-8.5, [[-10, -8], [8, 10]]]]) for (const [g0, g1] of gaps) { const c = '#5b4a35'; for (const e of [g0, g1]) B(0.12, 2.5, 0.38, e + (e === g0 ? 0.06 : -0.06), y + 1.25, z, c); B(2, 0.14, 0.38, (g0 + g1) / 2, y + 2.55, z, c); if (gkHash(g0 + f * 7, z) > 0.45) B(0.05, 2.35, 0.95, g0 + 0.16, y + 1.2, z + (z > -7 ? 0.62 : -0.62), pick(['#6d6a5a', '#5a4630']), 0, 0.06); }
    // things on the walls: pictures, a clock, a mirror, bulbs hanging from the ceiling
    for (const [x, z, s] of [[-9.2, -5.32, 1], [-3, -5.32, 1], [3.2, -5.32, 1], [13.2, -5.32, 1], [-6, -8.68, -1], [6.5, -8.68, -1]]) { const h = gkHash(x + f * 3, z * 5), a = (h - 0.5) * 0.5, t = 0.4 + h * 0.3; B(t, t * 1.25, 0.03, x, y + 1.75, z, '#3a2a18', 0, 0, a); B(t - 0.08, t * 1.25 - 0.08, 0.035, x, y + 1.75, z + s * 0.004, h > 0.6 ? '#8a7c5c' : h > 0.3 ? '#4d5a4e' : '#9b9684', 0, 0, a); }
    for (const [x, z] of [[-11.5, -3], [0, -3], [11.5, -3], [-7, -11], [7, -11]]) { C(0.006, 0.006, 0.7, x, y + 2.75, z, '#1d1b18'); C(0.03, 0.16, 0.12, x, y + 2.38, z, '#4a5a4e'); }
    // the oil lamps: a flattened shell case with a wick, on a crate
    SH_LAMPS.forEach(([x, z], i) => { if (i === 3) { B(0.3, 0.04, 0.24, x, y + 1.45, -12.9, '#5c4a30'); C(0.035, 0.045, 0.2, x, y + 1.57, -12.9, '#a08444'); } else if (i < 2) { B(0.36, 0.5, 0.3, x, y + 0.25, z - 0.35, '#5c4a30'); C(0.035, 0.045, 0.2, x, y + 0.6, z - 0.35, '#a08444'); } else { B(0.3, 0.04, 0.3, x + 0.75, y + 1.3, z - 0.0, '#5c4a30'); C(0.035, 0.045, 0.2, x + 0.68, y + 1.42, z, '#a08444'); } });
  }
  // the outside: bands of moulding, a cornice, drainpipes, a doorway with steps
  for (let f = 1; f <= 4; f++) for (let x = -16; x < 16; x += 2) if (gkHash(x, f * 3) > 0.16) B(2.02, f === 4 ? 0.34 : 0.16, f === 4 ? 0.42 : 0.2, x + 1, f * FLOOR_H - 0.1, 0.1, '#857e6e');
  for (const x of [-9, 9.1]) for (let k = 0; k < 9; k++) if (k !== 3) C(0.07, 0.07, 1.5, x + (k > 5 ? 0.05 * (k - 5) : 0), 0.9 + k * 1.5, 0.1, '#4c4a42', 0, k > 5 ? -0.05 : 0);
  for (const s of [-1, 1]) B(0.34, 2.9, 0.3, s * 1.2, 1.45, 0.1, '#8a8373'); B(3.1, 0.3, 0.55, 0, 2.95, 0.2, '#8a8373'); B(2.7, 0.06, 0.8, 0, 0.03, 0.45, '#6b665b');
  const m = new THREE.Mesh(mergeColored(L), tColorMat); m.userData.painted = true; G.add(m);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(31, 13).rotateX(-Math.PI / 2).translate(0, 0.012, -7), shWallMat()); fl.userData.painted = true; G.add(fl); // the ground floor's boards
  for (let f = 0; f <= TOP_FLOOR; f++) SH_LAMPS.forEach(([x, z], i) => { const p = i === 3 ? [x, f * FLOOR_H + 1.73, -12.9] : i < 2 ? [x, f * FLOOR_H + 0.76, z - 0.35] : [x + 0.68, f * FLOOR_H + 1.58, z], s = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: '#ffa648', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8, fog: false })); s.scale.set(0.5, 0.6, 1); s.position.set(...p); G.add(s); shFlames.push(s); const c = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 6), new THREE.MeshBasicMaterial({ color: '#ffe3a0', fog: false })); c.position.set(...p); c.userData.painted = true; G.add(c); });
  for (const [, x, z] of SH_SPOTS) cellsRect(x - 1, x + 1, z < -11 ? -13 : z < -7 ? -10 : -5, z < -11 ? -12 : z < -7 ? -9 : -4, 2);
}
const shFlames = [];

/* ---------- The ruins in the square once shelling has brought them down ---------- */
let shHeaps = null;
function shFallen(on, cells) {
  if (!shHeaps) { if (!on) return; shHeaps = new THREE.Group(); houseGroup.add(shHeaps); const spots = [], old = []; cells.forEach(([x, z], i) => { if (i % 2 || (x + z) % 3 === 1) { const y = GK_SQ.h(x, z); spots.push(gkSpotFlat('rubble', x + rand(-0.2, 0.2), y - 0.05, z + rand(-0.2, 0.2), rand(0, 6), rand(0.5, 0.72), rand(0.8, 1.15), rand(0.5, 0.72))); old.push(tf(new THREE.DodecahedronGeometry(0.8, 0), x, y + 0.2, z)); } });
    const m = new THREE.Mesh(mergeGeos(old), lambert('#4d453c')); shHeaps.add(m); dress(m, 'stalingrad', spots, { tint: '#b8aca0' }); }
  shHeaps.visible = on;
}

/* ---------- Beams: light you can see in the dusty air, from every front window it really falls through ---------- */
let shBeams = null;
function shMakeBeams() {
  const P = [], C = [], d = V().copy(shDir).negate(), quad = (a, b, da, db) => { const A2 = a.clone().addScaledVector(d, da), B2 = b.clone().addScaledVector(d, db); for (const [p, k] of [[a, 1], [b, 1], [A2, 0], [b, 1], [B2, 0], [A2, 0]]) { P.push(p.x, p.y, p.z); C.push(k, k, k); } };
  const far = p => { const y0 = Math.floor(p.y / FLOOR_H) * FLOOR_H; return Math.min((p.y - y0) / -d.y, (p.z + 5.3) / -d.z, 9); };
  for (let f = 0; f <= TOP_FLOOR; f++) for (const x of FRONT_WIN) { const y = f * FLOOR_H; if (!mlLit(x, y + 1.6, 0.3)) continue;
    for (let k = 0; k <= 6; k++) { const a = V(x - 1.45 + k * 0.483, y + 0.95, -0.5), b = V(a.x, y + 2.25, -0.5); quad(a, b, far(a), far(b)); } for (const h of [1.1, 1.6, 2.1]) { const a = V(x - 1.45, y + h, -0.5), b = V(x + 1.45, y + h, -0.5); quad(a, b, far(a), far(b)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  if (shBeams) { shBeams.geometry.dispose(); shBeams.geometry = g; } else { shBeams = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); shBeams.userData.painted = true; shBeams.frustumCulled = false; shBeams.renderOrder = 950; houseGroup.add(shBeams); }
}

/* ---------- Night to sunrise ---------- */
let shKey = '', shLampT = 0; const shWant = V();
function shTurn(day) { if (day === shDay && ML_SUN.distanceTo(day ? SH_SUN : SH_MOON) < 0.01) return; shDay = day; shDir = day ? SH_SUN : SH_MOON; ML_SUN.copy(shDir); mlCam.position.copy(ML_MID).addScaledVector(ML_SUN, ML_FAR / 2); mlCam.lookAt(ML_MID); mlCam.updateMatrixWorld(); mlU.mlM.value.multiplyMatrices(mlCam.projectionMatrix, mlCam.matrixWorldInverse); mlKey = ''; } // (done while neither moon nor sun shines, so you never see it)
function shLight(dt) { // every frame in Part 2, before the shadows and the picture
  const st = foot.stage, p = ML_PLACES.square, u = mlU;
  if (st === 'square') shNow = 0; else if (st === 'hold') shNow = Math.min(0.24, foot.dawn * 0.8); else shNow = Math.min(1, Math.max(shNow, 0.2) + dt * (shNow < 0.32 ? 0.05 : 0.68 / SH.sunriseSecs));
  shTurn(shNow >= 0.3); const moon = 1 - clamp(shNow / 0.29, 0, 1), sun = gkSmooth((shNow - 0.33) / 0.5), warm = clamp((shNow - 0.35) / 0.65, 0, 1), s = p.set;
  s.sun = shDay ? SH.sun * sun : SH.moon * moon; s.sunColor = shDay ? [1.15 - 0.1 * warm, 0.50 + 0.30 * warm, 0.20 + 0.36 * warm] : SH.moonColor; s.skyColor = shAt(SH_SKY.sky, shNow); s.sky = shAt(SH_SKY.much, shNow) * SH.sky; s.men = shDay ? 0.5 * sun : 0.35 * moon; mlMen.material.opacity = Math.max(0.01, s.men); s.glare = shDay ? 0.35 * sun : 0;
  s.brightness = SH.brightness * (1 + (SH.byDay - 1) * sun) * (inHouse(camera.position.x, camera.position.z) ? 1 + (SH.rooms - 1) * (1 - 0.6 * sun) : 1);
  u.mlSunC.value.copy(mlC(s.sunColor)).multiplyScalar(s.sun); p.haze[0] = shAt(SH_SKY.a, shNow); p.haze[1] = shAt(SH_SKY.b, shNow); u.mlHazeD.value = SH.haze * (1 + 0.5 * warm); mlBg.setRGB(...p.haze[0].map(v => mlTone1(v) * 0.9));
  u.mlHzD.value.copy(shDay ? shWant.set(SH_SUN.x, 0, SH_SUN.z).normalize() : p.haveDir);
  if (mlSky) { const q = mlSky.material.uniforms; q.zen.value.set(...shAt(SH_SKY.zen, shNow)); q.glow.value.set(...shAt(SH_SKY.glow, shNow)); q.cloudC.value.set(...shAt(SH_SKY.cloud, shNow)); q.stars.value = shDay ? 0 : 1; if (shDay) q.disc.value.set(26 * sun, 14 * sun, 5 * sun); else q.disc.value.set(1.5 * moon, 1.45 * moon, 1.25 * moon); }
  u.shOn.value = 1; if (!u.shRoom.value) shRoomLight(); shLampT += dt; const fl = 0.9 + 0.06 * Math.sin(shLampT * 9) + 0.05 * Math.sin(shLampT * 14.7 + 1); u.shLamp.value.setRGB(1, 0.50, 0.17).multiplyScalar(SH.lamps * fl * (1 - 0.35 * warm)); for (const f of shFlames) f.material.opacity = 0.75 * fl;
  for (const g of shGlowSprites) g.material.opacity = 0.6 * (1 - 0.8 * warm);
  if (shBeams) { shBeams.visible = SH.beams > 0 && camera.position.z < 1; const k = SH.beams * gkSmooth((-1.4 - camera.position.z) / 1.8) * (shDay ? 0.13 * sun : 0.022 * moon); shBeams.material.color.setRGB(k * (shDay ? 1 : 0.55), k * (shDay ? 0.68 : 0.75), k * (shDay ? 0.38 : 1)); }
}
let shOrderT = 0;
function shAfter(dt) { // after the shadows have been drawn
  if (mlKey !== shKey) { shKey = mlKey; shMakeBeams(); }
  if (--shOrderT < 0) { shOrderT = 15; for (const L of dressLods) if (mlOurs(L)) { L.near.forEach(snFar); L.far.forEach(snFar); } for (const o of GK_SQ.group.children) o.renderOrder = o.isInstancedMesh ? 0.96 : 0.94; for (const o of houseGroup.children) if (o.isMesh && !o.material.transparent) { snFar(o); if (o.geometry.boundingSphere && o.geometry.boundingSphere.radius > 150) o.renderOrder = 0.95; } }
  shTankShade();
}
/* ---------- The long shadow of a tank: its own shape laid flat on the ground ---------- */
const shShadeMat = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.4, depthFunc: THREE.LessDepth, fog: false }), shFlat = new THREE.Matrix4();
function shTankShade() {
  shShadeMat.opacity = shDay ? 0.5 * gkSmooth((shNow - 0.33) / 0.4) : 0;
  for (const t of tanks) { if (!t.shade) { t.shade = [t.hull, t.turret].map(m => { const s = new THREE.Mesh(m.geometry, shShadeMat); s.matrixAutoUpdate = false; s.frustumCulled = false; s.userData.painted = true; s.renderOrder = 1; houseGroup.add(s); return s; }); }
    const gy = groundY(t.pos.x, t.pos.z) + 0.12, S = SH_SUN; shFlat.set(1, -S.x / S.y, 0, gy * S.x / S.y, 0, 0.0004, 0, gy, 0, -S.z / S.y, 1, gy * S.z / S.y, 0, 0, 0, 1); t.g.updateMatrixWorld(); // (a hair of height is kept, so no part is darkened twice)
    t.shade.forEach((s, i) => { s.visible = shDay && !(t.delay > 0); s.matrix.multiplyMatrices(shFlat, (i ? t.turret : t.hull).matrixWorld); s.matrixWorldNeedsUpdate = true; }); }
}

/* ---------- German tanks: the same size as before, with wheels, tracks, sloped plates, hatches and a muzzle brake ---------- */
function shTankShapes() {
  const H = [], T = [], c = ['#53574e', '#4b4f47', '#5b5f55', '#42463f'], B = (L, w, h, d, x, y, z, col, rx = 0, ry = 0, rz = 0) => L.push([tf(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz), col || c[L.length % 4]]), C = (L, r0, r1, h, x, y, z, col, ax = 'y', n = 12) => { const g = new THREE.CylinderGeometry(r0, r1, h, n); if (ax === 'x') g.rotateZ(Math.PI / 2); if (ax === 'z') g.rotateX(Math.PI / 2); L.push([g.translate(x, y, z), col || c[L.length % 4]]); };
  B(H, 1.9, 0.75, 5.2, 0, 0.85, -0.05); B(H, 2.86, 0.55, 3.9, 0, 1.45, -0.55); B(H, 2.8, 0.08, 4.4, 0, 1.75, -0.45, c[1]); B(H, 1.9, 0.08, 1.3, 0, 1.2, 2.25, c[2], 0.12); B(H, 1.9, 0.75, 0.1, 0, 0.92, 2.72, c[0], -0.25); B(H, 2.7, 0.62, 0.12, 0, 1.5, 1.43, c[2], -0.14); B(H, 1.9, 0.6, 0.1, 0, 0.95, -2.7, c[3], 0.2);
  B(H, 0.5, 0.16, 0.08, -0.65, 1.62, 1.52, '#1e1f1d'); C(H, 0.13, 0.13, 0.12, 0.65, 1.55, 1.53, c[1], 'z'); C(H, 0.03, 0.03, 0.4, 0.65, 1.55, 1.7, '#1e1f1d', 'z', 6);
  for (const s of [-1, 1]) { const x = s * 1.42; B(H, 0.62, 0.05, 5.9, x, 1.18, 0, c[1]); B(H, 0.6, 0.05, 0.5, x, 1.06, 3.08, c[1], 0.45);
    for (let k = 0; k < 8; k++) { const z = -1.95 + k * 0.53; C(H, 0.24, 0.24, 0.36, x, 0.31, z, '#2a2b28', 'x', 14); C(H, 0.16, 0.16, 0.4, x, 0.31, z, c[k % 4], 'x', 10); C(H, 0.05, 0.05, 0.44, x, 0.31, z, '#3c3e39', 'x', 6); } for (const z of [-1.4, -0.45, 0.5, 1.4]) C(H, 0.11, 0.11, 0.34, x, 0.93, z, '#3c3e39', 'x', 10);
    C(H, 0.36, 0.36, 0.3, x, 0.68, 2.5, c[2], 'x', 14); C(H, 0.13, 0.13, 0.42, x, 0.68, 2.5, '#3c3e39', 'x', 8); C(H, 0.32, 0.32, 0.3, x, 0.6, -2.55, c[0], 'x', 14); // drive wheel, idler
    const path = [[-2.55, 0.24], [-2.0, 0.03], [1.85, 0.03], [2.5, 0.28], [2.88, 0.68], [2.5, 1.07], [-2.55, 0.96], [-2.9, 0.6]]; for (let i = 0; i < path.length; i++) { const [z0, y0] = path[i], [z1, y1] = path[(i + 1) % path.length], l = Math.hypot(z1 - z0, y1 - y0), n = Math.max(1, Math.round(l / 0.17)), a = Math.atan2(y1 - y0, z1 - z0); for (let k = 0; k < n; k++) { const u = (k + 0.5) / n; B(H, 0.42, 0.06, l / n - 0.03, x, y0 + (y1 - y0) * u, z0 + (z1 - z0) * u, k % 2 ? '#2b2a27' : '#35332e', -a); } B(H, 0.34, 0.03, l, x, (y0 + y1) / 2, (z0 + z1) / 2, '#1d1c1a', -a); }
    B(H, 0.32, 0.22, 0.8, s * 1.4, 1.33, -1.7, c[3]); B(H, 0.3, 0.16, 0.5, s * 1.4, 1.3, 0.9, '#4a4334'); B(H, 0.05, 0.05, 1.8, s * 1.62, 1.25, -0.3, '#5a4a32'); C(H, 0.08, 0.1, 0.14, s * 1.4, 1.3, 2.4, c[2], 'z', 10); }
  for (const x of [-0.6, 0.6]) { B(H, 0.7, 0.05, 0.95, x, 1.81, -1.8, c[2]); for (let k = 0; k < 5; k++) B(H, 0.6, 0.03, 0.05, x, 1.85, -2.15 + k * 0.17, '#33352f'); } C(H, 0.17, 0.17, 1.5, 0, 1.05, -2.95, '#4a3a30', 'x', 12); B(H, 0.55, 0.05, 0.5, 0.65, 1.8, 1.05, c[3]); B(H, 0.55, 0.05, 0.5, -0.65, 1.8, 1.05, c[3]);
  for (let k = 0; k < 5; k++) B(H, 0.38, 0.12, 0.2, -0.8 + k * 0.4, 0.95 + (k % 2) * 0.02, 2.86, '#36342f', -0.25); // spare track links on the nose
  { const sh = new THREE.Shape([[-0.62, 1.0], [0.62, 1.0], [0.98, 0.2], [0.92, -0.85], [0.5, -1.2], [-0.5, -1.2], [-0.92, -0.85], [-0.98, 0.2]].map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ExtrudeGeometry(sh, { depth: 0.72, bevelEnabled: false }).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.3) p.setXYZ(i, p.getX(i) * 0.88, p.getY(i), p.getZ(i) * 0.9); g.computeVertexNormals(); T.push([g.toNonIndexed ? g : g, c[0]]); }
  B(T, 1.0, 0.5, 0.3, 0, 0.4, 1.02, c[1]); C(T, 0.17, 0.2, 0.5, 0, 0.42, 1.3, c[2], 'z'); C(T, 0.065, 0.085, 2.3, 0, 0.42, 2.6, c[3], 'z', 12); C(T, 0.12, 0.12, 0.13, 0, 0.42, 3.72, '#3a3c37', 'z'); C(T, 0.12, 0.12, 0.13, 0, 0.42, 3.95, '#3a3c37', 'z'); C(T, 0.03, 0.03, 0.3, 0.36, 0.42, 1.25, '#1e1f1d', 'z', 6);
  C(T, 0.34, 0.37, 0.3, 0, 0.86, -0.6, c[2], 'y', 14); C(T, 0.28, 0.3, 0.05, 0, 1.03, -0.6, c[3], 'y', 14); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28; B(T, 0.18, 0.07, 0.05, Math.sin(a) * 0.36, 0.9, -0.6 + Math.cos(a) * 0.36, '#1b1c1a', 0, a); } B(T, 1.3, 0.42, 0.5, 0, 0.42, -1.35, c[1]); for (const s of [-1, 1]) B(T, 0.05, 0.4, 0.45, s * 0.93, 0.38, -0.1, c[3], 0, s * -0.05, s * 0.14);
  for (const s of [-1, 1]) { B(T, 0.02, 0.34, 0.1, s * 0.905, 0.38, -0.62, '#c8c6ba', 0, 0, s * 0.14); B(T, 0.02, 0.1, 0.34, s * 0.905, 0.38, -0.62, '#c8c6ba', 0, 0, s * 0.14); }
  return [mergeColored(H), mergeColored(T)];
}
