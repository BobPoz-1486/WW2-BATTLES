import json,base64,struct,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
c=json.load(open('clips.json'))['clips'];out={}
def pack(name,src,a=0,b=None,loop=False):
    f=[r[:60] for r in c[src]['f']];z=c[src]['z'];n=len(f)-1;d=c[src]['d']
    if loop: # start every walking clip with the same foot furthest forward, so they can be mixed
        k=max(range(n),key=lambda i:z[i][0]);f=f[:n];f=f[k:]+f[:k]+[f[k]]
    if a or b is not None:
        b=n if b is None else b;d=d*(b-a)/n if b>a else 1;f=f[a:b+1]
    for i in range(1,len(f)):
        for q in range(4,60,4):
            if sum(x*y for x,y in zip(f[i][q:q+4],f[i-1][q:q+4]))<0:f[i][q:q+4]=[-x for x in f[i][q:q+4]]
    out[name]=(round(d,3),len(f),base64.b64encode(b''.join(struct.pack('<60h',*[round(v*8192) for v in r]) for r in f)).decode())
pack('idle','rifle-idle');pack('walk','rifle-walk',loop=True);pack('run','rifle-run',loop=True);pack('aim','rifle-fire');pack('reload','rifle-reload');n=len(c['kneel']['f'])-1;pack('kneel','kneel',n,n);pack('stroll','walk-relaxed',loop=True);pack('stand','idle-subtle',0,0)
for x in 'abd':pack('fall'+x.upper(),'death-'+x)
s="""/* Soldiers' moves, packed small: made from the free human animation library by Quaternius, as shared by Mesh2Motion
   (github.com/Mesh2Motion/mesh2motion-app). Their licence is CC0: free for any use. Used by manor_men.js.
   name: [seconds, pictures, data]. Each picture is 60 numbers (x 8192): hips x y z, height off the ground, then how 14 parts are turned. */
const MEN_MOVES = {
"""+''.join("  %s: [%s, %d, '%s'],\n"%(k,*v) for k,v in out.items())+"};\n"
open('../manor_moves.js','w').write(s);print(len(s))
