/* =====================================================================
   THE D-DAY VILLAGE: real French houses on the walls that were already there (tiled roofs, shutters, doors, chimneys,
   cobbled streets, a church with a clock). Made from village.glb; until that has loaded, or if it can't, the plain houses stay.
   Nothing here changes where you can walk, except the well. Settings are in CONFIG.village.
   ===================================================================== */
const VH = CONFIG.village, VH_WELL = { x: VILLAGE.x + 27, z: VILLAGE.z - 22.5 };
function dressVillage(walls, roofs) { // walls and roofs: one plain shape per house, the church and its steeple last
  const spire = roofs.pop(); // (kept near and far)
  vwPlan(walls, roofs); vdPlan(); for (let i = houses.length - 1; i >= 0; i--) if (houses[i].ruin) roofs.splice(i, 1);
  const G = new THREE.Group(), tiles = [], panes = [], extra = [[spire, '#3f3b42']], glow = [], cols = ['#8f8672', '#857b69', '#988d76', '#7b7362', '#918a7c', '#a0947c', '#867768', '#9a8f80'];
  const plain = new THREE.Mesh(mergeGeos(roofs), new THREE.MeshLambertMaterial({ color: '#2e2c30', flatShading: true })), near = new THREE.Mesh(TINY, lambert('#ffffff')); near.userData.painted = true; near.frustumCulled = false; near.visible = false;
  const inside = (x, z, me) => houses.some(h => h !== me && Math.abs(x - h.x) < h.hw + 0.2 && Math.abs(z - h.z) < h.hd + 0.2);
  const lit = (x, y, z, nx, nz, w, h) => glow.push(tf(new THREE.PlaneGeometry(w, h).rotateY(Math.atan2(nx, nz)), x + nx * 0.075, y, z + nz * 0.075));
  for (const H of houses) {
    if (H.ruin) { vdRoof(H, tiles); continue; }
    const wallH = H.h - 2, x0 = H.x - H.hw, x1 = H.x + H.hw, z0 = H.z - H.hd, z1 = H.z + H.hd, toX = Math.abs(H.x - VILLAGE.x) < Math.abs(H.z - VILLAGE.z) ? -Math.sign(H.x - VILLAGE.x) : 0; // which way the street is
    const front = toX ? (toX > 0 ? 'e' : 'w') : H.z > VILLAGE.z ? 'n' : 's', floors = wallH > 8 ? [1.75, 4.4, 6.9] : [1.75, 4.5];
    roofSpots(tiles, x0, x1, z0, z1, wallH, { corners: true });
    for (const [f, nx, nz, half, out] of [['e', 1, 0, H.hd, H.hw], ['w', -1, 0, H.hd, H.hw], ['s', 0, 1, H.hw, H.hd], ['n', 0, -1, H.hw, H.hd]]) {
      const main = f === front, n = Math.max(1, Math.floor((half * 2 - 1.2) / 2.75)), step = (half * 2 - 1) / n, door = main ? Math.floor(rand(0, n)) : -1;
      for (const y of floors) if (H.walk === undefined || y > 3) for (let i = 0; i < n; i++) {
        const u = -half + 0.5 + (i + 0.5) * step, x = H.x + nx * (out + 0.03) + (nx ? 0 : u), z = H.z + nz * (out + 0.03) + (nz ? 0 : u);
        if (inside(x + nx * 0.4, z + nz * 0.4, H)) continue;                                       // (a neighbour is built against this wall)
        if (i === door && y < 2) { panes.push(spot('door_a', x, 0, z, Math.atan2(nx, nz))); continue; }
        if (!main && Math.random() < 0.45) continue;                                               // fewer windows at the sides and back
        panes.push(spot(Math.random() < 0.75 ? 'win_a' : 'win_c', x, y, z, Math.atan2(nx, nz))); if (Math.random() < VH.litWindows) lit(x, y, z, nx, nz, 0.95, 1.25);
      }
    }
  }
  // the church: arched windows down both sides, buttresses, big doors and a clock on each side of the steeple
  const C = CHURCH, S = STEEPLE, stone = '#847d6d', dark = '#17181b', wood = '#3a2a1c', arch = (x, y, z, w, h, nx, nz) => { const turn = Math.atan2(nx, nz), sh = (a, b) => { const s = new THREE.Shape(); s.moveTo(-a, 0); s.lineTo(-a, b); s.quadraticCurveTo(-a, b + a * 1.1, 0, b + a * 1.7); s.quadraticCurveTo(a, b + a * 1.1, a, b); s.lineTo(a, 0); return new THREE.ShapeGeometry(s, 5); };
    extra.push([tf(sh(w / 2 + 0.22, h + 0.05), x + nx * 0.04, y - 0.18, z + nz * 0.04, 0, turn, 0), '#a39b88'], [tf(sh(w / 2, h), x + nx * 0.07, y, z + nz * 0.07, 0, turn, 0), dark]); };
  for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) { const x = C.x - C.w / 2 + 2.6 + i * 4.55, z = C.z + sd * C.d / 2; arch(x, 3.2, z, 1.5, 4.2, 0, sd);
    extra.push([tf(new THREE.BoxGeometry(0.7, 9, 1), x + 2.27, 4.5, z + sd * 0.4), stone], [tf(new THREE.BoxGeometry(0.7, 0.9, 1.3), x + 2.27, 9.1, z + sd * 0.2, sd * 0.7, 0, 0), stone]); }
  arch(S.x - S.w / 2, 0, S.z, 2.6, 3.2, -1, 0); extra.push([tf(new THREE.BoxGeometry(0.1, 4.2, 0.08), S.x - S.w / 2 - 0.1, 2.1, S.z), wood], [tf(new THREE.BoxGeometry(0.12, 3.2, 2.3), S.x - S.w / 2 - 0.05, 1.6, S.z), wood], [tf(new THREE.BoxGeometry(1.4, 0.2, 4), S.x - S.w / 2 - 0.7, 0.1, S.z), '#8b8474']);
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const px = S.x + nx * S.w / 2, pz = S.z + nz * S.w / 2, turn = Math.atan2(nx, nz);
    for (const e of [-1, 1]) arch(px + (nx ? 0 : e * 1.5), 18.4, pz + (nz ? 0 : e * 1.5), 1.3, 2.6, nx, nz);                                                                                                            // where the bells hang
    const face = (g, d, c) => extra.push([tf(g, px + nx * d, 15.6, pz + nz * d, 0, turn, 0), c]); face(new THREE.CircleGeometry(1.35, 24), 0.05, '#4a463d'); face(new THREE.CircleGeometry(1.18, 24), 0.08, '#c9c2ae');
    for (let k = 0; k < 12; k++) face(new THREE.PlaneGeometry(0.07, k % 3 ? 0.16 : 0.28).translate(0, 0.98, 0).rotateZ(k * Math.PI / 6), 0.1, '#25231f'); face(new THREE.PlaneGeometry(0.11, 0.72).translate(0, 0.3, 0).rotateZ(-0.79), 0.12, '#25231f'); face(new THREE.PlaneGeometry(0.08, 1).translate(0, 0.42, 0).rotateZ(-2.2), 0.13, '#25231f'); } // (about half past one)
  for (const y of [13.4, 17.6, 23.8]) extra.push([tf(new THREE.BoxGeometry(S.w + 0.5, 0.35, S.w + 0.5), S.x, y, S.z), '#968f7e']);
  roofSpots(tiles, C.x - C.w / 2, C.x + C.w / 2, C.z - C.d / 2, C.z + C.d / 2, C.h, { rise: 6, stack: false });
  // the well by the churchyard
  const W = VH_WELL; extra.push([tf(new THREE.CylinderGeometry(1.1, 1.2, 0.95, 14, 1, true), W.x, 0.47, W.z), '#8d8675'], [tf(new THREE.RingGeometry(0.82, 1.2, 14).rotateX(-Math.PI / 2), W.x, 0.95, W.z), '#a29a87'], [tf(new THREE.CircleGeometry(0.84, 14).rotateX(-Math.PI / 2), W.x, 0.7, W.z), '#0b0d10'], [tf(new THREE.CylinderGeometry(0.09, 0.09, 1.7, 8).rotateZ(Math.PI / 2), W.x, 2, W.z), wood]);
  for (const e of [-1, 1]) extra.push([tf(new THREE.BoxGeometry(0.15, 2.4, 0.15), W.x + e * 0.95, 1.2, W.z), wood], [tf(new THREE.BoxGeometry(2.4, 0.07, 1.1), W.x, 2.62, W.z + e * 0.42, e * 0.7, 0, 0), '#4a3a33']);
  if (VD.ruins.length) vdScars(extra);
  // the walls, each house its own shade; the plaster picture is painted on by the usual polish
  const wallMesh = new THREE.Mesh(mergeColored(walls.flatMap((g, i) => { const c = i < houses.length ? cols[(i * 5 + Math.floor(rand(0, 3))) % cols.length] : stone; return i < houses.length && houses[i].walk !== undefined ? vwWalls(houses[i], c, extra) : i < houses.length && houses[i].ruin ? vdWalls(houses[i], c) : [[g, c]]; })), new THREE.MeshLambertMaterial({ vertexColors: true }));
  const more = new THREE.Mesh(mergeColored(extra), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); more.userData.painted = true; G.add(wallMesh, more, plain, near);
  if (glow.length) { const g = new THREE.Mesh(mergeGeos(glow), new THREE.MeshBasicMaterial({ color: '#ffb35c', transparent: true, opacity: 0.55, depthWrite: false })); near.add(g); }
  if (VH.cobbles) vhStreets(G);
  VD.G = G; for (const H of VD.ruins) if (H.ruin.burning) vdFire(H); vwLamps(G);
  scene.add(G);
  const frames = new THREE.Mesh(TINY, near.material); frames.userData.painted = true; frames.frustumCulled = false; near.add(frames);
  dress(near, 'village', tiles, { cell: 70, tint: '#cfc8be', vary: 0.14 }); dress(frames, 'village', panes, { cell: 36, tint: '#cfc8be', vary: 0.14 });
  dressJobs.push({ set: 'village', done: false, prop: true, run() { for (const L of dressLods) if (L.near[0].parent === frames) L.d = VH.windowsFrom; dressLods.push({ c: new THREE.Vector3(VILLAGE.x, 0, VILLAGE.z), near: [near], far: [plain], d: VH.drawFrom, on: null }); dressTick = 0; } }); dressNow(dressJobs[dressJobs.length - 1]); // from far away the plain roofs do
}
function vhStreets(G) { // cobbles down both streets and across the square, with a pavement along the houses
  const V0 = VILLAGE, flat = (x0, x1, z0, z1, y) => tf(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), V0.x + (x0 + x1) / 2, y, V0.z + (z0 + z1) / 2), A = ARM + 1, setts = [flat(-6.4, 6.4, -A, A, 0.02), flat(-A, -6.4, -6.4, 6.4, 0.02), flat(6.4, A, -6.4, 6.4, 0.02)], side = [], kerb = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) { // the four corners between the streets
    const s = (p, q) => (p < q ? [p, q] : [q, p]); side.push(flat(...s(a * 6.4, a * 13), ...s(b * 6.4, b * A), 0.03), flat(...s(a * 13, a * A), ...s(b * 6.4, b * 13), 0.03));
    for (let d = 8; d < A; d += 3.2) { kerb.push(tf(new THREE.BoxGeometry(0.28, 0.2, 3.1), V0.x + a * 6.4, 0.02, V0.z + b * d), tf(new THREE.BoxGeometry(3.1, 0.2, 0.28), V0.x + a * d, 0.02, V0.z + b * 6.4)); }
  }
  side.push(flat(13, 49, -36, -13, 0.028)); // the churchyard
  const mat = (color, paint) => { const m = new THREE.MeshLambertMaterial({ color, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); m.userData.paint = paint; return m; };
  G.add(new THREE.Mesh(mergeGeos(setts), mat('#5f5b52', 'cobble')), new THREE.Mesh(mergeGeos(side), mat('#6b665a', 'ground'))); const k = new THREE.Mesh(mergeGeos(kerb), lambert('#827c6e')); k.userData.painted = true; G.add(k);
}
