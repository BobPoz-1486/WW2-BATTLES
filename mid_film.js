/* ---------- Film moments at Midway: the opening shots of each part and the view when you win. The film itself is film_core.js, shared with the other battles ---------- */
const hush = (f, v, secs, type = 'bandpass') => { const ac = snd.ac; if (!ac || !snd.on || !snd.noise) return; const b = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; b.buffer = snd.noise; b.loop = true; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + secs); b.connect(q); q.connect(g); g.connect(snd.out); b.start(t, Math.random()); b.stop(t + secs + 0.02); };
const glideIn = { pending: false }, noise = (secs, type, f, v, wait = 0) => { if (wait) setTimeout(() => hush(f, v, secs, type), wait * 1000); else hush(f, v, secs, type); };
const filmMe = { g: null, last: null, cut: false }; let endStay = false; // endStay: after the film the camera stays where it ended, behind the results
function handsOff(on) { // while the camera is away from your eyes, your plane is seen from outside, like the others
  if (on && !filmMe.g) { filmMe.g = planeBuild(false); scene.add(filmMe.g); } if (filmMe.g) filmMe.g.visible = on; fly.film = on; if (!on) filmMe.last = null;
}
function filmEyes() { // the camera of the film, every frame, before the sea, the clouds and the crews are drawn for it
  const m = filmMe.g; if (m) { m.position.copy(fly.p); m.quaternion.copy(fly.q); m.set(fly.brake, fly.clock * 33, fly.bomb); m.gear.visible = !!fly.deck; } if (filmMe.last) filmMe.last();
}
const cutTo = (move, start) => { const go = k => { filmMe.last = () => go(k); move(k); const p = camera.position; if (p.y < 1.8) p.y = 1.8; if (camera.fov !== 52) { camera.fov = 52; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); if (filmMe.cut) { filmMe.cut = false; mdC.t = 0; crewUpdate(0); mdUpdate(0.0001); mdU.mist.value = 0; } }; return { move: go, start: () => { filmMe.cut = true; if (start) start(); } }; };
const filmGame = {
  hold() {}, touch: () => useTouch(true), me() {},
  release() { handsOff(false); G.fresh = true; G.deaths = 0; G.bank = null; startPart(film.part); }, // the part begins afresh, exactly as it would without the film
  live(dt) { step(dt); if (film.mode !== 'intro') return; if (G.part === 1 && sr.first.visible) firstAway(dt); if (G.part === 2) flakUpdate(dt * 5); if (G.part === 3) headOn(dt); }, // the war goes on behind the film
};
/* Places for the camera: on a ship (metres to the right of its middle line, above the sea, toward the stern), or beside your plane (right, up, behind) */
const onShip = (s, x, y, z) => V(x, 0, z).applyAxisAngle(Y1, s.turn).add(s.pos).setY(y), byMe = (r, u, b) => fly.p.clone().addScaledVector(V(Math.cos(headNow()), 0, -Math.sin(headNow())), r).addScaledVector(V(Math.sin(headNow()), 0, Math.cos(headNow())), b).add(V(0, u, 0));
const shipShot = (s, a, b, at) => k => { if (a[1] < 16) bowWave(s(), 5); filmLook(onShip(s(), ...a).lerp(onShip(s(), ...b), k), onShip(s(), ...at)); }, meShot = (a, b, at, at2 = at) => k => filmLook(byMe(...a).lerp(byMe(...b), k), byMe(...at).lerp(byMe(...at2), k));
function bowWave(s, n) { // white water where the ship cuts the sea: seen from low down, this is what sets her in the water
  const D = s.D, L = D.L / 2 - 1; for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, bow = i % 3 !== 0, u = bow ? Math.pow(Math.random(), 1.8) * 0.3 : Math.random(), z = -L + u * 2 * L, x = side * D.W * 0.92 * Math.min(1, 0.16 + u * 5.5), big = bow ? 1.5 - u * 3 : 0.55; mdPuff(onShip(s, x + side * rand(0, 2), rand(0, 0.8) * big, z), { life: rand(1, 2), s0: 1.6 * big, s1: rand(4, 7) * big, c: [0.86, 0.92, 0.96], a: 0.6, v: [side * rand(1, 5) * big, rand(1, 4.5) * big, 0], grav: 4, drag: 0.6 }); }
}
const Home = () => fleet.mine, foeCv = n => () => fleet.foe.find(s => s.name === n);
const FILM_PARTS = {
  1: { title: 'Four carriers, right below you', shots: () => [
      cutTo(shipShot(Home, [74, 9, -210], [66, 8, -196], [0, 20, -40])),
      cutTo(shipShot(Home, [-9.5, 21.4, 11], [-8.2, 21.2, 13], [0.6, 21.2, 24])),
      cutTo(shipShot(Home, [-11.5, 20.6, -104], [-11, 20.8, -106], [0, 22, -60]), () => { sr.firstV = 24; sr.firstP.set(0, 0, -52); G.stageT = 2; })],
    orders: ['4 JUNE 1942, 7:06 AM', 'USS ENTERPRISE, PACIFIC OCEAN', '', 'TAKE OFF AND JOIN YOUR SQUADRON.', 'FIND THE ENEMY CARRIERS.', 'WATCH YOUR FUEL.'],
    end: () => cutTo(k => { filmLook(byMe(-7 - 9 * k, 7 + 24 * k, 15 + 27 * k), V().lerpVectors(byMe(2, -1, -4), byMe(16, -34, -46), k)); }).move },
  2: { title: 'Three carriers burning', shots: () => [
      cutTo(shipShot(foeCv('Kaga'), [-62, 13, -205], [-56, 12, -190], [0, 22, -50])),
      cutTo(meShot([17, 1.5, -17], [15, 1.8, -15], [-3, 0.6, 4])),
      cutTo(k => { filmLook(byMe(6, 10 + k, 24 - k * 2), byMe(1.5, -4.5, -6)); })],
    orders: ['4 JUNE 1942, 10:22 AM', 'ABOVE THE JAPANESE FLEET', '', 'DIVE ON THE CARRIER KAGA.', 'DROP AT 2,500 FEET.', 'GET AWAY LOW AND FAST.'],
    end: () => cutTo(meShot([-7, 3, 15], [-15, 13, 40], [2, 0, -30], [3, -1, -60])).move },
  3: { title: 'Home', shots: () => [
      cutTo(shipShot(foeCv('Hiryu'), [58, 9, -190], [52, 8.4, -176], [0, 20, -30])),
      cutTo(meShot([-19, 2.5, -20], [-17, 2.6, -18], [4, 0.2, 8])),
      cutTo(k => { const z = la.head[0]; filmLook(V(7 - 2 * k, 4.2, 19 - 2 * k).applyAxisAngle(Y1, Math.atan2(-z.v.x, -z.v.z)).add(z.p), fly.p.clone().lerp(z.p, 0.975)); }, () => { la.head.forEach((z, i) => { z.p.copy(fly.p).addScaledVector(fly.fwd, 900 + i * 26).addScaledVector(fly.right, [-6, 17, -30][i]).add(lA.set(0, 46 + i * 4, 0)); z.v = lB.copy(fly.p).addScaledVector(fly.vel, 4).add(lA.set([-8, 24, -44][i], 12, 0)).sub(z.p).normalize().multiplyScalar(118).clone(); z.t = 0; z.gunT = 0.5 + i * 0.2; z.g.visible = true; z.whoosh = true; }); headOn(0.001); })],
    orders: ['4 JUNE 1942, 4:55 PM', 'NORTH-WEST OF MIDWAY', '', 'FIND THE LAST CARRIER, THE HIRYU.', 'DIVE ON HER OUT OF THE SUN.', 'BRING YOUR PLANE HOME.'],
    end: () => cutTo(k => { const E = fleet.mine, z = fly.deck ? fly.deck.z : 0; filmLook(onShip(E, 5 + 6 * k, 23 + 21 * k, z + 13 + 57 * k), onShip(E, -4 - 22 * k, 22 + 3 * k, z - 24 - 60 * k)); }).move },
};
const startWithFilm = n => { endStay = false; playIntro(n, () => freshPart(n)); };
function winPart() { // you did it: the camera leaves your eyes, then the results
  const wide = filmOn && !calmMotion(); $('endTitle').textContent = FILM_PARTS[G.part].title; timers.length = 0; if (wide) { G.phase = 'film'; calm(); G.look = null; }
  playOutro(true, () => { endPart(true); endStay = wide; if (wide) { handsOff(true); film.end(1); } }, G.part);
}

