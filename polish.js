/* ---------- Picture polish: painted surfaces, soft shadows, far-away soldiers in one piece ---------- */
// Settings are in CONFIG.polish. Everything here is drawn in code: no picture files.
const POL = CONFIG.polish;

// --- painted surfaces: small grey pictures that repeat over the ground and walls, mixed with each thing's own colour
function paintTex(kind) {
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const c = cv.getContext('2d'), k = Math.min(1.5, Math.max(0, POL.textureStrength));
  const shade = v => { const g = Math.round(255 * (1 - (1 - v) * k)); return `rgb(${g},${g},${g})`; };
  c.fillStyle = shade(0.86); c.fillRect(0, 0, N, N);
  // wraps a shape round the edges so the picture repeats without seams
  const wrap = f => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) f(ox, oy); };
  const blob = (x, y, r, v, a) => wrap((ox, oy) => { const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); g.addColorStop(0, shade(v).replace('rgb', 'rgba').replace(')', `,${a})`)); g.addColorStop(1, shade(v).replace('rgb', 'rgba').replace(')', ',0)')); c.fillStyle = g; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); });
  const speck = (n, v0, v1, s0, s1) => { for (let i = 0; i < n; i++) { c.fillStyle = shade(rand(v0, v1)); const s = rand(s0, s1); c.fillRect(rand(0, N), rand(0, N), s, s); } };
  if (kind === 'ground') { // churned earth: patches, pebbles and grit
    for (let i = 0; i < 40; i++) blob(rand(0, N), rand(0, N), rand(20, 60), rand(0.7, 1), 0.5);
    for (let i = 0; i < 70; i++) blob(rand(0, N), rand(0, N), rand(3, 7), rand(0.6, 0.75), 0.8);
    speck(900, 0.65, 1, 1, 2.5);
  } else if (kind === 'snow') { // trodden snow: soft drifts, blue-grey hollows, a little grit
    c.fillStyle = shade(0.92); c.fillRect(0, 0, N, N);
    for (let i = 0; i < 45; i++) blob(rand(0, N), rand(0, N), rand(20, 70), rand(0.8, 1), 0.45);
    for (let i = 0; i < 60; i++) { const x = rand(0, N), y = rand(0, N); blob(x, y, rand(4, 9), 0.78, 0.5); } // boot prints and hollows
    speck(250, 0.7, 0.85, 1, 1.5);
  } else if (kind === 'cobble') { // small square setts in rows, worn and uneven, dark gaps between
    c.fillStyle = shade(0.66); c.fillRect(0, 0, N, N);
    const rows = 16, h = N / rows, w = N / 14;
    for (let r = 0; r < rows; r++) for (let i = 0; i < 15; i++) {
      const x = i * w + (r % 2) * w / 2 + rand(-1.5, 1.5), y = r * h + rand(-1, 1), v = rand(0.8, 1);
      for (const ox of [0, -N]) { c.fillStyle = shade(v); c.beginPath(); c.roundRect ? c.roundRect(x + ox + 1, y + 1, w - 2.5, h - 2.5, 4) : c.rect(x + ox + 1, y + 1, w - 2.5, h - 2.5); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(x + ox + 3, y + 2, w - 7, 3); } // worn shiny top
    }
    for (let i = 0; i < 30; i++) blob(rand(0, N), rand(0, N), rand(15, 45), rand(0.65, 0.85), 0.4); // dirt, soot and puddle stains
    speck(500, 0.6, 1, 1, 2);
  } else if (kind === 'grime') { // for big shapes of many colours (whole villages): stains and cracks only
    for (let i = 0; i < 35; i++) blob(rand(0, N), rand(0, N), rand(15, 55), rand(0.75, 1), 0.45);
    c.strokeStyle = shade(0.62); c.lineWidth = 1;
    for (let i = 0; i < 5; i++) { let x = rand(0, N), y = rand(0, N); c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 5; j++) { x += rand(-10, 10); y += rand(4, 12); c.lineTo(x, y); } c.stroke(); }
    speck(400, 0.72, 1, 1, 2);
  } else { // plaster: stains, patches where it fell off to show the bricks, cracks
    for (let i = 0; i < 30; i++) blob(rand(0, N), rand(0, N), rand(15, 50), rand(0.72, 1), 0.45);
    for (let i = 0; i < 4; i++) { // bare brick patches
      const x = rand(0, N - 70), y = rand(0, N - 50), w = rand(30, 70), hh = rand(20, 45);
      for (let by = 0; by < hh; by += 6) for (let bx = (by / 6 % 2) * 6; bx < w; bx += 12) { c.fillStyle = shade(rand(0.62, 0.78)); c.fillRect(x + bx, y + by, 11, 5); }
    }
    c.strokeStyle = shade(0.55); c.lineWidth = 1;
    for (let i = 0; i < 6; i++) { let x = rand(0, N), y = rand(0, N); c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 6; j++) { x += rand(-12, 12); y += rand(4, 14); c.lineTo(x, y); } c.stroke(); }
    // grime running down from the top and soot at the bottom of every tile (one tile = one storey's worth)
    const g = c.createLinearGradient(0, 0, 0, N); g.addColorStop(0, 'rgba(0,0,0,0.12)'); g.addColorStop(0.25, 'rgba(0,0,0,0)'); g.addColorStop(0.85, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.16)'); c.fillStyle = g; c.fillRect(0, 0, N, N);
    speck(500, 0.7, 1, 1, 2);
  }
  // the average brightness, so the thing's colour can be lifted to make up for it
  const d = c.getImageData(0, 0, N, N).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i]; const mean = sum / (d.length / 4) / 255;
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.mean = mean; // (r128 textures have no userData)
  return t;
}
const PAINT = {}; // made the first time they're needed
const paint = kind => PAINT[kind] || (PAINT[kind] = paintTex(kind));
const PAINT_TILE = { grime: 4, snow: 6, ground: 7, cobble: 2.4, plaster: 4.2 }; // metres one copy of the picture covers

