# the street kit (street_kit.js) in Stalingrad Part 1's night street and Part 3's snowy street and square.
# ... stalingradground.py -> stalingradstreet.py -> seven.py ...
P='/home/user/ww2-battles-live/workshop/out/';F=P+'stage/stalingrad.html';s=open(F,encoding='utf-8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('stalingrad street MISS',s.count(a),a[:140]); s=s.replace(a,b)
# --- settings
rep("    flareEvery: 15,          // seconds between German flares at night\n  },","""    flareEvery: 15,          // seconds between German flares at night
    street: {                // the shelled street (street kit). Set holes, fires and smoke to 0 for the old street
      holes: 8,              // shell holes in the street (about half a metre deep)
      rubble: 0.7,           // share of the house fronts with rubble and glass at their foot (0 to 1)
      fires: 4,              // upstairs windows with a fire in them (up to 4)
      smoke: 0.5,            // how much low smoke drifts down the street
    },
  },""")
rep("    medals: { gold: 5 * 60, silver: 7.5 * 60 },\n  },\n  // Part 2,","""    medals: { gold: 5 * 60, silver: 7.5 * 60 },
    street: {                // the shelled street in the snow (street kit). Set holes, fires and smoke to 0 for the old street
      holes: 10,             // shell holes, half in the street and half on the square
      rubble: 0.6,           // share of the walls with snowy rubble at their foot (0 to 1)
      fires: 3,              // windows still smouldering (up to 3)
      smoke: 0.4,            // how much low smoke drifts along the ground
    },
  },
  // Part 2,""")
# --- ground height: the shell holes are real dips
rep("  if (mapMode !== 'city') return 0;                       // Part 3 is flat",
    "  if (mapMode !== 'city') return mapMode === 'push' && SK3 ? SK3.y(x, z) : 0; // Part 3: level, but for the shell holes")
rep("  if (z <= 0) return 0;                                   // the city: flat (the ravine floor and streets)",
    "  if (z <= 0) return SK1 ? SK1.y(x, z) : 0;              // the city: flat (the ravine floor and streets), but for the shell holes in the street")
rep("  for (const x of [-1.2, 1.2]) dark.push(tf(new THREE.BoxGeometry(0.1, 0.05, 134), x, 0.03, -195));\n", "  // (the tram rails are laid with the street kit, below, so shell holes can break them)\n")
# --- the kit itself, and Part 1's big flat ground made by it instead (so it can have holes)
rep("""  const gr = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1200, 1, 1).rotateX(-Math.PI / 2), lambert('#2e2a26'));
  gr.position.set(0, 0, -600); scene.add(gr);
""","  // (the big flat ground for the city is made with the street, below: it has the shell holes cut into it)\n")
rep("/* ---------- The street: gutted houses either side, rubble, a burnt tram, a barricade ---------- */",
    open(P+'street_kit.js',encoding='utf-8').read()+"var SK1 = null, SK3 = null; // the street kit in Part 1's street and Part 3's (var: groundY may ask before they exist)\n"
    "const segDist = (x, z, pts) => { let m = 1e9; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return m; }; // distance to a line of points\n"
    "/* ---------- The street: gutted houses either side, rubble, a burnt tram, a barricade ---------- */")
rep("""  slab.geometry.translate(0, 6, 0); slab.position.set(-W - 0.4, 0, -190); scene.add(slab); cityObjs.slab = slab;
""","""  slab.geometry.translate(0, 6, 0); slab.position.set(-W - 0.4, 0, -190); scene.add(slab); cityObjs.slab = slab;
  // the street kit: shell holes (clear of the barricade, the burning fire and the rubble heaps), rubble along the fronts, fires, wires, smoke
  const C1 = CONFIG.city.street, G1 = new THREE.Group(); scene.add(G1);
  SK1 = streetKit({ paving: '#6a6058', earth: '#0c0a09', hazeColor: '#3a3634', stone: ['#5e5650', '#4f4842', '#6a6058', '#3e3834'], tile: '#4a3a30', wood: '#2c241e', smoke: C1.smoke, wind: [0.3, -0.9] });
  SK1.addHoles(C1.holes, [-7.5, 7.5, -258, -134], (x, z, r) => Math.abs(x) + r < 8.2 && SK1.gridFree(x, z, r + 1.2) && Math.abs(z - STREET_NEST.z) > r + 4 && Math.hypot(x + 4, z + 172) > r + 3 && Math.abs(z + 132) > r + 4);
  G1.add(SK1.sheet(-700, 700, -1200, 0, 0, lambert('#2e2a26'))); SK1.bowls(G1);
  for (const [a, b] of [[-262, -240], [-235, -146], [-141, -130]]) if (Math.random() < C1.rubble) SK1.skirt(-W, a, b, 1);
  for (const [a, b] of [[-152, -130], [-262, -214], [-206, -160]]) if (Math.random() < C1.rubble) SK1.skirt(W, a, b, -1);
  SK1.wire(V(7.6, 6.6, -142), V(-W, 7, -132), 1.4); SK1.wire(V(7.6, 6.6, -142), V(2, 0, -137), 0.5); SK1.wire(V(-7.6, 6.6, -248), V(W, 7, -258), 1.5); SK1.wire(V(-7.6, 6.6, -248), V(-1.5, 0, -241), 0.4);
  SK1.wire(V(-W, 6.8, -170), V(W, 6.6, -167), 2); SK1.wire(V(-W, 6.6, -228), V(W, 6.8, -226), 1.2); // tram wires across the street
  for (const [x, y, z] of [[-W, 5.4, -216.5], [W, 5.4, -145.5], [-W, 8.8, -168.5], [W, 5.4, -235.5]].slice(0, C1.fires)) SK1.fire(x - Math.sign(x) * 0.15, y, z, [-Math.sign(x), 0]);
  SK1.vent(3, -150); SK1.vent(-2, -235);
  { const rails = []; // the tram rails, broken where a shell hole cut them
    for (const x of [-1.2, 1.2]) { let z0 = -128; const cuts = SK1.holes.filter(h => Math.abs(h.x - x) < h.r).map(h => { const w = Math.sqrt(h.r * h.r - (h.x - x) ** 2); return [h.z + w, h.z - w]; }).sort((a, b) => b[0] - a[0]);
      for (const [a, b] of [...cuts, [-262, -262]]) { if (z0 - a > 0.2) rails.push(tf(new THREE.BoxGeometry(0.1, 0.05, z0 - a), x, 0.03, (z0 + a) / 2)); z0 = b; } }
    G1.add(new THREE.Mesh(mergeGeos(rails), new THREE.MeshBasicMaterial({ color: '#0d0b0a' }))); }
  SK1.build(G1);
""")
# --- Part 3: snowy kit, with the snow ground made by it
rep("""  const gr = new THREE.Mesh(new THREE.PlaneGeometry(800, 800).rotateX(-Math.PI / 2), lambert('#c9ccd2')); gr.position.set(0, 0, -100); G.add(gr); // snow
""","  // (the snow underfoot is made at the end, with the shell holes cut into it)\n")
rep("""  // a lamp hanging in the headquarters room
""","""  // the street kit in the snow: shell holes (never in the T-34's lane, near the guns, the trenches or the foxholes), snowy rubble, smoke
  const C3 = CP3.street, foxes = [[-4, -116], [5, -138], [-3, -168], [4, -151], [MANHOLE.x, MANHOLE.z], [SEWER_EXIT.x, SEWER_EXIT.z], [0, -130]];
  const trenches = [[[-26, -94], [-29, -106], [-26, -124], [-29, -142], [-24, -156], [-12, -172]], [[25, -94], [30, -112], [26, -132], [29, -146], [22, -160], [8, -172]]];
  const okP3 = (x, z, r) => SK3.gridFree(x, z, r + 1.2) && foxes.every(([a, b]) => Math.hypot(x - a, z - b) > r + 4) && trenches.every(t => segDist(x, z, t) > r + 3.5)
    && Math.hypot(x - TRAM_NEST.x, z - TRAM_NEST.z) > r + 5 && Math.hypot(x - SNIPER_POS.x, z - SNIPER_POS.z) > r + 5 && Math.hypot(x, z + 86) > r + 5 && Math.hypot(x, z + 170) > r + 5; // (and not where a checkpoint starts you)
  SK3 = streetKit({ paving: '#c9ccd2', earth: '#2e2924', stone: ['#6a655e', '#5a554f', '#7a7268', '#4a4540'], tile: '#5a4a40', wood: '#3a2e24', snowCap: '#e4e6ea', smoke: C3.smoke, wind: [0.4, -0.6] });
  SK3.addHoles(Math.ceil(C3.holes / 2), [-4, 4, -88, -34], (x, z, r) => Math.abs(x) + r < 5 && okP3(x, z, r));
  SK3.addHoles(C3.holes, [-24, 24, -172, -94], okP3);
  G.add(SK3.sheet(-400, 400, -500, 300, 0, lambert('#c9ccd2'))); SK3.bowls(G);
  const sk3 = (x, a, b, side) => { if (Math.random() < C3.rubble) SK3.skirt(x, a, b, side); };
  sk3(-6, -90, -36, 1); sk3(6, 40, -34, -1); sk3(6, -82, -40, -1); sk3(-32, -177, -90, 1); sk3(32, -177, -90, -1); // (the left side of the street only past where the T-34 stops)
  SK3.wire(V(5.2, 6.6, 10), V(-6, 6, 22), 1); SK3.wire(V(5.2, 6.6, 10), V(1, 0, 4), 0.4); SK3.wire(V(-6, 6.2, -12), V(6, 6, -14), 1.5); SK3.wire(V(24, 6.6, -98), V(32, 7, -110), 1);
  for (const [x, y, z] of [[6, 4, 14], [-6, 3.8, -46], [-32, 5, -120]].slice(0, C3.fires)) SK3.fire(x - Math.sign(x) * 0.15, y, z, [-Math.sign(x), 0]);
  SK3.vent(2, -40); SK3.vent(10, -150);
  SK3.build(G);
  // a lamp hanging in the headquarters room
""")
rep("  if (mapMode === 'house') GK_SQ.update();","  if (mapMode === 'house') GK_SQ.update(); if (mapMode === 'city' && SK1) SK1.update(dt); if (mapMode === 'push' && SK3) SK3.update(dt);")
open(F,'w',encoding='utf-8',newline='').write(s);print('stalingrad street ok')
