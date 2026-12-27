/* =====================================================================
   GROUND KIT: real ground for any level. Hills, dips, trenches and holes dug in, shell craters,
   near/middle/far detail in 40 m patches, grass round your feet, and the ground hiding men.
   Built the same way as Bastogne's ground, which takes ideas from Terrain3D (github.com/TokisanGames/Terrain3D,
   Copyright (c) 2023-2026 Cory Petkovsek, Roope Palmroos, and Contributors, MIT licence; the full notice is in bastogne.html).
   One grid of heights (1 m squares) is shared by everything: the picture, your feet, bullets and what men can see.
   How a level uses it:
     const K = groundKit({ x0, z0, nx, nz, shape(x, z) => [height, bareEarth 0..1], holes, hole, colours });
     K.heights() before placing anything; K.craters(n, area, ok) once hedges are on the grid; K.build(group);
     K.update() every frame; groundY returns K.h(x, z) on that map; los asks K.hides(...).
   ===================================================================== */
const gkHash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const gkSmooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const gkNoise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = gkSmooth(x - i), v = gkSmooth(z - j); return (gkHash(i, j) * (1 - u) + gkHash(i + 1, j) * u) * (1 - v) + (gkHash(i, j + 1) * (1 - u) + gkHash(i + 1, j + 1) * u) * v; };
const gkHills = (x, z) => (gkNoise(x / 34 + 9, z / 34) - 0.5) * 2 + (gkNoise(x / 12, z / 12 + 5) - 0.5) * 0.6; // rolling land, about -1.3 to 1.3
const gkLine = (pts, x, z) => { // how far from a line of points
  let best = 1e9; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)); best = Math.min(best, Math.hypot(x - ax - dx * k, z - az - dz * k)); }
  return best;
};
function gkTex(seed) { // a small repeating picture of light and dark, for the grass and the earth
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), im = c.createImageData(N, N), d = im.data;
  const n = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), u = gkSmooth(x - i), v = gkSmooth(y - j), q = (a, b) => gkHash(((a % p) + p) % p + seed, ((b % p) + p) % p + p); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = n(x / 32, y / 32, 8), b = n(x / 10.667, y / 10.667, 24), e = n(x / 4, y / 4, 64), f = gkHash(x + 3 + seed, y * 1.7), k = (y * N + x) * 4;
    const v = 0.42 + 0.22 * a + 0.3 * b * b + 0.2 * e + (f > 0.985 ? 0.3 : 0) - (f < 0.03 ? 0.22 : 0);
    d[k] = d[k + 1] = d[k + 2] = Math.max(0, Math.min(255, v * 255)); d[k + 3] = 255;
  }
  c.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
const GK_SUMMER = { grassLo: [0.26, 0.34, 0.17], grassHi: [0.42, 0.49, 0.26], earthLo: [0.21, 0.17, 0.12], earthHi: [0.43, 0.35, 0.25], bladeLo: [0.17, 0.23, 0.1], bladeHi: [0.46, 0.53, 0.27], tintA: [0.9, 0.97, 0.86], tintB: [1.08, 1.03, 0.86] }; // (tintA/B: the big patches of light and shade across the land)
const GK_SNOW = { grassLo: [0.8, 0.83, 0.87], grassHi: [0.93, 0.95, 0.97], earthLo: [0.26, 0.23, 0.21], earthHi: [0.5, 0.46, 0.42], bladeLo: [0.3, 0.26, 0.17], bladeHi: [0.6, 0.54, 0.37], tintA: [0.97, 0.98, 1], tintB: [1.03, 1.03, 1.02] }; // winter: snow, frozen earth, dead grass

