/* =====================================================================
   PART 2: THE DIVE, 4 June 1942, 10:22 to 10:28 in the morning.
   Stages: line (over the fleet, shells bursting) -> dive (down on the Kaga) -> fall (the bomb falls; you look back with Walt's eyes)
           -> out (low and fast between the ships, a Zero behind you) -> seen (three carriers burning) -> won
   Settings: CONFIG.strike
   ===================================================================== */
const SK = CONFIG.strike, sk = { ship: null, lead: [], leadT: 0, told: {}, gunT: 0, hitT: 0, wallT: 0, walls: [], zero: null, zT: 0, zn: 0, zs: '', side: 1, low: 0, exit: V() }, kA = V(), kB = V(), kC = V();
function diveBuild() { sk.lead = [0, 1].map(() => { const g = planeBuild(false); g.visible = false; scene.add(g); return { g, on: false, p: V(), v: V(), t: 0 }; }); sk.zero = zeroMake(V(0, -500, 0), 9); fleet.zeros.length = 0; sk.zero.g.visible = false; sk.ship = fleet.foe[1]; }
function diveHide() { for (const L of sk.lead) { L.on = false; L.g.visible = false; } if (sk.zero) sk.zero.g.visible = false; document.body.classList.remove('bombing'); sk.walls.length = 0; lastHide(); }
PARTS[2] = {
  name: 'The Dive', key: 'ww2-midway-p2', id: 'midway-2', first: 'line', settings: SK, dive: true, hour: () => ({ line: '10:22 AM', dive: '10:22 AM', fall: '10:23 AM', out: '10:24 AM', seen: '10:28 AM' }[G.stage]),
  won: 'The Kaga is burning, and you got out alive.',
  lost: { line: 'Fly over the carrier with the yellow marker, then press DIVE.', dive: 'Keep the yellow ring on the carrier. Drop when it turns green, at about 2,500 feet.', fall: 'Keep the yellow ring on the carrier. Drop when it turns green, at about 2,500 feet.', out: 'Stay close to the waves, and bank away the moment Walt shouts.' },
  history: 'This is close to what happened. At about 10:22 the dive bombers from USS Enterprise came down on the Kaga and the Akagi, while bombers from USS Yorktown hit the Soryu. In about six minutes all three were burning, and none of them could be saved. There were hardly any Zeros up high to stop them, because the torpedo bombers had drawn them down to the sea, at a terrible price. It was terrible on the ships too: about 800 men died on the Kaga alone. Many of the Enterprise\'s dive bombers never got home, and a lot of those simply ran out of fuel.',
  place(cp) {
    sr.chutes.forEach(c => { c.visible = false; }); sr.first.visible = sr.lone.g.visible = false; diveHide(); sk.ship = fleet.foe[1]; G.mist = undefined; G.mistUp = false; Object.assign(sk, { told: {}, leadT: 0, zn: 0, zs: '', zT: 7, wallT: 2, low: 0, gunT: 0, hitT: 2 }); mdTime('morning'); fleetShow('foe', 0, 0); for (const m of fly.mates) m.visible = true; const K = sk.ship; go.target = K; fly.aimY = K.y; Object.assign(flock, { mode: 'mine', k: 1, out: 1, speed: 85 });
    if (cp === 'line') { flyPlace(K.pos.x + 120, SK.height, K.pos.z + 5000, 0, 88); fly.fuel = 0.2; document.body.classList.add('bombing'); goal('Fly over the carrier', K.pos); talk('Skipper', 'There they are. We take the big one on the left. Follow me down.', 4); Object.assign(flock, { mode: 'lead', k: 0, head: 0, speed: 91 }); flock.lead.set(fly.p.x + 70, SK.height + 34, fly.p.z - 330); later(1.3, () => glance(K.pos, 3.8, 4.5)); }
    if (cp === 'out') { flyPlace(K.pos.x + 60, 70, K.pos.z - 700, 0, 125); fly.bomb = false; fly.fuel = 0.18; flock.mode = 'off'; for (const z of [-60, 5, 60]) K.fires.push(V(rand(-6, 6), K.y + 1, z)); outStart(); }
  },
  update(dt) {
    const K = sk.ship, s = G.stage; leadUpdate(dt); if (s === 'line' || s === 'dive') downUpdate(dt); if (s === 'fall') { gunsUpdate(dt, 0.5); } if (s === 'out') outUpdate(dt); if (s === 'seen' && G.stageT > 1) flakUpdate(dt * 0.2);
    if (s !== 'line' && s !== 'seen' && !K.fires.length) K.turn += LV(SK.shipTurn) * dt;
  },
  dropped() { stage('fall'); G.safe = true; goal(''); msg('Bomb away!', 1.6); document.body.classList.remove('bombing'); const K = sk.ship; fly.pull = false; later(0.7, () => talk('Walt', 'Pull up! Pull up!', 2)); later(1.3, () => { fly.pull = true; }); G.fell = false; later(3.7, () => { G.still = true; lookBack(K.pos, 7); }); },
  landed(miss, ship) { hitTold(miss, ship, SK, 48, () => { checkpoint('out'); outStart(); }); },
};
function hitTold(miss, ship, S, z3, next) { // the bomb is down: what Walt sees and says. z3 = where on the deck the last bomb falls
    const K = sk.ship, p = kA.copy(K.pos); if (G.fell) return; G.fell = true; const near = !ship && miss <= LV(S.closeEnough); if (ship && !ship.cv) ship = null; if (!ship && !near) { back.t = Math.min(back.t || 0, 2.6) || 0; talk('Walt', miss < 90 ? `Missed her by ${Math.max(10, Math.round(miss * 3.28 / 10) * 10)} feet!` : 'Nowhere near her, sir.', 3); later(2.4, () => fail('You missed')); return; }
    const T = ship || K, z = ship && T.fires.length ? T.fires[0].z : 0; G.score += S.scoring.hit + (ship ? Math.round(S.scoring.middle * clamp(1 - Math.abs(z) / 100, 0, 1)) : 0); if (near) { shipLocal(T, kB.set(T.pos.x, 0, T.pos.z), kC); shipBombed(T, p.setY(T.y)); }
    slowMoment(); msg(near ? 'Close enough! She\'s on fire!' : `Direct hit on the ${T.name}!`, 3); talk('Walt', 'You got her! Right on the deck! Look at that!', 3.4);
    const more = (t, z, x = 0) => later(t, () => { kA.set(x, T.y, z).applyAxisAngle(Y1, T.turn).add(T.pos); kA.y = T.y; shipBombed(T, kA); if (back.t) fly.shake = Math.max(fly.shake, 0.5); }); more(1.3, -52, 4); more(2.5, z3, -5); later(4.6, () => { if (back.t) rearOff(); next(); });
}
const seaDist = p => Math.hypot(p.x - fly.p.x, p.z - fly.p.z);

