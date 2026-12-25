/* =====================================================================
   THE MAP: the Bois Jacques woods outside Bastogne, December 1944.
   A straight route toward -z: a trail through the pines (the patrol),
   then the foxhole line along the edge of the woods. West of the line
   (-x) is an open snowy field, and the German side in the far trees.
   ===================================================================== */
const WATER_Y = -10;                   // (no water here)
const HEDGE_Z = -9999;
const smooth01 = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const LINE_Z0 = -62, LINE_Z1 = -240;   // the foxhole line runs from here to here
const EDGE_X = -13;                    // the edge of the woods: the field is west of it
const FAR_X = -122;                    // the German side: the trees across the field
function groundY(x, z) { return 0; }   // flat, snowy ground
const inWater = () => false;
const playerLow = () => false;

GRID.a = new Uint8Array(GRID.nx * GRID.nz); // 0 = open, 1 = solid (thick trees, trunks), 2 = blocks walking only, 3 = low cover (logs: you can see and shoot over them)
function cellsRect(x0, x1, z0, z1, v) { // mark whole 1 m squares (whole-number corners) on the walking map
  for (let z = Math.floor(z0); z < z1; z++) for (let x = Math.floor(x0); x < x1; x++) {
    const i = x - GRID.x0, j = z - GRID.z0;
    if (i >= 0 && j >= 0 && i < GRID.nx && j < GRID.nz) GRID.a[j * GRID.nx + i] = v;
  }
}
const glowSprite = (color, size) => { // a glow with a size in metres (it gets smaller far away)
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, transparent: true, opacity: 0 }));
  sp.scale.set(size, size, 1); return sp;
};

/* ---------- The foxholes ---------- */
// [x, z] of each hole along the line; the last one is the machine-gun hole at the north end
const HOLES = [];
for (let z = -68, k = 0; z >= -226; z -= 13, k++) HOLES.push([k % 2 ? -5 : -9, z]);
HOLES.push([-9, -238], [-4, -236]);          // the machine-gun hole, and the one beside it
for (const [x, z] of [[3, 18], [-4, -8], [4, -34]]) HOLES.push([x, z]); // old holes along the trail
const MG_HOLE = HOLES[HOLES.length - 5];
function curHoles() { return mapMode === 'drop' ? DROP_HOLES : mapMode === 'xmas' ? XMAS_HOLES : HOLES; } // (the foxholes on whichever map you're on)
function holeAt(x, z) { for (const h of curHoles()) if (Math.hypot(x - h[0], z - h[1]) < 0.95) return h; return null; }
function nearestHole(x, z, maxD = 99) { let best = null, bd = maxD; for (const h of curHoles()) { const d = Math.hypot(x - h[0], z - h[1]); if (d < bd) { best = h; bd = d; } } return best; }

