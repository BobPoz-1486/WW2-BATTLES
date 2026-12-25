s=open('car/assemble.py').read()
def rep(a,b):
    global s
    assert s.count(a)==1,('MISS',a[:90]); s=s.replace(a,b)
rep("CAR = '/tmp/claude-0/s/250649708940/scratchpad/car/'","CAR = '/tmp/claude-0/s/250649708940/scratchpad/stal/'")
rep("parts.append(lines(634, 643) + '\\n'", "parts.append(lines(634, 643).replace(\"const COL = { uni: '#565a3e', gear: '#6a6548', web: '#a89c72', belt: '#6b6446', skin: '#7e5e48', cork: '#3a312a', helm: '#41462f', boot: '#3a2a1e' };\", \"const COL = { uni: '#6e6a4c', gear: '#5e5a40', web: '#4a4032', belt: '#4e4634', skin: '#7e5e48', cork: '#6e5240', helm: '#46503a', boot: '#1e1a16' }; // Soviet khaki\") + '\\n'")
rep("""let mapMode = 'causeway'; // 'causeway' (Part 1) or 'town' (Part 2)""", """let mapMode = 'city';""")
rep("const GRID = { x0: -130, z0: -640, cs: 2, nx: 130, nz: 340 };", "const GRID = { x0: -60, z0: -320, cs: 1, nx: 120, nz: 640 }; // 1 m squares, from the corner building to far out on the river")
rep("parts.append('const preMap = scene.children.length;')\n", "")
rep("parts.append('const causewayObjs = scene.children.slice(preMap); // everything that belongs to the causeway map (hidden in the town)')\n", "")
rep("""chunk = rep(chunk, "* (s.alerted ? 1.6 : 1);\\n  if (d > range) return false;", "* (s.alerted ? 1.6 : 1) * (smokeT > 0 && player.pos.z > HEDGE_Z + 3 ? 0.45 : 1); // the smoke screen hides you\\n  if (d > range) return false;")\n""", "")
rep(""" * coverFactor(s.pos); // the embankment and the smoke give cover")""", """ * coverFactor(s.pos); // walls, and the side of the boat, give cover")""")
rep("""\"\"\"  } else if (t !== 'P' && !s.de && Math.random() < GC.allyAccuracy * (mapMode === 'gulch' ? CG.allyHelp : 1) * clamp(1.2 - d / 80, 0.25, 1)) killSoldier(t, false);
  else if (t !== 'P' && s.de && Math.random() < (t.name ? (mapMode === 'gulch' ? 0 : 0.04) : 0.12) * clamp(1.2 - d / 80, 0.25, 1) * (smokeT > 0 ? 0.4 : 1)) killSoldier(t, false); // your squad can be hit too\"\"\"""", """\"\"\"  } else if (t !== 'P' && !s.de && Math.random() < GC.allyAccuracy * clamp(1.2 - d / 80, 0.25, 1)) killSoldier(t, false);
  else if (t !== 'P' && s.de && !t.name && Math.random() < 0.12 * clamp(1.2 - d / 80, 0.25, 1)) killSoldier(t, false); // other soldiers can be hit (your squad mates are lucky)\"\"\"""")
rep("""chunk = rep(chunk, "    if (!g.de || !g.alive || !g.alerted) continue;", "    if (!g.de || !g.alive || !g.alerted || g.role === 'sniper') continue; // the sniper is yours to deal with")\n""",
 """chunk = rep(chunk, "germanShout(pick(['Achtung! Amerikaner!', 'Da drüben! Fallschirmjäger!', 'Alarm! Alarm!', 'Feuer! Feuer!']));", "germanShout(pick(['Achtung! Russen!', 'Da! Iwan kommt!', 'Alarm! Alarm!', 'Feuer! Feuer!']));")\n""")
