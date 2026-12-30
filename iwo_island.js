/* =====================================================================
   IWO JIMA: the whole island as one piece of land, shared by all three parts.
   Black sand terraces on the landing beach (the sea is +z), the volcano (Mount Suribachi) on your left as
   you land, the narrow neck of the island ahead, the airfield and the rocky north on your right.
   About a quarter of the real size, the volcano a bit taller for its width.
   Needs from the page: THREE, scene, camera, V, rand, pick, clamp, tf, mergeColored, DETAIL and CONFIG.island.
     iwBuild(group)    makes everything        iwH(x, z)      height of the ground
     iwUpdate(dt)      every frame             iwDepth(x, z)  how deep the sea is there (0 on land)
   ===================================================================== */
const IW = CONFIG.island;
const iwHash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const iwStep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const iwMix = (a, b, t) => a + (b - a) * t;
const iwNoise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (iwHash(i, j) * (1 - u) + iwHash(i + 1, j) * u) * (1 - v) + (iwHash(i, j + 1) * (1 - u) + iwHash(i + 1, j + 1) * u) * v; }; // 0 to 1

/* ---------- The shape of the land ---------- */
const IW_COAST = [[-150, 12], [-250, 62], [-400, 92], [-540, 62], [-640, -40], [-662, -170], [-605, -300], [-480, -372], [-330, -352], [-215, -296], [-60, -300], [150, -340], [400, -460], [650, -640], [950, -760], [1250, -700], [1400, -450], [1330, -150], [1150, 60], [950, 112], [700, 62], [400, 16], [150, 0]];
const VOLC = { x: -400, z: -140, r: 235, rim: 50, h: IW.volcano }; // the volcano: middle, foot, edge of the crater, height
const IW_FIELD = { x: 470, z: -150, w: 150, d: 34, h: 19 };        // the airfield
// the way up in Part 3: a winding path on the side facing the beaches and the neck
const IW_PATH = [[-196, -120], [-222, -152], [-236, -190], [-262, -206], [-276, -176], [-268, -140], [-272, -104], [-292, -92], [-304, -120], [-300, -154], [-306, -186], [-326, -196], [-336, -168], [-332, -136], [-338, -112], [-352, -118], [-362, -134]];
const IW_TOP = [-358, -138, VOLC.h - 3]; // where the flag goes up: across, toward the sea, height
function iwInland(x, z) { // metres from the sea (negative = out in the water)
  let best = 1e9, inside = false; const P = IW_COAST;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, az] = P[j], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), px = x - ax - dx * k, pz = z - az - dz * k;
    best = Math.min(best, px * px + pz * pz);
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
  }
  return (inside ? 1 : -1) * Math.sqrt(best) + (iwNoise(x / 38, z / 38) - 0.5) * 9 + (iwNoise(x / 11 + 40, z / 11) - 0.5) * 2.4;
}
const iwCone = r => { // the volcano's side, without gullies
  if (r < VOLC.rim) return VOLC.h - 24 * (1 - Math.pow(r / VOLC.rim, 2));
  return 9 + (VOLC.h - 9) * Math.pow(clamp(1 - (r - VOLC.rim) / (VOLC.r - VOLC.rim), 0, 1), 1.22);
};
const IW_TERR = [[0, 0], [10, 1], [17, 1.5], [21.5, 4.5], [24, 4.75], [39, 4.5], [44, 7.9], [47, 8.2], [61, 7.9], [66.5, 11.1], [70, 11.4], [96, 11.6], [170, 13.5], [400, 15]]; // the landing beach: three banks of loose sand
const iwLine = (list, v) => { for (let i = 1; i < list.length; i++) if (v < list[i][0]) { const [a, b] = list[i - 1], [c, d] = list[i]; return b + (d - b) * iwStep(a, c, v) * 0.35 + (d - b) * (v - a) / (c - a) * 0.65; } return list[list.length - 1][1]; };
const iwPathLen = []; { let l = 0; IW_PATH.forEach((p, i) => { if (i) l += Math.hypot(p[0] - IW_PATH[i - 1][0], p[1] - IW_PATH[i - 1][1]); iwPathLen.push(l); }); }
function iwOnPath(x, z) { // how far from the path, and how far along it (0 to 1)
  let d = 1e9, at = 0; for (let i = 1; i < IW_PATH.length; i++) { const [ax, az] = IW_PATH[i - 1], [bx, bz] = IW_PATH[i], dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), q = Math.hypot(x - ax - dx * k, z - az - dz * k); if (q < d) { d = q; at = (iwPathLen[i - 1] + (iwPathLen[i] - iwPathLen[i - 1]) * k) / iwPathLen[iwPathLen.length - 1]; } }
  return [d, at];
}
function iwBase(x, z) { // the land before the shells hit it
  const d = iwInland(x, z);
  if (d < 0) return Math.max(-14, d * 0.075 - 0.02);
  const east = z > -150 ? 1 : iwStep(-190, -150, z), beach = iwLine(IW_TERR, d + (iwNoise(x / 30, 7) - 0.5) * 7 * iwStep(4, 14, d)), other = Math.min(12, d * 0.17) + 3 * iwStep(80, 160, d);
  let h = iwMix(other, beach, east);
  const inl = iwStep(55, 110, d); h += inl * ((iwNoise(x / 42, z / 42) - 0.5) * 3.4 + (iwNoise(x / 15, z / 15) - 0.5) * 1.3);  // dips and rises
  const north = iwStep(250, 760, x); if (north > 0) { const rid = 1 - Math.abs(iwNoise(x / 95 + 3, z / 95) * 2 - 1); h += north * iwStep(20, 170, d) * (16 + 30 * rid * rid + 7 * iwNoise(x / 30, z / 30)); } // the broken, rocky north
  const fx = Math.abs(x - IW_FIELD.x) - IW_FIELD.w, fz = Math.abs(z - IW_FIELD.z) - IW_FIELD.d, f = 1 - iwStep(0, 34, Math.max(fx, fz)); h = iwMix(h, IW_FIELD.h, f);
  const vx = x - VOLC.x, vz = z - VOLC.z, r = Math.hypot(vx, vz);
  if (r < VOLC.r + 30) {
    const a = Math.atan2(vz, vx), cone = iwCone(r + (iwNoise(a * 3 + 20, 1) - 0.5) * 16), mid = iwStep(VOLC.r, VOLC.r - 60, r) * iwStep(VOLC.rim - 6, VOLC.rim + 40, r);
    const gul = Math.abs(iwNoise(a * 9 + 30 + r * 0.006, 4) * 2 - 1), gul2 = Math.abs(iwNoise(a * 21 + 60, r / 60) * 2 - 1); // gullies washed into its sides
    let c = cone - mid * (11 * Math.pow(1 - gul, 2) + 5 * Math.pow(1 - gul2, 2)) + mid * (iwNoise(x / 9, z / 9) - 0.5) * 3 + iwStep(VOLC.rim + 14, VOLC.rim, Math.abs(r - VOLC.rim)) * (iwNoise(x / 13, z / 13) - 0.4) * 7;
    c = Math.min(c, 2 + d * 1.5);                                       // cliffs where it meets the sea
    if (r < VOLC.r) h = Math.max(h, c); else h = Math.max(h, c - (r - VOLC.r) * 0.4);
    if (r < 245 && x > -385) { const [q, k] = iwOnPath(x, z); if (q < 8.5) { const y = iwMix(12.5, IW_TOP[2], k); h = iwMix(y, h, iwStep(2.4, 8.5, q)); } } // the path is cut into the side
    { const q = Math.hypot((x - IW_TOP[0]) * 0.8, (z - IW_TOP[1]) * 0.8); if (q < 17) h = iwMix(IW_TOP[2], h, iwStep(7.5, 17, q)); } // a flat place on the rim, for the flag
  }
  return h;
}