/* ---------- Over the fleet, and down ---------- */
function downUpdate(dt) {
  const K = sk.ship, T = sk.told, d = seaDist(K.pos), ft = fly.p.y * 3.281; fly.fuel = Math.max(0.05, fly.fuel - dt * 0.0006); sk.shells = (sk.shells || 0) - dt; const heat = LV(SK.guns);
  if (G.stage === 'line') { flakUpdate(dt * heat * 5); shellHits(dt, 0.05 * heat); if (G.stageT > 6) once('fl', () => talk('Walt', 'They\'ve seen us! Flak all over the place!', 3)); if (!T.over && d < (fly.p.y - 200) / Math.tan(DC.angle * RAD) + 520 && kA.copy(K.pos).sub(fly.p).dot(fly.fwd) > 0) { T.over = 1; msg(touch ? 'Press DIVE!' : 'Press F to dive!', 3.4); goal('Dive on the carrier!', K.pos); } if (T.over && !T.late && d > 2600) { T.late = 1; T.over = 0; hint('You flew past her. Turn round and try again.', 5); T.late = 0; }
    if (fly.pitch < -0.75) { stage('dive'); talk('Walt', 'Going down! Hold on to your hat!', 2.6); leadGo(); flock.mode = 'lead'; } if (fly.p.y < 1100) { if ((sk.low += dt) > 9) return fail('Too low to dive'); } }
  else { flakUpdate(dt * heat * 5); gunsUpdate(dt, 1); shellHits(dt, 0.09 * heat); if (fly.p.y < 700 && fly.pitch > -0.3) return fail('You still have your bomb'); if (fly.pitch < -0.7) for (const [f, t] of [[8000, 'Eight thousand feet!'], [6000, 'Six thousand!'], [4500, 'Forty-five hundred! Get the ring on her!'], [3000, 'Three thousand! Drop when it\'s green!'], [2000, 'Drop it! Drop it!']]) if (!T[f] && ft < f) { T[f] = 1; if (f < 11000) talk('Walt', t, 1.9); if (f === 4500) goal('Put the yellow ring on the carrier'); if (f === 3000) goal(touch ? 'Ring green? Press BOMB!' : 'Ring green? Press Space!'); break; } }
}
function shellHits(dt, chance) { if (Math.random() < chance * dt) { burst(kA.copy(fly.p).addScaledVector(fly.vel, 0.12).addScaledVector(fly.right, rand(-26, 26)).addScaledVector(fly.up, rand(6, 16))); planeHit(SK.shellDamage, kA); } }
function burst(p) { mdPuff(p, { life: 0.12, s0: 5, s1: 14, c: [4, 2.4, 1], a: 1, add: 1 }); for (let i = 0; i < 5; i++) mdPuff(kB.copy(p).add(kC.set(rand(-4, 4), rand(-4, 4), rand(-4, 4))), { life: rand(3, 6), s0: rand(4, 7), s1: rand(14, 22), c: [0.07, 0.07, 0.075], a: 0.85, drag: 0.8 }); sndPlay('tank_boom', 0.55, 1.3, 2800); fly.shake = 1; }

