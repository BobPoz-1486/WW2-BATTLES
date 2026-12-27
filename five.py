import re,sys
A=open('/home/user/ww2-battles-live/workshop/out/kit_a.js').read();B=open('/home/user/ww2-battles-live/workshop/out/kit_b.js').read()
s=''
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:120]); s=s.replace(a,b)
def common(mound=''):
    # kit after the soft texture; billowing smoke; walls split by kind so each can be replaced
    rep("const SOFT = softTexture();","const SOFT = softTexture();\n"+A)
    rep("new THREE.SpriteMaterial({ map: SOFT, transparent: true, depthWrite: false,\n      blending: additive","new THREE.SpriteMaterial({ map: BILLOWS[i % 3], rotation: i * 1.7, transparent: true, depthWrite: false,\n      blending: additive")
    if 'function routeKit' in s:
        rep("trenches = [], holes = [], walls = [], parts = [], tallParts = [],","trenches = [], holes = [], walls = [], parts = [], tallBy = {}, tallSpots = {},")
        rep("for (const [kind, pts] of walls) for (let i = 0; i < pts.length - 1; i++) {","for (const [kind, pts] of walls) for (let i = 0; i < pts.length - 1; i++) {\n        const tallParts = tallBy[kind] = tallBy[kind] || [], spots = tallSpots[kind] = tallSpots[kind] || [];")
        rep("const x = ax + ux * d, z = az + uz * d, y = yAt(x, z); if (near(x, z, 1.8)) continue;","const x = ax + ux * d, z = az + uz * d, y = yAt(x, z); if (near(x, z, 1.8)) continue;\n          spots.push(...TALL_SPOTS[kind][1](x, y, z, yaw, snow));")
        rep("parts.push([tf(dome(r, h), px, y, pz), pick([earth, earth, earth2])]); if (snow) parts.push(","mounds.push([tf(dome(r, h), px, y, pz), pick([earth, earth, earth2])]); moundSpots.push(spot(MOUND(o)[1], px, y, pz, rand(0, 6), r * 1.06, h * 1.04, r * 1.06)); if (snow) mounds.push(")
        rep("tallBy = {}, tallSpots = {},","tallBy = {}, tallSpots = {}, mounds = [], moundSpots = [],")
        rep("if (parts.length) api.lowMesh = solid(parts);","if (parts.length) api.lowMesh = solid(parts); if (mounds.length) dress(solid(mounds), MOUND(o)[0], moundSpots, { tint: o.tallTint });")
        rep("function routeKit(group, o = {}) {","const MOUND = o => "+mound+"; // [file, piece] for the earth banks\nfunction routeKit(group, o = {}) {")
        rep("if (tallParts.length) api.tallMesh = solid(tallParts);","if (walls.length) { api.tallMesh = new THREE.Group(); group.add(api.tallMesh); for (const kind in tallBy) if (tallBy[kind].length) { const m = new THREE.Mesh(mergeColored(tallBy[kind]), tColorMat); api.tallMesh.add(m); dress(m, TALL_SPOTS[kind][0], tallSpots[kind], { tint: o.tallTint }); } }")
def finish(files):
    rep("const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld);","const src = lightShapes.get(o.geometry) || o.geometry, g = src.index ? src.toNonIndexed() : src.clone(); g.applyMatrix4(o.matrixWorld);") if 'function bakeFar' in s else None
    k=s.rindex("window.claude?.hot?.snapshot?.(")
    globals()['s']=s[:k]+B+"/* the files this battle looks for, next to this page. Missing ones are simply skipped. */\nconst MODEL_FILES = {\n"+files+"\n};\nloadModels();\n"+s[k:]
    i=s.index('id="qualityBtn"');j=s.index('</button>',i)+9
    globals()['s']=s[:j]+'\n    <p class="small hide" id="modelLine"></p>'+s[j:]
    print('hide class' , '.hide' in s)

# ================= STALINGRAD
s=open('stalingrad_v2.html',encoding='utf-8',newline='').read();common("['stalingrad', o.snow ? 'mound_ruin_s' : 'mound_ruin']")
# ruined city blocks (Part 1)
rep("  const ruins = [], dark = [];\n  const jagged = (x, z, w, d, h) => {","  const ruins = [], dark = [], blocks = [];\n  const jagged = (x, z, w, d, h) => {\n    blocks.push(spot(pick(['block_a', 'block_a', 'block_b']), x, 0, z, pick([0, Math.PI]), w / 16, h / 14, d / 12));")
rep("  scene.add(new THREE.Mesh(mergeGeos(ruins), lambert('#4a4540')), new THREE.Mesh(mergeGeos(dark), lambert('#34302c')));","""  const ruinMesh = new THREE.Mesh(mergeGeos(ruins), lambert('#4a4540')); scene.add(ruinMesh, new THREE.Mesh(mergeGeos(dark), lambert('#34302c')));
  for (let z = -140; z > -262; z -= 19) blocks.push(spot(pick(['block_a', 'block_b']), -33, 0, z, Math.PI / 2, 1.1, rand(0.9, 1.3), 1.2), spot(pick(['block_a', 'block_b']), 33.5, 0, z - 6, -Math.PI / 2, 1.1, rand(0.9, 1.3), 1.2)); // close behind the street
  dress(ruinMesh, 'stalingrad', blocks, { cell: 60, tint: '#a89c92' });""")
