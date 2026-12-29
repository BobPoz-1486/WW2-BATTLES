/* =====================================================================
   THE SHIPS (upgrade step 2). Every ship is built here from real shapes:
   Nevada, Oklahoma and Arizona with tripod masts, California, Tennessee
   and West Virginia with "cage" masts, the repair ship Vestal and the
   destroyers. Paint, planks, rust, portholes, scorch marks and flags are
   worked out in the picture itself, so there are no picture files.
   Settings are in CONFIG.ships.
   ===================================================================== */
const PS = CONFIG.ships, psU = { psT: { value: 0 }, psGrain: { value: null } };
const PS_STEEL = 0, PS_WOOD = 1, PS_PLAIN = 2, PS_HULL = 3, PS_GLASS = 4, PS_FLAG = 5; // what a surface is made of

/* ---------- A small workbench: collects corners, normals and colours, then makes one single piece ---------- */
function psBench(hi) {
  const P = [], N = [], C = [], K = [], tmp = new THREE.Color(), cols = {}; let part = 0;
  const rgb = c => cols[c] || (tmp.set(c), cols[c] = [tmp.r, tmp.g, tmp.b]);
  const put = (p, n, c, k, m) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(c[0] * m, c[1] * m, c[2] * m); K.push(k, part); };
  const nrm = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return n.map(x => x / l); };
  const B = {
    hi, tris: () => P.length / 9, part(p) { part = p; }, raw(p, n, col, k) { const q = rgb(col); p.forEach((a, i) => put(a, n[i], q, k, 1)); },
    quad(a, b, c, d, col, k, low = 1, top = 1, n = nrm(a, b, c)) { const q = rgb(col); put(a, n, q, k, low); put(b, n, q, k, low); put(c, n, q, k, top); put(a, n, q, k, low); put(c, n, q, k, top); put(d, n, q, k, top); }, // (a, b = lower edge: a little darker, where dirt and shade gather)
    // walls between two outlines [[x, z]…] (going from +z round by +x to -z…), and a lid on top
    loft(o0, y0, o1, y1, col, k = PS_STEEL, lid = col, lidK = k) {
      const n = o0.length; let area = 0; for (let i = 0; i < n; i++) { const a = o0[i], b = o0[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; } if (area > 0) { o0 = o0.slice().reverse(); o1 = o1.slice().reverse(); }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; B.quad([o0[i][0], y0, o0[i][1]], [o0[j][0], y0, o0[j][1]], [o1[j][0], y1, o1[j][1]], [o1[i][0], y1, o1[i][1]], col, k, 0.74, 1); }
      if (lid) { const q = rgb(lid), up = [0, 1, 0]; for (let i = 1; i < n - 1; i++) for (const c of [o1[0], o1[i], o1[i + 1]]) put([c[0], y1, c[1]], up, q, lidK, 0.95); }
    },
    prism(o, y0, h, col, k, lid, lidK) { B.loft(o, y0, o, y0 + h, col, k, lid, lidK); },
    box(x, y0, z, l, h, w, col, k = PS_STEEL, ry = 0) { const c = Math.cos(ry), s = Math.sin(ry); B.prism([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const u = a * l / 2, v = b * w / 2; return [x + u * c + v * s, z - u * s + v * c]; }), y0, h, col, k); },
    // a round bar from a to b
    bar(a, b, r0, r1, seg, col, k = PS_STEEL, cap = false) {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), t = d.map(x => x / l), h = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let u = [t[1] * h[2] - t[2] * h[1], t[2] * h[0] - t[0] * h[2], t[0] * h[1] - t[1] * h[0]]; const ul = Math.hypot(...u); u = u.map(x => x / ul); const v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], q = rgb(col);
      for (let i = 0; i < seg; i++) {
        const R = j => { const w = j / seg * Math.PI * 2, c = Math.cos(w), s = Math.sin(w); return [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s]; }, n0 = R(i), n1 = R(i + 1), at = (o, n, r) => [o[0] + n[0] * r, o[1] + n[1] * r, o[2] + n[2] * r];
        const p0 = at(a, n0, r0), p1 = at(a, n1, r0), p2 = at(b, n1, r1), p3 = at(b, n0, r1);
        put(p0, n0, q, k, 0.8); put(p1, n1, q, k, 0.8); put(p2, n1, q, k, 1); put(p0, n0, q, k, 0.8); put(p2, n1, q, k, 1); put(p3, n0, q, k, 1);
        if (cap) { put(b, t, q, k, cap); put(p3, t, q, k, cap); put(p2, t, q, k, cap); }
      }
    },
    drum(x, y0, z, r, h, col, k = PS_STEEL, r1 = r, seg = hi ? 14 : 8, flat = 1) { B.loft(B.ring(x, z, r, seg, flat), y0, B.ring(x, z, r1, seg, flat), y0 + h, col, k); },
    ring(x, z, r, seg, flat = 1) { const o = []; for (let i = 0; i < seg; i++) { const w = (i + 0.5) / seg * Math.PI * 2; o.push([x + Math.cos(w) * r, z + Math.sin(w) * r * flat]); } return o; },
    // a deckhouse outline from x0 to x1, half as wide as hw, with a rounded front
    house(x0, x1, hw, round = hw) { const o = [[x0, hw], [x1 - round, hw]], n = hi ? 6 : 3; for (let i = 1; i < n; i++) { const w = i / n * Math.PI; o.push([x1 - round + Math.sin(w) * round, Math.cos(w) * hw]); } o.push([x1 - round, -hw], [x0, -hw]); return o; },
    flag(x, y, z, l, h) { const n = hi ? 7 : 3; for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, V4 = [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]]; for (const [u, v] of s > 0 ? V4 : V4.reverse()) put([x - u * l, y + v * h, z], [0, 0, s], [u, v, 0], PS_FLAG, 1); } },
    done(sx = 1, sy = 1, sz = 1) {
      const g = new THREE.BufferGeometry(), A = (a, n) => new THREE.Float32BufferAttribute(a, n);
      g.setAttribute('position', A(P, 3)); g.setAttribute('normal', A(N, 3)); g.setAttribute('color', A(C, 3)); g.setAttribute('psK', A(K, 2));
      g.scale(1 / sx, 1 / sy, 1 / sz); g.computeBoundingSphere(); g.boundingSphere.radius += 12; return g; // (made in real metres; the ship's own stretch is taken out again)
    },
  };
  return B;
}

