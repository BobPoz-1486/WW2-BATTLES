/* =====================================================================
   PART 1: BLACK SAND, 19 February 1945. Ride in with your squad, climb the first bank of loose sand while the beach is
   quiet, then go from crater to crater when everything opens up, knock out the concrete gun post, and get off the beach.
   Stages: ride, quiet, storm, post, off, won. Settings: CONFIG.beach and CONFIG.sand.
   ===================================================================== */
const BE = CONFIG.beach, BM = BE.medals, SA = CONFIG.sand;
const beLevel = () => [BE.easy, BE.normal, BE.hard][DIFF.n] || BE.normal;
const soldiers = [], groundY = iwH, SG = { us: {}, de: {} }, shUp = V(0, 1, 0);
const mark = { on: false, p: V(), label: '' };   // the orange marker showing where to go
const impacts = [], incoming = [], timers = [], run = { deaths: 0 };
const war = { on: false, navalT: 1, farT: 0 };  // on = the defenders have opened fire
const world = new THREE.Group(); scene.add(world); // everything out of doors (hidden while you are in the tunnels)
let part = 1;                                    // which part you are playing (2 = iwo_caves.js)
let ambT = 1, saved = {}, jumped = true, ready = false;
const later = (t, fn) => timers.push({ t, fn });
const SQUAD = [['Sgt. Dolan', 0], ['Cpl. Reyes', 1], ['Pvt. Whitlock', 2]];
const GOAL = { x: -84, z: -160 };                // off the beach: the edge of the scorched ground across the neck

/* ---------- The guns of the defenders ---------- */
const POSTS = [0, 1].map(i => { const [x, z, a] = IW_BUNKERS[i], at = (u, w, y = 0) => V(x + u * Math.cos(a) + w * Math.sin(a), y, z - u * Math.sin(a) + w * Math.cos(a)); return { x, z, a, at, i, alive: true, smokeT: 0 }; }); // the concrete posts: the first is the one you must take
const NEST = { x: -64, z: -137, a: 0.55 };       // an open pit with a heavy machine gun, on the way off the beach
const LOGS = [[-44, -84.5, 0.2], [-24, -86, -0.2], [3, -68.8, 0], [-13, -68.6, 0.1], [22, -70.2, -0.1], [-52, -99, 0.3], [-61, -112, 0.4], [-47, -120, 0.5], [-73, -122, 0.6], [-74, -147, 0.5], [-90, -141, 0.6]]; // banks of sand and logs: low cover
const FOES = { // where the riflemen are: across, toward the sea. (A few are left out on Easy and Normal)
  storm: [[2, -70.8], [-14, -70.6], [21, -72.2]],
  post: [[-44, -86.4], [-24, -88], [-21, -72.4], [-47, -75], [-52, -92]],
  off: [[-41, -95], [-52, -101], [-61, -114], [-48, -122], [-73.5, -124], [-59, -139], [-75, -149], [-91, -143]],
};
function makeMG(pos, yaw, o = {}) {
  const flash = dot('#ffd9a0', 0.016, 0); flash.position.copy(pos); scene.add(flash);
  return { pos, flash, yaw, t: rand(0, 2), burst: 0, len: 1, fireT: 0, hush: 0, aim: V(), aimFrom: V(), aimTo: V(), kind: 'spot', victim: null, crew: null, post: null, ...o };
}
const mgs = [];
const mgLive = mg => mg.live ? mg.live() : part !== 1 ? false : mg.post ? mg.post.alive && war.on : !!(mg.crew && mg.crew.alive);
function startBurst(mg) {
  mg.len = mg.burst = rand(1.1, 2.2); mg.fireT = 0; mg.kind = 'spot'; mg.victim = null;
  const fx = Math.sin(mg.yaw), fz = Math.cos(mg.yaw), ahead = (x, z) => { const dx = x - mg.pos.x, dz = z - mg.pos.z, d = Math.hypot(dx, dz) || 1; return d < 120 && (dx * fx + dz * fz) / d > BE.mgSide; }; // how far the gun can turn
  const sees = phase === 'foot' && ahead(player.pos.x, player.pos.z) && los(mg.pos.x, mg.pos.z, player.pos.x, player.pos.z), mates = soldiers.filter(s => !s.de && s.alive && !s.on && ahead(s.pos.x, s.pos.z));
  if (sees && Math.random() < BE.mgAimChance) { mg.aimTo.copy(player.pos); mg.kind = 'player'; }
  else if (mates.length && Math.random() < 0.6) { mg.victim = pick(mates); mg.aimTo.copy(mg.victim.pos).add(T1.set(rand(-1.5, 1.5), 0, rand(-1.5, 1.5))); }
  else { const r = rand(18, 70), side = rand(-0.7, 0.7) * r; mg.aimTo.set(mg.pos.x + fx * r + fz * side, 0, mg.pos.z + fz * r - fx * side); }
  const back = rand(4, 10), side = rand(-3, 3); mg.aimFrom.copy(mg.aimTo).add(T2.set(-fx * back + fz * side, 0, -fz * back - fx * side)); // the strikes walk toward the target
}
function updateMGs(dt) {
  const firing = (phase === 'foot' || phase === 'footDead') && foot.stage !== 'won';
  for (const mg of mgs) {
    mg.hush -= dt; if (!firing || !mgLive(mg) || mg.hush > 0) { mg.flash.material.opacity = 0; mg.burst = 0; continue; }
    if (mg.burst > 0) {
      mg.burst -= dt; mg.fireT -= dt; const k = 1 - mg.burst / mg.len;
      while (mg.fireT <= 0) {
        mg.fireT += 1 / 7.5; // a slow, steady gun: the Marines called it the "woodpecker"
        mg.aim.lerpVectors(mg.aimFrom, mg.aimTo, clamp(k * 1.3 + rand(-0.05, 0.05), 0, 1)).add(T1.set(rand(-1, 1), 0, rand(-1, 1)).multiplyScalar(0.6)); mg.aim.y = groundY(mg.aim.x, mg.aim.z) + (mg.kind === 'player' ? 1.0 : 0);
        T2.subVectors(mg.aim, mg.pos); const d = T2.length(); T2.normalize();
        fireBullet(mg.pos, T2, 620, false); const b = bullets[bullets.length - 1]; if (b.mesh) b.mesh.scale.set(0.09, 4, 0.09); if (d > 3) b.life = Math.min(b.life, d / 620);
        impacts.push({ t: d / 620, pos: mg.aim.clone(), mg, kind: mg.kind, victim: mg.victim }); if (!recShot('type92', mg.pos)) noiseAt(0.06, 'bandpass', 800, 0.9, mg.pos);
      }
      mg.flash.material.opacity = Math.random() < 0.5 ? 1 : 0.2;
    } else { mg.flash.material.opacity = 0; if ((mg.t -= dt) <= 0) { mg.t = rand(0.6, 1.4) * BE.mgBurstEvery; startBurst(mg); } }
  }
}
// how far down in a hollow this spot is (a crater), whatever the slope round it
const deepAt = (x, z) => { let m = 0; for (const [a, b] of [[3.6, 0], [-3.6, 0], [0, 3.6], [0, -3.6]]) m += iwH(x + a, z + b); return m / 4 - iwH(x, z); };
const inCrater = () => deepAt(player.pos.x, player.pos.z) > BE.craterDeep;
function lowCoverNear(from) { const dx = from.x - player.pos.x, dz = from.z - player.pos.z, d = Math.hypot(dx, dz); for (let t = 0.5; t <= 2.5; t += 0.5) if (gridAt(player.pos.x + dx / d * t, player.pos.z + dz / d * t) === 3) return true; return false; }
function coverFactor(from) { // how open you are to a shooter at "from" (1 = wide open, 0 = safe)
  if (!los(from.x, from.z, player.pos.x, player.pos.z)) return 0;
  if (part > 1 && tankHides(from)) return 0.05; if (inCrater()) return foot.crouch ? 0.12 : 0.45; return foot.crouch && lowCoverNear(from) ? 0.2 : 1;
}
const sandKick = (p, n, up) => { for (let i = 0; i < n; i++) puff(smokePool, T1.set(p.x + rand(-1, 1) * up * 0.12, p.y + 0.2, p.z + rand(-1, 1) * up * 0.12), { life: rand(0.9, 1.8), s0: 0.12 * up, s1: 0.42 * up, color: i % 3 ? '#23211f' : '#4a4540', op: 0.9, vx: rand(-1, 1) * up * 0.35, vy: rand(0.6, 1.3) * up, vz: rand(-1, 1) * up * 0.35, grav: 9 }); };
function updateImpacts(dt) {
  for (let i = impacts.length - 1; i >= 0; i--) {
    const im = impacts[i]; if ((im.t -= dt) > 0) continue; impacts.splice(i, 1); const p = im.pos;
    if (phase === 'foot') { const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
      if (im.kind === 'player' && d < 1.6 && Math.random() < BE.mgHitChance * DIFF.hit * coverFactor(im.mg.pos)) { hitPlayerFoot(BE.mgDamage, im.mg.pos); continue; } if (d < 4 && Math.random() < 0.5) sndCrack(); }
    if (im.victim && im.victim.alive && !im.victim.name && !im.victim.lucky && deepAt(im.victim.pos.x, im.victim.pos.z) < 0.5 && Math.hypot(p.x - im.victim.pos.x, p.z - im.victim.pos.z) < 1 && Math.random() < 0.12) killSoldier(im.victim, false);
    if (camera.position.distanceTo(p) < 90) puff(smokePool, p, { life: 0.7, s0: 0.25, s1: 0.9, color: iwDepth(p.x, p.z) > 0.1 ? '#dfe6e6' : '#37332f', op: 0.85, vy: 1.8, grav: 3 });
  }
}

