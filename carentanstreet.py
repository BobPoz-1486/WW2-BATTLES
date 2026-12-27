# the street kit (street_kit.js) in Carentan Part 2, the town. ... carentanground.py -> carentanstreet.py -> eight.py
P='/home/user/ww2-battles-live/workshop/out/';F=P+'stage/carentan.html';s=open(F,encoding='utf-8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('carentan street MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("    scoring: { mg: 1500, sniper: 1500, hall: 2500 },\n","""    scoring: { mg: 1500, sniper: 1500, hall: 2500 },
    street: {                // the shelled street (the street kit). Set holes, fires and smoke to 0 for the old clean street
      holes: 9,              // shell holes in the paving (about half a metre deep)
      rubble: 0.6,           // share of the house fronts with rubble, tiles and glass at their foot (0 to 1)
      fires: 3,              // windows with a fire burning in them
      smoke: 0.4,            // how much low smoke drifts down the street
      haze: 1.25,            // dust in the air (1 = as before)
    },
""")
rep("  if (mapMode !== 'causeway') return mapMode === 'gulch' ? GK_GULCH.h(x, z) : 0; // the town is flat",
    "  if (mapMode !== 'causeway') return mapMode === 'gulch' ? GK_GULCH.h(x, z) : mapMode === 'town' && STREET ? STREET.y(x, z) : 0; // the town: level, but for the shell holes in the street")
rep("function buildTown() {",open(P+'street_kit.js',encoding='utf-8').read()+"let STREET = null; // (the street kit in the town, made with the town)\nfunction buildTown() {")
i=s.index("function buildTown() {");j=s.index("\n}\n",i);b=s[i:j]
def r1(x,y):
    global b
    assert b.count(x)==1,('MISS town',b.count(x),x[:120]); b=b.replace(x,y)
r1("""  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), lambert('#4f4c44')); townGroup.add(gnd);
  const paving = mergeGeos([tf(new THREE.PlaneGeometry(12, 190).rotateX(-Math.PI / 2), 0, 0.01, -55), tf(new THREE.PlaneGeometry(72, 96).rotateX(-Math.PI / 2), 0, 0.01, -198)]);
  townGroup.add(new THREE.Mesh(paving, lambert('#6a655a')));
""","""  // the street kit: shell holes in the paving (on clear ground only, away from the gun nest and where you start), rubble along the house fronts
  const CSK = CT.street; STREET = streetKit({ paving: '#6a655a', earth: '#3a3128', smoke: CSK.smoke, wind: [0.5, -1.1] });
  STREET.addHoles(Math.ceil(CSK.holes * 0.6), [-3.4, 3.4, -146, 24], (x, z, r) => Math.abs(x) + r * 1.2 < 3.6 && STREET.gridFree(x, z, r + 1.5) && Math.hypot(x - TOWN_NEST.x, z - TOWN_NEST.z) > r + 5);
  STREET.addHoles(CSK.holes, [-30, 30, -244, -154], (x, z, r) => z < -152 - r && STREET.gridFree(x, z, r + 1.5) && Math.hypot(x - TOWER.x, z - TOWER.z) > r + 6);
  const pave = lambert('#6a655a');
  townGroup.add(STREET.sheet(-1500, 1500, -1500, 1500, 0, lambert('#4f4c44')), STREET.sheet(-6, 6, -150, 40, 0.01, pave), STREET.sheet(-36, 36, -246, -150, 0.01, pave)); STREET.bowls(townGroup);
  { const doorGaps = { 6: [[-14, -11], [-62, -59]], '-6': [[-46, -43]] }; // (house doorways stay clear)
    const front = (x, z0, z1, side) => { if (Math.random() < CSK.rubble) STREET.skirt(x, z0, z1, side, 'z', [...(doorGaps[x] || []), [z0 + 4, z0 + 6]]); };
    for (const r of east) front(6, ...(Array.isArray(r) ? [r[0], r[1]] : r === 'E2' ? [-20, -6] : [-68, -54]), -1);
    for (const r of west) front(-6, ...(Array.isArray(r) ? [r[0], r[1]] : [-52, -38]), 1);
    STREET.skirt(-16, -186, -160, 1, 'z', [[-176, -172]]); // the town hall
    STREET.skirt(-150, -36, -12, -1, 'x'); STREET.skirt(-150, 16, 36, -1, 'x'); // the fronts facing into the square
    STREET.cart(4.2, -44, 0.15); cellsRect(3, 6, -46, -42, 3); // a burnt-out cart against the wall (low cover)
    STREET.vent(4.2, -44); STREET.vent(14, -200);
    STREET.wire(V(5.3, 6.6, 26), V(-2.5, 0, 19.5), 0.6); STREET.wire(V(5.3, 6.6, 26), V(-5.6, 6.2, 40), 1.4); STREET.wire(V(-5.3, 6.6, -87), V(3, 0, -80), 0.5); STREET.wire(V(-5.3, 6.6, -87), V(5.6, 6, -101), 1.6); // telegraph wires, two of them down
    const firing = [[6, -31, -1], [-6, -80, 1], [6, -95, -1], [-6, -28, 1]].slice(0, CSK.fires); // upstairs windows with a fire in them
    for (const [x, z, sd] of firing) STREET.fire(x + sd * 0.25, 4.6, z, [sd, 0]); }
  STREET.build(townGroup);
""")
s=s[:i]+b+s[j:]
rep("  applyDawn(0.9); scene.fog.density = 0.0045;","  applyDawn(0.9); scene.fog.density = 0.0045 * CT.street.haze; // (dust in the air over the shelled town)")
rep("if (mapMode === 'gulch') GK_GULCH.update();","if (mapMode === 'gulch') GK_GULCH.update(); if (mapMode === 'town' && STREET) STREET.update(dt);")
open(F,'w',encoding='utf-8',newline='').write(s);print('carentan street ok')