# the street
rep("  const walls = [], dark = [], rub = [], bags = [];\n  const W = 9;","  const walls = [], dark = [], rub = [], bags = [], fac = [], facDark = [], facSpots = [], heaps = [], extras = [];\n  const W = 9;")
rep("    walls.push(tf(new THREE.BoxGeometry(0.6, h, z1 - z0), side * (W + 0.3), h / 2, (z0 + z1) / 2));\n    for (let z = z0 + 2.5;","    fac.push(tf(new THREE.BoxGeometry(0.6, h, z1 - z0), side * (W + 0.3), h / 2, (z0 + z1) / 2));\n    { const n = Math.max(1, Math.round((z1 - z0) / 4)), l = (z1 - z0) / n; for (let k = 0; k < n; k++) facSpots.push(spot(pick(['facade_a', 'facade_b', 'facade_c']), side * (W + 0.3), 0, z0 + (k + 0.5) * l, side < 0 ? Math.PI / 2 : -Math.PI / 2, l / 4, h / 11 * rand(0.92, 1.12), 1)); }\n    for (let z = z0 + 2.5;")
rep("      dark.push(tf(new THREE.BoxGeometry(0.1, 1.6, 1.3), side * (W - 0.02), y, z));","      facDark.push(tf(new THREE.BoxGeometry(0.1, 1.6, 1.3), side * (W - 0.02), y, z));")
rep("for (let z = z0; z < z1; z += 3) walls.push(","for (let z = z0; z < z1; z += 3) fac.push(")
rep("{ rub.push(tf(new THREE.DodecahedronGeometry(1.1, 0), x, 0.25, z, 0, rand(0, 3), 0, 1.4, 0.7, 1)); cellsRect(x - 1,","{ rub.push(tf(new THREE.DodecahedronGeometry(1.1, 0), x, 0.25, z, 0, rand(0, 3), 0, 1.4, 0.7, 1)); heaps.push(spot('rubble', x, 0, z, rand(-0.2, 0.2), 0.8, 1, 0.9)); cellsRect(x - 1,")
rep("for (let k = 0; k < 6; k++) rub.push(tf(new THREE.DodecahedronGeometry(rand(0.6, 1.2), 0), rand(11, 21), 0.2, rand(-212, -154)));","for (let k = 0; k < 6; k++) { const x = rand(11, 21), z = rand(-212, -154); rub.push(tf(new THREE.DodecahedronGeometry(rand(0.6, 1.2), 0), x, 0.2, z)); heaps.push(spot('rubble', x, 0, z, rand(0, 6), 0.45, 0.4, 0.45)); }")
rep("tf(new THREE.DodecahedronGeometry(r * 0.6, 0), x + 0.8, 0.9, z + 0.3));\n    cellsRect(x - r, x + r, z - r * 0.7, z + r * 0.7, 3);\n  }\n  // the burnt-out tram","""tf(new THREE.DodecahedronGeometry(r * 0.6, 0), x + 0.8, 0.9, z + 0.3));
    heaps.push(spot('rubble', x, 0, z, rand(-0.15, 0.15), r * 0.78, 1.15, r * 0.85));
    cellsRect(x - r, x + r, z - r * 0.7, z + r * 0.7, 3);
  }
  // loose bricks along the walls, drifts of rubble against them, bent lamp posts and a telegraph pole
  for (let z = -134; z > -260; z -= 4.5) for (const s of [-1, 1]) { extras.push(spot('litter', s * rand(5.6, 7.4), 0, z, rand(0, 6))); if (z % 3) extras.push(spot('rubble', s * 8.8, -0.15, z + rand(-1.5, 1.5), Math.PI / 2, rand(0.7, 1.2), rand(0.45, 0.8), 0.5)); }
  for (const [x, z, a] of [[-7.8, -150, 0], [7.9, -164, 3.1], [-7.8, -216, 0], [7.9, -236, 3.1]]) extras.push(spot('lamp', x, 0, z, a));
  extras.push(spot('pole', 7.6, 0, -142, 0.4), spot('pole', -7.6, 0, -248, 1.2));
  // the burnt-out tram""")
rep("  scene.add(new THREE.Mesh(mergeGeos(walls), lambert('#5e5650')), new THREE.Mesh(mergeGeos(dark), new THREE.MeshBasicMaterial({ color: '#0d0b0a' })),\n    new THREE.Mesh(mergeGeos(rub), new THREE.MeshLambertMaterial({ color: '#4d453c', flatShading: true })),","""  const facMesh = new THREE.Mesh(mergeGeos(fac), lambert('#5e5650')), facDarkMesh = new THREE.Mesh(mergeGeos(facDark), new THREE.MeshBasicMaterial({ color: '#0d0b0a' })), rubMesh = new THREE.Mesh(mergeGeos(rub), new THREE.MeshLambertMaterial({ color: '#4d453c', flatShading: true }));
  dress([facMesh, facDarkMesh], 'stalingrad', facSpots, { tint: '#b8aca0', cell: 48 }); dress(rubMesh, 'stalingrad', [...heaps, ...extras], { tint: '#b8aca0', cell: 64 });
  scene.add(facMesh, facDarkMesh, rubMesh, new THREE.Mesh(mergeGeos(walls), lambert('#5e5650')), new THREE.Mesh(mergeGeos(dark), new THREE.MeshBasicMaterial({ color: '#0d0b0a' })),
   """)
