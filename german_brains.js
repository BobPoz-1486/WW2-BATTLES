/* =====================================================================
   SMARTER GERMANS in the D-Day village: riflemen leave a spot that gets too hot, run from cover to cover, work their way round
   your side, and shoot at the place they last saw you. How often depends on Easy / Normal / Hard. Settings: CONFIG.brains.
   They never shoot while running, so a man on the move is your chance.
   ===================================================================== */
const GB = CONFIG.brains, GB_ON = s => GB.on && mapMode === 'normandy' && s.de && s.alive && s.role === 'defend' && Math.hypot(s.pos.x - VX, s.pos.z - VZ) < 125;
const gbLevel = () => [GB.easy, GB.normal, GB.hard][DIFF.n] || GB.normal;
let gbT = 0;
function gbHeat(x, z, r, much) { for (const s of soldiers) if (GB_ON(s) && Math.hypot(s.pos.x - x, s.pos.z - z) < r) s.heat = Math.min(3, (s.heat || 0) + much); } // (a comrade fell here)
function gbNear(o, dir, far) { // your bullet passed close to them
  if (!GB.on || mapMode !== 'normandy') return; for (const s of soldiers) { if (!GB_ON(s)) continue; const dx = s.pos.x - o.x, dz = s.pos.z - o.z, t = dx * dir.x + dz * dir.z; if (t > 0 && t < far + 2 && Math.hypot(dx - dir.x * t, dz - dir.z * t) < 1.8) s.heat = Math.min(3, (s.heat || 0) + 1); }
}
function gbSpot(s, flank) { // the best free square behind something low, near enough to run to, from where he can still see you
  const P = player.pos, home = s.gbHome, my = Math.atan2(s.pos.x - P.x, s.pos.z - P.z), cs = GRID.cs, n = Math.ceil(GB.runs / cs); let best = null, bs = 1e9;
  const others = soldiers.filter(o => o !== s && o.de && o.alive && Math.hypot(o.pos.x - s.pos.x, o.pos.z - s.pos.z) < 40), ci = Math.floor((s.pos.x - GRID.x0) / cs), cj = Math.floor((s.pos.z - GRID.z0) / cs);
  const w = 2 * n + 1, from = new Int16Array(w * w).fill(-1), steps = new Uint8Array(w * w), list = [n * w + n]; from[list[0]] = list[0]; // spread out from where he is, square by square, so every spot can really be reached
  const X = c => GRID.x0 + (ci + c % w - n + 0.5) * cs, Z = c => GRID.z0 + (cj + Math.floor(c / w) - n + 0.5) * cs;
  for (let q = 0; q < list.length; q++) {
    const c = list[q], x = X(c), z = Z(c), run = steps[c] * cs; if (run > GB.runs) break;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = c % w + a, j = Math.floor(c / w) + b, e = j * w + i; if (i < 0 || j < 0 || i >= w || j >= w || from[e] >= 0 || gridAt(X(e), Z(e))) continue; from[e] = c; steps[e] = steps[c] + 1; list.push(e); }
    if (run < 4) continue;
    const dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz); if (d < 12 || d > 70 || Math.hypot(x - home.x, z - home.z) > GB.leash) continue;
    if (gridAt(x + dx / d * 1.8, z + dz / d * 1.8) !== 2) continue;                                  // something low between him and you
    if (others.some(o => Math.hypot(o.pos.x - x, o.pos.z - z) < 2.5 || (o.gbTo && Math.hypot(o.gbTo.x - x, o.gbTo.z - z) < 2.5))) continue;
    if (!los(x, z, P.x, P.z)) continue;
    const turn = Math.abs(((Math.atan2(x - P.x, z - P.z) - my + Math.PI * 3) % (Math.PI * 2)) - Math.PI), score = run - (flank ? 14 : 4) * Math.min(1, turn) + rand(0, 3); if (score < bs) { bs = score; best = c; }
  }
  if (best === null) return null; const route = []; for (let c = best; from[c] !== c; c = from[c]) route.unshift({ x: X(c), z: Z(c) }); return { to: V(X(best), 0, Z(best)), route };
}
function gbTick(dt) { // twice a second: does anybody want to move?
  if (!GB.on || mapMode !== 'normandy' || phase !== 'foot') return; if ((gbT -= dt) > 0) return; gbT = 0.5;
  const L = gbLevel(); let moving = soldiers.filter(s => s.alive && s.gbTo).length;
  for (const s of soldiers) {
    if (!GB_ON(s)) continue; s.gbHome = s.gbHome || s.pos.clone(); s.heat = Math.max(0, (s.heat || 0) - 0.12);
    if (s.target === 'P' && s.seen) { (s.gbSaw = s.gbSaw || V()).copy(player.pos); s.gbShots = L.blind; }
    if (s.gbTo || !s.alerted || s.target !== 'P' || moving >= L.movers || mt < (s.gbNext || 0)) continue;
    const hot = s.heat >= L.nerve, flank = !hot && Math.random() < L.flank; if (!hot && !flank) continue;
    const to = gbSpot(s, flank); s.gbNext = mt + (to ? L.rest : 2) * rand(0.8, 1.4); if (!to) continue;
    s.gbTo = to.to; s.gbT = 9; s.heat = 0; s.burst = 0; s.stuckT = 0; s.path = to.route; s.pathGoal = { x: to.to.x, z: to.to.z }; moving++;
    if (Math.random() < 0.5) germanShout(pick(flank ? ['Von der Seite!', 'Rechts herum! Los!'] : ['Deckung!', 'Stellungswechsel!']));
  }
}
function gbMove(s, dt) { // true while he is running to his new spot, or firing at where you were
  if (!GB.on) return false;
  if (s.gbTo) {
    if (!GB_ON(s) || (s.gbT -= dt) <= 0 || Math.hypot(s.gbTo.x - s.pos.x, s.gbTo.z - s.pos.z) < 0.5) { s.gbTo = null; s.path = null; s.fireT = Math.max(s.fireT, rand(0.9, 1.7)); return false; }
    s.crouch = false; moveSoldier(s, s.gbTo.x, s.gbTo.z, 4, dt, false); return true;
  }
  if (s.gbShots > 0 && s.gbSaw && s.target === 'P' && !s.seen && GB_ON(s)) { // you ducked out of sight: he keeps shooting at that spot (it can't hit you)
    s.crouch = true; faceTo(s, s.gbSaw.x, s.gbSaw.z); if ((s.fireT -= dt) <= 0) { s.fireT = rand(1.6, 2.8); s.gbShots--; soldierShot(s, { pos: s.gbSaw, alive: true }, false); } return true;
  }
  return false;
}
