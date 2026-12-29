# step after stalingrad_night.py: Part 2 of Stalingrad, the house on the square (stalingrad_house.js): moonlight, sunrise with the tanks, furnished rooms.
#   python3 stalingrad_house.py [stalingrad.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'stalingrad.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'ML_PLACES' in s and 'SH_SKY' not in s,'run stalingrad_night.py first, and this only once'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
js=open(os.path.join(H,'stalingrad_house.js'),encoding='utf-8').read()
# settings
rep("the light (light). For now only in Part 1","the light (light). For now in Parts 1 and 2")
rep("    wind: 0.6, dirt: 1.0,","""    square: {              // Part 2: the house on the square
      on: true,            // false = the old light, bare rooms and plain tanks
      brightness: 1.25,    // the whole picture
      byDay: 0.72,         // ...and how much of that is left once the sun is up
      eyes: 0.35,          // how much your eyes open up in the shade
      rooms: 1.8,          // brighter picture while you are inside the house at night (1 = the same as outside)
      moon: 0.62, moonColor: [0.50, 0.72, 1.10],  // strength and colour of the moonlight
      sky: 1.0,            // the soft light from the sky, by night and by day (1 = as made)
      sun: 2.1,            // strength of the rising sun
      sunHeight: 17,       // degrees above the horizon
      sunSide: 52,         // where it rises, seen from the front door: 0 = straight ahead, 90 = straight left (east)
      sunriseSecs: 45,     // seconds from first light to full sun, once the tanks come
      lamps: 0.55,         // brightness of the oil lamps in the house (0 = out)
      beams: 1,            // light you can see in the dusty air behind the windows (0 = none)
      haze: 0.0052, clouds: 0.62,
    },
    wind: 0.6, dirt: 1.0,""")
# the light: which way the sky glows, and the light inside the house
rep("mlHzA: { value: V() }, mlHzB: { value: V() },","mlHzA: { value: V() }, mlHzB: { value: V() }, mlHzD: { value: V(0, 0, -1) }, shOn: { value: 0 }, shRoom: { value: null }, shLamp: { value: new THREE.Color(0, 0, 0) },")
rep("  uniform vec3 mlHzA, mlHzB;","  uniform vec3 mlHzA, mlHzB, mlHzD;")
rep("float k = smoothstep(-.45, 1., -d.z); return","float k = smoothstep(-.45, 1., dot(d, mlHzD)); return")
rep("mlHzB: mlU.mlHzB, zen:","mlHzB: mlU.mlHzB, mlHzD: mlU.mlHzD, zen:")
rep("float city = smoothstep(-.5, .9, -v.z);","float city = smoothstep(-.5, .9, dot(v, mlHzD));")
rep("(max(-n.z, 0.) + .25 * max(n.y, 0.)) * smoothstep(-.4, .5, n.y + .4);","(max(dot(n, mlHzD), 0.) + .25 * max(n.y, 0.)) * smoothstep(-.4, .5, n.y + .4) * room;")
rep("  uniform float mlOn, mlTime, mlExp,","  uniform float shOn; uniform sampler2D shRoom; uniform vec3 shLamp; uniform float mlOn, mlTime, mlExp,")
rep("    vec3 a = diffuseColor.rgb, n = normalize(vMlN), eye","""    float room = 1., shIn = 0.; vec3 lamp = vec3(0.);
    if (shOn > .5) { vec3 q = vMlP + normalize(vMlN) * .05; if (abs(q.x) < 15.42 && q.z < -.58 && q.z > -13.42 && q.y < 13.45 && q.y > -.3) { // inside the house: light only from the windows and the lamps
      vec2 r = texture2D(shRoom, vec2((vMlP.x + vMlN.x * .3 + 16.) / 32., (vMlP.z + vMlN.z * .3 + 14.) / 14.)).rg; r *= r; shIn = 1.; room = (.05 + 1.25 * r.r) * mix(1., .6, step(vMlN.y, -.5)); lamp = shLamp * r.g * mix(1., .7, step(vMlN.y, -.5)) + mlSunC * .05 * r.r; } }
    vec3 a = diffuseColor.rgb, n = normalize(vMlN), eye""")
