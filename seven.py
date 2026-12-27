# Carentan and Berlin get the model files (run after changing kit_a/kit_b; five.py does the other four battles)
import re
exec(open('/home/user/ww2-battles-live/workshop/out/five.py').read().split("# ================= STALINGRAD")[0])
def span(a,b,fn):
    global s
    i=s.index(a);j=s.index(b,i);s=s[:i]+fn(s[i:j])+s[j:]
def r1(b,x,y,n=1):
    assert b.count(x)==n,('MISS',b.count(x),x[:110]); return b.replace(x,y)

# ================= CARENTAN
s=open('/home/user/ww2-battles-live/workshop/out/carentan_v2.html',encoding='utf-8',newline='').read();common("['hedgerow', 'mound']")
rep("if (mapMode === 'town') return 0; // the town is flat","if (mapMode !== 'causeway') return 0; // the later parts are flat")
# the causeway: leafy hedges, trees with trunks, reeds in the marsh, tiled farm
rep("  scene.add(hm, tm);\n","""  scene.add(hm, tm);
  { const near = hedges.filter(h => h.z > -640), leaf = [], wood = trees.map(t => spot('trunk', t.x, (t.top - t.r) / 2 - 0.2, t.z, t.r, 0.3, t.top - t.r, 0.3));
    for (const h of near) for (let k = -h.len / 2 + 0.8; k < h.len / 2; k += 1.9) { const x = h.ax ? h.x + k : h.x, z = h.ax ? h.z : h.z + k; leaf.push(spot('bush', x + rand(-0.2, 0.2), 1, z, rand(0, 6), rand(1.25, 1.5)), spot('bush', x, 2.2, z + rand(-0.3, 0.3), rand(0, 6), rand(1, 1.35))); if (Math.random() < 0.5) leaf.push(spot('tuft', x, 0, z + (h.ax ? 1.5 : 0) * (Math.random() < 0.5 ? 1 : -1), rand(0, 3), rand(0.8, 1.3))); }
    dressJobs.push({ set: 'hedgerow', done: false, prop: true, run() { const zero = new THREE.Matrix4().makeScale(0, 0, 0); hedges.forEach((h, i) => { if (near.includes(h)) hm.setMatrixAt(i, zero); }); hm.instanceMatrix.needsUpdate = true; } });
    for (let k = 0; k < 620; k++) { const s = Math.random() < 0.5 ? -1 : 1, z = rand(20, -412), x = s * (8.6 + Math.pow(Math.random(), 1.6) * 46); if (inChannel(z) && Math.abs(x) < 66) continue; leaf.push(spot('tuft', x, WATER_Y - 0.12, z, rand(0, 3), rand(1.1, 1.9), rand(1.6, 3))); } // reeds standing in the flood
    for (let k = 0; k < 150; k++) { const s = Math.random() < 0.5 ? -1 : 1, z = rand(20, -470), x = s * rand(4.4, 6.4); if (inChannel(z)) continue; leaf.push(spot('tuft', x, groundY(x, z) - 0.05, z, rand(0, 3), rand(0.7, 1.2))); }
    const host = new THREE.Mesh(TINY, lambert('#ffffff')); host.userData.painted = true; host.frustumCulled = false; scene.add(host); dress(host, 'hedgerow', [...leaf, ...wood], { tint: '#98a48e', cell: 40 });
  }
  dressInstanced(tm, 'hedgerow', 'crown', { tint: '#8f9b86', cell: 64, vary: 0.18 });
""")
rep("  scene.add(new THREE.Mesh(mergeGeos(walls), lambert('#7a7262')), new THREE.Mesh(mergeGeos(roofs), new THREE.MeshLambertMaterial({ color: '#3a3430', flatShading: true })));","""  const roofMesh = new THREE.Mesh(mergeGeos(roofs), new THREE.MeshLambertMaterial({ color: '#3a3430', flatShading: true })), tiles = [];
  for (const b of [FARM, BARN]) roofSpots(tiles, b.x - b.w / 2, b.x + b.w / 2, b.z - b.d / 2, b.z + b.d / 2, b === FARM ? 7 : 6, { corners: true, stack: b === FARM });
  scene.add(new THREE.Mesh(mergeGeos(walls), lambert('#7a7262')), roofMesh); dress(roofMesh, 'village', tiles, { cell: 60, tint: '#c8c2ba' });""")
