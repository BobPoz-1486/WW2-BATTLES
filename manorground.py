# step 2b of the build: real ground for Brécourt Manor (D-Day Part 2). five.py -> terrain.py -> manorground.py -> seven.py -> eight.py -> maps.py
P='/home/user/ww2-battles-live/workshop/out/';F=P+'stage/dday.html';s=open(F,encoding='utf-8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
# settings
rep("    scoring: { gun: 1000, map: 500, out: 1500, healthBonus: 10 },\n","""    scoring: { gun: 1000, map: 500, out: 1500, healthBonus: 10 },
    ground: {                // the shape of the land (metres). Set hills, lane, ditch, trench and rise to 0 for flat ground
      hills: 1.1,            // how high the fields roll
      lane: 0.9,             // how deep the sunken lane round the west is
      ditch: 0.8,            // how deep the ditch straight at the guns is
      trench: 0.6,           // how deep the battery's trench and the crawl trench are
      hole: 0.5,             // how deep the foxholes are
      rise: 1.5,             // how high the rise beside the east farm track is (it hides you from the guns)
      craters: 45,           // shell craters in the open fields
      tufts: 700,            // clumps of long grass round your feet (fewer on phones)
    },
""")
# the code, the height everything stands on, and what the ground hides
rep("function buildManor() {\n",open(P+'manor_ground.js',encoding='utf-8').read()+"\nfunction buildManor() {\n")
rep("function groundY(x, z) { return mapMode === 'beach' ? beachGround(x, z) : 0; }","function groundY(x, z) { return mapMode === 'beach' ? beachGround(x, z) : mapMode === 'manor' ? manorH(x, z) : 0; }")
rep("if (gridAt(ax + (bx - ax) * t, az + (bz - az) * t) === 1) return false; }\n  return true;\n}","if (gridAt(ax + (bx - ax) * t, az + (bz - az) * t) === 1) return false; }\n  return !(mapMode === 'manor' && MG.h && manorHides(ax, az, bx, bz)); // (at the manor, a rise in the ground hides men too)\n}")
rep("const MOUND = o => o.y ?","const MOUND = o => o.mound || (o.y ?"); rep("['hedgerow', 'mound']; // [file, piece] for the earth banks","['hedgerow', 'mound']); // [file, piece] for the earth banks")
# building the map on the ground
i=s.index("function buildManor() {");j=s.index("\n}\n",i);b=s[i:j]
def r1(x,y):
    global b
    assert b.count(x)==1,('MISS manor',b.count(x),x[:120]); b=b.replace(x,y)
r1("  if (manorBuilt) return; manorBuilt = true;\n","  if (manorBuilt) return; manorBuilt = true; manorHeights();\n  const spot = (n, x, y, z, ...r) => mgSpotFlat(n, x, y + manorH(x, z) - 0.15, z, ...r); // (trees stand on the ground, a little sunk in)\n")
r1("  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), lambert('#5a6e3c')); G.add(ground);\n","")
r1("routeKit(G, { low: 2, grass: '#33451f' })","routeKit(G, { low: 2, y: manorH, mound: ['hedgerow', 'mound'], grass: '#33451f' })")
r1("  routeKit(G, { low: 2, earth: '#54452f', grass: '#3a4d24', keep })","  const rk = routeKit(G, { low: 2, y: manorH, mound: ['hedgerow', 'mound'], earth: '#54452f', grass: '#3a4d24', keep }); rk")
r1(".trench([[2, 18], [-5, 8], [4, -4], [-4, -16], [3, -26], [-1, -35]])",".trench(MANOR_DITCH)")
r1(".trench([[-62, -8], [-66, -20], [-59, -29]])",".trench(MANOR_CRAWL)")
r1("\n    .hole(-9, -12).hole(9, -14).hole(-8, -27).hole(9, -27).hole(56, 6).hole(-60, 14).hole(24, 2).hole(-24, 0).hole(-30, -14).hole(30, -14).done();","; for (const [x, z] of MANOR_HOLES) rk.hole(x, z); rk.done();\n  manorCraters(); manorGround(G); // craters only where the hedges and banks aren't")
r1("g.g = new THREE.Group(); g.g.position.set(g.x, 0, g.z);","g.g = new THREE.Group(); g.g.position.set(g.x, manorH(g.x, g.z), g.z);")
r1("manorMap.position.set(MAP_SPOT.x, 0.85, MAP_SPOT.z - 0.9);","manorMap.position.set(MAP_SPOT.x, 0.85 + manorH(MAP_SPOT.x, MAP_SPOT.z - 0.9), MAP_SPOT.z - 0.9);")
r1("  G.add(new THREE.Mesh(mergeColored(parts), tColorMat));","  G.add(new THREE.Mesh(liftGeo(mergeColored(parts)), tColorMat));")
r1("const treeMesh = new THREE.Mesh(mergeColored(treeParts), tColorMat);","const treeMesh = new THREE.Mesh(liftGeo(mergeColored(treeParts)), tColorMat);")
s=s[:i]+b+s[j:]
# things that happen at a height
rep("  explosion(V(g.x, 1.2, g.z), 7); addGroundFire(g.x, 0.8, g.z, 1.4, null);","  explosion(V(g.x, 1.2 + manorH(g.x, g.z), g.z), 7); addGroundFire(g.x, 0.8 + manorH(g.x, g.z), g.z, 1.4, null);")
rep("mark.p.set(near.x, 1.6, near.z + 2);","mark.p.set(near.x, 1.6 + manorH(near.x, near.z + 2), near.z + 2);")
rep("mark.p.set(MANOR_START.x, 1.5, MANOR_START.z - 4);","mark.p.set(MANOR_START.x, 1.5 + manorH(MANOR_START.x, MANOR_START.z - 4), MANOR_START.z - 4);")
# the soft shadows lie on the slopes; the ground is kept up to date every frame, also during the film
rep("shQ.setFromAxisAngle(shUp, yaw); shP.set(x, y + 0.04, z);","shQ.setFromAxisAngle(shUp, yaw); if (mapMode === 'manor') shQ.premultiply(shT.setFromUnitVectors(shUp, manorN(x, z, shN))); shP.set(x, y + 0.04, z);")
rep("shUp = V(0, 1, 0);\n","shUp = V(0, 1, 0), shN = V(), shT = new THREE.Quaternion();\n")
rep("  if ((polishT -= dt) <= 0) { polishT = 1; paintScene(); }","  updateManorGround(); if ((polishT -= dt) <= 0) { polishT = 1; paintScene(); }")
open(F,'w',encoding='utf-8',newline='').write(s);print('manor ground ok')
