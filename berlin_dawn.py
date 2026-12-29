# step 2 of the Berlin upgrade, after berlin_men.py: Part 1, the Seelow Heights before dawn (berlin_dawn.js). The light itself is the finished one from Carentan, fitted the way
# stalingrad_night.py and stalingrad_house.py do it; the lamp with moving shadows and the heaps of earth come out of stalingrad_night.js.
#   python3 berlin_dawn.py [berlin.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'berlin.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'MEN_MOVES' in s and 'ML_PLACES' not in s,'run berlin_men.py first, and this only once'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
def cut(t,a,b,*changes):
    assert t.count(a)==1 and t.count(b)==1,('MISS',t.count(a),t.count(b),a[:80]); t=t[t.index(a):t.index(b)]
    for x,y in changes:
        assert t.count(x)>=1,('MISS',x[:140]); t=t.replace(x,y)
    return t
rd=lambda f:open(os.path.join(H,f),encoding='utf-8').read()
car=open(os.path.join(H,'carentan.html'),encoding='utf-8',newline='').read().replace('\r\n','\n')
def take(a,b,*changes):
    assert car.count(a)==1 and car.count(b)==1,('MISS in carentan.html',car.count(a),car.count(b),a[:80]); t=car[car.index(a):car.index(b)]
    for x,y in changes:
        assert t.count(x)>=1,('MISS in carentan.html',x[:140]); t=t.replace(x,y)
    return t
BAR="/* =====================================================================\n   "
nature=take(BAR+"WIND, UNEVEN GRASS AND DIRT",BAR+"REAL LIGHT for the counterattack",
  ("WIND, UNEVEN GRASS AND DIRT at the farm and on the counterattack field","WIND AND DIRT in Berlin"),("Settings are in CONFIG.nature.","Settings are in CONFIG.light (wind, dirt)."),
  ("const NT = CONFIG.nature; NT.live = NT.on && CONFIG.light.on;","const NT = { live: CONFIG.light.on, wind: CONFIG.light.wind, dirt: CONFIG.light.dirt, patchy: 0, grass: 0 };"),("vec3(.33, .37, .18)","vec3(.36, .33, .20)"))
light=take(BAR+"REAL LIGHT for the counterattack","/* ---------- Where the sun stands in Carentan",
  ("REAL LIGHT for the counterattack field and the farm at dawn: a low sun","REAL LIGHT for Berlin: searchlights or sun"),("(The town and the causeway at night keep their own light.)","(Parts 2 and 3 keep their own light for now.)"),
  ("float k = max(dot(d, s), 0.); return mix(mlHzA, mlHzB, .6 * pow(k, 6.));","float k = smoothstep(-.45, 1., -d.z); return mix(mlHzA, mlHzB, k * k);"),                    # the haze glows toward the burning city, not toward the moon
  ("mlFlR: { value: 0 },","mlFlR: { value: 0 }, mlFlW: { value: 420 }, mlFlQ: { value: 0 },"),("uniform float mlFlR;","uniform float mlFlR, mlFlW, mlFlQ;"),
  ("z = (d - .45) / 260.;","z = (d - (mlFlW > 100. ? .45 : .16)) / 260., soft = mlFlW > 100. ? .0011 : .0034;"),("* .0011 * sqrt","* soft * sqrt"),
  ("mlFlC * (max(dot(n, f), 0.) + leaf * .25)","mlFlC * (mlFlW > 100. ? max(dot(n, f), 0.) + leaf * .25 : smoothstep(-.05, .1, dot(n, f)) * (.32 + .68 * max(dot(n, f), 0.)))"), # (a fire is wide and glows on the smoke above it: it also reaches ground it only skims)
  ("if (mlFlC.r > .001) { vec3 f = mlFlP - vMlP; float fd = length(f); f /= fd; light +=","vec3 f = mlFlP - vMlP; float fd = length(f); f /= fd; if (mlFlC.r > .001 && fd < mlFlW * .92 && dot(n, f) > (mlFlW > 100. ? -leaf * 9. - .001 : -.05)) { light +="), # (no work where the light can't reach)
  ("quality.level === 'high' ? 8 :","quality.level === 'high' ? (p === ML_PLACES.seelow ? 5 : 8) :"),
  ("* pow(max(1. - fd / 420., 0.), 1.4); }","* pow(max(1. - fd / mlFlW, 0.), 1.4) / (1. + fd * fd * mlFlQ); }"),
  ("    vec3 c = a * light + pow(","    light += mlHzB * SN_CITY * (max(-n.z, 0.) + .25 * max(n.y, 0.)) * smoothstep(-.4, .5, n.y + .4);              // what faces the burning city takes its colour\n    vec3 c = a * light + pow("),
  (".replace('ML_LOW', ML.underThings.toFixed(2))",".replace('ML_LOW', ML.underThings.toFixed(2)).replace('SN_CITY', '1.1')"),
  ("mlSky.renderOrder = -10;","mlSky.renderOrder = 900;"),                                                                        # drawn last: only where nothing stands in front of it (faster)
  ("const cars = vehicles.map(v => v.mesh);","const cars = [stuka.mesh, ...tanks34.map(t => t.g)];"),
  ("want = p.set.brightness *","want = p.set.brightness * (film.mode === 'intro' ? 1.35 : 1) *"))

