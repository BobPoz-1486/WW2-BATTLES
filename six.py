P='/home/user/ww2-battles-live/workshop/out/';s=open(P+'dday_v6.html',encoding='utf-8',newline='').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:110]); s=s.replace(a,b)
k=s.rindex("window.claude?.hot?.snapshot?.(");s=s[:k]+open(P+'film.js').read()+"\n"+s[k:]
rep('.hide{display:none!important}','''.hide{display:none!important}
#film{position:fixed;inset:0;z-index:40;pointer-events:none;display:none;cursor:pointer;touch-action:none}
body.film #film{display:block;pointer-events:auto}
#film.dark{background:#000}
#film::before,#film::after{content:"";position:absolute;left:0;right:0;height:0;background:#000}
#film::before{top:0}#film::after{bottom:0}
#film.bars::before,#film.bars::after{height:11vh}
#filmSkip{position:absolute;right:calc(16px + env(safe-area-inset-right));bottom:calc(14px + env(safe-area-inset-bottom));z-index:2;font:500 14px Oswald,sans-serif;color:#d9d4c2;opacity:.85}
#filmTitle{position:absolute;left:0;right:0;bottom:17vh;padding:0 20px;text-align:center;font:700 clamp(26px,5vw,46px) Oswald,sans-serif;color:#fff;text-shadow:0 3px 14px #000;opacity:0;transition:opacity .9s}
#filmTitle.on{opacity:1}
#orders{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-1deg);box-sizing:border-box;width:min(560px,88vw);padding:clamp(16px,4vh,30px) clamp(18px,4vw,36px);background:#dccfa9;background-image:linear-gradient(rgba(90,70,30,.10),rgba(255,250,225,.18) 40%,rgba(90,70,30,.16));color:#2b2417;box-shadow:0 14px 50px rgba(0,0,0,.8);font-family:"Courier New",Courier,monospace}
#orders b{display:block;font-size:clamp(13px,2.2vw,16px);letter-spacing:.14em;border-bottom:2px solid #2b2417;padding-bottom:7px;margin-bottom:12px}
#orderText{white-space:pre-wrap;font-weight:700;font-size:clamp(14px,2.5vw,19px);line-height:1.45;min-height:8.7em}
#stamp{position:absolute;right:4%;top:7%;padding:3px 10px;border:4px solid #a3261c;color:#a3261c;font:700 clamp(18px,3.4vw,28px) Oswald,sans-serif;letter-spacing:.08em;transform:rotate(-11deg);opacity:0}
#stamp.on{opacity:.78;animation:stampIn .16s ease-in}
@keyframes stampIn{from{transform:rotate(-11deg) scale(2.1);opacity:0}to{transform:rotate(-11deg) scale(1);opacity:.78}}
@media (prefers-reduced-motion:reduce){#stamp.on{animation:none}#filmTitle{transition:none}}
body.film #hud,body.film #hurt{visibility:hidden}''')
rep('<div id="fade"></div>','<div id="fade"></div>\n<div id="film"><div id="filmTitle"></div><div id="orders" class="hide"><b>FIELD ORDERS</b><div id="orderText"></div><div id="stamp">SECRET</div></div><div id="filmSkip">Tap or press any key to skip</div></div>')
i=s.index('id="qualityBtn"');j=s.index('</button>',i)+9;s=s[:j]+' <button class="btn alt" id="filmBtn" style="margin-top:10px">Film moments: On</button>'+s[j:]
rep("$('startBtn').onclick = startMission;","$('startBtn').onclick = () => playIntro('para', startMission);")
rep("$('manorBtn').onclick = () => startManor('manor');","$('manorBtn').onclick = () => playIntro('manor', () => startManor('manor'));")
rep("$('beachBtn').onclick = () => startBeach('boat');","$('beachBtn').onclick = () => playIntro('beach', () => startBeach('boat'));")
rep("$('groundBtn').onclick = startOnGround;","$('groundBtn').onclick = () => playIntro('ground', startOnGround);")
rep("  const dt = Math.min(0.05, (now - last) / 1000); last = now;","  const real = Math.min(0.05, (now - last) / 1000), opening = updateFilm(real), dt = filmTime(real); last = now;")
rep("if (phase !== 'menu' && phase !== 'end' && phase !== 'paused') quality.update(dt);","if (phase !== 'menu' && phase !== 'end' && phase !== 'paused' && phase !== 'film') quality.update(real);")
rep("  if (mapMode === 'beach') updateBeachFrame(dt); // the beach","  if (opening) {} // (the opening shots: the mission hasn't started yet)\n  else if (mapMode === 'beach') updateBeachFrame(dt); // the beach")
rep("  if (phase !== 'menu' && phase !== 'paused') updateGlideIn(dt);","  if (film.mode === 'outro') updateOutro(real); else if (phase !== 'menu' && phase !== 'paused' && !film.mode) updateGlideIn(dt);")
for f,end in (("endGround","function retryCheckpoint()"),("endBeach","/* ---------- HUD ---------- */"),("endManor","/* ---------- Soldiers and guns from the model files")):
    i=s.index("function "+f+"(success) {");j=s.index(end,i);b=s[i:j];assert b.count("show('end'); showBest();")==1
    s=s[:i]+b.replace("show('end'); showBest();","playOutro(success, () => { show('end'); showBest(); });")+s[j:]
rep("const n = manorGuns.filter(q => !q.dead).length; msg(n ?","const n = manorGuns.filter(q => !q.dead).length; if (!n) slowMoment(1.6); msg(n ?")
rep("explosion(T1.copy(mg.pos), 6); shake = Math.max(shake, 1.2); muffle(0.6);","explosion(T1.copy(mg.pos), 6); shake = Math.max(shake, 1.2); muffle(0.6); slowMoment(1.6);")
rep("  blowGap(gx);","  blowGap(gx); slowMoment(1.2);")
rep("  explosion(T1.set(-2.9, 0, -3.5).applyMatrix4(o.g.matrixWorld), 5);","  explosion(T1.set(-2.9, 0, -3.5).applyMatrix4(o.g.matrixWorld), 5); if (phase === 'plane') slowMoment(1.5);")
rep("function drawOverlay() {\n  g2.clearRect(0, 0, W, H);","function drawOverlay() {\n  g2.clearRect(0, 0, W, H); if (film.mode) return;")
open(P+'dday.html','w',encoding='utf-8',newline='').write(s)
