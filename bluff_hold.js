/* =====================================================================
   HOLDING THE BLUFF at Omaha: after the bunker you climb to a German lookout post on top, take its flag, and hold it against one
   counterattack while more Americans come up behind you. The flag follows the same rules as the one in the village (village_flag.js).
   The other points on the way up (shingle, wire, bunker) can't be lost. Settings: CONFIG.beach.hold
   ===================================================================== */
const BH = BC.hold, BH_ON = () => BH.on && FC.on, BH_AT = [-72, -284], BH_START = [-68, -250];
const BH_WALLS = [['stone', -92, -303, 6, 2], ['stone', -76, -305, 6, 2], ['stone', -58, -303, 6, 2], ['logs', -44, -298, 4, 2], ['stone', -98, -291, 2, 6]]; // what the attackers stop behind
const BH_POST = [['bags', -79, -290, 6, 2], ['bags', -65, -290, 6, 2], ['bags', -85, -283, 2, 6], ['bags', -59, -283, 2, 6], ['crates', -71, -293, 2, 2]]; // your cover round the flag
const BH_GAP = [-69, -265, 4, 4.5], bhGap = (x, z) => BH_ON() && Math.abs(x - BH_GAP[0]) < BH_GAP[2] && Math.abs(z - BH_GAP[1]) < BH_GAP[3]; // an opening in the brambles at the head of the path (they used to close off the top)
const bh = { men: 0, second: false, help: 0, over: 0 };
function bhBuild() { // called once, while the beach is being made
  if (!BH_ON()) return; const parts = []; gridSet(BH_GAP[0], BH_GAP[1], BH_GAP[2] - 1, BH_GAP[3] - 1, 0);
  for (const [kind, x, z, w, d] of [...BH_WALLS, ...BH_POST]) { const y = Math.min(beachGround(x - w / 3, z - d / 3), beachGround(x + w / 3, z + d / 3)); gridRect(x, z, w / 2 - 0.1, d / 2 - 0.1, 2); for (const [g, c] of coverParts(kind, w, d)) parts.push([g.translate(x, y - 0.08, z), c]); }
  beachGroup.add(new THREE.Mesh(mergeColored(parts), tColorMat)); gridRect(BH_AT[0], BH_AT[1], 0.5, 0.5, 2);
  routeKit(beachGroup, { low: 2, y: beachGround, earth: '#6f664a', grass: '#4d5a33' }).wall('hedge', [-134, -316], [-104, -317]).wall('hedge', [-96, -317], [-78, -318]).wall('hedge', [-70, -318], [-50, -317]).wall('hedge', [-42, -317], [-14, -314]).wall('hedge', [-116, -312], [-117, -298]).done();
}
function toCrest(fromCheckpoint) { // the bunker is gone: up to the top
  foot.stage = 'crest'; foot.stageT = 0; foot.checkpoint = 'crest'; flagUse('beach'); FL.k = 0; FL.ours = false; FL.said = {}; FL.over = 0; Object.assign(bh, { men: 0, second: false, help: 0 });
  foot.nades = Math.max(foot.nades, 3); resupply(3); mark.on = true; mark.p.set(FL.x, beachGround(FL.x, FL.z) + 2, FL.z); mark.label = 'Lookout post';
  if (fromCheckpoint) for (let k = 0; k < 3; k++) { const s = addSoldier(false, 'follow', player.pos.x + 2 - k * 2, player.pos.z + 3, { yaw: Math.PI, name: ['Pvt. Ellis', 'Cpl. Moreno', 'Pvt. Hayes'][k], slot: k }); s.found = true; }
  setTimeout(() => { if (phase === 'foot' && foot.stage === 'crest') callout("There's a lookout post on top, with their flag on it. Let's go take it!", true, 'Sgt. Novak'); }, fromCheckpoint ? 600 : 3200);
}
function bhWave(n, side) { // Germans come through the gaps in the hedgerow
  const from = side ? [[-128, -304], [-127, -309]] : [[-110, -326], [-87, -327], [-60, -326]], gaps = side ? [[-117, -293]] : [[-100, -317], [-74, -318], [-46, -317]], walls = side ? [[-101, -291], [-94, -305]] : BH_WALLS.slice(0, 4).map(w => [w[1], w[2] - 2.6]);
  for (let k = 0; k < n; k++) { const g = from[k % from.length], q = gaps[k % gaps.length], w = walls[k % walls.length], s = addSoldier(true, 'attack', g[0] + rand(-1.5, 1.5), g[1] - Math.floor(k / from.length) * 3, { yaw: side ? Math.PI / 2 : 0, dest: V(w[0] + (side ? 0 : (k % 2 ? 1.6 : -1.6)), 0, w[1] + (side ? (k % 2 ? 1.5 : -1.5) : 0)) }); s.alerted = true; s.legs = [V(q[0] + rand(-1, 1), 0, q[1]), s.dest]; s.legT = 16; bh.men++; }
}
function bhHelp(n) { // more Americans up the path from the beach
  for (let k = 0; k < n; k++) { const s = addSoldier(false, 'hold', BH_START[0] + rand(-3, 3), BH_START[1] + k * 2.5, { yaw: Math.PI }); s.found = true; const a = bh.help++; s.home.set(FL.x + [-8, 7, -3, 10, -11, 3][a % 6], 0, FL.z + [-3, -3, -3, 3, 5, 6][a % 6]); }
}
function updateCrest(dt) { // climbing up, taking the flag, holding it
  flCount(dt); const d = Math.round(Math.hypot(player.pos.x - FL.x, player.pos.z - FL.z));
  if (foot.stage === 'crest') {
    setObjective(FL.block ? `Clear the lookout post: ${FL.near} German${FL.near === 1 ? '' : 's'} near the flag` : FL.me ? 'Stay by the flag while it goes up' : `Get to the lookout post on top of the bluff: ${d} m`);
    if (FL.k >= 1) {
      FL.ours = true; foot.stage = 'bhold'; foot.stageT = 0; mark.on = false; msg('The bluff is yours!', 2.5);
      soldiers.filter(s => !s.de && s.alive && s.found).forEach((s, k) => { s.role = 'hold'; s.home.set(FL.x + [-9, 9, 1][k % 3], 0, FL.z + [-3, -3, -5][k % 3]); });
      for (const s of soldiers) if (s.de && s.alive && s.role === 'defend' && Math.hypot(s.pos.x - FL.x, s.pos.z - FL.z) < 60) { s.role = 'flee'; s.stuckT = 0; s.path = null; s.fleeT = 25; s.dest = V(-74, 0, -340); }
      setTimeout(() => { if (phase === 'foot' && foot.stage === 'bhold') callout("They're forming up behind that hedgerow! Get down behind the sandbags!", true, 'Sgt. Novak'); }, 1200);
    } return;
  }
  const was = FL.ours; if (FL.k >= 1) FL.ours = true; else if (FL.k <= 0) FL.ours = false;
  if (was && !FL.ours) { msg('They have taken the flag!', 3); callout('They took the post! Throw them off this bluff!', true, 'Sgt. Novak'); } else if (!was && FL.ours) msg('The flag is ours again!', 3); else if (FL.falling && FL.ours && FL.k < 0.85) flSay('falling', "They're at the flag! Get back to the post!", 14);
  const N = [BH.easy, BH.normal, BH.hard][DIFF.n] || BH.normal, first = Math.ceil(N * 0.6), t = foot.stageT;
  if (!bh.men && t > BH.warning) { bhWave(first, false); germanShout('Angriff! Vorwärts!'); }
  if (!bh.second && t > BH.warning + 14) { bh.second = true; bhWave(N - first, true); callout('More of them on the left!', true, 'Sgt. Novak'); }
  if (bh.help < 3 && t > BH.seconds * 0.5) { bhHelp(3); callout("We're coming up! Hold on up there!", true, 'Men from the beach'); }
  const left = Math.max(0, Math.ceil(BH.seconds - t)), alive = soldiers.some(s => s.de && s.alive && s.role === 'attack');
  if (FL.ours && !FL.near && (!left || (bh.second && !alive))) {
    foot.stage = 'done'; foot.stageT = 0; foot.score += BH.score; bhHelp(3); for (const s of soldiers) if (s.de && s.alive && s.role === 'attack') { s.role = 'flee'; s.stuckT = 0; s.path = null; s.fleeT = 25; s.dest = V(-74, 0, -340); }
    msg('The bluff is held!', 3); callout("They're pulling back! We're off this beach, boys. We're off this damn beach!", true, 'Sgt. Novak'); return;
  }
  if (!left && !FL.ours && (FL.over += dt) > FC.lastChance) { endBeach(false); $('endTitle').textContent = 'The bluff was lost'; $('endText').textContent = 'The Germans hold the lookout post again, and your men are pushed back down to the bunker.'; return; }
  setObjective(FL.block ? `Clear the lookout post: ${FL.near} German${FL.near === 1 ? '' : 's'} near the flag` : !FL.ours ? (left ? `Win back the flag: ${d} m` : `Last chance: win back the flag! ${Math.ceil(FC.lastChance - FL.over)} s`) : FL.falling ? `Get back to the flag: ${d} m!` : left ? `Hold the bluff: 0:${String(left).padStart(2, '0')}` : 'Clear the last of them off the bluff');
}
function bhRun(s, dt) { // out through the gap and up to the first wall, without stopping to shoot in the open
  if (!s.legs || !s.legs.length || (s.legT -= dt) < 0) { s.legs = null; return false; }
  const p = s.legs[0]; s.crouch = false; moveSoldier(s, p.x, p.z, 4, dt, true); if (s.pos.distanceTo(p) < 1) { s.legs.shift(); s.path = null; if (!s.legs.length) { s.rushT = -rand(0.3, 0.7) * flLevel().wait; s.goal = null; s.fireT = rand(0.6, 1.4); } } return true;
}
let bhBar = null;
function bhPoints() { // the three points on the way up, at the top of the screen
  if (!BH_ON()) return; const at = { beach: 0, shingle: 1, bluff: 2 }[foot.stage], show = mapMode === 'beach' && phase === 'foot' && at !== undefined;
  if (!bhBar) { bhBar = document.createElement('div'); bhBar.id = 'points'; bhBar.innerHTML = ['Shingle', 'Wire', 'Bunker'].map(n => `<span>${n}</span>`).join(''); $('hud').append(bhBar); }
  bhBar.style.display = show ? 'flex' : 'none'; if (show && bhBar.at !== at) { bhBar.at = at; [...bhBar.children].forEach((c, i) => { c.className = i < at ? 'won' : i === at ? 'next' : ''; }); }
}
