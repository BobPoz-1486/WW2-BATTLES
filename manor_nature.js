/* =====================================================================
   WIND, UNEVEN GRASS AND DIRT at Brécourt Manor (works together with the light in manor_light.js).
   One wind blows over the whole map: gusts cross the fields and move grass, bushes and trees as they pass.
   It is all worked out by the graphics chip while drawing, so nothing is rebuilt. Settings are in CONFIG.manor.nature.
   ===================================================================== */
const NT = CB.nature; NT.live = NT.on && CB.light.on;
const NT_LEAFY = { tuft: 1, bush: 2, crown: 2, bush_far: 2 }, NT_EARTH = { mound: 1, mound_far: 1, bank: 1, bank_far: 1 }; // pieces that sway, and pieces made of earth
const ntGust = `
  float mlGust(vec2 p) { float a = dot(p, vec2(.83, .55)) - mlTime * 3.6, b = dot(p, vec2(-.55, .83)); return smoothstep(.15, 1., .5 + .5 * sin(a * .21 + 1.4 * sin(b * .08))) * (.65 + .35 * sin(a * .067 + b * .05)); } // 0 calm .. 1 gust, moving at 3.6 m/s`;
const ntSwayHead = `uniform float mlOn, mlTime, mlWind, mlSway; uniform vec3 mlFeet;${ntGust}`;
const ntSway = `
    if (mlSway > .5 && mlOn > .5 && mlOn < 1.5) {
      vec3 off = vec3(0.); float gust = mlGust(vMlP.xz) * mlWind;
      if (mlSway < 1.5) { // grass: the tips bend, the roots stay
        float h = max(transformed.y, 0.), w = h * h;
        off = vec3(.83, -.35, .55) * w * (.12 * mlWind + 1.1 * gust) + vec3(.55, 0., -.83) * w * .22 * mlWind * sin(mlTime * 4.6 + vMlP.x * 2.3 + vMlP.z * 1.7);
        vec2 d = vMlP.xz - mlFeet.xz; float q = 1. - smoothstep(.2, .85, length(d)); off += vec3(normalize(d + .001) * .7, -.55).xzy * q * h;  // it gives way round your feet
      } else off = vec3(.83, 0., .55) * (.10 * gust) + (.010 * mlWind + .035 * gust) * vec3(sin(mlTime * 3.1 + vMlP.x * 3.7 + vMlP.z * 2.1), sin(mlTime * 4.3 + vMlP.z * 4.1 + vMlP.y * 2.7), cos(mlTime * 2.7 + vMlP.y * 3.9 + vMlP.x));
      mvPosition.xyz += mat3(viewMatrix) * off; gl_Position = projectionMatrix * mvPosition;
    }`;
// the fields: dry straw, darker lush patches, thin spots where earth shows, and a sheen where a gust passes
const ntGround = NT.live ? `
    { float p1 = texture2D(earthMap, vGr / 43. + .37).r, p2 = mid, u = p1 * .6 + p2 * .4, fine = texture2D(map, vGr / .9).r;
      a = mix(a, vec3(.47, .43, .25) * (.6 + .55 * g), ${NT.patchy.toFixed(2)} * .62 * leaf * smoothstep(.73, .86, u));
      a = mix(a, a * vec3(.78, .85, .74), ${NT.patchy.toFixed(2)} * leaf * smoothstep(.75, .58, u));
      a = mix(a, earthC * .9, ${NT.patchy.toFixed(2)} * .75 * leaf * smoothstep(.83, .92, p2 * .55 + e * .45));
      a *= mix(1., .55 + .62 * fine, exp(-dist * .07)); a *= 1. + .16 * leaf * mlWind * mlGust(vMlP.xz); }` : '';
// earth banks: crumbs and lumps instead of one flat brown, with grass and dust on top
const ntEarth = NT.live ? `
    if (mlMuck > .5) {
      vec3 w = abs(n); vec2 q = w.y > max(w.x, w.z) ? vMlP.xz : w.x > w.z ? vMlP.zy : vMlP.xy;                       // look at the picture square on, so it never smears
      float t1 = texture2D(mlGrain, q * .27).r, t2 = texture2D(mlGrain, q * .93 + .3).r;
      a *= mix(1., (.25 + 1.0 * t1) * (.35 + .85 * t2), ${NT.dirt.toFixed(2)}); n = normalize(n + (t2 - .73) * 1.6 * vec3(1., -.6, -1.) + (t1 - .73) * vec3(-1.2, .5, 1.));
      a = mix(a, vec3(.33, .37, .18) * (.45 + .75 * t2), ${NT.dirt.toFixed(2)} * .7 * smoothstep(.55, .9, n.y) * smoothstep(.70, .80, t1));
    }` : '';
