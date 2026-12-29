/* =====================================================================
   REAL LIGHT at Brécourt Manor: a low, slightly warm morning sun, blue light in the shade, a painted sky,
   haze that glows toward the sun, leaves the sun shines through, and eyes that adjust to sun and shade.
   The ideas come from studying "Backyard" (github.com/RezAIT00/backyard); the code here is our own.
   Nothing on this map moves except men, so the shadows of every hedge, tree and bank are worked out ONCE
   (and again when a model file arrives), not on every frame. Settings are in CONFIG.manor.light.
   ===================================================================== */
const ML = CB.light, ML_SUN = V(500, 420, -300).normalize(), mlTouch = matchMedia('(pointer:coarse)').matches;
const ML_W = 208, ML_H = 144, ML_FAR = 360, ML_MID = V(0, 0, -28); // the patch of land the shadow picture covers, seen from the sun (metres)
const mlC = c => new THREE.Color(c[0], c[1], c[2]);
const mlU = { // shared by every material
  mlEye: { value: V() }, mlOn: { value: 0 }, mlTex: { value: null }, mlSoft: { value: null }, mlM: { value: new THREE.Matrix4() }, mlDir: { value: ML_SUN }, mlTime: { value: 0 }, mlExp: { value: 1 }, mlTaps: { value: 8 },
  mlSunC: { value: mlC(ML.sunColor).multiplyScalar(ML.sun) }, mlSkyC: { value: mlC(ML.skyColor).multiplyScalar(ML.sky) }, mlHazeD: { value: ML.haze }, mlLeaf: { value: ML.leafGlow },
  mlWind: { value: NT.live ? NT.wind : 0 }, mlFeet: { value: V(0, -99, 0) }, mlGrain: { value: null },                                                   // (for manor_nature.js)
};
const ML_TONE = `
  vec3 mlHaze(vec3 d, vec3 s) { float k = max(dot(d, s), 0.); return mix(vec3(.42, .54, .70), vec3(1.10, .92, .68), .6 * pow(k, 6.)); }
  vec3 mlTone(vec3 c) { c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }`;
const mlHead = `
  uniform float mlOn, mlTime, mlExp, mlHazeD, mlLeaf; uniform float mlWind, mlMuck; uniform int mlTaps; uniform sampler2D mlTex, mlSoft, mlGrain; uniform mat4 mlM; uniform vec3 mlDir, mlSunC, mlSkyC, mlEye; varying vec3 vMlP, vMlN;
  ${ML_TONE}${ntGust}
  vec4 mlPack(float v) { vec4 r = vec4(fract(v * vec3(16777216., 65536., 256.)), v); r.yzw -= r.xyz * (1. / 256.); return r * (256. / 255.); }
  float mlRead(vec2 u) { return dot(texture2D(mlTex, u), (255. / 256.) / vec4(16777216., 65536., 256., 1.)); }
  float mlHash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float mlShade(vec3 p, vec3 n, float leaf) { // 1 = in the sun, 0 = in the shade
    if (leaf < .02 && dot(n, mlDir) < 0.) return 0.; // faces away from the sun
    vec3 u = (mlM * vec4(p + n * mix(.08, .25, leaf), 1.)).xyz * .5 + .5; vec2 m = 1. / vec2(${ML_W}., ${ML_H}.);
    vec2 e = min(u.xy, 1. - u.xy); float edge = smoothstep(0., .03, min(e.x, e.y)); if (edge <= 0. || u.z > 1.) return 1.;
    float z = u.z - mix(.10, .45, leaf) / ${ML_FAR}., gap = 0., hits = 0.;                                                  // how far up the thing is that throws the shade
    for (int i = 0; i < 3; i++) { float a = float(i) * 2.094 + p.x, d = z - mlRead(u.xy + vec2(cos(a), sin(a)) * .28 * m); if (d > 0.) { gap += d; hits += 1.; } }
    if (hits < .5) return 1.; if (hits > 2.5 && gap * 120. < 2.) return 1. - edge;                                 // clearly in the sun, or clearly in the shade: no need to look closer
    gap *= ${ML_FAR}. / 3.;
    u.xy += vec2(sin(mlTime * 1.3 + p.x * .5) + .5 * sin(mlTime * 2.9 + p.z), .6 * sin(mlTime * 1.7 + p.z * .6)) * min(gap, 9.) * .005 * m;   // high leaves stir in the wind
    vec2 r = m * clamp(.035 + gap * .014, .035, .28);                                                           // shade from high up has softer edges
    float spin = 6.283 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))), lit = 0.; 
    for (int i = 0; i < 8; i++) { if (i >= mlTaps) break; float a = spin + float(i) * 2.4; lit += step(z, mlRead(u.xy + vec2(cos(a), sin(a)) * r * sqrt((float(i) + .5) / float(mlTaps)))); }
    return mix(1., lit / float(mlTaps), edge);
  }`;
