# look.py out.png game "js to start" wait "js to place camera/player" ...  -> contact sheet
exec(open('/home/user/ww2-battles-live/workshop/out/mapall.py').read().split("if __name__")[0])
import json
from PIL import Image
def run(shots,out,cols=3,size=(860,484)):
    im=[]
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        cur=None;g=None
        for game,start,wait,place in shots:
            if game!=cur:
                if g: print(cur,'ERR',er[:4],g.evaluate("(document.getElementById('modelLine')||{}).textContent"));g.close()
                g=b.new_page(viewport={'width':size[0],'height':size[1]});er=[];g.on('pageerror',lambda e:er.append(str(e)));g.on('console',lambda m:er.append(m.text) if m.type=='error' and 'Failed to load' not in m.text else None)
                g.goto(f'http://127.0.0.1:{sv.server_port}/{game}_t.html',wait_until='domcontentloaded');g.wait_for_function('window.G',timeout=60000);g.wait_for_timeout(3500);cur=game
            if start: g.evaluate('c=>G.ev(c)',start);g.wait_for_timeout(wait)
            if place: g.evaluate('c=>G.ev(c)',place);g.wait_for_timeout(900)
            t=g.evaluate("G.ev('[renderer.info.render.triangles,renderer.info.render.calls]')");print(game,start[:40],t)
            g.screenshot(path='/tmp/s.png');im.append(Image.open('/tmp/s.png').convert('RGB').copy())
        print(cur,'ERR',er[:4],g.evaluate("(document.getElementById('modelLine')||{}).textContent"));b.close()
    w,h=640,360;o=Image.new('RGB',(cols*w,-(-len(im)//cols)*h))
    for i,x in enumerate(im):o.paste(x.resize((w,h)),(w*(i%cols),h*(i//cols)))
    o.save(out)
ALL=[('dday',"document.getElementById('startBtn').click()",6000,''),
('dday',"startOnGround()",5500,''),('dday',"startManor('manor')",5500,''),('dday',"startBeach('boat')",6500,''),('dday',"startBeach('wade')",6000,''),('dday',"",0,"player.pos.set(-30,0,-60);foot.yaw=0;foot.pitch=.05"),
('pearl',"startGame()",7000,''),('pearl',"",3000,''),
('stalingrad',"startPart('shore')",5500,''),('stalingrad',"startPart('street')",5500,"player.pos.set(0,0,-140);foot.yaw=0;foot.pitch=.05"),('stalingrad',"startPart('hold')",5500,''),('stalingrad',"startPart('snow')",5500,''),
('bastogne',"startPart('patrol')",5500,''),('bastogne',"startPart('barrage')",5500,''),('bastogne',"startPart('mark')",5500,''),('bastogne',"startPart('village')",5500,'')]
if __name__=='__main__': run(ALL,sys.argv[1])
