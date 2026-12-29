# step after stalingrad_house.py: Part 3 of Stalingrad, the last push (stalingrad_snow.js): winter sun, drifts, tracks, the department store, the torch.
#   python3 stalingrad_snow.py [stalingrad.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'stalingrad.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'SH_SKY' in s and 'swSnowCode' not in s,'run stalingrad_house.py first, and this only once'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
js=open(os.path.join(H,'stalingrad_snow.js'),encoding='utf-8').read()
# settings
rep("the light (light). For now in Parts 1 and 2","the light (light), in all three parts"); rep("(Parts 2 and 3 keep their own light for now.)","(Part 1: volga, Part 2: square, Part 3: snow.)")
rep("    wind: 0.6, dirt: 1.0,","""    snow: {                // Part 3: the last push, in January
      on: true,            // false = the old grey light, flat snow and empty rooms
      brightness: 0.66,    // the whole picture
      store: 1.9,          // brighter picture inside the department store
      eyes: 0.35,          // how much your eyes open up in the shade
      sun: 3.0, sunColor: [1.0, 0.72, 0.44],  // the pale winter sun
      sunHeight: 17,       // degrees above the horizon
      sunSide: 118,        // where it stands: 0 = ahead of you down the street, 90 = left, 180 = behind you
      sky: 0.50, skyColor: [0.62, 0.80, 1.18], // the soft light from the sky: the blue in the shade
      haze: 0.0078, clouds: 0.70,              // smoky frost in the air, and how much smoke and cloud is overhead
      drifts: 0.75,        // height of the snow blown against the walls (0 = none)
      prints: true,        // footprints and tank tracks
      beams: 1,            // sunlight you can see in the dusty air of the store (0 = none)
      torch: 7,            // brightness of your torch in the basement
      candles: 0.9,        // brightness of the candles down there
      basement: 0.045,     // light that finds its way into every corner of the basement (0 = pitch dark)
    },
    wind: 0.6, dirt: 1.0,""")
# the light
rep("shOn: { value: 0 },","shOn: { value: 0 }, mlFlK: { value: 0 }, mlFlD: { value: V(0, 0, -1) },")
rep("  uniform float shOn; uniform sampler2D shRoom;","  uniform float mlFlK; uniform vec3 mlFlD; varying float vSwI; uniform float shOn; uniform sampler2D shRoom;")
rep("sh.uniforms.mlSway = {","sh.uniforms.swTop = { value: mat && mat.userData.swTop ? 1 : 0 }; sh.uniforms.mlSway = {")
rep("\\nvarying vec3 vMlP, vMlN;' + ntSwayHead","\\nvarying vec3 vMlP, vMlN; varying float vSwI; uniform float swTop;' + ntSwayHead")
rep("    vec4 mlP = vec4(transformed, 1.);\n    #ifdef USE_INSTANCING\n","    vec4 mlP = vec4(transformed, 1.); vSwI = swTop;\n    #ifdef USE_INSTANCING\n      vSwI = 1.;\n")
rep("    if (shOn > .5) { vec3 q = vMlP + normalize(vMlN) * .05; if (","""    if (shOn > 1.5) { vec3 q = vMlP + normalize(vMlN) * .05; bool down = q.z < -212.; if (down || (abs(q.x) < 18. && q.z < -177.9 && q.z > -205.9 && q.y < 4.1)) { // Part 3: inside the store or the basement
      vec2 r = texture2D(shRoom, vec2((vMlP.x + vMlN.x * .4 + 20.) / 40., (vMlP.z + vMlN.z * .4 + 252.) / 76.)).rg; r *= r; shIn = 1.; float up = mix(1., .6, step(vMlN.y, -.5)); room = down ? up : (.06 + 1.3 * r.r) * up; lamp = shLamp * r.g * mix(1., .7, step(vMlN.y, -.5)) + (down ? vec3(0.) : mlSunC * .07 * r.r); } }
    else if (shOn > .5) { vec3 q = vMlP + normalize(vMlN) * .05; if (""")
