# step after bastogne_xmas.py: holding the command post in Part 3 of Bastogne, between the bazooka and the tanks (bastogne_post.js), with D-Day's flag rules (village_flag.js) but no flag.
#   python3 bastogne_post.py [bastogne.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'bastogne.html')
rd=lambda f:open(os.path.join(H,f),encoding='utf-8').read()
s=open(F,encoding='utf-8',newline='').read()
assert 'updatePost' not in s,'this page already has the fight for the command post'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
fl=rd('village_flag.js')
def ch(a,b):
    global fl
    assert fl.count(a)>=1,('MISS in village_flag.js',a[:140]); fl=fl.replace(a,b)
def cut(a,b,put=''): # leaves out everything from a up to b
    global fl
    i=fl.index(a);j=fl.index(b,i);fl=fl[:i]+put+fl[j:]
cut("/* ====","const FC","/* ---------- A place to hold: the rules of D-Day's flag (village_flag.js), without a flag ---------- */\nconst CPH = CONFIG.xmas.post;\n")
ch("const FC = CONFIG.flag,","const FC = CPH,");ch("x: VX + 1, z: VZ + 1, G: null","x: -42, z: 21, G: null");ch("name: 'CROSSROADS', who: 'Sgt. Barnes', near","name: 'COMMAND POST', who: 'Sgt. Novak', near")
cut("if (FC.on) gridRect(FL.x","const flOnMap")
ch("const flOnMap = () => FC.on && (mapMode === 'normandy' || (mapMode === 'beach' && BH.on));","const flOnMap = () => FC.on && mapMode === 'xmas';")
cut("function flagReset","function flSay");cut("function flagAssault","function flagMove")
ch("s.role === 'flee'","s.role === 'leave'");ch("(foot.stage !== 'hold' && foot.stage !== 'bhold')","foot.stage !== 'cphold'");ch("bhRun(s, dt)","flLegs(s, dt)");ch("bhPoints(); ","")
ch("s.pos.z - FL.z) < FC.radius - 1.5 ||","s.pos.z - FL.z) < (s.seen ? FC.radius - 1.5 : 3) ||") # (a man who sees nobody comes closer, so he can't hide by the post for ever)
ch("(foot.stage === 'hold' || foot.stage === 'crest' || foot.stage === 'bhold' || (foot.stage === 'assault' && Math.hypot(player.pos.x - FL.x, player.pos.z - FL.z) < 95))","foot.stage === 'cphold'")
ch("'GERMANS AT THE FLAG'","'GERMANS AT THE POST'");ch("'LOSING THE FLAG'","'LOSING THE POST'");ch("'RAISING YOUR FLAG'","'WINNING IT BACK'")
i=fl.index("  if (!FL.G || !flOnMap()");fl=fl[:i]+"}\n" # (no cloth to wave)
bh=rd('bluff_hold.js');i=bh.index("function bhRun(");j=bh.index("let bhBar",i)
fl+=bh[i:j].replace("function bhRun(","function flLegs(").replace("out through the gap and up to the first wall","out of hiding and up to his first cover")
rep("    scoring: { tank: 1200, tanksDone: 2000,","""    post: {                  // holding the command post, between the bazooka and the tanks. The clock for the medals stands still meanwhile
      on: true,              // false = the old way: from the door straight to the tanks
      radius: 9,             // metres: how close to the post you must be
      take: 8,               // seconds to win it back on your own
      mateHelp: 0.25,        // each squad mate near it speeds that up by this much (0.25 = 25%)
      warning: 7,            // seconds before their first group comes
      gap: 18,               // seconds from one group to the next (sooner if you beat one quickly)
      seconds: 90,           // they give up after this long, if the post is yours
      allyHelp: 0.12,        // how much your squad's shooting helps here (1 = as much as elsewhere)
      score: 1500,
      // men: how many attack, in three groups · lose: seconds one or two Germans need to take the post · wait: seconds an attacker shoots from cover before his first run · rush: how many run at once
      easy:   { men: 6, lose: 40, wait: 12, rush: 1 },
      normal: { men: 9, lose: 28, wait: 7,  rush: 2 },
      hard:   { men: 12, lose: 20, wait: 5,  rush: 3 },
    },
    scoring: { tank: 1200, tanksDone: 2000,""")