/* ---------- The ships' guns: strings of bright bullets coming up at you ---------- */
function gunsUpdate(dt, k) {
  if ((sk.gunT -= dt) > 0 || G.safe && Math.random() < 0.5) return; let S = null, b = 2300; for (const s of fleet.foe) { if (!s.g.visible) continue; const d = s.pos.distanceTo(fly.p) * rand(0.6, 1.4) * (s === sk.ship ? 0.7 : 1); if (d < b && s.fires.length < 2) { b = d; S = s; } } if (!S) { sk.gunT = 0.4; return; } sk.gunT = rand(0.13, 0.4) / LV(SK.guns); const x = pick([-1, 1]) * S.D.W * 0.95, z = rand(-0.38, 0.38) * S.D.L, off = kC.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(rand(9, 30)).clone(), n = 5 + Math.floor(rand(0, 4));
  for (let i = 0; i < n; i++) later(i * 0.075, () => { if (!playing() || !S.g.visible) return; kA.set(x, S.y + 1.5, z).applyAxisAngle(Y1, S.turn).add(S.pos); const d = kA.distanceTo(fly.p), t = d / 620; kB.copy(fly.p).addScaledVector(fly.vel, t).add(off).sub(kA).normalize().multiplyScalar(620); shot(kA, kB, { life: Math.min(3.4, t + 0.5), w: 0.09 }); if (i % 2 === 0) mdPuff(kA, { life: 0.07, s0: 2.5, s1: 5, c: [4, 2.8, 1.2], a: 1, add: 1 }); }); if (S.pos.distanceTo(fly.p) < 1300) sndPlay('gun_rifle', 0.12, 0.7, 1500);
  sk.hitT -= 1; if (sk.hitT <= 0) { sk.hitT = rand(8, 13); const low = fly.p.y < SK.lowHeight ? 0.3 : 1; if (Math.random() < 0.75 * k * low * DIFF.hit) later(b / 620, () => { if (playing()) planeHit(SK.tracerDamage, S.pos); }); }
}

