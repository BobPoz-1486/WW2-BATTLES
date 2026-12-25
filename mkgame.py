# Turns Stalingrad's game.js into Berlin's: Part 1 becomes the Seelow Heights. Every patch must match exactly once.
s = open('game.js').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, ('MISS', s.count(a), a[:80]); s = s.replace(a, b)
def cut(a, b, new): # replace everything from marker a up to (not including) marker b
    global s
    i = s.index(a); j = s.index(b, i); s = s[:i] + new + s[j:]

cut("/* =====================================================================\n   PART 1: ACROSS THE VOLGA", "/* ---------- Machine guns ---------- */", r"""/* =====================================================================
   PART 1: THE SEELOW HEIGHTS. Wait out the barrage in your trench, cross
   the flooded valley under the searchlights, get over the canal, climb
   the heights, clear the German trenches and blow up the 88
   ===================================================================== */
const CS = CONFIG.city, CM = CONFIG.medals;
const mark = { on: false, p: V(), label: '' };   // the orange marker showing where to go
const impacts = [], incoming = [];
let smokeT = 0, shellT = 3, ambT = 1, saved = {};
const run = { deaths: 0 };                       // deaths in this run (each one adds time)
const SQUAD = [['Lt. Orlov', 0], ['Cpl. Belov', 1], ['Pvt. Akhmedov', 2]]; // what's left of your squad from Stalingrad
const CPS = ['barrage', 'plain', 'canal', 'slope', 'top'];
const boats = [], beachBags = new THREE.Group(); // (the engine's boats: not used in Berlin)

""")
rep("const BEACH_NESTS = [{ x: -9, z: 1 }, { x: 9, z: 1 }];\nconst mgs = [...BEACH_NESTS.map(n => makeMG(n.x, n.z, 0, true)), makeMG(RAVINE_NEST.x, RAVINE_NEST.z, 0, false), makeMG(STREET_NEST.x, STREET_NEST.z, 0, false)];\n",
    "const mgs = [makeMG(FARM_NEST.x, FARM_NEST.z, 0, true), makeMG(RIDGE_NEST.x, RIDGE_NEST.z, 0, false)]; // the farm gun (it fires behind the menu too) and the one at the top of the sunken road\nmgs[1].flash.position.y += HEIGHTS; mgs[1].pos.y += HEIGHTS;\n")
rep("let beachBags = null;\n", "")
cut("{ // sandbags around the beach guns", "const mgLive = ", "")
rep("""  if (foot.stage === 'boat' || phase !== 'foot') { // sweeping the river
    if (phase === 'foot' && Math.random() < CS.mgAimChance * 0.6) { mg.aimTo.set(boat.x, 0, boat.z + 2.5); mg.kind = 'player'; }
    else { const b = pick(boats.filter(b => !b.hit)); mg.aimTo.set(b.x + rand(-6, 6), 0, b.z + rand(-10, 10)); }
  } else {""", """  if (phase !== 'foot') mg.aimTo.set(rand(-35, 35), 0, rand(-30, 25)); // behind the menu: sweeping the valley
  else {""")
rep("  if (foot.seated) return foot.crouch ? CS.boatCover : 1; // in the boat: the sides stop most bullets if you keep your head down\n",
    "  if (foot.seated) return foot.crouch ? 0 : 0.5; // waiting in your trench\n  if (foot.crouch && inHole() && mapMode === 'city') return CS.lowCover; // down in a shell hole, the ditch or a trench\n")
rep("const p = im.pos, wet = groundY(p.x, p.z) < WATER_Y && !(boat.on && Math.abs(p.x - boat.x) < 1.5 && Math.abs(p.z - boat.z) < 4.6);", "const p = im.pos, wet = groundY(p.x, p.z) < WATER_Y;")
rep("const rate = foot.stage === 'boat' ? CS.shellsOnRiver : foot.stage === 'won' ? 0 :", "const rate = foot.stage === 'barrage' ? 0 : foot.stage === 'won' || foot.stage === 'fuse' ? 0 :")
rep("const a = rand(0, 6.28), r = rand(CS.shellMinDist, foot.stage === 'boat' ? 70 : 110);", "const a = rand(0, 6.28), r = rand(CS.shellMinDist, 110);")
rep("if (mapMode === 'city' && z > SHORE_Z) { // a tall column of river water", "if (mapMode === 'city' && groundY(x, z) < WATER_Y - 0.5) { // a tall column of water from the canal or the flooded fields")
rep("function updateSetPieces(dt) { updateBoats(dt);", "function updateSetPieces(dt) { updateSeelow(dt);")