/* ---------- Shell craters (the same ones every time) ---------- */
const iwCraters = new Map(), iwCraterList = [];
{
  let n = 0; const add = (x, z, r) => { iwCraterList.push([x, z, r]); const R = r * 1.7; for (let i = Math.floor((x - R) / 16); i <= Math.floor((x + R) / 16); i++) for (let j = Math.floor((z - R) / 16); j <= Math.floor((z + R) / 16); j++) { const k = i * 1000 + j; if (!iwCraters.has(k)) iwCraters.set(k, []); iwCraters.get(k).push([x, z, r]); } };
  for (const [x, z, r] of IW.moreCraters || []) add(x, z, r); // (the ones a level puts there on purpose)
  for (let k = 0; n < IW.craters && k < 6000; k++) {
    const x = -260 + iwHash(k, 1) * 700, z = -300 + iwHash(k, 2) * 292, r = 1.5 + Math.pow(iwHash(k, 3), 2.4) * 5.6, d = iwInland(x, z);
    if (d < 25 || Math.hypot(x - VOLC.x, z - VOLC.z) < VOLC.r - 30 || iwOnPath(x, z)[0] < r + 6 || (Math.abs(x - IW_FIELD.x) < IW_FIELD.w && Math.abs(z - IW_FIELD.z) < 14 && k % 5)) continue;
    if (iwCraterList.some(c => Math.hypot(c[0] - x, c[1] - z) < (c[2] + r) * 1.15)) continue; add(x, z, r); n++;
  }
}
let iwUnder = null; // the floor of the tunnels, which lie far off to the side of the island (x over 2500)
function iwH0(x, z) { // the finished ground (exact)
  if (x > 2500) return iwUnder ? iwUnder(x, z) : 20;
  let h = iwBase(x, z), list = iwCraters.get(Math.floor(x / 16) * 1000 + Math.floor(z / 16));
  if (list) for (const [cx, cz, r] of list) { const q = Math.hypot(x - cx, z - cz) / r; if (q < 1.7) h += q < 1 ? -Math.min(2, r * 0.4) * (1 - q * q) + 0.12 * r * q * q : 0.12 * r * (1 - iwStep(1, 1.7, q)); }
  return h;
}
const iwCache = new Map(); // corners of the 1 m squares near you, worked out once
const iwCorner = (i, j) => { const k = (i + 4000) * 10000 + j + 4000; let h = iwCache.get(k); if (h === undefined) { if (iwCache.size > 60000) iwCache.clear(); h = iwH0(i, j); iwCache.set(k, h); } return h; };
const iwH = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j; return (iwCorner(i, j) * (1 - u) + iwCorner(i + 1, j) * u) * (1 - v) + (iwCorner(i, j + 1) * (1 - u) + iwCorner(i + 1, j + 1) * u) * v; };
const iwDepth = (x, z) => Math.max(0, -iwH(x, z));

