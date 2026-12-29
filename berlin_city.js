/* =====================================================================
   INTO THE CITY (Part 2): low sun through the smoke over a ruined street, flats with furniture and wallpaper, muddy T-34s with worn paint,
   and after dark the Moltke Bridge between the fires, mirrored in the river. Works together with the light above.
   Settings: CONFIG.light.city
   ===================================================================== */
const BT = ML.city, bcOn = ML.on && BT.on; let bcNight = false; // (set by setStreetLight)
if (bcOn) {
  const same = { map: 'push', box: [-190, -340, 400], kit: () => ({ x0: -60, z0: -320, nx: 121, nz: 371, group: null }), roots: () => [pushGroup] };
  ML_PLACES.push = { ...same, set: { sun: BT.sun, sunColor: BT.sunColor, sky: BT.sky, skyColor: [0.72, 0.80, 1.0], haze: BT.haze, clouds: BT.clouds, brightness: BT.brightness, glare: 0.22, eyes: BT.eyes, men: 0.5, sunHeight: BT.sunHeight, sunSide: BT.sunSide }, wide: 215, high: 175, mid: [0, 0, -72],
    haze: [[0.235, 0.205, 0.185], [0.80, 0.52, 0.28]], zenith: [0.17, 0.185, 0.215], glow: [1.1, 0.70, 0.36], disc: [15, 9, 4.5], cloudC: [0.36, 0.30, 0.255], stars: 0 };
  ML_PLACES.bridge = { ...same, set: { sun: BT.moon, sunColor: [0.50, 0.68, 1.10], sky: 0.17 * BT.nightSky, skyColor: [0.55, 0.58, 1.0], haze: BT.nightHaze, clouds: 0.68, brightness: BT.night, glare: 0, eyes: 0.2, men: 0.3 }, dir: () => BC_MOON, wide: 200, high: 170, mid: [0, 0, -232],
    haze: [[0.017, 0.014, 0.018], [0.30, 0.098, 0.028]], zenith: [0.004, 0.006, 0.014], glow: [0.06, 0.08, 0.13], disc: [0.7, 0.7, 0.62], cloudC: [0.034, 0.030, 0.036], stars: 0.6 };
}
const BC_MOON = V(-0.50, 0.62, 0.60).normalize(), BC_GLOW = V(0.45, 0, -0.89).normalize(); // the moon stands behind you on the left; the fires of the inner city ahead on the right

/* ---------- Light inside the flats: how much sky each spot sees through the windows and doors (worked out once, on the plan) ---------- */
const BC_WIN = [-97.3, -104.8, -107.8, -113.6, -117.6, -121.6, -127.4, -134.2, -137.2], BC_BACK = [-99.6, -114.4, -132.6]; // windows on the street, and at the back (the middle of each, along the street)
let bcPlan = null;
function bcRoomLight() {
  const S = 4, X = -21, Z = -140, W = 14 * S, H = 46 * S, px = new Uint8Array(W * H * 4), R = new Float32Array(W * H), hole = (x, z) => x > WALL_HOLE.x0 && x < WALL_HOLE.x1 && WALLS.some(w => Math.abs(z - w.z) < 0.6), wall = (x, z) => gridAt(x, z) === 1 && !hole(x, z);
  const wins = [...BC_WIN.map(z => [-9.1, z, -1, 0.9]), ...[HOUSE_DOOR, HOUSE_EXIT].map(z => [-9.1, z, -1, 1.4]), ...BC_BACK.map(z => [-19.9, z, 1, 0.55])];
  const sees = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.2); for (let k = 1; k < n; k++) if (wall(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n)) return false; return true; };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = X + (i + 0.5) / S, z = Z + (j + 0.5) / S, c = j * W + i; if (wall(x, z)) { R[c] = -1; continue; }
    R[c] = 0.03; for (const [wx, wz, nx, k] of wins) { const dx = x - wx, dz = z - wz, d2 = dx * dx + dz * dz, d = Math.sqrt(d2) || 0.01, cs = dx * nx / d; if (cs > 0 && d < 15 && sees(x, z, wx, wz)) R[c] += k * (0.35 + 0.65 * cs) * 0.42 / (1 + d2 * 0.17); } }
  for (let n = 0; n < 9; n++) { const B = R.slice(); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const c = j * W + i, near = [i ? c - 1 : -1, i < W - 1 ? c + 1 : -1, j ? c - W : -1, j < H - 1 ? c + W : -1].filter(q => q >= 0 && R[q] >= 0); if (R[c] < 0) { if (near.length) B[c] = near.reduce((s, q) => s + R[q], 0) / near.length; } else if (n < 3 && near.length) B[c] = (R[c] * 2 + near.reduce((s, q) => s + R[q], 0)) / (2 + near.length); } R.set(B); } // the light on a wall is the light beside it; then softened
  for (let c = 0; c < W * H; c++) { px[c * 4] = 255 * Math.min(1, Math.sqrt(Math.max(0, R[c]))); px[c * 4 + 3] = 255; }
  bcPlan = new THREE.DataTexture(px, W, H, THREE.RGBAFormat); bcPlan.minFilter = bcPlan.magFilter = THREE.LinearFilter; bcPlan.needsUpdate = true;
}

