/* Cozy Game Kit. Drop-in pieces for Three.js games: people, painted views, camera glides,
   automatic picture quality, path finding and a break note.
   Plain JavaScript, no build step. Needs THREE loaded first; works with r128 and newer.
   Parts come from Agent-Office, MIT License, Copyright (c) 2026 GENERAL009. Keep LICENSE.txt with it. */
(function (root) {
'use strict';
const THREE = root.THREE;
if (!THREE) throw new Error('Cozy Game Kit: load three.min.js before cozy-kit.js');

// ===== Settings you can change. A game can also set CozyKit.CONFIG.… before it starts. =====
const CONFIG = {
  deepColors: false,   // r128 only: true gives people richer colors. Use it if your game calls convertSRGBToLinear() on its own colors
  glide: 1.5,          // seconds for a camera glide
  quality: { slow: 45, wait: 6, samples: 90 }, // below this many frames a second, step down; seconds to ignore after loading; frames per check
  breakNote: { after: 45, quiet: 5, text: 'Time for a stretch?' }, // minutes of play, minutes away that count as a break
};
const reducedMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

// ---------- Small helpers ----------
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
// A capsule (r128 has none): a tube with round ends, standing up
function capsule(r, len, cap, seg) {
  if (THREE.CapsuleGeometry) return new THREE.CapsuleGeometry(r, len, cap || 6, seg || 12);
  const pts = [], n = cap || 6;
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0, Math.cos(a) * r), Math.sin(a) * r - len / 2)); }
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0, Math.cos(a) * r), Math.sin(a) * r + len / 2)); }
  return new THREE.LatheGeometry(pts, seg || 12);
}
const ball = (r, a, b) => new THREE.SphereGeometry(r, a || 16, b || 12);
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const dark = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();

// Many small shapes become ONE mesh, colored per corner. That is what keeps a crowd fast on a tablet.
// parts: [geometry, color, position, rotation, scale]
function bake(parts, mat) {
  const pos = [], nor = [], col = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (const [geo, color, p, r, s] of parts) {
    q.setFromEuler(e.set(...(r || [0, 0, 0])));
    m.compose(V3(p || [0, 0, 0]), q, V3(s || [1, 1, 1]));
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(m); c.set(color); if (CONFIG.deepColors && !THREE.SRGBColorSpace) c.convertSRGBToLinear();
    const P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i += 3) { pos.push(P[i], P[i + 1], P[i + 2]); nor.push(N[i], N[i + 1], N[i + 2]); col.push(c.r, c.g, c.b); }
    g.dispose(); geo.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(out, mat); mesh.castShadow = true;
  return mesh;
}

// ---------- People ----------
// look: { skin, hair, roots, style, beard, eyes, glasses, sides, streaks, waves, loose, earrings, smile,
//         wears, cloth, under, pants, shoes }.  Every field is optional.
const HR = 0.25;
const STYLES = ['short', 'side', 'up', 'buzz', 'bald', 'curly', 'long', 'shoulder', 'bun', 'ponytail'];
const MODES = ['idle', 'walk', 'run', 'sit', 'working', 'thinking', 'wave', 'talking', 'watch', 'stretch', 'cheer', 'coffee', 'drums', 'paint', 'read', 'phone', 'sleep'];

