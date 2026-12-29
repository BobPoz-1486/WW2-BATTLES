# Berlin's soldiers (step 1 of the Berlin upgrade): the D-Day soldiers' real human moves (manor_men.js) and smarter Germans (german_brains.js) in all three parts, with Berlin's own additions (berlin_men.js) and a few taken from Stalingrad and Bastogne.
#   python3 berlin_men.py [berlin.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'berlin.html')
rd=lambda f:open(os.path.join(H,f),encoding='utf-8').read()
s=open(F,encoding='utf-8',newline='').read()
assert 'MEN_MOVES' not in s,'this page already has the human moves'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
def part(f,*changes): # one of the shared files, with the few places where Berlin differs
    t=rd(f)
    for a,b in changes:
        assert t.count(a)>=1,('MISS in '+f,a[:140]); t=t.replace(a,b)
    return t
def take(f,a,b): # from a up to b
    t=rd(f);i=t.index(a);return t[i:t.index(b,i)] if b else t[i:]
men=part('manor_men.js',
  ("HOW SOLDIERS MOVE in D-Day (Brécourt Manor, the paratrooper level and Omaha Beach)","HOW SOLDIERS MOVE in Berlin"),
  ("['manor', 'normandy', 'beach']","['city', 'house', 'push']"),
  (" && s.role !== 'boat' && mnRig(s)"," && mnRig(s)"),
  ("    now: new Float32Array(60),","    el: s.elev || 0, now: new Float32Array(60),"),
  ("function menAnimate(s, dt) {\n  const M = s.mm, gy = groundY(s.pos.x, s.pos.z); if (!s.alive) return mnFall(s, dt, gy);\n",
   "function menAnimate(s, dt) {\n  const M = s.mm; bmHold(s, M);\n  const gy = stElev(s, M, dt, Math.hypot(s.pos.x - M.x, s.pos.z - M.z)); if (!s.alive) return mnFall(s, dt, gy);\n"),
  ("|| s.role === 'mg'; if","|| s.role === 'crew' || bmAims(s); if"),
  ("const calm = s.de && !s.alerted && mapMode === 'normandy', sea = mapMode === 'beach' && !s.de, water = sea ? beachDepth(s.pos.x, s.pos.z) : 0, pinned = sea && (s.role === 'cover' || (s.role === 'wade' && s.waitT > 0)), hiding = (s.role === 'hide' && !s.found) || pinned; // (at night, men who suspect nothing take it easy; your lost squad mates keep their heads down)",
   "const calm = s.de && (!s.alerted || s.role === 'surrender') && !bmAims(s), water = mapMode === 'city' && !s.de ? Math.max(0, WATER_Y - groundY(s.pos.x, s.pos.z)) : 0, pinned = stHides(s), hiding = pinned; // (men who suspect nothing take it easy; when a shell comes down your side keeps its heads down)"),
  ("  if (M.k < 1) { M.k = Math.min(1, M.k + dt / M.len);","  if (s.role === 'surrender') stHands(s, M, mnA); else if (M.faust) bmShoulder(s, M, mnA);\n  if (M.k < 1) { M.k = Math.min(1, M.k + dt / M.len);"),
  ("(s.de ? 5 : 8)","5"),
  ("(groundY(t.x, t.z) - gy)","((s.target !== 'P' ? s.target.elev || 0 : pFloorY()) + groundY(t.x, t.z) - gy)"),
  ("mA.set(s.pos.x, groundY(s.pos.x, s.pos.z) + (s.crouch","mA.set(s.pos.x, baseY(s) + (s.crouch"),
  ("  const M = s.mm, pos = [], nor = []","  const M = s.mm; if (M.sling) { M.body.updateMatrix(); M.sling.updateMatrix(); M.sling.applyMatrix4(M.body.matrix); if (M.sling.visible) M.g.add(M.sling); } // (what he carried on his back stays with him)\n  const pos = [], nor = []"),
  ("M.dy = groundY(M.lie.x, M.lie.z) - gy - mA.y;","M.dy = groundY(M.lie.x, M.lie.z) - gy - mA.y; if (s.elev) { M.tilt.identity(); M.dy = 0; } // (upstairs, or falling from a window: no slope)"),
)
own="/* ---------- From the landing craft and Stalingrad ---------- */\nconst RQ = new THREE.Euler();\n"+take('ride_men.js',"function rdTurn(","function rdBang(")+rd('berlin_men.js')+take('stalingrad_men.js',"function stHands(",None)
extra="/* ---------- From Bastogne (bastogne_men.js): diving when a shell comes down, and kneeling men far away drawn as one piece ---------- */\n"+take('bastogne_men.js',"function brDive(","const brKneels")+take('bastogne_men.js',"const brKneels",None)
i=extra.index("q.kind !== 'far' && ");extra=extra.replace("q.kind !== 'far' && ","").replace("Germans crossing open snow: bullets close by send them sideways into a dip or behind a tree","Germans crossing open ground: bullets close by send them sideways behind something")
brains=part('german_brains.js',
  ("SMARTER GERMANS in the D-Day village:","SMARTER GERMANS in Berlin (all three parts; gun crews, Panzerfaust men and men upstairs stay where they are):"),
  ("mapMode === 'normandy' && s.de && s.alive && s.role === 'defend' && Math.hypot(s.pos.x - VX, s.pos.z - VZ) < 125;","s.de && s.alive && s.role === 'defend' && !s.elev && !s.pf && !s.post;"),
  ("for (const s of soldiers) if (GB_ON(s) && Math.hypot","for (const s of soldiers) if ((GB_ON(s) || GB_RUSH(s)) && Math.hypot"),
  ("if (!GB.on || mapMode !== 'normandy') return;","if (!GB.on) return;"),
  ("if (!GB_ON(s)) continue; const dx","if (!GB_ON(s) && !GB_RUSH(s)) continue; const dx"),
  ("if (!GB.on || mapMode !== 'normandy' || phase !== 'foot') return;","if (!GB.on || phase !== 'foot') return;"),
  ("  const L = gbLevel(); let moving","  const L = gbLevel(); brDodge(L); let moving"),
  ("    if (gridAt(x + dx / d * 1.8, z + dz / d * 1.8) !== 2) continue;                                  // something low between him and you\n",
   "    if (stRoom(x, z) !== stRoom(home.x, home.z)) continue;\n    const low = gridAt(x + dx / d * 1.8, z + dz / d * 1.8) >= 3, side = !low && (gridAt(x + dz / d * cs, z - dx / d * cs) === 1 || gridAt(x - dz / d * cs, z + dx / d * cs) === 1); if (!low && !side) continue; // rubble, sandbags or a window between him and you, or a corner to lean round\n"),
  ("rand(0, 3); if (score < bs)","rand(0, 3) + (low ? 0 : 3); if (score < bs)"),
  ("s.fireT = Math.max(s.fireT, rand(0.9, 1.7)); return false; }","s.fireT = rand(0.7, 1.3); s.gbKeen = GB.calmAt.includes(foot.stage) ? 0 : mt + GB.keen; return false; }"),
  ("{ pos: s.gbSaw, alive: true }","{ pos: s.gbSaw, alive: false }"),
)
rep("  polish: { // picture polish","""  men: {                   // how the soldiers move (men). Looks only: aim, speed and hits stay the same
    on: true,              // false = the old stiff soldiers
    falls: true,           // several ways of falling (false = always the same one)
    duck: true,            // men flinch when a bullet or a shell comes close
    walkersNear: 45,       // metres: walking men closer than this are drawn moving (standing men use polish.farSoldier)
    balconies: true,       // broken balconies under the men at the upstairs windows of Part 2
  },
  brains: {                // smarter Germans (brains)
    on: true,              // false = they hold one spot, like before
    runs: 16, leash: 22,   // metres: the furthest one run goes, and how far a man strays from his post
    keen: 8,               // seconds a man shoots quicker once he is in his new cover (0 = never)
    calmAt: ['top', 'bridge'], // ...but not here: these two fights are hard enough already
    // movers: how many run at once · nerve: near misses before he moves (lower = sooner) · flank: chance each half second that he tries your side
    // rest: seconds between two moves · blind: shots at the place he last saw you
    easy:   { movers: 1, nerve: 2,   flank: 0,    rest: 14, blind: 1 },
    normal: { movers: 2, nerve: 1.5, flank: 0.03, rest: 9,  blind: 2 },
    hard:   { movers: 2, nerve: 0.9, flank: 0.08, rest: 6,  blind: 3 },
  },
  polish: { // picture polish""")
