# real ground for Omaha Beach ('beach'), made with ground_kit.js, only in a box round your route from the water's edge to the top of the bluff.
# five.py -> terrain.py -> bastogneground.py -> manorground.py -> normandyground.py -> omahaground.py -> ...  (the kit text is already in dday.html from normandyground.py)
P='/home/user/ww2-battles-live/workshop/out/';F=P+'stage/dday.html';s=open(F,encoding='utf-8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('omaha MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("    scoring: { ashore: 1000, shingle: 1000, wire: 1500, bunker: 2500, healthBonus: 10 },\n","""    scoring: { ashore: 1000, shingle: 1000, wire: 1500, bunker: 2500, healthBonus: 10 },
    ground: {                // the shape of the beach round your route (metres). Set them all to 0 for the old smooth beach
      sand: 0.45,            // low dips in the sand
      craters: 25,           // shell holes in the sand (crouch in one and the guns up on the bluff can't pick you out)
      shingle: 0.35,         // how lumpy the bank of stones is
      marsh: 0.5,            // soggy hollows at the foot of the bluff
      bluff: 1.6,            // humps and ribs on the slope of the bluff
      gully: 1.4,            // how deep the two paths up the bluff are sunk (down in them the bunkers can't see you)
      tufts: 500,            // grass on the marsh and the bluff round your feet (fewer on phones)
    },
""")
# the height of the beach: the old smooth shape, with the fine ground on top of it inside the box
rep("function beachGround(x, z) { // height of the ground (metres) anywhere on the beach map\n","""let GK_OMAHA = null; const OM_BOX = { x0: -140, x1: 60, z0: -320, z1: 0 }; // (the fine ground round your route; outside it the beach is as it was)
const inOmaha = (x, z) => x > OM_BOX.x0 && x < OM_BOX.x1 && z > OM_BOX.z0 && z < OM_BOX.z1;
function beachGround(x, z) { return GK_OMAHA && GK_OMAHA.ready && inOmaha(x, z) ? GK_OMAHA.h(x, z) : beachBase(x, z); }
function omahaHides(from, x, z, you) { // does a rise in the beach (inside the box) hide the spot x,z from a gun or a man at 'from'?
  if (!GK_OMAHA || !GK_OMAHA.ready || !inOmaha(x, z)) return false;
  if (you && foot.crouch && GK_OMAHA.list.some(([cx, cz, r]) => Math.hypot(cx - x, cz - z) < r * 0.8)) return true; // crouched down in a shell hole: the guns up on the bluff can't pick you out
  const fy = from.y !== undefined ? from.y : beachGround(from.x, from.z) + 1.3, ty = beachGround(x, z) + (you ? Math.max(0.45, foot.eye - 0.1) : 1.3);
  const d = Math.hypot(from.x - x, from.z - z), n = Math.ceil(d / 1.5);
  for (let k = 1; k < n; k++) { const t = k / n, px = x + (from.x - x) * t, pz = z + (from.z - z) * t; if (inOmaha(px, pz) && GK_OMAHA.h(px, pz) > ty + (fy - ty) * t + 0.05) return true; }
  return false;
}
function beachBase(x, z) { // the old smooth beach (metres) anywhere on the beach map
""")
# the fine ground itself: made when the beach is first built, before anything is put on it
rep("  Object.assign(GRID, BEACH_GRID); // mark the beach's own walls and obstacles\n","""  Object.assign(GRID, BEACH_GRID); // mark the beach's own walls and obstacles
  { const CG = BC.ground, B = OM_BOX, tc = new THREE.Color(), tc2 = new THREE.Color();
    const FLATS = [[28, BZ(-296), 9], [-75, BZ(-326), 6], [-128, BZ(-334), 7], [BEACH.boatX, BZ(-246), 9]]; // bunkers, the target pillbox and the spot where you blow the wire
    const THIN = [BEACH_LANE, BEACH_LANE2].map(R => R.map(p => ({ x: p.x, z: p.z, r: 0.8 }))), foot_ = (x, z) => Math.min(routeDist(THIN[0], x, z), routeDist(THIN[1], x, z)); // (the worn footpath down the middle of each way up)
    const lane = (x, z) => Math.min(routeDist(BEACH_LANE, x, z), routeDist(BEACH_LANE2, x, z));
    GK_OMAHA = groundKit({ x0: B.x0, z0: B.z0, nx: B.x1 - B.x0 + 1, nz: B.z1 - B.z0 + 1, tufts: CG.tufts, edges: false, noFar: true, steepBare: 0.15, // (the bluff is steep all over: keep its grass)
      colours: { grassLo: [0.42, 0.42, 0.42], grassHi: [0.58, 0.58, 0.58], tintA: [1, 1, 1], tintB: [1.04, 1.03, 1], earthLo: [0.27, 0.24, 0.18], earthHi: [0.42, 0.37, 0.28], bladeLo: [0.2, 0.24, 0.12], bladeHi: [0.45, 0.48, 0.27] },
      tuftOk: (x, z) => z < BZ(-248), // grass on the marsh and the bluff, none on the sand or the stones
      tint(x, z) { // the same colours the old beach had, zone by zone
        if (z > -30) tc.set('#8a7f62').lerp(tc2.set('#a2967a'), smooth01(-z / 30)); else if (z > BZ(-228)) tc.set('#a49879'); else if (z > BZ(-246)) tc.set('#78756d'); else if (z > BZ(-290)) tc.set('#666746');
        else tc.set('#58623e').lerp(tc2.set('#5f5444'), 0.5 + 0.5 * Math.sin(x * 0.05 + z * 0.08)).lerp(tc2.set('#4c5834'), smooth01((BZ(-330) - z) / 60));
        return [tc.r / 0.53, tc.g / 0.53, tc.b / 0.53];
      },
      shape(x, z) {
        const base = beachBase(x, z);
        const w = gkSmooth(Math.min(x - B.x0, B.x1 - x, z - B.z0, B.z1 - z) / 12);
        let flat = 1; for (const [fx, fz, fr] of FLATS) { const q = Math.hypot(fx - x, fz - z); flat = Math.min(flat, gkSmooth((q - fr) / (fr * 0.8))); }
        const sand = z > BZ(-228) ? CG.sand * gkHills(x * 1.3, z * 1.3) * gkSmooth((-z - 4) / 14) : 0;
        const shingle = z <= BZ(-228) && z > BZ(-246) ? CG.shingle * (Math.sin(x * 0.9 + z * 0.4) * Math.sin(z * 1.1 - x * 0.3) * 0.6 + gkHills(x * 3, z * 3) * 0.4) * gkSmooth((BZ(-228) - z) / 3) * gkSmooth((z - BZ(-246)) / 3) : 0;
        const marsh = z <= BZ(-246) && z > BZ(-290) ? -CG.marsh * Math.max(0, gkHills(x * 1.7 + 40, z * 1.7)) * gkSmooth((BZ(-246) - z) / 4) * gkSmooth((z - BZ(-290)) / 4) : 0;
        const onBluff = gkSmooth((BZ(-290) - z) / 10);
        const ribs = CG.bluff * (0.7 * gkHills(x * 1.5, z * 1.5) + 0.45 * Math.sin(x * 0.21 + Math.sin(z * 0.1) * 2)) * onBluff;
        const g = lane(x, z), sunk = CG.gully * gkSmooth((1.2 - g) / 4) * gkSmooth((BZ(-262) - z) / 10) * gkSmooth((Math.hypot(x + 75, z - BZ(-326)) - 8) / 10); // the paths up sink into gullies
        const y = base + (sand + shingle + marsh + ribs * gkSmooth(g / 3) - sunk) * w * flat;
        return [y, z < BZ(-262) ? 0.6 * gkSmooth((1 - foot_(x, z)) / 1.5) * w * flat : 0]; // (a worn footpath of bare earth up the middle)
      } });
    GK_OMAHA.heights();
    // shell holes in the sand, between the belts of obstacles, clear of the sand ridges, the trench and the dug holes
    const DUG = [[-4, -26], [-2, -52], [-6, -78], [0, -98], [-30, -52], [-28, -90]];
    GK_OMAHA.craters(BC.ground.craters, [-130, 50, BZ(-226), -10], (x, z, r) => ![-95, -60, -28].some(rz => Math.abs(z - rz) < 8 + r) && !(x > -62 - r && x < -40 + r) && !(x > -19 - r && x < -6 + r) && !DUG.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < r + 3) && z < -14);
  }
""")
# the old coarse ground: corners lined up with the box, and no ground inside it (the fine patches go there; the two must never overlap)
rep("const tg = new THREE.PlaneGeometry(2400, 920, 160, 153).rotateX(-Math.PI / 2).translate(0, 0, -120);","const tg = new THREE.PlaneGeometry(2400, 920, 240, 115).rotateX(-Math.PI / 2).translate(0, 0, -124); // (corners every 10 m across and 8 m deep, so they meet the fine ground's box exactly)")
rep("  tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.computeVertexNormals();\n  beachGroup.add(new THREE.Mesh(tg, tColorMat));\n",
"""  tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.computeVertexNormals();
  { const I = tg.index.array, keep = []; // drop the old ground's squares inside the box
    for (let k = 0; k < I.length; k += 6) { let cx = 0, cz = 0; for (let j = 0; j < 6; j++) { cx += pos.getX(I[k + j]) / 6; cz += pos.getZ(I[k + j]) / 6; } if (!inOmaha(cx, cz)) for (let j = 0; j < 6; j++) keep.push(I[k + j]); }
    tg.setIndex(keep); }
  beachGroup.add(new THREE.Mesh(tg, tColorMat));
  GK_OMAHA.build(beachGroup);
""")
# the ground hides you: from the guns' aim, from their bullets, and from riflemen
rep("  if (phase === 'foot' && (close ?","  if (phase === 'foot' && !omahaHides(mg.pos, player.pos.x, player.pos.z, true) && (close ?")
rep("  T4.set(from.x - player.pos.x, 0, from.z - player.pos.z).normalize();\n  for (const o of obstacles) {","  if (omahaHides(from, player.pos.x, player.pos.z, true)) return foot.crouch ? 0.1 : 0.4; // down in a dip or a gully\n  T4.set(from.x - player.pos.x, 0, from.z - player.pos.z).normalize();\n  for (const o of obstacles) {")
rep("&& !(mapMode === 'normandy' && GK_NORM && GK_NORM.ready && GK_NORM.hides(ax, az, bx, bz)); // (a rise in the ground hides men too)",
    "&& !(mapMode === 'normandy' && GK_NORM && GK_NORM.ready && GK_NORM.hides(ax, az, bx, bz)) && !(mapMode === 'beach' && omahaHides({ x: ax, z: az }, bx, bz, bx === player.pos.x && bz === player.pos.z)); // (a rise in the ground hides men too)")
rep("else if (mapMode === 'normandy' && GK_NORM) shQ.premultiply(shT.setFromUnitVectors(shUp, GK_NORM.n(x, z, shN)));",
    "else if (mapMode === 'normandy' && GK_NORM) shQ.premultiply(shT.setFromUnitVectors(shUp, GK_NORM.n(x, z, shN))); else if (mapMode === 'beach' && GK_OMAHA && inOmaha(x, z)) shQ.premultiply(shT.setFromUnitVectors(shUp, GK_OMAHA.n(x, z, shN)));")
rep("if (mapMode === 'normandy' && GK_NORM) GK_NORM.update();","if (mapMode === 'normandy' && GK_NORM) GK_NORM.update(); if (mapMode === 'beach' && GK_OMAHA) GK_OMAHA.update();")
open(F,'w',encoding='utf-8',newline='').write(s);print('omaha ground ok')
