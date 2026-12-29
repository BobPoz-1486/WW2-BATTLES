/* =====================================================================
   YOUR GUN AND CREW (upgrade step 3). A detailed twin .50 and gun tub,
   shell cases that fall, bounce and pile up, and sailors with one smooth
   body each, moved by real recorded human moves (pearl_moves.js).
   Only the look changes: aiming, heat, bullets and scoring stay the same.
   Settings are in CONFIG.crew.
   ===================================================================== */
const CW = CONFIG.crew;

/* ---------- Moves: each picture is 60 numbers (hips x y z, height off the ground, then one turn of 4 numbers per part) ---------- */
const swClips = {}, SWQ = { pelvis: 4, chest: 8, head: 12, arm0: 16, fore0: 20, arm1: 24, fore1: 28, thigh0: 32, shin0: 36, foot0: 40, thigh1: 44, shin1: 48, foot1: 52, rifle: 56 };
const SW_UP = Array.from({ length: 24 }, (_, i) => 8 + i).concat([56, 57, 58, 59]);
function swClip(k) {
  if (swClips[k]) return swClips[k]; const [d, n, stride, b] = SEA_MOVES[k], raw = atob(b), u = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i);
  const v = new Int16Array(u.buffer), f = new Float32Array(v.length); for (let i = 0; i < v.length; i++) f[i] = v[i] / 8192; return swClips[k] = { d, n, stride, f };
}
function swMix(a, ai, b, bi, k, out) { // from pose a to pose b
  for (let i = 0; i < 4; i++) out[i] = a[ai + i] + (b[bi + i] - a[ai + i]) * k;
  for (let q = 4; q < 60; q += 4) { const s = a[ai + q] * b[bi + q] + a[ai + q + 1] * b[bi + q + 1] + a[ai + q + 2] * b[bi + q + 2] + a[ai + q + 3] * b[bi + q + 3] < 0 ? -k : k; let l = 0; for (let i = q; i < q + 4; i++) { out[i] = a[ai + i] * (1 - k) + b[bi + i] * s; l += out[i] * out[i]; } l = 1 / Math.sqrt(l || 1); for (let i = q; i < q + 4; i++) out[i] *= l; }
}
function swAt(k, t, loop, out) { const c = swClip(k), x = (loop ? t - Math.floor(t) : clamp(t, 0, 1)) * (c.n - 1), i = Math.min(Math.max(0, c.n - 2), Math.floor(x)); swMix(c.f, i * 60, c.f, Math.min(c.n - 1, i + 1) * 60, x - i, out); }