/* ---------- The concrete posts ---------- */
const slitOf = P => P.slit || (P.slit = P.at(0, 2.75, iwH0(P.x, P.z) + 1.1));
function postHit(p) { // your bullet struck here: into the slit? Then the gun falls silent for a moment
  if (part > 1) return cavesHit(p);
  for (const P of POSTS) if (P.alive && slitOf(P).distanceTo(p) < 1.7) { P.mg.hush = BE.mgHush; P.mg.t = 0.2; foot.hitMarker = 0.2; if (!foot.said.hush) { foot.said.hush = 1; callout("You hit the slit! They've ducked, go, go!", true, 'Cpl. Reyes'); } }
}
function postBlast(p, mine) { if (part > 1) return cavesBlast(p); for (const P of POSTS) if (P.alive && slitOf(P).distanceTo(p) < 2.7) postOut(P, mine); } // a grenade at the slit
function postOut(P, mine) { if (mine) slowMoment(1.6);
  P.alive = false; P.mg.flash.material.opacity = 0; const s = slitOf(P); explosion(T1.copy(s), 4); for (let k = 0; k < 7; k++) puff(smokePool, s, { life: rand(2, 4), s0: 0.6, s1: 3.4, color: '#1d1b1a', op: 0.85, vx: Math.sin(P.a) * rand(1, 4) + rand(-1, 1), vy: rand(0.5, 2), vz: Math.cos(P.a) * rand(1, 4) }); shake = Math.max(shake, 0.6);
  if (mine) { foot.kills += 2; foot.killMarker = 0.4; } if (P.i === 1 && mine) { foot.score += BE.scoring.extraPost; msg('The second gun post is out: bonus', 2); }
}
function updatePosts(dt) { for (const P of POSTS) if (!P.alive && camera.position.distanceTo(slitOf(P)) < 130 && (P.smokeT -= dt) <= 0) { P.smokeT = 0.22 / DETAIL; puff(smokePool, P.slit, { life: rand(3, 5), s0: 0.5, s1: 3.2, color: '#24211f', op: 0.55, vx: -0.9 + Math.sin(P.a) * 0.6, vy: rand(0.9, 1.7), vz: Math.cos(P.a) * 0.7 }); } }

/* ---------- Shells: salvos with a few seconds of quiet between them. A whistle warns you ---------- */
const barrage = { on: false, quietT: 0, salvoT: 0, left: 0, nextT: 0, thin: 1 };
const shellRun = V(), shellWas = V(); // which way you are running
function updateBarrage(dt) {
  shellRun.subVectors(player.pos, shellWas).multiplyScalar(1 / Math.max(dt, 0.001)); if (shellRun.lengthSq() > 60) shellRun.set(0, 0, 0); shellWas.copy(player.pos); if (!barrage.on || phase !== 'foot') return; const L = beLevel();
  if (barrage.salvoT > 0) { barrage.salvoT -= dt; barrage.nextT -= dt;
    if (barrage.left > 0 && barrage.nextT <= 0) { barrage.nextT = BE.salvoLength / barrage.n * rand(0.4, 1.4); fireShell(barrage.left === barrage.n); barrage.left--; }
    if (barrage.salvoT <= 0) barrage.quietT = rand(BE.lull[0], BE.lull[1]) * L.lull * barrage.thin;
  } else if ((barrage.quietT -= dt) <= 0) { barrage.salvoT = BE.salvoLength + BE.warning; barrage.n = barrage.left = Math.max(2, Math.round(BE.salvoShells * L.shells / barrage.thin)); barrage.nextT = 0; if (!inCrater()) msg('INCOMING! GET IN A CRATER!', 1.7); }
}
function fireShell(first) {
  const t = first ? BE.warning : rand(0.9, 1.3), lead = t * 0.7; // (they aim a little ahead of a running man)
  let x, z; if (Math.random() < BE.shellNear) { const a = rand(0, 6.28), r = rand(2, 9); x = player.pos.x + shellRun.x * lead + Math.cos(a) * r; z = player.pos.z + shellRun.z * lead + Math.sin(a) * r; } else { x = player.pos.x + rand(-38, 38); z = Math.min(12, player.pos.z + rand(-16, 30)); }
  incoming.push({ t, x, z }); whistle(t);
}
function updateShells(dt) { for (let i = incoming.length - 1; i >= 0; i--) { const s = incoming[i]; s.t -= dt; if (s.t < 0.7 && !s.told) { s.told = true; for (const m of soldiers) if (!m.de && m.alive && !m.on && Math.hypot(m.pos.x - s.x, m.pos.z - s.z) < 12) m.pinT = 1.3; } if (s.t <= 0) { incoming.splice(i, 1); shellHit(s.x, s.z); } } }
function shellHit(x, z) {
  const d = Math.hypot(x - player.pos.x, z - player.pos.z), sea = iwDepth(x, z) > 0.4, y = Math.max(0, iwH(x, z)), R = BE.blast;
  if (sea) { sndBoom(clamp(1 - d / 300, 0.05, 0.8), false); for (let i = 0; i < 10; i++) puff(smokePool, T1.set(x + rand(-1, 1), 0.3, z + rand(-1, 1)), { life: rand(1, 2.2), s0: 1, s1: 3.4, color: i % 3 ? '#e8eeee' : '#9fb0b4', op: 0.85, vx: rand(-1, 1), vy: rand(6, 15), vz: rand(-1, 1), grav: 10 }); }
  else { explosion(V(x, y + 0.5, z), 4.5); if (camera.position.distanceTo(T1.set(x, y, z)) < 150) { sandKick(T5.set(x, y, z), 12, 9); for (let i = 0; i < 3; i++) puff(smokePool, T1.set(x + rand(-1, 1), y + 0.8, z + rand(-1, 1)), { life: rand(3.5, 6), s0: 2, s1: 7, color: '#2b2826', op: 0.6, vx: -1.4, vy: rand(0.8, 2), vz: -0.7 }); } }
  if (d < 45) { shake = Math.max(shake, 1.2 - d / 40); if (d < 15) muffle(clamp(1 - d / 15, 0.2, 1)); } menShellNear(x, z, 22); if (sea) return;
  if (phase === 'foot' && d < R && !foot.seated) { let dmg = Math.pow(1 - d / R, 1.2) * BE.shellDamage; if (inCrater()) dmg *= d < 1.6 ? 0.6 : BE.craterProtect * (foot.crouch ? 0.5 : 1); if (dmg > 2) hitPlayerFoot(dmg, V(x, 0, z)); }
  for (const s of soldiers) if (s.alive && !s.name && !s.lucky && !s.on && deepAt(s.pos.x, s.pos.z) < 0.5 && Math.hypot(s.pos.x - x, s.pos.z - z) < 3.2) killSoldier(s, false);
}
function farShells(dt) { // the rest of the beach is being shelled too: these bursts are only for show, never near you
  if (!war.on || phase !== 'foot' || (war.farT -= dt) > 0) return; war.farT = rand(0.35, 1.3) * (foot.stage === 'storm' ? 1 : 2.2) / DETAIL;
  const a = foot.yaw + rand(-1.1, 1.1), r = rand(32, 95), x = player.pos.x - Math.sin(a) * r, z = Math.min(26, player.pos.z - Math.cos(a) * r); if (iwInland(x, z) > 70) return;
  if (iwDepth(x, z) > 0.4) return shellHit(x, z); const y = iwH(x, z); sndBoom(clamp(0.55 - r / 260, 0.08, 0.5), Math.random() < 0.3); puff(glowPool, T1.set(x, y + 1, z), { life: 0.22, s0: 7, s1: 3, color: '#ffc070' });
  for (let i = 0; i < 9; i++) puff(smokePool, T1.set(x + rand(-1, 1), y + 0.5, z + rand(-1, 1)), { life: rand(1.6, 3), s0: 1.3, s1: 4.6, color: i % 3 ? '#1f1d1c' : '#3b3733', op: 0.92, vx: rand(-3, 3), vy: rand(6, 17), vz: rand(-3, 3), grav: 10 });
  for (let i = 0; i < 2; i++) puff(smokePool, T1.set(x, y + 2, z), { life: rand(4, 7), s0: 3, s1: 11, color: '#2e2b29', op: 0.6, vx: -1.6, vy: rand(1, 2.2) });
}
function navalFire(dt) { // the battleships behind you, and their shells on the volcano
  if (foot.stage === 'won' || (war.navalT -= dt) > 0) return; war.navalT = foot.stage === 'quiet' ? rand(5, 9) : rand(1.6, 3.6);
  const [, sx, sz] = pick(IW_FLEET.slice(0, 6)); T1.set(sx + rand(-40, 40), 16, sz); puff(glowPool, T1, { life: 0.35, s0: 40, s1: 14, color: '#ffcf80' }); for (let i = 0; i < 3; i++) puff(smokePool, T1, { life: 5, s0: 14, s1: 46, color: '#8d8276', op: 0.7, vx: rand(-6, 6), vy: 3 }); noise(1.6, 'lowpass', 110, 0.35, 1.2);
  const a = rand(-1.3, 0.9), r = rand(70, 200), x = VOLC.x + Math.cos(a) * r, z = VOLC.z + Math.sin(a) * r, y = iwH0(x, z) + 3;
  later(rand(1.5, 2.4), () => { const p = V(x, y, z); puff(glowPool, p, { life: 0.5, s0: 18, s1: 8, color: '#ffb050' }); for (let i = 0; i < 5; i++) puff(smokePool, T1.copy(p).add(T2.set(rand(-6, 6), rand(0, 8), rand(-6, 6))), { life: rand(4, 8), s0: 9, s1: 30, color: i % 2 ? '#4b453f' : '#6e655b', op: 0.75, vy: rand(3, 9), vx: -2 }); noise(1.4, 'lowpass', 150, 0.16, 1); });
}

