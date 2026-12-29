/* ---------- The Bois Jacques woods (Part 1): where the sun stands, mist, snowy pines, foxholes, and what falls from the trees ---------- */
const ML_PLACES = { woods: { set: ML.woods, wide: 330, high: 128, mid: [-46, 0, -95], box: [-150, -262, 330], haze: [[0.25, 0.295, 0.375], [0.86, 0.66, 0.44]], zenith: [0.14, 0.19, 0.29], glow: [0.8, 0.58, 0.36], disc: [7, 6, 4.6], cloudC: [0.42, 0.45, 0.52],
  kit: () => ({ x0: TER.x0, z0: TER.z0, nx: TER.nx, nz: TER.nz, group: terGroup }), roots: () => woodsMapObjs } };
/*SKY*/
const brTreeSpots = [];                                    // [x, z, height] of every pine

/* ---------- Branches and twigs: there are so many layers of them that their light is worked out at the corners of each shape, not at every dot (about three times faster) ---------- */
function brLeafPatch(sh, mat) {
  for (const k in mlU) sh.uniforms[k] = mlU[k]; if (!mlU.mlGrain.value) { mlU.mlGrain.value = gkTex(50); mlU.mlGrain.value.anisotropy = 1; } sh.uniforms.mlSway = { value: NT_LEAFY[mat.userData.piece] || 0 };
  const far = /_far/.test(mat.userData.piece || '');
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
    varying vec3 vMlP, vMlN, vLit, vHz; varying float vFg; ${ntSwayHead}
    uniform float mlHazeD, mlLeaf, mlMist, mlExp; uniform sampler2D mlTex, mlGrain; uniform mat4 mlM; uniform vec3 mlDir, mlSunC, mlSkyC, mlEye; ${ML_TONE}
    float brSun(vec3 p) { vec3 u = (mlM * vec4(p, 1.)).xyz * .5 + .5; vec2 e = min(u.xy, 1. - u.xy); if (min(e.x, e.y) <= 0. || u.z > 1.) return 1.; return step(u.z - .5 / ${ML_FAR}., dot(texture2D(mlTex, u.xy), (255. / 256.) / vec4(16777216., 65536., 256., 1.))); }`).replace('#include <project_vertex>', `#include <project_vertex>
    vec4 mlP = vec4(transformed, 1.); vec3 mlRoot = vec3(0.);
    #ifdef USE_INSTANCING
      mlP = instanceMatrix * mlP; mlRoot = instanceMatrix[3].xyz;
    #endif
    vMlP = (modelMatrix * mlP).xyz; vMlN = inverseTransformDirection(transformedNormal, viewMatrix);${ntSway}
    if (mlOn > .5 && mlOn < 1.5) {
      vec3 eye = mlEye - vMlP; float d = length(eye); eye /= max(d, .001); vec3 n = normalize(vMlN), out1 = normalize(vec3(vMlP.x - mlRoot.x, 1.2, vMlP.z - mlRoot.z)); n = normalize(n + out1 * 1.4);
      float s1 = ${far ? '(brSun(vMlP + mlDir * 2.5) + brSun(vMlP + mlDir * 2.5 + vec3(0., 2.5, 0.))) * .5' : '(brSun(vMlP + mlDir * .7) + brSun(vMlP + mlDir * .7 + vec3(.5, .4, .5)) + brSun(vMlP + mlDir * .7 - vec3(.5, -.3, .5))) / 3.'}, toSun = max(dot(-eye, mlDir), 0.);
      float inside = smoothstep(.2, 2.2, length(vMlP.xz - mlRoot.xz)); // darker close to the trunk
      vLit = mlSunC * s1 * (max(dot(n, mlDir), 0.) * .75 + .16 + mlLeaf * .8 * pow(toSun, 4.)) + mlSkyC * (.32 + .68 * (n.y * .5 + .5)) * (.55 + .45 * inside);
      vHz = mlHaze(-eye, mlDir); vFg = exp(-pow(d * mlHazeD, 1.5) - mlMist * (1. - exp(-d * .045)) * exp(-max(vMlP.y - mlEye.y + 1.5, 0.) * .75) * (.35 + 2.4 * smoothstep(.62, .92, texture2D(mlGrain, (vMlP.xz + vec2(mlTime * .55, mlTime * .25)) / 52.).r)));
    }`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    uniform float mlOn, mlExp; varying vec3 vMlP, vMlN, vLit, vHz; varying float vFg; ${ML_TONE}
    vec4 mlPack(float v) { vec4 r = vec4(fract(v * vec3(16777216., 65536., 256.)), v); r.yzw -= r.xyz * (1. / 256.); return r * (256. / 255.); }`).replace('#include <dithering_fragment>', `#include <dithering_fragment>
    if (mlOn > 2.5) gl_FragColor = mlPack(clamp((vMlP.y + 4.) / 32., 0., .9999)); else if (mlOn > 1.5) gl_FragColor = mlPack(clamp(gl_FragCoord.z, 0., .9999));
    else if (mlOn > .5) { vec3 a = max(diffuseColor.rgb, 0.); a *= a; gl_FragColor = vec4(mlTone(mix(vHz, (a * .9 * vLit + reflectedLight.directDiffuse * reflectedLight.directDiffuse * 2.) * mlExp, vFg)), 1.); }`);
}

