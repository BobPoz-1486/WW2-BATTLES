// A bot plays Berlin Part 3 (the Reichstag): crosses the square, blows the door, clears floor by floor, raises the flag
const { chromium } = require('playwright');
const CP = process.argv[2] || 'square', GOD = process.argv[3] !== 'mortal';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 560 } });
  const errs = [];
  p.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR ' + e.message + '\n' + e.stack); });
  await p.route('**/three.min.js', r => r.fulfill({ path: 't/package/build/three.min.js', contentType: 'application/javascript' }));
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.goto('file:///tmp/claude-0/s/250649708940/scratchpad/brt.html');
  await p.waitForTimeout(1500);
  await p.evaluate(([cp, god]) => {
    __g.startPart(cp); __g.foot.locked = true; window.__god = god; window.__crouch = !god;
    const R = [[0, 140], [3, 118], [3, 106], [3, 97], [2, 80], [1, 60], [1, 40], [1, 28], [0.5, 22], [0.5, 12], [0.5, 2, 'door'], [6, 12, 'wait']]; // outside, to the door
    window.__bot = { R, i: 0 };
    setInterval(() => {
      const g = __g, f = g.foot, P = g.player.pos, pl = g.playerLevel();
      if (g.phase !== 'foot') return;
      if (window.__god) g.player.hp = 100;
      // nearest German it can see (on the same floor)
      let best = null, bd = 90;
      for (const s of g.soldiers) if (s.de && s.alive && s.role !== 'flee') {
        const sl = g.levelOf(s); if (!(sl < 0 || pl < 0 || sl === pl)) continue; if (pl >= 0 && sl < 0) continue;
        const d = Math.hypot(s.pos.x - P.x, s.pos.z - P.z); if (d < bd && g.los(P.x, P.z, s.pos.x, s.pos.z)) { best = s; bd = d; } }
      if (best) {
        const dx = best.pos.x - P.x, dz = best.pos.z - P.z, dy = g.baseY(best) + (best.crouch ? 1.15 : 1.4) - (g.pFloorY() + f.eye);
        f.yaw = Math.atan2(-dx, -dz); f.pitch = Math.atan2(dy, bd); f.crouch = !!window.__crouch && !(best.elev > 1 && pl < 0);
        const want = bd > 40 ? 'mosin' : 'ppsh'; if (f.weapon !== want && f.reloadT <= 0 && !(f.swapT > 0)) g.swapWeapon();
        f.aimTouch = f.weapon === 'mosin';
        if (f.weapon === 'ppsh') f.trigger = true; else { f.trigger = false; if (f.aim > 0.9 && f.fireCool <= 0) g.shoot(); }
        __bot.target = [Math.round(best.pos.x), Math.round(best.pos.z), g.levelOf(best), best.role, Math.round(bd)];
      } else { f.trigger = false; f.crouch = false; f.aimTouch = false; __bot.target = false; }
      // where to go
      const st = f.stage; let w = null, use = null;
      if (st === 'square' || st === 'door') {
        w = __bot.R[__bot.i]; if (!w) return;
        if (w[2] === 'door') { use = 'door'; if (f.doorSet) { __bot.i++; return; } }
        if (w[2] === 'wait') { if (Math.hypot(w[0] - P.x, w[1] - P.z) < 1) return; }
        else if (!w[2] && Math.hypot(w[0] - P.x, w[1] - P.z) < 1.5) { __bot.i++; return; }
      } else if (st === 'night' || st === 'raise' || st === 'won') return;
      else {
        const n = g.insideLeft();
        if (pl < 0) w = [0.5, -3];
        else if (st === 'hall') {
          const here = g.soldiers.filter(s => s.de && s.alive && s.role !== 'flee' && g.levelOf(s) === g.pfloor);
          if (here.length) { here.sort((a, c) => Math.hypot(a.pos.x - P.x, a.pos.z - P.z) - Math.hypot(c.pos.x - P.x, c.pos.z - P.z)); w = [here[0].pos.x, here[0].pos.z]; }
          else if (n.some((k, l) => k && l > g.pfloor && l < 3)) { w = [g.UP_SPOT.x, g.UP_SPOT.z]; use = 'up'; }
          else if (n.some((k, l) => k && l < g.pfloor)) { w = [g.DOWN_SPOT.x, g.DOWN_SPOT.z]; use = 'down'; }
        } else if (st === 'up') { w = [g.UP_SPOT.x, g.UP_SPOT.z]; use = g.pfloor === 2 ? 'roof' : 'up'; }
        else if (st === 'roof') { const r = g.soldiers.filter(s => s.de && s.alive && g.levelOf(s) === 3); if (r.length) w = [r[0].pos.x, r[0].pos.z]; }
        else if (st === 'flag') { w = [g.FLAG_SPOT.x, g.FLAG_SPOT.z]; use = 'flag'; }
      }
      if (use && f.useKind === use) { g.useAction(); __bot.path = null; return; }
      if (!w) return;
      if (best && bd < (pl >= 0 ? 7 : 35) && !use && st !== 'door' && !(pl < 0 && g.levelOf(best) >= 0 && st !== 'square')) return; // fight first (but once the door is open, go in)
      const dx = w[0] - P.x, dz = w[1] - P.z;
      const key = Math.floor(w[0]) + ',' + Math.floor(w[1]) + ',' + g.pfloor;
      if (!__bot.path || __bot.pathFor !== key) {
        const sx = Math.floor(P.x), sz = Math.floor(P.z), gx = Math.floor(w[0]), gz = Math.floor(w[1]), came = new Map([[sx + ',' + sz, null]]), q = [[sx, sz]]; let found = false;
        const free = (x, z) => !g.gridAt(x + 0.5, z + 0.5) || (x === gx && z === gz);
        while (q.length && came.size < 40000) { const [x, z] = q.shift(); if (x === gx && z === gz) { found = true; break; }
          for (const [ddx, ddz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + ddx) + ',' + (z + ddz); if (came.has(k) || !free(x + ddx, z + ddz)) continue; came.set(k, [x, z]); q.push([x + ddx, z + ddz]); } }
        __bot.path = []; __bot.pathFor = key;
        if (found) { let c = [gx, gz]; while (c) { __bot.path.unshift([c[0] + 0.5, c[1] + 0.5]); c = came.get(c[0] + ',' + c[1]); } } else __bot.path = [[w[0], w[1]]];
      }
      while (__bot.path.length > 1 && Math.hypot(__bot.path[0][0] - P.x, __bot.path[0][1] - P.z) < 0.4) __bot.path.shift();
      const t = __bot.path.length > 1 ? __bot.path[0] : [w[0], w[1]], tdx = t[0] - P.x, tdz = t[1] - P.z, td = Math.hypot(tdx, tdz) || 1;
      if (td < 0.15 && __bot.path.length <= 1) return;
      const step = Math.min(td, 0.45), ox = P.x, oz = P.z;
      const nx = P.x + tdx / td * step, nz = P.z + tdz / td * step;
      if (!g.gridAt(nx, nz) || g.gridAt(P.x, P.z)) { P.x = nx; P.z = nz; }
      if (Math.hypot(P.x - ox, P.z - oz) < 0.05) __bot.stuck = (__bot.stuck || 0) + 1;
      if (!best) { f.yaw = Math.atan2(-dx, -dz); f.pitch = 0; }
    }, 100);
  }, [CP, GOD]);
  const st = async n => console.log(n, JSON.stringify(await p.evaluate(() => ({ st: __g.foot.stage, t: Math.round(__g.foot.runT), x: Math.round(__g.player.pos.x), z: Math.round(__g.player.pos.z), fl: __g.pfloor, hp: Math.round(__g.player.hp), hits: __g.player.hits, kills: __g.foot.kills, wp: __bot.i, stuck: __bot.stuck || 0, obj: document.getElementById('obj').textContent, tg: __bot.target, left: __g.soldiers.filter(s => s.de && s.alive && s.role !== 'flee').map(s => [Math.round(s.pos.x), Math.round(s.pos.z), __g.levelOf(s), s.role[0]]), ammo: __g.foot.ammo + '/' + __g.foot.spare }))));
  for (let k = 0; k < 110; k++) {
    await p.waitForTimeout(2000);
    const s = await p.evaluate(() => [__g.phase, __g.foot.stage]);
    if (k % 3 === 0) await st('k' + k);
    if ([8, 20, 35, 50].includes(k)) await p.screenshot({ path: `b3_${CP}_${k}.png` });
    if (s[0] !== 'foot' && s[0] !== 'footDead') break;
  }
  await st('end');
  await p.screenshot({ path: `b3_${CP}_end.png` });
  console.log(await p.evaluate(() => document.getElementById('endTitle').textContent + ' | ' + document.getElementById('endStats').innerText.replace(/\n/g, ' ')));
  console.log(errs.length ? 'ERRORS' : 'no errors');
  await b.close();
})();