/* ---------- One picture of the whole island: sun and shade, hollows, height near the sea, black sand ---------- */
const IW_SUN = V(...IW.sunFrom).normalize();
const IW_MAP = { x0: -1024, z0: -1024, w: 2816, d: 1408, nx: 704, nz: 352 }; // 4 m a dot
function iwPicture() {
  const { x0, z0, w, d, nx, nz } = IW_MAP, cs = w / nx, H = new Float32Array(nx * nz), S = new Float32Array(nx * nz), out = new Uint8Array(nx * nz * 4);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * cs, z = z0 + (j + 0.5) * cs, off = x < -760 || x > 1500 || z > 230 || z < -880; H[j * nx + i] = off ? -14 : iwBase(x, z); S[j * nx + i] = off ? 0 : iwInland(x, z); }
  const at = (i, j) => i < 0 || j < 0 || i >= nx || j >= nz ? -14 : H[Math.floor(j) * nx + Math.floor(i)], flat = Math.hypot(IW_SUN.x, IW_SUN.z), ux = IW_SUN.x / flat, uz = IW_SUN.z / flat, up = IW_SUN.y / flat * cs;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, h = H[k]; let lit = 1, open = 0;
    if (h > -1) { for (let s = 1.5; s < 60; s += s < 8 ? 1 : 2.5) { const over = at(i + 0.5 + ux * s, j + 0.5 + uz * s) - h - up * s; if (over > 0) lit = Math.min(lit, 1 - clamp(over / (0.5 + s * 0.12), 0, 1)); if (h + up * s > VOLC.h + 14 || !lit) break; }
      for (let a = 0; a < 8; a++) { let m = 0; for (const s of [2, 5, 10]) m = Math.max(m, (at(i + 0.5 + Math.cos(a * 0.785) * s, j + 0.5 + Math.sin(a * 0.785) * s) - h) / (s * cs)); open += 1 / (1 + m * 1.6); } open /= 8; } else open = 1;
    const x = x0 + (i + 0.5) * cs, z = z0 + (j + 0.5) * cs, sand = (1 - iwStep(58, 104, S[k] + (iwNoise(x / 21, z / 21) - 0.5) * 44)) * (z > -170 ? 1 : 0.75) * (1 - iwStep(14, 30, h));
    out[k * 4] = lit * 255; out[k * 4 + 1] = open * 255; out[k * 4 + 2] = clamp((h + 8) / 16, 0, 1) * 255; out[k * 4 + 3] = sand * 255;
  }
  const t = new THREE.DataTexture(out, nx, nz, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function iwGrain(seed) { // a repeating picture: red = soft patches, green = grains, blue = small stones
  const N = 256, d = new Uint8Array(N * N * 4), n = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), q = (g, h) => iwHash((g % p) + seed, (h % p) + p); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4, a = n(x / 64, y / 64, 4) * 0.4 + n(x / 32, y / 32, 8) * 0.3 + n(x / 16, y / 16, 16) * 0.2 + n(x / 8, y / 8, 32) * 0.1, b = n(x / 4, y / 4, 64) * 0.5 + iwHash(x + seed, y) * 0.5, c = iwStep(0.72, 0.86, n(x / 5.12, y / 5.12, 50)); d[k] = a * 255; d[k + 1] = b * 255; d[k + 2] = c * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/* ---------- Colours shared by land, sea and sky ---------- */
const iwU = { // one set of numbers for every shader, so the haze always matches the horizon
  time: { value: 0 }, sun: { value: IW_SUN }, sunC: { value: new THREE.Color(IW.sunColour).multiplyScalar(IW.sunPower) }, skyC: { value: new THREE.Color(IW.shadeColour).multiplyScalar(IW.shadePower) },
  hazeC: { value: new THREE.Color(IW.haze) }, haze: { value: IW.hazeThick }, zenC: { value: new THREE.Color(IW.zenith) }, dry: { value: new THREE.Vector4(1e6, 1e6, 0, 1) }, grey: { value: 0 }, caveOn: { value: 0 }, torchP: { value: V() }, torchD: { value: V(0, 0, -1) }, torchC: { value: new THREE.Color(0, 0, 0) }, lamps: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, flashL: { value: new THREE.Vector4(0, 0, 0, 0) },
  isle: { value: null }, grain: { value: null }, box: { value: new THREE.Vector4(IW_MAP.x0, IW_MAP.z0, 1 / IW_MAP.w, 1 / IW_MAP.d) },
};
const IW_COMMON = `
  uniform float time, haze; uniform vec3 sun, sunC, skyC, hazeC, zenC; uniform sampler2D isle, grain; uniform vec4 box, dry, flashL, lamps[4]; uniform float grey, caveOn; uniform vec3 torchP, torchD, torchC; varying vec3 vW;
  vec3 caveLight(vec3 N) { // under the ground: your flashlight, the nearest lamps (w below 0 = daylight coming in), and gun flashes
    vec3 d = vW - torchP; float r = length(d); d /= max(r, .001); float c = dot(d, torchD), cone = .5 * smoothstep(.78, .93, c) + .6 * smoothstep(.92, .985, c); vec3 L = vec3(.02, .022, .028) * (.7 + .3 * N.y) + torchC * (cone * (.2 + .8 * max(dot(N, -d), 0.)) / (1. + .02 * r + .022 * r * r) + .07 / (1. + r));
    for (int i = 0; i < 4; i++) { vec3 q = lamps[i].xyz - vW; float s = length(q), w = lamps[i].w; L += (w < 0. ? vec3(.8, .92, 1.) * -w : vec3(1., .56, .24) * w) * (.35 + .65 * max(dot(N, q / max(s, .001)), 0.)) / (1. + .55 * s * s); }
    vec3 f = flashL.xyz - vW; return L + vec3(1., .78, .45) * flashL.w / (1. + .12 * dot(f, f)); }
  vec3 hazed(vec3 c, float d, float y) { vec3 to = normalize(vW - cameraPosition); float k = 1. - exp(-d * haze * mix(1., .55, clamp(y / 90., 0., 1.))); return mix(c, hazeC + sunC * .05 * pow(max(dot(to, sun), 0.), 6.), k); }`;
const iwShader = (vertex, fragment, o = {}) => new THREE.ShaderMaterial(Object.assign({ uniforms: iwU, vertexShader: `varying vec3 vW; ${o.attr || ''} ${o.vary || ''} void main() { ${vertex} }`, fragmentShader: `${IW_COMMON} ${o.vary || ''} ${o.head || ''} void main() { ${fragment} }`, extensions: { derivatives: true } }, o.more || {}));

/* ---------- The ground: big squares far away, 1 m squares at your feet ---------- */
const iwLand = { group: null, roots: [], made: 0, live: [], n: 32, mat: null, I: null };
function iwLandMat() {
  return iwShader('vN = normal; vK = mk; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;', `
    vec4 m = texture2D(isle, (vW.xz - box.xy) * box.zw); float d = distance(vW, cameraPosition), near = 1. - smoothstep(20., 90., d);
    vec2 p = vW.xz, q = vec2(p.x * .8 - p.y * .6, p.x * .6 + p.y * .8); vec3 N = normalize(vN);
    vec3 big = texture2D(grain, q / 210.).rgb, mid = texture2D(grain, p / 37.).rgb, sm = texture2D(grain, q / 7.3).rgb, tiny = texture2D(grain, p / 1.9).rgb; tiny.b = tiny.b * 2. * texture2D(grain, q / 1.13).b - .1 * tiny.b;
    float steep = (1. - N.y) * (1. - vK.y * .8), sand = smoothstep(.3, .7, m.a + (mid.r - .5) * .5), rock = smoothstep(.2, .4, steep + (sm.r - .5) * .16) * (1. - sand);
    float fine = mix(.5, tiny.g, near), clump = mix(sm.g, tiny.g, .5);
    // black volcanic sand: grey-black, a little warmer where it is dry, with wind ripples
    float rip = sin((q.x + sm.r * 5.) * 5.2) * (1. - smoothstep(6., 30., d));
    vec3 black = mix(vec3(.105, .102, .108), vec3(.215, .205, .2), clamp(sm.r * .55 + mid.r * .5 + fine * .35 - .3, 0., 1.)); black += rip * .012 + tiny.b * near * vec3(.05, .048, .046);
    // ash and scorched earth inland, a little burnt scrub, bare rock on the steep sides
    vec3 ash = mix(vec3(.175, .158, .138), vec3(.365, .332, .28), clamp(mid.r * .7 + sm.r * .5 + fine * .3 - .35, 0., 1.)); ash = mix(ash, vec3(.185, .18, .118), smoothstep(.5, .68, big.r + (sm.r - .5) * .9) * .6 * (1. - vK.y) * (1. - smoothstep(.12, .3, steep)));
    ash = mix(ash, mix(vec3(.23, .21, .185), vec3(.5, .465, .41), fine * .6 + sm.r * .4), vK.y * .9); ash += tiny.b * near * .045;                    // the path, and earth thrown up by shells
    vec3 lay = texture2D(grain, vec2((p.x + p.y) * .35, vW.y * 1.7) / 9.).rgb, lay2 = texture2D(grain, vec2(p.x - p.y, vW.y * 2.2) / 2.6).rgb;
    vec3 stone = mix(vec3(.135, .124, .116), vec3(.365, .33, .285), clamp(lay.r * 1. + (lay2.g - .5) * .5 * near + fine * .25 + (texture2D(grain, vec2(p.x + p.y, vW.y * 3.) / 41.).r - .5) * .9 - .25, 0., 1.));
    vec3 c = mix(mix(ash, black, sand), stone, rock);
    float wet = 1. - smoothstep(.15, .95, vW.y + (sm.r - .5) * .5 + sin(time * .55 + vW.x * .03) * .14); c *= 1. - .5 * wet;         // the wet edge of the beach
    // small bumps, so the low sun picks out every lump
    vec2 g = vec2(texture2D(grain, q / 7.3 + vec2(.006, 0.)).r - sm.r, texture2D(grain, q / 7.3 + vec2(0., .006)).r - sm.r) * 3.2 * (1. - smoothstep(60., 240., d)) + (vec2(tiny.g, texture2D(grain, p / 1.9 + .013).g) - .5) * .34 * near * (1. - wet);
    g += rock * near * vec2(lay2.r - .5, lay.g - .5) * .7; N = normalize(N + vec3(-g.x, 0., -g.y));
    float lit = m.r * max(dot(N, sun), 0.); vec3 V = normalize(cameraPosition - vW);
    c = c * vK.x * (skyC * m.g * (.55 + .45 * N.y) + sunC * lit) + wet * (hazeC * .16 + sunC * .22 * m.r * pow(max(dot(N, normalize(V + sun)), 0.), 40.)) * pow(1. - max(dot(N, V), 0.), 1.5);
    gl_FragColor = vec4(hazed(c, d, vW.y), 1.);`, { vary: 'varying vec3 vN; varying vec2 vK;', attr: 'attribute vec2 mk;' });
}
function iwPatch(x0, z0, size) { // one square of land with a skirt round it, so no gaps show between big and small squares
  const n = iwLand.n, s = size / n, W = n + 3, h = new Float32Array(W * W), MK = new Float32Array(((n + 1) * (n + 1) + 4 * (n + 1)) * 2), P = new Float32Array(((n + 1) * (n + 1) + 4 * (n + 1)) * 3), N = new Float32Array(P.length), v = V(); let o = 0;
  const H = size <= 32 ? iwCorner : iwH0; for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) h[j * W + i] = H(x0 + (i - 1) * s, z0 + (j - 1) * s);
  const put = (i, j, dy) => { const k = (j + 1) * W + i + 1; v.set(h[k - 1] - h[k + 1], 2 * s, h[k - W] - h[k + W]).normalize(); P[o] = x0 + i * s; P[o + 1] = h[k] + dy; P[o + 2] = z0 + j * s; N[o] = v.x; N[o + 1] = v.y; N[o + 2] = v.z;
    const dip = ((h[k - 1] + h[k + 1] + h[k - W] + h[k + W]) / 4 - h[k]) / Math.max(1, s * 0.7), x = P[o], z = P[o + 2]; let bare = 0;
    if (x > -385 && x < -180 && z > -225 && z < -70) bare = 1 - iwStep(1.6, 3.6, iwOnPath(x, z)[0]);
    const list = size <= 128 ? iwCraters.get(Math.floor(x / 16) * 1000 + Math.floor(z / 16)) : null; if (list) for (const [cx, cz, r] of list) bare = Math.max(bare, 0.9 * (1 - iwStep(0.8, 1.65, Math.hypot(x - cx, z - cz) / r)));
    MK[o / 3 * 2] = clamp(1 - dip * 1.5, 0.55, 1.22); MK[o / 3 * 2 + 1] = bare; o += 3; };
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) put(i, j, 0);
  const dy = -size * 0.06 - 0.4; for (let i = 0; i <= n; i++) put(i, 0, dy); for (let i = 0; i <= n; i++) put(i, n, dy); for (let i = 0; i <= n; i++) put(0, i, dy); for (let i = 0; i <= n; i++) put(n, i, dy);
  if (!iwLand.I) {
    const I = [], L = n + 1, B = L * L; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * L + i, b = a + 1, c = a + L, e = c + 1; if ((i + j) % 2) I.push(a, c, b, b, c, e); else I.push(a, c, e, a, e, b); }
    for (let i = 0; i < n; i++) for (const [top, skirt, flip] of [[k => k, 0, 1], [k => n * L + k, L, 0], [k => k * L, 2 * L, 0], [k => k * L + n, 3 * L, 1]]) { const a = top(i), b = top(i + 1), c = B + skirt + i, e = c + 1; if (flip) I.push(a, b, c, b, e, c); else I.push(a, c, b, b, c, e); }
    iwLand.I = new THREE.BufferAttribute(new Uint16Array(I), 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('mk', new THREE.BufferAttribute(MK, 2)); g.setIndex(iwLand.I); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, iwLand.mat); m.matrixAutoUpdate = false; m.userData.painted = true; m.visible = false; iwLand.group.add(m); return m;
}
const iwNode = (x, z, size) => ({ x, z, size, m: null, kids: null, low: 0, used: 0 });
function iwLandUpdate(all) { // which squares to show from here; a few new ones are made each frame
  const L = iwLand, cx = camera.position.x, cy = camera.position.y, cz = camera.position.z; let budget = all ? 1e9 : 2; L.tick = (L.tick || 0) + 1;
  for (const m of L.live) m.visible = false; L.live.length = 0;
  const make = (N, must) => { if (!N.m && (must || budget-- > 0)) { N.m = iwPatch(N.x, N.z, N.size); L.made++; N.used = L.tick; } return !!N.m; };
  const show = N => { N.used = L.tick; N.m.visible = true; L.live.push(N.m); };
  const visit = N => {
    const dx = Math.max(N.x - cx, 0, cx - N.x - N.size), dz = Math.max(N.z - cz, 0, cz - N.z - N.size), top = N.m ? N.m.geometry.boundingSphere : null, dy = top ? Math.max(0, cy - top.center.y - top.radius * 0.5) : 0;
    if (N.size > 32 && Math.hypot(dx, dy, dz) < N.size * IW.sharpness) {
      if (!N.kids) { const h = N.size / 2; N.kids = [iwNode(N.x, N.z, h), iwNode(N.x + h, N.z, h), iwNode(N.x, N.z + h, h), iwNode(N.x + h, N.z + h, h)]; }
      let ok = true; for (const k of N.kids) if (!make(k)) ok = false;
      if (ok) { N.used = L.tick; N.kids.forEach(visit); return; }
    }
    show(N);
  };
  for (const R of L.roots) { make(R, true); visit(R); }
  if (L.tick % 120 === 0 && L.made > 420) { const drop = N => { if (!N.kids) return; N.kids.forEach(drop); if (N.kids.every(k => !k.kids && L.tick - k.used > 600)) { for (const k of N.kids) if (k.m) { L.group.remove(k.m); k.m.geometry.dispose(); L.made--; } N.kids = null; } }; L.roots.forEach(drop); } // squares you left long ago
}

