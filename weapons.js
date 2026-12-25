/* =====================================================================
   YOUR WEAPONS: the M1 Garand rifle and the Thompson submachine gun
   (Q or SWAP switches. The Thompson fires as long as you hold the trigger.)
   ===================================================================== */
const CW = CONFIG.weapons;
const wSpec = () => CW[foot.weapon];
// the Thompson: wooden stock and front grip, a plain barrel, a straight 30-round magazine
const tommyView = new THREE.Group(); tommyView.visible = false; camera.add(tommyView);
const tommyFlash = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: '#ffcf70', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
{
  const wood = lambert('#6a4428'), steel = lambert('#26272a'), glove = lambert('#3e3428'), sleeve = lambert('#5a5a42');
  const add = (geo, mat, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; tommyView.add(m); return m; };
  add(new THREE.BoxGeometry(0.045, 0.085, 0.28), wood, 0, -0.1, 0.12, -0.12);                         // stock
  add(new THREE.BoxGeometry(0.05, 0.055, 0.24), steel, 0, -0.05, -0.1);                               // receiver
  add(new THREE.CylinderGeometry(0.013, 0.013, 0.26, 8).rotateX(Math.PI / 2), steel, 0, -0.045, -0.35); // barrel
  add(new THREE.BoxGeometry(0.04, 0.06, 0.09), wood, 0, -0.09, -0.3);                                 // front grip
  add(new THREE.BoxGeometry(0.03, 0.2, 0.045), steel, 0, -0.16, -0.12, 0.08);                         // the magazine
  add(new THREE.BoxGeometry(0.03, 0.05, 0.04), wood, 0, -0.1, 0.0, 0.3);                              // pistol grip
  add(new THREE.BoxGeometry(0.006, 0.018, 0.008), steel, 0, -0.012, -0.47);                           // front sight
  add(new THREE.BoxGeometry(0.03, 0.02, 0.012), steel, 0, -0.014, -0.01);                             // rear sight
  add(new THREE.BoxGeometry(0.07, 0.06, 0.1), glove, 0.005, -0.12, -0.3);                             // left hand on the grip
  add(new THREE.BoxGeometry(0.07, 0.07, 0.1), glove, 0.012, -0.12, 0.02);                             // right hand
  add(new THREE.BoxGeometry(0.085, 0.085, 0.3), sleeve, -0.03, -0.2, -0.2, 0.7);
  tommyFlash.position.set(0, -0.045, -0.5); tommyFlash.scale.set(0.25, 0.25, 1); tommyFlash.visible = false; tommyView.add(tommyFlash);
}
const TOMMY_HIP = V(0.17, -0.16, -0.3), TOMMY_AIM = V(0, -0.002, -0.15);
// the bazooka (Part 3): a long olive tube on your shoulder, with a grip and a little sight
const bazookaView = new THREE.Group(); bazookaView.visible = false; camera.add(bazookaView);
{
  const tube = lambert('#4d5238'), steel = lambert('#26272a'), glove = lambert('#3e3428');
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); bazookaView.add(m); return m; };
  add(new THREE.CylinderGeometry(0.045, 0.045, 1.4, 12).rotateX(Math.PI / 2), tube, 0, 0, -0.2);
  add(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 12).rotateX(Math.PI / 2), steel, 0, 0, -0.9);  // the flared muzzle
  add(new THREE.CylinderGeometry(0.052, 0.052, 0.18, 12).rotateX(Math.PI / 2), steel, 0, 0, 0.35); // the back end
  add(new THREE.BoxGeometry(0.03, 0.12, 0.05), steel, 0, -0.09, -0.05);                            // grip
  add(new THREE.BoxGeometry(0.05, 0.05, 0.03), steel, -0.06, 0.06, -0.55);                         // the sight frame
  add(new THREE.BoxGeometry(0.07, 0.06, 0.1), glove, 0.01, -0.12, -0.05);
  add(new THREE.BoxGeometry(0.07, 0.06, 0.1), glove, 0.0, -0.07, -0.4);
}
const BAZ_HIP = V(0.26, -0.2, -0.05), BAZ_AIM = V(0.17, -0.13, -0.05);
const WNAME = { tommy: 'Thompson', garand: 'Garand', bazooka: 'Bazooka' };
function gunView() { return foot.weapon === 'tommy' ? tommyView : foot.weapon === 'bazooka' ? bazookaView : rifleView; }
function selectWeapon(w, quiet) { // put away the gun you hold and take up another
  foot.mags[foot.weapon] = { ammo: foot.ammo, spare: foot.spare };
  foot.weapon = w;
  ({ ammo: foot.ammo, spare: foot.spare } = foot.mags[w]);
  foot.swapT = 0.45; foot.fireCool = 0.45; foot.trigger = false; foot.reloadT = 0;
  tommyView.visible = w === 'tommy'; rifleView.visible = w === 'garand'; bazookaView.visible = w === 'bazooka';
  noise(0.08, 'bandpass', 1400, 0.2); if (!quiet) msg({ tommy: 'Thompson submachine gun', garand: 'M1 Garand rifle', bazooka: 'Bazooka' }[w], 1.2);
}
function swapWeapon() {
  if (foot.reloadT > 0 || foot.throwT > 0 || foot.swapT > 0 || foot.carry) return;
  const order = foot.mags.bazooka ? ['garand', 'tommy', 'bazooka'] : ['garand', 'tommy']; // (the bazooka joins in once you have one)
  selectWeapon(order[(order.indexOf(foot.weapon) + 1) % order.length]);
}
fbtn('fbSwap', () => swapWeapon());
addEventListener('keydown', e => { if (e.code === 'KeyQ' && !e.repeat && phase === 'foot') swapWeapon(); });
// holding the trigger (the Thompson keeps firing): mouse button, Space, or the FIRE button
canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0 && foot.locked) foot.trigger = true; });
addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && e.button === 0) foot.trigger = false; });
addEventListener('keydown', e => { if (e.code === 'Space') foot.trigger = true; });
addEventListener('keyup', e => { if (e.code === 'Space') foot.trigger = false; });
$('fbFire').addEventListener('pointerdown', () => { foot.trigger = true; });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('fbFire').addEventListener(ev, () => { foot.trigger = false; });
function sndTommy() { noise(0.07, 'bandpass', 1200, 0.5); noise(0.14, 'lowpass', 600, 0.5); } // a deeper thump than the PPSh
function updateWeapons(dt) {
  foot.swapT -= dt;
  if (foot.trigger && foot.weapon === 'tommy' && phase === 'foot') shoot();
  // the Thompson view follows the same moves as the rifle (aiming, kick, reloading)
  if (foot.weapon === 'tommy') {
    const v = tommyView;
    const lower = foot.reloadT > 0 ? Math.sin(Math.min(1, (wSpec().reload - foot.reloadT) / wSpec().reload) * Math.PI) : foot.throwT > 0 || foot.swapT > 0 ? 0.8 : 0;
    v.position.lerpVectors(TOMMY_HIP, TOMMY_AIM, foot.aim);
    v.position.y += -lower * 0.25 + Math.sin(foot.bobPh) * 0.008 * (1 - foot.aim * 0.7) + rand(-1, 1) * foot.kick * 0.004;
    v.position.z += foot.kick * 0.03; v.rotation.set(foot.kick * 0.035 + lower * 0.5, 0, 0);
  } else if (foot.weapon === 'bazooka') {
    const v = bazookaView, lower = foot.reloadT > 0 ? Math.sin(Math.min(1, (wSpec().reload - foot.reloadT) / wSpec().reload) * Math.PI) : foot.throwT > 0 || foot.swapT > 0 ? 0.8 : 0;
    v.position.lerpVectors(BAZ_HIP, BAZ_AIM, foot.aim);
    v.position.y += -lower * 0.3 + Math.sin(foot.bobPh) * 0.008; v.position.z += foot.kick * 0.04; v.rotation.set(foot.kick * 0.05 + lower * 0.6, 0, 0);
    foot.kick = Math.max(0, foot.kick - dt * 3);
  } else if (foot.swapT > 0) rifleView.position.y -= foot.swapT * 0.5;
  if (phase !== 'foot' || foot.carry) bazookaView.visible = false; else if (foot.weapon === 'bazooka') bazookaView.visible = true;
}
