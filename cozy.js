/* =====================================================================
   MORE FROM THE COZY GAME KIT: painted horizons, soldiers who find a way
   around walls and hedges, and a camera glide at the start of each part.
   ===================================================================== */
const COZY = {
  horizonRadius: 300,  // metres from you to the painted horizon
  horizonHeight: 60,   // metres of painted picture, from just below the ground up
  shade: [0.9, 0.8, 0.68], // how much darker than the sky the far, middle and near layers are (1 = invisible)
  fires: 0.7,          // how bright the distant fires glow on the Christmas night horizon (0 = none)
  pathAfter: 0.35,     // seconds a soldier is stuck before he looks for a way round
  pathReach: 30,       // how far (m) a way round may wander from the soldier and his goal
  pathsPerFrame: 1,    // how many ways round are worked out per frame (keeps the game smooth)
  glideSecs: 1.6,      // camera glide down into your soldier's eyes when a part starts (0 = off)
};

/* ---------- Painted horizons, one per map ----------
   The kit's bent view, wrapped all the way round you, repainted with winter scenes in plain light
   shapes and tinted to the fog every frame, so it fits day, dawn and night. */
const HP = { W: 2048, H: 384 }, HB = HP.H - 3 * HP.H / COZY.horizonHeight; // (HB: where the ground meets the picture)
function hRand(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function hRidge(g, base, amp, seed, waves) { // rolling hills along the whole picture
  const r = hRand(seed), ph = [r() * 7, r() * 7, r() * 7];
  const top = x => { const a = x / HP.W * Math.PI * 2; return base - amp * (0.5 + 0.3 * Math.sin(a * waves + ph[0]) + 0.15 * Math.sin(a * waves * 3 + ph[1]) + 0.05 * Math.sin(a * 23 + ph[2])); };
  g.beginPath(); g.moveTo(0, HP.H);
  for (let x = 0; x <= HP.W; x += 8) g.lineTo(x, top(x));
  g.lineTo(HP.W, HP.H); g.closePath(); g.fill();
  return top; // (the hill line, for trees to stand on)
}
function hPines(g, n, base, hMin, hMax, seed, spread = 0, on = null) { // a line of snowy firs (standing on a hill line if given)
  const r = hRand(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * HP.W, y = (on ? on(x) + 6 : base) + r() * spread, h = hMin + r() * (hMax - hMin), w = h * 0.34;
    g.beginPath(); g.moveTo(x, y - h);
    for (let k = 1; k <= 4; k++) { const yy = y - h + h * k / 4, ww = w * k / 4; g.lineTo(x + ww, yy); g.lineTo(x + ww * 0.45, yy); }
    for (let k = 4; k >= 1; k--) { const yy = y - h + h * k / 4, ww = w * k / 4; g.lineTo(x - ww * 0.45, yy); g.lineTo(x - ww, yy); }
    g.closePath(); g.fill();
  }
}
function hHouses(g, list) { // [x, width, height, steeple?]: roofs of a town in the distance
  for (const [x, w, h, tower] of list) {
    g.fillRect(x, HB - h, w, h + 20);
    g.beginPath(); g.moveTo(x - 3, HB - h); g.lineTo(x + w / 2, HB - h - w * 0.45); g.lineTo(x + w + 3, HB - h); g.fill();
    if (tower) { g.fillRect(x + w / 2 - 4, HB - h - 46, 8, 46); g.beginPath(); g.moveTo(x + w / 2 - 6, HB - h - 46); g.lineTo(x + w / 2, HB - h - 78); g.lineTo(x + w / 2 + 6, HB - h - 46); g.fill(); }
  }
}
function hSmoke(g, x, seed) { // a column of smoke leaning in the wind
  const r = hRand(seed);
  for (let i = 0; i < 14; i++) { g.globalAlpha = 0.18 * (1 - i / 14); g.beginPath(); g.arc(x + i * 7 + r() * 6, HB - 10 - i * 14, 8 + i * 2.2, 0, 7); g.fill(); }
  g.globalAlpha = 1;
}
const H_PAINT = { // what each map's horizon shows: far, middle and near layers, and glows for night
  woods: { // the Bois Jacques: forest on every side, low hills behind
    far(g) { const t = hRidge(g, HB - 120, 150, 11, 3); hPines(g, 260, 0, 14, 26, 12, 4, t); },
    mid(g) { const t = hRidge(g, HB - 60, 90, 13, 4); hPines(g, 200, 0, 20, 36, 14, 4, t); },
    near(g) { hPines(g, 90, HB + 4, 90, 150, 15, 6); g.fillRect(0, HB, HP.W, HP.H); },
  },
  drop: { // open snowy fields round Bastogne: the town and its church, tree lines, smoke from the fighting
    far(g) { const t = hRidge(g, HB - 100, 130, 21, 2); hPines(g, 160, 0, 12, 22, 22, 4, t); },
    mid(g) { const t = hRidge(g, HB - 50, 70, 23, 3); hPines(g, 90, 0, 16, 30, 28, 4, t); hHouses(g, [[300, 40, 26], [346, 52, 34, true], [404, 34, 24], [444, 46, 30], [1240, 30, 20], [1276, 38, 26]]); hPines(g, 40, HB, 40, 70, 24, 6); hSmoke(g, 900, 25); hSmoke(g, 1660, 26); },
    near(g) { hPines(g, 22, HB + 6, 70, 120, 27, 4); g.fillRect(0, HB, HP.W, HP.H); },
  },
  xmas: { // Christmas Day: hills and woods round the village, farms burning in the distance
    far(g) { const t = hRidge(g, HB - 110, 140, 31, 3); hPines(g, 200, 0, 12, 24, 32, 4, t); },
    mid(g) { const t = hRidge(g, HB - 55, 80, 33, 2); hPines(g, 120, 0, 16, 32, 38, 4, t); hHouses(g, [[560, 36, 22], [600, 44, 28], [1500, 40, 24, true], [1546, 30, 20]]); hPines(g, 70, HB - 2, 50, 90, 34, 8); hSmoke(g, 620, 35); hSmoke(g, 1530, 36); },
    near(g) { hPines(g, 50, HB + 6, 80, 140, 37, 4); g.fillRect(0, HB, HP.W, HP.H); },
    lights(g) { for (const [x, r] of [[620, 34], [1530, 40], [1100, 22], [260, 18]]) { const a = g.createRadialGradient(x, HB - 6, 0, x, HB - 6, r); a.addColorStop(0, 'rgba(255,150,60,0.95)'); a.addColorStop(1, 'rgba(255,90,30,0)'); g.fillStyle = a; g.fillRect(x - r, HB - 6 - r, r * 2, r * 2); } },
  },
};
const backdrops = {};
function makeBackdrop(name) {
  const R = COZY.horizonRadius, v = CozyKit.view('forest', { renderer, width: Math.PI * 2 * R, height: COZY.horizonHeight, bend: 1 });
  const [sky, far, mid, near, lights] = v.group.children, P = H_PAINT[name];
  sky.visible = false; // the game's own sky stays
  [far, mid, near].forEach((m, i) => { // repaint the kit's layers with this map's scene, in white so the fog colour can tint them
    const c = m.material.map.image, g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.fillStyle = '#ffffff';
    P[['far', 'mid', 'near'][i]](g); m.material.map.needsUpdate = true; m.material.fog = false;
  });
  const lc = lights.material.map.image, lg = lc.getContext('2d'); lg.clearRect(0, 0, lc.width, lc.height);
  if (P.lights) P.lights(lg); lights.material.map.needsUpdate = true;
  v.group.position.y = COZY.horizonHeight / 2 - 3; v.group.visible = false; scene.add(v.group);
  return backdrops[name] = { v, layers: [far, mid, near], lights, glow: !!P.lights };
}
function updateBackdrop() {
  for (const k in backdrops) backdrops[k].v.group.visible = false;
  if (!H_PAINT[mapMode]) return;
  const b = backdrops[mapMode] || makeBackdrop(mapMode), fog = scene.background; // (tinted from the sky, so they always show against it)
  b.v.group.visible = true; b.v.group.position.x = camera.position.x; b.v.group.position.z = camera.position.z; // always the same distance away
  b.layers.forEach((m, i) => m.material.color.copy(fog).multiplyScalar(COZY.shade[i]));
  const night = 1 - Math.min(1, (fog.r + fog.g + fog.b) * 1.2); // dark fog = night: the fires show
  b.lights.visible = b.glow && night > 0.05; b.lights.material.opacity = night * COZY.fires;
}

/* ---------- Finding a way round (the kit's path finder) ----------
   A soldier who walks into a wall, hedge or house for a moment works out a way round on the map grid,
   in a small area round him and his goal, then follows it. Before, he slid along it or got stuck. */
let pathBudget = 0;
function soldierPath(s, tx, tz) {
  if (s.path && Math.hypot(s.pathGoal.x - tx, s.pathGoal.z - tz) > 2.5) s.path = null; // he's heading somewhere else now
  s.pathCool = (s.pathCool || 0) - 1 / 60;
  if (!s.path && s.stuckT > COZY.pathAfter && s.pathCool <= 0 && pathBudget > 0) {
    pathBudget--; s.pathCool = 1.5;
    const cs = GRID.cs, ci = x => Math.floor((x - GRID.x0) / cs), cj = z => Math.floor((z - GRID.z0) / cs);
    const n = Math.ceil(COZY.pathReach / cs), si = ci(s.pos.x), sj = cj(s.pos.z);
    const i0 = Math.min(si, ci(tx)) - n, j0 = Math.min(sj, cj(tz)) - n;                      // corner of the search area
    const w = Math.min(Math.max(si, ci(tx)) + n, si + 2 * n) - i0, h = Math.min(Math.max(sj, cj(tz)) + n, sj + 2 * n) - j0;
    const wx = i => GRID.x0 + (i0 + i + 0.5) * cs, wz = j => GRID.z0 + (j0 + j + 0.5) * cs;
    const free = (i, j) => i >= 0 && j >= 0 && i <= w && j <= h && !blocked(wx(i), wz(j));
    const goal = [clamp(ci(tx) - i0, 0, w), clamp(cj(tz) - j0, 0, h)];
    const cells = CozyKit.findPath(free, w + 1, [si - i0, sj - j0], goal);
    s.path = cells.map(([i, j]) => ({ x: wx(i), z: wz(j) })); s.pathGoal = { x: tx, z: tz };
    if (cells.length && cells[cells.length - 1][0] === goal[0] && cells[cells.length - 1][1] === goal[1]) s.path.push({ x: tx, z: tz }); // the last bit, straight to the spot
  }
  if (!s.path) return null;
  let p = s.path[0];
  while (p && Math.hypot(p.x - s.pos.x, p.z - s.pos.z) < 0.45) { s.path.shift(); p = s.path[0]; }
  if (!p) s.path = null;
  return p || null;
}

/* ---------- Camera glide (the kit's ease: slow at both ends) ----------
   When a part starts from the menu, the camera starts above and behind your soldier and glides down into his eyes. */
const glideIn = { t: 1, pending: false, from: new THREE.Vector3(), q: new THREE.Quaternion(), to: new THREE.Quaternion() };
function startGlideIn() {
  glideIn.t = 1; glideIn.pending = false; handsOff(false); // (a glide cut short, by dying for example, never leaves your gun hidden)
  let still = false; try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* old browser */ }
  if ((phase === 'menu' || phase === 'end') && COZY.glideSecs > 0 && !still) glideIn.pending = true;
}
function handsOff(hide) { // your gun and hands (fixed to the camera) are left out of the picture during the glide
  camera.traverse(o => { if (o !== camera && !o.isLight) o.layers.set(hide ? 1 : 0); });
}
function updateGlideIn(dt) { // runs after the game has placed the camera at your eyes
  if (glideIn.pending) { // pick the starting shot now, once you're in place
    glideIn.pending = false; glideIn.t = 0;
    const eye = camera.position.clone(), back = V(Math.sin(foot.yaw), 0, Math.cos(foot.yaw)); // (sin yaw, cos yaw) points behind you
    glideIn.from.copy(eye).addScaledVector(back, 9).setY(eye.y + 18); // (high and steep, so it doesn't pass through houses)
    handsOff(true);
    const look = new THREE.PerspectiveCamera(); look.position.copy(glideIn.from); look.lookAt(eye.x - back.x * 8, eye.y - 1, eye.z - back.z * 8); glideIn.q.copy(look.quaternion);
  }
  if (glideIn.t >= 1) return;
  glideIn.t = Math.min(1, glideIn.t + dt / COZY.glideSecs);
  if (glideIn.t >= 1) handsOff(false); // your rifle comes back into view as you land
  const e = CozyKit.ease(glideIn.t);
  glideIn.to.copy(camera.quaternion);
  camera.position.lerpVectors(glideIn.from, camera.position, e);
  camera.quaternion.copy(glideIn.q).slerp(glideIn.to, e);
}
