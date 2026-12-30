/* =====================================================================
   POINTE DU HOC: the headland, its cliff, the beach under it and the sea. Started from Iwo Jima's island (iwo_island.js); edit by hand.
   The sea is +z. You land facing the wall where the ropes hang (x about 3); the tip of the headland sticks out into the sea on your right.
   The land is two sheets that overlap (the beach below, the top above) and the cliff face is a shape of its own between them.
   Needs from the page: THREE, scene, camera, V, rand, pick, clamp, tf, mergeColored, DETAIL and CONFIG.land.
     iwBuild(group)    makes everything        iwH(x, z)      height of the ground (the top when you are inland of the cliff, else the beach)
     iwUpdate(dt)      every frame             iwInland(x, z) metres inland of the cliff's foot (negative = beach and sea, up to 60)
     cliffAt(s, y)     a place on the face     cliffS(x)      how far along the coast that is (only near the ropes)
   ===================================================================== */
const IW = CONFIG.land;
const iwHash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const iwStep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const iwMix = (a, b, t) => a + (b - a) * t;
const iwNoise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (iwHash(i, j) * (1 - u) + iwHash(i + 1, j) * u) * (1 - v) + (iwHash(i, j + 1) * (1 - u) + iwHash(i + 1, j + 1) * u) * v; }; // 0 to 1

/* ---------- The line of the cliff, and how far everything is from it ---------- */
const PH_WALL = [-13, 21]; // the stretch with the ropes: kept fairly straight
const PH_TOP = 33;       // height of the clifftop, in metres
const phCoast = []; // [x, z, outward x, outward z, metres along]
{
  let P = [[-2500, -62], [-800, -62], [-520, -46], [-330, -30], [-200, -15], [-100, -5], [-20, 0], [24, 0], [62, 4], [96, 17], [118, 46], [132, 84], [146, 108], [160, 98], [171, 58], [192, 10], [238, -30], [330, -60], [520, -86], [800, -100], [2500, -100]];
  for (let k = 0; k < 2; k++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], [c, d] = P[i + 1]; Q.push([a * 0.75 + c * 0.25, b * 0.75 + d * 0.25], [a * 0.25 + c * 0.75, b * 0.25 + d * 0.75]); } Q.push(P[P.length - 1]); P = Q; }
  const even = (P, step) => { const O = [P[0].slice()]; let left = step; for (let i = 1; i < P.length; i++) { let [ax, az] = P[i - 1]; const [bx, bz] = P[i]; let l = Math.hypot(bx - ax, bz - az); while (l >= left) { ax += (bx - ax) * left / l; az += (bz - az) * left / l; l -= left; O.push([ax, az]); left = step; } left -= l; } return O; };
  const norm = P => P.map((p, i) => { const a = P[Math.max(0, i - 3)], b = P[Math.min(P.length - 1, i + 3)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; });
  P = even(P, 1.5); const N = norm(P);
  P = P.map(([x, z], i) => { const s = i * 1.5, wall = z > -10 && z < 10 ? iwStep(PH_WALL[0] - 14, PH_WALL[0], x) * (1 - iwStep(PH_WALL[1], PH_WALL[1] + 14, x)) : 0, o = ((iwNoise(s / 62, 5) - 0.5) * 11 + (iwNoise(s / 17, 9) - 0.5) * 6.5 + (iwNoise(s / 6, 13) - 0.5) * 1.7) * (1 - wall * 0.86); return [x + N[i][0] * o, z + N[i][1] * o]; });
  P = even(P, 1.5); const M = norm(P); P.forEach((p, i) => phCoast.push([p[0], p[1], M[i][0], M[i][1], i * 1.5]));
}
const phLine = (s, o = [0, 0, 0, 0]) => { const f = clamp(s / 1.5, 0, phCoast.length - 1.001), i = Math.floor(f), t = f - i, a = phCoast[i], b = phCoast[i + 1]; for (let k = 0; k < 4; k++) o[k] = a[k] + (b[k] - a[k]) * t; return o; };
const cliffS = x => { let best = 0, d = 1e9; for (const p of phCoast) if (Math.abs(p[1]) < 14) { const q = Math.abs(p[0] - x); if (q < d) { d = q; best = p[4]; } } const i = Math.round(best / 1.5), a = phCoast[i], b = phCoast[i + (x > a[0] ? 1 : -1)]; return best + (b[4] - best) * clamp((x - a[0]) / ((b[0] - a[0]) || 1), 0, 1); };
const PH_G = { x0: -768, z0: -330, nx: 1537, nz: 541, far: 60, d: null }; // distances from the line, one a metre
{
  const G = PH_G, D = G.d = new Float32Array(G.nx * G.nz).fill(G.far * G.far), F = G.far;
  for (let i = 1; i < phCoast.length; i++) {
    const [ax, az] = phCoast[i - 1], [bx, bz] = phCoast[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, x0 = Math.max(0, Math.ceil(Math.min(ax, bx) - F - G.x0)), x1 = Math.min(G.nx - 1, Math.floor(Math.max(ax, bx) + F - G.x0)), z0 = Math.max(0, Math.ceil(Math.min(az, bz) - F - G.z0)), z1 = Math.min(G.nz - 1, Math.floor(Math.max(az, bz) + F - G.z0));
    for (let j = z0; j <= z1; j++) for (let k = x0; k <= x1; k++) { const x = G.x0 + k - ax, z = G.z0 + j - az, t = clamp((x * dx + z * dz) / l2, 0, 1), px = x - dx * t, pz = z - dz * t, q = px * px + pz * pz, o = j * G.nx + k; if (q < D[o]) D[o] = q; }
  }
  const cross = Array.from({ length: G.nx }, () => []); // where the line crosses each column: land lies behind an odd number of crossings
  for (let i = 1; i < phCoast.length; i++) { const [ax, az] = phCoast[i - 1], [bx, bz] = phCoast[i], lo = Math.min(ax, bx), hi = Math.max(ax, bx); for (let k = Math.max(0, Math.ceil(lo - G.x0)); k < G.nx && G.x0 + k < hi; k++) cross[k].push(az + (bz - az) * (G.x0 + k - ax) / (bx - ax)); }
  for (let k = 0; k < G.nx; k++) for (let j = 0; j < G.nz; j++) { const z = G.z0 + j, o = j * G.nx + k; let n = 0; for (const c of cross[k]) if (c > z) n++; D[o] = Math.sqrt(D[o]) * (n % 2 ? 1 : -1); }
}
function iwInland(x, z) { const G = PH_G, u = clamp(x - G.x0, 0, G.nx - 1.001), v = clamp(z - G.z0, 0, G.nz - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * G.nx + i, D = G.d; return (D[o] * (1 - a) + D[o + 1] * a) * (1 - b) + (D[o + G.nx] * (1 - a) + D[o + G.nx + 1] * a) * b; }

/* ---------- The two sheets of land ---------- */
const PH_BEACH = [[0, 3.3], [3, 2.7], [8, 2.15], [16, 1.35], [23, 0.35], [27, -0.35], [40, -2.2], [60, -6]]; // metres out from the cliff, height
const iwLine = (list, v) => { for (let i = 1; i < list.length; i++) if (v < list[i][0]) { const [a, b] = list[i - 1], [c, d] = list[i]; return b + (d - b) * clamp((v - a) / (c - a), 0, 1); } return list[list.length - 1][1]; };
function phLow(x, z, d) { // the beach: shingle, with banks of fallen cliff here and there at the foot
  const t = Math.max(0, -d), wall = z < 14 && x > PH_WALL[0] - 4 && x < PH_WALL[1] + 4 ? 0.25 : 1; let h = iwLine(PH_BEACH, t + (iwNoise(x / 23, z / 23 + 4) - 0.5) * 5);
  h += (iwNoise(x / 6, z / 6) - 0.5) * 0.45 * iwStep(30, 14, t) + (iwNoise(x / 2.1, z / 2.1) - 0.5) * 0.12;
  const heap = iwNoise(x / 19 + 8, z / 19); return h + wall * iwStep(0.42, 0.8, heap) * 5.5 * iwStep(9 + heap * 4, 1, t);
}
const phHigh = (x, z) => PH_TOP - 5 * iwStep(260, 700, Math.abs(x)) + (iwNoise(x / 55 + 9, z / 55) - 0.5) * 3 + (iwNoise(x / 17, z / 17) - 0.5) * 1.1 + 9 * iwStep(-250, -900, z) * iwNoise(x / 260, z / 260);

/* ---------- Where the battery stands: [across, toward the sea, turned]. The ground is levelled and dug out to fit ---------- */
const PH_SITE = {
  casemate: [[52, -52, 0.1], [104, -30, 0.22]], pit: [[10, -66, 0], [-36, -48, -0.1], [150, -12, 0.3]], lookout: [[146, 69, 0]], shelter: [[26, -108, 0.2], [122, -100, -0.3]], wreck: [[84, -90, 0.5], [-66, -76, 1.2]],
  gun: [[130, -268, 1.5], [152, -261, 1.62], [141, -287, 1.45], [168, -281, 1.6], [179, -302, 1.5]], // the hidden guns, turned toward Utah Beach
  orchard: [102, 192, -318, -250], lane: [[44, -174], [56, -190], [80, -211], [91, -232], [112, -250], [117, -258]], // the lane down to them, sunk between hedges
};
const PH_SIZE = { casemate: [7.6, 9.2], pit: [6.4, 6.4], lookout: [5.2, 6.6], shelter: [5, 5.6], wreck: [4.5, 4.5], gun: [4.5, 5] }; // half width and half depth of the level ground
const phRoad = x => -168 + 7 * Math.sin(x / 75); // the coast road runs across, behind the battery
const phPads = []; for (const k in PH_SIZE) for (const [x, z, a] of PH_SITE[k]) phPads.push({ k, x, z, s: Math.sin(a), c: Math.cos(a), w: PH_SIZE[k][0], d: PH_SIZE[k][1], R: Math.hypot(...PH_SIZE[k]) + 5, y: phHigh(x, z) + 0.15 });
const phLane = (x, z) => { let best = 99, L = PH_SITE.lane, n = L.length - 1; for (let i = 0; i < n; i++) { const [ax, az] = L[i], dx = L[i + 1][0] - ax, dz = L[i + 1][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t) + (i === 0 ? 4 * (1 - iwStep(0, 0.45, t)) : i === n - 1 ? 4 * iwStep(0.2, 1, t) : 0); if (d < best) best = d; } return best; };
function phDig(h, x, z) {
  for (const p of phPads) {
    const dx = x - p.x, dz = z - p.z; if (dx > p.R || dx < -p.R || dz > p.R || dz < -p.R) continue; const a = dx * p.c - dz * p.s, b = dx * p.s + dz * p.c, k = 1 - iwStep(0.2, 5, Math.hypot(Math.max(Math.abs(a) - p.w, 0), Math.max(Math.abs(b) - p.d, 0))); let t = p.y - 0.06;
    if (p.k === 'pit') { if (Math.hypot(a, b) < 6.05) t = p.y - 1.06; else if (Math.abs(a) < 1.6 && b < -4) t = p.y - 1.06 * iwStep(-10.5, -6.2, b); } else if (p.k === 'shelter' && Math.abs(a) < 1.2 && b > 2.3 && b < 5.8) t = p.y - 1.35 * iwStep(5.8, 3.4, b); else if (p.k === 'casemate' && Math.abs(a) < 6 && Math.abs(b) < 7) t = p.y - 0.16;
    h += (t - h) * k;
  }
  if (z > -40 || (z < -78 && z > -158 && x > 36 && x < 82)) for (const [bx, bz, a] of IW.banks) { const dx = x - bx, dz = z - bz; if (dx * dx + dz * dz > 14) continue; const u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a), k = 1 - iwStep(0.25, 1.35, Math.abs(v) + 0.18 * Math.sin(u * 2.3 + bx)); h += k * (1 - iwStep(1.3, 2.7, Math.abs(u))) * (0.95 + 0.16 * Math.sin(u * 3.1 + bz)); }
  if (z < -150 && z > -330) { const r = Math.abs(z - phRoad(x)); if (r < 9) h += (phHigh(x, phRoad(x)) + 0.12 - h) * (1 - iwStep(3, 9, r)); if (x > 30 && x < 130 && z > -265) { const l = phLane(x, z); if (l < 7) h += -1.4 * (1 - iwStep(1.3, 3, l)) + 0.8 * iwStep(2.4, 3.8, l) * (1 - iwStep(4.6, 7, l)) * (z > -187 ? iwStep(2.4, 3.8, Math.abs((x - 44) * 0.8 + (z + 174) * 0.6)) : 1); } /* no bank across the mouth of the lane */ }
  return h;
}
const phWorn = (x, z) => { let w = z < -170 && x > 30 && x < 130 ? 0.95 * (1 - iwStep(1, 2.6, phLane(x, z))) : 0; for (const p of phPads) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.R) w = Math.max(w, (p.k === 'gun' ? 0.5 : 0.85) * (1 - iwStep(p.R - 7, p.R, d))); } return w; }; // bare earth
const phFree = (x, z, s = 0) => z > 60 && phPads.every(p => p.z < 60 || Math.hypot(p.x - x, p.z - z) > p.R) || !(phPads.some(p => { const dx = x - p.x, dz = z - p.z; return p.k !== 'wreck' && Math.abs(dx * p.c - dz * p.s) < p.w && Math.abs(dx * p.s + dz * p.c) < p.d; }) || Math.abs(z - phRoad(x)) < 3 + s || (z < -170 && z > -262 && x > 30 && x < 130 && phLane(x, z) < 1.8 + s)); // no stones or grass indoors, on the road or in the lane
const PH_TALL = { casemate: [6.7, 7.5, 5.2], lookout: [4.7, 5.4, 3.4], shelter: [4.4, 3.6, 1.2], wreck: [3.4, 3, 1.8] }; // (for the shadows they throw)
const phTrees = []; { const [x0, x1, z0, z1] = PH_SITE.orchard; for (let i = 0; i < 11; i++) for (let j = 0; j < 9; j++) { const x = x0 + 5 + i * 8 + (iwHash(i, j) - 0.5) * 2, z = z0 + 4 + j * 7.6 + (iwHash(j, i + 40) - 0.5) * 2; if (x > x1 - 2 || z > z1 - 3 || iwHash(i + 9, j) < 0.1 || PH_SITE.gun.some(g => Math.hypot(g[0] - x, g[1] - z) < 6.2) || Math.hypot(x - 117, z + 256) < 6) continue; phTrees.push([x, z]); } }
function phTall(x, z) { let t = 0; for (const p of phPads) { const T = PH_TALL[p.k]; if (!T) continue; const dx = x - p.x, dz = z - p.z; if (Math.abs(dx * p.c - dz * p.s) < T[0] && Math.abs(dx * p.s + dz * p.c) < T[1]) t = Math.max(t, T[2]); } if (z < -172 && z > -262 && x > 30 && x < 130) { const l = phLane(x, z); if (l > 3.6 && l < 5.6) t = 2; } if (z < -245 && z > -322 && x > 95) for (const [a, b] of phTrees) if (Math.abs(a - x) < 1.9 && Math.abs(b - z) < 1.9) t = 3.4; return t; }