/* ---------- Better pines: a branch with needles and snow lying along its twigs; far off, a photo of the same tree ---------- */
function brSpray() { // one flat branch, its stem on the left, its tip on the right
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'); let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647; c.lineCap = 'round';
  const line = (x0, y0, x1, y1, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  const twigs = [[4, 256, 500, 256]]; for (let k = 0; k < 21; k++) for (const s of [-1, 1]) { const x = 14 + k * 22 + R() * 14, len = (1 - Math.pow(k / 22, 1.5)) * (185 + R() * 60) * (k < 3 ? 0.8 : 1) * (0.72 + R() * 0.38), a = 0.72 + R() * 0.25; twigs.push([x, 256, x + Math.cos(a) * len, 256 + s * Math.sin(a) * len]); }
  const small = []; for (const [x0, y0, x1, y1] of twigs.slice(1)) { const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0); for (let t = 0.25; t < 0.95; t += 30 / L) for (const s of [-1, 1]) { const l = (1 - t * 0.6) * (34 + R() * 26), b = a + s * (0.6 + R() * 0.3), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; small.push([x, y, x + Math.cos(b) * l, y + Math.sin(b) * l]); } }
  const all = [...twigs, ...small];
  const needles = (dark, n) => { for (const [x0, y0, x1, y1] of all) { const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0); for (let i = 0; i < L * n; i++) { const t = R(), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, b = a + (R() < 0.5 ? -1 : 1) * (0.35 + R() * 0.75), l = 9 + R() * 12, v = R(); line(x, y, x + Math.cos(b) * l, y + Math.sin(b) * l, 2.1, dark ? `rgb(${14 + v * 12},${24 + v * 14},${18 + v * 10})` : `rgb(${32 + v * 26},${46 + v * 27},${36 + v * 20})`); } } };
  needles(true, 0.5); for (const [x0, y0, x1, y1] of twigs) line(x0, y0, x1, y1, 3.5, '#33261b'); needles(false, 0.34);
  for (const [x0, y0, x1, y1] of all) { const L = Math.hypot(x1 - x0, y1 - y0); if (R() < (L > 90 ? 0.1 : 0.62)) continue; let x = x0, y = y0; for (let t = 0; t < 1; t += 5 / L) { const nx = x0 + (x1 - x0) * t + (R() - 0.5) * 5, ny = y0 + (y1 - y0) * t + (R() - 0.5) * 5, w = (5 + 9 * R()) * (1 - t * 0.55) * (L > 90 ? 1.7 : 1.1) * (0.5 + 1.25 * gkSmooth(gkNoise(nx / 46 + 7, ny / 46 + 3) * 2.4 - 0.6)); if (R() < 0.8) { const v = 214 + R() * 34; line(x, y, nx, ny, w, `rgb(${v},${v + 3},${v + 7})`); } x = nx; y = ny; } }
  needles(false, 0.10); // some needles stick out through the snow
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.anisotropy = 4; return t;
}
function brPines() { // called when the tree models have arrived: the woods get their own set ('br_...'), Parts 2 and 3 keep the old ones
  if (!ML.on || !ML.pines || !LIB.pine_a || LIB.br_pine_a) return; const spray = brSpray();
  for (const k of ['pine_a', 'pine_b', 'fir']) {
    LIB['br_' + k] = LIB[k].map(p => { const mat = new THREE.MeshLambertMaterial({ map: p.mat.map ? spray : null, vertexColors: true, alphaTest: p.mat.map ? 0.4 : 0 }); mat.userData.piece = k; return { geo: p.geo, mat }; });
    FAR_FROM['br_' + k] = ML.pinesNear; FAR_SHAPE['br_' + k] = 'br_' + FAR_SHAPE[k];
  }
  for (const [k, from] of [['br_pine_far', 'br_pine_a'], ['br_fir_far', 'br_fir']]) { // take the photo
    const sc = new THREE.Scene(), box = new THREE.Box3(); for (const p of LIB[from]) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); sc.add(new THREE.Mesh(p.geo, new THREE.MeshBasicMaterial({ map: p.mat.map, vertexColors: true, alphaTest: p.mat.map ? 0.4 : 0, side: THREE.DoubleSide }))); }
    const w = Math.max(-box.min.x, box.max.x), h0 = Math.min(0, box.min.y), h1 = box.max.y, cam = new THREE.OrthographicCamera(-w, w, h1, h0, 0, 40); cam.position.set(0, 0, 20); cam.updateMatrixWorld();
    const rt = new THREE.WebGLRenderTarget(256, 512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
    renderer.setRenderTarget(rt); renderer.setClearColor(0x2a3428, 0); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(null); renderer.setClearColor(cc, ca);
    const P = [], N = [], U = [], C = []; for (const a of [0.4, 0.4 + Math.PI / 2]) { const x = Math.cos(a) * w, z = Math.sin(a) * w; for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { P.push(x * s, t ? h1 : h0, z * s); N.push(x * s / w * 0.5, 0.8, z * s / w * 0.5); U.push((s + 1) / 2, t); C.push(1, 1, 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.userData.shared = true;
    const mat = new THREE.MeshLambertMaterial({ map: rt.texture, vertexColors: true, alphaTest: 0.35, side: THREE.DoubleSide }); mat.userData.piece = k; LIB[k] = [{ geo: g, mat }];
  }
}

/* ---------- Foxholes: a bank of thrown-up earth with snow on it, logs, boughs and the things men live with ---------- */
function brHoles() { // three kinds, standing in for the old blocky one. The front faces -x, the back is open
  if (!ML.on || !ML.foxholes || LIB.brhole_a) return false;
  for (let v = 0; v < 3; v++) {
    const A = 40, Q = 9, P = [], C = [], I = [], dark = [0.17, 0.125, 0.09], mid = [0.30, 0.225, 0.16], snowC = [0.86, 0.89, 0.93];
    for (let i = 0; i <= A; i++) for (let j = 0; j <= Q; j++) {
      const u = i / A, t = j / Q, a = Math.PI + (u * 2 - 1) * 2.12, ends = gkSmooth(Math.min(u, 1 - u) * 7), n1 = gkNoise(Math.cos(a) * 3 + v * 9 + 20, Math.sin(a) * 3 + 20), n2 = gkNoise(Math.cos(a) * 9 + t * 5 + v * 5 + 40, Math.sin(a) * 9 + t * 5 + 40);
      const r = t === 0 ? 0.88 : 0.90 + t * (1.12 + 0.35 * n1), h = (0.25 + 0.13 * n1) * ends * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.85) + (n2 - 0.5) * 0.13 * ends * (t > 0 && t < 1 ? 1 : 0) - (t === 1 ? 0.10 : 0) - (1 - ends) * 0.05 - (t === 0 ? 0.6 : 0);
      P.push(Math.cos(a) * r, h, Math.sin(a) * r); const s = gkSmooth((t - 0.38 + (n2 - 0.5) * 0.9 + (n1 - 0.5) * 0.5) * 3.2) * 0.95, k = n2; for (let q = 0; q < 3; q++) C.push((dark[q] + (mid[q] - dark[q]) * k) * (1 - s) + snowC[q] * s);
    }
    for (let i = 0; i < A; i++) for (let j = 0; j < Q; j++) { const a = i * (Q + 1) + j, b = a + Q + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const bank = new THREE.BufferGeometry(); bank.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bank.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); bank.setIndex(I); bank.computeVertexNormals(); if (bank.attributes.normal.getY(5 + 20 * (Q + 1)) < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; bank.setIndex(I); bank.computeVertexNormals(); } bank.userData.shared = true;
    const g = [], log = (x, z, len, r, yaw, y) => { g.push([tf(new THREE.CylinderGeometry(r, r * 1.12, len, 9, 1).rotateX(Math.PI / 2), x, y, z, 0, yaw, 0), '#43342a']); for (const e of [-1, 1]) g.push([tf(new THREE.CylinderGeometry(r * 0.97, r * 0.97, 0.02, 9).rotateX(Math.PI / 2), x + Math.sin(yaw) * len / 2 * e, y, z + Math.cos(yaw) * len / 2 * e, 0, yaw, 0), '#9a7d58']); g.push([tf(new THREE.CylinderGeometry(r * 0.8, r * 0.8, len * 0.8, 7, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), x, y + r * 0.35, z, 0, yaw, 0, 1, 0.9, 1), '#dfe4ea']); };
    log(-1.32, -0.15 + v * 0.12, 1.9, 0.105, 0.08 - v * 0.09, 0.27); if (v !== 1) log(-1.62, 0.2, 1.5, 0.085, -0.12, 0.25);
    const box = (x, y, z, w, h, d, ry, c) => g.push([tf(new THREE.BoxGeometry(w, h, d), x, y, z, 0, ry, 0), c]);
    const zs = v === 1 ? -1 : 1; // ammunition boxes, a rolled blanket, a tin, a helmet or a spade beside the way in
    box(0.72, 0.14, 1.12 * zs, 0.30, 0.19, 0.16, 0.5, '#4b4f33'); box(0.72, 0.245, 1.12 * zs, 0.31, 0.02, 0.17, 0.5, '#3a3d28'); if (v !== 2) { box(1.02, 0.12, 1.02 * zs, 0.30, 0.19, 0.16, -0.3, '#525636'); box(1.02, 0.225, 1.02 * zs, 0.12, 0.02, 0.03, -0.3, '#22231c'); }
    g.push([tf(new THREE.CylinderGeometry(0.11, 0.11, 0.62, 10).rotateX(Math.PI / 2), 1.12, 0.12, -0.72 * zs, 0, 0.5, 0, 1.1, 0.9, 1), '#5a5743']); for (const e of [-0.18, 0.18]) g.push([tf(new THREE.CylinderGeometry(0.116, 0.116, 0.025, 10).rotateX(Math.PI / 2), 1.12 + Math.sin(0.5) * e, 0.12, -0.72 * zs + Math.cos(0.5) * e, 0, 0.5, 0, 1.1, 0.9, 1), '#8a8060']);
    g.push([tf(new THREE.CylinderGeometry(0.035, 0.035, 0.09, 8), 0.98, 0.05, 0.62 * zs), '#9a9c98']);
    if (v === 0) g.push([tf(new THREE.SphereGeometry(0.14, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), 1.32, 0.03, -0.1, 0.1, 0, 0.1, 1, 0.95, 1.15), '#3c402c']);
    else { g.push([tf(new THREE.CylinderGeometry(0.016, 0.018, 0.55, 6), -0.45, 0.52, 1.38 * zs, 0.25, 0, 0.12), '#7a5a38']); box(-0.42, 0.24, 1.33 * zs, 0.16, 0.2, 0.02, 0.2, '#2e302c'); }
    const kit = mergeColored(g); kit.userData.shared = true; const K = 'brhole_' + 'abc'[v], mk = (geo, piece) => { const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); mat.userData.piece = piece; return { geo, mat }; };
    LIB[K] = [mk(bank, 'brbank'), mk(kit, K)]; FAR_FROM[K] = 80;
  }
  { // the smaller banks beside the trail: a smooth heap with snow on top
    const g = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), p = g.attributes.position, C = [];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 0.86 + 0.3 * gkNoise(Math.cos(a) * 1.6 + y * 1.4 + 9, Math.sin(a) * 1.6 + y + 9), t = gkSmooth((y - 0.42 + (gkNoise(Math.cos(a) * 3 + 30, Math.sin(a) * 3 + y * 3 + 30) - 0.5) * 0.7) * 3.4) * 0.96; p.setXYZ(i, x * k, y * (0.72 + 0.1 * k), z * k); C.push(0.25 + 0.62 * t, 0.19 + 0.70 * t, 0.135 + 0.80 * t); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j <= 8; j++) { const a = j * 17, b = a + 16; for (const q of ['X', 'Y', 'Z']) { const v = N['get' + q](a) + N['get' + q](b); N['set' + q](a, v); N['set' + q](b, v); } } g.userData.shared = true;
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); mat.userData.piece = 'brbank'; LIB.brmound = [{ geo: g, mat }]; FAR_FROM.brmound = 90;
  }
  return true;
}

