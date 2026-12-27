/* ---------- Loading the model files, and dressing the soldiers in them ---------- */
const lightShapes = new Map(); // the simple built-in shape for each detailed one: far-off men are drawn with these so phones keep up
function swapGeometry(map) { // put new shapes on everyone already standing on a map
  const fix = o => { if (o.isMesh && map.has(o.geometry)) o.geometry = map.get(o.geometry); };
  scene.traverse(fix); for (const s of soldiers) s.g.traverse(fix); farShapes.clear();
}
function outfit(S, body, parts) { // S = one side's shapes; body = its new bodies; parts = arm, fore, thigh, shin
  if (body.some(b => !b) || ['arm', 'fore', 'thigh', 'shin'].some(k => !parts[k])) throw new Error('parts missing');
  const map = new Map(); S.body.forEach((g, i) => map.set(g, body[i % body.length])); for (const g of body) lightShapes.set(g, S.body[0]);
  S.body = body; for (const k of ['arm', 'fore', 'thigh', 'shin']) { map.set(S[k], parts[k]); lightShapes.set(parts[k], S[k]); S[k] = parts[k]; }
  swapGeometry(map);
}
const forHands = g => { const t = g.clone().rotateY(Math.PI); t.computeBoundingBox(); t.translate(0, 0.075, -0.29 - t.boundingBox.min.z); t.userData.shared = true; return t; }; // turned round and set in a soldier's hands
function arm(S, guns, de, mg) { // give one side its rifles
  const old = [].concat(S.rifle), now = guns.map(forHands), big = mg ? forHands(mg) : null; for (const g of now) lightShapes.set(g, old[0]); if (big) lightShapes.set(big, old[0]);
  S.rifle = now; S.mgGun = big;
  for (const s of soldiers) s.g.traverse(o => { if (o.isMesh && old.includes(o.geometry)) o.geometry = s.role === 'mg' && big ? big : pick(now); });
  farShapes.clear();
}
let hands = null; const handGuns = []; // your own gun and hands
function inHands(view, flash, gun, L, R, tip) { handGuns.push([view, flash, gun, L, R, tip]); fillHands(); }
function fillHands() {
  if (!hands) return;
  for (const [view, flash, gun, L, R] of handGuns.splice(0)) {
    for (const c of view.children) if (c !== flash) c.visible = false;
    for (const [g, p] of [[gun, null], [hands.L, L], [hands.R, R]]) { const m = new THREE.Mesh(g, tColorMat); m.userData.painted = true; m.frustumCulled = false; if (p) m.position.set(...p); view.add(m); }
    gun.computeBoundingBox(); flash.position.set(0, -0.03, gun.boundingBox.min.z - 0.07);
  }
}
function loadModels() {
  const M = MODEL_FILES, loaded = [], notes = [];
  const show = () => { const el = $('modelLine'); if (el) { el.textContent = [loaded.length ? '3D models loaded: ' + loaded.join(', ') : '', ...notes].filter(Boolean).join(' · '); el.classList.remove('hide'); } };
  scene.onBeforeRender = dressLod;
  Promise.all(Object.keys(M).map(k => fetch(k + '.glb').then(r => r.ok ? r.arrayBuffer() : null).then(buf => buf && { k, buf }).catch(() => null))).then(found => {
    found = found.filter(Boolean); if (!found.length) return;
    const tag = document.createElement('script'); tag.src = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js';
    tag.onerror = () => { notes.push("3D models: the loader couldn't be reached"); show(); };
    tag.onload = () => { for (const { k, buf } of found) {
      const bad = e => { console.warn(k, e); notes.push(`${k}.glb: couldn't be read, using the built-in shape`); show(); };
      try { new THREE.GLTFLoader().parse(buf, '', gltf => {
        try { const G = {}; gltf.scene.traverse(o => { if (o.isMesh) { o.geometry.userData.shared = true; G[o.name] = o.geometry; } }); M[k](G, gltf.scene); } catch (e) { bad(e); return; }
        loaded.push(k); show();
      }, bad); } catch (e) { bad(e); }
    } };
    document.head.appendChild(tag);
  });
}