# the square (Part 2)
rep("  const jagged = (x, z, w, d, h) => { const n = Math.max(2, Math.round(w / 4));","  const blocks = [], heaps = [], cover = [];\n  const jagged = (x, z, w, d, h) => { blocks.push(spot(pick(['block_a', 'block_a', 'block_b']), x, 0, z, pick([0, Math.PI]), w / 16, h / 14, d / 12)); const n = Math.max(2, Math.round(w / 4));")
rep("    rub.push(tf(new THREE.DodecahedronGeometry(r, 0), x, 0.2, z, 0, rand(0, 3), 0, 1.5, 0.7, 1), tf(new THREE.DodecahedronGeometry(r * 0.6, 0), x + 0.7, 0.85, z + 0.2));","    cover.push(tf(new THREE.DodecahedronGeometry(r, 0), x, 0.2, z, 0, rand(0, 3), 0, 1.5, 0.7, 1), tf(new THREE.DodecahedronGeometry(r * 0.6, 0), x + 0.7, 0.85, z + 0.2)); heaps.push(spot('rubble', x, 0, z, rand(-0.15, 0.15), r * 0.78, 1.1, r * 0.75));")
rep("    new THREE.Mesh(mergeGeos(ruins), lambert('#46413c')), new THREE.Mesh(mergeGeos(bags), lambert('#6a5e48')), new THREE.Mesh(mergeGeos(wood), lambert('#4a3a2a')));","""    new THREE.Mesh(mergeGeos(bags), lambert('#6a5e48')), new THREE.Mesh(mergeGeos(wood), lambert('#4a3a2a')));
  const ruinMesh = new THREE.Mesh(mergeGeos(ruins), lambert('#46413c')), coverMesh = new THREE.Mesh(mergeGeos(cover), lambert('#4d453c')); G.add(ruinMesh, coverMesh);
  for (let k = 0; k < 60; k++) heaps.push(spot('litter', rand(-80, 36), 0, rand(4, 80), rand(0, 6)));
  for (const [x, z, a] of [[-18, 60, 0], [25, 52, 3], [-40, 12, 0], [22, 14, 2]]) heaps.push(spot('lamp', x, 0, z, a)); heaps.push(spot('pole', -52, 0, 36, 0.5), spot('pole', 34, 0, 74, 1));
  for (let x = -15; x < 16; x += 3) if (Math.abs(x) > 2) heaps.push(spot('rubble', x, -0.2, 0.5, 0, rand(0.7, 1), rand(0.35, 0.6), 0.45)); // fallen brick along the foot of the house
  dress(ruinMesh, 'stalingrad', blocks, { cell: 60, tint: '#a89c92' }); dress(coverMesh, 'stalingrad', heaps, { tint: '#b8aca0' });""")
# the snowy centre (Part 3)
rep("  const G = pushGroup, ruins = [], caps = [],","  const G = pushGroup, ruins = [], rcaps = [], blocks = [], heaps = [], piles = [], caps = [],")
rep("    const n = Math.max(1, Math.round(w / 4));\n    for (let k = 0; k < n; k++) { const hh = h * rand(0.45, 1), cx = x - w / 2","    if (Math.min(w, d) < 3) { for (let t = -Math.max(w, d) / 2 + 1; t < Math.max(w, d) / 2; t += 2) blocks.push(spot(pick(['wall_a_s', 'wall_w_s']), w > d ? x + t : x, 0, w > d ? z : z + t, w > d ? Math.PI / 2 : 0, 1.05, rand(1, 1.45), 1)); }\n    else blocks.push(spot(pick(['house_a_s', 'house_a_s', 'house_b_s']), x, 0, z, pick([0, Math.PI]), w / 8, h / 9, d / 8));\n    const n = Math.max(1, Math.round(w / 4));\n    for (let k = 0; k < n; k++) { const hh = h * rand(0.45, 1), cx = x - w / 2")
rep("caps.push(tf(new THREE.BoxGeometry(w / n + 0.1, 0.18, d + 0.1), cx, hh + 0.05, z)); }","rcaps.push(tf(new THREE.BoxGeometry(w / n + 0.1, 0.18, d + 0.1), cx, hh + 0.05, z)); }")
rep("  for (let z = 34; z > -92; z -= 6) dark.push(","  for (let z = 34; z > -92; z -= 6) ruins.push(")
i=s.index("function buildPush()");j=s.index("/* ---------- Falling snow",i);b=s[i:j]
b,n=re.subn(r"rub\.push\(tf\(new THREE\.DodecahedronGeometry\(([\d.]+), 0\), x, ([\d.]+), z,",r"heaps.push(spot('rubble_s', x, 0, z, rand(-0.15, 0.15), \1 * 0.8, 1.1, \1 * 0.8)); piles.push(tf(new THREE.DodecahedronGeometry(\1, 0), x, \2, z,",b);print('piles',n)
b,n=re.subn(r"caps\.push\(tf\(new THREE\.DodecahedronGeometry",r"rcaps.push(tf(new THREE.DodecahedronGeometry",b);print('caps',n)
s=s[:i]+b+s[j:]
rep("  G.add(new THREE.Mesh(mergeGeos(ruins), lambert('#6a655e')), new THREE.Mesh(mergeGeos(caps), snowMat),","""  const ruinMesh = new THREE.Mesh(mergeGeos(ruins), lambert('#6a655e')), rcapMesh = new THREE.Mesh(mergeGeos(rcaps), snowMat), pileMesh = new THREE.Mesh(mergeGeos(piles), lambert('#6a6258')); G.add(ruinMesh, rcapMesh, pileMesh);
  for (let z = 34; z > -90; z -= 9) for (const e of [-1, 1]) heaps.push(spot('rubble_s', e * 5.7, -0.15, z + rand(-2, 2), Math.PI / 2, rand(0.6, 1.1), rand(0.4, 0.7), 0.42));
  for (const [x, z, a] of [[-5.2, 28, 0], [5.3, -14, 3], [-5.2, -44, 0], [-26, -112, 0], [27, -152, 3]]) heaps.push(spot('lamp', x, 0, z, a)); heaps.push(spot('pole', 5.2, 0, 10, 0.8), spot('pole', 24, 0, -98, 0.3));
  dress([ruinMesh, rcapMesh], 'stalingrad', blocks, { cell: 40 }); dress(pileMesh, 'stalingrad', heaps, { cell: 64 });
  G.add(new THREE.Mesh(mergeGeos(caps), snowMat),""")
