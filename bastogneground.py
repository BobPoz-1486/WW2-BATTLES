# real ground for Bastogne Part 2 (the supply drop, 'drop'), made with ground_kit.js. five.py -> terrain.py -> bastogneground.py -> ...
P='/home/user/ww2-battles-live/workshop/out/';F=P+'stage/bastogne.html';s=open(F,encoding='utf-8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("    medals: { gold: 4.25 * 60, silver: 6 * 60 },\n  },\n  // Part 3,","""    medals: { gold: 4.25 * 60, silver: 6 * 60 },
    ground: {                // the shape of the snowfield (metres). Set them all to 0 for a flat field
      hills: 0.8,            // how much the field rises and falls
      hollows: 0.7,          // how deep the two snowy hollows across the field are
      trench: 0.6,           // how deep the trenches are
      hole: 0.5,             // how deep the small holes are
      craters: 30,           // shell craters (dark frozen earth thrown up on the snow)
      tufts: 150,            // dead grass poking through the snow round your feet (fewer on phones)
    },
  },
  // Part 3,""")
DROPG = """
/* ---------- Real ground for Part 2: the snowfield rises and falls, two hollows cross it, trenches dug in, shell craters.
   Behind the wall, the town, the woods round the edge and every spot with a job to do stay level (settings in CONFIG.drop.ground) ---------- */
const CDG = CONFIG.drop.ground;
const DROP_TRENCHES = [[[-61, -3], [-64, -18], [-54, -28], [-50, -42], [-37, -45]], [[47, -3], [54, -16], [50, -32], [46, -42], [37, -45]], [[-15, -3], [-8, -14], [-14, -32], [-6, -44], [-8, -58], [-2, -61]], [[-34, -52], [-48, -68], [-54, -84], [-46, -100]], [[36, -48], [44, -72], [40, -92], [50, -110]]];
const DROP_DUG = [[-60, -56], [62, -60], [-2, -24], [28, -62], [-36, -96]]; // the small holes on the trench routes
const DROP_FLATS = [[-32, -42, 5], [0, -64, 5], [32, -42, 5], [-55, -60, 2.6], [50, -66, 2.6], [-12, -120, 2.6], [24, -130, 2.6], [-60, -125, 2.6], [58, -100, 2.6], [-66, -30, 4], [30, -132, 4], [0, -2, 4],
  ...[[-40, -18], [-14, -22], [12, -20], [38, -24], [-28, -50], [20, -54], [-6, -78], [-42, -84], [34, -82], [8, -104], [-24, -108], [42, -112]].map(([x, z]) => [x, z, 2.6])]; // smoke marks, haystacks, the shed, the medical bundle, the wall gate, the foxholes
const GK_DROP = groundKit({ x0: -120, z0: -240, nx: 241, nz: 321, holes: DROP_DUG, hole: CDG.hole, tufts: CDG.tufts, litTufts: true, colours: GK_SNOW, craterDirt: 0.72, shape(x, z) {
  const w = gkSmooth((76 - Math.abs(x)) / 8) * gkSmooth((-5 - z) / 8) * gkSmooth((z + 140) / 8); // only out in the open field
  let y = (CDG.hills * gkHills(x, z) - CDG.hollows * (Math.exp(-Math.pow((z + 36 + 4 * Math.sin(x / 15)) / 5, 2)) + Math.exp(-Math.pow((z + 92 + 5 * Math.sin(x / 19 + 1)) / 6, 2)))) * w;
  for (const [fx, fz, fr] of DROP_FLATS) { const q = Math.hypot(fx - x, fz - z); if (q < fr * 1.9) y *= 1 - gkSmooth((fr * 1.9 - q) / (fr * 0.9)); } // level spots
  const t = Math.min(...DROP_TRENCHES.map(p => gkLine(p, x, z)));
  return [y - CDG.trench * gkSmooth(1.9 - t / 1.1), 0.7 * gkSmooth(1.7 - t / 1.2)];
} });
const gkSpotFlat = spot; // (the usual way of placing a piece)
"""
rep("function buildDrop() {", DROPG + "function buildDrop() {")
i=s.index("function buildDrop() {");j=s.index("\n}\n",i);b=s[i:j]
def r1(x,y):
    global b
    assert b.count(x)==1,('MISS drop',b.count(x),x[:120]); b=b.replace(x,y)
