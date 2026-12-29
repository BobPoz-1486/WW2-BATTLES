/* =====================================================================
   REAL LIGHT AND WATER for Pearl Harbor (Pearl upgrade, step 1): a low warm morning sun, blue light in the shade, haze that glows toward
   the sun, real shadows on the ships and your deck, a painted sky, smoke lit by the sun, and harbour water that mirrors what stands over it.
   Same idea as manor_light.js, written anew because here everything floats, sinks or flies. Settings: CONFIG.light
   ===================================================================== */
const PL = CONFIG.light, plTouch = matchMedia('(pointer:coarse)').matches, plC = a => new THREE.Color(a[0], a[1], a[2]);
if (PL.on) { const h = PL.sunHeight * Math.PI / 180, k = Math.hypot(SUN_DIR.x, SUN_DIR.z); SUN_DIR.set(SUN_DIR.x / k * Math.cos(h), Math.sin(h), SUN_DIR.z / k * Math.cos(h)); sunLight.position.copy(SUN_DIR).multiplyScalar(100); }
const PL_NEAR = { w: 64, h: 44, far: 170, px: 1024 }, PL_ROW = { w: 1000, h: 470, far: 1500, px: 2048 }; // the two shadow pictures: round your gun, and all of Battleship Row (metres, dots)
const plU = { // shared by every material
  plMode: { value: 0 }, plMirror: { value: 0 }, plEye: { value: V() }, plSun: { value: SUN_DIR }, plSunC: { value: plC(PL.sunColor) }, plSkyC: { value: plC(PL.skyColor) }, plExp: { value: PL.brightness }, plHz: { value: 1 / 4000 }, plSmk: { value: 0 }, plTime: { value: 0 }, plTaps: { value: 6 },
  plT1: { value: null }, plT2: { value: null }, plM1: { value: new THREE.Matrix4() }, plM2: { value: new THREE.Matrix4() }, plHas: { value: new THREE.Vector2(0, 0) }, plBP: { value: V() }, plBC: { value: new THREE.Color(0, 0, 0) }, plBR: { value: 1 }, plView: { value: new THREE.Matrix4() }, plGrain: { value: null },
};
const PL_TONE = `
  vec3 plHaze(vec3 d, vec3 s, float smk) { float k = max(dot(d, s), 0.); vec3 c = mix(vec3(.46, .58, .72), vec3(1.02, .80, .55), .62 * pow(k, 6.)); return mix(c, vec3(.150, .128, .110) + vec3(.30, .19, .09) * pow(k, 4.), smk * .82); }
  vec3 plTone(vec3 c) { c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }`;
