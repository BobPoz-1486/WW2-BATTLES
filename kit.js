/* =====================================================================
   COZY GAME KIT PIECES FOR PEARL HARBOR: Nevada's sailors (built with the
   kit's bake(), many shapes in one piece), a gun tub under your gun,
   picture quality that looks after itself, and a camera glide at the start.
   The kit is MIT licensed, Copyright (c) 2026 GENERAL009.
   ===================================================================== */
const SAILORS = {
  dungarees: '#2c3a55', chambray: '#7f9cc0', undershirt: '#e6e4dc', cap: '#f2f2ee', helmet: '#5d6248', shoes: '#1e1c1a', belt: '#3a3026',
  skins: ['#c99a78', '#a97c5e', '#8a6248', '#e0b090'],
  runners: 4,          // damage-control sailors running along the deck below you
  runSpeed: 4.2,       // how fast they run (m/s)
  glideSecs: 1.6,      // camera glide into your seat when a part starts (0 = off)
};

/* ---------- The gun tub: a round steel platform with a waist-high rim, on legs down to the deck ---------- */
const GUN_LOCAL = V(-62, 15, 0); // your gun's spot on Nevada (her own coordinates)
const tub = new THREE.Group(); tub.position.set(GUN_LOCAL.x, GUN_LOCAL.y - 1.65, GUN_LOCAL.z); nevada.group.add(tub);
{
  const steel = lambert('#69747c'), rim = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 1.05, 24, 1, true), new THREE.MeshLambertMaterial({ color: '#69747c', side: THREE.DoubleSide }));
  rim.position.y = 0.52; tub.add(rim);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.12, 24), steel); floor.position.y = -0.06; tub.add(floor);
  for (const [lx, lz] of [[1.2, 1.2], [1.2, -1.2], [-1.2, 1.2], [-1.2, -1.2]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 5.5, 6), steel); leg.position.set(lx, -2.8, lz); tub.add(leg); } // four legs, clear of the turret's barrels below
  const lip = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.06, 6, 28), darkGrey); lip.rotation.x = Math.PI / 2; lip.position.y = 1.05; tub.add(lip);
}

/* ---------- A sailor: body, two arms and two legs, each one baked piece ----------
   look: { skin, top: 'chambray' | 'undershirt', hat: 'cap' | 'helmet' }. About 1.75 m, feet at 0, facing +z. */
const sailorMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const CAP = (r, len) => CozyKit.capsule(r, len, 4, 9);
function makeSailor(look) {
  const C = SAILORS, top = look.top === 'undershirt' ? C.undershirt : C.chambray, sk = look.skin;
  const parts = [ // [geometry, colour, position, rotation, scale]
    [new THREE.LatheGeometry([[0.001, 0.84], [0.17, 0.85], [0.18, 0.95], [0.17, 1.05], [0.19, 1.2], [0.21, 1.33], [0.18, 1.41], [0.1, 1.45], [0.001, 1.46]].map(([r, h]) => new THREE.Vector2(r, h)), 14), top, null, null, [1, 1, 0.7]],
    [new THREE.CylinderGeometry(0.18, 0.18, 0.06, 14), C.belt, [0, 0.88, 0], null, [1, 1, 0.72]],
    [new THREE.CylinderGeometry(0.05, 0.056, 0.1, 8), sk, [0, 1.49, 0.005]],
    [new THREE.SphereGeometry(0.1, 12, 10), sk, [0, 1.6, 0.012], null, [0.93, 1.12, 1.02]],
    [new THREE.ConeGeometry(0.017, 0.042, 5), sk, [0, 1.585, 0.112], [-Math.PI / 2 + 0.25, 0, 0]],
    [new THREE.SphereGeometry(0.023, 6, 5), sk, [0.094, 1.6, 0.005], null, [0.45, 1, 0.8]], [new THREE.SphereGeometry(0.023, 6, 5), sk, [-0.094, 1.6, 0.005], null, [0.45, 1, 0.8]],
    [new THREE.SphereGeometry(0.011, 5, 4), '#2a2420', [0.035, 1.615, 0.094]], [new THREE.SphereGeometry(0.011, 5, 4), '#2a2420', [-0.035, 1.615, 0.094]],
  ];
  if (look.hat === 'helmet') parts.push( // the old flat steel helmet the Navy still had in 1941
    [new THREE.SphereGeometry(0.12, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), C.helmet, [0, 1.655, 0], null, [1, 0.7, 1.05]],
    [new THREE.CylinderGeometry(0.2, 0.21, 0.015, 18), C.helmet, [0, 1.655, 0], null, [1, 1, 1.08]]);
  else parts.push( // the white "Dixie cup" cap, brim turned up
    [new THREE.CylinderGeometry(0.1, 0.105, 0.07, 14), C.cap, [0, 1.7, -0.005], [-0.15, 0, 0]],
    [new THREE.TorusGeometry(0.1, 0.022, 6, 16), C.cap, [0, 1.68, -0.005], [Math.PI / 2 - 0.15, 0, 0]]);
  const g = new THREE.Group(), body = CozyKit.bake(parts, sailorMat); g.add(body);
  const sleeve = look.top === 'undershirt' ? sk : top;
  const limb = (x, y, list) => { const p = new THREE.Group(); p.position.set(x, y, 0); p.add(CozyKit.bake(list, sailorMat)); g.add(p); return p; };
  const arm = x => limb(x, 1.37, [[CAP(0.056, 0.2), sleeve, [0, -0.15, 0]], [CAP(0.048, 0.2), sk, [0, -0.4, 0]], [new THREE.SphereGeometry(0.045, 8, 6), sk, [0, -0.58, 0.01]]]);
  const leg = x => limb(x, 0.85, [[CAP(0.085, 0.36), C.dungarees, [0, -0.25, 0]], [CAP(0.07, 0.3), C.dungarees, [0, -0.62, 0]], [new THREE.SphereGeometry(0.068, 9, 6), C.shoes, [0, -0.83, 0.045], null, [0.9, 0.5, 1.6]]]);
  const s = { g, armL: arm(-0.24), armR: arm(0.24), legL: leg(-0.1), legR: leg(0.1), ph: Math.random() * 6, mode: 'idle' };
  return s;
}
function poseSailor(s, t) { // every frame: simple, cheap poses
  const u = t + s.ph, L = s.armL.rotation, R = s.armR.rotation;
  s.g.position.y = s.baseY || 0; s.legL.rotation.set(0, 0, 0); s.legR.rotation.set(0, 0, 0);
  if (s.mode === 'run') { const w = Math.sin(u * 11) * 0.7; s.legL.rotation.x = w; s.legR.rotation.x = -w; L.set(-w * 0.8, 0, 0.1); R.set(w * 0.8, 0, -0.1); s.g.position.y += Math.abs(Math.cos(u * 11)) * 0.05; }
  else if (s.mode === 'load') { // kneeling by the ammunition, lifting a box
    s.legL.rotation.x = -1.4; s.legR.rotation.x = 0.2; s.g.position.y -= 0.32; const k = Math.max(0, Math.sin(u * 1.6)); L.set(-0.9 - k * 0.6, 0, 0.25); R.set(-0.9 - k * 0.6, 0, -0.25);
  } else if (s.mode === 'point') { R.set(-2.6 + Math.sin(u * 0.9) * 0.15, 0, -0.2); L.set(-0.2, 0, 0.1); } // spotting planes for you
  else if (s.mode === 'hose') { L.set(-1.2, 0, 0.3); R.set(-1.1, 0, -0.2); s.g.position.y += Math.sin(u * 2) * 0.01; }
  else { L.set(Math.sin(u) * 0.05, 0, 0.08); R.set(-Math.sin(u) * 0.05, 0, -0.08); }
}
const sailors = [];
const sailorLook = i => ({ skin: SAILORS.skins[i % 4], top: i % 3 === 1 ? 'undershirt' : 'chambray', hat: i % 4 === 3 ? 'helmet' : 'cap' });
function addSailor(i, mode, x, y, z, yaw, parent = nevada.group) {
  const s = makeSailor(sailorLook(i)); s.mode = mode; s.baseY = y; s.g.position.set(x, y, z); s.g.rotation.y = yaw; parent.add(s.g); sailors.push(s); return s;
}
// your gun crew, behind you so they never block your aim: a loader by the ammunition and a spotter
addSailor(0, 'load', 1.1, 0, -1.1, -2.4, tub);
addSailor(1, 'point', 1.2, 0, 1.1, -1.3, tub);
for (const [bx, bz] of [[1.5, -0.4], [1.55, -0.75]]) { const a = box(0.42, 0.3, 0.28, lambert('#4d5a3c')); a.position.set(bx, 0.15, bz); tub.add(a); } // ammunition boxes
// a hose team on the deck by the stern, and runners carrying out damage control
addSailor(2, 'hose', -70, 8, 4, -Math.PI / 2); addSailor(3, 'hose', -69, 8, 4.8, -Math.PI / 2);
const RUN_LANES = [[-72, -26, 8.3], [-26, -72, -8.3], [-70, -28, -7.4], [-30, -70, 7.4]];
for (let k = 0; k < SAILORS.runners; k++) { const [a, b, z] = RUN_LANES[k % 4], s = addSailor(4 + k, 'run', a + (b - a) * (k / SAILORS.runners), 8, z, 0); s.lane = { a, b, z }; }
function updateSailors(dt, t) {
  for (const s of sailors) {
    if (s.lane) { // run to the end of the lane, then turn round
      const { a, b } = s.lane, dir = Math.sign(b - a); s.g.position.x += dir * SAILORS.runSpeed * dt; s.g.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      if ((s.g.position.x - b) * dir > 0) s.lane = { a: b, b: a, z: s.lane.z };
    }
    poseSailor(s, t);
  }
}

