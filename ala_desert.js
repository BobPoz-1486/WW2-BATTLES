/* =====================================================================
   EL ALAMEIN: the desert, one piece of land for all three parts. You drive toward -z (west); +x is north, toward the coast.
   Stony plains, soft sand, low dunes, rocky ledges and shallow dips that hide a tank. Settings: CONFIG.island and CONFIG.times.
   The way the land is drawn (squares, light, haze, sky, stones) comes from iwo_island.js; ala_build.py takes those pieces out of it.
     iwBuild(group)   makes everything      iwH(x, z)   height of the ground     alaSoft(x, z)   how soft the sand is (0 to 1)
     iwUpdate(dt)     every frame           alaTime(k)  'day', 'dawn' or 'moon'
   ===================================================================== */
const IW = CONFIG.island;
//IWO helpers
const ALA = { x0: -1024, x1: 1024, z0: -1536, z1: 1024, edge: 20, sea: 9 }; // the land that is shaped; beyond it the plain runs on flat
const ALA_TRACKS = [[[14, 1000], [6, 860], [-10, 720], [8, 560], [30, 420], [10, 260], [-24, 90], [-6, -90], [20, -280], [4, -470], [-30, -680], [-10, -900], [10, -1200], [0, -1500]], [[-520, 560], [-260, 520], [8, 545], [300, 470], [640, 500]], [[-700, -330], [-330, -300], [18, -300], [420, -350], [900, -300]], [[-900, -730], [-260, -705], [0, -692], [380, -715], [900, -690]], [[640, 1000], [640, -1536]]]; // desert tracks worn by lorries
function alaTrack(x, z) { let d = 1e9; for (const L of ALA_TRACKS) for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), q = Math.hypot(x - ax - dx * k, z - az - dz * k); if (q < d) d = q; } return d + (iwNoise(x / 23, z / 23) - 0.5) * 5; }
const alaSoft = (x, z) => iwStep(0.5, 0.68, iwNoise(x / 250 + 40, z / 250 + 3) * 0.75 + iwNoise(x / 70, z / 70 + 9) * 0.25);
const ALA_DIPS = [[-152, 0.1], [-284, -0.08], [-446, 0.07], [-528, -0.06]]; // long hollows across your way that hide a tank: how far west, and how much they slant
function iwBase(x, z) { // the land before the shells hit it
  let h = 24 + (iwNoise(x / 310 + 2, z / 310 + 7) - 0.5) * 25 + (iwNoise(x / 120 + 9, z / 120) - 0.5) * 10 + (iwNoise(x / 37, z / 37) - 0.5) * 2 + (iwNoise(x / 11, z / 11) - 0.5) * 0.45;
  const n = iwNoise(x / 175 + 5, z / 150 + 2) + (iwNoise(x / 24, z / 24) - 0.5) * 0.035; h += 2.6 * iwStep(0.56, 0.6, n) + 2.2 * iwStep(0.71, 0.745, n); // rocky ledges
  const t = alaTrack(x, z), s = alaSoft(x, z) * (0.12 + 0.88 * iwStep(5, 34, t)); if (s > 0) { const u = (z * 0.9 + x * 0.35 + (iwNoise(x / 60, z / 60) - 0.5) * 46) / 44, f = u - Math.floor(u); h += s * (0.5 + iwNoise(x / 50 + 8, z / 50)) * 2 * (f < 0.72 ? iwStep(0, 0.72, f) : 1 - iwStep(0.72, 1, f)); } // dunes: a long gentle side and a short steep one
  if (z < -110 && z > -570 && Math.abs(x) < 330) for (const [dz, k] of ALA_DIPS) { const q = Math.abs(z - dz - x * k - (iwNoise(x / 60 + 3, dz) - 0.5) * 22); if (q < 21) h -= 3 * (1 - iwStep(3, 21, q)) * (1 - iwStep(210, 330, Math.abs(x))); }
  if (t < 14) h -= 0.22 * (1 - iwStep(2, 6, t));
  const e = Math.min(x - ALA.x0, ALA.x1 - x, z - ALA.z0, ALA.z1 - z); h = iwMix(ALA.edge, h, iwStep(10, 230, e)); if (x > 655) h = iwMix(h, ALA.sea + 2 + (h - 20) * 0.12, iwStep(655, 745, x)); return x > 770 ? iwMix(h, ALA.sea - 3 - Math.max(0, x - 860) * 0.03, iwStep(770, 870, x)) : h; // down to the beach
}
const iwCraters = new Map(), iwCraterList = [];
{
  const add = (x, z, r) => { iwCraterList.push([x, z, r]); const R = r * 1.7; for (let i = Math.floor((x - R) / 16); i <= Math.floor((x + R) / 16); i++) for (let j = Math.floor((z - R) / 16); j <= Math.floor((z + R) / 16); j++) { const k = i * 1000 + j; if (!iwCraters.has(k)) iwCraters.set(k, []); iwCraters.get(k).push([x, z, r]); } };
  for (let k = 0, n = 0; n < IW.craters && k < 5000; k++) { const x = (iwHash(k, 1) - 0.5) * 900, z = -1100 + iwHash(k, 2) * 1750, r = 1.2 + Math.pow(iwHash(k, 3), 2.2) * 2.8; if (iwCraterList.some(c => Math.hypot(c[0] - x, c[1] - z) < (c[2] + r) * 1.4)) continue; add(x, z, r); n++; }
}
function iwH0(x, z) { // the finished ground (exact)
  let h = iwBase(x, z), list = iwCraters.get(Math.floor(x / 16) * 1000 + Math.floor(z / 16));
  if (list) for (const [cx, cz, r] of list) { const q = Math.hypot(x - cx, z - cz) / r; if (q < 1.7) h += q < 1 ? -Math.min(1.1, r * 0.32) * (1 - q * q) + 0.12 * r * q * q : 0.12 * r * (1 - iwStep(1, 1.7, q)); }
  return h;
}
//IWO cache