function headParts(look) {
  const P = [], c = look.hair, top = look.roots || c, style = look.style;
  const pair = (x, f) => [x, -x].forEach(f);
  P.push([ball(HR, 32, 24), look.skin]);
  pair(HR - 0.005, (x) => P.push([ball(0.055), look.skin, [x, -0.01, 0], null, [0.5, 1, 0.75]]));
  // face
  pair(0.088, (x) => {
    P.push([ball(0.03), '#1a1716', [x, -0.008, HR - 0.022], null, [0.8, 1.12, 0.5]]);
    if (look.eyes) { P.push([new THREE.CircleGeometry(0.017, 14), look.eyes, [x, -0.008, HR - 0.006]]); P.push([new THREE.CircleGeometry(0.009, 10), '#141212', [x, -0.008, HR - 0.0045]]); }
    P.push([ball(0.008, 8, 6), '#ffffff', [x + 0.009, 0.005, HR - 0.004]]);
    P.push([capsule(0.011, 0.045, 4, 8), top, [x, 0.048, HR - 0.018], [0, 0, Math.PI / 2 + (x > 0 ? -0.1 : 0.1)], [0.6, 1, 0.5]]);
    P.push([ball(0.04, 12, 8), mix(look.skin, '#ef8f86', 0.45), [x * 1.53, -0.06, HR - 0.058], [0, x > 0 ? 0.5 : -0.5, 0], [1, 0.65, 0.2]]); // cheeks
    if (look.earrings) P.push([ball(0.014, 10, 8), '#d9b45a', [x * 2.64, -0.105, 0.03], null, [0.8, 1.5, 0.8]]);
    if (look.glasses) P.push([new THREE.TorusGeometry(0.055, 0.009, 8, 22), '#1b1c20', [x, 0.005, HR + 0.012]]);
  });
  if (look.glasses) P.push([new THREE.BoxGeometry(0.07, 0.01, 0.01), '#1b1c20', [0, 0.005, HR + 0.012]]);
  P.push([ball(0.022, 12, 10), dark(look.skin, 0.9), [0, -0.05, HR - 0.002], null, [1, 0.85, 0.8]]);
  const s = look.smile, full = look.beard === 'full';
  P.push([new THREE.TorusGeometry(0.03, 0.0075, 8, 14, Math.PI), '#5a2a24', [0, -0.1 - 0.006 * s, full ? HR + 0.008 : look.beard === 'stubble' ? HR - 0.014 : HR - 0.026], [0, 0, Math.PI], [s, s, 1]]);
  // beard
  if (full || look.beard === 'stubble') P.push([new THREE.SphereGeometry(HR + (full ? 0.01 : 0.005), 28, 12, -Math.PI * 0.15, Math.PI * 1.3, Math.PI * 0.6, Math.PI * 0.32), full ? c : mix(look.skin, c, 0.3), [0, -0.02, full ? 0.012 : 0.004], [0.25, 0, 0]]);
  else if (look.beard) {
    if (look.beard.includes('goatee')) P.push([ball(0.062), c, [0, -0.178, 0.168], [0.6, 0, 0], [1.05, 0.9, 0.55]]);
    if (look.beard.includes('mustache')) pair(0.032, (x) => P.push([capsule(0.017, 0.045, 5, 10), c, [x, -0.083, HR - 0.018], [0, 0, Math.PI / 2 + (x > 0 ? -0.28 : 0.28)]]));
  }
  if (style === 'bald') return P;
  // hair: a cap tilted back so the forehead shows, then the style
  const tight = style === 'buzz';
  P.push([new THREE.SphereGeometry(HR + (tight ? 0.008 : 0.016), 28, 14, 0, Math.PI * 2, 0, Math.PI * (tight ? 0.46 : 0.52)), top, [0, 0.015, -0.005], [-0.38, 0, 0]]);
  const fringe = (x, rz, color) => P.push([ball(0.12, 18, 12), color, [x, 0.168, 0.15], [0, 0, rz], [1.55, 0.48, 0.85]]);
  if (style === 'short') fringe(0, 0, c);
  if (style === 'side') fringe(0.05, -0.35, c);
  if (style === 'up') [-0.09, -0.03, 0.03, 0.09].forEach((x, i) => P.push([ball(0.075, 14, 10), c, [x, 0.215 + (i % 2) * 0.012, 0.1], [-0.55, 0, 0], [0.8, 0.75, 1.5]]));
  if (look.sides) pair(0.222, (x) => P.push([ball(0.1, 14, 10), look.sides, [x, 0.045, 0.02], null, [0.42, 0.9, 1.15]]));
  if (style === 'long' || style === 'shoulder') {
    const drop = style === 'long' ? (look.waves ? 0.15 : 0.08) : 0;
    P.push([capsule(0.2, 0.2 + drop * 2, 8, 18), c, [0, -0.12 - drop, -0.11], null, [1.18, 1, 0.6]]);
    pair(0.205, (x) => {
      const side = Math.sign(x);
      P.push([capsule(0.08, 0.22 + drop * 2), c, [x, -0.1 - drop, 0.02], null, [0.6, 1, 0.9]]);
      if (look.streaks) P.push([capsule(0.04, 0.26 + drop * 2, 4, 10), look.streaks, [x * 1.12, -0.08 - drop, 0.06], null, [0.5, 1, 0.6]]);
      if (look.waves) for (let k = 0; k < (style === 'long' ? 5 : 3); k++) { const out = k % 2 ? 1 : -1; P.push([capsule(0.072 - k * 0.004, 0.09), k % 2 ? c : top, [x + side * 0.012 * out, -0.05 - k * 0.092, 0.06 - k * 0.004], [0, 0, side * out * 0.3], [0.85, 1, 0.8]]); }
    });
    fringe(0.04, 0.3, top);
  }
  if (style === 'bun') { P.push([ball(0.11, 18, 12), c, [0, 0.24, -0.1]]); P.push([ball(0.13, 18, 12), c, [0, 0.2, 0.06], null, [1.5, 0.4, 1]]); }
  if (style === 'ponytail') { P.push([ball(0.065, 14, 10), c, [0, 0.1, -0.245]]); P.push([capsule(0.07, 0.24), c, [0, -0.08, -0.3], [0.35, 0, 0]]); fringe(-0.04, -0.3, c); }
  if (look.loose) pair(0.2, (x) => P.push([capsule(0.014, 0.2, 4, 8), c, [x, -0.02, 0.13], [0, 0, x > 0 ? 0.12 : -0.12]]));
  if (style === 'curly') for (let i = 0; i < 46; i++) {
    const y = 1 - (i / 45) * 1.05, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, x = Math.cos(a) * r, z = Math.sin(a) * r, R = HR + 0.03;
    if (!(z > 0.55 && y < 0.55)) P.push([ball(0.062, 10, 8), c, [x * R, y * R + 0.02, z * R - 0.01]]); // keep the face clear
  }
  return P;
}
function bodyParts(look) {
  const c = look.cloth, shade = mix(dark(c, 0.82), '#888888', 0.12), P = [];
  const line = [[0, -0.09], [0.165, -0.088], [0.182, -0.04], [0.176, 0.06], [0.19, 0.18], [0.215, 0.3], [0.212, 0.37], [0.18, 0.425], [0.1, 0.46], [0, 0.465]].map(([r, y]) => new THREE.Vector2(r, y));
  P.push([new THREE.LatheGeometry(line, 32), c, null, null, [1, 1, 0.78]]);
  P.push([new THREE.CylinderGeometry(0.172, 0.165, 0.09, 28), look.pants, [0, -0.085, 0], null, [1, 1, 0.8]]);
  P.push([new THREE.CylinderGeometry(0.065, 0.075, 0.1, 16), look.skin, [0, 0.47, 0]]);
  const V = (r, color, y, z) => P.push([new THREE.CircleGeometry(r, 3, -Math.PI / 2), color, [0, y || 0.375, z || 0.158], [-0.42, 0, 0]]);
  if (look.wears === 'hoodie') {
    P.push([new THREE.TorusGeometry(0.135, 0.052, 10, 22), c, [0, 0.41, -0.055], [1.25, 0, 0], [1.05, 0.9, 1]]);
    V(0.105, look.under); V(0.045, look.skin, 0.41, 0.161);
    [0.05, -0.05].forEach((x) => P.push([capsule(0.007, 0.11, 4, 6), '#e8e6e0', [x, 0.27, 0.172], [-0.1, 0, 0]]));
    P.push([capsule(0.055, 0.1), shade, [0, 0.07, 0.128], null, [1, 1, 0.35]]);
  } else if (look.wears === 'highneck') P.push([new THREE.CylinderGeometry(0.082, 0.105, 0.1, 22), c, [0, 0.475, 0]]);
  else if (look.wears === 'shirt') {
    V(0.082, look.skin);
    [1, -1].forEach((s) => P.push([new THREE.BoxGeometry(0.05, 0.125, 0.018), shade, [s * 0.07, 0.405, 0.145], [-0.5, s * 0.35, s * 0.55]]));
    [0.27, 0.19, 0.11, 0.03].forEach((y) => P.push([ball(0.009, 8, 6), shade, [0, y, 0.166 - Math.abs(y - 0.27) * 0.09]]));
  } else P.push([new THREE.TorusGeometry(0.105, 0.024, 10, 22), look.under, [0, 0.43, 0], [Math.PI / 2, 0, 0], [1.05, 0.85, 1]]); // T-shirt
  return P;
}
const HAND = [0, -0.43, 0.04];
const PROPS = { // what they hold; right hand unless it says both
  coffee: [[() => new THREE.CylinderGeometry(0.042, 0.05, 0.11, 14), '#f4efe4', [0, -0.43, 0.06], [Math.PI / 2, 0, 0]], [() => new THREE.CylinderGeometry(0.043, 0.043, 0.004, 14), '#4a2f1e', [0, -0.43, 0.116], [Math.PI / 2, 0, 0]]],
  phone: [[() => new THREE.BoxGeometry(0.02, 0.17, 0.08), '#23262c', [0.03, -0.44, 0.05]]],
  paint: [[() => new THREE.CylinderGeometry(0.01, 0.01, 0.26, 8), '#8a5a3a', [0, -0.43, 0.14], [Math.PI / 2, 0, 0]], [() => new THREE.CylinderGeometry(0.018, 0.012, 0.05, 10), '#e8875a', [0, -0.43, 0.28], [Math.PI / 2, 0, 0]]],
  read: [[() => new THREE.BoxGeometry(0.24, 0.27, 0.03), '#b5533f', [0.1, -0.46, 0.05], [-1.25, 0, 0]], [() => new THREE.BoxGeometry(0.22, 0.25, 0.032), '#f4efe2', [0.1, -0.455, 0.052], [-1.25, 0, 0]]],
  drums: [[() => new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8), '#d9b27a', [0, -0.44, 0.18], [Math.PI / 2, 0, 0]]],
};