rep("  scene.add(new THREE.Mesh(mergeGeos(wins), new THREE.MeshBasicMaterial({ color: '#141414' })));","""  const winMesh = new THREE.Mesh(mergeGeos(wins), new THREE.MeshBasicMaterial({ color: '#141414' })), panes = [spot('door_a', FARM.x, 0, FARM.z + FARM.d / 2, 0), spot('door_a', BARN.x, 0, BARN.z + BARN.d / 2, 0, 1.6, 1.3)]; scene.add(winMesh);
  for (const dx of [-6, -2, 2, 6]) for (const y of [2, 5]) panes.push(windowSpot(FARM.x + dx, y, FARM.z + FARM.d / 2, 's')); dress(winMesh, 'village', panes, { cell: 60 });""")
# the town
rep("  const walls = [], roofs = [], wins = [], wood = [], stone = [];\n  const WALLS =","  const walls = [], roofs = [], wins = [], wood = [], stone = [], piles = [], heaps = [], tiles = [], panes = [], truck = [];\n  const WALLS =")
rep("  const roof = (x0, x1, z0, z1, h) => {\n","  const roof = (x0, x1, z0, z1, h) => {\n    roofSpots(tiles, x0, x1, z0, z1, h, { corners: Math.min(Math.abs(x0), Math.abs(x1)) < 37 });\n")
rep("if (!skip(x, z)) wins.push(tf(new THREE.BoxGeometry(1, 1.3, 0.06), x, y, z));","if (!skip(x, z)) { wins.push(tf(new THREE.BoxGeometry(1, 1.3, 0.06), x, y, z)); if (y > 3 || Math.abs(x) < 37) panes.push(windowSpot(x, y, z, z < z0 ? 'n' : 's')); }")
rep("if (!skip(x, z)) wins.push(tf(new THREE.BoxGeometry(0.06, 1.3, 1), x, y, z));\n","""if (!skip(x, z)) { // (a front door here and there on the ground floor)
        wins.push(tf(new THREE.BoxGeometry(0.06, 1.3, 1), x, y, z)); const face = x < x0 ? 'w' : 'e';
        if (y < 3 && z === z0 + 5 && z1 - z0 > 9) panes.push(spot('door_a', x, 0, z, face === 'e' ? Math.PI / 2 : -Math.PI / 2)); else panes.push(windowSpot(x, y, z, face));
      }
""")
rep("roofs.push(tf(roofGeo(), 0, 15, -233, 0, Math.PI / 2, 0, 27, 5, 10));","roofs.push(tf(roofGeo(), 0, 15, -233, 0, Math.PI / 2, 0, 27, 5, 10)); roofSpots(tiles, -8, 8, -246, -220, 13, { rise: 7, stack: false, corners: true });")
rep("    for (let k = 0; k < 5; k++) stone.push(tf(new THREE.BoxGeometry(rand(0.6, 1.4), rand(0.4, 1.1)","    heaps.push(spot('rubble', x + 1, 0, z + 1, rand(0, 6), 0.85, 1.25, 1.1));\n    for (let k = 0; k < 5; k++) piles.push(tf(new THREE.BoxGeometry(rand(0.6, 1.4), rand(0.4, 1.1)")
rep("  stone.push(tf(new THREE.BoxGeometry(2.4, 2.2, 6), 19.5, 1.1, -167, 0, 0.2, 0));","  truck.push(tf(new THREE.BoxGeometry(2.4, 2.2, 6), 19.5, 1.1, -167, 0, 0.2, 0));")
rep("  townGroup.add(new THREE.Mesh(mergeColored(walls), tColorMat), new THREE.Mesh(mergeGeos(roofs), new THREE.MeshLambertMaterial({ color: '#3d3531', flatShading: true })),\n    new THREE.Mesh(mergeGeos(wins), new THREE.MeshBasicMaterial({ color: '#161514' })),","""  const roofMesh = new THREE.Mesh(mergeGeos(roofs), new THREE.MeshLambertMaterial({ color: '#3d3531', flatShading: true })), winMesh = new THREE.Mesh(mergeGeos(wins), new THREE.MeshBasicMaterial({ color: '#161514' })), pileMesh = new THREE.Mesh(mergeGeos(piles), lambert('#7c776c')), truckMesh = new THREE.Mesh(mergeGeos(truck), lambert('#2c2824')); townGroup.add(roofMesh, winMesh, pileMesh, truckMesh);
  panes.push(spot('win_a', TOWER.x, 16, TOWER.z + 4.03, 0, 1.6, 1.7)); for (const [x, z] of WINDOW_MEN) panes.push(spot('win_c', x < 0 ? x - 0.34 : x + 0.34, 4.3, z, x < 0 ? Math.PI / 2 : -Math.PI / 2, 1.1, 1.5));
  for (let z = 30; z > -145; z -= 5) for (const e of [-1, 1]) { heaps.push(spot('litter', e * rand(3.6, 5.2), 0, z, rand(0, 6))); if (Math.random() < 0.4) heaps.push(spot('rubble', e * 5.8, -0.15, z + rand(-2, 2), Math.PI / 2, rand(0.6, 1.1), rand(0.4, 0.7), 0.42)); }
  for (const [x, z, a] of [[-5.3, 18, 0], [5.3, -24, 3.1], [-5.3, -58, 0], [5.3, -101, 3.1], [-10, -158, 0.6], [30, -160, 2]]) heaps.push(spot('lamp', x, 0, z, a)); heaps.push(spot('pole', 5.3, 0, 26, 0.6), spot('pole', -5.3, 0, -87, 1.1));
  dress([roofMesh, winMesh], 'village', [...tiles, ...panes], { cell: 48, tint: '#d8d2c8' }); dress(pileMesh, 'stalingrad', heaps, { tint: '#c4beb2' }); dress(truckMesh, 'village', [spot('wreck', 19.5, 0, -167, 0.2)]);
  townGroup.add(new THREE.Mesh(mergeColored(walls), tColorMat),""")
