
/* =====================================================================
   THE FLAG IN THE TOWN SQUARE (Part 2): when the sniper is dead you take the flagpole in the square and hold it against one attack that comes
   from two sides, then you clear the town hall. You can't lose the part here: if they pull your flag down, you take it back.
   The rules of the flag itself are D-Day's (village_flag.js). Settings: CONFIG.town.flag (`on: false` = straight to the town hall)
   ===================================================================== */
const SQ_NORTH = [[-10.5, -240], [-9.2, -232], [-11, -236], [-9.3, -243], [9, -243], [10.8, -236], [9.2, -231], [10.6, -241]]; // where attackers wait out of sight: the two alleys beside the church
const SQ_SOUTH = [[-3.5, -128], [3.5, -124], [0, -132], [-1.5, -120], [4.5, -134], [-4.5, -136]];                             // ...and the main street you came up
const SQ_COVER = { north: [[5.5, -203.5], [9.5, -199.5], [18, -194.5], [25.5, -194.5], [-1, -194], [12, -199.5], [27.5, -200], [-1, -199]], south: [[8.5, -162], [19.5, -162], [4, -166], [13, -160], [6, -170], [15, -164]] }; // the first place they shoot from
const SQ_POSTS = [[11, -193], [5, -194], [14.5, -188], [6.5, -183], [17, -185]]; // where your squad holds
const sq = { group: 0, men: 0, late: 0, slot: 0 };
const sqLevel = () => flLevel(), sqMen = () => soldiers.filter(s => s.de && s.alive && s.role === 'attack');
function sqReset(cp) { // at every start of Part 2
  if (!FC.on) return; flagUse(); FL.ours = cp === 'hall'; FL.k = FL.ours ? 1 : 0; FL.said = {}; FL.near = 0; FL.block = FL.falling = FL.me = false; Object.assign(sq, { group: 0, men: 0, late: 0, slot: 0 });
}
function sqSupply() { foot.spare = Math.max(foot.spare, 48); foot.nades = Math.max(foot.nades, 2); player.hp = Math.max(player.hp, 60); } // a breather between two fights
function enterSquare(fromCheckpoint) { // the sniper is dead: on to the flag
  foot.stage = 'square'; foot.stageT = 0; foot.checkpoint = 'square'; $('hint').textContent = ''; sqSupply(); if (!fromCheckpoint) saved.square = snapshot();
  mark.on = true; mark.p.set(FL.x, 3, FL.z); mark.label = 'Flag'; callout("There's their flag, in the middle of the square. Let's get it down!", true, 'Sgt. Hollis');
}
function enterHall(fromCheckpoint) { // the attack is broken, or the flag is switched off
  foot.stage = 'hall'; foot.stageT = 0; if (FC.on) { foot.checkpoint = 'hall'; sqSupply(); if (!fromCheckpoint) saved.hall = snapshot(); }
  callout("The last of them are holed up in the town hall. Clear it out!", true, 'Sgt. Hollis'); mark.on = true; mark.p.copy(HALL_DOOR); mark.label = 'Town hall';
}
function sqGroup(n, side) { // n men start out from places you can't see; false = nowhere to hide just now
  const P = player.pos, all = side === 'north' ? SQ_NORTH : SQ_SOUTH, hid = all.filter(([x, z]) => !los(x, z, P.x, P.z) && Math.hypot(x - P.x, z - P.z) > 25);
  if (!hid.length && sq.late < 8) return false; sq.late = 0; const from = hid.length ? hid : all.slice().sort((a, b) => Math.hypot(b[0] - P.x, b[1] - P.z) - Math.hypot(a[0] - P.x, a[1] - P.z)).slice(0, 2);
  for (let k = 0; k < n; k++) {
    const [x0, z0] = from[k % from.length], x = x0 + (k >= from.length ? 1 : 0), z = z0 + (k >= from.length ? 1.2 : 0), c = SQ_COVER[side][sq.slot++ % SQ_COVER[side].length], s = addSoldier(true, 'attack', x, z, { yaw: side === 'north' ? 0 : Math.PI });
    let to = V(c[0], 0, c[1]); for (let r = 0; r < 12 && blocked(to.x, to.z, 0.4); r++) to = V(c[0] + rand(-2, 2), 0, c[1] + rand(-2, 2));
    s.alerted = true; s.dest = to; s.legs = [side === 'north' ? V(x < 0 ? -10 : 10, 0, -223.5) : V(rand(8, 10), 0, -151.5), to]; s.legT = 22; sq.men++;
  }
  return true;
}
function sqBreak() { for (const s of sqMen()) { s.role = 'leave'; s.legs = null; s.gbTo = null; s.path = null; s.stuckT = 0; s.fleeT = 25; s.dest = s.pos.z < FL.z ? V(s.pos.x < 0 ? -10 : 10, 0, -240) : V(0, 0, -122); } } // they give up and run
function updateSquare(dt) { // stages 'square' (take it) and 'sqhold' (hold it)
  flCount(dt); const d = Math.round(Math.hypot(player.pos.x - FL.x, player.pos.z - FL.z)), t = foot.stageT, block = `Clear the square: ${FL.near} German${FL.near === 1 ? '' : 's'} near the flag`;
  mark.on = d > 14; mark.p.set(FL.x, 3, FL.z); mark.label = 'Flag';
  if (foot.stage === 'square') {
    setObjective(FL.block ? block : FL.me ? 'Stay by the flag while it goes up' : `Take the flag in the square (${d} m)`);
    if (FL.block) flSay('block', "Can't raise it yet! There's still Krauts by the flag!"); else if (FL.me && FL.k > 0.02) flSay('raise', 'Get their rag down! Cover the pole!', 60);
    if (FL.k >= 1) {
      FL.ours = true; foot.stage = 'sqhold'; foot.stageT = 0; foot.score += FC.scoring.take; msg('The square is yours!', 2.5);
      soldiers.filter(s => !s.de && s.alive && s.role === 'follow').forEach((s, k) => { const p = SQ_POSTS[k % SQ_POSTS.length]; s.role = 'hold'; s.back = true; s.home.set(p[0], 0, p[1]); });
      callout("They'll want that back. Get behind something and watch the church!", true, 'Sgt. Hollis');
    }
    return;
  }
  const was = FL.ours, L = sqLevel(); if (FL.k >= 1) FL.ours = true; else if (FL.k <= 0) FL.ours = false;
  if (was && !FL.ours) { msg('They have taken the flag!', 3); callout("They've got the flag! Win it back!", true, 'Sgt. Hollis'); } else if (!was && FL.ours) msg('The flag is ours again!', 3);
  else if (FL.falling && FL.ours && FL.k < 0.85) flSay('falling', "They're at the flag! Get back to the pole!", 14);
  const n1 = Math.ceil(L.men / 3), n2 = Math.ceil((L.men - n1) / 2), sizes = [n1, n2, L.men - n1 - n2], at = [FC.warning, FC.warning + 24, FC.warning + 48];
  if (sq.group < 3 && t > at[sq.group]) { // three small groups: the church, the main street, the church again
    if (sqGroup(sizes[sq.group], sq.group === 1 ? 'south' : 'north')) { sq.group++; if (sq.group === 1) { germanShout('Angriff! Vorwärts!'); callout('Here they come, both sides of the church!', true, 'Cpl. Duarte'); } else callout(sq.group === 2 ? 'Behind us! They are coming up the main street!' : 'More of them by the church!', true, sq.group === 2 ? 'Sgt. Hollis' : 'Cpl. Duarte'); }
    else sq.late += dt;
  }
  const left = Math.max(0, Math.ceil(FC.seconds - t)), alive = sqMen().length;
  if (FL.ours && !FL.near && sq.group === 3 && (!left || (t > at[2] + 12 && alive <= (L.men > 6 ? 2 : 1)))) {
    sqBreak(); FL.k = 1; foot.score += FC.scoring.hold; msg('The square is held!', 3); germanShout('Zurück! Alles zurück!');
    for (const s of soldiers) if (s.back && s.alive) s.role = 'follow';
    enterHall(false); return;
  }
  setObjective(FL.block ? block : !FL.ours ? `Win back the flag (${d} m)` : FL.falling ? `Get back to the flag (${d} m)!` : left ? `Hold the square: ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Clear the last of them out of the square');
}