const PL_HEAD = `
  uniform float plMode, plMirror, plExp, plHz, plSmk, plTime, plBR; uniform int plTaps; uniform vec3 plEye, plSun, plSunC, plSkyC, plBP, plBC; uniform vec2 plHas; uniform sampler2D plT1, plT2, plGrain; uniform mat4 plM1, plM2; varying vec3 vPlP, vPlN;
  ${PL_TONE}
  vec4 plPack(float v) { vec4 r = vec4(fract(v * vec3(16777216., 65536., 256.)), v); r.yzw -= r.xyz * (1. / 256.); return r * (256. / 255.); }
  float plRead(sampler2D t, vec2 u) { return dot(texture2D(t, u), (255. / 256.) / vec4(16777216., 65536., 256., 1.)); }
  float plMap(sampler2D t, mat4 m, vec3 p, vec2 texel, float bias, float soft, out float inside) { // 1 = in the sun, 0 = in the shade
    vec3 u = (m * vec4(p, 1.)).xyz * .5 + .5; vec2 e = min(u.xy, 1. - u.xy); inside = u.z < 1. ? smoothstep(0., .04, min(e.x, e.y)) : 0.; if (inside <= 0.) return 1.;
    float spin = 6.283 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))), lit = 0.; 
    for (int i = 0; i < 6; i++) { if (i >= plTaps) break; float a = spin + float(i) * 2.4; lit += step(u.z - bias, plRead(t, u.xy + vec2(cos(a), sin(a)) * texel * soft * sqrt((float(i) + .5) / float(plTaps)))); }
    return lit / float(plTaps);
  }
  float plNear(vec3 p, out float inside) { // the same close to you, but smooth, without grain
    vec3 u = (plM1 * vec4(p, 1.)).xyz * .5 + .5; vec2 e = min(u.xy, 1. - u.xy); inside = u.z < 1. ? smoothstep(0., .04, min(e.x, e.y)) : 0.; if (inside <= 0.) return 1.;
    vec2 g = u.xy * ${PL_NEAR.px}. - .5, f = fract(g), c = (floor(g) + .5) / ${PL_NEAR.px}.; float z = u.z - ${(0.10 / PL_NEAR.far).toFixed(7)}, s = 0., t = 1. / ${PL_NEAR.px}.; 
    for (int j = -1; j <= 2; j++) { float wy = j < 0 ? 1. - f.y : j > 1 ? f.y : 1.; for (int i = -1; i <= 2; i++) { float wx = i < 0 ? 1. - f.x : i > 1 ? f.x : 1.; s += wx * wy * step(z, plRead(plT1, c + vec2(float(i), float(j)) * t)); } }
    return s / 9.;
  }
  float plShade(vec3 p, vec3 n) {
    float i1 = 0., i2 = 0., a = 1., b = 1.;
    if (plHas.x > .5) a = plNear(p + n * .09, i1);
    if (plHas.y > .5 && i1 < 1.) b = plMap(plT2, plM2, p + n * .5, vec2(${(1 / PL_ROW.px).toFixed(7)}, ${(2 / PL_ROW.px).toFixed(7)}), ${(0.6 / PL_ROW.far).toFixed(7)}, 1.3, i2);
    return mix(mix(1., b, i2), a, i1);
  }`;
const PL_END = land => `
  if (plMode > 1.5) gl_FragColor = plPack(clamp(gl_FragCoord.z, 0., .9999)); // (working out the shadows)
  else {
    if (plMirror > .5 && vPlP.y < 0.) discard; // (nothing under water shows in the mirror)
    vec3 a = pow(max(diffuseColor.rgb, 0.), vec3(2.2)), n = normalize(vPlN), eye = plEye - vPlP; float dist = length(eye); eye /= max(dist, .001);
    #ifdef DOUBLE_SIDED
      if (!gl_FrontFacing) n = -n;
    #endif
    { float gr = clamp((a.g - max(a.r, a.b)) * 7., 0., 1.); a = mix(a, vec3(dot(a, vec3(.35, .5, .15))) * vec3(1.02, 1.03, .58), .52 * gr) * (1. - .22 * gr); } // greens: less neon, more dry grass
    ${land ? `{ // land: patches, dry spots and darker gullies, so no hillside is one flat colour
      float g1 = texture2D(plGrain, vPlP.xz * .0021).r, g2 = texture2D(plGrain, vPlP.xz * .013 + .3).r, g3 = texture2D(plGrain, vPlP.xz * .09).r, near = 1. - smoothstep(200., 1500., dist);
      a *= .50 + .62 * g1 + .42 * g2 + (g3 - .5) * .7 * near; a = mix(a, vec3(dot(a, vec3(.35, .5, .15))) * vec3(1.15, 1.0, .55), .30 * smoothstep(.45, .75, g2)); n = normalize(n + vec3(g2 - .5, 0., g1 - .5) * .45); }` : ''}
    float nl = dot(n, plSun), sh = nl > 0. ? plShade(vPlP, n) : 0.; vec3 light = plSunC * max(nl, 0.) * sh * smoothstep(0., .12, nl);
    #ifdef USE_INSTANCING
      light += plSunC * ${land ? '0.' : '.22'} * (max(-nl, 0.) + .4) * vec3(1., 1.05, .5); // the sun comes through palm leaves
    #endif
    light += mix(vec3(.13, .19, .20) * (1. - .5 * plSmk) + plSunC * .035, plSkyC, n.y * .5 + .5);      // blue sky from above, light off the water from below
    { vec3 b = plBP - vPlP; float d = length(b); light += plBC * (.35 + .65 * max(dot(n, b / max(d, .1)), 0.)) / (1. + d * d * plBR); } // a big blast lights everything round it
    vec3 h = normalize(plSun + eye); float gloss = ${land ? '0.' : '.035'} * pow(max(dot(n, h), 0.), 22.) * sh;                    // paint shines a little
    vec3 c = a * light + plSunC * gloss + pow(max(totalEmissiveRadiance, 0.), vec3(2.2)) * 2.;
    c = mix(plHaze(-eye, plSun, plSmk), c * plExp, exp(-pow(dist * plHz, 1.35)));
    gl_FragColor = vec4(plTone(c), diffuseColor.a);
  }`;