function groundKit(o) {
  const K = { x0: o.x0, z0: o.z0, nx: o.nx, nz: o.nz, C: 40, h: null, dirt: null, chunks: [], group: null, tick: 0, ready: false, list: [] };
  const col = Object.assign({}, GK_SUMMER, o.colours || {}), v3 = a => `vec3(${a.map(n => n.toFixed(3)).join(',')})`;
  const ix = (i, j) => Math.max(0, Math.min(K.nz - 1, j)) * K.nx + Math.max(0, Math.min(K.nx - 1, i));
  const at = (a, x, z) => { const fx = x - K.x0, fz = z - K.z0, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j; return (a[ix(i, j)] * (1 - u) + a[ix(i + 1, j)] * u) * (1 - v) + (a[ix(i, j + 1)] * (1 - u) + a[ix(i + 1, j + 1)] * u) * v; };
  const near = (x, z, r, f) => { for (let j = Math.floor(z - r - K.z0); j <= Math.ceil(z + r - K.z0); j++) for (let i = Math.floor(x - r - K.x0); i <= Math.ceil(x + r - K.x0); i++) if (i >= 0 && j >= 0 && i < K.nx && j < K.nz) { const q = Math.hypot(K.x0 + i - x, K.z0 + j - z); if (q <= r) f(j * K.nx + i, q); } };
  K.h = (x, z) => K.ready ? at(K.h_, x, z) : 0;
  K.bare = (x, z) => K.ready ? at(K.dirt, x, z) : 0;
  K.n = (x, z, out) => { const s = 0.5; return out.set(K.h(x - s, z) - K.h(x + s, z), 2 * s, K.h(x, z - s) - K.h(x, z + s)).normalize(); };
  K.heights = () => { // step 1, before anything is placed
    if (K.ready) return; const N = K.nx * K.nz, h = new Float32Array(N), dirt = new Float32Array(N);
    for (let j = 0; j < K.nz; j++) for (let i = 0; i < K.nx; i++) { const k = j * K.nx + i, r = o.shape(K.x0 + i, K.z0 + j); h[k] = r[0] * (o.edges === false ? 1 : gkSmooth(Math.min(i, j, K.nx - 1 - i, K.nz - 1 - j) / 20)); dirt[k] = r[1] || 0; } // (the far edges settle to nothing, unless edges: false because the shape already meets the land around it)
    for (const [x, z] of o.holes || []) near(x, z, 1.5, (k, q) => { h[k] -= (o.hole || 0.5) * gkSmooth((1.35 - q) / 0.7); dirt[k] = Math.max(dirt[k], 0.95 * gkSmooth((1.8 - q) / 0.8)); });
    K.h_ = h; K.dirt = dirt; K.ready = true;
  };
  K.craters = (n, [ax, bx, az, bz], ok = () => true) => { // step 2, once the hedges are on the grid: craters only in the open
    const free = (x, z, r) => { for (let a = -r - 1; a <= r + 1; a++) for (let b = -r - 1; b <= r + 1; b++) if (a * a + b * b <= (r + 1) * (r + 1) && gridAt(x + a, z + b)) return false; return true; };
    for (let k = 0; k < n * 6 && K.list.length < n; k++) { const x = rand(ax, bx), z = rand(az, bz), r = rand(1.3, 2.6); if (free(x, z, r * 1.6) && ok(x, z, r * 1.6) && !(o.holes || []).some(([hx, hz]) => Math.hypot(hx - x, hz - z) < r + 3) && !K.list.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + r + 1)) K.list.push([x, z, r]); }
    for (const [x, z, r] of K.list) near(x, z, r * 1.6, (k, q) => {
      const t = q / r, deep = Math.min(1.1, r * 0.34);
      K.h_[k] += t < 1 ? -deep * (1 - t * t) + 0.16 * t * t : 0.16 * gkSmooth((1.6 - t) / 0.6);                    // a bowl with a rim of thrown-up earth
      K.dirt[k] = Math.max(K.dirt[k], (o.craterDirt ?? 1) * (t < 1 ? 0.95 - 0.25 * t : 0.7 * gkSmooth((1.6 - t) / 0.6) * (0.6 + gkHash(k, 8) * 0.8))); // (craterDirt below 1: snow settles on the rims)
    });
  };
  K.hides = (ax, az, bx, bz) => { // does the ground itself hide b from a? (your own eyes sink when you crouch)
    const eye = (x, z) => x === player.pos.x && z === player.pos.z ? Math.max(0.45, foot.eye - 0.1) : 1.3;
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 1.5), ya = K.h(ax, az) + eye(ax, az), yb = K.h(bx, bz) + eye(bx, bz);
    for (let k = 1; k < n; k++) { const t = k / n; if (K.h(ax + (bx - ax) * t, az + (bz - az) * t) > ya + (yb - ya) * t) return true; }
    return false;
  };
  K.lift = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + K.h(p.getX(i), p.getZ(i))); p.needsUpdate = true; g.computeBoundingSphere(); return g; }; // every corner of a shape built flat onto the ground
  let mat = null;
  const material = () => {
    if (mat) return mat;
    mat = new THREE.MeshLambertMaterial({ map: gkTex(0) });
    mat.onBeforeCompile = sh => {
      sh.uniforms.earthMap = { value: gkTex(50) };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mixv; varying vec3 vMix; varying vec2 vGr;' + (o.tint ? ' attribute vec3 tintv; varying vec3 vTint;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n vMix = mixv; vGr = position.xz;' + (o.tint ? ' vTint = tintv;' : ''));
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D earthMap; varying vec3 vMix; varying vec2 vGr;' + (o.tint ? ' varying vec3 vTint;' : '')).replace('#include <map_fragment>', `
      vec2 turned = vec2(vGr.x * .8 - vGr.y * .6, vGr.x * .6 + vGr.y * .8);          // the same picture turned and stretched, so no pattern repeats
      float big = texture2D(earthMap, turned / 71.).r, mid = texture2D(map, vGr / 19.).r, g = texture2D(map, turned / 3.1).r, e = texture2D(earthMap, vGr / 2.7).r;
      vec3 grassC = mix(${v3(col.grassLo)}, ${v3(col.grassHi)}, g) * mix(${v3(col.tintA)}, ${v3(col.tintB)}, smoothstep(.4, .85, big)) * (.86 + .2 * mid)${o.tint ? ' * vTint' : ''};
      vec3 earthC = mix(${v3(col.earthLo)}, ${v3(col.earthHi)}, e) * (.8 + .4 * mid);
      float dd = smoothstep(.36, .62, vMix.x + (e - .6) * .5);                              // bare earth breaks through the grass at the edges
      diffuseColor.rgb = mix(grassC, earthC, dd) * vMix.z;`);
    };
    return mat;
  };
  const chunk = (cx, cz, step, CX = K.C, CZ = K.C) => { // one patch of ground (40 m, or 80 m far off), with corners every "step" metres
    const n = CX / step, nz = CZ / step, P = [], NR = [], M = [], TN = [], I = [], nv = V(), H = (x, z) => at(K.h_, x, z);
    const surf = (x, z, dy = 0) => {
      const s = Math.max(1, step * 0.6), l = H(x - s, z), r = H(x + s, z), u = H(x, z - s), w = H(x, z + s), y = H(x, z); nv.set(l - r, 2 * s, u - w).normalize();
      const steep = 1 - Math.max(0, Math.min(1, (nv.y - 1) * 4.6 + 1)), dip = Math.max(-0.5, Math.min(1, (l + r + u + w) / 4 - y)); // steep banks lose their grass; hollows are darker, crests brighter
      P.push(x, y + dy, z); NR.push(nv.x, nv.y, nv.z); M.push(Math.min(1, at(K.dirt, x, z) + steep * (o.steepBare ?? 0.8)), 0, Math.max(0.7, Math.min(1.06, 1 - dip * 1.1))); if (o.tint) TN.push(...o.tint(x, z)); // (tint: each field its own shade, to match a painted map)
    };
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= n; i++) surf(cx + i * step, cz + j * step);
    for (let j = 0; j < nz; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; if ((i + j) % 2) I.push(a, c, b, b, c, d); else I.push(a, c, d, a, d, b); }
    const edge = (f, flip) => { const base = P.length / 3, n = Math.round((f(1)[0] !== f(0)[0] ? CX : CZ) / step); for (let k = 0; k <= n; k++) { const [x, z] = f(k * step); surf(x, z); surf(x, z, -0.9); } for (let k = 0; k < n; k++) { const a = base + k * 2; if (flip) I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }; // a hem hanging down, so no gaps show between fine and coarse patches
    edge(t => [cx + t, cz], true); edge(t => [cx + t, cz + CZ], false); edge(t => [cx, cz + t], false); edge(t => [cx + CX, cz + t], true);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NR, 3)); g.setAttribute('mixv', new THREE.Float32BufferAttribute(M, 3)); if (o.tint) g.setAttribute('tintv', new THREE.Float32BufferAttribute(TN, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeBoundingSphere(); g.userData.shared = true;
    const m = new THREE.Mesh(g, material()); m.userData.painted = true; m.matrixAutoUpdate = false; K.group.add(m); return m;
  };
  K.build = G => { // step 3: the ground, the flat fields beyond it, and the grass round your feet
    K.group = new THREE.Group(); G.add(K.group);
    for (let z = K.z0; z < K.z0 + K.nz - 1; z += K.C) for (let x = K.x0; x < K.x0 + K.nx - 1; x += K.C) K.chunks.push({ x, z, lod: [null, null, null], on: -1 });
    const x0 = K.x0, x1 = K.x0 + K.nx - 1, z0 = K.z0, z1 = K.z0 + K.nz - 1, P = [], I = [];
    if (!o.noFar) for (const [a, b, c, d] of [[-1500, x0, -1500, 1500], [x1, 1500, -1500, 1500], [x0, x1, -1500, z0], [x0, x1, z1, 1500]]) { const s = P.length / 3; P.push(a, 0, c, b, 0, c, a, 0, d, b, 0, d); I.push(s, s + 2, s + 1, s + 1, s + 2, s + 3); } // flat land out to the horizon
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((v, i) => i % 3 === 1 ? 1 : 0), 3));
    g.setAttribute('mixv', new THREE.Float32BufferAttribute(P.map((v, i) => i % 3 === 2 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I);
    if (o.tint) g.setAttribute('tintv', new THREE.Float32BufferAttribute(P.map(() => 1), 3));
    const far = new THREE.Mesh(g, material()); far.userData.painted = true; if (!o.noFar) K.group.add(far); // (noFar: the map has its own land beyond)
    K.supers = []; // far off, four patches are drawn as one 80 m patch (fewer draws for the iPad). Patches never overlap
    for (let z = K.z0; z < K.z0 + K.nz - 1; z += 2 * K.C) for (let x = K.x0; x < K.x0 + K.nx - 1; x += 2 * K.C) {
      const kids = K.chunks.filter(c => c.x >= x && c.x < x + 2 * K.C && c.z >= z && c.z < z + 2 * K.C), w = Math.min(2 * K.C, K.x0 + K.nx - 1 - x), h = Math.min(2 * K.C, K.z0 + K.nz - 1 - z);
      const m = chunk(x, z, 5, w, h); m.visible = false; for (const c of kids) { c.lod[2] = chunk(c.x, c.z, 5); c.lod[2].visible = false; } K.supers.push({ kids, m });
    }
    K.whole = chunk(K.x0, K.z0, 5, K.nx - 1, K.nz - 1); K.whole.visible = false; // when you are far from all of it: the whole ground in one piece, one draw
    const B = [], BC = []; for (let k = 0; k < 7; k++) { const a = k * 2.4, r = 0.05 + (k % 3) * 0.05, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.32 + (k * 37 % 5) * 0.08, lx = Math.cos(a) * (0.1 + (k % 2) * 0.12), lz = Math.sin(a) * (0.1 + (k % 2) * 0.12), w = 0.01, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
      B.push(x - px, -0.05, z - pz, x + px, -0.05, z + pz, x + lx, h, z + lz); BC.push(...col.bladeLo, ...col.bladeLo, ...col.bladeHi); } // a tuft: seven thin blades
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(B, 3)); tg.setAttribute('normal', new THREE.Float32BufferAttribute(B.map((v, i) => i % 3 === 1 ? 1 : 0), 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(BC, 3));
    K.tufts = new THREE.InstancedMesh(tg, new (o.litTufts ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial)({ vertexColors: true, side: THREE.DoubleSide }), Math.max(1, Math.round((o.tufts || 700) * DETAIL)));
    K.tufts.count = 0; K.tufts.frustumCulled = false; K.tufts.userData.painted = true; K.group.add(K.tufts);
  };
  const T = { x: 1e9, z: 1e9, M: new THREE.Matrix4(), Q: new THREE.Quaternion(), R: new THREE.Quaternion(), N: V(), up: V(0, 1, 0), P: V(), S: V() };
  const plant = (x0, z0) => { // grass from your feet outward, square to the slope
    T.x = x0; T.z = z0; const t = K.tufts, max = t.instanceMatrix.count; let n = 0; const R = 24, cell = 1.05, i0 = Math.round(x0 / cell), j0 = Math.round(z0 / cell), W = Math.ceil(R / cell);
    for (let r = 0; r <= W && n < max; r++) for (let j = -r; j <= r && n < max; j++) for (let i = -r; i <= r && n < max; i += Math.abs(j) === r ? 1 : Math.max(1, 2 * r)) {
      const a = i0 + i, b = j0 + j, h1 = gkHash(a, b), h2 = gkHash(b, a + 9), x = (a + h1) * cell, z = (b + h2) * cell, q = Math.hypot(x - x0, z - z0);
      if (q > R || h1 > 0.75 || x < K.x0 || z < K.z0 || x > K.x0 + K.nx - 1 || z > K.z0 + K.nz - 1 || K.bare(x, z) > 0.4 || gridAt(x, z) || (o.tuftOk && !o.tuftOk(x, z))) continue; // (tuftOk: where grass may grow, e.g. not on the sand)
      const s = (0.75 + h2 * 0.8) * gkSmooth((R - q) / 6 + 0.25); K.n(x, z, T.N); T.R.setFromUnitVectors(T.up, T.N); T.Q.setFromAxisAngle(T.up, h1 * 8.4).premultiply(T.R);
      t.setMatrixAt(n++, T.M.compose(T.P.set(x, K.h(x, z), z), T.Q, T.S.set(s * 1.3, s, s * 1.3)));
    }
    t.count = n; t.instanceMatrix.needsUpdate = true;
  };
  K.update = () => { // fine ground near you, coarse far away (call it every frame on this map, also during the film)
    if (!K.group) return;
    const x = camera.position.x, z = camera.position.z, first = K.chunks.every(c => c.on < 0) || Math.hypot(x - (K.lx ?? 1e9), z - (K.lz ?? 1e9)) > 12; K.lx = x; K.lz = z; // (a jump, like a film cut: build everything near at once)
    if (Math.hypot(x - T.x, z - T.z) > 3) plant(x, z);
    if (!first && K.tick-- > 0) return; K.tick = 8;
    let built = 0; const want = c => { const d = Math.hypot(Math.max(c.x - x, 0, x - c.x - K.C), Math.max(c.z - z, 0, z - c.z - K.C)); return d < 16 + (c.on === 0 ? 5 : 0) ? 0 : d < 55 + (c.on === 1 ? 6 : 0) ? 1 : 2; };
    const show = (c, k) => { c.on = k; c.lod.forEach((m, i) => { if (m) m.visible = i === k; }); };
    const allFar = K.supers.every(S => S.kids.every(c => want(c) === 2)); K.whole.visible = allFar;
    if (allFar) { for (const S of K.supers) { S.m.visible = false; for (const c of S.kids) show(c, 3); } return; }
    for (const S of K.supers) {
      const ks = S.kids.map(want);
      if (ks.every(k => k === 2)) { S.m.visible = true; for (const c of S.kids) show(c, 3); continue; } // all far: the one big patch
      if (S.kids.some((c, i) => !c.lod[ks[i]] && !(first || built < 3 ? (built++, c.lod[ks[i]] = chunk(c.x, c.z, [1, 2][ks[i]])) : null))) { K.tick = 0; continue; } // (not built yet: keep what shows now)
      S.m.visible = false; S.kids.forEach((c, i) => show(c, ks[i]));
    }
  };
  return K;
}
// a vehicle sits on the ground and tips over every rise (its rotation order must be 'YXZ')
function gkPlace(K, mesh, x, z, yaw, len = 5.2, wid = 3, bob = 0) {
  const s = Math.sin(yaw), c = Math.cos(yaw), hl = len / 2, hw = wid / 2, f = K.h(x + s * hl, z + c * hl), b = K.h(x - s * hl, z - c * hl), r = K.h(x + c * hw, z - s * hw), l = K.h(x - c * hw, z + s * hw);
  mesh.rotation.order = 'YXZ'; mesh.position.set(x, (f + b + l + r) / 4 + bob, z); mesh.rotation.set(-Math.atan2(f - b, len), yaw, Math.atan2(r - l, wid));
}