# the counterattack: earth banks and thick leaves
rep("  const earth = [], green = [], bush = [], misc = [];","  const earth = [], green = [], bush = [], misc = [], banks = [], leaves = [];")
rep("    box(mid, low ? 0.5 : 0.6, len, low ? 1.0 : 1.2, 2.4, earth);                   // the earth bank","""    box(mid, low ? 0.5 : 0.6, len, low ? 1.0 : 1.2, 2.4, earth);                   // the earth bank
    for (let u = a + 1.1; u < b; u += 2.3) { const [x, y, z] = place(u, low ? 0.45 : 0.6, 0, 0, 0); banks.push(spot('bank', x, y, z, along === 'x' ? 0 : Math.PI / 2, 2.6, low ? 1.1 : 1.35, 2.5)); if (Math.random() < 0.7) { const e = Math.random() < 0.5 ? -1.6 : 1.6; leaves.push(spot('tuft', along === 'x' ? x : x + e, 0, along === 'x' ? z + e : z, rand(0, 3), rand(0.8, 1.4))); } }
    if (!low) for (let u = a + 0.8; u < b; u += 1.75) { const [x, , z] = place(u + rand(-0.2, 0.2), 0, 0, 0, 0); leaves.push(spot('bush', x, 1.8, z, rand(0, 6), rand(1.2, 1.45)), spot('bush', x + rand(-0.3, 0.3), 3, z + rand(-0.3, 0.3), rand(0, 6), rand(1, 1.3))); }""")
rep("      bush.push(tf(new THREE.IcosahedronGeometry(1, 0), x, y, z + (along === 'x' ? rand(-0.4, 0.4) : 0), 0, rand(0, 3), 0, r, r * 0.8, r));","      if (low) leaves.push(spot('bush', x, y, z, rand(0, 6), r, r * 0.8, r)); bush.push(tf(new THREE.IcosahedronGeometry(1, 0), x, y, z + (along === 'x' ? rand(-0.4, 0.4) : 0), 0, rand(0, 3), 0, r, r * 0.8, r));")
rep("const t = rand(3, 4.5); bush.push(tf(","const t = rand(3, 4.5); leaves.push(spot('crown', x, 9.2, z, rand(0, 6), t, t * 1.1, t), spot('trunk', x, 4, z, 0, 0.3, 8, 0.3)); bush.push(tf(")
rep("  gulchGroup.add(new THREE.Mesh(mergeGeos(earth), lambert('#4f4433')), new THREE.Mesh(mergeGeos(green), lambert('#2b3c20')),\n    new THREE.Mesh(mergeGeos(bush), new THREE.MeshLambertMaterial({ color: '#2f4424', flatShading: true })), new THREE.Mesh(mergeColored(misc), tColorMat),\n    new THREE.Mesh(mergeGeos(roofs), new THREE.MeshLambertMaterial({ color: '#3d3531', flatShading: true })));","""  const earthMesh = new THREE.Mesh(mergeGeos(earth), lambert('#4f4433')), greenMesh = new THREE.Mesh(mergeGeos(green), lambert('#2b3c20')), bushMesh = new THREE.Mesh(mergeGeos(bush), new THREE.MeshLambertMaterial({ color: '#2f4424', flatShading: true })), roofMesh = new THREE.Mesh(mergeGeos(roofs), new THREE.MeshLambertMaterial({ color: '#3d3531', flatShading: true })), tiles = [];
  for (let k = 0; k < 260; k++) leaves.push(spot('tuft', rand(-68, 68), -0.03, rand(-155, 50), rand(0, 3), rand(0.6, 1.2)));
  gulchGroup.add(earthMesh, greenMesh, bushMesh, roofMesh, new THREE.Mesh(mergeColored(misc), tColorMat));
  dress(earthMesh, 'hedgerow', banks, { cell: 48, tint: '#d6d2c0' }); dress([greenMesh, bushMesh], 'hedgerow', leaves, { cell: 28, tint: '#dfe6d2', vary: 0.14 });
  roofSpots(tiles, -33, -17, -209.5, -200.5, 7, { corners: true }); roofSpots(tiles, 20, 30, -219, -211, 5, { corners: true }); for (const x of [-31, -28, -22, -19]) for (const y of [1.8, 4.8]) tiles.push(windowSpot(x, y, -200.5, 's')); tiles.push(spot('door_a', -25, 0, -200.5, 0), spot('door_a', 25, 0, -211, 0, 1.7, 1.3)); dress(roofMesh, 'village', tiles, { cell: 80 });""")
