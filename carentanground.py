# real ground for Carentan Part 3 (the counterattack, 'gulch'). five.py -> terrain.py -> manorground.py -> seven.py -> carentanground.py -> eight.py -> maps.py
P='/home/user/ww2-battles-live/workshop/out/';F=P+'stage/carentan.html';s=open(F,encoding='utf-8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("    scoring: { wave: 500, stug: 1500, held: 3000 },\n","""    scoring: { wave: 500, stug: 1500, held: 3000 },
    ground: {                // the shape of the land (metres). Set them all to 0 for flat fields
      hills: 0.9,            // how high the fields roll
      rise: 0.8,             // how much higher your own hedge stands than the field in front of it
      folds: 0.9,            // how deep the two folds across the field are (Germans drop out of sight in them)
      trench: 0.6,           // how deep your communication trench is
      hole: 0.5,             // how deep the foxholes are
      craters: 40,           // shell craters in the field
      tufts: 700,            // clumps of long grass round your feet (fewer on phones)
    },
""")
GULCH = """
/* ---------- Real ground for Part 3: rolling fields, your bank on a rise, folds the Germans use, craters (settings in CONFIG.gulch.ground) ---------- */
const CGG = CG.ground, GULCH_TRENCHES = [[[-60, 14], [-44, 18], [-28, 13], [-12, 18], [4, 13], [20, 18]], [[-50, 9], [-50, 14]], [[36, 12], [50, 17], [62, 12]]], GULCH_HOLES = [[-34, 7], [-6, 8], [14, 7], [44, 7]];
const GULCH_FLATS = [[-25, -205, 11], [25, -215, 7], [-30, -55, 2.5], [10, -62, 2.5], [48, -30, 2.5], [-52, -112, 2.5], [-50, -30, 3], [-3, 7, 2], [44, -150, 3.5], [4, 2.2, 2], [24.5, 3.4, 2.5]]; // the farm, haystacks, the cart, the crate, the machine gun, where you start, the bazooka team
const gulchRise = z => CGG.rise * gkSmooth((z + 30) / 22); // your side of the field is higher
const GK_GULCH = groundKit({ x0: -120, z0: -280, nx: 241, nz: 401, holes: GULCH_HOLES, hole: CGG.hole, tufts: CGG.tufts, shape(x, z) {
  const lane = gkSmooth((Math.abs(x - LANE_X) - 4) / 5);                                                                                // the lane the tanks use is smoother
  let y = CGG.hills * gkHills(x, z) * (0.3 + 0.7 * lane) - CGG.folds * (Math.exp(-Math.pow((z + 50 + 4 * Math.sin(x / 17)) / 6, 2)) + Math.exp(-Math.pow((z + 122 + 5 * Math.sin(x / 23)) / 7, 2))) * (0.4 + 0.6 * lane) - 0.6 * Math.exp(-Math.pow((z + 182) / 8, 2));
  for (const [fx, fz, fr] of GULCH_FLATS) { const q = Math.hypot(fx - x, fz - z); if (q < fr * 1.9) y *= 1 - gkSmooth((fr * 1.9 - q) / (fr * 0.9)); } // level spots
  const t = Math.min(...GULCH_TRENCHES.map(p => gkLine(p, x, z))); y += gulchRise(z) - CGG.trench * gkSmooth(1.9 - t / 1.1);
  const dirt = Math.max(0.75 * gkSmooth(1.7 - t / 1.2), 0.85 * gkSmooth((3.6 - Math.abs(x - LANE_X)) / 1.2) * (z < 200 ? 1 : 0), Math.abs(x) < 60 && z > 55 && z < 205 ? 0.7 : 0, Math.abs(x) < 70 && z > -230 && z < -160 ? 0.6 * (0.5 + gkNoise(x / 4, z / 4)) : 0);
  return [Math.max(-1.35, y), dirt];
} });
"""
rep("function gulchDugouts() {",GULCH+"function gulchDugouts() {")
rep("  routeKit(gulchGroup, { low: 2, keep: [[4, 2.2, 3], [BAZ_SPOT.x, BAZ_SPOT.z, 3]] }).trench([[-60, 14], [-44, 18], [-28, 13], [-12, 18], [4, 13], [20, 18]]).trench([[-50, 9], [-50, 14]]).trench([[36, 12], [50, 17], [62, 12]]).hole(-34, 7).hole(-6, 8).hole(14, 7).hole(44, 7).done();",
    "  const rk = routeKit(gulchGroup, { low: 2, y: GK_GULCH.h, mound: ['hedgerow', 'mound'], keep: [[4, 2.2, 3], [BAZ_SPOT.x, BAZ_SPOT.z, 3]] }); for (const p of GULCH_TRENCHES) rk.trench(p); for (const [x, z] of GULCH_HOLES) rk.hole(x, z); rk.done();")
rep("function groundY(x, z) { // height of the ground anywhere on the map\n  if (mapMode !== 'causeway') return 0; // the later parts are flat","function groundY(x, z) { // height of the ground anywhere on the map\n  if (mapMode !== 'causeway') return mapMode === 'gulch' ? GK_GULCH.h(x, z) : 0; // the town is flat")
rep("if (gridAt(ax + (bx - ax) * t, az + (bz - az) * t) === 1) return false; }\n  return true;\n}","if (gridAt(ax + (bx - ax) * t, az + (bz - az) * t) === 1) return false; }\n  return !(mapMode === 'gulch' && GK_GULCH.ready && GK_GULCH.hides(ax, az, bx, bz)); // (in the fields, a rise in the ground hides men too)\n}")
# building Part 3 on the ground
i=s.index("function buildGulch() {");j=s.index("\n}\n",i);b=s[i:j]
def r1(x,y):
    global b
    assert b.count(x)==1,('MISS gulch',b.count(x),x[:120]); b=b.replace(x,y)
r1("  if (gulchBuilt) return; gulchBuilt = true;\n","  if (gulchBuilt) return; gulchBuilt = true; GK_GULCH.heights();\n  const spot = (n, x, y, z, ...r) => gkSpotFlat(n, x, y + GK_GULCH.h(x, z) - (/crown|trunk|tuft/.test(n) ? 0.15 : 0), z, ...r), L = GK_GULCH.lift; // (everything stands on the ground)\n")
# long hedge banks are cut into 4 m pieces, so they can follow the ground
r1("const box = (u, y, w, h, d, list) => { const [x, yy, z, sx, sy, sz] = place(u, y, w, h, d); list.push(tf(new THREE.BoxGeometry(sx, sy, sz), x, yy, z)); };",
   "const box = (u, y, w, h, d, list) => { const n = Math.max(1, Math.ceil(w / 4)); for (let k = 0; k < n; k++) { const [x, yy, z, sx, sy, sz] = place(u - w / 2 + (k + 0.5) * w / n, y, w / n + 0.02, h, d); list.push(tf(new THREE.BoxGeometry(sx, sy, sz), x, yy, z)); } };")
r1("  gulchGroup.add(new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), lambert('#566e3b')));\n  gulchGroup.add(new THREE.Mesh(mergeGeos([tf(new THREE.PlaneGeometry(7, 600).rotateX(-Math.PI / 2), LANE_X, 0.02, -50), tf(new THREE.PlaneGeometry(120, 150).rotateX(-Math.PI / 2), 0, 0.01, 130), tf(new THREE.PlaneGeometry(140, 70).rotateX(-Math.PI / 2), 0, 0.01, -195)]), lambert('#6b5d42')));\n","")
r1("const earthMesh = new THREE.Mesh(mergeGeos(earth), lambert('#4f4433')), greenMesh = new THREE.Mesh(mergeGeos(green), lambert('#2b3c20')), bushMesh = new THREE.Mesh(mergeGeos(bush),",
   "const earthMesh = new THREE.Mesh(L(mergeGeos(earth)), lambert('#4f4433')), greenMesh = new THREE.Mesh(L(mergeGeos(green)), lambert('#2b3c20')), bushMesh = new THREE.Mesh(L(mergeGeos(bush)),")
r1("roofMesh = new THREE.Mesh(mergeGeos(roofs),","roofMesh = new THREE.Mesh(L(mergeGeos(roofs)),")
r1("gulchGroup.add(earthMesh, greenMesh, bushMesh, roofMesh, new THREE.Mesh(mergeColored(misc), tColorMat));","gulchGroup.add(earthMesh, greenMesh, bushMesh, roofMesh, new THREE.Mesh(L(mergeColored(misc)), tColorMat));")
r1("gulchGroup.add(new THREE.Mesh(mergeGeos(bags), lambert('#7a6e52')));","gulchGroup.add(new THREE.Mesh(L(mergeGeos(bags)), lambert('#7a6e52')));")
r1("flash.position.set(nest.x, 1.0, nest.z + 2.6);","flash.position.set(nest.x, 1.0 + GK_GULCH.h(nest.x, nest.z + 2.6), nest.z + 2.6);")
r1("pos: V(nest.x, 1.0, nest.z + 2.6), flash,","pos: V(nest.x, 1.0 + GK_GULCH.h(nest.x, nest.z + 2.6), nest.z + 2.6), flash,")
r1("bazItem.position.set(BAZ_SPOT.x, 0.12, BAZ_SPOT.z);","bazItem.position.set(BAZ_SPOT.x, 0.12 + GK_GULCH.h(BAZ_SPOT.x, BAZ_SPOT.z), BAZ_SPOT.z);")
r1("  gulchDugouts();\n","  gulchDugouts(); GK_GULCH.craters(CGG.craters, [-66, 66, -152, -8], (x, z, r) => Math.abs(x - LANE_X) > r + 4 && !GULCH_FLATS.some(([fx, fz, fr]) => Math.hypot(fx - x, fz - z) < fr * 1.9 + r)); GK_GULCH.build(gulchGroup);\n")
s=s[:i]+b+s[j:]
rep("function buildGulch() {","const gkSpotFlat = spot; // (the usual way of placing a piece)\nfunction buildGulch() {")
# vehicles ride the ground
gy="groundY(v.pos.x, v.pos.z)"
rep("if (Math.abs(dx * c - dz * s) < 1.55 && Math.abs(dx * s + dz * c) < 3.2 && r.p.y < 2.5) {","if (Math.abs(dx * c - dz * s) < 1.55 && Math.abs(dx * s + dz * c) < 3.2 && r.p.y - "+gy+" < 2.5) {")
rep("explosion(V(v.pos.x, 1.5, v.pos.z), 7); setTimeout(() => explosion(V(v.pos.x, 2.5, v.pos.z), 5), 400);","explosion(V(v.pos.x, 1.5 + "+gy+", v.pos.z), 7); setTimeout(() => explosion(V(v.pos.x, 2.5 + "+gy+", v.pos.z), 5), 400);")
rep("addGroundFire(v.pos.x, 2.2, v.pos.z, 2.6, null);","addGroundFire(v.pos.x, 2.2 + "+gy+", v.pos.z, 2.6, null);")
rep("puff(smokePool, T1.set(v.pos.x, 2.5, v.pos.z), { life: 7,","puff(smokePool, T1.set(v.pos.x, 2.5 + "+gy+", v.pos.z), { life: 7,")
rep("T1.set(v.pos.x - Math.sin(v.yaw) * 3, 1.3, v.pos.z - Math.cos(v.yaw) * 3)","T1.set(v.pos.x - Math.sin(v.yaw) * 3, 1.3 + "+gy+", v.pos.z - Math.cos(v.yaw) * 3)")
rep("    v.mesh.position.set(v.pos.x, v.moving ? Math.sin(mt * 9) * 0.015 : 0, v.pos.z); v.mesh.rotation.y = v.yaw;","    gkPlace(GK_GULCH, v.mesh, v.pos.x, v.pos.z, v.yaw, 5.2, 3, v.moving ? Math.sin(mt * 9) * 0.015 : 0); // (it tips over every rise)")
rep("const m = T1.set(v.pos.x + Math.sin(v.yaw) * 4.3, v.kind === 'stug' ? 2.0 : 2.5, v.pos.z + Math.cos(v.yaw) * 4.3);","const m = T1.set(v.pos.x + Math.sin(v.yaw) * 4.3, (v.kind === 'stug' ? 2.0 : 2.5) + "+gy+", v.pos.z + Math.cos(v.yaw) * 4.3);")
rep("T2.set(t.pos.x - v.pos.x, 1 - 1.6, t.pos.z - v.pos.z).normalize();","T2.set(t.pos.x - v.pos.x, 1 - 1.6 + groundY(t.pos.x, t.pos.z) - "+gy+", t.pos.z - v.pos.z).normalize();")
rep("fireBullet(T1.set(v.pos.x + Math.sin(v.yaw) * 2.6, 1.6, v.pos.z + Math.cos(v.yaw) * 2.6), T2,","fireBullet(T1.set(v.pos.x + Math.sin(v.yaw) * 2.6, 1.6 + "+gy+", v.pos.z + Math.cos(v.yaw) * 2.6), T2,")
rep("explosion(V(sh.x, 0.5, sh.z), 5); lightFlash(T1.set(sh.x, 1, sh.z), 2.5);","explosion(V(sh.x, 0.5 + groundY(sh.x, sh.z), sh.z), 5); lightFlash(T1.set(sh.x, 1 + groundY(sh.x, sh.z), sh.z), 2.5);")
# markers and smoke at the right height
rep("mark.p.set(BAZ_SPOT.x, 1, BAZ_SPOT.z);","mark.p.set(BAZ_SPOT.x, 1 + groundY(BAZ_SPOT.x, BAZ_SPOT.z), BAZ_SPOT.z);")
rep("mark.p.set(CRATE.x, 1, CRATE.z);","mark.p.set(CRATE.x, 1 + groundY(CRATE.x, CRATE.z), CRATE.z);")
rep("mark.p.set(v.pos.x, 3.4, v.pos.z);","mark.p.set(v.pos.x, 3.4 + groundY(v.pos.x, v.pos.z), v.pos.z);")
# soft shadows lie on the slopes; the ground is kept up to date every frame, also during the film
rep("shQ.setFromAxisAngle(shUp, yaw); shP.set(x, y + 0.04, z);","shQ.setFromAxisAngle(shUp, yaw); if (mapMode === 'gulch') shQ.premultiply(shT.setFromUnitVectors(shUp, GK_GULCH.n(x, z, shN))); shP.set(x, y + 0.04, z);")
rep("shUp = V(0, 1, 0);\n","shUp = V(0, 1, 0), shN = V(), shT = new THREE.Quaternion();\n")
rep("  if ((polishT -= dt) <= 0) { polishT = 1; paintScene(); }","  if (mapMode === 'gulch') GK_GULCH.update(); if ((polishT -= dt) <= 0) { polishT = 1; paintScene(); }")
# ===== Part 1: real ground in the field you charge across at dawn (settings in CONFIG.charge.ground) =====
rep("    bayonetReach: 2.4,       // metres\n  },\n","""    bayonetReach: 2.4,       // metres
    ground: {                // the shape of the field before the hedgerow (metres). Set them all to 0 for a flat field
      hills: 0.6,            // how much the field rolls
      folds: 0.6,            // how deep the two dips across the field are (somewhere low to drop into on the way across)
      trench: 0.6,           // how deep the two zigzag trenches are
      hole: 0.5,             // how deep the foxholes are
      craters: 34,           // shell craters in the field
      tufts: 700,            // clumps of long grass round your feet (fewer on phones)
    },
  },
