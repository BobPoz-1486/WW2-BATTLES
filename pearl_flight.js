/* =====================================================================
   THE FIGHTER PILOT PART (upgrade step 5). A P-40 cockpit with sunlight
   and shadow moving over it, sharp green mountains, cane and pineapple
   fields on red earth, airfields with burning planes, and surf on the reef.
   Only the look changes: flying, guns, planes and scoring stay the same.
   Settings are in CONFIG.flight.
   ===================================================================== */

/* ---------- The land, painted dot by dot ---------- */
const FL_X0 = -12000, FL_Z0 = -11000, FL_W = 22000, FL_D = 16000;
function flMap() { // a picture of the whole island: which way the ground faces, how high it is, and gullies
  const w = plTouch ? 660 : 880, h = plTouch ? 480 : 640, H = new Float32Array(w * h), px = new Uint8Array(w * h * 4), dx = FL_W / w, dz = FL_D / h;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = FL_X0 + (i + 0.5) * dx, z = FL_Z0 + (j + 0.5) * dz, y = terrainHeight(x, z, true); H[j * w + i] = y - clamp((y - 70) / 130, 0, 1) * FL.ridges * (30 * Math.abs(Math.sin(z * 0.026 + x * 0.005 + Math.sin(x * 0.009) * 1.2)) + 16 * Math.abs(Math.sin(z * 0.047 - x * 0.021 + Math.sin(z * 0.011) * 1.5))); } // (small gullies are only painted: shade, not shape)
  const at = (i, j) => H[clamp(j, 0, h - 1) * w + clamp(i, 0, w - 1)];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4, c = at(i, j), sx = (at(i - 1, j) - at(i + 1, j)) / (2 * dx), sz = (at(i, j - 1) - at(i, j + 1)) / (2 * dz), l = Math.hypot(sx, 1, sz), m = (at(i - 4, j) + at(i + 4, j) + at(i, j - 4) + at(i, j + 4)) / 4;
    px[k] = clamp(sx / l * 0.5 + 0.5, 0, 1) * 255; px[k + 1] = clamp(sz / l * 0.5 + 0.5, 0, 1) * 255; px[k + 2] = clamp(c / 60, 0, 1) * 255; px[k + 3] = clamp(0.5 + (c - m) / 90, 0, 1) * 255; }
  const t = new THREE.DataTexture(px, w, h, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const FL_LAND = `{
      vec2 p = vPlP.xz; vec4 M = texture2D(flMap, (p - vec2(${FL_X0}., ${FL_Z0}.)) / vec2(${FL_W}., ${FL_D}.)); float H = vPlP.y, lo = M.z * 60., px = dist * .0012 * (1. + .22 / max(eye.y, .04));
      vec3 mn = vec3(M.x * 2. - 1., 0., M.y * 2. - 1.); mn.y = sqrt(max(.05, 1. - dot(mn.xz, mn.xz)));
      float g0 = texture2D(plGrain, p * .00031 + .17).r, g1 = texture2D(plGrain, p * .0021).r, n1 = smoothstep(.15, .02, px), n2 = smoothstep(12., 2., px);
      vec2 pa = mat2(.8, .6, -.6, .8) * p, pb = mat2(.39, .92, -.92, .39) * p; float g2 = texture2D(plGrain, pa * .0071 + .3).r, g3 = .5, g4 = .5; bool hi = plTaps > 2; if (hi && px < 14.) g2 = mix(g2, texture2D(plGrain, pb * .0187).r, .42 * smoothstep(14., 9., px)); if (px < 12.) g3 = mix(.5, texture2D(plGrain, pb * .071 + .6).r, n2 * .85); if (hi && px < .15) g4 = mix(texture2D(plGrain, pa * .61).r, texture2D(plGrain, pb * .37 + .2).r, .5); // (two turned layers, so the pattern never shows a repeat)
      float tex = (.74 + .52 * g2) * (1. + (g3 - .5) * .36 * n2) * (1. + (g4 - .5) * .7 * n1);
      vec3 grass = mix(vec3(.082, .125, .026), vec3(.215, .180, .070), smoothstep(.35, .72, g1 * .6 + g2 * .4)), earth = vec3(.235, .080, .034);
      a = grass * tex;
      // the two airfields: mown grass, a strip of rolled coral and wheel tracks
      vec2 f1 = p - vec2(-1500., -7400.), f2 = p - vec2(-900., -3700.); float big = step(length(f2), length(f1)); vec2 f = mix(f1, f2, big), af = abs(f); float field = smoothstep(270., 235., af.x) * smoothstep(720., 680., af.y);
      // fields of cane and pineapple between red dirt roads
      float plain = smoothstep(9., 13., lo) * smoothstep(58.5, 55., lo) * smoothstep(.955, .985, mn.y) * (1. - field), F = plain * smoothstep(.27, .33, g0 + (g1 - .5) * .10);
      if (F > .01) {
        vec2 q = mat2(.952, .306, -.306, .952) * p + (vec2(g1, g0) - .5) * 30.; q /= vec2(270., 165.); q.x += .5 * step(1., mod(floor(q.y), 2.)); vec2 c = floor(q), u = fract(q); float h1 = fract(sin(dot(c, vec2(12.71, 31.17))) * 437.58), h2 = fract(h1 * 57.31), ln = h2 < .5 ? u.x * 270. : u.y * 165., ac = h2 < .5 ? u.y * 165. : u.x * 270.;
        float row = mix(.5, .5 + .5 * sin(ln * 1.7 + (g3 - .5) * 2.), smoothstep(.9, .25, px)), wide = mix(.5, .5 + .5 * sin(ln * .16), .6 * smoothstep(9., 2., px));
        vec3 cane = mix(vec3(.070, .150, .022), vec3(.185, .230, .058), h2 * .6 + wide * .4) * (.72 + .56 * row) * (.85 + .3 * g2), young = mix(earth, vec3(.090, .185, .032), .30 + .5 * smoothstep(.35, .7, row) * (.6 + .8 * g2)), bare = earth * (.66 + .5 * row) * (.8 + .4 * g2) * (.8 + .5 * h2), pine = mix(earth * .9, vec3(.110, .150, .082), .45 + .45 * smoothstep(.3, .6, row));
        vec3 crop = h1 < .46 ? cane : h1 < .62 ? young : h1 < .80 ? bare : pine; crop *= 1. - .35 * (1. - smoothstep(.8, .8 + px, abs(fract(ac / 55.) - .5) * 55.)) * smoothstep(6., 1.5, px); crop *= 1. + (g4 - .5) * .7 * n1;
        vec2 e = min(u, 1. - u) * vec2(270., 165.); float d = min(e.x, e.y), rd = (1. - smoothstep(3., 3. + px, d)) * min(1., 5. / px); crop = mix(crop, crop * .55, (1. - smoothstep(3., 7. + px, d)) * n2 * .6); crop = mix(crop, earth * 1.35 * (.8 + .4 * g3), rd * .9);
        a = mix(a, crop, F);
      }
      // the mountains: thick forest, darker in the gullies, paler on the knife-edge ridges, bare rock and red scars where it is steep
      float mt = smoothstep(58., 130., H + (g2 - .5) * 40.), steep = 1. - mn.y; vec3 wood = mix(vec3(.022, .052, .014), vec3(.078, .130, .030), smoothstep(.25, .8, M.w + (g2 - .5) * .5)) * (.45 + 1.1 * g3 * n2 + .55 * (1. - n2)) * (1. + (g4 - .5) * .6 * n1);
      wood = mix(wood, vec3(.150, .150, .060) * (.7 + .6 * g2), smoothstep(.62, .85, M.w + (g1 - .5) * .3) * .45); wood = mix(wood, mix(vec3(.105, .088, .060), vec3(.190, .080, .040), step(.55, g1)) * (.6 + .8 * g2), smoothstep(.22, .40, steep + (g2 - .5) * .22) * .55); a = mix(a, wood, mt); a *= mix(1., .55 + .9 * M.w, mt);
      // beaches
      a = mix(vec3(.50, .43, .30) * (.85 + .3 * g3), a, smoothstep(3.5, 8., lo + (g2 - .5) * 5.));
      if (field > .01) {
        vec3 m = mix(vec3(.105, .135, .036), vec3(.200, .165, .070), smoothstep(.4, .7, g2)) * (.88 + .24 * g3) * (1. + (g4 - .5) * .6 * n1); m *= 1. + .10 * sin(f.x * .35) * smoothstep(5., 1., px);
        float run = smoothstep(26., 21., af.x + (g3 - .5) * 6.) * smoothstep(606., 598., af.y + (g3 - .5) * 9.), ap = big * smoothstep(38., 42., f.x) * smoothstep(172., 168., f.x) * smoothstep(446., 442., -f.y) * smoothstep(236., 232., f.y); vec3 coral = mix(vec3(.33, .275, .19), vec3(.27, .235, .19), big) * (.72 + .45 * g2) * (.85 + .3 * g3) * (1. + (g4 - .5) * .35 * n1);
        float tr = smoothstep(1.3, .3, abs(af.x - 2.) + (g3 - .5)) + .6 * smoothstep(1.5, .3, abs(abs(f.x + 6.) - 2.) + (g3 - .5)); coral *= 1. - .35 * min(1., tr) * smoothstep(4., .5, px); coral = mix(coral, m, smoothstep(.58, .76, g2) * .5 * smoothstep(5., 20., af.x));
        m = mix(m, coral, run); vec3 con = vec3(.255, .245, .22) * (.8 + .4 * g2) * (1. - .3 * (1. - smoothstep(.15, .15 + px, min(abs(fract(f.x / 7.5) - .5), abs(fract(f.y / 7.5) - .5)) * 7.5)) * smoothstep(3., .5, px)); con *= 1. - .75 * smoothstep(.52, .70, g1 + (g3 - .5) * .3); m = mix(m, con, ap); a = mix(a, m, field); }
      n = normalize(mn + vec3(g2 - .5, 0., g3 - .5) * mix(.18, .55, mt)); }`;
const flFordHook = function (sh) { // Ford Island: mown airfield grass and a natural shoreline instead of a ruler-straight edge
  plPatch(sh, true); const s = sh.fragmentShader, i = s.indexOf('{ // land:'), j = s.indexOf('\n    float nl =', i);
  sh.fragmentShader = s.slice(0, i) + `{ vec2 p = vPlP.xz, pa = mat2(.8, .6, -.6, .8) * p, pb = mat2(.39, .92, -.92, .39) * p; float px = dist * .0012 * (1. + .22 / max(eye.y, .04)), g1 = texture2D(plGrain, p * .0021).r, g2 = mix(texture2D(plGrain, pa * .0071 + .3).r, texture2D(plGrain, pb * .0187).r, .42), g3 = texture2D(plGrain, pb * .083).r, g4 = texture2D(plGrain, pa * .61).r, n1 = smoothstep(.15, .02, px);
      float e = min(min(p.x + 1450., 950. - p.x), p.y + 1175.) - 2. - 34. * smoothstep(.30, .75, texture2D(plGrain, p * .0043 + .1).r) - 9. * g3; if (e < 0.) discard;
      a = mix(a * vec3(.50, .56, .34), a * vec3(.95, .84, .50), smoothstep(.38, .66, g1 * .5 + g2 * .5)) * (.70 + .60 * g3) * (1. + (g4 - .5) * .7 * n1); a = mix(vec3(.30, .26, .18) * (.6 + .7 * g3), a, smoothstep(3., 9., e)); }` + s.slice(j);
};
const flLandHook = function (sh) {
  plPatch(sh, true); sh.uniforms.flMap = { value: flLandHook.map || (flLandHook.map = flMap()) }; const s = sh.fragmentShader, i = s.indexOf('{ // land:'), j = s.indexOf('\n    float nl =', i);
  sh.fragmentShader = (s.slice(0, i) + FL_LAND + s.slice(j)).replace('#include <common>', '#include <common>\nuniform sampler2D flMap;')
    .replace('float nl = dot(n, plSun)', 'float cloud = plTaps < 3 ? 1. : 1. - .60 * smoothstep(.50, .60, texture2D(plGrain, vPlP.xz * .00017 + plTime * vec2(.0007, .0002)).r) * smoothstep(300., 1500., dist); float nl = dot(n, plSun)').replace('smoothstep(0., .12, nl);', 'smoothstep(0., .12, nl) * cloud;'); // (the shadows of the clouds drift over the land)
};
/* surf: long lines of breakers rolling over the reef, and a pale green lagoon behind it (part of the water's own paint) */
const FL_SURF = `float wv1 = texture2D(rip, p * .0045 + .3).b, wv2 = texture2D(rip, p * .021 + vec2(t * .012, 0.)).b, wv3 = texture2D(rip, p * .11).b, sd = land * 1400. + (wv1 - .5) * 26.; float near2 = smoothstep(7000., 1500., dist);
      float out_ = smoothstep(-40., -26., sd) * smoothstep(-2., -20., sd), k1 = fract(sd / 9. - t * .055 + wv1 * 1.5), roll = smoothstep(.0, .12, k1) * smoothstep(.62, .12, k1) * smoothstep(.34, .60, wv2 + .25 * out_), wash = smoothstep(-5., -1., sd) * (.6 + .4 * sin(t * .5 + wv1 * 20.));
      float surf = sea * clamp(out_ * roll * (.6 + .8 * wv3) + wash * .8, 0., 1.); surf = mix(surf, sea * out_ * .42, 1. - near2); shine = mix(shine, plTone((plSunC * .5 + plSkyC) * vec3(.62, .68, .66) * plExp), surf * .92);`;

oahu.traverse(o => { if (FL.on && o.isMesh && o.geometry.type === 'PlaneGeometry') { const g = o.geometry; flGrid = { m: o, P: g.attributes.position, nx: g.parameters.widthSegments + 1, ny: g.parameters.heightSegments + 1 }; } });

/* ---------- Trees in clumps, along the roads and up the gullies ---------- */
function flTrees() {
  const N = Math.round(1200 * DETAIL * FL.trees), ico = (x, y, z, r, sy, c) => { const g = new THREE.IcosahedronGeometry(r, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const h = 0.8 + 0.4 * Math.abs(Math.sin(P.getX(i) * 7.1 + P.getY(i) * 3.3 + P.getZ(i) * 5.7)); P.setXYZ(i, P.getX(i) * h, P.getY(i) * h * sy, P.getZ(i) * h); } g.computeVertexNormals(); return [g.translate(x, y, z), c]; };
  const m = new THREE.InstancedMesh(hMerge([ico(0, 6, 0, 7, 0.75, '#6f8a4a'), ico(5, 4.2, 3, 5.4, 0.8, '#5d7a40')]), new THREE.MeshLambertMaterial({ vertexColors: true }), N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let n = 0;
  for (let k = 0; k < N * 25 && n < N; k++) {
    let x = rand(-9500, 7500), z = rand(-8600, 2200); if (k % 3) { x = rand(-4500, 2600); z = rand(-8300, -1700); } if (k % 3 === 1) { const u = Math.round((x * 0.952 - z * 0.306) / 165) * 165, w = x * 0.306 + z * 0.952; } // (denser where you fly)
    const h = terrainHeight(x, z); if (h < 7 || h > 560 || (Math.abs(x - HALEIWA.x) < 230 && Math.abs(z - HALEIWA.z) < 760) || (Math.abs(x - WHEELER.x) < 260 && Math.abs(z - WHEELER.z) < 760)) continue;
    const clump = Math.sin(x * 0.0061 + z * 0.0023) + Math.sin(z * 0.0074 - x * 0.0031); if (clump < 0.35 && Math.random() < 0.88) continue; // in groves, not sprinkled evenly
    const s = rand(0.55, 1.5); M.compose(V(x, h - 1, z), q.setFromAxisAngle(SW_Y, rand(0, 6.28)), V(s, s * rand(0.8, 1.3), s)); m.setMatrixAt(n, M); m.setColorAt(n, c.setHSL(rand(0.20, 0.28), rand(0.25, 0.45), rand(0.58, 0.88))); n++;
  }
  m.count = m.userData.n = n; m.frustumCulled = false; m.userData.flKeep = true; return m;
}

/* ---------- The airfields ---------- */
const FL_HULKS = [0, 1, 3, 4, 6, 8, 9, 11]; // (which of Wheeler's parked fighters are burnt out)
AT_KIND.p40 = { // Curtiss P-40, sitting on its tail wheel
  up: '#5d5f3c', low: '#8f948c', cowl: '#5d5f3c', cowlR: 0.40, nose: 4.55, cowlEnd: 4.2, cut: -2.4, gear: 1,
  body: [[4.2, -0.04, 0.40, 0.44], [3.5, -0.12, 0.47, 0.66], [2.4, -0.08, 0.50, 0.74], [1.2, 0.0, 0.50, 0.74], [0, 0.04, 0.47, 0.68], [-1.2, 0.09, 0.39, 0.54], [-2.4, 0.14, 0.29, 0.40], [-3.5, 0.2, 0.18, 0.27], [-4.6, 0.26, 0.08, 0.14], [-5.1, 0.28, 0.02, 0.04]],
  glass: [[1.25, 0.60, 0.28, 0.02], [0.85, 0.62, 0.35, 0.42], [0.3, 0.64, 0.36, 0.50], [-0.5, 0.60, 0.34, 0.46], [-1.6, 0.46, 0.24, 0.16], [-2.0, 0.42, 0.16, 0.04]], men: [],
  wing: [[0, 1.95, -0.75, -0.52, 0.36], [2.0, 1.8, -0.65, -0.36, 0.29], [3.8, 1.5, -0.42, -0.16, 0.20], [4.9, 1.25, -0.2, -0.05, 0.13], [5.45, 0.95, 0.05, 0.01, 0.07], [5.7, 0.65, 0.3, 0.035, 0.02]],
  tail: [[0, -3.5, -4.7, 0.28, 0.11], [1.3, -3.75, -4.7, 0.28, 0.08], [1.8, -3.95, -4.55, 0.28, 0.05], [1.95, -4.15, -4.4, 0.28, 0.01]], fin: [[0.2, -3.0, -5.1, 0, 0.12], [0.9, -3.75, -5.25, 0, 0.09], [1.5, -4.2, -5.15, 0, 0.06], [1.75, -4.5, -4.9, 0, 0.01]],
  mark: [4.0, 0.55, 0.62], side: [0.12, -2.3, 0.42], band: 99, prop: 1.65 };
const flStarHook = function (sh) { // American stars in place of red suns
  atHook.call(this, sh); sh.fragmentShader = sh.fragmentShader.replace('c = mix(c, vec3(.60, .055, .06) * (.85 + .3 * g1), red);', `{ vec2 sq = ax > 1.3 ? vec2(ax - atMark.x, q.z - atMark.y) / atMark.z : vec2(q.z - atSide.y, q.y - atSide.x) / atSide.z; float w = mod(atan(sq.x, sq.y) + .6283, 1.2566) - .6283, l = length(sq), st = l * cos(w) + l * abs(sin(w)) * 1.376 * 2.2; vec3 nc = mix(vec3(.10, .17, .33), vec3(.86, .86, .82), 1. - smoothstep(.93, .99, st)); nc = mix(nc, vec3(.62, .10, .08), 1. - smoothstep(.26, .30, l)); c = mix(c, nc * (.85 + .3 * g1), red * (1. - .6 * atDmg)); }`);
};
function flFields() {
  const G = new THREE.Group(), geo = atBuild('p40'), mk = (dmg, n) => { const m = atMat('p40'); m.onBeforeCompile = flStarHook; m.customProgramCacheKey = () => 'p40'; m.userData.u.atDmg.value = dmg; m.userData.u.atBand.value.y = 0; const o = new THREE.InstancedMesh(geo, m, n); o.count = 0; o.frustumCulled = false; G.add(o); return o; }, fine = mk(0, 14), burnt = mk(1.6, 10), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const park = (o, x, y, z, ry, rx = -0.19, rz = 0) => { M.compose(V(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), V(1, 1, 1)); o.setMatrixAt(o.count++, M); };
  for (let i = 0; i < 14; i++) { const x = WHEELER.x + 60, z = WHEELER.z - 400 + i * 45; FL_HULKS.includes(i) ? park(burnt, x + rand(-3, 3), FIELD_H + rand(0.75, 1.1), z, -1.57 + rand(-0.4, 0.4), rand(-0.08, 0.05), rand(-0.22, 0.22)) : park(fine, x, FIELD_H + 1.85, z, -1.57 + rand(-0.1, 0.1)); }
  for (let i = 0; i < 4; i++) park(fine, HALEIWA.x + 46 + (i % 2) * 5, FIELD_H + 1.85, HALEIWA.z - 508 + i * 26, -1.57 + rand(-0.12, 0.12));
  // buildings, tents and trucks
  const B = [], bx = (x, y, z, w, h, d, c, ry = 0) => B.push([hTf(new THREE.BoxGeometry(w, h, d), x, y, z, 0, ry), c]), F = FIELD_H, half = (x, y, z, r, l, c, sy = 0.45) => B.push([hTf(new THREE.CylinderGeometry(r, r, l, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), x, y, z, 0, 0, 0, 1, sy, 1), c]);
  const truck = (x, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry), p = (a, b) => [x + a * c + b * s, z - a * s + b * c]; for (const [a, y, l, h, col] of [[-1.1, 1.75, 3.6, 1.7, '#5d6040'], [1.5, 1.45, 1.4, 1.5, '#4b4f32'], [2.7, 1.05, 1.3, 0.8, '#4b4f32'], [0, 0.65, 6, 0.3, '#24251e']]) { const [u, v] = p(a, 0); bx(u, F + y, v, l, h, 2.1, col, ry); } for (const a of [-1.9, -0.9, 2.5]) for (const b of [-0.95, 0.95]) { const [u, v] = p(a, b); B.push([hTf(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 9).rotateX(Math.PI / 2), u, F + 0.45, v, 0, ry), '#191a17']); } };
  const tent = (x, z, ry) => { const g = new THREE.CylinderGeometry(3.1, 3.1, 6.5, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI); B.push([hTf(g, x, F + 1.0, z, 0, ry, 0, 1, 0.75, 1), pick(['#7d7a55', '#6f6e4b', '#85805c'])]); };
  for (let i = 0; i < 6; i++) { const x = WHEELER.x + 110, z = WHEELER.z - 300 + i * 90, out = i === 1 || i === 4; bx(x, F + 5, z, 50, 10, 38, out ? '#5d564b' : '#b3ab96'); if (out) { for (let k = 0; k < 5; k++) half(x - 20 + k * 10, F + 10, z, 19, 0.7, '#2b2724'); } else half(x, F + 10, z, 19.6, 51, i % 2 ? '#7f8076' : '#8a8577'); bx(x - 25.1, F + 4.4, z, 0.4, 8.6, 27, '#22231f'); for (const s of [-1, 1]) bx(x - 25.4, F + 4.4, z + s * 15.6, 0.5, 8.8, 5, out ? '#4a443b' : '#8d8875'); } // hangars with their doors open; two are burnt to the ribs
  bx(WHEELER.x + 96, F + 8, WHEELER.z + 262, 9, 16, 9, '#c4bda8'); bx(WHEELER.x + 96, F + 17.6, WHEELER.z + 262, 11, 3.4, 11, '#37464c'); bx(WHEELER.x + 96, F + 19.6, WHEELER.z + 262, 12.4, 0.5, 12.4, '#8a4a38'); // the control tower
  for (let i = 0; i < 9; i++) { const x = WHEELER.x + 195 + (i % 3) * 32, z = WHEELER.z - 260 + Math.floor(i / 3) * 70; bx(x, F + 4, z, 14, 8, 46, '#d2c9b0'); bx(x, F + 8.6, z, 16.5, 0.9, 49, '#93503c'); bx(x, F + 9.6, z, 8, 1.4, 44, '#9d5943'); } // barracks
  for (let i = 0; i < 12; i++) tent(WHEELER.x + 78 + (i % 6) * 11, WHEELER.z + 300 + Math.floor(i / 6) * 13, 0); for (const [x, z, r] of [[44, -310, 0.3], [88, -100, 1.7], [38, 90, 1.2], [92, 40, 0.1]]) truck(WHEELER.x + x, WHEELER.z + z, r);
  for (let i = 0; i < 8; i++) tent(HALEIWA.x + 72 + (i % 2) * 13, HALEIWA.z - 545 + Math.floor(i / 2) * 15, 0.1); truck(HALEIWA.x + 38, HALEIWA.z - 478, 1.35); truck(HALEIWA.x + 62, HALEIWA.z - 400, 0.4); for (let i = 0; i < 14; i++) B.push([hTf(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 9), HALEIWA.x + 35 + (i % 5) * 0.75, F + 0.45, HALEIWA.z - 520 + Math.floor(i / 5) * 0.8), i % 4 ? '#5a5f3b' : '#8a3c2c']); // Haleiwa: a grass strip with tents, trucks and fuel drums
  for (const f of [HALEIWA, WHEELER]) { const z = f.z - 575; B.push([hTf(new THREE.CylinderGeometry(0.09, 0.12, 8, 6), f.x - 34, F + 4, z), '#d8d4c6'], [hTf(new THREE.CylinderGeometry(0.22, 0.5, 3.2, 8, 1, true).rotateZ(1.42), f.x - 32.4, F + 7.7, z), '#d2642e']); } // windsocks
  { const top = []; for (let i = 0; i < 26; i++) { const f = i < 14 ? HALEIWA : WHEELER, x = f.x + pick([-1, 1]) * rand(60, 190), z = f.z - 620 + rand(-40, 180), s = rand(0.8, 1.25); if (x > f.x && z > f.z - 570 && x < f.x + 110) continue; B.push([hTf(new THREE.CylinderGeometry(0.22, 0.4, 11, 5), x, F + 5.5 * s, z, 0, 0, 0, 1, s, 1), '#7b684c']); for (let k = 0; k < 8; k++) { const a = k * 0.785 + i; B.push([hTf(new THREE.BoxGeometry(0.8, 0.07, 4.4).translate(0, 0, 2.1).rotateX(0.35 + (k % 2) * 0.35), x, F + 11 * s, z, 0, a), k % 2 ? '#47703a' : '#587f40']); } } }
  const b = new THREE.Mesh(hMerge(B), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); G.add(b); G.traverse(o => { o.userData.flKeep = true; if (o.isMesh) o.renderOrder = 4; }); return G;
}
function flBurn() { for (const i of [1, 6, 9]) addGroundFire(T5.set(WHEELER.x + 60, 0, WHEELER.z - 400 + i * 45), FIELD_H + 2); } // (called when you take off)