function plPatch(sh, land) {
  Object.assign(sh.uniforms, plU);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlP, vPlN;').replace('#include <project_vertex>', `#include <project_vertex>
    vec4 plP = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      plP = instanceMatrix * plP;
    #endif
    vPlP = (modelMatrix * plP).xyz; vPlN = inverseTransformDirection(transformedNormal, viewMatrix);`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PL_HEAD).replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' + PL_END(land));
}
const plLandHook = function (sh) { plPatch(sh, true); };
if (PL.on) {
  THREE.MeshLambertMaterial.prototype.onBeforeCompile = function (sh) { plPatch(sh, false); };
  THREE.SpriteMaterial.prototype.onBeforeCompile = function (sh) { // smoke and spray: round puffs with a sunny side and a shady side
    Object.assign(sh.uniforms, plU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlQ; varying vec3 vPlV; uniform mat4 plView; /* (three.js does not give sprites its own viewMatrix) */').replace('#include <logdepthbuf_vertex>', '#include <logdepthbuf_vertex>\nvPlQ = rotatedPosition / max(scale, vec2(.0001)) * 2.; vPlV = (vec4(mvPosition.xyz, 0.) * plView).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vPlQ; varying vec3 vPlV; uniform mat4 plView; uniform vec3 plSun, plSunC, plSkyC; uniform float plHz, plExp, plSmk;${PL_TONE}`).replace('#include <fog_fragment>', `
      #ifdef USE_FOG
        float plD = length(vPlV); vec3 plDir = vPlV / max(plD, .001), nV = vec3(vPlQ, sqrt(max(1. - dot(vPlQ, vPlQ), .02))), nW = normalize((vec4(nV, 0.) * plView).xyz);
        vec3 plA = pow(max(gl_FragColor.rgb, 0.), vec3(2.2)) * 1.6 + .010; float plBack = pow(max(dot(plDir, plSun), 0.), 6.) * (1. - gl_FragColor.a);
        vec3 plL = plSunC * (smoothstep(-.35, 1., dot(nW, plSun)) * .85 + plBack * .8) + plSkyC * (.55 + .45 * nW.y);
        gl_FragColor.rgb = plTone(mix(plHaze(plDir, plSun, plSmk), plA * plL * plExp, exp(-pow(plD * plHz, 1.35))));
      #endif`);
  };
}

