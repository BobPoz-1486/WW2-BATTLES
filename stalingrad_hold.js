/* =====================================================================
   HOLD THE CORNER BUILDING (the end of Part 1): your green flare has told the boats where to land, and the Germans have seen it too.
   They come across the yard behind the building, then up the street as well, until the next boats land and fresh Guards run in.
   The medal clock stands still and dying here costs nothing. Settings: CONFIG.city.hold (on: false = the part ends with the flare)
   ===================================================================== */
const HC = CONFIG.city.hold, HC_NEST = V(6, 0, -352), HC_POSTS = { 'Sgt. Orlov': [-1, -299.6], 'Pvt. Belov': [13, -299.6], 'Pvt. Akhmedov': [-1.2, -270] };
const HC_GAPS = HC.on ? [[-17, -13], [-2, 2], [11, 15]] : [[-17, -13]]; // the back windows
const HC_HOLES = [[-22, -326], [-9, -321], [1, -329], [15, -318], [22, -329], [-5, -335]], HC_LORRY = V(9, 0, -325); // foxholes the Germans dug, and a burning lorry
const HC_KEEP = [...HC_HOLES.map(h => [...h, 2.4]), [HC_LORRY.x, HC_LORRY.z, 4], [HC_NEST.x, HC_NEST.z, 4], [-24, -331, 4.5], [10.5, -334, 4], [-31, -341, 5], [-26, -342, 5], [-21, -340, 4], [21, -341, 4], [27, -343, 5], [32, -341, 4]];
const hcClear = (x, z, r) => HC_KEEP.every(([a, b, c]) => Math.hypot(x - a, z - b) > r + c) && z + r < -305; // room for a shell hole
var hcYard = null; // (var: the light may ask before it exists)
function hcBuild() { // the yard behind the building: shell holes, a German trench, walls of burnt-out sheds, a machine gun
  if (!HC.on) return;
  const Y = hcYard = new THREE.Group(); scene.add(Y);
  cellsRect(-34, 34, -372, -303, 0);
  const bags = []; // sandbags in the back windows: crouch behind them
  for (const [a, b] of HC_GAPS) {
    cellsRect(a, b, -303, -301, 3);
    for (let x = a + 0.4; x < b; x += 0.98) for (const y of [0.22, 0.62]) bags.push(tf(ntBag().scale(1.15, 1.15, 1.15), Math.min(b - 0.4, x + (y > 0.5 ? 0.3 : 0)), y, -301.8 + (x % 2) * 0.05));
  }
  for (let k = 0; k <= 8; k++) { const a = -k / 8 * Math.PI, bx = HC_NEST.x + Math.cos(a) * 2.4, bz = HC_NEST.z - Math.sin(a) * 2.4; // round the machine gun, open to the back
    for (const y of [0.22, 0.64]) bags.push(tf(ntBag().scale(1.1, 1.15, 1.1), bx, y, bz, 0, Math.PI / 2 + a, 0)); cellsRect(bx - 0.4, bx + 0.4, bz - 0.4, bz + 0.4, 3); }
  Y.add(new THREE.Mesh(mergeGeos(bags), lambert('#6a5e48')));
  const K = routeKit(Y, { y: (x, z) => SK1.y(x, z), earth: '#4a4038', stone: '#6a6158', tallTint: '#b8aca0', keep: [[HC_NEST.x, HC_NEST.z, 4.5], ...HC_GAPS.map(([a, b]) => [(a + b) / 2, -305, 3])] });
  K.trench([[-33, -340], [-27, -343], [-21, -340]]).trench([[21, -341], [27, -344], [33, -340]]);
  for (const [x, z] of HC_HOLES) K.hole(x, z, 1);
  K.wall('ruin', [-27, -331], [-21, -331]).wall('ruin', [8, -334], [13, -334]);
  K.done();
  const old = [], list = []; // burnt-out houses round the yard
  for (const [x, z, ry, h] of [[-43, -318, 1, 1.1], [-43, -337, 1, 0.8], [-43, -357, 1, 1.2], [43, -320, -1, 0.9], [43, -339, -1, 1.2], [43, -358, -1, 0.8], [-24, -382, 0, 1.1], [-3, -386, 0, 0.75], [20, -382, 0, 1.15]]) {
    old.push(tf(new THREE.BoxGeometry(ry ? 12 : 16, 11 * h, ry ? 16 : 12), x, 5.5 * h, z)); list.push(spot(pick(['block_a', 'block_b']), x, 0, z, ry * Math.PI / 2, 1.1, h, 1.1)); }
  for (const [x, z, k] of [[-31, -313, 1.4], [-28, -321, 1.1], [31, -312, 1.3], [30, -324, 1.5], [-31, -350, 1.3], [30, -348, 1.2], [-6, -306, 0.9], [7, -305.5, 0.8], [-16, -366, 1.5], [12, -367, 1.4], [-20, -311, 0.7], [20, -308, 0.8]]) { // fallen brick
    old.push(tf(new THREE.DodecahedronGeometry(k, 0), x, 0.2, z, 0, 0, 0, 1, 0.5, 1)); list.push(spot('rubble', x, -0.05, z, rand(0, 6), k, k * 0.9, k)); cellsRect(x - k * 0.7, x + k * 0.7, z - k * 0.7, z + k * 0.7, 3); }
  cellsRect(HC_LORRY.x - 2, HC_LORRY.x + 2, HC_LORRY.z - 2, HC_LORRY.z + 2, 3); Y.add(snOn ? snTruck(HC_LORRY.x, HC_LORRY.z, 0.8) : new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 5.5).rotateY(0.8).translate(HC_LORRY.x, 0.9, HC_LORRY.z), lambert('#26231f')));
  const M = new THREE.Mesh(mergeGeos(old), lambert('#4a4540')); Y.add(M); dress(M, 'stalingrad', list, { cell: 60, tint: '#a89c92' });
}
const hcFree = (x, z) => { // the nearest spot a man can stand on (never a point inside a bank or a wall)
  for (let r = 0; r < 7; r += 0.5) for (let a = 0; a < 6.2; a += 0.52) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (![[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]].some(([u, v]) => gridAt(px + u, pz + v))) return V(px, 0, pz); }
  return V(x, 0, z);
};
const hcOf = n => soldiers.filter(s => s.hcW === n && s.alive && s.role !== 'flee');
function hcWave(n, count) { // men rushing the back windows in short dashes, from cover to cover
  germanShout(pick(['Vorwärts! Holt euch das Haus zurück!', 'Los, los! Zum Haus!', 'Angriff! Hurra!']));
  for (let k = 0; k < count; k++) {
    let x0 = -19 + 38 * (k + rand(0.2, 0.8)) / count; if (Math.abs(x0 - HC_NEST.x) < 5) x0 = HC_NEST.x + (x0 < HC_NEST.x ? -5 : 5); // (round the machine gun)
    const to = pick(HC_GAPS), x3 = clamp((to[0] + to[1]) / 2 + rand(-7, 7), -28, 28);
    const p0 = hcFree(x0, rand(-369, -361)), s = deS('advance', p0.x, p0.z, { wps: [hcFree(x0 + rand(-4, 4), rand(-349, -346)), hcFree((x0 + x3) / 2 + rand(-3, 3), rand(-335, -329)), hcFree(x3, rand(-319, -311))] });
    s.hcW = n; s.alerted = true; s.waitT = k * 0.45;
  }
}
function hcStreet(count) { // others have slipped through the ruins and come at the front door
  for (let k = 0; k < count; k++) { const s = deS('advance', -14 - k * 1.6, -238.5, { wps: [V(-4 + k * 1.5, 0, -239), V(-3 + k * 3, 0, -253), V(rand(-1, 1), 0, -266)] }); s.hcW = 'street'; s.alerted = true; s.waitT = k * 0.7; }
}
function hcBegin() { // the flare goes up
  greenFlare.t = 8; foot.hcN = 0; mgs[4].crew = null; mgs[4].burst = 0; mark.on = false; hcYard.visible = true; if (!groundFires.some(f => f.p.z < -310)) addGroundFire(HC_LORRY.x, 1.5, HC_LORRY.z, 2, null);
  for (const s of soldiers) if (!s.de && s.alive) s.found = true; // (the Germans shoot at all of you)
  for (const s of soldiers) if (!s.de && s.alive && HC_POSTS[s.name]) { const [x, z] = HC_POSTS[s.name]; s.role = 'hold'; s.home.set(x, 0, z); s.homeYaw = s.name === 'Pvt. Akhmedov' ? 0 : Math.PI; }
  callout("There it goes! The Germans have seen it too. To the windows! Hold until the boats land!", true, 'Sgt. Orlov');
  setHint(usingMouse ? 'C crouch behind the sandbags · Q rifle for the far side of the yard' : 'CROUCH behind the sandbags · SWAP to the rifle for the far side of the yard', 9);
}
function hcUpdate() { // one frame of the fight
  const T = HC.seconds, t = foot.stageT, street = hcOf('street').length, said = (k, at) => t >= at && !foot.said[k] && (foot.said[k] = 1);
  setObjective(`Hold the building: the boats land in ${fmtTime(Math.ceil(Math.max(0, T - t)))}`);
  mark.on = street > 0; if (street) { mark.p.set(0, 1.5, -262); mark.label = 'Front door'; }
  if (said('w1', 3)) { hcWave(1, HC.wave1); callout('Here they come! Across the yard!', true, 'Pvt. Belov'); }
  if (said('w2', T * 0.34)) { hcWave(2, HC.wave2); if (HC.machineGun) { mgs[4].crew = deS('crew', HC_NEST.x, HC_NEST.z - 0.8, { crouch: true }); mgs[4].burst = 0; mgs[4].t = 3; } }
  if (HC.machineGun && said('mg', T * 0.34 + 4)) callout('Machine gun, back of the yard! Use your rifle!', true, 'Sgt. Orlov');
  if (HC.street && said('st', T * 0.5)) { hcStreet(HC.street); callout("They're behind us! In the street! Watch the door!", true, 'Pvt. Akhmedov'); }
  if (said('w3', T * 0.66)) { hcWave(3, HC.wave3); callout("They're coming again! Don't let them reach the wall!", true, 'Sgt. Orlov'); }
  if (said('gu', T - 13)) { // the men from the boats run up the street
    for (let k = 0; k < HC.guards; k++) { const s = addSoldier(false, 'hold', -6 + (k % 4) * 3.6, -207 + Math.floor(k / 4) * 4, { yaw: Math.PI }); s.home.set(-7 + (k % 4) * 4.7, 0, k < 4 ? -264.6 : -272.5); s.found = true; }
    callout("The boats are in! Our men are coming up the street!", true, 'Pvt. Akhmedov'); }
  if (said('kt', T - 5)) { callout('Katyushas! Get down!', true, 'Sgt. Orlov'); katyusha(Array.from({ length: 16 }, (_, k) => V(-28 + (k % 8) * 8 + rand(-2, 2), 0, k < 8 ? rand(-366, -350) : rand(-346, -330)))); }
  if (t >= T) {
    foot.stage = 'won'; foot.stageT = 0; foot.score += GC.scoring.held; mark.on = false; msg('The boats have landed!', 3);
    for (const s of soldiers) if (s.de && s.alive) { s.role = 'flee'; s.crouch = false; }
    callout("Ura! They're running! The bank is ours, brothers!", true, 'Sgt. Orlov');
  }
}
