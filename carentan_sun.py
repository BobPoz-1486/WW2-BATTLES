# step after carentan_men.py: the D-Day sun, sky, shadows, wind and long grass (manor_light.js, manor_nature.js) for the counterattack field (Part 3) and the farm at dawn (Part 1), with Carentan's own places in carentan_sun.js.
#   python3 carentan_sun.py [carentan.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'carentan.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'ML_PLACES' not in s,'this page already has the sun'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
def part(f,*changes): # one of the D-Day files, with the few places where Carentan differs
    t=open(os.path.join(H,f),encoding='utf-8').read()
    for a,b in changes:
        assert t.count(a)>=1,('MISS in '+f,a[:140]); t=t.replace(a,b)
    return t
def cut(t,a,b): # take out everything from a up to b
    i=t.index(a); return t[:i]+t[t.index(b,i):]
nature=part('manor_nature.js',
  ("at Brécourt Manor (works","at the farm and on the counterattack field (works"),("CONFIG.manor.nature","CONFIG.nature"),
  ("const NT = CB.nature; NT.live = NT.on && CB.light.on;","const NT = CONFIG.nature; NT.live = NT.on && CONFIG.light.on;"),
  ("else if (max(abs(vMlP.x), -vMlP.z - 20.) > 80.)","else if (vMlP.z < -195.)"),                        # which walls belong to farms
  ("function ntBuildings(geo) {","function ntBuildings(geo, lift) {"),("new THREE.Mesh(liftGeo(geo), ntWallMat())","new THREE.Mesh(lift ? lift(geo) : geo, ntWallMat())"),
  ("mgHash","gkHash"),("smooth01","gkSmooth"),
  ("function ntTufts() {","function ntTufts(share = 1) {"),("Math.round(NT.grass * DETAIL)","Math.round(NT.grass * DETAIL * share)"),
  ("function ntPlant(x0, z0) {","function ntPlant(K, mgT, x0, z0) {"),("MG.tufts","K.tufts"),("mgAt(MG.dirt, x, z)","K.bare(x, z)"),("manorN(","K.n("),("manorH(","K.h("),("mgT.T","mgT.R"),("mgT.M.compose(mgT.P","mgT.M.compose(mgT.P"),
  ("if (q > R) continue;","if (q > R || x < K.x0 || z < K.z0 || x > K.x0 + K.nx - 1 || z > K.z0 + K.nz - 1) continue;"))
