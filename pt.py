exec(open('/home/user/ww2-battles-live/workshop/out/mapall.py').read().split("if __name__")[0])
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':1024,'height':768},has_touch=True,is_mobile=True);g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));g.goto(f'http://127.0.0.1:{sv.server_port}/pearl_t.html');g.wait_for_function('window.G',timeout=60000);g.wait_for_timeout(4500);E=lambda c:g.evaluate('c=>G.ev(c)',c)
    cdp=c.new_cdp_session(g)
    def drag(x,y,dx,dy):
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
        for i in range(10): cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+dx*i/9,'y':y+dy*i/9}]});g.wait_for_timeout(60)
        g.wait_for_timeout(800)
    end=lambda:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    g.tap('#startBtn');g.wait_for_function("G.ev('film.arm<=0')",timeout=30000);g.wait_for_timeout(500);g.touchscreen.tap(500,300);g.wait_for_timeout(2500);y=E("yaw");drag(400,400,200,0);end();print('gunner',E("[film.mode,phase]"),'yaw moved',round(E("yaw")-y,2))
    E("CONFIG.damage.torpedo=34;DIFF=DIFFS.easy;nevada.hp=100;damageShip(nevada,20,V(260,5,0))");print('easy ship hp',E("nevada.hp"));E("DIFF=DIFFS.normal;blowUpArizona(false)");print('slow',E("film.slowT>0"))
    E("toMenu()");g.tap('#pilotMenuBtn');g.wait_for_timeout(300);g.tap('#pilotBtn');g.wait_for_function("G.ev('film.arm<=0')",timeout=30000);g.wait_for_timeout(500);g.touchscreen.tap(500,300);g.wait_for_timeout(1500)
    E("jet.onGround=false;jet.pos.y=400;jet.speed=90;jet.throttle=.8");r=E("[jet.pitch,jet.yaw]");drag(250,400,60,-60);r2=E("[jet.pitch,jet.yaw]");end();print('pilot',E("[film.mode,phase,camera.fov]"),[round(a-b,2) for a,b in zip(r2,r)],er,'cockpit',E("cockpit.visible"));b.close()
