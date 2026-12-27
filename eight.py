# last step for all six battles: players and difficulty, campaign record, film moments. Reads stage/*.html, writes the finished pages.
import re,sys
P='/home/user/ww2-battles-live/workshop/out/';R=lambda f:open(P+f,encoding='utf-8',newline='').read()
CAMP=R('camp.js');CORE=R('film_core.js');GROUND=R('film_ground.js')
six=R('six.py');CSS=six[six.index("#film{position:fixed"):six.index("'''",six.index("#film{position:fixed"))]
CSS+='''
.diff{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:4px 0 14px}
.diff button{font:500 16px Oswald,sans-serif;min-height:44px;padding:6px 18px;border-radius:6px;border:2px solid var(--paper);background:transparent;color:var(--paper);cursor:pointer}
.diff button[aria-pressed=true]{background:var(--paper);color:#1d2215}
.diff button:focus-visible{outline:3px solid #ffe27a;outline-offset:2px}
.diff span{font:500 15px Oswald,sans-serif}
#campLine{font-weight:700}'''
ROW='<div class="diff" role="group" aria-label="Difficulty"><span><b class="who"></b>, level:</span><button data-diff="easy">Easy</button><button data-diff="normal">Normal</button><button data-diff="hard">Hard</button></div>\n    '
FILMHTML='<div id="film"><div id="filmTitle"></div><div id="orders" class="hide"><b>FIELD ORDERS</b><div id="orderText"></div><div id="stamp">SECRET</div></div><div id="filmSkip">Tap or press any key to skip</div></div>'
s='';name=''
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(name,'MISS',s.count(a),a[:110]); s=s.replace(a,b)
def fn(head,f):
    global s
    i=s.index(head);j=s.index("\n}\n",i);s=s[:i]+f(s[i:j])+s[j:]