const mlFluff = `
    #if defined(USE_MAP) && !defined(ALPHATEST)
      if (leaf > .05) { // the simple far-away hedges and trees: clumps of leaves instead of a stretched picture
        vec3 plain = pow(max(texture2D(map, vUv, 5.).rgb * diffuse, 0.), vec3(1.));
        #ifdef USE_COLOR
          plain *= vColor;
        #endif
        vec3 w = abs(n); vec2 q = w.y > max(w.x, w.z) ? vMlP.xz : w.x > w.z ? vMlP.zy : vMlP.xy; float c1 = clamp(texture2D(mlGrain, q * .16).r * 2.2 - 1.1, 0., 1.), c2 = clamp(texture2D(mlGrain, q * .55 + .3).r * 2.2 - 1.1, 0., 1.), k = c1 * .6 + c2 * .4;
        a = mix(a, plain * (.45 + 1.1 * k), leaf * .9 * step(length(plain) * .3, length(a) + .3)); n = normalize(n + leaf * 1.5 * vec3(c1 - .5, k - .5, c2 - .5));
      }
    #endif`;
const mlEnd = ground => `
  if (mlOn > 2.5) gl_FragColor = mlPack(clamp((vMlP.y + 4.) / 32., 0., .9999));                                   // (working out the shade under things)
  else if (mlOn > 1.5) gl_FragColor = mlPack(clamp(gl_FragCoord.z, 0., .9999));                                  // (working out the sun's shadows)
  else if (mlOn > .5) {
    vec3 a = diffuseColor.rgb, n = normalize(vMlN), eye = mlEye - vMlP; float dist = length(eye); eye /= max(dist, .001);
    float leaf = ${ground ? '(1. - dd)' : 'smoothstep(.015, .08, a.g - max(a.r, a.b))'};
    ${ground ? 'a *= mix(1., .74 + .36 * big + .22 * g, leaf);' + ntGround : mlFluff + ntEarth + '/*WALLS*/'}
    a = mix(a, vec3(dot(a, vec3(.35, .5, .15))) * vec3(1.00, 1.00, .66), leaf * ${ground ? '.40' : '.34'}); a = pow(max(a, 0.), vec3(2.2)) * ${ground ? '.66' : 'mix(1., .72, leaf)'};      // June greens: less neon, more straw
    float nl = dot(n, mlDir), sh = mlShade(vMlP, n, ${ground ? '0.' : 'leaf'}), toSun = max(dot(-eye, mlDir), 0.);
    float front = max(nl, 0.), through = ${ground ? '.25 * leaf * pow(toSun, 3.)' : 'leaf * (.35 * max(-nl, 0.) + .22 + .9 * pow(toSun, 4.))'};
    vec3 light = mlSunC * sh * (mix(front, front * .7 + .12, leaf) + through * mlLeaf * vec3(1.05, 1.1, .45));  // sun on it, and sun coming through it
    float low = texture2D(mlSoft, (vMlP.xz + vec2(110., 140.)) / 220.).r * (1. - smoothstep(.3, 3.4, vMlP.y - ${ground ? 'vMlP.y' : '0.'}));  // dim close under hedges and trees
    light += (mix(vec3(.30, .30, .17) * .55, mlSkyC, n.y * .5 + .5) + mlSunC * .05) * (1. - ML_LOW * low);
    vec3 c = a * light + pow(max(reflectedLight.directDiffuse + totalEmissiveRadiance, 0.), vec3(2.2)) * 2.;      // (fires, flashes and glowing things on top)
    c = mix(mlHaze(-eye, mlDir), c * mlExp, exp(-pow(dist * mlHazeD, 1.5)));
    gl_FragColor = vec4(mlTone(c), diffuseColor.a);
  }`.replace('ML_LOW', ML.underThings.toFixed(2));