/* ---------- Loose sand ---------- */
const rise = (x, z, ux, uz) => (iwH(x + ux * 0.8, z + uz * 0.8) - iwH(x - ux * 0.3, z - uz * 0.3)) / 1.1; // how steeply the ground goes up this way
function sandPull(dx, dz) { // your share of full speed, walking this way
  const l = Math.hypot(dx, dz); if (l < 0.05 || foot.stage === 'cave') return 1; const { x, z } = player.pos, up = rise(x, z, dx / l, dz / l), firm = clamp((iwInland(x, z) - SA.firmFrom + 8) / 16, 0, 1), base = SA.slow + (1 - SA.slow) * firm, air = foot.lift > 0;
  if (up < -0.35) return base * SA.down; if (up < 0.25) return air ? Math.max(base, 0.95) : base;
  const k = clamp((up - 0.25) / 0.4, 0, 1), hole = deepAt(x, z) > 0.25, least = air ? SA.hop : Math.max(SA.bank, hole ? 0.55 : 0) + firm * 0.25; foot.onBank = !hole && firm < 0.5 && k > 0.5 ? mt : foot.onBank; return base * (1 + (Math.min(1, least) - 1) * k);
}
const sandHold = (x, z) => { const s = Math.hypot(iwH(x + 0.6, z) - iwH(x - 0.6, z), iwH(x, z + 0.6) - iwH(x, z - 0.6)) / 1.2; return s > 0.4 ? 0.62 : 0.9; }; // the same for the others
const sandStep = () => { noise(rand(0.09, 0.14), 'bandpass', rand(700, 1100), foot.crouch ? 0.025 : 0.05); noise(0.05, 'lowpass', 260, 0.04); };

/* ---------- The men ---------- */
const GUNS = {};
function gunsReady() { // every gun, turned round and set in a man's hands
  const e = GUNS.none = new THREE.BufferGeometry(), z = new THREE.BufferAttribute(new Float32Array(9), 3); for (const k of ['position', 'normal', 'color']) e.setAttribute(k, z);
  for (const k of ['garand', 'carbine', 'bar', 'thompson', 'rifle99', 'rifle99b', 'lmg99', 'rifle99b_m', 'lmg99_m']) GUNS[k] = iwForHands(IG[k]); GUNS.rifle99b_m = GUNS.rifle99b_m || GUNS.rifle99b;
}
function addSoldier(de, role, x, z, o = {}) {
  const side = de ? 'jp' : 'us', two = k => [IG[k], IG[k + '_m'] || IG[k]], b = o.b ?? Math.floor(rand(0, de ? 3 : 4)), k = o.gun || (de ? 'rifle99b' : 'garand');
  const S = { body: two((de ? 'jp' : 'marine') + b), arm: two(side + '_arm'), fore: two(side + '_fore'), thigh: two(side + '_thigh'), shin: two(side + '_shin'), gun: [GUNS[k], GUNS[k + '_m'] || null] }, g = new THREE.Group(); g.rotation.order = 'YXZ';
  const mesh = (geo, p) => { const m = new THREE.Mesh(geo, iwMats.soft); p.add(m); return m; }, holder = geo => { const h = new THREE.Group(); mesh(geo, h); g.add(h); }; mesh(S.body[0], g); holder(S.arm[0]); holder(S.arm[0]); holder(S.thigh[0]); holder(S.thigh[0]); mesh(S.gun[0], g); const shinL = new THREE.Group(); mesh(S.shin[0], shinL);
  SG[de ? 'de' : 'us'].fore = S.fore[0]; scene.add(g);
  const s = { g, de, role, shape: S, shinL, pos: V(x, 0, z), home: V(x, 0, z), yaw: o.yaw ?? rand(0, 6.28), homeYaw: o.yaw ?? 0, alive: true, deadT: 0, alerted: !de, crouch: !!o.crouch, fireT: rand(1.5, 3), thinkT: rand(0, 0.3), target: null, seen: false, lostT: 0, moving: 0, name: o.name || '', slot: o.slot || 0, stuckT: 0, found: true, on: null, at: null, pinT: 0, one: null };
  if (o.on) { s.on = o.on; s.at = o.at.slice(); s.yaw0 = o.yaw || 0; s.outAt = o.outAt || 0; s.then = o.then || null; }
  mnRig(s); for (const c of g.children.slice()) if (c !== s.mm.g) g.remove(c); soldiers.push(s); return s;
}
function clearSoldiers() { menClear(); for (const s of soldiers) scene.remove(s.g); soldiers.length = 0; for (const n of nades) scene.remove(n.mesh); nades.length = 0; }
const manY = (s, M) => s.out && s.out.M && s.out.w < 2.3 ? iwMix(s.out.M.y, iwH(s.pos.x, s.pos.z), iwStep(1.1, 2.3, s.out.w)) : s.on ? lvtSpot(s.on, s.at[0], s.at[1], lvW).y : Math.max(iwH(s.pos.x, s.pos.z), -0.9);

/* Men far off who stand still are melted into one simple shape, kept for everyone who looks the same */
const ONES = new Map(), onePose = new Float32Array(60);
function oneShape(s) {
  const M = s.mm, legs = s.crouch ? 'kneel' : 'idle', key = legs + M.g.children.map(m => m.geometry.uuid).join(); if (ONES.has(key)) return ONES.get(key);
  mnAt(legs, 0, false, onePose); if (s.gripAt) { /* (his arms are on the gun: close enough) */ } mnAt(s.crouch ? 'aim' : 'idle', s.crouch ? 1 : 0, false, mnB); for (const i of MN_UP) onePose[i] = mnB[i]; const back = M.back; M.back = 0; mnBody(M, onePose, 1, false); M.back = back;
  const Q = 0.045, snap = v => Math.round(v / Q), seen = new Set(), P = [], N = [], C = [], n3 = new THREE.Matrix3();
  for (const m of M.g.children) { m.updateMatrix(); n3.getNormalMatrix(m.matrix); const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, num = g.index ? g.index.count : p.count;
    for (let j = 0; j < num; j += 3) { const v = [0, 1, 2].map(k => { const i = g.index ? g.index.getX(j + k) : j + k; mA.fromBufferAttribute(p, i).applyMatrix4(m.matrix); return [i, snap(mA.x), snap(mA.y), snap(mA.z)]; }), k = v.map(q => q.slice(1).join());
      if (k[0] === k[1] || k[1] === k[2] || k[0] === k[2]) continue; const id = k.slice().sort().join('|'); if (seen.has(id)) continue; seen.add(id);
      for (const [i, x, y, z] of v) { P.push(x * Q, y * Q, z * Q); mA.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); N.push(mA.x, mA.y, mA.z); C.push(c.getX(i), c.getY(i), c.getZ(i)); } } }
  const G = new THREE.BufferGeometry(); for (const [k, a] of [['position', P], ['normal', N], ['color', C]]) G.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); G.userData.shared = true; ONES.set(key, G); return G;
}
let onesLeft = 0; // (at most one new melted shape per frame)
function showSoldier(s, dt) { // how he is drawn, by how far away he is
  const M = s.mm, d = Math.hypot(s.pos.x - camera.position.x, s.pos.z - camera.position.z), show = d < (s.on ? 120 : 230); s.g.visible = show; if (!show) { if (s.alive) return; }
  if (!M.still) iwDetail(s, d < CONFIG.men.near);
  const one = s.alive && !s.on && !s.moving && d > CONFIG.men.one && s.pinT <= 0;
  if (one) { const pose = s.crouch ? 1 : 2; if (s.onePose !== pose && onesLeft > 0) { onesLeft--; const G = oneShape(s); if (!s.one) { s.one = new THREE.Mesh(G, iwMats.soft); s.g.add(s.one); } s.one.geometry = G; s.onePose = pose; } if (s.onePose === pose) { s.one.visible = true; M.g.visible = false; s.g.position.set(s.pos.x, manY(s), s.pos.z); s.g.rotation.set(0, s.yaw, 0); M.x = s.pos.x; M.z = s.pos.z; return; } }
  if (s.one) s.one.visible = false; M.g.visible = d > 0.6 || s.on; // (a mate who brushes past you must not fill the picture)
 
  s.skip = (s.skip || 0) + dt; if (d > 55 && s.skip < 0.07) return; menAnimate(s, s.skip); s.skip = 0; if (s.gripAt && s.alive) gripGun(s);
}
function gripGun(s) { // both hands on the handles of the heavy machine gun
  const M = s.mm, A = 0.3, B = 0.27; s.g.updateMatrixWorld(true);
  for (let i = 0; i < 2; i++) { const a = M.arm[i], f = M.fore[i]; mD.set(i ? 0.13 : -0.13, 0.55, -0.42); s.gripAt.localToWorld(mD); s.g.worldToLocal(mD); mD.sub(a.position); const D = Math.min(mD.length(), A + B - 0.004); mD.normalize(); mE.set(i ? 0.7 : -0.7, -1, -0.3); mE.addScaledVector(mD, -mE.dot(mD)).normalize();
    const ca = clamp((A * A + D * D - B * B) / (2 * A * D), -1, 1); mB.copy(mD).multiplyScalar(A * ca).addScaledVector(mE, A * Math.sqrt(1 - ca * ca)); a.quaternion.setFromUnitVectors(mDown, mC.copy(mB).normalize()); f.quaternion.setFromUnitVectors(mDown, mC.copy(mD).multiplyScalar(D).sub(mB).normalize()); f.position.copy(a.position).add(mB); }
}

