# step 5 of the Pearl Harbor upgrade: the fighter pilot part (pearl_flight.js). Run after pearl_run.py.
#   python3 pearl_flight.py [pearl.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'pearl.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'flFrame' not in s,'the page already has it'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("  harbor: {                // the harbour around you","""  flight: {                // part 2: your cockpit, the island and the airfields (needs attack.on)
    on: true,                // false = the old cockpit and the old plain island
    ridges: 1,               // how deeply the mountains are cut into ridges (0 = smooth, 1.3 = very sharp)
    trees: 1,                // how many groves of trees (0.5 = half, faster on old phones)
  },
  harbor: {                // the harbour around you""")
rep("function ridge(x, z, x1, z1, x2, z2, height, width) {","""const FL = { ...CONFIG.flight, on: CONFIG.flight.on && CONFIG.attack.on && CONFIG.light.on && CONFIG.ships.on };
function flRidge(x, z, h) { // rain has cut the mountains into sharp spurs and deep valleys (never higher than before, so flying is the same)
  const a = Math.abs(Math.sin(z * 0.0042 + Math.sin(x * 0.0011) * 1.3 + x * 0.0006)), b = Math.abs(Math.sin(z * 0.0113 + x * 0.0019 + Math.sin(x * 0.0031 + z * 0.001) * 1.1)), top = Math.min(1, (h - 60) / 160); return h - FL.ridges * 0.62 * top * Math.min(h - 60, 420) * (a * 0.66 + b * 0.34);
}
function ridge(x, z, x1, z1, x2, z2, height, width) {""")
rep("  h *= Math.min(1, land * 6);                         // slopes down to the beaches\n","  if (FL.on && h > 60) h = flRidge(x, z, h);\n  h *= Math.min(1, land * 6);                         // slopes down to the beaches\n")
rep("function terrainHeight(x, z) {\n","""let flGrid = null; // the corners of the drawn land, so what you can hit is exactly what you see
function flDrawn(x, z) {
  const { P, nx, ny } = flGrid, u = clamp((x + 12000) / 22000 * (nx - 1), 0, nx - 1.001), v = clamp((z + 11000) / 16000 * (ny - 1), 0, ny - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, H = (a, b) => P.getY((j + b) * nx + i + a);
  return f + g < 1 ? H(0, 0) + (H(1, 0) - H(0, 0)) * f + (H(0, 1) - H(0, 0)) * g : H(1, 1) + (H(0, 1) - H(1, 1)) * (1 - f) + (H(1, 0) - H(1, 1)) * (1 - g);
}
function terrainHeight(x, z, exact) {
  if (flGrid && !exact) return flDrawn(x, z);
""")
rep("new THREE.PlaneGeometry(22000, 16000, 150, 110)","new THREE.PlaneGeometry(22000, 16000, FL.on ? (DETAIL < 1 ? 200 : 240) : 150, FL.on ? (DETAIL < 1 ? 146 : 174) : 110)")
rep("  oahu.add(trees);\n","  if (!FL.on) oahu.add(trees);\n")
rep("  for (const f of [HALEIWA, WHEELER]) {\n    const r = box(","  if (!FL.on) for (const f of [HALEIWA, WHEELER]) {\n    const r = box(")
rep("/* ---------- Main loop ---------- */",open(os.path.join(H,'pearl_flight.js'),encoding='utf-8').read()+"\n/* ---------- Main loop ---------- */")
rep("cwFrame(dt); atFrame(dt);","cwFrame(dt); atFrame(dt); flFrame(dt);")
rep("h = FIELD_H + (h - FIELD_H) * clamp((fd - 1) / 0.6, 0, 1);\n  }\n","h = FIELD_H + (h - FIELD_H) * clamp((fd - 1) / 0.6, 0, 1);\n  }\n  if (FL.on && land < 0.07) h = Math.min(h, 1 + land / 0.07 * 23); // (the airfield by the sea ends in a beach, not a cliff; the runway stops well before it)\n")
rep("  // ammo and damage\n  g2.textAlign","  // ammo and damage\n  if (FL.on) { g2.fillStyle = 'rgba(14,15,13,.86)'; g2.fillRect(cx + 1.5 * (r * 2 + 16) - 4, gy - 28, 126, 64); }\n  g2.textAlign")
# the land's and the water's paint
rep("if (o.isMesh && !o.isInstancedMesh && o.material.vertexColors) { o.material.onBeforeCompile = plLandHook;","if (o.isMesh && !o.isInstancedMesh && !o.userData.flKeep && o.material.vertexColors) { o.material.onBeforeCompile = FL.on ? flLandHook : plLandHook; if (FL.on) o.material.customProgramCacheKey = () => 'island';")
a="float surf = reef * smoothstep(-.012, -.003, land) * smoothstep(.45, .62, texture2D(rip, p * .02 + vec2(0., t * .01)).b); shine = mix(shine, vec3(.86, .9, .9) * (1. - .4 * plSmk), surf * .8);"
rep(a,"${FL.on ? FL_SURF : `"+a+"`}")
rep("smoothstep(-.085, -.006, land) * sea;","smoothstep(-.085, -.006, land) * sea${FL.on ? ' * (1. - smoothstep(.004, .03, land))' : ''};")
rep("island.material.onBeforeCompile = plLandHook;","island.material.onBeforeCompile = FL.on ? flFordHook : plLandHook; if (FL.on) island.material.customProgramCacheKey = () => 'ford';")
# tracers far away are fine threads, not rows of dots
rep("px * D * 1.5); vF = smoothstep(1.5, 9., D);","px * D * 1.5${FL.on ? ' * mix(1., .4, smoothstep(500., 2200., D))' : ''}); vF = smoothstep(1.5, 9., D)${FL.on ? ' * (1. - .7 * smoothstep(700., 3000., D))' : ''};")
rep("camera.position.y < 900 && camera.position.y > 0.3;","camera.position.y < 900 && camera.position.y > 0.3 && !flFarOff();")
rep("for (const o of [water, gun, cockpit, plGlare]) if","for (const o of [water, gun, cockpit, plGlare, ...flMore]) if")
rep("const el = $('callout'); el.textContent = '';","const el = $('callout'); el.textContent = ''; el.style.bottom = FL.on && mission === 2 ? `calc(${flCaption()}px + env(safe-area-inset-bottom))` : ''; // (in the plane: above the clocks, not over them)")
# parked fighters stand on wheels
rep("  for (const z of K.men) { const y","  if (K.gear) for (const s of [-1, 1]) { B.bar([s * 1.25, -0.45, 1.35], [s * 1.25, -1.45, 1.75], 0.06, 0.05, 7, '#6d7068', atPlain); B.bar([s * 1.16, -1.55, 1.78], [s * 1.34, -1.55, 1.78], 0.36, 0.36, 12, '#171716', atPlain, 0.8); }\n  for (const z of K.men) { const y")
rep("addGroundFire(T5.set(-480, 0, -150)); addGroundFire(T5.set(-260, 0, -150));","addGroundFire(T5.set(-480, 0, -150)); addGroundFire(T5.set(-260, 0, -150)); if (FL.on) flBurn();")
# the three big clocks
rep("    g2.beginPath(); g2.arc(x, gy, r, 0, Math.PI * 2); g2.fill(); g2.stroke();\n","    if (FL.on) flDialFace(x, gy, r); else { g2.beginPath(); g2.arc(x, gy, r, 0, Math.PI * 2); g2.fill(); g2.stroke(); }\n")
open(F,'w',encoding='utf-8',newline='').write(s);print('pearl flight ok')