function mlPatch(sh, ground, mat) {
  for (const k in mlU) sh.uniforms[k] = mlU[k]; const piece = mat && NT.live ? mat.userData.piece : ''; if (!mlU.mlGrain.value) { mlU.mlGrain.value = mgTex(50); mlU.mlGrain.value.anisotropy = 1; }
  sh.uniforms.mlSway = { value: NT_LEAFY[piece] || 0 }; sh.uniforms.mlMuck = { value: NT_EARTH[piece] || 0 };
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMlP, vMlN;' + ntSwayHead).replace('#include <project_vertex>', `#include <project_vertex>
    vec4 mlP = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      mlP = instanceMatrix * mlP;
    #endif
    vMlP = (modelMatrix * mlP).xyz; vMlN = inverseTransformDirection(transformedNormal, viewMatrix);${ntSway}`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + mlHead).replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' + mlEnd(ground));
}
if (ML.on) THREE.MeshLambertMaterial.prototype.onBeforeCompile = function (sh) { mlPatch(sh, false, this); };

/* ---------- The sky: clouds are drawn once into a picture ---------- */
let mlSky = null, mlGlare = null;
function mlMakeSky() {
  const rt = new THREE.WebGLRenderTarget(mlTouch ? 1024 : 2048, mlTouch ? 512 : 1024, { depthBuffer: false }); rt.texture.wrapS = THREE.RepeatWrapping;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { much: { value: ML.clouds }, s: { value: ML_SUN } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
    varying vec2 u; uniform float much; uniform vec3 s;
    float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
    float fb(vec2 p) { float a = .5, v = 0.; for (int i = 0; i < 6; i++) { v += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.; a *= .5; } return v; }
    float cl(vec2 q) { return smoothstep(1. - much, 1.35 - much, fb(q + .6 * fb(q * .7)) + .25 * fb(q * .35 + 3.)); }
    void main() { float a = (u.x - .5) * 6.28318, y = u.y; vec3 d = normalize(vec3(sin(a) * sqrt(1. - y * y), y, cos(a) * sqrt(1. - y * y))); vec2 q = d.xz / (d.y + .16) * 1.25;
      float c = cl(q), t = cl(q + s.xz * .12); gl_FragColor = vec4(c * smoothstep(.0, .10, d.y), clamp(1. - .75 * t * c, 0., 1.), 0., 1.); }` }));
  quad.frustumCulled = false; const sc = new THREE.Scene(); sc.add(quad); renderer.setRenderTarget(rt); renderer.render(sc, camera); renderer.setRenderTarget(null);
  mlSky = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { cl: { value: rt.texture }, s: { value: ML_SUN }, e: mlU.mlExp, t: mlU.mlTime }, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `
    varying vec3 d; uniform sampler2D cl; uniform vec3 s; uniform float e, t; ${ML_TONE}
    void main() { vec3 v = normalize(d); float y = max(v.y, 0.), k = max(dot(v, s), 0.); vec3 hz = mlHaze(v, s);
      vec3 c = mix(hz, vec3(.13, .29, .62), 1. - exp(-y * 3.2)) + vec3(1.3, 1.05, .7) * (.22 * pow(k, 24.) + .8 * pow(k, 260.));
      vec4 q = texture2DLodEXT(cl, vec2(atan(v.x, v.z) / 6.28318 + .5 + t * .00012, y), 0.); vec3 w = mix(vec3(.50, .56, .66), vec3(1.02, .98, .92), q.g) * (1. + .5 * pow(k, 6.));
      c = mix(c, mix(hz, w, smoothstep(.02, .30, y)), q.r * .85) + vec3(30., 26., 20.) * smoothstep(.99985, .99995, k);
      gl_FragColor = vec4(mlTone(c * mix(1., e, .7)), 1.); }`.replace('texture2DLodEXT(cl, vec2(', 'texture2D(cl, vec2(').replace(', y), 0.)', ', y))') }));
  mlSky.frustumCulled = false; mlSky.renderOrder = -10; mlSky.userData.painted = true; manorGroup.add(mlSky);
  mlGlare = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: '#ffe2b0', fog: false, depthTest: false, depthWrite: false, transparent: true, opacity: 0, blending: THREE.AdditiveBlending })); mlGlare.renderOrder = 5; manorGroup.add(mlGlare);
}

