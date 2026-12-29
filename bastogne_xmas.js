/* ---------- Part 3: Christmas morning by moonlight and firelight, and the road south at sunset ---------- */
const brXmasOn = () => ML.on && ML.xmas.on; let brDay = false; // (brDay: true on the 26th)
{ const same = { map: 'xmas', kit: () => GK_XMAS, roots: () => [xmasGroup], skip: () => [...xtanks.map(t => t.g), ...shermans.map(s => s.m), td.g, ...(brTracks ? [brTracks.g] : [])] };
  ML_PLACES.eve = { ...same, set: ML.xmas.night, wide: 290, high: 176, mid: [0, 0, -66], box: [-150, -225, 300], pale: 0.45, stars: 1, haze: [[0.042, 0.062, 0.112], [0.085, 0.115, 0.185]], zenith: [0.010, 0.018, 0.045], glow: [0.13, 0.17, 0.26], disc: [6, 6.4, 7], cloudC: [0.07, 0.085, 0.12] };
  ML_PLACES.south = { ...same, set: ML.xmas.day, wide: 230, high: 90, mid: [0, 0, 98], box: [-110, -10, 220], pale: 0.35, haze: [[0.46, 0.46, 0.58], [1.5, 0.82, 0.42]], zenith: [0.13, 0.20, 0.42], glow: [1.3, 0.72, 0.36], disc: [15, 10, 6], cloudC: [1.15, 0.86, 0.76] }; }

