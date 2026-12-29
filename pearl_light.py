# step 1 of the Pearl Harbor upgrade: the morning light and the water (pearl_light.js).
#   python3 pearl_light.py [pearl.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'pearl.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'plFrame' not in s,'the page already has it'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
js=open(os.path.join(H,'pearl_light.js'),encoding='utf-8').read()
rep("  harbor: {                // the harbour around you","""  light: {                 // the morning light and the water
    on: true,                // false = the old flat light and water
    sun: 3.1,                // how strong the sun is
    sunColor: [1.0, 0.80, 0.56], // its colour (red, green, blue)
    sunHeight: 19,           // degrees above the horizon (just after 8 in the morning)
    sky: 0.55,               // light from the blue sky, in the shade
    skyColor: [0.62, 0.80, 1.05],
    brightness: 0.86,        // the whole picture
    haze: 1,                 // how thick the morning haze is (higher = distant ships fade more)
    clouds: 0.33,            // 0 = clear sky, 1 = overcast
    glare: 0.3,              // dazzle when you look at the sun
    shadows: true,           // shadows of masts, guns and men
    mirror: true,            // ships and smoke mirrored in the water (the Low picture setting turns this off by itself)
    ripples: 1,              // 0 = smooth as glass, 2 = choppy
    smoke: 1.4,              // how much the smoke of the battle dirties the light and the sky
    blasts: 1,               // how much big explosions light up the ships around them
  },
  harbor: {                // the harbour around you""")
rep("/* ---------- Main loop ---------- */",js+"\n/* ---------- Main loop ---------- */")
rep("  renderer.render(scene, camera);\n  drawOverlay();","  plFrame(dt);\n  renderer.render(scene, camera);\n  drawOverlay();")
rep("o.layers.set(hide ? 1 : 0); }); } // your gun or cockpit","{ o.layers.set(hide ? 1 : 0); if (!hide && PL.on && o.isMesh) o.layers.enable(2); } }); } // your gun or cockpit")
rep("function explosion(pos, size) {\n","function explosion(pos, size) {\n  plBlast(pos, size);\n")
rep("function megaExplosion(pos, scale) {\n","function megaExplosion(pos, scale) {\n  plBlast(pos, 60 * scale);\n")
open(F,'w',encoding='utf-8',newline='').write(s);print('pearl light ok')
