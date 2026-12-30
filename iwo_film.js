/* ---------- Film moments on Iwo Jima: the opening shots of each part, and the view when you win. The film itself is film_core.js, shared with the other battles ---------- */
const glideIn = { pending: false }, handsOff = on => { if (on) { rifleView.visible = tommyView.visible = FL.arm.visible = false; } };
const shotAt = (x, z, h) => V(x, Math.max(0, iwH(x, z)) + h, z); // a camera place: h metres above the ground or the sea
const overGround = move => k => { move(k); const p = camera.position, y = Math.max(0, iwH(p.x, p.z)) + 1; if (p.y < y) p.y = y; }; // (never under the sand)
const cut = (move, start) => ({ move: overGround(move), start: () => { jumped = true; if (start) start(); } });
const squadCut = () => { // your squad from just behind, with the volcano ahead of them
  const L = soldiers.filter(s => s.name && s.alive), c = V(), f = [-Math.sin(foot.yaw), -Math.cos(foot.yaw)]; for (const s of L) { c.x += s.pos.x / L.length; c.z += s.pos.z / L.length; }
  const at = (a, b, h) => shotAt(c.x + f[0] * a - f[1] * b, c.z + f[1] * a + f[0] * b, h); return cut(moveShot(at(-5.4, 1.6, 1.9), at(-4.5, 1.1, 1.8), at(12, 0, 3.6))); };
const climbers = () => { // your squad coming up the path toward the camera (the part starts afresh afterwards, so they can be put anywhere)
  const [ax, az] = pathAt(0.536, -0.6), [bx, bz] = pathAt(0.533, -0.5), [cx, cz] = pathAt(0.512); return cut(moveShot(shotAt(ax, az, 1.5), shotAt(bx, bz, 1.55), shotAt(cx, cz, 1.3)), () => {
    const [px, pz] = pathAt(0.6); player.pos.set(px, 0, pz); soldiers.filter(s => s.name).forEach((s, i) => { const [x, z, , a] = pathAt(0.514 - i * 0.004, [-1.5, 1.3, 0][i]); s.pos.set(x, 0, z); s.yaw = a; s.mm.x = x; s.mm.z = z; }); }); };
const filmGame = {
  hold() { film.mt = mt; player.invuln = 99; }, touch: () => setTouchMode(),
  release() { startPart(PARTS[part].first, true); }, // the part begins afresh, exactly as it would without the film
  me() { const a = foot.yaw + Math.PI, s = addSoldier(false, 'hold', player.pos.x, player.pos.z, { yaw: a, gun: 'garand' }); s.stay = true; }, // you, standing where you stood
  live(dt) { // the war goes on behind the film
    mt = film.mt + film.clock; for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); }
    updateBoats(dt); updateSoldiers(dt); updateBullets(dt); updateFires(dt); updatePosts(dt); if (part === 1) navalFire(dt); if (part > 1) cavesUpdate(dt); if (part === 3) flagUpdate(dt); updatePool(smokePool, dt); updatePool(glowPool, dt); shake = 0; screenFlash = Math.max(0, screenFlash - dt * 2);
  } };
