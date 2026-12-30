/* =====================================================================
   PART 1: THE SEARCH, 4 June 1942, 7:06 to 10:05 in the morning.
   Stages: deck (take off) -> join (the squadron) -> search (nothing there; a cloud's shadow; a white streak) -> follow (the lone destroyer)
           -> gun (Zeros: you are Walt at the rear guns) -> found (out of the cloud: four carriers) -> won
   Settings: CONFIG.search
   ===================================================================== */
const SE = CONFIG.search, sr = { lone: null, first: null, spot: '', at: V(), t: 0, seen: 0, wave: 0, gap: 0, hurt: null, chutes: [], fuel: 0, away: 0 }, sA = V(), sB = V();
function searchBuild() { sr.lone = shipMake('jp_dd', 'destroyer', 0, 0, 0, { speed: 17, wake: [2100, 250] }); sr.lone.g.visible = false; sr.first = planeBuild(false); sr.first.visible = false; scene.add(sr.first); sr.chutes = [0, 1].map(() => { const m = new THREE.Mesh(G3.chute, mats.plain); m.visible = false; scene.add(m); return m; }); }
const ahead = (turn, d, out) => out.set(fly.p.x - Math.sin(fly.yawNow + turn) * d, 0, fly.p.z - Math.cos(fly.yawNow + turn) * d); // a place so far away, turn = to the left of where you are heading
const flat = p => Math.hypot(p.x - fly.p.x, p.z - fly.p.z), sees = (p, cone) => sB.copy(p).sub(camera.position).normalize().dot(sA.set(0, 0, -1).applyQuaternion(camera.quaternion)) > Math.cos(cone);
const headNow = () => Math.atan2(-fly.fwd.x, -fly.fwd.z);
PARTS[1] = {
  name: 'The Search', key: 'ww2-midway-p1', id: 'midway-1', first: 'deck', settings: SE, hour: () => ({ deck: '7:06 AM', join: '7:20 AM', search: '9:20 AM', follow: '9:55 AM', gun: '10:00 AM', found: '10:05 AM' }[G.stage]),
  won: 'You found them: all four carriers. Now comes the dive.',
  lost: { deck: 'Full power, then keep her straight down the deck.', join: 'Climb gently and stay above the waves.', search: 'Watch your height and your fuel. When Walt sees something, turn toward it.', follow: 'Stay off the destroyer\'s guns and fly the way it is heading.', gun: 'Fire in short bursts, and aim ahead of the Zeros at the yellow ring.' },
  history: 'This is close to what happened, though in the game you do the leading. On 4 June 1942 Lieutenant Commander Wade McClusky led 32 dive bombers from USS Enterprise to where the Japanese fleet should have been, and found empty sea. Low on fuel, he kept looking, and at 9:55 saw one destroyer, the Arashi, racing north-east. He guessed it was hurrying back to the fleet, and followed its course. It led him to all four carriers. In real life the Zeros were not up high with them: they were down near the water, fighting the slow American torpedo bombers. Of 41 torpedo planes that attacked that morning only about 6 came back, and not one of their torpedoes hit. But they had pulled the Zeros down, and the sky above was open.',
  menu() { diveHide(); fleetShow('home'); sr.lone.g.visible = false; sr.first.visible = false; sr.chutes.forEach(c => { c.visible = false; }); flock.mode = 'round'; Object.assign(flock, { k: 0, out: 0, head: 0, speed: 80 }); flock.lead.set(500, 330, 300); deckPut(); fly.thr = 0.2; mdTime('morning'); camera.fov = 50; camera.updateProjectionMatrix(); mdC.t = 0; },
  idle(dt) { const t = G.menuT * 0.05 + 2.5, p = fleet.mine.pos; fly.clock += dt; shipsUpdate(dt); deckMates(); flockUpdate(dt); camera.position.set(p.x + Math.sin(t) * 230, 62 + Math.sin(t * 1.7) * 16, p.z + Math.cos(t) * 230); camera.lookAt(p.x, 12, p.z); camera.updateMatrixWorld(); crewUpdate(dt); mdUpdate(dt); },
  place(cp) {
    diveHide();
    sr.chutes.forEach(c => { c.visible = false; }); sr.first.visible = false; sr.lone.g.visible = false; sr.lone.y = 5; sr.hurt = null; sr.wave = 0; sr.spot = ''; sr.away = 0; G.mist = undefined; G.mistUp = false; Object.assign(flock, { k: 0, out: 0 }); mdTime('morning'); for (const m of fly.mates) m.visible = true;
    if (cp === 'deck') { fleetShow('home'); deckPut(); flock.mode = 'round'; flock.head = 1.2; flock.lead.set(900, 390, -900); sr.first.visible = true; sr.firstV = 0; sr.firstP = V(0, 0, -34); goal(touch ? 'Slide POWER all the way up to take off' : 'Hold W for full power to take off'); G.clock = false; later(0.8, () => talk('Ship', 'Pilots, man your planes. Launch the air group.', 3.2)); later(4.4, () => talk('Walt', 'Kowalski here, sir. Guns loaded, straps tight. Ready when you are!', 4)); }
    if (cp === 'search') { fleetShow(null); flyPlace(0, 1250, 0, 0, 90); flock.mode = 'mine'; flock.k = 1; fly.fuel = 0.5; sr.fuel = LV(SE.fuel); searchNext('empty'); }
    if (cp === 'follow') { fleetShow(null); flyPlace(0, 1150, 0, 0, 90); flock.mode = 'mine'; flock.k = 1; fly.fuel = 0.24; loneAt(-500, -2300, -0.35); followStart(); }
    if (cp === 'gun') { fleetShow(null); flyPlace(0, 1150, 0, 0, 90); flock.mode = 'gun'; flock.k = 1; fly.fuel = 0.2; gunStart(); }
  },
  update(dt) {
    fly.yawNow = headNow(); const s = G.stage; if (sr.first.visible) firstAway(dt);
    if (s === 'deck') { if (fly.deck && fly.deck.go && !G.clock) { G.clock = true; } if (fly.deck && fly.deck.v > 9) once('roll', () => { goal('Keep her straight'); talk('Walt', 'Here we go! Hold on!', 2); }); if (!fly.deck) { stage('join'); fly.late = 520; flock.mode = 'lead'; flock.head = 0; flock.speed = 62; sr.turn = flock.lead.clone(); flock.lead.set(fly.p.x + 90, 260, fly.p.z - 1350); goal('Climb, and close up behind the squadron', { x: 0, y: 0, z: 0 }); talk('Walt', 'We\'re up! The others are dead ahead.', 3); } }
    if (s === 'join') { fly.late = Math.max(0, fly.late - dt * 26); const L = flock.lead; flock.lead.y += (430 - L.y) * dt * 0.05; if (G.mark) { G.mark.x = L.x; G.mark.y = L.y - 4; G.mark.z = L.z + 95; if (fly.p.distanceTo(G.mark) < SE.joinWithin) { goal(''); G.score += SE.scoring.join; flock.mode = 'mine'; talk('Skipper', 'Good morning, Enterprise Six. My compass is acting up. You take the lead.', 4); G.clock = false; later(4, () => cut('Two hours later', () => { checkpoint('search'); PARTS[1].place('search'); G.clock = true; }, 0.8, 1.6)); } else if (fly.p.z < G.mark.z - 700) { L.z = fly.p.z - 1200; } } }
    if (s === 'search') searchUpdate(dt); if (s === 'follow') followUpdate(dt); if (s === 'gun') gunUpdate(dt); if (s === 'found') { if (sr.away > 0) sr.away -= dt; G.mist = Math.max(0, 1 - G.stageT / 2.6); }
  },
  zeroDown() { talk('Pilot', pick(['You got him!', 'He\'s going in! Nice shooting, Walt!', 'Splash one Zero!', 'That one won\'t be back!']), 2.2); },
};
function firstAway(dt) { // the plane in front of you takes off first
  const m = sr.first, E = fleet.mine, p = sr.firstP; if (G.stageT > 1.6 || G.stage !== 'deck') sr.firstV += (p.y > 6 ? 1.5 : 7.4) * dt; p.z -= sr.firstV * dt; if (p.z < -118) p.y += Math.min(9, (-118 - p.z) * 0.06) * dt - (p.z > -150 ? 1.2 * dt : 0); const tail = 0.17 * (1 - smooth(12, 26, sr.firstV)), up = p.z < -118 ? 0.09 : 0; m.position.copy(fA.set(p.x, E.y + 1.98 + p.y, p.z).applyEuler(E.g.rotation).add(E.g.position)); m.quaternion.setFromEuler(fE.set(tail + up, 0, 0.03 * Math.sin(fly.clock))); m.set(0, fly.clock * 31, true); m.gear.visible = p.z > -420; if (p.z < -1500) m.visible = false;
}

