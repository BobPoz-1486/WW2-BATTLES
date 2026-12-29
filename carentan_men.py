# step after eight.py for Carentan: the D-Day soldiers' real human moves (manor_men.js) and smarter Germans (german_brains.js) in all three parts, with Carentan's own additions (carentan_men.js).
#   python3 carentan_men.py [carentan.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'carentan.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'MEN_MOVES' not in s,'this page already has the human moves'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
def part(f,*changes): # one of the D-Day files, with the few places where Carentan differs
    t=open(os.path.join(H,f),encoding='utf-8').read()
    for a,b in changes:
        assert t.count(a)>=1,('MISS in '+f,a[:140]); t=t.replace(a,b)
    return t
men=part('manor_men.js',
  ("HOW SOLDIERS MOVE in D-Day (Brécourt Manor, the paratrooper level and Omaha Beach)","HOW SOLDIERS MOVE in Carentan"),
  ("['manor', 'normandy', 'beach']","['causeway', 'town', 'gulch']"),
  ("const M = s.mm, gy = groundY(s.pos.x, s.pos.z); if (!s.alive)","const M = s.mm, gy = baseY(s); if (!s.alive)"),
  ("M.t += dt; M.shot += dt;","M.t += dt; M.stab += dt; M.shot += dt;"),
  ("two: 1, shot: 9,","two: 1, stab: 9, shot: 9,"),
  ("|| s.role === 'mg'; if","|| s.role === 'crew' || s.glintT > 0; if"),
  ("mapMode === 'normandy', sea = mapMode === 'beach' && !s.de, water = sea ? beachDepth(s.pos.x, s.pos.z) : 0,","mapMode === 'causeway' && !s.elev, sea = mapMode === 'causeway' && !s.de, water = sea ? Math.max(0, WATER_Y - gy) : 0, bold = mnBold(s),"),
  ("(s.role === 'cover' || (s.role === 'wade' && s.waitT > 0))","s.role === 'cover'"),
  ("s.crouch && water < 0.45 ?","s.crouch && water < 0.45 && !mnRises(s, M) ?"),
  ("? 'wade' : 'go') :","? 'wade' : bold ? 'charge' : 'go') : M.stab < 0.5 ? 'charge' :"),
  ("  if (s.far) return;\n","  if (s.far) return;\n  if (!s.de) M.rifle.geometry = foot.bayonet && mapMode !== 'gulch' ? mnBlade(M.gun) : M.gun;\n"),
  ("    now: new Float32Array(60),","    gun: old[5].geometry, now: new Float32Array(60),"),
  ("for (const i of MN_UP) mnA[i] = mnB[i]; } } // pushing","for (const i of MN_UP) mnA[i] = mnB[i]; } else if (M.up === 'charge') mnCharge(mnA, M); } // pushing"),
  ("    for (const i of MN_UP) mnA[i] = mnB[i];\n","    if (M.up === 'charge') mnCharge(mnB, M); for (const i of MN_UP) mnA[i] = mnB[i];\n"),
  ("if (M.up === 'aim' && s.target) { const t = tpos(s.target),","const foe = s.target || (s.glintT > 0 ? 'P' : null); if (M.up === 'aim' && foe) { const t = tpos(foe),"),
  ("(groundY(t.x, t.z) - gy)","((foe !== 'P' && foe.elev || 0) + groundY(t.x, t.z) - gy)"),
  ("mA.set(s.pos.x, groundY(s.pos.x, s.pos.z) + (s.crouch","mA.set(s.pos.x, baseY(s) + (s.crouch"),
  ("M.dy = groundY(M.lie.x, M.lie.z) - gy - mA.y;","M.dy = groundY(M.lie.x, M.lie.z) - gy - mA.y; if (s.elev) { M.tilt.identity(); M.dy = 0; } // (upstairs he lies on the floor)"),
  ("map(k => mnLie(s, k)).sort(","map(k => mnLie(s, k)).map(l => { if (s.elev) l.bad = (l.x - s.pos.x) * Math.sin(s.yaw) + (l.z - s.pos.z) * Math.cos(s.yaw); return l; }).sort("),
  ("s.g.position.set(s.pos.x, gy + M.dy * k, s.pos.z); // he ends up","s.g.position.set(s.pos.x, gy + M.dy * k, s.pos.z); if (s.elev) { s.g.position.x -= Math.sin(s.yaw) * 1.5 * k; s.g.position.z -= Math.cos(s.yaw) * 1.5 * k; } // (at a window he drops back into the room) he ends up"),
)+part('carentan_men.js')
brains=part('german_brains.js',
  ("SMARTER GERMANS in the D-Day village:","SMARTER GERMANS in Carentan (the hedgerow and farm, the town, and the attack on your hedgerow; gun crews, their loader, men at upstairs windows and the sniper stay where they are):"),
  ("mapMode === 'normandy' && s.de && s.alive && s.role === 'defend' && Math.hypot(s.pos.x - VX, s.pos.z - VZ) < 125;","mapMode !== 'gulch' && s.de && s.alive && s.role === 'defend' && !s.elev && !(mapMode === 'town' && Math.hypot(s.home.x - TOWN_NEST.x, s.home.z - TOWN_NEST.z) < 4);"),
  ("for (const s of soldiers) if (GB_ON(s) && Math.hypot","for (const s of soldiers) if ((GB_ON(s) || GB_RUSH(s)) && Math.hypot"),
  ("if (!GB.on || mapMode !== 'normandy') return;","if (!GB.on) return;"),
  ("if (!GB_ON(s)) continue; const dx","if (!GB_ON(s) && !GB_RUSH(s)) continue; const dx"),
  ("if (!GB.on || mapMode !== 'normandy' || phase !== 'foot') return;","if (!GB.on || phase !== 'foot') return;"),
  ("  const L = gbLevel(); let moving","  const L = gbLevel(); if (mapMode === 'gulch') return gbRush(L); let moving"),
  ("    if (gridAt(x + dx / d * 1.8, z + dz / d * 1.8) !== 2) continue;                                  // something low between him and you\n",
   "    const low = gridAt(x + dx / d * 1.8, z + dz / d * 1.8) === 2, side = !low && (gridAt(x + dz / d * cs, z - dx / d * cs) === 1 || gridAt(x - dz / d * cs, z + dx / d * cs) === 1); if (!low && !side) continue; // something low between him and you, or a corner to lean round\n"),
  ("rand(0, 3); if (score < bs)","rand(0, 3) + (low ? 0 : 5); if (score < bs)"),
  ("s.fireT = Math.max(s.fireT, rand(0.9, 1.7)); return false; }","s.fireT = rand(0.7, 1.3); s.gbKeen = mt + GB.keen; return false; }"),
  ("{ pos: s.gbSaw, alive: true }","{ pos: s.gbSaw, alive: false }"),
)
rep("  polish: { // picture polish","""  men: {                   // how the soldiers move (men). Looks only: aim, speed and hits stay the same
    on: true,              // false = the old stiff soldiers
    falls: true,           // several ways of falling (false = always the same one)
    duck: true,            // men flinch when a bullet or a shell comes close
    walkersNear: 60,       // metres: walking men closer than this are drawn moving (standing men use polish.farSoldier)
  },
  brains: {                // smarter Germans (brains)
    on: true,              // false = they hold one spot, like before
    runs: 16, leash: 22,   // metres: the furthest one run goes, and how far a man strays from his post
    keen: 8,               // seconds a man shoots quicker once he is in his new cover (0 = never)
    // movers: how many run at once · nerve: near misses before he moves (lower = sooner) · flank: chance each half second that he tries your side
    // rest: seconds between two moves · blind: shots at the place he last saw you
    easy:   { movers: 1, nerve: 2,   flank: 0,    rest: 14, blind: 1 },
    normal: { movers: 2, nerve: 1.5, flank: 0.03, rest: 9,  blind: 2 },
    hard:   { movers: 2, nerve: 0.9, flank: 0.08, rest: 6,  blind: 3 },
  },
  polish: { // picture polish""")
