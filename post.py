# Bastogne patches to the shared engine (applied to the finished JS). Every patch must match exactly once.
def post(js):
    def rep(a, b):
        nonlocal js
        assert js.count(a) == 1, ('POST MISS', js.count(a), a[:90]); js = js.replace(a, b)
    # Germans who break off an attack run back west, into the far trees
    rep("moveSoldier(s, s.pos.x, s.pos.z - 60, 4.6, dt, true);\n        if (s.pos.z < -320 || s.stuckT > 4)", "if (mapMode === 'woods') moveSoldier(s, s.pos.x - 60, s.pos.z, 4.6, dt, true); else moveSoldier(s, s.pos.x, s.pos.z - 60, 4.6, dt, true); // (back west into the woods, or north across the fields)\n        if ((mapMode === 'woods' ? s.pos.x < FAR_X - 4 : s.pos.z < -172) || s.stuckT > 4)")
    rep("  if (!blocked(nx, s.pos.z)) { s.pos.x = nx; moved = true; }\n  if (!blocked(s.pos.x, nz)) { s.pos.z = nz; moved = true; }",
        "  const ox = s.pos.x, oz = s.pos.z;\n  if (!blocked(nx, s.pos.z)) s.pos.x = nx;\n  if (!blocked(s.pos.x, nz)) s.pos.z = nz;\n  moved = Math.hypot(s.pos.x - ox, s.pos.z - oz) > step * 0.3; // (sliding along a tree without getting anywhere counts as stuck)")
    # in a foxhole your eyes are lower
    rep("const camY = groundY(player.pos.x, player.pos.z) + foot.eye", "const camY = groundY(player.pos.x, player.pos.z) + pFloorY() + foot.eye")
    rep("camera.position.y += (groundY(camera.position.x, camera.position.z) + 0.3 - camera.position.y)", "camera.position.y += (groundY(camera.position.x, camera.position.z) + pFloorY() + 0.3 - camera.position.y)")
    rep("`${foot.weapon === 'ppsh' ? 'PPSh' : 'Mosin'} \u00b7 Grenades ${foot.nades}`", "`${WNAME[foot.weapon]} \u00b7 Grenades ${foot.nades}`")
    rep("screenMark(T1.copy(s.pos).setY(groundY(s.pos.x, s.pos.z) + 2), s.name", "screenMark(T1.copy(s.pos).setY(baseY(s) + 2), s.name")
    # a soldier hit in a foxhole stays in it
    rep("if (s.elev > 0 && !s.boat) s.elev = Math.max(0, s.elev - dt * 9);", "if (s.elev > 0 && !s.boat) s.elev = Math.max(0, s.elev - dt * 9); // (one in a foxhole stays down in it)")
    # Part 2: Part 1's map objects (hidden on the drop zone), carrying a bundle
    rep("/* =====================================================================\n   THE MAP: the Bois Jacques", "const preMap = scene.children.length;\n/* =====================================================================\n   THE MAP: the Bois Jacques")
    rep("/* ---------- Soldiers: your squad", "const woodsMapObjs = scene.children.slice(preMap); // everything that belongs to Part 1's map\n/* ---------- Soldiers: your squad")
    rep("if (wet) speed *= GC.waterSlow;", "if (wet) speed *= GC.waterSlow; if (foot.carry) speed *= CONFIG.drop.carrySpeed; // a supply bundle is heavy")
    rep("function shoot() {\n", "function shoot() {\n  if (foot.carry && phase === 'foot') { dropCarry(true); msg('You drop the bundle', 1.2); return; } // firing drops what you carry\n")
    # Part 3: Germans in white snow suits, and the bazooka
    rep("const soldierBody = (de, face) => {\n  const C = de ? DEC :", "const soldierBody = (de, face, C2) => {\n  const C = de ? (C2 || DEC) :")
    rep("const S = de ? SG.de : SG.us, g = new THREE.Group();", "const S = de ? (o.white ? SG.dew : SG.de) : SG.us, g = new THREE.Group();")
    rep("foot.kick = 1; foot.lastShot = mt; foot.shots++;", "foot.kick = 1; foot.lastShot = mt; foot.shots++;\n  if (foot.weapon === 'bazooka') { fireRocket(); if (foot.ammo === 0) setTimeout(() => { if (phase === 'foot') reload(); }, 500); return; } // (Part 3)")
    # the PPSh and Mosin names in the shared code become the Thompson and the Garand
    js = js.replace('ppsh', 'tommy').replace('PPSh', 'Thompson').replace('PPSH', 'TOMMY').replace('mosin', 'garand')
    # each army carries its own rifle (the rebuilt soldiers in troops.js)
    rep("const rifle = mesh(rifleGeo); rifle.position.set(0.08, 1.2, 0.22);", """const rifle = mesh(S.rifle || rifleGeo); rifle.position.set(0.08, 1.2, 0.22);
  if (S.fore) { // the rebuilt soldiers have elbows: bend the arms so the hands hold the rifle
    const P = TROOP_POSE, eL = limb(0, -TROOP_ELBOW, armL), eR = limb(0, -TROOP_ELBOW, armR); mesh(S.fore, eL); mesh(S.fore, eR);
    armL.rotation.set(...P.armL); eL.rotation.x = P.elbowL; armR.rotation.set(...P.armR); eR.rotation.x = P.elbowR;
    rifle.position.set(...P.rifle); rifle.rotation.x = P.rifleTilt;
  }""")
    # Cozy Game Kit pieces (cozy.js): soldiers find a way round walls, and the camera glides in at the start
    rep("function moveSoldier(s, tx, tz, speed, dt, ghost) { // walk toward a point, sliding along hedges; squad mates slip through when you're not looking\n",
        "function moveSoldier(s, tx, tz, speed, dt, ghost) { // walk toward a point; stuck against a wall, he finds a way round (squad mates slip through when you're not looking)\n  const wp = soldierPath(s, tx, tz); if (wp) { tx = wp.x; tz = wp.z; }\n")
    rep("function startPart(cp = 'patrol') {\n", "function startPart(cp = 'patrol') {\n  startGlideIn();\n")
    return js