/* ---------- The search ---------- */
function searchNext(k) {
  sr.spot = k; sr.t = 0; sr.seen = 0; fly.yawNow = headNow();
  if (k === 'empty') { ahead(0, 1900, sr.at); sr.at.y = 900; goal('Fly to where the enemy should be', sr.at.clone()); talk('Walt', 'This is the spot, sir. They should be right here.', 3.6); }
  if (k === 'shadow') { ahead(-0.95, 2500, sA); let best = null, b = 9e9; const S = mdU.sun.value; for (const c of mdC.list) { const x = c.x + Math.round((sA.x - c.x) / MD_TILE) * MD_TILE, z = c.z + Math.round((sA.z - c.z) / MD_TILE) * MD_TILE, d = Math.hypot(x - sA.x, z - sA.z) - c.r; if (d < b) { b = d; best = [x, z]; } } sr.at.set(best[0] - S.x / S.y * CONFIG.sky.cloudBase, 0, best[1] - S.z / S.y * CONFIG.sky.cloudBase); goal('Turn right and look for something dark on the water'); talk('Walt', 'Something dark on the water! Two o\'clock!', 3.6); later(0.5, () => glance(sr.at, 1.9, 0.3)); }
  if (k === 'streak') { ahead(0.95, 3400, sA); loneAt(sA.x, sA.z, fly.yawNow - 0.75); goal('Turn left and look for a white streak'); talk('Walt', 'Wait. White streak, ten o\'clock! That\'s a wake!', 3.8); later(0.5, () => glance(sr.lone.pos, 2.4, 1.2)); }
}
function loneAt(x, z, turn) { const L = sr.lone; L.pos.set(x, 0, z); L.turn = turn; L.g.visible = true; L.speed = 17; }
function searchUpdate(dt) {
  sr.t += dt; const was = fly.fuel; fly.fuel -= dt / sr.fuel * 0.5; if (was > 0.32 && fly.fuel <= 0.32) once('f1', () => talk('Skipper', 'Fuel check. We should have turned back ten minutes ago.', 3.4)); if (was > 0.12 && fly.fuel <= 0.12) once('f2', () => { msg('Fuel almost gone!', 2.4); talk('Walt', 'Sir, we\'re running on fumes!', 2.6); }); if (fly.fuel <= 0) return fail('Out of fuel');
  if (sr.spot === 'wait') return; if (sr.spot === 'streak') { sr.at.copy(sr.lone.pos); }
  if (sr.spot !== 'empty' && !G.mark && sr.t > LV(SE.arrowAfter)) G.mark = sr.at; const d = flat(sr.at); if (sr.spot === 'empty') { if (d < 480) { sr.spot = 'wait'; goal(''); msg('Empty sea', 2.4); talk('Walt', 'Nothing. Not one ship. Where did they go?', 3.4); later(3.6, () => { talk('Skipper', 'We keep looking. Down between the clouds. Eyes open, everybody.', 3.4); }); later(6.4, () => searchNext('shadow')); } return; }
  const near = sr.spot === 'shadow' ? 1500 : 3000; sr.seen = d < near && sees(sr.at, sr.spot === 'streak' ? 0.75 : 0.34) ? sr.seen + dt : 0; if (sr.seen > 0.7 || d < 900) { G.score += SE.scoring.spot; if (sr.spot === 'shadow') { sr.spot = 'wait'; goal(''); talk('Walt', 'Aw, nuts. It\'s only the shadow of a cloud.', 3.2); later(3.4, () => searchNext('streak')); } else { sr.spot = 'wait'; checkpoint('follow', 'A lone destroyer!'); followStart(); } }
}