rep("  gulchDugouts();\n","  if (tankShapes) { stugGeo = tankShapes.stug; shermanGeo = tankShapes.sherman; }\n  gulchDugouts();\n")
rep("let gulchBuilt = false,","let tankShapes = null, gulchBuilt = false,")
rep("Array.isArray(S.rifle) ? pick(S.rifle) : S.rifle || rifleGeo","role === 'mg' && S.mgGun ? S.mgGun : Array.isArray(S.rifle) ? pick(S.rifle) : S.rifle || rifleGeo") if "Array.isArray(S.rifle)" in s else rep("const rifle = mesh(S.rifle || rifleGeo);","const rifle = mesh(role === 'mg' && S.mgGun ? S.mgGun : Array.isArray(S.rifle) ? pick(S.rifle) : S.rifle || rifleGeo);")
finish("""  hedgerow: (G, root) => libFrom('hedgerow', root),                // leafy hedges, banks, trees, reeds
  village: (G, root) => libFrom('village', root),                  // tiled roofs, shuttered windows, doors, chimneys
  stalingrad: (G, root) => libFrom('stalingrad', root),            // broken walls, rubble, lamp posts
  tanks_normandy: G => { tankShapes = { stug: G.stug, sherman: G.sherman }; if (stugGeo) { swapGeometry(new Map([[stugGeo, G.stug], [shermanGeo, G.sherman]])); stugGeo = G.stug; shermanGeo = G.sherman; } }, // the assault guns and the Shermans
  trooper_us: G => outfit(SG.us, [G.body0, G.body1, G.body2, G.body3], G),
  trooper_german: G => outfit(SG.de, [G.body0, G.body1], G),
  ww2weapons: G => { arm(SG.us, [G.garand, G.garand, G.garand, G.thompson, G.bar, G.carbine]); arm(SG.de, [G.kar98k, G.kar98k, G.mp40], true, G.mg42); hands = { L: G.hand_l, R: G.hand_r };
    inHands(rifleView, rifleFlash, G.garand, [0, -0.1, -0.3], [0, -0.125, 0.1]); },""")
open('/home/user/ww2-battles-live/workshop/out/stage/carentan.html','w',encoding='utf-8',newline='').write(s)

