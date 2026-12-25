/* =====================================================================
   SOLDIERS, REBUILT: smoother, more detailed men with realistic
   proportions. Built the Cozy Game Kit way (rounded capsules and lathe
   shapes baked into one piece per body part), on the same joints as
   before, so walking, kneeling and falling work as they did.
   The capsule helper comes from the Cozy Game Kit: MIT License,
   Copyright (c) 2026 GENERAL009 (see the kit's notice further down).
   ===================================================================== */
const TROOPS = {
  segs: 10,                      // roundness of bodies and limbs (fewer = faster)
  us: { uni: '#5d5a3f', trousers: '#6a6446', web: '#a39770', helm: '#454a33', net: '#2f3424', boot: '#4a3222', glove: '#3a3128', scarf: '#6e6a52' },
  de: { uni: '#5b5f52', trousers: '#565a4e', leather: '#1f1d1a', helm: '#4a4d45', boot: '#1c1b19', can: '#4e5248', bread: '#6a654e' },
  dew: { uni: '#d6dad7', trousers: '#cfd3d0', helm: '#c9cdca' }, // German winter whites
  skins: ['#c99a78', '#a97c5e', '#8a6248', '#e0b090'],
};
const capsuleGeo = (r, len, seg) => CozyKit.capsule(r, len, 4, seg || TROOPS.segs); // a tube with round ends, standing up