/* ---------- The landing vehicles ---------- */
const BOATS = [ // yours first: across, where it stops, how far behind yours it starts, then where its three men go (a crater each)
  { x: 40, z: -5, d: 0, men: [[33, -14, 0], [46, -13, 0], [36, -17, 1]] }, { x: 20, z: -4, d: 9, men: [[17, -14, 2], [23, -15, 1], [20, -19, 2]] }, { x: 61, z: -5, d: 22, men: [[57, -13, 0], [64, -15, 0], [60, -19, 0]] }, { x: -19, z: -4, d: -12, men: [[-22, -12, 5], [-15, -14, 5], [-18, -19, 6]] },
];
const HOLES = [[31, -29], [21, -25], [17.5, -37.3], [9, -28], [3.2, -38.4], [-6, -26], [-17, -34], [-18.4, -46.6], [27, -50]]; // craters the others run for
const EARLY = [[30, -16, 1], [12, -15, 3], [9, -18, 3], [2, -13, 4], [-4, -17, 5], [27, -20, 2], [51, -17, 0]]; // men already on the beach
const boats = [], lvW = V(), lvQ1 = V();
function lvtSpot(L, x, z, out) { // a place on the deck, on the ramp, or on the sand behind it
  if (z >= -3.6) return iwOnLvt(L, x, LV.deck, z, out); const y0 = iwOnLvt(L, x, LV.deck, -3.6, lvQ1).y; iwOnLvt(L, x, 0.3, z, out); out.y = y0 + (Math.max(iwH(out.x, out.z), -0.4) - y0) * clamp((-3.6 - z) / 2.6, 0, 1); return out;
}
function rideSoldier(s, dt) {
  const L = s.on, go = L.outT > s.outAt; s.moving = 0;
  if (go) { s.at[1] -= 2.5 * dt; s.at[0] += (clamp(s.at[0], -0.35, 0.35) - s.at[0]) * Math.min(1, dt * 3); s.moving = 2.5; s.yaw = L.yaw + Math.PI; } else s.yaw = L.yaw + s.yaw0;
  lvtSpot(L, s.at[0], s.at[1], lvW); s.pos.set(lvW.x, 0, lvW.z); if (!go) { s.mm.x = s.pos.x; s.mm.z = s.pos.z; }
  if (s.at[1] < -6.3) { s.on = null; if (s.then) { s.role = 'hold'; s.home.set(s.then[0], 0, s.then[1]); s.hole = s.then[2]; s.speed = rand(1.7, 2.3); } else s.role = 'follow'; }
}
function boatsReady() { for (const B of BOATS) { const L = iwLvt(world); L.b = B; boats.push(L); } }
function boatsAt(landed) { // put them all out at sea, or up on the sand with their ramps down
  boats.forEach((L, i) => { const z = landed ? L.b.z : L.b.z + BE.rideFrom + L.b.d; L.landed = landed; L.gone = 0; L.outT = landed ? 99 : -1; L.rampGo = L.rampAt = landed ? 1 : 0; for (let k = 0; k < 2; k++) iwLvtMove(L, L.b.x, z, Math.PI, 0); if (landed) boatBlocks(L); });
}
function boatBlocks(L) { const { x, z } = L.b; gridRect(x, z, 1.45, 3.4, 1); }
function updateBoats(dt) {
  for (const L of boats) {
    if (!L.landed) { const left = L.z - L.b.z, v = BE.rideSpeed * clamp(0.35 + left / 26, 0.35, 1) * (iwH(L.x, L.z) > -0.5 ? 0.75 : 1), z = Math.max(L.b.z, L.z - v * dt); iwLvtMove(L, L.b.x + Math.sin(z / 24 + L.b.x) * Math.min(2.4, left * 0.05), z, Math.PI, dt); if (z <= L.b.z) { L.landed = true; L.rampGo = 1; boatBlocks(L); if (L === boats[0]) noise(0.8, 'lowpass', 160, 0.5); } }
    else { if (L.rampAt < 1 || L.v) iwLvtMove(L, L.x, L.z, Math.PI, dt); if (L.rampAt > 0.85) L.outT = Math.max(0, L.outT) + dt; }
  }
}

/* ---------- You, in the landing vehicle and down its ramp ---------- */
const WAY = [[0.05, 0.86], [0.05, -3.6], [0.1, -6.4], [3.6, -6.2], [4.6, -2.4]]; // (places in the vehicle: across, toward its nose)
function seatCamera(dt) {
  const L = boats[0]; let i = Math.min(WAY.length - 2, Math.floor(foot.way)), k = foot.way - i, [ax, az] = WAY[i], [bx, bz] = WAY[i + 1], x = ax + (bx - ax) * k, z = az + (bz - az) * k;
  if (L.outT > 3.3 && !foot.free) { // your turn: down the ramp and round the side
    foot.way += 2.7 * dt / Math.hypot(bx - ax, bz - az); const want = i < 2 ? Math.PI : i === 2 ? -Math.PI / 2 - Math.PI : -Math.PI * 2, go = want - foot.yaw; if (foot.turnT === undefined) foot.turnT = 0; foot.yaw += clamp(go, -2.6 * dt, 2.6 * dt); foot.pitch *= Math.exp(-dt * 1.5); foot.bobPh += dt * 6;
    if (foot.way >= WAY.length - 1) foot.free = true;
  }
  lvtSpot(L, x, z, lvW); const step = clamp(1 - foot.way * 5, 0, 1); player.pos.set(lvW.x, 0, lvW.z); // (at first you stand on the step behind the front plate)
  camera.position.set(lvW.x, lvW.y + step * (LV.step - LV.deck) + 1.62 + Math.abs(Math.sin(foot.bobPh)) * 0.03, lvW.z); if (i === 0 && foot.way < 0.01) iwOnLvt(L, 0.05, LV.step + 1.62, 0.86, camera.position);
}

