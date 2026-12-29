# step after carentan_sun.py: the flag in the town square of Carentan (Part 2), with D-Day's flag rules (village_flag.js) and Carentan's own fight (carentan_square.js).
#   python3 carentan_square.py [carentan.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'carentan.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'updateSquare' not in s,'this page already has the flag in the square'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
fl=open(os.path.join(H,'village_flag.js'),encoding='utf-8').read()
def ch(a,b):
    global fl
    assert fl.count(a)>=1,('MISS in village_flag.js',a[:140]); fl=fl.replace(a,b)
def cut(a,b,put=''): # leaves out everything from a up to b
    global fl
    i=fl.index(a);j=fl.index(b,i);fl=fl[:i]+put+fl[j:]
cut("/* ====","const FC","/* ---------- A flag to take and hold (from D-Day's village_flag.js). Their flag is the plain black, white and red one. ---------- */\n")
ch("const FC = CONFIG.flag,","const FC = CONFIG.town.flag,");ch("x: VX + 1, z: VZ + 1, G: null","x: 8.5, z: -188.5, G: null");ch("name: 'CROSSROADS', who: 'Sgt. Barnes', near","name: 'SQUARE', who: 'Sgt. Hollis', near")
cut("if (FC.on) gridRect(FL.x","function flagCloth(")
cut("const FL_SETS","const flOnMap","function flagUse() { if (!FL.G) flagBuild(townGroup); }\n")
ch("const flOnMap = () => FC.on && (mapMode === 'normandy' || (mapMode === 'beach' && BH.on));","const flOnMap = () => FC.on && mapMode === 'town';")
cut("function flagReset","function flSay");cut("function flagAssault","function flagMove")
ch("'flee'","'leave'");ch("(foot.stage !== 'hold' && foot.stage !== 'bhold')","foot.stage !== 'sqhold'");ch("bhRun(s, dt)","flLegs(s, dt)");ch("bhPoints(); ","");ch("s.pos.z - FL.z) < FC.radius - 1.5 ||","s.pos.z - FL.z) < (s.seen ? FC.radius - 1.5 : 3) ||") # (a man who sees nobody comes closer, so he can't hide by the flag for ever)
ch("(foot.stage === 'hold' || foot.stage === 'crest' || foot.stage === 'bhold' || (foot.stage === 'assault' && Math.hypot(player.pos.x - FL.x, player.pos.z - FL.z) < 95))","(foot.stage === 'square' || foot.stage === 'sqhold')")
bh=open(os.path.join(H,'bluff_hold.js'),encoding='utf-8').read();i=bh.index("function bhRun(");j=bh.index("let bhBar",i)
fl+=bh[i:j].replace("function bhRun(","function flLegs(").replace("out through the gap and up to the first wall","out of the alley and up to his first cover")
sq=open(os.path.join(H,'carentan_square.js'),encoding='utf-8').read()
rep("    dress: {                 // the town, furnished","""    flag: {                  // the flag in the square, between the sniper and the town hall (town.flag)
      on: true,              // false = the old way: from the sniper straight to the town hall
      radius: 10,            // metres: how close to the pole you must be
      take: 12,              // seconds to take it on your own
      mateHelp: 0.25,        // each squad mate near the flag speeds it up by this much (0.25 = 25%)
      warning: 8,            // seconds between taking it and their attack
      seconds: 120,          // they give up after this long, if the flag is yours
      allyHelp: 0.25,        // how much your squad's shooting helps during the attack (1 = as much as in the street)
      scoring: { take: 500, hold: 1500 },
      // men: how many attack · lose: seconds one or two Germans need to bring your flag down · wait: seconds an attacker shoots from cover before his first run · rush: how many run at once
      easy:   { men: 6,  lose: 40, wait: 16, rush: 1 },
      normal: { men: 8,  lose: 28, wait: 10, rush: 2 },
      hard:   { men: 11, lose: 20, wait: 6,  rush: 3 },
    },
    dress: {                 // the town, furnished""")
