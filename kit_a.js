
/* =====================================================================
   SCENERY FROM MODEL FILES. The maps are built from simple shapes first.
   When a .glb file turns up, its pieces take over in the same places, so
   walls and cover stay exactly where they were. Near things are drawn in
   full; far things use a simple version. Without the file, nothing changes.
   ===================================================================== */
const billowTexture = seed => { // a rolling cloud of smoke, for the smoke and fire puffs
  let s = seed; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < 46; i++) {
    const a = R() * 6.283, d = Math.sqrt(R()) * 36, r = 13 + R() * 14 * (1 - d / 60), x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, v = 150 + i * 2.2 | 0;
    const q = g.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r); q.addColorStop(0, `rgba(255,255,255,.62)`); q.addColorStop(0.55, `rgba(${v},${v},${v},.42)`); q.addColorStop(1, `rgba(${v - 60},${v - 60},${v - 60},0)`);
    g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  return new THREE.CanvasTexture(c);
};
const BILLOWS = [11, 207, 5003].map(billowTexture);
const LIB = {}, libReady = {}, dressJobs = [], dressLods = [];
const TINY = new THREE.BufferGeometry(); // an "empty" shape for the things that were replaced
for (const k of ['position', 'normal', 'color']) TINY.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(9), 3));
TINY.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(6), 2)); TINY.userData.shared = true;
const FAR_SHAPE = { bank: 'bank_far', mound: 'mound_far', bush: 'bush_far', crown: 'bush_far', pine_a: 'pine_far', pine_b: 'pine_far', fir: 'fir_far', block_a: 'block_far', block_b: 'block_far', house_a_s: 'house_far_s', house_b_s: 'house_far_s', win_a: 'win_far', win_b: 'win_far', win_c: 'win_far', win_s: 'win_far', win_t: 'win_far', win_r: 'win_rfar', win_q: 'win_rfar', spruce: 'spruce_far' };
const FAR_FROM = { bush: 20, crown: 40, pine_a: 34, pine_b: 34, fir: 30, block_a: 70, block_b: 70, house_a_s: 55, house_b_s: 55, rubble: 70, rubble_s: 70, litter: 45, foxhole: 60, hedgehog: 130, stake: 110, post: 60, fence: 80, tuft: 30, bank: 26, mound: 36, mound_sand: 110, mound_snow: 90, mound_ruin: 80, mound_ruin_s: 80, brush: 70, win_a: 34, win_b: 34, win_c: 34, win_s: 34, win_t: 34, win_r: 45, win_q: 45, spruce: 34, dead_tree: 120, quoin: 90 }; // metres (things with no simple version just stop being drawn)
function libFrom(set, root) { // keep each named piece: its shapes and plain materials that match the game
  root.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material; if (m.map) { m.map.encoding = THREE.LinearEncoding; m.map.anisotropy = 4; }
    o.geometry.userData.shared = true;
    const k = o.name.split('__')[0]; (LIB[k] = LIB[k] || []).push({ geo: o.geometry, mat: new THREE.MeshLambertMaterial({ map: m.map || null, vertexColors: true, alphaTest: m.alphaTest || 0 }) });
  });
  libReady[set] = true; for (const j of dressJobs) dressNow(j);
}
const spot = (n, x, y, z, ry = 0, sx = 1, sy = sx, sz = sx) => ({ n, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sx, sy, sz)) });
function dress(old, set, list, o = {}) { const j = { old, set, list, o, done: false }; dressJobs.push(j); dressNow(j); } // 'old' (one shape or several) is replaced by the pieces in 'list'
function dressInstanced(old, set, n, o = {}) { // same places, sizes and turns as before
  const list = [], S = o.scale ? new THREE.Matrix4().makeScale(...o.scale) : null;
  for (let i = 0; i < old.count; i++) { const m = new THREE.Matrix4(); old.getMatrixAt(i, m); if (S) m.multiply(S); list.push({ n: Array.isArray(n) ? n[i % n.length] : n, m }); }
  if (!o.within) return dress(old, set, list, o);
  // only the ones near the ways you walk are swapped; the thousands far off stay as they are, drawn in one go
  const near = [], p = new THREE.Vector3(); list.forEach((s, i) => { p.setFromMatrixPosition(s.m); if (o.within(p.x, p.z)) near.push(i); });
  const host = new THREE.Mesh(TINY, new THREE.MeshLambertMaterial()); host.userData.painted = true; host.frustumCulled = false; (old.parent || scene).add(host);
  dressJobs.push({ set, done: false, prop: true, run() { const zero = new THREE.Matrix4().makeScale(0, 0, 0); for (const i of near) old.setMatrixAt(i, zero); old.instanceMatrix.needsUpdate = true; } });
  dressNow(dressJobs[dressJobs.length - 1]); dress(host, set, near.map(i => list[i]), o);
}
function dressNow(j) {
  if (j.done || !libReady[j.set]) return; j.done = true;
  const olds = Array.isArray(j.old) ? j.old : [j.old], host = olds[0], cell = j.o.cell || 32, groups = new Map(), p = new THREE.Vector3(), col = new THREE.Color(), tint = new THREE.Color(j.o.tint || '#ffffff');
  for (const m of olds) { if (m.isInstancedMesh) m.count = 0; m.geometry = TINY; m.userData.painted = true; }
  for (const s of j.list) {
    if (!LIB[s.n]) continue; p.setFromMatrixPosition(s.m);
    const k = s.n + ':' + Math.floor(p.x / cell) + ':' + Math.floor(p.z / cell); (groups.get(k) || groups.set(k, []).get(k)).push(s);
  }
  for (const list of groups.values()) {
    const n = list[0].n, b = new THREE.Box3(); for (const s of list) b.expandByPoint(p.setFromMatrixPosition(s.m));
    const c = b.getCenter(new THREE.Vector3()), make = name => LIB[name].map(({ geo, mat }) => {
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      const g = new THREE.BufferGeometry(); for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]); if (geo.index) g.setIndex(geo.index); g.userData.shared = true;
      const im = new THREE.InstancedMesh(g, mat, list.length); let r = 0;
      list.forEach((s, i) => {
        im.setMatrixAt(i, s.m); r = Math.max(r, p.setFromMatrixPosition(s.m).distanceTo(c) + (geo.boundingSphere.radius + geo.boundingSphere.center.length()) * s.m.getMaxScaleOnAxis());
        const v = 1 + Math.sin(i * 12.9898 + c.x) * (j.o.vary ?? 0.1); im.setColorAt(i, col.copy(tint).multiplyScalar(v));
      });
      g.boundingSphere = new THREE.Sphere(c, r); im.userData.painted = true; host.add(im); return im;
    });
    const near = make(n), far = FAR_SHAPE[n] && LIB[FAR_SHAPE[n]] ? make(FAR_SHAPE[n]) : [];
    if (FAR_FROM[n]) dressLods.push({ c, near, far, d: FAR_FROM[n] + cell * 0.5, on: null });
  }
  dressTick = 0;
}
let dressTick = 0;
function dressLod(r, s, cam) { // now and then: which patches are near enough to draw in full?
  if (dressTick-- > 0) return; dressTick = 10;
  const x = cam.position.x, z = cam.position.z, k = 60 / Math.max(20, cam.fov || 60); // (looking through a sight brings things closer)
  for (const L of dressLods) { const on = (L.sky && cam.position.y > 70) || Math.hypot(L.c.x - x, L.c.z - z) < L.d * Math.min(2, k); if (on === L.on) continue; L.on = on; for (const m of L.near) m.visible = on; for (const m of L.far) m.visible = !on; }
}
function swapProp(holder, set, n, o = {}) { // one single object (a boat, a gun): its shapes give way to the model
  dressJobs.push({ set, done: false, prop: true, run() { const olds = o.only || holder.children.slice(); if (holder.isMesh) { holder.geometry = TINY; holder.userData.painted = true; } for (const c of olds) c.visible = false; for (const { geo, mat } of LIB[n]) { const m = new THREE.Mesh(geo, mat); m.userData.painted = true; if (o.nocull) m.frustumCulled = false; holder.add(m); } if (o.then) o.then(); } });
  const j = dressJobs[dressJobs.length - 1]; if (libReady[set]) { j.done = true; j.run(); }
}
{ const plain = dressNow; dressNow = j => { if (!j.prop) return plain(j); if (!j.done && libReady[j.set]) { j.done = true; j.run(); } }; }
const TALL_SPOTS = { // what the hidden-route walls turn into: [file, pieces for one step of wall]
  hedge: ['hedgerow', (x, y, z, yaw) => { const r = () => rand(-0.25, 0.25); return [spot('bank', x, y + 0.5, z, yaw, 2.5, 1.25, 2.1), spot('bush', x + r(), y + 1.5, z + r(), rand(0, 6), rand(1.2, 1.45)), spot('bush', x + r(), y + 2.4, z + r(), rand(0, 6), rand(0.95, 1.25)), ...(Math.random() < 0.6 ? [spot('tuft', x + rand(-1.4, 1.4), y, z + rand(-1.4, 1.4), rand(0, 3), rand(0.8, 1.3))] : [])]; }],
  bank: ['omaha', (x, y, z, yaw) => [spot('dune', x, y - 0.1, z, yaw + rand(-0.4, 0.4), rand(1, 1.15), rand(0.95, 1.1), rand(1, 1.15))]],
  ruin: ['stalingrad', (x, y, z, yaw, snow) => { const s = snow ? '_s' : '', n = Math.random(); return [spot(n < 0.4 ? 'wall_w' + s : n < 0.75 || snow ? 'wall_a' + s : 'wall_b', x, y, z, yaw + (Math.random() < 0.5 ? Math.PI : 0), 1.02, rand(0.8, 1.22), 1)]; }],
  pines: ['bulge', (x, y, z) => [spot('fir', x + rand(-0.3, 0.3), y - 0.1, z + rand(-0.3, 0.3), rand(0, 6), rand(0.62, 0.9)), spot('brush', x + rand(-0.4, 0.4), y, z + rand(-0.4, 0.4), rand(0, 6), rand(0.7, 0.95))]],
};

