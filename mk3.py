exec(open('/home/user/ww2-battles-live/workshop/out/mapall.py').read().split("if __name__")[0])
import sys
F=['hedgerow','stalingrad','bulge','omaha','c47_cabin','pearl','trooper_soviet','trooper_winter']
only=sys.argv[1:] or F
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page();g.on('pageerror',lambda e:print('ERR',e));g.goto(f'http://127.0.0.1:{sv.server_port}/models.html');g.wait_for_timeout(500)
    for n in only:
        r=g.evaluate('n=>make(n)',n);d=base64.b64decode(r['b64']);open(f'/home/user/ww2-battles-live/workshop/out/models/{n}.glb','wb').write(d);open(f'/home/user/ww2-battles-live/workshop/site/{n}.glb','wb').write(d);print(n,len(d),r['tris'])
        u=g.evaluate('([n,c])=>sheet(n,null,c,440,360)',[n,4 if n!='c47_cabin' else 1]);open(f'/home/user/ww2-battles-live/workshop/sh_{n}.png','wb').write(base64.b64decode(u.split(',')[1]))
    b.close()