rep("function animateSoldier(s, dt) {\n",rd('manor_moves.js')+"\n"+men+"\n"+own+"\n"+extra+"\nfunction animateSoldier(s, dt) {\n  if (menOn(s)) return menAnimate(s, dt);\n")
rep("function updateSoldiers(dt) {\n",brains+"function updateSoldiers(dt) {\n  gbTick(dt);\n")
rep("      } else if (s.target && s.seen) fightBack(s, dt, true);","      } else if (gbMove(s, dt)) { // running to better cover, or firing blind\n      } else if (s.target && s.seen) fightBack(s, dt, true);")
rep("s.fireT = rand(2.2, 3.8) * (s.target === 'P' ? 1 : 1.4); soldierShot","s.fireT = rand(2.2, 3.8) * (s.target === 'P' ? 1 : 1.4) * (s.gbKeen > mt ? 0.55 : 1); soldierShot")
rep("    } else if (s.role === 'follow') { // your squad","    } else if (brDive(s, dt)) { s.crouch = true; // a shell is coming down close by\n    } else if (s.role === 'follow') { // your squad")
rep("function muzzle(s, out) { return out","function muzzle(s, out) { if (s.mm && menMuzzle(s, out)) return out; return out")
rep("function soldierShot(s, t, mg) {\n","function soldierShot(s, t, mg) {\n  menShot(s, mg);\n")
rep("  if (hit) { killSoldier(hit, true); foot.hits++; foot.hitMarker = 0.25; }\n","  if (!hit) { menNearMiss(o, T1, endT); gbNear(o, T1, endT); }\n  if (hit) { killSoldier(hit, true); foot.hits++; foot.hitMarker = 0.25; }\n")
rep("  s.alive = false; s.deadT = 0; s.crouch = false; s.moving = 0;\n","  s.alive = false; s.deadT = 0; s.crouch = false; s.moving = 0; if (s.de && s.role !== 'surrender') gbHeat(s.pos.x, s.pos.z, 9, 1);\n")
rep("function clearSoldiers() {\n","function clearSoldiers() {\n  menClear();\n")
rep("function shellHit(x, z, power) {\n","function shellHit(x, z, power) {\n  menShellNear(x, z, 26);\n")
rep("for (const o of s.farParts) o.visible = !far;","for (const o of s.farParts) o.visible = !far && !s.mm; if (s.mm) s.mm.g.visible = !far;")
rep("    const ok = F > 0 && !s.crouch","    const ok = F > 0 && !bmAims(s) && !(s.mm && (!s.alive || (s.moving > 0.2 && Math.hypot(s.pos.x - cx, s.pos.z - cz) < MN.walkersNear))) && (s.mm || !s.crouch)")
rep("else if (d < F) setFar(s, false);\n","else if (d < F) setFar(s, false);\n    brFarShape(s);\n")
rep("    if (!s.alive) { if (s.deadT > 0.4) put(","    if (!s.alive && s.mm) { if (s.mm.down) put(s.mm.lie.x, s.elev ? baseY(s) : groundY(s.mm.lie.x, s.mm.lie.z), s.mm.lie.z, 0.9, 2.1, s.mm.lie.yaw); continue; }\n    if (!s.alive) { if (s.deadT > 0.4) put(")
rep("new THREE.Mesh(pfTubeGeo, tColorMat); tube.position","new THREE.Mesh(pfTubeGeo, tColorMat); tube.userData.painted = true; tube.position")
rep("deS('defend', GUN88.x, GUN88.z - 3.5)];","deS('defend', GUN88.x, GUN88.z - 3.5)]; for (const s of gun88.crew) s.post = true; // (they stay with their gun)")
rep("barricadeRuin.visible = false; pushGroup.add(barricadeRuin);","barricadeRuin.visible = false; pushGroup.add(barricadeRuin); bmBalconies();")
rep("if (s.elev > 0 && !s.boat && !s.noFall)","if (s.elev > 0 && !s.boat && !s.noFall && !bmStays(s))") # (he stays lying on his balcony)
open(F,'w',encoding='utf-8',newline='').write(s);print('berlin men ok')