L2=[("mlHzA: { value: V() }, mlHzB: { value: V() },","mlHzA: { value: V() }, mlHzB: { value: V() }, mlHzD: { value: V(0, 0, -1) },"),
  ("  uniform vec3 mlHzA, mlHzB;","  uniform vec3 mlHzA, mlHzB, mlHzD;"),("float k = smoothstep(-.45, 1., -d.z); return","float k = smoothstep(-.45, 1., dot(d, mlHzD)); return"),
  ("mlHzB: mlU.mlHzB, zen:","mlHzB: mlU.mlHzB, mlHzD: mlU.mlHzD, beB: beBang, zen:"),("(max(-n.z, 0.) + .25 * max(n.y, 0.))","(max(dot(n, mlHzD), 0.) + .25 * max(n.y, 0.))"),
  ("${ground ? 'a *= mix(1., .74 + .36 * big + .22 * g, leaf);' + ntGround :","${ground === 'kit' ? 'a *= .62 + .62 * texture2D(map, vGr / .9).r;' : ground ? 'a *= mix(1., .74 + .36 * big + .22 * g, leaf);' + ntGround :"),
  ("float leaf = ${ground ? '(1. - dd)'","float leaf = ${ground === 'kit' ? '0.' : ground ? '(1. - dd)'"),
  ("    float nl = dot(n, mlDir),","${ground === 'kit' ? beMud.replace(/BE_MUD/g, SN.mud.toFixed(2)) : ''}\n    float nl = dot(n, mlDir),"),
  ("    c = mix(mlHaze(-eye, mlDir), c * mlExp,","${ground === 'kit' ? beShine : ''}\n    c = mix(mlHaze(-eye, mlDir), c * mlExp,"),
  ("  if (p !== mlPlace) mlGo(p);\n","  if (p !== mlPlace) mlGo(p);\n  beLight(dt);\n")]
for a,b in L2:
    assert light.count(a)==1,('MISS in the light',light.count(a),a[:120]); light=light.replace(a,b)
light=light.replace("if (distance(p, mlEye) > 70.) return","if (distance(p, mlEye) > 45.) return"); assert "> 45.) return" in light
a="sh = mlShade(vMlP, n, ${ground ? '0.' : 'leaf'})"; assert light.count(a)==1; light=light.replace(a,"sh = mlSunC.g < .004 ? 0. : mlShade(vMlP, n, ${ground ? '0.' : 'leaf'})") # (no searchlights, no sun: no long shadows to work out)
sn=rd('stalingrad_night.js'); js=rd('berlin_dawn.js')
place=cut(sn,"let mlPlace = null, mlH","// smoke over the bigger fires",("mapMode === 'city' && snOn ? ML_PLACES.volga : null","mapMode === 'city' && beOn ? ML_PLACES.seelow : null"),("snSetWater(","beWater("))
place+=cut(sn,"// smoke over the bigger fires","\n/* ---------- The river")
lamp=cut(sn,"/* ---------- One light throws moving shadows","\n/* ---------- The ravine",
  ("the green flare first, then a German flare","your red flares first, then a German flare"),("greenFlare.t > 0 ? greenFlare.light.intensity : 0","redLight.intensity"),("greenFlare.light.intensity = 0","redLight.intensity = 0"),
  ("snOrderT = 15; ","snOrderT = 15; for (const o of GK_SL.group.children) o.renderOrder = o.isInstancedMesh ? 0.96 : 0.94; "),("ML_PLACES.volga.haze","mlPlace.haze"),("ML_PLACES.volga.set","mlPlace.set"),("mlU.mlSkyC.value.r += G * 0.02 + I * 0.03; mlU.mlSkyC.value.g += G * 0.11","mlU.mlSkyC.value.r += G * 0.09 + I * 0.03; mlU.mlSkyC.value.g += G * 0.014"),("b += G * 0.035","b += G * 0.01"),
  ("mode === 'green' ? greenFlare.sp.position","mode === 'green' ? beRedAt()"),("C.setRGB(0.30, 1, 0.36).multiplyScalar(G * SN.greenFlare); mlU.mlHzA.value.x += G * 0.004; mlU.mlHzA.value.y += G * 0.018; mlU.mlHzA.value.z += G * 0.006; mlU.mlHzB.value.y += G * 0.03;","C.setRGB(1, 0.17, 0.09).multiplyScalar(G * SN.redFlares); mlU.mlHzA.value.x += G * 0.022; mlU.mlHzA.value.y += G * 0.004; mlU.mlHzA.value.z += G * 0.003; mlU.mlHzB.value.x += G * 0.03;"))