/* ---------- Building the map ---------- */
let GRID0 = null, hmg = null;
function buildMap() {
  for (let j = 0; j < GRID.nz; j++) for (let i = 0; i < GRID.nx; i++) { const x = GRID.x0 + i + 0.5, z = GRID.z0 + j + 0.5; GRID.a[j * GRID.nx + i] = x < -104 || x > 76 || z < -192 ? 1 : iwH(x, z) < -1.1 ? 2 : 0; }
  for (const [x, z, s, stump] of iwSolids) if (x > GRID.x0 && x < GRID.x0 + GRID.nx && z > GRID.z0) gridRect(x, z, stump ? 0.1 : s * 0.55, stump ? 0.1 : s * 0.55, stump ? 2 : s > 1.25 ? 1 : 3);
  for (const P of POSTS) for (let u = -3; u <= 3; u += 0.4) for (let w = -2.4; w <= 2.4; w += 0.4) { const p = P.at(u, w); gridRect(p.x, p.z, 0.05, 0.05, 1); }
  for (const P of POSTS) for (let k = 0; k < 40; k++) { const t = Math.PI + k / 39 * Math.PI, p = P.at(Math.cos(t) * 4.1, Math.sin(t) * 3.1 + 0.4); gridRect(p.x, p.z, 0.4, 0.4, 1); } // the rocks heaped round it
  // bump: heaped sand
  const L = [], S = [], bump = (x, z, r, h) => { const g = new THREE.SphereGeometry(1, 12, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.16 * (iwNoise(x + p.getX(i) * 1.7 + p.getY(i), z + p.getZ(i) * 1.7) - 0.5); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); S.push([tf(g, x, iwH0(x, z) - 0.15, z, 0, rand(0, 6), 0, r * 1.12, h, r * 1.12), pick(z < -80 ? ['#4a443c', '#524b41', '#453f38'] : ['#383431', '#403b37', '#34302e'])]); }, wood = (len, x, y, z, a) => L.push([tf(new THREE.CylinderGeometry(0.13, 0.15, len, 6).rotateZ(Math.PI / 2), x, y, z, 0, a, rand(-0.04, 0.04)), pick(['#4b3d2e', '#3d3226'])]);
  for (const [x, z, a] of LOGS) { const at = u => [x + u * Math.cos(a), z - u * Math.sin(a)]; for (let u = -2; u <= 2; u += 0.8) { const [px, pz] = at(u); bump(px, pz, rand(0.75, 1), rand(0.5, 0.72)); gridRect(px, pz, 0.3, 0.3, 3); } wood(3.8, x, iwH0(x, z) + 0.55, z, a); wood(3.2, x + 0.1, iwH0(x, z) + 0.75, z - 0.1, a); }
  { const { x, z, a } = NEST; for (let k = 0; k < 9; k++) { const t = a - 1.7 + k * 0.425, px = x + Math.sin(t) * 1.9, pz = z + Math.cos(t) * 1.9; bump(px, pz, 0.8, Math.abs(k - 4) < 1.5 ? 0.42 : 0.72); gridRect(px, pz, 0.3, 0.3, 3); } }
  // stores the first men left on the sand
  const crate = (x, z, s, a) => { const y = iwH0(x, z); L.push([tf(new THREE.BoxGeometry(0.9, 0.5, 0.55), x, y + 0.2 + s * 0.5, z, 0.05, a, 0.03), pick(['#6a6148', '#5a5540', '#75694c'])], [tf(new THREE.BoxGeometry(0.92, 0.06, 0.1), x, y + 0.33 + s * 0.5, z, 0.05, a, 0.03), '#39352a']); };
  for (const [x, z] of [[26, -9], [27, -9.4], [48, -8.5], [10, -8], [11, -8.6], [-9, -10], [-3, -21], [24, -23]]) { crate(x, z, 0, rand(0, 3)); if (Math.random() < 0.5) crate(x + 0.1, z, 1, rand(0, 3)); gridRect(x, z, 0.3, 0.3, 3); }
  for (const [list, mat] of [[L, iwMats.lit], [S, iwMats.soft]]) { const m = new THREE.Mesh(mergeColored(list), mat); m.userData.painted = true; world.add(m); } GRID0 = GRID.a.slice();
  for (const P of POSTS) { P.mg = makeMG(slitOf(P).clone(), P.a, { post: P }); mgs.push(P.mg); }
  hmg = new THREE.Mesh(IG.hmg92, iwMats.soft); hmg.position.set(NEST.x, iwH(NEST.x, NEST.z), NEST.z); hmg.rotation.y = NEST.a; world.add(hmg); mgs.push(makeMG(V(NEST.x + Math.sin(NEST.a) * 0.95, hmg.position.y + 0.65, NEST.z + Math.cos(NEST.a) * 0.95), NEST.a));
}
function spawnFoes(kind) { const L = FOES[kind], n = Math.max(2, Math.round(L.length * beLevel().enemies)); L.slice(0, n).forEach(([x, z], i) => addSoldier(true, 'defend', x, z, { yaw: rand(0, 0.8), crouch: true, gun: kind !== 'storm' && i === 1 ? 'lmg99' : 'rifle99b' })); }
function spawnNest() {
  const x = NEST.x - Math.sin(NEST.a) * 0.68, z = NEST.z - Math.cos(NEST.a) * 0.68, g = addSoldier(true, 'crew', x, z, { yaw: NEST.a, crouch: true, gun: 'none' }); hmg.updateMatrixWorld(true); g.gripAt = hmg; g.homeYaw = NEST.a; mgs[2].crew = g; mgs[2].t = 1;
  addSoldier(true, 'crew', NEST.x + Math.cos(NEST.a) * 0.95 - 0.5, NEST.z - Math.sin(NEST.a) * 0.95 - 0.5, { yaw: NEST.a - 0.4, crouch: true }).homeYaw = NEST.a - 0.4;
}
function spawnSquad(x, z) { for (const [name, slot] of SQUAD) addSoldier(false, 'follow', x + (slot - 1) * 1.8, z + 2.4 + slot * 0.6, { name, slot, b: slot, yaw: Math.PI, gun: ['thompson', 'bar', 'garand'][slot] }); }
const holeSpot = hole => { const h = HOLES[hole], a = holeN++ * 2.4; return [h[0] + Math.cos(a) * 1.5, h[1] + Math.sin(a) * 1.5]; }; let holeN = 0; // (each man his own place round the crater)
function marine(x, z, hole, there) { const h = holeSpot(hole), s = addSoldier(false, 'hold', there ? h[0] : x, there ? h[1] : z, { yaw: Math.PI + rand(-0.4, 0.4) }); s.hole = hole; s.speed = 4; if (there) { s.crouch = true; s.stay = true; } return s; }
function crowd(there) { // the others on the beach. there = already down in the craters
  for (const [x, z, h] of EARLY) marine(x, z, h, there); if (there) for (const B of BOATS) for (const [x, z, h] of B.men.slice(0, 1)) marine(x, z, h, true);
}
function boatsLoad() { // your squad and three more with you, three men in each of the others
  const L = boats[0], at = [[-0.62, -0.2], [0.6, -0.1], [-0.55, -1.0], [0.62, -1.05], [-0.6, -1.95], [0.55, -2.0]]; SQUAD.forEach(([name, slot], i) => addSoldier(false, 'follow', 0, 0, { name, slot, b: slot, gun: ['thompson', 'bar', 'garand'][slot], on: L, at: at[i], yaw: [0.35, -0.3, 0.1][i], outAt: 1.5 + i * 0.55 }));
  L.b.men.forEach((m, i) => addSoldier(false, 'hold', 0, 0, { on: L, at: at[3 + i], yaw: rand(-0.3, 0.3), outAt: 0.8 - i * 0.4 + 0.1, then: m }));
  for (const L2 of boats.slice(1)) L2.b.men.forEach((m, i) => addSoldier(false, 'hold', 0, 0, { on: L2, at: [i % 2 ? 0.55 : -0.55, -0.5 - i * 0.9], yaw: rand(-0.3, 0.3), outAt: 1 - i * 0.45, then: m }));
}