/* ---------- Bomb and shell craters (the same ones every time) ---------- */
const iwCraters = new Map(), iwCraterList = [];
{
  const add = (x, z, r) => { iwCraterList.push([x, z, r]); const R = r * 1.7; for (let i = Math.floor((x - R) / 16); i <= Math.floor((x + R) / 16); i++) for (let j = Math.floor((z - R) / 16); j <= Math.floor((z + R) / 16); j++) { const k = i * 1000 + j; if (!iwCraters.has(k)) iwCraters.set(k, []); iwCraters.get(k).push([x, z, r]); } };
  for (const [x, z, r] of IW.beachCraters) add(x, z, r); let n = 0; for (let k = 0; n < IW.craters && k < 9000; k++) {
    const x = -150 + iwHash(k, 1) * 400, z = -170 + iwHash(k, 2) * 280, d = iwInland(x, z), r = d < 0 ? 1.2 + iwHash(k, 3) * 2 : 2 + Math.pow(iwHash(k, 3), 1.7) * 7.5; if (phPads.some(p => Math.hypot(p.x - x, p.z - z) < p.R - 3 + r * 1.3) || Math.abs(z - phRoad(x)) < 5 + r * 1.5) continue; if (d < -17 || (d < 0 && (d > -r - 4 || k % 5)) || (d > 0 && d < 2) || (x > PH_WALL[0] - r * 1.8 && x < PH_WALL[1] + r * 1.8 && z > -r * 1.8 - 5)) continue;
    if (iwHash(k, 4) > iwStep(-170, -70, z) * iwStep(-150, -40, x) + 0.12) continue; if (iwCraterList.some(c => Math.hypot(c[0] - x, c[1] - z) < (c[2] + r) * 0.82)) continue; add(x, z, r); n++;
  }
  for (const [x, z, r] of IW.foxholes) add(x, z, r);
}
const phHole = (h, x, z, low) => { const list = iwCraters.get(Math.floor(x / 16) * 1000 + Math.floor(z / 16)); if (list) for (const [cx, cz, r] of list) { if (low !== r < 3.3 && low) continue; const q = Math.hypot(x - cx, z - cz) / r + (iwNoise(x / 2.1, z / 2.1) - 0.5) * 0.3 + (iwNoise(x / 0.8, z / 0.8) - 0.5) * 0.08; if (q < 1.7) h += q < 1 ? -Math.min(3.4, r * 0.42) * (1 - q * Math.abs(q)) + 0.13 * r * q * q : 0.13 * r * (1 - iwStep(1, 1.7, q)); } return h; };
const phSheet = [(x, z) => phHole(phLow(x, z, iwInland(x, z)), x, z, true), (x, z) => phDig(phHole(phHigh(x, z), x, z, false), x, z)]; // 0 = the beach, 1 = the top
const iwH0 = (x, z) => phSheet[iwInland(x, z) > 0 ? 1 : 0](x, z);
const iwCache = [new Map(), new Map()]; // corners of the 1 m squares near you, worked out once
const phCorner = (k, i, j) => { const C = iwCache[k], n = (i + 4000) * 10000 + j + 4000; let h = C.get(n); if (h === undefined) { if (C.size > 60000) C.clear(); h = phSheet[k](i, j); C.set(n, h); } return h; };
const iwH = (x, z) => { const k = iwInland(x, z) > 0 ? 1 : 0, i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j; return (phCorner(k, i, j) * (1 - u) + phCorner(k, i + 1, j) * u) * (1 - v) + (phCorner(k, i, j + 1) * (1 - u) + phCorner(k, i + 1, j + 1) * u) * v; };
const iwDepth = (x, z) => Math.max(0, -iwH(x, z));

