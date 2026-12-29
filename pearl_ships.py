# step 2 of the Pearl Harbor upgrade: the ships (pearl_ships.js). Run after pearl_light.py.
#   python3 pearl_ships.py [pearl.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'pearl.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'psFrame' not in s,'the page already has it'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
js=open(os.path.join(H,'pearl_ships.js'),encoding='utf-8').read()
rep("  harbor: {                // the harbour around you","""  ships: {                 // the battleships, the repair ship and the destroyers
    on: true,                // false = the old ships, all alike
    hull: '#4a545c',         // the dark war paint of 1941
    tops: '#79838a',         // masts and lookout tops, painted lighter
    deck: '#857259',         // the wooden decks
    wear: 1,                 // rust, dirt and weathering: 0 = fresh from the yard, 1.5 = neglected
    damage: true,            // scorch marks, lists, and Arizona's caved-in bow
    detail: 420,             // how near a ship must be (metres) to be drawn with every rail and wire
    tub: 0.72,               // how dark your own gun tub is painted
  },
  harbor: {                // the harbour around you""")
rep("/* ---------- Main loop ---------- */",js+"\n/* ---------- Main loop ---------- */")
rep("  plFrame(dt);\n  renderer.render(scene, camera);","  psFrame(dt);\n  plFrame(dt);\n  renderer.render(scene, camera);")
rep("  for (const sh of [...ships, ...extraShips]) { // battleships and destroyers","  if (!PS.on) for (const sh of [...ships, ...extraShips]) { // battleships and destroyers")
rep("  s.hp = Math.max(0, s.hp - dmg);\n  if (s.emitters.length < 4)","  s.hp = Math.max(0, s.hp - dmg); psHit(s, where, dmg);\n  if (s.emitters.length < 4)")
rep("    s.hp = CONFIG.shipHealth; s.sunk = false; s.sinkT = 0; s.emitters = []; s.oil = false;","    s.hp = CONFIG.shipHealth; s.sunk = false; s.sinkT = 0; s.emitters = []; s.oil = false; s.psHits = [];")
open(F,'w',encoding='utf-8',newline='').write(s);print('pearl ships ok')
