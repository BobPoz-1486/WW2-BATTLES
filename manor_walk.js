/* =====================================================================
   WALKING at Brécourt Manor: footsteps that fit the ground, gear that rustles, breathing after a run,
   and a body with some weight. All sounds are made here from noise (no sound files). Top speeds, aiming
   and how easily you are seen stay the same. Settings are in CONFIG.manor.walk.
   ===================================================================== */
const WK = CB.walk, WK_CALM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })(); // (some people get sick from a moving picture: then the head stays still)
const wk = { vx: 0, vz: 0, x: 1e9, z: 1e9, ph: 0, amp: 0, feet: 0, tired: 0, breath: 0, inhale: false, yaw: 0, pitch: 0, lagX: 0, lagY: 0, last: '', heard: 0 };
const walkOn = () => WK.on && mapMode === 'manor';

/* ---------- Sounds ---------- */
function wkPuff(o) { // one soft burst of noise: at (s from now), up (s to get loud), dur, type, f (pitch), q, vol, pan, to (the pitch it slides to)
  if (!ac || o.vol < 0.0015) return; const t = ac.currentTime + (o.at || 0), up = o.up || 0.004, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); let out = g;
  s.buffer = noiseBuf; f.type = o.type; f.frequency.setValueAtTime(o.f, t); if (o.to) f.frequency.linearRampToValueAtTime(o.to, t + o.dur); f.Q.value = o.q || 0.7;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol, t + up); g.gain.exponentialRampToValueAtTime(0.0002, t + o.dur);
  s.connect(f); f.connect(g); if (o.pan && ac.createStereoPanner) { out = ac.createStereoPanner(); out.pan.value = clamp(o.pan, -1, 1); g.connect(out); } out.connect(master); s.start(t, Math.random() * 1.4); s.stop(t + o.dur + 0.03);
}
const WK_STEPS = { // heel, then toe, then what the ground does: [type, pitch, q, loudness, length, delay]
  grass: [['lowpass', 210, 0.8, 0.30, 0.09, 0], ['bandpass', 1500, 0.6, 0.050, 0.13, 0.035], ['highpass', 3800, 0.5, 0.016, 0.16, 0.05]],
  long: [['lowpass', 190, 0.8, 0.26, 0.09, 0], ['bandpass', 2300, 0.5, 0.070, 0.22, 0.01], ['highpass', 4600, 0.5, 0.034, 0.26, 0.04]],
  earth: [['lowpass', 260, 1.0, 0.40, 0.08, 0], ['bandpass', 850, 0.8, 0.085, 0.07, 0.045], ['bandpass', 2600, 1.2, 0.026, 0.05, 0.07]],
  mud: [['lowpass', 170, 0.9, 0.36, 0.12, 0], ['bandpass', 520, 2.2, 0.120, 0.17, 0.03], ['bandpass', 1300, 3.0, 0.045, 0.09, 0.15]],
};
function wkGround(x, z) { // what are these boots standing on?
  if (polyDist(MANOR_DITCH, x, z).d < 1.3) return 'mud'; if (mgAt(MG.dirt, x, z) > 0.42) return 'earth';
  return ntPatch(x, z, 2.6) * 0.65 + ntPatch(x + 40, z, 9) * 0.35 > 0.56 ? 'long' : 'grass'; // (the same clumps the long grass grows in)
}
function wkStep(x, z, loud, pan = 0) {
  const kind = wkGround(x, z); let v; do v = Math.floor(rand(0, 5)); while (kind + v === wk.last); wk.last = kind + v;                        // five versions of each, never the same one twice running
  const pitch = (0.90 + v * 0.05) * rand(0.96, 1.04), vol = 2.3 * loud * WK.steps * rand(0.79, 1.26);
  WK_STEPS[kind].forEach(([type, f, q, l, dur, at], i) => wkPuff({ type, f: f * pitch, q, vol: vol * l * (i ? 0.7 + (v * 7 + i * 3) % 5 * 0.15 : 1), dur: dur * rand(0.9, 1.15), at: at * rand(0.8, 1.3), pan }));
  return kind;
}
function wkGear(loud) { // cloth, webbing, and now and then a buckle
  wkPuff({ type: 'bandpass', f: rand(1700, 2700), q: 0.8, vol: 0.040 * loud * WK.steps, up: 0.05, dur: rand(0.14, 0.22), at: 0.05 }); if (Math.random() < 0.3 * loud) wkPuff({ type: 'bandpass', f: rand(4200, 5600), q: 14, vol: 0.09 * loud * WK.steps, dur: 0.05, at: rand(0.05, 0.12) });
}

