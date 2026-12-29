/* =====================================================================
   ACROSS THE VOLGA BY NIGHT (Part 1): the burning city as a glow behind the ruins, the river that mirrors it, moonlight on the
   bank, fires and flares that throw moving shadows, a ravine with real earth walls, wooden boats. Works together with the light
   above. Settings: CONFIG.light.volga
   ===================================================================== */
const SN = ML.volga, snOn = ML.on && SN.on;
const mlTone1 = v => { const k = (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14); return Math.pow(Math.min(1, Math.max(0, k)), 1 / 2.2); }; // (the same curve as in ML_TONE)
const ML_PLACES = {
  volga: { map: 'city', set: { sun: SN.moon, sunColor: SN.moonColor, sky: SN.sky, skyColor: SN.skyColor, haze: SN.haze, clouds: SN.clouds, brightness: SN.brightness, glare: 0, eyes: 0.7, men: 0.35 }, dir: () => MOON_DIR, wide: 330, high: 250, mid: [0, 0, -145], box: [-180, -330, 360],
    haze: [[0.010, 0.014, 0.028], SN.cityGlow.map(v => v * 0.20)], zenith: [0.003, 0.005, 0.014], glow: [0.10, 0.13, 0.20], disc: [1.5, 1.45, 1.25], cloudC: [0.040, 0.044, 0.062], stars: 1,
    kit: () => ({ x0: -60, z0: -310, nx: 121, nz: 331, group: null }), roots: () => volgaMapObjs },
};
// the sky in any direction (for the sky itself and its mirror in the water): haze, dark blue, smoke clouds lit from below by the burning city, moon, stars
const ML_SKY = `
  float mlStar(vec3 v) { vec3 p = v * 95., i = floor(p), f = fract(p) - .5; float h = fract(sin(dot(i, vec3(127.1, 311.7, 74.7))) * 43758.5453); return step(.982, h) * smoothstep(.34, .05, length(f)) * (.25 + 20. * (h - .982) * 2.5); }
  vec3 mlSkyAt(vec3 v) { float y = max(v.y, 0.), k = max(dot(v, s), 0.); vec3 hz = mlHaze(v, s); float city = smoothstep(-.5, .9, -v.z);
    vec3 c = mix(hz, zen, 1. - exp(-y * mix(7., 5.5, city))) + glow * (.22 * pow(k, 24.) + .8 * pow(k, 260.));
    vec4 q = texture2D(cl, vec2(atan(v.x, v.z) / 6.28318 + .5 + t * .0003, y)); vec3 w = cloudC * mix(vec3(.50, .56, .66), vec3(1.02, .98, .92), q.g) * (1. + .5 * pow(k, 6.)) + mlHzB * city * (1.2 - .5 * q.g) * exp(-y * 4.2);
    if (stars > .5) c += vec3(.75, .85, 1.) * mlStar(v) * smoothstep(.06, .4, y) * .5 + glow * q.r * 1.6 * pow(k, 14.);
    return mix(c, mix(hz, w, smoothstep(.01, .22, y)), q.r * .9) + disc * smoothstep(.99985, .99995, k) * (1. - .7 * q.r * stars); }`;
let mlPlace = null, mlH = () => 0; const mlBg = new THREE.Color(), mlHidden = [];
const shT = new THREE.Quaternion(), shN = V(), mlN = (x, z, out) => out.set(0, 1, 0);
const mlWhere = () => mapMode === 'city' && snOn ? ML_PLACES.volga : null;
function mlGo(p) { // the light moves to another place: another sun or moon, another sky
  const s = p.set, h = (s.sunHeight || 0) * Math.PI / 180, a = (s.sunSide || 0) * Math.PI / 180; mlPlace = p; mlH = groundY; mlKey = ''; mlWait = 0;
  ML_SUN.set(-Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)); if (p.dir) ML_SUN.copy(p.dir()); ML_MID.set(...p.mid); mlMen.material.opacity = s.men || 0.62; mlU.mlFlC.value.set(0); mlU.mlFlR.value = 0;
  mlU.mlSunC.value.copy(mlC(s.sunColor)).multiplyScalar(s.sun); mlU.mlSkyC.value.copy(mlC(s.skyColor)).multiplyScalar(s.sky); mlU.mlHazeD.value = s.haze; mlU.mlHzA.value.set(...p.haze[0]); mlU.mlHzB.value.set(...p.haze[1]); mlU.mlBox.value.set(...p.box); mlU.mlWH.value.set(p.wide, p.high);
  mlBg.setRGB(...p.haze[0].map(v => mlTone1(v) * 0.9));
  Object.assign(mlCam, { left: -p.wide / 2, right: p.wide / 2, top: p.high / 2, bottom: -p.high / 2 }); mlCam.updateProjectionMatrix(); mlCam.position.copy(ML_MID).addScaledVector(ML_SUN, ML_FAR / 2); mlCam.lookAt(ML_MID); mlCam.updateMatrixWorld(); mlU.mlM.value.multiplyMatrices(mlCam.projectionMatrix, mlCam.matrixWorldInverse);
  const [bx, bz, bs] = p.box; Object.assign(mlTop, { left: -bs / 2, right: bs / 2, top: bs / 2, bottom: -bs / 2 }); mlTop.updateProjectionMatrix(); mlTop.position.set(bx + bs / 2, 100, bz + bs / 2); mlTop.up.set(0, 0, -1); mlTop.lookAt(bx + bs / 2, 0, bz + bs / 2); mlTop.updateMatrixWorld();
  if (mlRT) { mlRT.dispose(); mlRT = null; } if (mlSky) { mlSky.material.uniforms.cl.value.dispose(); mlSky.geometry.dispose(); scene.remove(mlSky, mlGlare); mlSky = null; }
  mlMakeSky(s.clouds, p); snSetWater(true); if (!mlMen.parent) scene.add(mlMen);
  for (const o of mlHidden) o.visible = true; mlHidden.length = 0; for (const o of scene.children) if (o !== mlSky && o !== mlGlare && (o.isPoints || (o.isSprite && o.position.y > 200 && o.scale.x > 200))) mlHidden.push(o); // the old grey clouds, the moon and the stars
  for (const f of CITY_FIRES) if (f[3] > 3.4) snGlows.push(snGlow(f));
}
function mlLeave() { mlPlace = null; snSetWater(false); mlU.mlOn.value = 0; for (const o of mlHidden) o.visible = true; mlHidden.length = 0; if (mlSky) mlSky.visible = mlGlare.visible = false; mlMen.visible = false; for (const g of snGlows.splice(0)) scene.remove(g); applyDawn(foot.dawn); for (const L of dressLods) L.on = null; dressTick = 0; }
const mlOurs = L => { if (L.map === undefined) { let o = (L.near[0] || L.far[0] || {}).parent; while (o && o.parent && o.parent !== scene) o = o.parent; L.map = o === houseGroup ? 'house' : o === pushGroup ? 'push' : 'city'; } return L.map === mapMode; }; // does this patch of scenery belong to the map you are on?
// smoke over the bigger fires, lit from below
const snGlows = [], snGlow = ([x, y, z, s]) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: '#ff5a1c', depthWrite: false, blending: THREE.AdditiveBlending, fog: false, transparent: true, opacity: 0.2 })); sp.position.set(x, y + s * 2.2, z); sp.scale.set(s * 13, s * 10, 1); scene.add(sp); return sp; };

