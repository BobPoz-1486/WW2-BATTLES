# smoother night hedgerows: far trees and hedges in patches (only the ones in front of you and within sight are drawn), simple far banks, near trees first
rep("{\n  const m = new THREE.Matrix4(), q = new THREE.Quaternion();\n  const hm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lambert('#1f2c18'), hedges.length);","""function patches(geo, mat, items, matrix, cell, reach, fromAir) { // many far-off copies of one shape, cut into squares so the ones behind you or lost in the dark cost nothing
  const by = new Map(), p = new THREE.Vector3(); for (const it of items) { const k = Math.floor(it.x / cell) + ':' + Math.floor(it.z / cell); (by.get(k) || by.set(k, []).get(k)).push(it); }
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  for (const list of by.values()) {
    const g = new THREE.BufferGeometry(); for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]); if (geo.index) g.setIndex(geo.index); g.userData.shared = true;
    const im = new THREE.InstancedMesh(g, mat, list.length), b = new THREE.Box3(), mm = []; list.forEach((it, i) => { const m = matrix(it).clone(); mm.push(m); im.setMatrixAt(i, m); b.expandByPoint(p.setFromMatrixPosition(m)); });
    const c = b.getCenter(new THREE.Vector3()); let r = 0; for (const m of mm) r = Math.max(r, p.setFromMatrixPosition(m).distanceTo(c) + geo.boundingSphere.radius * m.getMaxScaleOnAxis());
    g.boundingSphere = new THREE.Sphere(c, r); im.userData.painted = true; scene.add(im); dressLods.push({ c, near: [im], far: [], d: reach + cell * 0.7, on: null, sky: fromAir });
  }
}
{
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  const byNear = (list, d) => { const near = list.filter(o => lanesDist(o.x, o.z) < d), far = list.filter(o => lanesDist(o.x, o.z) >= d); list.length = 0; list.push(...near, ...far); return near.length; };
  const nearHedges = byNear(hedges, 75), nearTrees = byNear(trees, 90), farTrees = trees.slice(nearTrees);
  patches(new THREE.BoxGeometry(1, 1, 1), lambert('#1f2c18'), hedges.slice(nearHedges), h => m.compose(V(h.x, 1.4, h.z), q, V(h.ax ? h.len : 2.4, 2.8, h.ax ? 2.4 : h.len)), 300, 720, true);
  patches(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: '#1b2816', flatShading: true }), farTrees, t => m.compose(V(t.x, t.top - t.r, t.z), q, V(t.r, t.r * 1.15, t.r)), 300, 720, true);
  patches(new THREE.CylinderGeometry(0.2, 0.32, 1, 4, 1, true), lambert('#2a2219'), farTrees, t => m.compose(V(t.x, (t.top - t.r) / 2, t.z), q, V(1, t.top - t.r, 1)), 300, 260, false);
  const hm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lambert('#1f2c18'), hedges.length);""")
rep("  scene.add(hm);\n  { // the field hedges","  hm.count = nearHedges; scene.add(hm);\n  { // the field hedges")
rep("  scene.add(tm); dressInstanced(tm,","  tm.count = nearTrees; scene.add(tm); dressInstanced(tm,")
rep("  scene.add(trunks); dressInstanced(trunks,","  trunks.count = nearTrees; scene.add(trunks); dressInstanced(trunks,")
rep("dressInstanced(bushes, 'hedgerow', 'bush', { tint: '#a3b098', cell: 24, vary: 0.15 }); dressInstanced(banks, 'hedgerow', 'bank', { tint: '#9a9688', cell: 48,","dressInstanced(bushes, 'hedgerow', 'bush', { tint: '#a3b098', cell: 32, vary: 0.15 }); dressInstanced(banks, 'hedgerow', 'bank', { tint: '#9a9688', cell: 40,")
# the landing craft stays dry inside: an unseen lid keeps the sea from being drawn over the floor
rep("  if (detail) { swapProp(hull, 'omaha', 'lcvp');","  if (detail) { const lid = new THREE.Mesh(new THREE.PlaneGeometry(3.02, 10.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, colorWrite: false })); lid.position.set(0, 0.72, 0.15); lid.renderOrder = -3; lid.userData.painted = true; g.add(lid);\n    swapProp(hull, 'omaha', 'lcvp');")
rep('farSoldier: 40, ','farSoldier: 30, ')
rep("  updateFarSoldiers(); updateShadows();","  if (phase === 'foot' || phase === 'footDead' || (phase === 'film' && film.back === 'foot')) plane.visible = false; // (your C-47 is long gone)\n  updateFarSoldiers(); updateShadows();")
rep("  far.position.set(0, -0.35, 9980); beachGroup.add(far);","  far.position.set(0, -0.35, 9980); far.material.transparent = true; far.renderOrder = -2; beachGroup.add(far); // (drawn after the landing craft, so it can't show through the deck)")
