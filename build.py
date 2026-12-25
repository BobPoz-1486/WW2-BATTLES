# D-Day build: the untouched D-Day file plus the rebuilt soldiers and Cozy Game Kit pieces.
# Every patch must match exactly once, so a change in the base file can't slip through unnoticed.
CAR = '/tmp/claude-0/s/250649708940/scratchpad/dday/'
html = open('/home/user/ww2-game/src/engine/dday-engine.html').read()
def rep(a, b):
    global html
    assert html.count(a) == 1, ('MISS', html.count(a), a[:90]); html = html.replace(a, b)
# the Cozy Game Kit in its own script, untouched, with its license lines (MIT, Copyright (c) 2026 GENERAL009)
T3 = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>\n'
rep(T3, T3 + '<script>\n' + open(CAR + '../kit/cozy-game-kit/cozy-kit.js').read() + '\n</script>\n')
# the Picture button, on the menu and the pause screen
rep('      <button class="btn" id="beachBtn">Part 2: Omaha Beach</button>\n    </div>\n',
    '      <button class="btn" id="beachBtn">Part 2: Omaha Beach</button>\n    </div>\n    <button class="btn alt" id="qualityBtn" style="margin-top:10px">Picture: Auto</button>\n')
rep('      <button class="btn alt" id="menuBtn">Mission menu</button>\n', '      <button class="btn alt" id="menuBtn">Mission menu</button>\n      <button class="btn alt" id="qualityBtn2">Picture: Auto</button>\n')
# new soldier parts go in before the paratroopers in the plane are made
rep('function makeTrooper(corked) {\n', open(CAR + 'troops.js').read() + '\nfunction makeTrooper(corked) {\n')
rep("  add(TG.arm, tColorMat, 0, 0, 0, armL); add(TG.arm, tColorMat, 0, 0, 0, armR);\n",
    "  add(TG.arm, tColorMat, 0, 0, 0, armL); add(TG.arm, tColorMat, 0, 0, 0, armR);\n  for (const a of [armL, armR]) { const e = limb(0, -TROOP_ELBOW, a); add(TG.fore, tColorMat, 0, 0, 0, e); e.rotation.x = -0.35; } // forearms, a little bent\n")
# soldiers on the ground: each army its own rifle, and elbows so the hands hold it
rep("const rifle = mesh(rifleGeo); rifle.position.set(0.08, 1.2, 0.22);", """const rifle = mesh(S.rifle || rifleGeo); rifle.position.set(0.08, 1.2, 0.22);
  if (S.fore) { // the rebuilt soldiers have elbows: bend the arms so the hands hold the rifle
    const P = TROOP_POSE, eL = limb(0, -TROOP_ELBOW, armL), eR = limb(0, -TROOP_ELBOW, armR); mesh(S.fore, eL); mesh(S.fore, eR);
    armL.rotation.set(...P.armL); eL.rotation.x = P.elbowL; armR.rotation.set(...P.armR); eR.rotation.x = P.elbowR;
    rifle.position.set(...P.rifle); rifle.rotation.x = P.rifleTilt;
  }""")
# soldiers find a way round hedges and walls
rep("function moveSoldier(s, tx, tz, speed, dt, ghost) { // walk toward a point, sliding along hedges; squad mates slip through when you're not looking\n",
    "function moveSoldier(s, tx, tz, speed, dt, ghost) { // walk toward a point; stuck against a hedge, he finds a way round (squad mates slip through when you're not looking)\n  const wp = soldierPath(s, tx, tz); if (wp) { tx = wp.x; tz = wp.z; }\n")
# the camera glide when you start on the ground or at Omaha
rep("function startGround(stage) {\n", "function startGround(stage) {\n  startGlideIn();\n")
rep("function startBeach(from = 'boat') {\n", "function startBeach(from = 'boat') {\n  startGlideIn();\n")
# the rest of the kit pieces, and the per-frame calls
rep("window.claude?.hot?.snapshot?.(() => ({}));", open(CAR + 'cozy.js').read() + "\nwindow.claude?.hot?.snapshot?.(() => ({}));")
rep("  const dt = Math.min(0.05, (now - last) / 1000); last = now;\n  if (mapMode === 'beach')",
    "  const dt = Math.min(0.05, (now - last) / 1000); last = now;\n  pathBudget = COZY.pathsPerFrame;\n  if (phase !== 'menu' && phase !== 'end' && phase !== 'paused') quality.update(dt); // (only judged while you're playing)\n  if (mapMode === 'beach')")
rep("  stars.position.copy(camera.position);\n  camera.updateMatrixWorld();\n  renderer.render(scene, camera);\n  drawOverlay();\n}\nrequestAnimationFrame(loop);",
    "  stars.position.copy(camera.position);\n  if (phase !== 'menu' && phase !== 'paused') updateGlideIn(dt); // (after the game has put the camera at your eyes)\n  updateBackdrop();\n  camera.updateMatrixWorld();\n  renderer.render(scene, camera);\n  drawOverlay();\n}\nrequestAnimationFrame(loop);")
# picture polish: painted surfaces, soft shadows, far-away soldiers in one piece (settings in CONFIG.polish)
rep("const CONFIG = {\n  plane: {", "const CONFIG = {\n  polish: { // picture polish: painted surfaces, shadows, far-away soldiers\n    textures: true,          // painted fields, sand, plaster walls and concrete (false = plain colours like before)\n    textureStrength: 1,      // 0 = flat colour, 1 = normal, up to 1.5 = rougher\n    shadows: true,           // soft dark patches under soldiers and tanks\n    shadowDarkness: 0.55,    // 0 = invisible, 1 = black\n    farSoldier: 40,          // metres: further away than this, a soldier is drawn as one piece (much faster, looks the same)\n    vignette: 0.35,          // darkening at the screen edges (0 = off)\n  },\n\n  plane: {")
rep("  updateBackdrop();\n  camera.updateMatrixWorld();", "  updateBackdrop(); updatePolish(dt); // (painted surfaces, shadows, far-away soldiers)\n  camera.updateMatrixWorld();")
rep("window.claude?.hot?.snapshot?.(() => ({}));", open(CAR + 'polish.js').read() + "\nwindow.claude?.hot?.snapshot?.(() => ({}));")
# phone text layout: keep messages clear of the buttons and of each other
rep('#fbUse.show{display:block}', '#fbUse.show{display:block}\n' + open(CAR + '../phone_text.css').read())
open('/home/user/ww2-game/dday.html', 'w').write(html)
print('written', html.count('\n'), 'lines')