rep("function gbTick(dt) {",fl+"function gbTick(dt) {")
a="/* ---------- Things you can use ---------- */\nfunction xmasUseKind";rep(a,rd('bastogne_post.js')+a)
rep("      } else if (gbMove(s, dt)) { // running to better cover, or firing blind\n","      } else if (gbMove(s, dt) || flagMove(s, dt)) { // running to better cover or for the command post, or firing blind\n")
rep("Math.random() < GC.allyAccuracy * clamp(","Math.random() < GC.allyAccuracy * (foot.stage === 'cphold' ? CPH.allyHelp : 1) * clamp(")
rep("function updateFires(dt) {\n","function updateFires(dt) {\n  flagTick(dt);\n")
rep("const XMAS_CPS = ['village', 'tanks', 'linkup'];","const XMAS_CPS = ['village', 'cphold', 'tanks', 'linkup'];")
rep("  if (st !== 'won') foot.runT += dt;","  if (st !== 'won' && st !== 'cphold') foot.runT += dt; // (the clock stands still while you hold the command post, so old best times still count)")
rep("clockAdd = { village: -110, tanks: -96,","clockAdd = { village: -110, cphold: -100, tanks: -96,")
rep("const P = { village: [56, 20], tanks: [7, -14],","const P = { village: [56, 20], cphold: [-42, 23.5], tanks: [7, -14],")
rep("foot.yaw = { village: Math.PI / 2, tanks: 0,","foot.yaw = { village: Math.PI / 2, cphold: 0, tanks: 0,")
rep("  if (cp === 'tanks') { giveBazooka(CX.rockets); startTanksSection(); }\n","  if (cp === 'cphold') cphStart(true);\n  if (cp === 'tanks') { giveBazooka(CX.rockets); startTanksSection(); }\n")
rep("msg({ village: 'Christmas Day · 25 December 1944', tanks:","msg({ village: 'Christmas Day · 25 December 1944', cphold: 'Hold the command post', tanks:")
rep("  setHint(cp === 'village' ? 'Fight through","  if (cp !== 'cphold') setHint(cp === 'village' ? 'Fight through")
i=s.index("    noise(0.2, 'lowpass', 300, 0.5); giveBazooka(CX.rockets);\n");j=s.index("  } else if (kind === 'rockets') {",i)
assert j-i<900; s=s[:i]+"    noise(0.2, 'lowpass', 300, 0.5); if (CPH.on) cphStart(false); else cphTanks();\n"+s[j:]
rep("  } else if (st === 'tanks') {\n    const alive = xtanks","  } else if (st === 'cphold') {\n    updatePost(dt);\n  } else if (st === 'tanks') {\n    const alive = xtanks")
rep("st === 'village' ? 'You were killed in the village.' :","st === 'village' ? 'You were killed in the village.' : st === 'cphold' ? 'You were killed at the door of the command post.' :")
rep("village: 'Try again in the vill","cphold: 'Try again at the command post', village: 'Try again in the vill")
rep("take a <b>bazooka</b> (Q / SWAP to switch). Then hide","take a <b>bazooka</b> (Q / SWAP to switch). Hold the post when they try to take it back, then hide")
rep("body.foot #msg{top:30%}","""body.foot #msg{top:30%}
#flagbar{display:none;position:absolute;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%);width:min(230px,34vw);text-align:center;font:500 13px Oswald,sans-serif;color:#efe9d4;text-shadow:0 1px 3px #000;pointer-events:none}
#flagbar b{font-weight:500;white-space:nowrap}#flagbar div{height:9px;margin-top:4px;background:#8f2a24;border:1px solid rgba(0,0,0,.6);border-radius:4px;overflow:hidden}#flagbar i{display:block;height:100%;width:0;background:#6f9fd8}#flagbar.bad b{color:#ffb14a}@media(max-width:600px){#flagbar{top:calc(136px + env(safe-area-inset-top));width:200px}}""")
open(F,'w',encoding='utf-8',newline='').write(s);print('bastogne post ok')