i0=s.index('chunk = lines(1683, 1757)'); i1=s.index('parts.append(chunk)', i0)
s=s[:i0]+"""chunk = lines(1683, 1757)                           # rifle (the Mosin), grenades, flares
chunk = rep(chunk, "      if (mapMode === 'beach') nadeNearBunker(n.pos);\\n", "")
"""+s[i1:]
i0=s.index('chunk = lines(1897, 1934)'); i1=s.index('parts.append(chunk)', i0)
s=s[:i0]+r'''chunk = lines(1897, 1934)                           # being hit, shooting, reloading
chunk = rep(chunk, "y - groundY(s.pos.x, s.pos.z) > 0.1 && y - groundY(s.pos.x, s.pos.z) < top", "y - baseY(s) > 0.1 && y - baseY(s) < top")
chunk = rep(chunk, "(y < 6 && gridAt(", "(y < 10 && gridAt(")
chunk = rep(chunk, "=== 1)) { endT = t; break; }", "=== 1) || (y < 1.05 && gridAt(o.x + T1.x * t, o.z + T1.z * t) === 3)) { endT = t; break; }")
chunk = rep(chunk, "rifleView.visible = false; document.exitPointerLock", "rifleView.visible = false; ppshView.visible = false; foot.trigger = false; document.exitPointerLock")
chunk = rep(chunk, "  player.hp = Math.max(0, player.hp - dmg); foot.lastHit = mt;", "  player.hp = Math.max(0, player.hp - dmg); foot.lastHit = mt; player.hits++;")
chunk = rep(chunk, "if (phase !== 'foot' || foot.reloadT > 0 || foot.fireCool > 0 || foot.throwT > 0) return;", "if (phase !== 'foot' || foot.reloadT > 0 || foot.fireCool > 0 || foot.throwT > 0 || foot.swapT > 0) return;")
chunk = rep(chunk, "foot.ammo--; foot.fireCool = 0.2;", "foot.ammo--; foot.fireCool = wSpec().fireDelay; const ppsh = foot.weapon === 'ppsh';")
chunk = rep(chunk, "sndGarand(); rifleFlash.visible = true; rifleFlash.material.rotation = rand(0, 6); setTimeout(() => { rifleFlash.visible = false; }, 50);",
  "const fl = ppsh ? ppshFlash : rifleFlash; if (ppsh) sndPPSh(); else { sndMosin(); sndBolt(); } fl.visible = true; fl.material.rotation = rand(0, 6); setTimeout(() => { fl.visible = false; }, 40);")
chunk = rep(chunk, "const spread = foot.aim > 0.8 ? 0.0015 + (foot.speedNow > 0.5 ? 0.006 : 0) : 0.03 + (foot.speedNow > 0.5 ? 0.025 : 0);",
  "const spread = (foot.aim > 0.8 ? (ppsh ? 0.012 : 0.0015) + (foot.speedNow > 0.5 ? 0.006 : 0) : (ppsh ? 0.04 : 0.03) + (foot.speedNow > 0.5 ? 0.025 : 0)) * (ppsh ? 1 + foot.burst * 0.04 : 1); // the PPSh climbs in long bursts\n  foot.burst = ppsh && mt - foot.lastShot2 < 0.15 ? Math.min(15, foot.burst + 1) : 0; foot.lastShot2 = mt;")
chunk = rep(chunk, "  if (hit) { killSoldier(hit, true);", "  if (hit && ppsh && ht * dxz > 45 && Math.random() > CW.ppsh.longRangeKill) { foot.hitMarker = 0.15; hit = null; } // far away, the PPSh's little bullets often don't stop a man\n  if (hit) { killSoldier(hit, true);")
chunk = rep(chunk, "  if (foot.ammo === 0) { sndPing(); setTimeout(", "  if (foot.ammo === 0) { setTimeout(")
chunk = rep(chunk, "if (foot.reloadT > 0 || foot.ammo === GC.clip || foot.spare <= 0)", "if (foot.reloadT > 0 || foot.swapT > 0 || foot.ammo === wSpec().clip || foot.spare <= 0)")
chunk = rep(chunk, "foot.reloadT = GC.reloadTime;", "foot.reloadT = wSpec().reload; foot.trigger = false;")
parts.append(chunk)
'''+s[i1+len('parts.append(chunk)'):]
i0=s.index('parts.append("""function stab()'); i1=s.index('}""")', i0)+len('}""")')
s=s[:i0]+s[i1:]
i0=s.index('chunk = lines(1943, 2005)'); i1=s.index('parts.append(chunk)', i0)
s=s[:i0]+r'''chunk = lines(1943, 2005)                           # moving, looking, the gun, the camera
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
'''+s[i1+len('parts.append(chunk)'):]
rep("parts.append(open(CAR + 'town.js').read())\nparts.append(open(CAR + 'gulch.js').read())", "parts.append(open(CAR + 'weapons.js').read())\nparts.append(open(CAR + 'house.js').read())\nparts.append(open(CAR + 'push.js').read())")
rep("""    updateBullets(dt); updateFires(dt); updateHorizon(dt);
    updatePool(smokePool, dt); updatePool(glowPool, dt); updatePool(smokeScreenPool, dt);""", """    updateBullets(dt); updateFires(dt); updateHorizon(dt); updateSetPieces(dt);
    updatePool(smokePool, dt); updatePool(glowPool, dt);""")
rep("mt += dt; player.invuln -= dt; shake = Math.max(0, shake - dt * 2); smokeT -= dt;", "mt += dt; player.invuln -= dt; shake = Math.max(0, shake - dt * 2);")
rep("open('/home/user/ww2-game/carentan.html', 'w').write(out)", "open('/home/user/ww2-game/stalingrad.html', 'w').write(out)")
rep("out = head.replace('/*JS*/', js)", "import sys; sys.path.insert(0, CAR); from post import post; js = post(js)\nout = head.replace('/*JS*/', js)")
rep("'// ground fires (a burning jeep): flickering light, flames and smoke')", "'// ground fires (burning wrecks): flickering light, flames and smoke')")
rep("js = js.replace('// squad mates: names when close, and where a cricket answer came from', '// squad mates: their names when close')", "js = js.replace('// squad mates: names when close, and where a cricket answer came from', '// squad mates: their names when close').replace('Carentan', 'Stalingrad')")
open('stal/assemble.py','w').write(s)