assert 'greenFlare' not in lamp and 'volga' not in lamp.replace('volgaMapObjs','')
earth="const snEarthMat = "+cut(sn,"const snEarthMat = ","function snBanks(add)")[len("const snEarthMat = "):]+cut(sn,"function snMound(","function snTruck(")
for k,t in (("place",place),("lamp",lamp),("mound",earth)):
    m="/*TAKE %s*/"%k; assert js.count(m)==1; js=js.replace(m,t)
rep("  men: {                   // how the soldiers move (men).","""  light: {                 // the light (light). For now only in Part 1
    on: true,              // false = the old light everywhere
    seelow: {              // Part 1: the Seelow Heights before dawn
      on: true,            // false = the old night, flat banks and box trenches
      brightness: 1.3,     // the whole picture
      searchlight: 0.9,    // how brightly the searchlights light the ground (looks only)
      beams: 1,            // how clearly you see the beams in the smoke (0 = none)
      smoke: 0.55,         // how much the lit smoke shortens your view
      lightHeight: 11,     // degrees above the ground the light comes from: lower = longer shadows (the sun comes up there too)
      barrage: 1,          // how strongly the barrage flashes on the sky and clouds (0 = none)
      mud: 1,              // puddles and wet mud in the valley (0 = dry)
      sky: 1,              // the soft light from the sky (1 = as made)
      sun: 2.3,            // strength of the sun once the 88 is gone
      sunriseSecs: 5,      // seconds it takes to come up
      watchSunrise: true,  // you turn round to watch it (false = you keep looking where you like)
      haze: 0.0040, clouds: 0.62,
      fire: 0.55, fireReach: 48, fireShadows: true, // the burning T-34 and the farm: brightness, metres they shine, moving shadows (off by itself on the lowest picture quality)
      flare: 0.34, flareHeight: 75, // German flares: brightness (looks only) and height
      redFlares: 2.2,      // the red flares that start the attack
    },
    wind: 0.6, dirt: 1.0,  // mud and crumbs on the earth walls (0 = clean)
    leafGlow: 0.9, underThings: 0.6, eyes: 0.4,
    shadowDetail: 4096,    // sharpness of the shadows (phones and tablets use half)
  },
  men: {                   // how the soldiers move (men).""")
rep("const gkHash = (x, z) =>",nature+"\n"+light+"\n"+js+"const gkHash = (x, z) =>")
rep("alphaTest: m.alphaTest || 0 }) });\n","alphaTest: m.alphaTest || 0 }) }); LIB[k][LIB[k].length - 1].mat.userData.piece = k; // (each piece knows what it is)\n")
rep("      sh.uniforms.earthMap = { value: gkTex(50) };","      if (ML.on) mlPatch(sh, 'kit');\n      sh.uniforms.earthMap = { value: gkTex(50) };")
rep("mound: 1, mound_far: 1,","mound: 1, mound_far: 1, mound_ruin: 1, dune: 1,")
# the ground: brighter colours, because this light darkens them
rep("  colours: { grassLo: [0.14, 0.13, 0.095], grassHi: [0.25, 0.23, 0.16], tintA: [0.97, 0.98, 1], tintB: [1.04, 1.02, 0.96], earthLo: [0.1, 0.085, 0.065], earthHi: [0.24, 0.2, 0.15], bladeLo: [0.2, 0.17, 0.11], bladeHi: [0.52, 0.46, 0.3] },",
    "  colours: beOn ? { grassLo: [0.25, 0.232, 0.178], grassHi: [0.41, 0.378, 0.285], tintA: [0.95, 0.97, 1], tintB: [1.06, 1.03, 0.95], earthLo: [0.19, 0.16, 0.125], earthHi: [0.35, 0.30, 0.24], bladeLo: [0.27, 0.23, 0.14], bladeHi: [0.58, 0.51, 0.32] } : { grassLo: [0.14, 0.13, 0.095], grassHi: [0.25, 0.23, 0.16], tintA: [0.97, 0.98, 1], tintB: [1.04, 1.02, 0.96], earthLo: [0.1, 0.085, 0.065], earthHi: [0.24, 0.2, 0.15], bladeLo: [0.2, 0.17, 0.11], bladeHi: [0.52, 0.46, 0.3] },")