light=part('manor_light.js',
  ("REAL LIGHT at Brécourt Manor: a low, slightly warm morning sun","REAL LIGHT for the counterattack field and the farm at dawn: a low sun"),("Settings are in CONFIG.manor.light.","Settings are in CONFIG.light. (The town and the causeway at night keep their own light.)"),
  ("const ML = CB.light, ML_SUN = V(500, 420, -300).normalize()","const ML = CONFIG.light, ML_SUN = V(0, 1, 0)"),
  ("const ML_W = 208, ML_H = 144, ML_FAR = 360, ML_MID = V(0, 0, -28); // the patch of land the shadow picture covers, seen from the sun (metres)","const ML_FAR = 520, ML_MID = V(); // how deep the shadow picture looks, and the middle of the land it covers"),
  ("  mlEye: { value: V() }, mlOn","  mlHzA: { value: V() }, mlHzB: { value: V() }, mlBox: { value: V() }, mlWH: { value: new THREE.Vector2(1, 1) },\n  mlEye: { value: V() }, mlOn"),
  ("mlC(ML.sunColor).multiplyScalar(ML.sun)","new THREE.Color()"),("mlC(ML.skyColor).multiplyScalar(ML.sky)","new THREE.Color()"),("{ value: ML.haze }","{ value: 0 }"),
  ("const ML_TONE = `\n","const ML_TONE = `\n  uniform vec3 mlHzA, mlHzB;\n"),("mix(vec3(.42, .54, .70), vec3(1.10, .92, .68), .6","mix(mlHzA, mlHzB, .6"),
  ("uniform vec3 mlDir, mlSunC, mlSkyC, mlEye;","uniform vec3 mlDir, mlSunC, mlSkyC, mlEye, mlBox; uniform vec2 mlWH;"),("vec2(${ML_W}., ${ML_H}.)","mlWH"),
  ("(vMlP.xz + vec2(110., 140.)) / 220.","(vMlP.xz - mlBox.xy) / mlBox.z"),
  ("mgTex(50)","gkTex(50)"),
  ("  mlEye: { value: V() }, mlOn","  mlFlP: { value: V() }, mlFlC: { value: new THREE.Color(0) }, mlFlM: { value: new THREE.Matrix4() }, mlFlT: { value: null }, mlFlR: { value: 0 }, // (the flare)\n  mlEye: { value: V() }, mlOn"),
  ("mlEye, mlBox; uniform vec2 mlWH;","mlEye, mlBox, mlFlP, mlFlC; uniform vec2 mlWH; uniform float mlFlR; uniform sampler2D mlFlT; uniform mat4 mlFlM;"),
  ("  float mlHash(vec3 p) {","""  float mlFlSeen(vec3 p, vec3 n, float d) { // does the flare shine here, or is something in the way?
    if (mlFlR < .5) return 1.; vec4 q = mlFlM * vec4(p + n * .12, 1.); if (q.w <= 0.) return 1.; vec2 u = q.xy / q.w * .5 + .5, e = min(u, 1. - u); float edge = smoothstep(0., .06, min(e.x, e.y)); if (edge <= 0.) return 1.;
    float spin = 6.283 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))), lit = 0., z = (d - .45) / 260.;
    for (int i = 0; i < 4; i++) { float a = spin + float(i) * 2.4; lit += step(z, dot(texture2D(mlFlT, u + vec2(cos(a), sin(a)) * .0011 * sqrt((float(i) + .5) / 4.)), (255. / 256.) / vec4(16777216., 65536., 256., 1.))); }
    return mix(1., lit * .25, edge); }
  float mlHash(vec3 p) {"""),
  ("  if (mlOn > 2.5) gl_FragColor","  if (mlOn > 3.5) gl_FragColor = mlPack(clamp(distance(vMlP, mlFlP) / 260., 0., .9999));                     // (working out a flare's shadows)\n  else if (mlOn > 2.5) gl_FragColor"),
  ("    vec3 c = a * light + pow(","    if (mlFlC.r > .001) { vec3 f = mlFlP - vMlP; float fd = length(f); f /= fd; light += mlFlC * (max(dot(n, f), 0.) + leaf * .25) * mlFlSeen(vMlP, n, fd) * pow(max(1. - fd / 420., 0.), 1.4); }\n    vec3 c = a * light + pow("),
  ("    float z = u.z - mix(.10, .45, leaf)","    if (distance(p, mlEye) > 70.) return mix(1., step(u.z - mix(.15, .45, leaf) / ${ML_FAR}., mlRead(u.xy)), edge); // far off one look is enough (faster)\n    float z = u.z - mix(.10, .45, leaf)"),
  ("function mlMakeSky() {","function mlMakeSky(clouds, p) {"),("{ value: ML.clouds }","{ value: clouds }"),
  ("e: mlU.mlExp, t: mlU.mlTime }","e: mlU.mlExp, t: mlU.mlTime, mlHzA: mlU.mlHzA, mlHzB: mlU.mlHzB, zen: { value: V(...p.zenith) }, glow: { value: V(...(p.glow || [1.3, 1.05, 0.7])) }, disc: { value: V(...(p.disc || [30, 26, 20])) }, cloudC: { value: V(...(p.cloudC || [1, 1, 1])) }, stars: { value: p.stars || 0 } }"),("uniform vec3 s; uniform float e, t;","uniform vec3 s, zen, glow, disc, cloudC; uniform float e, t, stars;"),
  ("manorGroup.add(mlSky);","scene.add(mlSky);"),("manorGroup.add(mlGlare);","scene.add(mlGlare);"),
  ("new THREE.OrthographicCamera(-ML_W / 2, ML_W / 2, ML_H / 2, -ML_H / 2, 0, ML_FAR)","new THREE.OrthographicCamera(-1, 1, 1, -1, 0, ML_FAR)"),
  ("Math.round(w * ML_H / ML_W)","Math.round(w * mlPlace.high / mlPlace.wide)"),
  ("if (!mlGround) {","mlGround = mlPlace.ground; const MG = mlPlace.kit(), roots = mlPlace.roots();\n  if (!mlGround) {"),
  ("- 0.03); mlGround = new","- 0.2); mlPlace.ground = mlGround = new"),("manorGroup.add(mlGround);","scene.add(mlGround);"),
  ("if (!o.isLight && o !== manorGroup) hide(o);","if (!o.isLight && !roots.includes(o)) hide(o);"),
  ("manorGroup.traverse(o => { if (o === MG.group || o.isSprite ||","const cars = vehicles.map(v => v.mesh); for (const r of roots) r.traverse(o => { if (o === MG.group || o.isSprite || cars.includes(o) || (o.isMesh && !o.isInstancedMesh && o.geometry.attributes.position && (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)).radius > 600) ||"),
  ("const s = 220 / ML_T;","const [bx, bz, bs] = mlPlace.box, s = bs / ML_T;"),("-110 + (i + 0.5) * s, -140 + (j + 0.5) * s","bx + (i + 0.5) * s, bz + (j + 0.5) * s"),
  ("m.visible = false; manorGroup.add(m); return m;","m.visible = false; return m;"),
  ("const on = ML.on && mapMode === 'manor' && !!MG.group; document.body.classList.toggle('sunlit', on);","const p = mlWhere(), on = !!p; document.body.classList.toggle('sunlit', on);"),
  ("  if (!on) { if (mlU.mlOn.value) { mlU.mlOn.value = 0; for (const L of dressLods) L.on = null; dressTick = 0; } return; }\n  if (!mlSky) mlMakeSky();","  if (!on) { if (mlPlace) mlLeave(); return; }\n  if (p !== mlPlace) mlGo(p);\n  moonLight.intensity = 0; scene.background.copy(mlBg); scene.fog.color.copy(mlBg); for (const o of mlHidden) o.visible = false; mlSky.visible = mlGlare.visible = true;"),
  ("Object.keys(modelReady).length","Object.keys(libReady).length"),
  ("  for (const L of dressLods) if (!mlOurs(L)) for (const m of [...L.near, ...L.far]) m.visible = false; // (the near/far swapping can switch other levels' hedges back on)\n",""),
  ("ML.eyes","(p.set.eyes ?? ML.eyes)"),("ML.brightness","p.set.brightness"),("ML.glare","p.set.glare"),
  ("const s of soldiers) if (s.alive && !s.gone","const s of soldiers) if ((s.alive || (s.mm && !s.mm.down)) && !s.gone"),("put(s.pos.x, s.pos.z, s.crouch ? 1.1 : 1.8)","put(s.pos.x, s.pos.z, s.mm && !s.far ? s.mm.tall : s.crouch ? 1.1 : 1.8)"),
  ("manorH(","mlH("),("manorN(","mlN("),("updateManorLight","updateSun"))
