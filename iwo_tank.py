# Takes the Sherman out of tanks_normandy.glb, cuts it into hull and turret (so the turret can turn) and writes iwotank.glb. Run once: python3 iwo_tank.py
import json,struct,numpy as np
d=open('tanks_normandy.glb','rb').read(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); b=d[28+n:]
def acc(i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0)
    return np.frombuffer(b,'f4',a['count']*3,o).reshape(-1,3)
mesh=next(x for x in j['nodes'] if x.get('name')=='sherman')['mesh']; p=j['meshes'][mesh]['primitives'][0]; assert 'indices' not in p
P=acc(p['attributes']['POSITION']); C=acc(p['attributes']['COLOR_0'])
# which triangles hang together
u,inv=np.unique(np.round(P*400).astype(int),axis=0,return_inverse=True); T=inv.ravel().reshape(-1,3); par=list(range(len(u)))
def f(x):
    while par[x]!=x: par[x]=par[par[x]]; x=par[x]
    return x
for a,c,e in T: ra=f(a); par[f(c)]=ra; par[f(e)]=ra
comp=np.array([f(t[0]) for t in T]); turret=np.zeros(len(T),bool)
for k in np.unique(comp):
    y=u[T[comp==k].ravel()][:,1]/400
    if y.min()>=1.94 and y.max()>2.06: turret|=comp==k
buf=b''; views=[]; accs=[]; meshes=[]; nodes=[]
def add(raw,ct,ty,cnt,extra={}):
    global buf
    views.append({'buffer':0,'byteOffset':len(buf),'byteLength':len(raw),'target':34962}); buf+=raw; buf+=b'\0'*(-len(buf)%4); accs.append({'bufferView':len(views)-1,'componentType':ct,'count':cnt,'type':ty,**extra}); return len(accs)-1
for name,m in (('sherman_hull',~turret),('sherman_turret',turret)):
    k=np.repeat(m,3); q=P[k].astype('<f4'); c=np.c_[np.round(np.clip(C[k],0,1)*255),np.full(k.sum(),255)].astype('u1')
    a=add(q.tobytes(),5126,'VEC3',len(q),{'min':q.min(0).tolist(),'max':q.max(0).tolist()}); e=add(c.tobytes(),5121,'VEC4',len(c),{'normalized':True})
    meshes.append({'name':name,'primitives':[{'attributes':{'POSITION':a,'COLOR_0':e}}]}); nodes.append({'name':name,'mesh':len(meshes)-1}); print(name,len(q)//3,'triangles')
J=json.dumps({'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':[0,1]}],'nodes':nodes,'meshes':meshes,'accessors':accs,'bufferViews':views,'buffers':[{'byteLength':len(buf)}]}).encode(); J+=b' '*(-len(J)%4)
open('iwotank.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(J)+len(buf))+struct.pack('<II',len(J),0x4E4F534A)+J+struct.pack('<II',len(buf),0x004E4942)+buf)