rep("+ mlSunC * .05) * (1. - ML_LOW * low);","+ mlSunC * .05) * (1. - ML_LOW * low * (1. - shIn)) * room + lamp;")
rep("* mlFlSeen(vMlP, n, fd) *","* mlFlSeen(vMlP, n, fd) * (mlFlR < .5 ? room : 1.) *")
rep("pow(max(reflectedLight.directDiffuse + totalEmissiveRadiance, 0.)","pow(max(reflectedLight.directDiffuse * mix(.45, 1., sqrt(room)) + totalEmissiveRadiance, 0.)")
rep("const cars = [boat.mesh,","const cars = [...tanks.map(t => t.g), ptrdItem, boat.mesh,")
rep("(p === ML_PLACES.volga ? 5 : 8)","5")
rep("const mlWhere = () => mapMode === 'city' && snOn ? ML_PLACES.volga : null;","const mlWhere = () => mapMode === 'city' && snOn ? ML_PLACES.volga : mapMode === 'house' && shOn ? ML_PLACES.square : null;")
rep("  if (p !== mlPlace) mlGo(p);\n","  if (p !== mlPlace) mlGo(p);\n  if (p === ML_PLACES.square) shLight(dt);\n")
rep("mlMakeSky(s.clouds, p); snSetWater(true);","mlMakeSky(s.clouds, p); snSetWater(p === ML_PLACES.volga); mlU.shOn.value = 0; mlU.mlHzD.value.set(0, 0, -1); for (const g of snGlows.splice(0)) scene.remove(g);")
rep("  for (const f of CITY_FIRES) if (f[3] > 3.4) snGlows","  if (p === ML_PLACES.volga) for (const f of CITY_FIRES) if (f[3] > 3.4) snGlows")
rep("mlLeave() { mlPlace = null;","mlLeave() { mlPlace = null; mlU.shOn.value = 0; if (shBeams) shBeams.visible = false;")
# fires and flares with moving shadows, now in Part 2 as well
rep("hz = ML_PLACES.volga.haze; let mode","hz = mlPlace.haze; let mode"); rep("const s0 = ML_PLACES.volga.set;","const s0 = mlPlace.set;")
rep("flare.pos.distanceTo(camera.position) * 0.07));","flare.pos.distanceTo(camera.position) * 0.07));".replace('0.07','0.07'))
rep("z = camera.position.z - (mode === 'green' ? 0 : 12);","z = camera.position.z + (mode === 'green' ? 0 : mapMode === 'house' ? 10 : -12);")
rep("snOn && mapMode === 'city' ? SN.flareHeight : 120","(snOn && mapMode === 'city') || (shOn && mapMode === 'house') ? SN.flareHeight : 120")
rep("if (mlPlace === ML_PLACES.volga) { snLamp(dt); snEmbers(dt); snOrder(); }","if (mlPlace) { snLamp(dt); snEmbers(dt); if (mlPlace === ML_PLACES.volga) snOrder(); else shAfter(dt); }")
rep("const gkHash = (x, z) =>",js+"const gkHash = (x, z) =>")
# the house
rep("for (let k = 0; k < 6; k++) rub.push(","if (!shOn) for (let k = 0; k < 6; k++) rub.push(")
rep("G.add(new THREE.Mesh(mergeGeos(walls), lambert('#665e54')), new THREE.Mesh(mergeGeos(inner), lambert('#5a534a')), new THREE.Mesh(mergeGeos(slabs), lambert('#4a443e')),\nnew THREE.Mesh(mergeGeos(rub), lambert('#4d453c')),",
    "G.add(shMesh(walls, '#665e54'), shMesh(inner, '#5a534a'), shMesh(slabs, '#4a443e')); if (shOn) shFurnish(G); else G.add(new THREE.Mesh(mergeGeos(rub), lambert('#4d453c')));\n  G.add(")