// lit rooms: behind each lit window the picture is worked out as a real room (back wall, floor, side walls, a table with a candle, a Christmas tree), so it shifts as you walk past
const brRooms = [];                                        // [x, y, z, turned]
let brRoomMesh = null, brPools = null;
function brMakeRooms() {
  const lit = brRooms.filter((r, i) => gkHash(i * 3 + 1, 7) < (r[1] < 2.5 ? ML.xmas.litWindows : ML.xmas.litWindows * 0.6)); if (!lit.length) return;
  const g = new THREE.PlaneGeometry(1.02, 1.24), seed = new Float32Array(lit.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); lit.forEach((r, i) => seed[i] = gkHash(i, 3)); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 1));
  brRoomMesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: { t: mlU.mlTime, eye: mlU.mlEye, mlHazeD: mlU.mlHazeD, mlHzA: mlU.mlHzA, mlHzB: mlU.mlHzB, mlDir: mlU.mlDir }, vertexShader: `
    attribute float seed; uniform vec3 eye; varying vec3 p, d, w; varying float sd; void main() { mat4 m = modelMatrix * instanceMatrix; vec4 q = m * vec4(position, 1.); w = q.xyz; p = position; d = transpose3(mat3(m)) * (q.xyz - eye); sd = seed; gl_Position = projectionMatrix * viewMatrix * q; }`.replace('void main()', 'mat3 transpose3(mat3 a) { return mat3(a[0].x, a[1].x, a[2].x, a[0].y, a[1].y, a[2].y, a[0].z, a[1].z, a[2].z); }\n    void main()'), fragmentShader: `
    uniform float t, mlHazeD; uniform vec3 eye, mlDir; varying vec3 p, d, w; varying float sd; ${ML_TONE}
    float box(vec2 q, vec2 a, vec2 b) { vec2 s = step(a, q) * step(q, b); return s.x * s.y; }
    void main() { // the room: 3.4 m wide, floor 1.5 m under the middle of the window, ceiling 1.0 m over it, 3 m deep
      vec3 v = normalize(d); v.z = min(v.z, -.02); float side = fract(sd * 7.3) - .5; vec3 o = vec3(p.x + side * 1.2, p.y, 0.);
      float tz = -3. / v.z, tx = ((v.x > 0. ? 1.7 : -1.7) - o.x) / (abs(v.x) < .001 ? .001 : v.x), ty = ((v.y > 0. ? 1. : -1.5) - o.y) / (abs(v.y) < .001 ? .001 : v.y), k = min(tz, min(tx, ty)); vec3 h = o + v * k, c, paper = sd < .33 ? vec3(.50, .36, .20) : sd < .66 ? vec3(.34, .40, .26) : vec3(.52, .27, .20);
      if (k == ty) c = v.y > 0. ? vec3(.5, .42, .32) * (.7 + .3 * step(.12, fract(h.x * 1.1))) : vec3(.26, .15, .08) * (.7 + .3 * step(.06, fract(h.x * 5.)));
      else { float u = k == tz ? h.x : h.z; c = paper * (.82 + .18 * step(.5, fract(u * 4.))); c = mix(c, vec3(.20, .12, .07), step(h.y, -.75)); if (k == tz) { c = mix(c, vec3(.13, .08, .05), box(h.xy, vec2(-1.35, -1.5), vec2(-.6, .5))); c = mix(c, vec3(.55, .42, .18), box(h.xy, vec2(.0, -.1), vec2(.75, .5))); c = mix(c, vec3(.12, .17, .20) + .1 * h.y, box(h.xy, vec2(.06, -.04), vec2(.69, .44))); } }
      vec3 lamp = vec3(side * .8, -.35, -1.5); float fl = .88 + .12 * sin(t * 9. + sd * 40.) * sin(t * 5.3 + sd * 9.); c *= 3.4 * fl / (1. + 1.1 * dot(h - lamp, h - lamp));
      if (fract(sd * 13.) > .45) { vec2 q = (o + v * (-2.3 / v.z)).xy - vec2(1.0, -1.5); float hgt = q.y / 1.95, wd = .62 * (1. - hgt) * (.72 + .28 * fract(-hgt * 5.)); if (q.y > .18 && hgt < 1. && abs(q.x) < wd && k * -v.z > 2.3) { c = vec3(.03, .10, .035) * (1.3 - abs(q.x) / wd * .6) * 1.6; vec2 e = floor(q * 9.); float n = fract(sin(dot(e, vec2(12.9, 78.2))) * 437.5); c += step(.78, n) * smoothstep(.45, .1, length(fract(q * 9.) - .5)) * (n > .9 ? vec3(1.6, .3, .1) : vec3(1.7, 1.2, .4)); } }
      { vec2 q = (o + v * (-1.5 / v.z)).xy - vec2(lamp.x, 0.); if (k * -v.z > 1.5) { float tb = max(box(q, vec2(-.75, -.82), vec2(.75, -.74)), max(box(q, vec2(-.68, -1.5), vec2(-.6, -.8)), box(q, vec2(.6, -1.5), vec2(.68, -.8)))); c = mix(c, vec3(.30, .17, .08) * 1.2 * fl, tb); c = mix(c, vec3(.9, .8, .6), box(q, vec2(-.025, -.74), vec2(.025, -.52))); c = mix(c, vec3(.05, .09, .05), box(q, vec2(.3, -.74), vec2(.38, -.45))); } c += vec3(1.7, .85, .28) * fl * (.9 * exp(-90. * dot(q - vec2(0., -.46), (q - vec2(0., -.46)) * vec2(1.6, .7))) + .22 * exp(-7. * dot(q - vec2(0., -.46), q - vec2(0., -.46)))); }
      c *= vec3(1., .80, .56) * (.75 + .25 * smoothstep(.0, .09, min(.51 - abs(p.x), .62 - abs(p.y)))); float D = distance(w, eye); // frost in the corners of the glass
      c += vec3(.30, .26, .2) * smoothstep(.55, .85, length(p.xy * vec2(1.25, 1.05))) * .7;
      gl_FragColor = vec4(mlTone(mix(mlHaze(normalize(w - eye), mlDir), c, exp(-pow(D * mlHazeD, 1.5)))), 1.); }` }), lit.length);
  lit.forEach((r, i) => brRoomMesh.setMatrixAt(i, m4.compose(V(r[0], r[1], r[2] + (r[3] ? -0.05 : 0.05)), q.setFromAxisAngle(shUp, r[3] ? Math.PI : 0), V(1, 1, 1))));
  // the light they throw on the snow outside
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const c = cv.getContext('2d'); c.filter = 'blur(7px)'; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(22, 14); c.lineTo(42, 14); c.lineTo(52, 104); c.lineTo(12, 104); c.fill(); c.globalCompositeOperation = 'source-atop'; const gr = c.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#222'); c.filter = 'none'; c.fillStyle = gr; c.fillRect(0, 0, 64, 128);
  const low = lit.filter(r => r[1] < 2.5); brPools = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.4, 4.6).rotateX(-Math.PI / 2).translate(0, 0, 2.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color: '#8a5522', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), Math.max(1, low.length)); brPools.count = low.length;
  low.forEach((r, i) => brPools.setMatrixAt(i, m4.compose(V(r[0], 0.06 + groundY(r[0], r[2]), r[2]), q.setFromAxisAngle(shUp, r[3] ? Math.PI : 0), V(1, 1, 1))));
  for (const m of [brRoomMesh, brPools]) { m.frustumCulled = false; m.userData.painted = true; xmasGroup.add(m); } brPools.renderOrder = 1;
}