// Makes a person about 1.75 units tall, feet at y = 0, looking toward +z.
//   const p = CozyKit.person({ hair: '#5a3a22', style: 'curly' });  scene.add(p.group);
//   p.mode = 'walk';  and every frame:  p.update(seconds);
function person(options) {
  const look = Object.assign({ skin: '#e8b48f', hair: '#4a3020', style: 'short', smile: 1, wears: 'tshirt', cloth: '#5f8fb0', under: '#f4f1ec', pants: '#38445a', shoes: '#f2f2f2' }, options || {});
  if (!STYLES.includes(look.style)) look.style = 'short'; // a typo should not break the game
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: look.beard === 'full' || look.beard === 'stubble' ? THREE.DoubleSide : THREE.FrontSide });
  const group = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); group.add(body);
  body.add(bake(bodyParts(look), mat)); head.position.y = 0.72; head.add(bake(headParts(look), mat)); body.add(head);
  const sleeve = look.wears === 'tshirt' ? look.skin : look.cloth;
  const limb = (x, y, parts) => { const g = new THREE.Group(); g.position.set(x, y, 0); g.add(bake(parts, mat)); body.add(g); return g; };
  const arm = (x) => limb(x, 0.33, [[capsule(0.068, 0.12), look.cloth, [0, -0.07, 0]], [capsule(0.06, 0.17), sleeve, [0, -0.25, 0]], [ball(0.066, 14, 12), look.skin, [0, -0.4, 0]]]);
  const leg = (x) => limb(x, -0.14, [[capsule(0.088, 0.34), look.pants, [0, -0.3, 0]], [ball(0.1, 16, 12), look.shoes, [0, -0.6, 0.05], null, [0.95, 0.6, 1.55]]]);
  const aL = arm(0.255), aR = arm(-0.255), lL = leg(0.1), lR = leg(-0.1), held = {}, joints = [aL, aR, lL, lR, head];
  let blend = null;
  const offset = Math.random() * 10; // so nobody moves in step
  function hold(mode) {
    for (const k in held) held[k].forEach((m) => { m.visible = k === mode; });
    if (!PROPS[mode] || held[mode]) return;
    const make = () => bake(PROPS[mode].map(([g, c, p, r]) => [g(), c, p || HAND, r]), mat);
    held[mode] = [make()]; aR.add(held[mode][0]);
    if (mode === 'drums') { held[mode].push(make()); aL.add(held[mode][1]); }
  }
  const me = {
    group, head, look, mode: 'idle', seated: false,
    arms: [aL, aR], // left and right. After update() a game can turn them itself; HAND is where the hand is
    update(t) {
      const before = joints.map((j) => j.rotation.clone()), beforeY = body.position.y;
      const changed = me._pose !== undefined && me._pose !== me.mode, lying = me._pose === 'sleep' || me.mode === 'sleep';
      if (changed) blend = lying ? null : { at: t, from: before, y: beforeY };
      me._pose = me.mode;
      pose(t);
      if (!blend) return;
      const k = ease((t - blend.at) / 0.35); // slide into a new pose instead of jumping
      if (k >= 1 || k < 0) { blend = null; return; }
      const mix = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k; // the short way round
      joints.forEach((j, i) => { const a = blend.from[i], r = j.rotation; r.set(mix(a.x, r.x), mix(a.y, r.y), mix(a.z, r.z)); });
      body.position.y = blend.y + (body.position.y - blend.y) * k;
    },
    dispose() { group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); mat.dispose(); if (group.parent) group.parent.remove(group); },
  };
  function pose(t) {
      const mode = me.mode, walk = mode === 'walk' || mode === 'run', run = mode === 'run', u = t + offset;
      if (me._held !== mode) { hold(mode); me._held = mode; }
      const seated = !walk && (me.seated || mode === 'sit' || mode === 'working');
      const f = run ? 14 : 10, swing = walk ? Math.sin(u * f) * (run ? 0.85 : 0.6) : 0, L = aL.rotation, R = aR.rotation, H = head.rotation;
      if (mode === 'sleep') { // on their back, head toward -x, lying at the height of the group
        body.position.set(0.3, 0.2 + Math.sin(u * 1.1) * 0.01, 0); body.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
        [L, R, H, lL.rotation, lR.rotation].forEach((r) => r.set(0, 0, 0)); return;
      }
      body.rotation.set(0, 0, mode === 'stretch' ? Math.sin(u * 1.4) * 0.09 : 0);
      body.position.set(0, (seated ? 0.62 : 0.8 + (walk ? Math.abs(Math.sin(u * f)) * 0.05 : 0)) + (mode === 'cheer' && !seated ? Math.abs(Math.sin(u * 6)) * 0.14 : 0) + Math.sin(u * 2.1) * 0.008, 0);
      lL.rotation.x = seated ? -1.4 : swing; lR.rotation.x = seated ? -1.4 : -swing;
      L.set(seated ? -0.45 : -swing, 0, 0.06); R.set(seated ? -0.45 : swing, 0, -0.06);
      H.set(0, mode === 'idle' ? Math.sin(u * 0.5) * 0.25 : 0, 0);
      const sip = Math.pow(Math.max(0, Math.sin(u * 0.9)), 6); // now and then a hand goes to the mouth
      switch (mode) {
        case 'working': L.x = -1.1 + Math.sin(u * 18) * 0.12; R.x = -1.1 + Math.sin(u * 18 + 1.7) * 0.12; H.x = 0.12; break;
        case 'thinking': H.z = Math.sin(u * 1.5) * 0.15; R.x = -2.2; R.z = 0.35; break;
        case 'wave': L.x = 0; R.x = Math.PI - 0.1; R.z = -0.35 + Math.sin(u * 10) * 0.3; break;
        case 'talking': R.x = -0.8 + Math.sin(u * 3) * 0.35; H.x = Math.sin(u * 4) * 0.08; H.y = Math.sin(u * 0.8) * 0.3; break;
        case 'watch': H.x = 0.14 + Math.sin(u * 2.4) * 0.07; break;
        case 'stretch': { const k = 0.5 + 0.5 * Math.sin(u * 1.8); L.x = R.x = Math.PI + 0.25 * k; L.z = 0.35 + 0.15 * k; R.z = -L.z; H.x = -0.2 * k; break; }
        case 'cheer': L.x = R.x = Math.PI - 0.1; L.z = 0.5 + Math.sin(u * 9) * 0.2; R.z = -L.z; H.x = -0.12; break;
        case 'coffee': R.x = -0.95 - sip * 1.15; R.z = sip * 0.35; break;
        case 'drums': { const b = u * 9; L.x = -0.95 + Math.sin(b) * 0.38; R.x = -0.95 + Math.sin(b * 2) * 0.24; L.z = 0.06 + Math.sin(b / 4) * 0.3; R.z = -0.06 + Math.sin(b / 4) * 0.25; H.x = 0.1 + Math.sin(b) * 0.1; break; }
        case 'paint': R.x = -1.4 + Math.sin(u * 1.7) * 0.22; R.z = -0.06 + Math.sin(u * 1.1) * 0.25; L.x = -0.6; H.z = Math.sin(u * 0.7) * 0.1; break;
        case 'read': { const turn = Math.pow(Math.max(0, Math.sin(u * 0.5)), 40); L.x = -1.15 - turn * 0.12; R.x = -1.15; L.z = -0.3 - turn * 0.15; R.z = 0.22; H.x = 0.2; H.y = Math.sin(u * 0.9) * 0.05; break; }
        case 'phone': R.x = -2.85; R.z = -0.12; H.z = -0.1; H.x = Math.sin(u * 2.6) * 0.06; L.x = -0.5 + Math.sin(u * 2) * 0.3; break;
        default:
      }
  }
  me.update(0);
  return me;
}

// ---------- Painted views ----------
// The views outside the windows. Each is painted here in layers, all original art:
//   far, mid, near - shapes on a see-through background, closer layers move less behind the glass
//   lights         - what glows after dark
// The sky behind them is a gradient (top, bottom) that hands over to the real night sky.
// The canvas is 2048 x 384 and stands for 18 x 3.4 meters. The middle 60% is what you mostly see.
const VIEW_W = 18, VIEW_H = 3.4;
const W = 2048, H = 384;
const DEFAULT_VIEW = 'forest';

// the same picture every time
function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

