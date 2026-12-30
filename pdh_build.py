# Pointe du Hoc: writes pdh_look.html, the rope climb tryout page (pdh_shell.html with the settings, the land, the battery, the climb, the people and the sounds). Never edit that page by hand.
import os
H=os.path.dirname(os.path.abspath(__file__));R=lambda n:open(os.path.join(H,n),encoding='utf-8').read()
def lit(t): # plain (Lambert) materials are never told where the camera is by three.js, so they get it as a number of ours, eyeP
    i=t.index('m.onBeforeCompile'); j=t.index('return m; };',i); b=t[i:j]; assert b.count('cameraPosition')==2 and b.count("\\n' + IW_COMMON)")==1
    b=b.replace('cameraPosition','eyeP').replace("\\n' + IW_COMMON)","\\nuniform vec3 eyeP;\\n' + IW_COMMON.replace('cameraPosition', 'eyeP'))").replace('Object.assign(sh.uniforms, iwU);','Object.assign(sh.uniforms, iwU, { eyeP: iwEye });')
    return t[:i]+b+t[j:]
land=lit(R('pdh_land.js')).replace('const iwU = {','const iwEye = { value: camera.position };\nconst iwU = {',1)
men=lit(R('iwo_men.js')).replace('THE PEOPLE AND GUNS OF IWO JIMA: takes the shapes out of iwojima.glb (made by iwo_models.js)','SHAPES, LIGHT AND SHADOWS: takes the shapes out of pointe.glb (made by pdh_models.js)') # shared with Iwo Jima: how the light falls on people, their shadows, simpler shapes far off
def part(f,*changes): # a shared file, with the few places where Pointe du Hoc differs
    t=R(f)
    for x,y in changes:
        assert t.count(x)>=1,('MISS in '+f,x[:140]); t=t.replace(x,y)
    return t
moves=R('manor_moves.js')+part('manor_men.js',
  ("HOW SOLDIERS MOVE in D-Day (Brécourt Manor, the paratrooper level and Omaha Beach)","HOW SOLDIERS MOVE at Pointe du Hoc"),
  ("['manor', 'normandy', 'beach']","['pdh']"),
  ("const M = s.mm, gy = groundY(s.pos.x, s.pos.z); if (!s.alive)","const M = s.mm, gy = manY(s, M); if (!s.alive)"),
  ("sea = mapMode === 'beach' && !s.de, water = sea ? beachDepth(s.pos.x, s.pos.z) : 0,","sea = false, water = s.on ? 0 : iwDepth(s.pos.x, s.pos.z),"),
)
people=R('pdh_men.js');assert people.count('//MEN_MOVES\n')==1;ones=R('iwo_play.js');a=ones.index('/* Men far off who stand still');ones=ones[a:ones.index('let onesLeft = 0;',a)]
people=people.replace('//MEN_MOVES\n',moves+ones)
def write(page,out,*marks):
    s=R(page)
    for mark,text in marks:
        assert s.count(mark)==1,mark; s=s.replace(mark,text)
    open(os.path.join(H,out),'w',encoding='utf-8').write(s);print(out,'ok')
write('pdh_shell.html','pdh_look.html',('//SETTINGS\n',R('pdh_settings.js')),('//LAND\n',land),('//PEOPLE\n',men+R('pdh_site.js')),('//CLIMB\n',R('pdh_climb.js')+people),('//SOUND\n',R('pdh_sound.js')))