/* ---------- Following the destroyer ---------- */
function followStart() { glance(sr.lone.pos, 3.8, 4.5); G.score += Math.round(fly.fuel * 100) * SE.scoring.fuel; talk('Walt', 'She\'s all alone, and going flat out. She must be racing back to the fleet!', 4); goal('Fly the way the destroyer is heading', V()); sr.flak = 3; }
function followUpdate(dt) {
  const L = sr.lone, fx = -Math.sin(L.turn), fz = -Math.cos(L.turn); G.mark.set(L.pos.x + fx * 4300, 850, L.pos.z + fz * 4300); fly.fuel = Math.max(0.05, fly.fuel - dt * 0.0012); const dx = fly.p.x - L.pos.x, dz = fly.p.z - L.pos.z, along = dx * fx + dz * fz, off = Math.abs(dx * fz - dz * fx), d = Math.hypot(dx, dz);
  if (d < 1700) { once('shoots', () => talk('Walt', 'She\'s seen us! She\'s shooting!', 2.8)); flakUpdate(dt); if (d < 1100 && (sr.flak -= dt) <= 0) { sr.flak = rand(3, 5) / DIFF.hit; planeHit(5, L.pos); } }
  if (along > 1300 && off < 2200) { sr.spot = ''; G.clock = true; sr.head = L.turn; talk('Walt', 'Zeros! Six o\'clock high! They\'re coming down!', 2.4); goal(''); stage('jump'); G.safe = true; later(1.6, () => cut('', () => { checkpoint('gun'); flock.mode = 'gun'; flock.k = 1; gunStart(); })); } else if (d > 6500) { L.pos.set(fly.p.x + 700 * fz, 0, fly.p.z - 700 * fx).addScaledVector(sA.set(fx, 0, fz), 1500); once('back', () => msg('Stay with the destroyer', 2)); }
}