def common(game,parts,ground=True):
    global s,name
    name=game; s=R('stage/'+game+'.html')
    rep('.hide{display:none!important}','.hide{display:none!important}\n'+CSS)
    # iPad: a lost "finger lifted" signal used to freeze looking for the rest of the level. Now a new touch always takes over,
    # and when no finger is on the screen at all (or the page loses focus) the controls are let go
    if game=='pearl':
        rep("  else if (dragId === null) {","  else { // (a new touch always takes over)")
        rep("addEventListener('pointercancel', e => {","const freeTouch = () => { dragId = null; stick.active = false; stick.x = stick.y = 0; };\nfor (const ev of ['touchend', 'touchcancel']) addEventListener(ev, e => { if (!e.touches.length) freeTouch(); }, true);\naddEventListener('blur', freeTouch); document.addEventListener('visibilitychange', freeTouch);\naddEventListener('pointercancel', e => {")
    else:
        rep("  else if (lookId === null) { lookId = e.pointerId; lookX = e.clientX; lookY = e.clientY; }","  else { lookId = e.pointerId; lookX = e.clientX; lookY = e.clientY; } // (a new touch always takes over looking)")
        rep("const endPointer = e => {","const freeTouch = () => { lookId = null; stick.id = null; stick.x = stick.y = 0; };\nfor (const ev of ['touchend', 'touchcancel']) addEventListener(ev, e => { if (!e.touches.length) freeTouch(); }, true);\naddEventListener('blur', freeTouch); document.addEventListener('visibilitychange', freeTouch);\nconst endPointer = e => {")
    if '<div id="fade"></div>' in s: rep('<div id="fade"></div>','<div id="fade"></div>\n'+FILMHTML)
    else:
        rep('<div id="blast"></div>','<div id="blast"></div>\n<div id="fade"></div>\n'+FILMHTML); rep('#film{position:fixed','#fade{position:fixed;inset:0;pointer-events:none;background:#000;opacity:0;transition:opacity 1.2s;z-index:30}\n#film{position:fixed')
    i=s.index('<div id="menu"');j=s.index('<div class="btns">',i);s=s[:j]+ROW+s[j:]
    i=s.index('id="qualityBtn"');j=s.index('</button>',i)+9;s=s[:j]+' <button class="btn alt" id="filmBtn" style="margin-top:10px">Film moments: On</button>'+s[j:]
    i=s.index('<div id="end"');j=s.index('id="endStats"></div>',i)+len('id="endStats"></div>');s=s[:j]+'\n    <p class="small" id="campLine"></p>'+s[j:]
    rep("const SOFT = softTexture();",CAMP+"const SOFT = softTexture();")
    s=re.sub(r"localStorage\.(get|set)Item\((PARTS\[k\]\.key|P\.key|BEST_KEYS\[\w+\]|'ww2-[\w-]*-best')",r"localStorage.\1Item(pk(\2)",s)
    if 'function bakeFar' in s: # far-away soldiers: melt the tiny shapes together, so each man costs a fraction as much to draw
        rep("  const geo = new THREE.BufferGeometry();\n  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal'","""  { const Q = 0.06, seen = new Set(), P = [], N = [], C = [], snap = v => Math.round(v / Q); // corners closer than 6 cm become one
    for (let i = 0; i < pos.length; i += 9) {
      const k = [0, 3, 6].map(j => snap(pos[i + j]) + ',' + snap(pos[i + j + 1]) + ',' + snap(pos[i + j + 2])); if (k[0] === k[1] || k[1] === k[2] || k[0] === k[2]) continue;
      const id = k.slice().sort().join('|'); if (seen.has(id)) continue; seen.add(id);
      for (let j = 0; j < 9; j++) { P.push(snap(pos[i + j]) * Q); N.push(nor[i + j]); C.push(col[i + j]); }
    }
    if (P.length > 900) { pos.length = nor.length = col.length = 0; for (let i = 0; i < P.length; i++) { pos.push(P[i]); nor.push(N[i]); col.push(C[i]); } } }
  const geo = new THREE.BufferGeometry();\n  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal'""")
    k=s.rindex("window.claude?.hot?.snapshot?.(")
    s=s[:k]+CORE.replace("/*PARTS*/",(GROUND if ground else '')+R('film_'+game+'.js'))+"\n"+s[k:]
    rep("  const dt = Math.min(0.05, (now - last) / 1000); last = now;","  const real = Math.min(0.05, (now - last) / 1000), opening = updateFilm(real), dt = filmTime(real); last = now;")
    if ground or game=='dday':
        rep("  if (phase !== 'foot' || dmg <= 0) return;\n","  if (phase !== 'foot' || dmg <= 0) return; dmg *= DIFF.hurt;\n")
        rep("if (mt - foot.lastHit > GC.regenDelay) player.hp = Math.min(GC.health, player.hp + GC.regenPerSecond * dt);","if (mt - foot.lastHit > GC.regenDelay / DIFF.heal) player.hp = Math.min(GC.health, player.hp + GC.regenPerSecond * DIFF.heal * dt);")
        rep("const chance = (mg ?","const chance = DIFF.hit * (mg ?")
        n=s.count("off < 0.42"); assert n>=1,(game,'aim'); s=s.replace("off < 0.42","off < DIFF.aim"); print(game,'aim',n)
LEVEL={'pearl':"mission === 2 ? 0.1 : 0.32",'dday':"mapMode === 'beach' ? 0.55 : mapMode === 'normandy' ? (phase === 'foot' || phase === 'footDead' ? 0.2 : 0.09) : 0.24",
 'carentan':"mapMode === 'causeway' ? 0.26 : 0.36",'stalingrad':"mapMode === 'house' && foot.stage !== 'square' ? 0.3 : 0.45",'bastogne':"mapMode === 'xmas' ? 0.36 : mapMode === 'drop' ? 0.18 : 0.26",'berlin':"0.5"}
