exec(open('/home/user/ww2-battles-live/workshop/out/mapall.py').read().split("if __name__")[0])
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':300,'height':200});er=[];g.on('pageerror',lambda e:er.append(str(e)));g.goto(f'http://127.0.0.1:{sv.server_port}/bastogne_t.html',wait_until='domcontentloaded');g.wait_for_function('window.G',timeout=60000)
    g.evaluate("G.ev(\"startPart('attack')\")");g.wait_for_timeout(3000)
    print('heights',g.evaluate("G.ev('[Math.min(...TER.h),Math.max(...TER.h),TER.craters.length]')"))
    print('steepest walkable',g.evaluate("G.ev(`(()=>{let m=0,at=0;for(let z=-240;z<50;z++)for(let x=-120;x<24;x++){if(gridAt(x,z))continue;const s=Math.hypot(groundY(x+1,z)-groundY(x,z),groundY(x,z+1)-groundY(x,z));if(s>m){m=s;at=[x,z]}}return [m,at]})()`)"))
    print('seen from your hole: standing/crouched, share of the wave paths by distance out',g.evaluate("""G.ev(`(()=>{const PH=HOLES[HOLES.length-4],o={};for(const e of [0.7,0.45])o[e]=[-26,-42,-54,-66,-80,-92,-110].map(x=>{let n=0,t=0;for(let z=-160;z>-237;z-=3){t++;if(!terHides(PH[0],PH[1],e,x,z,1.5))n++}return Math.round(100*n/t)});return JSON.stringify(o)})()`)"""))
    print('ditch: share hidden from the field gun, crouched / standing / beside it',g.evaluate("""G.ev(`(()=>{const f=(dx,e)=>{let n=0,t=0;for(let z=-90;z>-205;z-=3){let bx=0,bh=9;for(let x=-36;x<-27;x+=.5)if(groundY(x,z)<bh){bh=groundY(x,z);bx=x}t++;if(terHides(FIELD_NEST.x,FIELD_NEST.z,1,bx+dx,z,e))n++}return Math.round(100*n/t)};return [f(0,.93),f(0,1.53),f(7,1.53)]})()`)"""))
    # a whole attack on its own: does it end?
    g.evaluate("setInterval(()=>{G.player.hp=100},20)")
    for k in range(9):
        g.wait_for_timeout(15000);print(g.evaluate("G.ev('[Math.round(foot.stageT),foot.stage,foot.wave,soldiers.filter(s=>s.de&&s.alive).length,soldiers.filter(s=>!s.de&&s.alive).length,tank.state]')"))
    print('ERR',er[:3]);b.close()