function ridge(g, color, base, amp, seed, { rough = 0.35, peaks = 5 } = {}) {
  const r = rng(seed), p = [r() * 6, r() * 6, r() * 6, r() * 6];
  const y = (x) => {
    const u = (x / W) * Math.PI * 2;
    const tri = (v) => Math.abs(((v / Math.PI) % 2 + 2) % 2 - 1); // pointed, not wavy
    return base - amp * (tri(u * peaks / 2 + p[0]) * 0.6 + tri(u * peaks * 0.9 + p[1]) * 0.3 + rough * 0.3 * Math.sin(u * peaks * 4 + p[2]) * 0.4);
  };
  g.fillStyle = color; g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += 6) g.lineTo(x, y(x));
  g.lineTo(W, H); g.fill();
  return y;
}
function hills(g, color, base, amp, seed, waves = 3) {
  const p = rng(seed)() * 6;
  const y = (x) => base - amp * (0.5 + 0.5 * Math.sin((x / W) * Math.PI * 2 * waves + p)) - amp * 0.3 * Math.sin((x / W) * Math.PI * 2 * waves * 2.3 + p * 2);
  g.fillStyle = color; g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += 8) g.lineTo(x, y(x));
  g.lineTo(W, H); g.fill();
  return y;
}
function pine(g, x, y, h, color) {
  g.fillStyle = '#4a3526'; g.fillRect(x - h * 0.025, y - h * 0.12, h * 0.05, h * 0.12);
  g.fillStyle = color;
  for (let k = 0; k < 4; k++) {
    const top = y - h + k * h * 0.2, w = h * (0.13 + k * 0.07);
    g.beginPath(); g.moveTo(x, top); g.lineTo(x + w, top + h * 0.32); g.lineTo(x - w, top + h * 0.32); g.fill();
  }
}
function tree(g, x, y, h, color, light) {
  g.fillStyle = '#5a4030'; g.fillRect(x - h * 0.03, y - h * 0.45, h * 0.06, h * 0.45);
  for (const [dx, dy, r, c] of [[-0.16, -0.55, 0.2, color], [0.17, -0.55, 0.2, color], [0, -0.72, 0.25, color], [-0.05, -0.78, 0.15, light]]) {
    g.fillStyle = c; g.beginPath(); g.arc(x + dx * h, y + dy * h, r * h, 0, 7); g.fill();
  }
}
function cloud(g, x, y, s, color) {
  g.fillStyle = color;
  for (const [dx, dy, r] of [[-1, 0, 0.5], [-0.4, -0.3, 0.65], [0.4, -0.2, 0.55], [1, 0, 0.45]]) { g.beginPath(); g.ellipse(x + dx * s, y + dy * s, r * s * 1.4, r * s * 0.6, 0, 0, 7); g.fill(); }
}
function glow(g, x, y, r, color) {
  const a = g.createRadialGradient(x, y, 0, x, y, r);
  a.addColorStop(0, color); a.addColorStop(1, color.replace(/[\d.]+\)$/, '0)')); // same color, fully clear
  g.fillStyle = a; g.fillRect(x - r, y - r, r * 2, r * 2);
}
function sun(g, x, y, r, color, halo) { glow(g, x, y, r * 5, halo); g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function water(g, y0, top, bottom, sparkle, seed) {
  const a = g.createLinearGradient(0, y0, 0, H); a.addColorStop(0, top); a.addColorStop(1, bottom);
  g.fillStyle = a; g.fillRect(0, y0, W, H - y0);
  const r = rng(seed); g.fillStyle = sparkle;
  for (let i = 0; i < 170; i++) { const y = y0 + 4 + r() ** 1.5 * (H - y0); const w = 10 + (y - y0) * 0.35 * r(); g.fillRect(r() * W, y, w, 1.5 + (y - y0) * 0.008); }
}

const VIEWS = {
  // a clear morning
  mountains: {
    sky: ['#6fb1e6', '#fbe6c8'],
    far(g) {
      sun(g, 420, 120, 20, '#fffbe8', 'rgba(255,240,190,0.55)');
      cloud(g, 900, 90, 42, 'rgba(255,255,255,0.75)'); cloud(g, 1650, 120, 34, 'rgba(255,255,255,0.6)');
      ridge(g, '#a9bfd6', 210, 70, 11, { peaks: 4 });
      const y = ridge(g, '#7f9cbb', 238, 165, 5, { peaks: 6 });
      g.fillStyle = '#ffffff'; // snow only on the high parts
      g.beginPath(); g.moveTo(0, 0);
      for (let x = 0; x <= W; x += 6) g.lineTo(x, y(x));
      g.lineTo(W, 0); g.closePath(); g.save();
      g.globalCompositeOperation = 'source-atop';
      g.beginPath();
      for (let x = 0; x <= W; x += 2) { const t = y(x); if (t < 178) g.rect(x, t - 1, 2.5, (178 - t) * (0.6 + 0.3 * Math.sin(x * 0.11) + 0.1 * Math.sin(x * 0.31))); }
      g.fill(); g.restore();
    },
    mid(g) {
      hills(g, '#6d9a78', 262, 26, 3, 3); hills(g, '#54845f', 288, 22, 8, 4);
      const r = rng(4); for (let i = 0; i < 70; i++) pine(g, r() * W, 286 + r() * 26, 26 + r() * 26, r() > 0.5 ? '#3f6b4e' : '#4b7a59');
    },
    near(g) {
      hills(g, '#7fae5f', 345, 14, 2, 2);
      const r = rng(9); for (let i = 0; i < 12; i++) pine(g, 60 + i * 175 + r() * 60, 372, 95 + r() * 55, i % 2 ? '#2f5a40' : '#386849');
    },
    lights(g) { for (const x of [380, 1240, 1300]) glow(g, x, 285, 14, 'rgba(255,200,110,0.9)'); },
  },
  // a lake with a dock and a fishing boat
  lake: {
    sky: ['#78b4dc', '#f2ead6'],
    far(g) {
      cloud(g, 500, 80, 40, 'rgba(255,255,255,0.8)'); cloud(g, 1350, 105, 48, 'rgba(255,255,255,0.7)');
      ridge(g, '#9db4c4', 205, 60, 21, { peaks: 3 }); hills(g, '#7c9f92', 208, 34, 6, 3);
    },
    mid(g) {
      const r = rng(31); g.fillStyle = '#4c7a5c'; g.fillRect(0, 200, W, 14);
      for (let i = 0; i < 120; i++) pine(g, r() * W, 214, 22 + r() * 26, r() > 0.5 ? '#427053' : '#527f5d');
      water(g, 212, '#a7cbd8', '#3f7f9c', 'rgba(255,255,255,0.35)', 5);
      g.fillStyle = 'rgba(60,100,85,0.25)'; g.fillRect(0, 212, W, 16);
      // fishing boat
      const x = 1290, y = 262;
      g.fillStyle = 'rgba(20,50,65,0.3)'; g.beginPath(); g.ellipse(x, y + 17, 78, 7, 0, 0, 7); g.fill();
      g.fillStyle = '#b5482f'; g.beginPath(); g.moveTo(x - 72, y - 8); g.lineTo(x + 76, y - 12); g.lineTo(x + 56, y + 16); g.lineTo(x - 56, y + 16); g.fill();
      g.fillStyle = '#f5eddc'; g.fillRect(x - 70, y - 11, 145, 5); g.fillRect(x - 24, y - 40, 44, 30);
      g.fillStyle = '#35566b'; g.fillRect(x - 17, y - 34, 30, 14); g.fillStyle = '#b5482f'; g.fillRect(x - 29, y - 46, 54, 7);
      g.strokeStyle = '#4a3a2c'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + 44, y - 12); g.lineTo(x + 104, y - 62); g.stroke();
      g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + 104, y - 62); g.lineTo(x + 112, y + 14); g.stroke();
    },
    near(g) {
      // dock, running out from the shore
      hills(g, '#6f9a5c', 362, 12, 12, 2);
      g.fillStyle = '#8a6242'; g.beginPath(); g.moveTo(560, H); g.lineTo(760, H); g.lineTo(716, 262); g.lineTo(644, 262); g.fill();
      g.strokeStyle = '#6d4b31'; g.lineWidth = 2;
      for (let k = 0; k < 13; k++) { const t = (k / 13) ** 1.5, y = 262 + t * 122, w = 36 + t * 64; g.beginPath(); g.moveTo(680 - w - t * 20, y); g.lineTo(680 + w - t * 20, y); g.stroke(); }
      g.fillStyle = '#5a3d28'; for (const [px, py, h] of [[640, 262, 30], [718, 262, 30], [610, 315, 44], [738, 315, 44]]) g.fillRect(px - 4, py - h * 0.6, 8, h);
      const r = rng(14); g.strokeStyle = '#7d9a4a'; g.lineWidth = 3;
      for (let i = 0; i < 90; i++) { const x = i < 50 ? r() * 420 : 1600 + r() * 448; g.beginPath(); g.moveTo(x, H); g.lineTo(x + (r() - 0.5) * 20, 310 + r() * 40); g.stroke(); }
    },
    lights(g) { glow(g, 1290, 230, 32, 'rgba(255,205,120,0.95)'); glow(g, 718, 246, 34, 'rgba(255,190,100,0.95)'); for (const x of [200, 940, 1720]) glow(g, x, 207, 12, 'rgba(255,205,130,0.9)'); },
  },
  // the city at sunset
  skyline: {
    sky: ['#6a6fb5', '#ffb27a'],
    far(g) {
      sun(g, 1180, 200, 32, '#fff0c4', 'rgba(255,190,110,0.75)');
      for (const [x, y, s] of [[380, 110, 46], [820, 85, 36], [1650, 105, 50]]) cloud(g, x, y, s, 'rgba(255,196,170,0.6)');
      const r = rng(41); g.fillStyle = '#b98396';
      for (let x = 0; x < W; x += 34) g.fillRect(x, 238 - r() * 74, 32, H);
    },
    mid(g) { towers(g, false); },
    near(g) {
      const r = rng(43); // rooftops
      for (let x = -20; x < W; x += 150) { const h = 40 + r() * 32; g.fillStyle = ['#5c3d4c', '#6b4550', '#533848'][Math.floor(r() * 3)]; g.fillRect(x, H - h, 146, h); g.fillStyle = '#7d5560'; g.fillRect(x, H - h, 146, 5); if (r() > 0.5) { g.fillStyle = '#4a3040'; g.fillRect(x + 40, H - h - 24, 26, 24); } }
    },
    lights(g) { towers(g, true); },
  },
  // the Rocky Mountains, big and close, with golden aspens and a river
  rockies: {
    sky: ['#3f86cf', '#d8ecf6'],
    far(g) {
      cloud(g, 300, 70, 44, 'rgba(255,255,255,0.85)'); cloud(g, 1500, 60, 52, 'rgba(255,255,255,0.8)');
      ridge(g, '#9fb4cc', 215, 70, 91, { peaks: 5 });
      // one jagged peak after another: a lit side, a shaded side, snow on top with rock showing through
      for (const [x, y, w] of [[-60, 150, 300], [1980, 142, 300], [300, 134, 300], [1700, 128, 310], [640, 118, 320], [1370, 138, 270], [1030, 104, 350]]) {
        const base = 262, k = (t) => [x + w * t, y + (base - y) * Math.abs(t)];
        g.fillStyle = '#8c98ab'; g.beginPath(); g.moveTo(x, y); for (const t of [-0.2, -0.34, -0.55, -0.7, -1]) { const [px, py] = k(t); g.lineTo(px + (t === -0.34 || t === -0.7 ? 16 : 0), py - (t === -0.34 ? 12 : 0)); } g.lineTo(x + w, base); g.fill();
        g.fillStyle = '#5f6d85'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.24, y + (base - y) * 0.2); g.lineTo(x + w * 0.3, y + (base - y) * 0.36); g.lineTo(x + w * 0.62, y + (base - y) * 0.56); g.lineTo(x + w, base); g.lineTo(x + w * 0.12, base); g.lineTo(x - w * 0.06, y + (base - y) * 0.55); g.lineTo(x + w * 0.07, y + (base - y) * 0.3); g.fill();
        const h = (base - y) * 0.42; // snow
        g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x, y - 1); g.lineTo(x + w * 0.24, y + h * 0.48); g.lineTo(x + w * 0.27, y + h * 0.8); g.lineTo(x + w * 0.17, y + h * 0.62); g.lineTo(x + w * 0.11, y + h * 1.1); g.lineTo(x + w * 0.03, y + h * 0.7); g.lineTo(x - w * 0.07, y + h * 1.2); g.lineTo(x - w * 0.13, y + h * 0.72); g.lineTo(x - w * 0.25, y + h); g.lineTo(x - w * 0.23, y + h * 0.55); g.fill();
        g.fillStyle = 'rgba(120,145,185,0.45)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.24, y + h * 0.48); g.lineTo(x + w * 0.27, y + h * 0.8); g.lineTo(x + w * 0.17, y + h * 0.62); g.lineTo(x + w * 0.11, y + h * 1.1); g.lineTo(x + w * 0.05, y + h * 0.6); g.fill();
      }
    },
    mid(g) {
      hills(g, '#4d6f63', 262, 24, 92, 3);
      const r = rng(93);
      for (let i = 0; i < 150; i++) pine(g, r() * W, 262 + r() * 26, 26 + r() * 24, r() > 0.5 ? '#35594c' : '#42695a');
      for (let i = 0; i < 34; i++) tree(g, r() * W, 288 + r() * 10, 26 + r() * 18, '#e0a52e', '#f3c955'); // aspens
      hills(g, '#8fa65a', 302, 10, 94, 2);
      g.fillStyle = '#6fb0c8'; g.beginPath(); g.moveTo(900, 296); g.bezierCurveTo(1120, 306, 820, 322, 1010, 340); g.bezierCurveTo(1110, 352, 1060, 370, 1040, H); g.lineTo(1300, H); g.bezierCurveTo(1290, 350, 1180, 344, 1110, 330); g.bezierCurveTo(1010, 314, 1190, 306, 940, 295); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { const y = 318 + i * 4.6; g.beginPath(); g.moveTo(1010 + i * 8, y); g.lineTo(1050 + i * 9, y); g.stroke(); }
    },
    near(g) {
      hills(g, '#6f8f45', 368, 10, 95, 3);
      const r = rng(96);
      for (const x of [70, 330, 610, 1480, 1730, 1990]) pine(g, x, 382, 150 + r() * 70, r() > 0.5 ? '#234a3a' : '#2c5743');
      for (const x of [205, 1610]) tree(g, x, 382, 80, '#d99a24', '#f0c24a');
      for (let i = 0; i < 9; i++) { g.fillStyle = '#7d8590'; g.beginPath(); g.ellipse(760 + r() * 620, 374, 18 + r() * 22, 9 + r() * 6, 0, 0, 7); g.fill(); }
    },
    lights(g) { glow(g, 1560, 292, 26, 'rgba(255,195,105,0.95)'); for (const x of [420, 1545, 1580]) glow(g, x, 291, 11, 'rgba(255,215,140,0.95)'); }, // a cabin
  },
  // a wide sandy beach with rolling surf
  beach: {
    sky: ['#58aee6', '#fdf0d8'],
    far(g) {
      sun(g, 1420, 96, 24, '#fffbe6', 'rgba(255,244,200,0.7)');
      cloud(g, 420, 84, 44, 'rgba(255,255,255,0.9)'); cloud(g, 980, 60, 32, 'rgba(255,255,255,0.75)');
      water(g, 186, '#3f9fc4', '#35a9bd', 'rgba(255,255,255,0.35)', 101);
      g.fillStyle = '#7fa79a'; g.beginPath(); g.moveTo(1640, 190); g.quadraticCurveTo(1800, 138, W, 146); g.lineTo(W, 190); g.fill(); // headland
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(640, 184); g.lineTo(640, 140); g.lineTo(668, 184); g.fill();
    },
    mid(g) {
      const wave = (y, a, seed, c) => hills(g, c, y, a, seed, 5);
      wave(222, 5, 102, 'rgba(255,255,255,0.75)'); wave(228, 5, 102, '#4fb7c2'); wave(246, 7, 103, '#ffffff'); wave(256, 7, 103, '#7fd0cf');
      wave(270, 9, 104, '#ffffff'); wave(276, 9, 104, '#d9bd8b'); wave(286, 9, 104, '#f0dcae');
      const r = rng(105);
      for (const [x, c, s] of [[380, '#e8705a', 1], [860, '#f0b63f', 1.15], [1290, '#4f9fc4', 1], [1700, '#e07fa0', 1.1]]) { // umbrellas and towels
        const y = 336 + (x % 3) * 5; g.fillStyle = 'rgba(120,90,50,0.22)'; g.beginPath(); g.ellipse(x + 16, y + 2, 56 * s, 8, 0, 0, 7); g.fill();
        g.fillStyle = c; g.fillRect(x + 20, y - 4, 56 * s, 9); g.fillStyle = '#ffffff'; for (let k = 0; k < 4; k++) g.fillRect(x + 26 + k * 13 * s, y - 4, 5, 9);
        g.fillStyle = '#f5efe2'; g.fillRect(x - 2, y - 74 * s, 4, 76 * s);
        for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#fffaf0' : c; g.beginPath(); g.moveTo(x, y - 92 * s); g.lineTo(x + (-48 + k * 16) * s, y - 60 * s); g.lineTo(x + (-32 + k * 16) * s, y - 60 * s); g.fill(); }
      }
      g.fillStyle = '#c9a870'; for (let i = 0; i < 200; i++) g.fillRect(r() * W, 300 + r() * 80, 3, 1.5);
      g.strokeStyle = '#5a6a74'; g.lineWidth = 2; for (const [x, y] of [[560, 120], [600, 136], [1120, 112]]) { g.beginPath(); g.arc(x - 7, y, 7, Math.PI, 0); g.arc(x + 7, y, 7, Math.PI, 0); g.stroke(); } // gulls
    },
    near(g) {
      hills(g, '#e8cf9a', 370, 12, 106, 2);
      const r = rng(107); g.lineWidth = 3;
      for (let i = 0; i < 130; i++) { const x = i % 2 ? r() * 330 : 1720 + r() * 328; g.strokeStyle = i % 3 ? '#93a85f' : '#b5b76a'; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + 4, 345, x + (r() - 0.4) * 40, 306 + r() * 36); g.stroke(); }
      g.fillStyle = '#e8806a'; g.save(); g.translate(1130, 372); g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, q = k % 2 ? 5 : 12; g.lineTo(Math.sin(a) * q, Math.cos(a) * q * 0.6); } g.fill(); g.restore(); // starfish
    },
    lights(g) { glow(g, 1080, 330, 46, 'rgba(255,165,75,0.95)'); glow(g, 650, 178, 16, 'rgba(255,225,160,0.95)'); for (const x of [1860, 1930, 1990]) glow(g, x, 164, 11, 'rgba(255,215,140,0.9)'); }, // a beach fire
  },
  // a ball field at golden hour
  ballpark: {
    sky: ['#79aee0', '#ffd293'],
    far(g) {
      sun(g, 1560, 150, 28, '#fff4cf', 'rgba(255,214,130,0.75)');
      cloud(g, 620, 95, 44, 'rgba(255,240,215,0.8)'); cloud(g, 1130, 70, 32, 'rgba(255,240,215,0.7)');
      hills(g, '#a8b98a', 218, 26, 51, 3);
      const r = rng(52); for (let i = 0; i < 60; i++) tree(g, r() * W, 226, 34 + r() * 26, r() > 0.5 ? '#7f9a58' : '#8ea35c', '#b3b866');
    },
    mid(g) {
      const a = g.createLinearGradient(0, 226, 0, H); a.addColorStop(0, '#a9bb58'); a.addColorStop(1, '#6d9a45'); // grass
      g.fillStyle = a; g.fillRect(0, 226, W, H);
      g.save(); g.beginPath(); g.rect(0, 238, W, H); g.clip(); g.fillStyle = 'rgba(255,255,200,0.13)'; // mowing stripes
      for (let k = -14; k < 15; k += 2) { g.beginPath(); g.moveTo(1024 + k * 46, 238); g.lineTo(1024 + (k + 1) * 46, 238); g.lineTo(1024 + (k + 1) * 190, H); g.lineTo(1024 + k * 190, H); g.fill(); }
      g.restore();
      g.fillStyle = '#3f6b4a'; g.fillRect(0, 220, W, 20); g.fillStyle = '#e8c54a'; g.fillRect(0, 218, W, 3); // outfield fence
      for (const x of [260, 1780]) { g.fillStyle = '#e8c54a'; g.fillRect(x, 120, 4, 104); }
      for (const x of [120, 700, 1360, 1930]) { g.fillStyle = '#6b6f72'; g.fillRect(x, 96, 6, 130); g.fillStyle = '#d9dcdc'; g.fillRect(x - 24, 84, 54, 22); } // light towers
      // infield: dirt, grass diamond, bases, chalk lines, mound
      g.fillStyle = '#c98a55'; g.beginPath(); g.ellipse(1024, 330, 400, 66, 0, 0, 7); g.fill();
      g.fillStyle = '#86ab4b'; g.beginPath(); g.moveTo(1024, 280); g.lineTo(1290, 326); g.lineTo(1024, 374); g.lineTo(758, 326); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(300, 240); g.lineTo(1024, 380); g.lineTo(1748, 240); g.stroke();
      g.fillStyle = '#c98a55'; g.beginPath(); g.ellipse(1024, 325, 46, 9, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; for (const [x, y] of [[1024, 281], [1284, 326], [764, 326]]) g.fillRect(x - 9, y - 3, 18, 6);
      g.fillRect(1014, 321, 20, 4);
    },
    near(g) { // backstop fence and bleacher rail
      g.fillStyle = '#7a5a3a'; g.fillRect(0, 366, W, 18);
      g.fillStyle = '#a57b4c'; g.fillRect(0, 362, W, 6);
    },
    lights(g) { for (const x of [123, 703, 1363, 1933]) { glow(g, x, 95, 90, 'rgba(255,250,225,0.95)'); g.fillStyle = '#ffffff'; g.fillRect(x - 24, 86, 54, 18); } const a = g.createLinearGradient(0, 240, 0, H); a.addColorStop(0, 'rgba(120,150,70,0.5)'); a.addColorStop(1, 'rgba(90,130,60,0.35)'); g.fillStyle = a; g.fillRect(0, 240, W, H); },
  },
  ocean: {
    sky: ['#4f9fdf', '#e4f3f5'],
    far(g) {
      cloud(g, 340, 90, 46, 'rgba(255,255,255,0.9)'); cloud(g, 1120, 70, 38, 'rgba(255,255,255,0.8)'); cloud(g, 1740, 110, 52, 'rgba(255,255,255,0.85)');
      water(g, 196, '#5fa9c9', '#2f7fae', 'rgba(255,255,255,0.3)', 61);
      for (const [x, s] of [[700, 1], [1500, 0.7]]) { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x, 194); g.lineTo(x, 194 - 52 * s); g.lineTo(x + 32 * s, 194); g.fill(); g.fillStyle = '#c0574b'; g.fillRect(x - 14 * s, 195, 50 * s, 6 * s); }
    },
    mid(g) {
      water(g, 262, '#3f95b8', '#5cc0c4', 'rgba(255,255,255,0.5)', 62);
      hills(g, '#f7fbf8', 322, 9, 63, 5); hills(g, '#ecd9ac', 330, 9, 63, 5);
    },
    near(g) {
      hills(g, '#e2c78f', 360, 14, 65, 2);
      const r = rng(66); g.strokeStyle = '#8fa35c'; g.lineWidth = 3;
      for (let i = 0; i < 110; i++) { const x = Math.floor(r() * 7) * 300 + r() * 110; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + 4, 345, x + (r() - 0.4) * 34, 316 + r() * 30); g.stroke(); }
    },
    lights(g) { for (const x of [700, 1500]) glow(g, x + 8, 188, 22, 'rgba(255,220,150,0.95)'); },
  },
  forest: {
    sky: ['#9cc9d8', '#eef3dc'],
    far(g) {
      sun(g, 1500, 110, 22, '#fffbe2', 'rgba(255,250,205,0.6)');
      hills(g, '#a9c6ae', 200, 30, 71, 3);
      const r = rng(72); for (let i = 0; i < 90; i++) pine(g, r() * W, 236, 60 + r() * 50, r() > 0.5 ? '#8fb39a' : '#9cbda3');
      g.fillStyle = '#9cbda3'; g.fillRect(0, 230, W, H);
    },
    mid(g) {
      hills(g, '#6f9c63', 290, 14, 73, 3);
      const r = rng(74); for (let i = 0; i < 46; i++) (r() > 0.35 ? pine(g, r() * W, 300 + r() * 12, 110 + r() * 60, r() > 0.5 ? '#4d7d58' : '#5b8b60') : tree(g, r() * W, 306, 90 + r() * 40, '#7da356', '#a3bf66'));
      // wildflower meadow in front of the trees
      hills(g, '#9dbb62', 296, 8, 78, 2); hills(g, '#89ad55', 318, 8, 79, 3);
      const f = rng(80);
      for (let i = 0; i < 620; i++) { const y = 292 + f() ** 1.4 * 80; g.fillStyle = ['#f3c84b', '#fbf6ea', '#d9795a', '#a98bd0', '#e79ab5'][i % 5]; g.beginPath(); g.ellipse(f() * W, y, 2 + (y - 292) * 0.05, 1.7 + (y - 292) * 0.04, 0, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(214,190,140,0.95)'; g.lineWidth = 10; g.beginPath(); g.moveTo(980, H); g.bezierCurveTo(1060, 340, 900, 325, 1010, 294); g.stroke(); // path
    },
    near(g) {
      hills(g, '#5b8a4a', 364, 12, 75, 3);
      const r = rng(76); for (const x of [90, 420, 1380, 1700, 1960]) pine(g, x, 380, 210 + r() * 50, '#2f5d42');
      for (let i = 0; i < 70; i++) { g.fillStyle = ['#e9c46a', '#f1ece0', '#d9795a'][i % 3]; g.beginPath(); g.arc(r() * W, 366 + r() * 16, 3, 0, 7); g.fill(); }
    },
    lights(g) { const r = rng(77); for (let i = 0; i < 40; i++) glow(g, r() * W, 230 + r() * 120, 7, 'rgba(230,255,140,0.95)'); }, // fireflies
  },
  desert: {
    sky: ['#7a6cae', '#ff9f6b'],
    far(g) {
      sun(g, 800, 196, 36, '#ffeab0', 'rgba(255,170,90,0.75)');
      cloud(g, 1400, 95, 50, 'rgba(255,180,160,0.55)'); cloud(g, 300, 80, 36, 'rgba(255,180,160,0.5)');
      g.fillStyle = '#b8708a'; // mesas
      for (const [x, w, y] of [[60, 260, 176], [1120, 330, 164], [1620, 200, 184]]) { g.beginPath(); g.moveTo(x - 50, 250); g.lineTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w + 60, 250); g.fill(); }
      g.fillRect(0, 228, W, H);
    },
    mid(g) {
      hills(g, '#d07f58', 276, 22, 81, 3); hills(g, '#c06f4d', 308, 18, 82, 2);
      const r = rng(83); for (let i = 0; i < 12; i++) cactus(g, r() * W, 306 + r() * 10, 44 + r() * 34, '#5c6f52');
    },
    near(g) {
      hills(g, '#a85a42', 360, 14, 84, 3);
      for (const [x, h] of [[180, 170], [940, 120], [1840, 190]]) cactus(g, x, 378, h, '#3f5a45');
    },
    lights(g) { glow(g, 1240, 292, 40, 'rgba(255,150,70,0.95)'); for (const x of [500, 1700]) glow(g, x, 286, 12, 'rgba(255,200,120,0.9)'); }, // campfire
  },
};

