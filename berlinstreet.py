# the street kit (street_kit.js) in Berlin Part 2: the Moabit street (day) and the riverside by the Moltke Bridge (night).
# ... seven.py -> berlinground.py -> berlinstreet.py -> carentanground.py ...
P='/home/user/ww2-battles-live/workshop/out/';F=P+'stage/berlin.html';s=open(F,encoding='utf-8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('berlin street MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("    medals: { gold: 4 * 60, silver: 6 * 60 }, // gold needs this time or better AND no deaths\n  },\n  house: { // Part 3",
"""    medals: { gold: 4 * 60, silver: 6 * 60 }, // gold needs this time or better AND no deaths
    street: {                // the shelled street (street kit). Set holes, fires and smoke to 0 for the old street
      holes: 8,              // small shell holes at the sides of the street (the middle stays clear for your tank)
      bankHoles: 6,          // shell holes on the open river banks either side of the bridge
      rubble: 0.6,           // share of the house fronts with rubble and glass at their foot (0 to 1)
      fires: 5,              // windows with a fire in them (up to 5: 3 along the street, 2 by the river)
      smoke: 0.5,            // how much low smoke drifts along the ground
      nightDark: 0.5,        // the river banks at night: 1 = full firelight on them, lower = darker
    },
  },
  house: { // Part 3""")
rep("  if (mapMode !== 'city') return 0;                       // Part 2 is flat",
    "  if (mapMode !== 'city') return mapMode === 'push' && SKB ? SKB.y(x, z) : 0; // Part 2: level, but for the shell holes")
rep("/* ---------- Building the street, the houses, the river and the bridge ---------- */",
    open(P+'street_kit.js',encoding='utf-8').read()+"var SKB = null; // the street kit in Part 2 (var: groundY may ask before it exists)\nconst PUSH_GROUND = lambert('#57544e'), riverGround = lambert('#57544e'), riverBowls = new THREE.MeshLambertMaterial({ vertexColors: true }); // the ground by the river: darker at night, when the burning wrecks light it up close\n/* ---------- Building the street, the houses, the river and the bridge ---------- */")
rep("  const grMat = lambert('#57544e'); // cobbles and asphalt, on both sides of the river (not over it)", "  const grMat = PUSH_GROUND; // cobbles and asphalt, on both sides of the river (not over it)")
rep("  for (const [z0, z1] of [[QUAY_Z, 300], [-700, FAR_QUAY_Z]]) { const gr = new THREE.Mesh(new THREE.PlaneGeometry(900, z1 - z0).rotateX(-Math.PI / 2), grMat); gr.position.set(0, 0, (z0 + z1) / 2); G.add(gr); }\n",
    "  // (the ground on both banks is laid at the end, with the shell holes cut into it)\n")
rep("""  G.add(flakGun.g); flakGun.g.position.copy(FLAK);
""","""  G.add(flakGun.g); flakGun.g.position.copy(FLAK);
  // the street kit: small shell holes at the sides of the road (never in the tank's lane, on the pavement or where a checkpoint starts you), more on the river banks
  const CB = CP3.street;
  SKB = streetKit({ bowlMat: riverBowls, paving: '#57544e', earth: '#2a241e', stone: ['#8a8274', '#7a7268', '#6e6a62', '#5e5a52'], tile: '#5a4438', wood: '#3e463a', smoke: CB.smoke, wind: [0.5, -1] });
  const okB = (x, z, r) => SKB.gridFree(x, z, r + 1) && Math.hypot(x + 2.5, z - 36) > r + 5 && Math.hypot(x + 5, z + 97) > r + 5 && Math.hypot(x, z + 168) > r + 5 && Math.hypot(x + 4, z + 176) > r + 4
    && Math.hypot(x - STREET_NEST.x, z - STREET_NEST.z) > r + 4;
  SKB.addHoles(CB.holes, [-5.3, 5.3, -110, 40], (x, z, r) => Math.abs(x) - r > 2.6 && Math.abs(x) + r < 5.3 && okB(x, z, r), 0.95, 1.3);
  SKB.addHoles(SKB.holes.length + Math.ceil(CB.bankHoles / 2), [-36, 36, -188, -168], (x, z, r) => z - r > QUAY_Z + 1 && okB(x, z, r)); // (the near bank)
  SKB.addHoles(SKB.holes.length + Math.floor(CB.bankHoles / 2), [-36, 36, -280, -265], (x, z, r) => z - r > MINISTRY_Z + 1 && z + r < FAR_QUAY_Z - 1 && okB(x, z, r) && Math.hypot(x - FLAK.x, z - FLAK.z) > r + 4 && Math.abs(x - FAR_NEST.x) > r + 4);
  const near = SKB.sheet(-450, 450, QUAY_Z, 300, 0, grMat, { x0: -60, x1: 60, z0: QUAY_Z, z1: -128, cell: 1.5 }), farB = SKB.sheet(-450, 450, -700, FAR_QUAY_Z, 0, grMat, { x0: -60, x1: 60, z0: -310, z1: FAR_QUAY_Z, cell: 1.5 });
  for (const sh of [near, farB]) sh[1].material = riverGround; G.add(...near, ...farB); SKB.bowls(G); // (even ground squares by the river, where the night fires light it)
  const skB = (x, a, b, side) => { if (Math.random() < CB.rubble) SKB.skirt(x, a, b, side); };
  for (const [a, b] of [[-95, 45], [-165, -139]]) skB(-ST_W, a, b, 1);
  for (const [a, b] of [[-165, -92], [-86, -50], [-44, 22], [28, 45]]) skB(ST_W, a, b, -1);
  for (const sx of [-1, 1]) { if (Math.random() < CB.rubble) SKB.skirt(-166, sx * 25, sx * 55, -1, 'x'); } // the embankment buildings
  SKB.wire(V(-6.9, 6.6, -4), V(ST_W, 7.5, 6), 1.6); SKB.wire(V(6.9, 6.6, -58), V(2.2, 0, -52), 0.5); SKB.wire(V(-ST_W, 7.4, -30), V(ST_W, 7.2, -33), 1.8); SKB.wire(V(-ST_W, 7.4, -130), V(ST_W, 7.6, -127), 1.2); // tram wires, one of them down
  for (const [x, y, z, ox, oz] of [[-ST_W, 7.8, -20, 1, 0], [ST_W, 7.8, -70, -1, 0], [-ST_W, 11.2, -150, 1, 0], [-35, 5, -166, 0, -1], [30, 9, -166, 0, -1]].slice(0, CB.fires)) SKB.fire(x + ox * 0.3, y, z + oz * 0.15, [ox, oz]); // (just out from the wall, toward the way it faces)
  SKB.vent(4.5, -30); SKB.vent(-4.5, -140); SKB.vent(12, -178);
  SKB.build(G);
""")
rep("function setStreetLight(night) {\n", "function setStreetLight(night) {\n  { const k = night ? CP3.street.nightDark : 1; riverGround.color.copy(PUSH_GROUND.color).multiplyScalar(k); riverBowls.color.setScalar(k); } // (the fires light the river banks at night: keep them dark)\n")
rep("  if (mapMode === 'house') GK_KP.update();","  if (mapMode === 'house') GK_KP.update(); if (mapMode === 'push' && SKB) SKB.update(dt);")
open(F,'w',encoding='utf-8',newline='').write(s);print('berlin street ok')
