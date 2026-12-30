# Pointe du Hoc: writes pdh_look.html (the rope climb tryout page, from pdh_shell.html) and pointe.html (the game, from pdh_page.html). Never edit those two by hand.
import re
import os
H=os.path.dirname(os.path.abspath(__file__));R=lambda n:open(os.path.join(H,n),encoding='utf-8').read()
def lit(t): # plain (Lambert) materials are never told where the camera is by three.js, so they get it as a number of ours, eyeP
    i=t.index('m.onBeforeCompile'); j=t.index('return m; };',i); b=t[i:j]; assert b.count('cameraPosition')==2 and b.count("\\n' + IW_COMMON)")==1
    b=b.replace('cameraPosition','eyeP').replace("\\n' + IW_COMMON)","\\nuniform vec3 eyeP;\\n' + IW_COMMON.replace('cameraPosition', 'eyeP'))").replace('Object.assign(sh.uniforms, iwU);','Object.assign(sh.uniforms, iwU, { eyeP: iwEye });')
    return t[:i]+b+t[j:]
land=lit(R('pdh_land.js')).replace('const iwU = {','const iwEye = { value: camera.position };\nconst iwU = {',1)
men=lit(R('iwo_men.js')).replace('THE PEOPLE AND GUNS OF IWO JIMA: takes the shapes out of iwojima.glb (made by iwo_models.js)','SHAPES, LIGHT AND SHADOWS: takes the shapes out of pointe.glb (made by pdh_models.js)') # shared with Iwo Jima: how the light falls on people, their shadows, simpler shapes far off
def part(f,*changes): # a shared file, with the few places where Pointe du Hoc differs
    t=R(f)
    for x,y in changes:
        assert t.count(x)>=1,('MISS in '+f,x[:140]); t=t.replace(x,y)
    return t
moves=R('manor_moves.js')+part('manor_men.js',
  ("HOW SOLDIERS MOVE in D-Day (Brécourt Manor, the paratrooper level and Omaha Beach)","HOW SOLDIERS MOVE at Pointe du Hoc"),
  ("['manor', 'normandy', 'beach']","['pdh']"),
  ("const M = s.mm, gy = groundY(s.pos.x, s.pos.z); if (!s.alive)","const M = s.mm, gy = manY(s, M); if (!s.alive)"),
  ("sea = mapMode === 'beach' && !s.de, water = sea ? beachDepth(s.pos.x, s.pos.z) : 0,","sea = false, water = s.on ? 0 : iwDepth(s.pos.x, s.pos.z),"),
)
people=R('pdh_men.js');assert people.count('//MEN_MOVES\n')==1;ones=R('iwo_play.js');a=ones.index('/* Men far off who stand still');ones=ones[a:ones.index('let onesLeft = 0;',a)]
people=people.replace('//MEN_MOVES\n',moves+ones)
def write(page,out,*marks):
    s=R(page)
    for mark,text in marks:
        assert s.count(mark)==1,mark; s=s.replace(mark,text)
    names=re.findall(r'^function (\w+)\(',s,re.M);twice={n for n in names if names.count(n)>1};assert not twice,('two functions share a name, the last one would replace the first:',twice)
    open(os.path.join(H,out),'w',encoding='utf-8').write(s);print(out,'ok')
write('pdh_shell.html','pdh_look.html',('//SETTINGS\n',R('pdh_settings.js')),('//LAND\n',land),('//PEOPLE\n',men+R('pdh_site.js')),('//CLIMB\n',R('pdh_climb.js')+people),('//SOUND\n',R('pdh_sound.js')))
# ---------- The game page, pointe.html. The battle engine (soldiers' thinking, your guns, touch, screen) is Iwo Jima's, with the few places where Pointe du Hoc differs changed here
raw=R('iwo_engine.js');war=[l for l in raw.split('\n') if l.startswith('const warLevel')][0]
def once(t,*ch):
    for a,b in ch:
        assert t.count(a)==1,('MISS',t.count(a),a[:140]); t=t.replace(a,b)
    return t