/* ---------- The sky: clouds are drawn once into a picture; the smoke of the battle dirties it ---------- */
let plSky = null, plGlare = null; const plOldSky = [];
function plNoise(n, pic) { // a small soft noise picture that repeats without a seam. pic(value, x, y) gives the colours
  const layer = c => { const g = []; for (let i = 0; i < c * c; i++) g.push(Math.random()); return (x, y) => { x *= c; y *= c; const i = Math.floor(x), j = Math.floor(y), f = t => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), q = (u, v) => g[((v % c) + c) % c * c + ((u % c) + c) % c]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
  const L = [4, 8, 16, 32, 64].map(layer), h = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = L.reduce((s, f, k) => s + f(x / n, y / n) * [0.42, 0.27, 0.16, 0.1, 0.05][k], 0);
  const px = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = pic(h, x, y), i = (y * n + x) * 4; px[i] = c[0] * 255; px[i + 1] = c[1] * 255; px[i + 2] = c[2] * 255; px[i + 3] = 255; }
  const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
}
function plMakeSky() {
  const rt = new THREE.WebGLRenderTarget(plTouch ? 1024 : 2048, plTouch ? 512 : 1024, { depthBuffer: false }); rt.texture.wrapS = THREE.RepeatWrapping;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { much: { value: PL.clouds }, s: { value: SUN_DIR } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
    varying vec2 u; uniform float much; uniform vec3 s;
    float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
    float fb(vec2 p) { float a = .5, v = 0.; for (int i = 0; i < 7; i++) { v += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.; a *= .5; } return v; }
    float cl(vec2 q) { float big = fb(q * .5 + 3.); return smoothstep(1. - much, 1.22 - much, fb(q * 1.5 + .5 * fb(q * 1.3)) * .8 + big * .42); } // trade-wind clouds: small, puffy, in patches
    void main() { float a = (u.x - .5) * 6.28318, y = u.y; vec3 d = normalize(vec3(sin(a) * sqrt(1. - y * y), y, cos(a) * sqrt(1. - y * y))); vec2 q = d.xz / (d.y + .13) * 1.35 + 11.;
      float c = cl(q), t = cl(q + s.xz * .10), t2 = cl(q + s.xz * .24); float w = smoothstep(.52, .8, fb(q * vec2(.5, 2.2) + 40.)) * .30 * smoothstep(.25, .6, d.y); // (and thin streaks high up)
      gl_FragColor = vec4(max(c * smoothstep(.0, .06, d.y), w), clamp(1. - .5 * t * c - .35 * t2 * c, 0., 1.), 0., 1.); }` }));
  quad.frustumCulled = false; const sc = new THREE.Scene(); sc.add(quad); renderer.setRenderTarget(rt); renderer.render(sc, camera); renderer.setRenderTarget(null); quad.geometry.dispose(); quad.material.dispose();
  plSky = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { cl: { value: rt.texture }, s: plU.plSun, e: plU.plExp, t: plU.plTime, smk: plU.plSmk }, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w; }', fragmentShader: `
    varying vec3 d; uniform sampler2D cl; uniform vec3 s; uniform float e, t, smk; ${PL_TONE}
    void main() { vec3 v = normalize(d); float y = max(v.y, 0.), k = max(dot(v, s), 0.); vec3 hz = plHaze(v, s, smk);
      vec3 c = mix(hz, mix(vec3(.10, .25, .56), vec3(.13, .15, .19), smk * .75), 1. - exp(-y * 3.)) + vec3(1.35, 1.0, .6) * (.26 * pow(k, 14.) + .8 * pow(k, 240.)) * (1. - .55 * smk);
      vec4 q = texture2D(cl, vec2(atan(v.x, v.z) / 6.28318 + .5 + t * .00012, y)); vec3 w = mix(vec3(.50, .56, .68), vec3(1.12, 1.02, .90), q.g) * (1. + .7 * pow(k, 5.)); w = mix(w, w * vec3(.34, .30, .27), smk * .85);
      c = mix(c, mix(hz, w, smoothstep(.0, .22, y)), q.r * .92);
      float dirt = texture2D(cl, vec2(atan(v.x, v.z) / 6.28318 * 1. + .27 - t * .0004, clamp(y * .7 + .12, 0., 1.))).r; c = mix(c, vec3(.075, .065, .058), smk * .55 * dirt * smoothstep(.75, .1, y)); // drifting banks of oil smoke
      c += vec3(30., 24., 16.) * smoothstep(.99985, .99995, k) * (1. - .7 * smk);
      gl_FragColor = vec4(plTone(c * mix(1., e, .7)), 1.); }` }));
  plSky.frustumCulled = false; plSky.renderOrder = 10; /* (drawn last, only where nothing else is) */ scene.add(plSky);
  plGlare = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: '#ffdca6', fog: false, depthTest: false, depthWrite: false, transparent: true, opacity: 0, blending: THREE.AdditiveBlending })); plGlare.renderOrder = 5; scene.add(plGlare);
  skyDome.visible = false; sun.visible = false; for (const o of scene.children) if (o.isSprite && o.position.y > 500 && o.scale.x > 600) { o.visible = false; plOldSky.push(o); } // (the old sky, sun and clouds)
}

/* ---------- The harbour water ---------- */
const plOils = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)), plMir = { rt: null, cam: new THREE.PerspectiveCamera(), m: { value: new THREE.Matrix4() }, on: { value: 0 }, tex: { value: null }, n: 0 };
function plMakeWater() {
  const N = 256, ripple = plNoise(N, (h, x, y) => { const at = (i, j) => h[((j + N) % N) * N + (i + N) % N], k = 5.5; return [clamp(0.5 - (at(x + 1, y) - at(x - 1, y)) * k, 0, 1), clamp(0.5 - (at(x, y + 1) - at(x, y - 1)) * k, 0, 1), at(x, y)]; });
  water.material.dispose(); water.geometry.dispose(); water.geometry = new THREE.PlaneGeometry(60000, 60000, 24, 24);
  water.material = new THREE.ShaderMaterial({ uniforms: { ...plU, rip: { value: ripple }, mir: plMir.tex, mirM: plMir.m, mirOn: plMir.on, oil: { value: plOils }, wv: { value: CONFIG.harbor.waves * PL.ripples }, glit: { value: CONFIG.harbor.glitter } }, extensions: { derivatives: true },
    vertexShader: 'varying vec3 vPlP, vPlN; uniform mat4 mirM; varying vec4 vM; void main() { vec4 w = modelMatrix * vec4(position, 1.); vPlP = w.xyz; vPlN = vec3(0., 1., 0.); vM = mirM * w; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `#define DOUBLE_ 1\n${PL_HEAD}
    uniform sampler2D rip, mir; uniform float mirOn, wv, glit; uniform vec4 oil[8]; varying vec4 vM;
    void main() {
      vec3 eye = plEye - vPlP; float dist = length(eye); eye /= max(dist, .001); vec2 p = vPlP.xz; float t = plTime;
      // oil from the broken ships lies on the water, calms it and dirties it
      float o = 0.; float edge = texture2D(rip, p * .011 + .2).b - .5; for (int i = 0; i < 8; i++) if (oil[i].z > 0.) { vec2 q = (p - oil[i].xy) / (oil[i].z * vec2(2.1, 1.25)); o = max(o, smoothstep(1.05, .55, length(q) + edge * 1.3)); }
      // ripples: three sizes sliding over each other, and patches of wind
      vec2 a = texture2D(rip, p * .118 + vec2(t * .031, t * .019)).rg + texture2D(rip, p * .047 - vec2(t * .011, -t * .017)).rg * 1.1 + texture2D(rip, p * .0113 + vec2(t * .004, 0.)).rg * .9 - 1.5; vec2 fine = texture2D(rip, p * .41 - vec2(t * .07, t * .05)).rg - .5;
      float gust = texture2D(rip, p * .0016 + t * .0006).b, calm = (1. - .72 * o) * (.45 + 1.1 * smoothstep(.36, .62, gust)) * wv, far = smoothstep(60., 1400., dist);
      vec2 s = (a * .42 + fine * .35 * (1. - far)) * calm * mix(1., .55, far); vec3 n = normalize(vec3(-s.x, 1., -s.y));
      float c = max(dot(n, eye), .02), fres = (.025 + .975 * pow(1. - c, 4.)) * mix(1., .78, far);
      // what stands over the water, upside down in it (drawn once more from below)
      vec3 rd = reflect(-eye, n); rd.y = abs(rd.y); float up = max(rd.y, 0.), k = max(dot(rd, plSun), 0.);
      vec3 sky = plTone(mix(plHaze(rd, plSun, plSmk), mix(vec3(.10, .25, .56), vec3(.13, .15, .19), plSmk * .75), 1. - exp(-up * 3.)) * mix(1., plExp, .7)), ref = sky;
      if (mirOn > .5) { vec2 m = vM.xy / vM.w, off = vec2(s.x * .5 + s.y * .15, s.y + .4 * s.x) * .055 * min(1., 26. / max(dist * .10, 1.) + .25); float st = .012 * (.4 + calm) ; ref = texture2D(mir, m + off).rgb * .5 + texture2D(mir, m + off * 1.7 + vec2(0., st)).rgb * .28 + texture2D(mir, m + off * .5 - vec2(0., st * .7)).rgb * .22; }
      // the water itself: murky green in the harbour, blue at sea, pale over the reef
      vec2 e1 = vec2((p.x + 250.) / 2000., (p.y + 250.) / 1750.), e2 = vec2((p.x + 1000.) / 9000., (p.y + 3000.) / 5600.); float sea = smoothstep(1., 1.4, length(e1)), land = 1. - dot(e2, e2), reef = smoothstep(-.085, -.006, land) * sea;
      vec3 body = mix(vec3(.017, .050, .049), vec3(.006, .034, .074), sea); body = mix(body, vec3(.05, .24, .23), reef * .8); body *= .8 + .5 * (a.x + .5) * .4 + .35 * (gust - .5);
      body = mix(body, vec3(.0085, .0075, .0065), o * .9);
      float in_ = plShade(vPlP, vec3(0., 1., 0.)); vec3 lit = plSunC * (.12 + plSun.y) * mix(.45, 1., in_) + plSkyC; vec3 col = body * lit * 1.15;
      col += plBC * .10 / (1. + pow(distance(plBP, vPlP), 2.) * plBR) * (.4 + fres * 4.);
      vec3 shine = plTone(col * plExp); shine = mix(shine, ref * mix(vec3(1.), vec3(.80, .77, .72), o), clamp(fres + o * .05, 0., .86));
      if (o > .02) { float f = dot(n, eye) * 9. + edge * 11. + a.x * 2.; shine += (vec3(.5 + .5 * sin(f), .5 + .5 * sin(f + 2.1), .5 + .5 * sin(f + 4.2)) - .4) * .055 * o * smoothstep(420., 60., dist); } // rainbow film
      // the sun's path: thousands of glints near you, a broad gold road far off
      vec3 h = normalize(plSun + eye); vec2 hs = h.xz / max(h.y, .05) + s; float r2 = mix(.0022, .050, far) * (.35 + calm), g = exp(-dot(hs, hs) / (2. * r2)) / (r2 * 38.); g *= mix(smoothstep(.40, .75, texture2D(rip, p * .23 + t * .05).b + fine.x * .5) * 1.9, 1., far);
      shine += plSunC * g * .22 * glit * in_ * (1. - .7 * plSmk) * (1. - .6 * o);
      float surf = reef * smoothstep(-.012, -.003, land) * smoothstep(.45, .62, texture2D(rip, p * .02 + vec2(0., t * .01)).b); shine = mix(shine, vec3(.86, .9, .9) * (1. - .4 * plSmk), surf * .8);
      vec3 hz = plTone(plHaze(-eye, plSun, plSmk) * mix(1., plExp, .7)); gl_FragColor = vec4(mix(hz, shine, exp(-pow(dist * plHz * .85, 1.35))), 1.);
    }` });
  water.renderOrder = 5; oahu.traverse(o => { if (o.isMesh) o.renderOrder = 6; }); // (near things first, so nothing is painted that ends up hidden: the sea bed, for one)
  oilMat.visible = false; // (the oil is part of the water now)
}
const plMP = V(), plMT = V(), plBias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), plShown = [];
function plMirror() { // the harbour seen from under the water
  const lvl = quality.level, want = PL.mirror && lvl !== 'low' && camera.position.y < 900 && camera.position.y > 0.3; plMir.on.value = want && plMir.rt ? 1 : 0; if (!want) return;
  if (plMir.rt && lvl === 'medium' && plMir.n++ % 2) return; // (every other frame when the device is struggling)
  const S = renderer.getDrawingBufferSize(new THREE.Vector2()), k = lvl === 'high' ? 0.5 : 0.34, w = Math.max(64, Math.min(1024, Math.round(S.x * k))), h = Math.max(64, Math.round(w * S.y / S.x));
  if (!plMir.rt) plMir.rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); else if (plMir.rt.width !== w || plMir.rt.height !== h) plMir.rt.setSize(w, h);
  const c = plMir.cam; camera.getWorldDirection(plMT); plMP.copy(camera.position); c.position.set(plMP.x, -plMP.y, plMP.z); c.up.set(0, 1, 0).applyQuaternion(camera.quaternion); c.up.y *= -1; c.lookAt(plMT.x + plMP.x, -plMT.y - plMP.y, plMT.z + plMP.z);
  c.projectionMatrix.copy(camera.projectionMatrix); c.projectionMatrixInverse.copy(camera.projectionMatrixInverse); c.near = camera.near; c.far = camera.far; c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
  plMir.m.value.copy(plBias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  plShown.length = 0; for (const o of [water, gun, cockpit, plGlare]) if (o.visible) { o.visible = false; plShown.push(o); }
  plU.plMirror.value = 1; plU.plEye.value.copy(c.position); plU.plView.value.copy(c.matrixWorldInverse); plSky.position.copy(c.position); plMir.tex.value = null; const taps = plU.plTaps.value; plU.plTaps.value = 2;
  renderer.setRenderTarget(plMir.rt); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(null);
  plU.plTaps.value = taps; plMir.tex.value = plMir.rt.texture; plMir.on.value = 1; plU.plMirror.value = 0; plSky.position.copy(camera.position); for (const o of plShown) o.visible = true;
}

/* ---------- Shadows ---------- */
const plCam = S => { const c = new THREE.OrthographicCamera(-S.w / 2, S.w / 2, S.h / 2, -S.h / 2, 0, S.far); c.layers.set(2); return c; }, plNearCam = plCam(PL_NEAR), plRowCam = plCam(PL_ROW), plSh = { rt1: null, rt2: null, scan: 0, t1: 0, t2: 0, n: 0 }, plW = V(), PL_ROWMID = V(-250, 8, -20);
function plScan() { // who throws a shadow: everything solid (things that load later are found at the next look)
  scene.traverse(o => { if (o.isLight) o.layers.enable(2); else if (o.isMesh && !o.userData.plSeen) { o.userData.plSeen = true; const m = o.material; if (m && !Array.isArray(m) ? m.type === 'MeshLambertMaterial' && !m.transparent : Array.isArray(m)) if (o.layers.mask & 1) o.layers.enable(2); } });
}
function plShoot(rt, cam, mid, S, M) {
  cam.position.copy(mid).addScaledVector(SUN_DIR, S.far * 0.55); cam.up.set(0, 1, 0); cam.lookAt(mid); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  { const w = S.w / S.px, h = S.h / rt.height, L = plW.set(0, 0, 0).applyMatrix4(cam.matrixWorldInverse), dx = L.x - Math.round(L.x / w) * w, dy = L.y - Math.round(L.y / h) * h; cam.translateX(dx); cam.translateY(dy); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); } // (moved in whole dots, so edges don't crawl)
  M.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); plU.plMode.value = 2; renderer.setClearColor(0xffffff, 1); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); plU.plMode.value = 1;
}
function plShadows(dt) {
  if (!PL.shadows) return; const O = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }, small = quality.level === 'low';
  if (!plSh.rt1) { plSh.rt1 = new THREE.WebGLRenderTarget(PL_NEAR.px, PL_NEAR.px, O); plSh.rt2 = new THREE.WebGLRenderTarget(PL_ROW.px, PL_ROW.px / 2, O); }
  if ((plSh.scan -= dt) <= 0) { plSh.scan = 1; plScan(); }
  const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); plU.plT1.value = plU.plT2.value = null; dressTick = 1e9;
  const moving = ships.some(s => s.sunk && s.sinkT < 20); plSh.t2 -= dt; if (plSh.t2 <= 0) { plShoot(plSh.rt2, plRowCam, PL_ROWMID, PL_ROW, plU.plM2); plSh.t2 = moving ? 0.15 : 1.5; plU.plHas.value.y = 1; }
  if (mission === 1 && (!small || plSh.n++ % 3 === 0)) { nevada.group.localToWorld(plW.set(-52, 14, 0)); plShoot(plSh.rt1, plNearCam, plMT.copy(plW), PL_NEAR, plU.plM1); } plU.plHas.value.x = mission === 1 ? 1 : 0;
  plU.plT1.value = plSh.rt1.texture; plU.plT2.value = plSh.rt2.texture; renderer.setClearColor(cc, ca); dressTick = 0;
}

/* ---------- A blast lights up the ships round it ---------- */
const plBl = { k: 0, r: 1, c: new THREE.Color(1, 0.5, 0.17) };
function plBlast(pos, size) { if (!PL.on) return; const d = camera.position.distanceTo(pos), R = size * 2.6, k = 9 * size / (size + 60) * PL.blasts; if (k / (1 + d * d / (R * R)) < plBl.k / (1 + camera.position.distanceToSquared(plU.plBP.value) * plU.plBR.value)) return; plU.plBR.value = 1 / (R * R); plU.plBP.value.copy(pos); plU.plBP.value.y += size * 0.6; plBl.k = k; plBl.r = size > 30 ? 0.55 : 3; }

/* ---------- Every frame, just before the picture is drawn ---------- */
const plF = V(); let plReady = false;
function plFrame(dt) {
  if (!PL.on) return;
  if (!plReady) { plReady = true; plU.plMode.value = 1; plU.plGrain.value = plNoise(256, (h, x, y) => { const v = clamp((h[y * 256 + x] - 0.5) * 2.2 + 0.5, 0, 1); return [v, v, v]; }); plMakeSky(); plMakeWater(); oahu.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.material.vertexColors) { o.material.onBeforeCompile = plLandHook; o.material.needsUpdate = true; } }); island.material.onBeforeCompile = plLandHook; island.material.needsUpdate = true; }
  camera.updateMatrixWorld(); const k = Math.min(1, smokeLevel * PL.smoke); plU.plSmk.value = k; plU.plTime.value += dt; plU.plTaps.value = quality.level === 'high' ? 6 : quality.level === 'medium' ? 4 : 2;
  plU.plSunC.value.copy(plC(PL.sunColor)).multiplyScalar(PL.sun * (1 - 0.62 * k)); plU.plSkyC.value.copy(plC(PL.skyColor)).multiplyScalar(PL.sky * (1 - 0.42 * k)); plU.plHz.value = PL.haze / (scene.fog.far * 0.78);
  camera.getWorldDirection(plF); const toSun = Math.max(0, plF.dot(SUN_DIR)), want = PL.brightness * (1 + 0.30 * k) * (1 - 0.16 * toSun * toSun); plU.plExp.value += (want - plU.plExp.value) * (1 - Math.exp(-dt / 0.6)); // eyes adjust
  { const s = Math.pow(toSun, 5), m = (a, b, d) => { let c = a + (b - a) * 0.62 * s; c += (d - c) * k * 0.82; c = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14); return Math.pow(Math.min(1, c), 1 / 2.2); }; scene.fog.color.setRGB(m(0.46, 1.02, 0.15), m(0.58, 0.80, 0.128), m(0.72, 0.55, 0.11)); } // (for the few things with plain fog)
  plBl.k *= Math.exp(-dt * plBl.r); if (plBl.k < 0.02) plBl.k = 0; plU.plBC.value.copy(plBl.c).multiplyScalar(plBl.k);
  for (let i = 0; i < 8; i++) { const o = oils[i]; if (o) plOils[i].set(o.m.position.x, o.m.position.z, o.r, 1); else plOils[i].z = 0; }
  plShadows(dt); plMirror(); plU.plEye.value.copy(camera.position); plU.plView.value.copy(camera.matrixWorld).invert(); plSky.position.copy(camera.position);
  plGlare.position.copy(camera.position).addScaledVector(SUN_DIR, 100); plGlare.scale.setScalar(140); plGlare.material.opacity = PL.glare * Math.pow(toSun, 3) * (1 - 0.7 * k);
}
