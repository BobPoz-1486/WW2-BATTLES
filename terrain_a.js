/* =====================================================================
   REAL GROUND for the Foxhole Line: hills, gullies, a ditch, shell craters, dug-out foxholes.
   One grid of heights is shared by everything (the picture, your feet, bullets, what men can see).
   Ideas and some formulas (height lookup, slope blending, large-scale colour variation, near/far
   detail rings, planting to the slope) come from Terrain3D: github.com/TokisanGames/Terrain3D,
   Copyright (c) 2023-2026 Cory Petkovsek, Roope Palmroos, and Contributors. MIT licence:
   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
   associated documentation files (the "Software"), to deal in the Software without restriction,
   including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense,
   and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so,
   subject to the following conditions: The above copyright notice and this permission notice shall be
   included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS",
   WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
   MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS
   OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF
   CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
   OTHER DEALINGS IN THE SOFTWARE.
   ===================================================================== */
const TER = { x0: -200, z0: -300, nx: 281, nz: 401, h: null, dirt: null, grass: null, chunks: [], C: 40 }; // 1 m squares
const terIx = (i, j) => Math.max(0, Math.min(TER.nz - 1, j)) * TER.nx + Math.max(0, Math.min(TER.nx - 1, i));
function terAt(a, x, z) { // read between the four nearest corners
  const fx = x - TER.x0, fz = z - TER.z0, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  return (a[terIx(i, j)] * (1 - u) + a[terIx(i + 1, j)] * u) * (1 - v) + (a[terIx(i, j + 1)] * (1 - u) + a[terIx(i + 1, j + 1)] * u) * v;
}
function groundY(x, z) { return TER.h && mapMode === 'woods' ? terAt(TER.h, x, z) : 0; } // (Parts 2 and 3 are flat)
function groundN(x, z, out) { const s = 0.5; return out.set(groundY(x - s, z) - groundY(x + s, z), 2 * s, groundY(x, z - s) - groundY(x, z + s)).normalize(); } // which way the ground faces
const terHash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const terNoise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = smooth01(x - i), v = smooth01(z - j); return (terHash(i, j) * (1 - u) + terHash(i + 1, j) * u) * (1 - v) + (terHash(i, j + 1) * (1 - u) + terHash(i + 1, j + 1) * u) * v * 1; };
// two deer paths leave the trail through gaps in the firs and come back near the machine gun's flanks
const PATHS = [[[-11, 34], [-29, 30], [-41, 12], [-31, -8], [-41, -28], [-32, -50], [-11, -58]], [[12, 36], [20, 24], [18, 4], [20, -18], [20, -36], [11, -46]]];
const TRAIL = [[0, 50], [1, 20], [-1, -10], [0, -40], [0, -64]];
const DITCH = [[-15, -69], [-24, -74], [-32, -84], [-31, -110], [-33.5, -135], [-31, -160], [-33, -185], [-31, -208], [-26, -226], [-15, -234]]; // a farm ditch in the field: the quiet way up the line
const LOGS = [[-6, 10, 0.3], [5, -2, -0.2], [-3, -22, 0.1], [7, -40, 0.4], [-8, -46, -0.3], [-30, -120, 0.2], [-55, -170, -0.4], [-40, -205, 0.1], [-75, -140, 0.5], [-90, -215, 0]];
const KIT_HOLES = [[-33, 20], [-35, -18], [20, 12], [20, -26], [-6, 16], [6, -12]];
{
  const N = TER.nx * TER.nz, h = new Float32Array(N), dirt = new Float32Array(N), grass = new Float32Array(N);
  const flats = [[0, 44, 5], [1, -47, 5.5], [0, -60, 3], [-88.5, -213, 5], ...LOGS.map(([x, z]) => [x, z, 3]), ...HOLES.map(([x, z]) => [x, z, 2.4]), ...KIT_HOLES.map(([x, z]) => [x, z, 2])];
  // shell craters: many in the field, a few along the line and beside the trail
  const craters = [], tryCrater = (x, z, r) => {
    if (Math.abs(z + 198) < 9 && x < -50) return;                                       // the tank comes this way
    if (flats.some(([a, b, c]) => Math.hypot(a - x, b - z) < c + r * 0.9) || craters.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + r) || polyDist(DITCH, x, z).d < r + 1.5) return;
    craters.push([x, z, r]);
  };
  for (let k = 0; k < 90; k++) tryCrater(-112 + terHash(k, 1) * 94, -240 + terHash(k, 2) * 166, 2 + terHash(k, 3) * 2.4);
  for (let k = 0; k < 60; k++) tryCrater(-12 + terHash(k, 4) * 19, -236 + terHash(k, 5) * 275, 1.3 + terHash(k, 6) * 0.9);
  for (let j = 0; j < TER.nz; j++) for (let i = 0; i < TER.nx; i++) {
    const x = TER.x0 + i, z = TER.z0 + j, k = j * TER.nx + i;
    let y = (terNoise(x / 38 + 9, z / 38) - 0.5) * 2.6 + (terNoise(x / 13, z / 13 + 5) - 0.5) * 0.8 + (terNoise(x / 4.5 + 3, z / 4.5) - 0.5) * 0.16;
    let d = 0, g = smooth01((terNoise(x / 7 + 40, z / 7) - 0.52) * 4);
    // the woods: the trail runs in a shallow dip, the deer paths in deep gullies you can't see into
    const wood = smooth01((z + 70) / 14);
    if (wood > 0) {
      const t = polyDist(TRAIL, x, z), a = polyDist(PATHS[0], x, z).d, b = polyDist(PATHS[1], x, z).d;
      y += wood * (0.9 * smooth01((t.d - 3) / 7) - 2.1 * smooth01(1 - (a - 0.8) / 5.2) * smooth01((Math.hypot(x, z - 40) - 11) / 9) * smooth01((Math.hypot(x, z + 60) - 10) / 10) - 1.7 * smooth01(1 - (b - 0.6) / 4.6) * smooth01((Math.hypot(x, z - 40) - 11) / 9) * smooth01((Math.hypot(x, z + 48) - 11) / 8));
      d = Math.max(d, wood * 0.62 * smooth01(1.6 - t.d / 1.5) * (0.55 + terNoise(x / 3, z / 5)));
    }
    // the line: a low ridge, falling away to the field; folds in the field, then up to the German trees
    const line = smooth01((-56 - z) / 14);
    if (line > 0) {
      const e = EDGE_X - x; // metres out from the edge of the woods
      y += line * (1.3 * smooth01((8 - e) / 24) - 0.8 * smooth01((e - 6) / 20) - 0.75 * Math.exp(-Math.pow((e - 44 - 5 * Math.sin(z / 23)) / 7, 2)) - 0.7 * Math.exp(-Math.pow((e - 76 + 6 * Math.sin(z / 31)) / 8, 2)) + 1.7 * smooth01((e - 62) / 45));
      if (e > 2) g = Math.max(g, 0.25 + 0.6 * smooth01((terNoise(x / 11, z / 9 + 70) - 0.45) * 4)); // stubble showing in the field
      const q = polyDist(DITCH, x, z), w = q.end ? 0 : smooth01(Math.min(q.at, 30) / 8);
      y += line * (-1.15 * smooth01(1.9 - q.d / 1.3) + 0.28 * Math.exp(-Math.pow((q.d - 3.2) / 0.8, 2))) * w; d = Math.max(d, line * w * 0.5 * smooth01(1.7 - q.d / 1.3));
    }
    h[k] = y; dirt[k] = d; grass[k] = g;
  }
  const near = (x, z, r, f) => { for (let j = Math.floor(z - r - TER.z0); j <= Math.ceil(z + r - TER.z0); j++) for (let i = Math.floor(x - r - TER.x0); i <= Math.ceil(x + r - TER.x0); i++) if (i >= 0 && j >= 0 && i < TER.nx && j < TER.nz) { const q = Math.hypot(TER.x0 + i - x, TER.z0 + j - z); if (q <= r) f(j * TER.nx + i, q); } };
  for (const [x, z, r] of craters) near(x, z, r * 1.6, (k, q) => {
    const t = q / r, deep = Math.min(1.25, r * 0.36);
    h[k] += t < 1 ? -deep * (1 - t * t) + 0.18 * t * t : 0.18 * smooth01((1.6 - t) / 0.6);           // a bowl with a rim of thrown-up earth
    dirt[k] = Math.max(dirt[k], t < 1 ? 0.95 - 0.25 * t : 0.7 * smooth01((1.6 - t) / 0.6) * (0.6 + terHash(k, 8) * 0.8)); grass[k] *= Math.min(1, t * 0.6);
  });
  for (const [x, z, r] of flats) { const c = terAt(h, x, z); near(x, z, r * 1.9, (k, q) => { const w = smooth01((r * 1.9 - q) / (r * 0.9)); h[k] += (c - h[k]) * w; }); } // level spots for guns, logs and holes
  for (let j = 0; j < TER.nz; j++) for (let i = 0; i < TER.nx; i++) { // the tank's lane is smoothed; the far edges settle to nothing
    const x = TER.x0 + i, z = TER.z0 + j, k = j * TER.nx + i;
    h[k] *= smooth01(Math.min(i, j, TER.nx - 1 - i, TER.nz - 1 - j) / 20);
  }
  for (const [x, z] of HOLES) near(x, z, 2.6, (k, q) => { dirt[k] = Math.max(dirt[k], 0.95 * smooth01((2.7 - q) / 1.1)); });
  Object.assign(TER, { h, dirt, grass, craters });
}
// does the ground itself hide b from a? (ha, hb: how high the eyes are)
function terHides(ax, az, ha, bx, bz, hb) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 1.5), ya = groundY(ax, az) + ha, yb = groundY(bx, bz) + hb;
  for (let k = 1; k < n; k++) { const t = k / n; if (groundY(ax + (bx - ax) * t, az + (bz - az) * t) > ya + (yb - ya) * t) return true; }
  return false;
}
const eyeOver = (x, z) => x === player.pos.x && z === player.pos.z ? Math.max(0.4, foot.eye + pfy - 0.12) : 1.4; // (your own eyes sink when you crouch)
/* ---------- The picture of the ground ---------- */
function terTex(kind) { // a small repeating picture: snow crust or frozen earth. The alpha is its bumps, used for ragged edges
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), im = c.createImageData(N, N), d = im.data;
  const n = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), u = smooth01(x - i), v = smooth01(y - j), q = (a, b) => terHash(((a % p) + p) % p + (kind === 'snow' ? 0 : 50), ((b % p) + p) % p + p); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = n(x / 32, y / 32, 8), b = n(x / 10.667, y / 10.667, 24), e = n(x / 4, y / 4, 64), f = terHash(x + 3, y * 1.7), k = (y * N + x) * 4;
    const v = kind === 'snow' ? 0.9 + 0.07 * a + 0.05 * b - 0.05 * e * e : 0.42 + 0.22 * a + 0.3 * b * b + 0.2 * e + (f > 0.985 ? 0.35 : 0) - (f < 0.02 ? 0.25 : 0);
    d[k] = d[k + 1] = d[k + 2] = Math.max(0, Math.min(255, v * 255)); d[k + 3] = 255;
  }
  c.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
