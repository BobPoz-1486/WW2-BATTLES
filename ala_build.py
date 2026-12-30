# El Alamein: writes alamein_look.html, the tank tryout page (ala_shell.html + the pieces below). Never edit that page by hand.
#   Settings: ala_settings.js. The tank's shapes are in alatank.glb, made by: python3 ala_tank.py
#   The ground squares, light, haze, stones and soft shadows are taken from Iwo Jima's files, so a fix there reaches this battle too.
import os
H=os.path.dirname(os.path.abspath(__file__));R=lambda n:open(os.path.join(H,n),encoding='utf-8').read()
def cut(text,a,b): # from the line starting with a, up to the line starting with b
    i=('\n'+text).index('\n'+a); j=text.index('\n'+b,i)+1; return text[i:j]
def fill(text,*marks):
    for m,t in marks:
        assert text.count(m)==1,(m,text.count(m)); text=text.replace(m,t)
    return text
I=R('iwo_island.js'); M=R('iwo_men.js'); S='/* ---------- '
eye=lambda t:t.replace('cameraPosition','eyeP') # plain materials are never told where the camera is, so every shader here gets it as a number of ours
def lights(t): # a flare hanging in the sky, as one more light for every shader
    return fill(t,('flashL, lamps[4];','flashL, flareL, lamps[4];'),('varying vec3 vW;\n  vec3 caveLight','varying vec3 vW;\n  vec3 flare(vec3 N) { vec3 f = flareL.xyz - vW; return vec3(1., .93, .78) * flareL.w * (.12 + .88 * max(dot(N, normalize(f)), 0.)) / (1. + dot(f, f) / 7000.); }\n  vec3 caveLight'),('flashL: { value:','flareL: { value: new THREE.Vector4(0, 0, 0, 0) }, flashL: { value:'))
def glow(t): # flares and gun flashes light up men and things too
    a=' if (caveOn > .5)'; assert t.count(a)==1; return t.replace(a,' { vec3 fl = flashL.xyz - vW; gl_FragColor.rgb += diffuseColor.rgb * (flare(fN) + vec3(1., .7, .38) * flashL.w * max(dot(fN, normalize(fl)), 0.) / (1. + .05 * dot(fl, fl))); }'+a)
squares=fill(cut(I,'function iwPatch',S+'The sea'),("    if (x > -385 && x < -180 && z > -225 && z < -70) bare = 1 - iwStep(1.6, 3.6, iwOnPath(x, z)[0]);\n","    if (size <= 256) bare = 0.85 * (1 - iwStep(1.8, 5.5, alaTrack(x, z)));\n"))
smoke=cut(I,S+'Smoke',S+'Small stones'); a=smoke.index('iwSmoke.src = [['); b=smoke.index(']];',a)+3
smoke=(smoke[:a]+"iwSmoke.src = [[-420, -560, 40, '#4a4238'], [260, -760, 34, '#6e6250'], [40, -1150, 40, '#3f3932'], [560, -420, 26, '#7a6c57']];"+smoke[b:]).replace('Smoke: the bombardment has just lifted','Smoke far off')
desert=fill(R('ala_desert.js'),('//IWO helpers\n',cut(I,'const iwHash','/* ---------- The shape')),('//IWO cache\n',cut(I,'const iwCache','const iwDepth')),('//IWO grain\n',cut(I,'function iwGrain',S+'Colours')),('//IWO light\n',fill(lights(eye(cut(I,S+'Colours',S+'The ground'))),('uniform float time, haze; uniform vec3 sun,','uniform float time, haze; uniform vec3 eyeP, sun,'),('const iwU = { //','const iwU = { eyeP: { value: camera.position }, //'))),
  ('//IWO squares\n',squares),('//IWO things\n',glow(eye(cut(I,'const iwLitMat','function iwStump')))),('//IWO smoke\n',smoke),('//IWO bits\n',fill(cut(I,S+'Small stones',S+'Making it all'),('6) * 0.13;','6) * 0.075;'))))
M=fill(M,('gl_Position.z -= .0006 * gl_Position.w;','vec4 nr = projectionMatrix * vec4((viewMatrix * w).xyz * .99, 1.); gl_Position.z = nr.z / nr.w * gl_Position.w;')) # shadows lie on the ground, never over the tank standing on them
shapes=cut(M,'const IG','function iwLoadShapes')+glow(eye(cut(M,'function iwLoadShapes',S+'Far men')))
men=fill(R('manor_men.js'),("in D-Day (Brécourt Manor, the paratrooper level and Omaha Beach)","at El Alamein"),("MN_MAPS = ['manor', 'normandy', 'beach']","MN_MAPS = ['alamein']"),
  ("calm = s.de && !s.alerted && mapMode === 'normandy'",'calm = s.easy'),
  ('mnB.set(M.now); M.back','mnB.set(M.now); if (s.bare) folkArms(s, M, mnB); M.back'),('mnBody(M, mnB, M.two, false)','mnBody(M, mnB, s.bare ? 0 : M.two, false)'))
folk=fill(R('ala_people.js'),('//MEN_MOVES\n',R('manor_moves.js')+men+M[M.index('/* ---------- Far men'):]))
page=fill(R('ala_shell.html'),('//KIT\n',R('cozy-kit.js').strip()+'\n'),('//SETTINGS\n',R('ala_settings.js')),('//DESERT\n',shapes+desert),('//TANK\n',R('ala_tank.js')),('//RANGE\n',R('ala_range.js')),('//PEOPLE\n',folk+R('ala_look.js')))
open(os.path.join(H,'alamein_look.html'),'w',encoding='utf-8').write(page);print('alamein_look.html ok',len(page)//1000,'KB')
# the game itself: alamein.html, from ala_page.html
E=R('iwo_engine.js'); L=R('ala_shell.html'); soft=cut(E,'function softTexture','const billowTexture'); tools=cut(L,'const $ =','//DESERT')
game=fill(R('ala_game.js'),('//HANDS\n',cut(R('iwo_play.js')+'\n//END','function inHands','//END')),('//PADS\n',cut(L,'function padButton',"padButton('fire'")),('//SIGHT\n',cut(L,'const sightC','let dist = 0')))
film=fill(R('film_core.js'),('/*PARTS*/',R('ala_film.js')),('phase = film.back;','G.phase = film.back;'),('film.back = phase; phase =','film.back = G.phase; G.phase ='),("if (phase === 'paused')","if (G.phase === 'paused')"),('  if (ac) { const t = ac.currentTime, o','  const ac = snd.ac, master = snd.out; if (ac && snd.on) { const t = ac.currentTime, o'),(cut(R('film_core.js'),'function explosionFlash','function updateFilm'),'')) # opening shots, orders, slow motion, the view when you win
page=fill(R('ala_page.html'),('//KIT\n',R('cozy-kit.js').strip()+'\n'),('//SETTINGS\n',R('ala_settings.js')),('//TOOLS\n',tools+soft),('//DESERT\n',shapes+desert),('//TANK\n',R('ala_tank.js')),('//PEOPLE\n',folk),('//GAME\n',game),('//GARDEN\n',R('ala_garden.js')),('//GUNLINE\n',R('ala_gunline.js')),('//BREAKOUT\n',R('ala_breakout.js')),('//FILM\n',film))
open(os.path.join(H,'alamein.html'),'w',encoding='utf-8').write(page);print('alamein.html ok',len(page)//1000,'KB')