cut("/* ---------- Germans ---------- */", "/* ---------- Starting (or restarting from a checkpoint) ---------- */", r"""/* ---------- Germans ---------- */
const deS = (role, x, z, o = {}) => addSoldier(true, role, x, z, { yaw: 0, ...o });
function spawnPlain() { // in shell holes across the valley, and in the farm with the machine gun
  for (const [x, z] of [[-30, -20], [4, -30], [24, -38], [-16, -56], [33, -62], [-36, -80], [10, -70], [24, -70], [20, -84]]) deS('defend', x, z);
  const mg = mgs[0]; mg.crew = deS('crew', FARM_NEST.x, FARM_NEST.z - 0.8, { crouch: true }); mg.burst = 0; mg.t = 2;
}
function spawnCanal() { for (const [x, z] of [[-30, -124], [-18, -123], [-6, -125], [8, -123], [19, -124.5], [30, -123]]) deS('defend', x, z); } // on the far bank
function spawnSlope() { // in foxholes along the sunken road and the gully, and the machine gun at the top
  for (const [x, z] of [[2, -146], [-3, -168], [16, -172], [-3, -188], [17, -198], [-6, -206], [15, -214], [-3, -218]]) deS('defend', x, z);
  const mg = mgs[1]; mg.crew = deS('crew', RIDGE_NEST.x, RIDGE_NEST.z - 0.8, { crouch: true }); mg.burst = 0; mg.t = 2;
}
function spawnTop() { // along the zigzag trench, by the dugout, and the 88's crew
  for (const [x, z] of [[-36, -241], [-22, -244], [-9, -241.5], [3, -244.5], [16, -243], [28, -245], [40, -245], [7, -258], [-20, -262]]) deS('defend', x, z);
  gun88.crew = [deS('defend', GUN88.x - 3.2, GUN88.z - 1.5), deS('defend', GUN88.x + 3.2, GUN88.z - 1.5), deS('defend', GUN88.x, GUN88.z - 3.5)];
}
function counterAttack() { // as you reach the top, Germans come out of their trench at you
  germanShout('Gegenangriff! Los, los!');
  for (let k = 0; k < 4; k++) { const x0 = -12 + k * 7, s = deS('advance', x0, -251, { wps: [V(x0 * 0.6, 0, -237), V(x0 * 0.4, 0, -231)] }); s.alerted = true; }
}

/* ---------- Your squad, and the rest of the attack ---------- */
function spawnSquad(x, z) {
  for (const [name, slot] of SQUAD) addSoldier(false, 'follow', x + (slot - 1) * 2, z + 3 + slot, { name, yaw: Math.PI, slot });
}
function spawnHolders(list) { for (const [x, z] of list) { const s = addSoldier(false, 'hold', x, z + 4, { yaw: Math.PI }); s.home.set(x, 0, z); } }
const wave = []; // other men of your company, pushing forward across the valley beside you
function spawnWave(z) { wave.length = 0; for (let k = 0; k < 6; k++) { const x = -36 + k * 14 + rand(-2, 2), s = addSoldier(false, 'hold', x, z + rand(0, 3), { yaw: Math.PI }); s.home.set(x, 0, z); wave.push(s); } }
function pushWave(z) { // send them on to their next line (each to a spot that isn't blocked)
  for (const s of wave) if (s.alive) { let x = s.home.x, zz = z + rand(-3, 3); for (let k = 0; k < 12 && blocked(x, zz); k++) { x = rand(-40, 40); zz = z + rand(-4, 4); } s.home.set(x, 0, zz); }
}

""")
# starting a part
rep("function startPart(cp = 'boat') {", "function startPart(cp = 'barrage') {")
rep("  if (cp === 'boat' || cp === 'square' || cp === 'snow') run.deaths = 0;", "  if (cp === 'barrage' || cp === 'square' || cp === 'snow') run.deaths = 0;")
rep("  cityObjs.slab.rotation.z = 0; cityObjs.slabT = 0; greenFlare.t = 0;\n", "  greenFlare.t = 0; wave.length = 0;\n")
rep("  const s0 = cp === 'boat' || cp === 'square' || cp === 'snow' ? null : saved[cp];", "  const s0 = cp === 'barrage' || cp === 'square' || cp === 'snow' ? null : saved[cp];")
rep("seated: cp === 'boat',", "seated: cp === 'barrage',")
cut("  addGroundFire(3, 1.5, -14, 2.2, fireLights[0]);", "function hideFootUI() {", r"""  addGroundFire(-11, 1.4, -32, 2.0, fireLights[0]);               // the burnt-out T-34
  addGroundFire(22, 0.6, -79, 1.6, fireLights[1]);                 // the farm
  addGroundFire(-30, HEIGHTS + 0.3, -268, 1.1, null);
  // the Germans along the whole route (only ahead of where you start)
  mgs[0].crew = null; mgs[1].crew = null;
  // (each section's Germans are placed when you reach the one before it, so there are never too many at once)
  if (cp === 'barrage' || cp === 'plain') spawnPlain();
  if (cp !== 'slope' && cp !== 'top') spawnCanal();
  if (cp === 'canal' || cp === 'slope') spawnSlope();
  if (cp === 'slope' || cp === 'top') spawnTop();
  resetSeelow(cp);
  const P = { barrage: [6, TRENCH_Z], plain: [6, TRENCH_Z], canal: [6, -97], slope: [0, -127], top: [-6, -231] }[cp];
  clockAdd = { barrage: 0, plain: 2, canal: 12, slope: 20, top: 34 }[cp];
  player.pos.set(P[0], 0, P[1]); spawnSquad(P[0], P[1]);
  if (cp === 'barrage' || cp === 'plain' || cp === 'canal') spawnWave(P[1] + 1);
  if (cp === 'canal') pushWave(-100);
  if (cp === 'barrage') {
    foot.crouch = false;
    msg('The Oder valley · 16 April 1945', 3.5);
    setHint(usingMouse ? 'Click to grab the mouse · look around · C crouch · Q switch weapons' : 'Right side: look · CROUCH · SWAP switches weapons', 12);
  } else {
    msg({ plain: 'Forward!', canal: 'The Hauptgraben canal', slope: 'Across the canal', top: 'The top of the heights' }[cp], 2.5);
    setHint('', 0);
    if (cp === 'top') counterAttack();
  }
}
""")
rep("function say(key, t, text, who = 'Sgt. Orlov')", "function say(key, t, text, who = 'Lt. Orlov')")
rep("setTimeout(() => { if (phase === 'foot') msg('Belov hands you more ammo', 1.5); }, 2600);", "setTimeout(() => { if (phase === 'foot') msg('Belov hands you more ammo', 1.5); }, 2600);\n  if (foot.part === 'volga') pushWave({ plain: -55, canal: -100, slope: -128, top: -225 }[cp] ?? -100); // the others go forward too")
# the stages
rep("{ house: 'The house · ', push: 'The last push · ' }[foot.part] || 'Stalingrad · '", "{ house: 'The house · ', push: 'The last push · ' }[foot.part] || 'Seelow Heights · '")
rep("if (flare.t <= 0 && flareCool <= 0 && st !== 'won' && st !== 'house'", "if (flare.t <= 0 && flareCool <= 0 && st !== 'won' && st !== 'barrage' && st !== 'house'")
cut("  if (st === 'boat') {", "const USE_LABEL = ", r"""  const SH = CONFIG.city;
  if (st === 'barrage') { // waiting in the trench: the barrage, the rockets, the searchlights, then the red flares
    setObjective('Wait for the signal to attack'); mark.on = false;
    say('a', 0.5, "Three o'clock. Any second now... get ready.");
    if (foot.stageT > 2 && !foot.said.guns) { foot.said.guns = 1; startBarrage(); }
    say('b', 5.5, "Listen to that! Thousands of guns! The whole ground is shaking!", 'Cpl. Belov');
    if (foot.stageT > 8 && !foot.said.kat) { foot.said.kat = 1; katyusha(Array.from({ length: 16 }, () => V(rand(-140, 140), 0, rand(-310, -420)))); callout('Katyushas!', true, 'Pvt. Akhmedov'); }
    say('c', SH.barrageSecs - 6, "Here come the searchlights. They're supposed to blind the Germans.");
    if (foot.stageT > SH.barrageSecs - 4 && !foot.said.lights) { foot.said.lights = 1; setLights(true); }
    if (foot.stageT > SH.barrageSecs) {
      redFlares(); foot.seated = false; liftBarrage(); startTanks();
      callout('Red flares! Forward! For the Motherland, go, go!', true, 'Lt. Orlov');
      checkpoint('plain', 'Forward!');
    }
  } else if (st === 'plain') {
    const gun = mgLive(mgs[0]);
    setObjective(gun ? 'Cross the valley · the machine gun in the farm ruins' : `Cross the valley: ${Math.max(0, Math.round(z - (CANAL_Z + 14)))} m to the canal`);
    mark.on = true;
    if (gun) { mark.p.set(FARM_NEST.x, 1.5, FARM_NEST.z); mark.label = 'Machine gun'; } else { mark.p.set(0, 1.5, CANAL_Z + 12); mark.label = 'Canal'; }
    say('a', 2, "Keep moving! Don't stop in the open! Use the shell holes!");
    say('b', 10, "The lights are shining into the smoke behind us! They can see us better than we can see them!", 'Cpl. Belov');
    say('c', 17, "Machine gun in the farm! Go up the ditch on the left and in through the side door!");
    if (!gun && !foot.said.mg) { foot.said.mg = 1; foot.score += S.mg; msg('Machine gun silenced', 2); callout('The farm is clear! On to the canal!', true, 'Lt. Orlov'); pushWave(-96); }
    if (z < CANAL_Z + 20) { checkpoint('canal', 'The Hauptgraben canal'); spawnSlope(); }
  } else if (st === 'canal') {
    const left = germansLeft(-120, -132), right = player.pos.x > 0;
    setObjective(left ? `Cross the canal: the footbridge on the right, or the ford on the left (${left} German${left === 1 ? '' : 's'} on the far bank)` : 'Cross the canal');
    mark.on = z > CANAL_Z - 3; mark.p.set(right ? (BRIDGE.x0 + BRIDGE.x1) / 2 : (FORD.x0 + FORD.x1) / 2, 1.5, CANAL_Z); mark.label = right ? 'Footbridge' : 'Ford';
    say('a', 1, "The bridges are too weak for our tanks. They're stuck behind us. We go on without them!");
    say('b', 7, "There's a shallow place on the left where the ditch runs in. Or rush the footbridge!", 'Pvt. Akhmedov');
    if (z < CANAL_Z - 9) { foot.score += S.canal; checkpoint('slope', 'Across the canal'); spawnTop(); }
  } else if (st === 'slope') {
    const gun = mgLive(mgs[1]);
    setObjective(gun ? 'Climb the heights · the machine gun at the top of the sunken road' : `Climb the heights: ${Math.max(0, Math.round(z - TOP_Z))} m`);
    mark.on = true;
    if (gun) { mark.p.set(RIDGE_NEST.x, HEIGHTS + 1.5, RIDGE_NEST.z); mark.label = 'Machine gun'; } else { mark.p.set(roadX(TOP_Z), HEIGHTS + 1.5, TOP_Z); mark.label = 'Top of the heights'; }
    say('a', 2, "Up the sunken road! The gully on the right comes out right beside their machine gun!");
    say('b', 14, "That 88 up on the ridge is killing our tanks! We have to get up there!", 'Cpl. Belov');
    if (!gun && !foot.said.mg) { foot.said.mg = 1; foot.score += S.mg; msg('Machine gun silenced', 2); }
    if (z < TOP_Z - 1) { foot.score += S.slope; setLights(false); checkpoint('top', 'The top of the heights'); counterAttack(); callout('Counterattack! Here they come!', true, 'Pvt. Akhmedov'); }
  } else if (st === 'top') {
    const left = germansLeft(TOP_Z, -300);
    setObjective(left ? `Clear the trenches: ${left} German${left === 1 ? '' : 's'} left` : 'Trenches cleared!');
    mark.on = true; mark.p.set(GUN88.x, HEIGHTS + 2.5, GUN88.z); mark.label = '88 mm gun';
    say('a', 2, "Into their trench! Clear it, then we finish that gun!");
    if (left && left <= 2 && foot.stageT > 25 && !foot.said.hunt) { // the last ones come out at you, so you're not left hunting for them
      foot.said.hunt = 1; germanShout('Raus! Raus! Gegenangriff!');
      for (const s of soldiers) if (s.de && s.alive && s.pos.z <= TOP_Z) { s.role = 'advance'; s.wps = [V(player.pos.x + rand(-4, 4), 0, player.pos.z + rand(-4, 4))]; s.wi = 0; s.waitT = 0; s.alerted = true; }
      callout('The last of them are coming out! Watch out!', true, 'Cpl. Belov');
    }
    if (!left) { foot.stage = 'charge'; foot.stageT = 0; foot.score += S.trench; callout("The trench is ours! Put a charge on that 88, quick, from behind!", true, 'Lt. Orlov'); }
  } else if (st === 'charge') {
    setObjective('Set a charge on the 88 (from the back of its pit)');
    mark.on = true; mark.p.set(GUN88.x, HEIGHTS + 2.5, GUN88.z); mark.label = '88 mm gun';
    setUse(Math.hypot(player.pos.x - GUN88.x, player.pos.z - GUN88.z) < 4.2 ? 'charge' : null);
  } else if (st === 'fuse') {
    setObjective(`Get clear of the gun! ${Math.max(0, Math.ceil(SH.chargeFuse - foot.stageT))}`); mark.on = false;
    if (foot.stageT > SH.chargeFuse && gun88.alive) { blow88(); foot.score += S.gun; foot.stage = 'won'; foot.stageT = 0; }
  } else if (st === 'won') {
    setObjective('Dawn over the Seelow Heights');
    say('w', 2.5, "The 88 is finished. Look, our tanks are moving again. Next stop, Berlin.");
    if (foot.stageT > 8) endPart(true);
  }
  // the sky lightens as you climb, and the sun comes up once the gun is gone
  if (foot.part === 'volga') { const target = st === 'won' ? 0.8 : st === 'slope' ? 0.12 : st === 'top' || st === 'charge' || st === 'fuse' ? 0.25 : 0;
    if (Math.abs(target - foot.dawn) > 0.005) applyDawn(foot.dawn + (target - foot.dawn) * Math.min(1, dt * (st === 'won' ? 0.5 : 0.15))); }
}
""")
rep("const USE_LABEL = { flare: 'FIRE THE GREEN FLARE',", "const USE_LABEL = { charge: 'SET THE CHARGE ON THE GUN', flare: 'FIRE THE GREEN FLARE',")
cut("  greenFlare.t = 8; noise(0.4, 'bandpass', 900, 0.6); mark.on = false;", "/* ---------- Medals", r"""  if (kind === 'charge') { // a demolition charge on the gun's breech, and a few seconds to get clear
    noise(0.3, 'bandpass', 1400, 0.3); foot.stage = 'fuse'; foot.stageT = 0; msg('Charge set!', 2);
    callout('Charge is set! Get back, get down!', true, 'Lt. Orlov');
  }
}

""")
rep("const PARTS = { volga: { key: 'ww2-stalingrad-p1', name: 'Part 1', gold: CM.gold, silver: CM.silver, first: 'boat' }, house: { key: 'ww2-stalingrad-p2'", "const PARTS = { volga: { key: 'ww2-berlin-p1', name: 'Part 1', gold: CM.gold, silver: CM.silver, first: 'barrage' }, house: { key: 'ww2-berlin-p2'")
rep("push: { key: 'ww2-stalingrad-p3'", "push: { key: 'ww2-berlin-p3'")
rep("  $('bestLine').innerHTML = line('volga') + '<br>' + line('house') + '<br>' + line('push');", "  $('bestLine').innerHTML = line('volga'); // (Parts 2 and 3 are still to come)")
i = s.index("const HISTORY = '"); j = s.index('\n', i)
s = s[:i] + "const HISTORY = 'Before dawn on 16 April 1945, Marshal Georgy Zhukov\\'s 1st Belorussian Front opened the battle for Berlin with one of the heaviest bombardments in history, from about 9,000 guns and rocket launchers. Then about 140 searchlights were switched on to blind the defenders, but their light bounced off the smoke and dust and showed the attacking troops against it. The German 9th Army had pulled most of its men back from its first line before the barrage. On the flooded valley floor, Soviet tanks bogged down in the mud and at the Hauptgraben canal, under fire from German guns on the heights. The Germans held the Seelow Heights through the first day. Seelow fell on 17 April and the last defence lines broke on 19 April, after heavy losses on both sides. On 20 April, Soviet guns began shelling Berlin.';" + s[j:]
rep("const RETRY = { boat: 'Try again from the river', shore: 'Try again on the bank', street: 'Try again at the top of the ravine', house: 'Try again at the corner building',",
    "const RETRY = { barrage: 'Try again from the trench', plain: 'Try again from the trench', canal: 'Try again at the canal', slope: 'Try again across the canal', top: 'Try again at the top', charge: 'Try again at the top', fuse: 'Try again at the top',")
