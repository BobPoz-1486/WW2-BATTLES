exec(open('/home/user/ww2-battles-live/workshop/out/mapall.py').read().split("if __name__")[0])
G={'pearl':['startGame()','startPilot()'],'dday':['startOnGround()',"startManor('manor')","startBeach('wade')"],'carentan':["startPart('causeway')","startPart('street')"],'stalingrad':["startPart('street')","startPart('square')"],'bastogne':["startPart('patrol')","startPart('village')"],'berlin':["startPart('street')"]}
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    for f,ss in G.items():
        g=b.new_page(viewport={'width':240,'height':160});er=[];g.on('pageerror',lambda e:er.append(str(e)));g.goto(f'http://127.0.0.1:{sv.server_port}/{f}_t.html');g.wait_for_function('window.G',timeout=60000);g.wait_for_timeout(2500);E=lambda c:g.evaluate('c=>G.ev(c)',c)
        E("initAudio();window.an=ac.createAnalyser();an.fftSize=16384;master.connect(an);window.lev=()=>{const d=new Float32Array(16384);an.getFloatTimeDomainData(d);return +Math.sqrt(d.reduce((s,v)=>s+v*v,0)/d.length).toFixed(4)}")
        out=[]
        for st in ss:
            E(st);g.wait_for_timeout(5000);r=E("[phase,WAR.vol,+WAR.gain.gain.value.toFixed(2),WAR.loops.length,WAR.blasts.length]");l=[]
            for _ in range(8): l.append(E("lev()"));g.wait_for_timeout(350)
            out.append((st,r,'level',round(sum(l)/8,3),'max',max(l)))
        E("slowMoment()");g.wait_for_timeout(300);s=E("WAR.loops.map(l=>+l.s.playbackRate.value.toFixed(2))");E("pauseGame()");g.wait_for_timeout(1500);q=E("[phase,+WAR.gain.gain.value.toFixed(3)]");E("resumeGame()");g.wait_for_timeout(1500)
        print(f,out,'slow',s,'paused',q,er);g.close()
    g=b.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));g.route('**/*.wav',lambda r:r.fulfill(status=404,body=''));g.goto(f'http://127.0.0.1:{sv.server_port}/berlin_t.html');g.wait_for_function('window.G',timeout=60000);g.evaluate("G.ev(\"startPart('street')\")");g.wait_for_timeout(3000);g.evaluate("G.ev('slowMoment()')");g.wait_for_timeout(500);print('no sound files:',g.evaluate("G.ev('[phase,WAR.loops.length]')"),er);b.close()