rep("function animateSoldier(s, dt) {\n",part('manor_moves.js')+"\n"+men+"\nfunction animateSoldier(s, dt) {\n  if (menOn(s)) return menAnimate(s, dt);\n")
rep("function updateSoldiers(dt) {\n",brains+"function updateSoldiers(dt) {\n  gbTick(dt);\n")
rep("      } else if (s.target && s.seen) { // fighting\n","      } else if (gbMove(s, dt)) { // running to better cover, or firing blind\n      } else if (s.target && s.seen) { // fighting\n")
rep("s.fireT = rand(2.2, 3.8) * (s.target === 'P' ? 1 : 1.4); soldierShot(s, s.target, false); }\n      } else if (!s.target)","s.fireT = rand(2.2, 3.8) * (s.target === 'P' ? 1 : 1.4) * (s.gbKeen > mt ? 0.55 : 1); soldierShot(s, s.target, false); }\n      } else if (!s.target)")
rep("Math.random() < dt * 1.5) killSoldier(s.target, false); // bayonet fighting","Math.random() < dt * 1.5) { menStab(s); killSoldier(s.target, false); } // bayonet fighting")
rep("function muzzle(s, out) { return out","function muzzle(s, out) { if (s.mm && menMuzzle(s, out)) return out; return out")
rep("function soldierShot(s, t, mg) {\n","function soldierShot(s, t, mg) {\n  menShot(s, mg);\n")
rep("  if (hit) { killSoldier(hit, true); foot.hits++; foot.hitMarker = 0.25; }\n","  if (!hit) { menNearMiss(o, T1, endT); gbNear(o, T1, endT); }\n  if (hit) { killSoldier(hit, true); foot.hits++; foot.hitMarker = 0.25; }\n")
rep("  s.alive = false; s.deadT = 0; s.crouch = false; s.moving = 0;\n","  s.alive = false; s.deadT = 0; s.crouch = false; s.moving = 0; if (s.de) gbHeat(s.pos.x, s.pos.z, 9, 1);\n")
rep("function clearSoldiers() {\n","function clearSoldiers() {\n  menClear();\n")
rep("  if (phase === 'foot' && d < 9) hitPlayerFoot((1 - d / 9) * CC.shellDamage","  menShellNear(x, z, 26);\n  if (phase === 'foot' && d < 9) hitPlayerFoot((1 - d / 9) * CC.shellDamage")
rep("  if (sh.team) { // the bazooka","  menShellNear(sh.x, sh.z, 20);\n  if (sh.team) { // the bazooka")
rep("for (const o of s.farParts) o.visible = !far;","for (const o of s.farParts) o.visible = !far && !s.mm; if (s.mm) s.mm.g.visible = !far;")
rep("    const ok = F > 0 && !s.crouch","    const ok = F > 0 && !(s.mm && (!s.alive || s.mm.kneel || (s.moving > 0.2 && Math.hypot(s.pos.x - cx, s.pos.z - cz) < MN.walkersNear))) && !s.crouch")
rep("    if (!s.alive) { if (s.deadT > 0.4) put(","    if (!s.alive && s.mm) { if (s.mm.down && !s.elev) put(s.mm.lie.x, groundY(s.mm.lie.x, s.mm.lie.z), s.mm.lie.z, 0.9, 2.1, s.mm.lie.yaw); continue; }\n    if (!s.alive) { if (s.deadT > 0.4) put(")
# your own bayonet sits on the end of the rifle (the detailed rifle is shorter than the old one, so the blade hung in the air in front of it)
rep("  if (foot.fixT > 0 && (foot.fixT -= dt) <= 0) { foot.bayonet = true; bayonetMesh.visible = true;","  if (foot.fixT > 0 && (foot.fixT -= dt) <= 0) { foot.bayonet = true; bayonetMesh.visible = true; fitBayonet();")
rep("  foot.bayonet = true; bayonetMesh.visible = true; // still fixed","  foot.bayonet = true; bayonetMesh.visible = true; fitBayonet(); // still fixed")
rep("const bayonetMesh = new THREE.Group();\n","""const bayonetMesh = new THREE.Group();
function fitBayonet() { // find the end of the barrel of the rifle in your hands
  let z = 0; for (const m of rifleView.children) if (m.isMesh && m.visible) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); m.updateMatrix(); z = Math.min(z, T1.copy(m.geometry.boundingBox.min).applyMatrix4(m.matrix).z, T1.copy(m.geometry.boundingBox.max).applyMatrix4(m.matrix).z); }
  if (z < -0.4) bayonetMesh.position.z = Math.max(0, z + 0.96);
}
""")
# the town, furnished (carentan_town.js)
rep("    street: {                // the shelled street (the street kit)","""    dress: {                 // the town, furnished (town.dress)
      on: true,              // false = bare rooms, no shops, an empty square
      rooms: true,           // furniture, wallpaper and windows in the houses you can enter
      shops: true,           // shop fronts and signs along the main street
      cover: true,           // crates, barrels, sandbags, market stalls and trees in the lanes and the square (you and the Germans can hide behind them)
    },
    street: {                // the shelled street (the street kit)""")
rep("function buildTown() {\n",part('carentan_town.js')+"function buildTown() {\n")
rep("for (const x of [x0 - 0.03, x1 + 0.03]) if (!skip(x, z)) { // (a front door","for (const x of [x0 - 0.03, x1 + 0.03]) if (!skip(x, z) && !(y < 3 && tdFront(x, z))) { // (a front door")
rep("  wood.push(tf(new THREE.BoxGeometry(3, 1, 2), -12.5, 1, -195), tf(new THREE.CylinderGeometry(0.6, 0.6, 0.15, 10).rotateZ(Math.PI / 2), -12.5, 0.6, -193.9)); cellsRect(-14","  if (!TD.on || !TD.cover) wood.push(tf(new THREE.BoxGeometry(3, 1, 2), -12.5, 1, -195), tf(new THREE.CylinderGeometry(0.6, 0.6, 0.15, 10).rotateZ(Math.PI / 2), -12.5, 0.6, -193.9)); cellsRect(-14")
rep("  sniperGlint = dot('#ffffff', 0.03, 0);","  tdDress(townGroup);\n  sniperGlint = dot('#ffffff', 0.03, 0);")
open(F,'w',encoding='utf-8',newline='').write(s);print('carentan men ok')