/* ---------- Your P-40's cockpit ---------- */
const flU = { flSun: { value: V(0, 1, 0) }, flBar: { value: [] }, flBar2: { value: [] }, flHurt: { value: 0 }, flGun: { value: 0 } }, flCk = {}, FK = { paint: 0, inside: 1, panel: 2, metal: 3, leather: 4 };
const FL_POST = [[[-0.64, -0.36, -1.02], [-0.42, 0.50, -0.74]], [[0.64, -0.36, -1.02], [0.42, 0.50, -0.74]], [[-0.42, 0.50, -0.74], [0, 0.60, -0.70]], [[0.42, 0.50, -0.74], [0, 0.60, -0.70]], [[-0.56, -0.32, -0.34], [-0.38, 0.50, -0.30]], [[0.56, -0.32, -0.34], [0.38, 0.50, -0.30]]];
const flHook = function (sh) {
  plPatch(sh, false); Object.assign(sh.uniforms, psU, flU);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 psK; varying vec3 vFp, vFn; varying float vFk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFp = position; vFn = normal; vFk = psK.x;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <color_pars_fragment>', `#include <color_pars_fragment>
    varying vec3 vFp, vFn; varying float vFk; uniform vec3 flSun, flBar[6], flBar2[6]; uniform sampler2D psGrain; uniform float flGun;
    float flCast(vec3 p) { // where the sun gets past the window bars and over the sill
      float l = 1.; if (vFk < .5 && p.z < -1.2) return 1.; if (vFk > .5) { if (flSun.y < .02) return 0.; float t = max(0., -.33 - p.y) / flSun.y; vec3 q = p + flSun * t; l = p.y > -.345 ? 1. : smoothstep(.55, .49, abs(q.x)) * smoothstep(-.80, -.75, q.z) * smoothstep(.75, .6, q.z); if (l < .01) return 0.; }
      if (plTaps < 3) return l; // (low picture quality: no window-bar shadows)
      for (int i = 0; i < 6; i++) { vec3 u = flBar2[i] - flBar[i], w = flBar[i] - p; float b = dot(flSun, u), c = dot(u, u), d = dot(flSun, w), e = dot(u, w), den = max(c - b * b, .0001), s = clamp((b * d - e) / den, 0., 1.), t = dot(flSun, flBar[i] + u * s - p); if (t > .02) l *= mix(1., smoothstep(.010, .017 + t * .012, length(p + flSun * t - flBar[i] - u * s)), .88); }
      return l; }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
    vec3 q = vFp; float g2 = texture2D(psGrain, vec2(q.x - q.y, q.z + q.y * .3) * 2.7 + .3).r, g1 = .5, g3 = .5; if (vFk < 1.5) { g1 = texture2D(psGrain, vec2(q.x + q.y * .6, q.z) * .45).r; if (g2 > .6) g3 = texture2D(psGrain, vec2(q.x + q.z * .4, q.y - q.z) * 9.).r; }
    if (vFk < .5) { float w = max(-q.z * .0016, .0012), l1 = abs(fract(q.z / .78 + .2) - .5) * .78, l2 = abs(abs(q.x) - .30), ln = min(l1, l2); diffuseColor.rgb *= (.74 + .5 * g1) * (.90 + .2 * g2); diffuseColor.rgb *= 1. - .5 * (1. - smoothstep(.003, .003 + w * 1.6, ln)); float rv = smoothstep(.0055, .0055 - w, length(vec2(min(abs(l1 - .022), abs(l2 - .022)), (fract((l1 < l2 ? q.x : q.z) / .055) - .5) * .055))); diffuseColor.rgb *= 1. - .35 * rv * smoothstep(-4., -1.5, q.z);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .62, .59), .7 * smoothstep(.83, .86, g3 * .55 + g2 * .45 + .12 * (1. - smoothstep(.0, .03, ln))) * smoothstep(-4.5, -2., q.z)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .12, .10), .55 * smoothstep(.42, .60, abs(q.x)) * smoothstep(-1.2, -2., q.z) * (.4 + g1)); }
    else if (vFk < 1.5) { diffuseColor.rgb *= (.72 + .5 * g1) * (.88 + .24 * g2); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.60, .60, .56), .6 * smoothstep(.85, .88, g3 * .5 + g2 * .5)); }
    else if (vFk < 2.5) diffuseColor.rgb *= .80 + .13 * texture2D(psGrain, vec2(q.x * .8 + q.y * .6 + q.z, q.y * .8 - q.x * .6) * 29.).r + .24 * g2; else if (vFk < 3.5) diffuseColor.rgb *= .8 + .4 * g2; else diffuseColor.rgb *= .70 + .16 * texture2D(psGrain, vec2(q.x * .8 + q.z * .6 + q.y, q.z * .8 - q.x * .6) * 23.).r + .36 * g2;`)
    .replace('plShade(vPlP, n) : 0.;', '1. : 0.; if (nl > 0.) sh = flCast(vFp);').replace('.035 * pow(max(dot(n, h), 0.), 22.)', '(vFk < .5 ? .05 : vFk < 2.5 ? .03 : vFk < 3.5 ? .45 : .10) * pow(max(dot(n, h), 0.), vFk > 2.5 ? 34. : 16.)')
    .replace('vec3 h = normalize(plSun + eye);', 'if (vFk > .5) light = light * mix(1., .75, smoothstep(-.33, -.60, vFp.y)) + (plSunC * .10 + plSkyC * .35) * (.5 + .5 * dot(n, eye)); /* (soft light from the open sky behind you) */ light += vec3(1., .62, .25) * flGun * (vFk < .5 ? .5 : .12); vec3 h = normalize(plSun + eye);');
};
function flDials() { // the small clocks: faces drawn once, needles that move
  const c = document.createElement('canvas'); c.width = 768; c.height = 512; const g = c.getContext('2d'), D = [['R.P.M.', 'x100', 0, 40, 8], ['MANIFOLD', 'IN. HG', 10, 50, 8], ['COMPASS', '', 0, 0, 12], ['CLIMB', '1000 FT/MIN', -6, 6, 12], ['BANK', '', 0, 0, 0], ['OIL', '°C', 0, 120, 6]];
  D.forEach(([n, u, a, b, k], i) => { const x = 128 + (i % 3) * 256, y = 128 + Math.floor(i / 3) * 256; g.save(); g.translate(x, y); g.fillStyle = '#5a5b55'; g.beginPath(); g.arc(0, 0, 126, 0, 7); g.fill(); g.fillStyle = '#262723'; g.beginPath(); g.arc(0, 0, 114, 0, 7); g.fill(); g.fillStyle = '#0c0d0c'; g.beginPath(); g.arc(0, 0, 106, 0, 7); g.fill(); g.fillStyle = g.strokeStyle = '#e6e4cd'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 25px Oswald, sans-serif';
    if (i === 2) for (let q = 0; q < 24; q++) { const w = q / 24 * 6.2832; g.lineWidth = q % 2 ? 2 : 4; g.beginPath(); g.moveTo(Math.sin(w) * 98, -Math.cos(w) * 98); g.lineTo(Math.sin(w) * (q % 2 ? 90 : 82), -Math.cos(w) * (q % 2 ? 90 : 82)); g.stroke(); if (q % 2 === 0) g.fillText(q % 6 ? String(q * 1.5) : 'NESW'[q / 6], Math.sin(w) * 66, -Math.cos(w) * 66); }
    else if (i === 4) { g.lineWidth = 5; for (const q of [-60, -30, 0, 30, 60]) { const w = q * 0.01745; g.beginPath(); g.moveTo(Math.sin(w) * 98, -Math.cos(w) * 98); g.lineTo(Math.sin(w) * 78, -Math.cos(w) * 78); g.stroke(); } g.fillStyle = '#4b4638'; g.fillRect(-60, 6, 120, 50); g.fillStyle = '#e6e4cd'; g.font = '600 18px Oswald, sans-serif'; g.fillText(n, 0, 78); }
    else { for (let q = 0; q <= k * 5; q++) { const w = (-135 + 270 * q / (k * 5)) * 0.01745, l = q % 5 ? 90 : 80; g.lineWidth = q % 5 ? 2 : 5; g.beginPath(); g.moveTo(Math.sin(w) * 98, -Math.cos(w) * 98); g.lineTo(Math.sin(w) * l, -Math.cos(w) * l); g.stroke(); if (q % 10 === 0) g.fillText(String(Math.round(a + (b - a) * q / (k * 5))), Math.sin(w) * 60, -Math.cos(w) * 60); } g.font = '500 17px Oswald, sans-serif'; g.fillText(n, 0, 30); g.fillText(u, 0, 52); } g.restore(); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; const grp = new THREE.Group(), P = [], U = [], I = [], N = []; flCk.needle = [];
  [[-0.445, -0.478], [-0.345, -0.468], [-0.392, -0.560], [0.345, -0.468], [0.445, -0.478], [0.392, -0.560]].forEach(([x, y], i) => { const r = 0.044, o = i * 4; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + a * r, y + b * r, -0.824); N.push(0, 0, 1); U.push(((i % 3) + 0.5 + a * 0.5) / 3, 1 - (Math.floor(i / 3) + 0.5 - b * 0.5) / 2); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); const nd = new THREE.Mesh(G('flnd' + (i === 4), () => i === 4 ? new THREE.BoxGeometry(0.062, 0.0035, 0.001) : new THREE.BoxGeometry(0.0038, 0.036, 0.001).translate(0, 0.012, 0)), flCk.nm || (flCk.nm = new THREE.MeshLambertMaterial({ color: '#f2efd8', emissive: '#4a4838' }))); nd.position.set(x, y, -0.820); grp.add(nd); flCk.needle.push(nd); });
  const G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G2.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G2.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G2.setIndex(I); grp.add(new THREE.Mesh(G2, new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.16 }))); return grp;
}
function flCockpit() {
  const B = psBench(true), olive = '#5f6140', green = '#59643f', black = '#1c1d1b', FN = { nose: [[-1.06, -1.0, 0.60, 0.645], [-1.6, -1.0, 0.59, 0.655], [-2.3, -1.0, 0.57, 0.645], [-3.2, -1.0, 0.525, 0.61], [-4.2, -1.0, 0.46, 0.555], [-5.1, -0.99, 0.385, 0.485], [-5.45, -0.99, 0.35, 0.45]] };
  const hull = (R, n = 36, pw = 0.86) => R.map(([z, y, rx, ry]) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.pow(Math.abs(c), pw) * rx, y + Math.sign(s) * Math.pow(Math.abs(s), pw) * ry, z]; }));
  // the hood over the dashboard, with its padded edge
  const hood = (z, y, k) => Array.from({ length: 17 }, (_, i) => { const x = (i / 16 * 2 - 1) * k; return [x, y - 0.24 * x * x, z]; }); atSurf(B, [hood(-1.14, -0.375, 0.60), hood(-1.05, -0.352, 0.60), hood(-0.92, -0.345, 0.585), hood(-0.82, -0.350, 0.575), hood(-0.795, -0.362, 0.57), hood(-0.80, -0.385, 0.565)], false, '#5a5c48', FK.leather, true);
  { const R = hood(-0.797, -0.368, 0.572); for (let i = 0; i < 16; i++) B.bar(R[i], R[i + 1], 0.0135, 0.0135, 8, '#5b4632', FK.leather); }
  { const L = [[-0.64, -0.36, -0.99], [-0.62, -0.355, -1.03], [-0.34, -0.352, -1.13], [0.34, -0.352, -1.13], [0.62, -0.355, -1.03], [0.64, -0.36, -0.99]]; for (let i = 0; i < 5; i++) { const a = L[i], b = L[i + 1]; B.quad([a[0], -0.95, a[2]], [b[0], -0.95, b[2]], b, a, olive, FK.paint, 0.6, 1); } } // (closes the gap under the windscreen)
  // dashboard, side walls, sills
  { const top = hood(-0.835, -0.372, 0.60); for (let i = 0; i < 16; i++) B.quad([top[i][0], -0.95, -0.80], [top[i + 1][0], -0.95, -0.80], top[i + 1], top[i], '#4b4e48', FK.panel, 0.7, 1, [0, 0, 1]); } for (const s of [-1, 1]) { const wall = [[-1.02, 0.60], [-0.7, 0.585], [-0.3, 0.57], [0.2, 0.57]].map(([z, x]) => [[s * x, -0.33, z], [s * (x + 0.03), -0.55, z], [s * (x + 0.01), -0.95, z]]); atSurf(B, wall, false, green, FK.inside, true); for (let i = 0; i < 3; i++) B.bar([s * [0.61, 0.59, 0.575, 0.57][i], -0.325, [-1.04, -0.7, -0.3, 0.2][i]], [s * [0.61, 0.59, 0.575, 0.57][i + 1], -0.325, [-1.04, -0.7, -0.3, 0.2][i + 1]], 0.017, 0.017, 8, olive, FK.paint); for (const z of [-0.62, -0.44]) B.bar([s * 0.575, -0.34, z], [s * 0.595, -0.90, z], 0.010, 0.010, 6, green, FK.inside); B.bar([s * 0.565, -0.47, -0.78], [s * 0.565, -0.49, 0.1], 0.008, 0.008, 6, '#8d8f88', FK.metal); }
  for (const [x, y] of [[-0.29, -0.43], [0.29, -0.43], [-0.52, -0.53], [0.52, -0.53], [-0.31, -0.535], [0.31, -0.535]]) B.bar([x, y, -0.829], [x, y, -0.820], 0.006, 0.006, 8, '#8b8c85', FK.metal, 1); for (let i = 0; i < 5; i++) { const x = 0.455 + i * 0.016; B.bar([x, -0.555, -0.822], [x, -0.555 + (i % 2 ? 0.010 : -0.010), -0.80], 0.0030, 0.0036, 6, '#b9bab2', FK.metal, 1); } // screws and switches
  // the window frame: slim bars, bolted
  for (const [a, b] of FL_POST) B.bar(a, b, 0.0135, 0.0125, 8, '#4d5138', FK.inside); for (const s of [-1, 1]) for (const k of [0.12, 0.3, 0.5, 0.7, 0.9]) { const [a, b] = FL_POST[s < 0 ? 0 : 1], p = [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k); B.bar([p[0] - s * 0.006, p[1], p[2] + 0.010], [p[0] - s * 0.008, p[1], p[2] + 0.0155], 0.0032, 0.0028, 6, '#9a9b90', FK.metal, 1); } B.bar([-0.62, -0.355, -1.03], [-0.34, -0.352, -1.13], 0.011, 0.011, 7, '#4d5138', FK.inside); B.bar([0.62, -0.355, -1.03], [0.34, -0.352, -1.13], 0.011, 0.011, 7, '#4d5138', FK.inside); B.bar([-0.34, -0.352, -1.13], [0.34, -0.352, -1.13], 0.011, 0.011, 7, '#4d5138', FK.inside);
  // the reflector gunsight: a lamp housing and two arms holding a slip of glass
  B.box(0, -0.352, -0.90, 0.075, 0.040, 0.11, black, FK.panel); B.drum(0, -0.312, -0.90, 0.030, 0.032, '#232422', FK.metal, 0.026, 14); for (const s of [-1, 1]) { B.bar([s * 0.034, -0.32, -0.90], [s * 0.066, -0.075, -0.905], 0.0042, 0.0030, 6, black, FK.metal); B.bar([s * 0.066, -0.075, -0.905], [s * 0.066, 0.065, -0.925], 0.0022, 0.0022, 5, black, FK.metal); } B.bar([-0.066, -0.075, -0.905], [0.066, -0.075, -0.905], 0.0022, 0.0022, 5, black, FK.metal);
  // (the parts nearest to you are drawn first, so nothing is painted twice)
  atSurf(B, hull(FN.nose), true, olive, FK.paint); atSurf(B, hull([[-5.45, -0.99, 0.33, 0.33], [-5.7, -0.99, 0.27, 0.27], [-5.95, -0.99, 0.15, 0.15], [-6.08, -0.99, 0.02, 0.02]], 16, 1), true, '#6b2a22', FK.paint); // the long nose and its spinner
  atSurf(B, hull([[-1.75, -0.335, 0.10, 0.028], [-2.1, -0.345, 0.115, 0.058], [-3.0, -0.385, 0.115, 0.062], [-3.35, -0.405, 0.11, 0.055]], 14, 0.7), true, olive, FK.paint); atCap(B, hull([[-3.352, -0.405, 0.095, 0.042]], 14, 0.7)[0], [0, 0, -1], '#0c0c0b', FK.panel); // the air scoop
  for (const s of [-1, 1]) { atSurf(B, hull([[-1.16, -0.405, 0.012, 0.010], [-1.24, -0.39, 0.045, 0.040], [-1.42, -0.372, 0.068, 0.062], [-1.7, -0.375, 0.07, 0.066], [-2.5, -0.405, 0.05, 0.045], [-2.75, -0.415, 0.03, 0.02]].map(r => r), 12, 1).map(r => r.map(([x, y, z]) => [x + s * 0.25, y, z])), true, olive, FK.paint); B.bar([s * 0.25, -0.395, -2.6], [s * 0.25, -0.405, -3.05], 0.022, 0.020, 10, '#1a1b1b', FK.metal); for (let i = 0; i < 6; i++) B.bar([s * 0.52, -0.80, -2.35 - i * 0.24], [s * 0.60, -0.79, -2.25 - i * 0.24], 0.045, 0.040, 8, '#4a2f22', FK.metal, 0.2); } // nose guns and exhaust stubs
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); mat.onBeforeCompile = flHook; mat.customProgramCacheKey = () => 'cockpit'; const grp = new THREE.Group(); grp.add(new THREE.Mesh(B.done(), mat)); grp.add(flDials());
  // the throttle, with your gloved hand on it
  { const T = psBench(true), glove = '#6a4a30'; T.bar([0, 0, 0], [0, 0.125, 0], 0.0065, 0.005, 8, '#a5a69e', FK.metal); T.bar([-0.012, 0.135, 0], [0.028, 0.135, 0], 0.013, 0.013, 12, '#1b1b1a', FK.panel, 1); atSurf(T, hull([[-0.030, 0.143, 0.018, 0.016], [-0.012, 0.150, 0.027, 0.023], [0.020, 0.147, 0.030, 0.024], [0.055, 0.138, 0.026, 0.021], [0.085, 0.125, 0.026, 0.024], [0.13, 0.105, 0.036, 0.034], [0.20, 0.070, 0.044, 0.042], [0.34, 0.0, 0.050, 0.050]], 14, 0.9), true, glove, FK.leather); for (let i = 0; i < 4; i++) { const x = -0.019 + i * 0.0135; T.bar([x, 0.160, -0.016], [x, 0.146, -0.040], 0.0085, 0.0082, 8, glove, FK.leather); T.bar([x, 0.146, -0.040], [x, 0.122, -0.036], 0.0082, 0.0070, 8, glove, FK.leather, 1); } T.bar([0.026, 0.150, 0.010], [0.036, 0.133, -0.022], 0.0095, 0.0080, 8, glove, FK.leather, 1); const q = new THREE.Mesh(T.done(), mat); q.position.set(-0.505, -0.475, -0.70); q.rotation.y = -0.25; q.rotation.order = 'YXZ'; grp.add(q); flCk.lever = q; B.bar; }
  // the glass: faint scratches that light up towards the sun, and stars where bullets have hit it
  { const rows = [[-0.60, -0.34, -1.0], [-0.34, -0.345, -1.12], [0.34, -0.345, -1.12], [0.60, -0.34, -1.0]], tops = [[-0.41, 0.50, -0.735], [-0.22, 0.57, -0.72], [0.22, 0.57, -0.72], [0.41, 0.50, -0.735]], P = [], U = [], I = []; [[[-0.55, -0.32, -0.34], [-0.38, 0.50, -0.30]], ...rows.map((r, i) => [r, tops[i]]), [[0.55, -0.32, -0.34], [0.38, 0.50, -0.30]]].forEach(([a, b], i) => { P.push(...a, ...b); U.push(i, 0, i, 1); if (i) { const k = i * 2; I.push(k - 2, k, k + 1, k - 2, k + 1, k - 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const m = new THREE.ShaderMaterial({ uniforms: { ...plU, ...flU }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'varying vec3 vL; varying vec2 vQ; void main() { vL = position; vQ = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D plGrain; uniform vec3 flSun, plSunC, plSkyC; uniform float flHurt, plExp; varying vec3 vL; varying vec2 vQ;
        float crack(vec2 p, float s) { float r = length(p); if (r > .24) return 0.; float a = atan(p.y, p.x) + s, w = texture2D(plGrain, vec2(a * .31 + s, r * 1.7)).r - .5, k = abs(fract(a * 1.75 + w * 1.6) - .5) / 1.75 * r, l = .10 + .13 * fract(sin(floor(a * 1.75 + w * 1.6) * 12.9 + s) * 43.7); float c = (1. - smoothstep(.0009, .0026, k)) * step(r, l) * smoothstep(l, l * .4, r); c = max(c, 1. - smoothstep(.0008, .0022, abs(r - .030 - w * .02))) ; return max(c, smoothstep(.013, .009, r)); }
        void main() { vec3 d = normalize(vL); float k = max(dot(d, flSun), 0.), g = .5, sc = 0.; if (k < .5 && flHurt < .26) discard; if (k > .74) { g = texture2D(plGrain, vL.xy * .9 + .2).r; sc = smoothstep(.70, .80, texture2D(plGrain, vec2(vL.x * 6. + vL.y * 31., vL.y * 2. - vL.x * 1.3)).r) + smoothstep(.72, .82, texture2D(plGrain, vec2(vL.x * 2.1 - vL.y * 1.7, vL.x * 27. + vL.y * 9.)).r); }
          vec3 c = plSunC * (max(pow(k, 5.) - .031, 0.) * (.018 + .05 * smoothstep(.45, .8, g)) + pow(k, 16.) * sc * .045) ;
          float cr = 0.; if (flHurt > .25) cr = crack(vL.xy - vec2(.33, .17), 1.); if (flHurt > .5) cr = max(cr, crack(vL.xy - vec2(-.30, .24), 2.7)); if (flHurt > .75) cr = max(cr, crack(vL.xy - vec2(-.19, -.16), 4.4)); c += cr * (plSkyC * .5 + plSunC * .10); float a = cr * .55; gl_FragColor = vec4(min(c * plExp, vec3(1.)), a); }` });
    const o = new THREE.Mesh(g, m); o.renderOrder = 12; grp.add(o); flCk.glass = o; }
  flU.flBar.value = FL_POST.map(p => V(...p[0])); flU.flBar2.value = FL_POST.map(p => V(...p[1]));
  for (const c of cockpit.children) if (Math.abs(c.position.x) < 1 && c !== propBlur) c.visible = false; // (the old simple cockpit; the wings stay)
  cockpit.add(grp); flCk.g = grp; flCk.r = flCk.p = flCk.lr = flCk.lp = 0; plSh.scan = 0; const hid = !!film.mode || glideIn.pending || glideIn.t < 1; handsOff(hid);
}

