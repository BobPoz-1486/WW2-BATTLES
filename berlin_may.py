# step 5 of the Berlin upgrade, after berlin_reichstag.py: the morning of 2 May, a quiet scene after the flag (berlin_may.js).
#   python3 berlin_may.py [berlin.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'berlin.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'rkOn' in s and 'mayOn' not in s,'run berlin_reichstag.py first, and this only once'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
js=open(os.path.join(H,'berlin_may.js'),encoding='utf-8').read()
# settings
rep("    scoring: { mg: 1500, door: 1000, floor: 1000, roof: 2000, flag: 5000 },","""    ending: {                // the morning of 2 May: a quiet walk down through the building after the flag (your medal is already decided)
      on: true,              // false = the part ends on the roof, as before
      prisoners: 10,         // Germans who come up from the cellar
      gap: 2.6,              // seconds between them
      sun: 2.7, sky: 0.62, brightness: 0.88, // the light that morning
      sunSide: -112,         // where the sun stands: 0 = behind the Reichstag, -90 = right, 180 = behind you
      rooms: 3.3,            // how much brighter it is indoors
      lamp: 1.1,             // the lamp by the cellar door
    },
    scoring: { mg: 1500, door: 1000, floor: 1000, roof: 2000, flag: 5000 },""")
rep("const gkHash = (x, z) =>",js+"const gkHash = (x, z) =>")
# the light
rep("mapMode === 'house' && rkOn ? (bcNight","mapMode === 'house' && rkOn ? (mayOn() && !bcNight ? ML_PLACES.may : bcNight")
rep("s.brightness = RS.brightness * (inn ? RS.rooms : 1)","{ const E = mlPlace === ML_PLACES.may ? RE : RS; s.brightness = E.brightness * (inn ? E.rooms : 1); }")
rep("a = vec3(.66, .045, .04) * (.75","a = mix(vec3(.40, .018, .018), vec3(.66, .045, .04), mlNight) * (.75")
rep("(mlSkyC * .5 + mlHzB * .35);`, { set: { color: '#b3171b'","(mlSkyC * .5 + mlHzB * .35) * mix(.12, 1., mlNight);`, { set: { color: '#b3171b'")
# guns on their backs
rep("const calm = s.de && (!s.alerted || s.role === 'surrender') && !bmAims(s)","const calm = mayOn() && !s.de ? M.v < 2.2 : s.de && (!s.alerted || s.role === 'surrender') && !bmAims(s)")
rep("if (s.role === 'surrender') stHands(s, M, mnA);","if (mayOn() && !s.de) mayPose(s, M, mnA); else if (s.role === 'surrender') stHands(s, M, mnA);")
# into the scene, and round it
rep("const HOUSE_CPS = ['square', 'hall', 'roof'];","const HOUSE_CPS = ['square', 'hall', 'roof', 'may'];")
rep("    if (foot.stageT > 6) endPart(true);\n  }\n}\nfunction gunShotAt","    if (foot.stageT > 6) { if (RE.on) mayBegin(); else endPart(true); }\n  }\n}\nfunction gunShotAt")
rep("setUse(houseUseKind()); updateFlag(dt);\n","setUse(houseUseKind()); updateFlag(dt);\n  if (st === 'may') { mayStage(dt); return; }\n")
rep("  if (foot.useBusy) return null;\n  const P = player.pos, st = foot.stage, near = (v, r) => Math.hypot(P.x - v.x, P.z - v.z) < r;\n  if (st === 'door'","  if (foot.useBusy) return null;\n  const P = player.pos, st = foot.stage, near = (v, r) => Math.hypot(P.x - v.x, P.z - v.z) < r;\n  if (st === 'may') return mayUse();\n  if (st === 'door'")
rep("function houseUse(kind) {\n","function houseUse(kind) {\n  if (kind === 'mayHatch' || kind === 'mayDown') return mayGo(kind);\n")
rep("roof: 'GO UP ONTO THE ROOF',","roof: 'GO UP ONTO THE ROOF', mayHatch: 'CLIMB DOWN', mayDown: 'GO DOWN TO THE GROUND FLOOR',")
rep("  for (const m of reichMGs) m.crew = null;\n  setStreetLight(cp === 'roof');","  for (const m of reichMGs) m.crew = null;\n  if (mayG) { mayG.visible = false; maySolid(false); }\n  if (cp === 'may') { mayMorning(); return; }\n  setStreetLight(cp === 'roof');")
rep("  startGlideIn();\n  initAudio();","  document.body.classList.remove('quiet'); if (cp !== 'may') startGlideIn();\n  initAudio();")
rep("function restartGame() { show(null); run.deaths++;","function restartGame() { show(null); if (!mayOn()) run.deaths++;")
# no guns, no war, no clock
rep("if (st !== 'won') foot.runT += dt;","if (st !== 'won' && st !== 'may') foot.runT += dt;")
rep("phase === 'menu') && foot.stage !== 'won';","phase === 'menu') && foot.stage !== 'won' && !mayOn();")
rep("const warLevel = () => 0.5;","const warLevel = () => phase !== 'menu' && foot.stage === 'may' ? 0 : 0.5;")
rep("function shoot() {\n","function shoot() {\n  if (mayOn()) return;\n"); rep("function throwNade() {\n","function throwNade() {\n  if (mayOn()) return;\n"); rep("function reload() {\n","function reload() {\n  if (mayOn()) return;\n"); rep("function swapWeapon() {\n","function swapWeapon() {\n  if (mayOn()) return;\n")
rep("    if (s.role === 'surrender') { updateSurrender(s, dt); continue; } // hands up","    if (s.may) { mayMan(s, dt); continue; } // (the morning of 2 May)\n    if (s.role === 'surrender') { updateSurrender(s, dt); continue; } // hands up")
rep("body.film #hud,body.film #hurt{visibility:hidden}","body.film #hud,body.film #hurt{visibility:hidden}\nbody.quiet #ammo,body.quiet #fbFire,body.quiet #fbAim,body.quiet #fbReload,body.quiet #fbNade,body.quiet #fbSwap{display:none!important}")
rep("    if (foot.aim < 0.5 && foot.reloadT <= 0) { // small hip-fire","    if (foot.aim < 0.5 && foot.reloadT <= 0 && !mayOn()) { // small hip-fire")
# the end of the part
rep("  if (!success) run.deaths++;\n  const time = foot.runT + run.deaths * CM.deathPenalty;\n  const score = foot.score +","  if (!success) run.deaths++;\n  const done = success && mayOn() ? foot.done : null; if (done) run.deaths = done.deaths; // (decided on the roof)\n  const time = foot.runT + run.deaths * CM.deathPenalty;\n  const score = done ? done.score : foot.score +")
rep("  let newBest = false, best = bests[foot.part];","  let newBest = !!(done && done.newBest), best = bests[foot.part];")
rep("p2 ? (success ? 'The red flag flies over the Reichstag. Down in","p2 ? (done ? 'The guns are silent. The last Germans have come up from the cellars, and the red flag flies over the Reichstag in the morning sun. For the men on the steps, the war is over.' + (newBest ? ' A new best!' : '') : success ? 'The red flag flies over the Reichstag. Down in")
rep("    end: () => { const R = TOP_FLOOR * FLOOR_H; return moveShot(V(5, R + 5.5, 10)","    end: () => { const R = TOP_FLOOR * FLOOR_H; if (mayOn()) return moveShot(V(-13, 4, 21), V(-24, R + 20, 34), V(0, 5, 4), V(-0.4, R + 5, -0.5)); return moveShot(V(5, R + 5.5, 10)")
open(F,'w',encoding='utf-8',newline='').write(s);print('berlin may ok')