// walls: mud splashed up from the ground, streaks where rain runs down, plaster fallen off the stones; roofs: rows of slates, moss
const ntWallDirt = `
    { vec3 w = abs(n); vec2 q = w.y > max(w.x, w.z) ? vMlP.xz : vec2(w.x > w.z ? vMlP.z : vMlP.x, vUp); float t1 = texture2D(mlGrain, q / 7.).r, t2 = texture2D(mlGrain, q / 1.3).r, much = ${NT.dirt.toFixed(2)}; vec3 was = a;
      if (n.y > .3 && vUp > 2.) { vec2 s = vec2(q.x * 2.4 + .5 * floor(vUp * 4.), vUp * 4.); float one = mlHash(vec3(floor(s), 1.)), line = smoothstep(0., .16, fract(s.y)) * (.8 + .2 * smoothstep(0., .1, fract(s.x)));
        a *= (.75 + .5 * one) * mix(.6, 1., line) * vec3(1.02, 1., .94); a = mix(a, vec3(.36, .37, .18) * (.5 + .7 * t2), .75 * smoothstep(.74, .88, t1)); }
      else if (max(abs(vMlP.x), -vMlP.z - 20.) > 80.) { // the farm's walls
        float run = texture2D(mlGrain, vec2(q.x * .17, vUp * .022)).r, p = texture2D(mlGrain, q / 16. + .4).r * .75 + t2 * .25, bare = smoothstep(.80, .815, p) * step(.4, a.r);
        vec2 s = vec2(q.x * 2.2 + .5 * floor(vUp * 3.6), vUp * 3.6), f = fract(s); vec3 stone = vec3(.44, .39, .32) * (.65 + .6 * mlHash(vec3(floor(s), 3.))) * mix(.55, 1., smoothstep(0., .14, min(f.x, f.y)));
        a *= mix(1., .80, smoothstep(.72, .90, run)) * (.50 + .42 * t1 + .25 * t2) * mix(vec3(1.), vec3(1.04, .99, .88), t1); a = mix(a, stone, bare); }
      else a *= .50 + .65 * t2; // sandbags and boxes
      a = mix(a, vec3(.27, .22, .15) * (.5 + .7 * t2), .62 * smoothstep(1.1, 0., vUp + (t1 - .73) * 4.)); a = mix(was, a, much); }`;
function ntBag() { // a filled sack instead of a box (a little bigger, so neighbours touch; the cover it gives is unchanged)
  if (!NT.live) return new THREE.BoxGeometry(0.85, 0.38, 0.5);
  const g = new THREE.BoxGeometry(2, 2, 2, 4, 3, 2), p = g.attributes.position, sag = rand(0.9, 1.1);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.pow(Math.pow(Math.abs(x), 4) + Math.pow(Math.abs(y), 3) + Math.pow(Math.abs(z), 3), -0.27); p.setXYZ(i, x * k * 0.56, y * k * 0.215 * (1 - 0.18 * x * x * k), z * k * 0.30 * sag); }
  g.computeVertexNormals(); return g;
}
let ntWall = null;
function ntWallMat() {
  if (ntWall) return ntWall; ntWall = new THREE.MeshLambertMaterial({ vertexColors: true });
  ntWall.onBeforeCompile = function (sh) { mlPatch(sh, false, this); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float up; varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = up;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('/*WALLS*/', ntWallDirt); };
  return ntWall;
}
function ntBuildings(geo) { // called before the shapes are lifted onto the hills: every corner remembers its height above the ground
  const p = geo.attributes.position, up = new Float32Array(p.count); for (let i = 0; i < p.count; i++) up[i] = p.getY(i); geo.setAttribute('up', new THREE.BufferAttribute(up, 1));
  const m = new THREE.Mesh(liftGeo(geo), ntWallMat()); m.userData.painted = true; return m;
}

