/* ---------- Only in Stalingrad: men on upper floors, in the boats, and with their hands up ---------- */
const stRoom = (x, z) => mapMode === 'house' ? (inHouse(x, z) ? 1 : 0) : mapMode === 'push' ? (z < CELLAR_Z ? 2 : z < -177 ? 1 : 0) : (z < -262 ? 1 : 0); // street, building or basement: a German never moves from one to another (the game counts them room by room)
const stHides = s => s.diveT > 0;                                                                                      // head down while a shell lands
function stElev(s, M, dt, gone) { const to = s.elev || 0; M.el = gone > 1 || !dt ? to : M.el + (to - M.el) * Math.min(1, dt * 9); return groundY(s.pos.x, s.pos.z) + M.el; } // (moved to another floor with you: he is simply there)
const ST_BENCH = [1.0, 1.0, 1.5, 1.5, 1.6]; // from where a man counts as being to the bench he sits on (metres)
function stBoatMan(s, dt) { // on a bench in the boat, hunched up with his rifle between his knees, rocking with the boat
  const M = s.mm, b = s.boat, n = Math.max(0, SEATS.findIndex(q => q[0] === s.seat.x && q[1] === s.seat.z)), k = n + Math.round(Math.abs(b.x)); M.t += dt; M.duck += dt;
  if (!M.boat) { Object.assign(M, { boat: true, look: 0, lookT: rand(0, 3), lookTo: 0, nerve: rand(0, 1) }); }
  mnAt('idle', 0, true, mnA); rdSeat(mnA, M, k); mnTip(mnA, 0.12 + 0.2 * M.nerve + 0.04 * Math.sin(M.t * 1.3 + k), MN_CHEST); rdTurn(mnA, MQ.rifle, -1.2 - 0.15 * M.nerve, 0, (n % 2 ? -1 : 1) * 0.06);
  M.now.set(mnA); M.k = 1; M.key = M.want = 'boat'; M.legs = M.up = 'idle'; M.kneel = true; M.x = s.pos.x; M.z = s.pos.z; M.v = 0; M.el = 0; M.back = 0;
  rdLook(mnA, rdGlance(M, dt, 0.8)); if (M.duck > 0 && M.duck < 1.2) { const w = Math.sin(Math.min(1, M.duck / 0.18) * 1.571) * (1 - clamp((M.duck - 0.55) / 0.65, 0, 1)); mnTip(mnA, 0.55 * w, MN_CHEST); mnTip(mnA, 0.3 * w, MN_HEAD); mnTip(mnA, 0.25 * w, MN_GUN); }
  mnBody(M, mnA, 1, false); mA.set(s.seat.x, 0.05, s.seat.z + ST_BENCH[n]).applyQuaternion(b.mesh.quaternion); s.g.position.copy(b.mesh.position).add(mA); s.g.quaternion.setFromAxisAngle(shUp, Math.PI).premultiply(b.mesh.quaternion);
}
function stUnarm(s, M) { // he has thrown his rifle away
  if (M.unarmed) return; M.unarmed = true; M.g.remove(M.rifle); M.drop = { done: true };
  if (s.flag) { M.fore[1].add(s.flag); s.flag.scale.setScalar(0.8); s.flag.position.set(0, -0.2, 0.02); s.flag.rotation.set(0.1, 0, Math.PI); } // (the white flag stands up out of his fist)
}
function stHands(s, M, o) { // hands up, tired and shaking; the commander keeps his arms at his sides
  stUnarm(s, M); const f = M.t, br = Math.sin(f * 1.5) * 0.02;
  if (s.general) { for (const i of [0, 1]) { const q = i ? 1 : -1; rdTurn(o, MQ['arm' + i], 0.06 + br, 0, q * 0.1); rdTurn(o, MQ['fore' + i], -0.14 + br, 0, q * 0.02); } rdTurn(o, MQ.head, 0.12 + br, Math.sin(f * 0.4) * 0.15); return; }
  const tired = 0.12 * Math.sin(f * 0.6), shake1 = 0.02 * Math.sin(f * 17);
  for (const i of [0, 1]) { const q = i ? 1 : -1, up = s.flag && i ? -0.45 : 0; rdTurn(o, MQ['arm' + i], -2.15 + up + tired * (i ? 1 : 0.6) + shake1, 0, q * 0.5); rdTurn(o, MQ['fore' + i], -2.95 + tired * 0.5 + shake1, 0, q * (s.flag && i ? 0.05 : -0.08)); }
  mnTip(o, 0.14, MN_HEAD);
}