/* ---------- The two planes that dive just ahead of you ---------- */
function leadGo() { const K = sk.ship; sk.lead.forEach((L, i) => { L.on = true; L.g.visible = true; L.t = 0; L.drop = 0; L.i = i; L.p.copy(fly.p).add(kA.set(i ? 46 : -30, -330 - i * 90, -150 + i * 50)); L.v.copy(K.pos).add(kA.set(i ? 62 : -70, 0, -60 + i * 90)).sub(L.p).normalize().multiplyScalar(126); L.f = L.v.clone().normalize(); }); }
function leadUpdate(dt) {
  for (const L of sk.lead) { if (!L.on) continue; L.t += dt; if (!L.drop && L.p.y < 720) { L.drop = 1; const i = L.i; later(5, () => { const K = sk.ship; kA.set(i ? 58 : -52, 0, i ? 30 : -46).applyAxisAngle(Y1, K.turn).add(K.pos); splash(kA.x, kA.z, 0.9); }); } if (L.drop) L.f.lerp(kA.set(L.i ? 0.25 : -0.25, L.p.y < 70 ? 0.12 : -0.02, -1).normalize(), 1 - Math.exp(-dt * 0.62 * (1 + smooth(520, 200, L.p.y) * 3))).normalize(); L.p.addScaledVector(L.f, 126 * dt); L.p.y = Math.max(28, L.p.y); L.g.position.copy(L.p); fE.set(Math.asin(clamp(L.f.y, -1, 1)), Math.atan2(-L.f.x, -L.f.z), 0); L.g.quaternion.setFromEuler(fE); L.g.set(L.drop ? 0 : 1, fly.clock * 33, !L.drop); if (L.t > 45) { L.on = false; L.g.visible = false; } }
}