/* ---------- The sea: deep blue-green, pale over the shallows, surf running up the sand, the sun on the waves ---------- */
function iwSea() {
  const g = new THREE.PlaneGeometry(2, 2, 1, 1).rotateX(-Math.PI / 2), mat = iwShader('vec4 w = vec4(position.x * 9000., 0., position.z * 9000., 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;', `
    vec2 p = vW.xz, uv = (p - box.xy) * box.zw, dp = p - dry.xy, dl = vec2(dp.x * dry.w - dp.y * dry.z, dp.x * dry.z + dp.y * dry.w); if (abs(dl.x) < 1.05 && dl.y > -3.62 && dl.y < 1.3) discard; // (no water inside the landing vehicle)
    float d = distance(vW, cameraPosition), on = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
    float deep = mix(8., 8. - texture2D(isle, uv).b * 16., on); vec3 V = normalize(cameraPosition - vW);
    float t = time; vec2 r1 = vec2(p.x * .82 - p.y * .57, p.x * .57 + p.y * .82), r2 = vec2(p.x * .34 + p.y * .94, p.x * -.94 + p.y * .34);
    #define WV(u, s, m) (texture2D(grain, (u) / s + t * m).rg - .5)
    vec3 a = texture2D(grain, p / 23. + vec2(t * .021, t * .013)).rgb, b = texture2D(grain, r2 / 47. + vec2(-t * .013, t * .016)).rgb, c2 = texture2D(grain, r1 / 6.1 + vec2(-t * .05, t * .06)).rgb, big = texture2D(grain, r1 / 430. + t * .0012).rgb;
    float k1 = 1. / (1. + d * .035), k2 = 1. / (1. + d * .009), k3 = 1. / (1. + d * .0022);
    float sw = sin(p.y * .21 + sin(p.x * .023 + big.r * 9.) * 1.6 + t * .9) * .5 + sin(p.y * .37 + p.x * .11 + t * 1.25 + b.r * 4.) * .3;          // the swell rolling in
    vec2 n = (WV(r2, 1.7, .11) + WV(r1, 2.9, -.07)) * vec2(.34) * k1 + (WV(p, 9.5, .035) + WV(r2, 14.3, -.028)) * vec2(.62, .5) * k2 + (vec2(a.r, b.r) - .5) * .42 * k3 + vec2(.03, .085) * sw * k2;
    vec3 N = normalize(vec3(n.x, 1., n.y)); float F = .035 + .9 * pow(1. - max(dot(normalize(N + V * .28), V), 0.), 5.); float calm = k2;
    vec3 body = mix(vec3(.06, .16, .185), vec3(.022, .082, .115), smoothstep(.8, 7., deep)); body = mix(vec3(.13, .165, .16), body, smoothstep(.05, 1.6, deep)); body *= .75 + .5 * big.r;
    body *= 1. + sw * .22 * k2; vec3 R = reflect(-V, N); R.y = abs(R.y); vec3 sky = mix(hazeC, zenC, pow(clamp(R.y, 0., 1.), .55)); vec3 c = mix(body * (skyC * .8 + sunC * .8), sky * .9, clamp(F + smoothstep(.0, 900., d) * .12, 0., .85));
    float gl = pow(max(dot(N, normalize(V + sun)), 0.), 160.); c += sunC * gl * (.5 + 1.2 * c2.g);
    // surf: lines of white that run in, break and slide up the black sand
    float run = deep + (a.r - .5) * .55 + sin(p.x * .017 + t * .1) * .12, wave = fract(run * .62 + t * .11), line = smoothstep(.72, .97, wave) * (1. - smoothstep(.97, 1., wave)) * (1. - smoothstep(.9, 2.6, deep)) * step(0., deep);
    float lace = smoothstep(.42, .75, a.g * .5 + c2.r * .6 + .12), foam = line * (.12 + .95 * smoothstep(.44, .7, a.g * .4 + c2.g * .7)) + (1. - smoothstep(.0, .34, deep + (c2.r - .5) * .4)) * (.12 + .75 * smoothstep(.45, .7, a.g * .4 + c2.g * .7)) + smoothstep(.8, .93, a.r * .5 + b.r * .6) * .22 * smoothstep(3., 9., deep) * calm;
    c = mix(c, vec3(.86, .88, .87) * (skyC * .62 + sunC * .5), clamp(foam, 0., .93));
    gl_FragColor = vec4(hazed(c, d, 0.), 1.);`);
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -1; return m;
}

