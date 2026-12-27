# the ground kit (ground_kit.js, already in the page from berlinground.py) on Berlin Part 1, the Seelow Heights.
# The shapes stay those of the old ground (trench, canal, ford, ditch, shell holes, slope, German trenches); the kit draws them
# with mud, dead grass, tufts, soft crater rims and a little roughness, and adds holes on the slope.
# ... berlinground.py -> seelowground.py -> berlinstreet.py ...
P='/home/user/ww2-battles-live/workshop/out/';F=P+'stage/berlin.html';s=open(F,encoding='utf-8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('seelow ground MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("    lowCover: 0.2,           // crouched in a shell hole, a trench or behind sandbags, only this share of shots can hit you\n",
"""    lowCover: 0.2,           // crouched in a shell hole, a trench or behind sandbags, only this share of shots can hit you
    ground: {                // the look of the valley and the heights (ground kit)
      rough: 0.14,           // churned-up mud between the shell holes (metres up and down; 0 = smooth as before)
      slopeHoles: 10,        // extra shell holes on the slope up the heights
      tufts: 700,            // dead grass and reeds round your feet (fewer = faster on old phones)
      tracks: true,          // tank tracks across the mud
    },
""")
# extra holes on the slope (the same ones every time)
rep("  for (const [x, z, r] of [[3, -190, 2.4], [-2, -205, 2], [14, -186, 2.2],",
"""  { let q = 11; const r01 = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; // more holes on the slope (the same ones every time)
    for (let k = 0, n = 0; k < 200 && n < CONFIG.city.ground.slopeHoles; k++) {
      const x = -36 + r01() * 72, z = SLOPE_Z0 - 8 - r01() * 86, r = 1.6 + r01() * 1.2;
      if (craters.some(c => Math.hypot(c.x - x, c.z - z) < c.r + r + 2) || Math.hypot(x - RIDGE_NEST.x, z - RIDGE_NEST.z) < r + 6) continue;
      addCrater(x, z, r, 0.7); n++;
    } }
  for (const [x, z, r] of [[3, -190, 2.4], [-2, -205, 2], [14, -186, 2.2],""")
# the kit itself, set up before groundY
rep("function groundY(x, z) { // height of the ground anywhere on the map\n",
"""// Part 1's ground drawn by the ground kit (the shapes come from groundY itself, worked out before the kit is ready)
const CSG = CONFIG.city.ground, SL_BOX = { x0: -80, x1: 80, z0: -320, z1: 80 };
const slIn = (x, z) => x > SL_BOX.x0 && x < SL_BOX.x1 && z > SL_BOX.z0 && z < SL_BOX.z1;
const SL_TRACKS = [[[4, 22], [6, -20], [2, -60], [4, -104]], [[-31, 22], [-36, -30], [-32, -70], [-37, -104]]]; // where tanks churned across the mud
const slDirt = (x, z, y) => { // how bare the earth is: mud on the valley floor, grass on the slope, earth in every hole
  const b = landY(x, z), valley = z > SLOPE_Z0, n = gkNoise(x / 7 + 4, z / 7);
  let d = valley ? 0.04 + n * 0.5 : 0.1 + n * 0.35; // (patches of dead grass between the mud)
  if (y < b - 0.25 || y < WATER_Y + 0.15) d = 1;                                     // holes, ditches, trenches, water
  for (const c of craters) { const q = Math.hypot(c.x - x, c.z - z); if (q < c.r * 1.5) d = Math.max(d, 0.95 - 0.3 * Math.max(0, q / c.r - 1)); } // thrown-up earth round each hole
  if (CSG.tracks) for (const T of SL_TRACKS) { const q = gkLine(T, x, z); if (Math.abs(q - 1.3) < 0.45) d = 1; } // the two ruts of a track
  return Math.min(1, d);
};
const slFlat = (x, z) => { // where the ground keeps its old exact height (no roughness): water, holes, trenches, the canal, the farm, walls
  if (Math.abs(x) > 42 || Math.abs(z - TRENCH_Z) < 6 || Math.abs(z - CANAL_Z) < 11 || Math.abs(x + 24.5) < 5) return true;
  if (x > FARM.x0 - 4 && x < FARM.x1 + 4 && z > FARM.z0 - 4 && z < FARM.z1 + 4) return true;
  if (z < TOP_Z - 4 && Math.min(lineDist(x, z, GTRENCH), lineDist(x, z, COMM)) < 4) return true;
  if (VALLEY_TRENCHES.some(T => polyDist(T, x, z).d < 3)) return true;
  if (craters.some(c => Math.hypot(c.x - x, c.z - z) < c.r * 1.25)) return true;
  for (let a = -2; a <= 2; a += 2) for (let b = -2; b <= 2; b += 2) if (gridAt(x + a, z + b) === 1) return true;
  return false;
};
const GK_SL = groundKit({ x0: SL_BOX.x0, z0: SL_BOX.z0, nx: SL_BOX.x1 - SL_BOX.x0 + 1, nz: SL_BOX.z1 - SL_BOX.z0 + 1, tufts: CSG.tufts, litTufts: true, edges: false, noFar: true, steepBare: 0.6,
  colours: { grassLo: [0.14, 0.13, 0.095], grassHi: [0.25, 0.23, 0.16], tintA: [0.97, 0.98, 1], tintB: [1.04, 1.02, 0.96], earthLo: [0.1, 0.085, 0.065], earthHi: [0.24, 0.2, 0.15], bladeLo: [0.2, 0.17, 0.11], bladeHi: [0.52, 0.46, 0.3] },
  tint: (x, z) => z < SLOPE_Z0 ? [0.93, 1.06, 0.9] : [1, 1, 1], // (the slope a little greener)
  tuftOk: (x, z) => groundY(x, z) > WATER_Y + 0.12,
  shape(x, z) {
    let y = groundY(x, z);
    if (CSG.rough && !slFlat(x, z)) y += CSG.rough * ((gkNoise(x / 2.3 + 7, z / 2.3) - 0.5) * 1.6 + (gkNoise(x / 0.9, z / 0.9 + 3) - 0.5) * 0.5) * gkSmooth((y - WATER_Y - 0.1) / 0.3); // churned mud (never pushed into the water)
    if (CSG.tracks && z > CANAL_Z + 10) for (const T of SL_TRACKS) { const q = gkLine(T, x, z); if (Math.abs(q - 1.3) < 0.45) y -= 0.06; }
    return [y, slDirt(x, z, y)];
  } });
function groundY(x, z) { // height of the ground anywhere on the map
""")
rep("  let y = landY(x, z);\n  if (z < TRENCH_Z + 2",
    "  if (GK_SL.ready && slIn(x, z) && !(x > BRIDGE.x0 && x < BRIDGE.x1 && Math.abs(z - CANAL_Z) < CANAL_W / 2 + 0.5)) return GK_SL.h(x, z); // (Part 1's ground, once built: the footbridge stays as it is)\n  let y = landY(x, z);\n  if (z < TRENCH_Z + 2")
# the old detailed mesh goes; the far mesh loses its squares inside the kit's box
rep("  scene.add(terrain(-70, 70, -310, 60, 1.25, groundY));\n  scene.add(terrain(-420, 420, -560, 360, 10, (x, z) => landY(x, z) - (Math.abs(x) <= 60 && z < 50 && z > -300 ? 3 : 0))); // (sunk under the detailed piece)\n",
"""  { const far = terrain(-420, 420, -560, 360, 10, landY), g = far.geometry, p = g.attributes.position, I = g.index.array, keep = []; // the land out to the horizon, with no squares where the ground kit draws
    for (let k = 0; k < I.length; k += 3) { const cx = (p.getX(I[k]) + p.getX(I[k + 1]) + p.getX(I[k + 2])) / 3, cz = (p.getZ(I[k]) + p.getZ(I[k + 1]) + p.getZ(I[k + 2])) / 3; if (!slIn(cx, cz)) keep.push(I[k], I[k + 1], I[k + 2]); }
    g.setIndex(keep); scene.add(far); }
""")
# build the kit once everything of Part 1 is on the walking map
rep("const volgaMapObjs = scene.children.slice(preMap); // everything that belongs to Part 1's map\n",
"""{ const G = new THREE.Group(); scene.add(G); GK_SL.heights(); GK_SL.build(G); } // Part 1's ground (after the walls, banks and trenches are on the walking map)
const volgaMapObjs = scene.children.slice(preMap); // everything that belongs to Part 1's map
""")
rep("  if (mapMode === 'house') GK_KP.update();","  if (mapMode === 'house') GK_KP.update(); if (mapMode === 'city') GK_SL.update();")
open(F,'w',encoding='utf-8',newline='').write(s);print('seelow ground ok')
