import re
D = '/home/user/ww2-game/src/engine/dday-engine.html'  # the untouched D-Day file the engine is copied from
CAR = '/tmp/claude-0/s/250649708940/scratchpad/bast/'
L = open(D).read().split('\n')
def lines(a, b): return '\n'.join(L[a - 1:b])
def rep(s, a, b, n=1):
    assert s.count(a) == n, ('MISSING', a[:100], s.count(a))
    return s.replace(a, b)

head = open(CAR + 'head.html').read()
css = lines(11, 82)
head = head.replace('/*CSS*/', css)

parts = []
parts.append(open(CAR + 'config.js').read())
parts.append(lines(269, 276))                       # small helpers
parts.append(lines(300, 352))                       # renderer, scene, helpers, moon and stars
parts.append(lines(354, 354) + '\n' + lines(360, 367))   # high clouds, flash light, fire lights
chunk = lines(462, 542)                             # particles, fires, horizon flashes
chunk = rep(chunk, " * (mapMode === 'beach' ? 0.3 : 1); // daylight on the beach: fires glow much less", " * (1 - foot.dawn * 0.7); // fires glow less once it's light")
parts.append(chunk)
parts.append(lines(634, 643) + '\n' + lines(657, 661).replace('const TG = { body: [trooperBody(COL.skin), trooperBody(COL.cork)], // some men blackened their faces with burnt cork', 'const TG = {'))  # soldier colours and limbs
chunk = lines(762, 792)                             # tracers
chunk = rep(chunk, """    if ((phase === 'chute' || phase === 'fall' || phase === 'struggle') && !player.dead) {
      const d = pointSegDist(player.pos, b.prev, b.pos);
      if (d < 0.9 && player.invuln <= 0 && phase !== 'struggle' || (phase === 'struggle' && d < 0.6 && player.invuln <= 0)) { hitPlayer(); b.life = 0; }
      else if (d < 6 && !b.cracked) { b.cracked = true; sndCrack(); }
    }""", """    if (phase === 'foot' && !b.cracked && pointSegDist(camera.position, b.prev, b.pos) < 5) { b.cracked = true; sndCrack(); } // a bullet snapping past you""")
parts.append(chunk)
parts.append(lines(897, 943).replace("    // the C-47's two engines: two low droning notes that beat against each other", "    // a low rumble (distant guns), and wind"))  # sound
chunk = lines(945, 1028)                            # input
chunk = rep(chunk, "    if (e.button === 0) action(); return;", "    return;")
chunk = rep(chunk, "(phase === 'chute' || phase === 'fall' || phase === 'foot' || phase === 'boat') && stick.id === null", "phase === 'foot' && stick.id === null")
chunk = rep(chunk, """  if (e.code === 'KeyE' && phase === 'foot' && mapMode === 'beach') { if (!e.repeat) useAction(); }
  else if ((e.code === 'Space' || e.code === 'KeyE') && !e.repeat) action();
  if (e.code === 'Enter' && phase === 'plane') skipAhead();
  if (e.code === 'Enter' && phase === 'boat') skipBoat();""", """  if (e.code === 'KeyE' && !e.repeat) useAction();
  if (e.code === 'Space' && !e.repeat && phase === 'foot') shoot();""")