rep("    ? 'The corner building is taken and the green flare is up. The next boats are landing behind you. The Guards have a foothold on the river bank.' + (newBest ? ' A new best!' : '')",
    "    ? 'The 88 is wrecked and the German trenches on top of the heights are yours. As the sun comes up, the tanks start rolling again. The road to Berlin is open.' + (newBest ? ' A new best!' : '')")
rep("    : st === 'boat' ? 'You were killed on the river, one of many who never reached the bank.' : st === 'shore' ? 'You fell in the ravine.' : st === 'street' ? 'You were cut down in the street.' : 'You fell in the fight for the corner building.';",
    "    : st === 'barrage' || st === 'plain' ? 'You fell on the valley floor, lit up by your own searchlights.' : st === 'canal' ? 'You were killed at the canal.' : st === 'slope' ? 'You fell on the slope of the heights.' : 'You fell in the German trenches, so close to the top.';")
rep("(p3 ? 'You have finished the Battle of Stalingrad.' : p2 ? 'Next: Part 3, the last push.' : 'Next: Part 2, the house on the square.')", "(p3 ? 'You have finished the Battle of Berlin.' : p2 ? 'Next: Part 3.' : 'Next: Part 2, into the city (coming soon).')")
rep("$('nextBtn').classList.toggle('hide', !success || p3);", "$('nextBtn').classList.toggle('hide', true); // (shown again once Part 2 is built)")
# menu, buttons
rep("  for (const b of boats) { b.hit = false; b.sink = 0; } boats.forEach((b, k) => b.z = [160, 175, 150, 200][k]);\n", "  resetSeelow('menu');\n")
rep("$('startBtn').onclick = () => startPart('boat');\n$('part2Btn').onclick = () => startPart('square');\n", "$('startBtn').onclick = () => startPart('barrage');\n")
rep("$('part3Btn').onclick = () => startPart('snow');\n", "")
cut("/* ---------- Behind the menu: the river at night, the city burning ---------- */", "\n}\n", r"""/* ---------- Behind the menu: the valley at night, the guns firing at the heights ---------- */
function updateMenuView(dt) {
  mt += dt; flareCool -= dt;
  if (flare.t <= 0 && flareCool <= 0) { fireFlare(rand(-40, 40), rand(-40, -110)); flareCool = rand(8, 12); }
  updateMGs(dt); updateFlare(dt); updateBullets(dt); updateHorizon(dt); updatePool(smokePool, dt); updatePool(glowPool, dt); updateSetPieces(dt);
  flashLight.intensity *= Math.exp(-dt * 9); flashScore *= Math.exp(-dt * 8);
  if ((shellT -= dt) <= 0) { shellT = rand(1.5, 3); shellHit(rand(-40, 40), rand(-20, -110), 1); }
  const t = mt * 0.03;
  camera.position.set(Math.sin(t) * 20, 3.5, 40 - (mt * 0.4) % 40); camera.lookAt(Math.sin(t) * 12, 14, -230);""")

