# step after bastogne_men.py: the D-Day sun, sky, shadows and wind (manor_light.js, part of manor_nature.js) for the woods of Bastogne Part 1, with its own pines, foxholes, mist and beams of light in bastogne_woods.js.
#   python3 bastogne_woods.py [bastogne.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'bastogne.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'ML_PLACES' not in s,'this page already has the sun'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
def change(t,f,changes):
    for a,b in changes:
        assert t.count(a)>=1,('MISS in '+f,a[:140]); t=t.replace(a,b)
    return t
def part(f,*changes): return change(open(os.path.join(H,f),encoding='utf-8').read(),f,changes)
def cut(t,a,b): # take out everything from a up to b
    i=t.index(a); return t[:i]+t[t.index(b,i):]
# wind (only the part that makes things sway), and how snow, thrown-up earth and mist look
nature=part('manor_nature.js',
  ("WIND, UNEVEN GRASS AND DIRT at Brécourt Manor","WIND in the woods of Bastogne"),("CONFIG.manor.nature","CONFIG.light (wind)"),
  ("const NT = CB.nature; NT.live = NT.on && CB.light.on;","const NT = { live: CONFIG.light.on, wind: CONFIG.light.woods.wind };"),
  ("const NT_LEAFY = { tuft: 1, bush: 2, crown: 2, bush_far: 2 }, NT_EARTH = { mound: 1, mound_far: 1, bank: 1, bank_far: 1 };","const NT_LEAFY = { tuft: 1, brush: 2, pine_a: 3, pine_b: 3, fir: 3 }, NT_EARTH = { brbank: 1, mound_snow: 1 }, NT_BRANCHES = /pine|fir|brush/;"),
  ("      } else off =","      } else if (mlSway > 2.5) { // pines: the foot stands still, the top leans, the branches stir\n        float h = clamp(transformed.y / 11., 0., 1.); off = vec3(.83, 0., .55) * h * h * (.05 * mlWind + .22 * gust) * (.8 + .2 * sin(mlTime * 1.1 + vMlP.x * .2)) + length(transformed.xz) * h * (.006 * mlWind + .022 * gust) * vec3(sin(mlTime * 2.3 + vMlP.x * 1.7), sin(mlTime * 1.9 + vMlP.z * 1.3 + vMlP.y), cos(mlTime * 2.1 + vMlP.z * 1.9));\n      } else off ="))