chunk = rep(chunk, "    if (e.code === 'KeyQ') cricket();\n", "")
chunk = rep(chunk, "    if (e.code === 'KeyC' || e.code === 'ControlLeft') foot.crouch = !foot.crouch;", "    if (e.code === 'KeyC' || e.code === 'ControlLeft') { foot.crouch = !foot.crouch; $('fbCrouch').classList.toggle('on', foot.crouch); }")
chunk = rep(chunk, """const actBtn = $('actBtn');
actBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); initAudio(); action(); });
$('skipBtn').addEventListener('click', () => phase === 'boat' ? skipBoat() : skipAhead());
""", "")
chunk = rep(chunk, " fbtn('fbCricket', () => cricket());", "")
chunk = re.sub(r"function updateLook\(dt, maxYaw, minPitch, maxPitch\) \{.*?\n\}", "", chunk, flags=re.S)
parts.append(chunk)
parts.append("""/* ---------- Game state ---------- */
let phase = 'menu', prevPhase = 'foot', mt = 0, shake = 0, screenFlash = 0, hurt = 0;
let mapMode = 'woods';
const player = { pos: V(), hp: 100, dead: false, hits: 0, invuln: 0 };
const isPlaying = () => phase === 'foot' || phase === 'footDead';
function show(id) { for (const s of ['menu', 'pause', 'end']) { $(s).classList.toggle('hide', s !== id); $(s).firstElementChild.scrollTop = 0; } }
const GC = CONFIG.ground;

/* ---------- Blocking map: hedges, walls, streams and the gate in 2 m squares (for walking and seeing) ---------- */
const GRID = { x0: -140, z0: -262, cs: 1, nx: 165, nz: 322 }; // 1 m squares: the woods, the line and the field""")
parts.append((lines(1420, 1429) + '\n' + lines(1434, 1439)).replace('n = Math.ceil(d / 1.5);', 'n = Math.ceil(d / (GRID.cs === 1 ? 0.5 : 1.5)); // small steps in town, so thin walls are not missed'))   # gridAt, gridRect, blocked, los
parts.append(open(CAR + 'map.js').read())
chunk = lines(1462, 1674)                           # soldiers
chunk = rep(chunk, """  if (mapMode === 'beach') return true; // broad daylight
""", """  if (foot.dawn > 0.5) return true; // daylight
""")
chunk = rep(chunk, "if (flareCool <= 0 && mapMode !== 'beach') fireFlare(s.pos.x, s.pos.z);", "")
chunk = rep(chunk, " * (mapMode === 'beach' ? coverFactor(s.pos) : 1); // on the beach, the shingle and steel obstacles give cover", " * coverFactor(s.pos); // walls, and the side of the boat, give cover")
chunk = rep(chunk, "  } else if (t !== 'P' && !s.de && Math.random() < GC.allyAccuracy * clamp(1.2 - d / 80, 0.25, 1)) killSoldier(t, false);",
"""  } else if (t !== 'P' && !s.de && Math.random() < GC.allyAccuracy * clamp(1.2 - d / 80, 0.25, 1)) killSoldier(t, false);
  else if (t !== 'P' && s.de && !t.name && Math.random() < 0.12 * clamp(1.2 - d / 80, 0.25, 1)) killSoldier(t, false); // other soldiers can be hit (your squad mates are lucky)""")
chunk = rep(chunk, "function animateSoldier(s, dt) {\n  const gy = groundY(s.pos.x, s.pos.z);", "const baseY = s => groundY(s.pos.x, s.pos.z) + (s.elev || 0); // where a soldier's feet are (higher for men at upstairs windows)\nfunction animateSoldier(s, dt) {\n  const gy = baseY(s);")
chunk = rep(chunk, "groundY(s.pos.x, s.pos.z) + (s.crouch ? 1.0 : 1.35)", "baseY(s) + (s.crouch ? 1.0 : 1.35)")
chunk = rep(chunk, "germanShout(pick(['Achtung! Amerikaner!', 'Da drüben! Fallschirmjäger!', 'Alarm! Alarm!', 'Feuer! Feuer!']));", "germanShout(pick(['Achtung! Amis!', 'Da drüben! Amerikaner!', 'Alarm! Alarm!', 'Feuer! Feuer!']));")
upd_start = chunk.index('function updateSoldiers(dt) {')
chunk = chunk[:upd_start] + open(CAR + 'soldiers.js').read()
parts.append(chunk)
chunk = lines(1683, 1757)                           # rifle (the Mosin), grenades, flares
chunk = rep(chunk, "      if (mapMode === 'beach') nadeNearBunker(n.pos);\n", "")
parts.append(chunk)
parts.append(lines(1759, 1786))                     # ground-fight sounds
chunk = lines(1790, 1801)                           # foot state, objective, dawn
chunk = rep(chunk, "new THREE.Color('#5a6a8c')", "new THREE.Color('#8a919a')")
parts.append(chunk)
chunk = lines(1897, 1934)                           # being hit, shooting, reloading
chunk = rep(chunk, "y - groundY(s.pos.x, s.pos.z) > 0.1 && y - groundY(s.pos.x, s.pos.z) < top", "y - baseY(s) > 0.1 && y - baseY(s) < top")
chunk = rep(chunk, "(y < 6 && gridAt(", "(y < 10 && gridAt(")
chunk = rep(chunk, "=== 1)) { endT = t; break; }", "=== 1) || (y < 1.05 && gridAt(o.x + T1.x * t, o.z + T1.z * t) === 3)) { endT = t; break; }")
chunk = rep(chunk, "rifleView.visible = false; document.exitPointerLock", "rifleView.visible = false; ppshView.visible = false; foot.trigger = false; document.exitPointerLock")
chunk = rep(chunk, "  player.hp = Math.max(0, player.hp - dmg); foot.lastHit = mt;", "  player.hp = Math.max(0, player.hp - dmg); foot.lastHit = mt; player.hits++;")
chunk = rep(chunk, "if (phase !== 'foot' || foot.reloadT > 0 || foot.fireCool > 0 || foot.throwT > 0) return;", "if (phase !== 'foot' || foot.reloadT > 0 || foot.fireCool > 0 || foot.throwT > 0 || foot.swapT > 0) return;")
chunk = rep(chunk, "foot.ammo--; foot.fireCool = 0.2;", "foot.ammo--; foot.fireCool = wSpec().fireDelay; const ppsh = foot.weapon === 'ppsh';")
chunk = rep(chunk, "sndGarand(); rifleFlash.visible = true; rifleFlash.material.rotation = rand(0, 6); setTimeout(() => { rifleFlash.visible = false; }, 50);",
  "const fl = ppsh ? ppshFlash : rifleFlash; if (ppsh) sndTommy(); else sndGarand(); fl.visible = true; fl.material.rotation = rand(0, 6); setTimeout(() => { fl.visible = false; }, 40);")