# ================= BERLIN
s=open('/home/user/ww2-battles-live/workshop/out/berlin_v2.html',encoding='utf-8',newline='').read();common("['stalingrad', 'mound_ruin']")
WR="const wreckAt = (group, x, y, z, ry, box) => { dress(box, 'village', [spot('wreck', x, y, z, ry)]); group.add(box); };\n"
rep("const cityObjs = {}; // things the mission changes later",WR+"const cityObjs = {}; // things the mission changes later")
# the valley and the heights
rep("  const junk = [], wire = [], walls = [], dark = [];","  const junk = [], wire = [], walls = [], dark = [], bricks = [];")
rep("wallSeg = (x0, z0, x1, z1, h) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.5));","wallSeg = (x0, z0, x1, z1, h) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.5));\n    { const m = Math.max(1, Math.round(L / 2)), a = Math.atan2(x1 - x0, z1 - z0); for (let k = 0; k < m; k++) { const t = (k + 0.5) / m; bricks.push(spot(pick(['wall_a', 'wall_b', 'wall_w']), x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t, a, 0.8, h / 3.4 * rand(0.75, 1.1), L / m / 2)); } }")
rep("  for (let k = 0; k < 10; k++) junk.push([tf(new THREE.BoxGeometry(rand(0.4, 1.4),","  for (let k = 0; k < 9; k++) bricks.push(spot(k % 3 ? 'litter' : 'rubble', rand(F.x0 + 2, F.x1 - 2), 0, rand(F.z0 + 2, F.z1 - 2), rand(0, 6), 0.8));\n  for (let k = 0; k < 10; k++) junk.push([tf(new THREE.BoxGeometry(rand(0.4, 1.4),")
rep("new THREE.Mesh(mergeGeos(wire), lambert('#3a3630')), new THREE.Mesh(mergeGeos(walls), lambert('#6a4e3e')),\n    new THREE.Mesh(mergeGeos(dark), new THREE.MeshBasicMaterial({ color: '#0d0b0a' })),","new THREE.Mesh(mergeGeos(wire), lambert('#3a3630')), farmMesh, farmDark,")
rep("  scene.add(new THREE.Mesh(mergeColored(junk), tColorMat), new THREE.Mesh(mergeGeos(wire)","  const farmMesh = new THREE.Mesh(mergeGeos(walls), lambert('#6a4e3e')), farmDark = new THREE.Mesh(mergeGeos(dark), new THREE.MeshBasicMaterial({ color: '#0d0b0a' })); dress([farmMesh, farmDark], 'stalingrad', bricks, { tint: '#b0a294' });\n  scene.add(new THREE.Mesh(mergeColored(junk), tColorMat), new THREE.Mesh(mergeGeos(wire)")
rep("tm.rotation.set(0.18, 0.6, 0.08); scene.add(tm);","tm.rotation.set(0.18, 0.6, 0.08); scene.add(tm); armorJobs.push(G => { tm.visible = false; const g = new THREE.Group(), h = new THREE.Mesh(G.t34_hull, burntT34), t = new THREE.Mesh(G.t34_turret, burntT34); t.position.set(0.1, 1.8, 0.2); t.rotation.set(0.1, 0.9, 0.1); for (const m of [h, t]) m.userData.painted = true; g.add(h, t); g.position.copy(tm.position); g.rotation.copy(tm.rotation); scene.add(g); volgaMapObjs.push(g); g.visible = mapMode === 'city'; });")
rep("const cityObjs = {}; // things the mission changes later","const armorJobs = []; // what to do when the tank and gun shapes arrive\nconst cityObjs = {}; // things the mission changes later")
rep("  const earth = [], bags = [], trees = [];\n  const gully","  const earth = [], bags = [], trees = [], banksides = [], banks = [], spruces = [];\n  const gully")
rep("      earth.push(tf(new THREE.BoxGeometry(6, h, 2.4), edge + s * 2.6, y + h / 2 - 0.6, z - 1, 0, 0, s * -0.3));","      banks.push(spot('mound_ruin', edge + s * 3, y - 1, z - 1, rand(0, 6), rand(3.5, 4), h + 0.9, rand(2.2, 2.9)));\n      banksides.push(tf(new THREE.BoxGeometry(6, h, 2.4), edge + s * 2.6, y + h / 2 - 0.6, z - 1, 0, 0, s * -0.3));")
rep("earth.push(tf(new THREE.BoxGeometry(3, h, 2.4), 21.5, y + h / 2 - 0.5, z - 1, 0, 0, -0.3)); }","banks.push(spot('mound_ruin', 22.6, y - 0.9, z - 1, rand(0, 6), 2.8, h + 0.8, 2.5)); banksides.push(tf(new THREE.BoxGeometry(3, h, 2.4), 21.5, y + h / 2 - 0.5, z - 1, 0, 0, -0.3)); }")
rep("    trees.push([tf(new THREE.CylinderGeometry(0.15, 0.22, h * 0.5, 5), x, y + h * 0.25, z), '#3a2c20']","    spruces.push(Math.random() < 0.68 ? spot('spruce', x, y - 0.2, z, rand(0, 6), h / 10) : spot('dead_tree', x, y - 0.2, z, rand(0, 6), 1, h / 10, 1));\n    trees.push([tf(new THREE.CylinderGeometry(0.15, 0.22, h * 0.5, 5), x, y + h * 0.25, z), '#3a2c20']")
rep("  scene.add(new THREE.Mesh(mergeGeos(earth), new THREE.MeshLambertMaterial({ color: '#3d3528', flatShading: true })), new THREE.Mesh(mergeGeos(bags), lambert('#6a5e48')),\n    new THREE.Mesh(mergeColored(trees), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));","""  const bankMesh = new THREE.Mesh(mergeGeos(banksides), new THREE.MeshLambertMaterial({ color: '#3d3528', flatShading: true })), treeMesh = new THREE.Mesh(mergeColored(trees), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  for (const [x, z] of [[-34, -20], [30, -8], [38, -48], [-38, -78], [2, -74], [-33, -104], [31, -100], [-3, 6], [-41, 8], [42, -92]]) spruces.push(spot('dead_tree', x, -0.3, z, x, rand(0.8, 1.1), rand(0.5, 1), rand(0.8, 1.1))); // shell-torn trunks in the valley
  dress(bankMesh, 'stalingrad', banks, { tint: '#a89a86', cell: 60 }); dress(treeMesh, 'village', spruces, { tint: '#b4b8ae', cell: 40 });
  scene.add(bankMesh, treeMesh, new THREE.Mesh(mergeGeos(earth), new THREE.MeshLambertMaterial({ color: '#3d3528', flatShading: true })), new THREE.Mesh(mergeGeos(bags), lambert('#6a5e48')));""")
