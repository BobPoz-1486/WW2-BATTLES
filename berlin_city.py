# step 3 of the Berlin upgrade, after berlin_dawn.py: Part 2, into the city (berlin_city.js): smoky sunlight, furnished flats, worn T-34s, the Moltke Bridge between fires.
#   python3 berlin_city.py [berlin.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'berlin.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'beLight' in s and 'bcWallCode' not in s,'run berlin_dawn.py first, and this only once'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
rd=lambda f:open(os.path.join(H,f),encoding='utf-8').read()
js=rd('berlin_city.js')
# the furniture comes out of the house on the square in Stalingrad
h=rd('stalingrad_house.js'); a="  const L = [], B = (w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0)"; b="  const what = {"; assert h.count(a)==1 and h.count(b)==1; kinds=h[h.index(a):h.index(b)]
assert js.count('/*KINDS*/')==1; js=js.replace('/*KINDS*/',"function bcKinds() {\n"+kinds+"  return { L, B, C: (r0, r1, h, x, y, z, c, ax = 'y', n = 10) => C(r0, r1, h, x, y, z, c, ax === 'z' ? Math.PI / 2 : 0, ax === 'x' ? Math.PI / 2 : 0, n), kinds };\n}")
w=rd('stalingrad_snow.js'); i=w.index('function swT34Shapes() {'); assert js.count('/*T34*/')==1; js=js.replace('/*T34*/',w[i:w.index('\n}\n',i)+2])
# settings
rep("the light (light). For now only in Part 1","the light (light). For now in Parts 1 and 2")
rep("    wind: 0.6, dirt: 1.0,  // mud and crumbs","""    city: {                // Part 2: into the city
      on: true,            // false = the old grey light, bare flats and plain tanks
      brightness: 0.80,    // the whole picture by day
      rooms: 2.2,          // brighter picture while you are inside the flats
      eyes: 0.35,          // how much your eyes open up in the shade
      sun: 2.9, sunColor: [1.0, 0.79, 0.54], // the afternoon sun through the smoke
      sunHeight: 37,       // degrees above the horizon
      sunSide: -32,        // where it stands: 0 = straight ahead of you down the street, -90 = right, 90 = left
      sky: 0.55,           // the soft light from the sky
      haze: 0.0068, clouds: 0.62, // smoke in the air and overhead
      beams: 1,            // sunlight you can see in the dusty air of the flats (0 = none)
      dull: 0.95,          // soot over the bricks and house fronts (0 = bright red bricks)
      mud: 1,              // mud and dust on the tanks, and the lanes they grind into the street (0 = clean)
      night: 1.35,         // the whole picture on the bridge at night
      moon: 0.30, nightSky: 1, // the little light there is besides the fires
      nightHaze: 0.0050,
      guns: 1,             // flashes of far-off guns on the smoke at night (0 = none)
    },
    wind: 0.6, dirt: 1.0,  // mud and crumbs""")
# the light: inside the flats, and a place in the recipe for wet stones
rep("mlHzD: { value: V(0, 0, -1) }, mlBox:","mlHzD: { value: V(0, 0, -1) }, mlDull: { value: 0 }, shOn: { value: 0 }, shRoom: { value: null }, mlBox:")
rep("  uniform float mlOn, mlTime, mlExp, mlHazeD, mlLeaf;","  uniform float shOn, mlDull; uniform sampler2D shRoom; uniform float mlOn, mlTime, mlExp, mlHazeD, mlLeaf;")
rep("    vec3 a = diffuseColor.rgb, n = normalize(vMlN), eye","""    float room = 1., shIn = 0.;
    if (shOn > .5) { vec3 q = vMlP + normalize(vMlN) * .05; if (q.x < -8.42 && q.x > -20.05 && q.z < -94.95 && q.z > -139.05 && q.y < 3.25) { // inside the flats: light only from the windows and doors
      float r = texture2D(shRoom, vec2((vMlP.x + vMlN.x * .3 + 21.) / 14., (vMlP.z + vMlN.z * .3 + 140.) / 46.)).r; shIn = 1.; room = (.05 + 1.25 * r * r) * mix(1., .6, step(vMlN.y, -.5)); } }
    vec3 a = diffuseColor.rgb, n = normalize(vMlN), eye""")