/* ---------- The rear guns ---------- */
function gunStart() { G.safe = false; sr.lone.g.visible = false; fly.p.y = clamp(fly.p.y, 900, 1300); rearOn(headNow()); fly.speed = 88; sr.wave = -1; sr.gap = 2.4; goal('You are Walt. Keep the Zeros off your plane!'); hint(touch ? 'Drag on the right to aim. Hold FIRE in short bursts.' : 'Aim with the mouse. Click to fire in short bursts.', 7); }
function gunUpdate(dt) {
  const W = LV(SE.waves); if (sr.hurt) mateFalls(dt); if (sr.away) return;
  if (sr.gap > 0) { if ((sr.gap -= dt) <= 0) { sr.wave++; if (sr.wave >= W.length) { sr.away = 1; goal(''); talk('Pilot', 'Cloud ahead! I\'m going in! Hang on, Walt!', 3); G.safe = true; later(1.2, () => { G.mistUp = true; }); later(3.6, foundStart); return; } for (let i = 0; i < W[sr.wave]; i++) zeroSend(i % 2 ? 1 : -1, 0.2 + i * 2.1); talk('Pilot', ['Here they come!', 'More of them! High up behind us!', 'They\'re coming round again! All of them!'][Math.min(sr.wave, 2)], 2.4); } }
  else if (!zerosLeft()) { sr.gap = 2.6; if (sr.wave === 0) mateHit(); }
}
function mateHit() { const m = fly.mates[1]; sr.hurt = { m, p: m.position.clone(), v: fly.vel.clone(), t: 0, s: 0 }; talk('Walt', 'Number three is hit! He\'s going down!', 3); sndPlay('tank_boom', 0.4, 1.5, 2500); }
function mateFalls(dt) { // one of the squadron doesn't make it; both men get out
  const H = sr.hurt, m = H.m; H.t += dt; H.v.y -= 5 * dt; H.v.multiplyScalar(1 - dt * 0.03); H.p.addScaledVector(H.v, dt).addScaledVector(zR, dt * 9); if (H.p.y > 2) { m.position.copy(H.p); m.quaternion.setFromEuler(fE.set(clamp(H.v.y / 90, -0.8, 0), fly.head - H.t * 0.05, -Math.min(1.2, H.t * 0.3))); m.updateMatrixWorld(true); if ((H.s -= dt) <= 0) { H.s = 0.06; mdPuff(H.p, { life: 3, s0: 2, s1: 12, c: [0.1, 0.095, 0.09], a: 0.8, drag: 0.7 }); mdPuff(H.p, { life: 0.25, s0: 2, s1: 3.4, c: [4, 1.7, 0.4], a: 1, add: 1, v: [H.v.x, H.v.y, H.v.z] }); } } else { if (!H.wet) { H.wet = true; splash(H.p.x, H.p.z, 0.5); } m.visible = false; }
  sr.chutes.forEach((c, i) => { const t0 = 2.6 + i * 1.1; if (H.t > t0) { if (!c.visible) { c.visible = true; c.position.copy(H.p).y += 6; c.userData.v = H.v.clone().multiplyScalar(0.6); if (i === 1) talk('Walt', 'I see two chutes! They got out!', 3); } c.userData.v.multiplyScalar(Math.exp(-dt * 0.9)); c.userData.v.y = Math.max(-6, c.userData.v.y - 6 * dt); c.position.addScaledVector(c.userData.v, dt); c.rotation.z = Math.sin(fly.clock + i) * 0.12; c.scale.setScalar(Math.min(1, (H.t - t0) * 1.5)); } });
}

/* ---------- Out of the cloud ---------- */
function foundStart() {
  G.mistUp = false; zerosClear(); rearOff(); sr.away = 0; sr.hurt = null; sr.chutes.forEach(c => { c.visible = false; }); stage('found'); G.clock = false; G.still = true; G.mist = 1; fleetShow('foe', 2300, -3100); flyPlace(0, 2300, 0, 0, 88); fly.mates[1].visible = true; flock.mode = 'mine'; flock.k = 1; flock.out = 1; G.look = [-0.62, -0.3];
  later(2.2, () => talk('Walt', 'Sir. Down there, on the right. Look at all those wakes.', 4)); later(6.2, () => { msg('Four carriers', 3.4); glance(fleet.foe.find(s => s.cv).pos, 4.2, 3.2); talk('Skipper', 'That\'s them. That\'s all of them. And we\'ve lost the Zeros.', 4.2); }); later(10.6, () => endPart(true));
}