// tracks pressed into the snow behind every tank, and the ruts of the road south
let brTracks = null;
function brMakeTracks() {
  const paint = road => { // worn grooves with soft, broken edges; behind a tank also the bite of every track plate
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const c = cv.getContext('2d'), im = c.createImageData(64, 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) { const e = Math.min(x, 63 - x) / 32, n = gkHash(x, y) * 0.5 + gkHash(x >> 2, y >> 3) * 0.5, in1 = gkSmooth((e - 0.16 - n * 0.14) / 0.2), lip = gkSmooth(e / 0.12) * (1 - in1), bar = road ? 0.12 : 0.55 * gkSmooth(Math.abs(((y / 256 * 14) % 1) - 0.5) * 4 - 0.6), i = (y * 64 + x) * 4;
      const v = road ? 118 + n * 60 - bar * 40 : 150 + n * 30 - bar * 74, w = in1 / Math.max(0.001, in1 + lip * 0.5); im.data[i] = v * w * (road ? 1 : 0.95) + 226 * (1 - w); im.data[i + 1] = v * w * (road ? 0.93 : 0.97) + 232 * (1 - w); im.data[i + 2] = v * w * (road ? 0.86 : 1.02) + 242 * (1 - w); im.data[i + 3] = 255 * Math.min(1, in1 * (road ? 0.45 + n * 0.45 : 0.85) + lip * 0.5); }
    c.putImageData(im, 0, 0); const map = new THREE.CanvasTexture(cv); map.wrapT = THREE.RepeatWrapping; map.anisotropy = 4; return new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12 }); };
  const matRoad = paint(true), matTank = paint(false), g = new THREE.Group();
  const strip = (lines, z0, z1, wide, mat) => { const P = [], N = [], U = [], I = [], n = Math.round(z1 - z0); for (let i = 0; i <= n; i++) for (const x of lines) for (const e of [-1, 1]) { P.push(x + e * wide / 2, groundY(x + e * wide / 2, z0 + i) + 0.04, z0 + i); N.push(0, 1, 0); U.push((e + 1) / 2, i * 0.42); } const w = lines.length * 2; for (let i = 0; i < n; i++) for (let l = 0; l < lines.length; l++) { const a = i * w + l * 2; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); b.setIndex(I); const m = new THREE.Mesh(b, mat); m.userData.painted = true; m.renderOrder = 1; g.add(m); return m; };
  brTracks = { g, lanes: LANES.map(x => strip([x - 1.5, x + 1.5], -178, 0, 0.62, matTank)), road: strip([-1.35, 1.35], 40, 199, 0.8, matRoad) }; xmasGroup.add(g);
}
let brXBox = null, brLamps = null;
function brXmas() { // every frame in Part 3
  if (!brTracks) { brMakeTracks(); brMakeRooms(); brXBox = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), brShadeMat(brShadeBox()), 14); brXBox.frustumCulled = false; brXBox.renderOrder = 1; brXBox.userData.painted = true; xmasGroup.add(brXBox);
    brLamps = xtanks.map(() => { const s = glowSprite('#ffd9a0', 0.9); xmasGroup.add(s); return s; }); }
  if (brRoomMesh) brRoomMesh.visible = brPools.visible = !brDay;
  xtanks.forEach((t, k) => { const on = t.state === 'off' || t.state === 'wait' ? 0 : Math.max(0, Math.floor(t.pos.z - 1.5 + 178)), m = brTracks.lanes[k]; m.visible = on > 0; m.geometry.setDrawRange(0, Math.min(178, on) * 12);
    const l = brLamps[k]; l.visible = ML.xmas.tankLamps && !brDay && tankAlive(t); if (l.visible) { l.position.set(-1.05, 1.75, 3.1).applyMatrix4(t.g.matrix); l.material.opacity = 0.5; } }); // the little blacked-out lamp on the front
  let n = 0; const sx = ML_SUN.x / ML_SUN.y, sz = ML_SUN.z / ML_SUN.y, cot = Math.hypot(sx, sz), yaw = Math.atan2(ML_SUN.x, ML_SUN.z), turn = Math.abs(Math.cos(yaw)), put = (o, tall) => { const x = o.x - sx * tall / 2, z = o.z - sz * tall / 2; shQ.setFromAxisAngle(shUp, yaw).premultiply(shT.setFromUnitVectors(shUp, groundN(x, z, shN))); shP.set(x, groundY(x, z) + 0.1, z); shS.set(4.2 + 2.4 * (1 - turn), 1, 4.2 + 2.4 * turn + tall * cot); shM.compose(shP, shQ, shS); brXBox.setMatrixAt(n++, shM); };
  for (const t of xtanks) if (t.g.visible) put(t.pos, 2.4); for (const s of shermans) if (s.m.visible) put(s.m.position, 2.6); if (td.g.visible) put(td.g.position, 2.3); brXBox.count = n; brXBox.instanceMatrix.needsUpdate = true;
}