rep("Array.isArray(S.rifle) ? pick(S.rifle) : S.rifle || rifleGeo","role === 'mg' && S.mgGun ? S.mgGun : Array.isArray(S.rifle) ? pick(S.rifle) : S.rifle || rifleGeo")
finish("""  stalingrad: (G, root) => libFrom('stalingrad', root),           // gutted buildings, broken walls, rubble, lamp posts
  trooper_soviet: G => { outfit(SG.us, [G.body0, G.body1, G.body2, G.body3], G); arm(SG.us, [G.mosin, G.mosin, G.ppsh]); // the Red Army
    inHands(ppshView, ppshFlash, G.ppsh, [0, -0.075, -0.27], [0, -0.115, 0.1]); inHands(rifleView, rifleFlash, G.mosin, [0, -0.1, -0.3], [0, -0.125, 0.1]); },
  trooper_german: G => outfit(SG.de, [G.body0, G.body1], G),       // the Germans
  ww2weapons: G => { arm(SG.de, [G.kar98k, G.kar98k, G.mp40], true, G.mg42); hands = { L: G.hand_l, R: G.hand_r }; fillHands(); },""")
open('stage/stalingrad.html','w',encoding='utf-8',newline='').write(s)

# ================= BASTOGNE
s=open('bastogne_v2.html',encoding='utf-8',newline='').read();common("['bulge', 'mound_snow']")
rep("  const trees = [], logs = [], dirt = [], dark = [];\n","  const trees = [], logs = [], dirt = [], dark = [], wood = [], woodSpots = [], under = [], underSpots = [], holeParts = [], holeSpots = [];\n")
rep("    const h = rand(8, 13) * s;\n    trees.push([tf(new THREE.CylinderGeometry(0.12 * s,","    const h = rand(8, 13) * s; woodSpots.push(tall || Math.random() < 0.62 ? spot(pick(['pine_a', 'pine_b']), x, 0, z, rand(0, 6), s * 1.05, h / 10.5, s * 1.05) : spot('fir', x, 0, z, rand(0, 6), s * 0.95, h / 10.5, s * 0.95));\n    wood.push([tf(new THREE.CylinderGeometry(0.12 * s,")
rep("      trees.push([tf(new THREE.ConeGeometry(r, ch, 6), x, y, z, 0, rand(0, 3), 0), '#24321f'], [tf(new THREE.ConeGeometry(r * 0.78, ch * 0.45, 6), x, y + ch * 0.18, z, 0, rand(0, 3), 0), '#e2e6ea']);\n    }","      wood.push([tf(new THREE.ConeGeometry(r, ch, 6), x, y, z, 0, rand(0, 3), 0), '#24321f'], [tf(new THREE.ConeGeometry(r * 0.78, ch * 0.45, 6), x, y + ch * 0.18, z, 0, rand(0, 3), 0), '#e2e6ea']);\n    }")
rep("  const pine = (x, z, s = 1) => { // a snowy pine","  const pine = (x, z, s = 1, tall = false) => { // a snowy pine")
i=s.index("  // single trees on the trail and behind the line");j=s.index("  // a few trees out in the field",i);b=s[i:j];assert b.count("pine(x, z, rand(0.8, 1.1));")==1;s=s[:i]+b.replace("pine(x, z, rand(0.8, 1.1));","pine(x, z, rand(0.8, 1.1), true);")+s[j:]
rep("if (edge && z > LINE_Z0 - 4) trees.push([","if (edge && z > LINE_Z0 - 4) { underSpots.push(Math.random() < 0.55 ? spot('fir', px, -0.1, pz, rand(0, 6), rand(0.4, 0.62)) : spot('brush', px, 0, pz, rand(0, 6), rand(0.9, 1.25))); under.push([")
rep("pick(['#2a3524', '#dfe3e8', '#31402a'])]); // snowy undergrowth","pick(['#2a3524', '#dfe3e8', '#31402a'])]); } // snowy undergrowth")
i=s.index("  for (const [x, z] of HOLES) {");j=s.index("  // logs over the machine-gun hole",i);b=s[i:j]
b=b.replace("  for (const [x, z] of HOLES) {","  for (const [x, z] of HOLES) {\n    holeSpots.push(spot('foxhole', x, 0, z, 0));",1);assert b.count("dirt.push(")==1;b=b.replace("dirt.push(","holeParts.push(");s=s[:i]+b+s[j:]
rep("  scene.add(new THREE.Mesh(mergeColored(trees), tColorMat), new THREE.Mesh(mergeColored([...logs, ...dirt]), tColorMat),","""  const woodMesh = new THREE.Mesh(mergeColored(wood), tColorMat), underMesh = new THREE.Mesh(mergeColored(under), tColorMat), holeMesh = new THREE.Mesh(mergeColored(holeParts), tColorMat); scene.add(woodMesh, underMesh, holeMesh);
  for (let z = LINE_Z0 - 8; z > LINE_Z1; z -= 4) if (Math.sin(z * 0.7) > -0.45) underSpots.push(spot('fence', EDGE_X - 16, 0, z, rand(-0.04, 0.04))); // the farmer's fence out in the field
  for (let k = 0; k < 40; k++) { const x = rand(FAR_X + 6, EDGE_X - 4), z = rand(LINE_Z1, LINE_Z0 - 6); underSpots.push(spot('brush', x, -0.1, z, rand(0, 6), rand(0.35, 0.7))); }
  dress(woodMesh, 'bulge', woodSpots); dress(underMesh, 'bulge', underSpots); dress(holeMesh, 'bulge', holeSpots);
  scene.add(new THREE.Mesh(mergeColored(trees), tColorMat), new THREE.Mesh(mergeColored([...logs, ...dirt]), tColorMat),""")