/* ---------- Surfaces, made in the shader ---------- */
const bcMats = {};
function bcMat(name, code, shine, o = {}) { // one material with its own recipe for the colour (code) and for wet or bare spots that catch the light (shine)
  if (bcMats[name]) return bcMats[name]; const m = bcMats[name] = o.on || new THREE.MeshLambertMaterial(Object.assign({ color: '#8a8478' }, o.set)); if (!o.on) m.userData.painted = true;
  m.onBeforeCompile = function (sh) { mlPatch(sh, false, this); if (o.local) { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBcO;').replace('#include <project_vertex>', 'vBcO = position;\n#include <project_vertex>'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBcO;'); }
    sh.fragmentShader = sh.fragmentShader.replace('/*WALLS*/', code).replace('/*SHINE*/', shine || ''); };
  m.customProgramCacheKey = () => 'bc' + name; return m;
}
// brick, wallpaper, boards and tiles inside; red sandstone and paving stones on the bridge; stone and render outside
const bcWallCode = `
    { vec3 w = abs(n), p = vMlP; bool flat_ = w.y > max(w.x, w.z); vec2 q = flat_ ? p.xz : vec2(w.x > w.z ? p.z : p.x, p.y); float t1 = texture2D(mlGrain, q * .16 + .2).r, t2 = texture2D(mlGrain, q * .83 + .3).r;
      vec2 s = vec2(q.x * 4., q.y * 13.); s.x += .5 * mod(floor(s.y), 2.); vec2 f = fract(s); vec3 brick = vec3(.50, .29, .21) * (.62 + .6 * mlHash(vec3(floor(s), 2.))) * mix(.62, 1., step(.09, f.x) * step(.14, f.y)), plaster = vec3(.60, .57, .50) * (.55 + .6 * t2);
      if (shIn > .5) { float room = p.z > -110.5 ? 0. : p.z > -124.5 ? 1. : 2.;
        if (flat_ && n.y > 0.) {
          if (room > 1.5) { vec2 c = q * 3.2, g = fract(c); float ch = mod(floor(c.x) + floor(c.y), 2.); a = mix(vec3(.22, .20, .19), vec3(.60, .56, .48), ch) * (.74 + .34 * mlHash(vec3(floor(c), 1.))) * (.7 + .4 * t2) * mix(.5, 1., step(.04, min(g.x, g.y))); }   // kitchen tiles
          else { float r = q.x * 5.5, id = floor(r); vec2 b = vec2(q.y * .33 + mlHash(vec3(id, 2., 1.)), r); a = vec3(.44, .31, .20) * (.62 + .5 * mlHash(vec3(floor(b), 4.))) * (.7 + .4 * t2) * mix(.35, 1., step(.05, fract(b.y)) * step(.006, fract(b.x))); } // boards
          a = mix(a, vec3(.52, .49, .43) * (.6 + .5 * t2), .6 * smoothstep(.69, .85, t1)); }
        else if (flat_) { a = vec3(.64, .61, .54) * (.7 + .38 * t1); float hit = t1 * .8 + t2 * .2; a = mix(a, vec3(.40, .33, .24) * (.6 + .5 * step(.2, fract(q.x * 9.))), smoothstep(.842, .850, hit)); a *= mix(.6, 1., smoothstep(0., .02, abs(hit - .838))); }
        else { float y = p.y;
          if (room > 1.5) { vec2 c = q * 6.6, g = fract(c); a = y < 1.55 ? vec3(.62, .64, .60) * (.86 + .2 * mlHash(vec3(floor(c), 3.))) * mix(.62, 1., step(.06, min(g.x, g.y))) : vec3(.58, .56, .47); a *= mix(.5, 1., step(.025, abs(y - 1.56))); }                 // white tiles
          else { vec3 c1 = room < .5 ? vec3(.40, .47, .38) : vec3(.56, .39, .33), c2 = c1 * 1.36; vec2 g = q * vec2(5., 5.); g.x += .5 * mod(floor(g.y), 2.); vec2 h = fract(g) - .5;
            float fig = room < .5 ? step(.5, fract(q.x * 5.)) * .5 + step(.93, fract(q.x * 5.)) * .6 : smoothstep(.21, .15, length(h) + .07 * sin(atan(h.y, h.x) * 5.)); a = mix(c1, c2, fig); a = mix(a, vec3(.66, .63, .55), step(2.55, y)); a *= mix(.55, 1., step(.03, abs(y - 2.55))); }  // wallpaper
          a = mix(a, vec3(.27, .18, .11), step(y, .17)); a *= .64 + .48 * t1; float hit = t1 * .74 + t2 * .26 + .012 * sin(q.x * 1.7); if (p.x < -11.6 && p.x > -16.9) hit += .05 * smoothstep(1.6, .4, min(abs(p.z + 110.5), abs(p.z + 124.5)));
          a = mix(a, plaster, smoothstep(.818, .824, hit) * step(.17, y)); a = mix(a, brick, smoothstep(.850, .858, hit) * step(.17, y)); a *= 1. - .35 * smoothstep(.02, 0., abs(hit - .821)); a *= mix(.55, 1., smoothstep(0., .9, y + (t2 - .73) * 2.)); }
      } else if (p.z < -189.4 && p.z > -262.6) { // the bridge and the quays
        if (flat_ && n.y > 0.) { vec2 c = vec2(q.y * 7., q.x * 5.); c.x += .5 * mod(floor(c.y), 2.); vec2 g = fract(c); float one = mlHash(vec3(floor(c), 5.)); a = vec3(.34, .32, .30) * (.62 + .6 * one) * (.62 + .5 * t2) * mix(.42, 1., smoothstep(.02, .14, min(g.x, 1. - g.x)) * smoothstep(.02, .12, min(g.y, 1. - g.y))); a = mix(a, vec3(.24, .20, .165) * (.6 + .6 * t2), .85 * smoothstep(.70, .82, t1)); if (p.y > .2) a = vec3(.44, .33, .27) * (.6 + .5 * t2); }
        else if (!flat_) { vec2 c = vec2(q.x / 1.1, q.y / .42); c.x += .5 * mod(floor(c.y), 2.); vec2 g = fract(c); a = mix(vec3(.50, .33, .25), vec3(.42, .39, .34), step(7.6, abs(p.x))) * (.72 + .42 * mlHash(vec3(floor(c), 3.))) * (.6 + .5 * t2) * mix(.5, 1., step(.03, g.x) * step(.07, g.y)); a *= mix(.38, 1., smoothstep(-2.7, -1.2, p.y + (t1 - .73) * 3.)); }
        else a *= .5;
      } else if (!flat_) { // outside
        bool big = p.z < -270.; vec2 c = vec2(q.x / 1.4, q.y / .7); c.x += .5 * mod(floor(c.y), 2.); vec2 g = fract(c); vec3 blocks = vec3(.50, .47, .41) * (.76 + .3 * mlHash(vec3(floor(c), 3.))) * (.66 + .46 * t2) * mix(.66, 1., step(.014, g.x) * step(.026, g.y));
        a = p.y < (big ? 6.2 : 3.4) ? blocks : mix(vec3(.58, .51, .39), vec3(.47, .44, .39), t1) * (.62 + .5 * t2); a *= .72 + .38 * t1;
        float hit = texture2D(mlGrain, q * .045 + .35).r * .6 + t1 * .28 + t2 * .12; a = mix(a, brick, smoothstep(.802, .808, hit)); a *= 1. - .4 * smoothstep(.012, 0., abs(hit - .803));
        vec2 b = floor(q * 2.3), o = fract(q * 2.3) - .5; float h = mlHash(vec3(b, 7.)), d = length(o - .4 * (vec2(mlHash(vec3(b, 1.)), mlHash(vec3(b, 4.))) - .5)); a *= 1. - .5 * step(.88, h) * smoothstep(.12, .06, d);                             // bullet marks
        if (big && w.z > w.x) { float cx = floor((p.x + 32.6) / 3.2), cy = floor((p.y - 3.2) / 3.6), dx = abs(fract((p.x + 32.6) / 3.2) - .5) * 3.2, dy = p.y - 3.2 - cy * 3.6; a *= 1. - .85 * step(.5, mlHash(vec3(cx, cy, 9.))) * smoothstep(1.5, .5, dx + (t2 - .73) * 2.) * smoothstep(1.7, 2.3, dy); } // soot over burnt windows
        a *= mix(.5, 1., smoothstep(0., 1.8, p.y + (t1 - .73) * 6.)); }
      else a *= .55 + .6 * t2; }`;
const bcWet = k => `
    { vec3 r = reflect(-eye, n); float wet = ${k} * smoothstep(.75, .88, texture2D(mlGrain, vMlP.xz * .11 + .5).r) * step(.8, vMlN.y); if (wet > .01 && shIn < .5) { float fr = .05 + .95 * pow(1. - max(dot(eye, n), 0.), 5.); c = mix(c, c * .6 + mlHaze(r, mlDir) * fr * .6, wet * .7); c += wet * (mlSunC * sh * .35 * pow(max(dot(r, mlDir), 0.), 24.) + (mlFlC.r > .001 && fd < mlFlW ? mlFlC * .5 * pow(max(dot(r, f), 0.), 18.) * mlFlSeen(vMlP, n, fd) / (1. + fd * .10) : vec3(0.))); } }`;
const bcWallMat = () => bcMat('wall', bcWallCode, bcWet('.8'));
// the street: worn setts under dust and ash, stone slabs along the houses, the lanes your tank has ground into it
const bcStreetCode = `
    { vec2 q = vMlP.xz; float g1 = texture2D(mlGrain, q * .06).r, g2 = texture2D(mlGrain, q * .37 + .3).r, x = abs(vMlP.x), foot_ = step(5.62, x) * step(x, 8.2) * step(-165., vMlP.z) * step(vMlP.z, 46.);
      vec2 b = vec2(q.x * 9.1, q.y * 6.3); a *= .74 + .5 * g2; if (dist < 26.) n = normalize(n + (g2 - .73) * vec3(.9, 0., -.8) * exp(-dist * .08));
      if (foot_ > .5) { vec2 c = q / vec2(1.3, .95), f = fract(c); float one = mlHash(vec3(floor(c), 3.)); a = vec3(.45, .43, .39) * (.72 + .4 * one) * (.62 + .5 * g2) * mix(.45, 1., step(.02, f.x) * step(.028, f.y)); a = mix(a, vec3(.27, .22, .17), step(.93, one)); }
      a = mix(a, vec3(.47, .41, .33) * (.6 + .55 * g2), .60 * smoothstep(.66, .88, g1 * .7 + g2 * .3 + .035 * smoothstep(4., 7.5, x) * step(-165., vMlP.z)));      // brick dust
      a = mix(a, vec3(.085, .078, .072), .45 * smoothstep(.76, .92, texture2D(mlGrain, q * .043 + .61).r));                                                          // soot
      float lane = smoothstep(.31, .22, abs(abs(vMlP.x - 3.5) - 1.5)) * smoothstep(-108., -100., vMlP.z) * step(vMlP.z, 60.) * BC_LANE; a = mix(a, vec3(.50, .45, .37) * (.55 + .4 * step(.35, fract(vMlP.z * 5.9)) + .2 * g2), lane * .55 * smoothstep(.60, .76, g2 + .06)); }`;
const bcStreetMats = () => { const code = bcStreetCode.replace('BC_LANE', BT.mud.toFixed(2)); bcMat('street', code, bcWet('.55'), { on: PUSH_GROUND }); bcMat('bank', code, bcWet('1.'), { on: riverGround });
  bcMat('bowl', `
    { vec2 q = vMlP.xz; float g1 = texture2D(mlGrain, q * .19).r, g2 = texture2D(mlGrain, q * 1.1 + .3).r; a = mix(vec3(.25, .20, .155), vec3(.44, .39, .32), smoothstep(.66, .82, g1)) * (.5 + .7 * g2); a *= mix(.45, 1., smoothstep(-.9, .05, vMlP.y)); if (dist < 26.) n = normalize(n + (g2 - .73) * vec3(1.2, 0., -1.1)); }`, bcWet('1.'), { on: riverBowls }); };
// a tank after two weeks of fighting: chipped paint, dust on what lies flat, wet mud below, the white band of April 1945 round the turret
const bcTankCode = (turret, burnt) => `
    { vec3 p = vBcO; vec3 w = abs(vMlN); vec2 q = w.y > .7 ? p.xz : vec2(w.x > w.z ? p.z : p.x, p.y); float g1 = texture2D(mlGrain, q * .23 + .1).r, g2 = texture2D(mlGrain, q * 1.1 + .4).r, g3 = texture2D(mlGrain, q * 3.1).r, up = smoothstep(.5, .9, vMlN.y);
      float metal = step(.045, a.g - min(a.r, a.b)); leaf = 0.; ${burnt ? `
      a = mix(vec3(.13, .115, .105), vec3(.36, .20, .12), smoothstep(.70, .80, g1 * .6 + g2 * .4)) * (.6 + .6 * g3); a = mix(a, vec3(.42, .40, .37), .6 * up * smoothstep(.70, .84, g1)); }` : `
      a = mix(a, vec3(.235, .25, .165) * (.78 + .36 * g1), metal * .85); a *= .74 + .4 * g2; ${turret ? `
      if (abs(p.y - .40) < .075 && w.y < .8 && p.z < 1.05) a = mix(a, vec3(.74, .72, .66) * (.6 + .5 * g2), smoothstep(.83, .76, g2 * .5 + g3 * .5));` : ''}
      a = mix(a, vec3(.36, .36, .34), metal * .8 * smoothstep(.835, .85, g3 * .55 + g2 * .45)); a = mix(a, vec3(.40, .21, .12), metal * .6 * smoothstep(.80, .835, g2) * smoothstep(.72, .8, g3));   // bare steel, rust
      a = mix(a, vec3(.50, .44, .35) * (.7 + .4 * g3), BC_MUD * min(1., .30 + .55 * up) * smoothstep(.62, .82, g1 * .5 + g2 * .5)); ${turret ? '' : `
      a = mix(a, vec3(.23, .175, .125) * (.65 + .5 * g3), min(1., BC_MUD) * .92 * smoothstep(1.25, .45, p.y + (g1 - .73) * 2.2 + (g2 - .73) * 1.2));`} }`}`.replace(/BC_MUD/g, BT.mud.toFixed(2));