// where on the picture each corner of a shape falls: worked out from its place in the world, so big and small shapes match up
function worldUV(geo, tile) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = x; v = z; } else if (ax >= az) { u = z; v = y; } else { u = x; v = y; }
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
function upFacing(geo) { // share of the shape's corners that face the sky
  const n = geo.attributes.normal; if (!n) return 0; let up = 0; const step = Math.max(1, Math.floor(n.count / 400));
  let tot = 0; for (let i = 0; i < n.count; i += step) { tot++; if (n.getY(i) > 0.8) up++; } return up / tot;
}
function paintMesh(m) {
  m.userData.painted = true;
  const mat = m.material, geo = m.geometry;
  if (!POL.textures || !mat || Array.isArray(mat) || mat.type !== 'MeshLambertMaterial' || mat.map || mat.transparent) return;
  if (mat === tColorMat) { // a big many-coloured piece of scenery (soldiers and tanks share this colour too, so it gets its own copy)
    if (!geo || geo.userData.shared || !geo.attributes.normal) return;
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    if (geo.boundingSphere.radius < 15) return;
    worldUV(geo, PAINT_TILE.grime); geo.userData.uvDone = true;
    if (!paintMesh.grimeMat) { const t = paint('grime'); paintMesh.grimeMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: t }); paintMesh.grimeMat.color.multiplyScalar(1 / t.mean); }
    m.material = paintMesh.grimeMat; return;
  }
  if (mat.emissive && (mat.emissive.r + mat.emissive.g + mat.emissive.b) > 0.01) return; // (water and glowing things stay as they are)
  if (!geo || !geo.attributes.normal || geo.userData.shared) return;
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  if (geo.boundingSphere.radius < 2.5) return; // small things: not worth it
  const flat = upFacing(geo) > 0.6;
  const col = mat.color, light = Math.max(col.r, col.g, col.b) > 0.7; // (white and pale things are snowy)
  if (!mat.vertexColors && col.g > col.r + 0.03 && col.g > col.b) return; // (trees and leaves stay as they are)
  const warm = col.r - col.b > 0.1; // (brownish things, like sandbags, earth and wood, get the earth picture, not bricks)
  const kind = light ? 'snow' : flat || warm ? 'ground' : 'plaster'; // (everything is snowy in Bastogne)
  if (!geo.userData.uvDone) { worldUV(geo, PAINT_TILE[kind]); geo.userData.uvDone = true; }
  if (mat.userData.painted) return; // (a colour shared by several shapes is changed once)
  mat.userData.painted = true;
  const t = paint(kind); mat.map = t; mat.color.multiplyScalar(1 / t.mean); mat.needsUpdate = true;
}
let paintCount = -1, paintMap = '';
function paintScene() { // looks for new scenery after each map is built
  let n = 0; scene.traverse(() => n++);
  if (n === paintCount && mapMode === paintMap) return;
  paintCount = n; paintMap = mapMode;
  scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.userData.painted) paintMesh(o); });
}