function cactus(g, x, y, h, color) {
  g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = h * 0.14;
  g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h);
  g.moveTo(x, y - h * 0.42); g.lineTo(x - h * 0.24, y - h * 0.42); g.lineTo(x - h * 0.24, y - h * 0.74);
  g.moveTo(x, y - h * 0.3); g.lineTo(x + h * 0.22, y - h * 0.3); g.lineTo(x + h * 0.22, y - h * 0.58); g.stroke();
}
// the same towers twice: once as buildings, once as only their lit windows
function towers(g, lit) {
  const r = rng(42);
  for (let x = -10; x < W; ) {
    const w = 46 + r() * 58, h = 90 + r() ** 1.4 * 170, y = 330 - h, c = ['#6f4a68', '#7d5270', '#5f4263', '#8a5a6e'][Math.floor(r() * 4)], cap = r();
    if (!lit) {
      g.fillStyle = c; g.fillRect(x, y, w, H);
      g.fillStyle = 'rgba(255,190,140,0.35)'; g.fillRect(x + w - 5, y, 5, H);
      g.fillStyle = c; if (cap > 0.75) { g.fillRect(x + w * 0.3, y - 16, w * 0.4, 16); g.fillRect(x + w * 0.48, y - 44, 3, 30); }
    }
    for (let wy = y + 9; wy < H - 20; wy += 13) for (let wx = x + 7; wx < x + w - 9; wx += 11) {
      const on = r(); if (on < 0.45) continue;
      g.fillStyle = lit ? (on > 0.8 ? 'rgba(255,235,190,0.95)' : 'rgba(255,200,120,0.85)') : on > 0.75 ? 'rgba(255,220,160,0.85)' : 'rgba(255,205,170,0.28)';
      g.fillRect(wx, wy, 5, 7);
    }
    x += w + 3;
  }
}

