# step after stalingrad_men.py: Part 1 of Stalingrad by night (stalingrad_night.js), with the light, flare shadows and earth textures already made for Carentan's causeway (taken out of the finished carentan.html).
#   python3 stalingrad_night.py [stalingrad.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'stalingrad.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'ML_PLACES' not in s,'this page already has the light'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
car=open(os.path.join(H,'carentan.html'),encoding='utf-8',newline='').read().replace('\r\n','\n')
def take(a,b,*changes):
    assert car.count(a)==1 and car.count(b)==1,('MISS in carentan.html',car.count(a),car.count(b),a[:80]); t=car[car.index(a):car.index(b)]
    for x,y in changes:
        assert t.count(x)>=1,('MISS in carentan.html',x[:140]); t=t.replace(x,y)
    return t
BAR="/* =====================================================================\n   "
nature=take(BAR+"WIND, UNEVEN GRASS AND DIRT",BAR+"REAL LIGHT for the counterattack",
  ("WIND, UNEVEN GRASS AND DIRT at the farm and on the counterattack field","WIND AND DIRT in Stalingrad"),("Settings are in CONFIG.nature.","Settings are in CONFIG.light (wind, dirt)."),
  ("const NT = CONFIG.nature; NT.live = NT.on && CONFIG.light.on;","const NT = { live: CONFIG.light.on, wind: CONFIG.light.wind, dirt: CONFIG.light.dirt, patchy: 0, grass: 0 };"),("vec3(.33, .37, .18)","vec3(.36, .33, .20)"))
light=take(BAR+"REAL LIGHT for the counterattack","/* ---------- Where the sun stands in Carentan",
  ("REAL LIGHT for the counterattack field and the farm at dawn: a low sun","REAL LIGHT for Stalingrad: moon or sun"),("(The town and the causeway at night keep their own light.)","(Parts 2 and 3 keep their own light for now.)"),
  ("float k = max(dot(d, s), 0.); return mix(mlHzA, mlHzB, .6 * pow(k, 6.));","float k = smoothstep(-.45, 1., -d.z); return mix(mlHzA, mlHzB, k * k);"),                    # the haze glows toward the burning city, not toward the moon
  ("mlFlR: { value: 0 },","mlFlR: { value: 0 }, mlFlW: { value: 420 }, mlFlQ: { value: 0 },"),("uniform float mlFlR;","uniform float mlFlR, mlFlW, mlFlQ;"),
  ("z = (d - .45) / 260.;","z = (d - (mlFlW > 100. ? .45 : .16)) / 260., soft = mlFlW > 100. ? .0011 : .0034;"),("* .0011 * sqrt","* soft * sqrt"),
  ("mlFlC * (max(dot(n, f), 0.) + leaf * .25)","mlFlC * (mlFlW > 100. ? max(dot(n, f), 0.) + leaf * .25 : smoothstep(-.05, .1, dot(n, f)) * (.32 + .68 * max(dot(n, f), 0.)))"), # (a fire is wide and glows on the smoke above it: it also reaches ground it only skims)
  ("if (mlFlC.r > .001) { vec3 f = mlFlP - vMlP; float fd = length(f); f /= fd; light +=","vec3 f = mlFlP - vMlP; float fd = length(f); f /= fd; if (mlFlC.r > .001 && fd < mlFlW * .92 && dot(n, f) > (mlFlW > 100. ? -leaf * 9. - .001 : -.05)) { light +="), # (no work where the light can't reach)
  ("quality.level === 'high' ? 8 :","quality.level === 'high' ? (p === ML_PLACES.volga ? 5 : 8) :"),
  ("* pow(max(1. - fd / 420., 0.), 1.4); }","* pow(max(1. - fd / mlFlW, 0.), 1.4) / (1. + fd * fd * mlFlQ); }"),
  ("    vec3 c = a * light + pow(","    light += mlHzB * SN_CITY * (max(-n.z, 0.) + .25 * max(n.y, 0.)) * smoothstep(-.4, .5, n.y + .4);              // what faces the burning city takes its colour\n    vec3 c = a * light + pow("),
  (".replace('ML_LOW', ML.underThings.toFixed(2))",".replace('ML_LOW', ML.underThings.toFixed(2)).replace('SN_CITY', '1.1')"),
  ("mlSky.renderOrder = -10;","mlSky.renderOrder = 900;"),                                                                        # drawn last: only where nothing stands in front of it (faster)
  ("const cars = vehicles.map(v => v.mesh);","const cars = [boat.mesh, stuka.mesh, ...boats.map(b => b.mesh)];"),
  ("want = p.set.brightness *","want = p.set.brightness * (film.mode === 'intro' ? 1.35 : 1) *"))
