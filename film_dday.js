const inPlane = (x, y, z) => plane.localToWorld(V(x, y, z));
const FILM_PARTS = { // [three opening shots, orders]. Each shot: { move(k 0-1), start() }
  para: { night: false, shots: () => [
      { move: k => filmLook(inPlane(-17 + k * 3, 3.4, -17), inPlane(2, 0.6, 2)) },
      { move: k => filmLook(inPlane(0.12, 1.42, 4.3 - k * 0.9), inPlane(-0.1, 1.05, -4)) },
      { move: k => filmLook(inPlane(-26, 7 + k * 2, 30), inPlane(60, -34, -70)), start: () => { for (let i = 0; i < 5; i++) flakBurst(inPlane(rand(-10, 90), rand(-10, 26), rand(-150, -70)), i === 0); } }],
    orders: ['5-6 JUNE 1944, BY NIGHT', 'OVER NORMANDY, FRANCE', '', 'JUMP BEHIND THE GERMAN LINES.', 'FIND YOUR SQUAD IN THE DARK.', 'TAKE THE CROSSROADS AND HOLD IT.'] },
  ground: { night: true, shots: () => [
      { move: moveShot(V(LANE_START.x - 6, 11, LANE_START.z + 9), V(LANE_START.x - 2, 8, LANE_START.z + 4), V(LANE_START.x + 30, 0, LANE_START.z - 32)) },
      { move: moveShot(V(VX - 3.4, 1.5, VZ + 41), V(VX - 4, 1.6, VZ + 38), V(VX - 7, 1.5, VZ + 32)) },
      { move: moveShot(V(VX, 2.2, VZ + 52), V(VX, 3.6, VZ + 46), V(STEEPLE.x, 16, STEEPLE.z), V(STEEPLE.x, 21, STEEPLE.z)) }],
    orders: ['6 JUNE 1944, AFTER MIDNIGHT', 'NORMANDY, BEHIND THE LINES', '', 'YOUR SQUAD IS SCATTERED. FIND IT.', 'KEEP TO THE HEDGEROWS.', 'TAKE THE CROSSROADS AND HOLD IT.'] },
  manor: { shots: () => { const g = manorGuns[0];
    return [
      { move: moveShot(V(g.x + 7.5, 1.25, g.z - 5.5), V(g.x + 6.4, 1.35, g.z - 5), V(g.x, 1.3, g.z - 0.5)), start: () => { film.bang = 0.55; } },
      { move: moveShot(V(27, 3.4, -31), V(24, 3, -32), V(8, 0.9, -39)) },
      { move: moveShot(V(player.pos.x + 1.4, 1.5, player.pos.z - 2.3), V(player.pos.x + 0.5, 1.5, player.pos.z - 1.7), V(player.pos.x - 0.6, 1.32, player.pos.z + 3)) }]; },
    orders: ['6 JUNE 1944, 8:30 AM', 'BRECOURT MANOR, NEAR UTAH BEACH', '', 'FOUR GERMAN GUNS ARE SHELLING', 'THE ROAD OFF THE BEACH.', 'KNOCK OUT ALL FOUR.'] },
  beach: { shots: () => { const m = beachMGs[TARGET_MG].pos;
    let sx = BEACH.boatX + 12, clear = -1; for (let x = BEACH.boatX - 8; x < BEACH.boatX + 17; x++) { const d = Math.min(9, ...obstacles.filter(o => o.z > -3 && o.z < 17).map(o => Math.abs(o.x - (x - Math.max(0, o.z - 2) * 0.16)))); if (d > clear) { clear = d; sx = x; } } // a spot with no beach obstacle in front of the lens
    return [
      { move: moveShot(V(m.x - 7, m.y + 3.4, m.z - 8), V(m.x - 6, m.y + 3, m.z - 7), V(m.x + 34, -6, 60)) },
      { move: moveShot(V(sx + 1, 1.15, 0), V(sx, 1.05, 4), V(sx - 6, 0.95, 40)) },
      { move: k => filmLook(V(myBoat.g.position.x + 3.2 - k * 0.8, myBoat.g.position.y + 3.3, myBoat.g.position.z - 9.5 + k), V(myBoat.g.position.x, myBoat.g.position.y + 1.3, myBoat.g.position.z + 1.5)) }]; },
    orders: ['6 JUNE 1944, 6:31 AM', 'OMAHA BEACH, FIRST WAVE', '', 'CROSS THE SAND TO THE SHINGLE.', 'BLOW A GAP IN THE WIRE.', 'SILENCE THE BUNKER ON THE BLUFF.'] },
};
const filmGame = {
  hold() { film.mt = mt; }, release() { mt = film.mt; carry.trigger = false; }, touch: () => setTouchMode(),
  me(f) { const me = addSoldier(false, 'hold', player.pos.x, player.pos.z, { yaw: Math.atan2(f.x, f.z) }); animateSoldier(me, 0); },
  live(dt) { // the world keeps breathing behind the opening shots, but the mission hasn't begun
    mt = film.mt + film.clock;
  if (mapMode === 'beach') { updateSea(); if (wadeOn) wadeOn(dt); if (film.back === 'boat') placeBoat(myBoat.g, BEACH.boatX, myBoat.z || BC.rideStart, 1); myBoat.g.updateMatrixWorld(); }
  else if (film.back === 'plane') { updatePlane(dt); updateTroopers(dt); plane.updateMatrixWorld(true); }
  if (film.bang > 0 && (film.bang -= dt) <= 0) { // one of the four guns fires
    const g = manorGuns[0], m = g.g.localToWorld(V(0, 1.6, -4)); lightFlash(m, 3); sndBoom(0.9, true); g.kick = 1; explosionFlash(m);
  }
  updateFires(dt); updatePool(smokePool, dt); updatePool(glowPool, dt); flashLight.intensity *= Math.exp(-dt * 9);
  } };
