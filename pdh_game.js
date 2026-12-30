/* =====================================================================
   THE GAME AT POINTE DU HOC, shared by all its parts: the men, the German machine guns, checkpoints, medals, saving, menus, and what happens every frame.
   A part is one entry in PARTS (see pdh_cliff.js, pdh_guns.js and pdh_hold.js): first (its first checkpoint), start(checkpoint), stage(dt), and what its end screen says.
   ===================================================================== */
const soldiersIn = () => soldiers.filter(s => s.alive);
const mark = { on: false, p: V(), label: '' };   // the orange marker showing where to go
const impacts = [], timers = [], run = { deaths: 0 }, PARTS = {};
const world = new THREE.Group(); scene.add(world);
let part = 1, saved = {}, jumped = true, ready = false, ambT = 1;
const war = { on: true }; // (your squad keeps low when it stands still)
const later = (t, fn) => timers.push({ t, fn });
const SQUAD = [['Sgt. Harlan', 0], ['Cpl. Nowak', 1], ['Pvt. Tully', 2]]; // made up
const MGS = CONFIG.mg, isTouch = () => document.body.classList.contains('touch');
const tankHum = () => 0, sandHold = () => 0.95;
const sandPull = () => iwInland(player.pos.x, player.pos.z) < 0 ? CONFIG.ground.shingleSlow : 1;
const sandStep = () => { const stones = iwInland(player.pos.x, player.pos.z) < 0; noise(rand(0.08, 0.14), 'bandpass', stones ? rand(1500, 2600) : rand(500, 800), (foot.crouch ? 0.5 : 1) * (stones ? 0.07 : 0.05)); noise(0.05, 'lowpass', 240, 0.05); };

/* ---------- The edge of the cliff: 33 m of nothing between the two sheets of land ---------- */
const shotH = (x, z) => groundY(x, z) - (onLip(x, z) || Math.abs(iwInland(x, z) - 0.85) < 0.86 ? 2.6 : 0); // (a man at the edge can be seen, and hit, from below)
const sameLevel = (a, b) => Math.abs(groundY(a.x, a.z) - groundY(b.x, b.z)) < 9;
const nadeWall = (n, x, z) => iwInland(n.pos.x, n.pos.z) < 0 && iwInland(x, z) > -2.4 && n.pos.y < PH_TOP - 1; // your grenade bounces off the rock