chunk = rep(chunk, "const spread = foot.aim > 0.8 ? 0.0015 + (foot.speedNow > 0.5 ? 0.006 : 0) : 0.03 + (foot.speedNow > 0.5 ? 0.025 : 0);",
  "const spread = (foot.aim > 0.8 ? (ppsh ? 0.012 : 0.0015) + (foot.speedNow > 0.5 ? 0.006 : 0) : (ppsh ? 0.04 : 0.03) + (foot.speedNow > 0.5 ? 0.025 : 0)) * (ppsh ? 1 + foot.burst * 0.04 : 1); // the PPSh climbs in long bursts\n  foot.burst = ppsh && mt - foot.lastShot2 < 0.15 ? Math.min(15, foot.burst + 1) : 0; foot.lastShot2 = mt;")
chunk = rep(chunk, "  if (hit) { killSoldier(hit, true);", "  if (hit && ppsh && ht * dxz > 45 && Math.random() > CW.ppsh.longRangeKill) { foot.hitMarker = 0.15; hit = null; } // far away, the PPSh's little bullets often don't stop a man\n  if (hit) { killSoldier(hit, true);")
chunk = rep(chunk, "  if (foot.ammo === 0) { sndPing(); setTimeout(", "  if (foot.ammo === 0) { if (!ppsh) sndPing(); setTimeout(" + "" )
chunk = rep(chunk, "if (foot.reloadT > 0 || foot.ammo === GC.clip || foot.spare <= 0)", "if (foot.reloadT > 0 || foot.swapT > 0 || foot.ammo === wSpec().clip || foot.spare <= 0)")
chunk = rep(chunk, "foot.reloadT = GC.reloadTime;", "foot.reloadT = wSpec().reload; foot.trigger = false;")
parts.append(chunk)


