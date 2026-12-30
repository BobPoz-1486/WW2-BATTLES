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
squares=fill(cut(I,'function iwPatch',S+'The sea'),("    if (x > -385 && x < -180 && z > -225 && z < -70) bare = 1 - iwStep(1.6, 3.6, iwOnPath(x, z)[0]);\n","    if (size <= 256) bare = 0.85 * (1 - iwStep(1.8, 5.5, alaTrack(x, z)));\n"))
smoke=cut(I,S+'Smoke',S+'Small stones'); a=smoke.index('iwSmoke.src = [['); b=smoke.index(']];',a)+3
smoke=(smoke[:a]+"iwSmoke.src = [[-420, -560, 40, '#4a4238'], [260, -760, 34, '#6e6250'], [40, -1150, 40, '#3f3932'], [560, -420, 26, '#7a6c57']];"+smoke[b:]).replace('Smoke: the bombardment has just lifted','Smoke far off')
desert=fill(R('ala_desert.js'),('//IWO helpers\n',cut(I,'const iwHash','/* ---------- The shape')),('//IWO cache\n',cut(I,'const iwCache','const iwDepth')),('//IWO grain\n',cut(I,'function iwGrain',S+'Colours')),('//IWO light\n',fill(eye(cut(I,S+'Colours',S+'The ground')),('uniform float time, haze; uniform vec3 sun,','uniform float time, haze; uniform vec3 eyeP, sun,'),('const iwU = { //','const iwU = { eyeP: { value: camera.position }, //'))),
  ('//IWO squares\n',squares),('//IWO things\n',eye(cut(I,'const iwLitMat','function iwStump'))),('//IWO smoke\n',smoke),('//IWO bits\n',fill(cut(I,S+'Small stones',S+'Making it all'),('6) * 0.13;','6) * 0.075;'))))
shapes=cut(M,'const IG','function iwLoadShapes')+eye(cut(M,'function iwLoadShapes',S+'Far men'))
men=fill(R('manor_men.js'),("in D-Day (Brécourt Manor, the paratrooper level and Omaha Beach)","at El Alamein"),("MN_MAPS = ['manor', 'normandy', 'beach']","MN_MAPS = ['alamein']"),
  ("calm = s.de && !s.alerted && mapMode === 'normandy'",'calm = s.easy'),
  ('mnB.set(M.now); M.back','mnB.set(M.now); if (s.bare) folkArms(s, M, mnB); M.back'),('mnBody(M, mnB, M.two, false)','mnBody(M, mnB, s.bare ? 0 : M.two, false)'))
folk=fill(R('ala_people.js'),('//MEN_MOVES\n',R('manor_moves.js')+men+M[M.index('/* ---------- Far men'):]))
page=fill(R('ala_shell.html'),('//KIT\n',R('cozy-kit.js').strip()+'\n'),('//SETTINGS\n',R('ala_settings.js')),('//DESERT\n',shapes+desert),('//TANK\n',R('ala_tank.js')),('//RANGE\n',R('ala_range.js')),('//PEOPLE\n',folk+R('ala_look.js')))
open(os.path.join(H,'alamein_look.html'),'w',encoding='utf-8').write(page);print('alamein_look.html ok',len(page)//1000,'KB')