r1("  if (dropBuilt) return; dropBuilt = true;\n","  if (dropBuilt) return; dropBuilt = true; GK_DROP.heights();\n  const spot = (n, x, y, z, ...r) => gkSpotFlat(n, x, y + GK_DROP.h(x, z), z, ...r), L = GK_DROP.lift; // (everything stands on the ground)\n")
r1("  const gr = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), lambert('#dde2e8')); gr.position.set(0, 0, -60); G.add(gr); // snow, bright in the sun\n","")
r1("  routeKit(G, { snow: true, keep:","  const rk = routeKit(G, { snow: true, y: GK_DROP.h, keep:")
r1("    .hole(-60, -56).hole(62, -60).hole(-2, -24).hole(28, -62).hole(-36, -96).done();","    .hole(-60, -56).hole(62, -60).hole(-2, -24).hole(28, -62).hole(-36, -96); rk.done();\n  GK_DROP.craters(CDG.craters, [-70, 70, -134, -12], (x, z, r) => !DROP_FLATS.some(([fx, fz, fr]) => Math.hypot(fx - x, fz - z) < fr * 1.9 + r)); GK_DROP.build(G); // (craters once the walls are on the grid)")
r1("G.add(new THREE.Mesh(mergeColored(parts), tColorMat), new THREE.Mesh(mergeGeos(dark),","G.add(new THREE.Mesh(L(mergeColored(parts)), tColorMat), new THREE.Mesh(L(mergeGeos(dark)),")
r1("const woodMesh = new THREE.Mesh(mergeColored(wood), tColorMat), holeMesh = new THREE.Mesh(mergeColored(holeParts), tColorMat);","const woodMesh = new THREE.Mesh(L(mergeColored(wood)), tColorMat), holeMesh = new THREE.Mesh(L(mergeColored(holeParts)), tColorMat);")
s=s[:i]+b+s[j:]
rep("function groundY(x, z) { return TER.h && mapMode === 'woods' ? terAt(TER.h, x, z) : 0; } // (Parts 2 and 3 are flat)",
    "function groundY(x, z) { return TER.h && mapMode === 'woods' ? terAt(TER.h, x, z) : mapMode === 'drop' ? GK_DROP.h(x, z) : 0; } // (Part 3 is flat)")
rep("  return !(TER.h && mapMode === 'woods' && terHides(ax, az, eyeOver(ax, az), bx, bz, eyeOver(bx, bz))); // (a rise in the ground hides men too)",
    "  return !(TER.h && mapMode === 'woods' && terHides(ax, az, eyeOver(ax, az), bx, bz, eyeOver(bx, bz))) && !(mapMode === 'drop' && GK_DROP.ready && GK_DROP.hides(ax, az, bx, bz)); // (a rise in the ground hides men too)")
# bundles come down onto the snow wherever it is
rep("  g.add(lines); g.visible = false; dropGroup.add(g);\n","  g.add(lines); g.visible = false; dropGroup.add(g); land.y = groundY(land.x, land.z); // (where the ground is)\n")
rep("Math.max(0, b.y), b.from.z + (b.land.z - b.from.z) * k);","Math.max(b.land.y, b.y), b.from.z + (b.land.z - b.from.z) * k);")
rep("    if (b.y <= 0) { // landed","    if (b.y <= b.land.y) { // landed")
rep("b.state = 'ground'; b.g.position.set(b.land.x, 0, b.land.z); b.g.rotation.z = 0;","b.state = 'ground'; b.g.position.copy(b.land); b.g.rotation.z = 0;")
rep("puff(smokePool, T1.copy(b.land).setY(0.3),","puff(smokePool, T1.copy(b.land).setY(b.land.y + 0.3),")
rep("puff(smokePool, T1.copy(s.p).setY(0.3),","puff(smokePool, T1.copy(s.p).setY(groundY(s.p.x, s.p.z) + 0.3),")
# the half-tracks tip over the rises; their gun, smoke and fire ride with them
gy="groundY(h.pos.x, h.pos.z)"
rep("    h.g.position.copy(h.pos);\n","    gkPlace(GK_DROP, h.g, h.pos.x, h.pos.z, 0, 5.8, 2.2); // (it tips over every rise)\n")
rep("h.mg.pos.set(h.pos.x, 2.1, h.pos.z + 1.8);","h.mg.pos.set(h.pos.x, 2.1 + "+gy+", h.pos.z + 1.8);")
rep("puff(smokePool, T1.copy(h.pos).add(T2.set(0, 1, -3)),","puff(smokePool, T1.copy(h.pos).add(T2.set(0, 1 + "+gy+", -3)),")
rep("puff(smokePool, T1.copy(h.pos).setY(2),","puff(smokePool, T1.copy(h.pos).setY(2 + "+gy+"),")
rep("addGroundFire(h.pos.x, 1.8, h.pos.z, 1.4, null);","addGroundFire(h.pos.x, 1.8 + "+gy+", h.pos.z, 1.4, null);")
rep("explosion(V(T.x, 1.5, T.z), 10);","explosion(V(T.x, 1.5 + groundY(T.x, T.z), T.z), 10);")
rep("puff(smokePool, T1.set(hx, 0.3, hz),","puff(smokePool, T1.set(hx, 0.3 + groundY(hx, hz), hz),")
rep("mark.p.set(alive[0].pos.x, 2, alive[0].pos.z);","mark.p.set(alive[0].pos.x, 2 + groundY(alive[0].pos.x, alive[0].pos.z), alive[0].pos.z);")
rep("mark.p.set(best.land.x, 1, best.land.z);","mark.p.set(best.land.x, 1 + best.land.y, best.land.z);")
rep("mark.p.set(med.land.x, 1, med.land.z);","mark.p.set(med.land.x, 1 + med.land.y, med.land.z);")
# soft shadows lie on the slopes; the ground is kept up to date every frame
rep("if (mapMode === 'woods') shQ.premultiply(shT.setFromUnitVectors(shUp, groundN(x, z, shN)));","if (mapMode === 'woods' || mapMode === 'drop') shQ.premultiply(shT.setFromUnitVectors(shUp, mapMode === 'drop' ? GK_DROP.n(x, z, shN) : groundN(x, z, shN)));")
rep("  updateTerrain(); if ((polishT -= dt) <= 0)","  updateTerrain(); if (mapMode === 'drop') GK_DROP.update(); if ((polishT -= dt) <= 0)")
# ===== Part 3, Christmas Day: real ground in the fields the tanks cross (settings in CONFIG.xmas.ground) =====
rep("    medals: { gold: 4.5 * 60, silver: 6.5 * 60 },\n  },\n  look:","""    medals: { gold: 4.5 * 60, silver: 6.5 * 60 },
    ground: {                // the shape of the fields north of the village (metres). Set them all to 0 for flat fields
      hills: 0.8,            // how much the fields rise and fall
      hollows: 0.9,          // how deep the two hollows across the field are (a tank down in one can't see you, and you can't see it)
      craters: 30,           // shell craters
      tufts: 150,            // dead grass poking through the snow round your feet (fewer on phones)
    },
  },
  look:""")
