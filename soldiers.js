function updateSoldiers(dt) {
  germanLineT -= dt; flareCool -= dt;
  const pdist = s => Math.hypot(player.pos.x - s.pos.x, player.pos.z - s.pos.z);
  for (const s of soldiers) {
    if (!s.alive) { if (s.elev > 0 && !s.boat) s.elev = Math.max(0, s.elev - dt * 9); // a man shot at a window falls into the street
      if (!s.gone) { if (s.boat) { s.pos.x = s.boat.x + s.seat.x; s.pos.z = s.boat.z + s.seat.z; } animateSoldier(s, dt); } continue; }
    if (s.role === 'boat') { // riding in a boat, heads down
      s.pos.x = s.boat.x + s.seat.x; s.pos.z = s.boat.z + s.seat.z; s.yaw = Math.PI; s.crouch = true; s.moving = 0;
      animateSoldier(s, dt); continue;
    }
    if ((s.thinkT -= dt) <= 0) { s.thinkT = 0.25; if (s.de) thinkGerman(s); else thinkAlly(s); }
    s.moving = 0;
    if (s.de) {
      if (s.role === 'flee') {
        moveSoldier(s, s.pos.x, s.pos.z - 60, 4.6, dt, true);
        if (s.pos.z < -320 || s.stuckT > 4) { s.alive = false; s.gone = true; s.g.visible = false; continue; }
      } else if (s.role === 'crew') { // manning a machine gun (its fire is handled with the guns)
        s.crouch = true; s.yaw += (s.homeYaw - s.yaw) * Math.min(1, dt);
      } else if (s.role === 'advance') { // rushing toward you in short dashes, firing from cover in between
        if (s.waitT > 0) { s.waitT -= dt; s.crouch = true; if (s.target && s.seen) fightBack(s, dt); }
        else {
          const w = s.wps[s.wi];
          if (!w) { s.role = 'defend'; s.home.copy(s.pos); }
          else {
            moveSoldier(s, w.x, w.z, 4, dt, false); s.crouch = false;
            if (Math.hypot(w.x - s.pos.x, w.z - s.pos.z) < 0.7 || s.stuckT > 2) { s.wi++; s.stuckT = 0; s.waitT = rand(1.5, 3.5); }
          }
        }
      } else if (s.target && s.seen) fightBack(s, dt, true);
      else if (!s.target) { s.yaw += (s.homeYaw - s.yaw) * Math.min(1, dt); s.crouch = s.alerted && !s.elev; }
    } else if (s.role === 'follow') { // your squad: follow you, spread out behind
      const a = foot.yaw + (s.slot - 1) * 0.6, r = 3.5 + (s.slot % 2) * 2; // (sin yaw, cos yaw) points behind you
      const tx = player.pos.x + Math.sin(a) * r, tz = player.pos.z + Math.cos(a) * r;
      const d = Math.hypot(tx - s.pos.x, tz - s.pos.z), far = pdist(s);
      if (d > 1.5 && !(s.seen && far < 14)) moveSoldier(s, tx, tz, far > 20 ? 5.5 : 3.6, dt, !inView(s.pos) || far > 30);
      s.crouch = s.seen || (foot.crouch && s.moving === 0);
    } else if (s.role === 'hold') { // other soldiers: go to their spot and fight from there
      if (s.pos.distanceTo(s.home) > 0.6) moveSoldier(s, s.home.x, s.home.z, 4.5, dt, true);
      s.crouch = s.pos.distanceTo(s.home) <= 0.6;
    } else s.crouch = true;
    if (!s.de && s.target && s.seen && s.target.alive) {
      if (s.moving === 0) { const tp = tpos(s.target); faceTo(s, tp.x, tp.z); }
      if ((s.fireT -= dt) <= 0) { s.fireT = rand(1.4, 2.8); soldierShot(s, s.target, false); }
    }
    animateSoldier(s, dt);
  }
}
function fightBack(s, dt, crouchDown) { // a German shooting from where he is
  const tp = tpos(s.target); faceTo(s, tp.x, tp.z);
  if (crouchDown) s.crouch = !s.elev; // (men at upstairs windows stay standing)
  if ((s.fireT -= dt) <= 0) { s.fireT = rand(2.2, 3.8) * (s.target === 'P' ? 1 : 1.4); soldierShot(s, s.target, false); }
}
