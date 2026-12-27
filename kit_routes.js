/* =====================================================================
   ROUTES: walls, trenches and foxholes that turn open ground into a few
   hidden ways through. Each map lists its own (search for "routeKit(").
   Short ways are held by more Germans; the long ways round by fewer.
   ===================================================================== */
function polyDist(pts, x, z) { // how far from a line of points, and how far along it
  let best = 1e9, at = 0, along = 0, end = false;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1, t = ((x - ax) * dx + (z - az) * dz) / (len * len), k = Math.max(0, Math.min(1, t));
    const d = Math.hypot(x - ax - dx * k, z - az - dz * k);
    if (d < best) { best = d; at = along + k * len; end = (i === 0 && t < 0) || (i === pts.length - 2 && t > 1); }
    along += len;
  }
  return { d: best, at, end };
}
function routeKit(group, o = {}) {
  const cs = GRID.cs, low = o.low || 3, keep = o.keep || [], yAt = o.y || (() => 0), snow = o.snow, earth = o.earth || '#4a3e2e', grass = o.grass || '#2f3b22', stone = o.stone || '#6a635a';
  const earth2 = '#' + new THREE.Color(earth).multiplyScalar(0.84).getHexString(), trenches = [], holes = [], walls = [], parts = [], tallParts = [], cells = [], floor = new Set();
  const idx = (x, z) => { const i = Math.floor((x - GRID.x0) / cs), j = Math.floor((z - GRID.z0) / cs); return i < 0 || j < 0 || i >= GRID.nx || j >= GRID.nz ? -1 : j * GRID.nx + i; };
  const cx = k => GRID.x0 + (k % GRID.nx + 0.5) * cs, cz = k => GRID.z0 + (Math.floor(k / GRID.nx) + 0.5) * cs;
  const near = (x, z, r) => keep.some(([kx, kz, kr]) => Math.hypot(kx - x, kz - z) < (kr || r));
  const mark = (k, v) => { if (k < 0 || floor.has(k) || GRID.a[k]) return false; GRID.a[k] = v; cells.push([k, v]); return true; };
  const dome = (r, h) => new THREE.SphereGeometry(1, 6, 2, rand(0, 6), Math.PI * 2, 0, Math.PI / 2).scale(r, h, r); // half a rough ball: cheap to draw
  const mound = (x, z, h, r) => { const px = x + rand(-0.12, 0.12), pz = z + rand(-0.12, 0.12), y = yAt(x, z) - 0.05; parts.push([tf(dome(r, h), px, y, pz), pick([earth, earth, earth2])]); if (snow) parts.push([tf(new THREE.ConeGeometry(r * 0.8, h * 0.45, 5, 1, true), px, y + h * 0.86, pz), '#dfe3e8']); };
  const api = {
    trench(pts) { trenches.push(pts); return api; },                       // a zigzag trench: earth banked up on both sides, with ways out
    hole(x, z, face = -1) { holes.push([x, z, face]); return api; },       // a foxhole; face -1 = the bank is to the north (-z), 1 = to the south
    wall(kind, ...pts) { walls.push([kind, pts]); return api; },           // tall: you can't see past it. hedge, ruin, bank, pines
    done() {
      const T = cs === 1 ? [1.25, 2.4] : [1.7, 3.6], all = cb => { for (let k = 0; k < GRID.a.length; k++) cb(k); };
      for (const pts of trenches) {
        const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]), list = [];
        for (let x = Math.min(...xs) - 4; x <= Math.max(...xs) + 4; x += cs) for (let z = Math.min(...zs) - 4; z <= Math.max(...zs) + 4; z += cs) { const k = idx(x, z); if (k < 0) continue; const p = polyDist(pts, cx(k), cz(k)); if (p.d < T[1]) list.push([k, p]); }
        for (const [k, p] of list) if (p.d < T[0]) { floor.add(k); if (!GRID.a[k]) parts.push([tf(new THREE.BoxGeometry(cs * 1.02, 0.05, cs * 1.02), cx(k), yAt(cx(k), cz(k)) + 0.03, cz(k)), '#2a231a']); }
        pts.list = list;
      }
      for (const [x, z] of holes) floor.add(idx(x, z));
      for (const pts of trenches) for (const [k, p] of pts.list) {
        const x = cx(k), z = cz(k); if (p.d < T[0] || p.end || near(x, z, 1.8)) continue;
        const side = Math.floor(p.at / 13) % 2, s = (p.at % 13); if (s < 2.4 && p.at > 3 && ((x + z * 3) % 2 < 1 || cs === 1) && (side ? x : -x) > (side ? 1 : -1) * pts.reduce((a, q) => a + q[0], 0) / pts.length) continue; // a way out
        if (mark(k, low)) { mound(x, z, 1.12, cs === 1 ? 0.82 : 1.35); }
      }
      for (const [x, z, f] of holes) {
        parts.push([tf(new THREE.CircleGeometry(0.85, 10).rotateX(-Math.PI / 2), x, yAt(x, z) + 0.05, z), '#1a150f']);
        for (const [dx, dz] of [[-1, f], [0, f], [1, f], [-1, 0], [1, 0]]) { const k = idx(x + dx * cs, z + dz * cs); if (k >= 0 && !near(cx(k), cz(k), 1.2) && mark(k, low)) mound(cx(k), cz(k), 0.95, cs === 1 ? 0.78 : 1.25); }
      }
      for (const [kind, pts] of walls) for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, yaw = Math.atan2(ux, uz);
        for (let d = 0; d <= len; d += 0.45) for (const w of kind === 'ruin' ? [0] : [-0.45, 0.45]) { const x = ax + ux * d - uz * w, z = az + uz * d + ux * w; if (!near(x, z, 1.8)) mark(idx(x, z), 1); }
        const step = kind === 'ruin' ? 2 : 1.5;
        for (let d = step / 2; d < len; d += step) {
          const x = ax + ux * d, z = az + uz * d, y = yAt(x, z); if (near(x, z, 1.8)) continue;
          if (kind === 'ruin') { // a jagged bit of house wall, some with an empty window
            const h = rand(2.3, 4.4), c = pick([stone, stone, '#5b544c']);
            if (h > 3.5 && Math.random() < 0.5) tallParts.push([tf(new THREE.BoxGeometry(0.75, 1.9, 2.04), x, y + 0.95, z, 0, yaw, 0), c], [tf(new THREE.BoxGeometry(0.75, h - 1.9, 0.6), x - ux * 0.72, y + 1.9 + (h - 1.9) / 2, z - uz * 0.72, 0, yaw, 0), c], [tf(new THREE.BoxGeometry(0.75, h - 3, 2.04), x, y + 3 + (h - 3) / 2, z, 0, yaw, 0), c]);
            else tallParts.push([tf(new THREE.BoxGeometry(0.75, h, 2.04), x, y + h / 2, z, 0, yaw, 0), c]);
            if (Math.random() < 0.6) tallParts.push([tf(new THREE.DodecahedronGeometry(rand(0.4, 0.8), 0), x + rand(-0.6, 0.6), y + 0.15, z + rand(-0.6, 0.6), 0, rand(0, 3), 0, 1.3, 0.6, 1), c]);
            if (snow) tallParts.push([tf(new THREE.BoxGeometry(0.85, 0.12, 2.06), x, y + h + 0.05, z, 0, yaw, 0), '#e4e6ea']);
          } else if (kind === 'pines') { // young firs growing close together, with brush under them
            const h = rand(4, 7);
            tallParts.push([tf(new THREE.CylinderGeometry(0.1, 0.16, h, 5), x, y + h / 2, z), '#3e3228'], [tf(dome(1.25, 2), x, y, z), '#2a3524']);
            for (let k = 0; k < 3; k++) { const r = 1.5 - k * 0.38, yy = y + h * (0.38 + k * 0.22), ch = h * 0.34; tallParts.push([tf(new THREE.ConeGeometry(r, ch, 6), x, yy, z, 0, rand(0, 3), 0), '#24321f']); if (snow) tallParts.push([tf(new THREE.ConeGeometry(r * 0.78, ch * 0.45, 6), x, yy + ch * 0.18, z), '#e2e6ea']); }
          } else { // hedge or bank: earth below, bushes (or rough grass) on top
            const c = kind === 'bank' ? earth : grass, r = rand(1, 1.3);
            tallParts.push([tf(dome(1.4, 1.5), x, y, z), earth], [tf(new THREE.IcosahedronGeometry(1, 0), x + rand(-0.25, 0.25), y + 1.5, z + rand(-0.25, 0.25), rand(0, 3), rand(0, 3), 0, r * 1.12, kind === 'bank' ? 0.8 : 1.25, r * 1.12), c]);
            if (snow) tallParts.push([tf(new THREE.DodecahedronGeometry(1, 0), x, y + 2.3, z, 0, rand(0, 3), 0, r * 0.8, 0.35, r * 0.8), '#e2e6ea']);
          }
        }
      }
      const solid = list => { const m = new THREE.Mesh(mergeColored(list), tColorMat); group.add(m); return m; };
      if (parts.length) api.lowMesh = solid(parts); if (tallParts.length) api.tallMesh = solid(tallParts);
      return api;
    },
    flatten(on) { // shelled flat (or standing again): the tall walls become knee-high rubble you can shoot over
      if (api.tallMesh) api.tallMesh.scale.y = on ? 0.3 : 1;
      for (const [k, v] of cells) if (v === 1) o.grid.a[k] = on ? low : 1;
    },
  };
  return api;
}