const bcTankMat = (turret, burnt) => bcMat('tank' + (turret ? 1 : 0) + (burnt ? 1 : 0), bcTankCode(turret, burnt), burnt ? '' : `
    c += mlSunC * sh * .10 * pow(max(dot(reflect(-eye, n), mlDir), 0.), 12.);`, { local: true, set: { color: '#ffffff', vertexColors: !burnt } });

// the T-34's shapes come from the last push in the snow; here its whitewash is green paint again
/*T34*/
const bcT34 = () => swT34Shapes().map((g, t) => { const c = g.attributes.color; for (let i = 0; i < c.count; i++) { const r = c.getX(i), v = c.getY(i), b = c.getZ(i); if (v > 0.24 && r - b < 0.09) { const k = 0.8 + 0.35 * v; c.setXYZ(i, 0.30 * k, 0.35 * k, 0.20 * k); } } g.userData.shared = true; return g; });

/* ---------- Building pieces ---------- */
const bcTools = L => ({ B: (w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0) => L.push([tf(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz), c]), C: (r0, r1, h, x, y, z, c, ax = 'y', n = 10, tilt = 0) => { const g = new THREE.CylinderGeometry(r0, r1, h, n); if (ax === 'x') g.rotateZ(Math.PI / 2); if (ax === 'z') g.rotateX(Math.PI / 2); L.push([tf(g, x, y, z, 0, 0, tilt), c]); } });
const bcPut = (L, part, x, y, z, ry = 0, rx = 0, rz = 0) => { for (const [g, c] of part) L.push([tf(g, x, y, z, rx, ry, rz), c]); };
const bcAdd = (G, L) => { const m = new THREE.Mesh(mergeColored(L), tColorMat); m.userData.painted = true; G.add(m); return m; };
function bcTram(len, wid, hei, burnt) { // a tram car, standing, its middle at 0: wheels, floor, panels, window posts, roof
  const L = [], { B, C } = bcTools(L), side = burnt ? ['#2c2623', '#3a2d26', '#241f1d'] : ['#575344', '#4e4a3d', '#5f5442'], c = () => pick(side), iron = '#26231f', h2 = hei - 0.12;
  B(len * 0.97, 0.16, wid * 0.86, 0, 0.72, 0, '#2b2722'); for (const e of [-1, 1]) { B(len * 0.9, 0.14, 0.1, 0, 0.56, e * wid * 0.3, iron); for (const t of [-1, 1]) { const x = t * len * 0.24; C(0.36, 0.36, 0.1, x, 0.38, e * wid * 0.27, '#3a332b', 'z', 14); C(0.2, 0.2, 0.13, x, 0.38, e * wid * 0.27, iron, 'z', 10); B(1.1, 0.12, 0.08, x, 0.42, e * wid * 0.36, iron); } } for (const t of [-1, 1]) { C(0.06, 0.06, wid * 0.56, t * len * 0.24, 0.38, 0, iron, 'z', 8); B(0.8, 0.3, 0.7, t * len * 0.09, 0.5, 0, '#211e1b'); }
  const n = Math.round(len / 1.05); for (const e of [-1, 1]) { const z = e * (wid / 2 - 0.05);
    for (let k = 0; k < n; k++) { const u = len / n, x = -len / 2 + (k + 0.5) * u; if (!burnt || gkHash(k, e * 5) > 0.2) B(u - 0.02, hei * 0.26, 0.06, x, 0.8 + hei * 0.13, z, c(), burnt ? rand(-0.06, 0.06) : 0); if (!burnt) { B(u, 0.05, 0.08, x, 0.8 + hei * 0.26, z, '#5b3a28'); if (gkHash(k, e + 7) > 0.6) L.push([tf(new THREE.CylinderGeometry(0, rand(0.15, 0.3), rand(0.25, 0.5), 3).scale(1, 1, 0.05), x, 0.98 + hei * 0.26, z), '#93a5a6']); } }
    for (let k = 0; k <= n; k++) B(0.09, hei * 0.44, 0.07, -len / 2 + k * len / n, h2 - hei * 0.23, z, c(), 0, 0, burnt ? rand(-0.05, 0.05) : 0); B(len, 0.2, 0.07, 0, h2 - 0.12, z, c()); }
  for (const e of [-1, 1]) { const x = e * (len / 2 - 0.03); B(0.06, hei * 0.28, wid * 0.9, x, 0.8 + hei * 0.14, 0, c()); for (const t of [-0.45, -0.15, 0.15, 0.45]) B(0.07, hei * 0.42, 0.07, x, h2 - hei * 0.23, t * wid * 0.92, c()); B(0.07, 0.24, wid * 0.94, x, h2 - 0.12, 0, c()); C(0.12, 0.12, 0.08, x + e * 0.05, 1.05, 0, '#8d8a7c', 'x', 12); B(0.2, 0.14, 0.5, x + e * 0.12, 0.6, 0, iron); }
  for (let k = 0; k < 7; k++) { if (burnt && (k === 2 || k === 3)) continue; const u = len / 7, x = -len / 2 + (k + 0.5) * u, sag = burnt ? -0.16 * Math.sin(k) : 0; B(u + 0.01, 0.06, wid * 0.98, x, h2 + sag, 0, c(), 0, 0, burnt ? rand(-0.1, 0.1) : 0); B(u + 0.01, 0.08, wid * 0.6, x, h2 + 0.09 + sag, 0, c()); }
  for (let k = 0; k < n; k++) for (const e of [-1, 1]) if (gkHash(k, e * 3) > 0.3) { const x = -len / 2 + (k + 0.6) * len / n; B(0.4, 0.05, wid * 0.32, x, 1.2, e * wid * 0.27, burnt ? iron : '#6b4a2c'); B(0.05, 0.5, wid * 0.32, x + 0.2, 1.42, e * wid * 0.27, burnt ? iron : '#6b4a2c'); }
  return L;
}
function bcCar() { // a burnt-out saloon car on its rims, along z
  const L = [], { B, C } = bcTools(L), c = () => pick(['#3c2b22', '#2b2522', '#4a3326', '#241f1d']);
  B(1.3, 0.14, 3.9, 0, 0.38, 0, '#1f1c1a'); for (const e of [-1, 1]) { B(0.05, 0.5, 1.95, e * 0.76, 0.72, -0.25, c()); B(0.05, 0.34, 1.2, e * 0.5, 0.78, 1.3, c()); for (const z of [-1.3, 1.3]) { C(0.27, 0.27, 0.12, e * 0.72, 0.27, z, '#4a3a30', 'x', 12); C(0.1, 0.1, 0.16, e * 0.72, 0.27, z, '#1f1c1a', 'x', 8); for (let k = 0; k < 5; k++) { const a = (k / 4) * Math.PI; B(0.28, 0.04, 0.27, e * 0.74, 0.3 + Math.sin(a) * 0.42, z + Math.cos(a) * 0.42, c(), Math.PI / 2 - a); } } for (const z of [0.62, -0.25, -1.15]) B(0.06, 0.62, 0.06, e * 0.68, 1.24, z, c(), z > 0 ? -0.3 : 0.1); C(0.11, 0.09, 0.12, e * 0.5, 0.86, 1.98, '#6b675c', 'z', 10); }
  B(0.95, 0.05, 1.15, 0, 0.98, 1.3, c(), 0.05, 0, 0.06); B(0.85, 0.5, 0.07, 0, 0.72, 1.92, '#322a25'); B(1.36, 0.05, 1.75, 0, 1.53, -0.35, c(), 0.04); B(1.4, 0.45, 0.06, 0, 0.85, -1.72, c(), 0.25); B(1.45, 0.08, 0.06, 0, 0.48, 2.08, '#55514a'); for (const z of [0.05, -0.95]) { for (let k = 0; k < 6; k++) C(0.02, 0.02, 0.4, -0.45 + k * 0.18, 0.62, z, '#4a3a30'); B(1.15, 0.45, 0.04, 0, 0.98, z - 0.25, '#37302b', -0.15); } C(0.17, 0.17, 0.02, 0.3, 1.0, 0.4, '#1f1c1a', 'z', 12);
  return L;
}
const bcSacks = (out, a, b, z, h) => { const rows = Math.round(h / 0.3); for (let r = 0; r < rows; r++) for (const d of r < rows - 1 ? [-0.3, 0.3] : [0]) for (let x = a + 0.4 + (r % 2) * 0.35; x < b - 0.2; x += 0.78) out.push(tf(ntBag().scale(1.02, 0.95, 1.1), x, 0.16 + r * 0.31, z + d + rand(-0.04, 0.04), 0, rand(-0.12, 0.12), rand(-0.04, 0.04))); };
const bcRubble = (L, n, f) => { const { B } = bcTools(L), st = ['#7d7466', '#8a8070', '#6a6156', '#6e4334', '#7a4b39', '#5d392d']; for (let k = 0; k < n; k++) { const [x, y, z, s0] = f(k), s = 0.6 + s0 * 0.42, r = Math.random(); if (r < 0.6) B(0.25 * s, 0.09 * s, 0.13 * s, x, y, z, pick(st.slice(3)), rand(-0.6, 0.6), rand(0, 3), rand(-0.6, 0.6)); else L.push([tf(new THREE.DodecahedronGeometry(0.26 * s * rand(0.5, 1), 0), x, y, z, rand(0, 3), rand(0, 3), 0, 1.3, 0.7, 1), pick(st)]); } };

