exec(open('/home/user/ww2-battles-live/workshop/out/mapall.py').read().split("if __name__")[0])
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for f in ['bastogneold','bastogne']:
        g=b.new_page(viewport={'width':500,'height':300});er=[];g.on('pageerror',lambda e:er.append(str(e)));g.goto(f'http://127.0.0.1:{sv.server_port}/{f}_t.html',wait_until='domcontentloaded');g.wait_for_function('window.G',timeout=60000);g.wait_for_timeout(6000)
        for cp,pos in [('patrol',[(0,38,0),(-34,-12,0),(20,-8,0)]),('barrage',[(-6,-90,1.2),(-32,-120,0)]),('attack',[(-6,-205,1.57)])]:
            g.evaluate(f"G.ev(\"startPart('{cp}')\")");g.wait_for_timeout(2500)
            for x,z,y in pos:
                g.evaluate(f"G.ev('usingMouse=false;player.hp=100;player.pos.set({x},0,{z});foot.yaw={y};foot.pitch=0')");g.wait_for_timeout(2500)
                print(f,cp,x,z,g.evaluate("G.ev('[renderer.info.render.triangles,renderer.info.render.calls]')"),'scene+thinking ms',g.evaluate("G.ev(`(()=>{const t=performance.now();for(let i=0;i<60;i++){updateSoldiers(.016);updatePolish(.016)}return +((performance.now()-t)/60).toFixed(2)})()`)"))
        print(er[:2]);g.close()
    b.close()