rep("  gun88.g.position.set(GUN88.x, HEIGHTS, GUN88.z); gun88.barrel","  armorJobs.push(G => { for (const [h, g] of [[gun88.g, G.flak_base], [top, G.flak_top], [gun88.barrel, G.flak_barrel]]) { const old = h.children.find(c => c.isMesh); old.geometry = g; old.userData.painted = true; } });\n  gun88.g.position.set(GUN88.x, HEIGHTS, GUN88.z); gun88.barrel")
rep("const K = routeKit(scene, { y: landY, ","const K = routeKit(scene, { tallTint: '#7d6e5a', y: landY, ")
# the streets
def push(b):
    b=r1(b,"wood = [], metal = [], floor = [], burnt = [];","wood = [], metal = [], floor = [], burnt = [], flats = [], flatDark = [], cornice = [], flatSpots = [], heaps = [], piles = [], bigDark = [], bigSpots = [], halfTrack = [];")
    b=r1(b,"      list.push(tf(new THREE.BoxGeometry(x1 - x0, h, z - za), cx, h / 2, cz));\n      stone.push(","      flatSpots.push(spot(pick(['block_a', 'block_b', 'block_a']), cx, 0, cz, pick([0, Math.PI]), (x1 - x0) / 16, h / 13, (z - za) / 12));\n      flats.push(tf(new THREE.BoxGeometry(x1 - x0, h, z - za), cx, h / 2, cz));\n      cornice.push(")
    b=r1(b,"const bh = rand(3, 7); list.push(","const bh = rand(3, 7); flats.push(")
    b=r1(b,"dark.push(tf(new THREE.BoxGeometry(0.1, 1.7, 1.1), fx, y, k));","flatDark.push(tf(new THREE.BoxGeometry(0.1, 1.7, 1.1), fx, y, k));")
    b=r1(b,"if (Math.random() < 0.6) dark.push(tf(new THREE.BoxGeometry(0.1, 0.6, 1.0)","if (Math.random() < 0.6) flatDark.push(tf(new THREE.BoxGeometry(0.1, 0.6, 1.0)")
    b=r1(b,"const pile = (x, z, sx = 1.6) => { rub.push(tf(new THREE.DodecahedronGeometry(1.3, 0), x, 0.25, z, 0, rand(0, 3), 0, sx, 0.6, 1)); stone.push(","const pile = (x, z, sx = 1.6) => { heaps.push(spot('rubble', x, 0, z, rand(-0.2, 0.2), sx * 0.62, 1.2, 1)); piles.push(tf(new THREE.DodecahedronGeometry(1.3, 0), x, 0.25, z, 0, rand(0, 3), 0, sx, 0.6, 1)); piles.push(")
    b=r1(b,"  burnt.push(tf(new THREE.BoxGeometry(2.2, 1.6, 5.5), -5.6, 1.0, -66, 0, -0.15, 0), tf(new THREE.BoxGeometry(2.3, 0.6, 2.6), -5.6, 2.0, -64.8, 0, -0.15, 0));","  halfTrack.push(tf(new THREE.BoxGeometry(2.2, 1.6, 5.5), -5.6, 1.0, -66, 0, -0.15, 0), tf(new THREE.BoxGeometry(2.3, 0.6, 2.6), -5.6, 2.0, -64.8, 0, -0.15, 0)); wreckAt(G, -5.6, 0, -66, -0.15, new THREE.Mesh(mergeGeos(halfTrack), burntT34));")
    b=r1(b,"for (let x = -31; x < 22; x += 3.2) dark.push(tf(new THREE.BoxGeometry(1.3, 2, 0.1), x, y, MINISTRY_Z + 0.06));","for (let x = -31; x < 22; x += 3.2) { bigDark.push(tf(new THREE.BoxGeometry(1.3, 2, 0.1), x, y, MINISTRY_Z + 0.06)); bigSpots.push(spot(y < 8 ? 'win_r' : 'win_q', x, y, MINISTRY_Z + 0.04, 0, 0.92)); }")
    b=r1(b,"  cellsRect(-40, 40, -320, 50, 1); // everything is blocked","  setTimeout(() => 0); cellsRect(-40, 40, -320, 50, 1); // everything is blocked").replace("  setTimeout(() => 0); ","  ")
    k=b.index("  // 2. the houses on the left")
    b=b[:k]+"""  for (let z = 40; z > -94; z -= 5) for (const e of [-1, 1]) { heaps.push(spot('litter', e * rand(5.4, 7), 0, z, rand(0, 6))); if (Math.random() < 0.55 && ![[-92, -86], [-50, -44], [22, 28]].some(([a, c]) => z > a - 3 && z < c + 3)) heaps.push(spot('rubble', e * 7.8, -0.15, z + rand(-1, 1), Math.PI / 2, rand(0.7, 1.1), rand(0.45, 0.8), 0.45)); }
  for (const [x, z, a] of [[-6.8, 20, 0], [6.8, -10, 3.1], [-6.8, -40, 0], [6.8, -78, 3.1]]) heaps.push(spot('lamp', x, 0, z, a)); heaps.push(spot('pole', -6.9, 0, -4, 0.5), spot('pole', 6.9, 0, -58, 1.4));
"""+b[k:]
    return b
