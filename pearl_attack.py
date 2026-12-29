# step 4 of the Pearl Harbor upgrade: the attack (pearl_attack.js). Run after pearl_crew.py.
#   python3 pearl_attack.py [pearl.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'pearl.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'atFrame' not in s,'the page already has it'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
rd=lambda f:open(os.path.join(H,f),encoding='utf-8').read()
rep("  harbor: {                // the harbour around you","""  attack: {                // planes, explosions, water, fire and smoke (needs light.on and ships.on)
    on: true,                // false = the old simple planes and smoke
    breakUp: true,           // wings and tails come off when a plane is shot down
    tracerWidth: 0.07,       // thickness of the tracers in metres (it was 0.32)
    trackSeconds: 16,        // how long a torpedo's white track stays on the water
    columns: 1,              // height of the water columns (0.5 = half, 1.5 = towering)
    fire: 1,                 // extra flames on burning ships (0 = fewer)
    arizona: 1,              // size of the giant explosions on Arizona and Shaw
  },
  harbor: {                // the harbour around you""")
rep("/* ---------- Main loop ---------- */",rd('pearl_attack.js')+"\n/* ---------- Main loop ---------- */")
rep("  psFrame(dt); cwFrame(dt);\n","  psFrame(dt); cwFrame(dt); atFrame(dt);\n")
# smoke, sparks and debris
rep("p.grav = o.grav || 0;","p.grav = o.grav || 0; p.hot = o.hot || 0; p.k = o.k || 0;")
rep("  const p = pool.list[pool.next]; pool.next = (pool.next + 1) % pool.list.length;\n","  if (AT.on) for (let i = 0; i < 80 && pool.list[pool.next].hold && pool.list[pool.next].life > pool.list[pool.next].max * 0.25; i++) pool.next = (pool.next + 1) % pool.list.length; // (small puffs don't eat up the great clouds)\n  const p = pool.list[pool.next]; pool.next = (pool.next + 1) % pool.list.length; p.hold = o.hold;\n")
rep("function clearPools() {\n","function clearPools() {\n  if (AT.on) atReset();\n")
rep("  plBlast(pos, size);\n  puff(glowPool, pos, { life: 0.5,","  plBlast(pos, size);\n  if (AT.on) atExplode(pos, size); else {\n  puff(glowPool, pos, { life: 0.5,")
rep("  throwDebris(pos, Math.round((size > 15 ? 8 : 3) * DETAIL), size);\n","  throwDebris(pos, Math.round((size > 15 ? 8 : 3) * DETAIL), size);\n  }\n")
rep("function splash(pos, size) {\n","function splash(pos, size) {\n  if (AT.on) { atSplash(pos, size); return; }\n")
rep("// tall spout of water from a torpedo or a near-miss bomb\n","// tall spout of water from a torpedo or a near-miss bomb\n  if (AT.on) { atColumn(pos, height); return; }\n")
rep("function megaExplosion(pos, scale) {\n  plBlast(pos, 60 * scale);\n","function megaExplosion(pos, scale) {\n  if (AT.on) atMega(pos, scale); else {\n  plBlast(pos, 60 * scale);\n")
rep("  throwDebris(pos, Math.round(30 * DETAIL), 25 * scale);\n","  throwDebris(pos, Math.round(30 * DETAIL), 25 * scale);\n  }\n")
# tracers
rep("m = new THREE.Mesh(tracerGeo, mat); scene.add(m); }","m = new THREE.Mesh(tracerGeo, mat); if (!AT.on) scene.add(m); }")
# planes
rep("function makePlaneMesh(type) {\n","function makePlaneMesh(type) {\n  if (AT.on) return atPlane(type);\n")
rep("  for (const p of planes) dressPlane(p.mesh, p.type || 'fighter');\n","  if (!AT.on) for (const p of planes) dressPlane(p.mesh, p.type || 'fighter');\n")
rep("    splash(T4.set(p.pos.x, 0, p.pos.z), 6);\n","    if (!AT.on) splash(T4.set(p.pos.x, 0, p.pos.z), 6);\n")
rep("      if (o.wakeT <= 0) {","      if (!AT.on && o.wakeT <= 0) {")
rep("splash(T4, 14); explosion(T4, 10); removePlane(i); return; }","if (AT.on) atCrash(p); else { splash(T4, 14); explosion(T4, 10); } removePlane(i); return; }")
rep("  explosion(p.pos, 6);\n}","  explosion(p.pos, 6); if (AT.on) atBreak(p);\n}")
rep("p.state = 'fall'; p.strafing = false; explosion(p.pos, 6);","p.state = 'fall'; p.strafing = false; explosion(p.pos, 6); if (AT.on) atBreak(p);")
rep("s1: 18, color: '#1f1f1f', op: 0.85, vy: 2 }","s1: 18, color: '#1f1f1f', op: 0.85, hot: 1.3, vy: 2 }")
rep("      puff(glowPool, p.pos, { life: 0.45, s0: 7,","      if (!AT.on) puff(glowPool, p.pos, { life: 0.45, s0: 7,")
# ships and shore on fire, flak
rep("color: '#1e1c1a', op: 0.78, vx","color: '#1e1c1a', op: 0.78, hot: 0.55, vx")
rep("s1: 4 * b, color: '#ff7a1a', vy: 6 * b });\n","s1: 4 * b, color: '#ff7a1a', vy: 6 * b });\n    if (AT.on) atFlame(T4, b);\n")
rep("color: '#141210', op: 0.8, vx","color: '#141210', op: 0.8, hot: 0.4, vx")
rep("color: '#24211d', op: 0.75, vx","color: '#24211d', op: 0.75, hot: 0.5, vx")
rep("  puff(glowPool, T5, { life: 0.18,","  if (AT.on) atFlak(T5); else {\n  puff(glowPool, T5, { life: 0.18,")
rep("s1: 22, color: '#1b1b1b', op: 0.8, vx: 2.5, vy: 1 });\n","s1: 22, color: '#1b1b1b', op: 0.8, vx: 2.5, vy: 1 });\n  }\n")
# the fire hose is water, not smoke
rep("color: '#dfe9ec', op: 0.42,","color: '#dfe9ec', op: 0.42, k: 1,")
open(F,'w',encoding='utf-8',newline='').write(s);print('pearl attack ok')