function paintLayer(V, layer) { const c = document.createElement('canvas'); c.width = W; c.height = H; V[layer](c.getContext('2d')); return c; }

// A painted view as a 3D object. Flat, for behind a window, or bent around the player as a backdrop.
//   const v = CozyKit.view('beach', { renderer, width: 12, night: 0 });  scene.add(v.group);
//   every frame, so near layers slide more than far ones:  v.update(camera);
function view(name, o) {
  o = Object.assign({ width: 12, bend: 0, night: 0, depth: 1.2, parallax: 1 }, o || {});
  const V = VIEWS[name] || VIEWS[DEFAULT_VIEW], group = new THREE.Group(), w = o.width, h = o.height || w * VIEW_H / VIEW_W, layers = [];
  const texture = (canvas) => {
    const t = new THREE.CanvasTexture(canvas);
    if ('colorSpace' in t) t.colorSpace = 'srgb'; else if (o.renderer) t.encoding = o.renderer.outputEncoding;
    t.wrapS = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t;
  };
  const shape = (r) => { // bend: how much of a circle it covers, 0 = flat
    if (!o.bend) return new THREE.PlaneGeometry(w, h);
    const a = Math.PI * 2 * o.bend, g = new THREE.CylinderGeometry(r, r, h, 48, 1, true, Math.PI - a / 2, a); g.scale(-1, 1, 1); return g; // seen from inside, looking toward -z
  };
  const sky = document.createElement('canvas'); sky.width = 4; sky.height = 256;
  const add = (canvas, k, extra) => {
    const m = new THREE.Mesh(shape(w / (Math.PI * 2 * (o.bend || 1)) - k * o.depth * 0.3), new THREE.MeshBasicMaterial(Object.assign({ map: texture(canvas), transparent: k > 0, depthWrite: false, fog: false, toneMapped: false }, extra)));
    m.renderOrder = -20 + layers.length; if (!o.bend) m.position.z = k * o.depth / 3; group.add(m); layers.push({ m, k }); return m;
  };
  const skyMesh = add(sky, 0), pics = ['far', 'mid', 'near'].map((l, i) => add(paintLayer(V, l), i + 1));
  const lights = add(paintLayer(V, 'lights'), 2, { blending: THREE.AdditiveBlending }); lights.renderOrder = -10;
  const me = {
    group,
    setNight(k) { // 0 = day, 1 = night; anything between is dusk
      k = Math.min(1, Math.max(0, k));
      const g = sky.getContext('2d'), a = g.createLinearGradient(0, 0, 0, 160);
      a.addColorStop(0, mix(V.sky[0], '#0b1230', k)); a.addColorStop(1, mix(V.sky[1], '#28365f', k));
      g.fillStyle = a; g.fillRect(0, 0, 4, 256); skyMesh.material.map.needsUpdate = true;
      const c = new THREE.Color('#ffffff').lerp(new THREE.Color('#39456f'), k); pics.forEach((p) => p.material.color.copy(c));
      lights.material.opacity = k; lights.visible = k > 0.01;
    },
    update(camera) {
      if (o.bend) return;
      const p = group.worldToLocal(camera.getWorldPosition(new THREE.Vector3()));
      for (const { m, k } of layers) if (k) m.position.x = Math.max(-w * 0.04, Math.min(w * 0.04, p.x * 0.02 * (3 - k) * o.parallax)); // far layers follow you
    },
    dispose() { layers.forEach(({ m }) => { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); }); if (group.parent) group.parent.remove(group); },
  };
  me.setNight(o.night);
  return me;
}