span("function buildPush() {","\n}\n",push)
E1=s.index("function buildPush() {");E2=s.index("\n}\n",E1)
s=s[:E2]+"""
  { const M = (l, c) => { const m = new THREE.Mesh(mergeGeos(l), lambert(c)); G.add(m); return m; }, flatMesh = M(flats, '#7a7468'), corMesh = M(cornice, '#7a7266'), darkMesh = new THREE.Mesh(mergeGeos(flatDark), new THREE.MeshBasicMaterial({ color: '#141210' })), pileMesh = M(piles, '#5a5046'), bigMesh = new THREE.Mesh(mergeGeos(bigDark), new THREE.MeshBasicMaterial({ color: '#141210' })); G.add(darkMesh, bigMesh);
    dress([flatMesh, corMesh, darkMesh], 'stalingrad', flatSpots, { cell: 40, tint: '#b6aca0' }); dress(pileMesh, 'stalingrad', heaps, { tint: '#b6aca0', cell: 48 }); dress(bigMesh, 'village', bigSpots, { cell: 200, tint: '#c8c0b2' }); }"""+s[E2:]
# the Reichstag
def reich(b):
    b=r1(b,"iron = [], trees = [], water = [];","iron = [], trees = [], water = [], blocks = [], heaps = [], piles = [], stumps = [], panes = [], glass = [], shafts = [], cols = [];")
    b=r1(b,"const jagged = (x, z, w, d, h, list = ruins) => {","const jagged = (x, z, w, d, h, list = ruins) => { if (list === ruins) blocks.push(spot(pick(['block_a', 'block_a', 'block_b']), x, 0, z, pick([0, Math.PI]), w / 16, h / 13, d / 12)); else for (let t = -d / 2 + 1.5; t < d / 2; t += 2.6) heaps.push(spot('rubble', x + rand(-0.6, 0.6), 0, z + t, rand(0, 6), 1.3, h * 0.9, 1.3));")
    b=r1(b,"if (Math.random() < 0.8) dark.push(tf(new THREE.BoxGeometry(1.6, 2.2, 0.1), x, 2.5 + f * 4, 163.9));","if (Math.random() < 0.8) glass.push(tf(new THREE.BoxGeometry(1.6, 2.2, 0.1), x, 2.5 + f * 4, 163.9));")
    b=r1(b,"    trees.push(tf(new THREE.CylinderGeometry(0.12, 0.3, h, 5), x, h / 2, z, rand(-0.1, 0.1), 0, rand(-0.1, 0.1)));","    stumps.push(spot('dead_tree', x, 0, z, rand(0, 6), rand(0.9, 1.2), h / 8, rand(0.9, 1.2)));\n    trees.push(tf(new THREE.CylinderGeometry(0.12, 0.3, h, 5), x, h / 2, z, rand(-0.1, 0.1), 0, rand(-0.1, 0.1)));")
    b=r1(b,"    rub.push(tf(new THREE.DodecahedronGeometry(r, 0), x, 0.2, z, 0, rand(0, 3), 0, 1.5, 0.7, 1), tf(","    heaps.push(spot('rubble', x, 0, z, rand(-0.15, 0.15), r * 0.8, 1.15, r * 0.85));\n    piles.push(tf(new THREE.DodecahedronGeometry(r, 0), x, 0.2, z, 0, rand(0, 3), 0, 1.5, 0.7, 1), tf(")
    b=r1(b,"  const hm = new THREE.Mesh(ht, tColorMat); hm.position.set(-18, 0, 64); hm.rotation.set(0, 0.5, 0.06); G.add(hm);","  const hm = new THREE.Mesh(ht, tColorMat); hm.position.set(-18, 0, 64); hm.rotation.set(0, 0.5, 0.06); swapProp(hm, 'village', 'wreck'); G.add(hm);")
    b=r1(b,"dark.push(tf(new THREE.BoxGeometry(1.4, 2.1, 0.1), s * x, f * FH + 1.95, 0.03));","{ glass.push(tf(new THREE.BoxGeometry(1.4, 2.1, 0.1), s * x, f * FH + 1.95, 0.03)); panes.push(spot(f === 1 ? 'win_r' : 'win_q', s * x, f * FH + 1.95, 0.05, 0, 0.95)); }")
    b=r1(b,"dark.push(tf(new THREE.BoxGeometry(1.6, 2.6, 0.1), s * 44, f * FH + 2, 3.05));","{ glass.push(tf(new THREE.BoxGeometry(1.6, 2.6, 0.1), s * 44, f * FH + 2, 3.05)); panes.push(spot(f === 1 ? 'win_r' : 'win_q', s * 44, f * FH + 2, 3.04, 0, 1.15, 1.2)); }")
    b=r1(b,"{ stone.push(tf(new THREE.CylinderGeometry(0.65, 0.75, ROOF, 10), x, ROOF / 2, 6)); stone.push(tf(new THREE.BoxGeometry(1.8, 0.5, 1.8), x, 0.25, 6));","{ shafts.push(tf(new THREE.CylinderGeometry(0.65, 0.75, ROOF, 10), x, ROOF / 2, 6), tf(new THREE.BoxGeometry(1.8, 0.5, 1.8), x, 0.25, 6)); cols.push(spot('column', x, 0, 6, 0, 1, ROOF / 12, 1));")
    b=r1(b,"M(rub, '#4d453c'); M(ruins, '#4a453f');","M(rub, '#4d453c');")
    b=r1(b,"M(iron, '#262726'); M(trees, '#1c1814');","""M(iron, '#262726');
  const N = (list, c) => { const m = new THREE.Mesh(mergeGeos(list), lambert(c)); G.add(m); return m; };
  for (let k = 0; k < 70; k++) heaps.push(spot('litter', rand(-50, 50), 0, rand(12, 158), rand(0, 6))); for (let x = -36; x < 37; x += 4) if (Math.abs(x) > 4) heaps.push(spot('rubble', x, -0.2, Math.abs(x) < 20 ? 0.6 : 0.5, 0, rand(0.8, 1.2), rand(0.4, 0.8), 0.45)); // brick fallen along the front
  dress(N(ruins, '#4a453f'), 'stalingrad', blocks, { cell: 80, tint: '#a0968a' }); dress(N(piles, '#4d453c'), 'stalingrad', heaps, { tint: '#b0a698' }); dress(N(trees, '#1c1814'), 'village', stumps, { cell: 48 });
  dress(N(glass, '#141210'), 'village', panes, { cell: 200, tint: '#b8b0a2' }); dress(N(shafts, '#7a7266'), 'village', cols, { cell: 200, tint: '#a8a092' });""")
    return b
