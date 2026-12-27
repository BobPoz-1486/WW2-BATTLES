# Pearl Harbor: living water (ripples, sun glitter, deeper water out to sea), a fuller Ford Island
# (rounded hangars, quay edge, mooring quays, control tower, palm trees, patchy grass and roads)
# and the real island's hills round the harbour in Part 1.   five.py -> harbor.py -> ...
P='/home/user/ww2-battles-live/workshop/out/';F=P+'stage/pearl.html';s=open(F,encoding='utf-8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('harbor MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("  gun: {\n    fireRate:","""  harbor: {                // the harbour around you
    waves: 1,                // ripples on the water (0 = flat like before, 2 = choppy)
    glitter: 1,              // sun glitter on the water (0 = off)
    palms: 140,              // palm trees on Ford Island (fewer = faster on old phones)
    realHills: true,         // Part 1: the real island's hills round the harbour (false = the old simple cones)
  },
  gun: {
    fireRate:""")
# --- living water: the same flat sheet, painted with moving ripples (no extra shapes, so it costs almost nothing)
rep("water.rotation.x = -Math.PI / 2; scene.add(water);\n","""water.rotation.x = -Math.PI / 2; scene.add(water);
const WATER_T = { value: 0 }; // (time, for the moving ripples)
water.material.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, { uT: WATER_T, uSun: { value: SUN_DIR }, uWaves: { value: CONFIG.harbor.waves }, uGlit: { value: CONFIG.harbor.glitter } });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\\nvarying vec3 vWP; uniform float uT, uWaves, uGlit; uniform vec3 uSun;').replace('#include <tonemapping_fragment>', `{
    vec2 p = vWP.xz; float t = uT, d = length(vWP - cameraPosition), fade = uWaves * clamp(1.0 - d / 2500.0, 0.0, 1.0); // (ripples fade out far away)
    vec2 q = p + vec2(sin(p.y * .021 + t * .3), sin(p.x * .017 - t * .25)) * 9.0;                              // (bent, so the ripples never line up in rows)
    float a1 = q.x * .19 + q.y * .11 + t * 1.1, a2 = -q.x * .09 + q.y * .23 + t * 1.4, a3 = q.x * .53 - q.y * .41 + t * 2.3, a4 = q.x * .31 + q.y * .67 - t * 2.9, a5 = -q.x * .83 + q.y * .29 + t * 3.4, a6 = q.x * .12 - q.y * .91 - t * 3.1;
    float dx = .19 * cos(a1) - .09 * cos(a2) + .185 * cos(a3) + .078 * cos(a4) - .12 * cos(a5) + .02 * cos(a6), dz = .11 * cos(a1) + .23 * cos(a2) - .144 * cos(a3) + .168 * cos(a4) + .04 * cos(a5) - .14 * cos(a6);
    vec3 n = normalize(vec3(-dx * .4 * fade, 1.0, -dz * .4 * fade)), vd = normalize(vWP - cameraPosition);
    float fres = pow(1.0 - max(dot(-vd, n), 0.0), 5.0);                                                       // the sky shows in the water at a low angle
    float deep = smoothstep(1.0, 1.4, length(vec2((p.x + 250.0) / 2000.0, (p.y + 250.0) / 1750.0)));        // darker out at sea than in the harbour
    vec3 col = gl_FragColor.rgb * (1.0 + .025 * fade * (sin(a1) + sin(a2))) * mix(1.0, .78, deep);
    col = mix(col, vec3(.72, .84, .9), fres * .35);
    col += vec3(1.0, .94, .78) * 1.6 * uGlit * pow(max(dot(reflect(vd, n), uSun), 0.0), 300.0) * (.4 + .6 * clamp(d / 300.0, 0.0, 1.0)); // sun glitter
    gl_FragColor.rgb = col; }
  #include <tonemapping_fragment>`);
};
""")
rep("  const dt = Math.min(0.05, (now - last) / 1000); last = now;\n","  const dt = Math.min(0.05, (now - last) / 1000); last = now;\n  WATER_T.value += dt; // (the water's ripples move)\n")
# --- Ford Island
rep("const island = box(2400, 3, 1150, lambert('#7d8c58')); island.position.set(-250, 1.5, -600); scene.add(island);\n",
"""const fordTex = (() => { // patchy grass, dry patches and roads on Ford Island (one picture over the whole island)
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#7d8c58'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 1400; i++) { const r = rand(3, 24); g.fillStyle = pick(['rgba(92,108,58,.4)', 'rgba(150,148,92,.32)', 'rgba(66,86,46,.32)', 'rgba(172,160,110,.26)']); g.beginPath(); g.ellipse(rand(0, 1024), rand(0, 512), r, r * rand(0.4, 1), rand(0, 3), 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(184,176,150,.85)'; g.lineWidth = 3;
  g.strokeRect(14, 14, 996, 484); // the road round the island
  for (const y of [120, 300, 420]) { g.beginPath(); g.moveTo(14, y); g.lineTo(1010, y + rand(-10, 10)); g.stroke(); }
  for (let x = 120; x < 1000; x += rand(110, 190)) { g.beginPath(); g.moveTo(x, 14); g.lineTo(x + rand(-14, 14), 498); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
})();
const island = box(2400, 3, 1150, new THREE.MeshLambertMaterial({ map: fordTex })); island.position.set(-250, 1.5, -600); scene.add(island);
{ // the island's edge: a concrete quay along Battleship Row, and the mooring quays the battleships were tied to
  const parts = [[hTf(new THREE.BoxGeometry(2400, 3.3, 6), -250, 1.6, -27), '#a9a69a'], [hTf(new THREE.BoxGeometry(2400, 0.6, 6.2), -250, 0.3, -27), '#4e544f']];
  for (const [, x] of SHIP_DEFS_XS) for (const dx of [-48, 48]) parts.push([hTf(new THREE.BoxGeometry(9, 3.6, 7), x + dx, 1.2, -18.5), '#9c998c'], [hTf(new THREE.BoxGeometry(9.2, 0.5, 7.2), x + dx, 0.25, -18.5), '#4e544f']);
  scene.add(new THREE.Mesh(hMerge(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
}
""")
rep("const hangars = []; // Ford Island hangars: scenery targets for the airfield raids\nfor (let i = 0; i < 6; i++) { const h = box(60, 16, 40, lambert('#9a9a8c')); h.position.set(-700 + i * 110, 11, -150); scene.add(h); hangars.push(h.position); }\n",
"""const hangars = []; // Ford Island hangars: scenery targets for the airfield raids
{ // rounded hangars with big dark doors, and the control tower beside them
  const hp = [];
  for (let i = 0; i < 6; i++) {
    const x = -700 + i * 110, z = -150; hangars.push(V(x, 11, z));
    hp.push([hTf(new THREE.BoxGeometry(60, 8, 40), x, 7, z), '#9a9a8c'], [hTf(new THREE.CylinderGeometry(20, 20, 60, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), x, 11, z, 0, 0, 0, 1, 0.45, 1), '#86877c'],
      [hTf(new THREE.BoxGeometry(40, 7, 0.4), x, 6.6, z + 20.1), '#2a2b28'], [hTf(new THREE.BoxGeometry(70, 0.25, 30), x, 3.1, z + 34), '#b4ae98']); // doors facing the water, and a concrete apron
  }
  hp.push([hTf(new THREE.BoxGeometry(8, 22, 8), -96, 14, -196), '#b8b2a0'], [hTf(new THREE.BoxGeometry(12, 4, 12), -96, 26.5, -196), '#2e3a40'], [hTf(new THREE.BoxGeometry(13, 0.6, 13), -96, 28.8, -196), '#8a8a7e']); // control tower
  scene.add(new THREE.Mesh(hMerge(hp), new THREE.MeshLambertMaterial({ vertexColors: true })));
}
{ // palm trees: two instanced shapes (two draws for all of them)
  const N = Math.round(CONFIG.harbor.palms * DETAIL), trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.4, 10, 5).translate(0, 5, 0), lambert('#6e5a42'), N);
  const fronds = []; for (let k = 0; k < 7; k++) fronds.push([new THREE.BoxGeometry(0.9, 0.08, 4.2).translate(0, 0, 2.1).rotateX(0.45 + (k % 2) * 0.25).rotateY(k * 0.9).translate(0, 10, 0), k % 2 ? '#3f6a34' : '#4f7a3c']); // drooping fronds
  const crown = new THREE.InstancedMesh(hMerge(fronds), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), N), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let n = 0;
  for (let k = 0; k < N * 30 && n < N; k++) {
    const x = rand(-1400, 900), z = k < N * 6 ? rand(-60, -36) : rand(-1150, -40);           // (some along the shore, the rest all over)
    if (z > -560 && z < -480 && x > -1060 && x < 460) continue;                                 // the runway
    if (z > -190 && z < -100 && x > -740 && x < -80) continue;                                  // the hangars, their aprons and the tower
    if (z > -350 && z < -310 && x > -910 && x < 380) continue;                                  // the buildings
    if (z > -500 && z < -440 && x > -820 && x < -90) continue;                                  // the parked planes
    if (Math.random() < 0.6 && k < N * 6 && SHIP_DEFS_XS.some(([, sx]) => Math.abs(x - sx) < 60)) continue; // keep the shore behind the ships a bit open
    const s = rand(0.8, 1.3); m.compose(V(x, 3, z), q.setFromEuler(e.set(rand(-0.12, 0.12), rand(0, 6), rand(-0.12, 0.12))), V(s, s * rand(0.85, 1.2), s));
    trunk.setMatrixAt(n, m); crown.setMatrixAt(n, m); n++;
  }
  trunk.count = crown.count = n; scene.add(trunk, crown);
}
""")
# the ships' positions are needed for the quays before the ships are made
rep("const lambert = c => new THREE.MeshLambertMaterial({ color: c });\n","const lambert = c => new THREE.MeshLambertMaterial({ color: c });\nconst hTf = (g, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => g.scale(sx, sy, sz).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z); // (a shape moved into place)\nfunction hMerge(list) { // many coloured shapes into one (one draw): [[geometry, colour], ...]\n  const P = [], N = [], C = [], c = new THREE.Color();\n  for (const [g0, col] of list) { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal; c.set(col); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r, c.g, c.b); } }\n  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;\n}\nconst SHIP_DEFS_XS = [['California', -760], ['Oklahoma', -570], ['West Virginia', -380], ['Tennessee', -190], ['Arizona', 0], ['Nevada', 260]]; // (Battleship Row, for the mooring quays and palms: the same as SHIP_DEFS)\n")
# --- the real hills round the harbour in Part 1
rep("  oahu.visible = false; hills.visible = true; gun.visible = true; cockpit.visible = false;",
    "  oahu.visible = CONFIG.harbor.realHills; hills.visible = !CONFIG.harbor.realHills; gun.visible = true; cockpit.visible = false; // (the real island round the harbour, or the old cones)")
open(F,'w',encoding='utf-8',newline='').write(s);print('harbor ok')