def grove(fn,holes,face):
    global s
    i=s.index("function "+fn+"()");j=s.index("\n}\n",i);b=s[i:j]
    b=b.replace("const G = ","const wood = [], woodSpots = [], holeParts = [], holeSpots = [], G = ",1)
    a=b.index("  const pine = (x, z, s = 1) => {");e=b.index("  };",a);p=b[a:e]
    p=p.replace("const h = rand(8, 13) * s;","const h = rand(8, 13) * s; woodSpots.push(Math.random() < 0.5 ? spot(pick(['pine_a', 'pine_b']), x, 0, z, rand(0, 6), s * 1.05, h / 10.5, s * 1.05) : spot('fir', x, 0, z, rand(0, 6), s, h / 10, s));").replace("parts.push(","wood.push(")
    b=b[:a]+p+b[e:]
    a=b.index("for (const [x, z] of "+holes+") {");e=b.index("\n  }",a);p=b[a:e];p=p.replace("of "+holes+") {","of "+holes+f") {{ holeSpots.push(spot('foxhole', x, 0, z, {face}));").replace("parts.push(","holeParts.push(")
    b=b[:a]+p+b[e:]
    b+="\n  const woodMesh = new THREE.Mesh(mergeColored(wood), tColorMat), holeMesh = new THREE.Mesh(mergeColored(holeParts), tColorMat); G.add(woodMesh, holeMesh); dress(woodMesh, 'bulge', woodSpots, { cell: 40 }); dress(holeMesh, 'bulge', holeSpots);"
    s=s[:i]+b+s[j:]
grove('buildDrop','DROP_HOLES','-Math.PI / 2');grove('buildXmas','XMAS_HOLES','0')
def villas(fn,front):
    global s
    i=s.index("function "+fn+"()");j=s.index("\n}\n",i);b=s[i:j]
    def r1(x,y):
        nonlocal b
        assert b.count(x)==1,(fn,b.count(x),x[:90]); b=b.replace(x,y)
    b=b.replace("const wood = [], woodSpots = [],","const roofs = [], wins = [], homes = [], shells = [], broken = [], drifts = [], wood = [], woodSpots = [],",1)
    a=b.index("  const house = (x, z, w, d, h,");e=b.index("  };",a);p=b[a:e]
    if fn=='buildDrop':
        q="parts.push([tf(new THREE.BoxGeometry(w, h, d), x, h / 2, z), ruined ?"; assert q in p; p=p.replace(q,"(ruined ? broken : parts).push([tf(new THREE.BoxGeometry(w, h, d), x, h / 2, z), ruined ?")
    p=p.replace("parts.push([tf(new THREE.CylinderGeometry(0.01, w * 0.72","roofs.push([tf(new THREE.CylinderGeometry(0.01, w * 0.72").replace("dark.push(","wins.push(")
    assert p.count("roofs.push")==1 and p.count("wins.push")>=1
    p+=front
    b=b[:a]+p+b[e:]
    b+="""
  const roofMesh = new THREE.Mesh(mergeColored(roofs), tColorMat), winMesh = new THREE.Mesh(mergeGeos(wins), new THREE.MeshBasicMaterial({ color: '#16120e' })); G.add(roofMesh, winMesh);
  dress([roofMesh, winMesh], 'village', homes, { cell: 60, tint: '#dcdce0' });
  if (broken.length) { const m = new THREE.Mesh(mergeColored(broken), tColorMat); G.add(m); dress(m, 'stalingrad', shells, { cell: 60, tint: '#c8c4c0' }); }
  { const host = new THREE.Mesh(TINY, lambert('#ffffff')); host.userData.painted = true; host.frustumCulled = false; G.add(host); dress(host, 'bulge', drifts, { cell: 60 }); }"""
    if fn=='buildDrop':
        b=b.replace("  // the church (the aid station)","  roofSpots(homes, -30, -20, 36.8, 52, 9, { snow: true, rise: 5, stack: false, along: 'z', corners: true }); for (const z of [40, 44, 48]) for (const e of [-1, 1]) homes.push(spot('win_s', -25 + e * 5, 4.8, z, e * Math.PI / 2, 1, 1.9)); homes.push(spot('door_s', -25, 0, 32, Math.PI, 1.4, 1.2)); for (const y of [13, 17]) homes.push(spot('win_s', -25, y, 32, Math.PI, 0.9, 1.3));\n  // the church (the aid station)",1)
    s=s[:i]+b+s[j:]