/* ---------- Moving ---------- */
function walkEase(vx, vz, dt) { // you gather speed and slow down over a few steps' time instead of all at once
  if (Math.hypot(player.pos.x - wk.x, player.pos.z - wk.z) > 2) { Object.assign(wk, { vx: 0, vz: 0, amp: 0, tired: 0, lagX: 0, lagY: 0, yaw: foot.yaw, pitch: foot.pitch, feet: manorH(player.pos.x, player.pos.z) }); for (const s of soldiers) s.wkX = undefined; } // (a fresh start somewhere else)
  const going = Math.hypot(vx, vz) > 0.05, k = WK.weight > 0 ? 1 - Math.exp(-dt / (WK.weight * (going ? 0.13 : 0.08))) : 1; wk.vx += (vx - wk.vx) * k; wk.vz += (vz - wk.vz) * k; if (!going && Math.hypot(wk.vx, wk.vz) < 0.08) wk.vx = wk.vz = 0;
  return [wk.vx, wk.vz];
}
function walkSteps(dt, ox, oz) { // after you have moved
  wk.x = player.pos.x; wk.z = player.pos.z; if (dt > 0) { wk.vx = Math.abs(player.pos.x - ox) < 1e-6 ? 0 : wk.vx; wk.vz = Math.abs(player.pos.z - oz) < 1e-6 ? 0 : wk.vz; } // (a hedge stops you)
  const v = foot.speedNow, run = v > 4.2, n = Math.floor(wk.ph / Math.PI); foot.bobPh = 0;
  if (v > 0.4) { wk.ph += dt * v / (0.55 + 0.2 * v) * Math.PI; if (Math.floor(wk.ph / Math.PI) !== n) { const loud = foot.crouch ? 0.35 : run ? 1.25 : 0.8; wkStep(wk.x, wk.z, loud, n % 2 ? 0.12 : -0.12); wkGear(foot.crouch ? 0.4 : run ? 1.3 : 0.6); wk.heard++; } }
  else wk.ph += (Math.round(wk.ph / Math.PI) * Math.PI - wk.ph) * Math.min(1, 8 * dt);                                                      // both feet back on the ground
  wk.amp += ((v > 0.4 ? Math.min(1.35, 0.35 + v * 0.17) : 0) - wk.amp) * Math.min(1, 7 * dt);
  // breath: running tires you, standing or walking lets you recover
  wk.tired = clamp(wk.tired + dt * (run ? 1 / WK.tiredAfter : -1 / WK.recover), 0, 1);
  const rate = 0.24 + 0.42 * wk.tired; wk.breath += dt * rate; const inNow = wk.breath % 1 < 0.42;
  if (inNow !== wk.inhale) { wk.inhale = inNow; const l = WK.breathing * Math.pow(clamp((wk.tired - 0.3) / 0.7, 0, 1), 0.8), d = (inNow ? 0.40 : 0.52) / rate * rand(0.92, 1.05);
    if (l > 0) { const p = rand(0.95, 1.05); wkPuff({ type: 'bandpass', f: (inNow ? 1500 : 1050) * p, to: (inNow ? 2100 : 620) * p, q: 1.1, vol: l * (inNow ? 0.36 : 0.52), up: d * (inNow ? 0.55 : 0.22), dur: d }); wkPuff({ type: 'bandpass', f: (inNow ? 3300 : 2500) * p, q: 1.5, vol: l * 0.10, up: d * 0.4, dur: d * 0.9 }); } }
  // other men's boots, if they are near
  for (const s of soldiers) { if (!s.alive || s.gone) continue; if (s.wkX === undefined) { s.wkX = s.pos.x; s.wkZ = s.pos.z; s.wkD = rand(0, 1); continue; }
    s.wkD += Math.min(0.5, Math.hypot(s.pos.x - s.wkX, s.pos.z - s.wkZ)); s.wkX = s.pos.x; s.wkZ = s.pos.z; if (s.wkD < 1.2) continue; s.wkD = 0;
    const dx = s.pos.x - wk.x, dz = s.pos.z - wk.z, d = Math.hypot(dx, dz); if (d < 16) wkStep(s.pos.x, s.pos.z, 0.75 / (1 + d * 0.32), (dx * Math.cos(foot.yaw) - dz * Math.sin(foot.yaw)) / (d + 2)); }
}
function walkCamera(dt) { // after the game has placed your eyes and your gun
  const g = groundY(player.pos.x, player.pos.z), aim = foot.aim; wk.feet = Math.abs(g - wk.feet) > 1.2 ? g : wk.feet + (g - wk.feet) * (1 - Math.exp(-14 * dt)); // small bumps don't jerk your head
  const head = WK_CALM ? 0 : WK.headMove * wk.amp * (1 - aim * 0.8), up = -Math.cos(wk.ph * 2) * 0.017 * head, side = Math.sin(wk.ph) * 0.014 * head, sigh = Math.sin(wk.breath * 6.283) * (0.0012 + 0.0055 * wk.tired) * (WK_CALM ? 0 : WK.headMove) * (1 - aim * 0.7);
  camera.position.y += wk.feet - g + up + sigh; camera.position.x += Math.cos(foot.yaw) * side; camera.position.z -= Math.sin(foot.yaw) * side; camera.rotation.z = -side * 0.22;
  // the gun has weight too: it trails a little behind when you turn, and swings with your steps
  let dy = foot.yaw - wk.yaw; if (Math.abs(dy) > 1) dy = 0; const k = 1 - Math.exp(-9 * dt); wk.lagX += (clamp(dy / Math.max(dt, 0.004) * 0.012, -0.045, 0.045) - wk.lagX) * k; wk.lagY += (clamp((foot.pitch - wk.pitch) / Math.max(dt, 0.004) * -0.010, -0.03, 0.03) - wk.lagY) * k; wk.yaw = foot.yaw; wk.pitch = foot.pitch;
  const h = (1 - aim) * WK.gunMove, p = rifleView.position, r = rifleView.rotation, s = Math.sin(wk.ph) * wk.amp, c = -Math.cos(wk.ph * 2) * wk.amp;
  p.x += h * (wk.lagX * 0.8 + s * 0.010); p.y += h * (wk.lagY * 0.7 + c * 0.007 + sigh * 0.9); r.y += h * (wk.lagX * 1.6 + s * 0.012); r.x += h * (wk.lagY + c * 0.008); r.z += h * (wk.lagX * -1.2 + s * 0.02);
}