/* ---------- The river: a dark mirror with ripples; the burning city, the fires and the flares stand in it as long paths of light ---------- */
let snWater = null, snOld = null, snMesh = null; const snF = { value: [150, -150, 3, 0, 0, 0].map(() => new THREE.Vector4()) };
function snSetWater(on) {
  const m = snMesh || (snMesh = volgaMapObjs.find(o => o.isMesh && o.material.type === 'MeshPhongMaterial')); if (!m) return; snOld = snOld || m.material; m.userData.painted = true;
  if (!on) { m.material = snOld; return; }
  const far = CITY_FIRES.filter(f => f[3] < 7 && Math.abs(f[0]) < 330 && Math.abs(f[0]) > 45).sort((a, b) => b[2] * 0.4 + b[3] * 14 - a[2] * 0.4 - a[3] * 14), pickd = [[155, 14, -28, 3.6], [-150, 42, -150, 2.4], [3, 3, -14, 0.8]];
  for (const f of far) if (pickd.length < 6 && pickd.every(p => Math.abs(p[0] - f[0]) > 45)) pickd.push([f[0], f[1] + 3, f[2], 1.5]); pickd.forEach((p, i) => snF.value[i].set(...p));
  if (!snWater) snWater = new THREE.ShaderMaterial({ uniforms: Object.assign({ fires: snF }, mlU), vertexShader: 'varying vec3 w; void main() { vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `
    varying vec3 w; uniform sampler2D cl, mlGrain; uniform vec4 fires[6]; uniform vec3 s, zen, glow, disc, cloudC, mlEye, mlSunC, mlSkyC, mlFlP, mlFlC; uniform float t, stars, mlExp, mlHazeD, mlFlW; ${ML_TONE}${ML_SKY}
    float g(vec2 q) { return texture2D(mlGrain, q).r; }
    vec3 lamp(vec3 r, vec3 at, vec3 c, float wide) { vec3 v = r - normalize(at - w); v.y *= .22; float k = dot(v, v); k /= wide; return c * (2.6 / (1. + k * k * 90000.) + .34 / (1. + k * 70. + k * k * 2500.)); } // (ripples stretch a light into a long path)
    void main() {
      vec3 e = mlEye - w; float d = length(e); e /= d; vec2 q = w.xz; float T = t * .035;
      vec2 a = 1.35 * (vec2(g(q * .13 + T), g(q * .13 + .71 - T * .8)) - .73) + (d < 160. ? .95 * (vec2(g(q * .47 - T * 2.), g(q * .47 + .2 + T * 2.)) - .73) : vec2(0.));
      float calm = 1. / (1. + d * .007); vec3 n = normalize(vec3(a.x * .30 * calm, 1., a.y * .30 * calm)), r = reflect(-e, n); r.y = abs(r.y) + .004; r = normalize(r);
      vec3 sk = mlSkyAt(r);
      if (r.z < 0.) { float b = atan(r.x, -r.z) * 9., h = .030 + .055 * g(vec2(floor(b * 2.) * .173, .3)) * step(.35, g(vec2(floor(b * 2.) * .071, .8))) + .02 * smoothstep(120., 20., w.z); sk = mix(sk, vec3(.010, .008, .008), .85 * smoothstep(h + .02, h - .01, r.y)); } // the dark bank and the ruins on it
      for (int i = 0; i < 6; i++) sk += lamp(r, fires[i].xyz, vec3(1., .30, .06) * fires[i].w * .42 * (.85 + .15 * sin(t * (5. + float(i)) + float(i) * 2.)), 1. + .5 * fires[i].w);
      sk += lamp(r, w + s * 100., mlSunC * 1.4, 1.) + (mlFlW > 100. ? lamp(r, mlFlP, mlFlC, 2.) : vec3(0.));
      float f = .06 + .94 * pow(1. - max(dot(e, n), 0.), 4.);
      vec3 c = mix((mlSkyC + mlSunC * .2 + (mlFlW > 100. ? mlFlC * .12 : vec3(0.)) + mlHzB * .4) * vec3(.05, .065, .06), sk, f);
      float shore = smoothstep(13.6, 10.6, w.z + .7 * sin(w.x * .5 + t * .7) + 1.2 * a.x); c += (mlSunC * .10 + mlSkyC * .25 + mlHzB * .10) * shore * smoothstep(.45, .75, g(q * .35 + T)); // a little foam where it meets the bank
      c = mix(mlHaze(-e, s), c * mlExp, exp(-pow(d * mlHazeD * .6, 1.5))); gl_FragColor = vec4(mlTone(c), 1.);
    }` });
  const su = mlSky.material.uniforms; for (const k of ['cl', 's', 'zen', 'glow', 'disc', 'cloudC', 'stars', 't']) snWater.uniforms[k] = su[k]; m.material = snWater;
}

/* ---------- One light throws moving shadows: the green flare first, then a German flare, else the fire nearest to you ---------- */
const snCam = new THREE.PerspectiveCamera(90, 1, 4, 260); snCam.layers.set(2); let snRT = null, snTick = 0, snMark = 0, snFire = null, snK = 0, snMode = ''; const snAt = V(), snDir = V();
function snLamp(dt) {
  const G = greenFlare.t > 0 ? greenFlare.light.intensity : 0, I = flareLight.intensity, C = mlU.mlFlC.value, hz = ML_PLACES.volga.haze; let mode = G > 0 ? 'green' : I > 0 ? 'flare' : 'fire';
  const s0 = ML_PLACES.volga.set; mlU.mlSkyC.value.copy(mlC(s0.skyColor)).multiplyScalar(s0.sky); mlU.mlSkyC.value.r += G * 0.02 + I * 0.03; mlU.mlSkyC.value.g += G * 0.11 + I * 0.028; mlU.mlSkyC.value.b += G * 0.035 + I * 0.022; // (some of it finds its way into every corner)
  flareLight.intensity = 0; greenFlare.light.intensity = 0; mlU.mlHzA.value.set(...hz[0]); mlU.mlHzB.value.set(...hz[1]).multiplyScalar(0.94 + 0.06 * Math.sin(mt * 3.1) * Math.sin(mt * 1.7)); // (three.js's own flare lights would shine through everything)
  if (mode === 'fire') {
    const cx = camera.position.x, cz = camera.position.z; let best = null, bd = SN.fireReach + 25; for (const f of groundFires) { const d = Math.hypot(f.p.x - cx, f.p.z - cz) - (f === snFire ? 4 : 0); if (d < bd) { bd = d; best = f; } }
    if (best !== snFire && snK > 0) snK = Math.max(0, snK - dt * 2.5); else { snFire = best; snK = Math.min(1, snK + dt * 2.5); } // (from one fire to the next without a jump)
    if (!snFire || !SN.fireShadows) { C.set(0); mlU.mlFlR.value = 0; return; }
    if (snFire.light) snFire.light.intensity *= 1 - snK; const w = 0.86 + 0.09 * Math.sin(mt * 11) + 0.08 * Math.sin(mt * 17.3 + 1) + 0.05 * Math.sin(mt * 29);
    mlU.mlFlP.value.set(snFire.p.x + 0.12 * Math.sin(mt * 7), Math.max(1.5, snFire.p.y + 1.2) + 0.12 * Math.sin(mt * 9.1), snFire.p.z + 0.12 * Math.sin(mt * 8.3)); C.setRGB(1, 0.42, 0.13).multiplyScalar(SN.fire * snFire.size * w * snK); mlU.mlFlW.value = SN.fireReach; mlU.mlFlQ.value = 0.02;
  } else {
    snFire = null; snK = 0; const F = mode === 'green' ? greenFlare.sp.position : flare.pos; mlU.mlFlP.value.copy(F); mlU.mlFlW.value = 420; mlU.mlFlQ.value = 0;
    if (mode === 'green') { C.setRGB(0.30, 1, 0.36).multiplyScalar(G * SN.greenFlare); mlU.mlHzA.value.x += G * 0.004; mlU.mlHzA.value.y += G * 0.018; mlU.mlHzA.value.z += G * 0.006; mlU.mlHzB.value.y += G * 0.03; }
    else { C.setRGB(1, 0.93, 0.78).multiplyScalar(I * SN.flare); mlU.mlHzA.value.addScalar(I * SN.flare * 0.010); mlU.mlHzB.value.addScalar(I * SN.flare * 0.015); flareGlow.scale.setScalar(Math.min(9, 1.5 + flare.pos.distanceTo(camera.position) * 0.07)); }
  }
  if (mode !== snMode) { snMode = mode; snTick = 0; }
  if (quality.level === 'low') { mlU.mlFlR.value = 0; return; }
  if ((snMark -= dt) <= 0) { snMark = 1; scene.traverse(o => { if (o.isMesh && o.material.type === 'MeshLambertMaterial' && !o.material.transparent && !NT_LEAFY[o.material.userData.piece] && (o.isInstancedMesh || !o.geometry.attributes.position || (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)).radius < 500)) o.layers.enable(2); }); camera.traverse(o => o.layers.disable(2)); } // what throws shadows
  if (snTick-- > 0) return; snTick = quality.level === 'high' ? 3 : 5;
  if (!snRT) { const n = mlTouch ? 640 : 1024; snRT = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); }
  const P = mlU.mlFlP.value; snCam.position.copy(P);
  if (mode === 'fire') { camera.getWorldDirection(snDir); snAt.copy(camera.position).addScaledVector(snDir, 6); snAt.y = 0.6; if (Math.hypot(snAt.x - P.x, snAt.z - P.z) < 5) snAt.copy(camera.position).setY(0.6); snCam.up.set(0, 1, 0); snCam.near = 0.7; snCam.far = SN.fireReach + 10; snCam.fov = 112; } // looks from the fire toward you
  else { const x = camera.position.x, z = camera.position.z - (mode === 'green' ? 0 : 12); snAt.set(x, 0, z); snCam.up.set(0, 0, -1); snCam.near = 4; snCam.far = 260; snCam.fov = Math.min(100, 2 * Math.atan(62 / Math.max(20, P.distanceTo(snAt))) * 180 / Math.PI); }
  snCam.lookAt(snAt); snCam.updateProjectionMatrix(); snCam.updateMatrixWorld(); mlU.mlFlM.value.multiplyMatrices(snCam.projectionMatrix, snCam.matrixWorldInverse);
  const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), bg = scene.background; scene.background = null; const keep = dressTick; dressTick = 1e9; mlU.mlFlT.value = null; mlU.mlOn.value = 4;
  renderer.setClearColor(0xffffff, 1); renderer.setRenderTarget(snRT); renderer.clear(); renderer.render(scene, snCam); renderer.setRenderTarget(null); renderer.setClearColor(cc, ca); scene.background = bg; dressTick = keep; mlU.mlOn.value = 1; mlU.mlFlT.value = snRT.texture; mlU.mlFlR.value = 1;
}
let snOrderT = 0; const snFar = m => { const g = m.geometry && (m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere)); if (g) m.renderOrder = clamp((m.localToWorld(T1.copy(g.center)).distanceTo(camera.position) - g.radius) / 400, 0, 0.9); };
function snOrder() { // draw what is nearest first: whatever it hides then costs nothing
  if (--snOrderT > 0) return; snOrderT = 15; for (const L of dressLods) if (mlOurs(L)) { L.near.forEach(snFar); L.far.forEach(snFar); }
  for (const o of volgaMapObjs) if (o.isMesh && !o.material.transparent && o !== mlSky) { snFar(o); if (o.geometry.boundingSphere.radius > 500) o.renderOrder = 0.95; } // (the ground and the river last: the walls and the wreckage hide much of them)
}
let snEmberT = 0;
function snEmbers(dt) { if ((snEmberT -= dt) > 0) return; snEmberT = 0.11 / DETAIL; const f = groundFires.length && pick(groundFires); if (f && Math.hypot(f.p.x - camera.position.x, f.p.z - camera.position.z) < 45) puff(glowPool, T1.copy(f.p).add(T2.set(rand(-0.6, 0.6), rand(0.4, 1.4), rand(-0.6, 0.6))), { life: rand(1.6, 3.2), s0: 0.09, s1: 0.03, color: '#ffa040', vx: rand(0, 0.9), vy: rand(1.6, 3.4), vz: rand(-1.1, 0.1) }); } // sparks

/* ---------- The ravine: one crumbling earth wall that follows the walking map, instead of flat slabs ---------- */
const snEarthMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); snEarthMat.userData.piece = 'bank';
function snBanks(add) { // (called while only the ravine is on the walking map)
  const S = 0.5, X0 = -62, Z0 = -133, NX = 249, NZ = 269, D = new Float32Array(NX * NZ), open = (x, z) => z >= 0 || z < -130 || gridAt(x, z) !== 1, R = 6;
  const cells = new Uint8Array(140 * 150); for (let j = 0; j < 150; j++) for (let i = 0; i < 140; i++) cells[j * 140 + i] = open(-70 + i + 0.5, -140 + j + 0.5) && Math.abs(-70 + i + 0.5) < 60.5 ? 1 : (-140 + j >= 0 ? 1 : 0);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { // how far from the nearest place you can walk
    const x = X0 + i * S, z = Z0 + j * S, ci = Math.floor(x + 70), cj = Math.floor(z + 140); let b = R; if (cells[cj * 140 + ci]) b = 0;
    else for (let q = -R; q <= R && b > 0; q++) for (let p = -R; p <= R; p++) { const u = ci + p, v = cj + q; if (u < 0 || v < 0 || u >= 140 || v >= 150 || !cells[v * 140 + u]) continue; const dx = Math.max(u - 70 - x, x - u + 69, 0), dz = Math.max(v - 140 - z, z - v + 139, 0), d = Math.hypot(dx, dz); if (d < b) b = d; }
    D[j * NX + i] = b;
  }
  for (let k = 0; k < 2; k++) { const B = D.slice(); for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) { const c = j * NX + i; if (D[c] > 0) B[c] = (D[c] * 4 + D[c - 1] + D[c + 1] + D[c - NX] + D[c + NX]) / 8; } D.set(B); } // rounder corners
  const HGT = new Float32Array(NX * NZ), top = (x, z) => (6.3 + 2.4 * gkNoise(x / 9 + 3, z / 9) + 0.9 * gkNoise(x / 2.6, z / 2.6 + 8)) * gkSmooth((61 - Math.abs(x)) / 16);
  const H = (i, j) => { const d0 = D[j * NX + i]; if (d0 <= 0) return -0.05; const x = X0 + i * S, z = Z0 + j * S, rib = gkNoise(x / 1.7 + 20, z / 1.7), d = Math.max(0, d0 - 1.1 * rib * rib - 0.25 * gkNoise(x * 1.3, z * 1.3 + 4)), t = top(x, z); // (ribs washed out by the rain)
    return 0.9 * gkSmooth(d / 1.1) + Math.max(0, t - 0.9) * (0.80 * gkSmooth((d - 0.35) / 1.9) + 0.20 * gkSmooth((d - 1.8) / 3)) + 0.12 * gkNoise(x * 1.9, z * 1.9) * gkSmooth(d); };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) HGT[j * NX + i] = H(i, j);
  const P = [], NR = [], C = [], I = [], id = new Int32Array(NX * NZ).fill(-1), n = V();
  const vert = (i, j, dy) => { const c = j * NX + i, x = X0 + i * S, z = Z0 + j * S, y = HGT[c], l = HGT[c - (i > 0 ? 1 : 0)], r = HGT[c + (i < NX - 1 ? 1 : 0)], u = HGT[c - (j > 0 ? NX : 0)], w = HGT[c + (j < NZ - 1 ? NX : 0)]; n.set(l - r, 2 * S, u - w).normalize(); P.push(x, y + dy, z); NR.push(n.x, n.y, n.z);
    const lay = 0.5 + 0.5 * Math.sin(y * 2.3 + 1.4 * gkNoise(x / 7, z / 7)), wet = 0.62 + 0.38 * gkSmooth(y / 2.2), k = wet * (0.80 + 0.32 * lay) * (0.88 + 0.24 * gkNoise(x * 1.1 + 5, z * 1.1)), crest = gkSmooth((n.y - 0.72) / 0.2) * gkSmooth((y - 3) / 2); // layers of clay and loam, wet at the foot, dry grass on top
    C.push((0.50 + 0.06 * lay - 0.14 * crest) * k, (0.40 + 0.03 * lay - 0.06 * crest) * k, (0.29 - 0.10 * crest) * k); return P.length / 3 - 1; };
  const fine = (i, j) => { const c = j * NX + i, a = [D[c], D[c + 1], D[c + NX], D[c + NX + 1]]; return Math.max(...a) > 0 && Math.min(...a) < 4.6; };
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) if (fine(i, j)) { const g = (a, b) => { const c = b * NX + a; return id[c] < 0 ? id[c] = vert(a, b, 0) : id[c]; }, a = g(i, j), b = g(i + 1, j), c = g(i, j + 1), d = g(i + 1, j + 1); if ((i + j) % 2) I.push(a, c, b, b, c, d); else I.push(a, c, d, a, d, b); }
  const T = 6, far = new Map(), fv = (i, j) => { const k = j * NX + i; if (!far.has(k)) far.set(k, vert(i, j, -0.35)); return far.get(k); }; // the flat top, in bigger pieces
  for (let j = 0; j + T < NZ; j += T) for (let i = 0; i + T < NX; i += T) { if (Math.min(D[j * NX + i], D[j * NX + i + T], D[(j + T) * NX + i], D[(j + T) * NX + i + T]) < 3) continue; const a = fv(i, j), b = fv(i + T, j), c = fv(i, j + T), d = fv(i + T, j + T); I.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(NR, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I); const m = new THREE.Mesh(geo, snEarthMat); m.userData.painted = true; add(m);
  // clods and stones at the foot, roots hanging out of the edge, planks shoring up the clay
  const bits = [], at = (x, z) => { const i = Math.round((x - X0) / S), j = Math.round((z - Z0) / S); return i < 0 || j < 0 || i >= NX || j >= NZ ? [0, 0] : [D[j * NX + i], HGT[j * NX + i]]; };
  for (let k = 0; k < 2600; k++) { const x = rand(-22, 14), z = rand(-129, 1), [d, y] = at(x, z);
    if (d > 0.05 && d < 0.9 && k % 3) { const s = rand(0.10, 0.34); bits.push([tf(new THREE.DodecahedronGeometry(s, 0), x, y + s * 0.2, z, rand(0, 3), rand(0, 3), 0, 1.3, 0.75, 1), pick(['#6d5a45', '#5b4a39', '#776a5a'])]); }
    else if (y > 4.6 && d > 1.6 && d < 2.6 && k % 2) bits.push([tf(new THREE.CylinderGeometry(0.012, 0.03, rand(0.6, 1.5), 4), x, y - 0.3, z, rand(-0.9, 0.9), 0, rand(-0.9, 0.9)), '#2e241b']); }
  for (const [x0, z0, side] of [[5.4, -30, 1], [-10.6, -66, -1], [5.7, -92, 1], [-5.4, -20, -1]]) { let x = x0; while (Math.abs(x - x0) < 4 && at(x, z0)[1] < 0.35) x += side * 0.1; for (let p = 0; p < 4; p++) { bits.push([tf(new THREE.BoxGeometry(0.06, 0.26, 4.6), x - side * 0.05 + side * p * 0.05, 0.25 + p * 0.31, z0, 0, rand(-0.03, 0.03), rand(-0.05, 0.05)), pick(['#6a563e', '#5a4934', '#75614a'])]); } for (const e of [-1.9, 0, 1.9]) bits.push([tf(new THREE.CylinderGeometry(0.07, 0.08, 1.9, 6), x - side * 0.14, 0.8, z0 + e, 0, 0, side * -0.06), '#4b3c2b']); }
  const b = new THREE.Mesh(mergeColored(bits), tColorMat); b.userData.painted = true; add(b);
}
function snMound(x, z, w, h, d) { // a heap of thrown-up earth
  const g = new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), n = 0.82 + 0.36 * gkNoise(X * 2.3 + x, Z * 2.3 + z), k = 0.8 + 0.4 * gkNoise(X * 5 + z, Z * 5 + Y * 3); p.setXYZ(i, x + X * w * n, Y * h * n - 0.04, z + Z * d * n); c.set([0.47 * k, 0.38 * k, 0.28 * k], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, snEarthMat); m.userData.painted = true; return m;
}
function snTruck(x, z, ry) { // a burnt-out lorry: bare frame, cab without glass, hoops of the canvas, wheels down to the rims
  const L = [], C = ['#3a2c22', '#2c2420', '#4a3426', '#33302c'], b = (w, h, d, X, Y, Z, rx = 0, rz = 0) => L.push([tf(new THREE.BoxGeometry(w, h, d), X, Y, Z, rx, 0, rz), C[L.length % 4]]);
  for (const s of [-1, 1]) { b(0.12, 0.2, 5.6, s * 0.45, 0.72, 0); for (const zz of [-1.9, -0.9, 2.0]) L.push([tf(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 12).rotateZ(Math.PI / 2), s * 0.88, 0.42, zz), '#1d1b1a'], [tf(new THREE.CylinderGeometry(0.2, 0.2, 0.27, 8).rotateZ(Math.PI / 2), s * 0.88, 0.42, zz), '#4a3426']); // (front is +z)
    b(0.05, 0.62, 3.3, s * 1.05, 1.28, -1.15); b(0.42, 0.06, 1.1, s * 0.86, 0.96, 2.0, 0.1); b(0.06, 0.62, 1.15, s * 0.82, 1.2, 0.95); for (const zz of [0.42, 1.5]) b(0.07, 0.75, 0.07, s * 0.8, 1.85, zz, zz > 1 ? -0.12 : 0); b(0.05, 0.42, 1.15, s * 0.42, 1.22, 2.1); }
  b(2.1, 0.08, 3.3, 0, 0.95, -1.15); b(2.1, 0.55, 0.05, 0, 1.25, 0.45); b(2.1, 0.5, 0.05, 0.05, 0.9, -2.85, 0.9); b(1.7, 0.06, 1.2, 0, 2.23, 0.95, 0.04, 0.06); b(1.6, 0.06, 0.07, 0, 1.5, 1.5); b(0.8, 0.05, 1.15, 0.1, 1.45, 2.1, 0.05, 0.12); b(0.8, 0.62, 0.07, 0, 1.1, 2.68); b(1.7, 0.14, 0.12, 0, 0.72, 2.85); b(0.6, 0.5, 0.8, 0, 1.0, 2.1); b(1.5, 0.35, 0.4, 0, 1.12, 0.7);
  for (const [zz, a] of [[-2.6, 0.12], [-1.7, -0.05], [-0.8, 0.02], [0.1, -0.1]]) { const P = [[-1.03, 1.55], [-1.0, 2.35], [-0.6, 2.72], [0, 2.82], [0.6, 2.72], [1.0, 2.35], [1.03, 1.55]]; for (let k = 0; k < 6; k++) { const [x0, y0] = P[k], [x1, y1] = P[k + 1]; L.push([tf(new THREE.BoxGeometry(0.045, Math.hypot(x1 - x0, y1 - y0) + 0.04, 0.045), (x0 + x1) / 2, (y0 + y1) / 2, zz + a * ((y0 + y1) / 2 - 1.5), a, 0, -Math.atan2(x1 - x0, y1 - y0)), '#2c2724']); } }
  const m = new THREE.Mesh(mergeColored(L), tColorMat); m.userData.painted = true; m.position.set(x, -0.12, z); m.rotation.set(0.03, ry, 0.1, 'YXZ'); return m;
}
function snTram() { // the burnt tram: posts and window holes instead of a solid block, seats inside, charred roof
  const L = [], C = ['#5e2f22', '#4c2a20', '#3a2a24', '#6a3a2a'], b = (w, h, d, X, Y, Z, c, rx = 0, rz = 0) => L.push([tf(new THREE.BoxGeometry(w, h, d), X, Y, Z, rx, 0, rz), c || C[L.length % 4]]);
  b(2.5, 0.16, 10.8, 0, 0.72, 0, '#2a2522'); for (const s of [-1, 1]) { for (let k = 0; k < 7; k++) { const z = -4.6 + k * 1.53; b(0.07, 0.95, 1.5, s * 1.26, 1.26, z); if (k !== 5 || s < 0) b(0.05, 0.1, 1.5, s * 1.26, 1.78, z, '#8a7a5a'); b(0.09, 1.25, 0.12, s * 1.25, 2.35, z - 0.76, '#3a2620'); if ((k * 7 + s) % 3 === 0) b(0.03, 0.4, 1.3, s * 1.25, 2.75, z, '#241f1c'); } b(0.09, 1.25, 0.12, s * 1.25, 2.35, 5.35, '#3a2620'); b(0.1, 0.24, 10.9, s * 1.25, 3.02, 0, '#4c2a20'); b(0.5, 0.12, 8.8, s * 0.88, 1.15, 0, '#2c211a'); b(0.05, 0.5, 8.8, s * 1.12, 1.45, 0, '#33261d'); }
  for (const s of [-1, 1]) { b(2.5, 1.0, 0.08, 0, 1.25, s * 5.4); for (const x of [-0.5, 0.5]) b(0.1, 1.25, 0.1, x, 2.35, s * 5.4, '#3a2620'); L.push([tf(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 12).rotateX(Math.PI / 2), 0, 1.45, s * 5.47), '#a59a80']); b(2.0, 0.18, 0.3, 0, 0.72, s * 5.6, '#1f1c1a'); }
  for (let k = 0; k < 9; k++) { const z = -4.8 + k * 1.2; if (k !== 3 && k !== 6) b(2.7, 0.07, 1.17, 0, 3.2 + (k % 2) * 0.012, z, k % 2 ? '#2b2623' : '#38302b', 0, k === 4 ? 0.05 : 0); b(2.6, 0.06, 0.08, 0, 3.12, z - 0.6, '#1f1b19'); } b(1.1, 0.25, 4.5, 0, 3.36, -2.6, '#2b2623'); b(0.06, 2.1, 0.06, 0, 4.1, -2.2, '#1f1b19', 0.9);
  for (const z of [-2.6, 2.6]) for (const s of [-1, 1]) { b(0.16, 0.3, 2.2, s * 0.95, 0.5, z, '#1f1c1a'); for (const e of [-0.65, 0.65]) L.push([tf(new THREE.CylinderGeometry(0.4, 0.4, 0.12, 14).rotateZ(Math.PI / 2), s * 0.78, 0.4, z + e), '#4a3a30']); }
  return mergeColored(L);
}

/* ---------- A wooden rowing barge: overlapping planks, ribs, a rail, a raised bow ---------- */
function snBoatGeo() {
  const wide = z => 1.42 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (-z - 1.6) / 4.1), 2.3)), 0.6), rise = z => 0.42 * Math.pow(Math.max(0, (-z - 1.2) / 4.5), 2), zs = []; for (let k = 0; k <= 16; k++) zs.push(4.55 - k * 10.2 / 16);
  const P = [], NR = [], C = [], quad = (a, b, c, d, col) => { const e = V().subVectors(b, a), f = V().subVectors(c, a), n = e.cross(f).normalize(); for (const p of [a, b, c, b, d, c]) { P.push(p.x, p.y, p.z); NR.push(n.x, n.y, n.z); C.push(...col); } };
  const wood = (i, j) => { const k = 0.72 + 0.5 * gkHash(i, j + 3); return [0.40 * k, 0.31 * k, 0.22 * k]; }, ROWS = 4;
  for (const s of [-1, 1]) for (let r = 0; r < ROWS; r++) for (let k = 0; k < 16; k++) { const y0 = -0.24 + r * 0.25, y1 = y0 + 0.27, f = (z, y, out) => V(s * (wide(z) * (0.80 + 0.20 * Math.min(1, (y + 0.24) / 0.7)) + out), y + rise(z), z), col = wood(r + (s > 0 ? 9 : 0), Math.floor(k / 5)), dark = col.map(v => v * 0.8);
    const a = f(zs[k], y0, 0.07), b = f(zs[k + 1], y0, 0.07), c = f(zs[k], y1, 0.03), d = f(zs[k + 1], y1, 0.03); if (s > 0) quad(a, b, c, d, col); else quad(b, a, d, c, col); // outside: each plank overlaps the one below
    const a2 = f(zs[k], y0, 0), b2 = f(zs[k + 1], y0, 0), c2 = f(zs[k], y1, -0.01), d2 = f(zs[k + 1], y1, -0.01); if (s > 0) quad(b2, a2, d2, c2, dark); else quad(a2, b2, c2, d2, dark); }
  for (let k = 0; k < 16; k++) { const a = wide(zs[k]) * 0.84, b = wide(zs[k + 1]) * 0.84, y0 = -0.09 + rise(zs[k]) * 0.9, y1 = -0.09 + rise(zs[k + 1]) * 0.9; quad(V(-a, y0, zs[k]), V(a, y0, zs[k]), V(-b, y1, zs[k + 1]), V(b, y1, zs[k + 1]), [0.10, 0.08, 0.06]); } // the bottom, under the floor boards
  for (let k = 13; k < 16; k++) { const a = wide(zs[k]) * 0.98, b = wide(zs[k + 1]) * 0.98, y0 = 0.74 + rise(zs[k]), y1 = 0.74 + rise(zs[k + 1]); quad(V(-a, y0, zs[k]), V(a, y0, zs[k]), V(-b, y1, zs[k + 1]), V(b, y1, zs[k + 1]), wood(k, 40)); } // a small deck in the bow
  const hull = new THREE.BufferGeometry(); hull.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); hull.setAttribute('normal', new THREE.Float32BufferAttribute(NR, 3)); hull.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const L = [], c3 = (i, j, m = 1) => '#' + new THREE.Color(...wood(i, j).map(v => v * m)).getHexString();
  for (let x = -4; x <= 4; x++) { const u = x * 0.25; let z1 = -5.2; while (wide(z1) * 0.82 < Math.abs(u) + 0.12) z1 += 0.1; L.push([tf(new THREE.BoxGeometry(0.235, 0.05, 4.5 - z1), u, -0.02, (4.5 + z1) / 2), c3(x + 20, 1, 0.75)]); } // floor boards
  for (let z = 4; z > -4.4; z -= 1.15) for (const s of [-1, 1]) L.push([tf(new THREE.BoxGeometry(0.07, 0.86, 0.09), s * (wide(z) * 0.93), 0.34 + rise(z), z, 0, 0, s * -0.12), c3(z, 2, 0.6)]); // ribs
  for (const s of [-1, 1]) for (let k = 0; k < 16; k++) { const a = zs[k], b = zs[k + 1], xa = wide(a), xb = wide(b), l = Math.hypot(b - a, xb - xa); L.push([tf(new THREE.BoxGeometry(0.17, 0.07, l + 0.03), s * (xa + xb) / 2, 0.80 + (rise(a) + rise(b)) / 2, (a + b) / 2, (rise(b) - rise(a)) / l, Math.atan2(s * (xa - xb), a - b), 0), c3(k >> 2, 4, 1.1)]); } // the rail
  for (let y = 0; y < 4; y++) L.push([tf(new THREE.BoxGeometry(2.7, 0.245, 0.09), 0, -0.10 + y * 0.25, 4.55), c3(y, 5)]);
  L.push([tf(new THREE.BoxGeometry(0.2, 1.6, 0.26), 0, 0.62, -5.6, 0.16), c3(1, 6, 0.8)]);
  for (const z of [-2, 0.5, 3]) L.push([tf(new THREE.BoxGeometry(2.62, 0.07, 0.38), 0, 0.33, z), c3(z, 7, 0.95)], [tf(new THREE.BoxGeometry(0.1, 0.32, 0.1), 0, 0.15, z), c3(z, 8, 0.6)]);
  L.push([tf(new THREE.TorusGeometry(0.22, 0.045, 6, 14).rotateX(Math.PI / 2), 0.5, 0.06, -4), '#8a7a5c'], [tf(new THREE.TorusGeometry(0.15, 0.045, 6, 12).rotateX(Math.PI / 2), 0.5, 0.12, -4), '#7d6e52']); // a coil of rope
  for (const [x, z, a] of [[-0.95, 3.9, 0.1], [0.9, 2.2, -0.1], [0.95, 3.85, 0.2]]) L.push([tf(new THREE.BoxGeometry(0.55, 0.34, 0.8), x, 0.18, z, 0, a, 0), '#5c5a3c'], [tf(new THREE.BoxGeometry(0.57, 0.03, 0.07), x, 0.36, z, 0, a, 0), '#8a8468']); // ammunition boxes
  for (const s of [-1, 1]) L.push([tf(new THREE.CylinderGeometry(0.035, 0.035, 4.6, 6).rotateX(Math.PI / 2), s * 1.02, 0.62, 0.4, 0.03, s * 0.02, 0), '#8b7350'], [tf(new THREE.BoxGeometry(0.17, 0.03, 0.9), s * 1.07, 0.55, 3, 0.03, 0, 0), '#8b7350']); // oars laid along the sides
  const rest = mergeColored(L), out = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3]]) { const a = hull.attributes[k].array, b = rest.attributes[k].array, c = new Float32Array(a.length + b.length); c.set(a); c.set(b, a.length); out.setAttribute(k, new THREE.BufferAttribute(c, n)); } return out;
}

/* ---------- Broken balconies under the four Germans at the upstairs windows (they used to stand in the air) ---------- */
const SN_UP = [[-8.5, -158], [-8.5, -212], [8.5, -140], [8.5, -238]];
function snBalconies() {
  const L = []; for (const [x, z] of SN_UP) { const s = Math.sign(x); L.push([tf(new THREE.BoxGeometry(1.5, 0.2, 3), s * 8.35, 3.28, z), '#8a8076'], [tf(new THREE.BoxGeometry(1.0, 0.5, 0.22), s * 8.6, 2.95, z - 1.1), '#7a7066'], [tf(new THREE.BoxGeometry(1.0, 0.5, 0.22), s * 8.6, 2.95, z + 1.1), '#7a7066']);
    for (let k = 0; k <= 9; k++) if (k !== 3 && k !== 7) L.push([tf(new THREE.CylinderGeometry(0.018, 0.018, 0.85, 5), s * 7.66, 3.8, z - 1.42 + k * 0.315, 0, 0, k === 5 ? 0.25 : 0), '#2c2a28']); L.push([tf(new THREE.BoxGeometry(0.05, 0.05, 2.9), s * 7.66, 4.22, z), '#2c2a28']); for (const e of [-1.45, 1.45]) L.push([tf(new THREE.BoxGeometry(1.35, 0.05, 0.05), s * 8.32, 4.22, z + e), '#2c2a28']);
    for (let k = 0; k < 4; k++) L.push([tf(ntBag(), s * 7.86, 3.52 + (k > 2 ? 0.3 : 0), z - 0.95 + (k > 2 ? 0.45 : k * 0.92), 0, Math.PI / 2 + rand(-0.1, 0.1), 0, 0.9, 0.85, 0.9), pick(['#8a7c62', '#7d7058'])]); }
  const m = new THREE.Mesh(mergeColored(L), tColorMat); m.userData.painted = true; scene.add(m);
}
