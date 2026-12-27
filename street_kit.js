/* =====================================================================
   STREET KIT: dressing for a shelled town street, reusable in every battle.
   Rubble at the foot of walls (with fallen roof tiles, shutters and glass),
   shell holes in the paving (real dips: add STREET.y(x, z) to groundY),
   sagging telegraph wires, fires in windows and smoke drifting down the street.
   Each kind of piece is merged into one mesh, so it stays cheap to draw.
   Steps: S = streetKit(o); S.addHoles(...) once the walls are on the grid; S.sheet(...) for the ground
   (it cuts round holes where the shell holes are); S.bowls(G); S.skirt(...); S.wire(...); S.fire(...); S.build(G); S.update(dt) every frame.
   o: { paving: '#6a655a' (rim colour), earth: '#3a3128' (bottom of a hole), stone: [...] (rubble colours), tile, wood, wind: [x, z] (smoke drift), smoke (amount), hazeColor (low smoke), bowlMat (own material for the holes), snowCap: '#e4e6ea' (snow on the rubble) }
   ===================================================================== */
function streetKit(o = {}) {
  const S = { holes: [], fires: [], vents: [], parts: [], glass: [], wires: [], group: null, t: 0 };
  const stone = o.stone || ['#8a8273', '#7d7666', '#6f6a5e', '#958b78', '#5e5a52'], wind = o.wind || [0.6, -1.2];
  // the dip of a shell hole (metres, negative) at x, z
  S.y = (x, z) => { for (const h of S.holes) { const q = Math.hypot(x - h.x, z - h.z); if (q < h.r) { const t = q / h.r; return -h.d * (1 - t * t); } } return 0; };
  S.inHole = (x, z, k = 0.8) => S.holes.some(h => Math.hypot(x - h.x, z - h.z) < h.r * k);
  S.addHoles = (n, [ax, bx, az, bz], ok = () => true, rMin = 1.3, rMax = 1.9) => { // shell holes (radius rMin..rMax) where ok(x, z, r) allows, never touching each other
    for (let k = 0; k < n * 40 && S.holes.length < n; k++) {
      const r = rand(rMin, rMax), x = rand(ax, bx), z = rand(az, bz);
      if (ok(x, z, r) && !S.holes.some(h => Math.hypot(h.x - x, h.z - z) < h.r + r + 3)) S.holes.push({ x, z, r, d: Math.min(0.55, r * 0.32) });
    }
  };
  S.gridFree = (x, z, r) => { for (let a = -r; a <= r; a += 0.5) for (let b = -r; b <= r; b += 0.5) if (a * a + b * b <= r * r && gridAt(x + a, z + b)) return false; return true; };
  // a flat sheet of ground from x0..x1, z0..z1 at height y, with a round hole cut for every shell hole wholly inside it
  // grid (optional) { x0, x1, z0, z1, cell }: inside that box the ground is an even grid of squares instead,
  // so lights (fires at night) fall on it smoothly; squares touching a shell hole are left out and the hole's edge ring covers the gap
  S.sheet = (x0, x1, z0, z1, y, mat, grid) => {
    const V2 = (a, b) => new THREE.Vector2(a, b), sh = new THREE.Shape([V2(x0, -z1), V2(x1, -z1), V2(x1, -z0), V2(x0, -z0)]); // (shape y = -z once laid flat)
    const inBox = (h, b) => h.x - h.r > b.x0 && h.x + h.r < b.x1 && h.z - h.r > b.z0 && h.z + h.r < b.z1;
    if (grid) sh.holes.push(new THREE.Path([V2(grid.x0, -grid.z1), V2(grid.x0, -grid.z0), V2(grid.x1, -grid.z0), V2(grid.x1, -grid.z1)]));
    for (const h of S.holes) if (inBox(h, { x0, x1, z0, z1 }) && !(grid && inBox(h, grid))) { const p = new THREE.Path(); p.absarc(h.x, -h.z, h.r, 0, Math.PI * 2, true); sh.holes.push(p); }
    const g = new THREE.ShapeGeometry(sh, 4).rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const main = new THREE.Mesh(g, mat);
    if (!grid) return main; // (one mesh: the game's painter only paints ground that sits straight in the map's group)
    const out = [main];
    {
      const c = grid.cell, P = [], inside = S.holes.filter(h => inBox(h, grid));
      inside.forEach(h => { h.ring = c * 1.45; });
      for (let x = grid.x0; x < grid.x1 - 1e-6; x += c) for (let z = grid.z0; z < grid.z1 - 1e-6; z += c) {
        if (inside.some(h => Math.hypot(clamp(h.x, x, x + c) - h.x, clamp(h.z, z, z + c) - h.z) < h.r)) continue; // (this square touches a hole)
        P.push(x, y, z, x, y, z + c, x + c, y, z, x + c, y, z, x, y, z + c, x + c, y, z + c);
      }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gg.computeVertexNormals(); out.push(new THREE.Mesh(gg, mat));
    }
    return out; // (with a grid: a list of two meshes, add them with G.add(...list))
  };
  // the bowls of the shell holes (earth at the bottom, paving at the edge) and broken cobbles thrown round them
  S.bowls = G => {
    const P = [], C = [], I = [], cE = new THREE.Color(o.earth || '#3a3128'), cP = new THREE.Color(o.paving || '#6a655a'), c = new THREE.Color(), R = 5, N = 18;
    for (const h of S.holes) {
      const base = P.length / 3;
      for (let j = 0; j <= R; j++) for (let i = 0; i < N; i++) {
        const a = i / N * Math.PI * 2, q = h.r * (j / R) * (j === R ? 1.004 : 1) * (1 + (j > 0 && j < R ? 0.06 * Math.sin(a * 3 + h.x) : 0)), t = j / R;
        P.push(h.x + Math.cos(a) * q, j === R ? 0.012 : -h.d * (1 - t * t) + 0.005, h.z + Math.sin(a) * q);
        c.copy(cE).lerp(cP, Math.pow(t, 3.5) * 0.7); const n = 0.92 + 0.16 * gkHash(i, j + h.x); C.push(c.r * n, c.g * n, c.b * n);
      }
      for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const a = base + j * N + i, b = base + j * N + (i + 1) % N, d = a + N, e = b + N; I.push(a, b, d, b, e, d); }
      if (h.ring) { // a flat edge out over the gap left in a grid of ground squares
        for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; P.push(h.x + Math.cos(a) * (h.r + h.ring), 0.012, h.z + Math.sin(a) * (h.r + h.ring)); C.push(cP.r, cP.g, cP.b); }
        for (let i = 0; i < N; i++) { const a = base + R * N + i, b = base + R * N + (i + 1) % N, d = a + N, e = b + N; I.push(a, b, d, b, e, d); }
      }
      for (let k = 0; k < 22; k++) { const a = rand(0, 6.28), q = h.r * rand(0.92, 1.6), s = rand(0.16, 0.4); S.parts.push([tf(new THREE.BoxGeometry(s, s * 0.6, s * rand(0.7, 1.3)), h.x + Math.cos(a) * q, s * 0.22, h.z + Math.sin(a) * q, rand(-0.5, 0.5), rand(0, 3), rand(-0.5, 0.5)), pick(['#4a4540', '#3a3128', '#57524a', o.paving || '#6a655a'])]); } // broken cobbles and earth thrown out
    }
    if (!P.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, o.bowlMat || tColorMat); m.userData.painted = true; G.add(m);
    // a scorched ring on the paving round each hole, so you can see them from down the street
    const sc = new THREE.Mesh(mergeGeos(S.holes.map(h => tf(new THREE.PlaneGeometry(h.r * 3.6, h.r * 3.6).rotateX(-Math.PI / 2), h.x, 0.016, h.z, 0, rand(0, 3), 0))), new THREE.MeshBasicMaterial({ map: SOFT, color: '#000000', transparent: true, opacity: 0.6, depthWrite: false }));
    sc.userData.painted = true; sc.renderOrder = 1; G.add(sc);
  };
  // rubble along the foot of a wall: the face runs along z at x (side +1: the street is on the +x side), or along x at z (axis 'x')
  S.skirt = (at, a0, a1, side, axis = 'z', gaps = []) => {
    const put = (u, out) => axis === 'z' ? [at + side * out, u] : [u, at + side * out];
    for (let u = a0 + 0.3; u < a1 - 0.3; u += rand(0.35, 0.7)) {
      if (gaps.some(([g0, g1]) => u > g0 - 0.6 && u < g1 + 0.6)) continue;
      const heap = 0.5 + 0.5 * Math.sin(u * 0.7 + at) * Math.sin(u * 0.23 + 1); // (piles here and there, thin in between)
      for (let k = 0; k < 1 + Math.round(heap * 4); k++) {
        const out = Math.pow(Math.random(), 1.6) * (0.6 + heap * 1.0), s = rand(0.18, 0.5) * (1.1 - out * 0.35), [x, z] = put(u + rand(-0.2, 0.2), out + 0.15);
        S.parts.push([tf(new THREE.BoxGeometry(s, s * rand(0.5, 0.9), s * rand(0.6, 1.3)), x, s * 0.3, z, rand(-0.5, 0.5), rand(0, 3), rand(-0.5, 0.5)), pick(stone)]);
        if (o.snowCap && Math.random() < 0.6) S.parts.push([tf(new THREE.BoxGeometry(s * 0.95, 0.05, s * 0.9), x, s * 0.62, z, 0, rand(0, 3), 0), o.snowCap]); // a little snow on top
      }
      if (Math.random() < 0.35) { const [x, z] = put(u, rand(0.2, 1.6)); S.parts.push([tf(new THREE.BoxGeometry(0.34, 0.03, 0.22), x, 0.03, z, rand(-0.3, 0.3), rand(0, 3), rand(-0.3, 0.3)), o.tile || '#6b4a3c']); } // a fallen roof tile
      if (Math.random() < 0.05) { const [x, z] = put(u, rand(0.4, 1.4)); S.parts.push([tf(new THREE.BoxGeometry(0.5, 0.04, 1.1), x, 0.12, z, rand(-0.25, 0.25), rand(0, 3), rand(-0.1, 0.1)), o.wood || '#4f5646']); } // a blown-off shutter
      if (Math.random() < 0.3) { const [x, z] = put(u, rand(0.2, 1.8)); S.glass.push(tf(new THREE.PlaneGeometry(rand(0.08, 0.2), rand(0.08, 0.2)).rotateX(-Math.PI / 2), x, 0.02, z, 0, rand(0, 3), 0)); } // broken glass
    }
  };
  S.cart = (x, z, yaw) => { // a burnt-out cart
    for (const [g, c] of [[new THREE.BoxGeometry(1.4, 0.5, 2.6), '#1c1916'], [new THREE.BoxGeometry(1.5, 0.08, 2.8), '#24201b']]) S.parts.push([tf(g.translate(0, 0.75, 0).rotateY(yaw), x, 0, z, 0.06, 0, 0.04), c]);
    for (const s of [-1, 1]) S.parts.push([tf(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 10).rotateZ(Math.PI / 2).translate(s * 0.78, 0.55, 0.4).rotateY(yaw), x, 0, z), '#161412']);
    S.parts.push([tf(new THREE.BoxGeometry(0.1, 0.1, 2.2).translate(0.35, 0.3, -2.1).rotateY(yaw), x, 0, z, 0, 0, 0), '#1c1916']);
  };
  S.wire = (a, b, sag = 1.2) => { for (let k = 0; k < 12; k++) { const t0 = k / 12, t1 = (k + 1) / 12, y = t => a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t); S.wires.push(a.x + (b.x - a.x) * t0, Math.max(0.03, y(t0)), a.z + (b.z - a.z) * t0, a.x + (b.x - a.x) * t1, Math.max(0.03, y(t1)), a.z + (b.z - a.z) * t1); } };
  S.fire = (x, y, z, out = [0, 0]) => S.fires.push({ p: V(x, y, z), out, sp: null, ph: rand(0, 6) }); // a fire burning in a window: out is the way the window faces
  S.vent = (x, z) => S.vents.push(V(x, 0.6, z)); // low smoke drifting along the street from here
  S.build = G => {
    S.group = G;
    if (S.parts.length) { const m = new THREE.Mesh(mergeColored(S.parts), tColorMat); m.userData.painted = true; G.add(m); }
    if (S.glass.length) { const m = new THREE.Mesh(mergeGeos(S.glass), new THREE.MeshLambertMaterial({ color: '#b9c6cc', emissive: '#2a3034' })); m.userData.painted = true; G.add(m); }
    if (S.wires.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S.wires, 3)); G.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#1e1d1b' }))); }
    for (const f of S.fires) { f.sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: '#ff8a3a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 })); f.sp.scale.set(2.6, 2.2, 1); f.sp.position.copy(f.p); G.add(f.sp); }
  };
  S.update = dt => { // fires flicker and smoke; low smoke drifts down the street
    S.t += dt;
    for (const f of S.fires) {
      if (f.sp) { const k = 0.65 + 0.25 * Math.sin(S.t * 9 + f.ph) + 0.1 * Math.sin(S.t * 23 + f.ph * 2); f.sp.material.opacity = k; f.sp.scale.set(2.2 + k, 1.8 + k, 1); }
      if (Math.random() < dt * 0.8) puff(smokePool, T1.set(f.p.x + f.out[0] * 0.8, f.p.y + 0.8, f.p.z + f.out[1] * 0.8), { life: 8, s0: 1.4, s1: 8, color: '#3e3b38', op: 0.6, vx: wind[0] + f.out[0] * 0.6, vy: rand(1.4, 2.4), vz: wind[1] + f.out[1] * 0.6 });
    }
    for (const v of S.vents) if (Math.random() < dt * (o.smoke ?? 0.5)) puff(smokePool, T1.set(v.x + rand(-1, 1), v.y, v.z + rand(-1, 1)), { life: 12, s0: 2.5, s1: 11, color: o.hazeColor || '#8a8680', op: 0.22, vx: wind[0], vy: rand(0.1, 0.35), vz: wind[1] });
  };
  return S;
}