/* ---------- The sky: a clear, breezy February morning ---------- */
function iwSky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), iwShader('vD = position; vW = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww;', `
    vec3 D = normalize(vD); float up = max(D.y, 0.), s = max(dot(D, sun), 0.);
    vec3 c = mix(hazeC, zenC, pow(up, .5)); c += sunC * (.05 * pow(s, 6.) + .16 * pow(s, 60.) + 6. * smoothstep(.99985, .99995, s));
    if (D.y > .02) { vec2 q = D.xz / (D.y + .12); float n = texture2D(grain, q * .11 + time * .0004).r * .6 + texture2D(grain, q * .31 + time * .0007).r * .3 + texture2D(grain, q * .9).r * .12;
      float n2 = texture2D(grain, q * .11 + sun.xz * .02 + time * .0004).r * .6 + texture2D(grain, q * .31 + sun.xz * .03 + time * .0007).r * .3 + .06;
      float cl = smoothstep(.52, .74, n) * smoothstep(.02, .16, D.y); c = mix(c, mix(vec3(.62, .66, .72), vec3(1., .985, .95), clamp(.55 + (n - n2) * 5., 0., 1.)), cl * .85); }
    if (grey > 0.) { float n = texture2D(grain, D.xz / (D.y + .25) * .16 + time * .0006).r * .6 + texture2D(grain, D.xz / (D.y + .25) * .5 + time * .001).r * .4; c = mix(c, mix(hazeC, zenC, smoothstep(0., .5, up)) * (.82 + .4 * n), grey); }
    gl_FragColor = vec4(c, 1.);`, { vary: 'varying vec3 vD;', more: { side: THREE.BackSide, depthWrite: false } }));
  m.frustumCulled = false; m.renderOrder = -2; return m;
}