// houses from the village file: tiled roofs, shuttered windows, doors, chimneys and corner stones, set on the plain walls that are already there
const windowSpot = (x, y, z, face, snow) => spot(pick(snow ? ['win_s', 'win_t'] : ['win_a', 'win_a', 'win_b', 'win_c']), x, y, z, { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[face]);
function roofSpots(list, x0, x1, z0, z1, h, o = {}) { // a pitched roof over the rectangle, its ridge along the longer side
  const w = x1 - x0, d = z1 - z0, long = o.along ? o.along === 'x' : w >= d, L = (long ? w : d) + 0.5, half = (long ? d : w) / 2, hd = half + 0.35, rise = o.rise || Math.min(4.2, hd * 0.9), n = Math.max(1, Math.round(L / 1.6)), s = L / n, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ry = long ? 0 : Math.PI / 2, t = o.snow ? '_s' : '';
  const put = (name, u, y, ...k) => list.push(spot(name, long ? cx + u : cx, y, long ? cz : cz + u, ry, ...k));
  for (let i = 0; i < n; i++) put('roof' + t, -L / 2 + (i + 0.5) * s, h, s, rise, hd);
  for (const e of [-1, 1]) put('gable', e * ((long ? w : d) / 2 - 0.15), h, 1, rise, half);
  if (o.stack !== false) put('chimney' + t, (Math.random() < 0.5 ? -1 : 1) * (L / 2 - 1.3), h + rise * 0.72);
  if (o.corners) for (const x of [x0, x1]) for (const z of [z0, z1]) list.push(spot('quoin', x, 0, z, 0, 1, h / 3.5, 1));
}
