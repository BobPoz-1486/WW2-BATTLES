/* ---------- Jumping, and climbing over low things ----------
   Settings in CONFIG.jump. Low things are the squares marked 3 on the walking map (logs, barricades,
   banks of earth); trees, thick woods and the edge of the map (1 and 2) still stop you. */
const JP = CONFIG.jump;
const jumpOn = () => JP.on && JP.maps.includes(mapMode);
const jumpFresh = () => ({ climb: null, lift: 0, jumpV: 0, dip: 0, jumpWait: 0, tilt: 0, lowT: 0, lowNear: null });
const noClimb = (x, z) => mapMode === 'xmas' && z > BLOCK_Z; // the roadblock of felled trees in Part 3 is the end of the map
function climbSpot(dx, dz) { // the free spot behind something low, in this direction (or null)
  const x = player.pos.x, z = player.pos.z, corner = (a, b) => Math.max(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => { const v = gridAt(a + i * 0.36, b + j * 0.36); return v === 0 ? 0 : v === 3 ? 1 : 9; }));
  let low = false;
  for (let d = 0.1; d <= JP.climbReach + JP.climbMax; d += 0.1) {
    const v = corner(x + dx * d, z + dz * d); if (v === 9) return null; // a tree or a wall is in the way
    if (v === 1) low = true; else if (low) return noClimb(x + dx * d, z + dz * d) ? null : { x: x + dx * d, z: z + dz * d, d }; else if (d > JP.climbReach) return null;
  }
  return null;
}
function climbAhead() { // straight ahead first, then a little to the sides
  const a = Math.atan2(foot.goX, foot.goZ); let best = null;
  for (const o of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) { const s = climbSpot(Math.sin(a + o), Math.cos(a + o)); if (s && (!best || s.d < best.d - 0.6)) best = s; }
  return best;
}
function jump() {
  if (phase === 'foot' && jumpOn() && foot.carry) { msg('Too heavy to jump with this', 1.4); return; }
  if (phase !== 'foot' || !jumpOn() || foot.climb || foot.seated || foot.lift > 0 || foot.jumpWait > 0) return;
  if (foot.crouch) { foot.crouch = false; $('fbCrouch').classList.remove('on'); }
  const s = climbAhead(); if (s) { climbStart(s); return; }
  foot.jumpV = Math.sqrt(2 * 9.8 * JP.height); foot.lift = 0.001;
  noise(0.09, 'bandpass', 420, 0.14); noise(0.12, 'highpass', 2600, 0.05); // boots push off, the webbing rattles
}
function climbStart(s) {
  foot.climb = { x0: player.pos.x, z0: player.pos.z, x1: s.x, z1: s.z, t: 0, dur: JP.climbTime * clamp(0.6 + s.d * 0.16, 0.8, 1.25), y0: foot.lift, side: Math.random() < 0.5 ? -1 : 1 }; foot.jumpV = 0; foot.trigger = false;
  noise(0.16, 'bandpass', 520, 0.16); noise(0.2, 'highpass', 2400, 0.06, 0.12); noise(0.1, 'lowpass', 260, 0.2, 0.3); // hands on the wood, cloth, a knee on top
}
function jumpLand(v) { foot.dip = Math.min(0.16, 0.04 + v * 0.03); foot.jumpWait = JP.wait; foot.lift = 0; foot.jumpV = 0; noise(0.09, 'lowpass', 210, 0.3); noise(0.07, 'bandpass', 700, 0.08, 0.03); }
function jumpTick(dt, fwd, str) {
  const on = jumpOn(), b = $('fbJump'); if (b.classList.contains('show') !== on) b.classList.toggle('show', on);
  foot.jumpWait -= dt; foot.dip *= Math.exp(-dt * 9); foot.tilt *= Math.exp(-dt * 10); if (!on || dt <= 0) return;
  // which way you mean to go: the way you walk, or the way you look when standing still
  const sx = -Math.sin(foot.yaw), sz = -Math.cos(foot.yaw), go = Math.hypot(fwd, str) > 0.2; foot.goX = go ? fwd * sx - str * sz : sx; foot.goZ = go ? fwd * sz + str * sx : sz;
  const c = foot.climb;
  if (c) {
    c.t = Math.min(1, c.t + dt / c.dur); const k = c.t * c.t * (3 - 2 * c.t);
    player.pos.x = c.x0 + (c.x1 - c.x0) * k; player.pos.z = c.z0 + (c.z1 - c.z0) * k;
    foot.lift = Math.max(c.y0 * (1 - c.t), Math.sin(Math.PI * Math.pow(c.t, 0.8)) * JP.climbRise); foot.tilt = Math.sin(Math.PI * c.t) * 0.07 * c.side;
    if (c.t >= 1) { foot.climb = null; jumpLand(2.4); }
    return;
  }
  if (foot.lift > 0) { // in the air
    foot.jumpV -= 9.8 * dt; foot.lift += foot.jumpV * dt; if (foot.lift <= 0) { jumpLand(-foot.jumpV); return; }
    if (go) { const s = climbSpot(foot.goX / Math.hypot(foot.goX, foot.goZ), foot.goZ / Math.hypot(foot.goX, foot.goZ)); if (s) climbStart(s); } // (jumped a bit early: you still catch the edge)
    return;
  }
  if ((foot.lowT -= dt) <= 0) { // the button lights up when there is something to climb; a short reminder the first times it stops you
    foot.lowT = 0.12; foot.lowNear = foot.seated || foot.carry ? null : climbAhead(); b.classList.toggle('on', !!foot.lowNear);
    if (foot.lowNear && fwd > 0.5 && foot.speedNow < 0.5 && jumpTick.told < 3 && mt - jumpTick.at > 8) { jumpTick.told++; jumpTick.at = mt; msg(document.body.classList.contains('touch') ? 'JUMP: climb over it' : 'Space: climb over it', 1.6); }
    if (mt < jumpTick.at) jumpTick.at = -99;
  }
}
jumpTick.told = 0; jumpTick.at = -99;
const climbLower = () => foot.climb ? Math.sin(Math.PI * Math.min(1, foot.climb.t * 1.05)) * 1.3 : 0; // your weapon comes down while your hands are busy

