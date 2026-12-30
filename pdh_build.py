# Pointe du Hoc: writes pdh_look.html, the rope climb tryout page (pdh_shell.html with the settings, the land, the climb and the sounds). Never edit that page by hand.
import os
H=os.path.dirname(os.path.abspath(__file__));R=lambda n:open(os.path.join(H,n),encoding='utf-8').read()
def lit(t): # plain (Lambert) materials are never told where the camera is by three.js, so they get it as a number of ours, eyeP
    i=t.index('m.onBeforeCompile'); j=t.index('return m; };',i); b=t[i:j]; assert b.count('cameraPosition')==2 and b.count("\\n' + IW_COMMON)")==1
    b=b.replace('cameraPosition','eyeP').replace("\\n' + IW_COMMON)","\\nuniform vec3 eyeP;\\n' + IW_COMMON.replace('cameraPosition', 'eyeP'))").replace('Object.assign(sh.uniforms, iwU);','Object.assign(sh.uniforms, iwU, { eyeP: iwEye });')
    return t[:i]+b+t[j:]
land=lit(R('pdh_land.js')).replace('const iwU = {','const iwEye = { value: camera.position };\nconst iwU = {',1)
men=R('iwo_men.js');a=men.index('const iwSoftMat');soft=lit(men[a:men.index('/* ----------',a)]) # the light on rounded things (hands now, soldiers later)
def write(page,out,*marks):
    s=R(page)
    for mark,text in marks:
        assert s.count(mark)==1,mark; s=s.replace(mark,text)
    open(os.path.join(H,out),'w',encoding='utf-8').write(s);print(out,'ok')
write('pdh_shell.html','pdh_look.html',('//SETTINGS\n',R('pdh_settings.js')),('//LAND\n',land),('//PEOPLE\n',soft),('//CLIMB\n',R('pdh_climb.js')),('//SOUND\n',R('pdh_sound.js')))