const terMat = new THREE.MeshLambertMaterial({ map: terTex('snow') });
terMat.onBeforeCompile = sh => {
  sh.uniforms.earthMap = { value: terTex('earth') };
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mixv; varying vec3 vMix; varying vec2 vGr;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vMix = mixv; vGr = position.xz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D earthMap; varying vec3 vMix; varying vec2 vGr;').replace('#include <map_fragment>', `
    vec2 turned = vec2(vGr.x * .8 - vGr.y * .6, vGr.x * .6 + vGr.y * .8);          // the same picture turned and stretched, so no pattern repeats
    float big = texture2D(earthMap, turned / 71.).r, mid = texture2D(earthMap, vGr / 19.).r;
    vec3 snowC = texture2D(map, vGr / 5.).rgb * mix(vec3(.86, .85, .84), vec3(1.05, 1.0, .93), smoothstep(.45, .85, big)) * (.88 + .16 * mid);
    float e = texture2D(earthMap, turned / 3.3).r;
    vec3 earthC = mix(vec3(.20, .155, .12), vec3(.42, .34, .27), e) * (.75 + .5 * mid);
    vec3 grassC = mix(vec3(.30, .27, .18), vec3(.60, .54, .38), e);
    float g = smoothstep(.55, .95, vMix.y * .75 + (e - .5) * .9 + (mid - .5) * .5);
    float dd = smoothstep(.38, .62, vMix.x + (e - .62) * .55);                            // earth pokes through where it is highest
    diffuseColor.rgb = mix(mix(snowC, grassC, g * .72), earthC, dd) * vMix.z;`);
};
const terHoles = HOLES.map(([x, z]) => ({ x, z }));
function terBuild(cx, cz, step) { // one 40 m patch of ground, drawn with corners every "step" metres
  const C = TER.C, n = C / step, P = [], NR = [], M = [], I = [], nv = V(), at = (x, z) => terAt(TER.h, x, z);
  const vert = (x, y, z, nx, ny, nz, a, b, c) => { P.push(x, y, z); NR.push(nx, ny, nz); M.push(a, b, c); return P.length / 3 - 1; };
  const surf = (x, z, dy = 0) => {
    const s = Math.max(1, step * 0.6), l = at(x - s, z), r = at(x + s, z), u = at(x, z - s), w = at(x, z + s), y = at(x, z); nv.set(l - r, 2 * s, u - w).normalize();
    const steep = 1 - Math.max(0, Math.min(1, 1 * 2 * (nv.y - 1) * 2.3 + 1));                                      // (the slope blend: banks lose their snow)
    const dip = Math.max(-0.5, Math.min(1, (l + r + u + w) / 4 - y));                                             // hollows are darker, crests brighter
    return vert(x, y + dy, z, nv.x, nv.y, nv.z, Math.min(1, terAt(TER.dirt, x, z) + steep * 0.8), terAt(TER.grass, x, z) + steep * 0.6, Math.max(0.68, Math.min(1.06, 1 - dip * 1.1)));
  };
  const mine = step === 1 ? terHoles.filter(o => o.x > cx && o.x < cx + C && o.z > cz && o.z < cz + C) : [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) surf(cx + i * step, cz + j * step);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = cx + (i + 0.5) * step, z = cz + (j + 0.5) * step; if (mine.some(o => Math.abs(o.x - x) < 1 && Math.abs(o.z - z) < 1)) continue; // left out: a foxhole goes here
    const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; if ((i + j) % 2) I.push(a, c, b, b, c, d); else I.push(a, c, d, a, d, b);
  }
  for (const o of mine) { // the hole itself: earth walls going down to a floor
    const R = 14, base = P.length / 3, depth = (x, z) => 0.82 * smooth01((1 - Math.hypot(x - o.x, z - o.z)) / 0.24);
    for (let j = 0; j <= R; j++) for (let i = 0; i <= R; i++) {
      const x = o.x - 1 + i * 2 / R, z = o.z - 1 + j * 2 / R, q = depth(x, z), s = 0.05; nv.set(depth(x + s, z) - depth(x - s, z), 2 * s, depth(x, z + s) - depth(x, z - s)).normalize();
      vert(x, at(x, z) - q, z, nv.x, nv.y, nv.z, 1, 0, 1 - q * 0.72);
    }
    for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { const a = base + j * (R + 1) + i; I.push(a, a + R + 1, a + 1, a + 1, a + R + 1, a + R + 2); }
  }
  if (step > 1) for (const o of terHoles) if (o.x > cx && o.x < cx + C && o.z > cz && o.z < cz + C) { // far off, a hole is just a dark patch
    const y = Math.max(at(o.x - 1, o.z), at(o.x + 1, o.z), at(o.x, o.z)) + 0.06, m = vert(o.x, y, o.z, 0, 1, 0, 1, 0, 0.3), r0 = P.length / 3;
    for (let k = 0; k < 8; k++) vert(o.x + Math.cos(k * Math.PI / 4), y, o.z + Math.sin(k * Math.PI / 4), 0, 1, 0, 1, 0, 0.3); for (let k = 0; k < 8; k++) I.push(m, r0 + (k + 1) % 8, r0 + k);
  }
  const edge = (f, flip) => { const base = P.length / 3; for (let k = 0; k <= n; k++) { const [x, z] = f(k * step); surf(x, z); surf(x, z, -0.9); } for (let k = 0; k < n; k++) { const a = base + k * 2; if (flip) I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }; // a hem hanging down, so no gaps show between fine and coarse patches
  edge(t => [cx + t, cz], true); edge(t => [cx + t, cz + C], false); edge(t => [cx, cz + t], false); edge(t => [cx + C, cz + t], true);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NR, 3)); g.setAttribute('mixv', new THREE.Float32BufferAttribute(M, 3));
  const uv = new Float32Array(P.length / 3 * 2); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(I); g.computeBoundingSphere(); g.userData.shared = true;
  const m = new THREE.Mesh(g, terMat); m.userData.painted = true; m.matrixAutoUpdate = false; return m;
}
const terGroup = new THREE.Group(); scene.add(terGroup);
for (let z = TER.z0; z < TER.z0 + TER.nz - 1; z += TER.C) for (let x = TER.x0; x < TER.x0 + TER.nx - 1; x += TER.C) {
  const lod = [null, null, null]; TER.chunks.push({ x, z, lod, on: -1 });
}
{ const g = [], b = [-200, 80, -300, 100], q = (x0, x1, z0, z1) => g.push(tf(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), (x0 + x1) / 2, 0, (z0 + z1) / 2)); // flat snow beyond the edge, lost in the fog
  q(-510, b[0], -550, 350); q(b[1], 390, -550, 350); q(b[0], b[1], -550, b[2]); q(b[0], b[1], b[3], 350); terGroup.add(new THREE.Mesh(mergeGeos(g), lambert('#d3d8de'))); }
/* ---------- Dry grass poking through the snow, planted round you as you walk ---------- */
const TUFTS = Math.round(620 * DETAIL), tuftGeo = (() => {
  const P = [], C = [], NR = []; for (let k = 0; k < 7; k++) { const a = k * 2.4, r = 0.05 + (k % 3) * 0.05, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.3 + (k * 37 % 5) * 0.07, lx = Math.cos(a) * (0.1 + (k % 2) * 0.12), lz = Math.sin(a) * (0.1 + (k % 2) * 0.12), w = 0.008, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    P.push(x - px, -0.05, z - pz, x + px, -0.05, z + pz, x + lx, h, z + lz); for (const c of [[0.24, 0.2, 0.14], [0.24, 0.2, 0.14], [0.52, 0.46, 0.33]]) { C.push(...c); NR.push(0, 1, 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NR, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; })();
const tufts = new THREE.InstancedMesh(tuftGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), TUFTS);
tufts.count = 0; tufts.frustumCulled = false; tufts.userData.painted = true; terGroup.add(tufts);
let tuftX = 1e9, tuftZ = 1e9; const tuM = new THREE.Matrix4(), tuQ = new THREE.Quaternion(), tuT = new THREE.Quaternion(), tuN = V(), tuUp = V(0, 1, 0), tuP = V(), tuS = V();
function plantTufts(x0, z0) {
  tuftX = x0; tuftZ = z0; let n = 0; const R = 26, cell = 1.15, i0 = Math.round(x0 / cell), j0 = Math.round(z0 / cell), W = Math.ceil(R / cell);
  for (let r = 0; r <= W && n < TUFTS; r++) for (let j = -r; j <= r && n < TUFTS; j++) for (let i = -r; i <= r && n < TUFTS; i += Math.abs(j) === r ? 1 : Math.max(1, 2 * r)) { // from your feet outward
    const a = i0 + i, b = j0 + j, h1 = terHash(a, b), h2 = terHash(b, a + 9), x = (a + h1) * cell, z = (b + h2) * cell;
    if (Math.hypot(x - x0, z - z0) > R || terAt(TER.grass, x, z) < 0.25 + terHash(a + 5, b) * 0.6 || terAt(TER.dirt, x, z) > 0.45 || nearestHole(x, z, 1.6)) continue;
    const s = (0.7 + h2 * 0.75) * smooth01((R - Math.hypot(x - x0, z - z0)) / 6 + 0.25); groundN(x, z, tuN); tuT.setFromUnitVectors(tuUp, tuN); tuQ.setFromAxisAngle(tuUp, h1 * 6.28).premultiply(tuT); // stands square to the slope
    tufts.setMatrixAt(n++, tuM.compose(tuP.set(x, groundY(x, z), z), tuQ, tuS.set(s * 1.3, s, s * 1.3)));
  }
  tufts.count = n; tufts.instanceMatrix.needsUpdate = true;
}
let terTick = 0;
function updateTerrain() { // fine ground near you, coarse far away
  if (mapMode !== 'woods') return;
  const x = camera.position.x, z = camera.position.z;
  if (Math.hypot(x - tuftX, z - tuftZ) > 3) plantTufts(x, z);
  if (terTick-- > 0) return; terTick = 8;
  let built = 0; const list = TER.chunks.map(c => [Math.hypot(Math.max(c.x - x, 0, x - c.x - TER.C), Math.max(c.z - z, 0, z - c.z - TER.C)), c]).sort((a, b) => a[0] - b[0]);
  for (const [d, c] of list) {
    const far = d > 210, k = far ? -2 : d < 16 + (c.on === 0 ? 5 : 0) ? 0 : d < 55 + (c.on === 1 ? 6 : 0) ? 1 : 2; if (k === c.on) continue; // (past 210 m the fog hides everything)
    if (k >= 0 && !c.lod[k]) { if (built >= 3 && c.on >= 0) { terTick = 0; continue; } built++; c.lod[k] = terBuild(c.x, c.z, [1, 2, 5][k]); terGroup.add(c.lod[k]); }
    c.on = k; c.lod.forEach((m, i) => { if (m) m.visible = i === k; });
  }
}