/* ---------- Starting, or starting again from a checkpoint ---------- */
function snapshot() { return { score: foot.score, kills: foot.kills, shots: foot.shots, hits: foot.hits, taken: player.hits, runT: foot.runT, nades: foot.nades, mags: JSON.parse(JSON.stringify(foot.mags)) }; }
const START = { ride: [40, -5, 0], quiet: [35.4, -7.4, 0], storm: [33, -27, 0.4], post: [-9, -56, 0.6], off: [-40.5, -80, 0.5] };
function startPart(cp = 'ride', keepMouse) {
  if (!ready) return; endStay = false; initAudio(); if (!keepMouse && document.pointerLockElement) document.exitPointerLock();
  clearSoldiers(); hideFootUI(); for (const b of bullets) if (b.mesh) { b.mesh.visible = false; tracerPool.push(b.mesh); } bullets.length = 0;
  clearPools(); impacts.length = incoming.length = timers.length = groundFires.length = 0; part = CAVE_START[cp] ? 2 : FLAG_START[cp] ? 3 : 1; cavesReset(cp); flagReset(cp); mt = shake = hurt = screenFlash = flashScore = 0; enemyLineT = 0; jumped = true;
  Object.assign(barrage, { on: false, quietT: 0, salvoT: 0, left: 0, n: 1, thin: 1 }); war.on = false; war.navalT = 1; for (const P of POSTS) P.alive = true; for (const mg of mgs) { mg.crew = null; mg.burst = 0; mg.hush = 0; }
  const first = cp === PARTS[part].first; if (first) run.deaths = 0; const s0 = first ? null : saved[cp], CW = CONFIG.weapons;
  Object.assign(foot, { score: s0 ? s0.score : 0, kills: s0 ? s0.kills : 0, shots: s0 ? s0.shots : 0, hits: s0 ? s0.hits : 0, runT: s0 ? s0.runT : 0, mags: s0 ? JSON.parse(JSON.stringify(s0.mags)) : { garand: { ammo: CW.garand.clip, spare: CW.garand.spare }, tommy: { ammo: CW.tommy.clip, spare: CW.tommy.spare } }, weapon: 'garand', trigger: false, swapT: 0, burst: 0, lastShot2: 0 });
  ({ ammo: foot.ammo, spare: foot.spare } = foot.mags.garand); if (foot.ammo + foot.spare < 24) foot.spare += 24; // a few clips borrowed from the man next to you
  Object.assign(player, { hp: GC.health, dead: false, hits: s0 ? s0.taken : 0, invuln: 0 });
  Object.assign(foot, { stage: cp, stageT: 0, checkpoint: cp, crouch: false, aim: 0, nades: s0 ? Math.max(3, s0.nades) : 4, reloadT: 0, fireCool: 0, kick: 0, nadeCool: 0, throwT: 0, hitDirs: [], deadT: 0, lastHit: -99, lastShot: -99, aimTouch: false, step: 0, yaw: (START[cp] || CAVE_START[cp] || FLAG_START[cp])[2], pitch: 0, eye: 1.65, said: {}, onBank: -99, seated: cp === 'ride', way: 0, free: false, turnT: undefined, ...jumpFresh() });
  saved[cp] = snapshot(); calloutT = 0; $('callout').style.opacity = 0; phase = 'foot'; show(null); $('hud').classList.remove('hide'); $('fade').style.transition = 'opacity 1.2s'; $('fade').style.opacity = 1; setTimeout(() => { $('fade').style.opacity = 0; }, 250);
  document.body.classList.add('foot'); objective.style.display = 'block'; gunUp(!foot.seated); setPrompt(null); setUse(null); camera.fov = 70; camera.updateProjectionMatrix();
  if (part === 3) return flagStart(cp); if (part === 2) return cavesStart(cp); const [x, z] = START[cp]; player.pos.set(x, 0, z); clockAdd = { ride: 0, quiet: 4, storm: 6, post: 26, off: 48 }[cp];
  if (cp === 'ride') { boatsAt(false); boatsLoad(); crowd(false); camera.position.set(40, 2.4, BE.rideFrom - 5); msg('Iwo Jima · 19 February 1945', 3.5); setHint(usingMouse ? 'Click to grab the mouse, then look around' : 'Drag on the right side to look around', 8); if (campGet('ww2-iwo-rode')) setUse('skip'); }
  else { boatsAt(true); spawnSquad(x, z); crowd(cp !== 'quiet'); camera.position.set(x, iwH(x, z) + 1.65, z); }
  if (cp === 'storm') openFire(true); if (cp === 'post' || cp === 'off') { war.on = true; barrage.on = true; barrage.quietT = 5; burnBoat(); }
  if (cp === 'post') { barrage.thin = 1.7; spawnFoes('post'); msg('The gun post', 2.5); } if (cp === 'off') { barrage.thin = 2.4; POSTS[0].alive = false; POSTS[1].alive = false; spawnFoes('off'); spawnNest(); msg('Off the beach', 2.5); }
  if (cp === 'quiet') msg('The beach', 2);
}
function gunUp(on) { rifleView.visible = on && foot.weapon === 'garand'; tommyView.visible = on && foot.weapon === 'tommy'; $('ammo').style.display = on ? 'block' : 'none'; $('fbSwap').classList.toggle('show', on); $('footBtns').style.visibility = on ? '' : 'hidden'; if (!on) { $('fbUse').style.visibility = 'visible'; } }
function hideFootUI() {
  document.body.classList.remove('foot'); $('obj').style.display = 'none'; $('ammo').style.display = 'none'; rifleView.visible = false; tommyView.visible = false; $('fbSwap').classList.remove('show'); foot.aimTouch = false; foot.crouch = false; foot.trigger = false; $('fbAim').classList.remove('on'); $('fbCrouch').classList.remove('on'); setUse(null); mark.on = false; $('hint').textContent = '';
}
function setHint(text, secs) { $('hint').textContent = text; foot.hintT = secs; }
function say(key, t, text, who = 'Sgt. Dolan') { key = foot.stage + ':' + key; if (!foot.said[key] && foot.stageT >= t) { foot.said[key] = 1; callout(text, true, who); calloutT = 3.4; } } // (each stage has its own lines)
function checkpoint(cp, text) {
  foot.stage = cp; foot.stageT = 0; foot.checkpoint = cp; const R = BE.resupply; foot.mags[foot.weapon] = { ammo: foot.ammo, spare: foot.spare }; foot.mags.garand.spare += R.garand; foot.mags.tommy.spare += R.tommy; foot.spare = foot.mags[foot.weapon].spare; foot.nades = Math.min(6, foot.nades + R.nades);
  saved[cp] = snapshot(); if (text) msg(text, 2.5); later(2.8, () => msg('Whitlock tosses you some clips and a grenade', 1.8));
}
function burnBoat() { const L = boats[1]; addGroundFire(-46, iwH(-46, -88) + 0.2, -88, 1.2); addGroundFire(12, iwH(12, -47) + 0.1, -47, 1); addGroundFire(L.x, iwH(L.x, L.z) + 1.7, L.z, 1.7); }
function openFire(quick) { // every gun and mortar on the island at once
  const go = () => {
    war.on = true; barrage.on = true; barrage.quietT = 5.5; POSTS.forEach((P, i) => { P.mg.t = i * 0.4; }); burnBoat(); if (!quick) { slowMoment(); explosion(V(boats[1].x, iwH(boats[1].x, boats[1].z) + 1.5, boats[1].z), 9); shake = 1; }
    for (const s of soldiers) if (!s.de && !s.name && s.alive && !s.on) { const h = holeSpot(s.hole ?? 0); s.home.set(h[0], 0, h[1]); s.speed = rand(3.6, 4.6); s.stay = true; s.lucky = true; }
    const open = soldiers.filter(s => s.lucky && s.pos.distanceTo(s.home) > 3); for (let k = 0; k < Math.min(4, open.length - 4); k++) { const s = open[k * 2] || open[k]; later(rand(0.3, 3.2), () => { if (s.alive) killSoldier(s, false); }); } later(6, () => { for (const s of soldiers) s.lucky = false; });
    spawnFoes('storm');
  };
  if (quick) { go(); barrage.quietT = 4; return; }
  for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 13 + k * 3.2, x = player.pos.x + Math.cos(a) * r, z = player.pos.z + Math.sin(a) * r * 0.8; incoming.push({ t: 1.2 + k * 0.33, x, z }); } whistle(1.3); later(1.2, go); later(2.4, () => { callout('They were waiting for us! Get in a hole! GET IN A HOLE!', true, 'Sgt. Dolan'); calloutT = 3.5; });
}