# ---------- Part 2: into the city (streets.js takes the place of Stalingrad's Part 3, the 'push' map) ----------
rep("  if (cp === 'barrage' || cp === 'square' || cp === 'snow') run.deaths = 0;", "  if (cp === 'barrage' || cp === 'square' || cp === 'street') run.deaths = 0;")
rep("  const s0 = cp === 'barrage' || cp === 'square' || cp === 'snow' ? null : saved[cp];", "  const s0 = cp === 'barrage' || cp === 'square' || cp === 'street' ? null : saved[cp];")
rep("{ house: 'The house · ', push: 'The last push · ' }[foot.part]", "{ house: 'The Reichstag · ', push: 'Into the city · ' }[foot.part]")
rep("&& st !== 'tanks' && foot.part !== 'push') {", "&& st !== 'tanks' && (foot.part !== 'push' || st === 'bridge' || st === 'bank')) { /* (in Part 2, flares only over the river at night) */")
rep("    if (!gridAt(x, z) || z > 30) { incoming.push({ t: 0.9, x, z }); whistle(); }", "    if ((!gridAt(x, z) || (z > 30 && mapMode === 'city')) && !(mapMode === 'push' && (x < -ST_W || player.pos.x < -ST_W))) { incoming.push({ t: 0.9, x, z }); whistle(); } // (no shells inside the houses)")
rep("house: { key: 'ww2-berlin-p2', name: 'Part 2',", "house: { key: 'ww2-berlin-p3', name: 'Part 3',")
rep("push: { key: 'ww2-berlin-p3', name: 'Part 3', gold: CONFIG.push.medals.gold, silver: CONFIG.push.medals.silver, first: 'snow' }", "push: { key: 'ww2-berlin-p2', name: 'Part 2', gold: CONFIG.push.medals.gold, silver: CONFIG.push.medals.silver, first: 'street' }")
rep("  $('bestLine').innerHTML = line('volga'); // (Parts 2 and 3 are still to come)", "  $('bestLine').innerHTML = line('volga') + '<br>' + line('push'); // (Part 3 is still to come)")
i = s.index("const HISTORY3 = '"); j = s.index('\n', i)
s = s[:i] + "const HISTORY3 = 'By 25 April 1945, Soviet armies had surrounded Berlin. Its defenders were a mix of worn-out army units, SS men, police, old men of the Volkssturm militia and boys of the Hitler Youth, many of them armed with Panzerfausts, cheap one-shot anti-tank rockets that made every window dangerous for tanks. Soviet troops fought through the city block by block, often blasting holes through the walls between houses instead of going down the streets. On the evening of 28 April, the 150th and 171st Rifle Divisions of the 3rd Shock Army reached the Moltke Bridge over the Spree. The Germans had tried to blow it up, but it was only damaged. That night and the next morning, Soviet soldiers fought their way across under heavy fire, took the Ministry of the Interior on the far bank (known as Himmler\\'s House), and came within sight of the Reichstag across the Königsplatz. The squad, the tank and the fights in this part are made up, but the crossing is real.';" + s[j:]
rep("const RETRY = { barrage:", "const RETRY = { street: 'Try again from the start of the street', houses: 'Try again at the barricade', blowBar: 'Try again at the barricade', night: 'Try again at the barricade', bridge: 'Try again at the bridge', bank: 'Try again at the bridge', barrage:")
rep("  $('endText').textContent = p3 ? (success ? 'The German headquarters in the department store has surrendered. Stalingrad is free.' + (newBest ? ' A new best!' : '')\n      : st === 'snow' ? 'You fell in the snow, so close to the end.' : st === 'plaza' ? 'You were killed crossing the square.' : 'You fell in the fight for the department store.')",
    "  $('endText').textContent = p3 ? (success ? 'The bridgehead across the Spree is yours. Beyond the burnt-out park, in the light of the fires, stands the Reichstag.' + (newBest ? ' A new best!' : '')\n      : st === 'street' ? 'You fell in the street, among the tall grey houses.' : st === 'bridge' || st === 'bank' ? 'You were killed on the Moltke Bridge.' : 'You fell in the fight round the barricade.')")
