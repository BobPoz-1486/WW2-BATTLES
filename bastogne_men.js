/* ---------- Only in Bastogne: foxholes, taking cover from shells, and kneeling men far away drawn as one piece ---------- */
const brInHole = s => !s.de && s.elev < 0;
const brRises = (s, M) => brInHole(s) && s.role === 'hold' && s.target && s.seen && (M.shot < 0.6 || s.fireT < 0.75); // up over the edge to fire, then down again
const brHides = s => s.diveT > 0 || (brInHole(s) && barrage.on && barrage.salvoT > 0);                                // head down while the shells land
function brElev(s, M, dt) { M.el += ((s.elev || 0) - M.el) * Math.min(1, dt * 9); return groundY(s.pos.x, s.pos.z) + M.el; } // he climbs in and out instead of jumping there
function brDive(s, dt) { // a shell is coming down near one of your squad out in the open: he drops where he is until it has burst (looks only, they can't be killed)
  if (!MN.on || !MN.duck || s.de || s.role !== 'follow') return false; s.diveT = Math.max(0, (s.diveT || 0) - dt);
  for (const q of incoming) if (q.kind !== 'far' && q.t < 0.8 && Math.hypot(q.x - s.pos.x, q.z - s.pos.z) < 13) s.diveT = Math.max(s.diveT, q.t + 0.6);
  return s.diveT > 0;
}
const brKneels = new Map(), brPose = new Float32Array(60);
function brFarKneel(s) { // melt a kneeling, aiming man into one simple shape, kept for every man who looks the same
  const M = s.mm, key = M.g.children.map(m => m.geometry.uuid).join(); if (brKneels.has(key)) return brKneels.get(key);
  mnAt('kneel', 0, false, brPose); mnAt('aim', 1, false, mnB); for (const i of MN_UP) brPose[i] = mnB[i]; const back = M.back; M.back = 0; mnBody(M, brPose, 1, false); M.back = back;
  const Q = 0.05, snap = v => Math.round(v / Q), seen = new Set(), P = [], N = [], C = [], n3 = new THREE.Matrix3();
  for (const m of M.g.children) { m.updateMatrix(); n3.getNormalMatrix(m.matrix); const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, num = g.index ? g.index.count : p.count;
    for (let j = 0; j < num; j += 3) { const v = [0, 1, 2].map(k => { const i = g.index ? g.index.getX(j + k) : j + k; mA.fromBufferAttribute(p, i).applyMatrix4(m.matrix); return [i, snap(mA.x), snap(mA.y), snap(mA.z)]; }), k = v.map(q => q.slice(1).join()); // corners closer than 5 cm become one
      if (k[0] === k[1] || k[1] === k[2] || k[0] === k[2]) continue; const id = k.slice().sort().join('|'); if (seen.has(id)) continue; seen.add(id);
      for (const [i, x, y, z] of v) { P.push(x * Q, y * Q, z * Q); mA.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); N.push(mA.x, mA.y, mA.z); C.push(c.getX(i), c.getY(i), c.getZ(i)); } } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.userData.shared = true; brKneels.set(key, G); return G;
}
function brFarShape(s) { if (s.far && s.mm && s.farMesh) { s.farStand = s.farStand || s.farMesh.geometry; s.farMesh.geometry = s.crouch || s.role === 'ride' ? brFarKneel(s) : s.farStand; } }

/* ---------- Germans crossing open snow: bullets close by send them sideways into a dip or behind a tree (never sooner toward you, so the attack isn't faster) ---------- */
const GB_RUSH = s => GB.on && s.de && s.alive && s.role === 'advance';
function brDodge(L) {
  let moving = soldiers.filter(s => GB_RUSH(s) && s.brGo > mt).length;
  for (const s of soldiers) {
    if (!GB_RUSH(s)) continue; s.heat = Math.max(0, (s.heat || 0) - 0.12); if (s.waitT <= 0 || s.heat < L.nerve || moving >= L.movers || mt < (s.gbNext || 0)) continue; s.gbNext = mt + L.rest * rand(0.8, 1.4); s.heat = 0;
    const px = player.pos.x - s.pos.x, pz = player.pos.z - s.pos.z, d = Math.hypot(px, pz) || 1; if (d < 14) continue; let best = null, bs = 1e9;
    for (let k = 0; k < 12; k++) {
      const side = rand(4, 10) * (k % 2 ? 1 : -1), on = rand(-4, 1), x = s.pos.x - pz / d * side + px / d * on, z = s.pos.z + px / d * side + pz / d * on, run = Math.hypot(x - s.pos.x, z - s.pos.z); if (blocked(x, z)) continue;
      let clear = true; for (let t = 0.5; t < run; t += 0.5) if (blocked(s.pos.x + (x - s.pos.x) * t / run, s.pos.z + (z - s.pos.z) * t / run)) { clear = false; break; } if (!clear) continue;
      const v = run * 0.4 + (los(x, z, player.pos.x, player.pos.z) ? 0 : -8) + (soldiers.some(o => o !== s && o.de && o.alive && Math.hypot(o.pos.x - x, o.pos.z - z) < 3) ? 8 : 0) + rand(0, 3); if (v < bs) { bs = v; best = V(x, 0, z); }
    }
    if (best) { s.wps.splice(s.wi, 0, best); s.waitT = 0; s.stuckT = 0; s.brGo = mt + 2.5; moving++; }
  }
}
