const flight = (type, n, at, dir, gap = 26) => { // a formation passing the camera (gone again when the film ends)
  film.guests = film.guests || []; for (let i = 0; i < n; i++) { const g = makePlaneMesh(type), side = i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) : 0; g.userData.from = at.clone().add(V(dir.z * side * gap, side ? -2 : 0, -dir.x * side * gap)).addScaledVector(dir, -Math.abs(side) * gap * 0.8); g.userData.dir = dir; g.userData.t0 = film.clock; g.rotation.y = Math.atan2(dir.x, dir.z); g.position.copy(g.userData.from); film.guests.push(g); } };
const FILM_PARTS = {
  gunner: { shots: () => [
      { move: moveShot(V(-520, 62, 420), V(-470, 56, 390), V(-120, 6, 0)), start: () => flight('torpedo', 5, V(-430, 40, 340), V(0.62, -0.02, -0.78)) },
      { move: moveShot(V(PLAYER.x - 330, 5, 74), V(PLAYER.x - 300, 5.5, 70), V(PLAYER.x + 60, 17, 0)) },
      { move: moveShot(V(PLAYER.x - 17, PLAYER.y + 5, 17), V(PLAYER.x - 13, PLAYER.y + 4.4, 14), V(PLAYER.x + 1, PLAYER.y, 0)) }],
    orders: ['7 DECEMBER 1941, 7:55 AM', 'BATTLESHIP ROW, PEARL HARBOR', '', 'AIR RAID. THIS IS NO DRILL.', 'MAN YOUR GUN ON USS NEVADA.', 'KEEP THE FLEET AFLOAT.'],
    end: () => moveShot(V(PLAYER.x - 20, PLAYER.y + 7, 26), V(PLAYER.x - 150, PLAYER.y + 78, 210), V(PLAYER.x - 40, PLAYER.y - 4, 0)) },
  pilot: { shots: () => { const y = FIELD_H, z0 = HALEIWA.z - RUNWAY_HALF_LEN + 60; return [
      { move: moveShot(V(-760, 300, -900), V(-700, 280, -840), V(-150, 10, 0)) },
      { move: moveShot(V(HALEIWA.x + 9, y + 2.2, z0 - 6), V(HALEIWA.x + 6, y + 2.4, z0 + 2), V(HALEIWA.x, y + 6, z0 + 200)) },
      { move: k => filmLook(V(-1150, 512 + k * 6, -5200), V(-1150 + k * 30, 500, -5140 + k * 40)), start: () => flight('fighter', 3, V(-1168, 502, -5195), V(0.25, 0, 0.97), 16) }]; },
    orders: ['7 DECEMBER 1941, 8:15 AM', 'HALEIWA FIELD, OAHU', '', 'TWO P-40S ARE READY TO FLY.', 'GET INTO THE AIR.', 'FOLLOW THE SMOKE SOUTH.'] },
};
const filmGame = {
  hold() {}, release() { for (const g of film.guests || []) scene.remove(g); film.guests = null; mouseFire = keyFire = touchFire = false; }, touch: () => setTouch(), me() {},
  live(dt) { for (const g of film.guests || []) { g.position.copy(g.userData.from).addScaledVector(g.userData.dir, (film.clock - g.userData.t0) * 62); g.children.forEach(c => { if (c.material === planeMats.prop) c.rotation.z += dt * 30; }); } },
};