// ---------- Camera glide ----------
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2); // slow at both ends
//   const cam = CozyKit.glide(camera);  cam.go([x,y,z], [lookX,lookY,lookZ], fov);  every frame:  cam.update(dt);
function glide(camera) {
  const a = { p: new THREE.Vector3(), l: new THREE.Vector3(), f: 0 }, b = { p: new THREE.Vector3(), l: new THREE.Vector3(), f: 0 }, look = new THREE.Vector3();
  camera.getWorldDirection(look).multiplyScalar(5).add(camera.position);
  let k = 1, secs = CONFIG.glide, done = null;
  return {
    look, get moving() { return k < 1; },
    go(pos, to, fov, onDone) {
      a.p.copy(camera.position); a.l.copy(look); a.f = camera.fov; b.p.copy(V3(pos)); b.l.copy(V3(to)); b.f = fov || camera.fov;
      secs = reducedMotion() ? 0.001 : CONFIG.glide; k = 0; done = onDone;
    },
    update(dt) {
      if (k >= 1) return;
      k = Math.min(1, k + dt / secs); const e = ease(k);
      camera.position.lerpVectors(a.p, b.p, e); look.lerpVectors(a.l, b.l, e); camera.fov = a.f + (b.f - a.f) * e;
      camera.updateProjectionMatrix(); camera.lookAt(look);
      if (k >= 1 && done) { const f = done; done = null; f(); }
    },
  };
}

