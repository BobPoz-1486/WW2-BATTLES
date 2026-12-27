# test copies of every battle with a peephole, plus top-down maps of every part
import re,sys
SRC={'dday':'/home/user/ww2-battles-live/workshop/out/dday.html'}
for f in ['carentan','stalingrad','bastogne','berlin']: SRC[f]=f'/home/user/ww2-battles-live/workshop/out/{f}.html'
for f,p in SRC.items():
    s=open(p,encoding='utf-8').read().replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','three.min.js')
    k=s.rindex("window.claude?.hot?.snapshot?.(")
    s=s[:k]+"window.G={ev:c=>eval(c),GRID,gridAt,blocked,player,foot,soldiers,keys,camera,scene,groundY,get phase(){return phase},get mapMode(){return typeof mapMode==='undefined'?'':mapMode}};\n"+s[k:]
    open(f'/home/user/ww2-battles-live/workshop/site/{f}_t.html','w',encoding='utf-8').write(s)
s=open('/home/user/ww2-battles-live/workshop/out/pearl.html',encoding='utf-8').read().replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','three.min.js').replace('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js','GLTFLoader.js')
k=s.rindex("window.claude?.hot?.snapshot?.(")
open('/home/user/ww2-battles-live/workshop/site/pearl_t.html','w',encoding='utf-8').write(s[:k]+"window.G={ev:c=>eval(c),camera,scene};\n"+s[k:])
for f in SRC:
    q=f'/home/user/ww2-battles-live/workshop/site/{f}_t.html';s=open(q,encoding='utf-8').read();open(q,'w',encoding='utf-8').write(s.replace('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js','GLTFLoader.js'))