chunk = lines(1943, 2005)                           # moving, looking, the gun, the camera
chunk = rep(chunk, "  if (mapMode === 'beach') updateBeachStage(dt); else if (foot.stage) updateStage(dt);", "  updateStage(dt);")
chunk = rep(chunk, "if (wet) speed *= mapMode === 'beach' ? clamp(1.1 - beachDepth(player.pos.x, player.pos.z) * 0.55, 0.35, 0.9) : GC.waterSlow;", "if (wet) speed *= GC.waterSlow;")
chunk = rep(chunk, "const nx = player.pos.x + vx * dt, nz = player.pos.z + vz * dt;", "const nx = player.pos.x + (foot.seated ? 0 : vx * dt), nz = player.pos.z + (foot.seated ? 0 : vz * dt); // (sitting in the boat, you can't walk)")
chunk = rep(chunk, "foot.ammo = Math.min(GC.clip, foot.spare);", "foot.ammo = Math.min(wSpec().clip, foot.spare);")
chunk = rep(chunk, "Math.sin(Math.min(1, (GC.reloadTime - foot.reloadT) / GC.reloadTime) * Math.PI)", "Math.sin(Math.min(1, (wSpec().reload - foot.reloadT) / wSpec().reload) * Math.PI)")
chunk = rep(chunk, "(wet && mapMode !== 'beach' ? 0.45 : 0)", "(wet ? 0.45 : 0)")
chunk = rep(chunk, "  camera.position.set(player.pos.x, mapMode === 'beach' ? Math.max(camY, seaLevel(player.pos.x, player.pos.z) + 0.2) : camY, player.pos.z); // in deep water you keep your head up",
"  camera.position.set(player.pos.x, Math.max(camY, WATER_Y + 0.3), player.pos.z); // in the water you keep your head up")
chunk = rep(chunk, "  clockAdd += dt * (foot.stage === 'hold' ? 1.9 : 0.5);", "  clockAdd += dt * 0.5; updateWeapons(dt);")
chunk = rep(chunk, "  if (foot.stage === 'gather' && foot.stageT > 15 && $('hint').textContent) $('hint').textContent = '';\n", "")
chunk = rep(chunk, "  if (foot.deadT > 3) { if (mapMode === 'beach') endBeach(false); else endGround(false); }", "  if (foot.deadT > 3) endPart(false);")
chunk = rep(chunk, "  $('ammoNum').textContent = foot.reloadT > 0 ? '…' : foot.ammo; $('ammoSpare').textContent = foot.spare; $('nades').textContent = `Grenades ${foot.nades}`;",
  "  $('ammoNum').textContent = foot.reloadT > 0 ? '…' : foot.ammo; $('ammoSpare').textContent = foot.spare; $('nades').textContent = `${foot.weapon === 'ppsh' ? 'PPSh' : 'Mosin'} · Grenades ${foot.nades}`;")
parts.append(chunk)

parts.append(open(CAR + 'game.js').read())
parts.append(open(CAR + 'weapons.js').read())
parts.append(open(CAR + 'drop.js').read())
parts.append(open(CAR + 'xmas.js').read())
parts.append(open(CAR + 'troops.js').read())
parts.append(open(CAR + 'cozy.js').read())
parts.append(open(CAR + 'polish.js').read())  # picture polish (CONFIG.polish)
chunk = lines(2923, 3043)                           # HUD and overlay
chunk = rep(chunk, "  $('clock').textContent = `${Math.floor(mins / 60) % 12 || 12}:${String(mins % 60).padStart(2, '0')} AM`;",
"  const hr = Math.floor(mins / 60) % 24; $('clock').textContent = `${hr % 12 || 12}:${String(mins % 60).padStart(2, '0')} ${hr < 12 ? 'AM' : 'PM'}`;")
chunk = rep(chunk, "  $('skipBtn').classList.toggle('hide', !((phase === 'plane' && mt < TL.redLight - 1.5) || canSkipBoat()));\n  if (phase === 'fall' || phase === 'chute') $('alt').textContent = `${Math.max(0, Math.round((player.pos.y - 1.65) * 3.28))} ft`;\n  $('hpBar').style.width = player.hp + '%';\n  $('hpBar').style.background = player.hp > 50 ? '#9fc46a' : player.hp > 25 ? '#e8b04a' : '#d9534f';\n", "")
chunk = rep(chunk, "player.hp < 40 && phase !== 'plane' ? 0.35 : 0", "player.hp < 40 ? 0.35 : 0")
chunk = rep(chunk, "      if (!s.found && s.labelT > 0) screenMark(T1.copy(s.pos).setY(1.4), d < 60 ? 'click-clack (close)' : 'click-clack', `rgba(160,210,255,${Math.min(1, s.labelT)})`);\n      else if (s.found && d < 30 && inView(s.pos)) screenMark(T1.copy(s.pos).setY(2), s.name, 'rgba(160,210,255,.75)');",
"      if (s.name && d < 30 && inView(s.pos)) screenMark(T1.copy(s.pos).setY(groundY(s.pos.x, s.pos.z) + 2), s.name, 'rgba(160,210,255,.75)');")
chunk = rep(chunk, """    if (mapMode === 'beach' && mark.on) screenMark(mark.p, `${mark.label} ${Math.round(Math.hypot(mark.p.x - player.pos.x, mark.p.z - player.pos.z))} m`, 'rgba(255,200,90,.9)');
    if (foot.stage === 'assault' || foot.stage === 'gather' && foot.found >= GC.squadNeeded) {
      const d = Math.hypot(player.pos.x - VX, player.pos.z - VZ);
      if (d > 25) screenMark(T1.set(VX, 2, VZ), `Crossroads ${Math.round(d)} m`, 'rgba(255,200,90,.9)');
    }""", """    if (mark.on) screenMark(mark.p, `${mark.label} ${Math.round(Math.hypot(mark.p.x - player.pos.x, mark.p.z - player.pos.z))} m`, 'rgba(255,200,90,.9)');""")
