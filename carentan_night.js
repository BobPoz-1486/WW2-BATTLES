/* =====================================================================
   THE CAUSEWAY AT NIGHT (Part 1): moonlight with shadows, flares whose shadows move while they fall, water that mirrors the sky,
   moon, flares and fires, reeds, wrecks and telegraph wires. Works together with the light above. Settings: CONFIG.light.night
   ===================================================================== */
const MNT = ML.night, mntOn = ML.on && MNT.on;
ML_PLACES.road = { set: { sun: MNT.moon, sunColor: MNT.moonColor, sky: MNT.sky, skyColor: MNT.skyColor, haze: MNT.haze, clouds: MNT.clouds, brightness: MNT.brightness, glare: 0, eyes: 0, men: 0.4 }, dir: () => MOON_DIR, wide: 330, high: 250, mid: [0, 0, -205], box: [-230, -435, 460],
  haze: [[0.009, 0.015, 0.033], [0.030, 0.042, 0.075]], zenith: [0.002, 0.005, 0.016], glow: [0.10, 0.13, 0.20], disc: [1.5, 1.45, 1.25], cloudC: [0.035, 0.045, 0.075], stars: 1,
  kit: () => ({ x0: -45, z0: -440, nx: 91, nz: 481, group: null }), roots: () => causewayObjs };
NT_LEAFY.reed = 1; FAR_FROM.reed = 75; // (reeds sway like grass)

