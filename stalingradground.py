# real ground for Stalingrad Part 2's square ('house'), made with ground_kit.js. five.py -> ... -> stalingradground.py -> eight.py
P='/home/user/ww2-battles-live/workshop/out/';F=P+'stage/stalingrad.html';s=open(F,encoding='utf-8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('stalingrad MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("    tankDamage: 90, tankBlast: 5, // damage right where a shell hits, and how far the blast reaches (metres)\n","""    tankDamage: 90, tankBlast: 5, // damage right where a shell hits, and how far the blast reaches (metres)
    ground: {                // the shape of the square (metres). Set them all to 0 for the old flat square
      humps: 0.55,           // low humps of churned earth and rubble (they hide you from the machine gun across the square: lower it if it gets too easy)
      craters: 30,           // shell craters (crouch in one and the machine gun can't pick you out)
      tufts: 120,            // dead weeds round your feet
    },
""")
# the kit, and the ground of the square: level by the house, at the start, by the machine-gun nest and the lorry
k=s.index("function groundY(x, z) { // height of the ground anywhere on the map")
s=s[:k]+open(P+'ground_kit.js',encoding='utf-8').read()+"""
/* ---------- Real ground for Part 2: the square is churned by shells, with craters and humps of earth and rubble.
   The house and the strip in front of it, your starting ruins, the machine-gun nest and the lorry stay level (settings in CONFIG.house.ground) ---------- */
const gkSpotFlat = spot; // (the usual way of placing a piece)
const CSG = CONFIG.house.ground, SQ_FLATS = [[-82, 48, 4.5], [-14, 42, 5.5]];
const GK_SQ = groundKit({ x0: -120, z0: 0, nx: 161, nz: 81, tufts: CSG.tufts, litTufts: true, noFar: true,
  colours: { grassLo: [0.115, 0.11, 0.105], grassHi: [0.19, 0.18, 0.168], tintA: [0.96, 0.97, 1], tintB: [1.03, 1.01, 0.99], earthLo: [0.07, 0.062, 0.055], earthHi: [0.15, 0.13, 0.11], bladeLo: [0.14, 0.12, 0.08], bladeHi: [0.33, 0.29, 0.2] },
  tint: (x, z) => { const p = gkSmooth((gkNoise(x / 9 + 3, z / 9) - 0.6) / 0.08); return [1 + p * 0.3, 1 + p * 0.3, 1 + p * 0.38]; }, // (broken paving showing through the dirt)
  shape(x, z) {
    let w = gkSmooth((z - 6) / 8) * gkSmooth((72 - z) / 6);
    for (const [fx, fz, fr] of SQ_FLATS) w *= gkSmooth((Math.hypot(fx - x, fz - z) - fr) / 4);
    return [CSG.humps * gkHills(x * 1.4, z * 1.4) * w, 0];
  } });
"""+s[k:]
rep("  if (mapMode !== 'city') return 0;                       // Parts 2 and 3 are flat\n","  if (mapMode === 'house') return GK_SQ.h(x, z);          // Part 2: the square's churned ground (the house itself is level)\n  if (mapMode !== 'city') return 0;                       // Part 3 is flat\n")
i=s.index("function buildSquare() {");j=s.index("\n}\n",i);b=s[i:j]
def r1(x,y):
    global b
    assert b.count(x)==1,('MISS square',b.count(x),x[:120]); b=b.replace(x,y)
r1("  Object.assign(GRID, HOUSE_GRID);\n","""  Object.assign(GRID, HOUSE_GRID);
  GK_SQ.heights(); // the ground first, with its craters, so everything after sits on it
  { const TR = [[[-12, 74], [-24, 70], [-32, 60], [-29, 47], [-34, 36], [-26, 24], [-22, 12], [-10, 6]], [[34, 62], [35, 48], [33, 26], [26, 16], [22, 6], [8, 3.5]]]; // (the two trenches: no craters on top of them)
    const trD = (x, z) => Math.min(...TR.flatMap(L => L.slice(1).map((b, i) => { const a = L[i], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); })));
    GK_SQ.craters(CSG.craters, [-100, 36, 9, 70], (x, z, r) => z > 8 + r && z < 70 - r && trD(x, z) > r + 3 && !SQ_FLATS.some(([fx, fz, fr]) => Math.hypot(fx - x, fz - z) < fr + r + 2) && ![[2, 54], [8, 28], [-10, 34], [1, 18], [-40, 28], [-46, 62]].some(([hx, hz]) => Math.hypot(hx - x, hz - z) < r + 3)); }
  const spot = (n, x, y, z, ...r) => gkSpotFlat(n, x, y + GK_SQ.h(x, z), z, ...r), L = GK_SQ.lift; // (everything stands on the ground)
""")
r1("""  const gr = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), lambert('#2c2925')); gr.position.set(-20, 0, 20); G.add(gr);
  const sq = new THREE.Mesh(new THREE.PlaneGeometry(150, 80).rotateX(-Math.PI / 2), lambert('#38342e')); sq.position.set(-30, 0.01, 40); G.add(sq);
  for (let k = 0; k < 18; k++) { // shell craters
    const c = new THREE.Mesh(new THREE.CircleGeometry(rand(1.2, 2.6), 10).rotateX(-Math.PI / 2), lambert('#1c1a17')); c.position.set(rand(-95, 35), 0.02, rand(6, 78)); G.add(c);
  }
""","""  { const sh = new THREE.Shape([new THREE.Vector2(-370, -370), new THREE.Vector2(330, -370), new THREE.Vector2(330, 330), new THREE.Vector2(-370, 330)]); // the flat ground round about, with a hole where the square's real ground goes (y = -z)
    sh.holes.push(new THREE.Path([new THREE.Vector2(-120, 0), new THREE.Vector2(-120, -80), new THREE.Vector2(40, -80), new THREE.Vector2(40, 0)]));
    G.add(new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), lambert('#2c2925'))); GK_SQ.build(G); }
""")
r1("coverMesh = new THREE.Mesh(mergeGeos(cover), lambert('#4d453c'));","coverMesh = new THREE.Mesh(L(mergeGeos(cover)), lambert('#4d453c'));")
r1("squareRoutes = routeKit(G, { grid: HOUSE_GRID, keep:","squareRoutes = routeKit(G, { grid: HOUSE_GRID, y: GK_SQ.h, keep:")
s=s[:i]+b+s[j:]
# the tanks tip over the humps and into the craters; their shots, smoke and fires sit on the ground
gy="groundY(t.pos.x, t.pos.z)"
rep("    t.g.position.copy(t.pos); t.g.rotation.y = t.yaw;\n","    gkPlace(GK_SQ, t.g, t.pos.x, t.pos.z, t.yaw, 5.6, 2.9); // (it tips over every hump)\n")
rep("puff(smokePool, T1.copy(t.pos).setY(2.5), { life: 6,","puff(smokePool, T1.copy(t.pos).setY(2.5 + "+gy+"), { life: 6,")
rep("puff(smokePool, T1.copy(t.pos).add(T2.set(-Math.sin(t.yaw) * 3, 1, -Math.cos(t.yaw) * 3)),","puff(smokePool, T1.copy(t.pos).add(T2.set(-Math.sin(t.yaw) * 3, 1 + "+gy+", -Math.cos(t.yaw) * 3)),")
rep("mz = T1.set(t.pos.x + Math.sin(a) * 4.2, 2.45, t.pos.z + Math.cos(a) * 4.2);","mz = T1.set(t.pos.x + Math.sin(a) * 4.2, 2.45 + "+gy+", t.pos.z + Math.cos(a) * 4.2);")
rep("  if (phase === 'foot' && !inHouse(player.pos.x, player.pos.z)) return V(player.pos.x, 1, player.pos.z);","  if (phase === 'foot' && !inHouse(player.pos.x, player.pos.z)) return V(player.pos.x, 1 + groundY(player.pos.x, player.pos.z), player.pos.z);")
rep("if (Math.abs(lx) < 1.7 && Math.abs(lz) < 3 && py < 2.5 && py > 0.2) {","if (Math.abs(lx) < 1.7 && Math.abs(lz) < 3 && py < 2.5 + "+gy+" && py > 0.2 + "+gy+") {")
rep("t.dead = true; explosion(V(t.pos.x, 2, t.pos.z), 9);","t.dead = true; explosion(V(t.pos.x, 2 + "+gy+", t.pos.z), 9);")
rep("addGroundFire(t.pos.x, 2.2, t.pos.z, 1.6, null);","addGroundFire(t.pos.x, 2.2 + "+gy+", t.pos.z, 1.6, null);")
# the ground hides men out on the square (not men in the house: they're at windows, above it)
rep("  for (let k = 1; k < n; k++) { const t = k / n; if (gridAt(ax + (bx - ax) * t, az + (bz - az) * t) === 1) return false; }\n  return true;\n}",
    "  for (let k = 1; k < n; k++) { const t = k / n; if (gridAt(ax + (bx - ax) * t, az + (bz - az) * t) === 1) return false; }\n  return !(mapMode === 'house' && GK_SQ.ready && !inHouse(ax, az) && !inHouse(bx, bz) && (GK_SQ.hides(ax, az, bx, bz) || ((sqDown(ax, az) || sqDown(bx, bz)) && Math.hypot(bx - ax, bz - az) > 12))); // (a hump hides men on the square, and you crouched in a crater)\n}\nconst sqDown = (x, z) => x === player.pos.x && z === player.pos.z && foot.crouch && GK_SQ.list.some(([cx, cz, r]) => Math.hypot(cx - x, cz - z) < r * 0.8); // you, crouched down in a shell crater")
# soft shadows lie along the slopes; the ground kept up to date every frame
rep("shQ.setFromAxisAngle(shUp, yaw); shP.set(x, y + 0.04, z);","shQ.setFromAxisAngle(shUp, yaw); if (mapMode === 'house' && GK_SQ.ready) shQ.premultiply(sqT.setFromUnitVectors(shUp, GK_SQ.n(x, z, sqN))); shP.set(x, y + 0.04, z);")
rep("let polishT = 0;\n","let polishT = 0; const sqT = new THREE.Quaternion(), sqN = new THREE.Vector3();\n")
rep("  if ((polishT -= dt) <= 0) { polishT = 1; paintScene(); }\n  updateLights();","  if (mapMode === 'house') GK_SQ.update(); if ((polishT -= dt) <= 0) { polishT = 1; paintScene(); }\n  updateLights();")
open(F,'w',encoding='utf-8',newline='').write(s);print('stalingrad ground ok')