/* ---------- The cliff face ---------- */
const PH_LEDGE = [11.8, 22]; // two ledges across the wall with the ropes, where you can rest your feet (height)
const PH_S = [cliffS(PH_WALL[0]), cliffS(PH_WALL[1])];
function cliffOut(s, y) { // how far the face stands out from the line, in metres (always more than 0.3)
  const k = y / PH_TOP, wall = iwStep(PH_S[0] - 6, PH_S[0] + 1, s) * (1 - iwStep(PH_S[1] - 1, PH_S[1] + 6, s)), soft = 1 - wall * 0.6, dip = (iwNoise(s / 34, 2) - 0.5) * 3.4; // (the layers tilt a little)
  const L = (y + dip) / 2.3, f = Math.floor(L), step = iwHash(f, 21) + (iwHash(f + 1, 21) - iwHash(f, 21)) * iwStep(0.72, 1, L - f); // layers of rock, harder ones stick out
  let o = 0.75 + 1.5 * (1 - k) * (1 - k) + (step - 0.5) * 0.85 * soft + iwNoise(s / 7.3, y / 19 + 3) * 2.1 * soft + (iwNoise(s / 2.7 + 5, y / 2.1) - 0.5) * 0.75 * soft + (iwNoise(s / 0.95, y / 0.8) - 0.5) * 0.26;
  const crack = Math.abs(iwNoise(s / 4.1 + iwNoise(y / 5, 3) * 0.7, 31) - 0.5); o -= iwStep(0.05, 0, crack) * 0.8 * soft;
  o += iwStep(0.8, 0.9, k) * (0.45 - (iwNoise(s / 5, 41)) * 0.9) * soft; // the soft clay at the top: slumped here, overhanging there
  if (wall) for (const q of PH_LEDGE) o += wall * 0.75 * iwStep(q + 0.25, q - 0.1, y) * iwStep(q - 2.6, q - 0.3, y);
  return Math.max(0.3, o);
}
const cliffAt = (s, y, more = 0, v = V()) => { const c = phLine(s), o = cliffOut(s, y) + more; return v.set(c[0] + c[2] * o, y, c[1] + c[3] * o); };
const phRim = s => { const c = phLine(s); return phSheet[1](c[0] - c[2] * 0.6, c[1] - c[3] * 0.6); };
function phCliff(G) {
  const mat = phCliffMat(), S = IW_SUN, P = V(), A = V(), B = V(), total = phCoast[phCoast.length - 1][4], mid = (PH_S[0] + PH_S[1]) / 2;
  for (let s0 = 0; s0 < total; s0 += 48) {
    const c0 = phLine(s0 + 24); if (Math.abs(c0[0]) > 2050) continue; const off = Math.hypot(c0[0] - 4, c0[1]) - 24, cell = off < 30 ? 0.55 : off < 130 ? 1.1 : off < 330 ? 2.2 : off < 900 ? 5 : 9, ns = Math.ceil(48 / cell), nr = Math.ceil(35 / cell / (off < 30 ? 1 : 0.8)), W = ns + 3, R = nr + 6, pos = new Float32Array(W * R * 3), q = new Float32Array(W * R * 3);
    for (let i = 0; i < W; i++) {
      const s = s0 + (i - 1) * 48 / ns, c = phLine(s), top = phRim(s), foot = -0.6, tx = c[3], tz = -c[2], ds = S.x * tx + S.z * tz, dn = S.x * c[2] + S.z * c[3];
      for (let j = 0; j < R; j++) { // the last few rows bend over the edge and lie on the grass
        const over = j - nr - 1, y = over > 0 ? top : foot + (top - foot) * Math.max(-0.02, (j - 1) / nr), o0 = cliffOut(s, y); let o = o0, yy = y; if (over > 0) { o = [0, o0 - 0.25, -0.5, -1.7, -3][over]; yy = (o > -0.3 ? top : phSheet[1](c[0] + c[2] * o, c[1] + c[3] * o)) + [0, 0.1, 0.09, 0.05, -0.12][over]; }
        const n = j * W + i; pos[n * 3] = c[0] + c[2] * o; pos[n * 3 + 1] = yy; pos[n * 3 + 2] = c[1] + c[3] * o; let lit = 1, ao = 1;
        if (over <= 0) { ao = 0; for (const [a, b] of [[1.2, 0], [-1.2, 0], [0, 1.2], [3, 1], [-3, 1], [0, 3]]) ao += clamp(cliffOut(s + a, y + b) - o0, -0.4, 1.6); ao = clamp(1 - ao / 6 * 1.05, 0.35, 1.15);
          for (let t = 0.5; t < 11; t *= 1.45) { const h = o0 + dn * t, over = cliffOut(s + ds * t, y + S.y * t) - h; if (y + S.y * t > top) break; if (over > 0) lit = Math.min(lit, 1 - clamp(over / (0.15 + t * 0.09), 0, 1)); } if (dn < 0) lit *= iwStep(-0.35, 0, dn); }
        q[n * 3] = ao; q[n * 3 + 1] = lit; q[n * 3 + 2] = s;
      }
    }
    const nor = new Float32Array(pos.length), I = [], at = (i, j, v) => v.fromArray(pos, (clamp(j, 0, R - 1) * W + clamp(i, 0, W - 1)) * 3), C = V(), D = V();
    for (let j = 0; j < R; j++) for (let i = 0; i < W; i++) { at(i + 1, j, A).sub(at(i - 1, j, C)); at(i, j + 1, B).sub(at(i, j - 1, D)); P.crossVectors(A, B).normalize(); P.toArray(nor, (j * W + i) * 3); }
    for (let j = 1; j < R - 1; j++) for (let i = 1; i < W - 1; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if ((i + j) % 2) I.push(a, b, d, a, d, c); else I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('mk', new THREE.BufferAttribute(q, 3)); g.setIndex(I); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.userData.painted = true; G.add(m);
  }
  { // the rock standing in the sea off the tip
    const g = new THREE.CylinderGeometry(4.2, 7, 21, 40, 26), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 10.5, a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i)); if (r < 0.01) continue; const u = Math.abs(a) * 5, k = 1 + ((cliffOut(300 + u, y) - 2.2) * 0.75) / r; p.setXYZ(i, p.getX(i) * k, y - 1 + (y > 20 ? iwNoise(a * 3, 1) * 2 : 0), p.getZ(i) * k); } g.computeVertexNormals(); const q = new Float32Array(p.count * 3).fill(1); for (let i = 0; i < p.count; i++) q[i * 3 + 2] = Math.abs(Math.atan2(p.getZ(i), p.getX(i))) * 5; g.setAttribute('mk', new THREE.BufferAttribute(q, 3)); const m = new THREE.Mesh(g, mat); m.position.set(150, 0, 127); m.userData.painted = true; G.add(m);
  }
}