/* ---------- The Germans' machine guns ---------- */
const mgs = [];
function makeMG(o) { const flash = dot('#ffd9a0', 0.018, 0); scene.add(flash); const mg = { pos: V(), flash, yaw: 0, t: rand(0, 2), burst: 0, len: 1, fireT: 0, hush: 0, aim: V(), aimFrom: V(), aimTo: V(), kind: 'spot', victim: null, live: () => false, every: 1, ...o }; mgs.push(mg); return mg; }
function startBurst(mg) {
  mg.len = mg.burst = rand(0.7, 1.6); mg.fireT = 0; mg.kind = 'spot'; mg.victim = null; const at = mg.aimAt && mg.aimAt(); if (at) { mg.aimTo.copy(at); mg.aimFrom.copy(at).add(T2.set(rand(-9, 9), 0, rand(-9, 9))); return; }
  const fx = Math.sin(mg.yaw), fz = Math.cos(mg.yaw), ahead = (x, z) => { const dx = x - mg.pos.x, dz = z - mg.pos.z, d = Math.hypot(dx, dz) || 1; return d < 120 && (dx * fx + dz * fz) / d > MGS.side; };
  const sees = phase === 'foot' && ahead(player.pos.x, player.pos.z) && !onRope() && los(mg.pos.x, mg.pos.z, player.pos.x, player.pos.z), mates = soldiers.filter(s => !s.de && s.alive && !s.on && s.rope === undefined && ahead(s.pos.x, s.pos.z));
  if (sees && Math.random() < MGS.aimChance) { mg.aimTo.copy(player.pos); mg.kind = 'player'; } else if (mates.length && Math.random() < 0.6) { mg.victim = pick(mates); mg.aimTo.copy(mg.victim.pos).add(T1.set(rand(-1.5, 1.5), 0, rand(-1.5, 1.5))); }
  else { const r = rand(18, 60), side = rand(-0.7, 0.7) * r; mg.aimTo.set(mg.pos.x + fx * r + fz * side, 0, mg.pos.z + fz * r - fx * side); }
  const back = rand(4, 10), side = rand(-3, 3); mg.aimFrom.copy(mg.aimTo).add(T2.set(-fx * back + fz * side, 0, -fz * back - fx * side)); // the strikes walk toward the target
}
function updateMGs(dt) {
  const firing = (phase === 'foot' || phase === 'footDead') && foot.stage !== 'won';
  for (const mg of mgs) {
    mg.hush -= dt; if (!firing || !mg.live() || mg.hush > 0) { mg.flash.material.opacity = 0; mg.burst = 0; continue; } mg.flash.position.copy(mg.pos);
    if (mg.burst > 0) {
      mg.burst -= dt; mg.fireT -= dt; const k = 1 - mg.burst / mg.len;
      while (mg.fireT <= 0) {
        mg.fireT += 1 / 14; mg.aim.lerpVectors(mg.aimFrom, mg.aimTo, clamp(k * 1.3 + rand(-0.05, 0.05), 0, 1)).add(T1.set(rand(-1, 1), 0, rand(-1, 1)).multiplyScalar(0.6)); mg.aim.y = Math.max(0, groundY(mg.aim.x, mg.aim.z)) + (mg.kind === 'player' ? 1 : 0);
        T2.subVectors(mg.aim, mg.pos); const d = T2.length(); T2.normalize(); fireBullet(mg.pos, T2, 620, false); const b = bullets[bullets.length - 1]; if (b.mesh) b.mesh.scale.set(0.09, 4, 0.09); if (d > 3) b.life = Math.min(b.life, d / 620);
        impacts.push({ t: d / 620, pos: mg.aim.clone(), mg, kind: mg.kind, victim: mg.victim }); if (mg.crew && mg.crew.mm) menShot(mg.crew, true); if (!recShot('mg42', mg.pos)) noiseAt(0.06, 'bandpass', 800, 0.9, mg.pos);
      }
      mg.flash.material.opacity = Math.random() < 0.5 ? 1 : 0.2;
    } else { mg.flash.material.opacity = 0; if ((mg.t -= dt) <= 0) { mg.t = rand(0.6, 1.4) * MGS.burstEvery * mg.every; startBurst(mg); } }
  }
}
const deepAt = (x, z) => { let m = 0; for (const [a, b] of [[3.2, 0], [-3.2, 0], [0, 3.2], [0, -3.2]]) m += iwH(x + a, z + b); return m / 4 - iwH(x, z); }; // how far down in a hollow this spot is
const inCrater = () => Math.abs(iwInland(player.pos.x, player.pos.z)) > 3.6 && deepAt(player.pos.x, player.pos.z) > MGS.craterDeep;
function lowCoverNear(from) { const dx = from.x - player.pos.x, dz = from.z - player.pos.z, d = Math.hypot(dx, dz) || 1; for (let t = 0.5; t <= 2.5; t += 0.5) if (gridAt(player.pos.x + dx / d * t, player.pos.z + dz / d * t) === 3) return true; return false; }
function coverFactor(from) { // how open you are to a shooter at "from" (1 = wide open, 0 = safe)
  if (onRope() || !los(from.x, from.z, player.pos.x, player.pos.z)) return 0; const above = !sameLevel(from, player.pos); // (from the clifftop they can see down into a crater a little)
  if (inCrater()) return foot.crouch ? (above ? 0.3 : 0.12) : 0.5; return foot.crouch && lowCoverNear(from) ? (above ? 0.4 : 0.2) : 1;
}
function updateImpacts(dt) {
  for (let i = impacts.length - 1; i >= 0; i--) {
    const im = impacts[i]; if ((im.t -= dt) > 0) continue; impacts.splice(i, 1); const p = im.pos;
    if (phase === 'foot') { const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z); if (im.kind === 'player' && d < 1.6 && Math.random() < MGS.hitChance * DIFF.hit * coverFactor(im.mg.pos)) { hitPlayerFoot(MGS.damage, im.mg.pos); continue; } if (d < 4 && !onRope() && Math.random() < 0.4) sndCrack(); }
    if (im.victim && im.victim.alive && !im.victim.name && !im.victim.lucky && Math.hypot(p.x - im.victim.pos.x, p.z - im.victim.pos.z) < 1 && Math.random() < 0.05) killSoldier(im.victim, false);
    if (camera.position.distanceTo(p) < 90) { const sea = iwH(p.x, p.z) < -0.1; puff(smokePool, p, sea ? { life: 0.8, s0: 0.3, s1: 1, color: '#eef4f4', op: 0.85, vy: 3.4, grav: 8 } : { life: 0.7, s0: 0.25, s1: 0.9, color: '#8f8268', op: 0.85, vy: 1.8, grav: 3 }); }
  }
}
function splash(x, z, big = 1) { // a shell bursts in the sea
  const d = Math.hypot(x - camera.position.x, z - camera.position.z); sndBoom(clamp(1 - d / 260, 0.05, 0.8) * big, big > 1.2); for (let i = 0; i < 14; i++) puff(smokePool, T1.set(x + rand(-1, 1) * big, 0.3, z + rand(-1, 1) * big), { life: rand(1, 2.4), s0: 1 * big, s1: 3.6 * big, color: i % 3 ? '#eaf0f0' : '#a9b8bb', op: 0.85, vx: rand(-1.2, 1.2) * big, vy: rand(6, 16) * big, vz: rand(-1.2, 1.2) * big, grav: 11 });
  if (d < 45) shake = Math.max(shake, 1.1 - d / 45); menShellNear(x, z, 22);
}

