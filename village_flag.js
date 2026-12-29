/* =====================================================================
   THE CROSSROADS FLAG in the D-Day village. Stand by the flagpole to bring their flag down and send yours up; a German close by stops you.
   During the dawn attack they run for the flag, and if they hold it without you it slowly turns. You need the flag to win at dawn.
   Settings: CONFIG.flag. (Their flag is the plain black, white and red one.)
   ===================================================================== */
const FC = CONFIG.flag, FL = { k: 0, ours: false, x: VX + 1, z: VZ + 1, G: null, cloth: [], name: 'CROSSROADS', who: 'Sgt. Barnes', near: 0, block: false, falling: false, said: {}, over: 0, t: 0 }; // k: 0 = German flag at the top, 1 = yours
const flLevel = () => [FC.easy, FC.normal, FC.hard][DIFF.n] || FC.normal;
if (FC.on) gridRect(FL.x, FL.z, 0.5, 0.5, 2);
function flagCloth(kind) { // painted flags
  const c = document.createElement('canvas'); c.width = 190; c.height = 100; const g = c.getContext('2d');
  if (kind === 'de') { ['#17171a', '#d8d3c6', '#a3231f'].forEach((q, i) => { g.fillStyle = q; g.fillRect(0, i * 33.4, 190, 34); }); } else {
    for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#e6e0d2' : '#a82a30'; g.fillRect(0, i * 100 / 13, 190, 100 / 13 + 1); }
    g.fillStyle = '#26335c'; g.fillRect(0, 0, 76, 54); g.fillStyle = '#eee9dc'; for (let r = 0; r < 6; r++) for (let q = 0; q < 8; q++) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, s = k % 2 ? 1.2 : 3; g.lineTo(5.5 + q * 9.3 + Math.cos(a) * s, 5 + r * 8.8 + Math.sin(a) * s); } g.fill(); } } // (48 stars, as it was in 1944)
  return new THREE.CanvasTexture(c);
}
function flagBuild(home) {
  FL.cloth = []; const G = FL.G = new THREE.Group(); G.position.set(FL.x, groundY(FL.x, FL.z), FL.z); home.add(G);
  const post = new THREE.Mesh(mergeColored([[tf(new THREE.CylinderGeometry(0.05, 0.08, 8.6, 8), 0, 4.3, 0), '#8d8a80'], [tf(new THREE.SphereGeometry(0.12, 8, 6), 0, 8.65, 0), '#a08a4a'], [tf(new THREE.CylinderGeometry(0.75, 0.85, 0.35, 8), 0, 0.17, 0), '#7f7869'], [tf(new THREE.CylinderGeometry(0.45, 0.52, 0.4, 8), 0, 0.5, 0), '#8d8675']]), new THREE.MeshLambertMaterial({ vertexColors: true })); post.userData.painted = true; G.add(post);
  for (const kind of ['de', 'us']) { const map = flagCloth(kind), m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.35, 10, 3).translate(1.3, 0, 0), new THREE.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.16, side: THREE.DoubleSide })); m.userData.painted = true; m.frustumCulled = false; m.rotation.y = 0.5; m.userData.rest = m.geometry.attributes.position.array.slice(); G.add(m); FL.cloth.push(m); }
}
const FL_SETS = {}; // (one flagpole on each map that has one)
function flagUse(map) { const S = map === 'beach' ? { x: BH_AT[0], z: BH_AT[1], name: 'BLUFF', who: 'Sgt. Novak' } : { x: VX + 1, z: VZ + 1, name: 'CROSSROADS', who: 'Sgt. Barnes' }; Object.assign(FL, S); if (FL_SETS[map]) Object.assign(FL, FL_SETS[map]); else { flagBuild(map === 'beach' ? beachGroup : scene); FL_SETS[map] = { G: FL.G, cloth: FL.cloth }; } FL.G.position.y = groundY(FL.x, FL.z); }
const flOnMap = () => FC.on && (mapMode === 'normandy' || (mapMode === 'beach' && BH.on));
function flagReset(stage) { if (!FC.on) return; FL.ours = stage === 'hold'; FL.k = FL.ours ? 1 : 0; FL.said = {}; FL.over = 0; FL.near = 0; FL.block = FL.falling = false; flagUse('normandy'); }
function flSay(key, text, wait = 25) { if (mt - (FL.said[key] ?? -99) < wait) return; FL.said[key] = mt; callout(text, true, FL.who); }
function flCount(dt) { // who is near the pole, and which way the flag moves
  const R = FC.radius, me = Math.hypot(player.pos.x - FL.x, player.pos.z - FL.z) < R && !player.dead; let de = 0, us = 0;
  for (const s of soldiers) if (s.alive && s.role !== 'flee' && Math.hypot(s.pos.x - FL.x, s.pos.z - FL.z) < R) { if (s.de) de++; else if (s.found) us++; }
  const L = flLevel(), was = FL.k; FL.near = de; FL.me = me; FL.block = me && de > 0;
  if (me && !de) FL.k += dt / FC.take * (1 + Math.min(4, us) * FC.mateHelp); else if (!me && de) FL.k -= dt / L.lose * Math.min(1.6, 0.7 + de * 0.3) * (us ? 0.75 : 1); else if (!me && !de) FL.k += (FL.ours ? 1 : -1) * dt / 40; // (left alone, it drifts back to whoever holds it)
  FL.k = clamp(FL.k, 0, 1); FL.falling = FL.k < was;
}
function flagAssault(dt) { // taking the crossroads; false = the old way
  if (!FC.on) return false; flCount(dt); const d = Math.round(Math.hypot(player.pos.x - FL.x, player.pos.z - FL.z));
  setObjective(FL.block ? `Clear the crossroads: ${FL.near} German${FL.near === 1 ? '' : 's'} near the flag` : FL.me ? 'Stay by the flag while it goes up' : d > 90 ? `Take the crossroads in the village (${d} m)` : `Get to the flag at the crossroads (${d} m)`);
  if (FL.block) flSay('block', "Can't raise it yet! There's still Krauts by the flag!"); else if (FL.me && FL.k > 0.02) flSay('raise', 'Get their rag down! Cover the pole!', 60);
  if (FL.k >= 1) { FL.ours = true; nextStage(); } return true;
}
function flagTaken() { // the ones who are left give up the village
  if (!FC.on) return; let n = 0; for (const s of soldiers) if (s.de && s.alive && (s.role === 'defend' || s.role === 'mg') && Math.hypot(s.pos.x - VX, s.pos.z - VZ) < 140) { s.role = 'flee'; s.gbTo = null; s.path = null; s.burst = 0; s.stuckT = 0; s.fleeT = 40; const north = Math.abs(s.pos.z - VZ) > Math.abs(s.pos.x - VX) && s.pos.z < VZ; s.dest = north ? V(VX, 0, VZ - 150) : V(VX + 150, 0, VZ); n++; } if (n) germanShout('Zurück! Alles zurück!');
}
function flagHold(dt, left) { // the dawn defence; false = the old way
  if (!FC.on) return false; const was = FL.ours; flCount(dt); if (FL.k >= 1) FL.ours = true; else if (FL.k <= 0) FL.ours = false;
  if (was && !FL.ours) { msg('They have taken the flag!', 3); callout("They've got the crossroads! We have to win it back!", true, 'Sgt. Barnes'); } else if (!was && FL.ours) { msg('The flag is ours again!', 3); }
  else if (FL.falling && FL.ours && FL.k < 0.85) flSay('falling', "They're at the flag! Get back to the pole!", 14);
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, d = Math.round(Math.hypot(player.pos.x - FL.x, player.pos.z - FL.z));
  if (!left && !FL.ours) { FL.over += dt; if (FL.over > FC.lastChance) { endGround(false); $('endTitle').textContent = 'The crossroads was lost'; $('endText').textContent = 'Dawn breaks with the German flag over the crossroads. The squad slips away into the hedgerows to try again.'; return true; } }
  setObjective(FL.block ? `Clear the crossroads: ${FL.near} German${FL.near === 1 ? '' : 's'} near the flag` + (left ? ` (dawn in ${clock})` : '') : !FL.ours ? (left ? `Win back the flag (${d} m), dawn in ${clock}` : `Last chance: win back the flag! ${Math.ceil(FC.lastChance - FL.over)} s`) : FL.falling ? `Get back to the flag (${d} m)!` : `Hold the crossroads until dawn: ${clock}`);
  return true;
}
const flagBlocksWin = () => FC.on && (!FL.ours || FL.near > 0);
function flagMove(s, dt) { // true while he is running: away from the village, or in short rushes toward the flag
  if (!flOnMap()) return false;
  if (s.role === 'flee') { s.crouch = false; moveSoldier(s, s.dest.x, s.dest.z, 4.2, dt, true); if ((s.fleeT -= dt) < 0 || s.pos.distanceTo(s.dest) < 4 || (Math.hypot(player.pos.x - s.pos.x, player.pos.z - s.pos.z) > 70 && !inView(s.pos))) s.left = true; return true; }
  if (s.role !== 'attack' || (foot.stage !== 'hold' && foot.stage !== 'bhold')) return false; if (s.legs && bhRun(s, dt)) return true; const L = flLevel();
  if (s.rushT === undefined) { s.rushT = -rand(0.8, 1.2) * L.wait; s.goal = null; }
  if (s.rushT < 0) { if ((s.rushT += dt) < 0) return false; s.rushT = -0.5; // time for the next rush?
    if (Math.hypot(s.pos.x - FL.x, s.pos.z - FL.z) < FC.radius - 1.5 || soldiers.filter(o => o.alive && o.rushT > 0).length >= L.rush) return false;
    for (let k = 0; k < 12 && !s.goal; k++) { const a = Math.atan2(s.pos.x - FL.x, s.pos.z - FL.z) + rand(-1, 1), r = rand(3.5, FC.radius - 3), x = FL.x + Math.sin(a) * r, z = FL.z + Math.cos(a) * r; if (!blocked(x, z, 0.5)) s.goal = V(x, 0, z); }
    if (!s.goal) return false; s.rushT = rand(4, 6); s.stuckT = 0; s.path = null; s.dest = s.goal; }
  s.crouch = false; moveSoldier(s, s.goal.x, s.goal.z, 3.8, dt, true); s.rushT -= dt; if (s.pos.distanceTo(s.goal) < 0.8) s.rushT = 0;
  if (s.rushT <= 0) { s.rushT = -rand(2.5, 4.5); s.goal = null; s.path = null; s.fireT = Math.max(s.fireT, rand(0.7, 1.3)); } return true;
}
let flBar = null;
function flagTick(dt) { // the cloth, and the bar at the top of the screen
  if (!FC.on) return; bhPoints(); for (let i = soldiers.length - 1; i >= 0; i--) if (soldiers[i].left) { scene.remove(soldiers[i].g); soldiers.splice(i, 1); } // (men who got away)
  const show = flOnMap() && phase === 'foot' && (foot.stage === 'hold' || foot.stage === 'crest' || foot.stage === 'bhold' || (foot.stage === 'assault' && Math.hypot(player.pos.x - FL.x, player.pos.z - FL.z) < 95));
  if (!flBar) { flBar = document.createElement('div'); flBar.id = 'flagbar'; flBar.innerHTML = '<b></b><div><i></i></div>'; $('hud').append(flBar); }
  flBar.style.display = show ? 'block' : 'none'; if (show) { const w = Math.round(FL.k * 100) + '%', t = FL.block ? 'GERMANS AT THE FLAG' : FL.falling && FL.k > 0 ? 'LOSING THE FLAG' : FL.me && FL.k < 1 ? 'RAISING YOUR FLAG' : FL.ours ? FL.name + ': YOURS' : FL.name + ': GERMAN', i = flBar.querySelector('i'), b = flBar.querySelector('b'); if (i.style.width !== w) i.style.width = w; if (b.textContent !== t) b.textContent = t; flBar.className = FL.block || (FL.falling && FL.ours) ? 'bad' : ''; }
  if (!FL.G || !flOnMap() || Math.hypot(camera.position.x - FL.x, camera.position.z - FL.z) > 160) return; FL.t += dt; const up = Math.abs(FL.k * 2 - 1);
  FL.cloth.forEach((m, n) => { m.visible = n ? FL.k >= 0.5 : FL.k < 0.5; if (!m.visible) return; m.position.y = 1.7 + 6.05 * up; const p = m.geometry.attributes.position, r = m.userData.rest;
    for (let i = 0; i < p.count; i++) { const x = r[i * 3], q = x / 2.5; p.setZ(i, Math.sin(x * 2.6 - FL.t * 5) * 0.2 * q + Math.sin(x * 5.1 - FL.t * 8 + r[i * 3 + 1]) * 0.05 * q); p.setY(i, r[i * 3 + 1] - q * q * 0.28); } p.needsUpdate = true; m.geometry.computeVertexNormals(); });
}
