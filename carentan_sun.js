/* ---------- Where the sun stands in Carentan: the counterattack field (Part 3) and the farm at dawn (the end of Part 1) ---------- */
const mlTone1 = v => { const k = (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14); return Math.pow(Math.min(1, Math.max(0, k)), 1 / 2.2); }; // (the same curve as in ML_TONE)
const ML_PLACES = {
  gulch: { set: ML.field, wide: 340, high: 150, mid: [0, 0, -85], box: [-150, -235, 300], haze: [[0.42, 0.54, 0.70], [1.10, 0.92, 0.68]], zenith: [0.13, 0.29, 0.62], kit: () => GK_GULCH, roots: () => [gulchGroup] },
  farm: { set: ML.dawn, wide: 210, high: 100, mid: [0, 0, -505], box: [-110, -615, 220], haze: [[0.58, 0.51, 0.53], [1.45, 0.82, 0.42]], zenith: [0.20, 0.29, 0.52], kit: () => GK_FIELD, roots: () => causewayObjs },
};
let mlPlace = null, mlH = () => 0; const mlBg = new THREE.Color(), mlHidden = [];
const mlN = (x, z, out) => mlPlace === ML_PLACES.gulch || inField(x, z) ? mlPlace.kit().n(x, z, out) : out.set(0, 1, 0);
const mlWhere = () => !ML.on ? null : mapMode === 'gulch' && gulchBuilt ? ML_PLACES.gulch : mapMode === 'causeway' && foot.dawn > 0.5 ? ML_PLACES.farm : null;
let mlFlood = null; // the flooded marsh: by day it mirrors the sky, at night it is dark again
function mlWater(day) { if (!mlFlood) mlFlood = causewayObjs.find(o => o.isMesh && o.material.type === 'MeshPhongMaterial'); if (mlFlood) mlFlood.material.emissive.copy(day ? mlBg : mlBg.clone().set(0)).multiplyScalar(0.72); }
function mlGo(p) { // the light moves to another place: another sun, another sky
  const s = p.set, h = s.sunHeight * Math.PI / 180, a = s.sunSide * Math.PI / 180; mlPlace = p; mlH = p === ML_PLACES.gulch ? GK_GULCH.h : groundY; mlKey = ''; mlWait = 0;
  ML_SUN.set(-Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)); ML_MID.set(...p.mid);
  mlU.mlSunC.value.copy(mlC(s.sunColor)).multiplyScalar(s.sun); mlU.mlSkyC.value.copy(mlC(s.skyColor)).multiplyScalar(s.sky); mlU.mlHazeD.value = s.haze; mlU.mlHzA.value.set(...p.haze[0]); mlU.mlHzB.value.set(...p.haze[1]); mlU.mlBox.value.set(...p.box); mlU.mlWH.value.set(p.wide, p.high);
  mlBg.setRGB(...p.haze[0].map(v => mlTone1(v) * 0.9));
  Object.assign(mlCam, { left: -p.wide / 2, right: p.wide / 2, top: p.high / 2, bottom: -p.high / 2 }); mlCam.updateProjectionMatrix(); mlCam.position.copy(ML_MID).addScaledVector(ML_SUN, ML_FAR / 2); mlCam.lookAt(ML_MID); mlCam.updateMatrixWorld(); mlU.mlM.value.multiplyMatrices(mlCam.projectionMatrix, mlCam.matrixWorldInverse);
  const [bx, bz, bs] = p.box; Object.assign(mlTop, { left: -bs / 2, right: bs / 2, top: bs / 2, bottom: -bs / 2 }); mlTop.updateProjectionMatrix(); mlTop.position.set(bx + bs / 2, 100, bz + bs / 2); mlTop.up.set(0, 0, -1); mlTop.lookAt(bx + bs / 2, 0, bz + bs / 2); mlTop.updateMatrixWorld();
  if (mlRT) { mlRT.dispose(); mlRT = null; } if (mlSky) { mlSky.material.uniforms.cl.value.dispose(); mlSky.geometry.dispose(); scene.remove(mlSky, mlGlare); mlSky = null; }
  mlMakeSky(s.clouds, p.zenith); if (!mlMen.parent) scene.add(mlMen);
  mlWater(p === ML_PLACES.farm);
  for (const o of mlHidden) o.visible = true; mlHidden.length = 0; const look = o => { if (o === mlSky || o === mlGlare) return; if (o.isPoints || (o.isSprite && o.position.y > 200 && o.scale.x > 200)) mlHidden.push(o); }; // the old grey clouds, the moon and the stars
  for (const o of scene.children) { look(o); if (p.roots().includes(o)) o.children.forEach(look); }
}
function mlLeave() { mlPlace = null; mlWater(false); mlU.mlOn.value = 0; for (const o of mlHidden) o.visible = !causewayObjs.includes(o) || mapMode === 'causeway'; mlHidden.length = 0; if (mlSky) mlSky.visible = mlGlare.visible = false; mlMen.visible = false; applyDawn(foot.dawn); for (const L of dressLods) L.on = null; dressTick = 0; }
const mlOurs = L => { if (L.map === undefined) { let o = (L.near[0] || L.far[0] || {}).parent; while (o && o.parent && o.parent !== scene) o = o.parent; L.map = o === gulchGroup ? 'gulch' : o === townGroup ? 'town' : 'causeway'; } return L.map === mapMode; }; // does this patch of scenery belong to the map you are on?

/* ---------- Rounder trees far away: a few clumps of leaves instead of one six-sided ball ---------- */
function mlRoundTrees() {
  const old = LIB.bush_far && LIB.bush_far[0]; if (!ML.on || !ML.roundTrees || !old || LIB.crown_far) return;
  const oc = old.geo.attributes.color, avg = [0, 1, 2].map(k => { let s = 0; for (let i = 0; i < oc.count; i++) s += oc.array[i * oc.itemSize + k] * (oc.normalized ? 1 / (oc.array.BYTES_PER_ELEMENT === 2 ? 65535 : 255) : 1); return s / oc.count; });
  const make = balls => { const P = [], NR = [], UV = [], C = []; // each ball: x, y, z, size
    for (const [bx, by, bz, r] of balls) { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = r * (0.86 + 0.28 * gkHash(Math.round(x * 50) + bx * 9, Math.round(y * 50) + Math.round(z * 50) * 1.7 + by * 5)), X = bx + x * k, Y = by + y * k * 0.92, Z = bz + z * k; P.push(X, Y, Z);
        const L = Math.hypot(X + x * 0.6, Y + y * 0.6, Z + z * 0.6) || 1; NR.push((X + x * 0.6) / L, (Y + y * 0.6) / L, (Z + z * 0.6) / L); UV.push(X * 0.55 + Z * 0.3 + 0.5, Y * 0.55 + Z * 0.2 + 0.5); const d = 0.72 + 0.34 * Math.max(0, Math.min(1, Y * 0.6 + 0.5)); C.push(...avg.map(v => v * d)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NR, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.userData.shared = true; return g; };
  LIB.crown_far = [{ geo: make([[0, 0.16, 0, 0.7], [0.4, -0.16, 0.2, 0.5], [-0.38, -0.1, 0.12, 0.54], [0.04, -0.2, -0.42, 0.48]]), mat: old.mat }];
  FAR_SHAPE.crown = 'crown_far';
}
