/* =====================================================================
   THE PEOPLE AND GUNS OF IWO JIMA: takes the shapes out of iwojima.glb (made by iwo_models.js) and gives them the island's light.
   IG.name = a shape; IG.name_m = its simpler copy for men farther off. Settings: CONFIG.men.
   ===================================================================== */
const IG = {};
function iwShapes(root) { // from a loaded file: painted corners as plain numbers, and soft shading
  root.traverse(o => { if (!o.isMesh) return; const g = o.geometry, c = g.attributes.color, n = g.attributes.position.count; if (c && (c.itemSize !== 3 || c.normalized)) { const a = new Float32Array(n * 3), k = c.normalized ? 1 / 255 : 1; for (let i = 0; i < n; i++) { a[i * 3] = c.getX(i) * k; a[i * 3 + 1] = c.getY(i) * k; a[i * 3 + 2] = c.getZ(i) * k; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); } if (!g.attributes.normal) g.computeVertexNormals(); g.userData.shared = true; IG[o.name] = g; });
}
const iwForHands = g => { const t = g.clone().rotateY(Math.PI); t.computeBoundingBox(); t.translate(0, 0.075, -0.29 - t.boundingBox.min.z); t.userData.shared = true; return t; }; // a gun turned round and set in a man's hands
function iwLoadShapes(files) { // resolves when all are in
  return new Promise((ok, no) => { const tag = document.createElement('script'); tag.src = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js'; tag.onerror = () => no(new Error('the model loader could not be reached')); tag.onload = () => Promise.all(files.map(f => new Promise((y, n) => new THREE.GLTFLoader().load(f, G => { iwShapes(G.scene); y(); }, null, () => n(new Error(f + ' could not be read')))))).then(ok, no); document.head.appendChild(tag); });
}
const iwSoftMat = () => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = sh => { // the island's sun, shade and haze on rounded things
  Object.assign(sh.uniforms, iwU);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 iwP = vec4(transformed, 1.); vec3 iwN = objectNormal;\n#ifdef USE_INSTANCING\niwP = instanceMatrix * iwP; iwN = mat3(instanceMatrix) * iwN;\n#endif\nvW = (modelMatrix * iwP).xyz; vN = mat3(modelMatrix) * iwN;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vN;\n' + IW_COMMON).replace('#include <fog_fragment>', `
    vec3 fN = normalize(vN); if (!gl_FrontFacing) fN = -fN; vec4 im = texture2D(isle, (vW.xz - box.xy) * box.zw); float onLand = step(.5, im.b), sunny = mix(1., im.r, onLand), s = dot(fN, sun); vec3 E = normalize(cameraPosition - vW);
    float edge = pow(1. - max(dot(fN, E), 0.), 3.) * (.35 + .65 * max(fN.y, 0.));                                  // sky light catching the edges
    gl_FragColor.rgb = hazed(diffuseColor.rgb * .7 * (skyC * (.72 + .28 * fN.y) * mix(1., im.g, onLand) + sunC * smoothstep(-.12, 1., s) * 1.02 * sunny) + skyC * edge * .07, distance(vW, cameraPosition), vW.y); if (caveOn > .5) gl_FragColor.rgb = diffuseColor.rgb * .8 * caveLight(fN);`);
}; return m; };

/* ---------- Soft shadows on the ground, leaning away from the sun ---------- */
const iwShade = { m: null, n: 0 };
function iwShadeBuild(G, max) {
  const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat = iwShader('vU = position.xz * 2.; vec4 w = instanceMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z -= .0006 * gl_Position.w;', 'float r = length(vU); vec4 im = texture2D(isle, (vW.xz - box.xy) * box.zw); gl_FragColor = vec4(.02, .025, .035, (1. - smoothstep(.15, 1., r)) * .62 * mix(.45, 1., im.r));', { vary: 'varying vec2 vU;', more: { transparent: true, depthWrite: false } });
  iwShade.m = new THREE.InstancedMesh(g, mat, max); iwShade.m.frustumCulled = false; iwShade.m.count = 0; G.add(iwShade.m);
}
const iwSM = new THREE.Matrix4(), iwSX = V(), iwSY = V(), iwSZ = V();
function iwShadeAdd(x, z, w, l, yaw = Math.atan2(-IW_SUN.x, -IW_SUN.z), off = l * 0.3) { // one shadow: w wide, l long. Call for each thing every frame, then iwShadeDone
  const S = iwShade; if (!S.m || S.n >= S.m.instanceMatrix.count) return; const sx = Math.sin(yaw), sz = Math.cos(yaw), cx = x + sx * off, cz = z + sz * off, h = (a, b) => iwH(cx + a, cz + b), y = h(0, 0); iwSZ.set(sx * l, (h(sx * l / 2, sz * l / 2) - h(-sx * l / 2, -sz * l / 2)), sz * l); iwSX.set(sz * w, h(sz * w / 2, -sx * w / 2) - h(-sz * w / 2, sx * w / 2), -sx * w); iwSY.crossVectors(iwSZ, iwSX).normalize(); iwSM.makeBasis(iwSX, iwSY, iwSZ).setPosition(cx, y + 0.03, cz); S.m.setMatrixAt(S.n++, iwSM);
}
function iwShadeDone() { iwShade.m.count = iwShade.n; iwShade.m.instanceMatrix.needsUpdate = true; iwShade.n = 0; }

/* ---------- Far men get simpler shapes ---------- */
const iwFine = new Map(); // fine shape -> simple one, filled as men are made
function iwDetail(s, near) { // near = show him in full
  const M = s.mm; if (!M || M.still || s.fine === near) return; s.fine = near;
  const set = (m, fine) => { if (m.userData.fine === undefined) m.userData.fine = fine; const f = m.userData.fine; m.geometry = near ? f[0] : f[1]; };
  const b = s.shape, cut = (g, y) => mnCut(g, y), [h0, b0] = cut(b.body[0], 1.485), [h1, b1] = cut(b.body[1], 1.485), [s0, f0] = cut(b.shin[0], -0.345), [s1, f1] = cut(b.shin[1], -0.345);
  set(M.head, [h0, h1]); set(M.body, [b0, b1]); for (let i = 0; i < 2; i++) { set(M.arm[i], b.arm); set(M.fore[i], b.fore); set(M.thigh[i], b.thigh); set(M.shin[i], [s0, s1]); set(M.foot[i], [f0, f1]); } if (b.gun[1]) set(M.rifle, b.gun);
}