/* ---------- The men ---------- */
function addSoldier(de, role, x, z, o = {}) { // o: name, slot, b (which body), gun, yaw, crouch, on + at (riding a craft), rope, edge
  const s = phMan(de, x, z, { role, b: Math.floor(rand(0, de ? 3 : 4)), gun: de ? 'kar98k' : 'garand', yaw: rand(0, 6.28), home: V(x, 0, z), alerted: !de, fireT: rand(1.5, 3), thinkT: rand(0, 0.3), lostT: 0, name: '', slot: 0, stuckT: 0, found: true, pinT: 0, ...o }); s.homeYaw = s.yaw; return s;
}
function clearSoldiers() { menClear(); for (const s of soldiers) if (s.g.parent) s.g.parent.remove(s.g); soldiers.length = 0; for (const n of nades) scene.remove(n.mesh); nades.length = 0; }
function showSoldier(s, dt) { // how he is drawn, by how far away he is
  const M = s.mm, E = camera.position, y = s.rope !== undefined ? s.up || 0 : manY(s), d = Math.hypot(s.pos.x - E.x, y - E.y, s.pos.z - E.z), show = d < (s.on ? ME.farCraft + 25 : ME.far) && d > 0.7 && !(s.de && !s.edge && E.y < PH_TOP - 5) && !s.hid; s.g.visible = show;
  if (!show) { M.x = s.pos.x; M.z = s.pos.z; if (s.alive || s.hid) return; } if (!M.still) iwDetail(s, d < ME.near); s.skip = (s.skip || 0) + dt; if (d > 45 && s.skip < 0.08) return;
  if (s.rope !== undefined) phClimb(s, s.skip); else if (!s.alive || s.on || s.pinT > 0 || !phOne(s, d)) { if (!s.alive && s.one) { s.one.visible = false; M.g.visible = true; } menAnimate(s, s.skip); } s.skip = 0;
}
function rideSoldier(s, dt) { // standing in a landing craft, then down its ramp
  const L = s.on, go = L.outT > s.outAt; s.moving = 0; if (go) { s.at[1] += 2.7 * dt; s.at[0] += (clamp(s.at[0], -0.4, 0.4) - s.at[0]) * Math.min(1, dt * 3); s.moving = 2.7; s.crouch = false; s.yaw = L.yaw; } else s.yaw = L.yaw + s.yaw0;
  craftSpot(L, s.at[0], s.at[1], phA); s.pos.set(phA.x, 0, phA.z); if (!go) { s.mm.x = s.pos.x; s.mm.z = s.pos.z; } if (s.at[1] > 8.5) { s.on = null; if (s.name) s.role = 'follow'; else { s.role = 'hold'; s.home.set(s.then[0], 0, s.then[1]); s.speed = rand(3.4, 4.4); s.stay = true; } }
}
function mouthRun(s, dt) { if (s.quiet) quietMan(s, dt); else if (s.storm) stormMan(s, dt); else if (s.friend) friendWalk(s, dt); else if (s.rope !== undefined) climbMan(s, dt); else edgeMan(s, dt); } // men with s.out set are moved by the part itself
const spawnSquad = (x, z, yaw = 0) => { for (const [name, slot] of SQUAD) addSoldier(false, 'follow', x + (slot - 1) * 1.7, z + 2 + slot * 0.5, { name, slot, b: slot, yaw: yaw + Math.PI, gun: ['thompson', 'bar', 'garand'][slot] }); };
function dressGun(w) { // your own view of the gun: the bolt rifle shares the Garand's place, the other automatics the Thompson's
  const v = isAuto(w) ? tommyView : rifleView, [name, L, R] = GUN_LOOK[w], M = v.children.filter(m => m.isMesh); if (!M.length || v.userData.now === w) return; v.userData.now = w; M[0].geometry = IG[name]; M[1].position.set(...L); M[2].position.set(...R); IG[name].computeBoundingBox(); (isAuto(w) ? tommyFlash : rifleFlash).position.z = IG[name].boundingBox.min.z - 0.07;
}
const GUN_LOOK = { garand: ['garand', [0, -0.1, -0.3], [0, -0.125, 0.1]], tommy: ['thompson', [0, -0.07, -0.25], [0, -0.115, 0.06]], kar: ['kar98k', [0, -0.09, -0.27], [0, -0.115, 0.12]], mp40: ['mp40', [0, -0.12, -0.17], [0, -0.12, 0.05]], mg42: ['mg42', [0, -0.12, -0.26], [0, -0.13, 0.12]] };
const postHit = () => {}, postBlast = () => {};

