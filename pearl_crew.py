# step 3 of the Pearl Harbor upgrade: your gun and crew (pearl_crew.js, pearl_moves.js). Run after pearl_ships.py.
#   python3 pearl_crew.py [pearl.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'pearl.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'cwFrame' not in s,'the page already has it'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
rd=lambda f:open(os.path.join(H,f),encoding='utf-8').read()
rep("  harbor: {                // the harbour around you","""  crew: {                  // your gun, its tub and the sailors (needs ships.on)
    on: true,                // false = the old gun and the old stiff sailors
    deck: 1,                 // 0 = only the two men in your tub, 1 = the whole deck busy
    freshCan: 9,             // seconds of firing before the loader fetches a new ammunition can (only for show)
    duck: true,              // everybody ducks when something big goes off close by
    brass: 400,              // how many empty shell cases stay lying about
  },
  harbor: {                // the harbour around you""")
rep("/* ---------- Main loop ---------- */",rd('pearl_moves.js')+rd('pearl_crew.js')+"\n/* ---------- Main loop ---------- */")
rep("  psFrame(dt);\n  plFrame(dt);","  psFrame(dt); cwFrame(dt);\n  plFrame(dt);")
rep("    ejectCasing(muzzles[barrel].position.x);","    if (cwReady) cwEject(muzzles[barrel].position.x); else ejectCasing(muzzles[barrel].position.x);")
rep("  // your gun: new mount, barrels that kick, the big ring sight\n","  for (const c of sight.children) if (c !== sightDot) c.visible = false; for (const { geo, mat } of LIB.ring) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; sight.add(m); }\n  if (CW.on && PS.on) { handsOff(glideIn.pending || glideIn.t < 1); return; } // (the gun, tub and crew come from pearl_crew.js)\n  // your gun: new mount, barrels that kick, the big ring sight\n")
rep("  for (const c of sight.children) if (c !== sightDot) c.visible = false; put(sight, 'ring');\n","")
rep("s1: 3, color: '#cfcac0', op: 0.35, vy: 1 }","s1: 2.6, color: '#cfcac0', op: CW.on ? 0.15 : 0.35, vy: 1 }") # (your own gun smoke doesn't hide the target)
rep("(!small || plSh.n++ % 3 === 0)","plSh.n++ % (small ? 3 : CONFIG.crew.on ? 2 : 1) === 0") # (close shadows redrawn every second frame: pays for the new crew)
rep("psP.z / .3)","psP.z / .17)",3) # (narrower deck planks, now that men stand on them)
open(F,'w',encoding='utf-8',newline='').write(s);print('pearl crew ok')
