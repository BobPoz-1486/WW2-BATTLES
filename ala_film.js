/* ---------- Film moments at El Alamein: the opening shots of each part and the view when you win. The film itself is film_core.js, shared with the other battles ---------- */
const glideIn = { pending: false }, noise = (secs, type, f, v, wait = 0) => { if (wait) setTimeout(() => hush(f, v, secs, type), wait * 1000); else hush(f, v, secs, type); };
const filmMe = { g: null }; function handsOff(on) { // while the camera is away from your eyes, you can be seen standing in the hatch
  if (on) gunView.visible = false; if (on && !filmMe.g && crewUp.list.length) { filmMe.g = crewUp.list[0].g.clone(); filmMe.g.visible = true; tk.turret.add(filmMe.g); filmMe.g.position.set(-0.42, 1.82, -0.2); } if (filmMe.g) filmMe.g.visible = on; }
const shotAt = (x, z, h) => V(x, Math.max(ALA.sea, iwH(x, z)) + h, z), jumpCut = { on: false }; // a camera place: h metres above the ground
const cutTo = (move, start) => ({ move: k => { move(k); const p = camera.position, y = Math.max(ALA.sea, iwH(p.x, p.z)) + 0.7; if (p.y < y) p.y = y; if (camera.fov !== 52) { camera.fov = 52; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); if (jumpCut.on) { jumpCut.on = false; iwUpdate(0, true); } }, start: () => { jumpCut.on = true; if (start) start(); } }); // the ground near the camera is worked out afresh at each cut
const filmGame = {
  hold() { G.inv = 99; }, touch: () => useTouch(true), me() {},
  release() { G.fresh = true; G.deaths = 0; G.bank = null; handsOff(false); startPart(film.part, PARTS[film.part].first); }, // the part begins afresh, exactly as it would without the film
  live(dt) { G.inv = 99; step(dt); if (G.part === 2 && film.mode === 'intro') wallUpdate(dt); }, // the war goes on behind the film
};
const tankShot = (a, b, h, h2, look = 1.7) => { const p = tkSpot(...a), q = tkSpot(...b); return moveShot(shotAt(p[0], p[1], h), shotAt(q[0], q[1], h2), V(tk.x, tk.y + look, tk.z)); }; // round your own tank: metres to the left, metres in front
const rise = (at, side = 1, up = 1) => { const f = [Math.sin(tk.yaw), Math.cos(tk.yaw)], P = (a, b, h) => shotAt(tk.x + f[0] * a + f[1] * b * side, tk.z + f[1] * a - f[0] * b * side, h); return cutTo(moveShot(P(-9, 5, 3.4), P(-12 - 20 * up, 7 + 7 * up, 5 + 17 * up), V(tk.x, tk.y + 2, tk.z), at)).move; };
const FILM_PARTS = {
  1: { title: "Through the Devil's Garden", shots: () => { const [ax, az] = laneAt(88), [bx, bz] = laneAt(94), [cx, cz] = laneAt(118); return [
      cutTo(moveShot(shotAt(-20, 616, 2.4), shotAt(-17, 613, 2.2), V(-8, iwH0(-12, 600) + 2, 560)), () => { garden.firing = 1; garden.flash = 1; }),
      cutTo(tankShot([5.6, 6.6], [4.6, 5.6], 1.7, 1.8, 2.1)),
      cutTo(moveShot(shotAt(ax, az, 1.1), shotAt(bx, bz, 1.0), V(cx, iwH0(cx, cz) + 1.4, cz)), () => { garden.firing = 0.7; flareUp(cx + 10, cz - 22); })]; },
    orders: ['23 OCTOBER 1942, 9:39 PM', 'EL ALAMEIN, EGYPT', '', 'FOLLOW THE TRACK TO THE MINEFIELD.', 'LEAD YOUR TANK THROUGH THE LANE.', 'REACH THE RIDGE BEYOND.'],
    end: () => { flareUp(tk.x + 14, tk.z - 30); flareUp(tk.x - 60, tk.z - 90); return rise(V(tk.x, tk.y + 5, tk.z - 24), 1, 0.35); } },
  2: { title: 'The gun line is broken', shots: () => { const [gx, gz] = LINE1[0], T = dawn.mates[0]; return [
      cutTo(moveShot(shotAt(-40, -8, 5), shotAt(-34, -16, 4.4), V(6, iwH0(0, -80) + 2, -92)), () => { for (const T of dawn.mates) { T.walk = [[T.x, -900]]; T.wi = 0; } }),
      cutTo(moveShot(shotAt(gx - 3.2, gz - 6.4, 2), shotAt(gx - 2.4, gz - 5.4, 1.9), V(gx + 3, iwH0(gx, gz) + 1.6, gz + 30)), () => { dawn.wall = gz + 74; }),
      cutTo(k => { const a = T || tk; filmLook(shotAt(a.x + 5.5, a.z - 9 + k * 1.5, 1.2), V(a.x, a.y + 1.6, a.z)); })]; },
    orders: ['2 NOVEMBER 1942, 6:05 AM', 'THE RAHMAN TRACK, EGYPT', '', 'STAY CLOSE BEHIND THE SHELLFIRE.', 'BREAK THE LINE OF GUNS.', 'HOLD THE RIDGE.'],
    end: () => rise(V(tk.x, tk.y, tk.z - 34), -1, 0.7) },
  3: { title: 'Breakout', shots: () => { const T = folk.tanks.find(T => T.hunts), m = dawn.mates[0] || tk; return [
      cutTo(k => filmLook(shotAt(m.x + 6 - k, m.z - 10 + k, 1.3), V(m.x, m.y + 1.9, m.z)), () => { m.walk = [[m.x, -900]]; m.wi = 0; }),
      cutTo(k => filmLook(shotAt(T.x - 7 + k * 0.8, T.z + 11, 1.6), V(T.x, T.y + 1.5, T.z)), () => { T.x = 34; T.z = -748; T.walk = [[40, -500]]; T.wi = 0; T.yaw = 0.05; }),
      cutTo(moveShot(shotAt(ROAD - 15, -762, 3.4), shotAt(ROAD - 13, -756, 3.2), V(ROAD + 22, iwH0(ROAD, -716) + 0.5, -704)), () => { columnOut('run'); brk.k = 0; dustLight(0); })]; },
    orders: ['4 NOVEMBER 1942, 9:20 AM', 'WEST OF EL ALAMEIN, EGYPT', '', 'BEAT THEIR TANKS IN THE DUST.', 'GET ROUND BEHIND THE HILL.', 'CUT THE COAST ROAD.'],
    end: () => cutTo(moveShot(shotAt(tk.x - 10, tk.z - 8, 3.2), shotAt(tk.x - 42, tk.z - 26, 25), V(tk.x, tk.y + 2, tk.z), V(tk.x + 90, ALA.sea + 4, tk.z + 30))).move },
};
const startWithFilm = n => { endStay = false; playIntro(n, () => { G.fresh = true; G.deaths = 0; G.bank = null; startPart(n); }); };
let endStay = false; // after the film the camera stays where it ended, behind the results
function winPart() { // you did it: the camera leaves your eyes, then the results
  const wide = filmOn && !calmMotion(); $('endTitle').textContent = FILM_PARTS[G.part].title; $('endTitle').style.color = ''; if (wide) { G.phase = 'film'; useThis(); calm(); }
  playOutro(true, () => { endPart(true); endStay = wide; if (wide) handsOff(true); }, G.part);
}

