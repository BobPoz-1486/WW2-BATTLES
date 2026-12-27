exec(open('/home/user/ww2-battles-live/workshop/out/mapall.py').read().split("if __name__")[0])
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for game,starts in [('carentan',["startPart('causeway')","startPart('street')","startPart('line')"]),('berlin',["startPart('plain')","startPart('street')","startPart('square')"]),('dday',["startOnGround()","startManor('manor')","startBeach('wade')"]),('pearl',["startGame()","startPilot()"]),('stalingrad',["startPart('street')","startPart('square')","startPart('snow')"]),('bastogne',["startPart('patrol')","startPart('mark')","startPart('village')"])]:
        g=b.new_page(viewport={'width':240,'height':160});er=[];g.on('pageerror',lambda e:er.append(str(e)));g.route('**/*.glb',lambda r:r.fulfill(status=404,body=''));g.goto(f'http://127.0.0.1:{sv.server_port}/{game}_t.html');g.wait_for_function('window.G',timeout=60000);t=[]
        for s in starts:g.evaluate('c=>G.ev(c)',s);g.wait_for_timeout(2500);t.append(g.evaluate("G.ev('renderer.info.render.triangles')"))
        print('no files',game,t,er[:3],repr(g.evaluate("(document.getElementById('modelLine')||{}).textContent")));g.close()
    b.close()