/* ---------- Low and fast between the ships ---------- */
function outStart() { const K = sk.ship; G.safe = false; G.still = false; G.stageT = 0; fly.brakes = false; fly.thr = 1; flock.mode = 'off'; sk.exit.set(K.pos.x + 900, 26, K.pos.z - SK.away); goal('Stay low! Get away between the ships', sk.exit); hint('Below 150 feet their guns can hardly touch you.', 7); talk('Walt', 'Stay down on the water, sir! Everything they\'ve got is shooting at us!', 3.6); later(9, () => burnShip(0, 'Soryu')); later(16, () => burnShip(1, 'Akagi')); }
function burnShip(n, name) { const S = fleet.foe.find(s => s.name === name); if (S.fires.length) return; for (const [t, z] of [[0, 20], [1, -40], [2, 60]]) later(t, () => { kA.set(rand(-5, 5), S.y, z).applyAxisAngle(Y1, S.turn).add(S.pos); kA.y = S.y; shipBombed(S, kA); }); later(1.4, () => { if (sk.zs !== 'call') talk('Walt', n ? 'And the Akagi! That\'s three of them!' : 'Our boys got another one! The Soryu\'s on fire!', 3); }); }
function outUpdate(dt) {
  G.mark = sk.exit; gunsUpdate(dt, 1); if (fly.p.y > 160) { flakUpdate(dt * 2); shellHits(dt, 0.35 * LV(SK.guns)); if (G.stageT > 5) once('high', () => talk('Walt', 'Too high! Get down on the water!', 2.4)); } const gone = seaDist(sk.ship.pos);
  if ((sk.wallT -= dt) <= 0 && gone < SK.away - 1300) { sk.wallT = rand(1.7, 2.9) / LV(SK.guns); const side = Math.random() < 0.45 ? rand(-9, 9) : pick([-1, 1]) * rand(30, 90); kA.copy(fly.p).addScaledVector(fly.vel, 2.7).addScaledVector(kB.set(fly.right.x, 0, fly.right.z).normalize(), side); splash(kA.x, kA.z, 0.42); sk.walls.push({ x: kA.x, z: kA.z, t: 0 }); once('wall', () => talk('Walt', 'Big shells in the water! Steer round the splashes!', 2.8)); } // shells from the big guns throw up columns of water
  for (let i = sk.walls.length - 1; i >= 0; i--) { const w = sk.walls[i]; w.t += dt; if (w.t > 4.6) { sk.walls.splice(i, 1); continue; } if (Math.hypot(w.x - fly.p.x, w.z - fly.p.z) < 11 && fly.p.y < 62) { sk.walls.splice(i, 1); planeHit(SK.shellDamage, null); for (let k = 0; k < 8; k++) mdPuff(kA.copy(fly.p).addScaledVector(fly.fwd, rand(4, 14)), { life: 0.5, s0: 3, s1: 9, c: [0.95, 0.98, 1], a: 0.8, v: [fly.vel.x * 0.7, 6, fly.vel.z * 0.7] }); } }
  chase(dt); if (gone > SK.away - 700 && (sk.zs === 'done' || gone > SK.away + 900)) { goal(''); stage('leave'); G.stage = 'out'; G.safe = true; sk.zs = 'gone'; if (!G.said.end) { G.said.end = 1; cut('Four minutes later', seenStart, 0.5, 1.2); } }
}
function chase(dt) { // the Zero on your tail: Walt shouts which way to bank
  const Z = sk.zero; if (sk.zs === 'done' || sk.zs === 'gone') return;
  if (sk.zs === 'past') { zeroPast(dt); return; } sk.zT -= dt;
  if (!sk.zs && sk.zT <= 0) { sk.zn++; sk.side = pick([-1, 1]); sk.zs = 'call'; sk.zT = LV(SK.breakTime); msg(sk.side < 0 ? '◀ Break left!' : 'Break right! ▶', sk.zT + 0.6); talk('Walt', (sk.zn === 1 ? 'Zero behind us! ' : 'Here he comes again! ') + (sk.side < 0 ? 'Break left!' : 'Break right!'), 2.4); }
  else if (sk.zs === 'call' && sk.zT <= 0) { sk.zs = 'fire'; sk.zT = 1; sk.miss = fly.roll * -sk.side > 0.38; if (sk.miss) { G.score += SK.scoring.dodge; } else later(0.35, () => { if (playing() && G.stage === 'out') planeHit(SK.zeroDamage, Z.p); }); }
  else if (sk.zs === 'fire') { if ((sk.fT = (sk.fT || 0) - dt) <= 0) { sk.fT = 0.06; Z.p.copy(fly.p).addScaledVector(fly.vel, -1.6).add(kA.set(0, 14, 0)); for (const s of [-1, 1]) { kA.copy(Z.p).addScaledVector(fly.right, s * 2.3); kB.copy(fly.p).addScaledVector(fly.right, (sk.miss ? sk.side * -11 : 1.5) + rand(-3, 3) + s * 1.5).addScaledVector(fly.up, rand(0, 4)); kB.sub(kA).normalize().multiplyScalar(560).add(fly.vel); shot(kA, kB, { life: 1.1 }); } sndPlay('gun_rifle', 0.32, 0.8, 2400); } if (sk.zT <= 0) { if (sk.miss) once('d' + sk.zn, () => talk('Walt', pick(['He missed! Nice flying!', 'Ha! He overshot!', 'That shook him!']), 2)); if (sk.zn >= SK.breaks) { sk.zs = 'past'; sk.zT = 0; Z.rel = V(9, 10, 60); Z.down = 0; talk('Walt', 'I\'ve got him... Got him! He\'s burning!', 3); G.kills++; G.score += SK.scoring.zero; } else { sk.zs = ''; sk.zT = rand(3.6, 5.4); } } }
}
function zeroPast(dt) { // Walt hit him: he roars past you, burning, and goes into the sea
  const Z = sk.zero, was = sk.zT; sk.zT += dt; const t = sk.zT, f = kA.set(-Math.sin(headNow()), 0, -Math.cos(headNow())); if (!was) { Z.dir = f.clone(); Z.v = V(); Z.side = -sk.side; Z.g.visible = true; }
  if (t < 3) { const k = t / 3; Z.dir.copy(f); kC.copy(fly.p).addScaledVector(f, -40 + 175 * k).add(kB.set(-f.z * Z.side * (4 + 13 * k), 7 + 9 * Math.sin(k * 2.6), f.x * Z.side * (4 + 13 * k))); if (was) Z.v.copy(kC).sub(Z.p).multiplyScalar(1 / Math.max(dt, 1e-3)); Z.p.copy(kC); } else { Z.v.y -= 7 * dt; Z.p.addScaledVector(Z.v, dt); } // over your head, out in front of you, and down
  Z.g.position.copy(Z.p); fE.set(Math.asin(clamp(Z.v.y / Z.v.length(), -1, 1)), Math.atan2(-Z.dir.x, -Z.dir.z), -1.4 * Z.side * smooth(1.4, 4.4, t)); Z.g.quaternion.setFromEuler(fE); Z.prop.rotation.z = t * 20; if (!Z.body.geometry || Z.k !== 'zero') { Z.k = 'zero'; Z.body.geometry = G3.zero; }
  if ((Z.burn = (Z.burn || 0) - dt) <= 0) { Z.burn = 0.04 / DETAIL; mdPuff(kB.copy(Z.p).addScaledVector(Z.dir, -1), { life: rand(1.6, 3), s0: 1.6, s1: rand(7, 12), c: [0.08, 0.075, 0.07], a: 0.8, drag: 0.6 }); mdPuff(kB, { life: 0.22, s0: 1.8, s1: 3.4, c: [4, 1.7, 0.4], a: 1, add: 1, v: [Z.v.x, Z.v.y, Z.v.z] }); } if (Z.p.y < 2 || t > 9) { splash(Z.p.x, Z.p.z, 0.45); Z.g.visible = false; sk.zs = 'done'; }
}