DRIFT="""    for (let k = 0; k < 5; k++) { const e = k % 4, t = rand(-0.4, 0.4); drifts.push(spot('mound_snow', e === 0 ? x - w / 2 : e === 1 ? x + w / 2 : x + t * w, -0.1, e < 2 ? z + t * d : z + (e === 2 ? -d / 2 : d / 2), rand(0, 6), rand(0.9, 1.7), rand(0.35, 0.7), rand(0.6, 1))); } // snow blown up against the walls
"""
villas('buildXmas',"""    { const f = z < 20 ? 's' : 'n', bk = z < 20 ? 'n' : 's', zf = z < 20 ? z + d / 2 : z - d / 2, zb = z < 20 ? z - d / 2 : z + d / 2;
      roofSpots(homes, x - w / 2, x + w / 2, z - d / 2, z + d / 2, h, { snow: true, corners: true, along: 'x', rise: 3.6 });
      homes.push(spot('door_s', x, 0, zf, f === 's' ? 0 : Math.PI)); for (const k of [-1, 1]) homes.push(windowSpot(x + k * w * 0.3, 1.6, zf, f, true));
      for (const k of [-1, 0, 1]) homes.push(windowSpot(x + k * w * 0.3, h - 1.6, zf, f, true), windowSpot(x + k * w * 0.3, h - 1.6, zb, bk, true));
      for (const e of [-1, 1]) for (const y of [1.6, h - 1.6]) homes.push(windowSpot(x + e * w / 2, y, z + rand(-1, 1), e > 0 ? 'e' : 'w', true)); }
"""+DRIFT)
villas('buildDrop',"""    if (ruined) shells.push(spot('house_b_s', x, 0, z, 0, w / 8, h / 9, d / 8)); else for (const e of [-1, 1]) for (const y of [1.6, h - 1.6]) homes.push(windowSpot(x + e * w / 2, y, z, e > 0 ? 'e' : 'w', true));
    if (!ruined) { roofSpots(homes, x - w / 2, x + w / 2, z - d / 2, z + d / 2, h, { snow: true, corners: true, along: 'x', rise: 3.6 }); homes.push(spot('door_s', x, 0, z - d / 2, Math.PI)); }
    if (!ruined) for (let k = -1; k <= 1; k++) { homes.push(windowSpot(x + k * w * 0.3, h - 1.7, z - d / 2, 'n', true)); if (k) homes.push(windowSpot(x + k * w * 0.3, 1.6, z - d / 2, 'n', true)); }
"""+DRIFT)
rep("const rifle = mesh(S.rifle || rifleGeo);","const rifle = mesh(role === 'mg' && S.mgGun ? S.mgGun : Array.isArray(S.rifle) ? pick(S.rifle) : S.rifle || rifleGeo);")
finish("""  village: (G, root) => libFrom('village', root),                   // snow-covered roofs, shuttered windows, doors, chimneys
  stalingrad: (G, root) => libFrom('stalingrad', root),             // the broken walls in the Christmas village
  bulge: (G, root) => libFrom('bulge', root),                       // snowy pines, brush, foxholes, fences
  trooper_winter: G => { const set = p => ({ arm: G[p + 'arm'], fore: G[p + 'fore'], thigh: G[p + 'thigh'], shin: G[p + 'shin'] }); // GIs in winter coats, Germans in snow smocks
    outfit(SG.us, [G.gi_body0, G.gi_body1, G.gi_body2], set('gi_')); outfit(SG.dew, [G.snow_body0, G.snow_body1], set('snow_')); },
  trooper_german: G => outfit(SG.de, [G.body0, G.body1], G),
  ww2weapons: G => { arm(SG.us, [G.garand, G.garand, G.thompson, G.bar, G.carbine]); const de = SG.de.rifle; arm(SG.de, [G.kar98k, G.kar98k, G.mp40], true, G.mg42); if (SG.dew.rifle !== de) arm(SG.dew, [G.kar98k, G.kar98k, G.mp40], true, G.mg42);
    hands = { L: G.hand_l, R: G.hand_r }; inHands(rifleView, rifleFlash, G.garand, [0, -0.1, -0.3], [0, -0.125, 0.1]); inHands(tommyView, tommyFlash, G.thompson, [0, -0.07, -0.25], [0, -0.115, 0.06]); },""")
open('stage/bastogne.html','w',encoding='utf-8',newline='').write(s)

# ================= D-DAY
s=open('dday_v5.html',encoding='utf-8',newline='').read();common("o.y ? ['omaha', 'mound_sand'] : ['hedgerow', 'mound']")
rep("  scene.add(hm);\n  const tm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0)","""  scene.add(hm);
  { // the field hedges you can walk up to turn into real leaves; the ones far off stay simple
    const near = hedges.map((h, i) => [h, i]).filter(([h]) => lanesDist(h.x, h.z) < 75), list = [];
    for (const [h] of near) for (let k = -h.len / 2 + 0.8; k < h.len / 2; k += 1.9) { const x = h.ax ? h.x + k : h.x + rand(-0.2, 0.2), z = h.ax ? h.z + rand(-0.2, 0.2) : h.z + k; list.push(spot('bush', x, 0.9, z, rand(0, 6), rand(1.2, 1.5)), spot('bush', x + rand(-0.4, 0.4), 2.1, z + rand(-0.4, 0.4), rand(0, 6), rand(1, 1.35))); if (Math.random() < 0.16) list.push(spot('post', h.ax ? x : x + 1.5, 0, h.ax ? z + 1.5 : z, h.ax ? Math.PI / 2 : 0)); }
    dressJobs.push({ set: 'hedgerow', done: false, prop: true, run() { const zero = new THREE.Matrix4().makeScale(0, 0, 0); for (const [, i] of near) hm.setMatrixAt(i, zero); hm.instanceMatrix.needsUpdate = true; } });
    const host = new THREE.Mesh(TINY, lambert('#ffffff')); host.userData.painted = true; host.frustumCulled = false; scene.add(host); dress(host, 'hedgerow', list, { tint: '#a3b098', cell: 40 });
  }
  const tm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0)""")
rep("  scene.add(tm);","  scene.add(tm); dressInstanced(tm, 'hedgerow', 'crown', { tint: '#98a48e', cell: 64, vary: 0.18, within: (x, z) => lanesDist(x, z) < 90 });")
rep("new THREE.CylinderGeometry(0.2, 0.32, 1, 6), lambert('#2a2219'), trees.length)","new THREE.CylinderGeometry(0.2, 0.32, 1, 4, 1, true), lambert('#2a2219'), trees.length)")
rep("  scene.add(trunks);","  scene.add(trunks); dressInstanced(trunks, 'hedgerow', 'trunk', { tint: '#8a8a84', cell: 160, scale: [0.3, 1, 0.3], within: (x, z) => lanesDist(x, z) < 90 });")
rep("  banks.frustumCulled = bushes.frustumCulled = false; scene.add(banks, bushes);","""  banks.frustumCulled = bushes.frustumCulled = false; scene.add(banks, bushes);
  dressInstanced(bushes, 'hedgerow', 'bush', { tint: '#a3b098', cell: 24, vary: 0.15 }); dressInstanced(banks, 'hedgerow', 'bank', { tint: '#9a9688', cell: 48, scale: [2.5, 1, 2.5] });
  { const host = new THREE.Mesh(TINY, lambert('#ffffff')), list = []; host.userData.painted = true; host.frustumCulled = false; scene.add(host);
    bankCells.forEach((c, i) => { for (let k = 0; k < 2; k++) { const a = rand(0, 6.28); list.push(spot('tuft', c.x + Math.cos(a) * 1.5, 0, c.z + Math.sin(a) * 1.5, rand(0, 3), rand(0.7, 1.3))); } }); dress(host, 'hedgerow', list, { tint: '#a3b098', cell: 24 }); }""")
