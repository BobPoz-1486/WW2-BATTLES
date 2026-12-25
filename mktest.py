s=open('/home/user/ww2-game/bastogne.html').read()
hook = "window.__g = { addSoldier, get SG() { return SG; }, get foot() { return foot; }, get soldiers() { return soldiers; }, get player() { return player; }, get phase() { return phase; }, startPart, mgs, get run() { return run; }, hitPlayerFoot, gridAt, scene, renderer, los, groundY, get mt() { return mt; }, swapWeapon, shoot, useAction, endPart, mgLive, killSoldier, camera, selectWeapon, throwNade, pFloorY, baseY, HOLES, MG_HOLE, holeAt, nearestHole, barrage, tank, inHole, waveLeft, shellHit, bundles, halftracks, p47s, planes, MARKS, JEEP, DROP_HOLES, get mapMode() { return mapMode; }, dropCarry, mark, WALL_GAPS, xtanks, prockets, pak, shermans, CP_SPOT, ROCKET_CART, XMAS_HOLES, td, BLOCK_Z };\n"
a="window.claude?.hot?.snapshot?.(() => ({}));"
assert s.count(a)==1
s=s.replace(a, hook+a)
open('/tmp/claude-0/s/250649708940/scratchpad/bt.html','w').write(s)
