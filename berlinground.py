# real ground for Berlin Part 3's Königsplatz ('house' map), made with ground_kit.js. ... seven.py -> berlinground.py -> carentanground.py -> eight.py
P='/home/user/ww2-battles-live/workshop/out/';F=P+'stage/berlin.html';s=open(F,encoding='utf-8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('berlin MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("    cellarAttack: 3,         // Germans who come up behind you from the cellars\n","""    cellarAttack: 3,         // Germans who come up behind you from the cellars
    ground: {                // the shape of the Königsplatz (metres). Set them all to 0 for the old flat square
      humps: 0.55,           // low humps of churned earth from the torn-up lawn
      craters: 34,           // shell craters (crouch in one and most shots miss you)
      tufts: 200,            // dead grass round your feet
    },
""")
k=s.index("function groundY(x, z) { // height of the ground anywhere on the map")
s=s[:k]+open(P+'ground_kit.js',encoding='utf-8').read()+"""
/* ---------- Real ground for Part 3: the Königsplatz is churned by shells, with craters and humps of torn-up lawn.
   The flooded ditch and its crossings, your start, the burnt half-track and T-34, the German trench, the steps and the Reichstag stay level (settings in CONFIG.house.ground) ---------- */
const gkSpotFlat = spot; // (the usual way of placing a piece)
const CKG = CONFIG.house.ground, KP_FLATS = [[-18, 64, 5.5], [24, 80, 5.5]];
const GK_KP = groundKit({ x0: -60, z0: 0, nx: 121, nz: 161, tufts: CKG.tufts, litTufts: true, edges: false, noFar: true,
  colours: { grassLo: [0.13, 0.12, 0.105], grassHi: [0.21, 0.19, 0.16], tintA: [0.96, 0.97, 1], tintB: [1.04, 1.02, 0.97], earthLo: [0.075, 0.065, 0.055], earthHi: [0.16, 0.135, 0.11], bladeLo: [0.17, 0.15, 0.09], bladeHi: [0.38, 0.33, 0.2] },
  tint: (x, z) => { const p = gkSmooth((gkNoise(x / 9 + 3, z / 9) - 0.6) / 0.08); return [1 + p * 0.3, 1 + p * 0.3, 1 + p * 0.36]; }, // (broken paving showing through)
  shape(x, z) {
    let w = gkSmooth((z - 32) / 8) * gkSmooth((150 - z) / 6) * gkSmooth((Math.abs(z - 101.5) - 6) / 5) * gkSmooth((54 - Math.abs(x)) / 10); // level by the steps, at the start, along the ditch and at the edges
    for (const [fx, fz, fr] of KP_FLATS) w *= gkSmooth((Math.hypot(fx - x, fz - z) - fr) / 4);
    return [CKG.humps * gkHills(x * 1.4, z * 1.4) * w, 0];
  } });
const kpDown = () => foot.crouch && playerLevel() < 0 && GK_KP.list.some(([cx, cz, r]) => Math.hypot(cx - player.pos.x, cz - player.pos.z) < r * 0.8); // you, crouched down in a crater on the square
"""+s[k:]
rep("  if (mapMode !== 'city') return 0;                       // Parts 2 and 3 are flat\n","  if (mapMode === 'house') return GK_KP.h(x, z);          // Part 3: the Königsplatz (the Reichstag itself is level)\n  if (mapMode !== 'city') return 0;                       // Part 2 is flat\n")
i=s.index("function buildReichstag() {");j=s.index("\n}\n",i);b=s[i:j]
def r1(x,y):
    global b
    assert b.count(x)==1,('MISS reichstag',b.count(x),x[:120]); b=b.replace(x,y)
r1("  Object.assign(GRID, HOUSE_GRID);\n","""  Object.assign(GRID, HOUSE_GRID);
  GK_KP.heights(); // the ground first, with its craters, so everything after sits on it
  { const TR = [[[-14, 154], [-34, 146], [-44, 132], [-36, 118], [-25, 107]], [[-24, 96], [-40, 84], [-46, 66], [-38, 50], [-44, 38], [-29, 28]], [[14, 154], [34, 148], [44, 134], [38, 118], [30, 107]], [[30, 96], [44, 88], [48, 70], [42, 52], [46, 38], [29, 28]]]; // (the trenches: no craters on top of them)
    const trD = (x, z) => Math.min(...TR.flatMap(L => L.slice(1).map((q, i) => { const a = L[i], dx = q[0] - a[0], dz = q[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); })));
    GK_KP.craters(CKG.craters, [-50, 50, 34, 146], (x, z, r) => Math.abs(z - 101.5) > 7 + r && trD(x, z) > r + 3 && !KP_FLATS.some(([fx, fz, fr]) => Math.hypot(fx - x, fz - z) < fr + r + 2) && ![[3, 124], [-7, 90], [7, 70], [-6, 66], [4, 58], [-20, 140], [22, 138]].some(([hx, hz]) => Math.hypot(hx - x, hz - z) < r + 3)); }
  const spot = (n, x, y, z, ...r) => gkSpotFlat(n, x, y + GK_KP.h(x, z), z, ...r), L = GK_KP.lift; // (everything stands on the ground)
""")
r1("""  const gr = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), lambert('#332e28')); gr.position.set(0, 0, 60); G.add(gr);
  const sq = new THREE.Mesh(new THREE.PlaneGeometry(116, 150).rotateX(-Math.PI / 2), lambert('#3d3832')); sq.position.set(0, 0.01, 85); G.add(sq);
  for (let k = 0; k < 34; k++) { const c = new THREE.Mesh(new THREE.CircleGeometry(rand(1.2, 3), 10).rotateX(-Math.PI / 2), lambert('#1e1b18')); c.position.set(rand(-55, 55), 0.02, rand(12, 155)); G.add(c); }
""","""  { const sh = new THREE.Shape([new THREE.Vector2(-300, -360), new THREE.Vector2(300, -360), new THREE.Vector2(300, 240), new THREE.Vector2(-300, 240)]); // the flat ground round about, with a hole where the square's real ground goes (y = -z)
    sh.holes.push(new THREE.Path([new THREE.Vector2(-60, 0), new THREE.Vector2(-60, -160), new THREE.Vector2(60, -160), new THREE.Vector2(60, 0)]));
    G.add(new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), lambert('#332e28'))); GK_KP.build(G); }
""")
r1("  routeKit(G, { keep: [[0, 156, 6],","  routeKit(G, { y: GK_KP.h, keep: [[0, 156, 6],")
r1("dress(N(piles, '#4d453c'),","piles.forEach(L); trees.forEach(L); dress(N(piles, '#4d453c'),")
s=s[:i]+b+s[j:]
# cover: crouched in a crater, most shots miss; and a hump hides men out on the square from each other (not men at the windows: they're above it)
rep("  if (!los(from.x, from.z, player.pos.x, player.pos.z)) return 0;\n  return foot.crouch && lowCoverNear(from) ? CS.lowCover : 1;","  if (mapMode === 'house' && kpDown()) return los(from.x, from.z, player.pos.x, player.pos.z) ? CS.lowCover : 0; // down in a crater on the Königsplatz\n  if (!los(from.x, from.z, player.pos.x, player.pos.z)) return 0;\n  return foot.crouch && lowCoverNear(from) ? CS.lowCover : 1;")
rep("  for (let k = 1; k < n; k++) { const t = k / n; if (gridAt(ax + (bx - ax) * t, az + (bz - az) * t) === 1) return false; }\n  return true;\n}",
    "  for (let k = 1; k < n; k++) { const t = k / n; if (gridAt(ax + (bx - ax) * t, az + (bz - az) * t) === 1) return false; }\n  return !(mapMode === 'house' && GK_KP.ready && !inHouse(ax, az) && !inHouse(bx, bz) && GK_KP.hides(ax, az, bx, bz)); // (a hump hides men on the square)\n}")
rep("shQ.setFromAxisAngle(shUp, yaw); shP.set(x, y + 0.04, z);","shQ.setFromAxisAngle(shUp, yaw); if (mapMode === 'house' && GK_KP.ready) shQ.premultiply(kpT.setFromUnitVectors(shUp, GK_KP.n(x, z, kpN))); shP.set(x, y + 0.04, z);")
rep("let polishT = 0;\n","let polishT = 0; const kpT = new THREE.Quaternion(), kpN = new THREE.Vector3();\n")
rep("  if ((polishT -= dt) <= 0) { polishT = 1; paintScene(); }\n  updateLights();","  if (mapMode === 'house') GK_KP.update(); if ((polishT -= dt) <= 0) { polishT = 1; paintScene(); }\n  updateLights();")
open(F,'w',encoding='utf-8',newline='').write(s);print('berlin ground ok')