/* ---------- Starting, or starting again from a checkpoint ---------- */
function snapshot() { return { score: foot.score, kills: foot.kills, shots: foot.shots, hits: foot.hits, taken: player.hits, runT: foot.runT, nades: foot.nades, mags: JSON.parse(JSON.stringify(foot.mags)), more: PARTS[part].keep ? PARTS[part].keep() : null }; }
function startPart(cp, keepMouse) {
  if (!ready) return; endStay = false; initAudio(); if (!keepMouse && document.pointerLockElement) document.exitPointerLock();
  part = +Object.keys(PARTS).find(n => PARTS[n].starts[cp]); const P = PARTS[part]; Object.assign(GRID, gridOne); phNight('day'); ghShow(false); GC.enemySight = SIGHT0; GC.allyAccuracy = ALLY0; foot.slots = ['garand', 'tommy']; clearSoldiers(); hideFootUI(); for (const b of bullets) if (b.mesh) { b.mesh.visible = false; tracerPool.push(b.mesh); } bullets.length = 0; clearPools(); impacts.length = timers.length = groundFires.length = 0; mt = shake = hurt = screenFlash = flashScore = 0; enemyLineT = 0; jumped = true; for (const mg of mgs) { mg.crew = null; mg.burst = 0; mg.hush = 0; }
  const first = cp === P.first; if (first) run.deaths = 0; const s0 = first ? null : saved[cp], W0 = CONFIG.weapons;
  Object.assign(foot, { score: s0 ? s0.score : 0, kills: s0 ? s0.kills : 0, shots: s0 ? s0.shots : 0, hits: s0 ? s0.hits : 0, runT: s0 ? s0.runT : 0, mags: s0 ? JSON.parse(JSON.stringify(s0.mags)) : { garand: { ammo: W0.garand.clip, spare: W0.garand.spare }, tommy: { ammo: W0.tommy.clip, spare: W0.tommy.spare } }, weapon: 'garand', trigger: false, swapT: 0, burst: 0, lastShot2: 0 });
  ({ ammo: foot.ammo, spare: foot.spare } = foot.mags.garand); if (foot.ammo + foot.spare < 24) foot.spare += 24; Object.assign(player, { hp: GC.health, dead: false, hits: s0 ? s0.taken : 0, invuln: 0 });
  Object.assign(foot, { stage: cp, stageT: 0, checkpoint: cp, crouch: false, aim: 0, nades: s0 ? Math.max(3, s0.nades) : 4, reloadT: 0, fireCool: 0, kick: 0, nadeCool: 0, throwT: 0, hitDirs: [], deadT: 0, lastHit: -99, lastShot: -99, aimTouch: false, yaw: P.starts[cp][2], pitch: 0, eye: 1.65, said: {}, seated: false, still: false, ...jumpFresh() });
  phase = 'foot'; show(null); calloutT = 0; $('callout').style.opacity = 0; $('water').style.opacity = 0; $('hud').classList.remove('hide'); $('fade').style.transition = 'opacity 1.2s'; $('fade').style.opacity = 1; setTimeout(() => { $('fade').style.opacity = 0; }, 250);
  document.body.classList.add('foot'); objective.style.display = 'block'; setPrompt(null); setUse(null); camera.fov = 70; camera.updateProjectionMatrix(); const [x, z] = P.starts[cp]; player.pos.set(x, 0, z); clockAdd = P.starts[cp][3] || 0; P.start(cp, s0 && s0.more); if (!foot.seated) camera.position.set(x, iwH(x, z) + 1.65, z); gunUp(!foot.seated); saved[cp] = snapshot();
}
function gunUp(on) { rifleView.visible = on && !isAuto(foot.weapon); tommyView.visible = on && isAuto(foot.weapon); dressGun(foot.weapon); $('ammo').style.display = on ? 'block' : 'none'; $('fbSwap').classList.toggle('show', on); $('footBtns').style.visibility = on ? '' : 'hidden'; $('fbUse').style.visibility = on ? '' : 'visible'; }
function hideFootUI() { document.body.classList.remove('foot', 'rope'); $('obj').style.display = 'none'; $('ammo').style.display = 'none'; rifleView.visible = false; tommyView.visible = false; $('fbSwap').classList.remove('show'); foot.aimTouch = false; foot.crouch = false; foot.trigger = false; $('fbAim').classList.remove('on'); $('fbCrouch').classList.remove('on'); setUse(null); mark.on = false; $('hint').textContent = ''; }
function setHint(text, secs) { $('hint').textContent = text; foot.hintT = secs; }
function say(key, t, text, who = 'Sgt. Harlan') { key = foot.stage + ':' + key; if (!foot.said[key] && foot.stageT >= t) { foot.said[key] = 1; callout(text, true, who); calloutT = 3.4; } } // (each stage has its own lines)
function checkpoint(cp, text, gift = true) {
  foot.stage = cp; foot.stageT = 0; foot.checkpoint = cp; const R = CONFIG.cliff.resupply; foot.mags[foot.weapon] = { ammo: foot.ammo, spare: foot.spare }; if (gift) { foot.mags.garand.spare += R.garand; foot.mags.tommy.spare += R.tommy; foot.spare = foot.mags[foot.weapon].spare; foot.nades = Math.min(6, foot.nades + R.nades); later(2.8, () => msg('Tully tosses you some clips and a grenade', 1.8)); }
  saved[cp] = snapshot(); if (text) msg(text, 2.5);
}
const nextStage = st => { foot.stage = st; foot.stageT = 0; };

