/* =====================================================================
   WAR DAMAGE IN THE D-DAY VILLAGE: shelled houses with their fronts blown in, a burning house, rubble in the street
   you (and the Germans) can hide behind, shell scars and scorched paving. Settings: CONFIG.village.damage / burning / rubbleCover.
   ===================================================================== */
const VD_RUINS = VH.on && VH.damage ? [[13, 50, 0.4], [-13, 84, 0.4], [33, 13, 0.35], [-13, -33, -0.35]].slice(0, VH.damage) : []; // from the crossroads: x, z of the house, and which end was hit
const VD_BURNING = VH.on && VH.burning ? [-33, 13, 0] : null;
const VD = { G: null, ruins: [], fires: [], glow: null, t: 0, rubble: new Set() };
const vdKey = (x, z) => Math.floor((z - GRID.z0) / GRID.cs) * GRID.nx + Math.floor((x - GRID.x0) / GRID.cs);
const vdRubbleStops = (x, y, z) => y < 0.85 && VD.rubble.size > 0 && mapMode === 'normandy' && VD.rubble.has(vdKey(x, z)); // your bullets don't go through the heaps
function vdPlan() { // which houses are hit, and where
  const find = ([x, z, end], burning) => {
    let H = null, bd = 9; for (const h of houses) { const d = Math.hypot(h.x - VILLAGE.x - x, h.z - VILLAGE.z - z); if (d < bd) { bd = d; H = h; } }
    if (!H) return; const alongX = H.hw > H.hd, half = alongX ? H.hw : H.hd, s = alongX ? -Math.sign(H.z - VILLAGE.z) : -Math.sign(H.x - VILLAGE.x); // s: which way the street is
    H.ruin = { burning, alongX, half, deep: alongX ? H.hd : H.hw, s, u: end * half * 1.3 }; VD.ruins.push(H);
  };
  for (const r of VD_RUINS) find(r, false); if (VD_BURNING) find(VD_BURNING, true);
}
const vdAt = (H, u, v) => H.ruin.alongX ? [H.x + u, H.z + v * H.ruin.s] : [H.x + v * H.ruin.s, H.z + u]; // u: along the front, v: toward the street
function vdWalls(H, col) { // [shape, colour] pieces: four broken walls with empty windows, floors, charred beams, bricks inside
  const R = H.ruin, h = H.h - 2, L = R.half, D = R.deep, out = [], c = new THREE.Color(), tone = (hex, k) => '#' + c.set(hex).multiplyScalar(k).getHexString(), T = 0.45, W = 0.6, rise = Math.min(4.2, (D + 0.35) * 0.9), char = '#15120f';
  const bx = (u, y, v, lu, ly, lv, hex, turn = 0, tilt = 0) => { const [x, z] = vdAt(H, u, v), g = R.alongX ? new THREE.BoxGeometry(lu, ly, lv) : new THREE.BoxGeometry(lv, ly, lu); out.push([tf(g, x, y, z, R.alongX ? 0 : tilt, turn, R.alongX ? tilt : 0), hex]); };
  const ph = rand(0, 6), rough = q => 0.42 * Math.sin(q * 2.3 + ph) + 0.3 * Math.sin(q * 5.1 + ph * 2) + 0.2 * Math.sin(q * 11.7);
  const top = (u, v) => { // how much of the wall still stands here
    const gable = Math.abs(u) > L - 0.5 ? rise * Math.max(0, 1 - Math.abs(v) / D) : 0; if (R.burning) return h + gable - (gable ? 0 : 0.2 + 0.2 * rough(u + v));
    const d = Math.hypot(u - R.u, (v - D) * 0.8), t = 0.5 + Math.max(0, d - 1.5) * 1.55 + rough(u + v * 1.3) * 1.1; return Math.max(0.25, Math.min(t, h + (d > L ? gable : -0.25 + 0.25 * rough(u + v))));
  };
  const floors = h > 8 ? [1.75, 4.4, 6.9] : [1.75, 4.5];
  const wallBit = (u, v, along, len, a, b0, b1, hex, s0, s1) => { // (s0, s1: does that side show? hidden sides would glint through as thin lines)
    // a strip of wall from height a up to a slanting top (b0 at one side, b1 at the other), so the broken edge runs on from strip to strip
    const g = along === 'u' ? new THREE.BoxGeometry(len, 1, T) : new THREE.BoxGeometry(T, 1, len), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) < 0 ? a : (along === 'u' ? p.getX(i) : p.getZ(i)) < 0 ? Math.max(a + 0.02, b0) : Math.max(a + 0.02, b1));
    const all = g.toNonIndexed().attributes.position.array, keep = []; for (let f = 0; f < 6; f++) if (!((f === (along === 'u' ? 1 : 5) && !s0) || (f === (along === 'u' ? 0 : 4) && !s1))) keep.push(...all.slice(f * 18, f * 18 + 18)); // (sides: right, left, top, bottom, front, back)
    const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)); if (!R.alongX) { const sw = n.attributes.position; for (let i = 0; i < sw.count; i++) { const x = sw.getX(i), z = sw.getZ(i); sw.setX(i, -z); sw.setZ(i, x); } }
    n.computeVertexNormals(); const [x, z] = vdAt(H, u, v); n.translate(x, 0, z); out.push([n, hex]);
  };
  const column = (u, v, along, len, half) => { // one narrow strip of wall, with a hole where a window was
    const at = q => along === 'u' ? top(q, v) : top(u, q), k = along === 'u' ? u : v, flip = along === 'v' && (R.alongX ? R.s < 0 : R.s > 0), t0 = at(k - len / 2), t1 = at(k + len / 2), t = Math.min(t0, t1), n = Math.max(1, Math.floor((half * 2 - 1.2) / 2.75)), step = (half * 2 - 1) / n, isWin = k => Math.abs((((k + half - 0.5) / step % 1 + 1) % 1) - 0.5) * step < 0.62 && Math.abs(k) < half - 0.8, win = isWin(k), side = d => { const o = k + d * len; return Math.abs(o) > half - 0.05 || isWin(o) !== win; }, sA = side(flip ? 1 : -1), sB = side(flip ? -1 : 1), soot = R.burning ? 0.72 : 0.95; let y = 0, over = false;
    if (win) for (const f of floors) { if (t < f - 0.5) break; const hex = tone(col, over ? soot * (R.burning ? 0.4 : 0.84) : soot); wallBit(u, v, along, len, y, f - 0.75, f - 0.75, hex, sA, sB); bx(u, f - 0.72, v, along === 'u' ? len : T + 0.16, 0.1, along === 'u' ? T + 0.16 : len, tone('#a39b88', soot)); y = f + 0.75; over = true; }
    if (t > y + 0.05) wallBit(u, v, along, len, y, flip ? t1 : t0, flip ? t0 : t1, tone(col, over ? soot * (R.burning ? 0.4 : 0.84) : soot), sA, sB);
  };
  const nu = Math.round(L * 2 / W), nv = Math.round((D * 2 - T * 2) / W);
  for (const e of [-1, 1]) { for (let i = 0; i < nu; i++) column(-L + (i + 0.5) * L * 2 / nu, e * (D - T / 2), 'u', L * 2 / nu, L); for (let i = 0; i < nv; i++) column(e * (L - T / 2), -D + T + (i + 0.5) * (D - T) * 2 / nv, 'v', (D - T) * 2 / nv, D); }
  bx(0, 0.06, 0, L * 2 - 0.6, 0.12, D * 2 - 0.6, '#26221d');                                                            // the floor, black with soot
  const safe = u => R.burning || Math.abs(u - R.u) > L * 0.8;
  for (const f of floors.slice(1)) for (let u = -L + 0.8; u < L - 0.5; u += 0.9) if (safe(u)) { bx(u, f - 1.35, 0, 0.18, 0.24, D * 2 - 0.8, char); if (!R.burning) bx(u, f - 1.2, 0, 0.86, 0.06, D * 2 - 0.9, '#3a2f24'); } // what is left of the floors upstairs
  for (let u = -L + 0.6; u < L - 0.3; u += 1.3) if (R.burning ? Math.random() < 0.85 : Math.abs(u - R.u) > L * 0.55 && Math.abs(u - R.u) < L * 1.05) for (const e of [-1, 1]) { // bare rafters
    const g = new THREE.BoxGeometry(0.16, Math.hypot(D, rise), 0.2); g.rotateX(-e * Math.atan2(D, rise)); g.translate(0, h + rise / 2, e * D / 2); if (!R.alongX) g.rotateY(Math.PI / 2); g.translate(R.alongX ? H.x + u : H.x, 0, R.alongX ? H.z : H.z + u); out.push([g, char]); }
  if (R.burning) bx(0, h + rise, 0, L * 2, 0.2, 0.2, char);
  for (let i = 0; i < (R.burning ? 3 : 6); i++) { const [x, z] = vdAt(H, clamp(R.u + rand(-3, 3), -L + 1, L - 1), rand(-D * 0.5, D * 0.9)); out.push([tf(new THREE.BoxGeometry(0.2, 0.22, rand(3, 5)), x, rand(1, 2), z, rand(0.3, 0.75), rand(0, 6), 0), char]); } // beams that came down
  if (!R.burning) vdBricks(out, 46, () => { const a = rand(0, 6.28), r = Math.sqrt(Math.random()), v = clamp(D - 1.7 + Math.sin(a) * r * 2.6, -D + 0.6, D + 0.4); return [...vdAt(H, clamp(R.u + Math.cos(a) * r * 3.4, -L + 0.6, L - 0.6), v), 1.9 * (1 - r)]; }, col);
  return out;
}
function vdBricks(out, n, where, col, size = 1) { // tumbled blocks of wall; 'where' gives x, z and how high the heap is there
  const c = new THREE.Color(); for (let i = 0; i < n; i++) { const [x, z, y] = where(i), s = rand(0.3, 0.85) * size; out.push([tf(new THREE.BoxGeometry(s * rand(0.9, 1.5), s * 0.62, s), x, y + s * 0.12, z, rand(-0.45, 0.45), rand(0, 6), rand(-0.45, 0.45)), '#' + c.set(Math.random() < 0.25 ? '#6a4438' : col).multiplyScalar(rand(0.62, 0.98)).getHexString()]); }
}
function vdRoof(H, tiles) { // the end of the roof that is still up, with its gable's chimney
  const R = H.ruin, h = H.h - 2, hd = R.deep + 0.35, rise = Math.min(4.2, hd * 0.9), L = R.half + 0.25, n = Math.round(L * 2 / 1.6), s = L * 2 / n, ry = R.alongX ? 0 : Math.PI / 2; if (R.burning) return;
  for (let i = 0; i < n; i++) { const u = -L + (i + 0.5) * s; if (Math.abs(u - R.u) > R.half * 0.98) tiles.push(spot('roof', R.alongX ? H.x + u : H.x, h, R.alongX ? H.z : H.z + u, ry, s, rise, hd)); }
  const u = -Math.sign(R.u) * (R.half - 1); tiles.push(spot('chimney', R.alongX ? H.x + u : H.x, h + rise * 0.72, R.alongX ? H.z : H.z + u, ry));
}
function vdScars(extra) { // where shells and bullets struck: plaster gone round a dark hole
  const near = houses.filter(h => !h.ruin && Math.hypot(h.x - VILLAGE.x, h.z - VILLAGE.z) < 75);
  const blot = (r, k) => { const s = new THREE.Shape(); for (let i = 0; i <= 11; i++) { const a = i / 11 * Math.PI * 2, q = i % 11 ? r * rand(1 - k, 1 + k) : r; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(q, 0); } return new THREE.ShapeGeometry(s); };
  for (const H of near) for (let i = 0; i < 2; i++) {
    const toX = Math.abs(H.x - VILLAGE.x) < Math.abs(H.z - VILLAGE.z), s = toX ? -Math.sign(H.x - VILLAGE.x) : -Math.sign(H.z - VILLAGE.z), half = toX ? H.hd : H.hw, u = rand(-half + 1, half - 1), y = rand(2.9, 3.4), r = rand(0.22, 0.5), turn = Math.atan2(toX ? s : 0, toX ? 0 : s), put = (g, d, c) => extra.push([tf(g, toX ? H.x + s * (H.hw + d) : H.x + u, y, toX ? H.z + u : H.z + s * (H.hd + d), 0, turn, 0), c]);
    put(blot(r * 1.9, 0.3), 0.02, '#6b4a3c'); put(blot(r * 0.8, 0.25), 0.035, '#1c1916');
    for (let k = 0; k < 5; k++) put(new THREE.CircleGeometry(rand(0.04, 0.08), 6).translate(rand(-1.4, 1.4), rand(-1.3, 0.3), 0), 0.04, '#1c1916');
  }
}
function vdStreet() { // called once the streets are laid out: the heaps in front of the ruins, and burnt paving
  if (!VD.ruins.length) return; const parts = [], heaps = [], keep = [...VILLAGE_GUARDS.map(([x, z]) => [VX + x, VZ + z]), [MG_NEST.x, MG_NEST.z], [VX - 6, VZ + 8], [VX + 6, VZ + 5]];
  for (const H of VD.ruins) {
    const R = H.ruin; if (R.burning) continue;
    for (const [du, off] of [[-2, 7], [0, 7], [2, 7], [0, 5]]) { // two metres a piece: against the house, and one out in the road
      const street = R.alongX ? VZ : VX, a = R.alongX ? H.x + R.u : H.z + R.u, sq = v => Math.floor(v / 2) * 2 + 1, side = street - R.s * off, x = R.alongX ? sq(a + du) : sq(side), z = R.alongX ? sq(side) : sq(a + du);
      if (gridAt(x, z) || keep.some(k => Math.hypot(k[0] - x, k[1] - z) < 2.8)) continue;
      if (VH.rubbleCover) { gridRect(x, z, 0.5, 0.5, 2); VD.rubble.add(vdKey(x, z)); (H.heaps = H.heaps || []).push([x, z]); }
      const big = VH.rubbleCover ? 1 : 0.35; heaps.push(spot('rubble', x, -0.05, z, rand(0, 6), 0.72, 0.85 * big, 0.95));
      vdBricks(parts, 13, () => { const p = rand(-1.25, 1.25), q = rand(-1.25, 1.25); return [x + p, z + q, Math.max(0, 0.75 * big * (1 - Math.hypot(p, q) / 1.6))]; }, '#857b69');
    }
    vdBricks(parts, 40, () => { const [x, z] = vdAt(H, R.u + rand(-6, 6), R.deep + rand(0.3, 5.5)); return [x, z, -0.02]; }, '#857b69', 0.38); // loose bits you can walk over
  }
  const scorch = [], keepOff = [[3, 16, 2.2], [-2, 66, 2.6], [18, -2, 2.4], [-3, -26, 2.5], [44, 3, 2]];
  for (const [x, z, r] of keepOff) { const s = new THREE.Shape(); for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, q = r * (0.85 + 0.13 * Math.sin(a * 3 + x) + rand(-0.09, 0.09)); i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(q, 0); } scorch.push([tf(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), VX + x, 0.035, VZ + z), '#1f1d1a']); vdBricks(parts, 16, () => { const a = rand(0, 6.28), q = r * rand(0.6, 1.3); return [VX + x + Math.cos(a) * q, VZ + z + Math.sin(a) * q, -0.02]; }, '#5f5b52', 0.3); }
  const burnt = new THREE.Mesh(mergeColored(scorch), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); burnt.userData.painted = true;
  const bricks = new THREE.Mesh(mergeColored(parts), new THREE.MeshLambertMaterial({ vertexColors: true })), host = new THREE.Mesh(TINY, lambert('#ffffff')); for (const m of [bricks, host]) m.userData.painted = true; host.frustumCulled = false;
  VD.G.add(burnt, bricks, host); dress(host, 'stalingrad', heaps, { cell: 40, tint: '#b8b0a2' });
}
const vdFlameTex = pane => { // a drawn flame: tongues of fire for the sprites, a room full of fire for the windows
  const c = document.createElement('canvas'); c.width = 64; c.height = 96; const g = c.getContext('2d');
  if (pane) { const q = g.createLinearGradient(0, 96, 0, 0); q.addColorStop(0, '#ffd880'); q.addColorStop(0.35, '#ff9a35'); q.addColorStop(0.75, '#c2410f'); q.addColorStop(1, '#3a1006'); g.fillStyle = q; g.fillRect(0, 0, 64, 96); } else { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 96); }
  g.globalCompositeOperation = 'lighter';
  for (const [x, w, h, col] of pane ? [[14, 13, 60, '#7a4410'], [34, 15, 78, '#7a4410'], [52, 11, 50, '#7a4410']] : [[20, 13, 55, '#a03c08'], [34, 17, 88, '#a03c08'], [47, 11, 48, '#a03c08'], [24, 7, 34, '#a07020'], [36, 10, 56, '#c08a30'], [36, 5, 30, '#907050']]) {
    g.shadowColor = col; g.shadowBlur = 5; g.fillStyle = col; g.beginPath(); g.moveTo(x - w, 90); g.bezierCurveTo(x - w * 1.3, 90 - h * 0.5, x - 2, 90 - h * 0.55, x + 3, 92 - h); g.bezierCurveTo(x + 3, 90 - h * 0.6, x + w * 1.4, 90 - h * 0.45, x + w, 90); g.closePath(); g.fill(); }
  g.shadowBlur = 0; if (!pane) { g.globalCompositeOperation = 'multiply'; const q = g.createLinearGradient(0, 96, 0, 76); q.addColorStop(0, '#000'); q.addColorStop(1, '#fff'); g.fillStyle = q; g.fillRect(0, 0, 64, 96); }
  return new THREE.CanvasTexture(c);
};
function vdFire(H) { // flames in the empty windows of the burning house
  const R = H.ruin, L = R.half, D = R.deep, h = H.h - 2, floors = h > 8 ? [1.75, 4.4, 6.9] : [1.75, 4.5], n = Math.max(1, Math.floor((L * 2 - 1.2) / 2.75)), step = (L * 2 - 1) / n, g = [], flame = vdFlameTex(false);
  for (const f of floors) for (let i = 0; i < n; i++) { const u = -L + 0.5 + (i + 0.5) * step, [x, z] = vdAt(H, u, D - 0.75); g.push(tf(new THREE.PlaneGeometry(1.7, 1.9), x, f, z, 0, R.alongX ? (R.s > 0 ? 0 : Math.PI) : R.s * Math.PI / 2, 0));
    if ((i + floors.indexOf(f)) % 2 === 0) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flame, color: '#ffc08a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })), [sx, sz] = vdAt(H, u, D + 0.55); sp.position.set(sx, f + 0.4, sz); VD.G.add(sp); VD.fires.push({ sp, y: f + 0.2, ph: rand(0, 6), size: rand(0.7, 1.15) }); } }
  const geo = mergeGeos(g), one = [0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 1, 1], uv = []; for (let i = 0; i < g.length; i++) uv.push(...one); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  VD.glow = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: vdFlameTex(true), side: THREE.DoubleSide, fog: false })); VD.G.add(VD.glow);
}
function vdTick(dt) { // flicker
  if (!VD.glow || mapMode !== 'normandy') return; const t = VD.t += dt;
  const k = 0.72 + 0.16 * Math.sin(t * 11) + 0.12 * Math.sin(t * 23 + 1); VD.glow.material.color.setRGB(k, k * 0.95, k * 0.9);
  for (const f of VD.fires) { const q = 0.75 + 0.2 * Math.sin(t * 9 + f.ph) + 0.12 * Math.sin(t * 21 + f.ph * 2); f.sp.scale.set((1.5 + 0.25 * q) * f.size, (1.7 + 1.2 * q) * f.size, 1); f.sp.position.y = f.y + 0.6 * q; f.sp.material.opacity = Math.min(1, 0.9 * q); f.sp.material.rotation = 0.08 * Math.sin(t * 3 + f.ph); }
}
function vdHide(from, k) { // a German in the dawn attack: up to two of them make for the rubble instead of the open road
  const east = from === 'east', H = VD.ruins.find(h => h.heaps && (east ? h.ruin.alongX && h.x > VX : !h.ruin.alongX && h.z < VZ)); if (!H || k % 2 || k > 2) return null;
  const spots = H.heaps.map(([x, z]) => east ? V(x + 1.7, 0, z) : V(x, 0, z - 1.7)).filter(p => !blocked(p.x, p.z, 0.5)); // right behind a heap, seen from the crossroads
  spots.sort((a, b) => east ? Math.abs(a.z - VZ) - Math.abs(b.z - VZ) : Math.abs(a.x - VX) - Math.abs(b.x - VX)); const p = spots[0]; if (!p) return null; // (the heap nearest the road; the second man kneels behind the first)
  if (k) { const q = p.clone(); if (east) q.x += 1.6; else q.z -= 1.6; return blocked(q.x, q.z, 0.5) ? null : q; } return p;
}
