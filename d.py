exec(open('/home/user/ww2-battles-live/workshop/out/mapall.py').read().split("if __name__")[0])
S={'carentan':"startPart('line')",'stalingrad':"startPart('snow')",'bastogne':"startPart('village')",'berlin':"startPart('street')",'dday':"startManor('manor')"}
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for f,st in S.items():
        c=b.new_context(viewport={'width':1024,'height':768},has_touch=True,is_mobile=True);g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)))
        g.goto(f'http://127.0.0.1:{sv.server_port}/{f}_t.html');g.wait_for_function('window.G',timeout=60000);g.wait_for_timeout(3500);E=lambda c:g.evaluate('c=>G.ev(c)',c)
        out=[]
        for d in ('easy','normal','hard'):
            g.tap(f'#menu [data-diff={d}]');E(st);g.wait_for_timeout(300)
            r=E("(()=>{phase='foot';player.hp=100;player.invuln=0;hitPlayerFoot(20,{x:0,z:0});const h=player.hp;return [DIFF.name,h,DIFF.aim]})()");out.append(r)
            if f=='carentan' and d=='easy': print(E("JSON.stringify(soldiers.filter(s=>!s.de).map(s=>[s.role,s.pos.x|0,+s.pos.z.toFixed(1),s.crouch,s.alive]))"),E("[groundY(4,2),player.pos.x,player.pos.z,foot.yaw]"))
            E("toMenu()");g.wait_for_timeout(200)
        # film skipped by a tap, then real touch: look and move
        g.tap('#startBtn' if f!='dday' else '#manorBtn');g.wait_for_function("G.ev('film.arm<=0')",timeout=30000);g.wait_for_timeout(400);g.touchscreen.tap(500,400);g.wait_for_timeout(700)
        s0=E("[film.mode,phase,document.body.className]");y0=E("foot.yaw")
        cdp=c.new_cdp_session(g)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':700,'y':300}]})
        for i in range(8): cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':700+i*20,'y':300}]});g.wait_for_timeout(30)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});g.wait_for_timeout(300)
        print(f,out,s0,'turned',round(E("foot.yaw")-y0,2),er);c.close()
    b.close()