/* ---------- The stages ---------- */
function updateStage(dt) {
  const P = PARTS[part]; foot.stageT += dt; if (foot.stage !== 'won' && !foot.seated && !foot.still) foot.runT += dt; $('phaseName').textContent = P.title + ' · ' + fmtTime(foot.runT + run.deaths * P.medals.deathPenalty); if (foot.hintT > 0 && (foot.hintT -= dt) <= 0) $('hint').textContent = '';
  for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); } P.stage(dt);
}
function setUse(kind) { // show or hide the "press E" prompt
  if (kind === foot.useKind) return; foot.useKind = kind; const [big, small] = kind ? PARTS[part].uses[kind] : ['', '']; if (kind) setPrompt(big || ' ', (usingMouse ? 'Press E' : 'Tap USE') + (small ? ': ' + small : '')); else setPrompt(null); $('fbUse').classList.toggle('show', !!kind);
}
function useAction() { if (phase !== 'foot' || !foot.useKind) return; const kind = foot.useKind; setUse(null); PARTS[part].use(kind); }

/* ---------- Medals, and the end of the part ---------- */
const fmtTime = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, MEDALS = ['', 'Bronze', 'Silver', 'Gold'];
const loadBest = key => { try { return { medal: 0, time: 0, score: 0, ...JSON.parse(localStorage.getItem(pk(key)) || '{}') }; } catch (e) { return { medal: 0, time: 0, score: 0 }; } };
function showBest() { $('bestLine').innerHTML = Object.keys(PARTS).map(n => { const P = PARTS[n], b = P.best = loadBest(P.key), M = P.medals; return `<b>Part ${n}</b>: ` + (b.medal ? `best ${MEDALS[b.medal]} · ${fmtTime(b.time)} · ${(+b.score || 0).toLocaleString()} pts` : `Gold under ${fmtTime(M.gold)} with no deaths · Silver under ${fmtTime(M.silver)}`); }).join('<br>'); }
document.querySelectorAll('[data-diff]').forEach(b => b.addEventListener('click', () => showBest()));
function endPart(success) {
  phase = 'end'; document.exitPointerLock?.(); hideFootUI(); camera.fov = 70; camera.updateProjectionMatrix(); if (!success) run.deaths++; const P = PARTS[part], M = P.medals; let best = P.best;
  const time = foot.runT + run.deaths * M.deathPenalty, score = foot.score + (success ? Math.round(player.hp * GC.scoring.healthBonus) : 0), medal = !success ? 0 : time <= M.gold && run.deaths === 0 ? 3 : time <= M.silver ? 2 : 1; let newBest = false;
  if (medal && (medal > best.medal || (medal === best.medal && time < best.time))) { best = P.best = { medal, time: Math.floor(time), score }; newBest = true; try { localStorage.setItem(pk(P.key), JSON.stringify(best)); } catch (e) {} }
  $('endTitle').textContent = success ? `${MEDALS[medal]} medal` : 'Killed in action'; $('endTitle').style.color = ['', '#d9a066', '#d8dde3', '#f0c850'][medal] || ''; $('endText').textContent = success ? P.won + (newBest ? ' A new best!' : '') : P.dead[foot.checkpoint];
  const his = best.medal ? MEDALS[best.medal] + ' · ' + fmtTime(best.time) : '—', rows = success ? [[fmtTime(time), 'Time'], [run.deaths, 'Deaths (+' + M.deathPenalty + ' s each)'], [score.toLocaleString(), 'Score'], [foot.kills, 'Enemies hit'], [foot.shots ? Math.round(foot.hits / foot.shots * 100) + '%' : '—', 'Shots on target'], [his, 'Your best']] : [[fmtTime(time), 'Time so far'], [run.deaths, 'Deaths'], [foot.kills, 'Enemies hit'], [his, 'Your best']];
  $('endStats').innerHTML = rows.map(([b, t]) => `<div><b>${b}</b><span>${t}</span></div>`).join(''); $('endHistory').textContent = success ? P.history : ''; $('endHistory').classList.toggle('hide', !success); $('endNext').textContent = success ? `Gold: under ${fmtTime(M.gold)} with no deaths · Silver: under ${fmtTime(M.silver)}.` : 'Retrying keeps your time so far, plus ' + M.deathPenalty + ' seconds.';
  $('retryBtn').classList.toggle('hide', success); $('nextBtn').classList.toggle('hide', !success || !PARTS[part + 1]); $('nextBtn').textContent = P.next || ''; $('retryBtn').textContent = P.retry[foot.checkpoint] || 'Try again'; $('hud').classList.add('hide'); setSound(0, 0); $('fade').style.transition = 'opacity 1.2s'; $('fade').style.opacity = 0.4; campRecord(P.id, success, score, medal); show('end'); showBest();
}

