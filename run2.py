exec(open('/home/user/ww2-battles-live/workshop/out/mapall.py').read().split("if __name__")[0])
GO='''window.go=(tx,tz,near=1.2,ms=60000)=>new Promise(res=>{const G=window.G,R=G.GRID,cs=R.cs,ci=x=>Math.floor((x-R.x0)/cs),cj=z=>Math.floor((z-R.z0)/cs);let t0=performance.now(),D=null;
const bfs=()=>{D=new Map();const q=[[ci(tx),cj(tz)]];D.set(q[0][1]*R.nx+q[0][0],0);while(q.length){const n=q.shift();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const i=n[0]+a,j=n[1]+b,k=j*R.nx+i;if(i<0||j<0||i>=R.nx||j>=R.nz||R.a[k]||D.has(k))continue;D.set(k,D.get(n[1]*R.nx+n[0])+1);q.push([i,j])}}};bfs();
const id=setInterval(()=>{G.player.hp=100;const P=G.player.pos,d=Math.hypot(P.x-tx,P.z-tz),end=r=>{clearInterval(id);G.keys.KeyW=G.keys.ShiftLeft=false;res(r)};if(d<near)return end(true);if(performance.now()-t0>ms)return end([+P.x.toFixed(1),+P.z.toFixed(1)]);
let i=ci(P.x),j=cj(P.z),best=null,bd=1e9;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[0,0]]){const k=(j+b)*R.nx+i+a,v=D.get(k);if(v!==undefined&&v<bd){bd=v;best=[i+a,j+b]}}if(!best)return end('lost');const wx=d<cs*1.5?tx:R.x0+(best[0]+.5)*cs,wz=d<cs*1.5?tz:R.z0+(best[1]+.5)*cs;G.foot.yaw=Math.atan2(-(wx-P.x),-(wz-P.z));G.keys.KeyW=true;G.keys.ShiftLeft=true},25)})'''
def page(b,f,start):
    g=b.new_page(viewport={'width':320,'height':200});g.er=[];g.on('pageerror',lambda e:g.er.append(str(e)));g.goto(f'http://127.0.0.1:{sv.server_port}/{f}_t.html',wait_until='domcontentloaded');g.wait_for_function('window.G',timeout=60000);g.add_script_tag(content=GO);g.evaluate('c=>G.ev(c)',start);g.wait_for_timeout(1500);g.evaluate("setInterval(()=>{G.player.hp=100},20)");return g
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    if sys.argv[1]=='manor':
        g=page(b,'dday',"startManor('manor')");st=lambda:g.evaluate("[G.foot.stage,G.phase,G.foot.checkpoint,G.foot.score,G.ev('manorGuns.filter(g=>g.dead).length'),G.soldiers.filter(s=>s.de&&s.alive).length]")
        print(st(),'trench',g.evaluate('go(-59,-29)'),st())
        for x,z in [(-36,-40.4),(-12,-43),(18,-37.2),(12,-40.4),(36,-43)]:
            r=g.evaluate('([x,z])=>go(x,z,1)',[x,z]);g.wait_for_timeout(300);u=g.evaluate("G.ev('manorUseKind')");g.keyboard.press('e');g.wait_for_timeout(500)
            if u=='gun':
                for _ in range(40):
                    g.wait_for_timeout(700)
                    if g.evaluate("G.ev('manorPlaceT<0&&manorGuns.every(g=>g.fuse<0)')"):break
            print((x,z),r,u,st())
        print('back',g.evaluate('go(0,30,1.5)'),st());g.wait_for_timeout(14000);print(g.evaluate("[G.phase,document.getElementById('endTitle').textContent,document.getElementById('endStats').textContent]"))
        for c in ["startManor('manorGuns')","startBeach('wade')","startManor('manor')","startOnGround()","startManor('manor')","toMenu()"]: g.evaluate('c=>G.ev(c)',c);g.wait_for_timeout(1500);print(c,g.evaluate("[G.mapMode,G.phase,G.GRID.nx,G.ev('scene.children.filter(o=>o.visible).length')]"))
        print('ERR',g.er[:4])
    if sys.argv[1]=='stairs':
        g=page(b,'stalingrad',"startPart('hold')");fl=lambda:g.evaluate("[G.ev('pfloor'),+G.ev('pfy').toFixed(1),G.ev('houseUseKind()')]");print('start',fl())
        for d,x in [('up',-1),('up',-1),('down',1),('down',1),('down',1),('up',-1),('down',1),('up',0.5),('up',-1),('up',-1),('down',0.6)]:
            r=g.evaluate('x=>go(x,-10.3,0.35,20000)',x);g.wait_for_timeout(350);k=fl();g.keyboard.press('e');g.wait_for_timeout(900);print(d,r,k,'->',fl())
        for w in range(3):
            pass
        print('ERR',g.er[:4])
    b.close()
