exec(open('/home/user/ww2-battles-live/workshop/out/mapall.py').read().split("if __name__")[0])
from PIL import Image
import sys
im=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':800,'height':450});er=[];g.on('pageerror',lambda e:er.append(str(e)));g.goto(f'http://127.0.0.1:{sv.server_port}/dday_t.html');g.wait_for_function('window.G',timeout=60000);g.wait_for_timeout(5000)
    E=lambda c:g.evaluate('c=>G.ev(c)',c)
    def snap():g.screenshot(path='/tmp/s.png');im.append(Image.open('/tmp/s.png').convert('RGB').copy())
    for part,btn in [('para','startBtn'),('ground','groundBtn'),('manor','manorBtn'),('beach','beachBtn')]:
        g.evaluate("i=>document.getElementById(i).click()",btn);g.wait_for_function("G.ev('film.arm<=0')",timeout=30000)
        for i in range(3):
            E(f"film.t=Math.max(film.t,{i}*FILM.shotSecs+.9)");g.wait_for_timeout(700);E(f"film.t={i}*FILM.shotSecs+1.1");g.wait_for_timeout(250);snap()
        E("film.t=3*FILM.shotSecs+.5");g.wait_for_function("G.ev('film.stamped')",timeout=60000);g.wait_for_timeout(300);snap()
        m=E("mt");g.wait_for_function("G.ev('film.mode===null')",timeout=60000);print(part,E("[phase,mt,film.mt,foot.stage,rifleView.visible,document.body.className]"));g.wait_for_timeout(300)
    # skipping
    g.evaluate("document.getElementById('manorBtn').click()");g.wait_for_function("G.ev('film.arm<=0')",timeout=30000);g.wait_for_timeout(500);g.keyboard.press('g');g.wait_for_timeout(200);print('skip',E("[film.mode,phase,foot.nades]"))
    g.wait_for_timeout(3500)
    # slow motion + ending at the manor
    E("player.hp=100;player.pos.set(-12,0,-33);foot.yaw=.2;manorGuns.forEach((q,i)=>{if(i)setGun(q,true)});blowGun(manorGuns[0])");a=E("[mt,performance.now()]");g.wait_for_timeout(600);c=E("[mt,performance.now(),film.slowT]");print('slow rate',round((c[0]-a[0])/((c[1]-a[1])/1000),2),c[2]);snap()
    g.wait_for_timeout(2500);a=E("[mt,performance.now()]");g.wait_for_timeout(800);c=E("[mt,performance.now()]");print('normal rate',round((c[0]-a[0])/((c[1]-a[1])/1000),2))
    for fn,start in [('endManor',None),('endBeach',"startBeach('bluff')"),('endGround',"startOnGround();player.pos.set(VX,0,VZ+6)")]:
        if start:E(start);g.wait_for_timeout(4500)
        E(fn+"(true)");g.wait_for_timeout(600);E("film.t=2.2");g.wait_for_timeout(1500);E("film.t=3.4");g.wait_for_timeout(500);snap();g.wait_for_function("G.ev('film.mode===null')",timeout=30000);g.wait_for_timeout(300);print(fn,g.evaluate("[document.getElementById('end').className,document.getElementById('endTitle').textContent]"))
    snap();E("startManor('manor')");g.wait_for_timeout(800);E("endManor(false)");print('lost: straight to results',E("film.mode"),g.evaluate("document.getElementById('end').className"))
    print('ERR',er[:5]);b.close()
o=Image.new('RGB',(4*480,-(-len(im)//4)*270))
for i,x in enumerate(im):o.paste(x.resize((480,270)),(480*(i%4),270*(i//4)))
o.save('/home/user/ww2-battles-live/workshop/f.png')
