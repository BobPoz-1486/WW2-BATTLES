# makes pearl_moves.js (the sailors' moves at Pearl Harbor) out of clips.json. See bake_run.js for how clips.json is made; clips wanted: the second names below.
#   python3 moves/pack_sailors.py [folder with clips.json]
import json,base64,struct,os,sys
H=os.path.dirname(os.path.abspath(__file__));c=json.load(open(os.path.join(sys.argv[1] if len(sys.argv)>1 else H,'clips.json')))['clips'];out={}
def pack(name,src,step=1,loop=False,a=0,b=None):
    f=[r[:60] for r in c[src]['f']];z=c[src]['z'];n=len(f)-1;d=c[src]['d'];stride=0
    if loop:
        k=max(range(n),key=lambda i:z[i][0]);f=f[:n];f=f[k:]+f[:k]+[f[k]];stride=2*(max(r[0] for r in z)-min(r[0] for r in z)) # ground covered in one round of steps
    b=n if b is None else b;d=d*(b-a)/n if b>a else 1;g=f[a:b+1:step]
    if step>1 and (b-a)%step: g.append(f[b])
    for i in range(1,len(g)):
        for q in range(4,60,4):
            if sum(x*y for x,y in zip(g[i][q:q+4],g[i-1][q:q+4]))<0:g[i][q:q+4]=[-x for x in g[i][q:q+4]]
    out[name]=(round(d,3),len(g),round(stride,2),base64.b64encode(b''.join(struct.pack('<60h',*[max(-32767,min(32767,round(v*8192))) for v in r]) for r in g)).decode());print(name,out[name][:3],len(out[name][3]))
pack('idle','idle-a',3);pack('talk','idle-talking',3);pack('stepL','strafe-left',1);pack('stepR','strafe-right',1);pack('pickup','pick-up',2);pack('crouch','crouch-idle',5);pack('cheer','cheer-one-arms',2)
pack('fist','victory-fist-pump',2);pack('tend','fixing-kneeling',3);pack('sit','sit-ground-idle',5);pack('lie','sleeping',1,False,0,0);pack('jog','jog',1,True);pack('sprint','sprint',1,True);pack('carry','walk-carry',2,True);pack('haul','rope-pull',2)
pack('duck','defend',2);pack('wave','help-two-arms',2);pack('aim','rifle-fire',1);pack('walk','walk',2,True)
s="""/* Sailors' moves, packed small: made from the free human animation library by Quaternius, as shared by Mesh2Motion
   (github.com/Mesh2Motion/mesh2motion-app). Their licence is CC0: free for any use. Used by pearl_crew.js.
   name: [seconds, pictures, metres walked in one round, data]. Each picture is 60 numbers (x 8192): hips x y z, height off the ground, then how 14 parts are turned. */
const SEA_MOVES = {
"""+''.join("  %s: [%s, %d, %s, '%s'],\n"%(k,*v) for k,v in out.items())+"};\n"
open(os.path.join(H,'..','pearl_moves.js'),'w').write(s);print(len(s))
