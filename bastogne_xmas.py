# step after bastogne_drop.py: Part 3 of Bastogne. Moonlight, stars and firelight on Christmas morning, lit rooms behind the windows, tank tracks in the snow, and a low sunset over the road south (bastogne_xmas.js).
#   python3 bastogne_xmas.py [bastogne.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'bastogne.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'ML_PLACES.eve' not in s,'this page already has the light in Part 3'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
def xmas(a,b): # change a line of the village's own building code only (Part 2 is built with some of the same lines)
    global s
    i=s.index("function buildXmas()");j=s.index("const xmasMG = makeMG",i);t=s[i:j]
    assert t.count(a)==1,('MISS in buildXmas',t.count(a),a[:140]); s=s[:i]+t.replace(a,b)+s[j:]
rep("    pinesNear: 24, ","""    xmas: {                // Part 3
      on: true,            // false = the old light and village
      night: { sunSide: 50, sunHeight: 31,       // Christmas morning before dawn: here the "sun" is the moon
        brightness: 1.0, sun: 0.66, sunColor: [0.68, 0.78, 1], sky: 0.17, skyColor: [0.42, 0.60, 1.1],
        haze: 0.0085, mist: 0.12, clouds: 0.35, glare: 0.06, men: 0.5, wind: 0.5 },
      day: { sunSide: 164, sunHeight: 15,        // the 26th, late afternoon, the sun going down over the road south
        brightness: 0.85, sun: 3.4, sunColor: [1, 0.70, 0.42], sky: 0.55, skyColor: [0.50, 0.60, 1],
        haze: 0.0045, mist: 0.12, clouds: 0.5, glare: 0.3, men: 0.5, wind: 0.6 },
      litWindows: 0.55,    // share of the windows with a light on (0 = none)
      tankLamps: true,     // a small blacked-out lamp on the front of each German tank
    },
    pinesNear: 24, """)