/* ---------- Working out the shadows ---------- */
const mlCam = new THREE.OrthographicCamera(-ML_W / 2, ML_W / 2, ML_H / 2, -ML_H / 2, 0, ML_FAR), mlTop = new THREE.OrthographicCamera(-110, 110, 110, -110, 0, 200);
mlCam.position.copy(ML_MID).addScaledVector(ML_SUN, ML_FAR / 2); mlCam.lookAt(ML_MID); mlCam.updateMatrixWorld(); mlU.mlM.value.multiplyMatrices(mlCam.projectionMatrix, mlCam.matrixWorldInverse);
mlTop.position.set(0, 100, -30); mlTop.up.set(0, 0, -1); mlTop.lookAt(0, 0, -30); mlTop.updateMatrixWorld();
let mlRT = null, mlLow = null, mlGround = null, mlKey = '', mlWait = 0; const ML_LW = 416, ML_LH = 288, ML_T = 256;
const mlOurs = L => { if (L.ours === undefined) { let o = (L.near[0] || L.far[0] || {}).parent; while (o && o !== manorGroup) o = o.parent; L.ours = !!o; } return L.ours; }; // does this patch of scenery belong to Brécourt Manor?
function mlBake() {
  if (!mlRT) { const w = Math.min(ML.shadowDetail, renderer.capabilities.maxTextureSize) >> (mlTouch ? 1 : 0); mlRT = new THREE.WebGLRenderTarget(w, Math.round(w * ML_H / ML_W), { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); mlU.mlTex.value = mlRT.texture; }
  if (!mlGround) { // the lie of the land, only for throwing shadows
    const g = new THREE.PlaneGeometry(MG.nx - 1, MG.nz - 1, MG.nx - 1, MG.nz - 1).rotateX(-Math.PI / 2).translate(MG.x0 + (MG.nx - 1) / 2, 0, MG.z0 + (MG.nz - 1) / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, manorH(p.getX(i), p.getZ(i)) - 0.03); mlGround = new THREE.Mesh(g, lambert('#808080')); mlGround.userData.painted = true; mlGround.visible = false; mlGround.frustumCulled = false; manorGroup.add(mlGround);
  }
  const hid = [], hide = o => { if (o.visible) { o.visible = false; hid.push(o); } }, bg = scene.background, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  for (const o of scene.children) if (!o.isLight && o !== manorGroup) hide(o);
  manorGroup.traverse(o => { if (o === MG.group || o.isSprite || (o.isMesh && (Array.isArray(o.material) || o.material.type !== 'MeshLambertMaterial' || o.material.transparent))) hide(o); });
  const ours = dressLods.filter(mlOurs); // (the other levels' hedges stay hidden)
  const lod = on => { for (const L of ours) { const far = L.far.length > 0; for (const m of L.near) m.visible = on || !far; for (const m of L.far) m.visible = !on; } };
  const shoot = (rt, cam, mode, clear) => { mlU.mlOn.value = mode; renderer.setClearColor(clear, clear ? 1 : 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); };
  const read = (w, h, cam, mode, clear) => { const rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }), b = new Uint8Array(w * h * 4), out = new Float32Array(w * h); shoot(rt, cam, mode, clear); renderer.readRenderTargetPixels(rt, 0, 0, w, h, b); rt.dispose(); for (let i = 0; i < out.length; i++) out[i] = (b[i * 4 + 3] + b[i * 4 + 2] / 256 + b[i * 4 + 1] / 65536) / 256; return out; };
  scene.background = null; mlGround.visible = true; dressTick = 1e9; // (no near/far swapping while the shadows are drawn)
  mlU.mlTex.value = null; lod(true); shoot(mlRT, mlCam, 2, 0xffffff); mlU.mlTex.value = mlRT.texture; // (a picture can't be read while it is being drawn)
  lod(false); mlLow = read(ML_LW, ML_LH, mlCam, 2, 0xffffff);                    // a small copy the game itself can ask: is this spot in the sun?
  mlGround.visible = false; const top = read(ML_T, ML_T, mlTop, 3, 0x000000);     // seen from straight above: what stands over each spot of ground
  renderer.setRenderTarget(null); renderer.setClearColor(cc, ca); scene.background = bg; for (const o of hid) o.visible = true; for (const L of ours) L.on = null; dressTick = 0;
  let a = new Float32Array(ML_T * ML_T); const s = 220 / ML_T; // (row 0 of the picture is the south edge)
  for (let j = 0; j < ML_T; j++) for (let i = 0; i < ML_T; i++) { const v = top[(ML_T - 1 - j) * ML_T + i]; if (v > 0 && v * 32 - 4 - manorH(-110 + (i + 0.5) * s, -140 + (j + 0.5) * s) > 0.3) a[j * ML_T + i] = 1; }
  for (let k = 0; k < 4; k++) { const b = new Float32Array(a.length), d = k % 2 ? ML_T : 1; for (let i = 2 * d; i < a.length - 2 * d; i++) b[i] = (a[i - 2 * d] + a[i - d] * 2 + a[i] * 2 + a[i + d] * 2 + a[i + 2 * d]) / 8; a = b; } // softened
  const px = new Uint8Array(ML_T * ML_T * 4); for (let i = 0; i < a.length; i++) { px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = a[i] * 255; px[i * 4 + 3] = 255; }
  if (mlU.mlSoft.value) mlU.mlSoft.value.dispose(); const t = new THREE.DataTexture(px, ML_T, ML_T, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; mlU.mlSoft.value = t;
}
const mlP = V();
function mlLit(x, y, z) { // is this spot in the sun? (1 yes, 0 no)
  if (!mlLow) return 1; mlP.set(x, y, z).applyMatrix4(mlU.mlM.value); const i = Math.floor((mlP.x * 0.5 + 0.5) * ML_LW), j = Math.floor((mlP.y * 0.5 + 0.5) * ML_LH);
  return i < 0 || j < 0 || i >= ML_LW || j >= ML_LH || mlP.z * 0.5 + 0.5 < mlLow[j * ML_LW + i] + 0.5 / ML_FAR ? 1 : 0;
}

