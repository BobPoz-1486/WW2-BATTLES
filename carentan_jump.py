# the jump button and climbing over low things, in Carentan (jump.js, settings CONFIG.jump). Run after carentan_square.py.
#   python3 carentan_jump.py [carentan.html]     (stops if the page already has it, or if the text it looks for has changed)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'carentan.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'jumpTick' not in s,'the page already has it'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("  // you, on foot\n  ground: {","""  // jumping, and climbing over low things (Space, or the JUMP button)
  jump: {
    on: true,                // false = no jumping (Space fires again)
    maps: ['causeway', 'town', 'gulch'], // where you can jump: 'causeway' = Part 1, 'town' = Part 2, 'gulch' = Part 3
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
rep("<b>Move</b><span>WASD · Shift run · C crouch. Touch: drag on the left side</span>","<b>Move</b><span>WASD · Shift run · C crouch. Touch: drag on the left side</span>\n      <b>Jump</b><span>Space (or JUMP) hops, and climbs over sandbags, banks and furniture</span>")
# moving (the shared jump.js, with Carentan's own places where you can't)
JS=open(os.path.join(H,'jump.js'),encoding='utf-8').read()
def js(a,b):
    global JS
    assert JS.count(a)==1,('MISS in jump.js',a); JS=JS.replace(a,b)
js("const noClimb = (x, z) => mapMode === 'xmas' && z > BLOCK_Z; // the roadblock of felled trees in Part 3 is the end of the map","""const STALLS = [[8, -165], [20.5, -181], [-5, -176]]; // (as placed in carentan_town.js)
const deepWater = (x, z) => groundY(x, z) < WATER_Y - 0.6;
// low things you can't climb: the streams and bridge railings, the steel gate and its wire, the flagpole, the foot of the sniper's tower, the balconies, the market stalls (an awning) and the steel crosses
const noClimb = (x, z) => deepWater(x, z) || (mapMode === 'causeway' && (inChannel(z) || Math.abs(z - GATE_Z) < 3))
  || (mapMode === 'town' && (Math.abs(z + 148.4) < 0.9 || STALLS.some(([a, b]) => Math.hypot(x - a, z - b) < 1.8) || (Math.abs(x - 8.5) < 0.9 && Math.abs(z + 188.5) < 0.9) || (Math.abs(x - 0.5) < 0.9 && Math.abs(z + 211.5) < 0.9) || WINDOW_MEN.some(([a, b]) => Math.abs(x - Math.floor(a) - 0.5) < 0.9 && Math.abs(z - Math.floor(b) - 0.5) < 0.9)));
const jumpFree = () => !(foot.fixT > 0) && !deepWater(player.pos.x, player.pos.z); // not in deep water, or while you fix your bayonet""")
js("Low things are the squares marked 3 on the walking map (logs, barricades,\n   banks of earth); trees, thick woods and the edge of the map (1 and 2) still stop you.","Low things are the squares marked 2 or 3 on the walking map (sandbags, banks,\n   furniture), less those in noClimb; hedges, walls and the edge of the map (1) still stop you.")
js("v === 0 ? 0 : v === 3 ? 1 : 9","v === 0 ? 0 : v === 3 || v === 2 ? 1 : 9")
js("if (v === 9) return null;","if (v === 9 || noClimb(x + dx * d, z + dz * d)) return null;")
js("|| foot.climb || foot.seated ||","|| foot.climb || !jumpFree() ||")
js("foot.lowNear = foot.seated || foot.carry ?","foot.lowNear = !jumpFree() ?")
rep("function updateFoot(dt) {",JS+"function updateFoot(dt) {")
rep("nx = player.pos.x + vx * dt, nz = player.pos.z + vz * dt;","nx = player.pos.x + (foot.climb ? 0 : vx * dt), nz = player.pos.z + (foot.climb ? 0 : vz * dt);")
rep("  if (foot.speedNow > 0.4) { // head bob","  jumpTick(dt, fwd, str);\n  if (foot.speedNow > 0.4 && !foot.lift) { // head bob")
rep("foot.eye + Math.abs(Math.sin(foot.bobPh))","foot.eye + foot.lift - foot.dip + Math.abs(Math.sin(foot.bobPh))")
rep("foot.yaw + rand(-1, 1) * shake * 0.006, 0);","foot.yaw + rand(-1, 1) * shake * 0.006, foot.tilt);")
rep("bayonet: false, fixT: 0, said: {} });","bayonet: false, fixT: 0, said: {}, ...jumpFresh() });")
# busy hands: no shooting, throwing, reloading or swapping half-way over
rep("|| foot.aimTouch) && foot.reloadT <= 0;","|| foot.aimTouch) && foot.reloadT <= 0 && !foot.climb;")
rep("foot.reloadT > 0 || foot.fireCool > 0 || foot.throwT > 0) return;","foot.reloadT > 0 || foot.fireCool > 0 || foot.throwT > 0 || foot.climb) return;")
rep("if (foot.nades <= 0 || foot.nadeCool > 0 || foot.reloadT > 0) return;","if (foot.nades <= 0 || foot.nadeCool > 0 || foot.reloadT > 0 || foot.climb) return;")
rep("if (phase !== 'foot' || !foot.hasBazooka) return;","if (phase !== 'foot' || !foot.hasBazooka || foot.climb) return;")
rep("function reload() {\n","function reload() {\n  if (foot.climb) return;\n")
rep("if (foot.reloadT > 0 && (foot.reloadT -= dt) <= 0)","if (foot.reloadT > 0 && !foot.climb && (foot.reloadT -= dt) <= 0)")
rep("const lower = foot.reloadT > 0 ?","const lower = foot.climb ? climbLower() : foot.reloadT > 0 ?")
rep("(foot.throwT > 0 ? 0.3 : 0);","(foot.throwT > 0 ? 0.3 : 0) + climbLower() * 0.3;")
open(F,'w',encoding='utf-8',newline='').write(s);print('carentan jump ok')