// ---------- Picture quality that looks after itself ----------
// Starts at 'high' and steps DOWN when the device can not keep up. If even 'low' is no faster, the quality was not
// the problem (a tablet saving power, for example), so it goes back to 'high' once and stays there: no flicker.
//   const q = CozyKit.autoQuality({ renderer, saveAs: 'mygame-quality', onChange(level) { … } });  every frame:  q.update(dt);
function autoQuality(o) {
  const LEVELS = ['high', 'medium', 'low'], times = [];
  const read = () => { try { return localStorage.getItem(o.saveAs); } catch (e) { return null; } };
  let picked = o.saveAs && LEVELS.includes(read()) ? read() : 'auto', level = picked === 'auto' ? 'high' : picked, wait = CONFIG.quality.wait, before = 0, settled = false;
  const apply = () => {
    o.renderer.setPixelRatio(Math.min(root.devicePixelRatio || 1, { high: 2, medium: 1.5, low: 1 }[level]));
    if (level === 'low' && o.renderer.shadowMap.enabled) { o.renderer.shadowMap.autoUpdate = false; } else { o.renderer.shadowMap.autoUpdate = true; }
    o.renderer.shadowMap.needsUpdate = true; if (o.onChange) o.onChange(level);
  };
  apply();
  return {
    get level() { return level; }, get picked() { return picked; },
    pick(p) { // 'auto', 'high', 'medium' or 'low', for a settings button
      picked = LEVELS.includes(p) ? p : 'auto'; level = picked === 'auto' ? 'high' : picked; wait = 2; times.length = 0; before = 0; settled = false;
      try { if (o.saveAs) localStorage.setItem(o.saveAs, picked); } catch (e) { /* private window */ } apply();
    },
    update(dt) {
      if (picked !== 'auto' || settled || document.hidden) return;
      if (dt > 0.5) { times.length = 0; return; } // came back from another tab
      if ((wait -= dt) > 0) return; // loading is always slow
      times.push(dt); if (times.length < CONFIG.quality.samples) return;
      const usual = times.slice().sort((x, y) => x - y)[times.length >> 1]; times.length = 0; // the middle one, so one hiccup does not count
      if (level === 'low') { settled = true; if (usual > before * 0.9) { level = 'high'; apply(); } return; }
      if (1 / usual < CONFIG.quality.slow) { if (level === 'high') before = usual; level = LEVELS[LEVELS.indexOf(level) + 1]; wait = 2; apply(); }
    },
  };
}

// ---------- "Time for a stretch?" ----------
// Shows a small note after a long stretch of play. Time away from the game counts as a break.
//   const rest = CozyKit.breakNote({ saveAs: 'mygame-rest' });  every frame while really playing:  rest.playing();
function countPlay(before, now, after, quiet) { // the sums on their own, so they can be tested; all in milliseconds
  const on = before && now >= before.last && now - before.last < quiet, next = { from: on ? before.from : now, last: now };
  return { next, due: now - next.from >= after };
}
function breakNote(o) {
  const MIN = 60000, key = o.saveAs, load = () => { try { const s = JSON.parse(localStorage.getItem(key)); return s && typeof s === 'object' ? s : {}; } catch (e) { return {}; } };
  const save = (s) => { try { localStorage.setItem(key, JSON.stringify(s)); } catch (e) { /* private window */ } };
  let s = load(), checked = 0, el = null;
  if (!Number.isFinite(s.from) || !Number.isFinite(s.last)) s = { off: !!s.off };
  const hide = () => { if (el) el.remove(); el = null; };
  const me = {
    get off() { return !!s.off; }, setOff(v) { s.off = !!v; save(s); if (v) hide(); }, hide,
    show() {
      if (el) return;
      el = document.createElement('div'); el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);width:max-content;box-sizing:border-box;max-width:min(92vw,380px);background:#fff6e6;color:#4a3324;border-radius:14px;padding:12px 14px;box-shadow:0 8px 28px rgba(0,0,0,.3);font:600 16px system-ui,sans-serif;z-index:9999;text-align:center';
      const p = document.createElement('div'); p.textContent = o.text || CONFIG.breakNote.text; p.style.marginBottom = '8px'; el.append(p);
      const button = (label, bg, color, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.style.cssText = `min-height:44px;padding:0 16px;margin:0 4px;border:0;border-radius:10px;font:inherit;background:${bg};color:${color}`; b.onclick = f; el.append(b); };
      button('OK', '#a9572b', '#fff', hide); button("Don't show again", 'transparent', '#7a4a2a', () => me.setOff(true));
      document.body.append(el);
    },
    playing(now) {
      now = now || Date.now(); if (s.off || (now - checked < 5000 && now >= checked)) return; checked = now;
      const r = countPlay(Number.isFinite(s.last) ? s : null, now, CONFIG.breakNote.after * MIN, CONFIG.breakNote.quiet * MIN);
      s = r.due ? { from: now, last: now } : r.next; save(s); if (r.due) me.show();
    },
  };
  return me;
}

// ---------- Finding a way around things ----------
// Grid path (A*): 8 directions, never cuts a corner. isFree(x, z) says if a cell can be walked on.
//   CozyKit.findPath(isFree, 40, [2, 3], [30, 12])  gives a list of cells, without the start.
//   A goal that can't be reached gives the way to the closest point instead.
const DIRS = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
];
const far = (a, b) => {
  const dx = Math.abs(a[0] - b[0]), dz = Math.abs(a[1] - b[1]);
  return dx + dz + (Math.SQRT2 - 2) * Math.min(dx, dz);
};

function findPath(isFree, width, start, goal) {
  const key = (x, z) => (z + 1) * (width + 2) + x + 1;
  let s = [Math.round(start[0]), Math.round(start[1])];
  // sitting on a seat: first step off it to a free neighbor
  let first = [];
  if (!isFree(...s)) {
    const n = DIRS.map(([dx, dz]) => [s[0] + dx, s[1] + dz]).find((c) => isFree(...c));
    if (n) { s = n; first = [n]; }
  }
  if (s[0] === goal[0] && s[1] === goal[1]) return [goal];
  const open = [{ c: s, f: far(s, goal) }];
  const g = new Map([[key(...s), 0]]);
  const came = new Map();
  const closed = new Set();
  let best = s, bestH = far(s, goal);

  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const { c } = open.splice(bi, 1)[0];
    const ck = key(...c);
    if (closed.has(ck)) continue;
    const hc = far(c, goal);
    if (hc < bestH) { best = c; bestH = hc; }
    if (c[0] === goal[0] && c[1] === goal[1]) return [...first, ...trace(came, c, key)];
    closed.add(ck);
    for (const [dx, dz, cost] of DIRS) {
      const n = [c[0] + dx, c[1] + dz];
      const isGoal = n[0] === goal[0] && n[1] === goal[1];
      if (!isFree(...n) && !isGoal) continue;
      if (dx && dz && (!isFree(c[0] + dx, c[1]) || !isFree(c[0], c[1] + dz))) continue;
      const nk = key(...n);
      const ng = g.get(ck) + cost;
      if (ng < (g.get(nk) ?? Infinity)) {
        g.set(nk, ng);
        came.set(nk, c);
        open.push({ c: n, f: ng + far(n, goal) });
      }
    }
  }
  // cannot be reached: stop at the closest point rather than walk through a wall
  return best === s ? [s] : [...first, ...trace(came, best, key)];
}

function trace(came, c, key) {
  const path = [c];
  let k = key(...c);
  while (came.has(k)) { const p = came.get(k); path.unshift(p); k = key(...p); }
  path.shift();
  return path;
}

root.CozyKit = { CONFIG, person, HAND, STYLES, MODES, view, VIEW_NAMES: Object.keys(VIEWS), glide, ease, autoQuality, breakNote, countPlay, findPath, capsule, bake };
})(typeof window !== 'undefined' ? window : globalThis);