/* ---------- Long shadows of men (they move, so each is a soft man-shaped picture laid on the ground) ---------- */
const mlMen = (() => {
  const cv = document.createElement('canvas'); cv.width = 24; cv.height = 48; const c = cv.getContext('2d'); c.scale(24 / 64, 48 / 128); c.fillStyle = '#000'; // (a tiny picture, so stretching it makes the edges soft)
  const e = (x, y, w, h) => { c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill(); };
  e(32, 15, 9, 9); e(32, 45, 15, 22); e(25, 88, 6.5, 32); e(39, 88, 6.5, 32); c.fillRect(12, 40, 40, 5);                                               // helmet, body, legs, rifle
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, opacity: 0.62, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 41);
  m.frustumCulled = false; m.renderOrder = 1; m.userData.painted = true; m.visible = false; manorGroup.add(m); return m;
})();
function mlMenShadows() {
  let n = 0; const yaw = Math.atan2(ML_SUN.x, ML_SUN.z), len = Math.hypot(ML_SUN.x, ML_SUN.z) / ML_SUN.y; // (the picture's head end points away from the sun)
  const put = (x, z, tall) => { if (n > 40 || !mlLit(x, manorH(x, z) + 0.5, z)) return; const L = tall * len, mx = x - Math.sin(yaw) * L / 2, mz = z - Math.cos(yaw) * L / 2; shQ.setFromAxisAngle(shUp, yaw).premultiply(shT.setFromUnitVectors(shUp, manorN(mx, mz, shN))); shP.set(x, manorH(x, z) + 0.05, z); shS.set(0.95, 1, L); shM.compose(shP, shQ, shS); mlMen.setMatrixAt(n++, shM); };
  for (const s of soldiers) if (s.alive && !s.gone && s.g.visible && Math.hypot(s.pos.x - camera.position.x, s.pos.z - camera.position.z) < 60) put(s.pos.x, s.pos.z, s.crouch ? 1.1 : 1.8);
  if (phase === 'foot') put(player.pos.x, player.pos.z, Math.max(0.6, foot.eye + 0.1)); // you have one too
  mlMen.visible = n > 0; mlMen.count = n; mlMen.instanceMatrix.needsUpdate = true;
}

