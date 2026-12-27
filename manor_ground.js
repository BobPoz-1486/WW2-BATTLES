/* =====================================================================
   REAL GROUND at Brécourt Manor: rolling June fields, the ditch dug into the earth, a sunken lane round
   the west, a low rise beside the east farm track, foxholes and shell craters from the navy's guns.
   Built the same way as Bastogne's ground, which takes ideas from Terrain3D (github.com/TokisanGames/Terrain3D,
   Copyright (c) 2023-2026 Cory Petkovsek, Roope Palmroos, and Contributors, MIT licence; the full notice is in bastogne.html).
   One grid of heights is shared by everything: the picture, your feet, bullets and what men can see.
   Settings are in CONFIG.manor.ground.
   ===================================================================== */
const MGC = CB.ground, mgSpotFlat = spot; // (the usual way of placing a piece)
const MG = { x0: -120, z0: -160, nx: 241, nz: 241, C: 40, h: null, dirt: null, chunks: [], craters: [], group: null, tick: 0 }; // 1 m squares
const MANOR_DITCH = [[2, 18], [-5, 8], [4, -4], [-4, -16], [3, -26], [-1, -35]];          // the drainage ditch: the short way, straight at the guns
const MANOR_CRAWL = [[-62, -8], [-66, -20], [-59, -29]];                                  // the crawl trench at the west end
const MANOR_LANE = [[-16, 33], [-34, 31], [-52, 28], [-58, 16], [-60, 4], [-62, -8]];      // the sunken lane round the west
const MANOR_RISE = [[44, 16], [46, -4], [50, -20], [53, -27]];                            // the rise that hides the east farm track
const MANOR_HOLES = [[-9, -12], [9, -14], [-8, -27], [9, -27], [56, 6], [-60, 14], [24, 2], [-24, 0], [-30, -14], [30, -14]];
const MANOR_FLATS = () => [[MANOR_START.x, MANOR_START.z, 6], [-14, 27, 3], [14, 28, 3], [MAP_SPOT.x, MAP_SPOT.z, 2.5], ...GUN_SPOTS.map(([x, z]) => [x, z, 5.5]), ...MANOR_MGS.map(([x, z]) => [x, z, 3]),
  [-30, -122, 16], [-54, -114, 11], [-4, -118, 8], [96, 0, 10], [-104, 20, 9]]; // level spots (at height 0): where you start, the guns, the machine guns, the houses
const mgIx = (i, j) => Math.max(0, Math.min(MG.nz - 1, j)) * MG.nx + Math.max(0, Math.min(MG.nx - 1, i));
function mgAt(a, x, z) { // read between the four nearest corners
  const fx = x - MG.x0, fz = z - MG.z0, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  return (a[mgIx(i, j)] * (1 - u) + a[mgIx(i + 1, j)] * u) * (1 - v) + (a[mgIx(i, j + 1)] * (1 - u) + a[mgIx(i + 1, j + 1)] * u) * v;
}
function manorH(x, z) { return MG.h ? mgAt(MG.h, x, z) : 0; }
function manorN(x, z, out) { const s = 0.5; return out.set(manorH(x - s, z) - manorH(x + s, z), 2 * s, manorH(x, z - s) - manorH(x, z + s)).normalize(); } // which way the ground faces
const mgHash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const mgNoise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = smooth01(x - i), v = smooth01(z - j); return (mgHash(i, j) * (1 - u) + mgHash(i + 1, j) * u) * (1 - v) + (mgHash(i, j + 1) * (1 - u) + mgHash(i + 1, j + 1) * u) * v; };
const mgNear = (x, z, r, f) => { for (let j = Math.floor(z - r - MG.z0); j <= Math.ceil(z + r - MG.z0); j++) for (let i = Math.floor(x - r - MG.x0); i <= Math.ceil(x + r - MG.x0); i++) if (i >= 0 && j >= 0 && i < MG.nx && j < MG.nz) { const q = Math.hypot(MG.x0 + i - x, MG.z0 + j - z); if (q <= r) f(j * MG.nx + i, q); } };