/* ---------- One sailor's body: a single skin over 13 parts, so shoulders, elbows and knees bend smoothly ---------- */
const SW_PIV = [[0, 0.84], [0, 0.84], [0, 1.46], [-0.215, 1.36], [-0.215, 1.06], [0.215, 1.36], [0.215, 1.06], [-0.1, 0.84], [-0.1, 0.40], [-0.1, 0.02], [0.1, 0.84], [0.1, 0.40], [0.1, 0.02]].map(([x, y]) => V(x, y, 0));
const swBodies = {};
function swBody(look, hi) {
  const key = JSON.stringify(look) + hi; if (swBodies[key]) return swBodies[key];
  const P = [], C = [], I = [], SI = [], SW = [], col = new THREE.Color(), seg = hi ? 14 : 8;
  const vert = (x, y, z, c, w) => { col.set(c); P.push(x, y, z); C.push(col.r, col.g, col.b); SI.push(w[0], w[1] || 0, 0, 0); const k = w[2] === undefined ? 0 : w[2]; SW.push(1 - k, k, 0, 0); return P.length / 3 - 1; };
  // a tube through rings. ring: [x, y, z, rx, rz, colour, [part, part, share]], shape(angle, point) may push points about
  const tube = (rings, o = {}) => { let prev = null, pc = null; const n = o.seg || seg, first = I.length;
    const ring = (r, c) => { const ids = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, s = Math.sin(a), k = Math.cos(a); let p = o.along === 'z' ? [r[0] + s * r[3], r[1] + k * r[4], r[2]] : [r[0] + s * r[3], r[1], r[2] + k * r[4]]; let cc = c; if (o.shape) { const q = o.shape(p, s, k, c); p = q[0]; cc = q[1]; } ids.push(vert(p[0], p[1], p[2], cc, r[6])); } return ids; };
    rings.forEach((r, j) => { if (prev) { const a = pc === r[5] ? prev : ring(rings[j - 1], r[5]), b = ring(r, r[5]); for (let i = 0; i < n; i++) { const k = (i + 1) % n; I.push(a[i], a[k], b[k], a[i], b[k], b[i]); } prev = b; } else prev = ring(r, r[5]); pc = r[5]; });
    const m = rings[rings.length >> 1]; let vol = 0; for (let t = first; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]].map(i => [P[i * 3] - m[0], P[i * 3 + 1] - m[1], P[i * 3 + 2] - m[2]]); vol += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); } if (vol < 0) for (let t = first; t < I.length; t += 3) { const q = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = q; } // (the outside must face out, whichever way the rings run)
  };
  const sk = look.skin, dark = '#1c1815';
  const blob = (x, y, z, rx, ry, rz, c, w, n = hi ? 8 : 5) => { const m = 4, R = []; for (let i = 0; i <= m; i++) { const a = -Math.PI / 2 + i / m * Math.PI, k = Math.max(0.02, Math.cos(a)); R.push([x, y + Math.sin(a) * ry, z, rx * k, rz * k, c, w]); } tube(R, { seg: n }); };
  // trunk and shirt
  const top = look.top, tr = look.trousers, T = [0], CH = [1], pc = k => [0, 1, k];
  tube([[0, 0.74, 0, 0.05, 0.05, tr, T], [0, 0.77, 0, 0.135, 0.105, tr, T], [0, 0.86, -0.004, 0.168, 0.118, tr, T], [0, 0.95, 0, 0.158, 0.108, tr, pc(0.35)], [0, 0.95, 0, 0.162, 0.112, '#2a2119', pc(0.35)], [0, 0.985, 0, 0.160, 0.111, '#2a2119', pc(0.5)], [0, 0.985, 0, 0.158, 0.110, top, pc(0.5)], [0, 1.02, 0.002, 0.166, 0.116, top, pc(0.7)], [0, 1.12, 0.006, 0.172, 0.118, top, CH], [0, 1.24, 0.012, 0.188, 0.126, top, CH], [0, 1.33, 0.006, 0.196, 0.118, top, CH], [0, 1.385, -0.004, 0.168, 0.096, top, CH], [0, 1.425, -0.008, 0.098, 0.074, top, CH], [0, 1.44, -0.006, 0.066, 0.064, top, CH]]);
  tube([[0, 1.40, -0.004, 0.058, 0.058, sk, CH], [0, 1.46, 0, 0.052, 0.055, sk, [1, 2, 0.4]], [0, 1.53, 0.004, 0.050, 0.056, sk, [2]]]);
  if (look.vest) { const v = '#66707a'; tube([[0, 1.0, 0.004, 0.165, 0.115, v, CH], [0, 1.0, 0.004, 0.205, 0.160, v, CH], [0, 1.09, 0.008, 0.215, 0.172, v, CH], [0, 1.105, 0.008, 0.200, 0.156, v, CH], [0, 1.12, 0.008, 0.215, 0.172, v, CH], [0, 1.22, 0.012, 0.220, 0.176, v, CH], [0, 1.235, 0.012, 0.205, 0.160, v, CH], [0, 1.25, 0.012, 0.218, 0.172, v, CH], [0, 1.35, 0.004, 0.205, 0.150, v, CH], [0, 1.42, -0.01, 0.120, 0.105, v, CH], [0, 1.47, -0.02, 0.092, 0.090, v, CH], [0, 1.47, -0.02, 0.070, 0.066, v, CH]]); }
  // head: chin to crown, with brow, nose, eye hollows and hair
  const HD = [2], hair = look.hair;
  tube([[0, 1.478, 0.042, 0.012, 0.016, sk, HD], [0, 1.488, 0.036, 0.036, 0.044, sk, HD], [0, 1.512, 0.022, 0.054, 0.068, sk, HD], [0, 1.545, 0.012, 0.066, 0.083, sk, HD], [0, 1.575, 0.008, 0.072, 0.090, sk, HD], [0, 1.600, 0.004, 0.075, 0.094, sk, HD], [0, 1.622, 0.002, 0.077, 0.097, sk, HD], [0, 1.650, 0, 0.078, 0.099, sk, HD], [0, 1.690, -0.004, 0.074, 0.095, sk, HD], [0, 1.725, -0.008, 0.058, 0.076, sk, HD], [0, 1.748, -0.01, 0.030, 0.040, sk, HD], [0, 1.754, -0.01, 0.004, 0.005, sk, HD]],
    { seg: hi ? 20 : 10, shape: (p, s, k, c) => { let [x, y, z] = p; if (k > 0) { if (y > 1.59 && y < 1.61 && Math.abs(x) > 0.015 && Math.abs(x) < 0.052) z -= 0.009; if (y > 1.615 && y < 1.63) z += 0.004; } const h = y > 1.665 ? k < 0.86 || y > 1.70 : y > 1.52 && k < (y > 1.60 ? 0.05 : -0.35); return [[x, y, z], h ? hair : c]; } });
  tube([[0, 1.618, 0.096, 0.007, 0.006, sk, HD], [0, 1.590, 0.106, 0.010, 0.012, sk, HD], [0, 1.572, 0.110, 0.015, 0.016, sk, HD], [0, 1.560, 0.100, 0.012, 0.012, sk, HD]], { seg: 6 });
  for (const s of [-1, 1]) { blob(s * 0.078, 1.588, -0.004, 0.009, 0.028, 0.018, sk, HD, 6); if (hi) { blob(s * 0.031, 1.601, 0.083, 0.014, 0.0075, 0.008, '#e9e4da', HD, 6); blob(s * 0.031, 1.601, 0.0895, 0.0062, 0.0062, 0.004, dark, HD, 6); blob(s * 0.032, 1.6175, 0.093, 0.019, 0.0042, 0.006, hair, HD, 6); } else blob(s * 0.031, 1.602, 0.088, 0.013, 0.007, 0.006, dark, HD, 4); }
  blob(0, 1.535, 0.090, 0.022, 0.0045, 0.008, '#7d4a3e', HD, 6);
  // what he wears on his head
  if (look.hat === 'helmet') { const h = '#4a5358', H2 = '#2b3033'; tube([[0, 1.672, 0, 0.076, 0.098, H2, HD], [0, 1.664, 0, 0.140, 0.160, H2, HD], [0, 1.660, 0, 0.144, 0.164, h, HD], [0, 1.668, 0, 0.143, 0.163, h, HD], [0, 1.682, 0, 0.114, 0.134, h, HD], [0, 1.705, -0.001, 0.105, 0.126, h, HD], [0, 1.738, -0.003, 0.092, 0.112, h, HD], [0, 1.766, -0.005, 0.064, 0.080, h, HD], [0, 1.782, -0.006, 0.030, 0.038, h, HD], [0, 1.785, -0.006, 0.004, 0.004, h, HD]], { seg: hi ? 20 : 10 }); for (const s of [-1, 1]) tube([[s * 0.083, 1.66, 0.006, 0.004, 0.010, '#3a2f22', HD], [s * 0.076, 1.57, 0.014, 0.004, 0.010, '#3a2f22', HD], [s * 0.030, 1.482, 0.05, 0.006, 0.008, '#3a2f22', HD]], { seg: 4 }); }
  else if (look.hat === 'cap') { const h = '#efeee8', H2 = '#d8d6cc'; tube([[0, 1.672, 0.004, 0.080, 0.101, h, HD], [0, 1.668, 0.006, 0.097, 0.118, h, HD], [0, 1.722, 0.004, 0.106, 0.126, h, HD], [0, 1.724, 0.004, 0.098, 0.118, H2, HD], [0, 1.690, 0, 0.083, 0.104, H2, HD], [0, 1.735, -0.004, 0.080, 0.100, h, HD], [0, 1.768, -0.006, 0.060, 0.078, h, HD], [0, 1.776, -0.006, 0.004, 0.004, h, HD]], { seg: hi ? 20 : 10 }); }
  else if (look.hat === 'chief') { tube([[0, 1.665, 0.004, 0.080, 0.101, dark, HD], [0, 1.700, 0.002, 0.082, 0.103, dark, HD], [0, 1.700, 0.002, 0.082, 0.103, '#b9a67c', HD], [0, 1.735, 0.010, 0.118, 0.132, '#b9a67c', HD], [0, 1.752, 0.006, 0.108, 0.122, '#b9a67c', HD], [0, 1.760, 0, 0.004, 0.004, '#b9a67c', HD]], { seg: hi ? 20 : 10 }); tube([[0, 1.678, 0.092, 0.066, 0.010, '#14110f', HD], [0, 1.664, 0.130, 0.052, 0.022, '#14110f', HD], [0, 1.660, 0.150, 0.018, 0.006, '#14110f', HD]], { seg: 8 }); }
  // arms and hands (0 = at -x, his own right side)
  for (const i of [0, 1]) {
    const x = i ? 0.215 : -0.215, s = i ? 1 : -1, A = [3 + i * 2], F = [4 + i * 2], sl = look.bare ? sk : top, j = k => [1, A[0], k], e = k => [A[0], F[0], k];
    tube([[x - s * 0.075, 1.385, -0.004, 0.030, 0.050, look.bare ? top : sl, j(0.2)], [x - s * 0.035, 1.408, -0.004, 0.030, 0.050, look.bare ? top : sl, j(0.5)], [x + s * 0.012, 1.400, 0, 0.040, 0.052, sl, j(0.8)], [x + s * 0.006, 1.350, 0, 0.061, 0.064, sl, A], [x, 1.26, 0, 0.056, 0.061, sl, A], [x, 1.17, 0.002, 0.054, 0.060, sl, A], [x, 1.135, 0.002, 0.057, 0.063, sl, A], [x, 1.130, 0.002, 0.044, 0.049, sl, A], [x, 1.15, 0.002, 0.044, 0.049, sk, A], [x, 1.10, 0, 0.044, 0.048, sk, e(0.08)], [x, 1.06, -0.002, 0.043, 0.046, sk, e(0.5)], [x, 1.02, 0, 0.044, 0.047, sk, e(0.92)], [x, 0.96, 0.002, 0.045, 0.048, sk, F], [x, 0.88, 0.002, 0.036, 0.038, sk, F], [x, 0.81, 0.002, 0.026, 0.031, sk, F], [x, 0.785, 0.003, 0.024, 0.034, sk, F]]);
    tube([[x, 0.80, 0.003, 0.020, 0.030, sk, F], [x, 0.765, 0.005, 0.021, 0.040, sk, F], [x, 0.725, 0.006, 0.019, 0.043, sk, F], [x, 0.700, 0.006, 0.014, 0.040, sk, F]], { seg: hi ? 10 : 6 });
    if (hi) for (let f = 0; f < 4; f++) { const z = 0.036 - f * 0.020, l = [0.066, 0.074, 0.068, 0.052][f]; tube([[x, 0.712, z, 0.0095, 0.0095, sk, F], [x - s * 0.008, 0.712 - l * 0.5, z, 0.009, 0.009, sk, F], [x - s * 0.026, 0.712 - l * 0.85, z, 0.008, 0.008, sk, F], [x - s * 0.034, 0.712 - l * 0.9, z, 0.003, 0.003, sk, F]], { seg: 6 }); } else tube([[x, 0.705, 0.006, 0.013, 0.038, sk, F], [x - s * 0.018, 0.655, 0.006, 0.010, 0.032, sk, F], [x - s * 0.026, 0.645, 0.006, 0.004, 0.02, sk, F]], { seg: 5 });
    tube([[x - s * 0.004, 0.770, 0.036, 0.012, 0.012, sk, F], [x - s * 0.014, 0.735, 0.056, 0.011, 0.011, sk, F], [x - s * 0.022, 0.708, 0.060, 0.009, 0.009, sk, F], [x - s * 0.024, 0.700, 0.060, 0.002, 0.002, sk, F]], { seg: 5 });
    blob(x, 1.06, 0, 0.033, 0.036, 0.034, sk, e(0.5)); blob(x - s * 0.012, 1.348, 0, 0.051, 0.055, 0.054, sl, j(0.5)); if (look.bare) blob(x - s * 0.045, 1.375, -0.002, 0.045, 0.040, 0.058, top, j(0.2)); // (elbow and shoulder stay round when bent)
    // legs: bell-bottomed dungarees and black shoes
    const lx = i ? 0.1 : -0.1, TH = 7 + i * 3, SH = TH + 1, FT = TH + 2, k2 = k => [TH, SH, k];
    tube([[lx * 0.85, 0.90, -0.004, 0.070, 0.092, tr, [0, TH, 0.15]], [lx * 0.95, 0.84, -0.002, 0.088, 0.101, tr, [0, TH, 0.5]], [lx, 0.76, 0, 0.089, 0.098, tr, [0, TH, 0.9]], [lx, 0.64, 0.004, 0.080, 0.089, tr, [TH]], [lx, 0.52, 0.004, 0.069, 0.076, tr, [TH]], [lx, 0.45, 0.004, 0.064, 0.069, tr, k2(0.15)], [lx, 0.40, 0.004, 0.063, 0.067, tr, k2(0.5)], [lx, 0.35, 0, 0.063, 0.068, tr, k2(0.85)], [lx, 0.24, -0.006, 0.066, 0.074, tr, [SH]], [lx, 0.12, -0.002, 0.071, 0.084, tr, [SH]], [lx, 0.03, 0.004, 0.077, 0.096, tr, [SH]], [lx, 0.03, 0.004, 0.066, 0.084, '#1d2433', [SH]], [lx, 0.06, 0, 0.03, 0.04, '#1d2433', [SH]]]);
    tube([[lx, 0.00, -0.082, 0.010, 0.012, '#171412', [FT]], [lx, -0.004, -0.074, 0.030, 0.036, '#171412', [FT]], [lx, 0.012, -0.03, 0.040, 0.060, '#171412', [FT]], [lx, 0.004, 0.03, 0.041, 0.054, '#171412', [FT]], [lx, -0.012, 0.10, 0.047, 0.038, '#171412', [FT]], [lx, -0.018, 0.16, 0.043, 0.032, '#171412', [FT]], [lx, -0.024, 0.195, 0.026, 0.022, '#171412', [FT]], [lx, -0.028, 0.205, 0.004, 0.004, '#171412', [FT]]], { along: 'z', seg: hi ? 10 : 6 });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setIndex(I); g.computeVertexNormals();
  { const N = g.attributes.normal, m = new Map(); for (let i = 0; i < N.count; i++) { const k = P.slice(i * 3, i * 3 + 3).map(v => Math.round(v * 5000)).join(), a = m.get(k); if (a) { a.n[0] += N.getX(i); a.n[1] += N.getY(i); a.n[2] += N.getZ(i); a.i.push(i); } else m.set(k, { n: [N.getX(i), N.getY(i), N.getZ(i)], i: [i] }); } for (const { n, i } of m.values()) if (i.length > 1) { const l = Math.hypot(...n) || 1; for (const j of i) N.setXYZ(j, n[0] / l, n[1] / l, n[2] / l); } } // (no seams where colours meet)
  g.boundingSphere = new THREE.Sphere(V(0, 0.9, 0), 1.7); return swBodies[key] = g;
}