def war(game):
    rep("function initAudio() {",R('war.js')+"const warLevel = () => "+LEVEL[game]+";\nfunction initAudio() {")
    i=s.index("function initAudio() {");j=s.index("  } catch (e) { ac = null; }",i);globals()['s']=s[:j]+"    loadWar();\n"+s[j:]
    rep("opening = updateFilm(real), dt = filmTime(real); last = now;","opening = updateFilm(real), dt = filmTime(real); last = now; updateWar(real);")
    rep("function slowMoment(secs = FILM.slowSecs) { bigBlast();","function slowMoment(secs = FILM.slowSecs) { bigBlast(); warBlast(0.9, 6000, 0.9);")
def guns(game):
    rep("function initAudio() {",(R('guns.js') if game!='pearl' else re.sub(r"const tankGun.*\n","",R('guns.js')))+"function initAudio() {"); rep("    loadWar();\n","    loadWar(); loadRec();\n")
    # a limiter, so a big fight gets loud without crackling
    rep("muffleF.connect(ac.destination);","const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 10; lim.attack.value = 0.002; lim.release.value = 0.18; muffleF.connect(lim); lim.connect(ac.destination);")
    rep("bigBlast(); warBlast(0.9, 6000, 0.9);","bigBlast(); if (!playRec('tank_boom', 0.75)) warBlast(0.9, 6000, 0.9);")
    if game=='pearl': return
    rep("function sndGarand() {","function sndGarand() { if (recShot('garand')) return;")
    rep("function sndGarandAt(p) {","function sndGarandAt(p) { if (recShot("+("'mosin'" if game in('stalingrad','berlin') else "Math.random() < 0.8 ? 'garand' : 'carbine'")+", p)) return;")
    a="  if (s.de) noiseAt(mg ? 0.05 : 0.3,"; rep(a,"  if (s.de && recShot(mg ? 'mg42' : 'kar98', m)) { /* (recorded) */ } else if (s.de) noiseAt(mg ? 0.05 : 0.3,")
    clack={'bastogne':"foot.weapon === 'tommy'",'stalingrad':"foot.weapon === 'ppsh'",'berlin':"foot.weapon === 'ppsh'"}.get(game)
    if clack: rep("noise(0.07, 'bandpass', 1700, 0.3, 1.9);","noise(0.07, 'bandpass', 1700, 0.3, 1.9); if ("+clack+") boltClack(wSpec().reload - 0.25);")
    if game=='bastogne':
        rep("function sndTommy() {","function sndTommy() { if (recShot('thompson')) return;")
        for q in ("noiseAt(1.4, 'lowpass', 180, 1.3, tank.pos);","noiseAt(1.4, 'lowpass', 180, 1.3, t.pos);","noiseAt(1.2, 'lowpass', 200, 1.3, m);"): rep(q,"tankGun("+q.split(', ')[-1][:-2]+");")
        rep("noiseAt(1.2, 'lowpass', 220, 1.2, m);","tankGun(m, 0.9);")
    if game in('stalingrad','berlin'):
        for f,k in (('sndPPSh','ppsh'),('sndMosin','mosin'),('sndPTRD','ptrd')): rep("function "+f+"() {","function "+f+"() { if (recShot('"+k+"')) return;")
    if game=='stalingrad': rep("noiseAt(1.6, 'lowpass', 180, 1.2, t.pos);","tankGun(t.pos);"); rep("noiseAt(1.6, 'lowpass', 180, 1.4, t34.pos);","tankGun(t34.pos, 1.3);")
    if game=='berlin': rep("noiseAt(1.6, 'lowpass', 180, 1.4, T1.set(t.x, 2, t.z));","tankGun(T1.set(t.x, 2, t.z), 1.3);"); rep("noiseAt(1.6, 'lowpass', 180, 1.4, T1);","tankGun(T1, 1.3);")
    if game=='carentan': rep("noiseAt(0.9, 'lowpass', 260, 1.3, m); noiseAt(0.12, 'highpass', 1200, 0.5, m);","tankGun(m, 1.3);")
    if game=='dday':
        rep("function gunSound(kind) {","const KIND_SOUND = { shotgun: 'shotgun', smg: 'thompson', pistol: 'pistol' };\nfunction gunSound(kind) {\n  if ((kind !== 'rifle' || gun().auto) && recShot(kind === 'rifle' ? 'bar' : KIND_SOUND[kind] || 'carbine')) { if (kind === 'shotgun') { noise(0.06, 'bandpass', 1500, 0.22, 0.38); noise(0.05, 'bandpass', 2100, 0.22, 0.52); } return; }")
        rep("noise(0.07, 'bandpass', 1700, 0.3, 1.9 * k);","noise(0.07, 'bandpass', 1700, 0.3, 1.9 * k); if (gun().sound === 'smg') boltClack(gun().reload - 0.25);")
