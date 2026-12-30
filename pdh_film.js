/* ---------- Film moments at Pointe du Hoc: the opening shots of each part, and the view when you win. The film itself is film_core.js, shared with the other battles ---------- */
const glideIn = { pending: false }, handsOff = on => { if (on) { rifleView.visible = tommyView.visible = false; $('water').style.opacity = 0; } };
const shotAt = (x, z, h) => V(x, Math.max(0, groundY(x, z)) + h, z); // a camera place: h metres above the ground or the sea
const overGround = move => k => { move(k); const p = camera.position, y = Math.max(0, iwH(p.x, p.z)) + 0.8; if (p.y < y) p.y = y; }; // (never under the ground)
const cut = (move, start) => ({ move: overGround(move), start: () => { jumped = true; if (start) start(); } });
const nearMan = (s, a, b, look = [14, 0, 1.2]) => { const { x, z } = s.pos, w = s.yaw, at = ([f, r, h]) => shotAt(x + Math.sin(w) * f + Math.cos(w) * r, z + Math.cos(w) * f - Math.sin(w) * r, h); return moveShot(at(a), at(b), at(look)); }; // places counted from a man: ahead of him, to his left, up
const filmGame = {
  hold() { film.mt = mt; player.invuln = 99; }, touch: () => setTouchMode(),
  release() { startPart(PARTS[part].first, true); }, // the part begins afresh, exactly as it would without the film
  me() { const s = addSoldier(false, 'hold', player.pos.x, player.pos.z, { yaw: foot.yaw + Math.PI, gun: 'garand' }); s.stay = true; }, // you, standing where you stood
  live(dt) { // the battle goes on behind the film
    mt = film.mt + film.clock; for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); }
    const P = PARTS[part]; P.before(dt); updateSoldiers(dt); updateMGs(dt); updateImpacts(dt); P.update(dt); updateBullets(dt); updateFires(dt); updatePool(smokePool, dt); updatePool(glowPool, dt); shake = 0; screenFlash = Math.max(0, screenFlash - dt * 2);
  } };
