# the jump button and climbing over low things, in Berlin (jump.js, settings CONFIG.jump). Run after berlin_may.py.
#   python3 berlin_jump.py [berlin.html]     (stops if the page already has it, or if the text it looks for has changed)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'berlin.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'jumpTick' not in s,'the page already has it'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("  // you, on foot\n  ground: {","""  // jumping, and climbing over low things (Space, or the JUMP button)
  jump: {
    on: true,                // false = no jumping (Space fires again)
    maps: ['city', 'house', 'push'], // where you can jump: 'city' = Part 1, 'push' = Part 2, 'house' = Part 3
    height: 0.45,            // how high a hop is, in metres (you carry a heavy pack)
    wait: 0.45,              // seconds between landing and the next jump
    climbTime: 0.85,         // seconds to climb over something low (you can't shoot while you climb)
    climbRise: 0.65,         // how far your eyes go up on the way over, in metres
    climbReach: 0.7,         // how close you must be, in metres
    climbMax: 3.6,           // the widest thing you can climb over, in metres
  },
  // you, on foot
  ground: {""")
# the button and the keys
rep("#fbUse{right:calc(20px","#fbJump{right:calc(132px + env(safe-area-inset-right));bottom:calc(182px + env(safe-area-inset-bottom));display:none}\n#fbJump.show{display:block}\n#fbUse{right:calc(20px")
rep('<button class="fb" id="fbCrouch">CROUCH</button>','<button class="fb" id="fbCrouch">CROUCH</button><button class="fb" id="fbJump">JUMP</button>')
rep("fbtn('fbUse', () => useAction());","fbtn('fbUse', () => useAction()); fbtn('fbJump', () => jump());")
rep("if (e.code === 'Space' && !e.repeat && phase === 'foot') shoot();","if (e.code === 'Space' && !e.repeat && phase === 'foot') { if (jumpOn()) jump(); else shoot(); }")
rep("e => { if (e.code === 'Space') foot.trigger = true; }","e => { if (e.code === 'Space' && !jumpOn()) foot.trigger = true; }")
rep("<b>Move</b><span>WASD · Shift run · C crouch. Touch: drag on the left side</span>","<b>Move</b><span>WASD · Shift run · C crouch. Touch: drag on the left side</span>\n      <b>Jump</b><span>Space (or JUMP) hops, and climbs over rubble, sandbags and low walls</span>")
rep("<span>Hold the mouse button (or Space) to fire","<span>Hold the mouse button to fire")
# moving (the shared jump.js, with Berlin's own places where you can't)
JS=open(os.path.join(H,'jump.js'),encoding='utf-8').read()
def js(a,b):
    global JS
    assert JS.count(a)==1,('MISS in jump.js',a); JS=JS.replace(a,b)
js("const noClimb = (x, z) => mapMode === 'xmas' && z > BLOCK_Z; // the roadblock of felled trees in Part 3 is the end of the map","const deepWater = (x, z) => groundY(x, z) < WATER_Y - 0.6;\nconst noClimb = (x, z) => deepWater(x, z) || doorShut(x, z, pfloor > 0); // not into the canal, and not out over the door when you're upstairs\nconst jumpFree = () => !foot.seated && !foot.useBusy && foot.stage !== 'may' && !deepWater(player.pos.x, player.pos.z); // not while you wait in the trench, in the canal, or on the quiet walk of 2 May")
js("if (v === 9) return null;","if (v === 9 || noClimb(x + dx * d, z + dz * d)) return null;")
js("|| foot.climb || foot.seated ||","|| foot.climb || !jumpFree() ||")
js("foot.lowNear = foot.seated || foot.carry ?","foot.lowNear = !jumpFree() ?")
js("const on = jumpOn(), b = $('fbJump');","const on = jumpOn() && !foot.seated && foot.stage !== 'may', b = $('fbJump');")
rep("function updateFoot(dt) {",JS+"function updateFoot(dt) {")
rep("(foot.seated ? 0 : vx * dt)","(foot.seated || foot.climb ? 0 : vx * dt)")
rep("(foot.seated ? 0 : vz * dt)","(foot.seated || foot.climb ? 0 : vz * dt)")
rep("  if (foot.speedNow > 0.4) { // head bob","  jumpTick(dt, fwd, str);\n  if (foot.speedNow > 0.4 && !foot.lift) { // head bob")
rep("foot.eye + Math.abs(Math.sin(foot.bobPh))","foot.eye + foot.lift - foot.dip + Math.abs(Math.sin(foot.bobPh))")
rep("foot.yaw + rand(-1, 1) * shake * 0.006, 0);","foot.yaw + rand(-1, 1) * shake * 0.006, foot.tilt);")
rep("aimTouch: false, yaw: 0, pitch: 0, eye: 1.65, said: {} });","aimTouch: false, yaw: 0, pitch: 0, eye: 1.65, said: {}, ...jumpFresh() });")
# busy hands: no shooting, throwing, reloading or swapping half-way over
rep("|| foot.aimTouch) && foot.reloadT <= 0;","|| foot.aimTouch) && foot.reloadT <= 0 && !foot.climb;")
rep("|| foot.fireCool > 0 || foot.throwT > 0 || foot.swapT > 0) return;","|| foot.fireCool > 0 || foot.throwT > 0 || foot.swapT > 0 || foot.climb) return;")
rep("if (foot.nades <= 0 || foot.nadeCool > 0 || foot.reloadT > 0) return;","if (foot.nades <= 0 || foot.nadeCool > 0 || foot.reloadT > 0 || foot.climb) return;")
rep("foot.throwT > 0 || foot.swapT > 0) return;","foot.throwT > 0 || foot.swapT > 0 || foot.climb) return;")
rep("function reload() {\n","function reload() {\n  if (foot.climb) return;\n")
rep("if (foot.reloadT > 0 && (foot.reloadT -= dt) <= 0)","if (foot.reloadT > 0 && !foot.climb && (foot.reloadT -= dt) <= 0)")
rep("const lower = foot.reloadT > 0 ?","const lower = foot.climb ? climbLower() : foot.reloadT > 0 ?",2)
# a small fix for 2 May: the way our men look round had no starting value, so their heads' turn came out as NaN
rep("M.g.remove(M.rifle); M.drop = { done: true }; }","M.g.remove(M.rifle); M.drop = { done: true }; M.look = M.look || 0; M.lookT = M.lookT || 0; }")
open(F,'w',encoding='utf-8',newline='').write(s);print('berlin jump ok')