def save(game):
    war(game); guns(game); open(P+game+'.html','w',encoding='utf-8',newline='').write(s)
LOOP="  if (phase === 'menu' || phase === 'end') updateMenuView(dt);"
def ground(game,starts,big,live=''):
    common(game,None)
    rep("/*LIVE*/",live)
    rep(LOOP,"  if (opening) { /* the opening shots: the mission hasn't started yet */ }\n  else if (film.mode === 'outro') { film.mt = mt; film.clock = dt; filmGame.live(dt); updateOutro(real); }\n"+LOOP.replace("  if (","  else if ("))
    for b,part,cp in starts: rep(f"$('{b}').onclick = () => startPart('{cp}');",f"$('{b}').onclick = () => playIntro('{part}', () => startPart('{cp}'));")
    fn("function drawOverlay() {",lambda b:b.replace("g2.clearRect(0, 0, W, H);","g2.clearRect(0, 0, W, H); if (film.mode) return;",1))
    assert s.count("if (film.mode) return;")>=1
    first={a:(p,c) for a,p,c in starts}
    m=re.search(r"\$\('nextBtn'\)\.onclick = \(\) => startPart\((.*?)\);\n",s);k=m.group(1)
    byc={c:p for _,p,c in starts}
    s2="const PART_FIRST = "+str({c:p for c,p in byc.items()})+"; // where each part begins\n$('nextBtn').onclick = () => { const cp = "+k+"; playIntro(PART_FIRST[cp], () => startPart(cp)); };\n"
    globals()['s']=s.replace(m.group(0),s2)
    m=re.search(r"\$\('againBtn'\)\.onclick = \(\) => startPart\((.*)\);\n",s); globals()['s']=s.replace(m.group(0),"$('againBtn').onclick = () => { campFresh(); startPart("+m.group(1)+"); };\n")
    ids={p:i+1 for i,(p) in enumerate(dict.fromkeys(p for _,p,_ in starts))}
    med="medal" if game!='carentan' else "healthMedal(player.hp)"
    def end(b):
        assert b.count("show('end'); showBest();")==1
        return b.replace("show('end'); showBest();","campRecord('"+game+"-' + "+str(ids)+"[foot.part], success, score, "+med+");\n  playOutro(success, () => { show('end'); showBest(); }, foot.part);")
    fn("function endPart(success) {",end)
    for a,b in big: rep(a,b)
    rep("if (phase === 'foot') quality.update(dt);","if (phase === 'foot') quality.update(real);")
    save(game)
ground('carentan',[('startBtn','causeway','causeway'),('townBtn','town','street'),('gulchBtn','gulch','line')],
  [("v.alive = false; v.mesh.material = burntMat;","v.alive = false; slowMoment(); v.mesh.material = burntMat;")])
ground('stalingrad',[('startBtn','volga','boat'),('part2Btn','house','square'),('part3Btn','push','snow')],
  [("          t.dead = true; explosion(","          t.dead = true; slowMoment(1.6); explosion("),("foot.said.wall = 1; explosion(","foot.said.wall = 1; slowMoment(); explosion("),
   ("    const chance = CP3.sniperHit *","    const chance = DIFF.hit * CP3.sniperHit *"),("Math.random() < CS.mgHitChance *","Math.random() < DIFF.hit * CS.mgHitChance *")],"updateBoats(0); updateCity(dt); updateSnow(dt);")