/* ---------- Picture quality that looks after itself (Cozy Game Kit) ---------- */
const quality = CozyKit.autoQuality({ renderer, saveAs: 'ww2-pearl-quality', onChange() { setTimeout(showQuality); } });
const QUALITY_NAMES = { auto: 'Auto', high: 'High', medium: 'Medium', low: 'Low' };
function showQuality() { const t = 'Picture: ' + QUALITY_NAMES[quality.picked] + (quality.picked === 'auto' ? ' (' + quality.level + ')' : ''); $('qualityBtn').textContent = t; $('qualityBtn2').textContent = t; }
function nextQuality() { const order = ['auto', 'high', 'medium', 'low']; quality.pick(order[(order.indexOf(quality.picked) + 1) % 4]); showQuality(); }
$('qualityBtn').onclick = nextQuality; $('qualityBtn2').onclick = nextQuality;
showQuality();

/* ---------- Camera glide (the kit's ease: slow at both ends) ----------
   When a part starts from the menu, the camera starts above and behind you and glides down into your seat. */
const glideIn = { t: 1, pending: false, from: new THREE.Vector3(), q: new THREE.Quaternion(), to: new THREE.Quaternion() };
function handsOff(hide) { camera.traverse(o => { if (o !== camera && !o.isLight) o.layers.set(hide ? 1 : 0); }); } // your gun or cockpit stays out of the glide
function startGlideIn() {
  glideIn.t = 1; glideIn.pending = false; handsOff(false);
  let still = false; try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* old browser */ }
  if ((phase === 'menu' || phase === 'end') && SAILORS.glideSecs > 0 && !still) glideIn.pending = true;
}
function updateGlideIn(dt) { // runs after the game has placed the camera
  if (glideIn.pending) {
    glideIn.pending = false; glideIn.t = 0;
    const eye = camera.position.clone(), back = camera.getWorldDirection(V()).setY(0).normalize().negate();
    glideIn.from.copy(eye).addScaledVector(back, 14).setY(eye.y + 16);
    const look = new THREE.PerspectiveCamera(); look.position.copy(glideIn.from); look.lookAt(eye.x - back.x * 10, eye.y - 2, eye.z - back.z * 10); glideIn.q.copy(look.quaternion);
    handsOff(true);
  }
  if (glideIn.t >= 1) return;
  glideIn.t = Math.min(1, glideIn.t + dt / SAILORS.glideSecs);
  if (glideIn.t >= 1) handsOff(false);
  const e = CozyKit.ease(glideIn.t);
  glideIn.to.copy(camera.quaternion);
  camera.position.lerpVectors(glideIn.from, camera.position, e);
  camera.quaternion.copy(glideIn.q).slerp(glideIn.to, e);
  camera.updateMatrixWorld();
}