rep("function gbTick(dt) {",fl+"function gbTick(dt) {")
rep("/* ---------- The stages of Part 2 ---------- */\n",sq+"\n/* ---------- The stages of Part 2 ---------- */\n")
rep("      } else if (gbMove(s, dt)) { // running to better cover, or firing blind\n","      } else if (gbMove(s, dt) || flagMove(s, dt)) { // running to better cover or for the flag, or firing blind\n")
rep("GC.allyAccuracy * (mapMode === 'gulch' ? CG.allyHelp : 1)","GC.allyAccuracy * (mapMode === 'gulch' ? CG.allyHelp : foot.stage === 'sqhold' ? FC.allyHelp : 1)")
rep("function updateFires(dt) {\n","function updateFires(dt) {\n  flagTick(dt);\n")
rep("  // the machine-gun nest in the street\n","  if (FC.on) cellsRect(8, 9, -189, -188, 2); // the flagpole\n  // the machine-gun nest in the street\n")
rep("const TOWN_CPS = ['street', 'sniper'];","const TOWN_CPS = ['street', 'sniper', 'square', 'hall'];")
rep("const town = cp === 'street' || cp === 'sniper',","const town = TOWN_CPS.includes(cp),")
rep("(cp === 'sniper' ? 25 : 0); // 7:00","({ sniper: 25, square: 32, hall: 40 }[cp] || 0); // 7:00")
rep("    if (cp === 'sniper' && k < 5) return;","    if (cp !== 'street' && k < 5) return;")
rep("  const sn = addSoldier(true, 'sniper', TOWER.x + 0.4","  sqReset(cp); if (cp === 'square' || cp === 'hall') { if (cp === 'hall') { player.pos.set(11.5, 0, -186); soldiers.filter(s => !s.de && s.found).forEach((s, k) => s.pos.set(SQ_POSTS[k % 5][0], 0, SQ_POSTS[k % 5][1])); for (const s of soldiers.filter(s => s.de && s.alive && !s.elev && s.pos.x > -10)) { scene.remove(s.g); soldiers.splice(soldiers.indexOf(s), 1); } } townFires(); if (cp === 'hall') enterHall(true); else enterSquare(true); return; }\n  const sn = addSoldier(true, 'sniper', TOWER.x + 0.4")
rep("  addGroundFire(12, 8, -78, 3, null); addGroundFire(-30, 7.5, -110, 2.5, null); // burning houses (no extra light in daylight)\n","  townFires();\n")
rep("function enterSniperStage(","function townFires() { addGroundFire(12, 8, -78, 3, null); addGroundFire(-30, 7.5, -110, 2.5, null); } // burning houses (no extra light in daylight)\nfunction enterSniperStage(")
rep("""      callout("The last of them are holed up in the town hall. Clear it out!", true, 'Sgt. Hollis');
      foot.stage = 'hall'; foot.stageT = 0;
      mark.on = true; mark.p.copy(HALL_DOOR); mark.label = 'Town hall';
    }
""","""      if (FC.on) enterSquare(false); else enterHall(false);
    }
  } else if (st === 'square' || st === 'sqhold') {
    updateSquare(dt);
""")
rep("st === 'sniper' ? 'The sniper in the church tower got you.' :","st === 'sniper' ? 'The sniper in the church tower got you.' : st === 'square' || st === 'sqhold' ? 'You fell fighting for the flag in the square.' :")
rep("sniper: 'Try again at the square',","sniper: 'Try again at the square', square: 'Try again at the flag', hall: 'Try again at the town hall',")
rep("get behind a wall. Finally, clear the town hall.</p>","get behind a wall. Raise your <b>flag</b> in the square, hold it when the Germans strike back, and clear the town hall.</p>")
rep("body.foot #msg{top:30%}","""body.foot #msg{top:30%}
#flagbar{display:none;position:absolute;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%);width:min(230px,34vw);text-align:center;font:500 13px Oswald,sans-serif;color:#efe9d4;text-shadow:0 1px 3px #000;pointer-events:none}
#flagbar b{font-weight:500;white-space:nowrap}#flagbar div{height:9px;margin-top:4px;background:#8f2a24;border:1px solid rgba(0,0,0,.6);border-radius:4px;overflow:hidden}#flagbar i{display:block;height:100%;width:0;background:#6f9fd8}#flagbar.bad b{color:#ffb14a}@media(max-width:600px){#flagbar{top:calc(136px + env(safe-area-inset-top));width:200px}}""")
open(F,'w',encoding='utf-8',newline='').write(s);print('carentan square ok')
