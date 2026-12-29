# step 4 of the Berlin upgrade, after berlin_city.py: Part 3, the Reichstag (berlin_reichstag.js): shelled front, burnt halls, the roof at night over the burning city.
#   python3 berlin_reichstag.py [berlin.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'berlin.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'bcWallCode' in s and 'rkOn' not in s,'run berlin_city.py first, and this only once'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
js=open(os.path.join(H,'berlin_reichstag.js'),encoding='utf-8').read()
# settings
rep("the light (light). For now in Parts 1 and 2","the light (light)"); rep("(Parts 2 and 3 keep their own light for now.)","(Parts 2 and 3 have their own settings further down.)")
rep("    wind: 0.6, dirt: 1.0,  // mud and crumbs","""    reichstag: {           // Part 3: the Reichstag
      on: true,            // false = the old grey square, plain halls and roof
      brightness: 0.86,    // the whole picture out on the square
      rooms: 2.3,          // brighter picture while you are inside
      sun: 3.0, sunColor: [1.0, 0.78, 0.53], // the afternoon sun through the smoke
      sunHeight: 34,       // degrees above the horizon
      sunSide: 128,        // where it stands: 0 = behind the Reichstag, 90 = left, 180 = behind you
      sky: 0.55,           // the soft light from the sky
      haze: 0.0052, clouds: 0.66, // smoke in the air and overhead
      beams: 1,            // light you can see falling into the dusty halls (0 = none)
      dull: 0.95,          // soot over bricks and house fronts (0 = bright)
      night: 1.35,         // the whole picture on the roof that night
      moon: 0.34, nightSky: 1, // the little light there is besides the fires
      nightHaze: 0.0045,
      guns: 1,             // flashes of far-off guns on the smoke at night (0 = none)
    },
    wind: 0.6, dirt: 1.0,  // mud and crumbs""")
