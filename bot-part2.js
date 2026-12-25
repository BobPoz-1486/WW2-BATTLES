// A bot plays Berlin Part 2 (into the city): walks the route, aims at the nearest German it can see and fires
const { chromium } = require('playwright');
const CP = process.argv[2] || 'street', GOD = process.argv[3] !== 'mortal';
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
    // the route (x, z), with the side gully round the ravine gun and the burnt house round the barricade
    const R = [[-2.5, 20], [-2, -5], [-2, -20], [-2, -35], [0, -50], [0, -62], [-2, -80], [-3, -95], [-6.5, -101], [-11, -101], [-14, -108.5, 'blast0'], [-14, -100, 'wait0'], [-14, -114], [-14, -122.5, 'blast1'], [-14, -114.5, 'wait1'], [-14, -127], [-11, -131], [-6, -131], [-2, -128], [0, -126, 'bar'], [0, -140], [0, -164.5],
      [0.2, -180], [0.2, -193], [0.2, -197], [3.5, -205], [3.5, -222], [5.2, -228], [5.3, -236], [0, -238], [0, -246], [3.2, -249], [3.2, -256], [0, -266], [10, -270], [-10, -272], [-25, -270]];
    window.__bot = { R, i: Math.max(0, R.findIndex(w => w[1] < __g.player.pos.z - 1)), shots: 0 }; // (from a checkpoint: start at the next waypoint ahead)
    setInterval(() => {
      const g = __g, f = g.foot, P = g.player.pos;
      if (g.phase !== 'foot') return;
      if (window.__god) g.player.hp = 100;
      if (f.stage === 'bridge' && !__bot.bridged) { __bot.bridged = 1; __bot.i = __bot.R.findIndex(w => w[1] < -170); __bot.path = null; }
      // nearest visible German
      let best = null, bd = 90;
      const pfs = g.soldiers.find(s => s.alive && s.pf && s.pfT > 0.2 && g.los(P.x, P.z, s.pos.x, s.pos.z)); if (pfs) { best = pfs; bd = Math.hypot(pfs.pos.x - P.x, pfs.pos.z - P.z); } // (the red warnings first)
      else for (const s of g.soldiers) if (s.de && s.alive && s.role !== 'surrender') { const d = Math.hypot(s.pos.x - P.x, s.pos.z - P.z); if (d < bd && g.los(P.x, P.z, s.pos.x, s.pos.z)) { best = s; bd = d; } }
      if (best) {
        const dx = best.pos.x - P.x, dz = best.pos.z - P.z, dy = g.groundY(best.pos.x, best.pos.z) + (best.elev || 0) + (best.crouch ? 1.15 : 1.4) - (g.groundY(P.x, P.z) + f.eye);
        f.yaw = Math.atan2(-dx, -dz); f.pitch = Math.atan2(dy, bd); f.crouch = !!window.__crouch;
        const want = bd > 40 ? 'mosin' : 'ppsh'; if (f.weapon !== want && f.reloadT <= 0 && !(f.swapT > 0)) g.swapWeapon();
        f.aimTouch = f.weapon === 'mosin';
        if (f.weapon === 'ppsh') f.trigger = true; else { f.trigger = false; if (f.aim > 0.9 && f.fireCool <= 0) g.shoot(); } __bot.target = [Math.round(best.pos.x), Math.round(best.pos.z), best.role, best.crouch, Math.round(bd)];
      } else { f.trigger = false; f.crouch = false; f.aimTouch = false; __bot.target = false; }
      // walk on when nothing is in sight close by (or keep going slowly)
      if (f.stage === 'barrage') return;
      { const prev = __bot.R[__bot.i - 1], tag = prev && prev[2];
        if (tag && tag.startsWith('blast') && !g.WALLS[+tag[5]].set && !g.WALLS[+tag[5]].open) { if (f.useKind === 'blast') g.useAction(); else if (Math.hypot(prev[0] - P.x, prev[1] - P.z) > 0.5) { __bot.i--; __bot.path = null; } return; }
        if (tag && tag.startsWith('wait') && !g.WALLS[+tag[4]].open) return;
        if (tag === 'bar' && (f.stage === 'houses' || f.stage === 'blowBar' && f.stageT < 6)) return; }
      const w = __bot.R[__bot.i];
      if (!w) return;
      const dx = w[0] - P.x, dz = w[1] - P.z, d = Math.hypot(dx, dz);
      if (d < (w[2] && w[2].startsWith('blast') ? 0.4 : 1.2)) { __bot.i++; return; }
      if (best && bd < 40 && f.stage !== 'fuse') return; // fight first
      // follow a path of 1 m squares to the waypoint (worked out by a flood fill on the walking map)
      if (!__bot.path || __bot.pathFor !== __bot.i) {
        const sx = Math.floor(P.x), sz = Math.floor(P.z), gx = Math.floor(w[0]), gz = Math.floor(w[1]), came = new Map([[sx + ',' + sz, null]]), q = [[sx, sz]]; let found = false;
        while (q.length && came.size < 40000) { const [x, z] = q.shift(); if (x === gx && z === gz) { found = true; break; }
          for (const [ddx, ddz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + ddx) + ',' + (z + ddz); if (came.has(k) || g.gridAt(x + ddx + 0.5, z + ddz + 0.5)) continue; came.set(k, [x, z]); q.push([x + ddx, z + ddz]); } }
        __bot.path = []; __bot.pathFor = __bot.i;
        if (found) { let c = [gx, gz]; while (c) { __bot.path.unshift([c[0] + 0.5, c[1] + 0.5]); c = came.get(c[0] + ',' + c[1]); } } else __bot.path = [[w[0], w[1]]];
      }
      while (__bot.path.length > 1 && Math.hypot(__bot.path[0][0] - P.x, __bot.path[0][1] - P.z) < 0.4) __bot.path.shift();
      const t = __bot.path.length > 1 ? __bot.path[0] : [w[0], w[1]], tdx = t[0] - P.x, tdz = t[1] - P.z, td = Math.hypot(tdx, tdz) || 1;
      const step = Math.min(td, 0.45), ox = P.x, oz = P.z;
      P.x += tdx / td * step; P.z += tdz / td * step;
      if (Math.hypot(P.x - ox, P.z - oz) < 0.05) __bot.stuck = (__bot.stuck || 0) + 1;
      if (!best) { f.yaw = Math.atan2(-dx, -dz); f.pitch = 0; }
    }, 100);
  }, [CP, GOD]);
  const st = async n => console.log(n, JSON.stringify(await p.evaluate(() => ({ st: __g.foot.stage, t: Math.round(__g.foot.runT), x: Math.round(__g.player.pos.x), z: Math.round(__g.player.pos.z), hits: __g.player.hits, kills: __g.foot.kills, ph: __g.phase, wp: __bot.i, stuck: __bot.stuck || 0, obj: document.getElementById('obj').textContent, gL: __g.soldiers.filter(s => s.de && s.alive).length, tg: __bot.target, tank: [Math.round(__g.tank.z), __g.tank.hp, __g.tank.dead, __g.tank.stop], lead: __g.lead.dead, left: __g.soldiers.filter(s => s.de && s.alive).map(s => [Math.round(s.pos.x), Math.round(s.pos.z), s.role[0], s.elev || 0, s.pf ? 'PF' : '']), ammo: __g.foot.ammo + '/' + __g.foot.spare }))));
  let shot = 0;
  for (let k = 0; k < 90; k++) {
    await p.waitForTimeout(2000);
    const s = await p.evaluate(() => [__g.phase, __g.foot.stage]);
    if (k % 3 === 0) await st('k' + k);
    if ([10, 25, 40, 55].includes(k)) await p.screenshot({ path: `b2_${CP}_${k}.png` });
    if (s[0] !== 'foot' && s[0] !== 'footDead') break;
  }
  await st('end');
  await p.screenshot({ path: `b2_${CP}_end.png` });
  console.log(await p.evaluate(() => document.getElementById('endTitle').textContent + ' | ' + document.getElementById('endStats').innerText.replace(/\n/g, ' ')));
  console.log(errs.length ? 'ERRORS' : 'no errors');
  await b.close();
})();