span("function buildReichstag() {","\nfunction innerCells",reich)
rep("const t34Geo = mergeColored([","let t34Geo = mergeColored([");rep("const t34TurretGeo = mergeColored(","let t34TurretGeo = mergeColored(")
finish("""  stalingrad: (G, root) => libFrom('stalingrad', root),            // gutted blocks of flats, broken walls, rubble, lamp posts
  village: (G, root) => libFrom('village', root),                  // spruces, splintered trees, stone windows, columns, burnt trucks
  omaha: (G, root) => libFrom('omaha', root),                      // earth banks in the valley
  armor: G => { swapGeometry(new Map([[t34Geo, G.t34_hull], [t34TurretGeo, G.t34_turret]])); t34Geo = G.t34_hull; t34TurretGeo = G.t34_turret; for (const j of armorJobs) j(G); }, // the T-34s and the 88
  trooper_soviet: G => { outfit(SG.us, [G.body0, G.body1, G.body2, G.body3], G); arm(SG.us, [G.mosin, G.mosin, G.ppsh]);
    inHands(ppshView, ppshFlash, G.ppsh, [0, -0.075, -0.27], [0, -0.115, 0.1]); inHands(rifleView, rifleFlash, G.mosin, [0, -0.1, -0.3], [0, -0.125, 0.1]); },
  trooper_german: G => outfit(SG.de, [G.body0, G.body1], G),
  ww2weapons: G => { arm(SG.de, [G.kar98k, G.kar98k, G.mp40], true, G.mg42); hands = { L: G.hand_l, R: G.hand_r }; fillHands(); },""")
open('/home/user/ww2-battles-live/workshop/out/stage/berlin.html','w',encoding='utf-8',newline='').write(s)
print('done')