rep("and over the supply drop (Part 2). Part 3 keeps its own light","over the supply drop (Part 2), and moon, fire and sunset in Part 3")
rep("mapMode === 'drop' && ML.drop.on ? ML_PLACES.drop : null;","mapMode === 'drop' && ML.drop.on ? ML_PLACES.drop : mapMode === 'xmas' && ML.xmas.on ? (brDay ? ML_PLACES.south : ML_PLACES.eve) : null;")
rep("o === dropGroup ? 'drop' : 'other'; } return !!mlPlace && mlPlace === ML_PLACES[L.map]; }","o === dropGroup ? 'drop' : o === xmasGroup ? 'xmas' : 'other'; } return !!mlPlace && (mlPlace.map === L.map || mlPlace === ML_PLACES[L.map]); }")
rep("mlMakeSky(s.clouds, p);","mlMakeSky(s.clouds, p); mlSky.material.uniforms.stars.value = p.stars || 0;")
rep("  if (mapMode === 'drop') return brDropShade();","  if (mapMode === 'drop') return brDropShade(); if (mapMode === 'xmas') return brXmas();")
rep("function xmasNight() {","function xmasNight() {\n  brDay = false;"); rep("function xmasDay() { clearSky();","function xmasDay() { brDay = true; clearSky();")
# (the new light deepens colours, so a fire needs a paler orange to look right)
rep("mlSky.material.uniforms.stars.value = p.stars || 0;","mlSky.material.uniforms.stars.value = p.stars || 0; for (const l of fireLights) l.color.set('#ffb678');")
rep("function mlLeave() { mlPlace = null;","function mlLeave() { mlPlace = null; for (const l of fireLights) l.color.set('#ff7a2a');")
# the shapes made for Part 2 serve here too
rep("  if (!brDropOn() || !ML.drop.stoneWalls || LIB.brwall_a) return brDropOn() && !!LIB.brwall_a;","  if (!ML.on || !ML.drop.stoneWalls || LIB.brwall_a) return ML.on && !!LIB.brwall_a;")
rep("mat = map => new THREE.MeshBasicMaterial({ map, color: '#0c1f48', transparent: true, depthWrite: false, fog: false, opacity: ML.drop.moving,","mat = brShadeMat;")
i=s.index("mat = brShadeMat;")+len("mat = brShadeMat;");j=s.index("\n",i);tail=s[i:j];s=s[:i]+s[j:]
rep("let brShade = null;\n","let brShade = null;\nconst brShadeMat = map => new THREE.MeshBasicMaterial({ map, color: '#0c1f48', transparent: true, depthWrite: false, fog: false, opacity: ML.drop.moving,"+tail+"\nconst brShadeBox = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); c.filter = 'blur(5px)'; c.fillStyle = '#fff'; c.fillRect(9, 9, 46, 46); return new THREE.CanvasTexture(cv); };\n")
rep("brMap = brDropOn(); const stones = brWalls(),","brMap = brDropOn(); const stones = brDropOn() && brWalls(),")
# the village
rep("  if (xmasBuilt) return; xmasBuilt = true; GK_XMAS.heights();","  if (xmasBuilt) return; xmasBuilt = true; GK_XMAS.heights(); const nw = brXmasOn(); brMap = nw; const stones = nw && brWalls(), wallParts = [], wallSpots = [], rickParts = [], rickSpots = [], newHoles = nw && LIB.brhole_a;")
rep("  return [y, 0];\n} });\nfunction buildXmas","  if (!brXmasOn()) return [y, 0];\n  const n = gkNoise(x / 3 + 40, z / 3 + 9), street = x > -66 && x < 66 ? gkSmooth((5 - Math.abs(z - 20)) / 2.5) : 0, road = z > 36 ? gkSmooth((4.2 - Math.abs(x)) / 2) : 0; // trodden, dirty snow along the street and the road\n  return [y, Math.max(street, road) * (0.26 + 0.34 * n)];\n} });\nfunction buildXmas")
xmas("    for (let k = 0; k < 5; k++) { const e = k % 4,","    if (nw) for (const k of [-1, 0, 1]) { const zf = z < 20 ? z + d / 2 : z - d / 2, back = z >= 20; if (k) brRooms.push([x + k * w * 0.3, 1.6, zf, back]); brRooms.push([x + k * w * 0.3, h - 1.6, zf, back]); }\n    for (let k = 0; k < 5; k++) { const e = k % 4,")
xmas("[26, 30, 25]]) { parts.push(","[26, 30, 25]]) { if (stones) for (let x = x0 + 1; x < x1; x += 2) wallSpots.push(spot('brwall_' + pick(['a', 'b', 'c']), x, 0, z, 0, 1, 1.03, 1)); (stones ? wallParts : parts).push(")
xmas("[-70, -150]]) { parts.push(","[-70, -150]]) { if (stones) rickSpots.push(spot('brrick', x, 0, z, rand(0, 6))); (stones ? rickParts : parts).push(")
xmas("routeKit(G, { snow: true, y: GK_XMAS.h,","routeKit(G, { snow: true, y: GK_XMAS.h, heap: nw && LIB.brheap ? 'brheap' : '', heapWide: nw && LIB.brheap ? 1.5 : 0,")
xmas("holeSpots.push(spot('foxhole', x, 0, z, 0));\n    dark.push(tf(new THREE.CircleGeometry(0.95, 10)","holeSpots.push(spot(newHoles ? 'brhole_' + pick(['a', 'b', 'c']) : 'foxhole', x, 0, z, 0));\n    dark.push(tf(new THREE.CircleGeometry(newHoles ? 1.02 : 0.95, newHoles ? 20 : 10)")
xmas("new THREE.Mesh(L(mergeGeos(dark)), new THREE.MeshBasicMaterial({ color: '#16120e' }))","new THREE.Mesh(L(mergeGeos(dark)), newHoles ? lambert('#2e2219') : new THREE.MeshBasicMaterial({ color: '#16120e' }))")
xmas("  for (const s of [-1.1, 1.1]) parts.push(","  if (!nw) for (const s of [-1.1, 1.1]) parts.push(")
xmas("dress(holeMesh, 'bulge', holeSpots);\n","dress(holeMesh, 'bulge', holeSpots);\n  for (const [list, spots, cell] of [[wallParts, wallSpots, 10], [rickParts, rickSpots, 60]]) if (list.length) { const m = new THREE.Mesh(L(mergeColored(list)), tColorMat); G.add(m); dress(m, 'bulge', spots, { cell }); }\n  brMap = false;\n")
a="/* ---------- Things you can use ---------- */\nfunction xmasUseKind";rep(a,open(os.path.join(H,'bastogne_xmas.js'),encoding='utf-8').read()+a)
open(F,'w',encoding='utf-8',newline='').write(s);print('bastogne xmas ok')
