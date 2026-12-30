# The new Pearl Harbor flight: writes pearl_look.html, the flying tryout page (oahu_shell.html), and pearl_air.html, the game (oahu_page.html). Never edit those two by hand.
#   Settings: oahu_settings.js. The shapes are in oahu.glb, made by: node oahu_models.js. The island is in oahu_land.bin, made by: node oahu_land_make.js
#   The sky, the sea, the clouds and the engine sound come from Midway's files (mid_sky.js, mid_plane.js); the changes for Oahu are made here, so Midway stays as it is.
import os
H=os.path.dirname(os.path.abspath(__file__));R=lambda n:open(os.path.join(H,n),encoding='utf-8').read()
def fill(text,*marks):
    for m,t in marks:
        assert text.count(m)==1,(m[:90],text.count(m)); text=text.replace(m,t)
    return text
def cut(s,a,b):
    assert s.count(a)==1 and s.index(b,s.index(a)),(a,b); i=s.index(a); return s[i:s.index(b,i)]
P=R('mid_plane.js')
sky=fill(R('mid_sky.js'),
  # the sea stops at the shore; a pale lagoon and lines of surf on the reef; calm green water in the harbour
  ('vec2 p = vW.xz; vec3 E = cameraPosition - vW; float d = length(E);','vec2 p = vW.xz; vec4 LM = texture2D(landM, landUV(p)); float sd = shoreOf(p, LM); if (sd > 1.5) discard; float har = smoothstep(2650., 2250., p.y) * smoothstep(3900., 3400., abs(p.x + 1000.)) * smoothstep(-318., -300., sd + 318. * step(length((p + vec2(300., 350.)) / vec2(2600., 2300.)), 1.)); vec3 E = cameraPosition - vW; float d = length(E);'),
  ('n.x += roll * .07 * s3;','n.x += roll * .07 * s3; n *= 1. - .62 * har;'),
  ('body *= 1. + (w3.r - .5) * .5 * s3','float sw = sd + (w3.r - .5) * 46. + (w4.g - .5) * 120., lag = smoothstep(-265., -95., sw) * (1. - har); body = mix(body, mix(vec3(.022, .20, .25), vec3(.10, .40, .37), smoothstep(-190., -8., sw)) * (.72 + .5 * w3.g), lag * .9); body = mix(body, vec3(.050, .135, .115) * (.8 + .4 * w4.r), har * .85); body *= 1. + (w3.r - .5) * .5 * s3'),
  ('c = mix(c, vec3(.92, .95, .96) * (skyC * .75 + sunC * .6 * sh), clamp(cap, 0., .85));','''cap *= (1. - har) * (1. - lag * .8); float out_ = smoothstep(-285., -235., sw) * smoothstep(-120., -190., sw) * (1. - har), k1 = fract(sw / 38. - t * .045 + w4.b * 1.5), rl = smoothstep(.0, .14, k1) * smoothstep(.6, .14, k1), brk = smoothstep(.36, .62, w4.r * .7 + w3.b * .4); float surf = out_ * rl * brk * (.4 + .9 * w2.g), wash = smoothstep(-13., -2., sd + 5. * sin(t * .45 + w4.g * 22.)) * (1. - har * .85) * (.45 + .7 * w2.b); surf = mix(out_ * brk * .3, surf, SEE(5.)); cap = max(cap, max(surf, wash));
    c = mix(c, vec3(.92, .95, .96) * (skyC * .75 + sunC * .6 * sh), clamp(cap, 0., .85));'''),
  ('gl_FragColor = vec4(hazed(c, d), 1.);`)); m.frustumCulled = false; m.renderOrder = -1;','gl_FragColor = vec4(hazed(c, d), 1.);`, { uniforms: landU, head: LAND_GLSL })); m.frustumCulled = false; m.renderOrder = -1;'),
  # a clear morning, with the sun low over Diamond Head
  ('morning: { sun: [0.72, 0.6, -0.34], sunC: [1.12, 1.04, 0.9]','morning: { sun: [0.74, 0.47, 0.5], sunC: [1.2, 1.05, 0.84]'),
  ('late: { sun: [-0.5, 0.17, -0.85]','late: { sun: [-0.86, 0.2, 0.42]'),
  # the land is drawn first, then the sea and the sky only where they show
  ("{ vary: 'varying vec3 vD;', more: { side: THREE.BackSide, depthWrite: false } })); m.frustumCulled = false; m.renderOrder = -2;","{ vary: 'varying vec3 vD;', more: { side: THREE.BackSide, depthWrite: false } })); m.frustumCulled = false; m.renderOrder = 2;"),
  ('t.generateMipmaps = true; t.anisotropy = 8;','t.generateMipmaps = true; t.anisotropy = 2;'), # (8 looks the same over land and is twice as slow)
  # smoke and spray start on the ground, not at the height of the sea
  ('q.y = Math.max(q.y + q.vy * dt, 0);','q.y += q.vy * dt; if (q.vy < 0) q.y = Math.max(q.y, topAt(q.x, q.z));'))
