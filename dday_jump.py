# the jump button and climbing over low things, on foot in D-Day (jump.js, settings CONFIG.jump). Run last on dday.html.
#   python3 dday_jump.py [dday.html]     (stops if the page already has it, or if the text it looks for has changed)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'dday.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'jumpTick' not in s,'the page already has it'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("  ground: {\n","""  // jumping on foot, and climbing over low things (Space, or the JUMP button; in the plane, under the parachute and in the boat Space does what it always did)
  jump: {
    on: true,                // false = no jumping (Space fires again)
    maps: ['normandy', 'manor', 'beach'], // where you can jump: 'normandy' = the paratrooper on the ground, 'manor' = Brécourt Manor, 'beach' = Omaha Beach
    height: 0.45,            // how high a hop is, in metres (you carry a heavy pack)
    wait: 0.45,              // seconds between landing and the next jump
    climbTime: 0.85,         // seconds to climb over something low (you can't shoot while you climb)
    climbRise: 0.65,         // how far your eyes go up on the way over, in metres
    climbReach: 0.7,         // how close you must be, in metres
    climbMax: 3.6,           // the widest thing you can climb over, in metres
  },
  ground: {
""")
# the button and the keys
rep("#fbUse{right:calc(20px","#fbJump{right:calc(132px + env(safe-area-inset-right));bottom:calc(182px + env(safe-area-inset-bottom));display:none}\n#fbJump.show{display:block}\n#fbUse{right:calc(20px")
rep('<button class="fb" id="fbCrouch">CROUCH</button>','<button class="fb" id="fbCrouch">CROUCH</button><button class="fb" id="fbJump">JUMP</button>')
rep("fbtn('fbCrouch', () => {","fbtn('fbJump', () => hop()); fbtn('fbCrouch', () => {")
rep("  else if ((e.code === 'Space' || e.code === 'KeyE') && !e.repeat) action();","  else if (e.code === 'Space' && phase === 'foot' && jumpOn()) { if (!e.repeat) hop(); }\n  else if ((e.code === 'Space' || e.code === 'KeyE') && !e.repeat) action();")
rep("if ((carry.trigger || keys.Space) && gun().auto) shoot();","if ((carry.trigger || (keys.Space && !jumpOn())) && gun().auto) shoot();")
rep("C crouch · Shift run. Touch: left side moves","C crouch · Shift run · Space (or JUMP) hops, and climbs over sandbags, crates and low banks. Touch: left side moves")
# moving (the shared jump.js; 'jump' is already the leap out of the plane here, so on foot it is called hop)
JS=open(os.path.join(H,'jump.js'),encoding='utf-8').read()
def js(a,b,n=1):
    global JS
    assert JS.count(a)==n,('MISS in jump.js',JS.count(a),a); JS=JS.replace(a,b)
js("const noClimb = (x, z) => mapMode === 'xmas' && z > BLOCK_Z; // the roadblock of felled trees in Part 3 is the end of the map","""const noClimb = (x, z) => inWater(x, z);
const squareOf = (x, z) => Math.floor((z - GRID.z0) / GRID.cs) * GRID.nx + Math.floor((x - GRID.x0) / GRID.cs);
const beachLow = new Set(); // Omaha: the squares you may climb over (sand ridges, trench edges, the cover round the lookout post). All the rest there is wire, mines, brambles or steel
let laneBars = null;        // the paratrooper's lanes: low squares you may not climb over
function canClimb(x, z) { // is this low square something you can get over?
  if (mapMode === 'beach') return beachLow.has(squareOf(x, z));
  if (mapMode === 'manor') return true;
  if (!laneBars) { // the low walls in the hedge gaps (the fields behind them are not part of the level), the barricade at the west end of the village (the same), the well, the flagpole, and the windows of the open houses
    laneBars = new Set(lowCells.map(c => squareOf(c.x, c.z)));
    for (const [cx, cz, r] of [[VH_WELL.x, VH_WELL.z, 1], [FL.x, FL.z, 0.5]]) for (const i of [-r, r]) for (const j of [-r, r]) laneBars.add(squareOf(cx + i * 0.9, cz + j * 0.9));
    for (let z = VZ - 14; z <= VZ + 14; z++) for (const x of [VX - 43.9, VX - 43, VX - 42.1]) laneBars.add(squareOf(x, z));
    if (VW.on) for (const H of VW.houses) for (let j = 0; j < 7; j++) for (const i of [0, 4]) laneBars.add(squareOf(VX + VW_X[0] + 1 + i * 2, VZ + H.walk + 1 + j * 2));
  }
  return !laneBars.has(squareOf(x, z));
}
const jumpFree = () => !inWater(player.pos.x, player.pos.z) && !(mapMode === 'beach' && bs.placing) && !(mapMode === 'manor' && manorPlaceT >= 0); // not in water, or with an explosive in your hands""")
js("Low things are the squares marked 3 on the walking map (logs, barricades,\n   banks of earth); trees, thick woods and the edge of the map (1 and 2) still stop you.","Low things are the squares marked 2 on the walking map that canClimb allows\n   (sandbags, crates, low banks); hedges, walls, wire and the edge of the map still stop you.")
js("v === 0 ? 0 : v === 3 ? 1 : 9","v === 0 ? 0 : v === 2 && canClimb(a + i * 0.36, b + j * 0.36) ? 1 : 9")
js("if (v === 9) return null;","if (v === 9 || noClimb(x + dx * d, z + dz * d)) return null;")
js("function jump() {\n  if (phase === 'foot' && jumpOn() && foot.carry) { msg('Too heavy to jump with this', 1.4); return; }\n","function hop() {\n")
js("|| foot.climb || foot.seated ||","|| foot.climb || !jumpFree() ||")
js("foot.lowNear = foot.seated || foot.carry ?","foot.lowNear = !jumpFree() ?")
js("foot.trigger = false;","carry.trigger = false;")
rep("function updateFoot(dt) {",JS+"function updateFoot(dt) {")
rep("nx = player.pos.x + vx * dt, nz = player.pos.z + vz * dt;","nx = player.pos.x + (foot.climb ? 0 : vx * dt), nz = player.pos.z + (foot.climb ? 0 : vz * dt);")
rep("  if (walkOn()) walkSteps(dt, ox, oz); else if (foot.speedNow > 0.4) {","  jumpTick(dt, fwd, str);\n  if (walkOn()) { const v = foot.speedNow; if (foot.lift) foot.speedNow = 0; walkSteps(dt, ox, oz); foot.speedNow = v; } else if (foot.speedNow > 0.4 && !foot.lift) {")
rep("foot.eye + Math.abs(Math.sin(foot.bobPh))","foot.eye + foot.lift - foot.dip + Math.abs(Math.sin(foot.bobPh))")
rep("foot.yaw + rand(-1, 1) * shake * 0.006, 0); if (walkOn())","foot.yaw + rand(-1, 1) * shake * 0.006, foot.tilt); if (walkOn())")
rep("camera.rotation.z = -side * 0.22;","camera.rotation.z = foot.tilt - side * 0.22;")
rep("wave: 0, lastHit: -99, lastShot: -99, aimTouch: false });","wave: 0, lastHit: -99, lastShot: -99, aimTouch: false, ...jumpFresh() });")
rep("aimTouch: false, yaw: 0, pitch: 0, eye: 1.65 });","aimTouch: false, yaw: 0, pitch: 0, eye: 1.65, ...jumpFresh() });")
rep("jumpScore: 0, rush: again });","jumpScore: 0, rush: again, ...jumpFresh() });")
# Omaha: remember which low squares are earth and sandbags
rep("low = o.low || 3, keep =","low = o.low || 3, climb = o.climb, keep =")
rep("GRID.a[k] = v; cells.push([k, v]); return true; };","GRID.a[k] = v; cells.push([k, v]); if (climb && v === low) climb.add(k); return true; };")
rep("routeKit(beachGroup, { low: 2,","routeKit(beachGroup, { low: 2, climb: beachLow,",2)
rep("gridRect(x, z, w / 2 - 0.1, d / 2 - 0.1, 2); for (const [g, c] of coverParts(kind, w, d))","gridRect(x, z, w / 2 - 0.1, d / 2 - 0.1, 2); for (let a = x - w / 2 + 0.5; a < x + w / 2; a++) for (let b = z - d / 2 + 0.5; b < z + d / 2; b++) beachLow.add(squareOf(a, b)); for (const [g, c] of coverParts(kind, w, d))")
# busy hands: no shooting, throwing, reloading or swapping half-way over
rep("|| foot.aimTouch) && foot.reloadT <= 0;","|| foot.aimTouch) && foot.reloadT <= 0 && !foot.climb;")
rep("foot.reloadT > 0 || foot.fireCool > 0 || foot.throwT > 0) return;","foot.reloadT > 0 || foot.fireCool > 0 || foot.throwT > 0 || foot.climb) return;")
rep("if (foot.nades <= 0 || foot.nadeCool > 0 || foot.reloadT > 0) return;","if (foot.nades <= 0 || foot.nadeCool > 0 || foot.reloadT > 0 || foot.climb) return;")
rep("carry.one === carry.two || foot.throwT > 0) return;","carry.one === carry.two || foot.throwT > 0 || foot.climb) return;")
rep("function reload() {\n","function reload() {\n  if (foot.climb) return;\n")
rep("function useAction() {\n","function useAction() {\n  if (foot.climb) return;\n")
rep("if (foot.reloadT > 0 && (foot.reloadT -= dt) <= 0)","if (foot.reloadT > 0 && !foot.climb && (foot.reloadT -= dt) <= 0)")
rep("const lower = foot.reloadT > 0 ?","const lower = foot.climb ? climbLower() : foot.reloadT > 0 ?")
open(F,'w',encoding='utf-8',newline='').write(s);print('dday jump ok')