function manorHeights() { // step 1, before anything is placed: hills, the lane, the rise, the ditch, the trenches and holes
  if (MG.h) return;
  const N = MG.nx * MG.nz, h = new Float32Array(N), dirt = new Float32Array(N), flats = MANOR_FLATS();
  for (let j = 0; j < MG.nz; j++) for (let i = 0; i < MG.nx; i++) {
    const x = MG.x0 + i, z = MG.z0 + j, k = j * MG.nx + i;
    let y = MGC.hills * ((mgNoise(x / 34 + 9, z / 34) - 0.5) * 2 + (mgNoise(x / 12, z / 12 + 5) - 0.5) * 0.6) + (mgNoise(x / 4 + 3, z / 4) - 0.5) * 0.12;
    const r = polyDist(MANOR_RISE, x, z); y += MGC.rise * Math.exp(-Math.pow(r.d / 3.4, 2));
    for (const [fx, fz, fr] of flats) { const q = Math.hypot(fx - x, fz - z); if (q < fr * 1.9) y *= 1 - smooth01((fr * 1.9 - q) / (fr * 0.9)); } // level spots
    y *= smooth01(Math.min(i, j, MG.nx - 1 - i, MG.nz - 1 - j) / 20);                                                                         // the far edges settle to nothing
    // dug into the ground
    const l = polyDist(MANOR_LANE, x, z).d; y += -MGC.lane * smooth01((3.4 - l) / 1.8) + MGC.lane * 0.55 * Math.exp(-Math.pow((l - 4.3) / 1.1, 2)); // the lane, with banks thrown up each side
    const d = polyDist(MANOR_DITCH, x, z).d; y -= MGC.ditch * smooth01(1.9 - d / 1.3);
    const t = Math.min(polyDist(MANOR_TRENCH, x, z).d, polyDist(MANOR_CRAWL, x, z).d); y -= MGC.trench * smooth01(1.9 - t / 1.1);
    h[k] = y; dirt[k] = Math.max(0.75 * smooth01(1.7 - Math.min(d, t) / 1.2), 0.45 * smooth01((2.6 - l) / 1.2) * (0.5 + mgNoise(x / 3, z / 5)));
    for (const [fx, fz, fr] of flats.slice(4, 4 + GUN_SPOTS.length)) dirt[k] = Math.max(dirt[k], 0.55 * smooth01((fr - Math.hypot(fx - x, fz - z)) / 2.5) * (0.5 + mgNoise(x / 2, z / 2))); // trodden earth round the guns
  }
  for (const [x, z] of MANOR_HOLES) mgNear(x, z, 1.5, (k, q) => { h[k] -= MGC.hole * smooth01((1.35 - q) / 0.7); dirt[k] = Math.max(dirt[k], 0.95 * smooth01((1.8 - q) / 0.8)); });
  Object.assign(MG, { h, dirt });
}
function manorCraters() { // step 2, once the hedges and banks are on the grid: shell craters only in the open
  const flats = MANOR_FLATS(), lines = [MANOR_DITCH, MANOR_TRENCH, MANOR_CRAWL, MANOR_LANE], ok = (x, z, r) => {
    for (let a = -r - 1; a <= r + 1; a += 1) for (let b = -r - 1; b <= r + 1; b += 1) if (a * a + b * b <= (r + 1) * (r + 1) && gridAt(x + a, z + b)) return false; // keep clear of hedges and banks
    return !flats.some(([fx, fz, fr]) => Math.hypot(fx - x, fz - z) < fr * 1.9 + r) && !lines.some(p => polyDist(p, x, z).d < r + 3) && !MANOR_HOLES.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < r + 3) && !MG.craters.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + r + 1);
  };
  for (let k = 0; k < MGC.craters * 6 && MG.craters.length < MGC.craters; k++) { const x = rand(-68, 68), z = rand(-95, 40), r = rand(1.3, 2.6); if (ok(x, z, r * 1.6)) MG.craters.push([x, z, r]); }
  for (const [x, z, r] of MG.craters) mgNear(x, z, r * 1.6, (k, q) => {
    const t = q / r, deep = Math.min(1.1, r * 0.34);
    MG.h[k] += t < 1 ? -deep * (1 - t * t) + 0.16 * t * t : 0.16 * smooth01((1.6 - t) / 0.6);                     // a bowl with a rim of thrown-up earth
    MG.dirt[k] = Math.max(MG.dirt[k], t < 1 ? 0.95 - 0.25 * t : 0.7 * smooth01((1.6 - t) / 0.6) * (0.6 + mgHash(k, 8) * 0.8));
  });
}
// does the ground itself hide b from a? (your own eyes sink when you crouch or stand in the ditch)
function manorHides(ax, az, bx, bz) {
  const eye = (x, z) => x === player.pos.x && z === player.pos.z ? Math.max(0.45, foot.eye - 0.1) : 1.3;
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 1.5), ya = manorH(ax, az) + eye(ax, az), yb = manorH(bx, bz) + eye(bx, bz);
  for (let k = 1; k < n; k++) { const t = k / n; if (manorH(ax + (bx - ax) * t, az + (bz - az) * t) > ya + (yb - ya) * t) return true; }
  return false;
}
// lift every corner of a finished shape onto the ground (for the hedges' bushes, trees, houses and sandbags built flat)
function liftGeo(g) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + manorH(p.getX(i), p.getZ(i))); p.needsUpdate = true; g.computeBoundingSphere(); return g; }