XG = """
/* ---------- Real ground for Part 3: the fields the tanks cross rise and fall, two hollows, shell craters. The village, the southern road,
   your woods edge, the haystacks and the lone trees stay level (settings in CONFIG.xmas.ground) ---------- */
const CXG = CONFIG.xmas.ground;
const XMAS_FLATS = [[-30, -60, 2.6], [-60, -95, 2.6], [-18, -120, 2.6], [-48, -40, 2.6], [-70, -150, 2.6], [-40, -110, 1.6], [-66, -60, 1.6], [-24, -30, 1.6]]; // haystacks and lone trees
const GK_XMAS = groundKit({ x0: -120, z0: -200, nx: 241, nz: 401, tufts: CXG.tufts, litTufts: true, colours: GK_SNOW, craterDirt: 0.72, shape(x, z) {
  const w = gkSmooth((-2 - x) / 6) * gkSmooth((x + 84) / 6) * gkSmooth((-12 - z) / 8) * gkSmooth((z + 172) / 6); // only out in the fields
  let y = (CXG.hills * gkHills(x, z) - CXG.hollows * (Math.exp(-Math.pow((z + 72 + 4 * Math.sin(x / 13)) / 6, 2)) + Math.exp(-Math.pow((z + 128 + 5 * Math.sin(x / 17 + 1)) / 7, 2)))) * w;
  for (const [fx, fz, fr] of XMAS_FLATS) { const q = Math.hypot(fx - x, fz - z); if (q < fr * 1.9) y *= 1 - gkSmooth((fr * 1.9 - q) / (fr * 0.9)); } // level spots
  return [y, 0];
} });
"""
rep("function buildXmas() {", XG + "function buildXmas() {")
i=s.index("function buildXmas() {");j=s.index("\n}\n",i);b=s[i:j]
def r1(x,y):
    global b
    assert b.count(x)==1,('MISS xmas',b.count(x),x[:120]); b=b.replace(x,y)