/* ---------- One man's body: torso, head and helmet, gear ---------- */
function troopBody(side, skin, C) {
  const S = TROOPS.segs, P = [], de = side !== 'us';
  const lathe = (pts, col, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 0.72) => P.push([tf(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), S + 4), x, y, z, 0, 0, 0, sx, sy, sz), col]);
  // the jacket: wide at the shoulders, in at the waist, a little loose at the hips
  lathe([[0.001, 0.82], [0.175, 0.83], [0.19, 0.92], [0.175, 1.02], [0.19, 1.14], [0.218, 1.27], [0.225, 1.34], [0.19, 1.41], [0.11, 1.45], [0.001, 1.46]], C.uni);
  P.push([tf(new THREE.TorusGeometry(0.075, 0.03, 6, S + 2), 0, 1.445, 0.005, Math.PI / 2, 0, 0, 1, 1, 0.9), de ? C.uni : C.scarf]); // collar (a scarf for the Americans)
  P.push([tf(new THREE.CylinderGeometry(0.05, 0.058, 0.1, S), 0, 1.49, 0.005), skin]);                                                // neck
  // the head: a little longer than wide, with a nose, ears, brows and a chin
  P.push([tf(new THREE.SphereGeometry(0.102, S + 2, S), 0, 1.6, 0.012, 0, 0, 0, 0.93, 1.12, 1.02), skin]);
  P.push([tf(new THREE.ConeGeometry(0.018, 0.045, 5), 0, 1.585, 0.115, -Math.PI / 2 + 0.25, 0, 0), skin]);                            // nose
  for (const s of [-1, 1]) {
    P.push([tf(new THREE.SphereGeometry(0.024, 6, 5), s * 0.095, 1.6, 0.005, 0, 0, 0, 0.45, 1, 0.8), skin]);                         // ears
    P.push([tf(new THREE.SphereGeometry(0.011, 5, 4), s * 0.036, 1.615, 0.096), '#2a2420']);                                         // eyes, small and deep set
    P.push([tf(new THREE.BoxGeometry(0.035, 0.008, 0.012), s * 0.036, 1.632, 0.1, 0, 0, s * -0.12), '#3a2c22']);                      // brows
  }
  P.push([tf(new THREE.SphereGeometry(0.05, 8, 6), 0, 1.525, 0.05, 0, 0, 0, 1, 0.7, 0.9), skin]);                                     // jaw and chin
  if (!de) { // the M1 helmet: a round dome with netting, a chin strap, and the white card sign of the regiment on the side
    P.push([tf(new THREE.SphereGeometry(0.142, S + 4, 7, 0, Math.PI * 2, 0, Math.PI * 0.53), 0, 1.632, 0, 0, 0, 0, 1, 0.84, 1.1), C.helm]);
    P.push([tf(new THREE.CylinderGeometry(0.15, 0.152, 0.014, S + 6), 0, 1.626, 0, 0, 0, 0, 1, 1, 1.1), C.helm]);
    for (let k = 0; k < 6; k++) P.push([tf(new THREE.TorusGeometry(0.135, 0.004, 3, 16, Math.PI), 0, 1.64, 0, 0, k * Math.PI / 6, 0, 1, 0.82, 1.1), C.net]); // the net
    for (const s of [-1, 1]) P.push([tf(new THREE.BoxGeometry(0.008, 0.1, 0.012), s * 0.1, 1.56, 0.02, 0, 0, s * 0.15), C.web]);   // chin strap hanging loose
    for (const s of [-1, 1]) P.push([tf(new THREE.CircleGeometry(0.018, 4), s * 0.142, 1.665, 0, 0, s * Math.PI / 2, 0), '#e8e8e0']);
  } else { // the German helmet: a deeper dome with the flared skirt over the ears and neck
    P.push([tf(new THREE.SphereGeometry(0.14, S + 4, 7, 0, Math.PI * 2, 0, Math.PI * 0.52), 0, 1.63, -0.005, 0, 0, 0, 1, 0.95, 1.1), C.helm]);
    // the skirt flares over the ears and neck but leaves the face open; a short visor at the front
    P.push([tf(new THREE.CylinderGeometry(0.143, 0.185, 0.085, S + 6, 1, true, 1.0, Math.PI * 2 - 2.0), 0, 1.583, -0.012, 0.08, 0, 0, 1, 1, 1.1), C.helm]);
    P.push([tf(new THREE.CylinderGeometry(0.143, 0.162, 0.03, 8, 1, true, -1.05, 2.1), 0, 1.612, -0.008, 0, 0, 0, 1, 1, 1.1), C.helm]);
  }
  // the belt and what hangs on it
  P.push([tf(new THREE.CylinderGeometry(0.185, 0.185, 0.055, S + 4), 0, 0.92, 0, 0, 0, 0, 1, 1, 0.74), de ? C.leather : C.web]);
  if (!de) {
    for (const x of [-0.13, -0.065, 0.065, 0.13]) P.push([tf(capsuleGeo(0.028, 0.05, 6), x, 0.93, 0.13, Math.PI / 2, 0, 0, 1, 1, 0.75), C.web]); // rifle-clip pouches
    for (const s of [-1, 1]) P.push([tf(new THREE.BoxGeometry(0.045, 0.52, 0.016), s * 0.1, 1.18, 0.142, 0.08, 0, s * 0.12), C.web]); // suspenders
    P.push([tf(capsuleGeo(0.055, 0.06, 8), 0.15, 0.86, -0.08, 0, 0, 0, 1, 1, 0.8), '#5a5a40']);                                        // canteen
    P.push([tf(new THREE.BoxGeometry(0.3, 0.26, 0.11), 0, 1.22, -0.18), C.web], [tf(capsuleGeo(0.05, 0.22, 8), 0, 1.38, -0.18, 0, 0, Math.PI / 2), '#5a5a40']); // pack and rolled blanket
    P.push([tf(new THREE.BoxGeometry(0.06, 0.18, 0.04), 0.16, 1.2, 0.12, 0, 0, -0.1), C.web]);                                          // first-aid pouch
  } else {
    for (const s of [-1, 1]) {
      P.push([tf(new THREE.BoxGeometry(0.035, 0.55, 0.014), s * 0.085, 1.18, 0.14, 0.06, 0, s * 0.14), C.leather]);                    // the Y-straps
      for (const k of [0, 1, 2]) P.push([tf(new THREE.BoxGeometry(0.045, 0.07, 0.04), s * (0.06 + k * 0.045), 0.95, 0.135), C.leather]); // three ammo pouches each side
    }
    P.push([tf(new THREE.BoxGeometry(0.2, 0.16, 0.08), 0.13, 0.8, -0.06), C.bread]);                                                   // bread bag
    P.push([tf(new THREE.CylinderGeometry(0.055, 0.055, 0.27, 10), -0.05, 1.05, -0.17, 0.1, 0, 0), C.can], [tf(new THREE.CylinderGeometry(0.058, 0.058, 0.02, 10), -0.05, 1.19, -0.16), C.can]); // gas-mask can
    P.push([tf(capsuleGeo(0.04, 0.08, 6), -0.15, 0.84, -0.05), C.can]);                                                                // canteen
  }
  // the coat tail below the belt (Germans wear it longer)
  lathe([[0.19, de ? 0.7 : 0.78], [0.195, 0.84], [0.185, 0.9]], C.uni, 0, 0, 0, 1, 1, 0.74);
  return mergeColored(P);
}
/* ---------- Arms (with elbows now, so hands reach the rifle), legs and boots ---------- */
const TROOP_ELBOW = 0.3; // upper arm length; the forearm and hand hang below the elbow
const troopUpperArm = (sleeve) => mergeColored([
  [tf(new THREE.SphereGeometry(0.068, 8, 6), 0, -0.02, 0), sleeve],          // shoulder
  [tf(capsuleGeo(0.058, 0.2), 0, -0.15, 0), sleeve],                         // upper arm
  [tf(new THREE.SphereGeometry(0.054, 8, 6), 0, -TROOP_ELBOW, 0), sleeve],   // elbow
]);
const troopForearm = (sleeve, hand) => mergeColored([
  [tf(capsuleGeo(0.05, 0.16), 0, -0.12, 0.004), sleeve],                     // forearm
  [tf(new THREE.CylinderGeometry(0.052, 0.054, 0.04, 8), 0, -0.22, 0), sleeve], // cuff
  [tf(new THREE.SphereGeometry(0.046, 8, 6), 0, -0.28, 0.01, 0, 0, 0, 0.9, 1.15, 1), hand], // hand (gloved for the Americans)
]);
// How a man holds his rifle at the ready: shoulder turn (x, y, z) and elbow bend, worked out so the
// right hand sits on the grip and the left hand under the stock
const TROOP_POSE = { armL: [-1.663, 0.746, 0.702], elbowL: -0.06, armR: [0.131, -0.632, 0.035], elbowR: -1.808, rifle: [0.07, 1.12, 0.2], rifleTilt: -0.15 };
const troopThigh = (col) => mergeColored([[tf(capsuleGeo(0.088, 0.3), 0, -0.2, 0), col], [tf(new THREE.SphereGeometry(0.072, 8, 6), 0, -0.43, 0.01), col]]);
const troopShin = (col, boot, tall) => mergeColored([
  [tf(capsuleGeo(0.066, 0.24), 0, -0.17, 0), col],
  [tf(new THREE.CylinderGeometry(0.068, 0.062, tall ? 0.3 : 0.17, 9), 0, tall ? -0.25 : -0.32, 0), boot],   // boot leg: German jackboots come up to the knee
  [tf(new THREE.SphereGeometry(0.068, 9, 6), 0, -0.415, 0.045, 0, 0, 0, 0.9, 0.5, 1.6), boot],              // the foot
]);
/* ---------- Rifles: the M1 Garand and the German Kar98k ---------- */
const troopRifle = (de) => mergeColored([
  [tf(new THREE.BoxGeometry(0.042, 0.075, 0.3), 0, -0.012, -0.12, 0.08, 0, 0), '#5a3a22'],                     // butt
  [tf(new THREE.BoxGeometry(0.04, 0.05, 0.5), 0, 0.005, 0.24), '#5e3e26'],                                       // stock along the barrel
  [tf(new THREE.BoxGeometry(0.036, 0.04, 0.14), 0, 0.03, 0.06), '#26272a'],                                      // receiver
  [tf(new THREE.CylinderGeometry(0.01, 0.01, de ? 0.66 : 0.6, 6).rotateX(Math.PI / 2), 0, 0.028, de ? 0.5 : 0.46), '#1e1f1c'], // barrel
  de ? [tf(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 5).rotateZ(Math.PI / 2), 0.04, 0.035, 0.08), '#1e1f1c'] // the Kar98's bolt handle
     : [tf(new THREE.BoxGeometry(0.02, 0.03, 0.03), 0, 0.055, 0.02), '#1e1f1c'],                                // the Garand's rear sight
  [tf(new THREE.BoxGeometry(0.01, 0.025, 0.6), 0.024, -0.02, 0.2), '#3a3428'],                                   // sling
]);