// --- far-away soldiers: one shape instead of a dozen (a dozen pieces each is what slows the game down most)
const farShapes = new Map();
function bakeFar(s) { // melt the man's body, arms, legs and rifle (standing pose) into one shape, kept for every man who looks the same
  const std = s.g.children.slice(0, 6), key = std.map(o => o.isMesh ? o.geometry.uuid : '').join();
  if (farShapes.has(key)) return farShapes.get(key);
  const saved = [s.thighL, s.thighR, s.shinL, s.shinR].map(o => o.rotation.x);
  for (const o of [s.thighL, s.thighR, s.shinL, s.shinR]) o.rotation.x = 0;
  const gp = s.g.position.clone(), gr = s.g.rotation.clone(); s.g.position.set(0, 0, 0); s.g.rotation.set(0, 0, 0); s.g.updateMatrixWorld(true);
  const pos = [], nor = [], col = [];
  for (const top of std) top.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    if (g.attributes.color) col.push(...g.attributes.color.array); else for (let i = 0; i < g.attributes.position.count; i++) col.push(0.4, 0.4, 0.35);
  });
  s.g.position.copy(gp); s.g.rotation.copy(gr); [s.thighL, s.thighR, s.shinL, s.shinR].forEach((o, i) => { o.rotation.x = saved[i]; });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.userData.shared = true; farShapes.set(key, geo); return geo;
}
function setFar(s, far) {
  if (!!s.far === far) return;
  if (far && !s.farMesh) { s.farMesh = new THREE.Mesh(bakeFar(s), tColorMat); s.farMesh.userData.painted = true; s.farParts = s.g.children.slice(0, 6); s.g.add(s.farMesh); }
  s.far = far; s.farMesh.visible = far;
  for (const o of s.farParts) o.visible = !far;
}
function updateFarSoldiers() {
  const F = POL.farSoldier, cx = camera.position.x, cz = camera.position.z;
  for (const s of soldiers) {
    if (!s.g || s.gone) continue;
    const ok = F > 0 && !s.crouch && s.role !== 'surrender' && s.role !== 'boat' && s.g.children.length >= 6;
    const d = Math.hypot(s.pos.x - cx, s.pos.z - cz);
    if (!ok) setFar(s, false); else if (d > F + 2) setFar(s, true); else if (d < F) setFar(s, false);
  }
}

// --- soft shadows: a dark patch on the ground under each man and tank, all drawn together in one go
const SHADOW_MAX = 80;
const shadowTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.5, 'rgba(0,0,0,0.7)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
const shadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: POL.shadowDarkness, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), SHADOW_MAX);
shadows.frustumCulled = false; shadows.renderOrder = 1; shadows.userData.painted = true; scene.add(shadows);
const shM = new THREE.Matrix4(), shQ = new THREE.Quaternion(), shS = V(), shP = V(), shUp = V(0, 1, 0);
function updateShadows() {
  let n = 0; shadows.visible = POL.shadows && isPlaying();
  if (!shadows.visible) return;
  const put = (x, y, z, w, l, yaw) => { if (n >= SHADOW_MAX) return; shQ.setFromAxisAngle(shUp, yaw); shP.set(x, y + 0.04, z); shS.set(w, 1, l); shM.compose(shP, shQ, shS); shadows.setMatrixAt(n++, shM); };
  const cx = camera.position.x, cz = camera.position.z;
  for (const s of soldiers) {
    if (s.gone || !s.g.visible || Math.hypot(s.pos.x - cx, s.pos.z - cz) > 70) continue;
    if (!s.alive) { if (s.deadT > 0.4) put(s.pos.x - Math.sin(s.yaw) * 0.8, baseY(s), s.pos.z - Math.cos(s.yaw) * 0.8, 0.9, 2.1, s.yaw); continue; } // lying down
    put(s.pos.x, baseY(s), s.pos.z, s.crouch ? 1.1 : 0.95, s.crouch ? 1.1 : 0.95, s.yaw);
  }
  for (const t of polishTanks()) put(t.x, groundY(t.x, t.z), t.z, 3.9, 7.4, t.g.rotation.y);
  shadows.count = n; shadows.instanceMatrix.needsUpdate = true;
}
function polishTanks() { // Bastogne's vehicles that are showing: the tank out of the fog, half-tracks, German tanks, Shermans
  const list = [tank.g, ...xtanks.map(t => t.g), ...shermans.map(t => t.m), ...halftracks], out = [];
  for (const o of list) { let v = o.visible, p = o.parent; while (v && p) { v = p.visible; p = p.parent; } if (v) out.push({ x: o.position.x, z: o.position.z, g: o }); }
  return out;
}

// --- darker screen edges, to pull the eye to the middle
if (POL.vignette > 0) {
  const vg = document.createElement('div');
  vg.style.cssText = `position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,${POL.vignette}) 100%)`;
  $('game').after(vg);
}

let polishT = 0;
function updatePolish(dt) { // called once a frame, just before drawing
  if ((polishT -= dt) <= 0) { polishT = 1; paintScene(); }
  updateFarSoldiers(); updateShadows();
}