/* ---------- The three flats ---------- */
const bcHoles = []; let bcPanes = null;
/*KINDS*/
function bcHouse(G) {
  const W = [], box = (x0, x1, y0, y1, z0, z1) => W.push(tf(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)), HZ1 = -95, HZ0 = -139, K = bcKinds(), { L, B, C } = K, pane = [];
  const front = (x0, x1, gaps) => { let z = HZ0; for (const [c, w, lo, hi] of gaps.sort((a, b) => a[0] - b[0])) { box(x0, x1, 0, 3.2, z, c - w / 2); if (lo > 0) box(x0, x1, 0, lo, c - w / 2, c + w / 2); box(x0, x1, hi, 3.2, c - w / 2, c + w / 2); z = c + w / 2; } box(x0, x1, 0, 3.2, z, HZ1); };
  front(-8.45, -8, [...BC_WIN.map(z => [z, 1.5, 0.95, 2.4]), [HOUSE_DOOR, 2.4, 0, 2.45], [HOUSE_EXIT, 2.4, 0, 2.45]]); front(-20.5, -20, BC_BACK.map(z => [z, 1.5, 0.95, 2.4]));
  box(-20.5, -8, 0, 3.2, HZ1 - 0.35, HZ1 + 0.5); box(-20.5, -8, 0, 3.2, HZ0 - 0.5, HZ0 + 0.35); for (const w of WALLS) { box(-20, WALL_HOLE.x0, 0, 3.2, w.z - 0.4, w.z + 0.4); box(WALL_HOLE.x1, -8.45, 0, 3.2, w.z - 0.4, w.z + 0.4); } box(-24, -8, 3.2, 3.55, HZ0 - 0.5, HZ1 + 0.5); box(-20.4, -8.1, -0.1, 0.022, HZ0, HZ1);
  const m = new THREE.Mesh(mergeGeos(W), bcWallMat()); m.userData.painted = true; G.add(m);
  // windows: frames, broken glass, rags of curtain, a few planks nailed across; dusty panes keep you from seeing out
  const win = (x, z, out, i) => { const f = '#7f7868', h = gkHash(i, 3); for (const e of [-1, 1]) B(0.1, 1.45, 0.07, x, 1.67, z + e * 0.72, f); B(0.1, 0.07, 1.5, x, 0.98, z, f); B(0.1, 0.07, 1.5, x, 2.37, z, f); B(0.07, 1.4, 0.06, x, 1.67, z, f); B(0.07, 0.05, 1.44, x, 2.0, z, f); B(0.34, 0.06, 1.7, x + out * 0.24, 0.93, z, '#8a8272'); B(0.2, 0.05, 1.6, x - out * 0.28, 0.96, z, '#75664c');
    pane.push(tf(new THREE.PlaneGeometry(1.44, 1.4).rotateY(out * Math.PI / 2), x + out * 0.02, 1.67, z)); if (h > 0.55) for (let k = 0; k < 2; k++) B(0.03, 0.17, 1.75, x - out * 0.1, 1.3 + k * 0.55 + 0.1 * h, z, pick(['#6b5a42', '#7a684e']), (h - 0.75) * 0.8 * (k ? -1 : 1));
    for (const e of h > 0.3 ? [-1, 1] : [1]) for (let k = 0; k < 3; k++) B(0.03, rand(1.1, 1.75), 0.14, x - out * (0.33 + (k % 2) * 0.04), 1.62 + rand(-0.05, 0.05), z + e * (0.68 + k * 0.12), i < 3 ? pick(['#6d3b32', '#75443a']) : i < 6 ? pick(['#8b8468', '#938c72']) : pick(['#8a8f88', '#7f857e']), rand(-0.05, 0.05), rand(-0.2, 0.2)); B(0.04, 0.04, 2.2, x - out * 0.35, 2.52, z, '#4a3a22');
    for (let k = 0; k < 9; k++) L.push([tf(new THREE.CylinderGeometry(rand(0.03, 0.08), 0.02, 0.006, 3), x - out * rand(0.4, 1.5), 0.032, z + rand(-0.9, 0.9), 0, rand(0, 3), 0), '#93a5a6']); };
  BC_WIN.forEach((z, i) => win(-8.2, z, 1, i)); BC_BACK.forEach((z, i) => win(-20.25, z, -1, i * 3 + 1));
  bcPanes = new THREE.Mesh(mergeGeos(pane), new THREE.MeshBasicMaterial({ color: '#a8987a', transparent: true, opacity: 0.86, side: THREE.BackSide, depthWrite: false, fog: false })); bcPanes.userData.painted = true; G.add(bcPanes);
  { const o = new THREE.Mesh(bcPanes.geometry, new THREE.MeshBasicMaterial({ color: '#1f1d1b', transparent: true, opacity: 0.72, depthWrite: false, fog: false })); o.userData.painted = true; G.add(o); } // (dark from the street)
  for (const z of [HOUSE_DOOR, HOUSE_EXIT]) { for (const e of [-1, 1]) B(0.5, 2.45, 0.12, -8.2, 1.22, z + e * 1.16, '#5b4a35'); B(0.5, 0.14, 2.4, -8.2, 2.42, z, '#5b4a35'); B(0.06, 2.3, 1.1, -9.0, 1.16, z + (z === HOUSE_DOOR ? 1.18 : -1.18), '#5a4630', 0, z === HOUSE_DOOR ? 1.35 : -1.35); B(0.7, 0.08, 2.5, -7.75, 0.04, z, '#77705f'); for (const e of [-1, 1]) B(0.16, 2.7, 0.3, -7.95, 1.35, z + e * 1.38, '#6d6658'); B(0.4, 0.22, 3.2, -7.9, 2.82, z, '#6d6658'); }
  // furniture: the low pieces stand where you could always take cover, the tall ones against the back wall
  const put = (name, x, z, ry, sx = 1) => { const n = L.length; K.kinds[name](0, 0, 0, 1); for (let i = n; i < L.length; i++) L[i][0] = tf(L[i][0], x, 0.02, z, 0, ry, 0, sx, 1, 1); };
  put('sofa', -18, -99.05, 0, 0.92); put('bed', -18.5, -116, Math.PI / 2); put('piano', -11, -120, 0); put('table', -17, -130, 0.05); for (const [n, z] of [['shelf', -104.2], ['stove', -107.4], ['wardrobe', -120.8], ['dresser', -135.8]]) { put(n, -19.66, z, Math.PI / 2); cellsRect(-20, -19, z - 0.9, z + 0.9, 2); }
  { const x = -12, z = -106; C(0.62, 0.62, 0.05, x, 0.78, z, '#5f452b', 'y', 20); C(0.06, 0.09, 0.74, x, 0.39, z, '#4a3420'); for (let k = 0; k < 3; k++) B(0.5, 0.06, 0.07, x + Math.cos(k * 2.1) * 0.2, 0.06, z + Math.sin(k * 2.1) * 0.2, '#4a3420', 0, -k * 2.1); C(0.13, 0.1, 0.04, x - 0.25, 0.82, z + 0.1, '#b0ab9a', 'y', 14); C(0.045, 0.04, 0.09, x + 0.15, 0.85, z - 0.2, '#b0ab9a'); C(0.04, 0.045, 0.24, x + 0.3, 0.92, z + 0.15, '#2f4030'); B(0.32, 0.01, 0.44, x + 0.05, 0.812, z + 0.28, '#b9af93', 0, 0.5);
    for (const [u, v, a, down] of [[-0.85, 0.1, 1.5, 0], [0.3, 0.9, 0.2, 0], [0.9, -0.5, 2, 1]]) { const P = [], T = bcTools(P); T.B(0.42, 0.04, 0.4, 0, 0.46, 0, '#6a4c2e'); T.B(0.4, 0.46, 0.03, 0, 0.72, -0.19, '#5a4128'); for (const e of [-1, 1]) for (const g of [-1, 1]) T.B(0.04, 0.46, 0.04, e * 0.17, 0.23, g * 0.17, '#4a3420'); bcPut(L, P, x + u, down ? 0.2 : 0, z + v, a, down ? Math.PI / 2 : 0); } }                // a round table, somebody's last breakfast
  { const x = -12, z = -135; B(0.98, 0.78, 0.92, x, 0.39, z, '#b9b6a8'); B(1.04, 0.05, 0.98, x, 0.81, z, '#2a2826'); for (const [u, v] of [[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.22]]) C(0.14, 0.14, 0.02, x + u, 0.845, z + v, '#3b3835', 'y', 14); C(0.15, 0.13, 0.2, x + 0.22, 0.94, z - 0.2, '#6d7f8a', 'y', 14); C(0.13, 0.15, 0.03, x - 0.22, 0.87, z + 0.22, '#1f1d1b', 'y', 12); for (const u of [-0.24, 0.24]) { B(0.36, 0.3, 0.03, x + u, 0.36, z + 0.47, '#a5a294'); B(0.2, 0.02, 0.05, x + u, 0.47, z + 0.5, '#8c7a4a'); } B(0.5, 0.08, 0.9, -8.85, 0.82, -135.7, '#b9b6a8'); }  // the kitchen range
  for (const [x, z, c1, c2, w, d] of [[-14.2, -103.2, '#5b2f27', '#7d5a3a', 3.2, 2.2], [-14.6, -118, '#37434a', '#6b6a55', 2.6, 1.8]]) { B(w, 0.012, d, x, 0.03, z, c1, 0, 0.14); B(w - 0.3, 0.012, d - 0.3, x, 0.034, z, c2, 0, 0.14); B(w - 0.6, 0.012, d - 0.6, x, 0.038, z, c1, 0, 0.14); } // rugs
  for (const [x, z, s] of [[-18.2, -95.38, -1], [-10.4, -95.38, -1], [-18.6, -110.08, 1], [-10.4, -110.08, 1], [-18, -110.93, -1], [-10.6, -124.08, 1], [-10.2, -124.93, -1], [-17, -138.62, 1]]) { const h = gkHash(x * 3, z * 5), t = 0.42 + h * 0.3, a = (h - 0.5) * 0.4; B(t, t * 1.2, 0.03, x, 1.72, z, '#3a2a18', 0, 0, a); B(t - 0.09, t * 1.2 - 0.09, 0.035, x, 1.72, z + s * 0.004, h > 0.6 ? '#8a7c5c' : h > 0.3 ? '#4d5a4e' : '#9b9684', 0, 0, a); }
  for (const [x, z, c] of [[-14, -103, '#7b6a4a'], [-14.4, -118, '#5a6a62'], [-14, -132, '#9a9788']]) { C(0.008, 0.008, 0.75, x, 2.83, z, '#1d1b18'); C(0.07, 0.24, 0.2, x, 2.38, z, c, 'y', 14); }
  for (let k = 0; k < 420; k++) { const x = rand(-19.7, -8.8), z = rand(-138.7, -95.3), r = Math.random(); if (gridAt(x, z)) continue; if (r < 0.3) B(0.24, 0.07, 0.11, x, 0.055, z, pick(['#6e3f2e', '#7c4a36', '#5c3628']), 0, rand(0, 3), rand(-0.2, 0.2)); else if (r < 0.68) L.push([tf(new THREE.DodecahedronGeometry(rand(0.04, 0.13), 0), x, 0.04, z, rand(0, 3), rand(0, 3), 0, 1.4, 0.5, 1), pick(['#8d8778', '#7b7566', '#99937f'])]); else if (r < 0.8) B(rand(0.4, 1.0), 0.03, 0.07, x, 0.05, z, pick(['#5a4128', '#6a4c2e']), 0, rand(0, 3), rand(-0.05, 0.05)); else if (r < 0.94) B(0.21, 0.004, 0.3, x, 0.03, z, pick(['#b9b19a', '#a89f86']), 0, rand(0, 3)); else L.push([tf(new THREE.DodecahedronGeometry(0.25, 0), x, 0.03, z, 0, rand(0, 3), 0, rand(0.9, 1.7), 0.18, rand(0.6, 1.2)), pick(['#4d5148', '#5b5140', '#5d2f28'])]); }
  bcAdd(G, L);
  // what each charge leaves: a ragged edge of bricks and a heap in the gap
  WALLS.forEach((w, i) => { const H = [], x0 = WALL_HOLE.x0, x1 = WALL_HOLE.x1, T = bcTools(H), br = () => pick(['#6e3f2e', '#7c4a36', '#5c3628', '#8d8372']); for (let y = 0.05; y < 3.2; y += 0.14) for (const e of [0, 1]) { const d = (0.10 + 0.42 * gkNoise(y * 1.7 + e * 9, i * 4) + 0.35 * Math.pow(y / 3.2, 3)) * 1.1; T.B(d, 0.12, 0.78, e ? x1 - d / 2 : x0 + d / 2, y, w.z, br(), 0, rand(-0.02, 0.02)); } for (let x = x0; x < x1; x += 0.27) { const h = 0.12 + 0.5 * gkNoise(x * 1.4, i * 7 + 2); T.B(0.26, h, 0.78, x + 0.13, 3.2 - h / 2, w.z, br()); }
    bcRubble(H, 90, () => { const z = rand(-1.6, 1.6), k = Math.max(0, 1 - Math.abs(z) / 1.6); return [rand(x0 - 0.3, x1 + 0.3), 0.05 + rand(0, 0.22) * k, w.z + z, rand(0.7, 1.5)]; }); bcHoles.push(bcAdd(G, H)); });
}

