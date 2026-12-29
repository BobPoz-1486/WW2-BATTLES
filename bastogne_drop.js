/* ---------- Part 2 in the sun: stone walls, hay ricks, and shadows of planes and parachutes sweeping over the snow ---------- */
ML_PLACES.drop = { set: ML.drop, wide: 316, high: 200, mid: [0, 0, -70], box: [-150, -225, 300], pale: 0.3, haze: [[0.40, 0.55, 0.78], [1.02, 0.88, 0.68]], zenith: [0.09, 0.19, 0.42], glow: [1, 0.82, 0.56], disc: [14, 12.5, 10], cloudC: [1.0, 1.0, 1.02],
  kit: () => GK_DROP, roots: () => [dropGroup], skip: () => [...planes.map(p => p.m), ...p47s.map(p => p.m), ...halftracks.map(h => h.g), ...bundles.map(b => b.g), jeepG] }; // (skip: things that move, so their shadows are drawn separately)
const brDropOn = () => ML.on && ML.drop.on;
function brWalls() { // two metres of dry-stone wall in three versions, a plain one for far off, and a rick of hay
  if (!brDropOn() || !ML.drop.stoneWalls || LIB.brwall_a) return brDropOn() && !!LIB.brwall_a;
  const lamb = (geo, piece) => { geo.userData.shared = true; const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); mat.userData.piece = piece; return { geo, mat }; }, greys = ['#7d776b', '#8b8475', '#6a665e', '#948b78', '#736c60', '#5f5c56'];
  const cap = (seed, nx, nz) => { // snow lying along the top
    const g = new THREE.PlaneGeometry(2.04, 0.94, nx, nz).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = Math.abs(z) / 0.47, end = gkSmooth((1.02 - Math.abs(x)) * 5); p.setXYZ(i, x, 0.93 + 0.15 * Math.sqrt(Math.max(0, 1 - e * e)) + 0.07 * (gkNoise(x * 2.2 + seed * 9 + 9, z * 3 + 5) - 0.5) * end - 0.05 * e * gkHash(Math.round(x * 9) + seed, z > 0 ? 1 : 2) * end, z * (0.88 + 0.16 * gkNoise(x * 2.5 + 30, seed + (z > 0 ? 3 : 8)) * end)); } g.computeVertexNormals(); return g; };
  for (let v = 0; v < 3; v++) {
    const g = [[tf(new THREE.BoxGeometry(2.02, 0.86, 0.5), 0, 0.42, 0), '#4a453c']]; let y = 0;
    for (let row = 0; row < 4; row++) { const h = 0.27 - row * 0.025; let x = -1.0; for (let k = 0; x < 0.995; k++) {
      let w = 0.2 + 0.36 * gkHash(k + row * 7, v + 3); if (1 - x - w < 0.17) w = 1 - x; const s = new THREE.BoxGeometry(w * 0.99, h * 0.99, 0.66 - row * 0.03, 2, 2, 2), p = s.attributes.position, q = gkHash(k + 11, row + v * 5);
      for (let i = 0; i < p.count; i++) { const a = p.getX(i) / (w / 2), b = p.getY(i) / (h / 2), c = p.getZ(i) / 0.33, corner = (Math.abs(a) > 0.8) + (Math.abs(b) > 0.8) + (Math.abs(c) > 0.8), j = gkHash(Math.round(a * 3) + k * 3 + v, Math.round(b * 3) + row * 5 + Math.round(c) * 7), f = corner > 2 ? 0.88 + 0.12 * j : corner > 1 ? 0.95 + 0.05 * j : 1 + 0.05 * j; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f + (q - 0.5) * 0.06); }
      const flatS = s.toNonIndexed(); flatS.computeVertexNormals(); g.push([tf(flatS, x + w / 2, y + h / 2, 0, 0, 0, (q - 0.5) * 0.05), greys[Math.floor(q * 5.99)]]); x += w; } y += h * 0.97; }
    g.push([cap(v, 10, 6), '#e6ebf2']); LIB['brwall_' + 'abc'[v]] = [lamb(mergeColored(g), 'brwall')]; FAR_FROM['brwall_' + 'abc'[v]] = 26; FAR_SHAPE['brwall_' + 'abc'[v]] = 'brwall_far';
  }
  LIB.brwall_far = [lamb(mergeColored([[tf(new THREE.BoxGeometry(2.0, 0.95, 0.64), 0, 0.46, 0), '#716b60'], [cap(1, 3, 2), '#e6ebf2']]), 'brwall')];
  { const pts = [[2.0, -0.1], [2.15, 0.7], [2.2, 1.5], [1.95, 2.2], [1.45, 2.9], [0.8, 3.5], [0.02, 3.8]].map(a => new THREE.Vector2(...a)), s = new THREE.LatheGeometry(pts, 22), p = s.attributes.position, C = [], g = s; // the rick
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), n = gkNoise(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + y * 2), f = 0.93 + 0.14 * n, t = gkSmooth((y - 3.0 + (n - 0.5) * 0.9) * 2.4), k = 0.75 + 0.45 * gkHash(Math.round(a * 11), Math.round(y * 3)); p.setXYZ(i, x * f, y * (0.97 + 0.05 * n), z * f); C.push(0.50 * k * (1 - t) + 0.90 * t, 0.40 * k * (1 - t) + 0.92 * t, 0.24 * k * (1 - t) + 0.96 * t); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); const N = g.attributes.normal, m = pts.length; for (let j = 0; j < m; j++) for (const q of ['X', 'Y', 'Z']) { const e = 22 * m + j, w = N['get' + q](j) + N['get' + q](e); N['set' + q](j, w); N['set' + q](e, w); } if (N.getX(1) * p.getX(1) + N.getZ(1) * p.getZ(1) < 0) for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
    LIB.brrick = [lamb(g, 'brrick')]; LIB.brrick[0].mat.side = THREE.DoubleSide; FAR_FROM.brrick = 400; }
  for (const [name, across, up] of [['brheap', 22, 9], ['brheap_far', 9, 4]]) { // earth thrown up beside the trenches: rough, lumpy, with the snow lying in patches
    const g = new THREE.SphereGeometry(1, across, up, 0, Math.PI * 2, 0, Math.PI * 0.55), p = g.attributes.position, C = [], S = across + 1;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), u = Math.cos(a), w = Math.sin(a), n1 = gkNoise(u * 1.7 + y * 1.6 + 9, w * 1.7 + y + 9), n2 = gkNoise(u * 4.5 * (1.2 - y) + 40, w * 4.5 * (1.2 - y) + y * 5 + 40), k = 0.74 + 0.42 * n1 + 0.16 * n2, t = gkSmooth((y * 0.75 + (n2 - 0.5) * 1.1 + (n1 - 0.5) * 0.8 - 0.22) * 2.6) * 0.95; p.setXYZ(i, x * k, Math.pow(Math.max(0, y), 0.85) * (0.5 + 0.3 * n1 + 0.22 * n2) - (y < 0 ? 0.1 : 0), z * k); C.push(0.24 + 0.63 * t, 0.18 + 0.71 * t, 0.125 + 0.81 * t); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j <= up; j++) for (const q of ['X', 'Y', 'Z']) { const e = j * S, f = e + S - 1, v = N['get' + q](e) + N['get' + q](f); N['set' + q](e, v); N['set' + q](f, v); } LIB[name] = [lamb(g, 'brbank')]; }
  FAR_FROM.brheap = 34; FAR_SHAPE.brheap = 'brheap_far';
  return true;
}