nature=nature[:nature.index("// the fields: dry straw")]+r'''// snow: soft drifts, a crust with fine grain close by, and glitter where the sun is on it
const ntGround = `
    if (dist < 26.) { float fine = texture2D(map, vGr / .8).r, lump = texture2D(earthMap, vGr / 2.3 + .2).r, snowy = (1. - dd) * (1. - g * .72);
      a *= mix(1., .80 + .22 * fine, snowy * exp(-dist * .08)); n = normalize(n + snowy * (vec3(lump, 0., texture2D(earthMap, vGr / 2.3 + .7).r) - vec3(.72, 0., .72)) * .55 * exp(-dist * .05)); }`;
const ntGlitter = `
    if (dist < 13.) { vec3 cell = floor(vMlP * 42.); float h = mlHash(cell), look = mlHash(cell + floor(mlEye * 5.)); light += mlSunC * sh * step(.9955, h) * step(.55, look) * (1. - dd) * (1. - g) * 5. * smoothstep(13., 3., dist); }`;
// thrown-up earth: crumbs and lumps instead of one flat brown
const ntEarth = `
    if (mlMuck > .5) { vec3 w = abs(n); vec2 q = w.y > max(w.x, w.z) ? vMlP.xz : w.x > w.z ? vMlP.zy : vMlP.xy; float t1 = texture2D(mlGrain, q * .27).r, t2 = texture2D(mlGrain, q * .93 + .3).r, white = smoothstep(.35, .7, a.b);
      a *= mix((.3 + .95 * t1) * (.35 + .85 * t2), .82 + .2 * t2, white); n = normalize(n + (1. - .75 * white) * ((t2 - .73) * 1.8 * vec3(1., -.6, -1.) + (t1 - .73) * vec3(-1.2, .5, 1.))); }`;
'''
light=part('manor_light.js',
  ("REAL LIGHT at Brécourt Manor: a low, slightly warm morning sun","REAL LIGHT for the woods of Bastogne: a low, pale winter sun"),("Settings are in CONFIG.manor.light.","Settings are in CONFIG.light. (Parts 2 and 3 keep their own light.)"),
  ("const ML = CB.light, ML_SUN = V(500, 420, -300).normalize()","const ML = CONFIG.light, ML_SUN = V(0, 1, 0)"),
  ("const ML_W = 208, ML_H = 144, ML_FAR = 360, ML_MID = V(0, 0, -28); // the patch of land the shadow picture covers, seen from the sun (metres)","const ML_FAR = 420, ML_MID = V(); // how deep the shadow picture looks, and the middle of the land it covers"),
  ("  mlEye: { value: V() }, mlOn","  mlHzA: { value: V() }, mlHzB: { value: V() }, mlBox: { value: V() }, mlWH: { value: new THREE.Vector2(1, 1) }, mlMist: { value: 0 },\n  mlEye: { value: V() }, mlOn"),
  ("mlC(ML.sunColor).multiplyScalar(ML.sun)","new THREE.Color()"),("mlC(ML.skyColor).multiplyScalar(ML.sky)","new THREE.Color()"),("{ value: ML.haze }","{ value: 0 }"),
  ("const ML_TONE = `\n","const ML_TONE = `\n  uniform vec3 mlHzA, mlHzB;\n"),("mix(vec3(.42, .54, .70), vec3(1.10, .92, .68), .6","mix(mlHzA, mlHzB, .6"),
  ("uniform vec3 mlDir, mlSunC, mlSkyC, mlEye;","uniform vec3 mlDir, mlSunC, mlSkyC, mlEye, mlBox; uniform vec2 mlWH; uniform float mlMist;"),("vec2(${ML_W}., ${ML_H}.)","mlWH"),
  ("(vMlP.xz + vec2(110., 140.)) / 220.","(vMlP.xz - mlBox.xy) / mlBox.z"),
  ("mgTex(50)","gkTex(50)"),
  ("    float z = u.z - mix(.10, .45, leaf)","    #ifndef ALPHATEST\n    if (distance(p, mlEye) > 32.)\n    #endif\n    return mix(1., step(u.z - mix(.15, .45, leaf) / ${ML_FAR}., mlRead(u.xy)), edge); // far off, and on branches, one look is enough (faster)\n    float z = u.z - mix(.10, .45, leaf)"),
  # snow instead of June grass
  ("${ground ? '(1. - dd)' :","${ground ? '0.' :"),("'a *= mix(1., .74 + .36 * big + .22 * g, leaf);' + ntGround","ntGround"),("? '.66' :","? '.90' :"),
  ("vec3(1.00, 1.00, .66), leaf","vec3(.90, 1.00, .86), leaf"),("// June greens: less neon, more straw","// dark winter greens"),
  ("    vec3 light = mlSunC","    #ifdef ALPHATEST\n      sh = mlShade(vMlP, n, .45); front = front * .45 + .30; // (a branch is many needles, not one flat plate)\n    #endif\n    vec3 light = mlSunC"),
  ("* mlLeaf * vec3(1.05, 1.1, .45));","* mlLeaf * vec3(1., 1., .62));${ground ? ntGlitter : ''}"),
  ("mix(vec3(.30, .30, .17) * .55, mlSkyC,","mix(mlSkyC * .62, mlSkyC,"),
  ("exp(-pow(dist * mlHazeD, 1.5)));","exp(-pow(dist * mlHazeD, 1.5) - mlMist * (1. - exp(-dist * .045)) * exp(-max(vMlP.y - mlEye.y + 1.5, 0.) * .75) * (.35 + 2.4 * smoothstep(.62, .92, texture2D(mlGrain, (vMlP.xz + vec2(mlTime * .55, mlTime * .25)) / 52.).r))));   // mist lies low between the trunks and drifts"),
  ("function mlPatch(sh, ground, mat) {\n","function mlPatch(sh, ground, mat) {\n  if (mat && mat.alphaTest > 0 && NT_BRANCHES.test(mat.userData.piece)) return brLeafPatch(sh, mat);\n"),
  ("function mlMakeSky() {","function mlMakeSky(clouds, p) {"),("{ value: ML.clouds }","{ value: clouds }"),
  ("e: mlU.mlExp, t: mlU.mlTime }","e: mlU.mlExp, t: mlU.mlTime, mlHzA: mlU.mlHzA, mlHzB: mlU.mlHzB, zen: { value: V(...p.zenith) }, glow: { value: V(...p.glow) }, disc: { value: V(...p.disc) }, cloudC: { value: V(...p.cloudC) }, stars: { value: 0 } }"),("uniform vec3 s; uniform float e, t;","uniform vec3 s, zen, glow, disc, cloudC; uniform float e, t, stars;"),
  ("manorGroup.add(mlSky);","scene.add(mlSky);"),("manorGroup.add(mlGlare);","scene.add(mlGlare);"),
  ("new THREE.OrthographicCamera(-ML_W / 2, ML_W / 2, ML_H / 2, -ML_H / 2, 0, ML_FAR)","new THREE.OrthographicCamera(-1, 1, 1, -1, 0, ML_FAR)"),
  ("Math.round(w * ML_H / ML_W)","Math.round(w * mlPlace.high / mlPlace.wide)"),
  ("if (!mlGround) {","mlGround = mlPlace.ground; const MG = mlPlace.kit(), roots = mlPlace.roots();\n  if (!mlGround) {"),
  ("- 0.03); mlGround = new","- 0.2); mlPlace.ground = mlGround = new"),("manorGroup.add(mlGround);","scene.add(mlGround);"),
  ("if (!o.isLight && o !== manorGroup) hide(o);","if (!o.isLight && !roots.includes(o)) hide(o);"),
  ("manorGroup.traverse(o => { if (o === MG.group || o.isSprite ||","for (const r of roots) r.traverse(o => { if (o === MG.group || o.isSprite || o.isPoints || o === brChipMesh || (o.isMesh && !o.isInstancedMesh && o.geometry.attributes.position && (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)).radius > 600) ||"),
  ("const s = 220 / ML_T;","const [bx, bz, bs] = mlPlace.box, s = bs / ML_T;"),("-110 + (i + 0.5) * s, -140 + (j + 0.5) * s","bx + (i + 0.5) * s, bz + (j + 0.5) * s"),
  ("m.visible = false; manorGroup.add(m); return m;","m.visible = false; return m;"),
  ("const on = ML.on && mapMode === 'manor' && !!MG.group; document.body.classList.toggle('sunlit', on);","const p = mlWhere(), on = !!p; document.body.classList.toggle('sunlit', on);"),
  ("  if (!on) { if (mlU.mlOn.value) { mlU.mlOn.value = 0; for (const L of dressLods) L.on = null; dressTick = 0; } return; }\n  if (!mlSky) mlMakeSky();","  if (!on) { if (mlPlace) mlLeave(); return; }\n  if (p !== mlPlace) mlGo(p);\n  moonLight.intensity = 0; scene.background.copy(mlBg); scene.fog.color.copy(mlBg); for (const o of mlHidden) o[0].visible = false; mlSky.visible = mlGlare.visible = true;"),
  ("Object.keys(modelReady).length","Object.keys(libReady).length"),("{ mlBake(); mlKey = key;","{ mlBake(); brMakeBeams(); mlKey = key;"),
  ("  for (const L of dressLods) if (!mlOurs(L)) for (const m of [...L.near, ...L.far]) m.visible = false; // (the near/far swapping can switch other levels' hedges back on)\n",""),
  ("quality.level === 'high' ? 8 :","quality.level === 'high' ? 6 :"),("=== 'medium' ? 6 :","=== 'medium' ? 5 :"),
  ("ML.brightness","p.set.brightness"),("ML.glare","p.set.glare"),
  ("const s of soldiers) if (s.alive && !s.gone","const s of soldiers) if ((s.alive || (s.mm && !s.mm.down)) && !(s.elev < 0) && !s.gone"),("put(s.pos.x, s.pos.z, s.crouch ? 1.1 : 1.8)","put(s.pos.x, s.pos.z, s.mm && !s.far ? s.mm.tall : s.crouch ? 1.1 : 1.8)"),("if (phase === 'foot') put(","if (phase === 'foot' && !inHole()) put("),
  ("manorH(","mlH("),("manorN(","mlN("),("updateManorLight","updateSun"))