/* ---------- One picture of the whole place: sun and shade, hollows, height near the sea, distance from the cliff ---------- */
const IW_SUN = V(...IW.sunFrom).normalize();
const IW_MAP = { x0: -768, z0: -330, w: 1536, d: 540, nx: 768, nz: 270 }; // 2 m a dot
function iwPicture() {
  const { x0, z0, w, nx, nz } = IW_MAP, cs = w / nx, H = new Float32Array(nx * nz), out = new Uint8Array(nx * nz * 4);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * cs, z = z0 + (j + 0.5) * cs; H[j * nx + i] = iwH0(x, z) + (z < 90 && x > -80 && x < 200 ? phTall(x, z) : 0); }
  const at = (i, j) => i < 0 || j < 0 || i >= nx || j >= nz ? -9 : H[Math.floor(j) * nx + Math.floor(i)], flat = Math.hypot(IW_SUN.x, IW_SUN.z), ux = IW_SUN.x / flat, uz = IW_SUN.z / flat, up = IW_SUN.y / flat * cs;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, h = H[k], d = iwInland(x0 + (i + 0.5) * cs, z0 + (j + 0.5) * cs); let lit = 1, open = 0;
    if (h > -1) { for (let s = 1.2; s < 36; s += s < 8 ? 0.8 : 2) { const over = at(i + 0.5 + ux * s, j + 0.5 + uz * s) - h - up * s; if (over > 0) lit = Math.min(lit, 1 - clamp(over / (0.4 + s * 0.1), 0, 1)); if (h + up * s > PH_TOP + 6 || !lit) break; }
      for (let a = 0; a < 8; a++) { let m = 0; for (const s of [1.5, 3, 7]) m = Math.max(m, (at(i + 0.5 + Math.cos(a * 0.785) * s, j + 0.5 + Math.sin(a * 0.785) * s) - h) / (s * cs)); open += 1 / (1 + Math.min(m, 2) * 1.5); } open /= 8; } else open = 1;
    out[k * 4] = lit * 255; out[k * 4 + 1] = open * 255; out[k * 4 + 2] = clamp((h + 8) / 16, 0, 1) * 255; out[k * 4 + 3] = clamp((d + 16) / 32, 0, 1) * 255;
  }
  const t = new THREE.DataTexture(out, nx, nz, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function iwGrain(seed) { // a repeating picture: red = soft patches, green = grains, blue = small stones
  const N = 256, d = new Uint8Array(N * N * 4), n = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), q = (g, h) => iwHash((g % p) + seed, (h % p) + p); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4, a = n(x / 64, y / 64, 4) * 0.4 + n(x / 32, y / 32, 8) * 0.3 + n(x / 16, y / 16, 16) * 0.2 + n(x / 8, y / 8, 32) * 0.1, b = n(x / 4, y / 4, 64) * 0.5 + iwHash(x + seed, y) * 0.5, c = iwStep(0.72, 0.86, n(x / 5.12, y / 5.12, 50)); d[k] = a * 255; d[k + 1] = b * 255; d[k + 2] = c * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/* ---------- Two close-up pictures: broken rock, and a beach of pebbles (repeating; red = height, green and blue = slope, alpha = each stone's own shade) ---------- */
function phStones(kind) {
  const N = 512, H = new Float32Array(N * N), T = new Float32Array(N * N), rock = kind === 'rock';
  const layer = (nx, ny, seed, size, fn) => { // cells of stone: the two nearest middles tell where the cracks run
    const C = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) C.push([i + 0.5 + (iwHash(i + seed, j) - 0.5) * 0.85, j + 0.5 + (iwHash(i, j + seed) - 0.5) * 0.85, iwHash(i + seed, j + 9), iwHash(i + 3, j + seed) - 0.5, iwHash(i + seed, j + 31) - 0.5]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const wx = x / N * nx + (rock ? (iwNoise(x / 29, y / 29 + seed) - 0.5) * 0.5 * iwStep(0, 40, Math.min(x, y, N - x, N - y)) : 0), wy = y / N * ny, i0 = Math.floor(wx), j0 = Math.floor(wy); let a = 9, b = 9, c = null, dx = 0, dy = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const I = i0 + i, J = j0 + j, q = C[((J % ny) + ny) % ny * nx + ((I % nx) + nx) % nx], ex = wx - (q[0] + I - ((I % nx) + nx) % nx), ey = wy - (q[1] + J - ((J % ny) + ny) % ny), d = Math.hypot(ex, ey); if (d < a) { b = a; a = d; c = q; dx = ex; dy = ey; } else if (d < b) b = d; } fn(y * N + x, b - a, a, c, dx, dy); } };
  if (rock) { layer(5, 9, 11, 1, (k, e, a, c, dx, dy) => { H[k] = c[2] * 0.5 + (c[3] * dx + c[4] * dy) * 0.55 - 0.5 * iwStep(0.07, 0, e); T[k] = 0.3 + c[2] * 0.4 - 0.3 * iwStep(0.05, 0, e); }); layer(14, 26, 47, 1, (k, e, a, c, dx, dy) => { H[k] += c[2] * 0.2 + (c[3] * dx + c[4] * dy) * 0.22 - 0.16 * iwStep(0.1, 0, e); T[k] += c[2] * 0.22 - 0.12 * iwStep(0.09, 0, e); }); layer(46, 70, 83, 1, (k, e, a, c) => { H[k] += c[2] * 0.045; T[k] += c[2] * 0.1; }); }
  else { layer(11, 11, 5, 1, (k, e, a, c) => { const m = iwStep(0, 0.4, e); H[k] = c[2] > 0.55 ? m * 0.6 : 0; T[k] = c[2] > 0.55 && e > 0.03 ? 0.4 + c[3] : -1; }); layer(27, 27, 61, 1, (k, e, a, c) => { const m = iwStep(0, 0.55, e) * 0.3; if (H[k] < 0.12) { H[k] = m; T[k] = e > 0.05 ? 0.4 + c[3] * 0.9 : 0; } }); }
  const out = new Uint8Array(N * N * 4), at = (x, y) => H[((y + N) % N) * N + (x + N) % N], g = rock ? 5.5 : 5; let lo = 9, hi = -9; for (const h of H) { lo = Math.min(lo, h); hi = Math.max(hi, h); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x; out[k * 4] = (H[k] - lo) / (hi - lo) * 255; out[k * 4 + 1] = clamp(0.5 + (at(x + 1, y) - at(x - 1, y)) * g * 0.5, 0, 1) * 255; out[k * 4 + 2] = clamp(0.5 + (at(x, y + 1) - at(x, y - 1)) * g * 0.5, 0, 1) * 255; out[k * 4 + 3] = clamp(T[k], 0, 1) * 255; }
  const t = new THREE.DataTexture(out, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

/* ---------- Colours shared by land, sea and sky ---------- */
const iwU = { // one set of numbers for every shader, so the haze always matches the horizon
  time: { value: 0 }, sun: { value: IW_SUN }, sunC: { value: new THREE.Color(IW.sunColour).multiplyScalar(IW.sunPower) }, skyC: { value: new THREE.Color(IW.shadeColour).multiplyScalar(IW.shadePower) },
  hazeC: { value: new THREE.Color(IW.haze) }, haze: { value: IW.hazeThick }, zenC: { value: new THREE.Color(IW.zenith) }, dry: { value: new THREE.Vector4(1e6, 1e6, 0, 1) }, grey: { value: IW.cloud }, caveOn: { value: 0 }, niteK: { value: 0 }, nl: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, nc: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 1)) }, // (niteK: 1 = night; nl, nc: up to four lights in the dark: place and strength, colour and how far)
  torchP: { value: V() }, torchD: { value: V(0, 0, -1) }, torchC: { value: new THREE.Color(0, 0, 0) }, lamps: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, flashL: { value: new THREE.Vector4(0, 0, 0, 0) },
  isle: { value: null }, grain: { value: null }, rockT: { value: null }, pebT: { value: null }, box: { value: new THREE.Vector4(IW_MAP.x0, IW_MAP.z0, 1 / IW_MAP.w, 1 / IW_MAP.d) },
};
const IW_COMMON = `
  uniform float time, haze; uniform vec3 sun, sunC, skyC, hazeC, zenC; uniform sampler2D isle, grain; uniform vec4 box, dry, flashL, lamps[4]; uniform float grey, caveOn; uniform vec3 torchP, torchD, torchC; varying vec3 vW;
  vec3 caveLight(vec3 N) { // under the ground: your flashlight, the nearest lamps (w below 0 = daylight coming in), and gun flashes
    vec3 d = vW - torchP; float r = length(d); d /= max(r, .001); float c = dot(d, torchD), cone = .5 * smoothstep(.78, .93, c) + .6 * smoothstep(.92, .985, c); vec3 L = vec3(.02, .022, .028) * (.7 + .3 * N.y) + torchC * (cone * (.2 + .8 * max(dot(N, -d), 0.)) / (1. + .02 * r + .022 * r * r) + .07 / (1. + r));
    for (int i = 0; i < 4; i++) { vec3 q = lamps[i].xyz - vW; float s = length(q), w = lamps[i].w; L += (w < 0. ? vec3(.8, .92, 1.) * -w : vec3(1., .56, .24) * w) * (.35 + .65 * max(dot(N, q / max(s, .001)), 0.)) / (1. + .55 * s * s); }
    vec3 f = flashL.xyz - vW; return L + vec3(1., .78, .45) * flashL.w / (1. + .12 * dot(f, f)); }
  vec3 hazed(vec3 c, float d, float y) { vec3 to = normalize(vW - cameraPosition); float k = 1. - exp(-d * haze * mix(1., .55, clamp(y / 90., 0., 1.))); return mix(c, hazeC + sunC * .05 * pow(max(dot(to, sun), 0.), 6.), k); }
  uniform float niteK; uniform vec4 nl[4], nc[4];
  vec3 skyN() { vec3 L = skyC; if (niteK > .01) { vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); for (int i = 0; i < 4; i++) { vec3 q = nl[i].xyz - vW; float s = dot(q, q); L += nc[i].rgb * nl[i].w * (.3 + .7 * max(dot(n, q) * inversesqrt(s + .01), 0.)) / (1. + s / nc[i].w); } } return L; } // the sky's light, and at night flares, fires and gun flashes
  #define skyC skyN()
`;
const iwShader = (vertex, fragment, o = {}) => new THREE.ShaderMaterial(Object.assign({ uniforms: iwU, vertexShader: `varying vec3 vW; ${o.attr || ''} ${o.vary || ''} void main() { ${vertex} }`, fragmentShader: `${IW_COMMON} ${o.vary || ''} ${o.head || ''} void main() { ${fragment} }`, extensions: { derivatives: true } }, o.more || {}));

/* ---------- The ground: big squares far away, 1 m squares at your feet ---------- */
const iwLand = { group: null, roots: [], made: 0, live: [], n: 32, mat: null, I: null };
const PH_BUMP = `
    uniform sampler2D rockT, pebT;
    vec2 bump(vec2 uv, float s) { float e = .006, o = texture2D(grain, uv).r; return (vec2(texture2D(grain, uv + vec2(e, 0.)).r, texture2D(grain, uv + vec2(0., e)).r) - o) * s; }
    vec3 turfC(vec2 p, vec2 q, float fine, float mid, float sm) { return mix(vec3(.125, .135, .07), vec3(.29, .285, .16), clamp(mid * .6 + sm * .5 + fine * .5 - .4, 0., 1.)); }
    vec3 clayC(float mid, float sm, float fine) { return mix(vec3(.17, .142, .11), vec3(.43, .378, .3), clamp(mid * .55 + sm * .55 + fine * .4 - .32, 0., 1.)); }`;