""")
FIELD = """
/* ---------- Real ground in the field before the hedgerow (Part 1 at dawn): it rolls, two dips cross it, the trenches and
   foxholes are dug in, shell craters. Only between the marsh and the farm; the road, the hedgerow and the farm stay level ---------- */
const CFG = CONFIG.charge.ground, FIELD_TRENCHES = [[[-12, -444], [-26, -450], [-38, -444], [-54, -452], [-52, -470], [-66, -484], [-60, -496]], [[12, -444], [28, -454], [36, -444], [54, -456], [50, -474], [28, -478], [22, -496]]];
const FIELD_HOLES = [[-4, -460], [5, -472], [-6, -480], [20, -456], [-24, -472]];
const inField = (x, z) => x >= -140 && x <= 140 && z >= -632 && z <= -432; // where the field's own ground is (the old ground is cut away there)
const fieldBase = x => { const ax = Math.abs(x); return ax < 4.3 ? 0 : ax < 8.3 ? -Math.sin((ax - 4.3) / 4 * Math.PI) : -0.15; }; // the road and its ditches, as before
const GK_FIELD = groundKit({ x0: -140, z0: -632, nx: 281, nz: 201, holes: FIELD_HOLES, hole: CFG.hole, tufts: CFG.tufts, litTufts: true, edges: false, noFar: true, shape(x, z) {
  const ax = Math.abs(x), w = gkSmooth((84 - ax) / 10) * gkSmooth((-438 - z) / 8) * gkSmooth((z + 500) / 6) * gkSmooth((ax - 9) / 4); // only out in the field
  const bumps = CFG.hills * gkHills(x, z) - CFG.folds * (Math.exp(-Math.pow((z + 459 + 2.5 * Math.sin(x / 11)) / 3.5, 2)) + Math.exp(-Math.pow((z + 485 + 3 * Math.sin(x / 14 + 2)) / 4, 2)));
  const t = Math.min(...FIELD_TRENCHES.map(p => gkLine(p, x, z)));
  const y = fieldBase(x) + bumps * w - CFG.trench * gkSmooth(1.9 - t / 1.1);
  const dirt = Math.max(0.75 * gkSmooth(1.7 - t / 1.2), 0.8 * gkSmooth((4.2 - ax) / 0.6), z > -560 && z < -515 && ax < 60 ? 0.45 * (0.4 + gkNoise(x / 5, z / 5)) : 0); // trenches, the road, the trodden farmyard
  return [Math.max(-1.3, y), dirt];
} });
GK_FIELD.heights();
"""
rep("/* ---------- Ground, water and the causeway ---------- */", FIELD + "/* ---------- Ground, water and the causeway ---------- */")
rep("  const xs = [-2000, -600, -130, -60,","  const xs = [-2000, -600, -140, -130, -60,")
rep("..., 60, 130, 600, 2000];".replace("..., ",""), "60, 130, 140, 600, 2000];")
rep("    const a = j * nx + i, b = a + 1, cc = a + nx, d = cc + 1;\n    idx.push(a, b, cc, b, d, cc);",
    "    const a = j * nx + i, b = a + 1, cc = a + nx, d = cc + 1;\n    if ([a, b, cc, d].every(v => inField(pos[v * 3], pos[v * 3 + 2]))) continue; // the field has its own ground (GK_FIELD)\n    idx.push(a, b, cc, b, d, cc);")
rep("  if (mapMode !== 'causeway') return mapMode === 'gulch' ? GK_GULCH.h(x, z) : 0; // the town is flat",
    "  if (mapMode !== 'causeway') return mapMode === 'gulch' ? GK_GULCH.h(x, z) : 0; // the town is flat\n  if (inField(x, z) && GK_FIELD.ready) return GK_FIELD.h(x, z); // the field before the farm")
rep("const causewayObjs = scene.children.slice(preMap);",
    "GK_FIELD.craters(CFG.craters, [-70, 70, -498, -440], (x, z, r) => Math.abs(x) > r + 10); GK_FIELD.build(scene); // (craters only once the hedges are on the grid, never on the road)\nconst causewayObjs = scene.children.slice(preMap);")
rep("return !(mapMode === 'gulch' && GK_GULCH.ready && GK_GULCH.hides(ax, az, bx, bz));",
    "return !(mapMode === 'gulch' && GK_GULCH.ready && GK_GULCH.hides(ax, az, bx, bz)) && !(mapMode === 'causeway' && inField(ax, az) && inField(bx, bz) && GK_FIELD.hides(ax, az, bx, bz));")
rep("  if (mapMode === 'gulch') GK_GULCH.update(); if ((polishT -= dt) <= 0)","  if (mapMode === 'gulch') GK_GULCH.update(); if (mapMode === 'causeway') GK_FIELD.update(); if ((polishT -= dt) <= 0)")

# the kit itself, near the top of the game code
k=s.index("function groundY(x, z) { // height of the ground");s=s[:k]+open(P+'ground_kit.js',encoding='utf-8').read()+"\n"+s[k:]
open(F,'w',encoding='utf-8',newline='').write(s);print('carentan ground ok')
