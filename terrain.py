# step 2 of the build: real ground for Bastogne Part 1. five.py -> terrain.py -> seven.py -> eight.py -> maps.py
import re
P='/home/user/ww2-battles-live/workshop/out/stage/bastogne.html';s=open(P,encoding='utf-8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("function groundY(x, z) { return 0; }   // flat, snowy ground\n","")
rep("/* ---------- Building it ---------- */\n",open('/home/user/ww2-battles-live/workshop/out/terrain_a.js').read()+"\n/* ---------- Building it ---------- */\nconst tfFlat = tf, spotFlat = spot; // (inside this block, everything placed is lifted onto the ground)\n")
i=s.index("  const gr = new THREE.Mesh(new THREE.PlaneGeometry(900, 900)");j=s.index("\n",i)
s=s[:i]+"  const tf = (geo, x, y, z, ...r) => tfFlat(geo, x, y + groundY(x, z), z, ...r), low = (x, z) => Math.min(groundY(x, z), groundY(x - 0.8, z), groundY(x + 0.8, z), groundY(x, z - 0.8), groundY(x, z + 0.8)), spot = (n, x, y, z, ...r) => spotFlat(n, x, y + (/pine|fir|brush/.test(n) ? low(x, z) : groundY(x, z)), z, ...r); // (trees and bushes are sunk to the low side of a slope)"+s[j:]
i=s.index("  // two deer paths leave the trail through gaps in the firs");j=s.index("  const onPath =",i);s=s[:i]+s[j:]
a=s.index("  for (const [x, z, a] of [[-6, 10, 0.3]");b=s.index("]]) {",a);s=s[:a]+"  for (const [x, z, a] of LOGS) {"+s[b+5:]
q="    dark.push(tf(new THREE.CircleGeometry(0.95, 10).rotateX(-Math.PI / 2), x, 0.02, z));\n";k=s.index(q);s=s[:k]+s[k+len(q):]
rep(", new THREE.Mesh(mergeGeos(dark), new THREE.MeshBasicMaterial({ color: '#16120e' })));\n}\n",");\n}\n")
rep("routeKit(scene, { snow: true, keep: [[0, 44, 5]","routeKit(scene, { snow: true, y: groundY, keep: [[0, 44, 5]")
# sight, shots
rep("=== 1) return false; }\n  return true;\n}","=== 1) return false; }\n  return !(TER.h && mapMode === 'woods' && terHides(ax, az, eyeOver(ax, az), bx, bz, eyeOver(bx, bz))); // (a rise in the ground hides men too)\n}")
rep("(y < 10 && gridAt(o.x + T1.x * t, o.z + T1.z * t) === 1) || (y < 1.05 && gridAt(","(y - groundY(o.x + T1.x * t, o.z + T1.z * t) < 10 && gridAt(o.x + T1.x * t, o.z + T1.z * t) === 1) || (y - groundY(o.x + T1.x * t, o.z + T1.z * t) < 1.05 && gridAt(")
rep("T4.set(tp.x, hit ? 1.2 : rand(0.3, 2.2), tp.z)","T4.set(tp.x, groundY(tp.x, tp.z) + (hit ? 1.2 : rand(0.3, 2.2)), tp.z)")
# a fallen man lies along the slope
rep("s.g.rotation.set(-k * 1.45, s.yaw, 0);","s.g.rotation.set(-k * (1.45 - Math.atan((groundY(s.pos.x - Math.sin(s.yaw) * 1.6, s.pos.z - Math.cos(s.yaw) * 1.6) - groundY(s.pos.x, s.pos.z)) / 1.6)), s.yaw, 0);")
# machine guns
rep("flash.position.set(x + Math.sin(yaw) * 0.9, 1.0, z + Math.cos(yaw) * 0.9);","flash.position.set(x + Math.sin(yaw) * 0.9, groundY(x, z) + 1.0, z + Math.cos(yaw) * 0.9);")
rep("FIELD_NEST.x + 1.6, y, FIELD_NEST.z + dz,","FIELD_NEST.x + 1.6, y + groundY(FIELD_NEST.x, FIELD_NEST.z), FIELD_NEST.z + dz,")
rep("mg.aim.y = mg.kind === 'player' ? pFloorY() + 1.1 : 0;","mg.aim.y = groundY(mg.aim.x, mg.aim.z) + (mg.kind === 'player' ? pFloorY() + 1.1 : 0);")
# shells
rep("const y = tree ? rand(6, 9) : 0.5, R =","const gy = groundY(x, z), y = gy + (tree ? rand(6, 9) : 0.5), R =")
rep("T1.set(x + rand(-1, 1), 0.3, z + rand(-1, 1)), { life: rand(1.2, 2), s0: 1, s1: 3, color: i % 2 ? '#eef0f2'","T1.set(x + rand(-1, 1), gy + 0.3, z + rand(-1, 1)), { life: rand(1.2, 2), s0: 1, s1: 3, color: i % 2 ? '#eef0f2'")
rep("if (snowPos[k + 1] < 0) {","if (snowPos[k + 1] < -3) {")
# the tank rides the ground
rep("mz = T1.set(tank.pos.x + Math.sin(a) * 4.2, 2.5, tank.pos.z","mz = T1.set(tank.pos.x + Math.sin(a) * 4.2, 2.5 + groundY(tank.pos.x, tank.pos.z), tank.pos.z")
rep("T1.copy(tank.pos).setY(2.5), { life: 5","T1.copy(tank.pos).setY(2.5 + groundY(tank.pos.x, tank.pos.z)), { life: 5")
rep("T2.copy(tank.pos).add(T1.set(-3, 1, 0))","T2.copy(tank.pos).add(T1.set(-3, 1 + groundY(tank.pos.x, tank.pos.z), 0))")
rep("  tank.g.position.copy(tank.pos); tank.g.rotation.y = Math.PI / 2; // (facing +x, toward the line)","""  { const x = tank.pos.x, z = tank.pos.z, f = groundY(x + 2.6, z), b = groundY(x - 2.6, z), l = groundY(x, z - 1.5), r = groundY(x, z + 1.5); // it tips over every rise (facing +x, toward the line)
    tank.g.rotation.order = 'YXZ'; tank.g.position.set(x, (f + b + l + r) / 4, z); tank.g.rotation.set(-Math.atan2(f - b, 5.2), Math.PI / 2, Math.atan2(l - r, 3)); }""")
rep("hale.pos : player.pos).setY(1.2); rocket.to.copy(tank.pos).setY(1.4);","hale.pos : player.pos); rocket.from.y = groundY(rocket.from.x, rocket.from.z) + 1.2; rocket.to.copy(tank.pos).setY(1.4 + groundY(tank.pos.x, tank.pos.z));")
rep("explosion(V(tank.pos.x, 1.8, tank.pos.z), 8);","explosion(V(tank.pos.x, 1.8 + groundY(tank.pos.x, tank.pos.z), tank.pos.z), 8);")
rep("addGroundFire(tank.pos.x, 2.2, tank.pos.z,","addGroundFire(tank.pos.x, 2.2 + groundY(tank.pos.x, tank.pos.z), tank.pos.z,")
# markers
rep("mark.p.set(TRAIL_NEST.x, 1.5, TRAIL_NEST.z)","mark.p.set(TRAIL_NEST.x, 1.5 + groundY(TRAIL_NEST.x, TRAIL_NEST.z), TRAIL_NEST.z)")
rep("mark.p.set(0, 1.5, LINE_Z0)","mark.p.set(0, 1.5 + groundY(0, LINE_Z0), LINE_Z0)")
rep("mark.p.set(MG_HOLE[0], 1, MG_HOLE[1])","mark.p.set(MG_HOLE[0], 1 + groundY(MG_HOLE[0], MG_HOLE[1]), MG_HOLE[1])")
rep("mark.p.set(PH[0], 1, PH[1])","mark.p.set(PH[0], 1 + groundY(PH[0], PH[1]), PH[1])")
# the view behind the menu, and the shadow patches lying on slopes
rep("camera.position.set(-2 + Math.sin(t) * 3, 1.7, -100 - (mt * 0.6) % 60); camera.lookAt(-60, 3, camera.position.z - 30);","camera.position.set(-2 + Math.sin(t) * 3, 1.7, -100 - (mt * 0.6) % 60); camera.position.y += groundY(camera.position.x, camera.position.z); camera.lookAt(-60, camera.position.y - 0.4, camera.position.z - 30);")
rep("shQ.setFromAxisAngle(shUp, yaw); shP.set(x, y + 0.04, z);","shQ.setFromAxisAngle(shUp, yaw); if (mapMode === 'woods') shQ.premultiply(shT.setFromUnitVectors(shUp, groundN(x, z, shN))); shP.set(x, y + 0.04, z);")
rep("shUp = V(0, 1, 0);\nfunction updateShadows","shUp = V(0, 1, 0), shN = V(), shT = new THREE.Quaternion();\nfunction updateShadows")
rep("  if ((polishT -= dt) <= 0) { polishT = 1; paintScene(); }","  updateTerrain(); if ((polishT -= dt) <= 0) { polishT = 1; paintScene(); }")
open(P,'w',encoding='utf-8',newline='').write(s);print('terrain ok')
