# step after stalingrad_snow.py: the end of Part 1 of Stalingrad, hold the corner building until the next boats land (stalingrad_hold.js).
#   python3 stalingrad_hold.py [stalingrad.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'stalingrad.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'swSnowCode' in s and 'hcBuild' not in s,'run stalingrad_snow.py first, and this only once'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
js=open(os.path.join(H,'stalingrad_hold.js'),encoding='utf-8').read()
# settings
rep("    flareEvery: 15,          // seconds between German flares at night\n","""    flareEvery: 15,          // seconds between German flares at night
    hold: {                  // after your green flare: hold the corner building until the next boats land (the medal clock stands still)
      on: true,              // false = the part ends with the flare, as it used to
      seconds: 75,           // how long until the boats land
      wave1: 7, wave2: 7, wave3: 8, // Germans in each rush across the yard
      street: 3,             // Germans who come at the front door from the street (0 = none)
      machineGun: true,      // a German machine gun at the back of the yard, from the second rush
      guards: 8,             // fresh men who run up from the boats at the end
      holes: 12,             // shell holes in the yard
      shells: 0.12,          // shells per second landing in the yard
    },
""")
rep("building: 2000, healthBonus: 10 },","building: 2000, held: 1500, healthBonus: 10 },")
# the map: room behind the building (walled off unless the fight is on), more back windows
rep("const GRID = { x0: -60, z0: -320, cs: 1, nx: 120, nz: 640 };","const GRID = { x0: -60, z0: -380, cs: 1, nx: 120, nz: 700 };")
rep("    if (Math.abs(x) < 60 && z > -330) continue; // leave the route itself clear","    if (Math.abs(x) < 60 && z > (HC.on ? -400 : -330)) continue; // leave the route itself clear")
rep("/* ---------- The river, the east bank behind you, the beach ---------- */",js+"\n/* ---------- The river, the east bank behind you, the beach ---------- */")
rep("&& Math.abs(z + 132) > r + 4);\n","&& Math.abs(z + 132) > r + 4);\n  if (HC.on) SK1.addHoles(C1.holes + HC.holes, [-31, 31, -364, -310], hcClear, 1.4, 2.6);\n")
rep("const cuts = SK1.holes.filter(h => Math.abs(h.x - x) < h.r)","const cuts = SK1.holes.filter(h => Math.abs(h.x - x) < h.r && h.z > -262)")
rep("wallZ(H.z0, H.x0, H.x1, [[-17, -13]]);  ","wallZ(H.z0, H.x0, H.x1, HC_GAPS);  ")
rep("cellsRect(-60, 60, -320, H.z0, 1);\n","cellsRect(-60, 60, -380, H.z0, 1);\n")
rep("const volgaMapObjs = scene.children.slice(preMap);","hcBuild();\nconst volgaMapObjs = scene.children.slice(preMap);")
rep("roots: () => volgaMapObjs },","roots: () => { if (hcYard) hcYard.visible = true; return volgaMapObjs; } },")
rep("makeMG(STREET_NEST.x, STREET_NEST.z, 0, false)];","makeMG(STREET_NEST.x, STREET_NEST.z, 0, false), ...(HC.on ? [makeMG(HC_NEST.x, HC_NEST.z, 0, false)] : [])];")
rep("s.pos.z < -320 || s.pos.x < -104","s.pos.z < (HC.on && mapMode === 'city' ? -374 : -320) || s.pos.x < -104")
# the stage itself
rep("  if (st !== 'won') foot.runT += dt;\n","  if (st !== 'won' && st !== 'corner') foot.runT += dt;\n")
rep("+ fmtTime(foot.runT + run.deaths * CM.deathPenalty);\n  if (foot.hintT","+ fmtTime(foot.runT + run.deaths * CM.deathPenalty) + (st === 'corner' ? ' · clock stopped' : '');\n  if (foot.hintT")
rep("  if (foot.part === 'push') { updatePushStage(dt); return; }\n","  if (foot.part === 'push') { updatePushStage(dt); return; }\n  if (hcYard) hcYard.visible = z < -225; // (only drawn when you are near)\n")
rep("""  } else if (st === 'won') {
    setObjective('The next boats are coming in');
    if (foot.stageT > 6) endPart(true);""","""  } else if (st === 'corner') hcUpdate();
  else if (st === 'won') {
    setObjective(HC.on ? 'The next boats have landed' : 'The next boats are coming in');
    if (foot.stageT > (HC.on ? 8 : 6)) endPart(true);""")