i=light.index("    void main() { vec3 v = normalize(d);");j=light.index(" }));\n  mlSky.frustumCulled")
light=light[:i]+"    ${ML_SKY}\n    void main() { gl_FragColor = vec4(mlTone(mlSkyAt(normalize(d)) * mix(1., e, .7)), 1.); }`"+light[j:]
light=cut(light,"mlCam.position.copy(ML_MID).addScaledVector(ML_SUN, ML_FAR / 2); mlCam.lookAt","let mlRT = null")
light=cut(light,"const mlOurs = L =>","function mlBake()")

k=light.rstrip().rindex('}');light=light[:k]+"  brWoods(dt);\n}\n"
# the sky, and moving the light to a place and away again, from Carentan's file
sun=open(os.path.join(H,'carentan_sun.js'),encoding='utf-8').read()
tone=sun[sun.index("const mlTone1"):sun.index("const ML_PLACES")]
go=sun[sun.index("// the sky in any direction"):sun.index("/* ---------- Rounder trees far away")]
go=change(go,'carentan_sun.js',[
  ("const mlN = (x, z, out) => mlPlace === ML_PLACES.gulch || (mlPlace === ML_PLACES.farm && inField(x, z)) ? mlPlace.kit().n(x, z, out) : out.set(0, 1, 0);","const mlN = (x, z, out) => groundN(x, z, out);"),
  ("const mlWhere = () => !ML.on ? null : mapMode === 'gulch' && gulchBuilt ? ML_PLACES.gulch : mapMode === 'causeway' && foot.dawn > 0.5 ? ML_PLACES.farm : mapMode === 'causeway' && mntOn ? ML_PLACES.road : null;\nlet mlFlood = null; // the flooded marsh\n","const mlWhere = () => ML.on && mapMode === 'woods' ? ML_PLACES.woods : null;\n"),
  ("mlH = p === ML_PLACES.gulch ? GK_GULCH.h : groundY;","mlH = groundY;"),(" mlU.mlFlC.value.set(0); mlU.mlFlR.value = 0;"," mlU.mlMist.value = s.mist;"),
  ("mlMakeSky(s.clouds, p); mntSetWater(p);","mlMakeSky(s.clouds, p);"),
  ("for (const o of mlHidden) o.visible = true; mlHidden.length = 0;","for (const [o, was] of mlHidden) o.visible = was; mlHidden.length = 0;"),
  ("if (o.isPoints || (o.isSprite","if ((o.isPoints && o !== snow) || (o.isSprite"),("mlHidden.push(o);","mlHidden.push([o, o.visible]);"),
  ("mlPlace = null; mntSetWater(null);","mlPlace = null;"),("for (const o of mlHidden) o.visible = !causewayObjs.includes(o) || mapMode === 'causeway';","for (const [o, was] of mlHidden) o.visible = was;"),(" applyDawn(foot.dawn);",""),
])
go=go[:go.index("const mlOurs = L =>")]+"const mlOurs = L => { if (L.map === undefined) { let o = (L.near[0] || L.far[0] || {}).parent; while (o && o.parent && o.parent !== scene) o = o.parent; L.map = woodsMapObjs.includes(o); } return L.map; }; // does this patch of scenery belong to the woods?\n"
mine=open(os.path.join(H,'bastogne_woods.js'),encoding='utf-8').read().replace("/*SKY*/\n",go)
rep("  men: {                   // how the soldiers move","""  light: {                 // the winter sun in the woods (Part 1). Parts 2 and 3 keep their own light
    on: true,              // false = the old grey woods
    woods: {
      sunSide: -80, sunHeight: 23,   // degrees: where the sun stands (0 = straight ahead up the trail, 90 = on your left, -90 = on your right) and how high
      brightness: 1.0,     // the whole picture
      sun: 3.6, sunColor: [1, 0.85, 0.67],     // strength and colour of the sun
      sky: 0.40, skyColor: [0.46, 0.65, 1.08], // strength and colour of the light in the shade: lower = darker shadows
      haze: 0.0165,        // the morning fog: bigger = you can't see as far (looks only: how far the Germans see stays the same)
      mist: 0.45,          // mist lying low between the trunks (0 = none)
      beams: 0.16,         // beams of light through gaps in the trees (0 = none)
      clouds: 0.62,        // 0 = clear sky, 1 = covered
      glare: 0.35,         // dazzle when you look at the sun
      men: 0.5,            // how dark the shadows of men are
      wind: 0.7,           // 0 = still trees, 2 = a storm
      sift: 1,             // snow sliding off the branches (0 = never, 2 = twice as often)
      splinters: true,     // wood and snow raining down when a shell bursts in the treetops (looks only)
    },
    pinesNear: 24,         // metres: pines closer than this are drawn in full, others as a photo of the same tree (bigger = slower)
    pines: true,           // better pines with snow along the twigs (false = the old ones)
    foxholes: true,        // banks of earth with logs and gear (false = the old blocky ones)
    leafGlow: 0.5,         // how much sun shines through needles
    underThings: 0.45,     // how dim it is close under trees
    eyes: 0.22,            // how much your eyes open up in the shade (0 = not at all)
    shadowDetail: 4096,    // sharpness of the shadows (phones and tablets use half)
  },
  men: {                   // how the soldiers move""")