// the shadows of things that move: each is a dark blue shape laid on the ground where the sun throws it
let brShade = null;
function brMakeShade() {
  const draw = f => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.translate(64, 64); c.filter = 'blur(2px)'; f(c); return new THREE.CanvasTexture(cv); }, mat = map => new THREE.MeshBasicMaterial({ map, color: '#0c1f48', transparent: true, depthWrite: false, fog: false, opacity: ML.drop.moving, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -40 });
  const e = (c, x, y, w, h) => { c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill(); };
  // 128 dots = 32 m, nose up: a C-47 seen from above
  const plane = draw(c => { e(c, 0, -3, 5.2, 38); c.beginPath(); c.moveTo(-58, -4); c.lineTo(-20, -14); c.lineTo(20, -14); c.lineTo(58, -4); c.lineTo(57, 0); c.lineTo(20, 2); c.lineTo(-20, 2); c.lineTo(-57, 0); c.fill(); e(c, -20, -14, 3.2, 9); e(c, 20, -14, 3.2, 9); e(c, 0, 33, 20, 4.5); });
  const N = 18, max = planes.length + p47s.length, g = new THREE.BufferGeometry(), U = [], I = []; for (let k = 0; k < max; k++) for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { U.push(i / N, 1 - j / N); if (i < N && j < N) { const a = k * (N + 1) * (N + 1) + j * (N + 1) + i; I.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(U.length / 2 * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const flat = (map, n) => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat(map), n); m.count = 0; return m; };
  brShade = { N, max, planes: new THREE.Mesh(g, mat(plane)), chute: flat(draw(c => { c.filter = 'blur(6px)'; e(c, 0, 0, 50, 50); }), 48), box: flat(draw(c => { c.filter = 'blur(6px)'; c.fillRect(-50, -52, 100, 104); }), 64) };
  for (const k of ['planes', 'chute', 'box']) { const m = brShade[k]; m.frustumCulled = false; m.renderOrder = 1; m.userData.painted = true; dropGroup.add(m); }
}
function brDropShade() { // every frame in Part 2
  if (!ML.drop.moving) return; if (!brShade) brMakeShade(); const S = brShade, sx = ML_SUN.x / ML_SUN.y, sz = ML_SUN.z / ML_SUN.y, p = S.planes.geometry.attributes.position; let n = 0;
  const fly = (m, size) => { const y = m.position.y, x0 = m.position.x - sx * y, z0 = m.position.z - sz * y; if (!m.visible || Math.abs(x0) > 170 || z0 < -300 || z0 > 170) return; for (let j = 0; j <= S.N; j++) for (let i = 0; i <= S.N; i++) { const x = x0 + (i / S.N - 0.5) * size, z = z0 + (j / S.N - 0.5) * size; p.setXYZ(n++, x, groundY(x, z) + 0.14, z); } };
  for (const q of planes) fly(q.m, 32); for (const q of p47s) fly(q.m, 14); S.planes.geometry.setDrawRange(0, n / ((S.N + 1) * (S.N + 1)) * S.N * S.N * 6); p.needsUpdate = true; S.planes.visible = n > 0;
  const yaw = Math.atan2(ML_SUN.x, ML_SUN.z), cot = Math.hypot(sx, sz); let nc = 0, nb = 0;
  const lay = (m, i, x, z, w, l) => { shQ.setFromAxisAngle(shUp, yaw).premultiply(shT.setFromUnitVectors(shUp, groundN(x, z, shN))); shP.set(x, groundY(x, z) + 0.08, z); shS.set(w, 1, l); shM.compose(shP, shQ, shS); m.setMatrixAt(i, shM); };
  for (const b of bundles) if (b.g.visible) { const o = b.g.position, up = o.y - groundY(o.x, o.z); if (b.state === 'fall') { if (nc < 48) { const h = up + 5; lay(S.chute, nc++, o.x - sx * h, o.z - sz * h, 5.4, 5.4 + 1.6 * cot); } } else { if (nb < 64) lay(S.box, nb++, o.x - sx * 0.55, o.z - sz * 0.55, 0.95, 0.9 + 1.1 * cot); if (nc < 48) lay(S.chute, nc++, o.x + 2.2 - sx * 0.2, o.z - sz * 0.2, 5, 5.2); } }
  for (const h of halftracks) if (h.g.visible && nb < 64) lay(S.box, nb++, h.pos.x - sx * 0.95, h.pos.z - sz * 0.95, 3.8, 5 + 1.9 * cot);
  if (jeepG.visible && nb < 63) for (const [dz, l] of [[0, 3], [3.2, 2]]) lay(S.box, nb++, JEEP.x + jeepG.position.x - sx * 0.5, JEEP.z + jeepG.position.z + dz - sz * 0.5, 2.1, l + cot);
  S.chute.count = nc; S.box.count = nb; S.chute.instanceMatrix.needsUpdate = S.box.instanceMatrix.needsUpdate = true;
}

