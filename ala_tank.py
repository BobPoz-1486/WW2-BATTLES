# El Alamein: takes the Sherman out of iwotank.glb, splits the gun from the turret (so it can lift and kick back), opens the commander's hatch,
# paints it for the desert and writes alatank.glb. Run once: python3 ala_tank.py
import json,struct,numpy as np
d=open('iwotank.glb','rb').read(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); b=d[28+n:]
def read(name):
    p=j['meshes'][next(x for x in j['nodes'] if x['name']==name)['mesh']]['primitives'][0]
    def acc(i,t,k): a=j['accessors'][i]; return np.frombuffer(b,t,a['count']*k,j['bufferViews'][a['bufferView']]['byteOffset']).reshape(-1,3,k)
    return acc(p['attributes']['POSITION'],'f4',3).astype(float),acc(p['attributes']['COLOR_0'],'u1',4)[:,:,:3]/255.
def pieces(P): # which triangles hang together
    u,inv=np.unique(np.round(P.reshape(-1,3)*400).astype(int),axis=0,return_inverse=True); T=inv.ravel().reshape(-1,3); par=list(range(len(u)))
    def f(x):
        while par[x]!=x: par[x]=par[par[x]]; x=par[x]
        return x
    for a,c,e in T: ra=f(a); par[f(c)]=ra; par[f(e)]=ra
    return np.array([f(t[0]) for t in T])
def smooth(P): # soft shading, but edges sharper than 40 degrees stay sharp
    e=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); l=np.linalg.norm(e,axis=1,keepdims=True); fn=e/np.maximum(l,1e-9); N=np.zeros_like(P); at={}
    K=np.round(P*400).astype(int)
    for t in range(len(P)):
        for c in range(3): at.setdefault(tuple(K[t,c]),[]).append(t)
    for t in range(len(P)):
        for c in range(3):
            L=at[tuple(K[t,c])]; w=e[[q for q in L if fn[q]@fn[t]>.766]]; s=w.sum(0) if len(w) else fn[t]; N[t,c]=s/max(np.linalg.norm(s),1e-9)
    return N
def paint(P,C): # light stone with broad dark patches; tracks and rubber stay dark, all of it dusty low down
    v=C.mean(2); spread=C.max(2)-C.min(2); out=np.zeros_like(C); x,y,z=P[...,0],P[...,1],P[...,2]
    dark=(v<.155)&(spread<.055); cloth=(v>.33)&(spread>.08)
    wave=np.sin(z*1.75+1.1*np.sin(x*2.1+.6)+y*.9)+.55*np.sin(x*2.6-z*.8+2.)
    patch=np.clip((wave-.62)*7,0,1)[...,None]; base=np.array([.60,.495,.335])*(1-patch)+np.array([.285,.265,.205])*patch
    out=base*np.clip(.62+.38*v/.25,.6,1.25)[...,None]
    out=np.where(dark[...,None],np.array([.17,.15,.125]),out); out=np.where(cloth[...,None],np.array([.62,.53,.38])*(v/.40)[...,None],out)
    dust=np.clip((1.05-y)/1.05,0,1)[...,None]*.5; return np.clip(out*(1-dust)+np.array([.50,.41,.285])*dust,0,1)
H,HC=read('sherman_hull'); T,TC=read('sherman_turret'); k=pieces(T); gun=np.zeros(len(T),bool); drop=gun.copy()
for c in np.unique(k):
    q=T[k==c].reshape(-1,3); lo,hi=q.min(0),q.max(0)
    if lo[2]>1.4 and hi[1]<2.55: gun|=k==c                                             # barrel, its collar and the machine gun beside it
    if (lo[0]>.36 and hi[0]<.68 and lo[1]>2.84 and lo[2]>-.7): drop|=k==c               # the big machine gun on the roof: taken off, as the British did
    if (abs(lo[0]+.65)<.02 and abs(lo[1]-2.94)<.02): drop|=k==c                         # the closed lid over the commander
buf=b''; views=[]; accs=[]; meshes=[]; nodes=[]
def add(raw,ct,ty,cnt,extra={}):
    global buf
    views.append({'buffer':0,'byteOffset':len(buf),'byteLength':len(raw),'target':34962}); buf+=raw; buf+=b'\0'*(-len(buf)%4); accs.append({'bufferView':len(views)-1,'componentType':ct,'count':cnt,'type':ty,**extra}); return len(accs)-1
for name,P,C,off in (('ala_hull',H,HC,(0,0,0)),('ala_turret',T[~gun&~drop],TC[~gun&~drop],(0,0,0)),('ala_gun',T[gun],TC[gun],(0,2.33,1.2))):
    c=paint(P,C).reshape(-1,3); nn=smooth(P).reshape(-1,3).astype('<f4'); q=(P.reshape(-1,3)-np.array(off)).astype('<f4'); c=np.c_[np.round(c*255),np.full(len(c),255)].astype('u1')
    a=add(q.tobytes(),5126,'VEC3',len(q),{'min':q.min(0).tolist(),'max':q.max(0).tolist()}); m=add(nn.tobytes(),5126,'VEC3',len(q)); e=add(c.tobytes(),5121,'VEC4',len(c),{'normalized':True})
    meshes.append({'name':name,'primitives':[{'attributes':{'POSITION':a,'NORMAL':m,'COLOR_0':e}}]}); nodes.append({'name':name,'mesh':len(meshes)-1}); print(name,len(q)//3,'triangles')
J=json.dumps({'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'accessors':accs,'bufferViews':views,'buffers':[{'byteLength':len(buf)}]}).encode(); J+=b' '*(-len(J)%4)
open('alatank.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(J)+len(buf))+struct.pack('<II',len(J),0x4E4F534A)+J+struct.pack('<II',len(buf),0x004E4942)+buf)