rep("const gkHash = (x, z) =>",nature+"\n"+light+"\n"+tone+mine+"const gkHash = (x, z) =>")
rep("terMat.onBeforeCompile = sh => {\n","terMat.onBeforeCompile = sh => {\n  if (ML.on) mlPatch(sh, true);\n")
rep("const tufts = new THREE.InstancedMesh(tuftGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), TUFTS);","const tufts = new THREE.InstancedMesh(tuftGeo, new (ML.on ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial)({ vertexColors: true, side: THREE.DoubleSide }), TUFTS); tufts.material.userData.piece = 'tuft';")
rep("alphaTest: m.alphaTest || 0 }) });\n  });\n  libReady[set] = true;","alphaTest: m.alphaTest || 0 }) }); LIB[k][LIB[k].length - 1].mat.userData.piece = k; // (each piece knows what it is, so branches can sway)\n  });\n  if (set === 'bulge') brPines();\n  libReady[set] = true;")
rep("    const h = rand(8, 13) * s; woodSpots.push(tall","    const h = rand(8, 13) * s; brTreeSpots.push([x, z, h]); woodSpots.push(tall")
rep("  for (const [x, z] of HOLES) {\n    holeSpots.push(spot('foxhole', x, 0, z, 0));","  const newHoles = brHoles(); // foxholes with earth banks and gear\n  for (const [x, z] of HOLES) {\n    holeSpots.push(spot(newHoles ? 'brhole_' + 'abc'[HOLES.findIndex(h => h[0] === x && h[1] === z) % 3] : 'foxhole', x, 0, z, 0));")
rep("  if (m === 'drop') buildDrop(); if (m === 'xmas') buildXmas();\n","  if (mlPlace) mlLeave(); // (this light stays in the woods)\n  if (m === 'drop') buildDrop(); if (m === 'xmas') buildXmas();\n")
rep("  explosion(V(x, y, z), tree ? 5 : 4.5);\n","  explosion(V(x, y, z), tree ? 5 : 4.5); if (tree) brBurst(x, y, z);\n")
rep("  b.layers.forEach((m, i) => m.material.color.copy(fog).multiplyScalar(COZY.shade[i]));","  b.layers.forEach((m, i) => { m.material.color.copy(fog).multiplyScalar(COZY.shade[i]); if (mlPlace) m.material.color.lerp(fog, 0.72); }); // (paler in the morning fog)")
rep("const LIB = {}, libReady = {}, dressJobs = [], dressLods = [];","const LIB = {}, libReady = {}, dressJobs = [], dressLods = []; let brMap = true; // (true while the woods are being built)")
rep("const j = { old, set, list, o, done: false }; dressJobs.push(j); dressNow(j); }","const j = { old, set, list, o, done: false, woods: brMap }; dressJobs.push(j); dressNow(j); }")
rep("  for (const s of j.list) {\n    if (!LIB[s.n]) continue;","  for (const s of j.list) {\n    if (j.woods && LIB['br_' + s.n]) s.n = 'br_' + s.n; // the woods' own pines\n    if (!LIB[s.n]) continue;")
rep("woodsMapObjs = scene.children.slice(preMap);","woodsMapObjs = scene.children.slice(preMap); brMap = false;")
rep("const MOUND = o => ['bulge', 'mound_snow'];","const MOUND = o => ['bulge', o.heap || 'mound_snow'];")
rep("routeKit(scene, { snow: true, y: groundY, keep","routeKit(scene, { snow: true, y: groundY, heap: LIB.brmound ? 'brmound' : '', keep")
rep("size: 0.08, transparent: true, opacity: 0.85, depthWrite: false }));","size: ML.on ? 0.1 : 0.08, map: ML.on ? SOFT : null, transparent: true, opacity: 0.85, depthWrite: false })); // (round flakes)")
rep("  updateFarSoldiers(); updateShadows();\n}","  updateFarSoldiers(); updateShadows(); updateSun(dt);\n}")
rep("#vignette{position:fixed;","body.sunlit #vignette{opacity:.22}body.sunlit #game+div{opacity:.5}\n#vignette{position:fixed;")
open(F,'w',encoding='utf-8',newline='').write(s);print('bastogne woods ok')