/* ---------- The stages ---------- */
const USE_LABEL = { slit: 'PUSH A GRENADE THROUGH THE SLIT', skip: 'SKIP THE RIDE' };
function updateStage(dt) {
  foot.stageT += dt; const st = foot.stage, { x, z } = player.pos, S = BE.scoring; if (st !== 'won' && st !== 'ride' && !foot.still) foot.runT += dt;
  $('phaseName').textContent = ['', 'Black Sand · ', 'The Caves · ', 'The Flag · '][part] + fmtTime(foot.runT + run.deaths * PARTS[part].medals.deathPenalty); if (foot.hintT > 0 && (foot.hintT -= dt) <= 0) $('hint').textContent = '';
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); }
  if (part === 3) return flagStage(dt); if (part === 2) return cavesStage(dt);
  if (mt - foot.onBank < 0.4 && foot.speedNow > 0.2) { foot.bankT = (foot.bankT || 0) + dt; if (foot.bankT > 1.1 && !foot.said.bank) { foot.said.bank = 1; setHint(document.body.classList.contains('touch') ? 'The sand slides away under you: JUMP your way up' : 'The sand slides away under you: hold W and press Space again and again', 8); } }
  if ((x < -99 || x > 71) && !(foot.farT > mt)) { foot.farT = mt + 6; msg('Stay with your squad', 1.6); }
  if (st === 'ride') {
    setObjective('Ride in to the beach'); mark.on = false; const left = boats[0].z - boats[0].b.z;
    say('a', 2.5, "That's Suribachi, on the left. We land right at the foot of it."); say('b', 9, 'Three days the Navy has been hitting it. Nothing could live through that.', 'Pvt. Whitlock'); say('c', 14.5, "That's what they said last time.", 'Cpl. Reyes');
    if (left < 34) say('d', 0, "Out the back and up the sand! Don't bunch up. Keep moving!"); if (left < 24 && foot.useKind === 'skip') setUse(null);
    if (foot.free) { campSet('ww2-iwo-rode', '1'); foot.seated = false; foot.yaw = 0; foot.stage = foot.checkpoint = 'quiet'; foot.stageT = 0; gunUp(true); $('fbUse').style.visibility = ''; saved.quiet = snapshot(); setHint(usingMouse ? 'WASD move · Space jump · C crouch · Q switches Garand / Thompson · G grenade' : 'Left side: move · right side: look · JUMP helps you up the sand · SWAP switches guns', 10); }
  } else if (st === 'quiet') {
    setObjective('Climb the first bank of black sand'); mark.on = true; mark.p.set(33, iwH(33, -25) + 1.5, -25); mark.label = 'Top of the bank';
    say('a', 1.5, 'Up the bank! It gives way under you, so jump!'); say('b', 9, "Where is everybody? Nobody's shooting.", 'Pvt. Whitlock'); say('c', 17, "I don't like it. It's too quiet.", 'Cpl. Reyes');
    if (z < -23.2 || foot.stageT > BE.quiet) { if (z < -23.2) foot.score += S.bank; foot.stage = 'storm'; foot.stageT = 0; foot.checkpoint = 'storm'; saved.storm = snapshot(); openFire(false); setHint('When you hear shells whistling in, get down in a crater and crouch. Run to the next one in the quiet.', 13); }
  } else if (st === 'storm') {
    const P = POSTS[0], d = Math.hypot(x - P.x, z - P.z); setObjective(`Crater to crater, to the gun post on the left: ${Math.round(d)} m`); mark.on = war.on; mark.p.copy(slitOf(P)); mark.p.y += 1.6; mark.label = 'Gun post';
    if (war.on) { say('b', 9, "That concrete post on the left is chewing us up. We've got to get to it. Crater to crater!"); say('c', 24, 'Stay left, away from the other gun!', 'Cpl. Reyes'); }
    if (war.on && z < -50 && d < 38) { checkpoint('post', 'Below the gun post'); spawnFoes('post'); barrage.thin = 1.7; }
  } else if (st === 'post') {
    const P = POSTS[0], s = slitOf(P), d = Math.hypot(x - s.x, z - s.z); setObjective('Knock out the gun post: get beside the slit, or throw a grenade at it'); mark.on = true; mark.p.copy(s); mark.p.y += 1.6; mark.label = 'Gun post';
    say('a', 1, "One more bank! Shoot at the slit and they'll duck. Then come at it from the side, that gun can't turn far."); say('b', 22, 'Get a grenade in there!', 'Pvt. Whitlock');
    setUse(P.alive && d < BE.slitRange ? 'slit' : null);
    if (!P.alive) { foot.score += S.post; setUse(null); checkpoint('off', 'Gun post knocked out'); spawnFoes('off'); spawnNest(); barrage.thin = 2.4; callout("That's it! The whole beach is moving! Come on, get off this sand!", true, 'Sgt. Dolan'); calloutT = 3.5; if (POSTS[1].alive) later(5, () => { if (POSTS[1].alive) { postOut(POSTS[1], false); callout('Third Platoon got the other one!', true, 'Cpl. Reyes'); } }); }
  } else if (st === 'off') {
    const gun = mgLive(mgs[2]), d = Math.hypot(x - GOAL.x, z - GOAL.z); setObjective(gun ? 'Get off the beach: a machine gun covers the way' : `Get off the beach: ${Math.max(0, Math.round(d - 9))} m`); mark.on = true;
    if (gun) { mark.p.set(NEST.x, hmg.position.y + 1.6, NEST.z); mark.label = 'Machine gun'; } else { mark.p.set(GOAL.x, iwH(GOAL.x, GOAL.z) + 1.6, GOAL.z); mark.label = 'Off the beach'; }
    say('a', 8, 'Machine gun ahead, in the pit! Go round it!', 'Cpl. Reyes'); if (!gun && !foot.said.nest) { foot.said.nest = 1; foot.score += S.nest; msg('Machine gun silenced', 2); }
    if (d < 9) { foot.stage = 'won'; foot.stageT = 0; foot.score += S.off; mark.on = false; barrage.on = false; msg('Off the beach', 3); callout("We made it across. Look at that thing. Tomorrow we start on the mountain.", true, 'Sgt. Dolan'); calloutT = 5; }
  } else if (st === 'won') { setObjective('Off the beach'); if (foot.stageT > 6.5) winPart(); }
}
function setUse(kind) { // show or hide the "press E" prompt
  if (kind === foot.useKind) return; foot.useKind = kind; if (kind) setPrompt(kind === 'skip' ? '' : USE_LABEL[kind] || CAVE_USE[kind] || FLAG_USE[kind], usingMouse ? 'Press E' : 'Tap USE'); else setPrompt(null);
  if (kind === 'skip') { setPrompt(' ', usingMouse ? 'E: skip the ride' : 'USE: skip the ride'); } $('fbUse').classList.toggle('show', !!kind);
}
function useAction() {
  if (phase !== 'foot' || !foot.useKind) return; const kind = foot.useKind; setUse(null);
  if (part === 3) flagUse(kind); else if (part === 2) cavesUse(kind); else if (kind === 'skip') startPart2Beach(); else if (kind === 'slit') { const P = POSTS[0]; foot.throwT = 0.7; noise(0.05, 'highpass', 3000, 0.25); callout('Fire in the hole!', true, 'You'); later(1.1, () => { if (P.alive) postOut(P, true); }); }
}
const startPart2Beach = () => { saved.quiet = saved.ride; startPart('quiet'); };

/* ---------- Medals, and the end of the part ---------- */
const fmtTime = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, MEDALS = ['', 'Bronze', 'Silver', 'Gold'];
const loadBest = key => { try { return { medal: 0, time: 0, score: 0, ...JSON.parse(localStorage.getItem(pk(key)) || '{}') }; } catch (e) { return { medal: 0, time: 0, score: 0 }; } };
function showBest() { $('bestLine').innerHTML = [1, 2, 3].map(n => { const P = PARTS[n], b = P.best = loadBest(P.key), M = P.medals; return `<b>Part ${n}</b>: ` + (b.medal ? `best ${MEDALS[b.medal]} · ${fmtTime(b.time)} · ${(+b.score || 0).toLocaleString()} pts` : `Gold under ${fmtTime(M.gold)} with no deaths · Silver under ${fmtTime(M.silver)}`); }).join('<br>'); }
const HISTORY = 'On the morning of 19 February 1945, after three days of naval shelling, thousands of US Marines landed on the black volcanic sand of Iwo Jima. The sand lay in steep banks and was so loose that men sank in it and vehicles stuck. For a short while there was little firing. General Tadamichi Kuribayashi had ordered his men to wait in their bunkers and tunnels until the beach was crowded; then guns, mortars and machine guns opened up together. About 30,000 Marines were ashore by nightfall, and about 2,400 had been killed or wounded that day. The Marines who landed nearest Mount Suribachi fought their way right across the narrow neck of the island and cut the volcano off. You, your squad and this gun post are made up; the beach, the wait and the crossing are true.';
const PARTS = {
  1: { key: 'ww2-iwo-p1', id: 'iwo-1', first: 'ride', medals: BM, history: HISTORY, won: 'The gun post is silent, the Marines are off the beach, and the volcano is cut off.', next: 'Part 2: The Caves' },
  2: { key: 'ww2-iwo-p2', id: 'iwo-2', first: 'ash', medals: CONFIG.caves.medals, history: CAVE_HISTORY, won: 'The caves at the foot of the volcano are sealed, and the path to the top lies open.', next: 'Part 3: The Flag' },
  3: { key: 'ww2-iwo-p3', id: 'iwo-3', first: 'climb', medals: CONFIG.flag.medals, history: FLAG_HISTORY, won: 'The flag is flying over Mount Suribachi, and the summit is held.' },
};
showBest(); document.querySelectorAll('[data-diff]').forEach(b => b.addEventListener('click', showBest));
const RETRY = { ...CAVE_RETRY, ...FLAG_RETRY, ride: 'Try again', quiet: 'Try again on the beach', storm: 'Try again: crater to crater', post: 'Try again at the gun post', off: 'Try again: off the beach' };
function endPart(success) {
  phase = 'end'; document.exitPointerLock?.(); hideFootUI(); camera.fov = 70; camera.updateProjectionMatrix(); if (!success) run.deaths++; const P = PARTS[part], M = P.medals; let best = P.best; if (part === 2) cavesDaylight();
  const time = foot.runT + run.deaths * M.deathPenalty, score = foot.score + (success ? Math.round(player.hp * GC.scoring.healthBonus) : 0), medal = !success ? 0 : time <= M.gold && run.deaths === 0 ? 3 : time <= M.silver ? 2 : 1; let newBest = false;
  if (medal && (medal > best.medal || (medal === best.medal && time < best.time))) { best = P.best = { medal, time: Math.floor(time), score }; newBest = true; try { localStorage.setItem(pk(P.key), JSON.stringify(best)); } catch (e) {} }
  const st = foot.stage; $('endTitle').textContent = success ? `${MEDALS[medal]} medal` : 'Killed in action'; $('endTitle').style.color = ['', '#d9a066', '#d8dde3', '#f0c850'][medal] || '';
  $('endText').textContent = success ? P.won + (newBest ? ' A new best!' : '') : part > 1 ? (CAVE_DEAD[foot.checkpoint] || FLAG_DEAD[foot.checkpoint]) : st === 'storm' ? 'You were caught in the open on the black sand.' : st === 'post' ? 'You were killed below the gun post.' : 'You were killed on the way off the beach.';
  const his = best.medal ? MEDALS[best.medal] + ' · ' + fmtTime(best.time) : '—', rows = success ? [[fmtTime(time), 'Time'], [run.deaths, 'Deaths (+' + M.deathPenalty + ' s each)'], [score.toLocaleString(), 'Score'], [foot.kills, 'Enemies hit'], [foot.shots ? Math.round(foot.hits / foot.shots * 100) + '%' : '—', 'Shots on target'], [his, 'Your best']] : [[fmtTime(time), 'Time so far'], [run.deaths, 'Deaths'], [foot.kills, 'Enemies hit'], [his, 'Your best']];
  $('endStats').innerHTML = rows.map(([b, t]) => `<div><b>${b}</b><span>${t}</span></div>`).join(''); $('endHistory').textContent = success ? P.history : ''; $('endHistory').classList.toggle('hide', !success);
  $('endNext').textContent = success ? `Gold: under ${fmtTime(M.gold)} with no deaths · Silver: under ${fmtTime(M.silver)}.` : 'Retrying keeps your time so far, plus ' + M.deathPenalty + ' seconds.';
  $('retryBtn').classList.toggle('hide', success); $('nextBtn').classList.toggle('hide', !success || !P.next); $('nextBtn').textContent = P.next || ''; $('retryBtn').textContent = RETRY[foot.checkpoint] || 'Try again'; $('hud').classList.add('hide'); setSound(0, 0); $('fade').style.transition = 'opacity 1.2s'; $('fade').style.opacity = 0.4;
  campRecord(P.id, success, score, medal); show('end'); showBest();
}