night=open(os.path.join(H,'stalingrad_night.js'),encoding='utf-8').read()
rep("  men: {                   // how the soldiers move (men).","""  light: {                 // the light (light). For now only in Part 1
    on: true,              // false = the old light everywhere
    volga: {               // Part 1: the river, the ravine and the street by night
      on: true,            // false = the old night, flat ravine walls and plain boats
      brightness: 1.25,    // the whole picture
      moon: 0.62, moonColor: [0.50, 0.72, 1.10],  // strength and colour of the moonlight
      sky: 0.20, skyColor: [0.42, 0.58, 1.05], // the faint light in the shade: lower = darker shadows
      cityGlow: [1.0, 0.36, 0.11],   // colour and strength of the glow over the burning city
      haze: 0.0042,        // bigger = you can't see as far
      clouds: 0.5,         // smoke clouds: 0 = clear sky, 1 = covered
      fire: 0.85,          // brightness of the burning truck and the fires in the street
      fireReach: 48,       // metres a fire shines
      fireShadows: true,   // the nearest fire throws moving shadows (off by itself on the lowest picture quality)
      flare: 0.34,         // brightness of the German flares (looks only: how well they see you stays the same)
      flareHeight: 75,     // metres up where a flare lights
      greenFlare: 0.9,     // brightness of your green flare
    },
    wind: 0.6, dirt: 1.0,  // mud and crumbs on the earth walls (0 = clean)
    leafGlow: 0.9, underThings: 0.6, eyes: 0.4,
    shadowDetail: 4096,    // sharpness of the moon's shadows (phones and tablets use half)
  },
  men: {                   // how the soldiers move (men).""")
rep("const gkHash = (x, z) =>",nature+"\n"+light+"\n"+night+"const gkHash = (x, z) =>")
rep("alphaTest: m.alphaTest || 0 }) });\n","alphaTest: m.alphaTest || 0 }) }); LIB[k][LIB[k].length - 1].mat.userData.piece = k; // (each piece knows what it is)\n")
# the ravine
rep("  for (let z = 0; z > RAVINE_END - 2; z -= 2) { // the walls: steep, crumbly earth either side\n    const cx = ravineX(z), hw = 5.5 + Math.sin(z * 0.21) * 0.8;\n    cellsRect(cx - 60, cx - hw, z - 2, z, 1); cellsRect(cx + hw, cx + 60, z - 2, z, 1);\n",
    "  for (let z = 0; z > RAVINE_END - 2; z -= 2) { // the walls: steep, crumbly earth either side\n    const cx = ravineX(z), hw = 5.5 + Math.sin(z * 0.21) * 0.8;\n    cellsRect(cx - 60, cx - hw, z - 2, z, 1); cellsRect(cx + hw, cx + 60, z - 2, z, 1); if (snOn) continue;\n")