function iwLandMat() {
  return iwShader('vN = normal; vK = mk; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;', `
    vec4 m = texture2D(isle, (vW.xz - box.xy) * box.zw); float cd = m.a * 32. - 16., high = step(1.5, vK.y), rough = vK.y - 2. * high; if (high > .5 && cd < 1.1) discard;       // (the cliff face covers the edge)
    float d = distance(vW, cameraPosition), near = 1. - smoothstep(14., 70., d); if (high < .5) m.r = max(m.r, 0.);
    vec2 p = vW.xz, q = vec2(p.x * .8 - p.y * .6, p.x * .6 + p.y * .8); vec3 N = normalize(vN);
    vec3 big = texture2D(grain, q / 210.).rgb, mid = texture2D(grain, p / 37.).rgb, sm = texture2D(grain, q / 7.3).rgb, tiny = texture2D(grain, p / 1.9).rgb, peb = texture2D(grain, q / 3.1).rgb; float fine = mix(.5, tiny.g, near), wet = 0.; vec3 c; vec2 g;
    if (high > .5) { // the top: grass torn open down to the clay by weeks of bombing; farther off, fields and hedges
      float bare = smoothstep(.3, .62, rough + (sm.r - .5) * .7 + (tiny.r - .5) * .25 * near + smoothstep(.12, .4, 1. - N.y) * .5);
      vec3 grass = turfC(p, q, fine, mid.r, sm.r); grass = mix(grass, vec3(.33, .3, .17), smoothstep(.5, .7, big.r) * .5); float blade = (texture2D(grain, vec2(p.x * 1.3, p.y) / 1.1).g - .5) * near; grass *= 1. + blade * .7;
      float f = smoothstep(-150., -210., p.y) * smoothstep(6., 34., length(max(vec2(30. - p.x, 0.), 0.) + max(vec2(p.x - 196., -322. - p.y), 0.))); if (f > 0.) { vec2 w = q + (big.rg - .5) * 60., cell = floor(w / vec2(120., 85.)), e = abs(fract(w / vec2(120., 85.)) - .5) * vec2(120., 85.); float h = fract(sin(dot(cell, vec2(12.99, 78.23))) * 437.5); vec3 field = h < .4 ? vec3(.2, .235, .1) : h < .7 ? vec3(.36, .335, .175) : vec3(.27, .26, .13); field *= .8 + .4 * mid.r; field = mix(vec3(.07, .09, .045), field, smoothstep(1.6, 3.4, min(60. - e.x, 42.5 - e.y) + (sm.r - .5) * 3.)); grass = mix(grass, field, f); }
      vec3 clay = clayC(mid.r, sm.r, fine); clay += (tiny.b * .5 + peb.b * .5) * near * .06; clay *= .82 + .36 * smoothstep(-.4, .6, vW.y - 31.5);
      c = mix(grass, clay, bare); float rd = abs(p.y + 168. - 7. * sin(p.x / 75.)), way = 1. - smoothstep(2.5, 3.2, rd + (sm.r - .5) * .9); if (way > 0.) { vec3 gravel = mix(vec3(.3, .285, .26), vec3(.47, .45, .41), clamp(mid.r * .5 + sm.r * .4 + fine * .5 - .2, 0., 1.)); gravel *= 1. - .22 * smoothstep(.5, 0., rd) + .12 * smoothstep(.5, .1, abs(rd - 1.1)); c = mix(c, gravel, way); } g = bump(q / 7.3, 3.4) * (1. - smoothstep(60., 220., d)) + (vec2(tiny.g, texture2D(grain, p / 1.9 + .013).g) - .5) * mix(.5, .34, bare) * near;
    } else { // the beach: shingle and flat stones, clay washed down near the foot, dark and shiny where the sea reaches
      float stone = peb.g * .5 + tiny.g * .5; vec4 P1 = texture2D(pebT, (p + (sm.rg - .5) * .4) / 1.9), P2 = texture2D(pebT, q / 5.3 + .4); float n2 = 1. - smoothstep(25., 120., d); vec3 sh = mix(vec3(.32, .298, .262), vec3(.68, .64, .57), clamp(stone * .6 + mid.r * .7 - .2, 0., 1.)); sh *= mix(1., (.5 + .95 * P1.a) * (.62 + .5 * P1.r), near) * mix(1., .66 + .75 * P2.a, n2 * .8);
      sh = mix(sh, vec3(.36, .3, .24), smoothstep(.55, .75, sm.g) * .4); sh = mix(sh, vec3(.17, .175, .165), smoothstep(.6, .8, tiny.r) * .5 * near);
      float clayy = smoothstep(-8., -1., cd + (sm.r - .5) * 12.) * .7; c = mix(sh, clayC(mid.r, sm.r, fine) * .92, clayy);
      wet = 1. - smoothstep(.35, 1.15, vW.y + (sm.r - .5) * .5 + sin(time * .55 + vW.x * .03) * .16); c *= 1. - .48 * wet; c = mix(c, vec3(.07, .085, .045), smoothstep(.58, .72, sm.r * .6 + mid.g * .4) * smoothstep(1.7, .6, vW.y) * .7);
      g = bump(q / 3.1, 3.2) * near + (P1.gb - .5) * 2.2 * near + (P2.gb - .5) * vec2(1.) * n2 + bump(q / 7.3, 2.) * (1. - smoothstep(60., 200., d));
    }
    N = normalize(N + vec3(-g.x, 0., -g.y)); float lit = m.r * max(dot(N, sun), 0.); vec3 V = normalize(cameraPosition - vW);
    c = c * vK.x * (skyC * m.g * (.55 + .45 * N.y) + sunC * lit) + wet * (hazeC * .3 + sunC * .25 * m.r * pow(max(dot(N, normalize(V + sun)), 0.), 40.)) * pow(1. - max(dot(N, V), 0.), 1.5);
    gl_FragColor = vec4(hazed(c, d, vW.y), 1.);`, { vary: 'varying vec3 vN; varying vec2 vK;', attr: 'attribute vec2 mk;', head: PH_BUMP });
}
function phCliffMat() { // layers of pale stone below, brown clay on top, rain streaks, tufts of green, grass hanging over the edge
  return iwShader('vN = mat3(modelMatrix) * normal; vK = mk; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;', `
    float d = distance(vW, cameraPosition), near = 1. - smoothstep(9., 45., d), far = 1. - smoothstep(60., 260., d); vec3 N = normalize(vN); vec2 p = vW.xz; vec2 f = N.y > .6 && vW.y > 23. ? p : vec2(vK.z, vW.y);
    vec3 big = texture2D(grain, f / vec2(61., 43.)).rgb, mid = texture2D(grain, f / vec2(17., 9.)).rgb, sm = texture2D(grain, f / vec2(4.3, 2.6)).rgb, tiny = texture2D(grain, f / 1.05).rgb, lay = texture2D(grain, vec2(f.x / 46., (f.y + big.g * 1.5) / 5.2)).rgb, lay2 = texture2D(grain, vec2(f.x / 19., f.y / 1.5)).rgb, streak = texture2D(grain, vec2(f.x / 5.2, f.y / 58.)).rgb;
    float y = vW.y + (mid.r - .5) * 9. + (big.r - .5) * 14. + (streak.r - .5) * 7., clayey = smoothstep(18., 29., y), fine = mix(.5, tiny.g, near);
    vec3 stone = mix(vec3(.22, .205, .18), vec3(.59, .55, .475), clamp(lay.r * .85 + (lay2.r - .5) * .8 * far + sm.r * .35 + fine * .3 - .42, 0., 1.)); stone = mix(stone, vec3(.5, .4, .27), smoothstep(.5, .72, mid.g * .5 + big.r * .5) * .45);
    vec3 clay = clayC(mid.r, sm.r, fine) * vec3(1.02, 1.03, 1.06); clay = mix(clay, vec3(.5, .46, .4), smoothstep(.6, .78, lay2.r) * .5); vec3 c = mix(stone, clay, clayey);
    c *= 1. - .42 * smoothstep(.52, .72, streak.r) * (.4 + .6 * mid.r); c = mix(c, vec3(.09, .1, .055), smoothstep(.62, .8, sm.g * .4 + mid.r * .4 + streak.g * .25 + max(N.y, 0.) * .5 - .04) * .75); // rain streaks, green in the damp cracks and on ledges
    vec2 w = f; vec4 R1 = texture2D(rockT, w / vec2(9.7, 8.3)), R2 = texture2D(rockT, w / vec2(-4.3, 2.9) + .3), R3 = texture2D(rockT, w / vec2(1.55, 1.3) + .6); float solid = (1. - clayey * .92) * (.3 + .7 * smoothstep(.36, .62, mid.g * .55 + sm.r * .45)); R2.g = 1. - R2.g; // blocks, broken faces, chips
    c *= mix(1., (.66 + .7 * R1.a) * mix(1., .62 + .8 * R2.a, .85 * far) * mix(1., .72 + .58 * R3.a, near), solid * .85); c *= 1. - .3 * (1. - smoothstep(.1, .42, R1.r)) * solid;
    float low = 1. - smoothstep(1.2, 5., vW.y + (sm.r - .5) * 2.); c = mix(c, c * vec3(.52, .55, .5), low);
    float turf = smoothstep(.45, .72, N.y + (sm.r - .5) * .4) * smoothstep(23., 26., vW.y); vec3 grass = turfC(p, p, fine, texture2D(grain, p / 37.).r, texture2D(grain, p / 7.3).r); grass *= 1. + (texture2D(grain, vec2(p.x * 1.3, p.y) / 1.1).g - .5) * near * .9; grass = mix(grass, clay * .8, smoothstep(.4, .62, texture2D(grain, p / 7.3).r * .55 + texture2D(grain, p / 23.).r * .45 + (tiny.r - .5) * .3 * near)); c = mix(c, grass, turf);
    vec3 T = normalize(vec3(-N.z, 0., N.x) + vec3(.0001, 0., 0.)); vec2 g = bump(f / vec2(4.3, 2.6), 3.6) * far * (.55 + .45 * clayey) + bump(f / 1.05, 2.7) * near * .8 + bump(f / vec2(19., 1.5), 2.2) * far * (1. - clayey * .7) + solid * ((R1.gb - .5) * .42 + (R2.gb - .5) * .68 * far + (R3.gb - .5) * 1.25 * near); N = normalize(N - T * g.x * .9 - vec3(0., 1., 0.) * g.y * .9);
    float s = max(dot(N, sun), 0.) * vK.y, back = .5 + .5 * N.y; c = c * (skyC * vK.x * (.5 + .42 * back + .16 * (1. - clamp(vW.y / 30., 0., 1.))) + sunC * s + sunC * .07 * vK.x);
    gl_FragColor = vec4(hazed(c, d, vW.y), 1.);`, { vary: 'varying vec3 vN; varying vec3 vK;', attr: 'attribute vec3 mk;', head: PH_BUMP, more: { side: THREE.DoubleSide } });
}
function iwPatch(x0, z0, size, sheet) { // one square of land with a skirt round it, so no gaps show between big and small squares
  const n = iwLand.n, s = size / n, W = n + 3, h = new Float32Array(W * W), MK = new Float32Array(((n + 1) * (n + 1) + 4 * (n + 1)) * 2), P = new Float32Array(((n + 1) * (n + 1) + 4 * (n + 1)) * 3), N = new Float32Array(P.length), v = V(); let o = 0;
  const H = size <= 32 ? (x, z) => phCorner(sheet, x, z) : phSheet[sheet]; for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) h[j * W + i] = H(x0 + (i - 1) * s, z0 + (j - 1) * s);
  const put = (i, j, dy) => { const k = (j + 1) * W + i + 1; v.set(h[k - 1] - h[k + 1], 2 * s, h[k - W] - h[k + W]).normalize(); P[o] = x0 + i * s; P[o + 1] = h[k] + dy; P[o + 2] = z0 + j * s; N[o] = v.x; N[o + 1] = v.y; N[o + 2] = v.z;
    const dip = ((h[k - 1] + h[k + 1] + h[k - W] + h[k + W]) / 4 - h[k]) / Math.max(1, s * 0.7), x = P[o], z = P[o + 2]; let bare = 0;
    if (sheet && z > -170) bare = 0.62 * iwStep(0.38, 0.75, iwNoise(x / 31, z / 31)) * iwStep(-160, -60, z) * iwStep(-190, -60, x); // scorched, trampled earth between the craters
    const list = size <= 256 ? iwCraters.get(Math.floor(x / 16) * 1000 + Math.floor(z / 16)) : null; if (list) for (const [cx, cz, r] of list) bare = Math.max(bare, 0.9 * (1 - iwStep(0.8, 1.65, Math.hypot(x - cx, z - cz) / r)));
    if (sheet && size <= 256 && x > -80 && x < 200) bare = Math.max(bare, phWorn(x, z));
    MK[o / 3 * 2] = clamp(1 - dip * 1.5, 0.55, 1.22); MK[o / 3 * 2 + 1] = bare + sheet * 2; o += 3; };
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) put(i, j, 0);
  const dy = -size * 0.06 - 0.4; for (let i = 0; i <= n; i++) put(i, 0, dy); for (let i = 0; i <= n; i++) put(i, n, dy); for (let i = 0; i <= n; i++) put(0, i, dy); for (let i = 0; i <= n; i++) put(n, i, dy);
  if (!iwLand.I) {
    const I = [], L = n + 1, B = L * L; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * L + i, b = a + 1, c = a + L, e = c + 1; if ((i + j) % 2) I.push(a, c, b, b, c, e); else I.push(a, c, e, a, e, b); }
    for (let i = 0; i < n; i++) for (const [top, skirt, flip] of [[k => k, 0, 1], [k => n * L + k, L, 0], [k => k * L, 2 * L, 0], [k => k * L + n, 3 * L, 1]]) { const a = top(i), b = top(i + 1), c = B + skirt + i, e = c + 1; if (flip) I.push(a, b, c, b, e, c); else I.push(a, c, b, b, c, e); }
    iwLand.I = new THREE.BufferAttribute(new Uint16Array(I), 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('mk', new THREE.BufferAttribute(MK, 2)); g.setIndex(iwLand.I); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, iwLand.mat); m.matrixAutoUpdate = false; m.userData.painted = true; m.visible = false; iwLand.group.add(m); return m;
}
const phEmpty = (x, z, size, sheet) => { // is there none of this sheet to see here?
  if (z + size < PH_G.z0 + 8) return !sheet; if (z > 200) return !!sheet; const st = Math.max(1, size / 8); for (let a = 0; a <= size; a += st) for (let b = 0; b <= size; b += st) { const d = iwInland(x + a, z + b); if (sheet ? d > -st * 1.5 : d < st * 1.5) return false; } return true; };