/* ---------- Long grass: bent blades of different lengths, growing in clumps ---------- */
function ntTuftGeo() {
  const P = [], C = [], NR = [], low = [0.15, 0.20, 0.09], mid = [0.31, 0.39, 0.18], tip = [0.47, 0.52, 0.27];
  for (let k = 0; k < 8; k++) {
    const r1 = mgHash(k, 1), r2 = mgHash(k, 2), r3 = mgHash(k, 3), a = k * 2.4 + r1, r = 0.03 + r2 * 0.16, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.16 + r3 * r3 * 0.42, lean = (0.12 + r1 * 0.5) * h, w = 0.008 + r2 * 0.006, b = a + r3 * 2, px = -Math.sin(b), pz = Math.cos(b);
    const at = (t, s) => [x + Math.cos(a) * lean * t * t + px * w * s, -0.05 + (h + 0.05) * t, z + Math.sin(a) * lean * t * t + pz * w * s], v = (q, c) => { P.push(...q); C.push(...c); NR.push(0, 1, 0); };
    const A = at(0, -1), B = at(0, 1), D = at(0.55, -0.8), F = at(0.55, 0.8), T = at(1, 0); v(A, low); v(B, low); v(D, mid); v(D, mid); v(B, low); v(F, mid); v(D, mid); v(F, mid); v(T, tip);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NR, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
function ntTufts() {
  const n = Math.round(NT.grass * DETAIL), mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.userData.piece = 'tuft';
  const m = new THREE.InstancedMesh(ntTuftGeo(), mat, n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); return m;
}
const ntPatch = (x, z, s) => { x /= s; z /= s; const i = Math.floor(x), j = Math.floor(z), u = smooth01(x - i), v = smooth01(z - j); return (mgHash(i, j) * (1 - u) + mgHash(i + 1, j) * u) * (1 - v) + (mgHash(i, j + 1) * (1 - u) + mgHash(i + 1, j + 1) * u) * v; };
const ntC = new THREE.Color();
function ntPlant(x0, z0) { // from your feet outward: thick here, thin there, some of it dry
  mgT.x = x0; mgT.z = z0; const t = MG.tufts, max = Math.round(t.instanceMatrix.count * (quality.level === 'high' ? 1 : quality.level === 'medium' ? 0.75 : 0.5)), R = 23, cell = 0.72, i0 = Math.round(x0 / cell), j0 = Math.round(z0 / cell), W = Math.ceil(R / cell); let n = 0;
  for (let r = 0; r <= W && n < max; r++) for (let j = -r; j <= r && n < max; j++) for (let i = -r; i <= r && n < max; i += Math.abs(j) === r ? 1 : Math.max(1, 2 * r)) {
    const a = i0 + i, b = j0 + j, h1 = mgHash(a, b), h2 = mgHash(b, a + 9), x = (a + h1) * cell, z = (b + h2) * cell, q = Math.hypot(x - x0, z - z0); if (q > R) continue;
    const clump = ntPatch(x, z, 2.6) * 0.65 + ntPatch(x + 40, z, 9) * 0.35; if (mgHash(a + 5, b) > smooth01((clump - 0.18) / 0.45) + 1 - NT.patchy || mgAt(MG.dirt, x, z) > 0.4 || gridAt(x, z)) continue;
    const s = (0.55 + h2 * 0.5 + clump * 0.75) * smooth01((R - q) / 6 + 0.1); manorN(x, z, mgT.N); mgT.T.setFromUnitVectors(mgT.up, mgT.N); mgT.Q.setFromAxisAngle(mgT.up, h1 * 40).premultiply(mgT.T);
    const dry = smooth01((ntPatch(x, z + 70, 6) - 0.5) * 3 + (h2 - 0.6)) * NT.patchy, k = 0.82 + mgHash(a, b + 3) * 0.36; ntC.setRGB(k * (1 + dry * 0.55), k * (1 + dry * 0.12), k * (1 + dry * 0.3)); t.setColorAt(n, ntC);
    t.setMatrixAt(n++, mgT.M.compose(mgT.P.set(x, manorH(x, z), z), mgT.Q, mgT.S.set(s * 1.25, s, s * 1.25)));
  }
  t.count = n; t.instanceMatrix.needsUpdate = t.instanceColor.needsUpdate = true;
}