/* ---------- Looking back at it ---------- */
function pillar(S) { S.big = 1.9; for (let i = 0; i < 62 * clamp(DETAIL, 0.7, 1); i++) { const k = i / 62, w = 24 + k * 95; kA.copy(S.pos).add(kB.set(k * k * 330 + rand(-w, w) * 0.4, S.y + 25 + k * 780, rand(-w, w) * 0.4)); mdPuff(kA, { life: 60, s0: 45 + k * 170, s1: 60 + k * 260, c: Math.random() < 0.25 ? [0.17, 0.155, 0.14] : [0.075, 0.07, 0.068], a: 0.95, v: [2, 5, 0], wait: -2 }); } } // smoke that has been rising for minutes
function seenStart() {
  const K = sk.ship; stage('seen'); G.clock = false; G.still = true; G.safe = true; sk.walls.length = 0; shots.list.length = 0; const c = kA.set(K.pos.x * 0.35, 0, K.pos.z * 0.35); flyPlace(c.x + 100, 300, c.z + 4000, 0, 85); go.target = null; goal(''); for (const S of fleet.foe) if (S.fires.length) pillar(S); fly.bomb = false; flock.mode = 'mine'; flock.k = 1; flock.out = 3; talk('Walt', 'Three of them burning. Five minutes ago they were winning.', 4.2);
  const H = fleet.foe.find(s => s.name === 'Hiryu'); later(5, () => { talk('Skipper', 'Hold it. There\'s a fourth one, under the clouds. She\'s getting away.', 4.4); glance(H.pos, 4.2, 4); }); later(9.8, () => winPart());
}