/* ---------- The street, the barricade, the bridge, the far bank ---------- */
let bcFireM = null, bcSea = null, bcReich = null; const bcFireS = [], bcSmokes = [];
const BC_FIRES = [[-27.8, 8], [-18.2, 11.6], [-15, 11.6], [1, 15.2], [4.2, 15.2], [10.6, 8], [13.8, 18.8], [-24.6, 18.8]]; // windows of the big building that burn (x, y)
function bcBarricade() { // two trams on their sides, with everything the street had to give piled on them
  const L = [], { B, C } = bcTools(L); bcPut(L, bcTram(7, 2.75, 2.6, false), -4, 1.4, BARRICADE_Z + 1.3, 0.08, -Math.PI / 2); bcPut(L, bcTram(7, 2.75, 2.6, false), 4.2, 1.4, BARRICADE_Z + 0.7, -0.1, -Math.PI / 2);
  bcRubble(L, 420, k => { const x = rand(-7.9, 7.9), top = k % 3 === 0; return top ? [x, 2.85 + rand(0, 0.5), BARRICADE_Z + rand(-1.2, 0.9), rand(1, 2.2)] : [x, Math.pow(Math.random(), 2) * 1.0, BARRICADE_Z + 1.5 + rand(-0.1, 1) * (k % 2 ? 1 : 0.6), rand(0.8, 2)]; });
  for (let k = 0; k < 4; k++) C(0.2, 0.26, rand(6, 9), rand(-1.5, 1.5), 3.1 + k * 0.22, BARRICADE_Z + 0.9 - k * 0.6, pick(['#5a4937', '#4c3d2e']), 'x', 9, rand(-0.05, 0.05)); for (let k = 0; k < 9; k++) B(rand(1.5, 3), 0.06, 0.2, rand(-6.5, 6.5), rand(1.2, 3), BARRICADE_Z + 1.75, pick(['#6b5a42', '#7a684e', '#574733']), rand(-0.2, 0.2), rand(-0.1, 0.1), rand(-0.9, 0.9));
  for (const [x, a] of [[-1.2, 0.3], [6.6, -0.5]]) { const n = L.length; B(1.4, 0.9, 0.5, 0, 0, 0, '#5a4128'); for (let k = 0; k < 3; k++) B(1.24, 0.24, 0.03, 0, -0.28 + k * 0.28, 0.26, '#6a4c2e'); for (let i = n; i < L.length; i++) L[i][0] = tf(L[i][0], x, 3.45, BARRICADE_Z + 0.4, 0.2, a, 0.25); } // chests of drawers
  for (let k = 0; k < 3; k++) { const x = -6 + k * 5.6; for (const [rx, rz] of [[0, 0.8], [0, -0.8], [0.8, 0]]) B(0.11, 1.9, 0.11, x, 0.72, BARRICADE_Z + 2.75, '#453a31', rx, 0.4 * k, rz); } // steel beams welded into tank traps
  return mergeColored(L);
}
function bcSigns(G) { // shop signs, a street sign and posters
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const c = cv.getContext('2d'); [['#2c3a33', '#c9b98a', 'BÄCKEREI'], ['#4a2a22', '#cbbd98', 'ZIGARREN'], ['#c5bca2', '#2b2a28', 'APOTHEKE'], ['#26324a', '#d9d5c6', 'Alt-Moabit']].forEach(([a, b, t], i) => { c.fillStyle = a; c.fillRect(0, i * 64, 512, 64); c.fillStyle = b; c.font = (i === 3 ? '46px' : 'bold 46px') + ' Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 256, i * 64 + 34); });
  c.fillStyle = '#8f856d'; c.fillRect(0, 256, 1024, 256); [['#b5a884', 'KINO', 'Heute geschlossen'], ['#7c3a2c', 'KONZERT', 'im Tiergarten'], ['#a9a58f', 'ACHTUNG', 'Luftschutzraum'], ['#3d4f55', 'ZIRKUS', 'jeden Sonntag'], ['#b59a62', 'SEIFE', 'nur auf Marken'], ['#8d8d7c', 'GESUCHT', 'Wohnung, 1 Zimmer']].forEach(([a, t, u], i) => { c.save(); c.translate(85 + i * 170, 384); c.rotate((i % 3 - 1) * 0.025); c.fillStyle = a; c.fillRect(-72, -108, 144, 216); c.fillStyle = i % 2 ? '#e0d8c0' : '#26231f'; c.font = 'bold 27px Georgia, serif'; c.fillText(t, 0, -62); c.font = '15px Georgia, serif'; c.fillText(u, 0, 78); c.beginPath(); c.arc(0, 8, 34, 0, 7); c.globalAlpha = 0.5; c.fill(); c.restore(); });
  for (let k = 0; k < 260; k++) { c.fillStyle = `rgba(48,40,32,${Math.random() * 0.45})`; c.beginPath(); c.arc(Math.random() * 1024, Math.random() * 512, Math.random() * 13, 0, 7); c.fill(); }
  const P = [], uv = (g, x0, x1, y0, y1) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, x0 + (x1 - x0) * u.getX(i), y0 + (y1 - y0) * u.getY(i)); return g; }, L = [], { B, C } = bcTools(L);
  const sign = (i, x, y, z, w) => { P.push(tf(uv(new THREE.PlaneGeometry(w, w / 8), 0, 0.5, 1 - (i + 1) / 8, 1 - i / 8), x, y, z, 0, x < 0 ? Math.PI / 2 : -Math.PI / 2, i % 2 ? 0.05 : 0)); B(0.08, w / 8 + 0.12, w + 0.12, x + Math.sign(x) * 0.06, y, z, '#3a332b', i % 2 ? (x < 0 ? -0.05 : 0.05) : 0); };
  sign(0, -7.8, 3.45, 16, 4.4); sign(1, 7.8, 3.45, 9, 4); sign(2, -7.8, 3.45, -46, 4.4); sign(3, 7.85, 2.7, 20.4, 1.8); sign(3, -7.85, 2.75, -93.4, 1.8);
  for (const [x, z] of [[7.1, 32.5], [-7.1, -11.5]]) { P.push(tf(uv(new THREE.CylinderGeometry(0.58, 0.58, 2.2, 20, 1, true), 0, 1, 0, 0.5), x, 1.55, z)); C(0.64, 0.66, 0.45, x, 0.22, z, '#6b6558', 'y', 18); C(0.64, 0.6, 0.18, x, 2.72, z, '#5b5a4c', 'y', 18); C(0.06, 0.62, 0.42, x, 3.0, z, '#4b4f45', 'y', 18); cellsRect(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 1); } // advertising pillars
  const t = new THREE.CanvasTexture(cv), uvs = []; for (const g of P) { const f = g.index ? g.toNonIndexed() : g; uvs.push(...f.attributes.uv.array); } const g = mergeGeos(P); if (g.attributes.position.count * 2 === uvs.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t })); m.userData.painted = true; G.add(m); return L;
}
function bcStreet(G) {
  const L = bcSigns(G), { B, C } = bcTools(L);
  bcPut(L, bcCar(), 6, 0, -16, 0.2); bcPut(L, bcTram(8.5, 2.7, 2.75, true), -3.6, 0, -207, Math.PI / 2 + 0.06); bcPut(L, bcCar(), 4, 0, -241, 0.5);
  // white bed sheets hung out of the windows by people who have had enough
  for (const [x, z, y] of [[-7.62, 28, 6.4], [7.62, 14.5, 9.6], [7.62, -22, 6.3], [-7.62, -27, 9.7], [-7.62, -57, 6.2], [7.62, -66, 9.8], [-7.62, -81, 9.6]]) { const g = new THREE.PlaneGeometry(1.15, 2, 5, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.09 * Math.sin(p.getX(i) * 7 + p.getY(i) * 1.5) + 0.05 * (1 - p.getY(i))); g.computeVertexNormals(); L.push([tf(g, x, y, z, 0, x < 0 ? Math.PI / 2 : -Math.PI / 2, rand(-0.05, 0.05)), '#cfcabb']); L.push([tf(g.clone(), x - Math.sign(x) * 0.012, y, z, 0, x < 0 ? -Math.PI / 2 : Math.PI / 2, 0, -1, 1, 1).scale(1, 1, 1), '#c5c0b0']); }
  // the yards behind the flats: dustbins, a carpet rail, crates, washing left on the line
  for (const [x, z] of [[33.2, 20], [33.3, 19.2], [24.8, -8.5], [33.3, -50], [24.7, -80]]) { C(0.27, 0.24, 0.8, x, 0.4, z, '#62645c', 'y', 14); C(0.29, 0.29, 0.06, x, 0.83, z, '#53554e', 'y', 14); for (let k = 0; k < 3; k++) C(0.28, 0.28, 0.02, x, 0.2 + k * 0.22, z, '#4b4d46', 'y', 14); }
  for (const z of [6, -44]) { for (const e of [-1, 1]) C(0.05, 0.05, 2.1, 33 + 0, 1.05, z + e * 1.2, '#4a4038'); C(0.045, 0.045, 2.5, 33, 2.08, z, '#4a4038', 'z'); B(0.03, 1.5, 1.5, 33, 1.32, z + 0.2, '#5b2f27'); }
  for (const z of [-12.5, -54]) { C(0.01, 0.01, 10, 29, 3.1, z, '#26231f', 'x', 4); for (let k = 0; k < 6; k++) if (k !== 3) B(0.8, rand(0.7, 1.2), 0.02, 25.4 + k * 1.4, 2.6, z, pick(['#b5b0a0', '#8f9aa0', '#7f6a5a', '#a8a392']), rand(-0.12, 0.12)); }
  // the bridge: arches, a parapet with caps, lamp posts, the torn edge of the hole
  const S = [], X = BRIDGE_X + 1.2, arch = (z0, z1, sx) => { const sh = new THREE.Shape(); sh.moveTo(z0, -0.02); sh.lineTo(z1, -0.02); sh.lineTo(z1, -2.9); const m = (z0 + z1) / 2, r = (z1 - z0) / 2 - 0.25; sh.lineTo(m + r, -2.9); for (let k = 0; k <= 14; k++) { const a = k / 14 * Math.PI; sh.lineTo(m + Math.cos(a) * r, -2.5 + Math.sin(a) * 1.55); } sh.lineTo(m - r, -2.9); sh.lineTo(z0, -2.9); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: false }).rotateY(-Math.PI / 2); g.translate(sx > 0 ? X + 0.12 : -X + 0.33, 0, 0); S.push(g); };
  for (const sx of [-1, 1]) for (const [a, b] of [[-202, -190], [-223, -208], [-244, -229], [-262, -250]]) if (!(sx < 0 && a === -223)) arch(a, b, sx); for (const z of [-205, -226, -247]) for (const sx of [-1, 1]) S.push(tf(new THREE.CylinderGeometry(1.1, 1.3, 3, 12), sx * (X + 0.1), -1.5, z)); // rounded piers
  for (const sx of [-1, 1]) { for (let z = -190.4; z > -261.5; z -= 1.5) if (sx > 0 || z < -222.4 || z > -213) S.push(tf(new THREE.BoxGeometry(0.76, 0.12, 1.46), sx * (BRIDGE_X + 0.6), 1.05, z, 0, 0, rand(-0.02, 0.02))); for (let z = QUAY_Z - 4; z > FAR_QUAY_Z; z -= 14) S.push(tf(new THREE.BoxGeometry(0.95, 1.3, 0.95), sx * (BRIDGE_X + 0.6), 0.65, z)); }
  const m = new THREE.Mesh(mergeGeos(S), bcWallMat()); m.userData.painted = true; G.add(m);
  for (const sx of [-1, 1]) for (let z = QUAY_Z - 4, k = 0; z > FAR_QUAY_Z; z -= 14, k++) { const x = sx * (BRIDGE_X + 0.6), bad = gkHash(k, sx * 3) > 0.62, P = [], T = bcTools(P); T.C(0.09, 0.2, 0.5, 0, 0.25, 0, '#2d302c', 'y', 12); T.C(0.055, 0.08, 2.9, 0, 1.7, 0, '#2d302c'); if (!bad) { T.B(1.2, 0.05, 0.05, 0, 2.95, 0, '#2d302c'); for (const e of [-1, 1]) { T.C(0.13, 0.08, 0.3, e * 0.58, 3.14, 0, '#4f5654', 'y', 8); T.C(0.02, 0.16, 0.12, e * 0.58, 3.34, 0, '#2d302c', 'y', 8); } T.C(0.02, 0.1, 0.5, 0, 3.3, 0, '#2d302c'); } bcPut(L, P, x, 1.3, z, 0, bad ? 0.35 : 0, bad ? sx * 0.3 : 0); }
  bcRubble(L, 150, k => { const e = k % 3; return e === 0 ? [rand(-6, 1.6), rand(0.02, 0.2), -213.7 + rand(0, 0.9), rand(0.8, 2)] : e === 1 ? [rand(-6, 1.6), rand(0.02, 0.2), -222.3 - rand(0, 0.9), rand(0.8, 2)] : [1.8 + rand(0, 0.7), rand(0.02, 0.15), rand(-222, -214), rand(0.7, 1.6)]; });
  for (let k = 0; k < 26; k++) { const a = k % 2, x = rand(-5.8, 1.3); C(0.02, 0.02, rand(0.8, 2), x, -0.3 - rand(0, 0.3), a ? -214.4 : -221.6, '#3a2a22', 'z', 5); const g = L[L.length - 1]; g[0] = tf(g[0], 0, 0, 0); } for (const x of [-0.7, 0.7]) for (const [z, r] of [[-214.9, 0.25], [-221.1, -0.25]]) B(0.08, 0.1, 2.2, x, -0.2, z, '#4a3a30', r); // reinforcing rods, bent tram rails
  bcRubble(L, 200, () => { const a = rand(0, 6.28), r = Math.sqrt(Math.random()); return [-2.4 + Math.cos(a) * r * 4.4, -2.75 + (1 - r) * 0.9 + rand(0, 0.15), -218 + Math.sin(a) * r * 4.4, rand(1.2, 3)]; }); // what fell into the river
  // the big building: a base, pilasters, cornices, a doorway with steps
  const F = MINISTRY_Z, st = ['#7b7465', '#857d6d', '#6f685a'], c = () => pick(st); for (let x = -32.6; x <= 22.7; x += 3.2 * 3) { B(0.8, 17, 0.35, x, 15, F + 0.16, c()); B(1.05, 0.5, 0.5, x, 23, F + 0.22, c()); } for (const [y, d] of [[6.35, 0.7], [16.9, 0.5], [22.9, 1.0]]) for (let x = -32; x < 23; x += 2) if (gkHash(x, y) > 0.1) B(2.02, 0.35, d, x, y, F + d / 2 - 0.05, c());
  for (let y = 4.4; y < 22; y += 3.6) for (let x = -31; x < 22; x += 3.2) { if (gkHash(x, y) > 0.15) B(1.75, 0.18, 0.4, x, y - 1.12, F + 0.16, c()); if (gkHash(y, x) > 0.2) B(1.75, 0.24, 0.3, x, y + 1.15, F + 0.14, c()); }
  for (const e of [-1, 1]) { C(0.42, 0.48, 4.4, -5 + e * 2.7, 2.2, F + 1.1, c(), 'y', 16); B(1.15, 0.4, 1.15, -5 + e * 2.7, 4.5, F + 1.1, c()); } B(7.4, 0.8, 1.9, -5, 5.1, F + 0.9, c()); for (let k = 0; k < 3; k++) B(7 + k * 0.7, 0.16, 0.5, -5, 0.4 - k * 0.15, F + 0.8 + k * 0.45, c()); for (const e of [-1, 1]) B(1.0, 3.2, 0.1, -5 + e * 1.4, 1.75, F + 0.72, '#3e2f22', 0, e * 0.5);
  bcRubble(L, 260, () => { const x = rand(-34, 24), h = 0.5 + 0.5 * Math.sin(x * 0.6); return [x, rand(0, 0.35) * h, F + 0.4 + Math.pow(Math.random(), 2) * 2.4, rand(0.7, 2)]; });
  bcAdd(G, L);
  // fires inside the big building, behind its windows (only after dark)
  const Q = []; for (const [x, y] of BC_FIRES) Q.push(tf(new THREE.PlaneGeometry(1.25, 1.95), x, y, F + 0.13)); bcFireM = new THREE.Mesh(mergeGeos(Q), new THREE.MeshBasicMaterial({ color: '#ff8a34', fog: false })); bcFireM.userData.painted = true; bcFireM.visible = false; G.add(bcFireM);
  for (const [x, y] of BC_FIRES) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: '#ff6a22', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5, fog: false })); s.position.set(x, y + 0.8, F + 0.9); s.visible = false; G.add(s); bcFireS.push(s); }
}
const bcRuin = () => { const L = []; bcRubble(L, 380, () => [rand(-7.8, 7.8), Math.pow(Math.random(), 2) * 0.5, BARRICADE_Z + rand(-2.4, 2.4), rand(0.9, 2.6)]); const T = bcTram(7, 2.7, 2.5, true); T.forEach(([g, c], i) => { if (i % 3 === 0) L.push([tf(g, -7.2 + (i % 2) * 14.4, 0.1, BARRICADE_Z - 0.5, -Math.PI / 2 + 0.3, 1.45, 0.2, 0.5, 0.5, 0.5), c]); }); return mergeColored(L); };

