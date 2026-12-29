# step after bastogne_woods.py: the winter sun over the supply drop (Part 2), with stone walls, smooth trench banks, hay ricks and the shadows of planes and parachutes (bastogne_drop.js).
#   python3 bastogne_drop.py [bastogne.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'bastogne.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'ML_PLACES.drop' not in s,'this page already has the sun in Part 2'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("    pinesNear: 24, ","""    drop: {                // Part 2, the supply drop: a clear, bright, frosty morning
      on: true,            // false = the old light and field
      sunSide: 28, sunHeight: 29,
      brightness: 0.7, sun: 3.5, sunColor: [1, 0.88, 0.72], sky: 0.62, skyColor: [0.40, 0.62, 1.15],
      haze: 0.0019, mist: 0, clouds: 0.3, glare: 0.3, men: 0.5, wind: 0.6,
      moving: 0.55,        // how dark the shadows of planes, parachutes and half-tracks are (0 = none)
      stoneWalls: true,    // walls of real stones and rounded hay ricks (false = the old blocks)
    },
    pinesNear: 24, """)
rep("  light: {                 // the winter sun in the woods (Part 1). Parts 2 and 3 keep their own light","  light: {                 // the winter sun in the woods (Part 1) and over the supply drop (Part 2). Part 3 keeps its own light")
rep("const mlWhere = () => ML.on && mapMode === 'woods' ? ML_PLACES.woods : null;","const mlWhere = () => !ML.on ? null : mapMode === 'woods' ? ML_PLACES.woods : mapMode === 'drop' && ML.drop.on ? ML_PLACES.drop : null;")
rep("L.map = woodsMapObjs.includes(o); } return L.map; }","L.map = woodsMapObjs.includes(o) ? 'woods' : o === dropGroup ? 'drop' : 'other'; } return !!mlPlace && mlPlace === ML_PLACES[L.map]; }")
rep("// does this patch of scenery belong to the woods?","// does this patch of scenery belong to the place you are in?")
rep("mlBake(); brMakeBeams();","mlBake(); if (mlPlace === ML_PLACES.woods) brMakeBeams();")
rep("  for (const r of roots) r.traverse(o => { if (o === MG.group ||","  if (mlPlace.skip) mlPlace.skip().forEach(hide);\n  for (const r of roots) r.traverse(o => { if (o === MG.group ||")
rep("terGroup.children.forEach(m => { far(m);","mlPlace.kit().group.children.forEach(m => { far(m);")
rep("  if (ML.woods.sift && phase === 'foot'","  if (mapMode === 'drop') return brDropShade();\n  if (ML.woods.sift && phase === 'foot'")
rep("if (mlPlace) m.material.color.lerp(fog, 0.72);","if (mlPlace) m.material.color.lerp(fog, mlPlace.pale || 0.72);")
rep("mlU.mlMist.value = s.mist;","mlU.mlMist.value = s.mist; if (mlU.mlWind) mlU.mlWind.value = s.wind;")
# the snow of the ground kit takes the same light (its 'g' is a picture, not an amount of grass)
rep("${ground ? ntGround :","${ground ? ntKit(ntGround, ground) :"); rep("${ground ? ntGlitter : ''}","${ground ? ntKit(ntGlitter, ground) : ''}")
rep("const ntGlitter = `","const ntKit = (t, ground) => ground === 'kit' ? t.replace('(1. - g * .72)', '1.').replace('(1. - g)', '1.') : t;\nconst ntGlitter = `")
rep("      sh.uniforms.earthMap = { value: gkTex(50) };","      if (ML.on) mlPatch(sh, 'kit');\n      sh.uniforms.earthMap = { value: gkTex(50) };")
rep("{ vertexColors: true, side: THREE.DoubleSide }), Math.max(1, Math.round((o.tufts || 700) * DETAIL)));","{ vertexColors: true, side: THREE.DoubleSide }), Math.max(1, Math.round((o.tufts || 700) * DETAIL))); K.tufts.material.userData.piece = 'tuft'; if (ML.on && o.colours === GK_SNOW) K.tufts.material.color.set('#b0a591');")
# rounder parachutes
rep("const chuteGeo = new THREE.SphereGeometry(2.3, 10, 5,","const chuteGeo = new THREE.SphereGeometry(2.3, 20, 8,")
# foxholes: bare earth in and round them instead of a flat black disc
rep("  return [y - CDG.trench * gkSmooth(1.9 - t / 1.1), 0.7 * gkSmooth(1.7 - t / 1.2)];","  const q = brDropOn() ? Math.min(...DROP_FLATS.slice(-12).map(([hx, hz]) => Math.hypot(hx - x, hz - z))) : 9;\n  return [y - CDG.trench * gkSmooth(1.9 - t / 1.1), Math.max(0.7 * gkSmooth(1.7 - t / 1.2), 0.95 * gkSmooth((2.3 - q) / 1.1))];")
rep("    dark.push(tf(new THREE.CircleGeometry(0.95, 10).rotateX(-Math.PI / 2), x, 0.02, z));\n    for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 +","    dark.push(tf(newHoles ? new THREE.CircleGeometry(1.02, 20).rotateX(-Math.PI / 2) : new THREE.CircleGeometry(0.95, 10).rotateX(-Math.PI / 2), x, 0.02, z));\n    for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 +")
i=s.index("new THREE.Mesh(L(mergeGeos(dark)), new THREE.MeshBasicMaterial({ color: '#16120e' })",s.index("function buildDrop()"));assert i<s.index("function buildXmas()")
s=s[:i]+s[i:].replace("new THREE.MeshBasicMaterial({ color: '#16120e' })","newHoles ? lambert('#2e2219') : new THREE.MeshBasicMaterial({ color: '#16120e' })",1)
# trench banks
rep("rand(0, 6), r * 1.06, h * 1.04, r * 1.06)","rand(0, 6), r * (o.heapWide || 1.06), h * 1.04, r * (o.heapWide || 1.06))")
rep("floor.add(k); if (!GRID.a[k]) parts.push(","floor.add(k); if (!GRID.a[k] && !o.noFloor) parts.push(")
rep("routeKit(G, { snow: true, y: GK_DROP.h, keep:","routeKit(G, { snow: true, y: GK_DROP.h, heap: LIB.brheap ? 'brheap' : '', heapWide: LIB.brheap ? 1.6 : 0, noFloor: brDropOn(), keep:")
rep("  if (dropBuilt) return; dropBuilt = true; GK_DROP.heights();","  if (dropBuilt) return; dropBuilt = true; GK_DROP.heights(); brMap = brDropOn(); const stones = brWalls(), wallParts = [], wallSpots = [], rickParts = [], rickSpots = [], newHoles = brDropOn() && LIB.brhole_a;")
rep("const h = rand(0.85, 1.05); parts.push([tf(new THREE.BoxGeometry(2.05, h, 0.7)","const h = stones ? rand(0.92, 1) : rand(0.85, 1.05); if (stones) wallSpots.push(spot('brwall_' + pick(['a', 'b', 'c']), x + 1, 0, 0.5, Math.random() < 0.5 ? 0 : Math.PI, 1, h / 0.95, 1)); (stones ? wallParts : parts).push([tf(new THREE.BoxGeometry(2.05, h, 0.7)")
rep("[24, -130], [-60, -125], [58, -100]]) { parts.push(","[24, -130], [-60, -125], [58, -100]]) { if (stones) rickSpots.push(spot('brrick', x, 0, z, rand(0, 6))); (stones ? rickParts : parts).push(")
rep("  for (const [x, z] of DROP_HOLES) { holeSpots.push(spot('foxhole', x, 0, z, -Math.PI / 2));","  for (const [x, z] of DROP_HOLES) { holeSpots.push(spot(newHoles ? 'brhole_' + pick(['a', 'b', 'c']) : 'foxhole', x, 0, z, -Math.PI / 2));")
a="{ cell: 40 }); dress(holeMesh, 'bulge', holeSpots);\n";i=s.index(a,s.index("function buildDrop()"))+len(a);assert i<s.index("function buildXmas()") # (only in the drop: Part 3's village has the same line)
s=s[:i]+"  for (const [list, spots, cell] of [[wallParts, wallSpots, 10], [rickParts, rickSpots, 60]]) if (list.length) { const m = new THREE.Mesh(L(mergeColored(list)), tColorMat); G.add(m); dress(m, 'bulge', spots, { cell }); }\n  brMap = false;\n"+s[i:]
rep("function setMap(m) { //",open(os.path.join(H,'bastogne_drop.js'),encoding='utf-8').read()+"function setMap(m) { //")
open(F,'w',encoding='utf-8',newline='').write(s);print('bastogne drop ok')