/* ---------- Put the new pieces in place of the old ones ---------- */
{
  const U = TROOPS.us, D = TROOPS.de, W = { ...D, ...TROOPS.dew };
  SG.us = { body: TROOPS.skins.map(sk => troopBody('us', sk, U)), arm: troopUpperArm(U.uni), fore: troopForearm(U.uni, U.glove), thigh: troopThigh(U.trousers), shin: troopShin(U.trousers, U.boot, false), rifle: troopRifle(false) };
  SG.de = { body: [troopBody('de', TROOPS.skins[0], D), troopBody('de', TROOPS.skins[3], D)], arm: troopUpperArm(D.uni), fore: troopForearm(D.uni, TROOPS.skins[0]), thigh: troopThigh(D.trousers), shin: troopShin(D.trousers, D.boot, true), rifle: troopRifle(true) };
  SG.dew = { body: [troopBody('de', TROOPS.skins[0], W), troopBody('de', TROOPS.skins[3], W)], arm: troopUpperArm(W.uni), fore: troopForearm(W.uni, '#e8e8e4'), thigh: troopThigh(W.trousers), shin: troopShin(W.trousers, D.boot, true), rifle: troopRifle(true) };
}

/* =====================================================================
   PICTURE QUALITY THAT LOOKS AFTER ITSELF (Cozy Game Kit). It watches the
   frame rate while you play and lowers the sharpness if the device can't
   keep up. The Picture button picks Auto, High, Medium or Low (saved).
   ===================================================================== */
const quality = CozyKit.autoQuality({ renderer, saveAs: 'ww2-bastogne-quality', onChange() { setTimeout(showQuality); } });
const QUALITY_NAMES = { auto: 'Auto', high: 'High', medium: 'Medium', low: 'Low' };
function showQuality() { const t = 'Picture: ' + QUALITY_NAMES[quality.picked] + (quality.picked === 'auto' ? ' (' + quality.level + ')' : ''); $('qualityBtn').textContent = t; $('qualityBtn2').textContent = t; }
function nextQuality() { const order = ['auto', 'high', 'medium', 'low']; quality.pick(order[(order.indexOf(quality.picked) + 1) % 4]); showQuality(); }
$('qualityBtn').onclick = nextQuality; $('qualityBtn2').onclick = nextQuality;
showQuality();
