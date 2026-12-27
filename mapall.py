import functools,http.server,threading,sys,base64
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='/home/user/ww2-battles-live/workshop/site'));threading.Thread(target=sv.serve_forever,daemon=True).start()
MAP='''(sc)=>{const G=window.G,R=G.GRID,w=R.nx*R.cs,h=R.nz*R.cs,c=document.createElement('canvas');c.width=w*sc;c.height=h*sc;const g=c.getContext('2d');
const col=['#c3cfa8','#2c3a22','#c08a3a','#e0a040','#7fb4d8','#a060a0'];for(let j=0;j<R.nz;j++)for(let i=0;i<R.nx;i++){g.fillStyle=col[R.a[j*R.nx+i]]||'#f0f';g.fillRect(i*R.cs*sc,j*R.cs*sc,R.cs*sc,R.cs*sc)}
g.strokeStyle='rgba(0,0,0,.25)';g.fillStyle='#000';g.font='10px sans-serif';for(let x=Math.ceil(R.x0/20)*20;x<R.x0+w;x+=20){g.beginPath();g.moveTo((x-R.x0)*sc,0);g.lineTo((x-R.x0)*sc,h*sc);g.stroke();g.fillText(x,(x-R.x0)*sc+1,10)}
for(let z=Math.ceil(R.z0/20)*20;z<R.z0+h;z+=20){g.beginPath();g.moveTo(0,(z-R.z0)*sc);g.lineTo(w*sc,(z-R.z0)*sc);g.stroke();g.fillText(z,1,(z-R.z0)*sc-1)}
for(const s of G.soldiers){if(!s.alive)continue;g.fillStyle=s.de?'red':'blue';g.fillRect((s.pos.x-R.x0)*sc-2,(s.pos.z-R.z0)*sc-2,5,5)}g.fillStyle='magenta';g.fillRect((G.player.pos.x-R.x0)*sc-3,(G.player.pos.z-R.z0)*sc-3,7,7);return c.toDataURL()}'''
JOBS=[('carentan','causeway',2),('carentan','dawn',2),('carentan','street',4),('carentan','line',3),('stalingrad','street',2),('stalingrad','shore',2),('stalingrad','square',4),('stalingrad','snow',3),('bastogne','patrol',3),('bastogne','mark',3),('bastogne','village',2.5),('berlin','plain',2),('berlin','street',3),('berlin','square',4),('dday','startOnGround()',2),("dday","startManor('manor')",5),('dday',"startBeach('wade')",2)]
if __name__=='__main__':
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    cur=None
    for f,cp,sc in JOBS:
        if len(sys.argv)>1 and f not in sys.argv[1:]: continue
        g=b.new_page(viewport={'width':320,'height':200});g.goto(f'http://127.0.0.1:{sv.server_port}/{f}_t.html',wait_until='domcontentloaded');g.wait_for_function('window.G',timeout=60000)
        g.evaluate('c=>G.ev(c)',cp if '(' in cp else f"startPart('{cp}')");g.wait_for_timeout(1500)
        open(f'/home/user/ww2-battles-live/workshop/m_{f}_{cp.split('(')[0]}.png','wb').write(base64.b64decode(g.evaluate(MAP,sc).split(',')[1]));print(f,cp,g.evaluate("[G.foot.stage,G.phase,G.soldiers.filter(s=>s.de&&s.alive).length,G.player.pos.x,G.player.pos.z]"));g.close()
    b.close()