const FILM_PARTS = {
  1: { title: 'The Rangers are up', shots: () => { const L = pc.craft[0], from = (f, r, h) => V(L.x + Math.sin(L.yaw) * f + Math.cos(L.yaw) * r, h, L.z + Math.cos(L.yaw) * f - Math.sin(L.yaw) * r); return [
      cut(moveShot(V(-26, 4, 126), V(-34, 3.4, 122), V(-86, 9, 92))),
      cut(k => filmLook(from(8.5 - k * 1.5, -5, 2.5), from(-3, 0.5, 1.5))),
      cut(moveShot(shotAt(-52, -7, 3.4), shotAt(-54, -3.5, 2.8), V(-84, 0, 100)), () => { pc.shipT = 0; })]; },
    orders: ['6 JUNE 1944, 7:00 AM', 'POINTE DU HOC, NORMANDY', '', 'CLIMB THE CLIFF.', 'SILENCE THE MACHINE GUN.', 'FIND THE BIG GUNS.'],
    end: () => { const p = player.pos; return moveShot(shotAt(p.x - 3, p.z - 5, 2.4), V(p.x - 34, PH_TOP + 24, 46), shotAt(p.x, p.z, 1.2), V(p.x + 10, PH_TOP - 9, -4)); } },
  2: { title: 'The guns are dead', shots: () => { const [a, b] = phLocal(GU_BUNKER, 0, 0), list = [cut(moveShot(shotAt(12, -20, 11), shotAt(21, -24, 9), V(a, PH_TOP + 2, b)))], g = gu.mg.crew; if (g) list.push(cut(nearMan(g, [-2.6, 1.2, 1.9], [-2, 0.9, 1.75], [18, 0, 0.8])));
      const s = soldiers.find(s => s.name && s.slot === 0); list.push(cut(nearMan(s, [3.4, 2.2, 1.5], [2.7, 1.7, 1.55], [-0.6, -0.7, 1.35]))); return list; },
    orders: ['6 JUNE 1944, 7:40 AM', 'POINTE DU HOC, NORMANDY', '', 'FIND THE BIG GUNS.', 'DESTROY ALL FIVE.', 'DO NOT BE SEEN.'],
    end: () => { const p = player.pos; addGroundFire(152, PH_TOP + 1, -338, 5); [0.5, 1.3].forEach((t, i) => later(t, () => explosion(V(150 + i * 9, PH_TOP + 3, -338), 24))); return moveShot(shotAt(p.x - 5, p.z + 4, 2.4), shotAt(p.x - 26, p.z + 24, 27), shotAt(p.x + 4, p.z - 8, 2.5), V(150, PH_TOP + 9, -330)); } },
  3: { title: 'The Pointe is held', shots: () => { const H = soldiers.find(s => s.name && s.slot === 0); return [
      cut(moveShot(shotAt(38, -132, 6.5), shotAt(46, -135, 5), V(80, PH_TOP + 1, -205))),
      cut(nearMan(H, [-3.6, 1.5, 1.6], [-2.8, 1.1, 1.55], [16, -2, 0.6])),
      cut(moveShot(shotAt(96, -218, 1.5), shotAt(93, -214, 1.6), V(62, PH_TOP + 1.5, -160)), () => { ghFlare(72, -178); gh.flares[0].t = 1; for (let i = 0; i < 6; i++) addStorm(83 + (i % 3) * 3.4, -208 + Math.floor(i / 3) * 5 + (i % 3), { yaw: -0.6, hop: [70 + i, -186], hopT: 9 }); })]; },
    orders: ['6 JUNE 1944, 11:30 PM', 'THE COAST ROAD, POINTE DU HOC', '', 'HOLD THE ROAD.', 'USE ANY WEAPON YOU FIND.', 'NO ONE IS COMING TONIGHT.'],
    end: () => moveShot(shotAt(GH_FLAG[0] - 3, GH_FLAG[1] - 4, 2.2), V(GH_FLAG[0] + 24, PH_TOP + 30, GH_FLAG[1] - 34), shotAt(...GH_FLAG, 0.4), V(20, PH_TOP - 6, 30)) },
};
const startWithFilm = n => playIntro(n, () => startPart(PARTS[n].first));
let endStay = false; // after the film the camera stays where it ended, behind the results
function winPart() { // you did it: the camera leaves your eyes, then the results
  $('endTitle').textContent = FILM_PARTS[part].title; const wide = filmOn && !calmMotion(); if (wide) { foot.trigger = false; document.exitPointerLock?.(); setUse(null); hideFootUI(); phase = 'film'; film.clock = 0; camera.fov = 60; camera.updateProjectionMatrix(); jumped = true; filmGame.me(); }
  playOutro(true, () => { endStay = wide; endPart(true); if (wide) { camera.fov = 60; camera.updateProjectionMatrix(); } }, part);
}

/* ---------- Sea, wind and the motor of the landing craft ---------- */
const air = { sea: null, wind: null, motor: null };
function updateAir() {
  if (!ac || !noiseBuf) return; const t = performance.now() / 1000;
  if (!air.sea) {
    const hiss = (rate, type, f) => { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = rate; q.type = type; q.frequency.value = f; g.gain.value = 0; s.connect(q); q.connect(g); g.connect(master); s.start(); return g; };
    air.sea = hiss(0.6, 'lowpass', 620); air.wind = hiss(0.35, 'bandpass', 380); const q = ac.createBiquadFilter(); air.motor = ac.createGain(); air.motor.gain.value = 0; q.type = 'lowpass'; q.frequency.value = 210; q.connect(air.motor); air.motor.connect(master);
    for (const f of [41, 61.7, 82.6]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(q); o.start(); }
  }
  const S = CONFIG.sounds, on = phase === 'foot' || phase === 'footDead' || phase === 'film', p = camera.position, high = clamp((p.y - 3) / 28, 0, 1), near = clamp(1 - (p.z < 30 ? 30 - p.z : 0) / 70, 0, 1), set = (g, v, k = 0.3) => g.gain.setTargetAtTime(on ? v : 0, ac.currentTime, k);
  set(air.sea, near * near * (1 - 0.72 * high) * S.sea * (0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.8 + Math.sin(t * 0.23) * 2), 2))); set(air.wind, (0.25 + 0.75 * high) * S.wind * (0.6 + 0.4 * Math.sin(t * 0.31) * Math.sin(t * 0.13 + 2)));
  const L = pc.craft[0]; set(air.motor, part === 1 && foot.stage === 'ride' && L && !L.landed ? S.motor * clamp(1 - p.distanceTo(T5.set(L.x, 1, L.z)) / 60, 0.1, 1) : 0, 0.5);
}
