import http.server,threading,functools
from playwright.sync_api import sync_playwright
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory='/tmp/live');H.log_message=lambda *a:None
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory='/tmp/live',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);threading.Thread(target=sv.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{sv.server_port}/'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':700,'height':380});er=[];miss=[];g.on('pageerror',lambda e:er.append(str(e)));g.on('response',lambda r:miss.append(r.url) if r.status==404 and 'favicon' not in r.url else None)
    g.route('**/three.min.js',lambda r:r.fulfill(path='/tmp/three.min.js',content_type='text/javascript'));g.route('**/GLTFLoader.js',lambda r:r.fulfill(path='/tmp/GLTFLoader.js',content_type='text/javascript'))
    g.goto(U);L=g.evaluate("[...document.querySelectorAll('a')].map(a=>a.getAttribute('href'))");print('front page links',L)
    for h in [x for x in L if x and x.endswith('.html')]:
        er.clear();miss.clear();g.goto(U+h);g.wait_for_timeout(5500);line=g.evaluate("(document.getElementById('modelLine')||{}).textContent");back=g.evaluate("[...document.querySelectorAll('a')].some(a=>/index\\.html|^\\.\\/?$|^\\/?$/.test(a.getAttribute('href')||''))")
        g.evaluate("document.getElementById('startBtn').click()");g.wait_for_timeout(5000);print(h,'| errors',er[:2],'| missing',miss,'| back button',back,'|',line)
    b.close()
