
/* =====================================================================
   FILM MOMENTS: a short cold open before each part, typed orders, slow
   motion on the biggest blasts, and a camera that rises over the field
   when you win. Any key, click or tap skips. People whose device asks
   for less motion get the orders only, already written out.
   ===================================================================== */
const FILM = {
  shotSecs: 1.7,       // how long each opening shot lasts
  blackSecs: 0.45,     // the beat of black before the orders
  typeSpeed: 42,       // letters per second
  holdSecs: 2.2,       // time to finish reading once the orders are typed
  slowTo: 0.22,        // how slow the big moments go (1 = normal speed)
  slowSecs: 1.3,       // how long they last
  endSecs: 4.6,        // the climb over the battlefield when you win
};
let filmOn = true; try { filmOn = localStorage.getItem('ww2-film') !== 'off'; } catch (e) {}
const calmMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const film = { mode: null, t: 0, arm: 0, shot: -1, after: null, back: null, orders: null, typed: 0, held: 0, stamped: false, slowT: 0, slowFor: 1, lastSlow: -1e9, fov: 70, end: null, clock: 0, from: new THREE.Vector3(), q: new THREE.Quaternion(), focus: new THREE.Vector3() };
const filmCam = new THREE.PerspectiveCamera();
function filmLook(p, at) { filmCam.position.copy(p); filmCam.lookAt(at); camera.position.copy(p); camera.quaternion.copy(filmCam.quaternion); }
const moveShot = (a, b, at, at2 = at) => k => filmLook(V().lerpVectors(a, b, k), V().lerpVectors(at, at2, k)); // glide from a to b while watching a spot
/*PARTS*/
function playIntro(part, start) { // sets the part up as usual, then holds it still while the film runs
  campFresh(); start();
  if (!filmOn) return;
  Object.assign(film, { mode: 'intro', part, t: 0, arm: 3, shot: -1, typed: 0, held: 0, stamped: false, orders: FILM_PARTS[part].orders, clock: 0, bang: -1, slowT: 0, list: null, back: null });
  document.body.classList.add('film'); $('film').className = 'dark'; $('orders').classList.add('hide');
}
function filmSkip() { if (film.mode === 'intro' && film.arm <= 0) endIntro(); else if (film.mode === 'outro' && film.t > 0.5) endOutro(); }
function endIntro() {
  film.mode = null; phase = film.back; filmGame.release(); if (film.night) { [hemi.intensity, moonLight.intensity] = film.night; film.night = null; } $('orders').classList.add('hide'); $('film').className = ''; document.body.classList.remove('film');
  if (!glideIn.pending) handsOff(false);
  camera.fov = film.fov; camera.updateProjectionMatrix(); for (const k in keys) keys[k] = false;
  $('fade').style.transition = 'none'; $('fade').style.opacity = 1; requestAnimationFrame(() => { $('fade').style.transition = 'opacity .9s'; $('fade').style.opacity = 0; });
}
function filmHit(v = 0.5) { noise(0.5, 'lowpass', 130, v); noise(0.05, 'bandpass', 900, v * 0.4); noise(1.1, 'lowpass', 90, v * 0.5, 0.04); }
function bigBlast(v = 1) { // three layers: the crack, the weight, and the echo coming back off the hedges
  noise(0.05, 'highpass', 2200, 0.5 * v); noise(2.4, 'lowpass', 150, 0.95 * v); noise(1.6, 'bandpass', 420, 0.22 * v, 0.05);
  for (const [t, a] of [[0.55, 0.3], [1.1, 0.17], [1.75, 0.09]]) noise(1.1, 'lowpass', 260, a * v, t);
  if (ac) { const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(26, t + 1.1); g.gain.setValueAtTime(0.42 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.3); o.connect(g); g.connect(master); o.start(t); o.stop(t + 1.4); }
}
function slowMoment(secs = FILM.slowSecs) { bigBlast(); if (filmOn && !calmMotion() && !film.mode && performance.now() - film.lastSlow > 9000) { film.lastSlow = performance.now(); film.slowT = film.slowFor = secs; } }
function filmTime(dt) { // game seconds that pass in this frame: normal, or stretched during a big moment
  if (film.slowT <= 0) return dt;
  if (phase === 'paused') return dt;
  film.slowT -= dt; const gone = film.slowFor - film.slowT;
  if (gone < 0.09) return dt * 0.04;                                                   // everything catches for an instant
  const k = clamp((gone / film.slowFor - 0.55) / 0.45, 0, 1); return dt * (FILM.slowTo + (1 - FILM.slowTo) * k * k * (3 - 2 * k)); // then slow, easing back up to speed
}
function filmWorld(dt) { // the world keeps breathing behind the opening shots, but the mission hasn't begun
  film.clock += dt; filmGame.live(dt);
}
function explosionFlash(m) { puff(glowPool, m, { life: 0.25, s0: 5, s1: 1.5, color: '#ffd27a' }); for (let k = 0; k < 9; k++) puff(smokePool, T1.copy(m).add(T2.set(rand(-1.4, 1.4), rand(-0.3, 1.2), rand(-2, 0.5))), { life: rand(1.6, 3), s0: 1.2, s1: 4.6, color: '#b9b6ac', op: 0.6, vy: 0.9, vx: rand(-1, 1), vz: -1.5 }); }
function updateFilm(dt) { // returns true while the opening runs (the game itself waits)
  if (film.mode !== 'intro') return false;
  if (film.arm > 0) { // a few ordinary frames in the dark first, so everyone is in place
    if (--film.arm > 0) return false;
    film.back = phase; phase = 'film'; film.fov = camera.fov; filmGame.hold(); handsOff(true); film.list = calmMotion() ? [] : FILM_PARTS[film.part].shots(); film.night = FILM_PARTS[film.part].night ? [hemi.intensity, moonLight.intensity] : null; return true;
  }
  film.t += dt; filmWorld(dt);
  const n = film.list.length, i = Math.floor(film.t / FILM.shotSecs);
  if (i < n) { // three quick shots, hard cuts, each one creeping forward
    if (i !== film.shot) { film.shot = i; $('film').className = 'bars'; filmHit(0.55); camera.fov = 52; camera.updateProjectionMatrix(); if (film.list[i].start) film.list[i].start(); }
    film.list[i].move(film.t / FILM.shotSecs - i);
    if (film.night) { hemi.intensity = film.night[0] * 2.1; moonLight.intensity = film.night[1] * 2.4; } // night scenes are lit a little brighter for the camera
    return true;
  }
  const t = film.t - n * FILM.shotSecs;
  if (film.shot !== 99) { film.shot = 99; $('film').className = 'dark'; }
  if (t < (n ? FILM.blackSecs : 0.1)) return true;
  if (film.typed === 0) { $('orders').classList.remove('hide'); $('stamp').className = ''; }
  const all = film.orders.join('\n'), was = Math.floor(film.typed);
  film.typed = calmMotion() ? all.length : Math.min(all.length, film.typed + dt * FILM.typeSpeed);
  const now = Math.floor(film.typed);
  if (now !== was || was === 0) { $('orderText').textContent = all.slice(0, now) + (now < all.length ? '\u2588' : ''); if (now % 2 === 0 && all[now - 1] !== ' ') { noise(0.018, 'bandpass', rand(2300, 3000), 0.16); noise(0.03, 'lowpass', 420, 0.12); } }
  if (now >= all.length) { film.held += dt; if (!film.stamped && film.held > 0.25) { film.stamped = true; $('stamp').className = 'on'; filmHit(0.35); } if (film.held > FILM.holdSecs) endIntro(); }
  return true;
}
function playOutro(success, done, part) { // you won: the camera leaves your eyes and climbs over the field, then the results appear
  if (!success || !filmOn || calmMotion()) { done(); return; }
  Object.assign(film, { mode: 'outro', t: 0, after: done, arm: 0, slowT: 0, end: FILM_PARTS[part] && FILM_PARTS[part].end ? FILM_PARTS[part].end() : null });
  handsOff(true); film.from.copy(camera.position); film.q.copy(camera.quaternion);
  const f = camera.getWorldDirection(V()).setY(0).normalize(); film.dir = f; film.focus.copy(camera.position).addScaledVector(f, 9).setY(camera.position.y - 0.6);
  if (!film.end) filmGame.me(f); // you, standing where you stood
  $('fade').style.opacity = 0; document.body.classList.add('film'); $('film').className = 'bars'; $('filmTitle').textContent = $('endTitle').textContent;
  setTimeout(() => { if (film.mode === 'outro') $('filmTitle').className = 'on'; }, 1300);
}
function updateOutro(dt) { // after the game has placed the camera
  if (film.mode !== 'outro') return;
  film.t += dt; const u = Math.min(1, film.t / FILM.endSecs), k = 1 - Math.pow(1 - u, 2.4);
  if (film.end) { film.end(1 - Math.pow(1 - u, 1.7)); if (u >= 1) endOutro(); return; } // (a part that ends indoors is seen from outside)
  const up = 30 * k * k + 6 * k, back = 26 * k;
  camera.position.copy(film.from).addScaledVector(film.dir, -back); camera.position.y += up;
  filmCam.position.copy(camera.position); filmCam.lookAt(film.focus); camera.quaternion.copy(film.q).slerp(filmCam.quaternion, Math.min(1, k * 2.2));
  if (u >= 1) endOutro();
}
function endOutro() {
  film.mode = null; if (!glideIn.pending) handsOff(false); $('film').className = ''; $('filmTitle').className = ''; document.body.classList.remove('film');
  $('fade').style.transition = 'opacity 1.2s'; $('fade').style.opacity = 0.4; const f = film.after; film.after = null; if (f) f();
}
for (const ev of ['keydown', 'pointerdown']) addEventListener(ev, e => { // while a film moment is on, any key, click or tap skips it, and does nothing else
  if (!film.mode) return; e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat) return;
  if (e.pointerType === 'touch') filmGame.touch(); filmSkip();
}, true);
const showFilmBtn = () => { $('filmBtn').textContent = 'Film moments: ' + (filmOn ? 'On' : 'Off'); };
$('filmBtn').onclick = () => { filmOn = !filmOn; try { localStorage.setItem('ww2-film', filmOn ? 'on' : 'off'); } catch (e) {} showFilmBtn(); };
showFilmBtn();