/* ---------- Things standing on the island ---------- */
const iwLitMat = () => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = sh => { // plain things get the same sun, shade and haze as the land
  Object.assign(sh.uniforms, iwU);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 iwP = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\niwP = instanceMatrix * iwP;\n#endif\nvW = (modelMatrix * iwP).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + IW_COMMON).replace('#include <fog_fragment>', `
    vec3 fN = normalize(cross(dFdx(vW), dFdy(vW))); if (dot(fN, cameraPosition - vW) < 0.) fN = -fN; vec4 im = texture2D(isle, (vW.xz - box.xy) * box.zw); float onLand = step(.5, im.b);
    gl_FragColor.rgb = hazed(diffuseColor.rgb * (skyC * (.72 + .28 * fN.y) * mix(1., im.g, onLand) + sunC * max(dot(fN, sun), 0.) * mix(1., im.r, onLand)), distance(vW, cameraPosition), vW.y); if (caveOn > .5) gl_FragColor.rgb = diffuseColor.rgb * caveLight(fN);`);
}; m.extensions = { derivatives: true }; return m; };
const iwMats = {};
function iwScatter(G, geo, n, place, far = 1) { // many copies of one shape, in groups by area so the ones behind you aren't drawn
  const cell = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  for (let k = 0, made = 0; made < n && k < n * 12; k++) { const p = place(k); if (!p) continue; made++; if (p.solid) iwSolids.push([p.x, p.z, p.solid, p.stump]); const key = Math.floor(p.x / 170) + ',' + Math.floor(p.z / 170); if (!cell.has(key)) cell.set(key, []); cell.get(key).push(p); }
  for (const list of cell.values()) {
    const c = V(); list.forEach(p => c.add(V(p.x, p.y, p.z))); c.divideScalar(list.length); const g = geo.clone(), I = new THREE.InstancedMesh(g, iwMats.lit, list.length); I.position.copy(c); let r = 0;
    list.forEach((p, i) => { I.setMatrixAt(i, M.compose(V(p.x - c.x, p.y - c.y, p.z - c.z), Q.setFromEuler(E.set(p.rx || 0, p.ry || 0, p.rz || 0)), V(p.s * (p.sx || 1), p.s * (p.sy || 1), p.s * (p.sz || 1)))); r = Math.max(r, Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) + p.s * 6); });
    g.boundingSphere = new THREE.Sphere(V(), r); I.updateMatrix(); I.matrixAutoUpdate = false; I.userData.painted = true; I.userData.scatter = true; I.userData.at = c; I.userData.r = r; I.userData.far = far; G.add(I); iwThings.push(I);
  }
}
const iwThings = [], iwSolids = []; // (iwSolids: rocks and stumps you bump into: across, toward the sea, size, true = a stump)
function iwRock(seed, flat = 0.7) { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.72 + 0.5 * iwHash(Math.round(x * 9) + seed, Math.round(y * 9) * 3 + Math.round(z * 9)); p.setXYZ(i, x * k, y * k * flat, z * k); } g.computeVertexNormals(); return g; }
function iwStump(seed) { // a tree the shells left: a split trunk and a couple of broken arms
  const L = [], q = k => iwHash(seed, k), h = 1.6 + q(1) * 1.6, c = ['#2f2820', '#3b3127', '#241f1a'];
  L.push([tf(new THREE.CylinderGeometry(0.09, 0.2, h, 6), 0, h / 2, 0, 0.1 * (q(2) - 0.5), 0, 0.2 * (q(3) - 0.5)), c[0]], [tf(new THREE.ConeGeometry(0.09, 0.7, 4), 0.02, h + 0.25, 0.03, 0.12, 0, 0.1), '#6b5a45']);
  for (let k = 0; k < 3; k++) { const a = q(4 + k) * 6.28, y = h * (0.5 + 0.17 * k), l = 0.6 + q(8 + k) * 0.8; L.push([tf(new THREE.CylinderGeometry(0.025, 0.06, l, 4), Math.cos(a) * l * 0.4, y + l * 0.3, Math.sin(a) * l * 0.4, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9), c[1 + k % 2]]); }
  return mergeColored(L);
}
function iwScrub(seed) { // low, wind-bitten bush: burnt twigs, small dry leaves
  const L = [], q = k => iwHash(seed + 3, k); for (let k = 0; k < 11; k++) {
    const a = k * 2.4, l = 0.45 + q(k) * 0.55, lean = 0.4 + q(k + 20) * 0.75, dx = Math.sin(lean) * Math.cos(a), dz = Math.sin(lean) * Math.sin(a), up = Math.cos(lean); L.push([tf(new THREE.ConeGeometry(0.02, l, 3), dx * l * 0.5, up * l * 0.5, dz * l * 0.5, dz * 1.1, 0, -dx * 1.1), k % 3 ? '#453f2f' : '#332d24']);
    if (k % 3) for (let m = 0; m < 9; m++) { const e = l * (0.45 + q(k * 7 + m) * 0.65), f = q(k * 9 + m + 60) * 6.28; L.push([tf(new THREE.CircleGeometry(0.05 + q(k + m) * 0.035, 3).scale(1, 0.55, 1), dx * e + Math.cos(f) * 0.1, up * e + 0.03, dz * e + Math.sin(f) * 0.1, f, f * 2, 0.5), ['#3f4129', '#4c4931', '#343823'][(k + m) % 3]]); }
  }
  return mergeColored(L);
}
function iwBunker() { // a low concrete gun post, half buried in sand; it looks toward +z
  const L = [], w = '#6a665d', d = '#3d3b3a', B = (a, b, c, x, y, z, col = w, rx = 0, ry = 0) => L.push([tf(new THREE.BoxGeometry(a, b, c), x, y, z, rx, ry), col]);
  B(6, 1.05, 0.9, 0, 0.35, 2.1); B(1.7, 0.6, 0.9, -2.15, 1.15, 2.1); B(1.7, 0.6, 0.9, 2.15, 1.15, 2.1); B(0.8, 2.1, 4.6, -2.65, 0.6, 0); B(0.8, 2.1, 4.6, 2.65, 0.6, 0); B(5.2, 2.1, 0.7, 0, 0.6, -2.1); B(6.7, 0.55, 5.4, 0, 1.72, 0.1, '#6f6a60'); B(5.6, 0.3, 4.2, 0, 2.12, -0.1, d); B(2.7, 0.6, 0.1, 0, 1.15, 1.2, '#0c0b0a');
  for (let k = 0; k < 12; k++) { const a = k / 11 * Math.PI + Math.PI; L.push([tf(iwRock(k, 0.55), Math.cos(a) * 4.1, 0.1, Math.sin(a) * 3.1 + 0.4, 0, k, 0, 1.5, 1.5, 1.3), '#2b2a2b']); }
  return L;
}
const IW_BUNKERS = [[-34, -78, 0.1], [58, -84, -0.08], [-108, -70, 0.25], [140, -80, 0], [232, -74, 0.05], [330, -66, 0], [-170, -84, 0.7], [-6, -138, 0.1], [96, -150, -0.1], [-176, -152, 1.3], [440, -76, -0.1], [560, -40, 0]]; // x, z, which way it faces
function iwShip(kind) { // a grey warship, bow toward +x; about 190, 110 or 95 m long
  const L = [], big = kind === 'battleship', land = kind === 'transport', l = big ? 190 : land ? 120 : 112, b = big ? 30 : land ? 17 : 12, h = big ? 8 : land ? 8 : 5, G1 = land ? '#7c8790' : '#66717a', G2 = '#525c65', G3 = '#7d8890';
  const S = new THREE.Shape(); S.moveTo(-l / 2, -b * 0.36); S.quadraticCurveTo(-l / 2 - b * 0.2, 0, -l / 2, b * 0.36); S.lineTo(-l * 0.1, b / 2); S.quadraticCurveTo(l * 0.3, b / 2, l / 2, 0); S.quadraticCurveTo(l * 0.3, -b / 2, -l * 0.1, -b / 2); S.closePath();
  const box = (w, hh, d, x, y, z, c = G1) => L.push([tf(new THREE.BoxGeometry(w, hh, d), x, y, z), c]), rod = (r, hh, x, y, z, c = G2, rx = 0, rz = 0, r2 = r) => L.push([tf(new THREE.CylinderGeometry(r2, r, hh, 7), x, y, z, rx, 0, rz), c]);
  L.push([tf(new THREE.ExtrudeGeometry(S, { depth: h + 3, bevelEnabled: false, curveSegments: 5 }), 0, -3, 0, -Math.PI / 2), G1]);
  if (big) {
    for (const [x, y, dir] of [[48, h + 1.6, 1], [30, h + 5, 1], [-46, h + 5, -1], [-64, h + 1.6, -1]]) { rod(6, 4, x, y - 1.4, 0, G2); box(12, 3.4, 11, x, y + 1.8, 0, G3); for (const z of [-2.6, 2.6]) rod(0.55, 16, x + dir * 13, y + 2.6, z, G2, 0, Math.PI / 2 - dir * 0.16); }
    box(52, 4, 17, -7, h + 2, 0, G1); box(16, 9, 11, 12, h + 8, 0, G3); box(10, 14, 8, 12, h + 16, 0, G1); rod(1.6, 26, 12, h + 28, 0, G2); box(8, 3, 8, 12, h + 34, 0, G3); rod(3.4, 14, -8, h + 10, 0, G2, 0, 0.08); rod(1.2, 24, -22, h + 14, 0, G2); box(6, 3, 6, -22, h + 26, 0, G3); for (const z of [-9, 9]) for (let k = 0; k < 4; k++) box(4.5, 2.6, 3.4, 12 - k * 11, h + 5.2, z, G3);
  } else if (land) { box(18, 9, 12, 4, h + 4.5, 0, '#8a949b'); rod(1.8, 9, 0, h + 12, 0, G2); for (const x of [38, 20, -24, -44]) { rod(0.5, 18, x, h + 9, 0, G2); for (const s of [-1, 1]) rod(0.25, 13, x + s * 4, h + 9, 0, G2, 0, s * 0.75); box(9, 1.6, 9, x + 6, h + 0.9, 0, G2); } } // a troop transport with cargo booms
  else { for (const [x, y, dir] of [[36, h + 1.4, 1], [27, h + 4, 1], [-28, h + 3, -1], [-42, h + 1.4, -1]]) { box(5, 2.6, 4, x, y, 0, G3); rod(0.3, 8, x + dir * 5, y + 0.6, 0, G2, 0, Math.PI / 2 - dir * 0.2); } box(16, 4, 8, 14, h + 2, 0, G1); box(8, 5, 6, 14, h + 6, 0, G3); rod(0.4, 16, 10, h + 16, 0); for (const x of [2, -12]) rod(1.7, 9, x, h + 6, 0, G2, 0, 0.1); box(22, 2.4, 6, -14, h + 1.2, 0, G1); }
  return mergeColored(L);
}
const IW_FLEET = [['battleship', -260, 760, 0.12], ['battleship', 420, 900, 0.05], ['battleship', 980, 820, 3.3], ['destroyer', -20, 520, 0.2], ['destroyer', 560, 480, 3.1], ['destroyer', -560, 560, 0.5], ['transport', 90, 1250, 0.1], ['transport', 330, 1420, 0], ['transport', 640, 1300, 0.15], ['transport', -240, 1380, 0.05], ['transport', 930, 1500, 0.1], ['destroyer', 1300, 640, 2.9], ['battleship', -900, 1050, 0.4], ['transport', -620, 1600, 0.1], ['destroyer', 250, 1750, 0.2], ['transport', 1250, 1450, 0]];

/* ---------- Smoke: the bombardment has just lifted ---------- */
const iwSmoke = { list: [], src: [] };
function iwSmokeBuild(G) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); for (let k = 0; k < 26; k++) { const x = 32 + (iwHash(k, 5) - 0.5) * 30, y = 32 + (iwHash(k, 6) - 0.5) * 30, r = 7 + iwHash(k, 7) * 10, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.22)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
  const map = new THREE.CanvasTexture(c); iwSmoke.src = [[-300, -30, 26, '#8d877d'], [-250, -190, 30, '#7d776e'], [30, -150, 13, '#6d6861'], [210, -190, 15, '#8a8378'], [430, -210, 20, '#4a4641'], [700, -260, 40, '#77716a'], [-90, -210, 13, '#77716a']];
  const per = Math.max(3, Math.round(IW.smoke * DETAIL)); iwSmoke.src.forEach(([x, z, , col], s) => { for (let k = 0; k < per; k++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: col, transparent: true, depthWrite: false, opacity: 0, rotation: iwHash(s, k) * 6 })); m.userData = { s, t: k / per, turn: (iwHash(k, s) - 0.5) * 0.1 }; G.add(m); iwSmoke.list.push(m); } });
}
function iwSmokeUpdate(dt) { for (const m of iwSmoke.list) { const u = m.userData, [x, z] = iwSmoke.src[u.s]; u.t += dt / 26; if (u.t > 1) u.t -= 1; const t = u.t, s = 5 + t * 34; m.position.set(x - t * 46 + Math.sin(t * 9 + u.s) * 2, iwH(x, z) + 1 + t * 48, z - t * 24); m.scale.set(s, s, 1); m.material.rotation += u.turn * dt; m.material.opacity = 0.62 * iwStep(0, 0.12, t) * (1 - iwStep(0.45, 1, t)); } }

/* ---------- Small stones and bits of shell in the sand round your feet ---------- */
const iwBits = { m: null, x: 1e9, z: 1e9 };
function iwBitsUpdate() {
  const B = iwBits, x0 = camera.position.x, z0 = camera.position.z; if (!B.m || Math.hypot(x0 - B.x, z0 - B.z) < 3) return; B.x = x0; B.z = z0; let n = 0; const max = B.m.instanceMatrix.count, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), R = 20, c = 0.9, W = Math.ceil(R / c), i0 = Math.round(x0 / c), j0 = Math.round(z0 / c), P = V(), S = V();
  if (camera.position.y - iwH(x0, z0) < 12) for (let r = 0; r <= W && n < max; r++) for (let j = -r; j <= r && n < max; j++) for (let i = -r; i <= r && n < max; i += Math.abs(j) === r ? 1 : Math.max(1, 2 * r)) { const a = i0 + i, b = j0 + j, h = iwHash(a, b); if (h > 0.55) continue; const x = (a + iwHash(b, a)) * c, z = (b + h * 1.8) * c, y = iwH(x, z); if (y < 0.35) continue; const s = 0.014 + Math.pow(iwHash(a + 5, b), 6) * 0.13; M.compose(P.set(x, y + s * 0.2, z), Q.setFromEuler(E.set(h * 9, h * 30, 0)), S.set(s * 1.4, s, s)); B.m.setMatrixAt(n++, M); }
  B.m.count = n; B.m.instanceMatrix.needsUpdate = true;
}

/* ---------- Making it all, and every frame ---------- */
let iwSeaMesh = null, iwSkyMesh = null;
function iwBuild(G) {
  iwU.isle.value = iwPicture(); iwU.grain.value = iwGrain(3); iwMats.lit = iwLitMat();
  iwLand.mat = iwLandMat(); iwLand.group = new THREE.Group(); G.add(iwLand.group);
  for (let x = -1024; x < 1792; x += 512) for (let z = -1024; z < 256; z += 512) iwLand.roots.push(iwNode(x, z, 512));
  G.add(iwSeaMesh = iwSea()); G.add(iwSkyMesh = iwSky());
  const paint = (g, hex) => mergeColored([[g, hex]]), land = (x, z) => iwInland(x, z), foot = (x, z) => iwOnPath(x, z)[0], nearBunker = (x, z, r) => IW_BUNKERS.some(b => Math.hypot(b[0] - x, b[1] - z) < r), spot = k => [iwHash(k, 11), iwHash(k, 12), iwHash(k, 13), iwHash(k, 14)];
  const rocks = (seed, n, hex, area, size) => iwScatter(G, paint(iwRock(seed), hex), Math.round(n * DETAIL), k => { const [a, b, c, e] = spot(k + seed * 5000), [x, z] = area(a, b), y = iwH0(x, z), s = size(c); if (y < 0.4 || foot(x, z) < 3 + s || nearBunker(x, z, 8) || (Math.abs(x - IW_FIELD.x) < IW_FIELD.w && Math.abs(z - IW_FIELD.z) < IW_FIELD.d)) return null; return { x, y: y - s * 0.3, z, s, solid: s > 0.6 ? s : 0, ry: e * 6.3, rx: (c - 0.5) * 0.7, sx: 0.85 + e * 0.35 }; });
  const cone = (a, b) => { const r = 48 + Math.sqrt(a) * 200, t = b * 6.283; return [VOLC.x + Math.cos(t) * r, VOLC.z + Math.sin(t) * r]; }, neck = (a, b) => [-250 + a * 700, -290 + b * 225];
  rocks(1, 420, '#5d5349', cone, c => 0.4 + Math.pow(c, 4) * 2.4); rocks(2, 300, '#4a433b', cone, c => 0.4 + Math.pow(c, 3) * 1.8); rocks(3, 300, '#4d463e', neck, c => 0.25 + Math.pow(c, 4) * 1.5); rocks(4, 200, '#6a6054', (a, b) => [560 + a * 760, -650 + b * 640], c => 1 + Math.pow(c, 3) * 5);
  for (let s = 0; s < 3; s++) iwScatter(G, iwStump(s + 1), Math.round(IW.stumps / 3 * DETAIL), k => { const [a, b, c, e] = spot(k + 40000 + s * 4000), x = -240 + a * 760, z = -285 + b * 195, d = land(x, z); if (d < 72 || foot(x, z) < 4 || nearBunker(x, z, 7) || iwNoise(x / 40, z / 40) < 0.45 || Math.hypot(x - VOLC.x, z - VOLC.z) < 190 || (Math.abs(x - IW_FIELD.x) < IW_FIELD.w && Math.abs(z - IW_FIELD.z) < IW_FIELD.d)) return null; return { x, y: iwH0(x, z) - 0.1, z, s: 0.75 + c * 0.7, solid: 0.3, stump: true, ry: e * 6.3, rz: (c - 0.5) * 0.35 }; });
  for (let s = 0; s < 2; s++) iwScatter(G, iwScrub(s + 1), Math.round(IW.scrub / 2 * DETAIL), k => { const [a, b, c, e] = spot(k + 70000 + s * 9000), [x, z] = b > 0.72 ? cone(a, (b - 0.72) / 0.28) : neck(a, b / 0.72), d = land(x, z); if (d < 66 || foot(x, z) < 2.5 || nearBunker(x, z, 6) || iwNoise(x / 26, z / 26) < 0.42) return null; const y = iwH0(x, z); if (Math.abs(iwH0(x + 1, z) - y) + Math.abs(iwH0(x, z + 1) - y) > 1.5) return null; return { x, y: y - 0.05, z, s: 0.7 + c * 0.9, ry: e * 6.3 }; }, 0.32);
  const posts = []; for (const [x, z, a] of IW_BUNKERS) { const y = Math.min(iwH0(x, z), iwH0(x + 2, z + 2), iwH0(x - 2, z + 2)) - 0.1; for (const [g, c] of iwBunker()) posts.push([tf(g, x, y, z, 0, a), c]); }
  // the airfield: a strip of rolled ash with wrecked planes pushed off it
  for (let k = 0; k < 7; k++) { const x = IW_FIELD.x - 120 + k * 38, z = IW_FIELD.z + (k % 2 ? 26 : -27), y = iwH0(x, z) + 0.7, a = iwHash(k, 9) * 6, c = '#4d5742', P = [[new THREE.CylinderGeometry(0.75, 0.3, 8, 7).rotateZ(Math.PI / 2), 0, 0, 0], [new THREE.BoxGeometry(2, 0.14, k % 3 ? 11 : 6), -1, -0.2, k % 3 ? 0 : 2.6], [new THREE.BoxGeometry(1, 0.1, 3.6), 3.7, 0.2, 0], [new THREE.BoxGeometry(1.1, 1.3, 0.1), 3.8, 0.8, 0]]; for (const [g, px, py, pz] of P) posts.push([tf(tf(g, px, py, pz), x, y, z, 0.12, a, 0.1), k % 2 ? c : '#3a3833']); }
  const fixed = new THREE.Mesh(mergeColored(posts), iwMats.lit); fixed.userData.painted = true; G.add(fixed);
  const shapes = { battleship: iwShip('battleship'), destroyer: iwShip('destroyer'), transport: iwShip('transport') }; iwFleet.length = 0;
  for (const kind in shapes) { const list = IW_FLEET.filter(f => f[0] === kind), I = new THREE.InstancedMesh(shapes[kind], iwMats.lit, list.length), M = new THREE.Matrix4(); list.forEach(([, x, z, a], i) => I.setMatrixAt(i, M.makeRotationY(a).setPosition(x, 0, z))); I.frustumCulled = false; I.userData.painted = true; G.add(I); iwFleet.push(I); }
  iwBits.m = new THREE.InstancedMesh(paint(new THREE.IcosahedronGeometry(1, 0), '#4a4643'), iwMats.lit, Math.round(IW.pebbles * DETAIL)); iwBits.m.frustumCulled = false; iwBits.m.count = 0; G.add(iwBits.m);
  iwSmokeBuild(G); iwLandUpdate(false);
}
const iwFleet = [];
function iwUpdate(dt, jumped) { // jumped = the camera was put somewhere else (make everything near at once)
  iwU.time.value += dt; if (iwU.caveOn.value) return; iwLandUpdate(jumped); iwBitsUpdate(); iwSmokeUpdate(dt);
  for (const I of iwThings) I.visible = Math.hypot(I.userData.at.x - camera.position.x, I.userData.at.y - camera.position.y, I.userData.at.z - camera.position.z) - I.userData.r < IW.thingsFar * I.userData.far; // small things far off aren't drawn
}
