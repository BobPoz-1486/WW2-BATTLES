# step after eight.py for Bastogne: the D-Day soldiers' real human moves (manor_men.js) and smarter Germans (german_brains.js) in all three parts, with Bastogne's own additions (bastogne_men.js).
#   python3 bastogne_men.py [bastogne.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'bastogne.html')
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
  ("HOW SOLDIERS MOVE in D-Day (Brécourt Manor, the paratrooper level and Omaha Beach)","HOW SOLDIERS MOVE in Bastogne"),
  ("['manor', 'normandy', 'beach']","['woods', 'drop', 'xmas']"),
  ("const menOn = s =>","const mnLook = s => s.white ? SG.dew : s.de ? SG.de : SG.us;\nconst menOn = s =>"),
  ("(SG[s.de ? 'de' : 'us'].fore && s.g","(mnLook(s).fore && s.g"),
  ("fore = SG[s.de ? 'de' : 'us'].fore;","fore = mnLook(s).fore;"),
  ("    now: new Float32Array(60),","    el: s.elev || 0, now: new Float32Array(60),"),
  ("const M = s.mm, gy = groundY(s.pos.x, s.pos.z); if (!s.alive)","const M = s.mm, gy = brElev(s, M, dt); if (!s.alive)"),
  ("|| s.role === 'mg'; if","|| s.role === 'crew'; if"),
  ("const calm = s.de && !s.alerted && mapMode === 'normandy', sea = mapMode === 'beach' && !s.de, water = sea ? beachDepth(s.pos.x, s.pos.z) : 0, pinned = sea && (s.role === 'cover' || (s.role === 'wade' && s.waitT > 0)), hiding = (s.role === 'hide' && !s.found) || pinned; // (at night, men who suspect nothing take it easy; your lost squad mates keep their heads down)",
   "const calm = s.de && !s.alerted && !s.elev, water = 0, pinned = brHides(s), hiding = pinned; // (men who suspect nothing take it easy; under shells your side keeps its heads down)"),
  ("s.crouch && water < 0.45 ?","(s.crouch || s.role === 'ride') && !brRises(s, M) ?"),
  ("(groundY(t.x, t.z) - gy)","((s.target !== 'P' && s.target.elev || 0) + groundY(t.x, t.z) - gy)"),
  ("mA.set(s.pos.x, groundY(s.pos.x, s.pos.z) + (s.crouch","mA.set(s.pos.x, baseY(s) + (s.crouch"),
  ("M.dy = groundY(M.lie.x, M.lie.z) - gy - mA.y;","M.dy = groundY(M.lie.x, M.lie.z) - gy - mA.y; if (s.elev) { M.tilt.identity(); M.dy = 0; } // (off a vehicle or in a hole: no slope)"),
)+part('bastogne_men.js')
brains=part('german_brains.js',
  ("SMARTER GERMANS in the D-Day village:","SMARTER GERMANS in Bastogne (all three parts; gun crews, tank riders and the anti-tank gun's crew stay where they are):"),
  ("mapMode === 'normandy' && s.de && s.alive && s.role === 'defend' && Math.hypot(s.pos.x - VX, s.pos.z - VZ) < 125;","s.de && s.alive && s.role === 'defend' && !s.elev && !(mapMode === 'xmas' && pak.crew.includes(s));"),
  ("for (const s of soldiers) if (GB_ON(s) && Math.hypot","for (const s of soldiers) if ((GB_ON(s) || GB_RUSH(s)) && Math.hypot"),
  ("if (!GB.on || mapMode !== 'normandy') return;","if (!GB.on) return;"),
  ("if (!GB_ON(s)) continue; const dx","if (!GB_ON(s) && !GB_RUSH(s)) continue; const dx"),
  ("if (!GB.on || mapMode !== 'normandy' || phase !== 'foot') return;","if (!GB.on || phase !== 'foot') return;"),
  ("  const L = gbLevel(); let moving","  const L = gbLevel(); brDodge(L); let moving"),
  ("    if (gridAt(x + dx / d * 1.8, z + dz / d * 1.8) !== 2) continue;                                  // something low between him and you\n",
   "    if (holeAt(x, z) || (mapMode === 'xmas' && z > 40 && z < BLOCK_Z - 28)) continue;                 // (the roadblock's men stay near it)\n    const low = gridAt(x + dx / d * 1.8, z + dz / d * 1.8) >= 2, side = !low && (gridAt(x + dz / d * cs, z - dx / d * cs) === 1 || gridAt(x - dz / d * cs, z + dx / d * cs) === 1); if (!low && !side) continue; // something low between him and you, or a tree or corner to lean round\n"),
  ("rand(0, 3); if (score < bs)","rand(0, 3) + (low ? 0 : 3); if (score < bs)"),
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
rep("burst: 0, burstT: 0, stuckT: 0 };\n  soldiers.push(s); return s;","burst: 0, burstT: 0, stuckT: 0, white: de && !!o.white };\n  soldiers.push(s); return s;")
rep("      } else if (s.target && s.seen) fightBack(s, dt, true);","      } else if (gbMove(s, dt)) { // running to better cover, or firing blind\n      } else if (s.target && s.seen) fightBack(s, dt, true);")
rep("s.fireT = rand(2.2, 3.8) * (s.target === 'P' ? 1 : 1.4); soldierShot","s.fireT = rand(2.2, 3.8) * (s.target === 'P' ? 1 : 1.4) * (s.gbKeen > mt ? 0.55 : 1); soldierShot")
rep("    } else if (s.role === 'follow') { // your squad","    } else if (brDive(s, dt)) { s.crouch = true; // a shell is coming down close by\n    } else if (s.role === 'follow') { // your squad")
rep("function muzzle(s, out) { return out","function muzzle(s, out) { if (s.mm && menMuzzle(s, out)) return out; return out")
rep("function soldierShot(s, t, mg) {\n","function soldierShot(s, t, mg) {\n  menShot(s, mg);\n")
rep("  if (hit) { killSoldier(hit, true); foot.hits++; foot.hitMarker = 0.25; }\n","  if (!hit) { menNearMiss(o, T1, endT); gbNear(o, T1, endT); }\n  if (hit) { killSoldier(hit, true); foot.hits++; foot.hitMarker = 0.25; }\n")
rep("  s.alive = false; s.deadT = 0; s.crouch = false; s.moving = 0;\n","  s.alive = false; s.deadT = 0; s.crouch = false; s.moving = 0; if (s.de) gbHeat(s.pos.x, s.pos.z, 9, 1);\n")
rep("function clearSoldiers() {\n","function clearSoldiers() {\n  menClear();\n")
rep("  if (phase === 'foot' && d < R) {\n    let dmg = Math.pow(","  menShellNear(x, z, 26);\n  if (phase === 'foot' && d < R) {\n    let dmg = Math.pow(")
rep("for (const o of s.farParts) o.visible = !far;","for (const o of s.farParts) o.visible = !far && !s.mm; if (s.mm) s.mm.g.visible = !far;")
rep("    const ok = F > 0 && !s.crouch","    const ok = F > 0 && !(s.mm && (!s.alive || (s.moving > 0.2 && Math.hypot(s.pos.x - cx, s.pos.z - cz) < MN.walkersNear))) && (s.mm || !s.crouch)")
rep("else if (d < F) setFar(s, false);\n","else if (d < F) setFar(s, false);\n    brFarShape(s);\n")
rep("    if (!s.alive) { if (s.deadT > 0.4) put(","    if (!s.alive && s.mm) { if (s.mm.down && !s.elev) put(s.mm.lie.x, groundY(s.mm.lie.x, s.mm.lie.z), s.mm.lie.z, 0.9, 2.1, s.mm.lie.yaw); continue; }\n    if (!s.alive) { if (s.deadT > 0.4) put(")
# tank riders sat inside the back of the turret: up onto the engine deck behind it
rep("s.elev = 1.75; s.dx = dx;","s.elev = 2.07; s.dx = dx;")
rep("s.pos.set(t.pos.x + s.dx, 0, t.pos.z - 1.2);","s.pos.set(t.pos.x + s.dx, 0, t.pos.z - 1.85);")
# playing Part 2 again without reloading the page: the half-track attack counted as already beaten
rep("foot.smokeT = 0; foot.strikeCalled = false;","foot.smokeT = 0; foot.strikeCalled = false; foot.strikeDone = false;")
open(F,'w',encoding='utf-8',newline='').write(s);print('bastogne men ok')