const iwNode = (x, z, size, sheet) => ({ x, z, size, sheet, m: null, kids: null, low: 0, used: 0, none: phEmpty(x, z, size, sheet) });
function iwLandUpdate(all) { // which squares to show from here; a few new ones are made each frame
  const L = iwLand, cx = camera.position.x, cy = camera.position.y, cz = camera.position.z; let budget = all ? 1e9 : 2; L.tick = (L.tick || 0) + 1;
  for (const m of L.live) m.visible = false; L.live.length = 0;
  const make = (N, must) => { if (!N.m && (must || budget-- > 0)) { N.m = iwPatch(N.x, N.z, N.size, N.sheet); L.made++; N.used = L.tick; } return !!N.m; };
  const show = N => { N.used = L.tick; N.m.visible = true; L.live.push(N.m); };
  const visit = N => {
    const dx = Math.max(N.x - cx, 0, cx - N.x - N.size), dz = Math.max(N.z - cz, 0, cz - N.z - N.size), top = N.m ? N.m.geometry.boundingSphere : null, dy = top ? Math.max(0, cy - top.center.y - top.radius * 0.5) : 0;
    if (N.size > 32 && Math.hypot(dx, dy, dz) < N.size * IW.sharpness) {
      if (!N.kids) { const h = N.size / 2; N.kids = [iwNode(N.x, N.z, h, N.sheet), iwNode(N.x + h, N.z, h, N.sheet), iwNode(N.x, N.z + h, h, N.sheet), iwNode(N.x + h, N.z + h, h, N.sheet)].filter(k => !k.none); }
      let ok = true; for (const k of N.kids) if (!make(k)) ok = false;
      if (ok) { N.used = L.tick; N.kids.forEach(visit); return; }
    }
    show(N);
  };
  for (const R of L.roots) { make(R, true); visit(R); }
  if (L.tick % 120 === 0 && L.made > 420) { const drop = N => { if (!N.kids) return; N.kids.forEach(drop); if (N.kids.every(k => !k.kids && L.tick - k.used > 600)) { for (const k of N.kids) if (k.m) { L.group.remove(k.m); k.m.geometry.dispose(); L.made--; } N.kids = null; } }; L.roots.forEach(drop); } // squares you left long ago
}

/* ---------- The sea: grey-green and rough, surf running up the sand, the sun on the waves ---------- */
function iwSea() {
  const g = new THREE.PlaneGeometry(2, 2, 1, 1).rotateX(-Math.PI / 2), mat = iwShader('vec4 w = vec4(position.x * 9000., 0., position.z * 9000., 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;', `
    vec2 p = vW.xz, uv = (p - box.xy) * box.zw, dp = p - dry.xy, dl = vec2(dp.x * dry.w - dp.y * dry.z, dp.x * dry.z + dp.y * dry.w); if (abs(dl.x) < 1.2 && dl.y > -5.6 && dl.y < 5.7) discard; // (no water inside the landing craft)
    float d = distance(vW, cameraPosition), on = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
    float deep = mix(8., 8. - texture2D(isle, uv).b * 16., on); vec3 V = normalize(cameraPosition - vW);
    float t = time; vec2 r1 = vec2(p.x * .82 - p.y * .57, p.x * .57 + p.y * .82), r2 = vec2(p.x * .34 + p.y * .94, p.x * -.94 + p.y * .34);
    #define WV(u, s, m) (texture2D(grain, (u) / s + t * m).rg - .5)
    vec3 a = texture2D(grain, p / 23. + vec2(t * .021, t * .013)).rgb, b = texture2D(grain, r2 / 47. + vec2(-t * .013, t * .016)).rgb, c2 = texture2D(grain, r1 / 6.1 + vec2(-t * .05, t * .06)).rgb, big = texture2D(grain, r1 / 430. + t * .0012).rgb;
    float k1 = 1. / (1. + d * .035), k2 = 1. / (1. + d * .009), k3 = 1. / (1. + d * .0022);
    float sw = sin(p.y * .21 + sin(p.x * .023 + big.r * 9.) * 1.6 + t * .9) * .5 + sin(p.y * .37 + p.x * .11 + t * 1.25 + b.r * 4.) * .3;          // the swell rolling in
    vec2 n = (WV(r2, 1.7, .11) + WV(r1, 2.9, -.07)) * vec2(.34) * k1 + (WV(p, 9.5, .035) + WV(r2, 14.3, -.028)) * vec2(.62, .5) * k2 + (vec2(a.r, b.r) - .5) * .42 * k3 + vec2(.05, .15) * sw * k2;
    vec3 N = normalize(vec3(n.x, 1., n.y)); float F = .035 + .9 * pow(1. - max(dot(normalize(N + V * .28), V), 0.), 5.); float calm = k2;
    vec3 body = mix(vec3(.15, .195, .175), vec3(.075, .115, .115), smoothstep(.8, 7., deep)); body = mix(vec3(.2, .195, .165), body, smoothstep(.05, 1.6, deep)); body *= .75 + .5 * big.r;
    body *= 1. + sw * .22 * k2; vec3 R = reflect(-V, N); R.y = abs(R.y); vec3 sky = mix(hazeC, zenC, pow(clamp(R.y, 0., 1.), .55)); vec3 c = mix(body * (skyC * .8 + sunC * .8), sky * .9, clamp(F + smoothstep(.0, 900., d) * .12, 0., .85));
    float gl = pow(max(dot(N, normalize(V + sun)), 0.), 160.); c += sunC * gl * (.5 + 1.2 * c2.g);
    // surf: lines of white that run in, break and slide up the shingle
    float run = deep + (a.r - .5) * .55 + sin(p.x * .017 + t * .1) * .12, wave = fract(run * .62 + t * .11), line = smoothstep(.72, .97, wave) * (1. - smoothstep(.97, 1., wave)) * (1. - smoothstep(.9, 2.6, deep)) * step(0., deep);
    float lace = smoothstep(.42, .75, a.g * .5 + c2.r * .6 + .12), foam = line * (.12 + .95 * smoothstep(.44, .7, a.g * .4 + c2.g * .7)) + (1. - smoothstep(.0, .34, deep + (c2.r - .5) * .4)) * (.12 + .75 * smoothstep(.45, .7, a.g * .4 + c2.g * .7)) + smoothstep(.8, .93, a.r * .5 + b.r * .6) * .22 * smoothstep(3., 9., deep) * calm;
    c = mix(c, vec3(.86, .88, .87) * (skyC * .62 + sunC * .5), clamp(foam, 0., .93));
    gl_FragColor = vec4(hazed(c, d, 0.), 1.);`);
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -1; return m;
}

/* ---------- The sky: broken cloud after a gale, early on 6 June ---------- */
function iwSky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), iwShader('vD = position; vW = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww;', `
    vec3 D = normalize(vD); float up = max(D.y, 0.), s = max(dot(D, sun), 0.);
    vec3 c = mix(hazeC, zenC, pow(up, .5)); c += sunC * (.05 * pow(s, 6.) + .16 * pow(s, 60.) + 1.1 * pow(s, 1800.) + 1.6 * smoothstep(.99978, .99999, s));
    if (D.y > .02) { vec2 q = D.xz / (D.y + .12); float n = texture2D(grain, q * .11 + time * .0004).r * .6 + texture2D(grain, q * .31 + time * .0007).r * .3 + texture2D(grain, q * .9).r * .12;
      float n2 = texture2D(grain, q * .11 + sun.xz * .02 + time * .0004).r * .6 + texture2D(grain, q * .31 + sun.xz * .03 + time * .0007).r * .3 + .06;
      float cl = smoothstep(.52, .74, n) * smoothstep(.02, .16, D.y); c = mix(c, mix(vec3(.62, .66, .72), vec3(1., .985, .95), clamp(.55 + (n - n2) * 5., 0., 1.)) * (1. - .93 * niteK), cl * .85); }
    if (grey > 0.) { float n = texture2D(grain, D.xz / (D.y + .25) * .16 + time * .0006).r * .6 + texture2D(grain, D.xz / (D.y + .25) * .5 + time * .001).r * .4; c = mix(c, mix(hazeC, zenC, smoothstep(0., .5, up)) * (.82 + .4 * n), grey); }
    gl_FragColor = vec4(c, 1.);`, { vary: 'varying vec3 vD;', more: { side: THREE.BackSide, depthWrite: false } }));
  m.frustumCulled = false; m.renderOrder = -2; return m;
}

