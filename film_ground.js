const flat = () => { const y = foot.yaw || 0; return [V(-Math.sin(y), 0, -Math.cos(y)), V(Math.cos(y), 0, -Math.sin(y))]; };
const squadShot = () => { // the men nearest you, seen from just ahead of them
  const [f, r] = flat(), near = soldiers.filter(s => !s.de && s.alive && s.role !== 'body').sort((a, b) => Math.hypot(a.pos.x - player.pos.x, a.pos.z - player.pos.z) - Math.hypot(b.pos.x - player.pos.x, b.pos.z - player.pos.z)).slice(0, 3);
  const c = V(); for (const s of near) c.x += s.pos.x / near.length, c.z += s.pos.z / near.length; if (!near.length) c.copy(player.pos); c.y = groundY(c.x, c.z);
  const at = (a, b, h) => c.clone().addScaledVector(f, a).addScaledVector(r, b).setY(c.y + h);
  return { move: moveShot(at(4.4, 1.7, 1.55), at(3.7, 1.1, 1.5), at(-1, -0.2, 1.25)) }; };
const boomAt = (x, y, z, s = 6) => { explosion(V(x, y, z), s); lightFlash(V(x, y + 1, z), 2.5); sndBoom(0.7, true); };
const filmGame = {
  hold() { film.mt = mt; }, release() { mt = film.mt; foot.trigger = false; for (const b of film.guests || []) scene.remove(b); film.guests = null; }, touch: () => setTouchMode(),
  me(f) { const me = addSoldier(false, 'hold', player.pos.x, player.pos.z, { yaw: Math.atan2(f.x, f.z) }); animateSoldier(me, 0); },
  live(dt) { // the world keeps breathing behind the opening shots, but the mission hasn't begun
    mt = film.mt + film.clock; /*LIVE*/
    updateFires(dt); updateHorizon(dt); updatePool(smokePool, dt); updatePool(glowPool, dt); flashLight.intensity *= Math.exp(-dt * 9); screenFlash = Math.max(0, screenFlash - dt * 2); flashScore *= Math.exp(-dt * 8);
  } };
