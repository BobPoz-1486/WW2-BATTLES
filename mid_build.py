# Midway: writes midway_look.html, the flying tryout page (mid_shell.html + the pieces below). Never edit that page by hand.
#   Settings: mid_settings.js. The shapes are in midway.glb, made by: node mid_models.js
import os
H=os.path.dirname(os.path.abspath(__file__));R=lambda n:open(os.path.join(H,n),encoding='utf-8').read()
def fill(text,*marks):
    for m,t in marks:
        assert text.count(m)==1,(m,text.count(m)); text=text.replace(m,t)
    return text
page=fill(R('mid_shell.html'),('//KIT\n',R('cozy-kit.js').strip()+'\n'),('//SETTINGS\n',R('mid_settings.js')),('//SKY\n',R('mid_sky.js')),('//PLANE\n',R('mid_plane.js')))
open(os.path.join(H,'midway_look.html'),'w',encoding='utf-8').write(page);print('midway_look.html ok',len(page)//1000,'KB')
