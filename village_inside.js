/* =====================================================================
   HOUSES YOU CAN WALK THROUGH in the D-Day village: two on the west side of the street you fight up. In at the front, out at the
   back into a walled garden lane, and from there a gate behind the crossroads. Settings: CONFIG.village.inside / gardenHint.
   Each is 10 m deep and 14 m long, drawn to fit the map's 2 m squares: # wall, w window (you can see and shoot through), . door.
   ===================================================================== */
const VW = { on: VH.on && VH.inside, houses: [], lamps: [], said: -1e9 };
const VW_PLAN = { street: '#ww#.w#', back: '#.###w#' };  // from north to south
const VW_AT = [26, 60];                                  // where each starts, in metres south of the crossroads
const VW_X = [-18, -8];                                  // back wall and street wall, from the crossroads
const VW_GATE = [-26, -24];                              // the gate from the gardens to the west street
function vwPlan(walls, roofs) { // gives the houses along the garden lane their exact places and sizes
  if (!VW.on) return; const roofGeo = () => new THREE.CylinderGeometry(1, 1, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);
  const fix = (nx, nz, x, z, hw, hd, h) => { // nx, nz: about where it is now
    let b = -1, bd = 7; houses.forEach((o, i) => { const d = Math.hypot(o.x - VILLAGE.x - nx, o.z - VILLAGE.z - nz); if (d < bd) { bd = d; b = i; } }); if (b < 0) return null;
    const H = houses[b], X = VILLAGE.x + x, Z = VILLAGE.z + z; Object.assign(H, { x: X, z: Z, hw, hd, h: h + 2 }); walls[b] = tf(new THREE.BoxGeometry(hw * 2, h, hd * 2), X, h / 2, Z);
    const long = hw > hd; roofs[b] = tf(roofGeo(), X, h + 2.1, Z, 0, long ? 0 : Math.PI / 2, 0, (long ? hw : hd) * 2.08, 4.2, (long ? hd : hw) * 1.24); return H;
  };
  for (const z of VW_AT) { const H = fix(-13, z + 7, -13, z + 7, 5, 7, 7); if (H) { H.walk = z; VW.houses.push(H); } }
  fix(-16, 13, -14, 13, 5.9, 4, 7.4); fix(-33, 13, -34, 13, 5.9, 4, 8.4); // the corner house and the burning one, with room for the gate between them
}
const VW_HOLES = { '#': [[0, 2, 0, 3]], w: [[0, 2, 0, 0.95], [0, 2, 2.3, 3], [0, 0.35, 0.95, 2.3], [1.65, 2, 0.95, 2.3]], '.': [[0, 2, 2.25, 3], [0, 0.22, 0, 2.25], [1.78, 2, 0, 2.25]] };
function vwWalls(H, col, extra) { // the ground floor with its doorways and windows, and the plain upper floor; the furniture goes in 'extra'
  const out = [], X = VILLAGE.x, z0 = VILLAGE.z + H.walk, x0 = X + VW_X[0], x1 = X + VW_X[1], h = H.h - 2, paper = '#6f6450', wood = '#4a3726', dark = '#2c2219', bx = (list, a, b, y0, y1, c, d, hex) => list.push([tf(new THREE.BoxGeometry(b - a, y1 - y0, d - c), (a + b) / 2, (y0 + y1) / 2, (c + d) / 2), hex]);
  bx(out, x0, x1, 3, h, z0, z0 + 14, col);
  const pierced = (plan, x, thick) => { // one long wall in one piece, with the windows and doorways cut out of it
    const w = new THREE.Shape(); w.moveTo(0, 0); [...plan].forEach((k, i) => { if (k === '.') { const c = i * 2; w.lineTo(c + 0.22, 0); w.lineTo(c + 0.22, 2.25); w.lineTo(c + 1.78, 2.25); w.lineTo(c + 1.78, 0); } }); w.lineTo(14, 0); w.lineTo(14, 3); w.lineTo(0, 3); w.lineTo(0, 0);
    [...plan].forEach((k, i) => { if (k === 'w') { const c = i * 2, o = new THREE.Path(); o.moveTo(c + 0.35, 0.95); o.lineTo(c + 0.35, 2.3); o.lineTo(c + 1.65, 2.3); o.lineTo(c + 1.65, 0.95); o.lineTo(c + 0.35, 0.95); w.holes.push(o); } });
    return new THREE.ExtrudeGeometry(w, { depth: thick, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(x + thick, 0, z0);
  };
  out.push([pierced(VW_PLAN.street, x1 - 0.32, 0.32), col], [pierced(VW_PLAN.back, x0, 0.32), col]); extra.push([pierced(VW_PLAN.street, x1 - 0.4, 0.08), paper], [pierced(VW_PLAN.back, x0 + 0.32, 0.08), paper]);
  for (const [plan, face, s] of [[VW_PLAN.street, x1, 1], [VW_PLAN.back, x0, -1]]) [...plan].forEach((k, i) => { const c = z0 + i * 2;
    const o = d => s > 0 ? [face, face + d] : [face - d, face];
    if (k === 'w') { bx(extra, ...o(0.14), 0.85, 0.97, c + 0.25, c + 1.75, '#9b937f'); for (const a of [0, 1.68]) bx(extra, ...o(0.06), 0.92, 2.34, c + a, c + a + 0.32, '#3d4a38'); }
    if (k === '.') { bx(extra, ...o(0.1), 0, 2.36, c + 0.06, c + 0.22, '#9b937f'); bx(extra, ...o(0.1), 0, 2.36, c + 1.78, c + 1.94, '#9b937f'); bx(extra, ...o(0.1), 2.25, 2.42, c + 0.06, c + 1.94, '#9b937f'); bx(extra, ...o(0.5), 0, 0.07, c + 0.1, c + 1.9, '#8b8474');
      bx(extra, ...(s > 0 ? [face - 1.9, face - 0.42] : [face + 0.42, face + 1.9]), 0.05, 2.2, c + 1.8, c + 1.87, '#5a3b26'); } }); // (the door, standing open)
  for (const [c, d, p, q] of [[z0, z0 + 0.32, z0 + 0.32, z0 + 0.4], [z0 + 13.68, z0 + 14, z0 + 13.6, z0 + 13.68]]) { bx(out, x0 + 0.32, x1 - 0.32, 0, 3, c, d, col); bx(extra, x0 + 0.4, x1 - 0.4, 0, 3, p, q, paper); }
  // floor boards, ceiling and beams, and the wall between the two rooms
  for (let i = 0; i < 23; i++) bx(extra, x0 + 0.4 + i * 0.4, x0 + 0.79 + i * 0.4, 0.03, 0.06, z0 + 0.4, z0 + 13.6, i % 3 ? '#4b3a29' : '#433324'); bx(extra, x0 + 0.4, x1 - 0.4, 2.9, 3, z0 + 0.4, z0 + 13.6, '#5b5344');
  for (let i = 0; i < 6; i++) bx(extra, x0 + 0.4, x1 - 0.4, 2.7, 2.9, z0 + 1.2 + i * 2.3, z0 + 1.42 + i * 2.3, dark);
  const m = z0 + 7; bx(extra, x0 + 0.4, X - 13.85, 0, 2.7, m - 0.1, m + 0.1, paper); bx(extra, X - 12.15, x1 - 0.4, 0, 2.7, m - 0.1, m + 0.1, paper); bx(extra, X - 13.85, X - 12.15, 2.2, 2.7, m - 0.1, m + 0.1, paper);
  for (const a of [-13.93, -12.15]) bx(extra, X + a, X + a + 0.08, 0, 2.2, m - 0.14, m + 0.14, wood);
  // furniture stands along the walls, out of your way
  const table = (x, z, w, d) => { bx(extra, x - w / 2, x + w / 2, 0.72, 0.78, z - d / 2, z + d / 2, wood); for (const a of [-1, 1]) for (const b of [-1, 1]) bx(extra, x + a * (w / 2 - 0.08) - 0.04, x + a * (w / 2 - 0.08) + 0.04, 0, 0.72, z + b * (d / 2 - 0.08) - 0.04, z + b * (d / 2 - 0.08) + 0.04, wood); };
  const chair = (x, z, s) => { bx(extra, x - 0.2, x + 0.2, 0.42, 0.47, z - 0.2, z + 0.2, '#5a4430'); bx(extra, x - 0.2, x + 0.2, 0.47, 0.95, z + s * 0.2 - 0.02, z + s * 0.2 + 0.02, '#5a4430'); for (const a of [-0.17, 0.17]) for (const b of [-0.17, 0.17]) bx(extra, x + a - 0.02, x + a + 0.02, 0, 0.42, z + b - 0.02, z + b + 0.02, '#5a4430'); };
  const S = z0 + 12.9; table(X - 12.6, S, 1.7, 0.85); chair(X - 14, S, 1); chair(X - 11.2, S + 0.1, 1); for (const [dx, r, hh, c] of [[-0.5, 0.045, 0.28, '#26382a'], [0.35, 0.1, 0.09, '#8f8775'], [0.05, 0.13, 0.03, '#a49c88']]) extra.push([tf(new THREE.CylinderGeometry(r, r, hh, 8), X - 12.6 + dx, 0.78 + hh / 2, S), c]);
  bx(extra, X - 17.55, X - 17, 0, 2, z0 + 8, z0 + 9.5, '#4f3a27'); bx(extra, X - 17.02, X - 16.98, 0.1, 1.9, z0 + 8.73, z0 + 8.77, dark);                 // a wardrobe
  bx(extra, X - 11.4, X - 9.6, 0, 0.9, m + 0.12, m + 0.6, '#54402c'); bx(extra, X - 11.4, X - 9.6, 1.2, 2.2, m + 0.12, m + 0.4, '#4a3726'); for (let i = 0; i < 5; i++) bx(extra, X - 11.28 + i * 0.34, X - 11.12 + i * 0.34, 1.52, 1.68, m + 0.4, m + 0.42, '#7d7665'); // a dresser with plates
  bx(extra, X - 16.6, X - 15.7, 0.1, 0.85, m - 0.85, m - 0.15, '#1d1c1b'); extra.push([tf(new THREE.CylinderGeometry(0.08, 0.08, 1.9, 8), X - 16.15, 1.8, m - 0.35), '#1d1c1b']);                 // a stove and its pipe
  bx(extra, X - 14.6, X - 12.5, 0.25, 0.45, z0 + 0.5, z0 + 1.45, wood); bx(extra, X - 14.55, X - 12.55, 0.45, 0.62, z0 + 0.52, z0 + 1.43, '#7d7866'); bx(extra, X - 14.55, X - 14.05, 0.62, 0.74, z0 + 0.6, z0 + 1.35, '#99937f'); bx(extra, X - 14.7, X - 14.6, 0, 1.1, z0 + 0.48, z0 + 1.47, wood); // a bed
  VW.lamps.push(V(X - 12.2, 0.98, S)); return out;
}
function vwLamps(G) { for (const p of VW.lamps) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: '#ffb45a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85 })); s.scale.set(1.3, 1.3, 1); s.position.copy(p); G.add(s); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.22, 8), new THREE.MeshBasicMaterial({ color: '#ffd99a' })); l.position.copy(p).setY(0.9); G.add(l); } }
function vwGardenWalls(wall) { // the walls along the west side: the ones that were there, broken off at the open houses, and one behind the gardens
  let a = 13; if (VW.on) for (const z of VW_AT) { wall(VX - 13, VZ + a, VX - 13, VZ + z - 0.05); a = z + 14.05; } wall(VX - 13, VZ + a, VX - 13, VZ + ARM - 10);
  if (!VW.on) return wall(VX - 44, VZ + 13, VX - 13, VZ + 13);
  wall(VX - 44, VZ + 13, VX + VW_GATE[0] - 0.05, VZ + 13); wall(VX + VW_GATE[1] + 0.05, VZ + 13, VX - 13, VZ + 13);
  wall(VX - 29, VZ + 17, VX - 29, VZ + 77); wall(VX - 29, VZ + 77, VX - 17, VZ + 77);
}
function vwSquares(parts) { // the open houses on the map of squares
  if (!VW.on) return; const set = (x, z, v) => { GRID.a[Math.floor((VZ + z - GRID.z0) / GRID.cs) * GRID.nx + Math.floor((VX + x - GRID.x0) / GRID.cs)] = v; }, val = { '#': 1, w: 2, '.': 0 };
  for (const H of VW.houses) for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) { const x = VW_X[0] + 1 + i * 2, z = H.walk + 1 + j * 2;
    set(x, z, i === 0 ? val[VW_PLAN.back[j]] : i === 4 ? val[VW_PLAN.street[j]] : j === 0 || j === 6 ? 1 : j === 3 ? (i === 2 ? 0 : 1) : 0); }
  for (const [kind, x, z] of [['crates', -20, 54], ['logs', -26, 47], ['hay', -26, 34], ['crates', -20, 21]]) placeCover(parts, kind, VX + x, VZ + z);
}
function vwStops(x, y, z) { // does the wall round a window or door, or the ceiling, stop a bullet here?
  if (!VW.on || mapMode !== 'normandy') return false; const lx = x - VILLAGE.x, lz = z - VILLAGE.z; if (lx < VW_X[0] || lx > VW_X[1]) return false;
  for (const H of VW.houses) { const t = lz - H.walk; if (t < 0 || t >= 14) continue; if (y > 2.95 && y < H.h) return true;
    const k = lx > VW_X[1] - 0.8 ? VW_PLAN.street : lx < VW_X[0] + 0.8 ? VW_PLAN.back : ''; if (!k) return false; const u = t % 2; return VW_HOLES[k[Math.floor(t / 2)]].some(([a, b, y0, y1]) => u >= a && u <= b && y >= y0 && y <= y1); }
  return false;
}
function vwTick() { // the sergeant points out the way round
  if (!VW.on || !VH.gardenHint || phase !== 'foot' || mapMode !== 'normandy' || foot.stage !== 'assault' || mt - VW.said < 150) return;
  if (Math.hypot(player.pos.x - VX + 7, player.pos.z - VZ - VW_AT[1] - 9) > 17 || player.pos.x < VX - 8) return;
  VW.said = mt; callout('That door on the left is open. Go through the house and get round behind them!', true, 'Sgt. Barnes');
}