/* ---------- Every frame ---------- */
const flQ = new THREE.Quaternion();
function flFrame(dt) {
  if (FL.on) { // over the island the land is painted before the sea (so the sea under it costs nothing); over the harbour the other way round
    const over = mission === 2 && Math.hypot((camera.position.x + 250) / 2000, (camera.position.z + 250) / 1750) > 1.15; if (flGrid.m.renderOrder !== (over ? 4.5 : 6)) flGrid.m.renderOrder = over ? 4.5 : 6; flMore[0].count = Math.round(flMore[0].userData.n * (quality.level === 'low' ? 0.5 : 1));
  }
  if (!FL.on || mission !== 2) return; if (!flCk.g) flCockpit(); if (phase === 'paused') return;
  flU.flSun.value.copy(SUN_DIR).applyQuaternion(flQ.copy(camera.quaternion).invert()); flU.flHurt.value = 1 - jet.hp / CONFIG.pilot.health; flU.flGun.value = jet.flashT > 0 ? 0.5 : 0; flCk.glass.visible = (quality.level === 'high' && -flU.flSun.value.z > 0.45) || (quality.level !== 'low' && jet.hp < 75); // (only drawn when there is something on the glass to see)
  const k = 1 - Math.exp(-dt * 5), t = performance.now() * 0.001, eng = jet.crashed ? 0 : 0.25 + 0.75 * jet.throttle;
  if (dt > 0) { flCk.r += (clamp((jet.roll - flCk.lr) / dt, -3, 3) - flCk.r) * k; flCk.p += (clamp((jet.pitch - flCk.lp) / dt, -2, 2) - flCk.p) * k; flCk.lr = jet.roll; flCk.lp = jet.pitch; }
  flCk.g.position.set(clamp(flCk.r * 0.006, -0.016, 0.016) + Math.sin(t * 71) * 0.0005 * eng, clamp(flCk.p * 0.008, -0.010, 0.010) + Math.sin(t * 83) * 0.0007 * eng, 0); // your head sways a little, and the engine shakes everything
  flCk.lever.rotation.x = 0.45 - jet.throttle * 0.95;
  const N = flCk.needle, set = (i, v, a, b, w = 0) => { const to = -(-135 + 270 * clamp((v - a) / (b - a), 0, 1)) * 0.01745 + w; N[i].rotation.z += (to - N[i].rotation.z) * k; }, q = Math.sin(t * 47) * 0.012 * eng;
  set(0, jet.crashed ? 0 : 8 + jet.throttle * 24, 0, 40, q); set(1, jet.crashed ? 10 : 14 + jet.throttle * 26, 10, 50, q); N[2].rotation.z = jet.yaw; set(3, jet.vel.y * 0.197, -6, 6); N[4].rotation.z = -jet.roll; set(5, 62 + (1 - jet.hp / 100) * 50, 0, 120);
}
function flDialFace(x, y, r) { // the three big clocks in front of you: black faces in worn metal rings, like the small ones beside them
  let g = g2.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#8b8c83'); g.addColorStop(0.5, '#3c3d38'); g.addColorStop(1, '#6d6e66'); g2.fillStyle = g; g2.beginPath(); g2.arc(x, y, r + 5, 0, 7); g2.fill(); g2.fillStyle = '#0d0e0d'; g2.beginPath(); g2.arc(x, y, r, 0, 7); g2.fill();
  g = g2.createLinearGradient(x, y - r, x, y + r * 0.4); g.addColorStop(0, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = g; g2.beginPath(); g2.arc(x, y, r - 1, 0, 7); g2.fill();
}
const flMore = []; // (left out of the reflection)
if (FL.on) { flMore.push(flTrees(), flFields()); for (const o of flMore) oahu.add(o); }
function flFarOff() { // flying where the harbour can't be seen: no need to work out its reflection
  if (!FL.on || mission !== 2) return false; const x = -250 - camera.position.x, z = -250 - camera.position.z, d = Math.hypot(x, z); if (d < 2300) return false; camera.getWorldDirection(plF); return d > 4200 || (x * plF.x + z * plF.z) / d < 0.1;
}
const flCaption = () => clamp(Math.min(innerWidth, innerHeight) * 0.075, 34, 56) * 2 + 34; // (just above the clocks)