# the light: any house can be "inside" now, not only the flats
rep("mlDull: { value: 0 }, shOn: { value: 0 },","mlDull: { value: 0 }, mlNight: { value: 0 }, mlGrime: { value: 0 }, shB: { value: new THREE.Vector4() }, shP: { value: new THREE.Vector4(0, 0, 1, 1) }, shY: { value: 0 }, shOn: { value: 0 },")
rep("  uniform float shOn, mlDull; uniform","  uniform float shOn, mlDull, mlNight, mlGrime, shY; uniform vec4 shB, shP; uniform")
rep("if (q.x < -8.42 && q.x > -20.05 && q.z < -94.95 && q.z > -139.05 && q.y < 3.25) { // inside the flats: light","if (q.x > shB.x && q.x < shB.y && q.z > shB.z && q.z < shB.w && q.y < shY) { // inside a house: light")
rep("vec2((vMlP.x + vMlN.x * .3 + 21.) / 14., (vMlP.z + vMlN.z * .3 + 140.) / 46.)","(vMlP.xz + vMlN.xz * .3 - shP.xy) / shP.zw")
rep("u.shRoom.value = bcPlan;","u.shRoom.value = bcPlan; u.shB.value.set(-20.05, -8.42, -139.05, -94.95); u.shP.value.set(-21, -140, 14, 46); u.shY.value = 3.25;")
rep("(bcNight ? ML_PLACES.bridge : ML_PLACES.push) : null;","(bcNight ? ML_PLACES.bridge : ML_PLACES.push) : mapMode === 'house' && rkOn ? (bcNight ? ML_PLACES.roof : ML_PLACES.square) : null;")
rep("beLight(dt); else bcLight(dt);","beLight(dt); else if (mapMode === 'house') rkLight(dt); else bcLight(dt);")
rep("snOrder(); else bcAfter(); }","snOrder(); else if (mapMode === 'house') rkAfter(); else bcAfter(); }")
rep("(bcOn && mapMode === 'push') ? SN.flareHeight","(bcOn && mapMode === 'push') || (rkOn && mapMode === 'house') ? SN.flareHeight")
rep("for (const f of groundFires) { const d =","for (const f of groundFires) { if (mapMode === 'house' && Math.abs(f.p.y + 1.2 - camera.position.y) > 3.2) continue; const d =") # (not a fire on another floor)
rep("snAt.y = 0.6; if (Math","const y0 = pFloorY(); snAt.y = y0 + 0.6; if (Math"); rep("snAt.copy(camera.position).setY(0.6);","snAt.copy(camera.position).setY(y0 + 0.6);")
rep("const put = (x, z, tall) => { if (n > 40 ||","const put = (x, z, tall) => { if (n > 40 || inHouse(x, z) ||")
rep("const gkHash = (x, z) =>",js+"const gkHash = (x, z) =>")
rep("const bcSoot = ` if (mlDull","const bcSoot = ` if (mlGrime > .01) { float g = texture2D(mlGrain, vec2(vMlP.x + vMlP.z, vMlP.y) * .11).r, l = dot(a, vec3(.33)); a = mix(a, mix(vec3(l), a, .62) * vec3(.72, .67, .60) * (.42 + .62 * g), mlGrime * smoothstep(.24, .42, l) * (1. - leaf)); a = mix(a, vec3(l) * vec3(1.16, .96, .84), .62 * mlGrime * smoothstep(.54, .44, a.b / max(a.r, .02)) * step(a.g, a.r * .8)); a *= mix(1., mix(.55, 1., smoothstep(-.3, 1.6, vMlP.y + (g - .73) * 3.)), mlGrime * step(abs(n.y), .5)); }  if (mlDull") # walls on the square: smoke, damp and dust
rep("replace('/*WALLS*/', code)","replace('mlGrime > .01', 'false').replace('/*WALLS*/', code)")
rep("mlLeave() { mlPlace = null;","mlLeave() { mlPlace = null; mlU.mlGrime.value = 0;"); rep("mlU.mlDull.value = p === ML_PLACES.seelow ? 0 : BT.dull;","mlU.mlDull.value = p === ML_PLACES.seelow ? 0 : BT.dull; mlU.mlGrime.value = 0;")
rep("vec4(p + n * mix(.08, .25, leaf), 1.)","vec4(p + n * mix(mlWH.x > 210. ? .16 : .08, .25, leaf), 1.)") # (a wider shadow picture needs a little more room)
rep("dot(n, f) > (mlFlW > 100. ? -leaf * 9. - .001 : -.05)) {","dot(n, f) > (mlFlW > 100. ? -leaf * 9. - .001 : -.05) && (mlFlW > 100. || pow(max(1. - fd / mlFlW, 0.), 1.4) / (1. + fd * fd * mlFlQ) > .006)) {") # (a fire too far off to see on this wall: skip its shadows)
rep("  float mlShade(vec3 p, vec3 n, float leaf) {","  float mlIn = 0.;\n  float mlShade(vec3 p, vec3 n, float leaf) {"); rep("if (hits > 2.5 && gap * 120. < 2.) return","if (hits > 2.5 && (gap * 120. < 2. || mlIn > .5)) return"); rep("shIn = 1.; room =","shIn = 1.; mlIn = step(200., mlWH.x); room =") # (deep inside a big building: three looks are enough)
rep("clamp(.035 + gap * .014, .035, .28)","clamp(.035 + gap * .014, .035, mix(.28, .12, mlIn))")
# the square
rep("colours: { grassLo: [0.13, 0.12, 0.105],","colours: rkOn ? { grassLo: [0.20, 0.18, 0.15], grassHi: [0.31, 0.285, 0.235], tintA: [0.96, 0.97, 1], tintB: [1.04, 1.02, 0.97], earthLo: [0.17, 0.148, 0.125], earthHi: [0.32, 0.28, 0.23], bladeLo: [0.21, 0.195, 0.13], bladeHi: [0.40, 0.365, 0.25] } : { grassLo: [0.13, 0.12, 0.105],")
rep("rotateX(-Math.PI / 2), lambert('#332e28')))","rotateX(-Math.PI / 2), rkOn ? rkEarth() : lambert('#332e28')))")
rep("for (let k = 0; k < 30; k++) jagged(","for (let k = 0; k < (rkOn ? 0 : 30); k++) jagged(")
rep("const tk = new THREE.Mesh(t34Geo, burntT34);","const TK = rkOn && bcOn ? bcShapes || (bcShapes = bcT34()) : [t34Geo, t34TurretGeo], tk = new THREE.Mesh(TK[0], rkOn && bcOn ? bcTankMat(0, 1) : burntT34); if (rkOn) tk.userData.painted = true;")
rep("const tt = new THREE.Mesh(t34TurretGeo, burntT34);","const tt = new THREE.Mesh(TK[1], rkOn && bcOn ? bcTankMat(1, 1) : burntT34); if (rkOn) tt.userData.painted = true;")
rep("if (list === ruins) blocks.push(","if (rkOn && list === ruins && d > 14) { const a = Math.max(1, Math.round(w / 16)), b = Math.max(1, Math.round(d / 12)); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) blocks.push(spot(pick(['block_a', 'block_b']), x - w / 2 + (i + 0.5) * w / a, 0, z - d / 2 + (j + 0.5) * d / b, pick([0, Math.PI]), w / a / 16, h / 13 * rand(0.75, 1.05), d / b / 12)); } else if (list === ruins) blocks.push(") # (no stretched bricks)
rep("    heaps.push(spot('rubble', x, 0, z, rand(-0.15, 0.15),","    RK_PILES.push([x, z, r]); heaps.push(spot('rubble', x, 0, z, rand(-0.15, 0.15),")
# the building
rep("    wallX(-0.5, -RX, RX, roof ? [] : front, y0, h, 1, stone); ","    if (rkOn && !roof) rkGaps(front, f);\n    wallX(-0.5, -RX, RX, roof ? [] : front, y0, h, 1, stone); ")
rep("lambert('#6a4a3a')); doorBricks.position","rkOn ? rkBricks() : lambert('#6a4a3a')); if (rkOn) doorBricks.userData.painted = true; doorBricks.position")
rep("g.fillStyle = '#6a6256'; g.fillRect(0, 0, 1024, 64); g.fillStyle = '#2a2622';","if (!rkOn) { g.fillStyle = '#6a6256'; g.fillRect(0, 0, 1024, 64); } g.fillStyle = '#2a2622';")
rep("new THREE.MeshLambertMaterial({ map: tx })); pl.position","new THREE.MeshLambertMaterial({ map: tx, transparent: rkOn })); if (rkOn) pl.userData.painted = true; pl.position")
rep("const stm = new THREE.Mesh(st, tColorMat);","const stm = new THREE.Mesh(rkOn ? rkStatue() : st, rkOn ? rkBronze() : tColorMat); if (rkOn) stm.userData.painted = true;")
rep("  for (let k = 0; k < 12; k++) { const sp = glowSprite('#ff7a2a',","  if (rkOn) rkBuild(G, { stone, inner, slabs, rub, bags, wood, dark, iron, water, glass, panes, shafts, cols });\n  for (let k = 0; k < (rkOn ? 0 : 12); k++) { const sp = glowSprite('#ff7a2a',")
rep("cellsRect(x, x + 1, RZ + 1, -17, v);\n}","cellsRect(x, x + 1, RZ + 1, -17, v);\n  rkCells(v);\n}")
rep("if (doorBricks) doorBricks.visible = !open; }","if (doorBricks) { if (doorBricks.visible === open) mlKey = ''; doorBricks.visible = !open; } }")
# the flag
rep("new THREE.PlaneGeometry(1.7, 1.1, 8, 1), new THREE.MeshLambertMaterial({ color: '#b3171b', side: THREE.DoubleSide }));","rkOn ? rkFlagGeo() : new THREE.PlaneGeometry(1.7, 1.1, 8, 1), rkOn ? rkFlagMat() : new THREE.MeshLambertMaterial({ color: '#b3171b', side: THREE.DoubleSide }));")
rep("  const p = flag.cloth.geometry.attributes.position, b = flag.base;","  if (rkOn) return rkWave();\n  const p = flag.cloth.geometry.attributes.position, b = flag.base;",2 if s.count("  const p = flag.cloth.geometry.attributes.position, b = flag.base;")==2 else 1)
open(F,'w',encoding='utf-8',newline='').write(s);print('berlin reichstag ok')