ground('bastogne',[('startBtn','woods','patrol'),('part2Btn','drop','mark'),('part3Btn','xmas','village')],
  [("tank.state = 'dead'; explosion(","tank.state = 'dead'; slowMoment(1.6); explosion("),("  explosion(V(t.pos.x, 1.8 + groundY(t.pos.x, t.pos.z), t.pos.z), 8);","  slowMoment(); explosion(V(t.pos.x, 1.8 + groundY(t.pos.x, t.pos.z), t.pos.z), 8);")],"updateSnow(dt);")
ground('berlin',[('startBtn','volga','barrage'),('part2Btn','push','street'),('part3Btn','house','square')],
  [("  const p = V(0, 1.6, -0.3); explosion(p, 8);","  slowMoment(); const p = V(0, 1.6, -0.3); explosion(p, 8);"),("      const p = V(0, 1.5, BARRICADE_Z); explosion(p, 10);","      slowMoment(1.6); const p = V(0, 1.5, BARRICADE_Z); explosion(p, 10);"),("  explosion(p, 12); explosion(","  slowMoment(1.6); explosion(p, 12); explosion(")],"updateCity(dt); updateSnow(dt);")
# ---- D-Day
common('dday',None,False)
rep("$('startBtn').onclick = startMission;","$('startBtn').onclick = () => playIntro('para', startMission);")
rep("$('manorBtn').onclick = () => startManor('manor');","$('manorBtn').onclick = () => playIntro('manor', () => startManor('manor'));")
rep("$('beachBtn').onclick = () => startBeach('boat');","$('beachBtn').onclick = () => playIntro('beach', () => startBeach('boat'));")
rep("$('groundBtn').onclick = startOnGround;","$('groundBtn').onclick = () => playIntro('ground', startOnGround);")
rep("if (phase !== 'menu' && phase !== 'end' && phase !== 'paused') quality.update(dt);","if (phase !== 'menu' && phase !== 'end' && phase !== 'paused' && phase !== 'film') quality.update(real);")
rep("  if (mapMode === 'beach') updateBeachFrame(dt); // the beach","  if (opening) {} // (the opening shots: the mission hasn't started yet)\n  else if (mapMode === 'beach') updateBeachFrame(dt); // the beach")
rep("  if (phase !== 'menu' && phase !== 'paused') updateGlideIn(dt);","  if (film.mode === 'outro') updateOutro(real); else if (phase !== 'menu' && phase !== 'paused' && !film.mode) updateGlideIn(dt);")
for f,i,m in (("endGround",1,"healthMedal(player.hp)"),("endManor",2,"healthMedal(player.hp)"),("endBeach",3,"healthMedal(player.hp)")):
    fn("function "+f+"(success) {",lambda b:b.replace("show('end'); showBest();",f"campRecord('dday-{i}', success, score, {m}); playOutro(success, () => {{ show('end'); showBest(); }});"))
