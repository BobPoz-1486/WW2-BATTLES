/* ---------- Only in Carentan: fixed bayonets, the charge, and men who rise from behind the hedge bank to fire ---------- */
const mnBlades = new Map();
function mnBlade(geo) { // the same rifle with a bayonet on the end (short guns get none)
  if (mnBlades.has(geo)) return mnBlades.get(geo); if (!geo.boundingBox) geo.computeBoundingBox(); const B = geo.boundingBox, len = B.max.z - B.min.z; let out = geo;
  if (len > 1 && len < 1.17) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position; let y = 0, x = 0, n = 0; for (let i = 0; i < p.count; i++) if (p.getZ(i) > B.max.z - 0.03) { y += p.getY(i); x += p.getX(i); n++; }
    out = new THREE.BufferGeometry(); const pos = [...p.array], nor = [...g.attributes.normal.array], col = [...g.attributes.color.array];
    for (const [w, h, l, dz, dy, c] of [[0.012, 0.026, 0.27, 0.13, -0.022, 0.62], [0.03, 0.05, 0.05, -0.03, -0.018, 0.2]]) { const b = new THREE.BoxGeometry(w, h, l).toNonIndexed().translate(x / n, y / n + dy, B.max.z + dz); pos.push(...b.attributes.position.array); nor.push(...b.attributes.normal.array); for (let i = 0; i < 36; i++) col.push(c, c, c); }
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); out.userData.shared = true;
  }
  mnBlades.set(geo, out); mnBlades.set(out, out); return out;
}
const mnEu = new THREE.Euler();
function mnSet(o, i, x, y, z) { mq2.setFromEuler(mnEu.set(x, y, z, 'YXZ')); o[i] = mq2.x; o[i + 1] = mq2.y; o[i + 2] = mq2.z; o[i + 3] = mq2.w; }
function mnCharge(o, M) { // running with the rifle low at the hip and the blade out in front; a thrust drives it forward (the left hand finds the gun by itself)
  const k = M.stab < 0.5 ? Math.sin(Math.min(1, M.stab / 0.16) * 1.571) * (1 - clamp((M.stab - 0.2) / 0.3, 0, 1)) : 0, sway = 0.05 * Math.sin(M.ph * 12.57);
  mnSet(o, MQ.arm0, 0.3 - 1.25 * k + sway, 0, -0.16); mnSet(o, MQ.fore0, -1.3 - 0.15 * k + sway, 0.12, 0); mnSet(o, MQ.arm1, -0.7, 0, 0.1); mnSet(o, MQ.fore1, -1.3, -0.4, 0); mnSet(o, MQ.rifle, -0.12 + 0.1 * k + sway * 0.6, 0.16, 0); if (k > 0) mnTip(o, 0.22 * k, MN_CHEST);
}
function menStab(s) { if (s.mm) s.mm.stab = 0; }
const mnBold = s => !s.de && mapMode === 'causeway' && foot.stage === 'charge';
const mnRises = (s, M) => mapMode === 'gulch' && !s.de && s.role === 'hold' && s.target && s.seen && (M.shot < 0.6 || s.fireT < 0.75); // up over the bank to fire, then down again

/* ---------- The attack on the hedgerow (Part 3): men in the open field who are being hit at don't just lie there ---------- */
const GB_RUSH = s => GB.on && mapMode === 'gulch' && s.de && s.alive && s.role === 'advance';
function gbRush(L) {
  let moving = soldiers.filter(s => GB_RUSH(s) && s.waitT <= 0).length;
  for (const s of soldiers) {
    if (!GB_RUSH(s)) continue; s.heat = Math.max(0, (s.heat || 0) - 0.12); if (s.waitT <= 0 || moving >= L.movers + 2 || mt < (s.gbNext || 0) || s.pos.z < -130) continue;
    const last = s.wi >= s.wps.length, hot = s.heat >= L.nerve; if (!hot && !(last && Math.random() < L.flank)) continue; s.gbNext = mt + L.rest * rand(0.8, 1.4); s.heat = 0;
    if (!last) { s.waitT = 0; moving++; continue; }                                                     // off to his next spot sooner than planned
    let best = null, bs = 1e9;                                                                          // or sideways to a better one
    for (let k = 0; k < 14; k++) {
      const x = clamp(s.pos.x + rand(-GB.runs, GB.runs), -55, 58), z = clamp(s.pos.z + rand(-10, 8), -62, -24), run = Math.hypot(x - s.pos.x, z - s.pos.z); if (run < 5 || blocked(x, z)) continue;
      let clear = true; for (let t = 1; t < run; t += 0.5) if (gridAt(s.pos.x + (x - s.pos.x) * t / run, s.pos.z + (z - s.pos.z) * t / run)) { clear = false; break; } if (!clear) continue;
      const d = Math.hypot(player.pos.x - x, player.pos.z - z), low = gridAt(x + (player.pos.x - x) / d * 1.6, z + (player.pos.z - z) / d * 1.6) ? -12 : 0, crowd = soldiers.some(o => o !== s && o.de && o.alive && Math.hypot(o.pos.x - x, o.pos.z - z) < 4) ? 8 : 0, v = run * 0.3 + low + crowd + rand(0, 3); if (v < bs) { bs = v; best = { x, z }; }
    }
    if (best) { s.wps.push(best); s.waitT = 0; s.stuckT = 0; moving++; }
  }
}