/* ---------- One picture of the whole land: sun and shade, hollows, soft sand ---------- */
const IW_SUN = V(...IW.sunFrom).normalize();
const IW_MAP = { x0: ALA.x0, z0: ALA.z0, w: ALA.x1 - ALA.x0, d: ALA.z1 - ALA.z0, nx: 512, nz: 640 }, alaShape = { H: null, S: null }; // 4 m a dot
function iwPicture() {
  const { x0, z0, w, nx, nz } = IW_MAP, cs = w / nx, out = new Uint8Array(nx * nz * 4); if (!alaShape.H) { alaShape.H = new Float32Array(nx * nz); alaShape.S = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * cs, z = z0 + (j + 0.5) * cs; alaShape.H[j * nx + i] = iwBase(x, z); alaShape.S[j * nx + i] = alaSoft(x, z); } }
  const { H, S } = alaShape, at = (i, j) => i < 0 || j < 0 || i >= nx || j >= nz ? 0 : H[Math.floor(j) * nx + Math.floor(i)], flat = Math.hypot(IW_SUN.x, IW_SUN.z), ux = IW_SUN.x / flat, uz = IW_SUN.z / flat, up = IW_SUN.y / flat * cs;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, h = H[k]; let lit = 1, open = 0; for (let s = 1.5; s < 34 && lit; s += s < 8 ? 1 : 2.5) { const over = at(i + 0.5 + ux * s, j + 0.5 + uz * s) - h - up * s; if (over > 0) lit = Math.min(lit, 1 - clamp(over / (0.5 + s * 0.12), 0, 1)); }
    for (let a = 0; a < 8; a++) { let m = 0; for (const s of [2, 5, 10]) m = Math.max(m, (at(i + 0.5 + Math.cos(a * 0.785) * s, j + 0.5 + Math.sin(a * 0.785) * s) - h) / (s * cs)); open += 1 / (1 + m * 2.4); } open /= 8;
    if (!i || !j || i === nx - 1 || j === nz - 1) { lit = 1; open = 1; } out[k * 4] = lit * 255; out[k * 4 + 1] = open * 255; out[k * 4 + 2] = 255; out[k * 4 + 3] = S[k] * 255;
  }
  const t = new THREE.DataTexture(out, nx, nz, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
//IWO grain
//IWO light

/* ---------- The ground: big squares far away, 1 m squares close to you ---------- */
const iwLand = { group: null, roots: [], made: 0, live: [], n: 32, mat: null, I: null };
function iwLandMat() {
  return iwShader('vN = normal; vK = mk; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;', `
    vec4 m = texture2D(isle, (vW.xz - box.xy) * box.zw); float d = distance(vW, cameraPosition), near = 1. - smoothstep(18., 85., d), mid1 = 1. - smoothstep(90., 420., d);
    vec2 p = vW.xz, q = vec2(p.x * .8 - p.y * .6, p.x * .6 + p.y * .8); vec3 N = normalize(vN);
    vec3 big = texture2D(grain, q / 260.).rgb, mid = texture2D(grain, p / 41.).rgb, sm = texture2D(grain, q / 7.7).rgb, tiny = texture2D(grain, p / 1.9).rgb, grit = texture2D(grain, q / .83).rgb; tiny.b *= 2. * grit.b + .2;
    float steep = 1. - N.y, soft = smoothstep(.32, .68, m.a + (mid.r - .5) * .55 + (sm.r - .5) * .25), rock = smoothstep(.085, .2, steep + (sm.r - .5) * .09) * (1. - soft), fine = mix(.5, tiny.g, near);
    // soft sand: pale and warm, with ripples blown across it
    float wob = sm.r * 4. + mid.r * 7., rip = sin(q.y * 14. + wob * 2.2) * (1. - smoothstep(5., 26., d)), swell = sin(q.y * 1.15 + mid.r * 9.) * mid1;
    vec3 sand = mix(vec3(.335, .265, .178), vec3(.43, .352, .245), clamp(mid.r * .6 + big.r * .5 + fine * .2 - .15, 0., 1.)); sand *= (1. + rip * .035 + swell * .03) * (1. + (grit.g - .5) * .34 * (1. - smoothstep(4., 22., d)) + (sm.g - .5) * .12 * mid1);
    // stony desert: gravel lying close together, with bare sand showing between
    float peb = max(sm.b * .55 * mid1, tiny.b * near); vec3 gravel = mix(vec3(.265, .212, .148), vec3(.41, .335, .238), clamp(sm.r * .55 + mid.r * .55 + fine * .45 - .35, 0., 1.)); gravel = mix(gravel, mix(vec3(.17, .145, .115), vec3(.47, .415, .33), grit.r), clamp(peb * .75, 0., 1.));
    gravel = mix(gravel, vec3(.235, .215, .135), smoothstep(.56, .74, big.g * .3 + mid.g * .35 + sm.r * .5) * .28 * mid1);
    vec3 lay = texture2D(grain, vec2((p.x + p.y) * .3, vW.y * 2.4) / 9.).rgb, lay2 = texture2D(grain, vec2(p.x - p.y, vW.y * 3.4) / 2.6).rgb;
    vec3 stone = mix(vec3(.255, .205, .145), vec3(.52, .45, .345), clamp(lay.r + (lay2.g - .5) * .6 * near + fine * .3 - .3, 0., 1.));
    vec3 c = mix(mix(gravel, sand, soft), stone, rock); c = mix(c, vec3(.43, .345, .235) * (.86 + .28 * sm.r), vK.y * .72 * (1. - rock));   // worn tracks, and earth thrown up by shells
    vec2 g = vec2(texture2D(grain, q / 7.7 + vec2(.006, 0.)).r - sm.r, texture2D(grain, q / 7.7 + vec2(0., .006)).r - sm.r) * 2.6 * (1. - smoothstep(60., 260., d)) * (1. - soft * .6) + (vec2(tiny.g, texture2D(grain, p / 1.9 + .013).g) - .5) * .4 * near * (1. - soft * .55);
    g += soft * vec2(.6, .8) * (cos(q.y * 14. + wob * 2.2) * .2 * (1. - smoothstep(5., 26., d)) + cos(q.y * 1.15 + mid.r * 9.) * .05 * mid1) * (1. - vK.y); g += rock * mid1 * vec2(lay2.r - .5, lay.g - .5) * .8; N = normalize(N + vec3(-g.x, 0., -g.y));
    float lit = m.r * max(dot(N, sun), 0.); vec3 E = normalize(cameraPosition - vW); vec3 c0 = c * vK.x; c = c0 * (skyC * m.g * (.6 + .4 * N.y) + sunC * lit);
    float air = smoothstep(.0, .035, abs(E.y)); vec3 o = hazed(c, d, 0.); o = mix(mix(o, hazeC, .55 * smoothstep(260., 900., d)), o, air);                       // the shimmer low over hot ground far away
    gl_FragColor = vec4(o + c0 * flare(N) + flashL.w * vec3(1., .7, .38) * c / (1. + .012 * dot(flashL.xyz - vW, flashL.xyz - vW)), 1.);`, { vary: 'varying vec3 vN; varying vec2 vK;', attr: 'attribute vec2 mk;' });
}
//IWO squares
function alaBeyond() { // the flat plain outside the shaped land, out to the horizon
  const F = 9000, L = [], { x0, x1, z0, z1, edge } = ALA, Q = (a, b, c, d) => { const g = new THREE.PlaneGeometry(b - a, d - c, 6, 6).rotateX(-Math.PI / 2).translate((a + b) / 2, edge - 0.02, (c + d) / 2); L.push([g, '#fff']); }; Q(-F, x0, -F, F); { const g = new THREE.PlaneGeometry(F, F * 2, 2, 2).rotateX(-Math.PI / 2).translate(x1 + F / 2, 1, 0); L.push([g, '#fff']); } Q(x0, x1, -F, z0); Q(x0, x1, z1, F);
  const g = mergeColored(L), n = g.attributes.position.count, mk = new Float32Array(n * 2); for (let i = 0; i < n; i++) mk[i * 2] = 1; g.setAttribute('mk', new THREE.BufferAttribute(mk, 2)); const m = new THREE.Mesh(g, iwLand.mat); m.frustumCulled = false; return m;
}

/* ---------- The sky: hot and pale, a few high thin clouds; stars and a moon at night ---------- */
const alaNight = { value: 0 }, alaGuns = { value: 0 }; iwU.night = alaNight; iwU.guns = alaGuns; // guns = how hard the big guns fire along the horizon (0 = silent)
function iwSky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), iwShader('vD = position; vW = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww;', `
    vec3 D = normalize(vD); float up = max(D.y, 0.), s = max(dot(D, sun), 0.); vec3 c = mix(hazeC, zenC, pow(up, .42)); c += (1. - night) * sunC * (.07 * pow(s, 5.) + .2 * pow(s, 50.) + 6. * smoothstep(.99985, .99995, s));
    if (D.y > .02) { vec2 q = D.xz / (D.y + .16); float n = texture2D(grain, vec2(q.x * .05, q.y * .16) + time * .0003).r * .65 + texture2D(grain, vec2(q.x * .17, q.y * .5) + time * .0005).r * .35, cl = smoothstep(.5, .78, n) * smoothstep(.03, .25, D.y); c = mix(c, hazeC * .35 + sunC * .36 + skyC * .1, cl * .42 * (1. - night * .8)); }
    if (night > 0.) { c += night * vec3(.9, .95, 1.) * (.12 * pow(s, 60.) + smoothstep(.99955, .99965, s) * (.8 + .2 * texture2D(grain, D.xy * 9.).r)); vec3 a = abs(D); vec2 u = (a.y > a.x && a.y > a.z ? D.xz / a.y : a.x > a.z ? D.zy / a.x : D.xy / a.z) * 46.; vec2 i = floor(u), f = fract(u) - .5; float h = fract(sin(dot(i, vec2(127.1, 311.7)) + dot(sign(D), vec3(3., 7., 13.))) * 43758.5453), h2 = fract(h * 91.7); c += night * step(.8, h) * h2 * h2 * smoothstep(.16, .03, length(f - (vec2(h2, fract(h * 37.)) - .5) * .6)) * smoothstep(.03, .3, D.y); }
    if (guns > 0.) { float az = atan(D.x, abs(D.z)), east = step(0., D.z), sum = 0.; for (int k = 0; k < 4; k++) { float fk = float(k), n = 5. + fk * 1.7, j = az * n + fk * .37, i = floor(j), ph = fract(sin(i * 91.7 + fk * 17.3 + east * 5.) * 437.58), q = fract(time * (.7 + .6 * ph) + ph * 7.), w = (fract(j) - .5) * .5 / n * 2.; float s2 = w * w + (up - .004) * (up - .004) * 1.5, R = mix(520., 1500., ph); float in1 = 1. - 4. * (fract(j) - .5) * (fract(j) - .5); sum += exp(-q * 7.) * in1 * in1 * (exp(-s2 * R) * 1.5 + .16 * exp(-up * 16.)); } c += guns * vec3(1., .6, .26) * (sum + .1 * exp(-up * 14.)) * mix(.3, 1.3, east) * smoothstep(0., .3, abs(D.z)); }   // flashes of hundreds of guns behind you, and shells bursting far ahead
    gl_FragColor = vec4(c, 1.);`, { vary: 'varying vec3 vD;', head: 'uniform float night, guns;', more: { side: THREE.BackSide, depthWrite: false } }));
  m.frustumCulled = false; m.renderOrder = -2; return m;
}

