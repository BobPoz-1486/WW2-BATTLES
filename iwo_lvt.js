/* =====================================================================
   THE LANDING VEHICLE (LVT-4): floats in on its paddled tracks, climbs the beach and drops its ramp at the back.
   iwLvt(G) makes one; iwLvtMove(L, x, z, yaw, dt) puts it somewhere (it floats or sits on the sand by itself); L.ramp 0 = shut, 1 = down.
   Its nose is +z. Settings: CONFIG.lvt.
   ===================================================================== */
const LV = { side: [[-3.02, 0.16], [2.2, 0.16], [3.72, 1.22], [3.9, 1.42], [3.72, 1.62], [2.9, 1.86], [-3.45, 1.86], [-3.86, 1.68], [-3.92, 1.46], [-3.72, 1.12]], float: -0.42, deck: 0.6, step: 1.3, list: [] }; // (side = the same outline as SIDE in iwo_models.js)
{ let d = 0; LV.run = LV.side.map((p, i) => { const q = LV.side[(i + 1) % LV.side.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), r = [d, l, p, (q[0] - p[0]) / l, (q[1] - p[1]) / l]; d += l; return r; }); LV.round = d; LV.links = Math.round(d / 0.175); }
function iwLvt(G) {
  const g = new THREE.Group(), mesh = (geo, p = g) => { const m = new THREE.Mesh(geo, iwMats.soft); m.userData.painted = true; p.add(m); return m; }; g.rotation.order = 'YXZ';
  const near = new THREE.Group(), far = mesh(IG.lvt_far), ramp = mesh(IG.lvt_ramp); g.add(near); mesh(IG.lvt, near); ramp.position.set(0, 0.56, -3.64); ramp.rotation.order = 'YXZ'; ramp.rotation.y = 0;
  const links = new THREE.InstancedMesh(IG.lvt_link, iwMats.soft, LV.links * 2); links.frustumCulled = false; near.add(links);
  const foam = new THREE.Mesh(LV.foamGeo || (LV.foamGeo = new THREE.PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2)), LV.foamMat || (LV.foamMat = iwFoamMat())); far.visible = false; foam.frustumCulled = false; foam.renderOrder = 1; G.add(foam);
  const L = { g, near, far, ramp, links, foam, rampAt: 0, rampGo: 0, roll: 0, x: 0, z: 0, yaw: 0, v: 0, t: iwHash(LV.list.length, 5) * 9, afloat: false }; G.add(g); LV.list.push(L); iwLvtLinks(L, 0); return L;
}
const lvM = new THREE.Matrix4(), lvQ = new THREE.Quaternion(), lvX = V(1, 0, 0), lvP = V(), lvS = V(1, 1, 1);
function iwLvtLinks(L, at) { // the plates stand where the track has carried them
  const n = LV.links, R = LV.run; for (let k = 0; k < n; k++) { let d = ((k / n) * LV.round - at) % LV.round; if (d < 0) d += LV.round; let i = R.length - 1; while (R[i][0] > d) i--; const [d0, , p, uz, uy] = R[i], t = d - d0; lvP.set(1.32, p[1] + uy * t - uz * 0.045, p[0] + uz * t + uy * 0.045); lvM.compose(lvP, lvQ.setFromAxisAngle(lvX, -Math.atan2(uy, uz)), lvS); L.links.setMatrixAt(k, lvM); lvP.x = -1.32; lvM.setPosition(lvP); L.links.setMatrixAt(k + n, lvM); }
  L.links.instanceMatrix.needsUpdate = true;
}
function iwLvtMove(L, x, z, yaw, dt) {
  const gone = Math.hypot(x - L.x, z - L.z), sx = Math.sin(yaw), sz = Math.cos(yaw); L.v = dt > 0 && gone < 5 ? gone / dt : 0; L.x = x; L.z = z; L.yaw = yaw; L.t += dt;
  const f = LV.float, wave = (a, b) => Math.sin(L.t * 1.1 + a * 0.21 + b * 0.3) * 0.055 + Math.sin(L.t * 1.9 + b * 0.4) * 0.025, spot = d => { const px = x + sx * d, pz = z + sz * d, h = Math.max(iwH(px + sz * 1.3, pz - sx * 1.3), iwH(px - sz * 1.3, pz + sx * 1.3)) * 0.5 + iwH(px, pz) * 0.5 - 0.14; return Math.max(h, f + wave(px, pz)); };
  const a = spot(2.4), b = spot(-2.8), m = Math.max(spot(0), (a * 2.8 + b * 2.4) / 5.2), pitch = -Math.atan2(a - b, 5.2), side = iwH(x + sz * 1.3, z - sx * 1.3) - iwH(x - sz * 1.3, z + sx * 1.3); L.afloat = iwH(x, z) < f; const roll = L.afloat ? Math.sin(L.t * 0.9) * 0.022 : clamp(Math.atan2(side, 2.6), -0.3, 0.3);
  const k = gone > 5 || !dt ? 1 : 1 - Math.exp(-dt * 7); L.g.position.set(x, L.g.position.y + (m - L.g.position.y) * k, z); L.g.rotation.set(L.g.rotation.x + (pitch - L.g.rotation.x) * k, yaw, L.g.rotation.z + (roll - L.g.rotation.z) * k); L.g.updateMatrixWorld(true);
  if (Math.hypot(camera.position.x - x, camera.position.z - z) < 12) iwU.dry.value.set(x, z, sx, sz);
  L.rampAt += clamp(L.rampGo - L.rampAt, -dt * 0.9, dt * 0.9); L.ramp.rotation.x = -(L.rampAt * L.rampAt * (3 - 2 * L.rampAt)) * (Math.PI / 2 + 0.28) - 0.12 * (1 - L.rampAt);
  L.roll += gone < 5 ? gone * (L.afloat ? 1.6 : 1) : 0; const d = Math.hypot(camera.position.x - x, camera.position.z - z), near = d < 45; if (L.near.visible !== near) { L.near.visible = near; L.far.visible = !near; } if (near && gone) iwLvtLinks(L, L.roll % LV.round);
  const wet = L.afloat ? clamp(L.v / 2.5, 0, 1) : 0; L.foam.visible = wet > 0.02; if (L.foam.visible) { L.foam.position.set(x - sx * 9, 0.03, z - sz * 9); L.foam.rotation.y = yaw; L.foam.scale.set(11, 1, 28); }
}
const iwOnLvt = (L, x, y, z, out) => L.g.localToWorld(out.set(x, y, z)); // a place in the vehicle, in the world
function iwFoamMat() { // churned water along the sides and behind
  return iwShader('vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z -= .0004 * gl_Position.w;', `
    float x = abs(vU.x - .5) * 11., z = (vU.y > 0. ? (1. - vU.y) : 1.) * 28.; vec3 a = texture2D(grain, vW.xz / 7.3 + time * .03).rgb, b = texture2D(grain, vW.xz / 2.4 - time * .05).rgb; float back = max(0., z - 9.), n = a.r * .55 + b.r * .5;
    float side = (1. - smoothstep(.0, .5 + z * .05, abs(x - 1.75 - z * .085))) * smoothstep(.4, 3., z), mid = (1. - smoothstep(.6, 2.1, x)) * smoothstep(9., 10.5, z); float f = (side * .95 + mid * .8) * smoothstep(.36, .72, n) * (1. - smoothstep(12., 28., z));
    if (x < 1.5 && z < 8.8) f = 0.; gl_FragColor = vec4(hazed(vec3(.86, .9, .9) * (skyC * .62 + sunC * .45), distance(vW, cameraPosition), 0.), clamp(f * 1.25, 0., .92));`, { vary: 'varying vec2 vU;', more: { transparent: true, depthWrite: false } });
}