/* ---------- Things standing on the island ---------- */
const iwLitMat = () => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = sh => { // plain things get the same sun, shade and haze as the land
  Object.assign(sh.uniforms, iwU);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 iwP = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\niwP = instanceMatrix * iwP;\n#endif\nvW = (modelMatrix * iwP).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + IW_COMMON).replace('#include <fog_fragment>', `
    vec3 fN = normalize(cross(dFdx(vW), dFdy(vW))); if (dot(fN, cameraPosition - vW) < 0.) fN = -fN; vec4 im = texture2D(isle, (vW.xz - box.xy) * box.zw); float onLand = step(.5, im.b);
    gl_FragColor.rgb = hazed(diffuseColor.rgb * (skyC * (.72 + .28 * fN.y) * mix(1., im.g, onLand) + sunC * max(dot(fN, sun), 0.) * mix(1., im.r, onLand)), distance(vW, cameraPosition), vW.y); if (caveOn > .5) gl_FragColor.rgb = diffuseColor.rgb * caveLight(fN);`);
}; m.extensions = { derivatives: true }; return m; };
const iwMats = {};
function iwScatter(G, geo, n, place, far = 1, mat = iwMats.lit) { // many copies of one shape, in groups by area so the ones behind you aren't drawn
  const cell = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  for (let k = 0, made = 0; made < n && k < n * 12; k++) { const p = place(k); if (!p || !phFree(p.x, p.z, p.s) || (mat === iwMats.lit && p.z < -175 && iwHash(k, 3) > 0.12)) continue; made++; if (p.solid) iwSolids.push([p.x, p.z, p.solid, p.stump]); const key = Math.floor(p.x / 170) + ',' + Math.floor(p.z / 170); if (!cell.has(key)) cell.set(key, []); cell.get(key).push(p); }
  for (const list of cell.values()) {
    const c = V(); list.forEach(p => c.add(V(p.x, p.y, p.z))); c.divideScalar(list.length); const g = geo.clone(), I = new THREE.InstancedMesh(g, mat, list.length); I.position.copy(c); let r = 0;
    list.forEach((p, i) => { I.setMatrixAt(i, M.compose(V(p.x - c.x, p.y - c.y, p.z - c.z), Q.setFromEuler(E.set(p.rx || 0, p.ry || 0, p.rz || 0)), V(p.s * (p.sx || 1), p.s * (p.sy || 1), p.s * (p.sz || 1)))); r = Math.max(r, Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) + p.s * 6); });
    g.boundingSphere = new THREE.Sphere(V(), r); I.updateMatrix(); I.matrixAutoUpdate = false; I.userData.painted = true; I.userData.scatter = true; I.userData.at = c; I.userData.r = r; I.userData.far = far; G.add(I); iwThings.push(I);
  }
}
const iwThings = [], iwSolids = []; // (iwSolids: rocks and stumps you bump into: across, toward the sea, size, true = a stump)
function iwRock(seed, flat = 0.7, fine = 2) { const g = new THREE.IcosahedronGeometry(1, fine), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.72 + 0.5 * iwHash(Math.round(x * 9) + seed, Math.round(y * 9) * 3 + Math.round(z * 9)); p.setXYZ(i, x * k, y * k * flat, z * k); } g.computeVertexNormals();
  const n = g.attributes.normal, at = new Map(), key = i => Math.round(p.getX(i) * 99) + ',' + Math.round(p.getY(i) * 99) + ',' + Math.round(p.getZ(i) * 99); for (let i = 0; i < p.count; i++) { const k = key(i), a = at.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); at.set(k, a); } for (let i = 0; i < p.count; i++) { const a = at.get(key(i)), l = Math.hypot(...a) || 1, m = 0.55, x = n.getX(i) * m + a[0] / l, y = n.getY(i) * m + a[1] / l, z = n.getZ(i) * m + a[2] / l, q = Math.hypot(x, y, z); n.setXYZ(i, x / q, y / q, z / q); } return g; } // worn edges
function iwShip(kind) { // a grey warship, bow toward +x; about 190, 110 or 95 m long
  const L = [], big = kind === 'battleship', land = kind === 'transport', l = big ? 190 : land ? 120 : 112, b = big ? 30 : land ? 17 : 12, h = big ? 8 : land ? 8 : 5, G1 = land ? '#7c8790' : '#66717a', G2 = '#525c65', G3 = '#7d8890';
  const S = new THREE.Shape(); S.moveTo(-l / 2, -b * 0.36); S.quadraticCurveTo(-l / 2 - b * 0.2, 0, -l / 2, b * 0.36); S.lineTo(-l * 0.1, b / 2); S.quadraticCurveTo(l * 0.3, b / 2, l / 2, 0); S.quadraticCurveTo(l * 0.3, -b / 2, -l * 0.1, -b / 2); S.closePath();
  const box = (w, hh, d, x, y, z, c = G1) => L.push([tf(new THREE.BoxGeometry(w, hh, d), x, y, z), c]), rod = (r, hh, x, y, z, c = G2, rx = 0, rz = 0, r2 = r) => L.push([tf(new THREE.CylinderGeometry(r2, r, hh, 7), x, y, z, rx, 0, rz), c]);
  L.push([tf(new THREE.ExtrudeGeometry(S, { depth: h + 3, bevelEnabled: false, curveSegments: 5 }), 0, -3, 0, -Math.PI / 2), G1]);
  if (big) {
    for (const [x, y, dir] of [[48, h + 1.6, 1], [30, h + 5, 1], [-46, h + 5, -1], [-64, h + 1.6, -1]]) { rod(6, 4, x, y - 1.4, 0, G2); box(12, 3.4, 11, x, y + 1.8, 0, G3); for (const z of [-2.6, 2.6]) rod(0.55, 16, x + dir * 13, y + 2.6, z, G2, 0, Math.PI / 2 - dir * 0.16); }
    box(52, 4, 17, -7, h + 2, 0, G1); box(16, 9, 11, 12, h + 8, 0, G3); box(10, 14, 8, 12, h + 16, 0, G1); rod(1.6, 26, 12, h + 28, 0, G2); box(8, 3, 8, 12, h + 34, 0, G3); rod(3.4, 14, -8, h + 10, 0, G2, 0, 0.08); rod(1.2, 24, -22, h + 14, 0, G2); box(6, 3, 6, -22, h + 26, 0, G3); for (const z of [-9, 9]) for (let k = 0; k < 4; k++) box(4.5, 2.6, 3.4, 12 - k * 11, h + 5.2, z, G3);
  } else if (land) { box(18, 9, 12, 4, h + 4.5, 0, '#8a949b'); rod(1.8, 9, 0, h + 12, 0, G2); for (const x of [38, 20, -24, -44]) { rod(0.5, 18, x, h + 9, 0, G2); for (const s of [-1, 1]) rod(0.25, 13, x + s * 4, h + 9, 0, G2, 0, s * 0.75); box(9, 1.6, 9, x + 6, h + 0.9, 0, G2); } } // a troop transport with cargo booms
  else { for (const [x, y, dir] of [[36, h + 1.4, 1], [27, h + 4, 1], [-28, h + 3, -1], [-42, h + 1.4, -1]]) { box(5, 2.6, 4, x, y, 0, G3); rod(0.3, 8, x + dir * 5, y + 0.6, 0, G2, 0, Math.PI / 2 - dir * 0.2); } box(16, 4, 8, 14, h + 2, 0, G1); box(8, 5, 6, 14, h + 6, 0, G3); rod(0.4, 16, 10, h + 16, 0); for (const x of [2, -12]) rod(1.7, 9, x, h + 6, 0, G2, 0, 0.1); box(22, 2.4, 6, -14, h + 1.2, 0, G1); }
  return mergeColored(L);
}
const IW_FLEET = [['destroyer', -60, 560, 0.15], ['destroyer', 330, 720, 0.25], ['battleship', -760, 1900, 0.35], ['destroyer', -520, 980, 0.1], ['transport', -1500, 2300, 0.3], ['transport', -1150, 2700, 0.1], ['battleship', 700, 2500, 0.2], ['transport', -500, 3000, 0], ['transport', 180, 2900, 0.1], ['destroyer', -1700, 1500, 0.4]]; // the first two are the ones that fire at the clifftop

/* ---------- Smoke: the bombers have just gone ---------- */
const iwSmoke = { list: [], src: [] };
function iwSmokeBuild(G) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); for (let k = 0; k < 26; k++) { const x = 32 + (iwHash(k, 5) - 0.5) * 30, y = 32 + (iwHash(k, 6) - 0.5) * 30, r = 7 + iwHash(k, 7) * 10, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.22)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
  const map = new THREE.CanvasTexture(c); iwSmoke.src = [[60, -60, 20, '#5b554d'], [130, 10, 16, '#6d675e'], [-60, -90, 18, '#837c71'], [170, -40, 22, '#4c4843'], [-420, -120, 34, '#6b665f'], [10, -140, 24, '#79736a']];
  iwSmoke.src.push([-30, -45, 16, '#575149'], [95, -20, 14, '#3f3b36']); const per = Math.max(3, Math.round(IW.smoke * DETAIL)); iwSmoke.src.forEach(([x, z, , col], s) => { for (let k = 0; k < per; k++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: col, transparent: true, depthWrite: false, opacity: 0, rotation: iwHash(s, k) * 6 })); m.userData = { s, t: k / per, turn: (iwHash(k, s) - 0.5) * 0.1 }; G.add(m); iwSmoke.list.push(m); } });
}
function iwSmokeUpdate(dt) { for (const m of iwSmoke.list) { const u = m.userData, [x, z] = iwSmoke.src[u.s]; u.t += dt / 26; if (u.t > 1) u.t -= 1; const t = u.t, s = 5 + t * 34; m.position.set(x + t * 50 + Math.sin(t * 9 + u.s) * 2, iwH(x, z) + 1 + t * 48, z - t * 24); m.scale.set(s, s, 1); m.material.rotation += u.turn * dt; m.material.opacity = 0.62 * iwStep(0, 0.12, t) * (1 - iwStep(0.45, 1, t)); } }

/* ---------- Small stones and bits of shell in the sand round your feet ---------- */
const iwBits = { m: null, x: 1e9, z: 1e9 };
function iwBitsUpdate() {
  const B = iwBits, x0 = camera.position.x, z0 = camera.position.z; if (!B.m || Math.hypot(x0 - B.x, z0 - B.z) < 3) return; B.x = x0; B.z = z0; let n = 0; const max = B.m.instanceMatrix.count, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), R = 20, c = 0.9, y0 = camera.position.y > PH_TOP - 5, W = Math.ceil(R / c), i0 = Math.round(x0 / c), j0 = Math.round(z0 / c), P = V(), S = V();
  if (camera.position.y - iwH(x0, z0) < 12) for (let r = 0; r <= W && n < max; r++) for (let j = -r; j <= r && n < max; j++) for (let i = -r; i <= r && n < max; i += Math.abs(j) === r ? 1 : Math.max(1, 2 * r)) { const a = i0 + i, b = j0 + j, h = iwHash(a, b); if (h > 0.55 || (z0 < 6 && y0 && h > 0.1)) continue; const x = (a + iwHash(b, a)) * c, z = (b + h * 1.8) * c, y = iwH(x, z); if (y < 0.35) continue; const s = (y < 9 ? 0.03 : 0.012) + Math.pow(iwHash(a + 5, b), 5) * (y < 9 ? 0.17 : 0.09); M.compose(P.set(x, y + s * 0.2, z), Q.setFromEuler(E.set(h * 9, h * 30, 0)), S.set(s * 1.4, s, s)); B.m.setMatrixAt(n++, M); }
  B.m.count = n; B.m.instanceMatrix.needsUpdate = true;
}

/* ---------- Grass, stones, wire ---------- */
function phTuft(seed) { const L = [], q = k => iwHash(seed, k); for (let k = 0; k < 26; k++) { const a = q(k % 97) * 6.28, l = 0.16 + q(k + 20) * 0.26, lean = 0.15 + q(k + 40) * 0.7, r = q(k + 60) * 0.14; L.push([tf(new THREE.PlaneGeometry(0.009, l).translate(0, l / 2, 0), Math.cos(a) * r, 0, Math.sin(a) * r, lean * Math.sin(a), a, lean * Math.cos(a)), ['#3f4722', '#4d522b', '#343b1c', '#625e38'][k % 4]]); } return mergeColored(L); }
function phWire(G) { // what is left of the wire along the edge
  const L = []; let last = null; for (let s = PH_S[0] - 190; s < PH_S[1] + 330; s += 3.4) { const c = phLine(s), r = iwHash(s, 3), x = c[0] - c[2] * (4.5 + r), z = c[1] - c[3] * (4.5 + r); if (r < 0.3 || (s > PH_S[0] - 3 && s < PH_S[1] + 3) || iwInland(x, z) < 3) { last = null; continue; } const y = iwH0(x, z), lx = (iwHash(s, 5) - 0.5) * 0.7, lz = (iwHash(s, 6) - 0.5) * 0.7; L.push([tf(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 5), x, y + 0.55, z, lz, 0, -lx), '#4a3f33']); const tip = V(x + lx, y + 1.15, z + lz);
    if (last) for (const k of [0, 0.42, 0.8]) { const a = last.clone(), b = tip.clone(); a.y -= k; b.y -= k; const m = a.clone().lerp(b, 0.5); m.y -= 0.1 + iwHash(s, k) * 0.2; for (const [u, v] of [[a, m], [m, b]]) { const l = u.distanceTo(v), g = new THREE.CylinderGeometry(0.009, 0.009, l, 3).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), v.clone().sub(u).normalize()))); L.push([tf(g, (u.x + v.x) / 2, (u.y + v.y) / 2, (u.z + v.z) / 2), '#3a3430']); } } last = tip; }
  const m = new THREE.Mesh(mergeColored(L), iwMats.lit); m.userData.painted = true; G.add(m);
}

/* ---------- Making it all, and every frame ---------- */
let iwSeaMesh = null, iwSkyMesh = null;
function iwBuild(G) {
  iwU.isle.value = iwPicture(); iwU.grain.value = iwGrain(3); iwU.rockT.value = phStones('rock'); iwU.pebT.value = phStones('pebbles'); iwMats.soft = iwSoftMat(); iwMats.lit = iwLitMat();
  iwLand.mat = iwLandMat(); iwLand.group = new THREE.Group(); G.add(iwLand.group);
  for (let x = -2048; x < 2048; x += 512) for (const [z, sheet] of [[-1536, 1], [-1024, 1], [-512, 1], [0, 1], [-512, 0], [0, 0]]) { const N = iwNode(x, z, 512, sheet); if (!N.none) iwLand.roots.push(N); }
  phCliff(G); G.add(iwSeaMesh = iwSea()); G.add(iwSkyMesh = iwSky());
  const paint = (g, hex) => mergeColored([[g, hex]]), spot = k => [iwHash(k, 11), iwHash(k, 12), iwHash(k, 13), iwHash(k, 14)];
  // fallen rock along the foot of the cliff; clods and stones thrown over the top
  const foot = (seed, n, hex, from, to, size, out) => iwScatter(G, paint(iwRock(seed, 0.7, seed === 3 ? 1 : 2), hex), Math.round(n * DETAIL), k => { const [a, b, c, e] = spot(k + seed * 5000), s = size(c), p = phLine(from + a * (to - from)), o = out(b) + s * 0.6, x = p[0] + p[2] * o, z = p[1] + p[3] * o; if (iwInland(x, z) > -1.6 || (x > PH_WALL[0] && x < PH_WALL[1] && z < 40 && z > -9 && s > 0.45)) return null; const y = iwH0(x, z); if (y < -0.5) return null; return { x, y: y + s * 0.05, z, s, solid: s > 0.5 ? s : 0, ry: e * 6.3, rx: (c - 0.5) * 0.7, sx: 0.85 + e * 0.35 }; }, 1, iwMats.soft);
  const S0 = PH_S[0], S1 = PH_S[1]; foot(1, 330, '#665f52', S0 - 130, S1 + 220, c => 0.2 + Math.pow(c, 3) * 1.5, b => 2 + b * b * 14); foot(2, 260, '#4f493e', S0 - 130, S1 + 220, c => 0.25 + Math.pow(c, 4) * 2.1, b => 2 + b * b * 9); foot(3, 160, '#746c5d', S0 - 60, S1 + 60, c => 0.12 + c * c * 0.4, b => 2 + b * 16);
  iwScatter(G, paint(iwRock(5, 0.7, 1), '#6e5c46'), Math.round(420 * DETAIL), k => { const [a, b, c, e] = spot(k + 61000), x = -70 + a * 260, z = -110 + b * 210; if (iwInland(x, z) < 2) return null; const s = 0.08 + Math.pow(c, 4) * 0.7; return { x, y: iwH0(x, z) + s * 0.1, z, s, solid: s > 0.45 ? s : 0, ry: e * 6 }; }, 0.3, iwMats.soft);
  for (let t = 0; t < 2; t++) iwScatter(G, phTuft(t + 2), Math.round(IW.grass / 2 * DETAIL), k => { const [a, b, c, e] = spot(k + 90000 + t * 30000); let x = -60 + a * 210, z = -80 + b * 110; if (k % 3 === 0) { const p = phLine(S0 - 40 + a * (S1 - S0 + 90)); x = p[0] - p[2] * (b * 2.6 - 0.3); z = p[1] - p[3] * (b * 2.6 - 0.3); } else if (iwInland(x, z) < 2 || iwNoise(x / 31, z / 31) > 0.6) return null; const list = iwCraters.get(Math.floor(x / 16) * 1000 + Math.floor(z / 16)); if (list && list.some(q => q[2] > 1.9 && Math.hypot(q[0] - x, q[1] - z) < q[2] * 1.15)) return null; return { x, y: phSheet[1](x, z) + 0.02, z, s: 0.7 + c * 0.9, ry: e * 6.3 }; }, 0.13);
  phWire(G);
  const shapes = { battleship: iwShip('battleship'), destroyer: iwShip('destroyer'), transport: iwShip('transport') }; iwFleet.length = 0;
  for (const kind in shapes) { const list = IW_FLEET.filter(f => f[0] === kind), I = new THREE.InstancedMesh(shapes[kind], iwMats.lit, list.length), M = new THREE.Matrix4(); list.forEach(([, x, z, a], i) => I.setMatrixAt(i, M.makeRotationY(a).setPosition(x, 0, z))); I.frustumCulled = false; I.userData.painted = true; G.add(I); iwFleet.push(I); }
  iwBits.m = new THREE.InstancedMesh(paint(new THREE.IcosahedronGeometry(1, 0), '#645d51'), iwMats.lit, Math.round(IW.pebbles * DETAIL)); iwBits.m.frustumCulled = false; iwBits.m.count = 0; G.add(iwBits.m);
  iwSmokeBuild(G); iwLandUpdate(false);
}
const iwFleet = [];
function iwUpdate(dt, jumped) { // jumped = the camera was put somewhere else (make everything near at once)
  iwU.time.value += dt; if (iwU.caveOn.value) return; iwLandUpdate(jumped); iwBitsUpdate(); iwSmokeUpdate(dt);
  for (const I of iwThings) I.visible = Math.hypot(I.userData.at.x - camera.position.x, I.userData.at.y - camera.position.y, I.userData.at.z - camera.position.z) - I.userData.r < IW.thingsFar * I.userData.far; // small things far off aren't drawn
}
