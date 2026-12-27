# real ground for D-Day Part 1 on foot (the paratrooper fields, 'normandy'), made with ground_kit.js. ... manorground.py -> normandyground.py -> seven.py ...
P='/home/user/ww2-battles-live/workshop/out/';F=P+'stage/dday.html';s=open(F,encoding='utf-8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("""    treeDamage: 10, roofDamage: 20, steepleDamage: 20,
  },
""","""    treeDamage: 10, roofDamage: 20, steepleDamage: 20,
  },
  fields: {                // the shape of the fields round the drop zone and the lanes (metres). Set them all to 0 for flat fields
    hills: 0.8,            // how much the fields rise and fall (the lanes, hedges, farms and village stay level)
    ditch: 0.5,            // how deep the ditches along some of the hedges are
    craters: 40,           // shell craters out in the fields
    tufts: 600,            // clumps of long grass round your feet (fewer on phones)
  },
""")
# the kit itself, before the countryside is built
rep("/* ---------- Normandy countryside: fields, hedgerows, flooded fields, village ---------- */",
    open(P+'ground_kit.js',encoding='utf-8').read()+"""
let GK_NORM = null; // the real ground round the drop zone and the lanes (made once the lanes and hedges are known, further down)
const NORM_BOX = { x0: -340, x1: 20, z0: -280, z1: 40 }; // where it is: the painted ground has a hole there
/* ---------- Normandy countryside: fields, hedgerows, flooded fields, village ---------- */""")
# the painted ground gets a hole where the real ground goes (they never overlap)
rep("  const ground = new THREE.Mesh(new THREE.CircleGeometry(MAP / 2, 64).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex }));",
    """  const disc = new THREE.Shape(); disc.absarc(0, 0, MAP / 2, 0, Math.PI * 2, false);
  const B = NORM_BOX, hole = new THREE.Path(); hole.moveTo(B.x0, -B.z0); hole.lineTo(B.x0, -B.z1); hole.lineTo(B.x1, -B.z1); hole.lineTo(B.x1, -B.z0); hole.lineTo(B.x0, -B.z0); disc.holes.push(hole);
  const dg = new THREE.ShapeGeometry(disc, 64), uv = dg.attributes.uv, dp = dg.attributes.position; // (shape y is -z once it's laid flat)
  for (let i = 0; i < uv.count; i++) uv.setXY(i, dp.getX(i) / MAP + 0.5, dp.getY(i) / MAP + 0.5);
  const ground = new THREE.Mesh(dg.rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex }));""")
# each field keeps the shade it has on the painted map, so the real ground blends in from the plane
rep("    g.fillStyle = pick(tones); g.fillRect(px(xs[i]) + 0.5,","    const tn = pick(tones); FIELD_TONES.set(i * 1000 + j, tn); g.fillStyle = tn; g.fillRect(px(xs[i]) + 0.5,")
rep("{ // ground: one big painted texture","const FIELD_TONES = new Map(); // (which shade each field is painted)\n{ // ground: one big painted texture")
NG = """
/* ---------- Real ground round the drop zone and the lanes: the fields rise and fall, ditches along some hedges, shell craters.
   The lanes, hedgebanks, gates, farms, the windmill and the village stay level (settings in CONFIG.fields) ---------- */
{
  const CF = CONFIG.fields, B = NORM_BOX, nx = B.x1 - B.x0 + 1, nz = B.z1 - B.z0 + 1, hd = new Float32Array(nx * nz).fill(99), dd = new Float32Array(nx * nz).fill(99);
  hedges.forEach((h, n) => { // how far each square is from a field hedge (and from one with a ditch beside it)
    for (let k = -h.len / 2; k <= h.len / 2; k += 1) {
      const px = h.ax ? h.x + k : h.x, pz = h.ax ? h.z : h.z + k; if (px < B.x0 - 9 || px > B.x1 + 9 || pz < B.z0 - 9 || pz > B.z1 + 9) continue;
      for (let j = Math.floor(pz - 8); j <= pz + 8; j++) for (let i = Math.floor(px - 8); i <= px + 8; i++) {
        if (i < B.x0 || i > B.x1 || j < B.z0 || j > B.z1) continue; const q = Math.hypot(i - px, j - pz), c = (j - B.z0) * nx + (i - B.x0);
        if (q < hd[c]) hd[c] = q; if (n % 3 === 0 && q < dd[c]) dd[c] = q;
      }
    }
  });
  const at = (a, x, z) => a[(Math.round(z) - B.z0) * nx + (Math.round(x) - B.x0)] ?? 99;
  const FARMS = [[-215, -2, 26], [-128, -14, 26], [-8, -92, 26], [-262, -226, 26], [-196, -216, 7], [-60, -210, 3], [-133, -104, 7], ...[[-50, 0], [-25, 0], [0, 0], [0, -22], [0, -44], [0, 22], [0, 44]].map(([a, b]) => [DZ.x + a, DZ.z + b, 3])]; // farms, the windmill, a gun, the glider, the drop zone lights
  const DUG = [[[-222, -132], [-214, -146], [-206, -158], [-190, -164]], [[-60, -104], [-72, -116]], [[-22, -158], [-18, -176]], ...[[-140, -108], [-84, -146], [-164, -196], [-128, -54], [-24, -164]].map(p => [p, p])]; // the Germans' slit trenches and holes
  const tc = new THREE.Color(), fieldOf = (v, list) => { let i = 0; while (i < list.length - 2 && list[i + 1] <= v) i++; return i; };
  const tint = (x, z) => { tc.set(FIELD_TONES.get(fieldOf(x, xs) * 1000 + fieldOf(z, zs)) || '#41522f'); return [tc.r / 0.27, tc.g / 0.33, tc.b / 0.19]; }; // (that field's painted shade, against the average one)
  GK_NORM = groundKit({ x0: B.x0, z0: B.z0, nx, nz, tufts: CF.tufts, litTufts: true, noFar: true, tint,
    colours: { grassLo: [0.2, 0.27, 0.15], grassHi: [0.32, 0.4, 0.22], earthLo: [0.18, 0.15, 0.11], earthHi: [0.36, 0.3, 0.22], bladeLo: [0.13, 0.18, 0.08], bladeHi: [0.34, 0.4, 0.2] },
    shape(x, z) {
      const lane = x > -262 && x < 12 && z > -252 && z < -26 ? lanesDist(x, z) : 99, road = Math.abs(x - VILLAGE.x), vil = Math.hypot(x - VILLAGE.x, z - VILLAGE.z);
      let keep = gkSmooth((lane - 5) / 6) * gkSmooth((vil - 175) / 15) * gkSmooth((road - 6) / 5) * (inStreet(x, z) ? 0 : 1) * gkSmooth((Math.min(...DUG.map(p => gkLine(p, x, z))) - 4) / 4);
      for (const [fx, fz, fr] of FARMS) { const q = Math.hypot(fx - x, fz - z); if (q < fr + 8) keep *= gkSmooth((q - fr) / 8); }
      const hedge = gkSmooth((at(hd, x, z) - 2.5) / 4), dq = at(dd, x, z), ditch = Math.exp(-Math.pow((dq - 4.6) / 0.9, 2));
      const y = keep * (CF.hills * gkHills(x, z) * hedge - CF.ditch * ditch);
      return [y, Math.max(keep * 0.55 * ditch, road < 3.5 ? 0.8 : 0, vil < 150 ? 0.45 : 0, lane < -0.8 ? 0.9 : 0)]; // (the dirt track: no grass on it) // (bare earth in the ditches, on the road and round the village, like the painted map)
    } });
  GK_NORM.heights();
  GK_NORM.craters(CF.craters, [B.x0 + 20, B.x1 - 20, B.z0 + 20, B.z1 - 20], (x, z, r) => GK_NORM.h(x, z) !== 0 && at(hd, x, z) > r + 4 && (x < -262 || x > 12 || z < -252 || z > -26 || lanesDist(x, z) > r + 8) && Math.hypot(x - VILLAGE.x, z - VILLAGE.z) > 190 && !FARMS.some(([fx, fz, fr]) => Math.hypot(fx - x, fz - z) < fr + r + 6));
  GK_NORM.build(scene);
}
"""
rep("function lightFarms() { // two of the farms are burning", NG + "function lightFarms() { // two of the farms are burning")
rep("function groundY(x, z) { return mapMode === 'beach' ? beachGround(x, z) : mapMode === 'manor' ? manorH(x, z) : 0; }",
    "function groundY(x, z) { return mapMode === 'beach' ? beachGround(x, z) : mapMode === 'manor' ? manorH(x, z) : GK_NORM && GK_NORM.ready ? GK_NORM.h(x, z) : 0; } // (normandy: level everywhere but round the drop zone and the lanes)")
rep("  return !(mapMode === 'manor' && MG.h && manorHides(ax, az, bx, bz)); // (at the manor, a rise in the ground hides men too)",
    "  return !(mapMode === 'manor' && MG.h && manorHides(ax, az, bx, bz)) && !(mapMode === 'normandy' && GK_NORM && GK_NORM.ready && GK_NORM.hides(ax, az, bx, bz)); // (a rise in the ground hides men too)")
# landing on the ground wherever it is
rep("  if (!kind && feet <= 0.15) kind = inWater(x, z) ? 'water' : 'field';","  if (!kind && feet <= groundY(x, z) + 0.15) kind = inWater(x, z) ? 'water' : 'field';")
rep("if (player.dead) { if (feet <= 0) { player.pos.y = 1.65;","if (player.dead) { if (feet <= groundY(player.pos.x, player.pos.z)) { player.pos.y = 1.65 + groundY(player.pos.x, player.pos.z);")
rep("  camera.position.set(player.pos.x, player.hangY + bob + (k === 'tree' || k === 'steeple' ? 1.65 : 0), player.pos.z);",
    "  camera.position.set(player.pos.x, player.hangY + bob + (k === 'tree' || k === 'steeple' ? 1.65 : groundY(player.pos.x, player.pos.z)), player.pos.z);")
rep("if (c.pos.y < 0.9) { c.state = 3; c.landT = mt; c.pos.y = 0; }","if (c.pos.y < groundY(c.pos.x, c.pos.z) + 0.9) { c.state = 3; c.landT = mt; c.pos.y = groundY(c.pos.x, c.pos.z); }")
rep("if (c) { c.state = 3; c.landT = mt; c.pos.set(player.pos.x - Math.sin(player.heading) * 5, 0, player.pos.z - Math.cos(player.heading) * 5); }",
    "if (c) { c.state = 3; c.landT = mt; c.pos.set(player.pos.x - Math.sin(player.heading) * 5, 0, player.pos.z - Math.cos(player.heading) * 5); c.pos.y = groundY(c.pos.x, c.pos.z); }")
rep("const c = chutes.find(c => c.state === 1); if (c) { c.state = 3; c.landT = mt; c.pos.y = 0; } }","const c = chutes.find(c => c.state === 1); if (c) { c.state = 3; c.landT = mt; c.pos.y = groundY(c.pos.x, c.pos.z); } }")
rep("  const y = 0.45 + Math.min(1, player.standT / 1.2) * 1.2;\n  camera.position.set(player.pos.x, y, player.pos.z);","  const y = 0.45 + Math.min(1, player.standT / 1.2) * 1.2 + groundY(player.pos.x, player.pos.z); // (getting up, from wherever you landed)\n  camera.position.set(player.pos.x, y, player.pos.z);")
# soft shadows on the slopes, and the ground kept up to date every frame (also from the plane: far off it's one piece)
rep("if (mapMode === 'manor') shQ.premultiply(shT.setFromUnitVectors(shUp, manorN(x, z, shN)));",
    "if (mapMode === 'manor') shQ.premultiply(shT.setFromUnitVectors(shUp, manorN(x, z, shN))); else if (mapMode === 'normandy' && GK_NORM) shQ.premultiply(shT.setFromUnitVectors(shUp, GK_NORM.n(x, z, shN)));")
rep("  updateManorGround(); if ((polishT -= dt) <= 0)","  updateManorGround(); if (mapMode === 'normandy' && GK_NORM) GK_NORM.update(); if ((polishT -= dt) <= 0)")
open(F,'w',encoding='utf-8',newline='').write(s);print('normandy ground ok')