/* ---------- Hulls ---------- */
const psLine = pts => x => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, u] = pts[i - 1], [b, v] = pts[i]; return u + (v - u) * (x - a) / (b - a); } return pts[pts.length - 1][1]; };
function psHull(B, o) { // o: wide(x) half width at deck, deck(x) deck height, flare(x) how much narrower at the water, keel depth, xs = cuts along the ship
  const xs = o.xs, bow = xs[xs.length - 1], stern = xs[0], span = bow - stern, rows = [], n = xs.length;
  for (const x of xs) {
    const w = o.wide(x), d = o.deck(x), f = o.flare(x), aft = clamp((stern + span * 0.16 - x) / (span * 0.16), 0, 1), keel = -o.keel * (1 - 0.8 * aft * aft), rake = y => x + (x > bow - span * 0.1 ? (y - 1) * 0.22 * (x - (bow - span * 0.1)) / (span * 0.1) : 0) + (x === stern ? (y - d) * -0.12 : 0);
    rows.push([[1, d], [(1 + f) / 2 * 0.99, 1 + (d - 1) * 0.45], [f, 1], [f, -1], [f * 0.93, keel * 0.55], [f * 0.62, keel * 0.9], [0, keel]].map(([a, y]) => [rake(y), y, w * a]));
  }
  const m = rows[0].length, norm = (i, j) => { const a = rows[Math.max(0, i - 1)][j], b = rows[Math.min(n - 1, i + 1)][j], c = rows[i][Math.max(0, j - 1)], d = rows[i][Math.min(m - 1, j + 1)], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], q = [u[2] * v[1] - u[1] * v[2], u[0] * v[2] - u[2] * v[0], u[1] * v[0] - u[0] * v[1]], l = Math.hypot(...q) || 1; return q.map(x => x / l); };
  B.hull(rows, norm, o);
}
function psAddHull(B) { // (kept apart from the bench: smooth sides need their own normals)
  B.hull = (rows, norm, o) => {
    const n = rows.length, m = rows[0].length, side = (r, s) => [r[0], r[1], r[2] * s];
    for (const s of [1, -1]) for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < m - 1; j++) {
        const a = rows[i][j + 1], b = rows[i + 1][j + 1], c = rows[i + 1][j], d = rows[i][j], N = [norm(i, j + 1), norm(i + 1, j + 1), norm(i + 1, j), norm(i, j)].map(q => [q[0], q[1], q[2] * s]);
        B.smooth([a, b, c, d].map(p => side(p, s)), N, s, o.paint, PS_HULL);
      }
      const a = side(rows[i][0], s), b = side(rows[i + 1][0], s), mid = (rows[i][0][0] + rows[i + 1][0][0]) / 2, wood = mid < o.steelFrom, y0 = a[1], y1 = b[1];
      const A = [a[0], y0, 0], D = [b[0], y1, 0]; // half of the deck
      if (s > 0) B.quad(a, b, D, A, wood ? PS.deck : o.paint, wood ? PS_WOOD : PS_STEEL, 0.9, 1, [0, 1, 0]); else B.quad(b, a, A, D, wood ? PS.deck : o.paint, wood ? PS_WOOD : PS_STEEL, 0.9, 1, [0, 1, 0]);
    }
    const t = rows[0]; for (let j = 0; j < m - 1; j++) B.quad([t[j + 1][0], t[j + 1][1], -t[j + 1][2]], [t[j + 1][0], t[j + 1][1], t[j + 1][2]], [t[j][0], t[j][1], t[j][2]], [t[j][0], t[j][1], -t[j][2]], o.paint, PS_HULL, 1, 1, [-1, 0, 0]); // stern plate
  };
  B.smooth = (q, N, s, col, k) => { const o = s > 0 ? [0, 1, 2, 0, 2, 3] : [1, 0, 3, 1, 3, 2]; B.raw(o.map(i => q[i]), o.map(i => N[i]), col, k); };
}