engine=once(raw,
  ("THE GAME ENGINE FOR IWO JIMA","THE GAME ENGINE FOR POINTE DU HOC (Iwo Jima's, changed by pdh_build.py)"),('here those are the Japanese soldiers','here those are the Germans'),('the level itself is in iwo_play.js','the level itself is in pdh_game.js, pdh_cliff.js, pdh_guns.js and pdh_hold.js'),
  ("const mapMode = 'iwo';","const mapMode = 'pdh';"),
  ("const GRID = { x0: -110, z0: -200, cs: 1, nx: 190, nz: 215 };","const GRID = { x0: -62, z0: -76, cs: 1, nx: 132, nz: 118 };"),
  (war,"const warLevel = () => foot.stage === 'ride' ? 0.16 : CL.state === 'rope' ? 0.12 : part === 2 && !foot.quietOver && ['lane', 'orchard', 'more'].includes(foot.stage) ? 0.09 : 0.24;"),
  ("mg ? 'type92' : 'arisaka'","mg ? 'mg42' : 'kar98'"),("'Japanese soldier'","'German soldier'"),
  ("['Tekishū! Tekishū!', 'Ute! Ute!', 'Kita zo!', 'Asoko da!']","['Alarm! Amerikaner!', 'Feuer! Feuer!', 'Da drüben!', 'Sie sind oben!']"),("['Eiseihei!', 'Yarareta!']","['Sanitäter!', 'Hilfe!']"),
  ("['Migi kara!', 'Mawarikome!'] : ['Kakurero!', 'Sagare!']","['Von der Seite!', 'Links herum!'] : ['Deckung!', 'Zurück!']"),
  ("const eyeAt = (x, z) => iwH(x, z)","const eyeAt = (x, z) => groundY(x, z)"),
  ("T5.copy(p).setY(1.2)","T5.copy(p).setY(groundY(p.x, p.z) + 1.2)"), # a man on the clifftop stands 33 m up
  ("gridAt(x, z) === 1 || iwH(x, z) > ya","(gridAt(x, z) === 1 && ya + (yb - ya) * t < shotH(x, z) + 4.5) || shotH(x, z) > ya"),
  ("if (gridAt(nx, nz) === 1 && n.pos.y - groundY(nx, nz) < 3)","if ((gridAt(nx, nz) === 1 && n.pos.y - groundY(nx, nz) < 3) || nadeWall(n, nx, nz))"),
  ("if (d < 7.5 && los","if (d < 7.5 && sameLevel(n.pos, s.pos) && los"),("if (pd < 9 && los","if (pd < 9 && sameLevel(n.pos, player.pos) && los"),
  ("if (part === 3) flagOverlay();","if (PARTS[part].overlay) PARTS[part].overlay();"),
  ("if (foot.aim < 0.5 && foot.reloadT <= 0) {","if (foot.aim < 0.5 && foot.reloadT <= 0 && !onRope() && !foot.seated) {"),
  ("if (s.name && d < 30 && inView(s.pos))","if (s.name && d < 30 && !s.on && s.rope === undefined && !onRope() && inView(s.pos))"),
  ("  if (phase !== 'foot') return;\n  // turning","  if (phase !== 'foot') return; if (onRope()) return ropeFoot(dt); // on the rope everything is different (pdh_cliff.js)\n  // turning"),
  ("function jump() {\n","function jump() {\n  if (onRope()) { ropeJump(); return; } if (jumpInstead()) return;\n"),
)
engine=engine.replace("foot.weapon === 'tommy'","isAuto(foot.weapon)")
engine=once(engine, # any gun you pick up works like one of the two you came with
  ("const wSpec = () => CW[foot.weapon];","const wSpec = () => CW[foot.weapon], isAuto = w => !!CW[w].auto;"),
  ("if (tommy) sndTommy(); else sndGarand();","if (foot.weapon === 'kar') { if (!recShot('kar98')) sndGarand(); boltClack(0.45); } else if (foot.weapon === 'mg42') { if (!recShot('mg42')) sndTommy(); } else if (tommy) sndTommy(); else sndGarand();"),
  ("Math.random() > CW.tommy.longRangeKill","Math.random() > (wSpec().longRangeKill ?? 1)"),
  ("if (!tommy) sndPing();","if (foot.weapon === 'garand') sndPing();"),
  ("tommyView.visible = w === 'tommy'; rifleView.visible = w === 'garand';","tommyView.visible = isAuto(w); rifleView.visible = !isAuto(w); dressGun(w);"),
  ("const WNAME = { tommy: 'Thompson', garand: 'Garand' };","const WNAME = { tommy: 'Thompson', garand: 'Garand', kar: 'Kar 98k', mp40: 'MP 40', mg42: 'MG 42' };"),
  ("msg({ tommy: 'Thompson submachine gun', garand: 'M1 Garand rifle' }[w], 1.2)","msg({ tommy: 'Thompson submachine gun', garand: 'M1 Garand rifle', kar: 'German Kar 98k rifle', mp40: 'German MP 40', mg42: 'German MG 42' }[w], 1.2)"),
  ("const order = ['garand', 'tommy'];","const order = foot.slots || ['garand', 'tommy'];"),
  ("p.sp.material.color.set(o.color || '#ffffff');","p.sp.material.color.set(o.color || '#ffffff'); if (pool === smokePool && iwU.niteK.value > 0) p.sp.material.color.multiplyScalar(1 - 0.84 * iwU.niteK.value);"),
)
shoot=engine.index('let endT = 300;');end=engine.index('let hit = null, ht = endT;',shoot);s=engine[shoot:end];assert s.count('groundY(')==3;engine=engine[:shoot]+s.replace('groundY(','shotH(')+engine[end:]
tail=R('iwo_settings.js');tail=tail[tail.index('const $ = id'):]
snd=R('pdh_sound.js');i=snd.index('let sndRockT');snd=snd[i:snd.index('function sndUpdate',i)]
import re;climb=re.sub(r'\bpuff\(','clPuff(',R('pdh_climb.js')) # (the engine has its own puff)
one=people.index('const mapMode');first=people[one:people.index('\n',one)];ppl=people.replace(first,"const soldiers = [], shUp = V(0, 1, 0), onLip = (x, z) => { const d = iwInland(x, z); return d <= 0 && d > (x > 38 ? -2.4 : -1.3); }, groundY = (x, z) => onLip(x, z) ? phSheet[1](x, z) : iwH(x, z), SG = { us: {}, de: {} };")
guns=R('iwo_play.js');i=guns.index('let hands = null;');guns=guns[i:]
game,boot=R('pdh_game.js').replace('//CLIMB_SOUND\n',snd).split('//BOOT\n') # (each part's own file goes between the two)
film=once(R('film_core.js'),('/*PARTS*/',R('pdh_film.js')),('{ bigBlast();','{ bigBlast(); warBlast(0.9, 6000, 0.9);')) # opening shots, orders, slow motion, the view when you win
write('pdh_page.html','pointe.html',('//KIT\n',R('cozy-kit.js').strip()+'\n'),('//SETTINGS\n',R('pdh_settings.js')+R('pdh_play_settings.js')+tail),('//ENGINE\n',engine),('//LAND\n',land),('//PEOPLE\n',men+R('pdh_site.js')),
  ('//CLIMB\n',"const me = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, drag: false }; // your place while you are on a rope\n"+climb+ppl),('//PLAY\n',film+game+R('pdh_cliff.js')+R('pdh_guns.js')+R('pdh_hold.js')+boot+guns))