i0 = chunk.index('function drawOverlay() {'); i1 = chunk.index('function resize() {')
chunk = chunk[:i0] + """function drawOverlay() {
  g2.clearRect(0, 0, W, H);
  if (phase === 'foot' || phase === 'footDead') drawFootOverlay();
}
""" + chunk[i1:]
parts.append(chunk)
parts.append("""/* ---------- Main loop ---------- */
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  pathBudget = COZY.pathsPerFrame;
  if (phase === 'menu' || phase === 'end') updateMenuView(dt);
  else if (phase !== 'paused') {
    mt += dt; player.invuln -= dt; shake = Math.max(0, shake - dt * 2);
    flashScore *= Math.exp(-dt * 8); flashLight.intensity *= Math.exp(-dt * 9);
    if (phase === 'foot') quality.update(dt); // (only judged while you're really playing)
    if (phase === 'foot') { updateFoot(dt); if (phase === 'foot') { updateSoldiers(dt); updateNades(dt); } }
    else if (phase === 'footDead') { updateFootDead(dt); updateSoldiers(dt); }
    if (phase === 'foot') updateGlideIn(dt); // (after the game has put the camera at your eyes)
    updateFlare(dt); updateMGs(dt); updateImpacts(dt); updateShells(dt);
    updateBullets(dt); updateFires(dt); updateHorizon(dt); updateSetPieces(dt);
    updatePool(smokePool, dt); updatePool(glowPool, dt);
    if ((ambT -= dt) <= 0) { ambT = rand(0.8, 2.5); sndBoom(rand(0.03, 0.1), Math.random() < 0.3); } // the battle beyond
    updateHUD(dt);
  }
  // sky follows the camera
  moon.position.copy(camera.position).addScaledVector(MOON_DIR, 5000); moonHalo.position.copy(moon.position);
  stars.position.copy(camera.position);
  updateBackdrop(); updatePolish(dt); // (painted surfaces, shadows, far-away soldiers)
  camera.updateMatrixWorld();
  renderer.render(scene, camera);
  drawOverlay();
}
requestAnimationFrame(loop);

/* ---------- Page updates and reloads ---------- */
// The mission restarts from the menu after a reload.
window.claude?.hot?.snapshot?.(() => ({}));
window.claude?.hot?.ready?.(() => {});""")

js = '\n\n'.join(parts)
js = js.replace('// ground fires (burning house, crashed plane): flickering light, flames and smoke', '// ground fires (a burning tank): flickering light, flames and smoke')
js = js.replace('// squad mates: names when close, and where a cricket answer came from', '// squad mates: their names when close').replace('Carentan', 'Bastogne')
import sys; sys.path.insert(0, CAR); from post import post; js = post(js)
out = head.replace('/*JS*/', js)
# the Cozy Game Kit goes in its own script, untouched, with its license lines (MIT, Copyright (c) 2026 GENERAL009)
KIT = open(CAR + '../kit/cozy-game-kit/cozy-kit.js').read()
T3 = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>\n'
assert out.count(T3) == 1
out = out.replace(T3, T3 + '<script>\n' + KIT + '\n</script>\n')
open('/home/user/ww2-game/bastogne.html', 'w').write(out)
print('written', out.count('\n'), 'lines')
for name in ['mapMode', 'beach', 'VILLAGE', 'VX', 'cricket', 'joinSquad', 'rig.', 'TL.', 'chute', 'plane', 'updateWader', 'skipBoat', 'actBtn', 'action(']:
    n = js.count(name)
    if n: print('leftover', name, n)