/* ---------- Reeds: thin blades and a few brown bulrushes ---------- */
function mntReeds() {
  if (!mntOn || LIB.reed) return; const P = [], C = [], NR = [], tri = (a, b, c, ca, cb, cc) => { P.push(...a, ...b, ...c); C.push(...ca, ...cb, ...cc); for (let i = 0; i < 3; i++) NR.push(0.3, 0.9, 0.3); };
  const low = [0.13, 0.15, 0.08], mid = [0.30, 0.33, 0.17], tip = [0.50, 0.47, 0.27], rush = [0.17, 0.10, 0.06];
  for (let k = 0; k < 15; k++) { const h1 = gkHash(k, 21), h2 = gkHash(k, 22), h3 = gkHash(k, 23), a = k * 2.4, r = 0.08 + h1 * 0.42, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.36 + h2 * 0.44, l = 0.05 + h3 * 0.16, w = 0.011 + h1 * 0.007, b = a + h3 * 3, px = Math.sin(b) * w, pz = -Math.cos(b) * w, dx = Math.cos(a + h2) * l, dz = Math.sin(a + h2) * l;
    const A = [x - px, 0, z - pz], B = [x + px, 0, z + pz], D = [x + dx * 0.3 - px, h * 0.6, z + dz * 0.3 - pz], E = [x + dx * 0.3 + px, h * 0.6, z + dz * 0.3 + pz], T = [x + dx, h, z + dz]; tri(A, B, D, low, low, mid); tri(D, B, E, mid, low, mid); tri(D, E, T, mid, mid, tip);
    if (k % 5 === 2) { const s = 0.026, y0 = h * 0.86, y1 = h * 1.06; for (const [ux, uz] of [[1, 0], [-0.5, 0.87], [-0.5, -0.87]]) { const vx = -ux * 0.5 - uz * 0.87, vz = ux * 0.87 - uz * 0.5, q = [x + dx * 0.8, z + dz * 0.8], a0 = [q[0] + ux * s, y0, q[1] + uz * s], b0 = [q[0] + vx * s, y0, q[1] + vz * s], a1 = [a0[0], y1, a0[2]], b1 = [b0[0], y1, b0[2]]; tri(a0, b0, a1, rush, rush, rush); tri(a1, b0, b1, rush, rush, rush); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NR, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.userData.shared = true;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.userData.piece = 'reed'; LIB.reed = [{ geo: g, mat }];
}
/* ---------- Wires between the telegraph poles, and wrecks in the marsh ---------- */
const mntPoles = []; // [x, z, fallen]
function mntWires() {
  if (!mntOn) return; const P = [];
  mntPoles.forEach(([x, z, down], i) => { const n = mntPoles[i + 1]; if (!n || down) return; const far = Math.abs(n[1] - z) > 40;
    for (const e of [-0.6, 0, 0.6]) { const y0 = groundY(x, z) + 6.5, hang = n[2] || far, y1 = hang ? groundY(x + 1.6, z - 9) + 0.1 : groundY(n[0], n[1]) + 6.5, x1 = hang ? x + 1.6 + e : n[0] + e, z1 = hang ? z - 9 - e * 2 : n[1]; let p = null; // (a wire to a fallen pole hangs down to the ground)
      for (let k = 0; k <= 8; k++) { const t = k / 8, q = [x + e + (x1 - x - e) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * (hang ? 0.9 : 0.75 + e * 0.15), z + (z1 - z) * t]; if (p) P.push(...p, ...q); p = q; } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#14161a' })));
}
const MNT_WRECKS = [[-13.5, -1.95, -48, 0.5, -0.16, 0.12], [13.8, -2.05, -122, 2.5, 0.12, -0.2], [-14.5, -2.1, -236, 3.5, -0.2, -0.1], [13.2, -2.0, -338, 0.2, 0.14, 0.17]]; // lorries that slid off the road: x, y, z, turn, nose, lean
function mntWrecks() {
  if (!mntOn || !MNT.wrecks) return; const q = new THREE.Quaternion(), list = [], old = [];
  for (const [x, y, z, ry, rx, rz] of MNT_WRECKS) { q.setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')); list.push({ n: 'wreck', m: new THREE.Matrix4().compose(V(x, y, z), q, V(1, 1, 1)) }); old.push(tf(new THREE.BoxGeometry(2.2, 1.9, 5.6), x, y + 1, z, rx, ry, rz)); gridRect(x, z, 1.4, 2.6, 1); }
  const m = new THREE.Mesh(mergeGeos(old), lambert('#23211e')); scene.add(m); dress(m, 'village', list, { tint: '#b9b2a6' });
}
/* ---------- Water: a dark mirror with small ripples ---------- */
let mntWater = null, mntOldWater = null; const mntFire = [{ value: V() }, { value: V() }], mntFireC = [{ value: new THREE.Color() }, { value: new THREE.Color() }];
function mntSetWater(p) { // the new water wherever the new light is, the old water otherwise
  const m = mlFlood || (mlFlood = causewayObjs.find(o => o.isMesh && o.material.type === 'MeshPhongMaterial')); if (!m) return; mntOldWater = mntOldWater || m.material; m.userData.painted = true;
  if (!p || !mntOn || p === ML_PLACES.gulch) { m.material = mntOldWater; return; }
  if (!mntWater) mntWater = new THREE.ShaderMaterial({ uniforms: Object.assign({ f0: mntFire[0], f1: mntFire[1], c0: mntFireC[0], c1: mntFireC[1] }, mlU), vertexShader: 'varying vec3 w; void main() { vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `
    varying vec3 w; uniform sampler2D cl, mlGrain; uniform vec3 s, zen, glow, disc, cloudC, mlEye, mlSunC, mlSkyC, mlFlP, mlFlC, f0, f1, c0, c1; uniform float t, stars, mlExp, mlHazeD; ${ML_TONE}${ML_SKY}
    float g(vec2 q) { return texture2D(mlGrain, q).r; }
    vec3 lamp(vec3 r, vec3 at, vec3 c) { vec3 v = r - normalize(at - w); v.y *= .32; float k = dot(v, v); return c * (3. * exp(-k * 190.) + .32 * exp(-k * 24.)); } // (ripples stretch a light into a long path)
    void main() {
      vec3 e = mlEye - w; float d = length(e); e /= d; vec2 q = w.xz; float T = t * .03;
      vec2 a = vec2(g(q * .19 + T) - g(q * .19 + .37 - T), g(q * .19 + .71 + T * .8) - g(q * .19 + .13 - T * .8)) + .6 * vec2(g(q * .61 - T * 2.) - g(q * .61 + .5 + T), g(q * .61 + .2 + T * 2.) - g(q * .61 + .8 - T));
      vec3 n = normalize(vec3(a.x * .16, 1., a.y * .16) * vec3(1. / (1. + d * .012), 1., 1. / (1. + d * .012))), r = reflect(-e, n); r.y = abs(r.y) + .004; r = normalize(r);
      vec3 sk = mlSkyAt(r) + lamp(r, w + s * 100., mlSunC) + lamp(r, mlFlP, mlFlC) + lamp(r, f0, c0) + lamp(r, f1, c1);
      float x = abs(w.x), out_ = -r.x * sign(w.x);                                                       // looking toward the road: its bank stands in the mirror
      if (w.z > -431. && x > 6. && out_ > .001) { float h = -1.5 + r.y * (x - 4.) / out_; sk = mix(sk, (mlSkyC * .5 + mlSunC * .12) * vec3(.10, .12, .06), smoothstep(.15, -.2, h)); }
      float f = .05 + .95 * pow(1. - max(dot(e, n), 0.), 4.);
      vec3 c = mix((mlSkyC + mlSunC * .15 + mlFlC * .10) * vec3(.030, .036, .024), sk, f);
      c = mix(mlHaze(-e, s), c * mlExp, exp(-pow(d * mlHazeD, 1.5))); gl_FragColor = vec4(mlTone(c), 1.);
    }` });
  const su = mlSky.material.uniforms; for (const k of ['cl', 's', 'zen', 'glow', 'disc', 'cloudC', 'stars', 't']) mntWater.uniforms[k] = su[k]; m.material = mntWater;
}
/* ---------- Flares: the light and a picture of its shadows, drawn again and again while it falls ---------- */
const mntCam = new THREE.PerspectiveCamera(90, 1, 4, 260); mntCam.layers.set(2); let mntRT = null, mntTick = 0, mntMark = 0;
function mntFlare(dt) {
  const I = flareLight.intensity; flareLight.intensity = 0; mlU.mlFlC.value.setRGB(1, 0.93, 0.78).multiplyScalar(I * MNT.flare); // (three.js's own flare light would shine through everything)
  fireLights.forEach((l, i) => { mntFire[i].value.copy(l.position); mntFireC[i].value.copy(l.color).multiplyScalar(l.intensity * 0.8); });
  const hz = ML_PLACES.road.haze; mlU.mlHzA.value.set(...hz[0]).addScalar(I * MNT.flare * 0.012); mlU.mlHzB.value.set(...hz[1]).addScalar(I * MNT.flare * 0.03); // the haze lights up too
  if (I <= 0) { mlU.mlFlR.value = 0; mntTick = 0; return; }
  flareGlow.scale.setScalar(Math.min(9, 1.5 + flare.pos.distanceTo(camera.position) * 0.07));
  mlU.mlFlP.value.copy(flare.pos); if (!MNT.flareShadows || quality.level === 'low') { mlU.mlFlR.value = 0; return; }
  if ((mntMark -= dt) <= 0) { mntMark = 1; scene.traverse(o => { if (o.isMesh && o.material.type === 'MeshLambertMaterial' && !o.material.transparent && !NT_LEAFY[o.material.userData.piece]) o.layers.enable(2); }); camera.traverse(o => o.layers.disable(2)); } // what throws shadows
  if (mntTick-- > 0) return; mntTick = quality.level === 'high' ? 2 : 4;
  if (!mntRT) { const n = mlTouch ? 768 : 1280; mntRT = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); }
  const x = camera.position.x, z = camera.position.z - 12, dx = flare.pos.x - x, dz = flare.pos.z - z, d = Math.hypot(dx, flare.pos.y, dz); // aimed at the ground round you
  mntCam.position.copy(flare.pos); mntCam.up.set(0, 0, -1); mntCam.lookAt(x, 0, z); mntCam.fov = 2 * Math.atan(62 / d) * 180 / Math.PI; mntCam.updateProjectionMatrix(); mntCam.updateMatrixWorld(); mlU.mlFlM.value.multiplyMatrices(mntCam.projectionMatrix, mntCam.matrixWorldInverse);
  const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), bg = scene.background; scene.background = null; const keep = dressTick; dressTick = 1e9; mlU.mlFlT.value = null; mlU.mlOn.value = 4;
  renderer.setClearColor(0xffffff, 1); renderer.setRenderTarget(mntRT); renderer.clear(); renderer.render(scene, mntCam); renderer.setRenderTarget(null); renderer.setClearColor(cc, ca); scene.background = bg; dressTick = keep; mlU.mlOn.value = 1; mlU.mlFlT.value = mntRT.texture; mlU.mlFlR.value = 1;
}
