exec(open('/home/user/ww2-battles-live/workshop/out/mapall.py').read().split("if __name__")[0])
A={'carentan':['causeway','gate','dawn','street','sniper','line','tank','wave3'],'stalingrad':['boat','shore','street','house','square','hold','tanks','snow','plaza','store','cellar'],'bastogne':['patrol','barrage','attack','mark','drop','strike','village','tanks','linkup'],'berlin':['barrage','plain','canal','slope','top','square','hall','roof','street','houses','bridge']}
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    f=sys.argv[1];g=b.new_page(viewport={'width':240,'height':160});er=[];g.on('pageerror',lambda e:er.append(str(e)));g.goto(f'http://127.0.0.1:{sv.server_port}/{f}_t.html',wait_until='domcontentloaded');g.wait_for_function('window.G',timeout=60000)
    g.evaluate("setInterval(()=>{G.player.hp=100},20)")
    for cp in A[f]:
        n=len(er);g.evaluate(f"G.ev(\"startPart('{cp}')\")");g.evaluate("G.keys.KeyW=true");g.wait_for_timeout(6000 if cp not in('hold','line') else 26000)
        r=g.evaluate("[G.foot.stage,G.phase,G.blocked(G.player.pos.x,G.player.pos.z)?'STUCK':'',G.soldiers.filter(s=>s.de&&s.alive).length]");x=''
        if cp=='hold': x=g.evaluate("G.soldiers.filter(s=>s.wave).map(s=>[Math.round(s.pos.x),Math.round(s.pos.z),s.alive?1:0].join('/')).join(' ')")
        print(f,cp,r,x,er[n:n+2])
    b.close()