rep("  for (let z = -76; z > -130; z -= 3) earth.push(","  if (!snOn) for (let z = -76; z > -130; z -= 3) earth.push("); rep("  for (let z = -86; z > -120; z -= 4) earth.push(","  if (!snOn) for (let z = -86; z > -120; z -= 4) earth.push(")
rep("  cellsRect(-60, -4.5, -130, -126, 1);\n","  cellsRect(-60, -4.5, -130, -126, 1);\n  if (snOn) snBanks(m => scene.add(m));\n")
rep("  const truck = (x, z, ry) => { junk.push(","  const truck = (x, z, ry) => { if (snOn) scene.add(snTruck(x, z, ry)); else junk.push(...(["); rep("z + Math.cos(ry) * 2.8, 0, ry, 0.15), '#1e1c19']); };","z + Math.cos(ry) * 2.8, 0, ry, 0.15), '#1e1c19']])); };")
rep("    junk.push([tf(new THREE.BoxGeometry(w, 1.2, d * 1.6),","    if (snOn) scene.add(snMound(x, z, w * 0.62, 1.25, d * 1.1)); else junk.push([tf(new THREE.BoxGeometry(w, 1.2, d * 1.6),")
rep("  scene.add(new THREE.Mesh(mergeGeos(earth), new THREE.MeshLambertMaterial({ color: '#3d342a', flatShading: true })), new THREE.Mesh(mergeColored(junk), tColorMat));",
    "  const earthMesh = new THREE.Mesh(mergeGeos(earth), new THREE.MeshLambertMaterial({ color: '#3d342a', flatShading: true })); if (!snOn) scene.add(earthMesh, new THREE.Mesh(mergeColored(junk), tColorMat));")
rep("const tm = new THREE.Mesh(tram, tColorMat);","const tm = new THREE.Mesh(snOn ? snTram() : tram, tColorMat); if (snOn) tm.userData.painted = true;")
rep("G1.add(SK1.sheet(-700, 700, -1200, 0, 0, lambert('#2e2a26')));","G1.add(SK1.sheet(-700, 700, -1200, 0, 0, lambert(snOn ? '#5c544b' : '#2e2a26')));")
rep("lambert('#4a4236')","lambert(snOn ? '#5f574c' : '#4a4236')")
# sandbags, balconies, boats
rep("bags.push(tf(new THREE.BoxGeometry(1.05, 0.45, 0.6), x + 0.5,","bags.push(tf(snOn ? ntBag().scale(1.15, 1.25, 1.15) : new THREE.BoxGeometry(1.05, 0.45, 0.6), x + 0.5,")
rep("    for (const y of [0.22, 0.64]) bags.push(tf(new THREE.BoxGeometry(0.95, 0.42, 0.55), bx, y, bz, 0, Math.PI / 2 - a, 0));\n    cellsRect(bx - 0.4","    for (const y of [0.22, 0.64]) bags.push(tf(snOn ? ntBag().scale(1.1, 1.15, 1.1) : new THREE.BoxGeometry(0.95, 0.42, 0.55), bx, y, bz, 0, Math.PI / 2 - a, 0));\n    cellsRect(bx - 0.4")
rep("  // the wall that falls down (a set piece)","  if (snOn) snBalconies();\n  // the wall that falls down (a set piece)")
rep("for (const [x, z] of [[-8.5, -158], [-8.5, -212], [8.5, -140], [8.5, -238]]) {","for (const [x, z] of SN_UP) {")
rep("const boatGeo = mergeColored([\n","const boatGeo = snOn ? snBoatGeo() : mergeColored([\n")
# flares
rep("flare.pos.set(x + rand(-30, 30), 120, z","flare.pos.set(x + rand(-30, 30), snOn && mapMode === 'city' ? SN.flareHeight : 120, z")
rep("  const h = Math.min(90, (8 - greenFlare.t) * 40);\n  greenFlare.sp.position.set(SIGNAL.x - 6, 5 + h, SIGNAL.z + 30);","  const gt = 8 - greenFlare.t, h = snOn ? Math.min(36, gt * 28) - Math.max(0, gt - 1.6) * 3.4 : Math.min(90, gt * 40); // (it climbs, then sinks slowly in front of the window)\n  if (snOn) greenFlare.sp.position.set(SIGNAL.x - 5 + gt * 0.8, 3 + h, SIGNAL.z - 62); else greenFlare.sp.position.set(SIGNAL.x - 6, 5 + h, SIGNAL.z + 30);")
# every frame
rep("  updateFarSoldiers(); updateShadows();\n}","  updateFarSoldiers(); updateShadows(); updateSun(dt); if (mlPlace === ML_PLACES.volga) { snLamp(dt); snEmbers(dt); snOrder(); }\n}")
rep("#vignette{position:fixed;","body.sunlit #vignette{opacity:.3}body.sunlit #game+div{opacity:.55}\n#vignette{position:fixed;")
open(F,'w',encoding='utf-8',newline='').write(s);print('stalingrad night ok')