/* ---------- The Spree: a dark mirror for the burning windows, the fires, the flares, the bridge and the houses ---------- */
let bcWaterM = null;
function bcWater() {
  if (!bcSea || !mlSky) return;
  if (!bcWaterM) bcWaterM = new THREE.ShaderMaterial({ uniforms: Object.assign({ night: { value: 0 }, win: { value: BC_FIRES.map(([x, y]) => new THREE.Vector3(x, y, MINISTRY_Z)) } }, mlU), vertexShader: 'varying vec3 w; void main() { vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `
    varying vec3 w; uniform sampler2D cl, mlGrain; uniform vec3 win[8]; uniform vec3 s, zen, glow, disc, cloudC, mlEye, mlSunC, mlSkyC, mlFlP, mlFlC; uniform float t, stars, mlExp, mlHazeD, mlFlW, night; ${ML_TONE}${ML_SKY}
    float g(vec2 q) { return texture2D(mlGrain, q).r; }
    vec3 lamp(vec3 r, vec3 at, vec3 c, float wide) { vec3 v = r - normalize(at - w); v.y *= .30; float k = dot(v, v) / wide; return c * (2.4 / (1. + k * k * 60000.) + .30 / (1. + k * 60. + k * k * 2000.)); }
    void main() {
      vec3 e = mlEye - w; float d = length(e); e /= d; vec2 q = w.xz; float T = t * .02;
      vec2 a = 1.3 * (vec2(g(q * vec2(.10, .17) + vec2(T, 0.)), g(q * vec2(.12, .16) + .71 - vec2(T * .8, 0.))) - .73) + (d < 110. ? .9 * (vec2(g(q * .5 - T * 2.), g(q * .5 + .2 + T * 2.)) - .73) : vec2(0.));
      float calm = .9 / (1. + d * .006); vec3 n = normalize(vec3(a.x * .20 * calm, 1., a.y * .26 * calm)), r = reflect(-e, n); r.y = abs(r.y) + .004; r = normalize(r);
      vec3 sk = mlSkyAt(r), wall = mlHaze(r, s) * .22 + (mlSkyC * .5 + mlSunC * .08) * vec3(.13, .115, .095);
      float zw = r.z < 0. ? ${MINISTRY_Z}. : -166., k = (zw - w.z) / r.z; vec3 h = w + r * k; float x = h.x, top = r.z < 0. ? (x > -33. && x < 23. ? 24. : x > -74. && x < -34. ? 15. : x > 23. ? 0. : 9. + 4. * step(.5, fract(x * .031))) : (abs(x) > 24. && abs(x) < 56. ? 16. : abs(x) < 8.2 ? 0. : 13. + 4. * step(.5, fract(x * .043)));
      float house = smoothstep(top + .6, top - .6, h.y); vec2 cell = vec2((x + 32.6) / 3.2, (h.y - 2.6) / 3.6), f = abs(fract(cell) - .5); wall *= mix(1., .35, step(f.x, .2) * step(f.y, .28)); sk = mix(sk, wall, house); // the houses on the bank stand in it, with their black windows
      float side = abs(w.x) > 7.2 ? sign(w.x) * 7.2 : 99.; if (side < 90. && r.x * side < 0.) { float u = (side - w.x) / r.x; vec3 b = w + r * u; if (b.z < -190. && b.z > -262. && b.y < 1.1) { float m = b.z > -202. ? -196. : b.z > -223. ? -215.5 : b.z > -244. ? -236.5 : -256., hw = m == -215.5 || m == -236.5 ? 7.2 : 5.8, o = 1. - pow((b.z - m) / hw, 2.); float in_ = o > 0. ? step(b.y, -2.5 + 1.55 * sqrt(o)) : 0.; sk = mix((mlSkyC * .4 + mlSunC * .12 + (mlFlW < 100. ? mlFlC * .05 : vec3(0.))) * vec3(.22, .14, .10), vec3(.002), in_); } } // the bridge and its arches
      if (abs(w.x) < 7.2) sk *= .25;
      for (int i = 0; i < 8; i++) if (night > .5) sk += lamp(r, win[i], vec3(1., .36, .09) * .30 * (.8 + .2 * sin(t * (5. + float(i)) + float(i) * 2.)), .7);
      if (night > .5) { sk += lamp(r, vec3(-30., 2.4, -178.), vec3(1., .36, .09) * .55, 1.2) + lamp(r, vec3(26., 2.4, -268.), vec3(1., .36, .09) * .55, 1.2) + lamp(r, vec3(-3.6, 4., -207.), vec3(1., .38, .10) * .7, 1.4); }
      if (mlFlW > 100.) sk += lamp(r, mlFlP, mlFlC, 2.); sk += lamp(r, w + s * 100., mlSunC * .35, 1.6);
      float fr = .06 + .94 * pow(1. - max(dot(e, n), 0.), 4.); vec3 deep = (mlSkyC + mlSunC * .2) * vec3(.040, .048, .040), c = mix(deep, sk, fr); c += (mlSkyC + mlSunC * .3) * .03 * smoothstep(.84, .92, g(q * .33 + vec2(T, 0.))) * step(d, 90.); // scraps afloat
      c = mix(mlHaze(-e, s), c * mlExp, exp(-pow(d * mlHazeD, 1.5))); gl_FragColor = vec4(mlTone(c), 1.);
    }` });
  const su = mlSky.material.uniforms; for (const k of ['cl', 's', 'zen', 'glow', 'disc', 'cloudC', 'stars', 't', 'beB']) bcWaterM.uniforms[k] = su[k]; bcWaterM.uniforms.night.value = bcNight ? 1 : 0; bcSea.material = bcWaterM; bcSea.renderOrder = 0.9; bcSea.userData.painted = true;
}

/* ---------- Sunbeams in the dusty air of the flats ---------- */
let bcBeams = null, bcKey = '';
function bcMakeBeams() {
  const P = [], C = [], d = V().copy(ML_SUN).negate(), quad = (a, b, da, db) => { const A2 = a.clone().addScaledVector(d, da), B2 = b.clone().addScaledVector(d, db); for (const [p, k] of [[a, 1], [b, 1], [A2, 0], [b, 1], [B2, 0], [A2, 0]]) { P.push(p.x, p.y, p.z); C.push(k, k, k); } }, far = p => Math.min(p.y / -d.y, 6);
  if (!bcNight && d.x < -0.05) for (const [z, lo, hi, w] of [...BC_WIN.map(z => [z, 1, 2.35, 0.66]), [HOUSE_DOOR, 0.1, 2.35, 1.05], [HOUSE_EXIT, 0.1, 2.35, 1.05]]) for (let u = -w; u <= w; u += w / 3) if (mlLit(-7.4, 1.9, z + u)) { const a = V(-8.42, lo, z + u), b = V(-8.42, hi, z + u); quad(a, b, far(a), far(b)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  if (bcBeams) { bcBeams.geometry.dispose(); bcBeams.geometry = g; } else { bcBeams = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); bcBeams.userData.painted = true; bcBeams.frustumCulled = false; bcBeams.renderOrder = 950; pushGroup.add(bcBeams); }
}

/* ---------- Every frame in Part 2 ---------- */
let bcT = 0, bcOrderT = 0, bcFlash = 0, bcFlashT = 2, bcShade = null; const bcFlat = new THREE.Matrix4(), bcIn = (x, z) => x < -8.3 && x > -20.5 && z < -95 && z > -139;
function bcLight(dt) { // before the shadows and the picture
  const p = mlPlace, u = mlU, s = p.set, e = camera.position; bcT += dt; if (!bcPlan && pushBuilt) bcRoomLight(); u.shRoom.value = bcPlan; u.shOn.value = !bcNight && bcPlan && e.z < -40 && e.z > -175 ? 1 : 0;
  u.mlHzD.value.copy(bcNight ? BC_GLOW : ML_SUN); u.mlHzD.value.y = 0; u.mlHzD.value.normalize(); if (!bcNight) s.brightness = BT.brightness * (bcIn(e.x, e.z) ? BT.rooms : 1);
  for (const g of bcSmokes) { g.material.color.set(bcNight ? '#2a1a14' : '#a08c74'); g.material.opacity = bcNight ? 0.3 : 0.2; }
  if (bcReich) bcReich.material.color.set(bcNight ? '#0d0807' : '#6b5c4c');
  // guns beyond the horizon light the smoke at night
  beBang.value.forEach((v, i) => { if (i > 1) v.w = 0; }); if (bcNight) { if ((bcFlashT -= dt) <= 0) { bcFlashT = rand(0.5, 3.2); const a = rand(-1.9, 1.3), v = beBang.value[Math.random() < 0.5 ? 0 : 1]; v.set(Math.sin(a), 0.10, -Math.cos(a), rand(0.25, 0.75) * BT.guns); } } for (let i = 0; i < 2; i++) beBang.value[i].w = bcNight ? beBang.value[i].w * Math.exp(-dt * 6) : 0;
  if (bcFireM) { bcFireM.visible = bcNight; const k = 0.82 + 0.10 * Math.sin(bcT * 9) + 0.08 * Math.sin(bcT * 14.3); bcFireM.material.color.setRGB(1 * k, 0.50 * k, 0.16 * k); bcFireS.forEach((m, i) => { m.visible = bcNight; const f = 0.75 + 0.18 * Math.sin(bcT * (7 + i) + i * 2) + 0.07 * Math.sin(bcT * 19 + i); m.material.opacity = 0.42 * f; m.scale.set(3.6 * f, 4.6 * f, 1); }); }
  if (bcBeams) { bcBeams.visible = !bcNight && BT.beams > 0 && bcIn(e.x, e.z); const k = 0.14 * BT.beams; bcBeams.material.color.setRGB(k, k * 0.74, k * 0.46); }
  bcHoles.forEach((m, i) => { m.visible = WALLS[i].open; });
}
function bcAfter() { // after the shadows have been drawn
  if (mlKey !== bcKey) { bcKey = mlKey; bcMakeBeams(); }
  if (--bcOrderT < 0) { bcOrderT = 15; for (const L of dressLods) if (mlOurs(L)) { L.near.forEach(snFar); L.far.forEach(snFar); } for (const o of pushGroup.children) if (o.isMesh && !o.material.transparent) { snFar(o); if (o.geometry.boundingSphere && o.geometry.boundingSphere.radius > 150) o.renderOrder = 0.95; } }
  // the tanks' shadows: their own shape laid flat on the street
  if (!bcShade) { const m = new THREE.MeshBasicMaterial({ color: '#0b0806', transparent: true, opacity: 0.55, depthFunc: THREE.LessDepth, fog: false }); bcShade = [lead, tank, wreck].flatMap(t => [t.hull, t.turret].map(o => { const s = new THREE.Mesh(o.geometry, m); s.matrixAutoUpdate = false; s.frustumCulled = false; s.userData.painted = true; s.renderOrder = 1; pushGroup.add(s); return { s, o, t }; })); }
  const S = ML_SUN; bcFlat.set(1, -S.x / S.y, 0, 0.03 * S.x / S.y, 0, 0.0004, 0, 0.03, 0, -S.z / S.y, 1, 0.03 * S.z / S.y, 0, 0, 0, 1);
  for (const { s, o, t } of bcShade) { s.visible = t.g.visible && !bcNight && !!mlLit(t.x, 1.4, t.z); if (!s.visible) continue; s.geometry = o.geometry; o.updateWorldMatrix(true, false); s.matrix.multiplyMatrices(bcFlat, o.matrixWorld); s.matrixWorldNeedsUpdate = true; }
}