/* ---------- Beams of light where the sun finds a gap in the trees ---------- */
let brBeams = null;
function brMakeBeams() { // after the shadows are worked out, so every beam stands where the sun really gets through
  if (brBeams) { woodsMapObjs.splice(woodsMapObjs.indexOf(brBeams), 1); scene.remove(brBeams); brBeams.geometry.dispose(); brBeams.material.dispose(); brBeams = null; } if (!ML.woods.beams) return;
  const spots = []; for (let k = 0; k < 6000 && spots.length < 90; k++) {
    const a = k % 5 < 3, x = a ? -15 + 32 * gkHash(k, 1) : -12 + 20 * gkHash(k, 1), z = a ? -60 + 108 * gkHash(k, 2) : -235 + 170 * gkHash(k, 2), y = groundY(x, z), L = 7; let lit = 1; for (const t of [0.2, 0.5, 1]) lit *= mlLit(x + ML_SUN.x * L * t / ML_SUN.y, y + L * t + 0.2, z + ML_SUN.z * L * t / ML_SUN.y); if (!lit) continue;
    let shade = 0; for (const d of [-2.2, 2.2]) shade += 1 - mlLit(x - ML_SUN.z * d, y + 3, z + ML_SUN.x * d); if (shade < 1 || spots.some(q => Math.hypot(q[0] - x, q[2] - z) < 3.2)) continue; spots.push([x, y, z, 0.35 + 0.55 * gkHash(k, 3) + 0.25 * shade, 9 + 5 * gkHash(k, 4)]);
  }
  const P = [], A = [], I = []; for (const [x, y, z, w, l] of spots) { const b = P.length / 3; for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(x, y - 0.3, z); A.push(s * w, t * l / ML_SUN.y, s, t); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('b', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I);
  brBeams = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { s: { value: ML_SUN }, t: mlU.mlTime, much: { value: ML.woods.beams }, haze: mlU.mlHazeD }, vertexShader: `
    attribute vec4 b; uniform vec3 s; varying vec2 u; varying float d, k; varying vec3 q; void main() { vec3 p = position + s * b.y, e = cameraPosition - p; p += normalize(cross(s, e)) * b.x; u = b.zw; d = length(cameraPosition - p); k = pow(max(dot(normalize(p - cameraPosition), s), 0.), 2.); q = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, fragmentShader: `
    uniform float t, much, haze; varying vec2 u; varying float d, k; varying vec3 q; void main() { float a = (1. - u.x * u.x); a *= a * smoothstep(0., .12, u.y) * smoothstep(1., .45, u.y); a *= .75 + .25 * sin(q.x * .9 + t * .35 + sin(q.y * .8 - t * .2) * 1.5);
      a *= smoothstep(1.5, 6., d) * exp(-pow(d * haze, 1.5)) * (.35 + 1.1 * k); gl_FragColor = vec4(vec3(1., .88, .68) * a * much, 1.); }` }));
  brBeams.userData.painted = true; brBeams.renderOrder = 3; brBeams.frustumCulled = false; brBeams.visible = mapMode === 'woods'; scene.add(brBeams); woodsMapObjs.push(brBeams);
}

/* ---------- Snow sliding off the branches, and wood flying when a shell bursts in the treetops ---------- */
let brSiftT = 2; const brChips = [], BR_CHIPS = 90; let brChipMesh = null, brChipAt = 0;
function brSift(x, y, z, n, wide) { for (let i = 0; i < n; i++) puff(smokePool, T1.set(x + rand(-wide, wide), y + rand(-0.6, 0.6), z + rand(-wide, wide)), { life: rand(1.6, 2.8), s0: rand(0.15, 0.4), s1: rand(0.9, 1.7), color: '#e6ebf2', op: 0.42, vx: rand(0, 0.4), vy: -rand(0.6, 1.6), grav: 1.3 }); }
function brBurst(x, y, z) { // a shell among the branches
  if (!ML.on || mapMode !== 'woods' || !ML.woods.splinters) return; const p = V(x, y, z), near = camera.position.distanceTo(p); lightFlash(p, 3.2); if (near > 90) return;
  puff(glowPool, p, { life: 0.16, s0: 9, s1: 5, color: '#fff0c8' }); for (let i = 0; i < 5; i++) puff(glowPool, T1.copy(p), { life: rand(0.5, 0.9), s0: 0.35, s1: 0.1, color: '#ffb050', vx: rand(-14, 14), vy: rand(-10, 3), vz: rand(-14, 14), grav: 9 });
  for (const t of brTreeSpots) if (Math.hypot(t[0] - x, t[1] - z) < 7 && Math.random() < 0.5) brSift(t[0], groundY(t[0], t[1]) + t[2] * rand(0.45, 0.8), t[1], 3, 1.3);
  if (!brChipMesh) { brChipMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 0.6, 4).rotateX(Math.PI / 2), lambert('#a5825a'), BR_CHIPS); brChipMesh.userData.painted = true; brChipMesh.frustumCulled = false; for (let i = 0; i < BR_CHIPS; i++) { brChips.push({ on: 0, p: V(), v: V(), r: V(), w: V(), s: 1 }); brChipMesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); } scene.add(brChipMesh); woodsMapObjs.push(brChipMesh); }
  for (let i = 0; i < 26; i++) { const c = brChips[brChipAt = (brChipAt + 1) % BR_CHIPS]; c.on = 1; c.p.copy(p); c.v.set(rand(-9, 9), rand(-9, 5), rand(-9, 9)); c.r.set(rand(0, 6), rand(0, 6), 0); c.w.set(rand(-9, 9), rand(-9, 9), 0); c.s = rand(0.5, 1.5); }
}
const brM = new THREE.Matrix4(), brQ = new THREE.Quaternion(), brE = new THREE.Euler(), brS = V();
let brOrderT = 0;
function brOrder() { // draw what is nearest first: whatever it hides then costs nothing (a quarter faster among all these trees)
  const c = camera.position, far = m => { const g = m.geometry && m.geometry.boundingSphere; if (g) m.renderOrder = clamp((g.center.distanceTo(c) - g.radius) / 300, 0, 0.9); };
  for (const L of dressLods) if (mlOurs(L)) { L.near.forEach(far); L.far.forEach(far); } terGroup.children.forEach(m => { far(m); m.renderOrder += 0.02; });
}
function brWoods(dt) { // every frame in the woods
  if (--brOrderT < 0) { brOrderT = 12; brOrder(); }
  if (ML.woods.sift && phase === 'foot' && (brSiftT -= dt) <= 0) { brSiftT = rand(1.2, 3.4) / ML.woods.sift; camera.getWorldDirection(T2); const list = brTreeSpots.filter(t => { const dx = t[0] - camera.position.x, dz = t[1] - camera.position.z, d = Math.hypot(dx, dz); return d > 4 && d < 26 && (dx * T2.x + dz * T2.z) / d > 0.4; }); if (list.length) { const t = pick(list); brSift(t[0] + rand(-1, 1), groundY(t[0], t[1]) + t[2] * rand(0.4, 0.75), t[1] + rand(-1, 1), 6, 0.7); } }
  let moved = false; brChips.forEach((c, i) => { if (!c.on) return; moved = true; c.v.y -= 9.8 * dt; c.p.addScaledVector(c.v, dt); c.r.addScaledVector(c.w, dt); const gy = groundY(c.p.x, c.p.z) + 0.03; if (c.p.y < gy) { c.p.y = gy; c.on = 0; c.r.x = 0.1; } brChipMesh.setMatrixAt(i, brM.compose(c.p, brQ.setFromEuler(brE.set(c.r.x, c.r.y, 0)), brS.setScalar(c.s))); }); if (moved) brChipMesh.instanceMatrix.needsUpdate = true;
}