rep("(p3 ? 'You have finished the Battle of Berlin.' : p2 ? 'Next: Part 3.' : 'Next: Part 2, into the city (coming soon).')", "(p3 ? 'Next: Part 3, the Reichstag (coming soon).' : p2 ? 'You have finished the Battle of Berlin.' : 'Next: Part 2, into the city.')")
rep("$('nextBtn').classList.toggle('hide', true); // (shown again once Part 2 is built) $('nextBtn').textContent = p2 ? 'Part 3: The Last Push' : 'Part 2: The House';", "$('nextBtn').classList.toggle('hide', !success || foot.part !== 'volga'); $('nextBtn').textContent = 'Part 2: Into the City'; // (Part 3 is still to come)")
rep("$('nextBtn').onclick = () => startPart(foot.part === 'house' ? 'snow' : 'square');", "$('nextBtn').onclick = () => startPart('street');\n$('part2Btn').onclick = () => startPart('street');")
# ---- Part 3: the Reichstag (reichstag.js takes the place of Stalingrad's house.js)
rep("else if (mapMode === 'house') mg.aimTo.set(rand(-16, 16), 0, rand(0.5, 12)); // spraying the front of the house", "else if (mapMode === 'house') mg.aimTo.set(rand(-30, 30), 0, mg.pos.z + rand(12, 90)); // spraying the square")
rep("foot.part === 'house' ? CONFIG.house.shellsPerSecond :", "foot.part === 'house' ? (foot.stage === 'square' || foot.stage === 'door' ? CONFIG.house.shellsPerSecond : 0) :")
rep("    if (foot.part === 'house') { // mortar shells on the square, in front of the house\n      const x = rand(-95, 30), z = rand(4, 80);", "    if (foot.part === 'house') { // shells and mortars on the Königsplatz\n      const x = rand(-50, 50), z = rand(14, 150);")
rep("accept: 'ACCEPT THE SURRENDER' };", "accept: 'ACCEPT THE SURRENDER', door: 'SET THE CHARGE', roof: 'GO UP ONTO THE ROOF', flag: 'RAISE THE RED FLAG' };")
rep("  $('bestLine').innerHTML = line('volga') + '<br>' + line('push'); // (Part 3 is still to come)", "  $('bestLine').innerHTML = line('volga') + '<br>' + line('push') + '<br>' + line('house');")
rep("(foot.part !== 'push' || st === 'bridge' || st === 'bank')", "(foot.part !== 'push' || st === 'bridge' || st === 'bank') && (foot.part !== 'house' || st === 'roof' || st === 'flag')")
rep("    : p2 ? (success ? 'Both tanks are burning and the Germans have pulled back across the square. The house is still yours.' + (newBest ? ' A new best!' : '')\n      : st === 'square' ? 'You fell crossing the square.' : st === 'hold' ? 'You were killed holding the house.' : 'You were killed fighting the tanks.')",
    "    : p2 ? (success ? 'The red flag flies over the Reichstag. Down in the cellars the fighting goes on, but all Berlin can see it: the war in Europe is nearly over.' + (newBest ? ' A new best!' : '')\n      : st === 'square' || st === 'door' ? 'You fell on the Königsplatz, in sight of the Reichstag.' : st === 'roof' || st === 'flag' || st === 'raise' ? 'You fell on the roof of the Reichstag, so close to the end.' : 'You were killed inside the Reichstag.')")
