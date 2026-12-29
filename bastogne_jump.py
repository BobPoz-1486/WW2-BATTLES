# the jump button and climbing over low things, in Bastogne (jump.js, settings CONFIG.jump). Run after bastogne_post.py.
#   python3 bastogne_jump.py [bastogne.html]     (stops if the page already has it, or if the text it looks for has changed)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'bastogne.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'jumpTick' not in s,'the page already has it'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("  // you, on foot\n  ground: {","""  // jumping, and climbing over low things (Space, or the JUMP button)
  jump: {
    on: true,                // false = no jumping (Space fires again)
    maps: ['woods'],         // where you can jump: 'woods' = Part 1, 'drop' = Part 2, 'xmas' = Part 3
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
rep("<b>Move</b><span>WASD · Shift run · C crouch. Touch: drag on the left side</span>","<b>Move</b><span>WASD · Shift run · C crouch. Touch: drag on the left side</span>\n      <b>Jump</b><span>Part 1: Space (or JUMP) hops, and climbs over logs and low banks</span>")
rep("<span>Click (or Space) to fire;","<span>Click to fire (Space too in Parts 2 and 3);")
rep("· Q switches Garand / Thompson · C crouch' :","· Space jump or climb · Q switches Garand / Thompson · C crouch' :")
rep("'Left side: move · right side: look · SWAP","'Left side: move · right side: look · JUMP also climbs over logs · SWAP")
# moving
rep("function updateFoot(dt) {",open(os.path.join(H,'jump.js'),encoding='utf-8').read()+"function updateFoot(dt) {")
rep("(foot.seated ? 0 : vx * dt)","(foot.seated || foot.climb ? 0 : vx * dt)")
rep("(foot.seated ? 0 : vz * dt)","(foot.seated || foot.climb ? 0 : vz * dt)")
rep("  if (foot.speedNow > 0.4) { // head bob","  jumpTick(dt, fwd, str);\n  if (foot.speedNow > 0.4 && !foot.lift) { // head bob")
rep("foot.eye + Math.abs(Math.sin(foot.bobPh))","foot.eye + foot.lift - foot.dip + Math.abs(Math.sin(foot.bobPh))")
rep("foot.yaw + rand(-1, 1) * shake * 0.006, 0);","foot.yaw + rand(-1, 1) * shake * 0.006, foot.tilt);")
rep("foot.eye + pfy - 0.12)","foot.eye + pfy + foot.lift - 0.12)")
rep("aimTouch: false, yaw: 0, pitch: 0, eye: 1.65, said: {} });","aimTouch: false, yaw: 0, pitch: 0, eye: 1.65, said: {}, ...jumpFresh() });")
# busy hands: no shooting, throwing, reloading or swapping half-way over
rep("|| foot.aimTouch) && foot.reloadT <= 0;","|| foot.aimTouch) && foot.reloadT <= 0 && !foot.climb;")
rep("|| foot.fireCool > 0 || foot.throwT > 0 || foot.swapT > 0) return;","|| foot.fireCool > 0 || foot.throwT > 0 || foot.swapT > 0 || foot.climb) return;")
rep("if (foot.nades <= 0 || foot.nadeCool > 0 || foot.reloadT > 0) return;","if (foot.nades <= 0 || foot.nadeCool > 0 || foot.reloadT > 0 || foot.climb) return;")
rep("foot.throwT > 0 || foot.swapT > 0 || foot.carry) return;","foot.throwT > 0 || foot.swapT > 0 || foot.carry || foot.climb) return;")
rep("function reload() {\n","function reload() {\n  if (foot.climb) return;\n")
rep("if (foot.reloadT > 0 && (foot.reloadT -= dt) <= 0)","if (foot.reloadT > 0 && !foot.climb && (foot.reloadT -= dt) <= 0)")
rep("const lower = foot.reloadT > 0 ?","const lower = foot.climb ? climbLower() : foot.reloadT > 0 ?",2)
rep("lower = foot.reloadT > 0 ? Math.sin(Math.min(1, (wSpec().reload - foot.reloadT) / wSpec().reload) * Math.PI) : foot.throwT > 0 || foot.swapT > 0 ? 0.8 : 0;\n    v.position.lerpVectors(BAZ","lower = foot.climb ? climbLower() : foot.reloadT > 0 ? Math.sin(Math.min(1, (wSpec().reload - foot.reloadT) / wSpec().reload) * Math.PI) : foot.throwT > 0 || foot.swapT > 0 ? 0.8 : 0;\n    v.position.lerpVectors(BAZ")
rep("  hitMarker: 0, speedNow: 0","  hitMarker: 0, speedNow: 0") if False else None
open(F,'w',encoding='utf-8',newline='').write(s);print('bastogne jump ok')
