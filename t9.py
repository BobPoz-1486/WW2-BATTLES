exec(open('/home/user/ww2-battles-live/workshop/out/mapall.py').read().split("if __name__")[0])
from PIL import Image
import sys
G9={'pearl':[('gunner','startBtn','endGame()'),('pilot','pilotBtn','endGame()')],'carentan':[('causeway','startBtn','endPart(true)'),('town','townBtn','endPart(true)'),('gulch','gulchBtn','endPart(true)')],
'stalingrad':[('volga','startBtn','endPart(true)'),('house','part2Btn','endPart(true)'),('push','part3Btn','endPart(true)')],'bastogne':[('woods','startBtn','endPart(true)'),('drop','part2Btn','endPart(true)'),('xmas','part3Btn','endPart(true)')],
'berlin':[('volga','startBtn','endPart(true)'),('push','part2Btn','endPart(true)'),('house','part3Btn','endPart(true)')]}
for f in sys.argv[1:]:
  im=[]
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':640,'height':360});er=[];g.on('pageerror',lambda e:er.append(str(e)));g.goto(f'http://127.0.0.1:{sv.server_port}/{f}_t.html');g.wait_for_function('window.G',timeout=60000);g.wait_for_timeout(4500)
    E=lambda c:g.evaluate('c=>G.ev(c)',c)
    def snap():g.screenshot(path='/tmp/s9.png');im.append(Image.open('/tmp/s9.png').convert('RGB').copy())
    for part,btn,end in G9[f]:
        g.evaluate("i=>document.getElementById(i).click()",btn);g.wait_for_function("G.ev('film.arm<=0&&film.mode===\"intro\"')",timeout=30000)
        for i in range(3):
            E(f"film.t=Math.max(film.t,{i}*FILM.shotSecs+.5)");g.wait_for_timeout(500);E(f"film.t={i}*FILM.shotSecs+1.0");g.wait_for_timeout(200);snap()
        E("film.t=3*FILM.shotSecs+.5");g.wait_for_function("G.ev('film.stamped')",timeout=60000);g.wait_for_timeout(200);snap()
        g.wait_for_function("G.ev('film.mode===null')",timeout=60000);g.wait_for_timeout(1500);st=E("[phase,document.body.className]");
        E("typeof player==='object'&&(player.hp=100)");E(end);g.wait_for_timeout(300);E("film.t=3");g.wait_for_timeout(500);snap();g.wait_for_function("G.ev('film.mode===null')",timeout=30000);g.wait_for_timeout(200)
        print(f,part,st,g.evaluate("[document.getElementById('end').className,document.getElementById('campLine').textContent,localStorage.getItem('ww2-progress')]"),er[:3]);snap()
    b.close()
  o=Image.new('RGB',(6*400,-(-len(im)//6)*225))
  for i,x in enumerate(im):o.paste(x.resize((400,225)),(400*(i%6),225*(i//6)))
  o.save(f'/tmp/f_{f}.png')