/* ---------- Pause, restart, menu ---------- */
let pausedAt = 0;
function pauseGame() { prevPhase = phase; phase = 'paused'; pausedAt = performance.now(); show('pause'); setSound(0, 0); foot.trigger = false; if (document.pointerLockElement) document.exitPointerLock(); }
function resumeGame() { phase = prevPhase; show(null); }
function toMenu() { endStay = false; camera.fov = 70; camera.updateProjectionMatrix(); if (document.pointerLockElement) document.exitPointerLock(); clearSoldiers(); hideFootUI(); clearPools(); phNight('day'); ghShow(false); for (const f of gh.flares) scene.remove(f.m); gh.flares.length = 0; for (const b of gh.bombs) scene.remove(b.m); gh.bombs.length = 0; timers.length = groundFires.length = impacts.length = 0; for (const mg of mgs) mg.flash.material.opacity = 0; phase = 'menu'; mt = 0; part = 1; jumped = true; foot.stage = ''; foot.seated = false; PARTS[1].scene(); $('hud').classList.add('hide'); $('water').style.opacity = 0; setSound(0, 0); $('fade').style.opacity = 0; showBest(); show('menu'); }
$('startBtn').onclick = () => startWithFilm(1); $('part2Btn').onclick = () => startWithFilm(2); $('part3Btn').onclick = () => startWithFilm(3); $('nextBtn').onclick = () => startWithFilm(part + 1); $('againBtn').onclick = () => startWithFilm(part);
$('restartBtn').onclick = () => { show(null); if (foot.checkpoint !== PARTS[part].first) run.deaths++; startPart(foot.checkpoint); }; $('retryBtn').onclick = () => startPart(foot.checkpoint); $('resumeBtn').onclick = resumeGame; $('menuBtn').onclick = $('endMenuBtn').onclick = toMenu; $('pauseBtn').onclick = () => { if (isPlaying()) pauseGame(); };
const quality = CozyKit.autoQuality({ renderer, saveAs: 'ww2-pdh-quality', onChange() { setTimeout(showQuality); } }), QUALITY_NAMES = { auto: 'Auto', high: 'High', medium: 'Medium', low: 'Low' };
function showQuality() { const t = 'Picture: ' + QUALITY_NAMES[quality.picked] + (quality.picked === 'auto' ? ' (' + quality.level + ')' : ''); $('qualityBtn').textContent = t; $('qualityBtn2').textContent = t; }
function nextQuality() { const order = ['auto', 'high', 'medium', 'low']; quality.pick(order[(order.indexOf(quality.picked) + 1) % 4]); showQuality(); }
$('qualityBtn').onclick = nextQuality; $('qualityBtn2').onclick = nextQuality; showQuality();

