/* =====================================================================
   HOLDING THE COMMAND POST (Part 3): once you have the bazooka the Germans try to take the post back, in three small groups from different sides.
   Then the tanks come, as before. You can't fail by losing the post: if they stand there without you it turns German, and you take it back.
   The rules of who holds it are D-Day's flag rules (village_flag.js) without a flag. Settings: CONFIG.xmas.post (`on: false` = from the door straight to the tanks)
   ===================================================================== */
const CPH_WAYS = [ // from: where they wait out of sight · legs: the way in · to: the first place they shoot from
  { from: [[-50, 1], [-47, 0], [-58, 6], [-30, 0], [-57, 9], [-28, -2]], call: ['Here they come! The lane across the street!', 'Pvt. Russo'],
    way: x => x < -54 ? [] : [x < -40 ? [-41.5, 1] : [-36.5, 1]], to: x => x < -54 ? [[-59, 12.8], [-56.5, 12.8]] : x < -40 ? [[-42.4, 7.5], [-42.3, 12.5]] : [[-35.6, 9], [-35.7, 12.8]] },
  { from: [[-4, 17], [-5, 19], [-3, 15.5], [-6, 16.5], [-2, 18]], call: ["More of 'em! Down the street, by the burning barn!", 'Sgt. Novak'],
    way: () => [[-7, 22.5]], to: () => [[-22.4, 20.3], [-13, 21], [-26, 15.6], [-18, 19]] },
  { from: [[-46, 39], [-43, 38.5], [-40, 39], [-45, 41], [-42, 41]], call: ["Behind us! They're in the back gardens!", 'Pvt. Hale'],
    way: x => [x < -43.5 ? [-50, 37] : [-35.8, 38]], to: x => x < -43.5 ? [[-49.8, 29.5], [-51, 32]] : [[-35.6, 31], [-35.8, 34]] },
];
const CPH_POSTS = [[-35, 24.6], [-45.2, 25.2], [-39, 25.4]]; // where Novak, Russo and Hale hold
const cph = { group: 0, late: 0, last: 0 };
const cphMen = () => soldiers.filter(s => s.de && s.alive && s.role === 'attack');
function cphStart(fromCheckpoint) { // you have the bazooka
  FL.ours = true; FL.k = 1; FL.said = {}; FL.near = 0; FL.block = FL.falling = FL.me = false; Object.assign(cph, { group: 0, late: 0, last: 0 });
  giveBazooka(CX.rockets); selectWeapon('garand', true); foot.nades = Math.max(foot.nades, 2);
  if (!fromCheckpoint) checkpoint('cphold', 'Hold the command post');
  soldiers.filter(s => s.name && s.alive).forEach((s, k) => { const p = CPH_POSTS[k % 3]; s.role = 'hold'; s.home.set(p[0], 0, p[1]); if (fromCheckpoint) s.pos.copy(s.home); });
  callout("Here's your bazooka. Save the rockets, there's tanks coming. But first they want this place back. Hold the door!", true, 'Sgt. Novak');
  setHint('Stay near the command post. If they take it, clear them out and stand there to win it back.', 9);
}
function cphGroup(n, W) { // n men start out from places you can't see; false = nowhere to hide just now
  const P = player.pos, far = ([x, z]) => Math.hypot(x - P.x, z - P.z), hid = W.from.filter(([x, z]) => !los(x, z, P.x, P.z) && far([x, z]) > 14);
  if (!hid.length && cph.late < 8) return false; cph.late = 0; const from = hid.length ? hid : W.from.slice().sort((a, b) => far(b) - far(a)).slice(0, 2);
  for (let k = 0; k < n; k++) {
    const e = from[k % from.length], i = Math.floor(k / from.length), x = e[0] + i * 1.1, z = e[1] - i * 0.8, T = W.to(e[0]), c = T[(k + i) % T.length], s = deW('attack', x, z, { yaw: Math.atan2(x - FL.x, z - FL.z) });
    let to = V(c[0], 0, c[1]); for (let r = 0; r < 12 && blocked(to.x, to.z, 0.4); r++) to = V(c[0] + rand(-1.5, 1.5), 0, c[1] + rand(-1.5, 1.5));
    s.alerted = true; s.dest = to; s.legs = [...W.way(e[0]).map(p => V(p[0], 0, p[1])), to]; s.legT = 22; s.from = V(x, 0, z);
  }
  return true;
}
function cphTanks() { // the post is held (or the fight is switched off): on to the woods line
  giveBazooka(CX.rockets);
  callout(CPH.on ? "That'll do! Tanks coming across the field! Get in the woods line and let them go past you, then hit 'em in the side. Go!" : "Take the bazooka, Hale's got the other. Tanks are coming across the field. Get in the woods line and let them go past you, then hit 'em in the side. Go!", true, 'Sgt. Novak');
  checkpoint('tanks', 'Let them pass'); later(1, startTanksSection);
  setHint('Q / SWAP switches weapons. Wait for a tank to pass you, then hit it in the side or the back.', 9);
}
function updatePost(dt) { // stage 'cphold'
  const was = FL.ours, L = flLevel(), t = foot.stageT; flCount(dt); if (FL.k >= 1) FL.ours = true; else if (FL.k <= 0) FL.ours = false;
  const d = Math.round(Math.hypot(player.pos.x - FL.x, player.pos.z - FL.z)); mark.on = d > 12; mark.p.set(CP_SPOT.x, 1.5, CP_SPOT.z); mark.label = 'Command post';
  if (was && !FL.ours) { msg('They have taken the command post!', 3); callout("They've got the CP! Win it back!", true, 'Sgt. Novak'); } else if (!was && FL.ours) msg('The command post is ours again!', 3);
  else if (FL.falling && FL.ours && FL.k < 0.85) flSay('falling', "They're at the door! Get back to the CP!", 14);
  const n1 = Math.ceil(L.men / 3), n2 = Math.ceil((L.men - n1) / 2), sizes = [n1, n2, L.men - n1 - n2], alive = cphMen().length, all = cph.group === 3;
  if (!all && (t > cph.last + (cph.group ? CPH.gap : CPH.warning) || (cph.group && !alive && t > cph.last + 4))) { // the next group: after a while, or as soon as the last one is beaten
    const W = CPH_WAYS[cph.group]; if (cphGroup(sizes[cph.group], W)) { cph.group++; cph.last = t; if (cph.group === 1) germanShout('Angriff! Vorwärts!'); callout(W.call[0], true, W.call[1]); } else cph.late += dt;
  }
  const left = Math.max(0, Math.ceil(CPH.seconds - t));
  if (FL.ours && !FL.near && all && (!left || (t > cph.last + 5 && alive <= (L.men > 6 ? 1 : 0)))) {
    for (const s of cphMen()) { s.role = 'leave'; s.legs = null; s.path = null; s.stuckT = 0; s.fleeT = 20; s.dest = s.from.clone(); }
    foot.score += CPH.score; msg('The command post is held!', 3); germanShout('Zurück! Alles zurück!'); cphTanks(); return;
  }
  setObjective(FL.block ? `Clear the command post: ${FL.near} German${FL.near === 1 ? '' : 's'} close by` : !FL.ours ? (FL.me ? 'Stay here to win it back' : `Win back the command post (${d} m)`) : FL.falling ? `Get back to the command post (${d} m)!` : left && !(all && alive) ? 'Hold the command post' : `Hold the command post: ${alive} left`);
}