/* ---------- Things lying about in the desert ---------- */
//IWO things
//IWO smoke
//IWO bits

/* ---------- Making it all, the time of day, and every frame ---------- */
function alaWall(L, x, z, r, n, gap, size = 1) { // a ring of piled stones: the ground was too hard to dig, so men built these to lie behind
  for (let k = 0; k < n; k++) { const a = k / n * 6.283; if (Math.abs(a - gap) < 0.45) continue; for (let j = 0; j < 2; j++) { const q = r + (iwHash(k, j) - 0.5) * 0.3, px = x + Math.sin(a + j * 0.13) * q, pz = z + Math.cos(a + j * 0.13) * q, s = (0.24 + iwHash(k + 9, j) * 0.14) * size; L.push([tf(iwRock(k + j * 7, 0.8), px, iwH0(px, pz) + 0.12 + j * 0.26, pz, k, k * 2, 0, s * 1.3, s, s), ['#7c6a4e', '#8d7a5b', '#6b5b43'][(k + j) % 3]]); } }
}
const alaFixed = [[52, 700], [-46, 610], [70, 505], [-75, 410], [38, 330], [-60, 240], [90, 150], [-30, 20]]; // stone rings along the way
const ALA_CLEAR = [[36, 512, 14], [-30, -424, 6], [30, -418, 6], [62, -462, 7], [-74, -446, 6], [-22, -52, 4], [18, -58, 4], [-4, -78, 4], [4, -432, 4], [-52, -432, 4]]; // no stones or bushes here: people and guns stand on these spots
function alaSea() { // the Mediterranean, north of the coast road
  const m = new THREE.Mesh(new THREE.PlaneGeometry(9000, 18000, 1, 1).rotateX(-Math.PI / 2).translate(775 + 4500, ALA.sea, 0), iwShader('vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;', `
    float d = distance(vW, cameraPosition), out1 = smoothstep(840., 1080., vW.x), n1 = texture2D(grain, vW.xz / 60. + time * .006).r, n2 = texture2D(grain, vW.zx / 17. - time * .013).g, n3 = texture2D(grain, vW.xz / 5. + time * .03).r; vec3 E = normalize(cameraPosition - vW); vec3 N = normalize(vec3(n1 + n2 - 1., 5., n2 + n3 - 1.)); float F = pow(1. - max(dot(N, E), 0.), 4.);
    vec3 c = mix(vec3(.1, .42, .43), vec3(.02, .15, .29), out1) * (.8 + .4 * n1) * (skyC * .6 + sunC * .5 * max(sun.y, 0.)); c = mix(c, mix(hazeC, zenC, .5), clamp(F, 0., .75)); c += sunC * pow(max(dot(N, normalize(E + sun)), 0.), 180.) * .8; float foam = smoothstep(.62, .75, n2 * .6 + n3 * .5) * smoothstep(872., 828., vW.x + 14. * sin(vW.z * .05 + time * .5) + 10. * n1); c = mix(c, vec3(.85) * (skyC * .6 + sunC * .5), foam * .8);
    gl_FragColor = vec4(hazed(c, d, 0.), 1.);`)); m.frustumCulled = false; return m;
}
function iwBuild(G) {
  iwU.isle.value = iwPicture(); iwU.grain.value = iwGrain(3); iwMats.lit = iwLitMat(); iwMats.soft = iwSoftMat(); iwLand.mat = iwLandMat(); iwLand.group = new THREE.Group(); G.add(iwLand.group, alaBeyond(), alaSea(), iwSky());
  for (let x = ALA.x0; x < ALA.x1; x += 512) for (let z = ALA.z0; z < ALA.z1; z += 512) iwLand.roots.push(iwNode(x, z, 512));
  const spot = (k, s) => { const near = iwHash(k, s) < 0.6; return [(iwHash(k, s + 1) - 0.5) * (near ? 420 : 1500), 990 - iwHash(k, s + 2) * 2300]; }, clear = (x, z, r) => alaTrack(x, z) > r && !alaFixed.some(f => Math.hypot(f[0] - x, f[1] - z) < 7) && !ALA_CLEAR.some(f => Math.hypot(f[0] - x, f[1] - z) < f[2]);
  for (let v = 0; v < 3; v++) iwScatter(G, paint(iwRock(v * 5 + 1, 0.6), ['#8a7656', '#9b8765', '#75644a'][v]), Math.round(IW.stones * DETAIL / 3), k => { const [x, z] = spot(k + v * 4000, 11), big = iwHash(k, v + 30), s = 0.16 + Math.pow(big, 7) * 1.5; if (!clear(x, z, 4 + s * 2) || alaSoft(x, z) > 0.5) return null; return { x, z, y: iwH0(x, z) + s * 0.1, s, ry: k, rx: (big - 0.5) * 0.5, sx: 1.25, solid: s > 0.75 ? s : 0 }; }, 0.8);
  for (let v = 0; v < 2; v++) iwScatter(G, alaBush(v * 11), Math.round(IW.scrub * DETAIL / 2), k => { const [x, z] = spot(k + v * 5000, 41); if (!clear(x, z, 3) || iwNoise(x / 55, z / 55) < 0.42) return null; return { x, z, y: iwH0(x, z) - 0.04, s: 0.5 + iwHash(k, 7) * 0.75, ry: k }; }, 0.7);
  { let k = 0; const P = ALA_TRACKS[0], at = []; for (let i = 1; i < P.length; i++) for (let s = 0; s < 1; s += 48 / Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])) at.push([iwMix(P[i - 1][0], P[i][0], s), iwMix(P[i - 1][1], P[i][1], s)]); // poles with tin signs, as on the real Sun, Moon and Star tracks up to the front
    iwScatter(G, alaPole(), at.length, () => { const p = at[k]; if (!p) return null; const side = k % 2 ? 6.5 : -6.5, x = p[0] + side, z = p[1]; k++; return { x, z, y: iwH0(x, z) - 0.1, s: 1, ry: (iwHash(k, 3) - 0.5) * 0.7, rz: (iwHash(k, 4) - 0.5) * 0.2 }; }, 0.9); }
  const L = []; alaFixed.forEach(([x, z], i) => alaWall(L, x, z, 1.9, 13, i % 6)); const fixed = new THREE.Mesh(mergeColored(L), iwMats.lit); G.add(fixed);
  iwBits.m = new THREE.InstancedMesh(paint(new THREE.IcosahedronGeometry(1, 0), '#7b684b'), iwMats.lit, Math.round(IW.pebbles * DETAIL)); iwBits.m.frustumCulled = false; iwBits.m.count = 0; G.add(iwBits.m); iwSmokeBuild(G); iwLandUpdate(false);
}
const paint = (g, hex) => mergeColored([[g, hex]]);
function alaPole() { // a pole with a star cut from tin and a petrol tin at its foot
  const S = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * 0.6283, r = i % 2 ? 0.13 : 0.31; S[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } S.closePath();
  return mergeColored([[tf(new THREE.CylinderGeometry(0.035, 0.045, 2.3, 6), 0, 1.15, 0), '#5a4630'], [tf(new THREE.ExtrudeGeometry(S, { depth: 0.02, bevelEnabled: false }), 0, 2.05, 0.04), '#d9d2bf'], [tf(new THREE.BoxGeometry(0.24, 0.34, 0.24), 0.3, 0.25, 0.05, 0.1, 0.5), '#8b8a7a']]);
}
function alaBush(seed) { // camel thorn: a low round tangle of grey-green twigs
  const L = [], q = k => iwHash(seed + 3, k); for (let k = 0; k < 15; k++) { const a = k * 2.4, l = 0.4 + q(k) * 0.5, lean = 0.25 + q(k + 20) * 1.05, dx = Math.sin(lean) * Math.cos(a), dz = Math.sin(lean) * Math.sin(a), up = Math.cos(lean); L.push([tf(new THREE.ConeGeometry(0.016, l, 3), dx * l * 0.5, up * l * 0.5, dz * l * 0.5, dz * 1.1, 0, -dx * 1.1), k % 3 ? '#6d6243' : '#574c35']); for (let m = 0; m < 6; m++) { const e = l * (0.45 + q(k * 7 + m) * 0.65), f = q(k * 9 + m + 60) * 6.28; L.push([tf(new THREE.CircleGeometry(0.05 + q(k + m) * 0.03, 3).scale(1, 0.5, 1), dx * e + Math.cos(f) * 0.09, up * e + 0.03, dz * e + Math.sin(f) * 0.09, f, f * 2, 0.5), ['#6f6c45', '#807a50', '#5d5c3a'][(k + m) % 3]]); } }
  return mergeColored(L);
}
let alaNow = 'day';
function alaTime(k) { // changes the light over the whole desert (takes a moment: the shadows are worked out again)
  if (k === alaNow) return; alaNow = k; const S = { ...IW, ...(CONFIG.times[k] || {}) }; IW_SUN.set(...S.sunFrom).normalize(); iwU.sunC.value.set(S.sunColour).multiplyScalar(S.sunPower); iwU.skyC.value.set(S.shadeColour).multiplyScalar(S.shadePower); iwU.hazeC.value.set(S.haze); iwU.haze.value = S.hazeThick; iwU.zenC.value.set(S.zenith); alaNight.value = k === 'moon' ? 1 : 0;
  const old = iwU.isle.value; iwU.isle.value = iwPicture(); if (old) old.dispose();
}
function iwUpdate(dt, jumped) { // jumped = the camera was put somewhere else (make everything near at once)
  iwU.time.value += dt; iwLandUpdate(jumped); iwBitsUpdate(); iwSmokeUpdate(dt); iwU.flashL.value.w *= Math.exp(-dt * 11);
  for (const I of iwThings) I.visible = Math.hypot(I.userData.at.x - camera.position.x, I.userData.at.y - camera.position.y, I.userData.at.z - camera.position.z) - I.userData.r < IW.thingsFar * I.userData.far;
}