rep("const n = manorGuns.filter(q => !q.dead).length; msg(n ?","const n = manorGuns.filter(q => !q.dead).length; if (!n) slowMoment(1.6); msg(n ?")
rep("explosion(T1.copy(mg.pos), 6); shake = Math.max(shake, 1.2); muffle(0.6);","explosion(T1.copy(mg.pos), 6); shake = Math.max(shake, 1.2); muffle(0.6); slowMoment(1.6);")
rep("  blowGap(gx);","  blowGap(gx); slowMoment(1.2);")
rep("  explosion(T1.set(-2.9, 0, -3.5).applyMatrix4(o.g.matrixWorld), 5);","  explosion(T1.set(-2.9, 0, -3.5).applyMatrix4(o.g.matrixWorld), 5); if (phase === 'plane') slowMoment(1.5);")
rep("function drawOverlay() {\n  g2.clearRect(0, 0, W, H);","function drawOverlay() {\n  g2.clearRect(0, 0, W, H); if (film.mode) return;")
rep("player.hp - CONFIG.enemy.hitDamage);","player.hp - CONFIG.enemy.hitDamage * DIFF.hurt);")
rep("const chance = BC.mgHitChance *","const chance = DIFF.hit * BC.mgHitChance *")
s=s.replace("CONFIG.enemy.aimAtYouChance","CONFIG.enemy.aimAtYouChance * DIFF.hit") if "CONFIG.enemy.aimAtYouChance" in s else s
exec(R('fixes_dday.py'))
save('dday')
# ---- Pearl Harbor
common('pearl',None,False)
rep("$('startBtn').onclick = () => { initAudio(); startGame(); };","$('startBtn').onclick = () => { initAudio(); playIntro('gunner', startGame); };")
rep("$('pilotBtn').onclick = () => { initAudio(); startPilot(); };","$('pilotBtn').onclick = () => { initAudio(); playIntro('pilot', startPilot); };")
i=s.index('id="pilotMenu"');j=s.index('<div class="btns">',i);s=s[:j]+ROW+s[j:]
rep("function restartMission() { initAudio();","function restartMission() { initAudio(); campFresh();")
rep("  if (mission === 2) { // camera in the P-40's cockpit","  if (opening) { } // (the opening shots place the camera themselves)\n  else if (film.mode === 'outro') updateOutro(real);\n  else if (mission === 2) { // camera in the P-40's cockpit")
rep("  if (phase !== 'menu' && phase !== 'paused') updateGlideIn(dt);","  if (phase !== 'menu' && phase !== 'paused' && !film.mode) updateGlideIn(dt);")
rep("if (phase === 'wave') quality.update(dt);","if (phase === 'wave') quality.update(real);")
i=s.index("function drawOverlay() {");j=s.index("clearRect(",i);j=s.index(";",j)+1;s=s[:j]+" if (film.mode) return;"+s[j:]
fn("function endPilot() {",lambda b:b.replace("  show('end'); showBest();","  const got = !survived ? 0 : stats.kills >= 16 ? 3 : stats.kills >= 8 ? 2 : 1; if (survived) $('endNext').textContent = 'Silver: 8 planes shot down · Gold: 16. Coming next: D-Day.';\n  campRecord('pearl-2', survived, score, got); playOutro(survived, () => { show('end'); showBest(); }, 'pilot');"))
i=s.index("const GUNNER_HISTORY");b=s[i:];s=s[:i]+b.replace("  show('end'); showBest();\n","  if (survived) $('endNext').textContent = 'Silver: 4 ships still afloat · Gold: 5. ' + GUNNER_NEXT;\n  campRecord('pearl-1', survived, score, afloat >= 5 ? 3 : afloat >= 4 ? 2 : 1); playOutro(survived, () => { show('end'); showBest(); }, 'gunner');\n",1)
rep("function damageShip(s, dmg, where) {","function damageShip(s, dmg, where) { dmg *= DIFF.hurt;")
rep("CONFIG.damage.strafeHit); hurt","CONFIG.damage.strafeHit * DIFF.hurt); hurt")
rep("damageJet(CONFIG.pilot.enemyBulletDamage);","damageJet(CONFIG.pilot.enemyBulletDamage * DIFF.hurt * DIFF.hit);")
rep("hitPlane.hp -= CONFIG.gun.damage;","hitPlane.hp -= CONFIG.gun.damage * (DIFF.n ? 1 : 1.6);")
rep("  if (!arizona.sunk) { arizona.sunk = true; if (quiet) arizona.sinkT = 30; }","  if (!quiet) slowMoment(1.8);\n  if (!arizona.sunk) { arizona.sunk = true; if (quiet) arizona.sinkT = 30; }")
save('pearl')
print('all six written')
open(P+'index.html','w',encoding='utf-8').write(R('index_new.html').replace('/*CAMP*/',CAMP))