rep("mix(vec3(.30, .30, .17) * .55, mlSkyC,","mix(mix(vec3(.30, .30, .17), vec3(.33, .28, .23), step(.01, mlDull)) * .55, mlSkyC,")
rep("mlFluff + ntEarth + '/*WALLS*/'}","mlFluff + ntEarth + '/*WALLS*/' + bcSoot}")
rep("const mlEnd = ground => `","const bcSoot = ` if (mlDull > .01) { a = mix(a, vec3(dot(a, vec3(.42, .42, .16))) * vec3(1.12, .97, .86), mlDull * smoothstep(.05, .30, a.r - a.g)); a *= mix(1., .55 + .62 * texture2D(mlGrain, vec2(vMlP.x + vMlP.z, vMlP.y) * .031).r, mlDull * smoothstep(2.2, 5., vMlP.y)); }`; // smoke and soot on the bricks and house fronts\nconst mlEnd = ground => `")
rep("+ mlSunC * .05) * (1. - ML_LOW * low);","+ mlSunC * .05) * (1. - ML_LOW * low * (1. - shIn)) * room;")
rep("* smoothstep(-.4, .5, n.y + .4);              // what faces","* smoothstep(-.4, .5, n.y + .4) * room;              // what faces")
rep("${ground === 'kit' ? beShine : ''}","${ground === 'kit' ? beShine : ground ? '' : '/*SHINE*/'}")
rep("const cars = [stuka.mesh, ","const cars = [lead.g, tank.g, wreck.g, ...(bcShade || []).map(b => b.s), stuka.mesh, ")
rep("(p === ML_PLACES.seelow ? 5 : 8)","5")
rep("const mlWhere = () => mapMode === 'city' && beOn ? ML_PLACES.seelow : null;","const mlWhere = () => mapMode === 'city' && beOn ? ML_PLACES.seelow : mapMode === 'push' && bcOn ? (bcNight ? ML_PLACES.bridge : ML_PLACES.push) : null;")
rep("mlMakeSky(s.clouds, p); beWater(true);","mlMakeSky(s.clouds, p); beWater(p === ML_PLACES.seelow); mlU.shOn.value = 0; mlU.mlDull.value = p === ML_PLACES.seelow ? 0 : BT.dull; if (p !== ML_PLACES.seelow) bcWater(); for (const g of snGlows.splice(0)) scene.remove(g);")
rep("  for (const f of CITY_FIRES) if (f[3] > 3.4) snGlows","  if (p === ML_PLACES.seelow) for (const f of CITY_FIRES) if (f[3] > 3.4) snGlows")
rep("mlLeave() { mlPlace = null;","mlLeave() { mlPlace = null; mlU.shOn.value = 0;")
rep("  beLight(dt);\n","  if (p === ML_PLACES.seelow) beLight(dt); else bcLight(dt);\n")
rep("snLamp(dt); snEmbers(dt); snOrder(); }","snLamp(dt); snEmbers(dt); if (mlPlace === ML_PLACES.seelow) snOrder(); else bcAfter(); }")
rep("beOn && mapMode === 'city' ? SN.flareHeight : 120","(beOn && mapMode === 'city') || (bcOn && mapMode === 'push') ? SN.flareHeight : 120")
rep("const gkHash = (x, z) =>",js+"const gkHash = (x, z) =>")
# the street and the flats
rep("  // 1. the street (x -8..8,","  if (bcOn) { bcStreetMats(); for (const l of [stucco, floor, wood, burnt]) l.push(tf(new THREE.BoxGeometry(0.1, 0.1, 0.1), 0, -9, 0)); }\n  // 1. the street (x -8..8,")
rep("  burnt.push(tf(new THREE.BoxGeometry(1.8, 1.0, 4.2), 6,","  if (!bcOn) burnt.push(tf(new THREE.BoxGeometry(1.8, 1.0, 4.2), 6,")
rep("for (const y of [0.22, 0.64]) rub.push(tf(new THREE.BoxGeometry(0.85, 0.42, 0.5), bx, y, bz, 0, a, 0)); cellsRect(bx - 0.4, bx + 0.4, bz - 0.4, bz + 0.4, 3); } };\n  bags(STREET_NEST","if (bcOn) for (let q = 0; q < 3; q++) { const e = a + (q % 2) * (to - from) / 12, R = r + rand(-0.04, 0.04); if (q % 2 && k === 6) continue; sacks.push(tf(ntBag().scale(rand(0.86, 0.95), 0.92, 1), cx + Math.cos(e) * R, 0.16 + q * 0.29, cz - Math.sin(e) * R, rand(-0.05, 0.05), e + Math.PI / 2 + rand(-0.08, 0.08), rand(-0.05, 0.05))); }\n    else for (const y of [0.22, 0.64]) rub.push(tf(new THREE.BoxGeometry(0.85, 0.42, 0.5), bx, y, bz, 0, a, 0)); cellsRect(bx - 0.4, bx + 0.4, bz - 0.4, bz + 0.4, 3); } };\n  bags(STREET_NEST")
rep("  const bags = (cx, cz, r, from = Math.PI, to = 2 * Math.PI) => { for (let k = 0; k <= 6; k++) { const a = from + k / 6 * (to - from), bx = cx + Math.cos(a) * r, bz = cz - Math.sin(a) * r; if (bcOn)","  const sacks = [], bags = (cx, cz, r, from = Math.PI, to = 2 * Math.PI) => { for (let k = 0; k <= 6; k++) { const a = from + k / 6 * (to - from), bx = cx + Math.cos(a) * r, bz = cz - Math.sin(a) * r; if (bcOn)")
rep("const barMesh = new THREE.Mesh(mergeColored(bar), tColorMat);","const barMesh = new THREE.Mesh(bcOn ? bcBarricade() : mergeColored(bar), tColorMat); if (bcOn) barMesh.userData.painted = true;")
rep("  const wall = (list, x0, x1, z0, z1, h = CEIL) => { list.push(","  const wall = (list, x0, x1, z0, z1, h = CEIL) => { if (!bcOn) list.push(")
rep("  stucco2.push(tf(new THREE.BoxGeometry(HX1 - HX0 + 4, 14, HZ1 - HZ0 + 1), (HX0 + HX1) / 2 - 2, CEIL + 7, (HZ0 + HZ1) / 2)); // the floors above\n  floor.push(","  if (bcOn) for (let k = 0; k < 4; k++) { const z = HZ1 - 5.5 - k * 11, h = rand(11, 14); flatSpots.push(spot(pick(['block_a', 'block_b']), -16, CEIL + 0.3, z, pick([0, Math.PI]), 1, h / 13, 11 / 12)); flats.push(tf(new THREE.BoxGeometry(16, h, 11), -16, CEIL + 0.3 + h / 2, z)); }\n  else stucco2.push(tf(new THREE.BoxGeometry(HX1 - HX0 + 4, 14, HZ1 - HZ0 + 1), (HX0 + HX1) / 2 - 2, CEIL + 7, (HZ0 + HZ1) / 2)); // the floors above\n  if (!bcOn) floor.push(")
rep("  for (const z of [HOUSE_DOOR, HOUSE_EXIT]) wood.push(","  if (!bcOn) for (const z of [HOUSE_DOOR, HOUSE_EXIT]) wood.push(")
rep("CEIL / 2, W.z), lambert('#8a8274')); G.add(m); wallMeshes.push(m);","CEIL / 2, W.z), bcOn ? bcWallMat() : lambert('#8a8274')); if (bcOn) { m.userData.painted = true; const P = [], T = bcTools(P); T.B(1.6, 0.95, 0.05, -14.25, 1.6, W.z + 0.52, '#4a3420'); T.B(1.4, 0.75, 0.06, -14.25, 1.6, W.z + 0.525, '#6d7466'); T.B(1.4, 0.3, 0.062, -14.25, 1.38, W.z + 0.526, '#4d5a3e'); T.B(0.5, 0.2, 0.064, -14.0, 1.6, W.z + 0.527, '#8f8a78'); const pic = new THREE.Mesh(mergeColored(P), tColorMat); pic.userData.painted = true; m.add(pic); } G.add(m); wallMeshes.push(m); // (the picture goes with the wall)")
rep("    wood.push(tf(new THREE.BoxGeometry(1.6, 0.9, 0.05), (WALL_HOLE.x0","    if (!bcOn) wood.push(tf(new THREE.BoxGeometry(1.6, 0.9, 0.05), (WALL_HOLE.x0"); rep("1.6, W.z + 0.53)); floor.push(","1.6, W.z + 0.53)); if (!bcOn) floor.push(")
rep("[-12, -135, 1, 1]]) { wood.push(tf(","[-12, -135, 1, 1]]) { if (!bcOn) wood.push(tf(")
rep("  // 3. the riverside (x -40..40,","  if (bcOn) bcHouse(G);\n  // 3. the riverside (x -40..40,")
rep("    stucco.push(tf(new THREE.BoxGeometry(30, 16, 12), sx * 40, 8, -160)); stone.push(","    if (bcOn) for (const x of [32.5, 47.5]) { flatSpots.push(spot(pick(['block_a', 'block_b']), sx * x, 0, -160, pick([0, Math.PI]), 15 / 16, 16 / 13, 1)); flats.push(tf(new THREE.BoxGeometry(15, 16, 12), sx * x, 8, -160)); }\n    else stucco.push(tf(new THREE.BoxGeometry(30, 16, 12), sx * 40, 8, -160)); if (!bcOn) stone.push(")
rep("new THREE.MeshLambertMaterial({ color: '#1c262a', emissive: '#0a1012' }));","new THREE.MeshLambertMaterial({ color: '#1c262a', emissive: '#0a1012' })); bcSea = water;")
rep("new THREE.PlaneGeometry(900, FAR_QUAY_Z - QUAY_Z)","new THREE.PlaneGeometry(900, QUAY_Z - FAR_QUAY_Z)") # (it was made upside down, so the river was never seen)
rep("    stone.push(tf(new THREE.BoxGeometry(0.6, 1.0, FAR_QUAY_Z - QUAY_Z - 0.1), sx * (BRIDGE_X + 0.6), 0.5, (QUAY_Z + FAR_QUAY_Z) / 2));\n    for (let z = QUAY_Z - 4; z > FAR_QUAY_Z; z -= 14) metal.push(","    if (bcOn && sx < 0) for (const [a, b] of [[QUAY_Z, CRATER.z1 + 0.8], [CRATER.z0 - 0.6, FAR_QUAY_Z]]) stone.push(tf(new THREE.BoxGeometry(0.6, 1.0, a - b), sx * (BRIDGE_X + 0.6), 0.5, (a + b) / 2)); // (torn away beside the hole)\n    else stone.push(tf(new THREE.BoxGeometry(0.6, 1.0, QUAY_Z - FAR_QUAY_Z - 0.1), sx * (BRIDGE_X + 0.6), 0.5, (QUAY_Z + FAR_QUAY_Z) / 2));\n    if (!bcOn) for (let z = QUAY_Z - 4; z > FAR_QUAY_Z; z -= 14) metal.push(")
rep("[1.6, BRIDGE_X]]) { rub.push(tf(","[1.6, BRIDGE_X]]) { if (bcOn) bcSacks(sacks, a, b, -195, 1.0); else rub.push(tf("); rep("[4.6, BRIDGE_X]]) { rub.push(tf(","[4.6, BRIDGE_X]]) { if (bcOn) bcSacks(sacks, a, b, -251, 1.1); else rub.push(tf(")
rep("  burnt.push(tf(new THREE.BoxGeometry(3, 2.6, 8.5), -3.6,","  if (!bcOn) burnt.push(tf(new THREE.BoxGeometry(3, 2.6, 8.5), -3.6,"); rep("  burnt.push(tf(new THREE.BoxGeometry(1.8, 1.1, 4), 4,","  if (!bcOn) burnt.push(tf(new THREE.BoxGeometry(1.8, 1.1, 4), 4,")
rep("  for (let k = 0; k < 7; k++) rub.push(tf(new THREE.DodecahedronGeometry(0.6, 0), CRATER.x0","  for (let k = 0; k < (bcOn ? 1 : 7); k++) rub.push(tf(new THREE.DodecahedronGeometry(0.6, 0), CRATER.x0")
rep("  const mats = { stucco: lambert('#8a8274'), stucco2: lambert('#7a7268'), stone: lambert('#6e6a62'),","  if (bcOn) { bcStreet(G); const m = new THREE.Mesh(mergeGeos(sacks), lambert('#5c574b')); m.userData.painted = true; G.add(m); }\n  const mats = { stucco: bcOn ? bcWallMat() : lambert('#8a8274'), stucco2: bcOn ? bcWallMat() : lambert('#7a7268'), stone: bcOn ? bcWallMat() : lambert('#6e6a62'),")
rep("reich.rotation.y = -0.5; G.add(reich);","reich.rotation.y = -0.5; G.add(reich); if (bcOn) bcReich = reich;")
rep("rand(-350, 50)); G.add(sm); }","rand(-350, 50)); G.add(sm); if (bcOn) bcSmokes.push(sm); }")
rep("const barricadeRuin = new THREE.Mesh(mergeGeos(","const barricadeRuin = bcOn ? new THREE.Mesh(bcRuin(), tColorMat) : new THREE.Mesh(mergeGeos(")
rep("barricadeRuin.visible = false; pushGroup.add(barricadeRuin);","barricadeRuin.visible = false; if (bcOn) barricadeRuin.userData.painted = true; pushGroup.add(barricadeRuin);")
rep("barricadeRuin.visible = !show; }","if (barricadeRuin.visible === show) mlKey = ''; barricadeRuin.visible = !show; }")
rep("'stalingrad', flatSpots, { cell: 40,","'stalingrad', bcOn ? flatSpots.sort((a, b) => b.m.elements[14] - a.m.elements[14]) : flatSpots, { cell: bcOn ? 20 : 40,") # (nearest first, in small groups: whatever a house hides costs nothing)
# the tanks
rep("hull = new THREE.Mesh(t34Geo, tColorMat), turret = new THREE.Mesh(t34TurretGeo, tColorMat);\n  g.add(hull, turret); turret.position.set(0, 1.85, 0.2); g.rotation.y = Math.PI; g.visible = false;","hull = new THREE.Mesh(t34Geo, bcOn ? bcTankMat(0, 0) : tColorMat), turret = new THREE.Mesh(t34TurretGeo, bcOn ? bcTankMat(1, 0) : tColorMat);\n  g.add(hull, turret); turret.position.set(0, 1.85, 0.2); g.rotation.y = Math.PI; g.visible = false; if (bcOn) hull.userData.painted = turret.userData.painted = true;")
rep("const star = new THREE.Mesh(new THREE.CircleGeometry(0.25, 5), new THREE.MeshBasicMaterial({ color: '#b02020' })); star.position.set(1.0, 0.4, 0); star.rotation.y = Math.PI / 2; turret.add(star);","if (bcOn) [hull.geometry, turret.geometry] = bcShapes || (bcShapes = bcT34());\n  const star = new THREE.Mesh(new THREE.CircleGeometry(bcOn ? 0.17 : 0.25, 5), new THREE.MeshBasicMaterial({ color: bcOn ? '#7a2420' : '#b02020' })); star.position.set(bcOn ? 0.965 : 1.0, bcOn ? 0.22 : 0.4, 0); star.rotation.set(bcOn ? -0.36 : 0, Math.PI / 2, 0, 'YXZ'); turret.add(star);")
rep("function makeT34() {","let bcShapes = null;\nfunction makeT34() {")
rep("function setBurnt(t, burnt) { t.hull.material = t.turret.material = burnt ? burntT34 : tColorMat;","function setBurnt(t, burnt) { if (bcOn) { t.hull.material = bcTankMat(0, burnt); t.turret.material = bcTankMat(1, burnt); } else t.hull.material = t.turret.material = burnt ? burntT34 : tColorMat;")
# day and night
rep("function setStreetLight(night) {\n  { const k = night ?","function setStreetLight(night) {\n  bcNight = night; { const k = night && !bcOn ?")
open(F,'w',encoding='utf-8',newline='').write(s);print('berlin city ok')
