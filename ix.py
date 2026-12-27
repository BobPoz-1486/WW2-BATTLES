exec(open('/home/user/ww2-battles-live/workshop/out/mapall.py').read().split("if __name__")[0])
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':1024,'height':768});g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)))
    g.goto(f'http://127.0.0.1:{sv.server_port}/index.html')
    g.evaluate("""()=>{localStorage.setItem('ww2-stalingrad-p1',JSON.stringify({medal:2,time:412,score:5200}));localStorage.setItem('ww2-dday-para-best','4300');localStorage.setItem('ww2-progress',JSON.stringify({'pearl-1':{done:true,medal:3,score:9100,diff:2},'pearl-2':{done:true,medal:1,score:4000,diff:0}}));localStorage.setItem('ww2-name-0','<b>Bob</b>')}""");g.reload();g.wait_for_timeout(500);g.screenshot(path='/tmp/i1.png',full_page=True)
    g.click('text=Player 2');g.click('text=Change name');g.fill('#nameBox','Test boy');g.click('text=Save name');g.click('text=Easy');print(g.evaluate("[localStorage.getItem('ww2-player'),localStorage.getItem('ww2-difficulty-p2'),localStorage.getItem('ww2-name-1'),document.getElementById('sum').textContent]"))
    for bad in ['null','[]','5','{"pearl-1":null}','x{']: g.evaluate("v=>{localStorage.setItem('ww2-progress-p2',v);localStorage.setItem('ww2-stalingrad-p1-p2',v)}",bad);g.reload();print(bad,g.evaluate("document.querySelectorAll('.b').length"),er)
    g.set_viewport_size({'width':390,'height':800});g.wait_for_timeout(200);print('overflow',g.evaluate("document.documentElement.scrollWidth"));g.screenshot(path='/tmp/i2.png');b.close()
from PIL import Image
a=Image.open('/tmp/i1.png');d=Image.open('/tmp/i2.png');o=Image.new('RGB',(a.width+d.width+20,max(a.height,d.height)));o.paste(a,(0,0));o.paste(d,(a.width+20,0));o.save('/tmp/i.png')