/* ---------- Building it ---------- */
{
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), lambert('#d3d8de')); gr.position.set(-60, 0, -100); scene.add(gr); // snow
  const trees = [], logs = [], dirt = [], dark = [];
  const pine = (x, z, s = 1) => { // a snowy pine: trunk, three layers of branches with snow on them
    const h = rand(8, 13) * s;
    trees.push([tf(new THREE.CylinderGeometry(0.12 * s, 0.22 * s, h, 5), x, h / 2, z), '#3e3228']);
    for (let k = 0; k < 3; k++) {
      const y = h * (0.42 + k * 0.2), r = (2.1 - k * 0.55) * s, ch = h * 0.34;
      trees.push([tf(new THREE.ConeGeometry(r, ch, 6), x, y, z, 0, rand(0, 3), 0), '#24321f'], [tf(new THREE.ConeGeometry(r * 0.78, ch * 0.45, 6), x, y + ch * 0.18, z, 0, rand(0, 3), 0), '#e2e6ea']);
    }
  };
  // thick woods (you can't walk or see through them) everywhere except the trail, the line and the field
  const open = (x, z) => (z > LINE_Z0 - 6 && z < 50 && Math.abs(x) < 14) ||           // the trail
    (z <= LINE_Z0 + 2 && z > LINE_Z1 - 12 && x > EDGE_X - 1 && x < 8) ||                 // the strip of woods behind the line
    (z <= LINE_Z0 - 4 && z > LINE_Z1 - 12 && x <= EDGE_X && x > FAR_X);                 // the field
  for (let j = 0; j < GRID.nz; j++) for (let i = 0; i < GRID.nx; i++) if (!open(GRID.x0 + i + 0.5, GRID.z0 + j + 0.5)) GRID.a[j * GRID.nx + i] = 1;
  // trees: thick along the edges of the open ground (what you see), fewer deeper in
  for (let z = GRID.z0 + 1; z < GRID.z0 + GRID.nz; z += 2.4) for (let x = GRID.x0 + 1; x < GRID.x0 + GRID.nx; x += 2.4) {
    const px = x + rand(-0.9, 0.9), pz = z + rand(-0.9, 0.9);
    if (open(px, pz)) continue;
    let edge = false; for (const [dx, dz] of [[5, 0], [-5, 0], [0, 5], [0, -5]]) if (open(px + dx, pz + dz)) edge = true;
    if (edge || Math.random() < 0.08 * DETAIL) pine(px, pz, rand(0.85, 1.15));
  }
  // single trees on the trail and behind the line, for cover (their trunks block shots)
  for (const [x0, x1, z0, z1, n] of [[-12, 12, -55, 45, 34], [-11, 6, LINE_Z1 - 8, LINE_Z0, 40]]) for (let k = 0; k < n; k++) {
    const x = rand(x0, x1), z = rand(z0, z1);
    if (Math.abs(x) < 2.2 && z > LINE_Z0) continue;            // keep the trail itself clear
    if (nearestHole(x, z, 2.6)) continue;
    pine(x, z, rand(0.8, 1.1)); cellsRect(Math.floor(x), Math.floor(x) + 1, Math.floor(z), Math.floor(z) + 1, 1);
  }
  // a few trees out in the field, and shattered stumps
  for (let k = 0; k < 10; k++) { const x = rand(FAR_X + 10, EDGE_X - 15), z = rand(LINE_Z1, LINE_Z0 - 10); pine(x, z, rand(0.7, 1)); cellsRect(Math.floor(x), Math.floor(x) + 1, Math.floor(z), Math.floor(z) + 1, 1); }
  for (let k = 0; k < 25; k++) { const x = rand(-12, 6), z = rand(LINE_Z1, 40); if (gridAt(x, z)) continue; trees.push([tf(new THREE.CylinderGeometry(0.15, 0.25, rand(1, 3), 5), x, 0.7, z, rand(-0.2, 0.2), 0, rand(-0.2, 0.2)), '#4a3a2c']); }
  // fallen logs: low cover
  for (const [x, z, a] of [[-6, 10, 0.3], [5, -2, -0.2], [-3, -22, 0.1], [7, -40, 0.4], [-8, -46, -0.3], [-30, -120, 0.2], [-55, -170, -0.4], [-40, -205, 0.1], [-75, -140, 0.5], [-90, -215, 0]]) {
    logs.push([tf(new THREE.CylinderGeometry(0.3, 0.35, 4.5, 7).rotateZ(Math.PI / 2), x, 0.3, z, 0, a, 0), '#4a3a2c'], [tf(new THREE.BoxGeometry(4.4, 0.08, 0.4), x, 0.62, z, 0, a, 0), '#e4e8ec']);
    cellsRect(x - 2, x + 2, z - 0.5, z + 0.5, 3);
  }
  // the German log pile across the trail (their machine gun is behind it)
  for (const x of [-1.5, 0, 1.5, 3]) for (const y of [0.3, 0.85]) logs.push([tf(new THREE.CylinderGeometry(0.3, 0.3, 2.4, 7).rotateX(Math.PI / 2).rotateY(Math.PI / 2), x, y, -46.5, 0, rand(-0.1, 0.1), 0), '#4a3a2c']);
  cellsRect(-3, 5, -47, -46, 3);
  // foxholes: a dark hole with a ring of dug-up earth and snow around it (open at the back)
  for (const [x, z] of HOLES) {
    dark.push(tf(new THREE.CircleGeometry(0.95, 10).rotateX(-Math.PI / 2), x, 0.02, z));
    for (let k = 0; k < 9; k++) {
      const a = Math.PI + Math.PI * (-0.65 + k / 8 * 1.3), r = 1.45; // (centred on the west, toward the field; open at the back)
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      dirt.push([tf(new THREE.DodecahedronGeometry(0.55, 0), px, 0.15, pz, 0, rand(0, 3), 0, 1.3, 0.55, 1), '#4e4034'], [tf(new THREE.DodecahedronGeometry(0.45, 0), px, 0.38, pz, 0, rand(0, 3), 0, 1.3, 0.3, 1), '#dfe3e8']);
    }
  }
  // logs over the machine-gun hole
  for (const dz of [-1, 0, 1]) logs.push([tf(new THREE.CylinderGeometry(0.16, 0.16, 2.6, 6).rotateZ(Math.PI / 2), MG_HOLE[0] + 0.3, 0.55, MG_HOLE[1] + dz * 0.4), '#4a3a2c']);
  scene.add(new THREE.Mesh(mergeColored(trees), tColorMat), new THREE.Mesh(mergeColored([...logs, ...dirt]), tColorMat), new THREE.Mesh(mergeGeos(dark), new THREE.MeshBasicMaterial({ color: '#16120e' })));
}
