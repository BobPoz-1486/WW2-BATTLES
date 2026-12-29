# step after eight.py: real sun, sky and shadows for Brécourt Manor. Changes the finished dday.html in the folder above/beside it.
#   python3 manorlight.py [dday.html]     (stops if the page already has the light, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'dday.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'manor.light' not in s,'this page already has the light'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("    ground: {                // the shape of the land (metres). Set hills, lane, ditch, trench and rise to 0 for flat ground\n","""    light: {                 // the morning light at Brécourt Manor (manor.light)
      on: true,              // false = the old flat light
      brightness: 1.0,       // the whole picture
      sun: 3.3,              // strength of the sun
      sunColor: [1, 0.87, 0.68],
      sky: 0.95,             // strength of the blue light in the shade: lower = darker shadows
      skyColor: [0.42, 0.55, 0.78],
      haze: 0.0036,          // bigger = you can't see as far
      clouds: 0.40,          // 0 = clear sky, 1 = covered
      leafGlow: 0.9,         // how much sun shines through leaves
      underThings: 0.6,      // how dim it is close under hedges and trees
      eyes: 0.5,             // how much your eyes open up in the shade (0 = not at all)
      glare: 0.55,           // dazzle when you look at the sun
      shadowDetail: 4096,    // sharpness of the shadows (phones and tablets use half)
    },
    nature: {                // wind, uneven grass and dirt at Brécourt Manor (manor.nature). Needs the light above to be on
      on: true,              // false = still, even grass and clean walls
      wind: 1.0,             // 0 = no wind, 2 = a stormy day
      grass: 1900,           // clumps of long grass round your feet (fewer on phones and tablets)
      patchy: 1.0,           // 0 = the same grass everywhere, 1 = thick, thin, dry and bare patches
      dirt: 1.0,             // mud, streaks and moss on buildings, sandbags and earth banks (0 = clean)
    },
    walk: {                  // footsteps, breathing and how your body moves at Brécourt Manor (manor.walk)
      on: true,              // false = the old walking
      steps: 1.0,            // loudness of footsteps and gear (0 = silent)
      breathing: 1.0,        // loudness of your breath after running (0 = silent)
      tiredAfter: 16,        // seconds of running until you are quite out of breath (it never slows you down)
      recover: 14,           // seconds to get your breath back
      weight: 1.0,           // how slowly you speed up and stop (0 = at once, 2 = heavy)
      headMove: 1.0,         // how much your head moves with your steps (0 = not at all; also off with the device's Reduce Motion)
      gunMove: 1.0,          // how much the gun swings and trails behind (0 = not at all)
    },
    ground: {                // the shape of the land (metres). Set hills, lane, ditch, trench and rise to 0 for flat ground
""")
rep("function buildManor() {\n","\n".join(open(os.path.join(H,f),encoding='utf-8').read() for f in ('manor_nature.js','manor_walk.js'))+"\n"+open(os.path.join(H,'manor_light.js'),encoding='utf-8').read()+"\nfunction buildManor() {\n")
rep("  mgMat.onBeforeCompile = sh => {\n","  mgMat.onBeforeCompile = sh => {\n    if (ML.on) mlPatch(sh, true);\n")
rep("mat: new THREE.MeshLambertMaterial({ map: m.map || null, vertexColors: true, alphaTest: m.alphaTest || 0 }) });","mat: Object.assign(new THREE.MeshLambertMaterial({ map: m.map || null, vertexColors: true, alphaTest: m.alphaTest || 0 }), { userData: { piece: k } }) });") # each piece knows what it is, so leaves can sway
rep("  G.add(new THREE.Mesh(liftGeo(mergeColored(parts)), tColorMat));\n  const treeMesh","  G.add(NT.live ? ntBuildings(mergeColored(parts)) : new THREE.Mesh(liftGeo(mergeColored(parts)), tColorMat));\n  const treeMesh")
rep("for (const y of [0.2, 0.58]) parts.push([tf(new THREE.BoxGeometry(0.85, 0.38, 0.5), x, y, z, 0, a, 0), pick(['#7a6e52', '#867a5c'])]); };\n  for (const [x, z] of MANOR_MGS)","for (const y of [0.2, 0.58]) parts.push([tf(ntBag(), x, y, z, 0, a, 0), pick(['#7a6e52', '#867a5c'])]); };\n  for (const [x, z] of MANOR_MGS)")
rep("function plantManorTufts(x0, z0) { // grass from your feet outward, square to the slope\n","function plantManorTufts(x0, z0) { // grass from your feet outward, square to the slope\n  if (NT.live) return ntPlant(x0, z0);\n")
rep("MG.tufts = new THREE.InstancedMesh(mgTuftGeo(), new THREE.MeshBasicMaterial(","MG.tufts = NT.live ? ntTufts() : new THREE.InstancedMesh(mgTuftGeo(), new THREE[ML.on ? 'MeshLambertMaterial' : 'MeshBasicMaterial'](")
rep("moonLight.position.set(500, 420, -300);\n}","moonLight.position.set(500, 420, -300);\n  if (ML.on) { hemi.intensity = moonLight.intensity = 0; scene.background.set('#a9bccb'); scene.fog.color.set('#a9bccb'); } // (the sun and sky are worked out in manor.light instead)\n}")
rep("  updateFarSoldiers(); updateShadows();\n}","  updateFarSoldiers(); updateShadows(); updateManorLight(dt);\n}")
rep("  for (const L of dressLods) { const on = (L.sky","  for (const L of dressLods) { if (mapMode === 'manor' && !mlOurs(L)) continue; const on = (L.sky") # other levels' hedges and poles stay out of this map
rep("#vignette{position:fixed;","body.sunlit #vignette{opacity:.22}body.sunlit #game+div{opacity:.5}\n#vignette{position:fixed;")
# walking: speed that builds up, steps that fit the ground, and eyes and gun that move with them (only on this map)
rep("  const vx = (fwd * sx + str * -sz) * speed, vz = (fwd * sz + str * sx) * speed;\n","  let vx = (fwd * sx + str * -sz) * speed, vz = (fwd * sz + str * sx) * speed; if (walkOn()) [vx, vz] = walkEase(vx, vz, dt);\n")
rep("  if (foot.speedNow > 0.4) { // head bob and footsteps\n","  if (walkOn()) walkSteps(dt, ox, oz); else if (foot.speedNow > 0.4) { // head bob and footsteps\n")
rep("foot.yaw + rand(-1, 1) * shake * 0.006, 0);\n  foot.hitDirs","foot.yaw + rand(-1, 1) * shake * 0.006, 0); if (walkOn()) walkCamera(dt);\n  foot.hitDirs")
open(F,'w',encoding='utf-8',newline='').write(s);print('manor light ok')