rep("  greenFlare.t = 8; noise(0.4, 'bandpass', 900, 0.6); mark.on = false;\n","  noise(0.4, 'bandpass', 900, 0.6); if (HC.on) { checkpoint('corner', 'The signal is up!'); hcBegin(); return; }\n  greenFlare.t = 8; mark.on = false;\n")
rep("    if (foot.part === 'house') { // mortar shells on the square, in front of the house","    if (foot.stage === 'corner') { const x = rand(-28, 28), z = rand(-366, -318); if (!gridAt(x, z)) { incoming.push({ t: 0.9, x, z }); whistle(); } // in the yard, never on your head\n    } else if (foot.part === 'house') { // mortar shells on the square, in front of the house")
rep("foot.stage === 'won' ? 0 : foot.part === 'house' ? CONFIG.house.shells","foot.stage === 'won' ? 0 : foot.stage === 'corner' ? HC.shells : foot.part === 'house' ? CONFIG.house.shells")
# starting again from here
rep("  if (cp !== 'house') spawnStreet();\n  spawnHouse();\n","  if (cp !== 'house' && cp !== 'corner') spawnStreet();\n  if (cp !== 'corner') spawnHouse();\n  if (HC.on) { mgs[4].crew = null; mgs[4].burst = 0; hcYard.visible = false; }\n")
rep("house: [0, -250] }[cp];","house: [0, -250], corner: [-14, -298] }[cp];")
rep("street: 20, house: 32 }[cp];","street: 20, house: 32, corner: 40 }[cp];")
rep("house: 'The corner building' }[cp], 2.5);\n    setHint('', 0);\n","house: 'The corner building', corner: 'Hold the building' }[cp], 2.5);\n    setHint('', 0);\n    if (cp === 'corner') { for (const s of soldiers) if (HC_POSTS[s.name]) s.pos.set(HC_POSTS[s.name][0], 0, HC_POSTS[s.name][1]); hcBegin(); }\n")
rep("house: 'Try again at the corner building',","house: 'Try again at the corner building', corner: 'Try again from the windows',")
# dying here costs nothing
rep("  if (!success) run.deaths++;\n","  if (!success && foot.stage !== 'corner') run.deaths++; // (holding the corner building: no penalty)\n")
rep("show(null); run.deaths++; startPart(foot.checkpoint);","show(null); if (foot.stage !== 'corner') run.deaths++; startPart(foot.checkpoint);")
rep(": 'Retrying keeps your time so far, plus ' + CM.deathPenalty + ' seconds.';",": st === 'corner' ? 'The medal clock is stopped here: trying again costs you nothing.' : 'Retrying keeps your time so far, plus ' + CM.deathPenalty + ' seconds.';")
rep("? 'The corner building is taken and the green flare is up. The next boats are landing behind you. The Guards have","? (HC.on ? 'The corner building held, and the next boats have landed behind you.' : 'The corner building is taken and the green flare is up. The next boats are landing behind you.') + ' The Guards have")
rep("'You were cut down in the street.' : 'You fell in the fight","'You were cut down in the street.' : st === 'corner' ? 'You fell at the window, but the building held.' : 'You fell in the fight")
rep("from its back window to bring in the next boats.</p>","from its back window to bring in the next boats. Then <b>hold the building</b> until they land; the medal clock stands still.</p>")
open(F,'w',encoding='utf-8',newline='').write(s);print('stalingrad hold ok')