/* ---------- The sea when you are near it, Zeros roaring past, and the click of the radio ---------- */
const air = { sea: null, zero: null };
function airSound() {
  const ac = snd.ac, A = CONFIG.air; if (!ac || !snd.noise) return; const t = ac.currentTime;
  if (!air.sea) { const gain = () => { const g = ac.createGain(); g.gain.value = 0; g.connect(snd.out); return g; }, s = ac.createBufferSource(), q = ac.createBiquadFilter(); s.buffer = snd.noise; s.loop = true; s.playbackRate.value = 0.6; q.type = 'lowpass'; q.frequency.value = 700; s.connect(q); q.connect(air.sea = gain()); s.start(); air.zero = gain(); const f = air.tone = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.connect(air.zero); air.osc = [1, 1.51].map(k => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 110 * k; o.connect(f); o.start(); return [o, k]; }); }
  snd.out.gain.setTargetAtTime(CONFIG.sound * (G.phase === 'menu' ? 0.45 : G.phase === 'end' ? 0.6 : 1), t, 0.3); // (quieter behind the menu and the results)
  const c = performance.now() / 1000, low = clamp(1 - (camera.position.y - 6) / 90, 0, 1), swell = 0.55 + 0.45 * Math.sin(c * 0.8 + Math.sin(c * 0.23) * 2); air.sea.gain.setTargetAtTime(snd.on ? low * low * swell * A.sea : 0, t, 0.3);
  let near = null, d = 420; for (const L of [attack.list, la.head, [sk.zero]]) for (const z of L) if (z && z.g.visible) { const e = z.g.position.distanceTo(camera.position); if (e < d) { d = e; near = z; } } // the nearest Zero: higher while it comes, lower once it has passed
  const came = near && near === air.near ? clamp((air.d - d) * 60, -160, 160) : 0; air.near = near; air.d = d; air.came = (air.came || 0) * 0.9 + came * 0.1; for (const [o, k] of air.osc) o.frequency.setTargetAtTime(118 * k * 340 / (340 - air.came * 0.8), t, 0.05); air.tone.frequency.setTargetAtTime(500 + 1500 * (1 - d / 420), t, 0.05); air.zero.gain.setTargetAtTime(near && snd.on && G.phase !== 'menu' ? A.zero * Math.pow(1 - d / 420, 2) : 0, t, 0.06);
}
const radioClick = () => { hush(1900, 0.1 * CONFIG.air.radio, 0.09); setTimeout(() => hush(1500, 0.045 * CONFIG.air.radio, 0.3), 70); };