i = s.index("const HISTORY2 = '"); j = s.index("';\n", i)
s = s[:i] + "const HISTORY2 = 'On 29 April 1945 Soviet troops who had crossed the Moltke Bridge took the Ministry of the Interior, which they called Himmler\\'s House. Beyond it lay the Königsplatz and the Reichstag, the old parliament building, burnt out since 1933 and now held by German troops and SS men, with more guns in the ruined Kroll Opera House across the square. The square was cut by a flooded ditch, part of an unfinished underground railway tunnel. On 30 April the 150th and 171st Rifle Divisions attacked across it. After the first attacks were stopped, dozens of guns and tanks fired straight into the building, and in the afternoon the infantry broke in through the main entrance. They fought room by room and floor by floor into the night, while Germans held out in the cellars. That afternoon Hitler killed himself in his bunker about a kilometre away. Late that evening Soviet soldiers reached the roof: a group from Captain Vladimir Makov\\'s team, Sergeant Mikhail Minin among them, is said to have fixed a red flag on one of the statues at about 10:40 PM, and Sergeants Mikhail Yegorov and Meliton Kantaria raised the Victory Banner of the 150th Division on the dome that night. The last Germans in the building gave up on 2 May, the day the Berlin garrison surrendered. That day the photographer Yevgeny Khaldei re-staged a flag-raising on the roof, and his photograph became one of the best-known pictures of the war. Germany surrendered on 8 May 1945 (9 May in Moscow), and the war in Europe was over. The Battle of Berlin had cost the lives of about 80,000 Soviet soldiers and tens of thousands of German soldiers and civilians. (Your sergeant, his squad and the flag he raises are made up.)'" + s[j + 1:]
rep("(p3 ? 'Next: Part 3, the Reichstag (coming soon).' :", "(p3 ? 'Next: Part 3, the Reichstag.' :")
rep("$('nextBtn').classList.toggle('hide', !success || foot.part !== 'volga'); $('nextBtn').textContent = 'Part 2: Into the City'; // (Part 3 is still to come)", "$('nextBtn').classList.toggle('hide', !success || foot.part === 'house'); $('nextBtn').textContent = foot.part === 'push' ? 'Part 3: The Reichstag' : 'Part 2: Into the City';")
rep("$('nextBtn').onclick = () => startPart('street');", "$('nextBtn').onclick = () => startPart(foot.part === 'push' ? 'square' : 'street');\n$('part3Btn').onclick = () => startPart('square');")
rep(" cellar: 'Try again in the basement' };", " cellar: 'Try again in the basement', square: 'Try again at Himmler\\'s House', hall: 'Try again at the main door', roof: 'Try again on the roof' };")
s = s.replace('Sgt. Orlov', 'Lt. Orlov').replace('Pvt. Belov', 'Cpl. Belov')
open('game.js', 'w').write(s)
print('ok')