/* ---------- Pieces the battleships share ---------- */
function psTurret(B, x, y, dir, guns, H, T, roof = 0) { // a big gun turret on its round foot
  const bz = guns === 3 ? [-2.4, 0, 2.4] : [-1.7, 1.7], w = guns === 3 ? 5.2 : 4.5, f = (a, b) => [x + dir * a, b];
  B.drum(x, 7.6, 0, w * 0.86, y - 9.4, H);
  B.loft([f(-6.2, -w * 0.7), f(-4, -w), f(3.4, -w), f(6, -w * 0.72), f(6, w * 0.72), f(3.4, w), f(-4, w), f(-6.2, w * 0.7)], y - 1.8, [f(-6, -w * 0.62), f(-3.8, -w * 0.92), f(2.6, -w * 0.9), f(4.2, -w * 0.66), f(4.2, w * 0.66), f(2.6, w * 0.9), f(-3.8, w * 0.92), f(-6, w * 0.62)], y + 2.1, H);
  for (const z of bz) { B.bar([x + dir * 4.8, y + 0.4, z], [x + dir * 7.4, y + 0.6, z], 0.95, 0.62, B.hi ? 8 : 5, '#6b6a5e', PS_PLAIN); B.bar([x + dir * 6.5, y + 0.55, z], [x + dir * 19, y + 0.7, z], 0.6, 0.38, B.hi ? 9 : 5, H, PS_STEEL, 0.15); }
  if (!B.hi) return;
  for (const s of [-1, 1]) { B.box(x - dir * 2.6, y + 0.6, s * (w + 0.5), 1.3, 1, 1.5, H); B.drum(x + dir * 0.8, y + 2.1, s * w * 0.5, 0.42, 0.55, H, PS_STEEL, 0.3, 8); }
  B.box(x - dir * 4.6, y + 2.1, 0, 1.5, 0.35, 2.2, H);
}
function psTripod(B, x, foot, top, back, H, T) { // three strong legs
  const s = B.hi ? 10 : 6; B.bar([x, foot, 0], [x, top, 0], 0.85, 0.62, s, H);
  for (const z of [-1, 1]) B.bar([x - back, foot, z * 4.4], [x - back * 0.12, top, z * 1], 0.55, 0.42, s, H);
  if (B.hi) for (const k of [0.35, 0.68]) for (const z of [-1, 1]) B.bar([x, foot + (top - foot) * k, 0], [x - back * (1 - k * 0.88), foot + (top - foot) * k, z * (4.4 - 3.4 * k)], 0.16, 0.16, 5, H);
}
function psCage(B, x, foot, top, H) { // the "basket" of crossed steel tubes on the other ships
  const n = B.hi ? 24 : 14, R0 = 3.7, R1 = 2.1, th = B.hi ? 0.1 : 0.2, steps = 5, r = k => (R1 + (R0 - R1) * (1 - k)) * (1 - 0.30 * Math.sin(k * Math.PI) * 0.6);
  for (const d of [-1, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < steps; j++) { const at = q => { const k = q / steps, w = i / n * Math.PI * 2 + d * k * 1.5; return [x + Math.cos(w) * r(k), foot + (top - foot) * k, Math.sin(w) * r(k)]; }; B.bar(at(j), at(j + 1), th, th, 3, H, PS_PLAIN); }
  for (let j = 1; j < 9; j++) { const k = j / 9, m = B.hi ? 14 : 8; for (let i = 0; i < m; i++) { const at = q => [x + Math.cos(q / m * 6.2832) * r(k), foot + (top - foot) * k, Math.sin(q / m * 6.2832) * r(k)]; B.bar(at(i), at(i + 1), th, th, 3, H, PS_PLAIN); } }
}
function psTop(B, x, y, floors, T) { // the box of lookout floors at the top of a mast
  const n = B.hi ? 12 : 8; let r = 3.5; B.loft(B.ring(x, 0, 2, n), y - 1.2, B.ring(x, 0, r, n), y, T);
  for (let i = 0; i < floors; i++) { B.prism(B.ring(x, 0, r, n), y, 1.3, T); B.prism(B.ring(x, 0, r - 0.18, n), y + 1.3, 0.85, '#141a1e', PS_GLASS); B.prism(B.ring(x, 0, r + 0.2, n), y + 2.15, 0.25, T); y += 2.4; r -= 0.45; }
  return y;
}
function psPole(B, x, y, h, T) { B.bar([x, y, 0], [x, y + h, 0], 0.26, 0.1, 5, T); for (const k of [0.45, 0.72]) B.bar([x, y + h * k, -4.4 * (1.1 - k)], [x, y + h * k, 4.4 * (1.1 - k)], 0.1, 0.1, 4, T); if (B.hi) B.box(x, y + h * 0.2, 0, 1, 0.8, 1, T); }
function psBoat(B, x, y, z, l, w, col) { // a ship's boat in its cradle
  const o = (k, e) => [[x - l / 2, -w * 0.3], [x - l * 0.3, -w * 0.5], [x + l * 0.2, -w * 0.5], [x + l / 2, 0], [x + l * 0.2, w * 0.5], [x - l * 0.3, w * 0.5], [x - l / 2, w * 0.3]].map(([a, b]) => [x + (a - x) * e, z + b * k]);
  B.loft(o(0.35, 0.86), y + 0.2, o(1, 1), y + 1.5, col, PS_PLAIN, '#8d8b7c', PS_PLAIN); if (B.hi) { for (const d of [-0.25, 0.25]) B.box(x + l * d, y, z, 0.3, 0.7, w * 0.8, '#3a4147'); if (l > 9) { B.box(x - l * 0.05, y + 1.5, z, l * 0.32, 1.1, w * 0.62, col, PS_PLAIN); } }
}
function psSmallGun(B, x, y, z, s, H, up = 0.9) { // an open anti-aircraft gun in its ring
  if (B.hi) { B.loft(B.ring(x, z, 1.9, 10), y, B.ring(x, z, 1.95, 10), y + 1.1, H, PS_STEEL, null); B.loft(B.ring(x, z, 1.78, 10).reverse(), y + 1.1, B.ring(x, z, 1.78, 10).reverse(), y, H, PS_STEEL, null); }
  B.drum(x, y, z, 0.6, 1.5, H, PS_STEEL, 0.4, 6); B.bar([x, y + 1.7, z - s * 0.8], [x, y + 1.7 + 3.4 * up, z + s * 2.6], 0.2, 0.12, 6, H, PS_STEEL, 0.15);
}
function psPlane(B, x, y, ry) { // a scout seaplane on its launching rail
  const c = Math.cos(ry), s = Math.sin(ry), p = (a, h, b) => [x + a * c + b * s, y + h, -a * s + b * c], blue = '#4a5f78', grey = '#8f999c';
  B.bar(p(-7.5, 0.3, 0), p(7.5, 0.3, 0), 0.4, 0.4, 4, '#39424a'); B.bar(p(-3.4, 1.4, 0), p(3.6, 1.2, 0), 0.25, 0.5, 6, grey, PS_PLAIN, 1);
  B.bar(p(-5, 3.4, 0), p(1.5, 3, 0), 0.25, 0.75, 8, blue, PS_PLAIN); B.bar(p(1.5, 3, 0), p(3.2, 2.95, 0), 0.8, 0.7, 8, grey, PS_PLAIN, 0.2);
  for (const z of [-1, 1]) { B.bar(p(0, 1.5, 0), p(0.4, 2.8, z * 0.3), 0.1, 0.1, 4, grey, PS_PLAIN); }
  B.quad(p(0, 3.3, 5.4), p(1.9, 3.3, 5.4), p(1.9, 3.3, -5.4), p(0, 3.3, -5.4), blue, PS_PLAIN); B.quad(p(0, 3.2, -5.4), p(1.9, 3.2, -5.4), p(1.9, 3.2, 5.4), p(0, 3.2, 5.4), grey, PS_PLAIN);
  B.quad(p(-5.2, 3.5, 1.9), p(-4.1, 3.5, 1.9), p(-4.1, 3.5, -1.9), p(-5.2, 3.5, -1.9), blue, PS_PLAIN); for (const z of [0.06, -0.06]) { const q = [p(-5.3, 3.4, z), p(-4, 3.4, z), p(-4.5, 5, z), p(-5.3, 5, z)]; B.quad(...(z > 0 ? q : [q[1], q[0], q[3], q[2]]), blue, PS_PLAIN); }
}
function psAwning(B, x0, x1, y, hw) { // white canvas put up over the deck for a Sunday in port
  const c = '#cfc8b4', r = 0.9; B.quad([x0, y, hw], [x1, y, hw], [x1, y + r, 0], [x0, y + r, 0], c, PS_PLAIN); B.quad([x1, y, -hw], [x0, y, -hw], [x0, y + r, 0], [x1, y + r, 0], c, PS_PLAIN);
  B.quad([x1, y - 0.05, hw], [x0, y - 0.05, hw], [x0, y + r - 0.05, 0], [x1, y + r - 0.05, 0], '#8f8a7c', PS_PLAIN); B.quad([x0, y - 0.05, -hw], [x1, y - 0.05, -hw], [x1, y + r - 0.05, 0], [x0, y + r - 0.05, 0], '#8f8a7c', PS_PLAIN);
  if (B.hi) for (let x = x0; x <= x1 + 0.1; x += (x1 - x0) / 3) for (const z of [-hw, hw]) B.bar([x, y - 4, z], [x, y, z], 0.07, 0.07, 4, '#6a7278');
}
function psRails(B, x0, x1, wide, deck, H) { // rail round the deck edge
  const st = 2.4; for (const s of [-1, 1]) for (let x = x0; x < x1; x += st) { const e = Math.min(x1, x + st), z0 = s * (wide(x) - 0.2), z1 = s * (wide(e) - 0.2); B.bar([x, deck(x), z0], [x, deck(x) + 1.05, z0], 0.035, 0.035, 4, H); for (const h of [0.4, 0.72, 1.05]) B.bar([x, deck(x) + h, z0], [e, deck(e) + h, z1], 0.018, 0.018, 3, H); }
}

/* ---------- The battleships ---------- */
const PS_WIDE = psLine([[-75, 6.6], [-74, 8.4], [-72, 9.5], [-68, 10.5], [-56, 11.7], [-35, 12], [32, 12], [42, 11], [52, 8.8], [60, 6.3], [67, 3.6], [72, 1.5], [75, 0.12]]);
const PS_DECK = x => 8 + (x > 12 ? ((x - 12) / 63) ** 2 * 2.6 : 0);
function psBattleship(kind, hi) { // kind: { cage, guns: [bow, upper, upper, stern], funnels, awning, plane, mine }
  const B = psStart(hi), H = PS.hull, T = PS.tops, mast = kind.cage;
  psHull(B, { xs: hi ? [-75, -74, -72, -68, -62, -56, -45, -30, -10, 10, 32, 38, 42, 47, 52, 56, 60, 64, 67, 70, 72, 74, 75] : [-75, -72, -60, -35, 30, 45, 56, 66, 75], wide: PS_WIDE, deck: PS_DECK, flare: psLine([[-75, 0.55], [-66, 0.86], [-50, 1.02], [30, 1.03], [48, 0.88], [64, 0.6], [75, 0.5]]), keel: 9, steelFrom: 61, paint: H });
  const [g1, g2, g3, g4] = kind.guns; psTurret(B, 52, 10.9, 1, g1, H, T); psTurret(B, 38, 13.4, 1, g2, H, T); psTurret(B, -36, 13, -1, g3, H, T); psTurret(B, -52, 10.1, -1, g4, H, T);
  // the long deckhouse with the side guns, and the boat deck on top of it
  B.prism(B.house(-24, 31, 8.9, 6), 7.9, 3.5, H, PS_STEEL, PS.deck, PS_WOOD); if (hi) B.prism(B.house(-24.4, 31.4, 9.4, 6.2), 11.25, 0.22, H, PS_STEEL, PS.deck, PS_WOOD);
  for (const s of [-1, 1]) for (const x of [-17, -7, 3, 13, 22]) { B.drum(x, 8, s * 8.7, 1.7, 3.1, H, PS_STEEL, 1.7, hi ? 10 : 6); B.bar([x, 9.9, s * 9.8], [x + 1.6, 10.3, s * 15], 0.24, 0.15, 6, H, PS_STEEL, 0.15); }
  for (const s of [-1, 1]) for (const x of [16, 10, -11, -18]) psSmallGun(B, x, 11.45, s * 7.1, s, H, 0.7 + (x & 3) * 0.12);
  B.prism(B.house(-9, 28, 5.4, 4), 11.4, 2.7, H); if (hi) for (const s of [-1, 1]) for (let x = -7; x < 22; x += 4) B.box(x, 11.5, s * 5.45, 0.9, 1.9, 0.12, '#343c42'); // doors
  // bridge
  B.drum(29.6, 11.4, 0, 2.3, 5.6, H); B.prism(B.house(15, 28.4, 4.8, 4), 14.1, 2.2, H); B.prism(B.house(15.2, 28.2, 4.6, 3.9), 16.3, 0.95, '#141a1e', PS_GLASS); B.prism(B.house(14.6, 29, 5.6, 4.4), 17.25, 0.28, H);
  B.prism(B.house(17, 27, 3.5, 3), 17.5, 1.5, H); B.prism(B.house(17.2, 26.8, 3.3, 2.9), 19, 0.8, '#141a1e', PS_GLASS); B.prism(B.house(16.6, 27.4, 4, 3.4), 19.8, 0.25, H); if (hi) for (const s of [-1, 1]) { B.box(21, 17.2, s * 6.4, 3, 1.1, 2, H); B.drum(20, 20, s * 2.6, 0.7, 1.4, T); }
  // masts: the front one is marked, so it can topple on Arizona
  B.part(1);
  if (mast) psCage(B, 23, 16, 41, T); else psTripod(B, 24, 14, 39, 6.5, T, T);
  const fx = mast ? 23 : 23.6, ft = psTop(B, fx, mast ? 41 : 39.4, mast ? 2 : 3, T); psPole(B, fx, ft, 54 - ft, T);
  if (hi && !mast) for (const [y, r] of [[26, 2.8], [32.5, 2.2]]) { B.drum(23, y, 0, r, 0.25, T); for (const s of [-1, 1]) { B.drum(23.4, y + 0.25, s * r * 0.75, 0.55, 1.1, T, PS_STEEL, 0.6, 8); } }
  B.part(0);
  if (mast) psCage(B, -19, 11.5, 36, T); else psTripod(B, -19, 11.4, 34, -5, T, T);
  const mt = psTop(B, mast ? -19 : -18.8, mast ? 36 : 34.4, mast ? 2 : 2, T); psPole(B, -19, mt, 49 - mt, T);
  if (hi) { const w = '#20262a'; B.part(2); for (const s of [-1, 1]) B.bar([fx, 48.5, s * 2.6], [-19, 45, s * 2.4], 0.04, 0.04, 3, w, PS_PLAIN); B.part(0); if (!kind.mine) B.bar([-19, 46, 0], [-73, 12, 0], 0.04, 0.04, 3, w, PS_PLAIN); }
  // funnels, searchlights, cranes and boats
  for (const x of kind.funnels) { const r = kind.funnels.length > 1 ? 2.2 : 3.3, y1 = 27; B.drum(x, 13.9, 0, r * 1.06, y1 - 13.9 - 2, H, PS_STEEL, r, hi ? 18 : 10, 0.8); B.loft(B.ring(x, 0, r * 1.03, hi ? 18 : 10, 0.8), y1 - 2, B.ring(x, 0, r * 1.03, hi ? 18 : 10, 0.8), y1, '#15181a', PS_STEEL, '#050505', PS_PLAIN); if (hi) for (const s of [-1, 1]) { B.bar([x - r * 0.7, 14, s * r * 0.75], [x - r * 0.7, y1 + 0.8, s * r * 0.72], 0.22, 0.22, 6, H); } }
  { const x = kind.funnels[0] - (kind.funnels.length > 1 ? 4.6 : 0); for (const s of [-1, 1]) { B.box(x, 20.4, s * 4, 4.6, 0.25, 2.6, H); if (hi) for (const d of [-1.2, 1.2]) B.bar([x + d, 21.6, s * 3.6], [x + d, 21.7, s * 5], 0.62, 0.68, 9, '#7d8689', PS_PLAIN, 1.2); if (hi) B.bar([x, 14, s * 4], [x, 20.4, s * 4], 0.18, 0.18, 5, H); } }
  for (const s of [-1, 1]) { B.bar([-4.5, 11.4, s * 7.8], [-4.5, 21, s * 7.8], 0.5, 0.35, 7, H); B.bar([-4.5, 14.2, s * 7.8], [-15.5, 21.5, s * 8.4], 0.32, 0.18, 5, H); if (hi) B.bar([-4.5, 21, s * 7.8], [-15.5, 21.5, s * 8.4], 0.04, 0.04, 3, '#20262a', PS_PLAIN); psBoat(B, -12.5, 14.4, s * 2.6, 11, 2.9, '#59636a'); psBoat(B, -13, 11.5, s * 5, 8.5, 2.4, '#8b918f'); }
  B.box(-13, 11.4, 0, 9, 2.9, 7.2, H);
  // foredeck and quarterdeck
  B.loft([[59, -6.2], [62.6, 0], [59, 6.2], [58.6, 6.2], [62.2, 0], [58.6, -6.2]].slice(0, 3).concat([[58.7, 6], [62.2, 0], [58.7, -6]]), 9.4, [[59, -6.2], [62.6, 0], [59, 6.2], [58.7, 6], [62.2, 0], [58.7, -6]], 11, H, PS_STEEL, null);
  if (hi) {
    for (const s of [-1, 1]) { B.drum(65, 9.5, s * 1.5, 0.75, 1, '#3a4147', PS_STEEL, 0.6, 9); B.bar([65, 10, s * 1.2], [70.5, 10.2, s * 1.1], 0.14, 0.14, 5, '#2b2622'); B.box(71.6, 7.4, s * 1.75, 1.7, 2, 0.5, '#2e3539'); for (const x of [46, 57, -30, -42, -56, -66]) for (const d of [-0.55, 0.55]) B.drum(x + d, PS_DECK(x), s * (PS_WIDE(x) - 1.1), 0.26, 0.75, '#2e3539', PS_STEEL, 0.3, 7); for (const x of [45, -29, -44.5]) { B.drum(x, 8, s * 6.4, 0.5, 1.5, H, PS_STEEL, 0.5, 8); B.drum(x, 9.5, s * 6.4, 0.85, 0.35, H, PS_STEEL, 0.6, 8); } }
    for (const [x, z] of [[60.5, 0], [-45, 0], [-70, 0]]) B.box(x, PS_DECK(x), z, 2.2, 0.5, 2.2, H);
    psRails(B, -74, kind.mine ? 70 : -40, PS_WIDE, PS_DECK, '#7d868a');
  }
  if (kind.plane) { psPlane(B, -36, 15.3, 0.12); B.bar([-70, 8, 6], [-70, 14.5, 6], 0.45, 0.35, 6, H); B.bar([-70, 13.5, 6], [-76, 18, 3], 0.3, 0.18, 5, H); }
  if (kind.awning & 1) psAwning(B, -73.5, -58.5, 12.4, 7.6); if (kind.awning & 2) psAwning(B, 63.5, 71, 13, 2.4);
  { const low = kind.mine ? 3.4 : 0; B.bar([-74.6, 8, 0], [-76 + low * 0.2, 15.5 - low, 0], 0.09, 0.06, 5, '#b9b6a8', PS_PLAIN); B.flag(-76 + low * 0.2, 12.5 - low, 0, 5.2 - low * 0.4, 2.8 - low * 0.2); } // (on your own ship the flag flies low, out of your line of fire) B.bar([73.5, 10.4, 0], [73.5, 15, 0], 0.08, 0.05, 5, '#b9b6a8', PS_PLAIN);
  return B;
}
/* ---------- The repair ship and the destroyers (in real metres) ---------- */
function psVestal(hi) {
  const B = psStart(hi), H = '#4d575e', T = PS.tops, wide = psLine([[-60, 4], [-57, 7], [-50, 8.2], [32, 8.4], [44, 6.6], [53, 3.4], [60, 0.12]]), deck = psLine([[-60, 8.2], [-30, 7.4], [25, 7.6], [60, 10]]);
  psHull(B, { xs: hi ? [-60, -57, -50, -30, 0, 25, 32, 38, 44, 49, 53, 57, 60] : [-60, -50, 0, 32, 46, 60], wide, deck, flare: psLine([[-60, 0.5], [-48, 0.95], [30, 1], [60, 0.55]]), keel: 6, steelFrom: 48, paint: H });
  B.prism(B.house(-46, 38, 7.2, 5), 7.4, 2.7, H, PS_STEEL, PS.deck, PS_WOOD); B.prism(B.house(-30, 24, 5.6, 4), 10.1, 2.6, H, PS_STEEL, PS.deck, PS_WOOD); B.prism(B.house(8, 21, 4.6, 3.5), 12.7, 2.2, H); B.prism(B.house(8.2, 20.8, 4.4, 3.4), 14.9, 0.9, '#141a1e', PS_GLASS); B.prism(B.house(7.6, 21.4, 5.2, 3.8), 15.8, 0.25, H);
  if (hi) for (const s of [-1, 1]) for (let x = -42; x < 32; x += 3.4) { B.box(x, 8.4, s * 7.23, 0.6, 0.7, 0.08, '#1a2024', PS_PLAIN); if (x > -28 && x < 18) B.box(x, 11, s * 5.63, 0.6, 0.7, 0.08, '#1a2024', PS_PLAIN); }
  B.drum(-2, 12.6, 0, 2, 15, H, PS_STEEL, 1.8, hi ? 14 : 8); B.drum(-2, 27.6, 0, 1.95, 1.6, '#15181a');
  for (const x of [30, -36]) { B.bar([x, 8, 0], [x, 38, 0], 0.5, 0.2, 7, T); B.bar([x, 30, -3], [x, 30, 3], 0.1, 0.1, 4, T); for (const d of [-1, 1]) for (const s of [-1, 1]) { B.bar([x, 12, s * 0.8], [x + d * 11, 20, s * 5], 0.24, 0.16, 5, T); if (hi) B.bar([x, 29, 0], [x + d * 11, 20, s * 5], 0.035, 0.035, 3, '#20262a', PS_PLAIN); } }
  if (hi) B.bar([30, 37, 0], [-36, 37, 0], 0.035, 0.035, 3, '#20262a', PS_PLAIN);
  for (const s of [-1, 1]) for (const x of [-22, -12]) psBoat(B, x, 12.8, s * 4.4, 8.5, 2.3, '#8b918f');
  psSmallGun(B, 45, 8.9, 0, 1, H, 0.6); psSmallGun(B, -52, 8, 0, 1, H, 0.6); B.flag(-60.5, 12, 0, 4, 2.2); B.bar([-60, 8, 0], [-60.5, 14.4, 0], 0.08, 0.05, 5, '#b9b6a8', PS_PLAIN); return B;
}
function psDestroyer(hi) {
  const B = psStart(hi), H = PS.hull, T = PS.tops, wide = psLine([[-45, 2.6], [-43, 3.8], [-36, 4.6], [10, 5], [24, 4.2], [36, 2.2], [45, 0.1]]), deck = x => x < 11 ? 3.4 : 5.8 + ((x - 11) / 34) ** 2 * 1.6;
  psHull(B, { xs: hi ? [-45, -43, -36, -15, 10.9, 11.1, 18, 24, 30, 36, 41, 45] : [-45, -36, 10.9, 11.1, 28, 45], wide, deck, flare: psLine([[-45, 0.6], [-34, 0.95], [10, 1], [45, 0.5]]), keel: 3.6, steelFrom: -99, paint: H });
  const gun = (x, y, d) => { B.loft([[x - d * 1.6, -1.3], [x + d * 1.4, -1.5], [x + d * 1.4, 1.5], [x - d * 1.6, 1.3]], y, [[x - d * 1.4, -1.1], [x + d * 0.8, -1.2], [x + d * 0.8, 1.2], [x - d * 1.4, 1.1]], y + 2.2, H); B.bar([x + d, y + 1.3, 0], [x + d * 6, y + 1.7, 0], 0.2, 0.12, 6, H, PS_STEEL, 0.15); };
  gun(32, 6.4, 1); B.box(26.5, 5.9, 0, 6, 2.4, 4, H); gun(26.5, 8.3, 1); gun(-38, 3.4, -1); B.box(-31, 3.4, 0, 7, 2.4, 4, H); gun(-31, 5.8, -1); 
  B.prism(B.house(12, 23.5, 3.6, 2.6), 5.8, 4.6, H); B.prism(B.house(14, 23, 2.9, 2.2), 10.4, 1.4, H); B.prism(B.house(14.2, 22.8, 2.7, 2.1), 11.8, 0.7, '#141a1e', PS_GLASS); B.prism(B.house(13.6, 23.4, 3.3, 2.4), 12.5, 0.2, H); B.drum(18, 12.6, 0, 1.3, 1.8, H);
  B.bar([13.5, 10, 0], [12.6, 27, 0], 0.3, 0.12, 6, T); B.bar([12.9, 21.5, -2.8], [12.9, 21.5, 2.8], 0.09, 0.09, 4, T); B.bar([-24, 5, 0], [-24.4, 18, 0], 0.22, 0.1, 5, T);
  B.box(-3, 3.4, 0, 26, 2.2, 4.2, H); for (const x of [5.5, -5]) { B.drum(x, 5.6, 0, 1.6, 7.4, H, PS_STEEL, 1.45, hi ? 12 : 7, 0.75); B.drum(x, 13, 0, 1.5, 1, '#15181a', PS_STEEL, 1.5, hi ? 12 : 7, 0.75); }
  for (const [x, z] of [[0.3, 0], [-13, 2.6], [-13, -2.6]]) for (const d of [-0.6, 0, 0.6]) B.bar([x - 3.2, 6.6 - (z ? 1.6 : 0), z + d], [x + 3.2, 6.6 - (z ? 1.6 : 0), z + d], 0.3, 0.3, 6, '#7d868a', PS_STEEL, 0.6);
  for (const s of [-1, 1]) psBoat(B, 8, 5.6, s * 3, 6, 1.7, '#8b918f'); if (hi) { B.bar([12.6, 26.5, 0], [-24.4, 17.6, 0], 0.03, 0.03, 3, '#20262a', PS_PLAIN); psRails(B, -44, 10, wide, deck, '#7d868a'); }
  B.flag(-45.6, 6.5, 0, 3.2, 1.8); B.bar([-45, 3.4, 0], [-45.6, 8.5, 0], 0.07, 0.05, 5, '#b9b6a8', PS_PLAIN); return B;
}

/* ---------- Paint: plates, rust, planks, portholes, the flag, and what the bombs did ---------- */
const psHook = function (sh) {
  if (PL.on) plPatch(sh, false); Object.assign(sh.uniforms, psU, this.userData.u);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 psK; varying vec3 vPsP, vPsN; varying float vPsK; uniform float psT, psBrk; uniform vec3 psS;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
    vPsP = position * psS; vPsN = normal; vPsK = psK.x;
    if (psK.x > 4.5) { float u = color.r; transformed.z += sin(psT * 5.5 - u * 7.) * .38 * u; transformed.y -= u * u * (.55 + .2 * sin(psT * 3.1)); } // the flag in the wind
    if (psBrk > 0.) { // the magazine has gone up: the front of the ship has caved in, and the mast leans out over it
      if (psK.y > 1.5) transformed = vec3(0.); // (the radio wires snap)
      else if (psK.y > .5) { float a = -.62 * psBrk, c = cos(a), s = sin(a); vec2 q = transformed.xy - vec2(24., 12.); transformed.xy = vec2(24., 12. - 5. * psBrk) + vec2(q.x * c - q.y * s, q.x * s + q.y * c); }
      else { float k = psBrk * smoothstep(6., 24., vPsP.x) * (1. - smoothstep(54., 68., vPsP.x)); transformed.y = mix(transformed.y, min(transformed.y, 3. + (transformed.y - 3.) * .45 + (sin(position.x * 1.3 + position.z * .9) + sin(position.z * 1.9 - position.x * .6)) * .7 * step(2., position.y)), k); transformed.z *= 1. + .10 * k * step(0., position.y); }
    }`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vPsP, vPsN; varying float vPsK; uniform sampler2D psGrain; uniform vec4 psH[5]; uniform float psT, psBrk, psFire, psWear;
    float psG(vec2 u) { return texture2D(psGrain, u).r; }`)
    .replace('#include <color_fragment>', `
    ${PL.on ? 'if (plMode > 1.5) { gl_FragColor = plPack(clamp(gl_FragCoord.z, 0., .9999)); return; } // (working out the shadows: no paint needed)' : ''}
    vec3 psC = vColor, psP = vPsP; vec3 psA = abs(vPsN); float psW = max(length(fwidth(psP)), .001), psNear = 1. - smoothstep(.10, .55, psW), psAl = psA.z > psA.x * (vPsK > 2.5 && vPsK < 3.5 ? .12 : 1.) ? psP.x : psP.z, psUp = step(.7, vPsN.y); vec3 psEmit = vec3(0.);
    vec2 psQ = psUp > .5 ? psP.xz : vec2(psAl, psP.y); float psG1 = psG(psQ * .013), psG2 = psG(psQ * .11 + .37), psG3 = psG(psQ * .7);
    if (vPsK > 4.5) { // the 1941 flag: 13 stripes, 48 stars
      vec2 u = vColor.rg; float st = mod(floor(u.y * 13.), 2.); psC = st < .5 ? vec3(.62, .10, .12) : vec3(.88, .86, .82);
      if (u.x < .4 && u.y > .4615) { vec2 s = fract(vec2(u.x / .4 * 8., (u.y - .4615) / .5385 * 6.)) - .5; psC = mix(vec3(.10, .13, .30), vec3(.88), (1. - smoothstep(.2, .32, length(s))) * mix(.35, 1., psNear)); }
    } else if (vPsK > 3.5) { // windows
      psC = mix(psC, vec3(.30, .38, .44), .35 * psG2) ; psC = mix(psC, vec3(.22, .26, .28), step(.84, fract(psAl / 1.05)) * psNear);
    } else if (vPsK > .5 && vPsK < 1.5) { // teak planks
      float r = floor(psP.z / .3), off = fract(sin(r * 12.99) * 43758.5), b = floor(psP.x / 5.5 + off * 7.), tone = fract(sin(b * 7.1 + r * 3.7) * 9431.3), e = min(fract(psP.z / .3), 1. - fract(psP.z / .3)), j = abs(fract(psP.x / 5.5 + off * 7.) - .5);
      psC *= mix(1., (.80 + .30 * tone) * (1. - .55 * (1. - smoothstep(.0, .10, e))) * (1. - .45 * step(.494, j)), psNear); psC *= .84 + .3 * psG1; psC = mix(psC, vec3(.24, .21, .18), psWear * .28 * smoothstep(.5, .9, psG2));
    } else { // painted steel
      psC *= vec3(.93, 1., 1.08); float hull = step(2.5, vPsK), paint = vPsK < 1.5 || hull > .5 ? 1. : 0.;
      psC *= .80 + .40 * psG1; psC *= 1. + (psG3 - .5) * .22 * psNear;
      if (paint > .5) {
        if (psUp < .5) {
          float c = floor(psP.y / 2.1), sx = abs(fract(psAl / 6.2 + c * .5) - .5) * 6.2, sy = abs(fract(psP.y / 2.1) - .5) * 2.1; psC *= 1. - .20 * psNear * max(1. - smoothstep(.02, .02 + max(.05, psW), sx), 1. - smoothstep(.02, .02 + max(.05, psW), sy)); // plates
          float run = psG(vec2(psAl * .31, psP.y * .012 + .2)), ru = smoothstep(.70, .92, run + (psG2 - .5) * .35) * psWear * smoothstep(-1., 7., psP.y); psC = mix(psC, vec3(.27, .18, .13), ru * (hull > .5 ? .55 : .20)); // rust running down
          psC *= 1. - .13 * psWear * smoothstep(.5, .75, psG(vec2(psAl * .19 + .5, psP.y * .01)));
        } else psC *= .82 + .2 * psG2;
      }
      if (hull > .5 && psUp < .5) {
        float hole = 0.; for (int i = 0; i < 2; i++) { float y = i == 0 ? 5.7 : 3.6; vec2 q = vec2((fract(psP.x / 3.1 + float(i) * .5) - .5) * 3.1, psP.y - y); hole = max(hole, 1. - smoothstep(.19 - .5 * psW, .19 + .5 * psW + .02, length(q))); } hole *= step(abs(psP.x), 56.); psC = mix(psC, vec3(.03, .04, .05), hole * .9 * (1. - smoothstep(.3, 1.4, psW)));
        float wob = (psG2 - .5) * .5; psC = mix(psC, vec3(.40, .40, .34), .30 * smoothstep(1.9 + wob, 1.2, psP.y)); psC = mix(psC, vec3(.045), smoothstep(1.12, 1.05, psP.y)); psC = mix(psC, mix(vec3(.27, .125, .105), vec3(.19, .19, .13), smoothstep(.35, .9, psG2)), smoothstep(-.85, -.95, psP.y)); // black band at the water, red below, with weed
      }
    }
    for (int i = 0; i < 5; i++) if (psH[i].w > 0.) { // scorched paint and torn plates where it was hit
      vec3 q = psP - psH[i].xyz; if (q.y > 0.) q.y *= .55; float r = psH[i].w * (.62 + .76 * psG1 * .6 + .5 * psG2), d = length(q) / r;
      if (d < 1.6) { psC = mix(psC, vec3(.26, .17, .11), .55 * (1. - smoothstep(.9, 1.5, d))); psC = mix(psC, vec3(.030, .027, .025) * (.6 + psG3), .96 * (1. - smoothstep(.45, 1.05, d))); float core = 1. - smoothstep(.10, .34, d + (psG3 - .5) * .22); psC *= 1. - .8 * core;
        float fl = .75 + .25 * sin(psT * 11. + float(i) * 2.) * sin(psT * 7.3); psEmit += psFire * fl * (vec3(.8, .22, .04) * core * smoothstep(.45, .95, psG(psQ * .13 + psT * .02)) * .7 + psC * vec3(1., .42, .12) * .9 * (1. - smoothstep(.2, 1.6, d))); }
    }
    if (psBrk > 0.) { float s = psBrk * smoothstep(-34., 4., psP.x + (psG1 - .5) * 30.) * (.72 + .28 * psG2); psC = mix(psC, vec3(.040, .035, .032) * (.5 + 1.1 * psG3) + vec3(.07, .03, .01) * smoothstep(.55, .8, psG2), s * .95);
      float em = psBrk * smoothstep(8., 26., psP.x) * (1. - smoothstep(48., 60., psP.x)); psEmit += em * vec3(.9, .24, .05) * smoothstep(.62, .95, psG(psP.xz * .083 + psP.y * .05 + psT * .006)) * (.12 + .88 * psUp) * (.55 + .2 * sin(psT * 9.)) * (1. - smoothstep(8., 26., psP.y)); }
    diffuseColor.rgb = psC;`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += psEmit;');
};

/* ---------- Put them in the harbour ---------- */
const psShips = [];
function psStart(hi) { const B = psBench(hi); psAddHull(B); return B; }
function psBuild() {
  psU.psGrain.value = plNoise(256, (h, x, y) => { const v = clamp((h[y * 256 + x] - 0.5) * 2.1 + 0.5, 0, 1); return [v, v, v]; });
  const cage = { cage: true, guns: [3, 3, 3, 3], funnels: [8, -1] }, made = {};
  const KIND = {
    Nevada: { guns: [3, 2, 2, 3], funnels: [4], awning: 2, mine: true }, Oklahoma: { guns: [3, 2, 2, 3], funnels: [4], awning: 3, plane: true }, Arizona: { guns: [3, 3, 3, 3], funnels: [4], awning: 1, plane: true },
    Tennessee: { ...cage, awning: 2, plane: true }, California: { ...cage, awning: 3, plane: true }, 'West Virginia': { ...cage, guns: [2, 2, 2, 2], awning: 1, plane: true },
  };
  for (const s of [...ships, ...extraShips]) {
    const g = s.group, k = KIND[s.name] ? s.name : s.name === 'Vestal' ? 'Vestal' : 'Destroyer', S = g.scale;
    const make = hi => made[k + hi] || (made[k + hi] = (KIND[k] ? psBattleship(KIND[k], hi) : k === 'Vestal' ? psVestal(hi) : psDestroyer(hi)).done(S.x, S.y, S.z));
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); mat.userData.u = { psBrk: { value: 0 }, psFire: { value: 1 }, psWear: { value: PS.wear }, psS: { value: S.clone() }, psH: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4()) } };
    mat.extensions = { derivatives: true }; mat.onBeforeCompile = psHook;
    for (const c of g.children) if (c.isMesh) c.visible = false; // (the old simple ship)
    const near = new THREE.Mesh(make(true), mat), far = new THREE.Mesh(make(false), mat); near.visible = false; g.add(near, far); psShips.push({ s, near, far, u: mat.userData.u, brk: 0 });
  }
  if (PS.wear >= 0) for (const m of new Set(tub.children.filter(c => c.isMesh).map(c => c.material))) if (m !== darkGrey) m.color.multiplyScalar(PS.tub); // your gun tub gets the same dark paint
}
function psHit(s, where, dmg) { // remember where a bomb or torpedo struck
  if (!PS.on || !PS.damage) return; const h = s.psHits || (s.psHits = []), p = s.group.worldToLocal(where.clone()).multiply(s.group.scale); if (h.length >= 5) h.shift(); h.push(new THREE.Vector4(p.x, clamp(p.y, 1.5, 16), clamp(p.z, -12, 12), 5 + Math.min(7, dmg * 0.16)));
}
let psTick = 0;
function psFrame(dt) {
  if (!PS.on) return; if (!psShips.length) psBuild(); psU.psT.value = (psU.psT.value + dt) % 1000; const look = (psTick -= dt) <= 0; if (look) psTick = 0.3; const cam = camera.position, far = PS.detail * (quality.level === 'low' ? 0.5 : 1);
  for (const q of psShips) {
    const s = q.s, h = s.psHits || [], boom = PS.damage && (s === arizona ? arizonaDone : s === shaw ? shawDone : false);
    if (look) { const d = Math.hypot(cam.x - s.group.position.x, cam.y - 10, cam.z - s.group.position.z), n = d < (q.near.visible ? far * 1.08 : far); q.near.visible = n; q.far.visible = !n; for (let i = 0; i < 5; i++) h[i] ? q.u.psH.value[i].copy(h[i]) : q.u.psH.value[i].set(0, 0, 0, 0); }
    q.brk = boom ? (s.sinkT >= 30 ? 1 : Math.min(1, q.brk + dt / 1.6)) : 0; q.u.psBrk.value = q.brk * q.brk * (3 - 2 * q.brk);
    if (PS.damage && s !== nevada && s.hp !== undefined && !(s === arizona && boom)) { const want = 0.075 * (1 - s.hp / CONFIG.shipHealth); q.list = s.hp >= CONFIG.shipHealth ? 0 : (q.list || 0) + (want - (q.list || 0)) * Math.min(1, dt * 0.25); s.group.rotation.x = s.sunk ? Math.max(s.group.rotation.x, q.list) : q.list; if (s.capsize && s.sunk) s.group.position.y = -2.5 * Math.min(1, s.sinkT / 14); } // leaning over as she floods; Oklahoma rolls right over
  }
}