const cwHook = function (sh) { // cloth and skin: soft creases and dirt. metal: a real shine, and a red glow when the barrels are hot
  if (PL.on) plPatch(sh, false); Object.assign(sh.uniforms, psU, this.userData.u); const M = this.userData.metal;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCw = position;');
  sh.fragmentShader = sh.fragmentShader.replace('.035 * pow(max(dot(n, h), 0.), 22.)', M ? '.42 * pow(max(dot(n, h), 0.), 34.)' : '.010 * pow(max(dot(n, h), 0.), 12.)')
    .replace('#include <common>', '#include <common>\nvarying vec3 vCw; uniform sampler2D psGrain; uniform float cwHot;')
    .replace('#include <color_fragment>', `#include <color_fragment>
    ${PL.on ? 'if (plMode > 1.5) { gl_FragColor = plPack(clamp(gl_FragCoord.z, 0., .9999)); return; }' : ''}
    ${M ? 'float cg = texture2D(psGrain, vCw.xz * 1.7 + vCw.y).r, cs = texture2D(psGrain, vec2(vCw.x * 9. + vCw.y * 7., vCw.z * .6)).r; diffuseColor.rgb *= .78 + .36 * cg; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .43, .44), .55 * smoothstep(.70, .92, cs)); // worn, scratched steel'
        : 'float cg = texture2D(psGrain, vec2(vCw.x + vCw.z, vCw.y) * vec2(2.6, 1.1)).r, cf = texture2D(psGrain, vec2(vCw.x * 1.3 + vCw.z, vCw.y * 3.1) * 1.6).r; float skin = step(vColor.b * 1.25, vColor.r); diffuseColor.rgb *= mix(.86 + .16 * cg + .12 * smoothstep(.3, .7, cf), .97 + .06 * cg, skin); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .13, .10), mix(.22, .10, skin) * smoothstep(.60, .85, texture2D(psGrain, vec2(vCw.x - vCw.z, vCw.y) * .9 + .4).r));'}`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${M ? 'totalEmissiveRadiance += vec3(1., .20, .03) * cwHot * smoothstep(1.25, 1.75, vCw.z) * .8;' : ''}`);
};
function cwMat(o = {}, metal = false) { const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o }); m.userData.metal = metal; m.userData.u = { cwHot: { value: 0 } }; m.onBeforeCompile = cwHook; m.customProgramCacheKey = () => 'cw' + metal; return m; }

/* ---------- Placing every part for this moment ---------- */
const swv = Array.from({ length: 10 }, () => V()), swq = new THREE.Quaternion(), swq2 = new THREE.Quaternion(), swm = new THREE.Matrix4(), SW_ONE = V(1, 1, 1), SW_DOWN = V(0, -1, 0), SW_X = V(1, 0, 0), SW_Y = V(0, 1, 0);
const swMen = [];
function swMake(look, hi, parent, x, y, z, yaw) {
  if (!swMake.mat) swMake.mat = cwMat({ skinning: true });
  const g = new THREE.Group(), m = new THREE.SkinnedMesh(swBody(look, hi), swMake.mat), bones = SW_PIV.map(() => new THREE.Bone()), sk = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())); sk.update = () => { if (sk.boneTexture) sk.boneTexture.needsUpdate = true; };
  m.bind(sk, new THREE.Matrix4()); m.bindMode = 'detached'; m.bindMatrixInverse.identity(); g.add(m); g.position.set(x, y, z); g.rotation.y = yaw; parent.add(g);
  const S = { g, m, sk, Q: SW_PIV.map(() => new THREE.Quaternion()), J: SW_PIV.map(() => V()), hand: [{ p: V(), w: 0, want: 0 }, { p: V(), w: 0, want: 0 }], now: new Float32Array(60), from: new Float32Array(60), k: 1, key: '', t: rand(0, 1), up: null, ut: 0, lean: 0, look: null, lw: 0, lq: new THREE.Quaternion(), duck: 0, yaw, x, z, y, hi, ph: rand(0, 6) };
  swMen.push(S); return S;
}
function swTip(o, a, list, axis = SW_X) { swq.setFromAxisAngle(axis, a); for (const i of list) { swq2.set(o[i], o[i + 1], o[i + 2], o[i + 3]).premultiply(swq); o[i] = swq2.x; o[i + 1] = swq2.y; o[i + 2] = swq2.z; o[i + 3] = swq2.w; } }
const SW_CHEST = [SWQ.chest, SWQ.head, SWQ.arm0, SWQ.fore0, SWQ.arm1, SWQ.fore1, SWQ.rifle], swA = new Float32Array(60), swB = new Float32Array(60);
function swPose(S, k, loop, rate, dt, up = null, upLoop = true) { // choose the move; a change always flows over from the old pose
  const key = k + '|' + (up || ''); if (key !== S.key) { if (S.key) { S.from.set(S.now); S.k = 0; } if (S.key.split('|')[0] !== k) S.t = loop ? S.t % 1 : 0; if (S.up !== up) S.ut = 0; S.key = key; S.up = up; }
  S.t += dt * rate / swClip(k).d; swAt(k, S.t, loop, swA); if (up) { S.ut += dt / swClip(up).d; swAt(up, S.ut, upLoop, swB); for (const i of SW_UP) swA[i] = swB[i]; }
  if (S.k < 1) { S.k = Math.min(1, S.k + dt / 0.28); const e = S.k * S.k * (3 - 2 * S.k); swMix(S.from, 0, swA, 0, e, S.now); } else S.now.set(swA);
}
function swReach(S, i, x, y, z, dt, speed = 7) { const h = S.hand[i]; h.want = 1; swv[0].set(x, y, z); if (h.w < 0.02) h.p.copy(swv[0]); else h.p.lerp(swv[0], 1 - Math.exp(-dt * speed * 2)); } // a hand goes to a place (in his own space)
const swToMe = (S, v) => v.sub(S.g.position).applyAxisAngle(SW_Y, -S.g.rotation.y); // from the ship (or tub) to his own space
function swSolve(S, dt) {
  const o = swB; o.set(S.now); const { Q, J } = S, off = (v, x, y, z, q) => v.set(x, y, z).applyQuaternion(q);
  if (S.lean) swTip(o, S.lean, SW_CHEST);
  if (S.duck > 0) { S.duck -= dt; const w = Math.min(1, S.duck / 0.35, (S.duckFor - S.duck) / 0.12); swTip(o, 0.75 * w, SW_CHEST); swTip(o, 0.35 * w, [SWQ.head]); swTip(o, -0.95 * w, [SWQ.thigh0, SWQ.thigh1]); swTip(o, 0.5 * w, [SWQ.shin0, SWQ.shin1]); }
  if (S.pitch) swTip(o, S.pitch, [SWQ.head, SWQ.arm0, SWQ.fore0, SWQ.arm1, SWQ.fore1, SWQ.rifle]);
  for (let i = 0; i < 13; i++) Q[i].set(o[4 + i * 4], o[5 + i * 4], o[6 + i * 4], o[7 + i * 4]);
  S.lw += ((S.look && !(S.duck > 0) ? 1 : 0) - S.lw) * (1 - Math.exp(-dt * 5)); if (S.look) { const d = S.look, a = clamp(Math.atan2(d.x, d.z), -1.25, 1.25), e = clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.6, 0.9); swq.setFromAxisAngle(SW_Y, a).multiply(swq2.setFromAxisAngle(SW_X, -e)); S.lq.slerp(swq, 1 - Math.exp(-dt * 6)); } if (S.lw > 0.01) Q[2].slerp(S.lq, S.lw);
  J[0].set(o[0], o[1], o[2]); J[1].copy(J[0]); J[2].copy(J[0]).add(off(swv[1], 0, 0.62, 0, Q[1])); let low = 9; const touch = y => { if (y < low) low = y; };
  for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, t = 7 + i * 3; J[3 + i * 2].copy(J[0]).add(off(swv[1], s * 0.215, 0.52, 0, Q[1])); J[t].copy(J[0]).add(off(swv[1], s * 0.1, 0, 0, Q[0])); J[t + 1].copy(J[t]).add(off(swv[1], 0, -0.44, 0, Q[t])); J[t + 2].copy(J[t + 1]).add(off(swv[1], 0, -0.38, 0, Q[t + 1]));
    touch(J[t + 2].y + off(swv[1], 0, -0.055, -0.07, Q[t + 2]).y); touch(J[t + 2].y + off(swv[1], 0, -0.055, 0.17, Q[t + 2]).y); touch(J[t + 1].y - 0.07); }
  touch(J[0].y - 0.12); if (S.flat) { touch(J[2].y - 0.1); touch(J[0].y + off(swv[1], 0, 0.4, 0, Q[1]).y - 0.13); }
  const up = (S.flat ? 0 : o[3]) - low; for (const j of J) j.y += up;
  for (let i = 0; i < 2; i++) { // arms: from the move, or reaching for something (shoulder, elbow and hand make a triangle)
    const a = 3 + i * 2, f = a + 1, h = S.hand[i], A = 0.3, B = 0.31; h.w += (h.want - h.w) * (1 - Math.exp(-dt * 8)); h.want = 0; J[f].copy(J[a]).add(off(swv[1], 0, -A, 0, Q[a]));
    if (h.w > 0.01) { const d = swv[2].copy(h.p).sub(J[a]), D = clamp(d.length(), 0.08, A + B - 0.004); d.normalize(); const e = swv[3].copy(J[f]).sub(J[a]).normalize().add(swv[4].set(i ? 0.5 : -0.5, -0.9, -0.35)); e.addScaledVector(d, -e.dot(d)).normalize();
      const ca = clamp((A * A + D * D - B * B) / (2 * A * D), -1, 1), el = swv[5].copy(d).multiplyScalar(A * ca).addScaledVector(e, A * Math.sqrt(1 - ca * ca)); swq.setFromUnitVectors(SW_DOWN, swv[6].copy(el).normalize()); Q[a].slerp(swq, h.w); swq.setFromUnitVectors(SW_DOWN, swv[6].copy(d).multiplyScalar(D).sub(el).normalize()); Q[f].slerp(swq, h.w); J[f].copy(J[a]).add(off(swv[1], 0, -A, 0, Q[a])); }
  }
  const E = S.sk.boneMatrices; for (let i = 0; i < 13; i++) { const p = SW_PIV[i]; swm.compose(swv[7].copy(J[i]).sub(off(swv[8], p.x, p.y, p.z, Q[i])), Q[i], SW_ONE); swm.toArray(E, i * 16); }
  if (S.rifle) { swq.set(o[56], o[57], o[58], o[59]); S.rifle.quaternion.copy(swq); S.rifle.position.copy(J[4]).add(off(swv[1], 0, -0.31, 0.01, Q[4])).add(off(swv[1], 0, 0.03, -0.02 - 0.04 * (S.kick || 0), swq)); }
}
const swHandAt = (S, i, out) => out.set(0, -0.36, 0.01).applyQuaternion(S.Q[4 + i * 2]).add(S.J[4 + i * 2]); // where his palm is

/* ---------- The tub, the gun and the brass ---------- */
let cwReady = false, cwGun = null, cwBrass = null, cwCan = null, cwSteam = 0, cwShots = 0, cwKills = 0, cwShake = 0, cwBelt = 0; const cwCases = [], cwBelts = [], cwTubes = [], cwm = new THREE.Matrix4(), cwe = new THREE.Euler(), cwS = V(1, 1, 1);
const CW_SHELF = { r0: 1.70, r1: 2.02, y: 0.66 };
function cwTub() {
  const B = psStart(true), H = '#5b666d', D = '#454f56', n = 32, ring = r => B.ring(0, 0, r, n);
  B.prism(ring(2.1), -0.12, 0.12, H, PS_STEEL, '#7a6a52', PS_WOOD); B.loft(ring(2.12), 0, ring(2.12), 1.05, H, PS_STEEL, null); for (let i = 0; i < n; i++) { const p = (j, y) => { const w = (j + 0.5) / n * 6.2832; return [Math.cos(w) * 2.06, y, Math.sin(w) * 2.06]; }; B.quad(p(i, 0), p(i + 1, 0), p(i + 1, 1.05), p(i, 1.05), H, PS_STEEL, 0.74, 1); } // (the inner side of the wall)
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = (w, r, y) => [Math.cos(w) * r, y, Math.sin(w) * r]; B.bar(p(a, 2.09, 1.06), p(b, 2.09, 1.06), 0.045, 0.045, 7, D); }
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * 6.2832, c = Math.cos(a), s = Math.sin(a); B.box(c * 2.14, 0, s * 2.14, 0.05, 1.0, 0.07, D, PS_STEEL, -a); } // ribs outside
  for (let i = 0; i < 6; i++) { // ready-ammunition lockers round the inside; the brass gathers on their lids
    const a0 = (i + 0.07) / 6 * 6.2832, a1 = (i + 0.93) / 6 * 6.2832, m = 6, R = CW_SHELF, arc = (r, rev) => { const o = []; for (let j = 0; j <= m; j++) { const w = a0 + (a1 - a0) * (rev ? m - j : j) / m; o.push([Math.cos(w) * r, Math.sin(w) * r]); } return o; };
    for (let j = 0; j < m; j++) { const w0 = a0 + (a1 - a0) * j / m, w1 = a0 + (a1 - a0) * (j + 1) / m, q = (w, r) => [Math.cos(w) * r, Math.sin(w) * r], o = [q(w0, R.r0), q(w1, R.r0), q(w1, R.r1 + 0.03), q(w0, R.r1 + 0.03)]; B.prism(o, 0, R.y - 0.03, D); const l = [q(w0, R.r0 - 0.025), q(w1, R.r0 - 0.025), q(w1, R.r1 + 0.03), q(w0, R.r1 + 0.03)]; B.prism(l, R.y - 0.03, 0.03, H); }
    for (const k of [0.3, 0.7]) { const w = a0 + (a1 - a0) * k, c = Math.cos(w), s = Math.sin(w); B.box(c * (R.r0 - 0.035), R.y - 0.14, s * (R.r0 - 0.035), 0.03, 0.12, 0.05, '#8c9499', PS_STEEL, -w); }
  }
  for (const a of [0.4, 1.7, 2.7, 3.9, 5.2]) { const c = Math.cos(a), s = Math.sin(a), y = CW_SHELF.y; B.box(c * 1.87, y, s * 1.87, 0.16, 0.19, 0.30, '#4c563a', PS_PLAIN, -a + 0.15); B.box(c * 1.87, y + 0.19, s * 1.87, 0.17, 0.02, 0.31, '#3d462f', PS_PLAIN, -a + 0.15); B.box(c * 1.785, y + 0.07, s * 1.785, 0.012, 0.05, 0.2, '#c2a233', PS_PLAIN, -a + 0.15); } // ammunition cans
  B.drum(Math.cos(3.35) * 1.86, 0.66, Math.sin(3.35) * 1.86, 0.045, 0.1, '#d9d6cc', PS_PLAIN, 0.045, 10); // somebody's coffee
  { const c = Math.cos(2.25), s = Math.sin(2.25); B.box(c * 2.0, 0.72, s * 2.0, 0.1, 0.24, 0.2, '#23282c', PS_PLAIN, -2.25); B.bar([c * 1.93, 0.92, s * 1.93 - 0.1], [c * 1.93, 0.92, s * 1.93 + 0.1], 0.025, 0.025, 6, '#101214', PS_PLAIN, 1); } // battle telephone
  for (const a of [0, 1, 2, 3, 4, 5, 6, 7]) { const w = a / 8 * 6.2832 + 0.2, c = Math.cos(w), s = Math.sin(w); B.bar([c * 2.1, 1.05, s * 2.1], [c * 2.1, 1.36, s * 2.1], 0.02, 0.02, 6, D); }
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; B.bar([Math.cos(a) * 2.1, 1.36, Math.sin(a) * 2.1], [Math.cos(b) * 2.1, 1.36, Math.sin(b) * 2.1], 0.02, 0.02, 6, D); } // the thin rail on top
  for (const [x, z] of [[1.2, 1.2], [1.2, -1.2], [-1.2, 1.2], [-1.2, -1.2]]) B.bar([x, -5.4, z], [x, -0.1, z], 0.16, 0.13, 8, H); for (const s of [-1, 1]) { B.bar([1.2, -4.6, s * 1.2], [-1.2, -1.2, s * 1.2], 0.05, 0.05, 5, H); }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); mat.userData.u = { psBrk: { value: 0 }, psFire: { value: 0 }, psWear: { value: CONFIG.ships.wear }, psS: { value: V(1, 1, 1) }, psH: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4(0, 0, 0, 0)) } }; mat.extensions = { derivatives: true }; mat.onBeforeCompile = psHook;
  for (const c of tub.children) c.visible = false; tub.add(new THREE.Mesh(B.done(), mat));
}
function cwBuildGun() { // everything points along +z, as the old gun did
  const steel = '#33383b', dark = '#1d2022', olive = '#454c36'; cwGun = new THREE.Group(); const mat = cwMat({}, true), fine = cwMat();
  const keep = new Set([flash, ...muzzles, cwGun]); for (const c of gun.children) if (!keep.has(c)) c.visible = false; gun.add(cwGun);
  const add = (B, m, to = cwGun) => { const q = new THREE.Mesh(B.done(), m); q.frustumCulled = false; to.add(q); return q; };
  { const B = psStart(true); for (const x of [-0.14, 0.14]) {
      B.bar([x, 0.05, 0.42], [x, 0.05, 1.56], 0.060, 0.060, 18, steel); B.bar([x, 0.05, 1.56], [x, 0.05, 1.60], 0.060, 0.042, 18, steel); for (const z of [0.44, 0.80, 1.18, 1.53]) B.bar([x, 0.05, z - 0.014], [x, 0.05, z + 0.014], 0.067, 0.067, 18, dark, 0, 0.8); // water jacket and its bands
      B.bar([x, 0.05, 1.60], [x, 0.05, 1.66], 0.030, 0.030, 12, dark); B.bar([x, 0.11, 1.44], [x, 0.15, 1.44], 0.018, 0.018, 8, '#7b6a3c', 0, 1); B.bar([x, -0.01, 0.50], [x, -0.07, 0.50], 0.018, 0.018, 8, '#7b6a3c');
      B.box(x, -0.06, 0.06, 0.105, 0.17, 0.72, steel); B.box(x, 0.11, 0.05, 0.088, 0.026, 0.60, dark); B.box(x, 0.136, 0.02, 0.05, 0.012, 0.42, steel); B.box(x, -0.075, -0.32, 0.12, 0.20, 0.03, dark); // receiver and cover
      for (const z of [-0.2, -0.05, 0.1, 0.25, 0.36]) for (const s of [-1, 1]) B.bar([x + s * 0.052, 0.07, z], [x + s * 0.060, 0.07, z], 0.010, 0.008, 6, '#5a6064', 0, 1.1);
      for (const s of [-1, 1]) { B.bar([x + s * 0.045, -0.06, -0.37], [x + s * 0.05, 0.09, -0.40], 0.017, 0.017, 8, '#3b2a1c', PS_PLAIN); } B.box(x, 0.02, -0.36, 0.03, 0.02, 0.06, dark); const o = Math.sign(x); B.bar([x + o * 0.055, 0.01, 0.1], [x + o * 0.13, 0.01, 0.1], 0.012, 0.012, 8, steel, 0, 1); // grips and charging handle
      B.bar([x, 0.112, 0.40], [x, 0.17, 0.40], 0.008, 0.008, 5, dark); }
    B.box(0, -0.14, 0.05, 0.42, 0.06, 0.62, dark); B.box(0, -0.10, 0.30, 0.16, 0.10, 0.10, steel); for (const s of [-1, 1]) { B.box(s * 0.225, -0.20, 0.12, 0.035, 0.22, 0.22, steel); B.bar([s * 0.21, -0.05, 0.12], [s * 0.27, -0.05, 0.12], 0.055, 0.055, 14, dark, 0, 1.3); B.bar([s * 0.225, -0.18, 0.12], [0, -0.42, 0.12], 0.04, 0.05, 8, steel); } // cradle
    B.bar([0, -0.02, 0.98], [0, 0.10, 0.98], 0.014, 0.012, 8, dark); B.bar([-0.14, 0.0, 0.98], [0.14, 0.0, 0.98], 0.016, 0.016, 8, dark); // post for the ring sight
    for (const s of [-1, 1]) B.bar([s * 0.14, -0.07, 0.50], [s * 0.30, -0.20, 0.30], 0.018, 0.018, 8, '#17191a', PS_PLAIN); add(B, mat); }
  for (const x of [-0.14, 0.14]) { const B = psStart(true); B.bar([x, 0.05, 1.62], [x, 0.05, 1.74], 0.021, 0.021, 12, '#2a2c2e'); B.bar([x, 0.05, 1.72], [x, 0.05, 1.80], 0.028, 0.036, 12, dark, 0, 0.15); cwTubes.push(add(B, mat)); }
  { const B = psStart(true); for (const s of [-1, 1]) { const x = s * 0.40; B.box(x, -0.16, 0.14, 0.15, 0.24, 0.34, olive, PS_PLAIN); for (const z of [-0.03, 0.31]) B.box(x, -0.16, z, 0.156, 0.245, 0.02, '#363d2a', PS_PLAIN); B.box(x + s * 0.077, -0.09, 0.14, 0.004, 0.035, 0.22, '#c2a233', PS_PLAIN); B.box(x + s * 0.077, -0.02, 0.14, 0.004, 0.02, 0.14, '#c2a233', PS_PLAIN); B.box(s * 0.32, -0.20, 0.14, 0.24, 0.03, 0.24, dark); } add(B, fine); }
  // the ring sight stays exactly where it was
  sight.visible = true; 
  // belts: rounds run from each box, over a hump, into the gun
  const L = psStart(true); L.bar([0, 0, -0.055], [0, 0, 0.02], 0.0105, 0.0105, 8, '#a67c33', PS_PLAIN, 0.6); L.bar([0, 0, 0.02], [0, 0, 0.034], 0.0105, 0.0070, 8, '#a67c33', PS_PLAIN); L.bar([0, 0, 0.034], [0, 0, 0.068], 0.0066, 0.0014, 8, '#8f4f2c', PS_PLAIN); L.bar([-0.013, 0, -0.03], [0.013, 0, -0.03], 0.0125, 0.0125, 6, '#26282a', PS_PLAIN, 1); const lg = L.done();
  for (const s of [-1, 1]) { const m = new THREE.InstancedMesh(lg, mat, 13); m.frustumCulled = false; m.userData.s = s; cwGun.add(m); cwBelts.push(m); } cwBeltMove(0);
  cwGun.userData.mat = mat;
  // the post under the gun turns with you
  const P = psStart(true); P.bar([0, 0, 0], [0, 0.72, 0], 0.13, 0.09, 14, '#4a545a'); P.bar([0, 0.72, 0], [0, 0.80, 0], 0.15, 0.13, 14, dark, 0, 1); P.drum(0, 0, 0, 0.30, 0.05, '#4a545a', PS_STEEL, 0.26, 16); cwGun.userData.post = new THREE.Mesh(P.done(), mat); tub.add(cwGun.userData.post);
  // spent cases: a pool that lands on the lockers and the floor and stays there
  const S = psStart(true); S.bar([0, -0.05, 0], [0, 0.03, 0], 0.0115, 0.0110, 7, '#b98a35', PS_PLAIN); S.bar([0, 0.03, 0], [0, 0.05, 0], 0.0110, 0.0072, 7, '#b98a35', PS_PLAIN, 0.15); S.bar([0, -0.049, 0], [0, -0.051, 0], 0.0125, 0.0125, 7, '#8d6420', PS_PLAIN, 0.8);
  cwBrass = new THREE.InstancedMesh(S.done(), cwMat({}, true), CW.brass); cwBrass.count = 0; cwBrass.frustumCulled = false; tub.add(cwBrass);
  // the can the loader carries
  const K = psStart(true); K.box(0, -0.1, 0, 0.30, 0.19, 0.15, '#4c563a', PS_PLAIN); K.box(0, 0.09, 0, 0.31, 0.02, 0.16, '#3d462f', PS_PLAIN); K.box(0, -0.03, 0.078, 0.2, 0.05, 0.004, '#c2a233', PS_PLAIN); K.bar([-0.05, 0.13, 0], [0.05, 0.13, 0], 0.01, 0.01, 6, dark); cwCan = new THREE.Mesh(K.done(), fine); cwCan.visible = false; tub.add(cwCan);
}
function cwBeltMove(ph) { // where each round of the belts is
  for (const m of cwBelts) { const s = m.userData.s; for (let i = 0; i < 13; i++) { const t = clamp((i + ph) / 12, 0, 1), x = s * (0.40 - 0.215 * t), y = 0.06 + 0.075 * Math.sin(t * Math.PI * 0.92) - 0.02 * t, sl = Math.atan2(0.075 * Math.cos(t * Math.PI * 0.92) * 2.9 - 0.02, -0.215 * s); cwe.set(0, 0, sl); cwm.compose(swv[0].set(x, y, 0.15), swq.setFromEuler(cwe), cwS); m.setMatrixAt(i, cwm); } m.instanceMatrix.needsUpdate = true; }
}
let cwNext = 0, cwTink = 0;
function cwEject(bx) { // one empty case out of the gun, in the tub's own space
  if (!cwReady || !cwBrass) return; const c = cwCases[cwNext] || (cwCases[cwNext] = { p: V(), v: V(), e: V(), w: V(), live: false }); c.i = cwNext; cwNext = (cwNext + 1) % CW.brass; const s = Math.sign(bx);
  c.p.set(bx + s * 0.07, 0.06, 0.12); gun.localToWorld(c.p); tub.worldToLocal(c.p); c.v.set(s * rand(0.7, 1.5), rand(0.9, 1.9), rand(0.2, 1.9)).applyQuaternion(gun.quaternion).applyQuaternion(camera.quaternion); c.e.set(rand(0, 6), rand(0, 6), rand(0, 6)); c.w.set(rand(-16, 16), rand(-9, 9), rand(-16, 16)); c.live = true; c.n = 0; cwBrass.count = Math.max(cwBrass.count, c.i + 1);
}
function cwFall(dt) {
  if (!cwBrass) return; let any = false; cwTink -= dt; const R = CW_SHELF;
  for (const c of cwCases) { if (!c.live) continue; any = true; const steps = dt > 0.03 ? 2 : 1, h = dt / steps;
    for (let k = 0; k < steps && c.live; k++) {
      c.v.y -= 9.8 * h; c.p.addScaledVector(c.v, h); c.e.addScaledVector(c.w, h); const r = Math.hypot(c.p.x, c.p.z);
      if (r > 2.02 && c.p.y < 1.05 && r < 2.3) { const nx = c.p.x / r, nz = c.p.z / r, d = c.v.x * nx + c.v.z * nz; c.p.x = nx * 2.015; c.p.z = nz * 2.015; if (d > 0) { c.v.x -= 1.4 * d * nx; c.v.z -= 1.4 * d * nz; } } // off the wall
      const a = Math.atan2(c.p.z, c.p.x) / 6.2832 * 6, f = a - Math.floor(a), shelf = r > R.r0 && r < 2.1 && f > 0.07 && f < 0.93, floor = r > 2.1 ? -9 : (shelf && c.p.y > R.y - 0.12 ? R.y : 0) + 0.012; if (shelf && floor < 0.1) { c.p.x *= (R.r0 - 0.02) / r; c.p.z *= (R.r0 - 0.02) / r; }
      if (c.p.y < floor) { if (floor < 0) { c.live = false; c.p.y = -50; break; } c.p.y = floor; if (cwTink <= 0 && c.n < 2) { cwTink = 0.05; noise(0.05, 'highpass', 5200, 0.035); }
        if (++c.n > 3 || Math.abs(c.v.y) < 0.5) { c.live = false; c.e.set(Math.PI / 2, rand(0, 6), 0); c.p.y = floor + rand(0, 0.02) * Math.min(1, cwBrass.count / 150); } else { c.v.y *= -0.38; c.v.x *= 0.6; c.v.z *= 0.6; c.w.multiplyScalar(0.6); } }
    }
    cwe.set(c.e.x, c.e.y, c.e.z, 'YXZ'); cwm.compose(c.p, swq.setFromEuler(cwe), cwS); cwBrass.setMatrixAt(c.i, cwm); }
  if (any) cwBrass.instanceMatrix.needsUpdate = true;
}

/* ---------- Who does what ---------- */
const cwL = {}, CW_SKIN = ['#b98a69', '#8d6248', '#6e4a35', '#c99c7c', '#5d3d2c'], CW_HAIR = ['#2a1d14', '#4a3320', '#15110e', '#6b4c2c', '#15110e'];
const cwLook = (i, o = {}) => ({ skin: CW_SKIN[i % 5], hair: CW_HAIR[i % 5], top: ['#6f8cab', '#d9d6cb', '#647f9e', '#7e99b5'][i % 4], bare: i % 4 === 1, trousers: ['#26324a', '#2c3850', '#222c42'][i % 3], hat: ['cap', 'helmet', 'cap', 'helmet', 'cap'][i % 5], vest: i % 3 === 2, ...o });
function cwPlaneNear(from, maxD = 900) { let b = null, bd = maxD; for (const p of planes) { if (p.state !== 'fly') continue; const d = p.pos.distanceTo(from) * (p.dropped ? 1.5 : 1); if (d < bd) { bd = d; b = p; } } return b; }
function cwCrew() {
  const N = nevada.group, D = 8.02; for (const s of sailors) s.g.visible = false; sailors.length = 0;
  cwL.loader = swMake(cwLook(1, { hat: 'helmet', skin: CW_SKIN[0], hair: CW_HAIR[1] }), true, tub, 0.7, 0, -0.7, 0); cwL.spot = swMake(cwLook(2, { hat: 'cap', skin: CW_SKIN[2], hair: CW_HAIR[2], vest: true, top: '#6f8cab' }), true, tub, 0.8, 0, 0.8, 0);
  { const B = psStart(true); for (const s of [-1, 1]) { B.bar([s * 0.034, 0, -0.02], [s * 0.034, 0, 0.10], 0.020, 0.030, 10, '#17191a', PS_PLAIN, 0.5); B.bar([s * 0.032, 0, -0.05], [s * 0.032, 0, -0.02], 0.015, 0.017, 8, '#17191a', PS_PLAIN); } B.bar([-0.034, 0, 0.02], [0.034, 0, 0.02], 0.010, 0.010, 6, '#17191a', PS_PLAIN); cwL.glass = new THREE.Mesh(B.done(), cwMat()); tub.add(cwL.glass); }
  if (CW.deck <= 0) return;
  const lane = (S, a, b, z, k, v) => { S.lane = { a, b, z }; S.move = k; S.v = v; S.g.position.set(a + (b - a) * rand(0.1, 0.9), D, z); return S; };
  cwL.run = [lane(swMake(cwLook(3), false, N, 0, D, 0, 0), -71, -26, 8.4, 'sprint', 4.6), lane(swMake(cwLook(4), false, N, 0, D, 0, 0), -26, -70, 7.3, 'jog', 3.0), lane(swMake(cwLook(6), false, N, 0, D, 0, 0), -68, -27, 7.9, 'sprint', 4.2)]; cwL.run[1].carry = true; { const c = new THREE.Mesh(cwCan.geometry, cwCan.material); cwL.run[1].g.add(c); cwL.run[1].can = c; }
  // the hose team
  cwL.hose = [[-71.0, 5.9], [-70.25, 4.7], [-69.4, 3.6]].map(([x, z], i) => { const S = swMake(cwLook([8, 5, 9][i]), false, N, x, D, z, -0.62); S.lean = 0.12; return S; });
  { const pts = [V(-71.55, D + 1.04, 6.10), V(-71.05, D + 1.0, 5.35), V(-70.35, D + 0.97, 4.35), V(-69.6, D + 0.86, 3.3), V(-68.9, D + 0.25, 2.6), V(-67.6, D + 0.06, 3.2), V(-65, D + 0.06, 5.4), V(-60, D + 0.06, 5.6), V(-46, D + 0.06, 6.0)]; const h = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.045, 7), new THREE.MeshLambertMaterial({ color: '#8b7f66' })); N.add(h); const B = psStart(true); B.bar([-71.52, D + 1.04, 6.06], [-71.98, D + 1.14, 6.72], 0.05, 0.022, 9, '#b08a3a', PS_PLAIN, 0.3); N.add(new THREE.Mesh(B.done(), cwMat({}, true))); }
  // two men with a stretcher
  { const G = new THREE.Group(); G.position.set(-30, D, -7.5); N.add(G); const B = psStart(true); for (const s of [-1, 1]) B.bar([s * 0.27, 0.74, -1.25], [s * 0.27, 0.74, 1.25], 0.02, 0.02, 6, '#7a5f3d', PS_PLAIN); B.box(0, 0.70, 0, 0.52, 0.02, 1.9, '#a79f82', PS_PLAIN); G.add(new THREE.Mesh(B.done(), cwMat())); const f = swMake(cwLook(5), false, G, 0, 0, 1.12, 0), b = swMake(cwLook(7), false, G, 0, 0, -1.3, 0), w = swMake(cwLook(10, { hat: '', bare: true, top: '#d9d6cb' }), false, G, 0, 0.72, -0.45, 0); w.flat = true; cwL.str = { G, f, b, w, a: -29, e: -70, dir: -1 }; }
  // a medic with a wounded man, by the rail
  { const w = swMake(cwLook(11, { hat: '', bare: true, top: '#d9d6cb' }), false, N, -31.6, D, -9.7, 1.2), m = swMake(cwLook(12, { hat: 'helmet', bare: false, top: '#d9d6cb', vest: false }), false, N, -31.75, D, -8.55, 2.75); cwL.med = { w, m }; }
  // two of the big anti-aircraft guns by the funnel
  cwL.aa = [-1, 1].map(s => { const x = -18, y = 11.49, z = s * 7.1, o = s > 0 ? 0 : Math.PI, P = (a, b) => [x + a, z + s * b], A = P(0.75, -0.55), L2 = P(-0.75, -1.05), C = P(1.25, 0.7); return { s, x, y, z, t: rand(0, 3), a: swMake(cwLook(13, { hat: 'helmet' }), false, N, A[0], y, A[1], s > 0 ? -1.2 : -1.9), b: swMake(cwLook(14, { hat: 'helmet' }), false, N, L2[0], y, L2[1], s > 0 ? 0.8 : 2.3), c: swMake(cwLook(15), false, N, C[0], y, C[1], o) }; });
  // two sailors with rifles on the roof of the turret behind you
  { const B = psStart(true); B.bar([0, 0, -0.30], [0, 0.03, 0.02], 0.035, 0.022, 7, '#5a3b22', PS_PLAIN, 0.7); B.bar([0, 0.03, 0.02], [0, 0.035, 0.55], 0.024, 0.018, 7, '#5a3b22', PS_PLAIN, 0.7); B.bar([0, 0.055, 0.0], [0, 0.055, 0.76], 0.012, 0.009, 7, '#1d2022', PS_PLAIN, 0.4); const g = B.done(); cwL.rif = [[-34.4, 2.2], [-37.2, -2.4]].map(([x, z], i) => { const S = swMake(cwLook(16 + i, { hat: 'helmet' }), false, N, x, 15.12, z, 0); S.rifle = new THREE.Mesh(g, cwMat()); S.g.add(S.rifle); S.shotT = rand(1, 3); return S; }); }
}
const cwTurn = (S, want, dt, speed = 6) => { let d = want - S.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); S.g.rotation.y += d * (1 - Math.exp(-dt * speed)); return d; };
const cwP = V(), cwP2 = V(), cwP3 = V();
function cwAround(S, off, r, dt) { // he keeps beside you as you turn, stepping round the gun, so he is never in your line of fire
  const want = yaw + off; if (S.a === undefined) S.a = want; let d = want - S.a; d = Math.atan2(Math.sin(d), Math.cos(d)); const go = Math.abs(d) > (S.go ? 0.03 : 0.16); S.go = go; let v = 0; if (go) { v = clamp(d * 5, -3.4, 3.4); if (Math.abs(d) > 1.6) v = Math.sign(d) * 5; S.a += v * dt; } S.av = (S.av || 0) + (v - (S.av || 0)) * (1 - Math.exp(-dt * 10)); S.g.position.set(-Math.sin(S.a) * r, 0, -Math.cos(S.a) * r); return S.av;
}
function cwYou(dt, fire) { // the loader and the spotter in your own tub
  const L = cwL.loader, P = cwL.spot, wide = clamp(Math.atan(Math.tan(camera.fov * 0.00873) * camera.aspect) + 0.27, 0.78, 1.10), step = (S, v) => { if (Math.abs(v) > 0.35) { swPose(S, v > 0 ? 'stepL' : 'stepR', true, clamp(Math.abs(v) * 1.1, 0.7, 2.2), dt, 'idle'); return true; } return false; };
  // loader: feeds the belts, and every so often fetches a fresh can
  { const v = cwAround(L, wide, 1.12, dt); L.job = (L.job || 0) + (fire ? dt : dt * 0.15); if (!L.fetch && L.job > CW.freshCan) { L.fetch = 0.001; L.job = 0; }
    gun.localToWorld(cwP.set(0.40, 0.10, 0.14)); tub.worldToLocal(cwP); cwP2.copy(cwP); const face = Math.atan2(cwP.x - L.g.position.x, cwP.z - L.g.position.z); let moving = false; L.look = null; L.lean = 0.10; cwCan.visible = false;
    if (L.fetch) { L.fetch += dt; const T = swClip('pickup').d, bend = L.fetch < T; cwTurn(L, bend ? face + 1.9 : face, dt, 5); if (bend) { L.lean = 0; swPose(L, 'pickup', false, 1, dt); } else { if (!step(L, v)) swPose(L, 'idle', true, 1, dt); const k = clamp((L.fetch - T) / 0.9, 0, 1); swToMe(L, cwP); cwP.y += 0.16; cwP.lerp(cwP3.set(0, 1.0, 0.36), 1 - k * k * (3 - 2 * k)); swReach(L, 0, cwP.x - 0.13, cwP.y, cwP.z, dt); swReach(L, 1, cwP.x + 0.13, cwP.y, cwP.z, dt); if (L.fetch > T + 1.5) L.fetch = 0; } L.canOn = L.fetch > T * 0.45 && L.fetch < T + 1.15; }
    else { cwTurn(L, face, dt); moving = step(L, v); if (!moving) swPose(L, 'idle', true, 1, dt); swToMe(L, cwP); const j = fire ? Math.sin(performance.now() * 0.03) * 0.012 : 0; swReach(L, 0, cwP.x - 0.05, cwP.y + 0.02 + j, cwP.z - 0.03, dt); gun.localToWorld(cwP3.set(0.30, 0.16, 0.14)); tub.worldToLocal(cwP3); swToMe(L, cwP3); swReach(L, 1, cwP3.x, cwP3.y - j, cwP3.z, dt); if (!fire) { const p = cwPlaneNear(PLAYER, 700); if (p) L.look = (L.lookV || (L.lookV = V())).copy(p.pos).sub(PLAYER).applyAxisAngle(SW_Y, -L.g.rotation.y); } L.canOn = false; }
    swSolve(L, dt); if (L.canOn) { swHandAt(L, 0, cwP); swHandAt(L, 1, cwP2); cwP.add(cwP2).multiplyScalar(0.5).applyAxisAngle(SW_Y, L.g.rotation.y).add(L.g.position); cwCan.position.copy(cwP); cwCan.rotation.y = L.g.rotation.y; cwCan.visible = true; } }
  // spotter: searches with binoculars, then points out the nearest plane; cheers when you get one
  { const v = cwAround(P, -wide - 0.04, 1.2, dt), p = cwPlaneNear(PLAYER); P.sT = (P.sT || 0) - dt; if (P.sT <= 0) { P.mode = P.mode === 'glass' ? 'point' : 'glass'; P.sT = P.mode === 'glass' ? rand(2.5, 4.5) : rand(3, 5); } if (P.cheer > 0) P.cheer -= dt;
    const out = yaw + Math.PI; let want = out; P.look = null; if (p) { const d = cwP.copy(p.pos).sub(PLAYER); let a = Math.atan2(d.x, d.z) - out; a = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.1, 1.1); want = out + a; }
    cwTurn(P, want, dt, 4); const cheer = P.cheer > 0; P.lean = 0; if (!step(P, v)) swPose(P, cheer ? 'fist' : 'idle', !cheer, 1, dt); let glass = false;
    if (p) { P.look = (P.lookV || (P.lookV = V())).copy(p.pos).sub(PLAYER).applyAxisAngle(SW_Y, -P.g.rotation.y); if (!cheer && P.mode === 'point' && !(P.duck > 0)) { cwP.copy(P.look).normalize(); cwP.y = clamp(cwP.y, -0.1, 0.8); swReach(P, 1, 0.215 + cwP.x * 0.6, 1.40 + cwP.y * 0.6, cwP.z * 0.6, dt, 5); } }
    if (!cheer && P.mode === 'glass' && !(P.duck > 0)) { glass = true; const h = P.J[2], q = P.Q[2]; for (const i of [0, 1]) { cwP.set(i ? 0.05 : -0.05, 0.135, 0.16).applyQuaternion(q).add(h); swReach(P, i, cwP.x + (i ? 0.02 : -0.02), cwP.y - 0.05, cwP.z, dt, 8); } }
    swSolve(P, dt); const w = P.hand[0].w > 0.75 && glass; if (w) { cwP.set(0, 0.140, 0.145).applyQuaternion(P.Q[2]).add(P.J[2]).applyAxisAngle(SW_Y, P.g.rotation.y).add(P.g.position); cwL.glass.position.copy(cwP); cwL.glass.quaternion.setFromAxisAngle(SW_Y, P.g.rotation.y).multiply(P.Q[2]); } else { cwP.set(0, 0.36, 0.20).applyQuaternion(P.Q[1]).add(P.J[1]).applyAxisAngle(SW_Y, P.g.rotation.y).add(P.g.position); cwL.glass.position.copy(cwP); cwL.glass.quaternion.setFromAxisAngle(SW_Y, P.g.rotation.y).multiply(swq.setFromAxisAngle(SW_X, 1.45)); } }
}
function cwDeck(dt) { // everyone else on Nevada
  if (!cwL.run) return; const fighting = phase === 'wave' && mission === 1, plane = fighting ? cwPlaneNear(PLAYER, 1100) : null, eye = (S, p) => (S.lookV || (S.lookV = V())).copy(p.pos).sub(S.g.getWorldPosition(cwP)).applyAxisAngle(SW_Y, -S.g.rotation.y);
  for (const S of cwL.run) { const { a, b } = S.lane, dir = Math.sign(b - a), c = swClip(S.move); cwTurn(S, dir > 0 ? Math.PI / 2 : -Math.PI / 2, dt, 7); S.g.position.x += dir * S.v * dt; if ((S.g.position.x - b) * dir > 0) S.lane = { a: b, b: a, z: S.lane.z }; swPose(S, S.move, true, S.v * c.d / Math.max(0.8, c.stride * (S.move === 'sprint' ? 1.5 : 1.15)), dt); if (S.carry) { swReach(S, 0, -0.14, 1.02, 0.30, dt); swReach(S, 1, 0.14, 1.02, 0.30, dt); S.can.position.set(0, 1.0, 0.31); } swSolve(S, dt); }
  cwL.hose.forEach((S, i) => { swPose(S, i ? 'idle' : 'idle', true, 0.8, dt); S.lean = 0.14 + 0.03 * Math.sin(S.t * 6); const at = [[-71.25, 1.03, 5.66, -71.58, 1.06, 6.16], [-70.52, 0.99, 4.58, -70.82, 1.0, 5.02], [-69.66, 0.88, 3.38, -69.98, 0.93, 3.84]][i]; for (const h of [0, 1]) { cwP.set(at[h * 3], at[h * 3 + 1] + 8.02, at[h * 3 + 2]); swToMe(S, cwP); swReach(S, h, cwP.x, cwP.y, cwP.z, dt); } swSolve(S, dt); });
  if (nevada.emitters.length && (cwL.jet = (cwL.jet || 0) - dt) <= 0 && camera.position.distanceTo(PLAYER) < 60) { cwL.jet = 0.09; nevada.group.localToWorld(cwP.set(-72.0, 9.2, 6.75)); puff(smokePool, cwP, { life: 1.3, s0: 0.25, s1: 2.6, color: '#dfe9ec', op: 0.42, vx: rand(-6.6, -5.6), vy: rand(5, 6), vz: rand(8, 9.5), grav: 11 }); }
  { const s = cwL.str; s.G.position.x += s.dir * 1.25 * dt; if ((s.G.position.x - (s.dir < 0 ? s.e : s.a)) * s.dir > 0) s.dir *= -1; const want = s.dir > 0 ? Math.PI / 2 : -Math.PI / 2; let d = want - s.G.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); s.G.rotation.y += d * (1 - Math.exp(-dt * 2.5)); s.w.g.visible = s.dir < 0; const c = swClip('walk'); for (const S of [s.f, s.b]) { swPose(S, 'walk', true, 1.25 * c.d / c.stride, dt); const z = S === s.f ? -0.02 : 0.20; swReach(S, 0, -0.27, 0.76, z, dt, 12); swReach(S, 1, 0.27, 0.76, z, dt, 12); swSolve(S, dt); } swPose(s.w, 'lie', false, 1, dt); swSolve(s.w, dt); }
  swPose(cwL.med.w, 'sit', true, 1, dt); swSolve(cwL.med.w, dt); cwL.med.t = (cwL.med.t || 0) + dt; cwL.med.m.t = 0.47 + 0.28 * Math.sin(cwL.med.t * 0.55); swPose(cwL.med.m, 'tend', true, 0, dt); swSolve(cwL.med.m, dt);
  for (const G of cwL.aa) { // load, ram, fire
    G.t += dt; const T = 3.2, k = G.t % T; for (const [S, n] of [[G.a, 0], [G.b, 1], [G.c, 2]]) { S.look = plane && n !== 1 ? eye(S, plane) : null; swPose(S, 'idle', true, 1, dt); const br = cwP2.set(G.x, G.y + 1.62, G.z - G.s * 0.85); if (n === 0) { cwP.copy(br); cwP.x += 0.22; swToMe(S, cwP); swReach(S, 0, cwP.x, cwP.y, cwP.z, dt); swReach(S, 1, cwP.x, cwP.y - 0.2, cwP.z, dt); } else if (n === 1) { const u = clamp(k < 1.6 ? k / 1.2 : 1 - (k - 1.6) / 0.8, 0, 1); cwP.copy(br); swToMe(S, cwP); cwP.lerp(cwP3.set(0, 0.45, 0.42), 1 - u); S.lean = 0.55 * (1 - u) + 0.08; swReach(S, 0, cwP.x - 0.08, cwP.y, cwP.z, dt); swReach(S, 1, cwP.x + 0.08, cwP.y, cwP.z, dt); } else if (plane) { cwP.copy(S.look).normalize(); swReach(S, 0, -0.2 + cwP.x * 0.6, 1.4 + cwP.y * 0.6, cwP.z * 0.6, dt, 4); } if (S.duck > 0) S.lean = 0; swSolve(S, dt); }
    if (fighting && plane && k < G.k0) { nevada.group.localToWorld(cwP.set(G.x, G.y + 4.6, G.z + G.s * 3.1)); puff(glowPool, cwP, { life: 0.12, s0: 3.2, s1: 5, color: '#ffd27a' }); puff(smokePool, cwP, { life: 2.2, s0: 1.4, s1: 7, color: '#b9b3a6', op: 0.5, vx: 1.5, vy: 1.5, vz: G.s * 4 }); noise(0.35, 'lowpass', 420, 0.22); } G.k0 = k; }
  for (const S of cwL.rif) { const p = plane; S.shotT -= dt; S.kick = Math.max(0, (S.kick || 0) - dt * 7); let shot = false; if (p) { const d = eye(S, p); cwP2.copy(d).applyAxisAngle(SW_Y, S.g.rotation.y); cwTurn(S, Math.atan2(cwP2.x, cwP2.z), dt, 5); S.pitch = -clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.1, 1.0); if (S.shotT <= 0) { S.shotT = rand(1.6, 3.2); S.kick = 1; S.t = 0; shot = true; } } else S.pitch = 0; swPose(S, 'aim', false, 1, dt); swSolve(S, dt); if (shot && fighting) { cwP.set(0, 0.055, 0.85).applyQuaternion(S.rifle.quaternion).add(S.rifle.position); S.g.localToWorld(cwP); puff(glowPool, cwP, { life: 0.06, s0: 0.5, s1: 0.8, color: '#ffd89a' }); noise(0.10, 'highpass', 900, 0.10); } }
}
function cwFrame(dt) {
  if (!CW.on || !PS.on) return; if (!cwReady) { if (!psShips.length) return; cwReady = true; cwTub(); cwBuildGun(); cwCrew(); handsOff(glideIn.pending || glideIn.t < 1); }
  if (phase === 'paused') return; dt = Math.min(dt, 0.1); const low = quality.level === 'low', near = camera.position.distanceTo(nevada.group.position) < 320, you = mission === 1;
  if (stats.shots < cwShots) { cwBrass.count = 0; cwCases.length = 0; cwNext = 0; cwKills = 0; } const fire = stats.shots > cwShots; cwShots = stats.shots; cwL.fireT = fire ? 0.3 : (cwL.fireT || 0) - dt;
  cwFall(dt); const g = cwGun.userData; g.mat.userData.u.cwHot.value = clamp((heat - 0.45) / 0.55, 0, 1); cwTubes.forEach((t, i) => { t.position.z = i === barrel ? -recoil * 0.07 : 0; }); if (cwL.fireT > 0) { cwBelt = (cwBelt + dt * 6.5) % 1; cwBeltMove(cwBelt); }
  if (you && heat > 0.6 && (cwSteam -= dt) <= 0) { cwSteam = 0.16; cwP.set(pick([-0.14, 0.14]), 0.15, 1.44); gun.localToWorld(cwP); puff(smokePool, cwP, { life: 0.9, s0: 0.05, s1: 0.5 + heat * 0.3, color: '#e8ebec', op: 0.28 * heat, vy: 1.1 }); } // the water in the jackets boils
  { gun.localToWorld(cwP.set(0, -0.42, 0.12)); tub.worldToLocal(cwP); g.post.position.set(cwP.x, 0, cwP.z); g.post.scale.y = Math.max(0.2, cwP.y / 0.80); g.post.visible = you; }
  if (stats.kills > cwKills && cwL.spot && !(cwL.spot.cheer > 0)) cwL.spot.cheer = swClip('fist').d * 0.9; cwKills = stats.kills;
  if (CW.duck && shake > cwShake + 0.25 && shake > 0.5) for (const S of swMen) if (!(S.duck > 0) && !S.flat && S !== (cwL.med && cwL.med.w)) { S.duckFor = rand(0.8, 1.4); S.duck = S.duckFor; } cwShake = shake;
  for (const S of swMen) { const deck = S.g.parent !== tub; S.m.visible = near && (you || deck) && !(low && deck && S === cwL.run[2]); } cwL.glass.visible = near && you; if (!near) return;
  if (you) cwYou(dt, cwL.fireT > 0); cwDeck(dt);
}