# inside the plane
rep("const jumpRed = new THREE.Mesh(","swapProp(cabin, 'c47_cabin', 'cabin', { only: cabin.children.slice(), then() { cabinLight.color.set('#e8a45c'); cabinLight.intensity = 1.35; cabinLight.distance = 9; cabinLight.position.set(0.1, 1.95, 0.4); } });\nconst jumpRed = new THREE.Mesh(")
# Omaha
rep("  g.add(new THREE.Mesh(lcvpGeo(detail), tColorMat));\n  const ramp = new THREE.Group(); ramp.position.set(0, 0, -5.2); ramp.add(new THREE.Mesh(rampGeo(), tColorMat)); g.add(ramp);","""  const hull = new THREE.Mesh(lcvpGeo(detail), tColorMat); g.add(hull);
  const ramp = new THREE.Group(), door = new THREE.Mesh(rampGeo(), tColorMat); ramp.position.set(0, 0, -5.2); ramp.add(door); g.add(ramp);
  if (detail) { swapProp(hull, 'omaha', 'lcvp'); swapProp(door, 'omaha', 'ramp'); }""")
rep("  beachGroup.add(sm);","  beachGroup.add(sm); dressInstanced(sm, 'hedgerow', 'bush', { tint: '#c9c79a', cell: 40 });")
rep("  beachGroup.add(craft, men);","""  beachGroup.add(craft, men);
  // men of the first waves wading in on both sides of you, rifles held clear of the water
  const waders = []; for (let k = 0; k < Math.round(84 * DETAIL); k++) waders.push({ x: BEACH.boatX + (k % 2 ? 1 : -1) * (6 + Math.pow(Math.random(), 1.7) * 110), z: rand(4, 46), v: rand(0.35, 0.8), yaw: Math.PI + rand(-0.35, 0.35), ph: rand(0, 6), k: k % 3 });
  const bones = ['wader_a', 'wader_b', 'wader_c'];
  dressJobs.push({ set: 'omaha', done: false, prop: true, run() {
    const im = bones.map((n, i) => LIB[n].map(({ geo, mat }) => { const m = new THREE.InstancedMesh(geo, mat, waders.filter(w => w.k === i).length); m.frustumCulled = false; m.userData.painted = true; beachGroup.add(m); return m; }));
    wadeOn = dt => { const at = [0, 0, 0]; for (const w of waders) { w.z -= w.v * dt; w.ph += dt * w.v * 3.4; if (w.z < 5) { w.z = rand(38, 50); w.x = BEACH.boatX + (Math.random() < 0.5 ? 1 : -1) * rand(7, 90); }
      const gy = Math.max(beachGround(w.x, w.z), -0.85); m4.compose(V(w.x, gy + Math.abs(Math.sin(w.ph)) * 0.06, w.z), q.setFromEuler(e.set(-0.12, w.yaw, Math.sin(w.ph) * 0.05)), V(1, 1, 1)); for (const m of im[w.k]) m.setMatrixAt(at[w.k], m4); at[w.k]++; }
      for (const l of im) for (const m of l) m.instanceMatrix.needsUpdate = true; }; wadeOn(0); } }); dressNow(dressJobs[dressJobs.length - 1]);""")
rep("function buildBeachRoute() {","let wadeOn = null; // moves the men wading ashore\nfunction buildBeachRoute() {")
rep("  beachGroup.add(hm, pm);","  beachGroup.add(hm, pm); dressInstanced(hm, 'omaha', 'hedgehog', { cell: 90 }); dressInstanced(pm, 'omaha', 'stake', { cell: 120 });")
rep("  const concrete = [], slits = [];","  const concrete = [], slits = [], bunkers = [];")
rep("    const y = beachGround(x, z);\n    concrete.push(","    const y = beachGround(x, z); bunkers.push(spot(west ? 'casemate' : 'bunker', x, y - 0.05, z, west ? -Math.PI / 2 : 0, 1, west ? 1 : 1.12, 1));\n    concrete.push(")
rep("  beachGroup.add(new THREE.Mesh(mergeGeos(concrete), lambert('#8d8a7f')), new THREE.Mesh(mergeGeos(slits), new THREE.MeshBasicMaterial({ color: '#111' })));","""  const conMesh = new THREE.Mesh(mergeGeos(concrete), lambert('#8d8a7f')); beachGroup.add(conMesh, new THREE.Mesh(mergeGeos(slits), new THREE.MeshBasicMaterial({ color: '#111' })));
  for (const [x, z, k] of [[-128, -334, 1.5], [62, -338, 1.6], [150, -342, 1.3], [-215, -338, 1.5]]) bunkers.push(spot('casemate', x, beachGround(x, BZ(z)) - 0.4, BZ(z), 0, k, k * 1.25, k)); // the big casemates on the skyline
  dress(conMesh, 'omaha', bunkers, { cell: 400, tint: '#c9c6ba' });
  for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: BILLOWS[i % 3], color: '#2a2c2e', rotation: i, depthWrite: false, transparent: true, opacity: rand(0.55, 0.85) })), r = rand(9, 24); s.scale.set(r * 1.2, r, 1); s.position.set(BEACH.boatX + rand(-330, 330), rand(70, 150), BZ(rand(-420, -300))); beachGroup.add(s); } // flak bursts hanging over the bluff""")