rep("mlFluff + ntEarth + '/*WALLS*/'","mlFluff + ntEarth + '/*WALLS*/' + swTopCode")
rep("* (mlFlR < .5 ? room : 1.) *","* (mlFlR < .5 && mlFlK < .5 ? room : 1.) * (mlFlK < .5 ? 1. : .015 + .22 * smoothstep(.76, .92, dot(-f, mlFlD)) + .765 * smoothstep(.915, .98, dot(-f, mlFlD))) *")
rep(": mapMode === 'house' && shOn ? ML_PLACES.square : null;",": mapMode === 'house' && shOn ? ML_PLACES.square : mapMode === 'push' && swOn ? ML_PLACES.push : null;")
rep("  if (p === ML_PLACES.square) shLight(dt);\n","  if (p === ML_PLACES.square) shLight(dt); else if (p === ML_PLACES.push) swLight();\n")
rep("snOrder(); else shAfter(dt);","snOrder(); else if (mlPlace === ML_PLACES.push) swAfter(); else shAfter(dt);")
rep("(o.isPoints || (o.isSprite","((o.isPoints && o !== snow) || (o.isSprite")
rep("mlU.shOn.value = 0; mlU.mlHzD.value.set(0, 0, -1); for","mlU.shOn.value = 0; mlU.mlFlK.value = 0; swDown = null; mlU.mlHzD.value.set(0, 0, -1); for")
rep("const cars = [...tanks.map","const cars = [t34.g, swPrints, swTrack, swBeams, ...tanks.map")
rep("mlU.shRoom.value = t;\n","shPlan = t;\n"); rep("if (!u.shRoom.value) shRoomLight();","if (!shPlan) shRoomLight(); u.shRoom.value = shPlan;")
# the moving-shadow light: its drawing part gets a name, so the torch can use it too
rep("function snLamp(dt) {\n","function snLamp(dt) {\n  if (swTorch()) return;\n")
rep("  snCam.lookAt(snAt); snCam.updateProjectionMatrix(); snCam.updateMatrixWorld(); mlU.mlFlM","  snDraw();\n}\nfunction snMarkAll() { snMark = 1; SNMARKBODY }\nfunction snDraw() { // draws what the light sees: whatever is behind that is in its shadow\n  if (snMark <= 0) snMarkAll();\n  snCam.lookAt(snAt); snCam.updateProjectionMatrix(); snCam.updateMatrixWorld(); mlU.mlFlM")
a="  if ((snMark -= dt) <= 0) { snMark = 1; ";i=s.index(a);j=s.index("\n",i);line=s[i:j];k=line.index(" } // what throws shadows");body=line[len(a):k]
s=s[:i]+"  if ((snMark -= dt) <= 0) snMarkAll(); // what throws shadows"+s[j:];rep("SNMARKBODY",body)
rep("  if (!snRT) { const n = mlTouch ? 640 : 1024;","  if (!snRT) snMakeRT();\n  SNREST"); i=s.index("  SNREST");j=s.index("\n",i);line=s[i+8:j];assert line.rstrip().endswith("}"),line[-80:]
mk=line.rstrip()[:-1].strip();s=s[:i]+s[j+1:];rep("function snMarkAll()","function snMakeRT() { const n = mlTouch ? 640 : 1024; "+mk+" }\nfunction snMarkAll()"); rep("  if (snMark <= 0) snMarkAll();\n","  if (!snRT) snMakeRT(); if (snMark <= 0) snMarkAll();\n")
rep("const gkHash = (x, z) =>",js+"const gkHash = (x, z) =>")
# the street, the square, the store, the basement
rep("wood.push(tf(new THREE.BoxGeometry(b - a, 1, 0.8), (a + b) / 2, 0.5, z)); cellsRect(a, b, z - 0.5, z + 0.5, 3); }","if (!swOn) wood.push(tf(new THREE.BoxGeometry(b - a, 1, 0.8), (a + b) / 2, 0.5, z)); cellsRect(a, b, z - 0.5, z + 0.5, 3); }")
rep("[-11, -244], [13, -240]]) wood.push(","[-11, -244], [13, -240]]) if (!swOn) wood.push(")
rep("  wood.push(tf(new THREE.BoxGeometry(2.2, 0.8, 1.2), -13, 0.4, -239.5));","  if (!swOn) wood.push(tf(new THREE.BoxGeometry(2.2, 0.8, 1.2), -13, 0.4, -239.5));")
rep("  caps.push(tf(new THREE.BoxGeometry(1.6, 0.02, 1), -13, 0.82, -239.5));","  if (!swOn) caps.push(tf(new THREE.BoxGeometry(1.6, 0.02, 1), -13, 0.82, -239.5));")
rep("  const snowMat = lambert('#e4e6ea');","  const snowMat = swOn ? swSnowMat() : lambert('#e4e6ea');")
rep("new THREE.Mesh(mergeGeos(walls), lambert('#7a7268')),\n","new THREE.Mesh(mergeGeos(walls), swOn ? swWallMat() : lambert('#7a7268')),\n")
rep("G.add(SK3.sheet(-400, 400, -500, 300, 0, lambert('#c9ccd2'))); SK3.bowls(G);","G.add(SK3.sheet(-400, 400, -500, 300, 0, swOn ? swSnowMat() : lambert('#c9ccd2'))); SK3.bowls(G); if (swOn) { swDrifts(G); swFurnish(G); }")
rep("  if (mat.userData.painted) return; // (a colour","  if (swOn && (mat === swSnowM || mat === swWallM)) return;\n  if (mat.userData.painted) return; // (a colour")
# flakes: soft, blown a little, and none indoors
rep("new THREE.PointsMaterial({ color: '#ffffff', size: 0.09, transparent: true, opacity: 0.85, depthWrite: false })","new THREE.PointsMaterial(swOn ? { color: '#e9edf2', size: 0.11, map: SOFT, transparent: true, opacity: 0.9, depthWrite: false } : { color: '#ffffff', size: 0.09, transparent: true, opacity: 0.85, depthWrite: false })")
rep("    if (snowPos[k + 1] < 0) {","    if (snowPos[k + 1] < 0 || (swOn && snowPos[k + 1] < 4.2 && swInStore(snowPos[k], snowPos[k + 2]))) {")
# the torch, and the T-34
rep("  torch.intensity = dark ? 2.2 : 0;","  torch.intensity = dark && !swOn ? 2.2 : 0;")
rep("t34.g.add(new THREE.Mesh(t34Geo, tColorMat), t34.turret);","const t34Hull = new THREE.Mesh(t34Geo, tColorMat); if (swOn) [t34Hull.geometry, t34.turret.geometry] = swT34Shapes(); // (the same size)\nt34.g.add(t34Hull, t34.turret);")
rep("star.position.set(1.0, 0.4, 0); star.rotation.y = Math.PI / 2;","star.position.set(swOn ? 0.93 : 1.0, 0.4, 0); star.rotation.y = Math.PI / 2; if (swOn) star.rotation.set(-0.36, Math.PI / 2, 0, 'YXZ');")
open(F,'w',encoding='utf-8',newline='').write(s);print('stalingrad snow ok')