const FILM_PARTS = {
  1: { title: 'Off the beach', shots: () => { const L = boats[0]; return [
      cut(moveShot(V(120, 30, 262), V(104, 24, 222), V(-70, 26, -70)), () => { for (let i = 0; i < 4; i++) later(i * 0.3, () => { war.navalT = 0; }); }),
      cut(k => filmLook(V(L.x - 8.5 + k * 2, 2.1, L.z - 12 + k * 2), V(L.x + 0.5, 1.9, L.z + 1))),
      cut(moveShot(V(-30, 7, 62), V(-44, 6, 44), V(-260, 52, -130)), () => { war.navalT = 0; })]; },
    orders: ['19 FEBRUARY 1945, 8:55 AM', 'GREEN BEACH, IWO JIMA', '', 'LAND AT THE FOOT OF THE VOLCANO.', 'GET OFF THE SAND.', 'CUT THE VOLCANO OFF.'],
    end: () => { const p = player.pos; return moveShot(shotAt(p.x - 7, p.z - 5, 2.6), shotAt(p.x - 26, p.z - 30, 30), shotAt(p.x, p.z, 1.3), V(20, 0, 40)); } },
  2: { title: 'The caves are sealed', shots: () => { const s = soldiers.find(s => s.de && s.alive), list = [cut(moveShot(shotAt(-52, -92, 17), shotAt(-66, -104, 15), V(-215, 40, -145)))];
      if (s) { const a = s.yaw, x = s.pos.x, z = s.pos.z, at = (f, r, h) => shotAt(x + Math.sin(a) * f + Math.cos(a) * r, z + Math.cos(a) * f - Math.sin(a) * r, h); list.push(cut(moveShot(at(-2.6, 1.3, 1.75), at(-2.1, 1.0, 1.65), at(14, 0, 1)))); } list.push(squadCut()); return list; },
    orders: ['20 FEBRUARY 1945', 'MOUNT SURIBACHI, IWO JIMA', '', 'SEAL THE CAVES.', 'KEEP THE TANK ALIVE.', 'OPEN THE WAY TO THE TOP.'],
    end: () => { const p = player.pos; return moveShot(shotAt(p.x + 6, p.z + 4, 2.4), shotAt(p.x + 42, p.z + 26, 24), shotAt(p.x, p.z, 1.3), V(VOLC.x + 90, VOLC.h * 0.62, VOLC.z)); } },
  3: { title: 'The flag is flying', shots: () => { const [x, z] = pathAt(0.6), [x2, z2] = pathAt(0.62); return [
      cut(moveShot(V(-90, 62, 40), V(-112, 74, 22), V(VOLC.x + 50, 74, VOLC.z))),
      cut(moveShot(shotAt(x, z, 2.2), shotAt(x2, z2, 2.6), V(120, 0, -190))), climbers()]; },
    orders: ['23 FEBRUARY 1945, 8:30 AM', 'MOUNT SURIBACHI, IWO JIMA', '', 'CLIMB THE PATH.', 'RAISE THE FLAG.', 'HOLD THE SUMMIT.'],
    end: () => { const F = FLAG_AT, y = iwH(F.x, F.z); return moveShot(V(F.x - 7, y + 2.2, F.z + 5), V(F.x - 24, y + 11, F.z + 17), V(F.x, y + 3.4, F.z), V(F.x + 8, y + 1.5, F.z - 6)); } },
};
const startWithFilm = cp => playIntro(CAVE_START[cp] ? 2 : FLAG_START[cp] ? 3 : 1, () => startPart(cp));
let endStay = false; // after the film the camera stays where it ended, behind the results
function winPart() { // you did it: the camera leaves your eyes, then the results
  $('endTitle').textContent = FILM_PARTS[part].title; const wide = filmOn && !calmMotion(); if (wide) { phase = 'film'; foot.trigger = false; document.exitPointerLock?.(); setUse(null); camera.fov = 60; camera.updateProjectionMatrix(); jumped = true; filmGame.me(); setSound(0, part === 3 ? 0.06 : 0.02); }
  playOutro(true, () => { endStay = wide; endPart(true); if (wide) { camera.fov = 60; camera.updateProjectionMatrix(); } }, part);
}

/* ---------- The surf: waves breaking on the sand, louder the nearer you are to the water ---------- */
let surfGain = null;
function updateSurf() {
  if (!ac || !noiseBuf) return;
  if (!surfGain) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = 0.6; f.type = 'lowpass'; f.frequency.value = 620; surfGain = ac.createGain(); surfGain.gain.value = 0; s.connect(f); f.connect(surfGain); surfGain.connect(master); s.start(); }
  const on = phase === 'foot' || phase === 'footDead' || phase === 'film', p = camera.position, near = on && !iwU.caveOn.value ? clamp(1 - iwInland(p.x, p.z) / 75, 0, 1) * clamp(1 - (p.y - 4) / 60, 0, 1) : 0, t = performance.now() / 1000;
  surfGain.gain.setTargetAtTime(near * near * CONFIG.surf * (0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.8 + Math.sin(t * 0.23) * 2), 2)), ac.currentTime, 0.25);
}