/* ---------- The picture of the ground ---------- */
function mgTex(seed) { // a small repeating picture of light and dark, used for both the grass and the earth
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), im = c.createImageData(N, N), d = im.data;
  const n = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), u = smooth01(x - i), v = smooth01(y - j), q = (a, b) => mgHash(((a % p) + p) % p + seed, ((b % p) + p) % p + p); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = n(x / 32, y / 32, 8), b = n(x / 10.667, y / 10.667, 24), e = n(x / 4, y / 4, 64), f = mgHash(x + 3 + seed, y * 1.7), k = (y * N + x) * 4;
    const v = 0.42 + 0.22 * a + 0.3 * b * b + 0.2 * e + (f > 0.985 ? 0.3 : 0) - (f < 0.03 ? 0.22 : 0);
    d[k] = d[k + 1] = d[k + 2] = Math.max(0, Math.min(255, v * 255)); d[k + 3] = 255;
  }
  c.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
let mgMat = null;
function manorGroundMat() {
  if (mgMat) return mgMat;
  mgMat = new THREE.MeshLambertMaterial({ map: mgTex(0) });
  mgMat.onBeforeCompile = sh => {
    sh.uniforms.earthMap = { value: mgTex(50) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mixv; varying vec3 vMix; varying vec2 vGr;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vMix = mixv; vGr = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D earthMap; varying vec3 vMix; varying vec2 vGr;').replace('#include <map_fragment>', `
    vec2 turned = vec2(vGr.x * .8 - vGr.y * .6, vGr.x * .6 + vGr.y * .8);          // the same picture turned and stretched, so no pattern repeats
    float big = texture2D(earthMap, turned / 71.).r, mid = texture2D(map, vGr / 19.).r, g = texture2D(map, turned / 3.1).r, e = texture2D(earthMap, vGr / 2.7).r;
    vec3 grassC = mix(vec3(.26, .34, .17), vec3(.42, .49, .26), g) * mix(vec3(.9, .97, .86), vec3(1.08, 1.03, .86), smoothstep(.4, .85, big)) * (.86 + .2 * mid);
    vec3 earthC = mix(vec3(.21, .17, .12), vec3(.43, .35, .25), e) * (.8 + .4 * mid);
    float dd = smoothstep(.36, .62, vMix.x + (e - .6) * .5);                              // bare earth breaks through the grass at the edges
    diffuseColor.rgb = mix(grassC, earthC, dd) * vMix.z;`);
  };
  return mgMat;
}
function manorChunk(cx, cz, step) { // one 40 m patch of ground, with corners every "step" metres
  const C = MG.C, n = C / step, P = [], NR = [], M = [], I = [], nv = V(), at = (x, z) => mgAt(MG.h, x, z);
  const surf = (x, z, dy = 0) => {
    const s = Math.max(1, step * 0.6), l = at(x - s, z), r = at(x + s, z), u = at(x, z - s), w = at(x, z + s), y = at(x, z); nv.set(l - r, 2 * s, u - w).normalize();
    const steep = 1 - Math.max(0, Math.min(1, (nv.y - 1) * 4.6 + 1));                                             // steep banks lose their grass
    const dip = Math.max(-0.5, Math.min(1, (l + r + u + w) / 4 - y));                                             // hollows are darker, crests brighter
    P.push(x, y + dy, z); NR.push(nv.x, nv.y, nv.z); M.push(Math.min(1, mgAt(MG.dirt, x, z) + steep * 0.8), 0, Math.max(0.7, Math.min(1.06, 1 - dip * 1.1)));
  };
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) surf(cx + i * step, cz + j * step);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; if ((i + j) % 2) I.push(a, c, b, b, c, d); else I.push(a, c, d, a, d, b); }
  const edge = (f, flip) => { const base = P.length / 3; for (let k = 0; k <= n; k++) { const [x, z] = f(k * step); surf(x, z); surf(x, z, -0.9); } for (let k = 0; k < n; k++) { const a = base + k * 2; if (flip) I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }; // a hem hanging down, so no gaps show between fine and coarse patches
  edge(t => [cx + t, cz], true); edge(t => [cx + t, cz + C], false); edge(t => [cx, cz + t], false); edge(t => [cx + C, cz + t], true);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NR, 3)); g.setAttribute('mixv', new THREE.Float32BufferAttribute(M, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeBoundingSphere(); g.userData.shared = true;
  const m = new THREE.Mesh(g, manorGroundMat()); m.userData.painted = true; m.matrixAutoUpdate = false; MG.group.add(m); return m;
}
function manorGround(G) { // step 3: the ground itself, the flat fields beyond it, and the grass round your feet
  MG.group = new THREE.Group(); G.add(MG.group);
  for (let z = MG.z0; z < MG.z0 + MG.nz - 1; z += MG.C) for (let x = MG.x0; x < MG.x0 + MG.nx - 1; x += MG.C) MG.chunks.push({ x, z, lod: [null, null, null], on: -1 });
  const x0 = MG.x0, x1 = MG.x0 + MG.nx - 1, z0 = MG.z0, z1 = MG.z0 + MG.nz - 1, P = [], add = (a, b, c, d) => { const s = P.length / 3; P.push(a, 0, c, b, 0, c, a, 0, d, b, 0, d); return s; }, I = [];
  for (const [a, b, c, d] of [[-1500, x0, -1500, 1500], [x1, 1500, -1500, 1500], [x0, x1, -1500, z0], [x0, x1, z1, 1500]]) { const s = add(a, b, c, d); I.push(s, s + 2, s + 1, s + 1, s + 2, s + 3); } // flat fields out to the horizon
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((v, i) => i % 3 === 1 ? 1 : 0), 3));
  g.setAttribute('mixv', new THREE.Float32BufferAttribute(P.map((v, i) => i % 3 === 2 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I);
  const far = new THREE.Mesh(g, manorGroundMat()); far.userData.painted = true; MG.group.add(far);
  MG.tufts = new THREE.InstancedMesh(mgTuftGeo(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), Math.round(MGC.tufts * DETAIL));
  MG.tufts.count = 0; MG.tufts.frustumCulled = false; MG.tufts.userData.painted = true; MG.group.add(MG.tufts);
}
function mgTuftGeo() { // a tuft of long grass: seven thin blades
  const P = [], C = [], NR = []; for (let k = 0; k < 7; k++) { const a = k * 2.4, r = 0.05 + (k % 3) * 0.05, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.32 + (k * 37 % 5) * 0.08, lx = Math.cos(a) * (0.1 + (k % 2) * 0.12), lz = Math.sin(a) * (0.1 + (k % 2) * 0.12), w = 0.01, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    P.push(x - px, -0.05, z - pz, x + px, -0.05, z + pz, x + lx, h, z + lz); for (const c of [[0.17, 0.23, 0.1], [0.17, 0.23, 0.1], [0.46, 0.53, 0.27]]) { C.push(...c); NR.push(0, 1, 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NR, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
const mgT = { x: 1e9, z: 1e9, M: new THREE.Matrix4(), Q: new THREE.Quaternion(), T: new THREE.Quaternion(), N: V(), up: V(0, 1, 0), P: V(), S: V() };
function plantManorTufts(x0, z0) { // grass from your feet outward, square to the slope
  mgT.x = x0; mgT.z = z0; const t = MG.tufts, max = t.instanceMatrix.count; let n = 0; const R = 24, cell = 1.05, i0 = Math.round(x0 / cell), j0 = Math.round(z0 / cell), W = Math.ceil(R / cell);
  for (let r = 0; r <= W && n < max; r++) for (let j = -r; j <= r && n < max; j++) for (let i = -r; i <= r && n < max; i += Math.abs(j) === r ? 1 : Math.max(1, 2 * r)) {
    const a = i0 + i, b = j0 + j, h1 = mgHash(a, b), h2 = mgHash(b, a + 9), x = (a + h1) * cell, z = (b + h2) * cell, q = Math.hypot(x - x0, z - z0);
    if (q > R || h1 > 0.75 || mgAt(MG.dirt, x, z) > 0.4 || gridAt(x, z)) continue;
    const s = (0.75 + h2 * 0.8) * smooth01((R - q) / 6 + 0.25); manorN(x, z, mgT.N); mgT.T.setFromUnitVectors(mgT.up, mgT.N); mgT.Q.setFromAxisAngle(mgT.up, h1 * 8.4).premultiply(mgT.T);
    t.setMatrixAt(n++, mgT.M.compose(mgT.P.set(x, manorH(x, z), z), mgT.Q, mgT.S.set(s * 1.3, s, s * 1.3)));
  }
  t.count = n; t.instanceMatrix.needsUpdate = true;
}
function updateManorGround() { // fine ground near you, coarse far away (called every frame, also during the film)
  if (mapMode !== 'manor' || !MG.group) return;
  const x = camera.position.x, z = camera.position.z, first = MG.chunks.every(c => c.on < 0);
  if (Math.hypot(x - mgT.x, z - mgT.z) > 3) plantManorTufts(x, z);
  if (!first && MG.tick-- > 0) return; MG.tick = 8;
  let built = 0; const list = MG.chunks.map(c => [Math.hypot(Math.max(c.x - x, 0, x - c.x - MG.C), Math.max(c.z - z, 0, z - c.z - MG.C)), c]).sort((a, b) => a[0] - b[0]);
  for (const [d, c] of list) {
    const k = d < 16 + (c.on === 0 ? 5 : 0) ? 0 : d < 55 + (c.on === 1 ? 6 : 0) ? 1 : 2; if (k === c.on) continue;
    if (!c.lod[k]) { if (!first && built >= 3 && c.on >= 0) { MG.tick = 0; continue; } built++; c.lod[k] = manorChunk(c.x, c.z, [1, 2, 5][k]); }
    c.on = k; c.lod.forEach((m, i) => { if (m) m.visible = i === k; });
  }
}