r1("  if (xmasBuilt) return; xmasBuilt = true;\n","  if (xmasBuilt) return; xmasBuilt = true; GK_XMAS.heights();\n  const spot = (n, x, y, z, ...r) => gkSpotFlat(n, x, y + GK_XMAS.h(x, z), z, ...r), L = GK_XMAS.lift; // (everything stands on the ground)\n")
r1("  const gr = new THREE.Mesh(new THREE.PlaneGeometry(800, 800).rotateX(-Math.PI / 2), lambert('#dde2e8')); gr.position.set(0, 0, 0); G.add(gr);\n","")
r1("  routeKit(G, { snow: true, stone: '#7a7468', keep:","  routeKit(G, { snow: true, y: GK_XMAS.h, stone: '#7a7468', keep:")
r1("G.add(new THREE.Mesh(mergeColored(parts), tColorMat), new THREE.Mesh(mergeGeos(dark),","GK_XMAS.craters(CXG.craters, [-80, -4, -168, -16], (x, z, r) => !XMAS_FLATS.some(([fx, fz, fr]) => Math.hypot(fx - x, fz - z) < fr * 1.9 + r)); GK_XMAS.build(G); // (craters once the walls are on the grid)\n  G.add(new THREE.Mesh(L(mergeColored(parts)), tColorMat), new THREE.Mesh(L(mergeGeos(dark)),")
r1("const woodMesh = new THREE.Mesh(mergeColored(wood), tColorMat), holeMesh = new THREE.Mesh(mergeColored(holeParts), tColorMat);","const woodMesh = new THREE.Mesh(L(mergeColored(wood)), tColorMat), holeMesh = new THREE.Mesh(L(mergeColored(holeParts)), tColorMat);")
s=s[:i]+b+s[j:]
rep("mapMode === 'drop' ? GK_DROP.h(x, z) : 0; } // (Part 3 is flat)","mapMode === 'drop' ? GK_DROP.h(x, z) : mapMode === 'xmas' ? GK_XMAS.h(x, z) : 0; }")
rep("&& !(mapMode === 'drop' && GK_DROP.ready && GK_DROP.hides(ax, az, bx, bz));","&& !(mapMode === 'drop' && GK_DROP.ready && GK_DROP.hides(ax, az, bx, bz)) && !(mapMode === 'xmas' && GK_XMAS.ready && GK_XMAS.hides(ax, az, bx, bz));")
# the German tanks tip over the rises; everything about them rides on the ground
tg="groundY(t.pos.x, t.pos.z)"
rep("    t.g.position.copy(t.pos);\n","    gkPlace(GK_XMAS, t.g, t.pos.x, t.pos.z, 0, 6, 3.2); // (it tips over every rise)\n")
rep("explosion(V(t.pos.x, 1.8, t.pos.z), 8);","explosion(V(t.pos.x, 1.8 + "+tg+", t.pos.z), 8);")
rep("addGroundFire(t.pos.x, 2.2, t.pos.z, 1.6,","addGroundFire(t.pos.x, 2.2 + "+tg+", t.pos.z, 1.6,")
rep("puff(smokePool, T2.copy(t.pos).add(T1.set(0, 1, -3)), { life: 2, s0: 0.6,","puff(smokePool, T2.copy(t.pos).add(T1.set(0, 1 + "+tg+", -3)), { life: 2, s0: 0.6,")
rep("mz = T1.set(t.pos.x + Math.sin(a) * 4.2, 2.5, t.pos.z + Math.cos(a) * 4.2);","mz = T1.set(t.pos.x + Math.sin(a) * 4.2, 2.5 + "+tg+", t.pos.z + Math.cos(a) * 4.2);")
rep("puff(smokePool, T1.copy(t.pos).setY(2.5), { life: 5, s0: 1.5,","puff(smokePool, T1.copy(t.pos).setY(2.5 + "+tg+"), { life: 5, s0: 1.5,")
rep("if (Math.abs(lx) < 1.7 && Math.abs(lz) < 3.1 && r.p.y > 0 && r.p.y < 2.8) {","if (Math.abs(lx) < 1.7 && Math.abs(lz) < 3.1 && r.p.y > "+tg+" && r.p.y < 2.8 + "+tg+") {")
rep("tdShot.to.copy(target.pos).setY(1.6);","tdShot.to.copy(target.pos).setY(1.6 + groundY(target.pos.x, target.pos.z));")
rep("mark.p.set(near.pos.x, 3, near.pos.z);","mark.p.set(near.pos.x, 3 + groundY(near.pos.x, near.pos.z), near.pos.z);")
rep("if (mapMode === 'woods' || mapMode === 'drop') shQ.premultiply(shT.setFromUnitVectors(shUp, mapMode === 'drop' ? GK_DROP.n(x, z, shN) : groundN(x, z, shN)));",
    "if (mapMode === 'woods' || mapMode === 'drop' || mapMode === 'xmas') shQ.premultiply(shT.setFromUnitVectors(shUp, mapMode === 'drop' ? GK_DROP.n(x, z, shN) : mapMode === 'xmas' ? GK_XMAS.n(x, z, shN) : groundN(x, z, shN)));")
rep("if (mapMode === 'drop') GK_DROP.update();","if (mapMode === 'drop') GK_DROP.update(); if (mapMode === 'xmas') GK_XMAS.update();")

# the kit itself, just before groundY
k=s.index("function groundY(x, z) { return TER.h");s=s[:k]+open(P+'ground_kit.js',encoding='utf-8').read()+"\n"+s[k:]
open(F,'w',encoding='utf-8',newline='').write(s);print('bastogne ground ok')
