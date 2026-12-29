/* ---------- Only in Berlin: Panzerfaust men, the parts of each map, and hands up ---------- */
const stRoom = (x, z) => mapMode === 'house' ? (inHouse(x, z) ? 1 : 0) : mapMode === 'push' ? (z < FAR_QUAY_Z + 14 ? 4 : x < -9 ? 3 : z < -130 ? 2 : z <= BARRICADE_Z ? 1 : 0) : (z <= TOP_Z ? 3 : z < -132 ? 2 : z <= -120 ? 1 : 0); // a German never runs from one part of the map to another (the game counts them part by part)
const stHides = s => s.diveT > 0;                                                                                      // head down while a shell lands
function stElev(s, M, dt, gone) { const to = s.elev || 0; M.el = gone > 1 || !dt ? to : M.el + (to - M.el) * Math.min(1, dt * 9); return groundY(s.pos.x, s.pos.z) + M.el; } // (moved to another floor with you: he is simply there)
const bmAims = s => !!s.pf && s.pfT > 0.2; // aiming his Panzerfaust at your tank
let bmTube = null; // the Panzerfaust: a thin tube, a fat head, a leaf sight standing up
const bmFaust = () => bmTube || (bmTube = mergeColored([[tf(new THREE.CylinderGeometry(0.026, 0.026, 0.86, 8).rotateX(Math.PI / 2), 0, 0, 0), '#8a7d58'], [tf(new THREE.CylinderGeometry(0.075, 0.075, 0.1, 10).rotateX(Math.PI / 2), 0, 0, 0.55), '#7d7150'], [tf(new THREE.ConeGeometry(0.075, 0.13, 10).rotateX(Math.PI / 2), 0, 0, 0.665), '#7d7150'], [tf(new THREE.CylinderGeometry(0.075, 0.026, 0.08, 10).rotateX(Math.PI / 2), 0, 0, 0.46), '#6e6346'], [tf(new THREE.BoxGeometry(0.03, 0.13, 0.008), 0, 0.09, 0.2), '#4c4738'], [tf(new THREE.BoxGeometry(0.02, 0.03, 0.12), 0, 0.03, 0.1), '#4c4738']]));
function bmHold(s, M) { // the Panzerfaust hangs on his back until the tank comes; then he brings it up to his shoulder and slings the rifle
  if (!s.tube) return; const up = bmAims(s) || (M.faust && s.pf && s.pfT > 0); s.tube.visible = false;
  if (!M.sling) { M.gun = M.rifle.geometry; M.sling = new THREE.Mesh(bmFaust(), M.body.material); M.sling.userData.painted = true; M.sling.position.set(0.03, 1.2, -0.27); M.sling.rotation.set(-1.5, 0, 0.42, 'ZXY'); M.body.add(M.sling); }
  if (up !== !!M.faust) { M.faust = up; M.rifle.geometry = up ? bmFaust() : M.gun; M.sling.geometry = up ? M.gun : bmFaust(); }
  M.sling.visible = up || !!s.pf; // (once fired, the empty tube is thrown away)
}
function bmShoulder(s, M, o) { // the tube lies on his shoulder: arms higher than for a rifle, pointing down (or along) at the tank, breathing
  const t = s.forLead ? lead : tank, a = clamp((baseY(s) - 0.2 - groundY(t.x, t.z)) / Math.max(4, Math.hypot(t.x - s.pos.x, t.z - s.pos.z)), -0.1, 0.6), br = 0.015 * Math.sin(M.t * 1.8);
  mnTip(o, -0.24 + br + a, MN_GUN); mnTip(o, 0.22, [MQ.rifle]); mnTip(o, 0.05 + a * 0.4, MN_CHEST);
}
function stUnarm(s, M) { // he has thrown his rifle away
  if (M.unarmed) return; M.unarmed = true; M.g.remove(M.rifle); M.drop = { done: true };
  if (s.flag) { M.fore[1].add(s.flag); s.flag.scale.setScalar(0.8); s.flag.position.set(0, -0.2, 0.02); s.flag.rotation.set(0.1, 0, Math.PI); } // (the white flag stands up out of his fist)
}
/* ---------- Balconies under the men at the upstairs windows of Part 2 (they used to stand on nothing). Looks only ---------- */
const BM_UP = [[7.4, -36, 3.4], [-7.4, -70, 6.8], [7.4, -58, 6.8], [7.4, -78, 3.4], [-7.4, -92, 3.4], [7.4, -104, 3.4], [7.4, -126, 3.4]], BM_FAR = [[-21, 3.4], [-8, 7.0], [5, 3.4], [14, 7.0]];
const bmStays = s => mapMode === 'push' && CONFIG.men.balconies; // a man shot on a balcony stays lying on it
function bmBalconies() {
  if (!CONFIG.men.balconies) return; const L = [], stone = '#8f877b', dark = '#6f685e', iron = '#2c2a28';
  const one = (x, y, z, ry, deep) => { // local: +z = out over the street, 0 = the man's feet
    const at = (geo, lx, ly, lz) => { const g = tf(geo, lx, ly, lz); g.rotateY(ry); g.translate(x, y, z); return g; }, B = (w, h, d) => new THREE.BoxGeometry(w, h, d), back = -deep;
    L.push([at(B(3, 0.2, deep + 0.6), 0, -0.11, (0.6 + back) / 2), stone]); for (const e of [-1.1, 1.1]) L.push([at(B(0.22, 0.45, deep * 0.7), e, -0.42, back + deep * 0.35), dark]);
    const gap = rand(-0.9, 0.9); for (let k = -1.4; k <= 1.41; k += 0.2) if (Math.abs(k - gap) > 0.35) L.push([at(B(0.035, 0.75, 0.035), k, 0.36, 0.52), iron]); // a railing with a piece shot out of it
    for (const [a, b] of [[-1.4, gap - 0.35], [gap + 0.35, 1.4]]) if (b - a > 0.15) L.push([at(B(b - a, 0.05, 0.06), (a + b) / 2, 0.75, 0.52), iron]);
    for (const e of [-1.42, 1.42]) L.push([at(B(0.05, 0.05, deep + 0.5), e, 0.75, (0.5 + back) / 2), iron], [at(B(0.05, 0.8, 0.05), e, 0.36, 0.5), iron]);
    for (let k = 0; k < 4; k++) L.push([at(new THREE.DodecahedronGeometry(rand(0.09, 0.17), 0), rand(-1.2, 1.2), 0.05, rand(0.1, 0.4)), pick([stone, dark, '#6a4438'])]);
  };
  for (const [x, z, y] of BM_UP) one(x, y, z, x > 0 ? -Math.PI / 2 : Math.PI / 2, ST_W - Math.abs(x));
  for (const [x, y] of BM_FAR) one(x, y, MINISTRY_Z + 0.6, 0, 0.6);
  const m = new THREE.Mesh(mergeColored(L), tColorMat); m.userData.painted = true; pushGroup.add(m);
}