rep("if (wet) c.lerp(new THREE.Color('#242018'), 0.6);\n","if (wet) c.lerp(new THREE.Color('#242018'), 0.6); if (beOn) c.multiplyScalar(1.65);\n")
# your trench
rep("    earth.push(tf(new THREE.BoxGeometry(4.6, 0.9, 1.4), x + 2.3, 0.15, TRENCH_Z - 2.4, 0.15, 0, 0));","    if (beOn) scene.add(beRidge(x, TRENCH_Z - 2.6, x + 4.6, TRENCH_Z - 2.6, 1.05, 0.66, landY)); else earth.push(tf(new THREE.BoxGeometry(4.6, 0.9, 1.4), x + 2.3, 0.15, TRENCH_Z - 2.4, 0.15, 0, 0));")
rep("  earth.push(tf(new THREE.BoxGeometry(84, 0.7, 1.6), 0, 0.1, TRENCH_Z + 2.4, -0.15, 0, 0)); // the back wall","  if (beOn) scene.add(beRidge(-42, TRENCH_Z + 2.7, 42, TRENCH_Z + 2.7, 1.1, 0.55, landY)); else earth.push(tf(new THREE.BoxGeometry(84, 0.7, 1.6), 0, 0.1, TRENCH_Z + 2.4, -0.15, 0, 0)); // the back wall")
rep("  scene.add(new THREE.Mesh(mergeGeos(earth), new THREE.MeshLambertMaterial({ color: '#3a3226', flatShading: true })), new THREE.Mesh(mergeGeos(posts), lambert('#4a3a28')));","  if (!beOn) scene.add(new THREE.Mesh(mergeGeos(earth), new THREE.MeshLambertMaterial({ color: '#3a3226', flatShading: true }))); scene.add(new THREE.Mesh(mergeGeos(posts), lambert(beOn ? '#584d40' : '#4a3a28')));")
# heaps, sandbags
rep("    junk.push([tf(new THREE.BoxGeometry(w, 0.9, 1.4), x, 0.3, z, 0.1, rand(-0.3, 0.3), 0), '#3a3024']); cellsRect","    if (beOn) scene.add(snMound(x, z, w * 0.62, 0.95, 1.25)); else junk.push([tf(new THREE.BoxGeometry(w, 0.9, 1.4), x, 0.3, z, 0.1, rand(-0.3, 0.3), 0), '#3a3024']); cellsRect")
rep("bags.push(tf(new THREE.BoxGeometry(0.85, 0.42, 0.5), bx, y, bz,","bags.push(tf(beOn ? ntBag().scale(1.05, 1.15, 1.05) : new THREE.BoxGeometry(0.85, 0.42, 0.5), bx, y, bz,")
rep("bags.push(tf(new THREE.BoxGeometry(0.95, 0.42, 0.55), bx, HEIGHTS + y,","bags.push(tf(beOn ? ntBag().scale(1.15, 1.15, 1.1) : new THREE.BoxGeometry(0.95, 0.42, 0.55), bx, HEIGHTS + y,")
rep("bags.push(tf(new THREE.BoxGeometry(1.05, 0.4, 0.55), x, H + y,","bags.push(tf(beOn ? ntBag().scale(1.2, 1.12, 1.1) : new THREE.BoxGeometry(1.05, 0.4, 0.55), x, H + y - (beOn ? 0.05 : 0),")
rep("bags.push(tf(new THREE.BoxGeometry(1.0, 0.4, 0.55), x, H + y,","bags.push(tf(beOn ? ntBag().scale(1.15, 1.12, 1.1) : new THREE.BoxGeometry(1.0, 0.4, 0.55), x, H + y - (beOn ? 0.05 : 0),")
s=s.replace("new THREE.Mesh(mergeGeos(bags), lambert('#6a5e48'))","new THREE.Mesh(mergeGeos(bags), lambert(beOn ? '#6e6552' : '#6a5e48'))")
# the sunken road
rep("      banks.push(spot('mound_ruin', edge + s * 3,","      if (beOn) continue; banks.push(spot('mound_ruin', edge + s * 3,")
rep("    if (gully(z)) { const h = rand(3, 4.5); banks.push(","    if (gully(z) && !beOn) { const h = rand(3, 4.5); banks.push(")
rep("  // pines on the slope either side (the heights were wooded in places)\n","  if (beOn) beBanks(m => scene.add(m));\n  // pines on the slope either side (the heights were wooded in places)\n")
rep("const y = slopeY(z); earth.push(tf(new THREE.BoxGeometry(w, 0.9, 1.2), roadX(z) + x * 0.4, y + 0.3, z, 0.1, rand(-0.3, 0.3), 0)); cellsRect","const y = slopeY(z); if (beOn) { const m = new THREE.Mesh(mergeColored(beLogs(roadX(z) + x * 0.4, y, z, w)), tColorMat); m.userData.painted = true; scene.add(m); } else earth.push(tf(new THREE.BoxGeometry(w, 0.9, 1.2), roadX(z) + x * 0.4, y + 0.3, z, 0.1, rand(-0.3, 0.3), 0)); cellsRect")
rep("  const bankMesh = new THREE.Mesh(mergeGeos(banksides), new THREE.MeshLambertMaterial({ color: '#3d3528', flatShading: true })), treeMesh","  const bankMesh = new THREE.Mesh(beOn ? TINY : mergeGeos(banksides), new THREE.MeshLambertMaterial({ color: '#3d3528', flatShading: true })), treeMesh")
rep("  dress(bankMesh, 'stalingrad', banks,","  if (!beOn) dress(bankMesh, 'stalingrad', banks,")
rep("  scene.add(bankMesh, treeMesh, new THREE.Mesh(mergeGeos(earth), new THREE.MeshLambertMaterial({ color: '#3d3528', flatShading: true })),","  if (!beOn) scene.add(new THREE.Mesh(mergeGeos(earth), new THREE.MeshLambertMaterial({ color: '#3d3528', flatShading: true })));\n  scene.add(bankMesh, treeMesh,")
# on top
rep("  wood.push(tf(new THREE.BoxGeometry(7, 0.5, 5), -20, H + 0.5, -266), tf(new THREE.BoxGeometry(7.4, 0.9, 5.4), -20, H + 1.1, -266, 0, 0.02, 0));","  if (beOn) { beDugout(m => scene.add(m)); beTimber(m => scene.add(m)); } else wood.push(tf(new THREE.BoxGeometry(7, 0.5, 5), -20, H + 0.5, -266), tf(new THREE.BoxGeometry(7.4, 0.9, 5.4), -20, H + 1.1, -266, 0, 0.02, 0));")
# a bug from before: a later function had the same name, so the searchlights never came on
rep("function updateLights() { if (mapMode === lightsMap)","function updateSpareLights() { if (mapMode === lightsMap)"); rep("  updateLights();\n","  updateSpareLights();\n")
rep("cp === 'plain' || cp === 'canal'; lights.k","cp === 'plain' || cp === 'canal' || cp === 'slope'; lights.k") # (they shine until you reach the top, also after a retry)
rep("b.m.visible = lights.k > 0.01; b.m.material.opacity = 0.09 * lights.k;","b.m.visible = lights.k > 0.01 && (!beOn || SN.beams > 0); if (beOn) b.m.material.uniforms.k.value = lights.k * SN.beams; else b.m.material.opacity = 0.025 * lights.k;")
rep("const SMOKE_LIT = new THREE.Color('#44443f');","beBeams();\nconst SMOKE_LIT = new THREE.Color('#44443f');")
rep("[0.93, 1.06, 0.9]","beOn ? [0.96, 1.01, 0.93] : [0.93, 1.06, 0.9]")
rep("    b.m.rotation.y = Math.sin(mt * 0.07 + b.sway) * 0.08;","    b.m.rotation.y = (beOn ? b.aim : 0) + Math.sin(mt * 0.07 + b.sway) * (beOn ? 0.04 : 0.08);")
rep("120, z + rand(-30, 30));\n","beOn && mapMode === 'city' ? SN.flareHeight : 120, z + rand(-30, 30));\n")
rep("  gun88.alive = false; gun88.g.visible = false; gun88.wreck.visible = true;\n","  gun88.alive = false; gun88.g.visible = false; gun88.wreck.visible = true; mlKey = '';\n")
rep("  updateFarSoldiers(); updateShadows();\n}","  updateFarSoldiers(); updateShadows(); updateSun(dt); if (mlPlace) { snLamp(dt); snEmbers(dt); snOrder(); }\n}")
rep("#vignette{position:fixed;","body.sunlit #vignette{opacity:.3}body.sunlit #game+div{opacity:.55}\n#vignette{position:fixed;")
open(F,'w',encoding='utf-8',newline='').write(s);print('berlin dawn ok')
