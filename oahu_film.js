/* ---------- Film moments over Oahu: the opening shots of each part and the view when you win (oahu_film.js). The film itself is film_core.js, shared with the other battles ---------- */
const hush = (f, v, secs, type = 'bandpass') => { const ac = snd.ac; if (!ac || !snd.on || !snd.noise) return; const b = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; b.buffer = snd.noise; b.loop = true; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + secs); b.connect(q); q.connect(g); g.connect(snd.out); b.start(t, Math.random()); b.stop(t + secs + 0.02); };
const glideIn = { pending: false }, noise = (secs, type, f, v, wait = 0) => { if (wait) setTimeout(() => hush(f, v, secs, type), wait * 1000); else hush(f, v, secs, type); };
const filmMe = { g: null, last: null, cut: false }; let endStay = false; // endStay: after the film the camera stays where it ended, behind the results
function handsOff(on) { // while the camera is away from your eyes, your plane is seen from outside, like the others
  if (on && !filmMe.g) { filmMe.g = planeBuild(false); scene.add(filmMe.g); } if (filmMe.g) filmMe.g.visible = on; fly.film = on; if (!on) filmMe.last = null;
}
function filmEyes() { // the camera of the film, every frame, before the land, the people and the sea are drawn for it
  const m = filmMe.g; if (m) { m.visible = !foot.on && !fly.dead; m.position.copy(fly.p); m.quaternion.copy(fly.q); m.set(fly.clock * (fly.ground && fly.thr < 0.1 ? 14 : 33), fly.gear); } if (filmMe.last) filmMe.last();
}
const cutTo = (move, start) => { const go = k => { filmMe.last = () => go(k); move(k); const p = camera.position; p.y = Math.max(p.y, topAt(p.x, p.z) + 0.8); if (camera.fov !== 52) { camera.fov = 52; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); if (filmMe.cut) { filmMe.cut = false; mdC.t = 0; landUpdate(0); shadeUpdate(); menUpdate(0); mdUpdate(0.0001); mdU.mist.value = 0; } }; return { move: go, start: () => { filmMe.cut = true; if (start) start(); } }; };
const filmGame = {
  hold() {}, touch: () => useTouch(true), me() {},
  release() { handsOff(false); foesNone(); streaks.list.length = 0; G.fresh = true; G.deaths = 0; G.bank = null; startPart(film.part); }, // the part begins afresh, exactly as it would without the film
  live(dt) { step(dt); if (film.mode === 'intro' && G.part === 2) { harborFire(dt); torpsRun(dt); } }, // the war goes on behind the film
};
/* Actors and places. actor() puts an enemy plane under the film's control: it flies straight on from there */
const fA1 = V(), fA2 = V(), headTo = (x, z) => Math.atan2(-x, -z), actor = (kind, x, y, z, head, climb = 0, bank = 0) => { const q = foeSend(kind, x, y, z, head, 'film'); q.f.set(-Math.sin(head) * Math.cos(climb), Math.sin(climb), -Math.cos(head) * Math.cos(climb)); q.bank = bank; foeMove(q, 0); return q; };
const byMe = (r, u, b) => { const h = headTo(fly.fwd.x, fly.fwd.z), c = Math.cos(h), s = Math.sin(h); return V(fly.p.x + c * r + s * b, fly.p.y + u, fly.p.z - s * r + c * b); }; // beside your plane: right, up, behind
const meShot = (a, b, at, at2 = at) => k => filmLook(byMe(...a).lerp(byMe(...b), k), byMe(...at).lerp(byMe(...at2), k));
const riseToward = (x, z, y = 40) => { const d = V(fly.p.x - x, 0, fly.p.z - z), l = d.length(); if (l < 300) d.copy(fly.fwd).setY(0).multiplyScalar(-1); d.normalize(); const side = V(d.z, 0, -d.x); return k => { const p = fA1.copy(fly.p).addScaledVector(d, 13 + 27 * k).addScaledVector(side, 5 - 9 * k); p.y += 4 + 20 * k; filmLook(p, fA2.copy(fly.p).addScaledVector(d, -60 - 260 * k).setY(Math.max(y, fly.p.y - 5 - 70 * k))); }; }; // the camera climbs behind you while you both look at a place
const FILM_PARTS = {
  1: { title: 'Smoke over Pearl Harbor', shots: () => { let Z = []; return [
      cutTo(k => { const z = Z[0]; filmLook(fA1.copy(z.p).add(fA2.set(15 - 3 * k, 2.4, -30 + 5 * k)), fA2.copy(z.p).add(V(-3, -0.6, 6))); }, () => { Z = [[0, 0, 0], [-15, 3, 17], [17, 5, 21]].map(([a, u, b]) => actor('zero', -1300 + a, 620 + u, -6600 + b, 0.25)); }),
      cutTo(k => { const [x, z] = PLANE; filmLook(V(x + 6.4 - 1.4 * k, HF.h + 1.15, z + 8.4 - 0.8 * k), V(x - 1.2, HF.h + 2.1, z - 2)); }, () => { Z.forEach(z => { z.g.visible = false; }); }),
      cutTo(k => { const [x, z] = at(62, -344); filmLook(V(x + 13 - k, HF.h + 1.7, z - 21 + 2 * k), V(x - 5, HF.h + 5.5 - 2.5 * k, z + 30)); }, () => { timers.length = 0; const z = strafeSend(0, spot(62, -344), { far: 455, hit: () => { parkedBurn(62, -344); noise(1.6, 'lowpass', 140, 0.7); } }); z.path.s = -455; })]; },
    orders: ['7 DECEMBER 1941, 8:15 AM', 'HALEIWA FIELD, OAHU, HAWAII', '', 'PEARL HARBOR IS UNDER ATTACK.', 'GET TO YOUR PLANE.', 'GET OFF THE GROUND AND FIGHT.'],
    end: () => cutTo(riseToward(-250, 0)).move },
  2: { title: 'The harbor is still standing', shots: () => { let K = null; return [
      cutTo(k => filmLook(V(-705 + 22 * k, 11, 92 - 5 * k), V(-250, 27, -20))),
      cutTo(k => { filmLook(fA1.copy(K.p).add(fA2.set(15, 3.2 - k, -30 + 13 * k)), fA2.copy(K.p).add(V(-4, -1 + k, -4))); if (k > 0.42 && !K.done) { K.done = true; K.load.visible = false; const t = rw.torps[0]; Object.assign(t, { on: true, t: 0, wet: false, aim: SHIPS.west }); t.p.copy(K.p); t.p.y -= 1; t.v.copy(K.v); t.d.set(0, 0, -1); t.g.visible = true; } }, () => { K = actor('kate', -256, 13, 380, 0); }),
      cutTo(k => { meShot([14, 2.2, -19], [12, 2.6, -17], [-3, -0.4, 5])(k); if (Math.random() < 0.16) flakPop(byMe(rand(-70, 20), rand(-18, 30), rand(-10, 90)), rand(0.8, 1.3)); }, () => { rowClear(); K.g.visible = false; for (const [r, u, b] of [[-26, 6, 40], [-50, -8, 62], [8, 16, 74]]) flakPop(byMe(r, u, b), 1.2); })]; },
    orders: ['7 DECEMBER 1941, 8:31 AM', 'OVER PEARL HARBOR', '', 'TORPEDO PLANES AND DIVE BOMBERS', 'ARE AFTER THE BATTLESHIPS.', 'STOP THEM. SAVE THE SHIPS.'],
    end: () => { flyPlace(-960, 62, 190, -Math.PI / 2, 92); fly.thr = 0.55; return cutTo(meShot([9, 3, 17], [25, 17, 44], [-22, -3, -40], [-34, -10, -30])).move; } }, // past the ships you saved
  3: { title: 'Home', shots: () => { let z = null; return [
      cutTo(k => { meShot([8, 2.2, -17], [7, 2.4, -15], [0.4, 0.6, 14])(k); z.p.copy(byMe(-4 - 2 * k, 5 + k, 52 - 6 * k)); z.f.copy(fly.fwd); foeMove(z, 0); if (Math.random() < 0.55) { z.gs = -(z.gs || 1); const a = fA1.set(z.gs * 2.3, -0.2, -2.6).applyQuaternion(z.g.quaternion).add(z.p), b = byMe(rand(-7, 5), rand(-1, 6), 0).sub(a); streak(a, b.multiplyScalar(420 / b.length()).add(fly.vel), 0.4); sndPlay('gun_rifle', 0.2, 0.74, 2400); } }, () => { foesNone(); z = actor('zero', fly.p.x, fly.p.y, fly.p.z, 0); }),
      cutTo(k => filmLook(V(WF.x + 92 + 5 * k, WF.h + 2.4, WF.z - 336), V(WF.x + 190, WF.h + 9, WF.z - 215)), () => { z.g.visible = false; for (const [x, y, s] of [[147, -262, 0.7], [135, -210, 0.8]]) fires.push({ x: WF.x + x, y: WF.h + 1, z: WF.z + y, k: s, t: 0 }); for (const [x, y] of [[112, -318], [124, -300]]) man('blue', x % 2, WF.x + x, WF.z + y, 0, 'hang', { speed: 6.4, walk: [[WF.x + x - 24, WF.z + y - 46]] }); }),
      cutTo(k => { filmLook(fA1.copy(z.p).addScaledVector(z.f, 15 - 3 * k).add(fA2.set(7 - k, 2.6, 2)), fA2.copy(z.p).add(V(-1, -0.2, 0))); }, () => { z = actor('zero', 1500, 560, -5000, -1.0, 0.03, 0.22); })]; },
    orders: ['7 DECEMBER 1941, 8:44 AM', 'NEAR WHEELER FIELD, OAHU', '', 'YOUR GUNS ARE EMPTY.', 'LAND, LOAD, AND GO BACK UP.', 'BRING YOUR PLANE HOME.'],
    end: () => { const r = fly.right.clone(), f = fly.fwd.clone(), p = fly.p.clone(); return cutTo(k => filmLook(fA1.copy(p).addScaledVector(f, 21 + 26 * k).addScaledVector(r, -9 - 12 * k).add(V(0, 1.8 + 19 * k, 0)), fA2.copy(p).addScaledVector(f, 3 - 30 * k).add(V(0, 1 + 2 * k, 0)))).move; } },
};
const startWithFilm = n => { endStay = false; playIntro(n, () => freshPart(n)); };
function winPart() { // you did it: the camera leaves your eyes, then the results
  const wide = filmOn && !calmMotion(); $('endTitle').textContent = FILM_PARTS[G.part].title; timers.length = 0; if (wide) { G.phase = 'film'; calm(); G.look = null; }
  playOutro(true, () => { endPart(true); endStay = wide; if (wide) { handsOff(true); film.end(1); } }, G.part);
}
const radioClick = () => { hush(1900, 0.1 * CONFIG.radio, 0.09); setTimeout(() => hush(1500, 0.045 * CONFIG.radio, 0.3), 70); }; // the click before your friend speaks
let surf = null; function surfSound() { // the sea, when you are low over it; and everything is quieter behind the menu and the results
  const ac = snd.ac; if (!ac || !snd.noise) return; const t = ac.currentTime, C = camera.position; if (!surf) { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = surf = ac.createGain(); s.buffer = snd.noise; s.loop = true; s.playbackRate.value = 0.6; q.type = 'lowpass'; q.frequency.value = 700; g.gain.value = 0; s.connect(q); q.connect(g); g.connect(snd.out); s.start(); }
  snd.out.gain.setTargetAtTime(CONFIG.sound * (G.phase === 'menu' ? 0.45 : G.phase === 'end' ? 0.6 : 1), t, 0.3); const c = performance.now() / 1000, low = landH(C.x, C.z) > 0.2 ? 0 : clamp(1 - (C.y - 6) / 90, 0, 1); surf.gain.setTargetAtTime(snd.on ? low * low * (0.55 + 0.45 * Math.sin(c * 0.8 + Math.sin(c * 0.23) * 2)) * CONFIG.surf : 0, t, 0.3);
}