rep("bags.push(tf(new THREE.BoxGeometry(0.85, 0.42, 0.5), bx, y, bz, 0, Math.PI / 2 - a, 0)); cellsRect(bx - 0.4, bx + 0.4, bz - 0.4, bz + 0.4, 3); }\n  G.add(","bags.push(tf(shOn ? ntBag().scale(1.05, 1.15, 1.05) : new THREE.BoxGeometry(0.85, 0.42, 0.5), bx, y, bz, 0, Math.PI / 2 - a, 0)); cellsRect(bx - 0.4, bx + 0.4, bz - 0.4, bz + 0.4, 3); }\n  G.add(")
rep("lm.rotation.set(0, 0.6, 0.1); G.add(lm);","lm.rotation.set(0, 0.6, 0.1); G.add(shOn ? snTruck(-14, 42, 0.6) : lm);")
rep("sp.position.set(rand(-250, 200), rand(4, 14), rand(-180, -60)); G.add(sp); }","sp.position.set(rand(-250, 200), rand(4, 14), rand(-180, -60)); G.add(sp); shGlowSprites.push(sp); }")
rep("const turretGeo = mergeColored(","let turretGeo = mergeColored("); rep("const tankGeo = mergeColored(","let tankGeo = mergeColored(")
rep("const burntMat = lambert('#252321');","if (shOn) [tankGeo, turretGeo] = shTankShapes(); // (the same size, so hits count as before)\nconst burntMat = lambert('#252321');")
rep("for (const t of tanks) houseGroup.remove(t.g); tanks.length = 0;","for (const t of tanks) { houseGroup.remove(t.g); if (t.shade) houseGroup.remove(...t.shade); } tanks.length = 0;")
rep("  squareRoutes.flatten(cp !== 'square');","  mlKey = ''; squareRoutes.flatten(cp !== 'square');"); rep("  squareRoutes.flatten(true); explosion(","  squareRoutes.flatten(true); mlKey = ''; explosion(")
# a bug from before: this line had slipped behind a comment, so a new game of Part 2 began with the anti-tank rifle already found
rep("clockAdd = 300; foot.tanks = 0; // (the clock reads about 2:30 AM) foot.hasPtrd = false; ptrdItem.visible = true;","clockAdd = 300; foot.tanks = 0; foot.hasPtrd = false; ptrdItem.visible = true; // (the clock reads about 2:30 AM)")
# the ground of the square takes the same light; brighter colours, because this light darkens them; mounds look like earth
rep("      sh.uniforms.earthMap = { value: gkTex(50) };","      if (ML.on) mlPatch(sh, 'kit');\n      sh.uniforms.earthMap = { value: gkTex(50) };")
rep("${ground ? 'a *= mix(1., .74 + .36 * big + .22 * g, leaf);' + ntGround :","${ground === 'kit' ? 'a *= .62 + .62 * texture2D(map, vGr / .9).r;' : ground ? 'a *= mix(1., .74 + .36 * big + .22 * g, leaf);' + ntGround :")
rep("float leaf = ${ground ? '(1. - dd)'","float leaf = ${ground === 'kit' ? '0.' : ground ? '(1. - dd)'")
rep("mound: 1, mound_far: 1,","mound: 1, mound_far: 1, mound_ruin: 1,")
rep("  colours: { grassLo: [0.115, 0.11, 0.105], grassHi: [0.19, 0.18, 0.168],","  colours: shOn ? { grassLo: [0.27, 0.235, 0.195], grassHi: [0.42, 0.375, 0.32], tintA: [0.94, 0.96, 1], tintB: [1.06, 1.02, 0.96], earthLo: [0.19, 0.14, 0.10], earthHi: [0.34, 0.265, 0.195], bladeLo: [0.24, 0.20, 0.12], bladeHi: [0.52, 0.44, 0.28] } : { grassLo: [0.115, 0.11, 0.105], grassHi: [0.19, 0.18, 0.168],")
rep("lambert('#2c2925'))); GK_SQ.build(G); }","lambert(shOn ? '#5f564a' : '#2c2925'))); GK_SQ.build(G); }")
# the knocked-down walls: heaps of rubble instead of walls squashed flat
rep("      if (api.tallMesh) api.tallMesh.scale.y = on ? 0.3 : 1;","      if (api.tallMesh) { if (o.fallen) { api.tallMesh.visible = !on; o.fallen(on, cells.filter(c => c[1] === 1).map(c => [cx(c[0]), cz(c[0])])); } else api.tallMesh.scale.y = on ? 0.3 : 1; }")
rep("squareRoutes = routeKit(G, { grid: HOUSE_GRID,","squareRoutes = routeKit(G, { fallen: shOn && shFallen, grid: HOUSE_GRID,")
open(F,'w',encoding='utf-8',newline='').write(s);print('stalingrad house ok')