/* ---------- Pause, restart, menu ---------- */
let pausedAt = 0;
function pauseGame() { prevPhase = phase; phase = 'paused'; pausedAt = performance.now(); show('pause'); setSound(0, 0); foot.trigger = false; if (document.pointerLockElement) document.exitPointerLock(); }
function resumeGame() { phase = prevPhase; show(null); }
function toMenu() { endStay = false; camera.fov = 70; camera.updateProjectionMatrix(); if (document.pointerLockElement) document.exitPointerLock(); clearSoldiers(); hideFootUI(); timers.length = groundFires.length = 0; barrage.on = war.on = false; phase = 'menu'; mt = 0; part = 1; cavesReset(''); flagReset(''); jumped = true; foot.stage = ''; foot.seated = false; boatsAt(true); $('hud').classList.add('hide'); setSound(0, 0); $('fade').style.opacity = 0; show('menu'); }
$('startBtn').onclick = () => { startWithFilm('ride'); }; $('part2Btn').onclick = () => { startWithFilm('ash'); }; $('part3Btn').onclick = () => { startWithFilm('climb'); }; $('nextBtn').onclick = () => { startWithFilm(PARTS[part + 1].first); }; $('againBtn').onclick = () => { startWithFilm(PARTS[part].first); };
$('restartBtn').onclick = () => { show(null); if (foot.checkpoint !== PARTS[part].first) run.deaths++; startPart(foot.checkpoint); };
$('retryBtn').onclick = () => startPart(foot.checkpoint); $('resumeBtn').onclick = resumeGame; $('menuBtn').onclick = $('endMenuBtn').onclick = toMenu; $('pauseBtn').onclick = () => { if (isPlaying()) pauseGame(); };
const quality = CozyKit.autoQuality({ renderer, saveAs: 'ww2-iwo-quality', onChange() { setTimeout(showQuality); } }), QUALITY_NAMES = { auto: 'Auto', high: 'High', medium: 'Medium', low: 'Low' };
function showQuality() { const t = 'Picture: ' + QUALITY_NAMES[quality.picked] + (quality.picked === 'auto' ? ' (' + quality.level + ')' : ''); $('qualityBtn').textContent = t; $('qualityBtn2').textContent = t; }
function nextQuality() { const order = ['auto', 'high', 'medium', 'low']; quality.pick(order[(order.indexOf(quality.picked) + 1) % 4]); showQuality(); }
$('qualityBtn').onclick = nextQuality; $('qualityBtn2').onclick = nextQuality; showQuality();
function updateMenuView(dt) { // behind the menu: the beach and the volcano from just off shore
  mt += dt; const t = mt * 0.05; camera.position.set(70 + Math.sin(t) * 14, 7 + Math.sin(t * 1.7), 46); camera.lookAt(-150, 34, -90); updatePool(smokePool, dt); updatePool(glowPool, dt); for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); } if (phase === 'menu') navalFire(dt);
}

/* ---------- Every frame ---------- */
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop); if (!ready) return; const real = Math.min(0.05, (now - last) / 1000); last = now; const opening = updateFilm(real), dt = filmTime(real); updateWar(real); updateSurf(); pathBudget = COZY.pathsPerFrame; onesLeft = 1;
  if (opening) { /* the opening shots: the part hasn't started yet */ }
  else if (film.mode === 'outro') { film.mt = mt; film.clock = dt; filmGame.live(dt); updateOutro(real); }
  else if (phase === 'end' && endStay) { film.mt = mt; film.clock = dt; filmGame.live(dt); }
  else if (phase === 'menu' || phase === 'end') updateMenuView(dt);
  else if (phase !== 'paused') {
    if (nextPlace) { const cp = nextPlace; nextPlace = ''; if (phase === 'foot') { checkpoint(cp, ''); startPart(cp, true); } }
    mt += dt; player.invuln -= dt; shake = Math.max(0, shake - dt * 2); flashScore *= Math.exp(-dt * 8); if (phase === 'foot') quality.update(dt);
    updateBoats(dt); if (phase === 'foot') { updateFoot(dt); if (phase === 'foot') { updateSoldiers(dt); updateNades(dt); } } else if (phase === 'footDead') { updateFootDead(dt); updateSoldiers(dt); }
    updateMGs(dt); updateImpacts(dt); updateBarrage(dt); updateShells(dt); updatePosts(dt); if (phase === 'foot' && foot.stage !== 'cave' && part < 3) navalFire(dt); farShells(dt); if (part > 1) cavesUpdate(dt); if (part === 3) flagUpdate(dt); updateBullets(dt); updateFires(dt); updatePool(smokePool, dt); updatePool(glowPool, dt);
    if (war.on && (ambT -= dt) <= 0) { ambT = rand(0.8, 2.5); sndBoom(rand(0.03, 0.1), Math.random() < 0.3); } updateHUD(dt); // the battle beyond
  }
  iwUpdate(phase === 'paused' ? 0 : dt, jumped); jumped = false;
  if (iwShade.m && !iwU.caveOn.value) { for (const s of soldiers) if (!s.on && s.g.visible) iwShadeAdd(s.pos.x, s.pos.z, s.crouch ? 0.9 : 0.75, s.crouch ? 1.5 : 2.3); for (const L of LV.list) if (!L.afloat) iwShadeAdd(L.x, L.z, 5.2, 9.4, L.yaw, 0); if (tank.on) iwShadeAdd(tank.x, tank.z, 4.9, 8.4, tank.yaw, 0); iwShadeDone(); }
  camera.updateMatrixWorld(); renderer.render(scene, camera); drawOverlay();
}
setTimeout(() => {
  try { iwBuild(world); } catch (e) { $('startBtn').textContent = 'Something went wrong'; console.error(e); return; }
  iwLoadShapes(['iwojima.glb', 'ww2weapons.glb', 'iwotank.glb']).then(() => {
    iwMats.soft = iwSoftMat(); iwShadeBuild(world, 70); gunsReady(); hands = { L: IG.hand_l, R: IG.hand_r }; inHands(rifleView, rifleFlash, IG.garand, [0, -0.1, -0.3], [0, -0.125, 0.1]); inHands(tommyView, tommyFlash, IG.thompson, [0, -0.07, -0.25], [0, -0.115, 0.06]);
    buildMap(); boatsReady(); cavesBuild(); flagBuild(); setGrid('beach'); boatsAt(true); ready = true; last = performance.now(); $('startBtn').disabled = false; $('startBtn').textContent = 'Part 1: Black Sand'; $('part2Btn').disabled = $('part3Btn').disabled = false;
  }).catch(e => { $('startBtn').textContent = 'Could not load'; $('modelLine').textContent = 'The soldiers could not be loaded: ' + e.message + '. Reload the page to try again.'; $('modelLine').classList.remove('hide'); console.error(e); });
}, 60);
requestAnimationFrame(loop);
let hands = null; const handGuns = []; // your own gun and hands
function inHands(view, flash, gun, L, R) {
  for (const [g, p] of [[gun, null], [hands.L, L], [hands.R, R]]) { const m = new THREE.Mesh(g, iwMats.soft); m.userData.painted = true; m.frustumCulled = false; if (p) m.position.set(...p); view.add(m); }
  gun.computeBoundingBox(); flash.position.set(0, -0.03, gun.boundingBox.min.z - 0.07);
}