rep("    if (phase === 'boat') updateBoat(dt);","    if (wadeOn && mapMode === 'beach') wadeOn(dt);\n    if (phase === 'boat') updateBoat(dt);")
# Brecourt: leafy trees
i=s.index("function buildManor()");j=s.index("\n}\n",i);b=s[i:j]
b,n=re.subn(r"parts\.push\((\[tf\(new THREE\.CylinderGeometry\(0\.2, 0\.3, h \* (0\.\d), 5\), x, h \* [\d.]+, z\), '#4a3a28'\], \[tf\(new THREE\.IcosahedronGeometry\(1, 0\), x, h \* (0\.\d+), z, 0, k, 0, )(.*?), (.*?), (.*?)\)",r"treeSpots.push(spot('trunk', x, h * \2 / 2, z, k, 0.28, h * \2, 0.28), spot('crown', x, h * \3, z, k, \4, \5, \6), ...(h > 9 ? [spot('crown', x + 1.5, h * \3 - 1.6, z - 1, k + 2, 2, 1.7, 2)] : [])); treeParts.push(\1\4, \5, \6)",b);assert n==2,n
b=b.replace("  Object.assign(GRID, keepGrid);","  const treeMesh = new THREE.Mesh(mergeColored(treeParts), tColorMat); G.add(treeMesh); dress(treeMesh, 'hedgerow', treeSpots, { cell: 50, vary: 0.16 });\n  Object.assign(GRID, keepGrid);")
b=b.replace("{\n","{\n  const treeParts = [], treeSpots = [];\n",1);s=s[:i]+b+s[j:]
# files
rep("    heavy: 150000, ","    hedgerow:      { file: 'hedgerow.glb' },       // leafy hedges, banks, posts and trees\n    omaha:         { file: 'omaha.glb' },          // landing craft, beach obstacles, bunkers, sand ridges, men wading in\n    cabin:         { file: 'c47_cabin.glb' },      // the inside of your C-47\n    stalingrad:    { file: 'stalingrad.glb' },     // broken house walls (shared with the other battles)\n    heavy: 150000, ")
rep("G[o.name] = g; } }); MODEL_PARTS[k](G);","G[o.name] = g; } }); MODEL_PARTS[k](G, gltf.scene);")
rep("const MODEL_PARTS = {","const MODEL_PARTS = {\n  hedgerow: (G, root) => libFrom('hedgerow', root), omaha: (G, root) => libFrom('omaha', root), cabin: (G, root) => libFrom('c47_cabin', root), stalingrad: (G, root) => libFrom('stalingrad', root),")
rep("\nloadModels();\n","\nscene.onBeforeRender = dressLod;\nloadModels();\n")
open('stage/dday.html','w',encoding='utf-8',newline='').write(s)

# ================= PEARL HARBOR
s=open('pearl_v2.html',encoding='utf-8',newline='').read();common()
rep("  scene.add(g);\n  return g;\n}\nconst planes = []","""  if (libReady.pearl) dressPlane(g, type);
  scene.add(g);
  return g;
}
function dressPlane(g, type) { // the detailed plane takes the place of the simple one (its spinning propeller stays)
  const k = type === 'level' ? 'torpedo' : type; g.userData.type = type;
  for (const c of g.children) if (c.material !== planeMats.prop) c.visible = false;
  for (const { geo, mat } of LIB[k]) { const m = new THREE.Mesh(geo, mat); g.add(m); }
}
const planes = []""")
i=s.rindex("paintTub(); // (after the gun tub is built)")
s=s[:i]+"""paintTub(); // (after the gun tub is built)

/* ---------- Pearl Harbor's model file: ships, planes, your twin .50, the crew ---------- */
function dressPearl() {
  for (const sh of [...ships, ...extraShips]) { // battleships and destroyers
    const g = sh.group; for (const c of g.children) if (c.isMesh) c.visible = false;
    for (const { geo, mat } of LIB.ship) g.add(new THREE.Mesh(geo, mat));
  }
  for (const p of planes) dressPlane(p.mesh, p.type || 'fighter');
  // your gun: new mount, barrels that kick, the big ring sight
  const keep = new Set([flash, sight, ...muzzles, ...barrels, ...casings.map(c => c.m)]);
  for (const c of gun.children) if (!keep.has(c)) c.visible = false;
  const put = (host, k) => { for (const { geo, mat } of LIB[k]) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; host.add(m); } };
  put(gun, 'mount'); for (const b of barrels) { b.geometry = TINY; put(b, 'gun_barrel'); }
  for (const c of sight.children) if (c !== sightDot) c.visible = false; put(sight, 'ring');
  put(tub, 'tub_fit'); handsOff(glideIn.pending || glideIn.t < 1);
  // the crew
  sailors.forEach((q, i) => {
    const v = i === 1 ? 2 : i % 4, swap = (host, k) => { for (const c of host.children) if (c.isMesh) c.visible = false; for (const { geo, mat } of LIB[k]) host.add(new THREE.Mesh(geo, mat)); };
    swap(q.g, 'sailor' + v); swap(q.armL, 'sarm' + v); swap(q.armR, 'sarm' + v); swap(q.legL, 'sleg'); swap(q.legR, 'sleg');
  });
}
"""+s[i+len("paintTub(); // (after the gun tub is built)"):]
kb=B;B=B[B.index("function loadModels()"):]
finish("  pearl: (G, root) => { libFrom('pearl', root); dressPearl(); },   // battleships, Zeros, Vals and Kates, the twin .50 and the sailors")
B=kb
open('stage/pearl.html','w',encoding='utf-8',newline='').write(s)