i=light.index("    void main() { vec3 v = normalize(d);");j=light.index(" }));\n  mlSky.frustumCulled")
light=light[:i]+"    ${ML_SKY}\n    void main() { gl_FragColor = vec4(mlTone(mlSkyAt(normalize(d)) * mix(1., e, .7)), 1.); }`"+light[j:] # (the sky's colours are shared with the water)
light=cut(light,"mlCam.position.copy(ML_MID).addScaledVector(ML_SUN, ML_FAR / 2); mlCam.lookAt","let mlRT = null")
light=cut(light,"const mlOurs = L =>","function mlBake()")
rep("  charge: {\n","""  light: {                 // the sun and sky on the counterattack field and at the farm at dawn (light). The town keeps its own light
    on: true,              // false = the old grey light
    field: {               // the counterattack field (Part 3)
      sunSide: 66, sunHeight: 29,   // degrees: where the sun stands (0 = straight ahead, 90 = on your left, -90 = on your right) and how high
      brightness: 1.0,     // the whole picture
      sun: 3.2, sunColor: [1, 0.88, 0.70],    // strength and colour of the sun
      sky: 1.15, skyColor: [0.42, 0.55, 0.78], // strength and colour of the light in the shade: lower = darker shadows
      haze: 0.0036,        // bigger = you can't see as far
      clouds: 0.42,        // 0 = clear sky, 1 = covered
      glare: 0.5,          // dazzle when you look at the sun
    },
    dawn: {                // the bayonet charge on the farm at sunrise (end of Part 1)
      sunSide: -62, sunHeight: 19, brightness: 1.05,
      sun: 3.4, sunColor: [1, 0.68, 0.40],
      sky: 1.0, skyColor: [0.52, 0.54, 0.72],
      haze: 0.0046, clouds: 0.46, glare: 0.45,
    },
    night: {               // the causeway at night (Part 1) and the menu picture
      on: true,            // false = the old night
      brightness: 1.0,     // the whole picture
      moon: 0.62, moonColor: [0.62, 0.78, 1],  // strength and colour of the moonlight
      sky: 0.20, skyColor: [0.45, 0.62, 1],    // the faint light in the shade: lower = darker shadows
      haze: 0.0042,        // bigger = you can't see as far
      clouds: 0.34,        // 0 = clear sky, 1 = covered
      flare: 0.55,         // brightness of the German flares (looks only: how well they see you stays the same)
      flareHeight: 75,     // metres up where a flare lights (it falls 55 m): lower = longer shadows
      flareShadows: true,  // shadows that move while a flare falls (off by itself on the lowest picture quality)
      wrecks: true,        // burnt-out lorries in the marsh beside the road (solid: you can hide behind them)
    },
    leafGlow: 0.9,         // how much sun shines through leaves
    underThings: 0.6,      // how dim it is close under hedges and trees
    eyes: 0.5,             // how much your eyes open up in the shade (0 = not at all)
    roundTrees: true,      // far-off trees are clumps of leaves (false = the old six-sided balls)
    shadowDetail: 4096,    // sharpness of the shadows (phones and tablets use half)
  },
  nature: {                // wind, long grass and dirt in the same two places (nature). Needs the light above to be on
    on: true,              // false = still, thin grass and clean walls
    wind: 1.0,             // 0 = no wind, 2 = a stormy day
    grass: 1900,           // clumps of long grass round your feet (fewer on phones and tablets)
    patchy: 1.0,           // 0 = the same grass everywhere, 1 = thick, thin, dry and bare patches
    dirt: 1.0,             // mud, streaks and moss on buildings, sandbags and earth banks (0 = clean)
  },
  charge: {
""")
rep("const gkHash = (x, z) =>",nature+"\n"+light+"\n"+open(os.path.join(H,'carentan_sun.js'),encoding='utf-8').read()+open(os.path.join(H,'carentan_night.js'),encoding='utf-8').read()+"const gkHash = (x, z) =>")
# the ground, the grass and the pieces that sway
rep("    mat.onBeforeCompile = sh => {\n","    mat.onBeforeCompile = sh => {\n      if (ML.on) mlPatch(sh, true);\n")
rep("alphaTest: m.alphaTest || 0 }) });\n  });\n","alphaTest: m.alphaTest || 0 }) }); LIB[k][LIB[k].length - 1].mat.userData.piece = k; // (each piece knows what it is, so leaves can sway)\n  });\n  if (set === 'hedgerow') mlRoundTrees();\n")
rep("    K.tufts = new THREE.InstancedMesh(tg, new (o.litTufts ?","    K.tufts = NT.live ? ntTufts() : new THREE.InstancedMesh(tg, new (o.litTufts || ML.on ?")
rep("    T.x = x0; T.z = z0; const t = K.tufts,","    if (NT.live) return ntPlant(K, T, x0, z0);\n    T.x = x0; T.z = z0; const t = K.tufts,")
# farm buildings and sandbags
rep("roofMesh, new THREE.Mesh(L(mergeColored(misc)), tColorMat));","roofMesh, NT.live ? ntBuildings(mergeColored(misc), L) : new THREE.Mesh(L(mergeColored(misc)), tColorMat));")
rep("scene.add(new THREE.Mesh(mergeGeos(walls), lambert('#7a7262')), roofMesh);","scene.add(NT.live ? ntBuildings(mergeColored(walls.map(g => [g, '#7a7262']))) : new THREE.Mesh(mergeGeos(walls), lambert('#7a7262')), roofMesh);")
rep("bags.push(tf(new THREE.BoxGeometry(0.95, 0.42, 0.55), bx, y, bz, 0, Math.PI / 2 - a, 0));\n    cellsRect(Math.floor(bx), Math.floor(bx) + 1, Math.floor(bz), Math.floor(bz) + 1, 2);\n  }\n  gulchGroup","bags.push(tf(ntBag(), bx, y, bz, 0, Math.PI / 2 - a, 0, 1.1, 1.1, 1.1));\n    cellsRect(Math.floor(bx), Math.floor(bx) + 1, Math.floor(bz), Math.floor(bz) + 1, 2);\n  }\n  gulchGroup")
rep("bags.push(tf(new THREE.BoxGeometry(0.95, 0.42, 0.55), bx, y, bz, 0, Math.PI / 2 - a, 0));\n      gridRect","bags.push(tf(ntBag(), bx, y, bz, 0, Math.PI / 2 - a, 0, 1.1, 1.1, 1.1));\n      gridRect")
# tanks throw a shadow away from the sun
rep("  for (const t of polishTanks()) put(t.x, groundY(t.x, t.z), t.z, 3.9, 7.4, t.g.rotation.y);","  for (const t of polishTanks()) { put(t.x, groundY(t.x, t.z), t.z, 3.9, 7.4, t.g.rotation.y); if (mlPlace) for (const k of [0.5, 1.2]) { const x = t.x - ML_SUN.x / ML_SUN.y * k, z = t.z - ML_SUN.z / ML_SUN.y * k; put(x, groundY(x, z), z, 4.4, 7.8, t.g.rotation.y); } }")
# no bush right in front of your rifle where you start
rep("      if (low && Math.random() < 0.55) continue;","      if (low && (Math.random() < 0.55 || (ML.on && Math.abs(u - START_X) < 2.6))) continue;")
rep("function buildGulch() {\n","const START_X = 4; // where you start behind the bank\nfunction buildGulch() {\n")
# the causeway at night: reeds, wires, wrecks, and bridge decks that are flat (they were drawn as a sharp ridge)
rep("for (let k = 0; k < 620; k++) {","for (let k = 0; k < (mntOn ? 1250 : 620); k++) {")
rep("leaf.push(spot('tuft', x, WATER_Y - 0.12, z,","leaf.push(spot(mntOn ? 'reed' : 'tuft', x, WATER_Y - 0.12, z,")
rep("    const down = Math.random() < 0.25, x = 4.8;\n","    const down = Math.random() < 0.25, x = 4.8; mntPoles.push([x, z, down]);\n")
rep("  // coils of barbed wire on the banks by the gate\n","  mntWires(); mntWrecks();\n  // coils of barbed wire on the banks by the gate\n")
rep("  for (const b of BRIDGES) for (const s of [-1, 1]) {\n","  for (const b of BRIDGES) stone.push(tf(new THREE.BoxGeometry(DECK_HW * 2, 0.3, BRIDGE_HL * 2 + 0.6), 0, -0.135, b)); // the deck\n  for (const b of BRIDGES) for (const s of [-1, 1]) {\n")
rep("flare.pos.set(x + rand(-30, 30), 120, z","flare.pos.set(x + rand(-30, 30), mntOn && mapMode === 'causeway' ? MNT.flareHeight : 120, z")
# every frame
rep("  updateFarSoldiers(); updateShadows();\n}","  updateFarSoldiers(); updateShadows(); updateSun(dt); if (mlPlace === ML_PLACES.road) mntFlare(dt);\n}")
rep("#vignette{position:fixed;","body.sunlit #vignette{opacity:.22}body.sunlit #game+div{opacity:.5}\n#vignette{position:fixed;")
open(F,'w',encoding='utf-8',newline='').write(s);print('carentan sun ok')
