# step after eight.py: real sun, sky and shadows, wind and dirt, walking, and how soldiers move, for Brécourt Manor. Changes the finished dday.html in the folder above/beside it.
#   python3 manorlight.py [dday.html]     (stops if the page already has the light, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'dday.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'manor.light' not in s,'this page already has the light'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("  polish: { // picture polish","""  men: {                   // how the soldiers move at Brécourt Manor, in the paratrooper level and on Omaha Beach (men). Looks only: aim, speed and hits stay the same
    on: true,              // false = the old stiff soldiers
    falls: true,           // several ways of falling (false = always the same one)
    duck: true,            // Germans flinch when your bullet passes close by
    walkersNear: 60,       // metres: walking men closer than this are drawn moving (standing men use polish.farSoldier)
    rides: true,           // also the men in the landing craft and in the plane (false = the old stiff ones there)
    beachNear: 32,         // the same on Omaha Beach, where there are many more men about
  },
  polish: { // picture polish""")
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
rep("function buildManor() {\n","\n".join(open(os.path.join(H,f),encoding='utf-8').read() for f in ('manor_nature.js','manor_walk.js','manor_moves.js','manor_men.js','ride_men.js'))+"\n"+open(os.path.join(H,'manor_light.js'),encoding='utf-8').read()+"\nfunction buildManor() {\n")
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
# soldiers: real human moves (here and in the paratrooper level)
rep("function animateSoldier(s, dt) {\n","function animateSoldier(s, dt) {\n  if (menOn(s)) return menAnimate(s, dt);\n")
rep("function muzzle(s, out) { return out","function muzzle(s, out) { if (s.mm && menMuzzle(s, out)) return out; return out")
rep("function soldierShot(s, t, mg) {\n","function soldierShot(s, t, mg) {\n  menShot(s, mg);\n")
rep("  if (hit && (ht < range || Math.random() < range / ht)) { killSoldier(hit, true); return true; }\n","  if (hit && (ht < range || Math.random() < range / ht)) { killSoldier(hit, true); return true; }\n  menNearMiss(o, T1, endT);\n")
rep("function clearSoldiers() {\n","function clearSoldiers() {\n  menClear();\n")
rep("for (const o of s.farParts) o.visible = !far;","for (const o of s.farParts) o.visible = !far && !s.mm; if (s.mm) s.mm.g.visible = !far;")
rep("    const ok = F > 0 && !s.crouch","    const ok = F > 0 && !(s.mm && (!s.alive || s.mm.kneel || (s.moving > 0.2 && Math.hypot(s.pos.x - cx, s.pos.z - cz) < (mapMode === 'beach' ? MN.beachNear : MN.walkersNear)))) && !s.crouch")
rep("    if (!s.alive) { if (s.deadT > 0.4) put(","    if (!s.alive && s.mm) { if (s.mm.down) put(s.mm.lie.x, polFeetY(s), s.mm.lie.z, 0.9, 2.1, s.mm.lie.yaw); continue; }\n    if (!s.alive) { if (s.deadT > 0.4) put(")
rep("for (const s of soldiers) if (s.alive && !s.gone && s.g.visible && Math.hypot(s.pos.x - camera.position.x, s.pos.z - camera.position.z) < 60) put(s.pos.x, s.pos.z, s.crouch ? 1.1 : 1.8);","for (const s of soldiers) if ((s.alive || (s.mm && !s.mm.down)) && !s.gone && s.g.visible && Math.hypot(s.pos.x - camera.position.x, s.pos.z - camera.position.z) < 60) put(s.pos.x, s.pos.z, s.mm && !s.far ? s.mm.tall : s.crouch ? 1.1 : 1.8);")
# the D-Day village: real houses, cobbled streets, a church with a clock
rep("  polish: { // picture polish","""  village: {               // the village in the paratrooper level (village)
    on: true,              // false = the old plain houses
    litWindows: 0.07,      // share of windows with a lamp still burning (0 = all dark)
    cobbles: true,         // paved streets
    inside: true,          // two houses on the west side you can walk through, and the garden lane behind them
    gardenHint: true,      // the sergeant tells you about them
    damage: 4,             // how many shelled houses (0 to 4)
    burning: true,         // the house on fire is burnt out, with flames in its windows
    rubbleCover: true,     // heaps of rubble are cover for you and the Germans (false = only looks)
    windowsFrom: 46,       // metres: windows further away than this are drawn in a simpler shape (faster)
    drawFrom: 210,         // metres: from further away the houses are drawn plain (faster)
  },
  polish: { // picture polish""")
rep("    hedgerow:      { file: 'hedgerow.glb' },","    village:       { file: 'village.glb' },        // tiled roofs, shuttered windows, doors and chimneys\n    hedgerow:      { file: 'hedgerow.glb' },")
rep("  hedgerow: (G, root) => libFrom('hedgerow', root), omaha:","  village: (G, root) => libFrom('village', root), hedgerow: (G, root) => libFrom('hedgerow', root), omaha:")
# (the painted ground is a few enormous triangles, too coarse to lay a street on: the village gets its own finer piece of it)
rep("hole.lineTo(B.x0, -B.z0); disc.holes.push(hole);","hole.lineTo(B.x0, -B.z0); disc.holes.push(hole);\n  const P = VILLAGE_PATCH; hole.curves.length = 0; hole.moveTo(B.x0, -B.z0); for (const [x, z] of [[B.x0, B.z1], [B.x1, B.z1], [B.x1, B.z0], [P.x1, B.z0], [P.x1, P.z0], [P.x0, P.z0], [P.x0, B.z0], [B.x0, B.z0]]) hole.lineTo(x, -z);")
rep("  scene.add(ground);\n","""  scene.add(ground);
  { const pg = new THREE.PlaneGeometry(P.x1 - P.x0, B.z0 - P.z0, 20, 14).rotateX(-Math.PI / 2).translate((P.x0 + P.x1) / 2, 0, (P.z0 + B.z0) / 2), q = pg.attributes.position; for (let i = 0; i < q.count; i++) pg.attributes.uv.setXY(i, q.getX(i) / MAP + 0.5, 0.5 - q.getZ(i) / MAP); scene.add(new THREE.Mesh(pg, ground.material)); }
""")
rep("const NORM_BOX = {","const VILLAGE_PATCH = { x0: -190, x1: 70, z0: -460 }; // the village's own piece of ground, north of the box below\nconst NORM_BOX = {")
rep("// village: stone houses along the crossroads and a church with a tall steeple\n",open(os.path.join(H,'village_houses.js'),encoding='utf-8').read()+"\n"+open(os.path.join(H,'village_damage.js'),encoding='utf-8').read()+"\n"+open(os.path.join(H,'village_inside.js'),encoding='utf-8').read()+"\n// village: stone houses along the crossroads and a church with a tall steeple\n")
rep("  scene.add(new THREE.Mesh(mergeGeos(walls), lambert('#77705f')));\n  scene.add(new THREE.Mesh(mergeGeos(roofs), new THREE.MeshLambertMaterial({ color: '#2e2c30', flatShading: true })));\n","  if (VH.on) dressVillage(walls, roofs); else {\n  scene.add(new THREE.Mesh(mergeGeos(walls), lambert('#77705f')));\n  scene.add(new THREE.Mesh(mergeGeos(roofs), new THREE.MeshLambertMaterial({ color: '#2e2c30', flatShading: true }))); }\n")
rep("for (const c of lowCells) gridRect(c.x, c.z, 0.5, 0.5, 2);\n","for (const c of lowCells) gridRect(c.x, c.z, 0.5, 0.5, 2);\nif (VH.on) gridRect(VH_WELL.x, VH_WELL.z, 0.9, 0.9, 2); // the well\n")
rep("  scene.add(new THREE.Mesh(mergeColored(parts), tColorMat));\n\n  // far away: farms","  vwSquares(parts);\n  scene.add(new THREE.Mesh(mergeColored(parts), tColorMat));\n  vdStreet(); // rubble from the shelled houses\n\n  // far away: farms")
rep("  for (const s of [-1, 1]) wall(VX + s * 13, VZ + 13, VX + s * 13, VZ + ARM - 10); ","  wall(VX + 13, VZ + 13, VX + 13, VZ + ARM - 10); vwGardenWalls(wall); ")
rep("  for (const s of [-1, 1]) wall(VX - 44, VZ + s * 13, VX - 13, VZ + s * 13); ","  wall(VX - 44, VZ - 13, VX - 13, VZ - 13); ")
# smarter Germans in the village
rep("  village: {               // the village","""  brains: {                // smarter Germans in the D-Day village (brains)
    on: true,              // false = they hold one spot, like before
    runs: 16, leash: 22,   // metres: the furthest one run goes, and how far a man strays from his post
    // movers: how many run at once · nerve: near misses before he moves (lower = sooner) · flank: chance each half second that he tries your side
    // rest: seconds between two moves · blind: shots at the place he last saw you
    easy:   { movers: 1, nerve: 2,   flank: 0,    rest: 14, blind: 1 },
    normal: { movers: 2, nerve: 1.5, flank: 0.03, rest: 9,  blind: 2 },
    hard:   { movers: 3, nerve: 0.9, flank: 0.08, rest: 6,  blind: 3 },
  },
  village: {               // the village""")
rep("function updateSoldiers(dt) {\n",open(os.path.join(H,'german_brains.js'),encoding='utf-8').read()+"function updateSoldiers(dt) {\n  gbTick(dt);\n")
rep("      if (s.target && s.seen) { // fighting\n","      if (gbMove(s, dt)) { /* running to better cover, or firing blind */ } else if (s.target && s.seen) { // fighting\n")
# the crossroads flag
rep("  brains: {                // smarter Germans","""  flag: {                  // the flag at the village crossroads (flag)
    on: true,              // false = the old way: clear out every German, then wait for dawn
    radius: 10,            // metres: how close to the pole you must be
    take: 12,              // seconds to take it on your own
    mateHelp: 0.25,        // each squad mate near the flag speeds it up by this much (0.25 = 25%)
    lastChance: 30,        // seconds to win it back if they hold it at dawn
    // lose: seconds one or two Germans need to bring your flag down · wait: seconds an attacker shoots from cover before his first run · rush: how many run at once
    easy:   { lose: 40, wait: 16, rush: 1 },
    normal: { lose: 28, wait: 10, rush: 2 },
    hard:   { lose: 20, wait: 6,  rush: 3 },
  },
  brains: {                // smarter Germans""")
rep("function gbTick(dt) {",open(os.path.join(H,'village_flag.js'),encoding='utf-8').read()+"function gbTick(dt) {")
rep("if (gbMove(s, dt)) { /* running to better cover, or firing blind */ }","if (gbMove(s, dt) || flagMove(s, dt)) { /* running to better cover or for the flag, or firing blind */ }")
rep("  startGlideIn();\n  phase = 'foot'; foot.stage = stage;","  startGlideIn(); flagReset(stage);\n  phase = 'foot'; foot.stage = stage;")
rep("    foot.stage = 'hold'; foot.stageT = 0;","    flagTaken(); foot.stage = 'hold'; foot.stageT = 0;")
rep("  } else if (foot.stage === 'assault') {\n    const left = soldiers","  } else if (foot.stage === 'assault') {\n    if (flagAssault(dt)) return;\n    const left = soldiers")
rep("    setObjective(`Hold the crossroads until dawn: ${","    if (flagHold(dt, left)) { if (phase !== 'foot') return; } else setObjective(`Hold the crossroads until dawn: ${")
rep("    if ((foot.wave >= waves.length && attackers.length === 0) || foot.stageT >= GC.holdTime) endGround(true);","    if (((foot.wave >= waves.length && attackers.length === 0) || foot.stageT >= GC.holdTime) && !flagBlocksWin()) endGround(true);")
rep("body.foot #msg{top:30%}","""body.foot #msg{top:30%}
#flagbar{display:none;position:absolute;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%);width:min(230px,34vw);text-align:center;font:500 13px Oswald,sans-serif;color:#efe9d4;text-shadow:0 1px 3px #000;pointer-events:none}
#flagbar b{font-weight:500;white-space:nowrap}#flagbar div{height:9px;margin-top:4px;background:#8f2a24;border:1px solid rgba(0,0,0,.6);border-radius:4px;overflow:hidden}#flagbar i{display:block;height:100%;width:0;background:#6f9fd8}#flagbar.bad b{color:#ffb14a}@media(max-width:600px){#flagbar{top:calc(136px + env(safe-area-inset-top));width:200px}}""")
rep("  if (phase === 'foot' && d < 9) hitPlayerFoot((1 - d / 9) * BC.shellDamage","  menShellNear(x, z, 26);\n  if (phase === 'foot' && d < 9) hitPlayerFoot((1 - d / 9) * BC.shellDamage")
# the men in the landing craft and the plane
rep("myBoat.cox.g.position.set(0.3, 0.55, 4.75);","myBoat.cox.g.position.set(0.55, 1.2, 4.75); myBoat.cox.shinL.visible = myBoat.cox.shinR.visible = false;") # (he stood inside the steering cabin with only his legs showing)
rep("  for (const s of myBoat.men) {\n    if (!s.alive)","  for (const s of RD_ON() ? [] : myBoat.men) {\n    if (!s.alive)")
rep("poseBoatMan(s, s.crouchB); }\n","poseBoatMan(s, s.crouchB); }\n  boatMenReset();\n")
rep("  updateFleet(phase === 'end' ? 0 : dt);\n  myBoat.g.updateMatrixWorld();\n","  updateFleet(phase === 'end' ? 0 : dt); boatMen(dt);\n  myBoat.g.updateMatrixWorld();\n")
rep("  jumpmaster.g.rotation.z = Math.sin(mt * 1.2) * 0.03;\n","  jumpmaster.g.rotation.z = Math.sin(mt * 1.2) * 0.03;\n  planeMen(dt);\n")
# holding the bluff at Omaha
rep("    ground: {                // the shape of the beach","""    hold: {                  // the last stand on top of the bluff, after the bunker (hold)
      on: true,              // false = the level ends at the bunker, like before
      seconds: 45,           // how long you must hold (it ends sooner if you stop them all)
      warning: 5,            // seconds before the attack starts
      easy: 8, normal: 12, hard: 16, // how many Germans attack
      mates: 0.3,            // how well your squad shoots here (1 = as well as in the village); lower = more is up to you
      score: 1500,
    },
    ground: {                // the shape of the beach""")
rep("function updateBeachStage(dt) {\n  foot.stageT += dt;\n",open(os.path.join(H,'bluff_hold.js'),encoding='utf-8').read()+"function updateBeachStage(dt) {\n  foot.stageT += dt;\n  if (foot.stage === 'crest' || foot.stage === 'bhold') { updateCrest(dt); return; }\n")
rep("  coverAlong(parts, BEACH_LANE2, 14, 105, 13, ['logs', 'bags', 'berm'], [mg], lowSide);\n","  coverAlong(parts, BEACH_LANE2, 14, 105, 13, ['logs', 'bags', 'berm'], [mg], lowSide);\n  bhBuild();\n")
rep("  foot.stage = 'done'; foot.stageT = 0;\n}\nfunction nadeNearBunker","  if (BH_ON()) { toCrest(false); return; }\n  foot.stage = 'done'; foot.stageT = 0;\n}\nfunction nadeNearBunker")
rep("    else { bs.bang.set(BEACH.boatX - 3, 0, BZ(-246.3));","    else if (from === 'crest') { bs.bang.set(BEACH.boatX - 3, 0, BZ(-246.3)); blowGap(bs.bang.x); player.pos.set(BH_START[0], 0, BH_START[1]); foot.score = S.ashore + S.shingle + S.wire + S.bunker; const m = beachMGs[TARGET_MG]; m.dead = true; bs.bunkerDead = true;\n      for (let i = soldiers.length - 1; i >= 0; i--) { const s = soldiers[i]; if (s.de && Math.hypot(s.pos.x - m.pos.x, s.pos.z - m.pos.z) < 35) { scene.remove(s.g); soldiers.splice(i, 1); } } }\n    else { bs.bang.set(BEACH.boatX - 3, 0, BZ(-246.3));")
rep("if (stage === 'shingle') toShingle(true); else toBluff(true);","if (stage === 'shingle') toShingle(true); else if (stage === 'crest') toCrest(true); else toBluff(true);")
rep("bluff: 'Try again at the gap in the wire' }","bluff: 'Try again at the gap in the wire', crest: 'Try again from the bunker' }")
rep("    ? 'The bunker is silenced and your squad is on top of the bluff. Behind you, men pour through the gap you blew in the wire. You survived Omaha Beach.'","    ? BH_ON() ? 'The bunker is silenced, your flag flies on top of the bluff, and the counterattack is broken. Behind you, men pour up through the gap you blew in the wire. You survived Omaha Beach.' : 'The bunker is silenced and your squad is on top of the bluff. Behind you, men pour through the gap you blew in the wire. You survived Omaha Beach.'")
rep(": 'You fell on the bluff, within sight of the bunker.';",": st === 'crest' || st === 'bhold' ? 'You fell on top of the bluff, with the beach already behind you.' : 'You fell on the bluff, within sight of the bunker.';")
rep("      const x = camera.position.x + Math.cos(a) * r, z = camera.position.z + Math.sin(a) * r;\n","      const x = camera.position.x + Math.cos(a) * r, z = foot.stage === 'crest' || foot.stage === 'bhold' ? rand(-150, 10) : camera.position.z + Math.sin(a) * r; // (up on the bluff, the shells still fall on the beach)\n")
rep("#flagbar b{font-weight:500;","#points{display:none;gap:14px;position:absolute;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%);font:500 13px Oswald,sans-serif;color:rgba(239,233,212,.6);text-shadow:0 1px 3px #000;pointer-events:none}#points span{white-space:nowrap}#points span::before{content:'';display:inline-block;width:9px;height:9px;margin-right:5px;border:1.5px solid currentColor;border-radius:50%;vertical-align:-1px}#points .next{color:#ffe27a}#points .won{color:#8fb8e8}#points .won::before{background:currentColor}\n#flagbar b{font-weight:500;")
rep("@media(max-width:600px){#flagbar{top","@media(max-width:600px){#points{top:calc(136px + env(safe-area-inset-top))}#flagbar{top")
rep("    if (c.z < BZ(-252)) { scrub.push(c);","    if (c.z < BZ(-252)) { if (bhGap(c.x, c.z)) return; scrub.push(c);")
rep("!s.de && Math.random() < GC.allyAccuracy * clamp","!s.de && Math.random() < GC.allyAccuracy * (foot.stage === 'bhold' ? BH.mates : 1) * clamp")
rep("  menNearMiss(o, T1, endT);\n","  menNearMiss(o, T1, endT); gbNear(o, T1, endT);\n")
rep("  s.alive = false; s.deadT = 0; s.crouch = false; s.moving = 0;\n","  s.alive = false; s.deadT = 0; s.crouch = false; s.moving = 0; if (s.de) gbHeat(s.pos.x, s.pos.z, 9, 1);\n")
rep("for (const h of houses) gridRect(h.x, h.z, h.hw, h.hd, 1);","for (const h of houses) { const k = h.walk === undefined ? 0 : 0.1; gridRect(h.x, h.z, h.hw - k, h.hd - k, 1); }")
rep("const LANE_PATROLS = [[[-206, -148],","const LANE_PATROLS = [[[-211.5, -152.5],") # (the old point was inside an earth bank, so those two never walked)
rep("function updateFires(dt) {\n","function updateFires(dt) {\n  vdTick(dt); vwTick(); flagTick(dt);\n")
rep("(y < 6 && gridAt(o.x + T1.x * t, o.z + T1.z * t) === 1)) { endT","(y < 6 && gridAt(o.x + T1.x * t, o.z + T1.z * t) === 1) || vdRubbleStops(o.x + T1.x * t, y, o.z + T1.z * t) || vwStops(o.x + T1.x * t, y, o.z + T1.z * t)) { endT")
rep("        const dest = from === 'east' ? V(","        const dest = vdHide(from, k) || (from === 'east' ? V(")
rep("V(VX + rand(-4, 4), 0, VZ - 28 - rand(0, 16));","V(VX + rand(-4, 4), 0, VZ - 28 - rand(0, 16)));")
rep("  const kind = flat || warm || green ?","  const kind = mat.userData.paint ? mat.userData.paint : flat || warm || green ?")
open(F,'w',encoding='utf-8',newline='').write(s);print('manor light ok')
