# step 4b of the Pearl Harbor upgrade: Nevada's run (pearl_run.js). Run after pearl_attack.py.
#   python3 pearl_run.py [pearl.html]     (stops if the page already has it, or if an earlier step changed the text it looks for)
import os,sys
H=os.path.dirname(os.path.abspath(__file__));F=sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'pearl.html')
s=open(F,encoding='utf-8',newline='').read()
assert 'nvFrame' not in s,'the page already has it'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,('MISS',s.count(a),a[:140]); s=s.replace(a,b)
rep("  harbor: {                // the harbour around you","""  nevadaRun: {             // second wave: USS Nevada gets under way with you on board (needs attack.on)
    on: true,                // false = she stays at her berth like before
    start: 4,                // seconds into the second wave when she casts off
    ground: 112,             // seconds into the second wave when she runs aground (later = a slower ship)
    nearMisses: 1,           // water columns thrown up round her (only for show): 0 = none, 2 = twice as many
  },
  harbor: {                // the harbour around you""")
rep("const PLAYER = V(nevada.x - 62, 15, 0); // gun position near Nevada's stern, facing down the row\n","""const PLAYER = V(nevada.x - 62, 15, 0); // gun position near Nevada's stern, facing down the row
// Nevada's run in the second wave (the run itself is further down)
const NV = { ...CONFIG.nevadaRun, on: CONFIG.nevadaRun.on && CONFIG.attack.on && CONFIG.light.on && CONFIG.ships.on }, nvHome = { x: nevada.x }, nvUp = V(0, 1, 0), nvRun = { on: false, pts: null };
let nvH = 0; // which way she points (0 = at her berth)
nevada.group.rotation.order = 'YXZ';
function nvReset() { // back to her berth
  const was = nvRun.on; Object.assign(nvRun, { on: false, t: 0, k: 1, h: 0, go: 0, dry: 0, miss: 3, fun: 0, bow: 0, emb: 0, said: {}, trail: [] }); if (!was) return;
  nvH = 0; nevada.x = nvHome.x; nevada.z = 0; nevada.group.position.x = nvHome.x; nevada.group.position.z = 0; nevada.group.rotation.y = nevada.group.rotation.z = 0; if (!nevada.sunk) nevada.group.rotation.x = 0; nevada.group.updateMatrixWorld(true); plSh.t2 = 0; for (const m of [nvWake, nvHull, nvMud]) if (m) m.visible = false;
}
nvReset();
""")
rep("/* ---------- Main loop ---------- */",open(os.path.join(H,'pearl_run.js'),encoding='utf-8').read()+"\n/* ---------- Main loop ---------- */")
rep("  if (phase === 'wave') {\n    waveTime += dt;\n","  if (phase === 'wave') {\n    waveTime += dt; nvFrame(dt);\n")
rep("else if (spawnIdx >= spawnList.length && !planes.length && !ordnance.length) {","else if (spawnIdx >= spawnList.length && !planes.length && !ordnance.length && !nvBusy()) {")
rep("  mission = 1;\n  PLAYER.copy(GUNNER_POS);","  mission = 1; nvReset();\n  PLAYER.copy(GUNNER_POS);")
rep("function resetShips() {\n","function resetShips() {\n  nvReset();\n")
# planes and bombs meant for her
rep("start = V(tx + c * 2100, 340, s * 2100);","start = V(tx + c * 2100, 340, tz + s * 2100);")
rep("wps = [{ p: V(tx + c * 170, 340, s * 170), a: 'levelBomb' }, { p: V(tx - c * 2100, 340, -s * 2100), a: 'exit' }];","wps = [{ p: V(tx + c * 170, 340, tz + s * 170), a: 'levelBomb' }, { p: V(tx - c * 2100, 340, tz - s * 2100), a: 'exit' }];")
rep("ground: !!opts.ground, mesh:","ground: !!opts.ground, fly: !!opts.flyby, mesh:")
rep(": hit ? V(s.x + rand(-50, 50), 9, rand(-7, 7))",": hit ? nvAim(s, V(s.x + rand(-50, 50), 9, rand(-7, 7)))")
rep(": V(s.x + rand(-80, 80), 0, (Math.random() < 0.5 ? -1 : 1) * rand(18, 50));",": nvAim(s, V(s.x + rand(-80, 80), 0, (Math.random() < 0.5 ? -1 : 1) * rand(18, 50)));")
# the crew: directions seen from a ship that turns
rep("  const want = yaw + off;","  const want = yaw - nvH + off;")
rep(".sub(PLAYER).applyAxisAngle(SW_Y, -L.g.rotation.y)",".sub(PLAYER).applyAxisAngle(SW_Y, -L.g.rotation.y - nvH)")
rep(".sub(PLAYER).applyAxisAngle(SW_Y, -P.g.rotation.y)",".sub(PLAYER).applyAxisAngle(SW_Y, -P.g.rotation.y - nvH)")
rep("const out = yaw + Math.PI;","const out = yaw - nvH + Math.PI;")
rep("let a = Math.atan2(d.x, d.z) - out;","let a = Math.atan2(d.x, d.z) - nvH - out;")
rep(".applyAxisAngle(SW_Y, -S.g.rotation.y);\n",".applyAxisAngle(SW_Y, -S.g.rotation.y - nvH);\n")
rep(".applyQuaternion(gun.quaternion).applyQuaternion(camera.quaternion);",".applyQuaternion(gun.quaternion).applyQuaternion(camera.quaternion).applyAxisAngle(SW_Y, -nvH);")
rep("nevada.group.localToWorld(cwP.set(-72.0, 9.2, 6.75)); puff(smokePool, cwP, { life: 1.3, s0: 0.25, s1: 2.6, color: '#dfe9ec', op: 0.42, k: 1, vx: rand(-6.6, -5.6), vy: rand(5, 6), vz: rand(8, 9.5), grav: 11 });","nevada.group.localToWorld(cwP.set(-72.0, 9.2, 6.75)); nvTurn(cwP3.set(rand(-6.6, -5.6), 0, rand(8, 9.5))); puff(smokePool, cwP, { life: 1.3, s0: 0.25, s1: 2.6, color: '#dfe9ec', op: 0.42, k: 1, vx: cwP3.x, vy: rand(5, 6), vz: cwP3.z, grav: 11 });")
rep("(S.go ? 0.03 : 0.16)","(S.go ? 0.03 : nvRun.go > 1 ? 0.05 : 0.16)") # (in the turns they step along sooner)
# her own fires blow thinner while she steams (they would hide the view ahead), and Arizona's smoke is spread a little wider when you pass close by
rep("    e.t = (e.big ? 0.18 : 0.35) / DETAIL;","    e.t = (e.big ? 0.18 : 0.35) / DETAIL * (nvRun.on && s === arizona ? 1.5 : 1);")
rep("    const b = e.big ? 2.2 : 1;","    const b = e.big ? 2.2 : nvRun.on && s === nevada ? 0.38 : 1;")
rep("    end: () => moveShot(V(PLAYER.x - 20, PLAYER.y + 7, 26),","    end: () => nvRun.on ? nvEnd() : moveShot(V(PLAYER.x - 20, PLAYER.y + 7, 26),")
# shadows, water and the new spit of land
rep("plShoot(plSh.rt2, plRowCam, PL_ROWMID, PL_ROW, plU.plM2);","nevada.group.visible = !nvRun.on; plShoot(plSh.rt2, plRowCam, PL_ROWMID, PL_ROW, plU.plM2); nevada.group.visible = true;")
rep("plShoot(plSh.rt1, plNearCam, plMT.copy(plW), PL_NEAR, plU.plM1); }","plShoot(plSh.rt1, plNearCam, plMT.copy(plW), PL_NEAR, plU.plM1); nvShade(true); } else nvShade(false);")
rep("const atLand = (x, z) => ","const atLand = (x, z) => nvLand(x, z) || ")
rep("else if (b.x < -1000) b.dir = 1;","else if (b.x < (NV.on ? -690 : -1000)) b.dir = 1;")
open(F,'w',encoding='utf-8',newline='').write(s);print('pearl run ok')