/* ---------- The wind over the desert, louder in the dust, and the sea ---------- */
const air = { wind: null, sea: null };
function airSound() {
  const ac = snd.ac; if (!ac || !snd.noise) return; if (!air.wind) for (const [k, f, r] of [['wind', 420, 0.35], ['sea', 620, 0.6]]) { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = snd.noise; s.loop = true; s.playbackRate.value = r; q.type = k === 'wind' ? 'bandpass' : 'lowpass'; q.frequency.value = f; g.gain.value = 0; s.connect(q); q.connect(g); g.connect(snd.out); s.start(); air[k] = g; air[k + 'F'] = q; }
  snd.out.gain.setTargetAtTime(CONFIG.sound * (G.phase === 'menu' ? 0.3 : 1), ac.currentTime, 0.3); // (quiet in the menu)
  const on = snd.on && G.phase !== 'menu' ? 1 : 0, t = performance.now() / 1000, W = CONFIG.wind, blow = 0.6 + 0.4 * Math.sin(t * 0.37) * Math.sin(t * 0.91 + 1), dust = G.part === 3 ? brk.k : 0, near = G.part === 3 ? clamp(1 - (800 - camera.position.x) / 190, 0, 1) : 0;
  air.wind.gain.setTargetAtTime(on * blow * (W.calm + (W.dust - W.calm) * dust), ac.currentTime, 0.3); air.windF.frequency.setTargetAtTime(300 + 320 * blow * (0.4 + dust), ac.currentTime, 0.4); air.sea.gain.setTargetAtTime(on * near * W.sea * (0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.8 + Math.sin(t * 0.23) * 2), 2)), ac.currentTime, 0.3);
}