/* ---------- Every frame ---------- */
const mlF = V(); let mlSee = 0;
function updateManorLight(dt) {
  const on = ML.on && mapMode === 'manor' && !!MG.group; document.body.classList.toggle('sunlit', on);
  if (!on) { if (mlU.mlOn.value) { mlU.mlOn.value = 0; for (const L of dressLods) L.on = null; dressTick = 0; } return; }
  if (!mlSky) mlMakeSky();
  const key = [dressJobs.filter(j => j.done).length, Object.keys(modelReady).length, dressLods.length].join();
  if (key !== mlKey && (!mlKey || (mlWait += dt) > 0.4)) { mlBake(); mlKey = key; mlWait = 0; } // (models that arrive later get their shadows too)
  for (const L of dressLods) if (!mlOurs(L)) for (const m of [...L.near, ...L.far]) m.visible = false; // (the near/far swapping can switch other levels' hedges back on)
  mlU.mlEye.value.copy(camera.position); // (three.js only tells some kinds of material where the camera is, not these)
  mlU.mlOn.value = 1; mlU.mlTime.value += dt; mlU.mlFeet.value.set(player.pos.x, 0, player.pos.z); mlU.mlTaps.value = quality.level === 'high' ? 8 : quality.level === 'medium' ? 6 : 4;
  mlSky.position.copy(camera.position); mlGlare.position.copy(camera.position).addScaledVector(ML_SUN, 100);
  // eyes: open up in the shade, and for a moment too bright when you step back into the sun
  const e = camera.position; camera.getWorldDirection(mlF); let lit = 2 * mlLit(e.x, e.y, e.z); for (const d of [2, 5, 9, 14]) lit += mlLit(e.x + mlF.x * d, manorH(e.x + mlF.x * d, e.z + mlF.z * d) + 0.4, e.z + mlF.z * d);
  const sunward = Math.max(0, mlF.dot(ML_SUN)), want = ML.brightness * (1 + ML.eyes * (1 - lit / 6)) * (1 - 0.14 * sunward * sunward), x = mlU.mlExp;
  x.value += (want - x.value) * (1 - Math.exp(-dt / (want > x.value ? 1.3 : 0.55)));
  mlSee += (mlLit(e.x, e.y, e.z) - mlSee) * (1 - Math.exp(-dt / 0.12)); mlGlare.material.opacity = ML.glare * mlSee * Math.pow(sunward, 3); mlGlare.scale.setScalar(150);
  mlMenShadows();
}