/* ---------- The sounds of the rope climb, through the game's own sound ---------- */
const SN = { get ac() { return ac; } }, sndNoise = (dur, type, f, vol, wait = 0) => noise(dur, type, f, vol, wait), sndBlast = (vol, tone, rate = 1) => { if (WAR.blasts.length) warBlast(vol, tone, rate); else noise(1.6, 'lowpass', tone * 0.3 + 90, vol); };
//CLIMB_SOUND

/* ---------- Every frame ---------- */
let last = performance.now();
function frame(real) { // one step of the game (real = seconds since the last one; dt = the same, but stretched in slow motion)
  const opening = updateFilm(real), dt = filmTime(real); updateWar(real); updateAir(); pathBudget = COZY.pathsPerFrame; phOnes = 1;
  if (opening) { /* the film moves everything */ }
  else if (film.mode === 'outro') { film.mt = mt; film.clock = dt; filmGame.live(dt); updateOutro(real); }
  else if (phase === 'end' && endStay) { film.mt = mt; film.clock = dt; filmGame.live(dt); }
  else if (phase === 'menu' || phase === 'end') { mt += dt; const t = mt; camera.position.set(-16 + Math.sin(t / 23) * 6, 3 + Math.sin(t * 0.8) * 0.2, 92); camera.rotation.set(0.12, -0.2 + Math.sin(t / 17) * 0.05, Math.sin(t * 0.6) * 0.012); PARTS[part].idle(dt); updatePool(smokePool, dt); updatePool(glowPool, dt); }
  else if (phase !== 'paused') {
    mt += dt; shake = Math.max(0, shake - dt * 2); flashScore *= Math.exp(-dt * 8); if (phase === 'foot') quality.update(dt); const P = PARTS[part]; P.before(dt);
    if (phase === 'foot') { updateFoot(dt); if (phase === 'foot') { updateSoldiers(dt); updateNades(dt); } } else if (phase === 'footDead') { updateFootDead(dt); updateSoldiers(dt); }
    updateMGs(dt); updateImpacts(dt); P.update(dt); updateBullets(dt); updateFires(dt); updatePool(smokePool, dt); updatePool(glowPool, dt); if ((ambT -= dt) <= 0) { ambT = rand(1, 3); sndBoom(rand(0.03, 0.1), Math.random() < 0.3); } updateHUD(dt); // (the battle beyond)
  }
  iwUpdate(phase === 'paused' ? 0 : dt, jumped); phSiteUpdate(); jumped = false; for (const s of soldiers) if (!s.on && s.rope === undefined && s.drop === undefined && s.g.visible) iwShadeAdd(s.pos.x, s.pos.z, s.crouch ? 0.9 : 0.75, s.crouch ? 1.5 : 2.3); iwShadeDone();
}
function loop(now) { requestAnimationFrame(loop); if (!ready) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; frame(dt); camera.updateMatrixWorld(); renderer.render(scene, camera); drawOverlay(); }
//BOOT
setTimeout(() => iwLoadShapes(['pointe.glb', 'ww2weapons.glb']).then(() => {
  iwBuild(world); phSiteBuild(world); clBuild(world); phGuns(world); hands = { L: IG.hand_l, R: IG.hand_r }; inHands(rifleView, rifleFlash, IG.garand, [0, -0.1, -0.3], [0, -0.125, 0.1]); inHands(tommyView, tommyFlash, IG.thompson, [0, -0.07, -0.25], [0, -0.115, 0.06]);
  for (const n in PARTS) PARTS[n].build(world); ready = true; last = performance.now(); toMenu(); $('startBtn').disabled = false; $('startBtn').textContent = 'Part 1: The Cliff'; $('part2Btn').disabled = $('part3Btn').disabled = false;
}).catch(e => { $('startBtn').textContent = 'Could not load'; $('modelLine').textContent = 'The cliff could not be loaded: ' + e.message + '. Check your connection and reload the page.'; $('modelLine').classList.remove('hide'); console.error(e); }), 60);
requestAnimationFrame(loop);