shared=cut(P,'const mats = {}, G3 = {};','function flapGeo')+cut(P,'function splash(','/* ---------- Your eyes')
dials=cut(P,'  const tex = dialFaces()','  fly.mates = Array.from'); assert dials.count('pit.add(')==3,dials.count('pit.add('); dials=dials.replace('pit.add(','face3.add(')
glass=cut(P,'  mats.glass = mdShader','  const g = fly.g3 = planeBuild(true)')
sound=P[P.index('/* ---------- Sound'):]; sound=fill(sound,(cut(sound,'  const gain = v =>','\n}\nfunction sndEngine'),'  snd.eng = engineMake(ac, snd.out, n);'),(cut(sound,'function sndEngine()','function sndPlay('),R('oahu_sound.js')),('the howl of the dive brakes','the guns')) # the P-40 has its own engine
plane=fill(R('oahu_plane.js'),('//SHARED\n',shared),('//GLASS\n',glass),('//DIALS\n',dials),('//SOUND\n',sound))
page=fill(R('oahu_shell.html'),('//KIT\n',R('cozy-kit.js').strip()+'\n'),('//SETTINGS\n',R('oahu_settings.js')),('//SKY\n',sky),('//PLANE\n',plane),('//LAND\n',R('oahu_land.js')))
open(os.path.join(H,'pearl_look.html'),'w',encoding='utf-8').write(page);print('pearl_look.html ok',len(page)//1000,'KB')

# ---------- the game: running, damage, medals. The parts it shares with Midway are cut out of mid_game.js ----------
MG=R('mid_game.js'); MN=R('manor_men.js'); MN=MN[MN.index('const mnClips'):MN.index('const menOn')]+MN[MN.index('const mP = V()'):MN.index('/* ---------- Every frame')]
end=fill(cut(MG,'const loadBest','function toMenu'),("`Lost planes (+${M.deathPenalty} s each)`","`Lost lives (+${M.deathPenalty} s each)`"),("[G.deaths, 'Lost planes'], [G.kills, 'Zeros shot down']","[G.deaths, 'Lost lives'], [G.kills, 'Planes shot down']"),("[G.kills, 'Zeros shot down'], [G.shots","[G.kills, 'Planes shot down'], [G.shots"),('with no lost planes','with no lost lives'),('if (!touch && fly.rear) grab();','if (!touch && foot.on) grab();'),('`Part ${G.part + 1}: ${PARTS[G.part + 1].name}`','`Part ${G.part + 1}: ${PARTS[G.part + 1].name}`'))
game=fill(R('oahu_game.js'),('//STATE\n',cut(MG,'const G = {','/* ---------- Words')),('//WORDS\n',cut(MG,'let msgT = 0, hintT','const seeGlasses').replace("who === 'Skipper'","who === 'Ray'")),('//GLASS2\n',cut(MG,'const fmtTime','function hud(dt)').replace("'foe gun'","'foe'")),
  ('//END\n','function stage(s) '+cut(MG,'{ G.stage = s; G.stageT = 0; }','function calm()')+end),('//BUTTONS\n',cut(MG,'function showBest()','/* ---------- Every frame').replace('with no lost planes','with no lost lives')),('//SIZE\n',fill(cut(MG,'function size()','const go = {'),(' sightDraw(); }',' }'),('ww2-midway-quality','ww2-oahu-quality'))))
gplane=fill(plane,(cut(plane,'/* ---------- Tame Zeros','/* ---------- Your eyes'),''),('if (z.down || !z.g.visible) continue; leadAt(z, fC);',"if (z.down || !z.g.visible || z.mode === 'strafe') continue; leadAt(z, fC);"),('shots.t += dt * GC.rate;','shots.t += dt * GC.rate * G.guns / 6;'),('shots.t -= 1; const b','shots.t -= 1; G.shots++; const b'))
FC=R('film_core.js'); film=fill(FC,('/*PARTS*/',R('oahu_film.js')),('phase = film.back;','G.phase = film.back;'),('film.back = phase; phase =','film.back = G.phase; G.phase ='),("if (phase === 'paused')","if (G.phase === 'paused')"),('  if (ac) { const t = ac.currentTime, o','  const ac = snd.ac, master = snd.out; if (ac && snd.on) { const t = ac.currentTime, o'),(FC[FC.index('function explosionFlash'):FC.index('function updateFilm')],'')) # opening shots, orders, slow motion, the view when you win
MP=R('mid_page.html')
tools=R('oahu_shell.html'); tools=tools[tools.index('const $ = id'):tools.index('//SKY')]
page=fill(R('oahu_page.html'),('/*LOOK*/\n',cut(R('mid_page.html'),':root{',"/* ---------- The plane's own controls")),('/*FILM*/\n',cut(MP,'#film{position','</style>')),('<!--FILM-->\n',cut(MP,'<div id="film">','\n')+'\n'),('//KIT\n',R('cozy-kit.js').strip()+'\n'),('//SETTINGS\n',R('oahu_settings.js')),('//CAMP\n',R('camp.js')),('//TOOLS\n',tools),('//SKY\n',sky),('//PLANE\n',gplane),('//LAND\n',R('oahu_land.js')),('//MEN\n',fill(R('oahu_men.js'),('//MOVES\n',R('manor_moves.js')+'const MN_SPLIT = new Map();\n'+MN))),('//FOES\n',R('oahu_foes.js')),('//GAME\n',game),('//SCRAMBLE\n',R('oahu_scramble.js')),('//ROW\n',R('oahu_row.js')),('//AMMO\n',R('oahu_ammo.js')),('//FILM\n',film))
open(os.path.join(H,'pearl_air.html'),'w',encoding='utf-8').write(page);print('pearl_air.html ok',len(page)//1000,'KB')
