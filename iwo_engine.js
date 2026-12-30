/* =====================================================================
   THE GAME ENGINE FOR IWO JIMA: particles, sound, touch and keyboard, soldiers' thinking, your guns, grenades, jumping, what the screen shows.
   Taken from Bastogne (December 2026) and trimmed; the level itself is in iwo_play.js.
   Inside the code the enemy side is still called "de", like in the other battles: here those are the Japanese soldiers.
   ===================================================================== */
function softTexture() { // soft round dot used for smoke, fire, flashes and lights
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

const DIFFS = { // hurt: how hard hits land · hit: how often the enemy hits you · aim: how near (m) a shot must pass to count · heal: how fast you recover
  easy:   { name: 'Easy',   n: 0, hurt: 0.5,  hit: 0.6,  aim: 0.8,  heal: 1.7 },
  normal: { name: 'Normal', n: 1, hurt: 1,    hit: 1,    aim: 0.42, heal: 1 },
  hard:   { name: 'Hard',   n: 2, hurt: 1.35, hit: 1.25, aim: 0.42, heal: 0.7 },
};
const campGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, campSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private window */ } };
let campPlayer = [0, 1, 2].includes(+campGet('ww2-player')) ? +campGet('ww2-player') : 0;
const pk = k => campPlayer ? k + '-p' + (campPlayer + 1) : k; // each player's own save slot (player 1 keeps everything saved before)
const campName = i => (campGet('ww2-name-' + i) || '').slice(0, 14) || 'Player ' + (i + 1);
let DIFF = DIFFS[campGet(pk('ww2-difficulty'))] || DIFFS.normal;
const MEDAL_NAMES = ['', 'Bronze', 'Silver', 'Gold'];
function campRead() { try { const p = JSON.parse(campGet(pk('ww2-progress')) || '{}'); return p && typeof p === 'object' && !Array.isArray(p) ? p : {}; } catch (e) { return {}; } }
const camp = { deaths: 0 };
const campFresh = () => { camp.deaths = 0; };
const healthMedal = hp => camp.deaths ? 1 : hp >= 70 ? 3 : hp >= 35 ? 2 : 1; // for parts without a clock: gold = first try and in good health
function campRecord(id, success, score, medal) { // called when a part ends
  const line = document.getElementById('campLine'), P = campRead(), was = P[id] && typeof P[id] === 'object' ? P[id] : {};
  if (!success) { camp.deaths++; if (line) line.textContent = `${campName(campPlayer)} · ${DIFF.name}` + (DIFF.n && camp.deaths > 1 ? ' · You can pick an easier level in the mission menu' : ''); return; }
  P[id] = { done: true, medal: Math.max(+was.medal || 0, medal), score: Math.max(+was.score || 0, Math.round(score) || 0), diff: Math.max(was.done ? +was.diff || 0 : 0, DIFF.n) };
  campSet(pk('ww2-progress'), JSON.stringify(P)); camp.deaths = 0;
  if (line) line.textContent = `${MEDAL_NAMES[medal]} medal on ${DIFF.name} · saved to ${campName(campPlayer)}'s campaign`;
}
function setDiff(k) { if (!Object.prototype.hasOwnProperty.call(DIFFS, k)) return; DIFF = DIFFS[k]; campSet(pk('ww2-difficulty'), k); showDiff(); }
function showDiff() { document.querySelectorAll('[data-diff]').forEach(b => b.setAttribute('aria-pressed', String(DIFFS[b.dataset.diff] === DIFF))); document.querySelectorAll('.who').forEach(e => { e.textContent = campName(campPlayer); }); }
document.querySelectorAll('[data-diff]').forEach(b => { b.onclick = () => setDiff(b.dataset.diff); }); showDiff();
const SOFT = softTexture();

const billowTexture = seed => { // a rolling cloud of smoke, for the smoke and fire puffs
  let s = seed; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < 46; i++) {
    const a = R() * 6.283, d = Math.sqrt(R()) * 36, r = 13 + R() * 14 * (1 - d / 60), x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, v = 150 + i * 2.2 | 0;
    const q = g.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r); q.addColorStop(0, `rgba(255,255,255,.62)`); q.addColorStop(0.55, `rgba(${v},${v},${v},.42)`); q.addColorStop(1, `rgba(${v - 60},${v - 60},${v - 60},0)`);
    g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  return new THREE.CanvasTexture(c);
};
const BILLOWS = [11, 207, 5003].map(billowTexture);

const lambert = c => new THREE.MeshLambertMaterial({ color: c });
const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
// a glowing dot that stays the same size on screen however far away it is
const dot = (color, size, op = 1) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color, sizeAttenuation: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, transparent: true, opacity: op }));
  s.scale.set(size, size, 1); return s;
};
// place a geometry (move, turn, stretch) before merging it with others
const tf = (geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  geo.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz)));
// Merge many shapes into one, so they draw in one go (much faster)
function mergeGeos(list) {
  let n = 0; const parts = list.map(g => { const ng = g.index ? g.toNonIndexed() : g; n += ng.attributes.position.count; return ng; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}

/* ---------- Particles (smoke, fire, flashes) from fixed pools ---------- */
function makePool(n, additive) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: BILLOWS[i % 3], rotation: i * 1.7, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !additive }));
    sp.visible = false; scene.add(sp);
    list.push({ sp, vel: V(), life: 0, max: 1, s0: 1, s1: 1, op: 1, grav: 0 });
  }
  return { list, next: 0 };
}
const smokePool = makePool(Math.round(360 * DETAIL), false), glowPool = makePool(Math.round(260 * DETAIL), true);
function puff(pool, pos, o) { // adds one particle; the oldest one is reused when the pool is full
  const p = pool.list[pool.next]; pool.next = (pool.next + 1) % pool.list.length;
  p.sp.position.copy(pos); p.vel.set(o.vx || 0, o.vy || 0, o.vz || 0);
  p.life = p.max = o.life; p.s0 = o.s0; p.s1 = o.s1; p.op = o.op ?? 1; p.grav = o.grav || 0;
  p.sp.material.color.set(o.color || '#ffffff'); p.sp.visible = true; p.sp.scale.set(o.s0, o.s0, 1);
}
function updatePool(pool, dt) {
  for (const p of pool.list) {
    if (p.life <= 0) continue;
    p.life -= dt;
    if (p.life <= 0) { p.sp.visible = false; continue; }
    const k = 1 - p.life / p.max;
    p.vel.y -= p.grav * dt;
    p.sp.position.addScaledVector(p.vel, dt);
    const s = p.s0 + (p.s1 - p.s0) * k; p.sp.scale.set(s, s, 1);
    p.sp.material.opacity = p.op * Math.min(1, k * 8) * (1 - k);
  }
}
function clearPools() { for (const pool of [smokePool, glowPool]) for (const p of pool.list) { p.life = 0; p.sp.visible = false; } }
function explosion(pos, size) {
  puff(glowPool, pos, { life: 0.5, s0: size, s1: size * 2.6, color: '#ffb347' });
  for (let i = 0; i < 6; i++) puff(glowPool, T4.copy(pos).add(T3.set(rand(-1, 1), rand(0, 1), rand(-1, 1)).multiplyScalar(size * 0.4)),
    { life: rand(0.5, 1.1), s0: size * 0.5, s1: size * 1.2, color: '#ff7a1a', vy: size * 0.5 });
  for (let i = 0; i < 5; i++) puff(smokePool, pos, { life: rand(3, 6), s0: size * 0.6, s1: size * 3, color: '#1c1a18', op: 0.8, vx: rand(-3, 3), vy: rand(4, 9), vz: rand(-3, 3) });
  for (let i = 0; i < Math.round(12 * DETAIL); i++)
    puff(glowPool, pos, { life: rand(0.6, 1.4), s0: Math.max(0.8, size * 0.12), s1: 0.3, color: '#ffd27a',
      vx: rand(-1, 1) * size * 2.2, vy: rand(0.5, 2) * size * 1.6, vz: rand(-1, 1) * size * 2.2, grav: 30 });
  const d = camera.position.distanceTo(pos);
  sndBoom(clamp(1 - d / 2500, 0.05, 1), size > 15);
  lightFlash(pos, size > 15 ? 6 : 3);
  if (d < 300) shake = Math.max(shake, (1 - d / 300) * 0.8);
}
function lightFlash(pos, power) { // briefly light up the area (only the strongest flash wins)
  const d = camera.position.distanceTo(pos), score = power / (1 + d / 100);
  if (score >= flashScore) { flashScore = score; flashLight.position.copy(pos); flashLight.intensity = power; }
}
let flashScore = 0;
// ground fires (a burning tank): flickering light, flames and smoke
const groundFires = [];
function addGroundFire(x, y, z, size, light) {
  groundFires.push({ p: V(x, y, z), size, light, t: 0 });
  if (light) { light.position.set(x, y + 6, z); light.intensity = 2.2; }
}
function updateFires(dt) {
  for (const f of groundFires) {
    f.t -= dt;
    if (f.t <= 0) {
      f.t = 0.07 / DETAIL;
      puff(glowPool, T1.copy(f.p).add(T2.set(rand(-1, 1) * f.size * 0.4, 0, rand(-1, 1) * f.size * 0.4)), { life: rand(0.5, 1), s0: f.size * 0.6, s1: f.size * 0.2, color: pick(['#ff8a2a', '#ffb347', '#ff6a1a']), vy: f.size * 0.9 });
      if (Math.random() < 0.4) puff(smokePool, T1.copy(f.p).add(T2.set(0, f.size, 0)), { life: rand(4, 7), s0: f.size * 1.7, s1: f.size * 6, color: pick(['#15130f', '#24211d']), op: 0.6, vx: 1.2, vy: rand(1.6, 3.2), vz: 0.5 });
    }
    if (f.light) f.light.intensity = (1.8 + Math.random() * 0.9);
  }
}

// Merge shapes into one, colouring each part, so a whole soldier draws in a few goes
function mergeColored(list) {
  const merged = mergeGeos(list.map(([g]) => g)), col = new Float32Array(merged.attributes.position.count * 3), c = new THREE.Color();
  let o = 0;
  for (const [g, hex] of list) { const n = g.index ? g.index.count : g.attributes.position.count; c.set(hex); for (let k = 0; k < n; k++) col.set([c.r, c.g, c.b], (o + k) * 3); o += n; }
  merged.setAttribute('color', new THREE.BufferAttribute(col, 3)); return merged;
}
/* ---------- Tracers ---------- */
const tracerGeo = new THREE.CylinderGeometry(0.45, 0.45, 1, 5);
const tracerMats = ['#ff6a3a', '#ffb050', '#b8ff8a'].map(c => new THREE.MeshBasicMaterial({ color: c, fog: false }));
const bullets = [], tracerPool = [];
let tracerCount = 0;
function fireBullet(from, dir, speed, atYou) {
  let m = null;
  if (tracerCount++ % 3 === 0) { // like real ammo belts, only every few rounds is a glowing tracer
    m = tracerPool.pop(); if (!m) { m = new THREE.Mesh(tracerGeo); scene.add(m); }
    m.material = pick(tracerMats); m.visible = true; m.scale.set(1, 14, 1); m.quaternion.setFromUnitVectors(UP, dir);
  }
  bullets.push({ pos: from.clone(), prev: from.clone(), vel: dir.clone().multiplyScalar(speed), life: 2.2, mesh: m, atYou, cracked: false });
}
function pointSegDist(p, a, b) {
  T5.subVectors(b, a); const l2 = T5.lengthSq();
  const t = l2 ? clamp(T4.subVectors(p, a).dot(T5) / l2, 0, 1) : 0;
  return T4.copy(a).addScaledVector(T5, t).distanceTo(p);
}
function updateBullets(dt) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.prev.copy(b.pos); b.pos.addScaledVector(b.vel, dt); b.life -= dt;
    if (b.mesh) b.mesh.position.copy(b.pos);
    if (phase === 'foot' && !b.cracked && pointSegDist(camera.position, b.prev, b.pos) < 5) { b.cracked = true; sndCrack(); } // a bullet snapping past you
    if (b.life <= 0) { if (b.mesh) { b.mesh.visible = false; tracerPool.push(b.mesh); } bullets.splice(i, 1); }
  }
}

/* ---------- Sound (made with the Web Audio API, no files) ---------- */
let ac = null, master = null, muffleF = null, noiseBuf = null, engGain = null, engOsc = [], windGain = null;
/* ---------- The war all around you: a recorded battle, looped quietly, with a big shell now and then ----------
   Made from "Environment War 1" by mensageirocs (freesound.org/s/232641), CC BY-NC 3.0, cut and looped.
   Without the .wav files next to this page, the game simply sounds as it did before. */
const WAR = { loops: [], blasts: [], gain: null, tone: null, vol: -1, checkT: 0, blastT: 6, asked: false };
function loadWar() { // called once the sound is switched on
  if (WAR.asked || !ac) return; WAR.asked = true;
  const get = f => fetch(f).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no)));
  WAR.gain = ac.createGain(); WAR.gain.gain.value = 0; WAR.gain.connect(master);
  get('war_loop.wav').then(buf => { // two copies at different speeds, so you never hear the same ten seconds come round
    for (const [rate, vol, tone] of [[1, 0.75, 5200], [0.79, 0.7, 900]]) {
      const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate;
      f.type = 'lowpass'; f.frequency.value = tone; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(WAR.gain); s.start(0, Math.random() * buf.duration); WAR.loops.push({ s, rate });
    }
  }).catch(() => {});
  for (const f of ['war_blast1.wav', 'war_blast2.wav']) get(f).then(b => WAR.blasts.push(b)).catch(() => {});
}
function warBlast(vol, tone = 700, rate = 1) { // one of the big shells: the lower the tone, the further away it sounds
  if (!ac || !WAR.blasts.length) return;
  const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = WAR.blasts[Math.floor(Math.random() * WAR.blasts.length)]; s.playbackRate.value = rate * (0.85 + Math.random() * 0.25);
  f.type = 'lowpass'; f.frequency.value = tone; g.gain.value = vol; s.connect(f); f.connect(g);
  if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.random() * 1.4 - 0.7; g.connect(p); p.connect(master); } else g.connect(master);
  s.start();
}
function updateWar(dt) { // how loud the battle is depends on where you are; silent in the menus and when paused
  if (!WAR.gain || (WAR.checkT -= dt) > 0) return; WAR.checkT = 0.2;
  const quiet = phase === 'menu' || phase === 'paused' || phase === 'between' || phase === 'end', v = quiet ? 0 : warLevel(), slow = film.slowT > 0 ? 0.55 : 1;
  if (v !== WAR.vol) { WAR.vol = v; WAR.gain.gain.setTargetAtTime(v, ac.currentTime, quiet ? 0.12 : 1.2); }
  for (const l of WAR.loops) l.s.playbackRate.setTargetAtTime(l.rate * slow, ac.currentTime, 0.12);
  if (v > 0.1 && (WAR.blastT -= 0.2) <= 0) { WAR.blastT = 7 + Math.random() * 13; warBlast(v * (0.5 + Math.random() * 0.6), 350 + Math.random() * 700); }
}
const warLevel = () => foot.stage === 'ride' ? 0.1 : foot.stage === 'quiet' ? 0.03 : foot.stage === 'cave' ? 0.02 : part === 2 ? 0.14 : part === 3 ? (foot.stage === 'climb' || foot.stage === 'top' || foot.stage === 'won' ? 0.025 : 0.09) : 0.3;
/* ---------- Recorded guns ----------
   gun_rifle: "An M1 Garand being shot once in the woods" by serøutōnin//deprivəd (CC0). Every other gun is cut from it, at its own pitch and length.
   gun_bolt: Thompson bolt by American Sub Gunner, from smill.and.welson (CC BY 4.0). tank_*: from "Tiger II audio test" by newciv1 (CC BY-NC 3.0).
   Each one falls back to the game's own sound when its file isn't there. */
const REC = {}; let recVoices = 0;
const GUN_SOUND = {
  type92: { rate: 0.82, dur: 0.14, vol: 0.85 }, arisaka: { rate: 1.05, dur: 0.9, vol: 0.75 }, // rate: lower = deeper and heavier · dur: how much of the echo is kept (seconds) · vol
  garand: { rate: 1, dur: 1.5, vol: 0.72 }, mosin: { rate: 0.88, dur: 1.6, vol: 0.8 }, kar98: { rate: 0.93, dur: 1, vol: 0.8 }, carbine: { rate: 1.22, dur: 0.7, vol: 0.55 }, bar: { rate: 0.95, dur: 0.2, vol: 0.62 },
  thompson: { rate: 0.8, dur: 0.17, vol: 0.52 }, ppsh: { rate: 1.2, dur: 0.1, vol: 0.46 }, mg42: { rate: 1.12, dur: 0.085, vol: 0.75 }, shotgun: { rate: 0.68, dur: 0.9, vol: 0.85 }, pistol: { rate: 1.12, dur: 0.35, vol: 0.55 }, ptrd: { rate: 0.6, dur: 1.9, vol: 1 },
};
function loadRec() {
  for (const f of ['gun_rifle', 'gun_bolt', 'tank_shot1', 'tank_shot2', 'tank_boom']) fetch(f + '.wav').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(b => { REC[f] = b; }).catch(() => {});
}
function playRec(name, vol, o = {}) { // o: rate, dur, when, pos (a place in the world: quieter, duller and to one side), tone. False = no recording, so use the built-in sound
  const buf = REC[name]; if (!ac || !buf) return false;
  let v = vol, tone = o.tone || 0, pan = 0;
  if (o.pos) {
    const d = camera.position.distanceTo(o.pos); v *= clamp((o.reach || 14) / (d + 4), 0, 1); if (v < 0.006 || recVoices > 18) return true; // (too far off to hear, or plenty going on already)
    tone = clamp(180000 / (d + 12), 650, 12000); const m = camera.matrixWorld.elements, x = o.pos.x - camera.position.x, y = o.pos.y - camera.position.y, z = o.pos.z - camera.position.z; pan = clamp((m[0] * x + m[1] * y + m[2] * z) / (Math.hypot(x, y, z) || 1), -1, 1) * 0.85;
  }
  const rate = (o.rate || 1) * (0.97 + Math.random() * 0.06), t = ac.currentTime + (o.when || 0), len = Math.min(o.dur || 9, buf.duration / rate), s = ac.createBufferSource(), g = ac.createGain(); let out = g;
  s.buffer = buf; s.playbackRate.value = rate; g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + len * 0.55); g.gain.linearRampToValueAtTime(0, t + len); s.connect(g);
  if (tone) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = tone; out.connect(f); out = f; }
  if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; out.connect(p); out = p; }
  out.connect(master); recVoices++; s.onended = () => { recVoices--; }; s.start(t); s.stop(t + len + 0.02); return true;
}
const recShot = (k, pos) => { const G = GUN_SOUND[k]; return playRec('gun_rifle', G.vol * (pos ? 1.05 : 0.68), { rate: G.rate, dur: G.dur, pos }); };
const boltClack = when => playRec('gun_bolt', 0.5, { when }); // an open bolt slamming home
const tankGun = (pos, vol = 1.2) => playRec(Math.random() < 0.5 ? 'tank_shot1' : 'tank_shot2', vol, { pos, reach: 34 }) || noiseAt(1.6, 'lowpass', 180, vol, pos);
function initAudio() {
  if (ac) { ac.resume?.(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.55;
    muffleF = ac.createBiquadFilter(); muffleF.type = 'lowpass'; muffleF.frequency.value = 20000; // close blasts muffle everything
    master.connect(muffleF); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 10; lim.attack.value = 0.002; lim.release.value = 0.18; muffleF.connect(lim); lim.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // a low rumble (distant guns), and wind
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 280;
    engGain = ac.createGain(); engGain.gain.value = 0;
    for (const f of [44, 45.4]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(); engOsc.push(o); }
    lp.connect(engGain); engGain.connect(master);
    // rushing wind
    const w = ac.createBufferSource(); w.buffer = noiseBuf; w.loop = true;
    const wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 650; wf.Q.value = 0.6;
    windGain = ac.createGain(); windGain.gain.value = 0;
    w.connect(wf); wf.connect(windGain); windGain.connect(master); w.start();
    loadWar(); loadRec();
  } catch (e) { ac = null; }
}
function noise(dur, type, freq, vol, when = 0) {
  if (!ac || vol < 0.002) return;
  const t = ac.currentTime + when, src = ac.createBufferSource(); src.buffer = noiseBuf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f); f.connect(g); g.connect(master); src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
}
function sndBoom(vol, big) { noise(big ? 1.8 : 1.0, 'lowpass', big ? 240 : 380, vol * 0.9); }
function sndCrack() { noise(0.035, 'highpass', 2600, 0.28); noise(0.09, 'bandpass', 1200, 0.1); } // a bullet snapping past you
function muffle(amount) { // close blast: sound goes dull and a high ring fades out
  if (!ac) return;
  const t = ac.currentTime, fq = muffleF.frequency;
  fq.cancelScheduledValues(t); fq.setValueAtTime(400 + (1 - amount) * 2000, t); fq.exponentialRampToValueAtTime(20000, t + 1 + amount * 2.5);
  const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 3100;
  g.gain.setValueAtTime(0.03 * amount, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 2.6);
}
function sndChuteOpen() { noise(0.4, 'lowpass', 170, 0.9); noise(0.3, 'bandpass', 520, 0.35, 0.05); }
function sndThud() { noise(0.25, 'lowpass', 140, 0.9); }
function setSound(eng, wind, pitch = 1) {
  if (!ac) return;
  engGain.gain.setTargetAtTime(eng, ac.currentTime, 0.15); windGain.gain.setTargetAtTime(wind, ac.currentTime, 0.15);
  engOsc[0].frequency.setTargetAtTime(44 * pitch, ac.currentTime, 0.3); engOsc[1].frequency.setTargetAtTime(45.4 * pitch, ac.currentTime, 0.3);
}

/* ---------- Input: mouse, touch, keyboard ---------- */
const keys = {};
const mouse = { x: 0, y: 0 }, touchLook = { yaw: 0, pitch: 0 }, look = { yaw: 0, pitch: 0 };
const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
let usingMouse = true, lookId = null, lookX = 0, lookY = 0;
canvas.addEventListener('contextmenu', e => e.preventDefault());
// touch mode: shows the JUMP / CUT button. Turned on by any touch anywhere (menus too), or a touch screen at start
const setTouchMode = () => { document.body.classList.add('touch'); usingMouse = false; };
if (matchMedia('(pointer:coarse)').matches) setTouchMode();
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setTouchMode(); }, true);
canvas.addEventListener('pointerdown', e => {
  initAudio();
  if (e.pointerType === 'mouse') {
    usingMouse = true; setMouse(e);
    if (phase === 'foot') { // first click grabs the mouse for free looking; after that, left click shoots and right click aims
      if (e.button === 2) aimMouse = true;
      else if (e.button === 0) { if (!foot.locked && canvas.requestPointerLock && !lockTried) { lockTried = true; try { canvas.requestPointerLock(); } catch (err) {} } else shoot(); }
      return;
    }
    return;
  }
  setTouchMode();
  if (e.clientX < innerWidth * 0.45 && phase === 'foot' && stick.id === null) { stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0; }
  else { lookId = e.pointerId; lookX = e.clientX; lookY = e.clientY; } // (a new touch always takes over looking)
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') {
    usingMouse = true; setMouse(e);
    if (phase === 'foot' && foot.locked) { const k = 0.0022 * CONFIG.ground.mouseSensitivity * (1 - foot.aim * 0.5); foot.yaw -= e.movementX * k; foot.pitch -= e.movementY * k; }
    return;
  }
  if (e.pointerId === stick.id) { stick.x = clamp((e.clientX - stick.ox) / 60, -1, 1); stick.y = clamp(-(e.clientY - stick.oy) / 60, -1, 1); }
  else if (e.pointerId === lookId && phase === 'foot') { // on foot, dragging turns you all the way round
    const s = 3.2 * CONFIG.look.touchSensitivity / innerHeight * (1 - foot.aim * 0.5);
    foot.yaw -= (e.clientX - lookX) * s; foot.pitch -= (e.clientY - lookY) * s; lookX = e.clientX; lookY = e.clientY;
  }
  else if (e.pointerId === lookId) {
    const s = 3 * CONFIG.look.touchSensitivity / innerHeight;
    touchLook.yaw = clamp(touchLook.yaw - (e.clientX - lookX) * s, -2.6, 2.6); touchLook.pitch = clamp(touchLook.pitch - (e.clientY - lookY) * s, -1.3, 1.1);
    lookX = e.clientX; lookY = e.clientY;
  }
});
let aimMouse = false, lockTried = false;
addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && e.button === 2) aimMouse = false; });
document.addEventListener('pointerlockchange', () => {
  foot.locked = document.pointerLockElement === canvas; lockTried = false;
  if (!foot.locked && phase === 'foot') pauseGame(); // Esc frees the mouse: pause so you aren't shot while away
});
document.addEventListener('pointerlockerror', () => { lockTried = true; }); // not allowed here: keep turning at the screen edges
const freeTouch = () => { lookId = null; stick.id = null; stick.x = stick.y = 0; };
for (const ev of ['touchend', 'touchcancel']) addEventListener(ev, e => { if (!e.touches.length) freeTouch(); }, true);
addEventListener('blur', freeTouch); document.addEventListener('visibilitychange', freeTouch);
const endPointer = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; } if (e.pointerId === lookId) lookId = null; };
addEventListener('pointerup', endPointer); addEventListener('pointercancel', endPointer);
function setMouse(e) { mouse.x = clamp(e.clientX / innerWidth * 2 - 1, -1, 1); mouse.y = clamp(-(e.clientY / innerHeight) * 2 + 1, -1, 1); }
addEventListener('keydown', e => {
  initAudio();
  keys[e.code] = true;
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  if (e.code === 'KeyE' && !e.repeat) useAction();
  if (e.code === 'Space' && !e.repeat && phase === 'foot') { if (jumpOn()) jump(); else shoot(); }
  if (phase === 'foot' && !e.repeat) {
    if (e.code === 'KeyR') reload();
    if (e.code === 'KeyG') throwNade();
    if (e.code === 'KeyC' || e.code === 'ControlLeft') { foot.crouch = !foot.crouch; $('fbCrouch').classList.toggle('on', foot.crouch); }
  }
  if (e.code === 'KeyP' || e.code === 'Escape') { if (phase === 'paused') { if (performance.now() - pausedAt > 400) resumeGame(); } else if (isPlaying()) pauseGame(); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
// touch buttons on the ground
const fbtn = (id, fn) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); initAudio(); if (phase === 'foot') fn(); });
fbtn('fbFire', () => shoot()); fbtn('fbReload', () => reload()); fbtn('fbNade', () => throwNade());
fbtn('fbUse', () => useAction()); fbtn('fbJump', () => jump());
fbtn('fbAim', () => { foot.aimTouch = !foot.aimTouch; $('fbAim').classList.toggle('on', foot.aimTouch); });
fbtn('fbCrouch', () => { foot.crouch = !foot.crouch; $('fbCrouch').classList.toggle('on', foot.crouch); });


/* ---------- Game state ---------- */
let phase = 'menu', prevPhase = 'foot', mt = 0, shake = 0, screenFlash = 0, hurt = 0;
const mapMode = 'iwo';
const player = { pos: V(), hp: 100, dead: false, hits: 0, invuln: 0 };
const isPlaying = () => phase === 'foot' || phase === 'footDead';
function show(id) { for (const s of ['menu', 'pause', 'end']) { $(s).classList.toggle('hide', s !== id); $(s).firstElementChild.scrollTop = 0; } }
const GC = CONFIG.ground;

/* ---------- The walking map, in 1 m squares: 0 = open, 1 = solid, 2 = blocks walking only, 3 = low cover (you can see and shoot over it, and climb it) ---------- */
const GRID = { x0: -110, z0: -200, cs: 1, nx: 190, nz: 215 }; GRID.a = new Uint8Array(GRID.nx * GRID.nz);
function gridAt(x, z) {
  const i = Math.floor((x - GRID.x0) / GRID.cs), j = Math.floor((z - GRID.z0) / GRID.cs);
  if (i < 0 || j < 0 || i >= GRID.nx || j >= GRID.nz) return 1; // edge of the map
  return GRID.a[j * GRID.nx + i];
}
function gridRect(cx, cz, hw, hd, v) {
  const i0 = Math.max(0, Math.floor((cx - hw - GRID.x0) / GRID.cs)), i1 = Math.min(GRID.nx - 1, Math.floor((cx + hw - GRID.x0) / GRID.cs));
  const j0 = Math.max(0, Math.floor((cz - hd - GRID.z0) / GRID.cs)), j1 = Math.min(GRID.nz - 1, Math.floor((cz + hd - GRID.z0) / GRID.cs));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * GRID.nx + i; if (v === 1 || GRID.a[k] === 0) GRID.a[k] = v; }
}
const blocked = (x, z, r = 0.35) => gridAt(x - r, z - r) || gridAt(x + r, z - r) || gridAt(x - r, z + r) || gridAt(x + r, z + r);
const eyeAt = (x, z) => iwH(x, z) + (Math.abs(x - player.pos.x) < 0.05 && Math.abs(z - player.pos.z) < 0.05 ? foot.eye : 1.35);
function los(ax, az, bx, bz) { // can a man at a see a man at b, or is something solid, a sand bank or the edge of a crater in the way?
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.8), ya = eyeAt(ax, az), yb = eyeAt(bx, bz);
  for (let k = 1; k < n; k++) { const t = k / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (gridAt(x, z) === 1 || iwH(x, z) > ya + (yb - ya) * t) return false; }
  return true;
}

const faceTo = (s, x, z) => { s.yaw = Math.atan2(x - s.pos.x, z - s.pos.z); };
const tpos = t => t === 'P' ? player.pos : t.pos;
function moveSoldier(s, tx, tz, speed, dt, ghost) { // walk toward a point; stuck against a wall, he finds a way round (squad mates slip through when you're not looking)
  const wp = soldierPath(s, tx, tz); if (wp) { tx = wp.x; tz = wp.z; }
  const dx = tx - s.pos.x, dz = tz - s.pos.z, d = Math.hypot(dx, dz);
  if (d < 0.3) { s.moving = 0; return; }
  const step = Math.min(d, speed * dt), nx = s.pos.x + dx / d * step, nz = s.pos.z + dz / d * step;
  let moved = false;
  const ox = s.pos.x, oz = s.pos.z;
  if (!blocked(nx, s.pos.z)) s.pos.x = nx;
  if (!blocked(s.pos.x, nz)) s.pos.z = nz;
  moved = Math.hypot(s.pos.x - ox, s.pos.z - oz) > step * 0.3; // (sliding along a tree without getting anywhere counts as stuck)
  s.stuckT = moved ? 0 : s.stuckT + dt;
  if (!moved && ghost && s.stuckT > 0.8) { s.pos.x = nx; s.pos.z = nz; moved = true; }
  s.moving = moved ? speed : 0;
  s.yaw = Math.atan2(dx, dz);
}
function inView(p) { T5.copy(p).setY(1.2).project(camera); return T5.z < 1 && Math.abs(T5.x) < 1.1 && Math.abs(T5.y) < 1.1; }
let enemyLineT = 0;
function enemyShout(text) { if (enemyLineT <= 0) { enemyLineT = 6; callout(text, true, 'Japanese soldier'); } }
function canSeePlayer(s) {
  if (phase !== 'foot') return false;
  const dx = player.pos.x - s.pos.x, dz = player.pos.z - s.pos.z, d = Math.hypot(dx, dz);
  let range = GC.enemySight * (foot.crouch ? 0.65 : 1) * (foot.speedNow > 4.5 ? 1.25 : 1) * (s.alerted ? 1.6 : 1);
  if (d > range) return false;
  if (!s.alerted && d > 10) { const a = Math.atan2(dx, dz) - s.yaw; if (Math.cos(a) < 0.35) return false; } // not looking your way
  return los(s.pos.x, s.pos.z, player.pos.x, player.pos.z);
}
function alertEnemy(s) {
  if (s.alerted) return;
  s.alerted = true; s.fireT = rand(0.8, 1.8);
  enemyShout(pick(['Tekishū! Tekishū!', 'Ute! Ute!', 'Kita zo!', 'Asoko da!']));
  
  for (const o of soldiers) if (o.de && o.alive && o !== s && o.pos.distanceTo(s.pos) < 45) { o.alerted = true; o.fireT = Math.max(o.fireT, rand(0.8, 2)); }
}
function thinkEnemy(s) {
  let best = null, bd = 1e9;
  if (canSeePlayer(s)) { best = 'P'; bd = s.pos.distanceTo(T5.set(player.pos.x, 0, player.pos.z)); }
  for (const a of soldiers) {
    if (a.de || !a.alive || !a.found) continue;
    const d = a.pos.distanceTo(s.pos);
    if (d < (s.alerted ? 60 : 30) && d < bd * 0.8 && los(s.pos.x, s.pos.z, a.pos.x, a.pos.z)) { best = a; bd = d; }
  }
  s.seen = !!best;
  if (best) { s.target = best; s.lostT = 0; alertEnemy(s); }
  else if (s.target) { s.lostT += 0.25; if (s.lostT > 5) s.target = null; }
}
function thinkAlly(s) {
  let best = null, bd = 75;
  for (const g of soldiers) {
    if (!g.de || !g.alive || !g.alerted) continue;
    const d = g.pos.distanceTo(s.pos);
    if (d < bd && los(s.pos.x, s.pos.z, g.pos.x, g.pos.z)) { best = g; bd = d; }
  }
  s.target = best; s.seen = !!best;
}
function muzzle(s, out) { if (s.mm && menMuzzle(s, out)) return out; return out.set(s.pos.x + Math.sin(s.yaw) * 0.7, baseY(s) + (s.crouch ? 1.0 : 1.35), s.pos.z + Math.cos(s.yaw) * 0.7); }
function soldierShot(s, t, mg) {
  menShot(s, mg);
  const m = muzzle(s, V()), tp = tpos(t), d = Math.hypot(tp.x - s.pos.x, tp.z - s.pos.z);
  puff(glowPool, m, { life: 0.12, s0: mg ? 1.3 : 1.1, s1: 0.4, color: '#ffd27a' }); // muzzle flashes are often all you can see of the enemy at night
  lightFlash(m, 0.8);
  if (s.de && recShot(mg ? 'type92' : 'arisaka', m)) { /* (recorded) */ } else if (s.de) noiseAt(mg ? 0.05 : 0.3, mg ? 'bandpass' : 'lowpass', mg ? 850 : 650, mg ? 0.5 : 0.8, m); else sndGarandAt(m);
  let hit = false;
  if (t === 'P' && phase === 'foot') {
    const chance = DIFF.hit * (mg ? GC.enemyMgAccuracy : GC.enemyRifleAccuracy) * clamp(1.15 - d / 100, 0.15, 1) * (foot.crouch ? 0.6 : 1) * (foot.speedNow > 4.5 ? 0.7 : 1) * coverFactor(s.pos); // walls, and the side of the boat, give cover
    if (Math.random() < chance) { hit = true; hitPlayerFoot(GC.enemyDamage * (mg ? 0.7 : 1), s.pos); }
    else if (d < 90 && Math.random() < 0.55) sndCrack();
  } else if (t !== 'P' && !s.de && Math.random() < GC.allyAccuracy * clamp(1.2 - d / 80, 0.25, 1)) killSoldier(t, false);
  else if (t !== 'P' && s.de && !t.name && Math.random() < 0.12 * clamp(1.2 - d / 80, 0.25, 1)) killSoldier(t, false); // other soldiers can be hit (your squad mates are lucky)
  if (mg && Math.random() < 0.5) { // machine-gun tracers
    const aim = T4.set(tp.x, groundY(tp.x, tp.z) + (hit ? 1.2 : rand(0.3, 2.2)), tp.z).add(T3.set(rand(-1, 1), 0, rand(-1, 1)).multiplyScalar(hit ? 0 : 2)).sub(m).normalize();
    fireBullet(m, aim, 750, false);
    const b = bullets[bullets.length - 1]; if (b.mesh) b.mesh.scale.set(0.08, 3, 0.08); // thin tracers up close
  }
  for (const o of soldiers) if (o.de && o.alive && !o.alerted && o.pos.distanceTo(s.pos) < 60) { o.alerted = true; o.target = o.target || null; }
}
function killSoldier(s, byPlayer) {
  if (!s.alive) return;
  s.alive = false; s.deadT = 0; s.crouch = false; s.moving = 0; if (s.de) gbHeat(s.pos.x, s.pos.z, 9, 1);
  noiseAt(0.15, 'lowpass', 200, 0.4, s.pos);
  if (byPlayer) { foot.kills++; foot.score += GC.scoring.kill; foot.killMarker = 0.4; }
  if (s.de && Math.random() < 0.25) enemyShout(pick(['Eiseihei!', 'Yarareta!']));
}
const baseY = s => groundY(s.pos.x, s.pos.z) ; // where a soldier's feet are
/* =====================================================================
   SMARTER ENEMIES (gun crews stay where they are): riflemen leave a spot that gets too hot, run from cover to cover, work their way round
   your side, and shoot at the place they last saw you. How often depends on Easy / Normal / Hard. Settings: CONFIG.brains.
   They never shoot while running, so a man on the move is your chance.
   ===================================================================== */
const GB = CONFIG.brains, GB_ON = s => GB.on && s.de && s.alive && s.role === 'defend' && !s.elev;
const gbLevel = () => [GB.easy, GB.normal, GB.hard][DIFF.n] || GB.normal;
let gbT = 0;
function gbHeat(x, z, r, much) { for (const s of soldiers) if (GB_ON(s) && Math.hypot(s.pos.x - x, s.pos.z - z) < r) s.heat = Math.min(3, (s.heat || 0) + much); } // (a comrade fell here)
function gbNear(o, dir, far) { // your bullet passed close to them
  if (!GB.on) return; for (const s of soldiers) { if (!GB_ON(s)) continue; const dx = s.pos.x - o.x, dz = s.pos.z - o.z, t = dx * dir.x + dz * dir.z; if (t > 0 && t < far + 2 && Math.hypot(dx - dir.x * t, dz - dir.z * t) < 1.8) s.heat = Math.min(3, (s.heat || 0) + 1); }
}
function gbSpot(s, flank) { // the best free square behind something low, near enough to run to, from where he can still see you
  const P = player.pos, home = s.gbHome, my = Math.atan2(s.pos.x - P.x, s.pos.z - P.z), cs = GRID.cs, n = Math.ceil(GB.runs / cs); let best = null, bs = 1e9;
  const others = soldiers.filter(o => o !== s && o.de && o.alive && Math.hypot(o.pos.x - s.pos.x, o.pos.z - s.pos.z) < 40), ci = Math.floor((s.pos.x - GRID.x0) / cs), cj = Math.floor((s.pos.z - GRID.z0) / cs);
  const w = 2 * n + 1, from = new Int16Array(w * w).fill(-1), steps = new Uint8Array(w * w), list = [n * w + n]; from[list[0]] = list[0]; // spread out from where he is, square by square, so every spot can really be reached
  const X = c => GRID.x0 + (ci + c % w - n + 0.5) * cs, Z = c => GRID.z0 + (cj + Math.floor(c / w) - n + 0.5) * cs;
  for (let q = 0; q < list.length; q++) {
    const c = list[q], x = X(c), z = Z(c), run = steps[c] * cs; if (run > GB.runs) break;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = c % w + a, j = Math.floor(c / w) + b, e = j * w + i; if (i < 0 || j < 0 || i >= w || j >= w || from[e] >= 0 || gridAt(X(e), Z(e))) continue; from[e] = c; steps[e] = steps[c] + 1; list.push(e); }
    if (run < 4) continue;
    const dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz); if (d < 12 || d > 70 || Math.hypot(x - home.x, z - home.z) > GB.leash) continue;
    const low = gridAt(x + dx / d * 1.8, z + dz / d * 1.8) >= 2 || iwH(x + dx / d * 2.4, z + dz / d * 2.4) > iwH(x, z) + 0.45, side = !low && (gridAt(x + dz / d * cs, z - dx / d * cs) === 1 || gridAt(x - dz / d * cs, z + dx / d * cs) === 1); if (!low && !side) continue; // something low between him and you, or a tree or corner to lean round
    if (others.some(o => Math.hypot(o.pos.x - x, o.pos.z - z) < 2.5 || (o.gbTo && Math.hypot(o.gbTo.x - x, o.gbTo.z - z) < 2.5))) continue;
    if (!los(x, z, P.x, P.z)) continue;
    const turn = Math.abs(((Math.atan2(x - P.x, z - P.z) - my + Math.PI * 3) % (Math.PI * 2)) - Math.PI), score = run - (flank ? 14 : 4) * Math.min(1, turn) + rand(0, 3) + (low ? 0 : 3); if (score < bs) { bs = score; best = c; }
  }
  if (best === null) return null; const route = []; for (let c = best; from[c] !== c; c = from[c]) route.unshift({ x: X(c), z: Z(c) }); return { to: V(X(best), 0, Z(best)), route };
}

function gbTick(dt) { // twice a second: does anybody want to move?
  if (!GB.on || phase !== 'foot') return; if ((gbT -= dt) > 0) return; gbT = 0.5;
  const L = gbLevel(); let moving = soldiers.filter(s => s.alive && s.gbTo).length;
  for (const s of soldiers) {
    if (!GB_ON(s)) continue; s.gbHome = s.gbHome || s.pos.clone(); s.heat = Math.max(0, (s.heat || 0) - 0.12);
    if (s.target === 'P' && s.seen) { (s.gbSaw = s.gbSaw || V()).copy(player.pos); s.gbShots = L.blind; }
    if (s.gbTo || !s.alerted || s.target !== 'P' || moving >= L.movers || mt < (s.gbNext || 0)) continue;
    const hot = s.heat >= L.nerve, flank = !hot && Math.random() < L.flank; if (!hot && !flank) continue;
    const to = gbSpot(s, flank); s.gbNext = mt + (to ? L.rest : 2) * rand(0.8, 1.4); if (!to) continue;
    s.gbTo = to.to; s.gbT = 9; s.heat = 0; s.burst = 0; s.stuckT = 0; s.path = to.route; s.pathGoal = { x: to.to.x, z: to.to.z }; moving++;
    if (Math.random() < 0.5) enemyShout(pick(flank ? ['Migi kara!', 'Mawarikome!'] : ['Kakurero!', 'Sagare!']));
  }
}
function gbMove(s, dt) { // true while he is running to his new spot, or firing at where you were
  if (!GB.on) return false;
  if (s.gbTo) {
    if (!GB_ON(s) || (s.gbT -= dt) <= 0 || Math.hypot(s.gbTo.x - s.pos.x, s.gbTo.z - s.pos.z) < 0.5) { s.gbTo = null; s.path = null; s.fireT = rand(0.7, 1.3); s.gbKeen = mt + GB.keen; return false; }
    s.crouch = false; moveSoldier(s, s.gbTo.x, s.gbTo.z, 4, dt, false); return true;
  }
  if (s.gbShots > 0 && s.gbSaw && s.target === 'P' && !s.seen && GB_ON(s)) { // you ducked out of sight: he keeps shooting at that spot (it can't hit you)
    s.crouch = true; faceTo(s, s.gbSaw.x, s.gbSaw.z); if ((s.fireT -= dt) <= 0) { s.fireT = rand(1.6, 2.8); s.gbShots--; soldierShot(s, { pos: s.gbSaw, alive: false }, false); } return true;
  }
  return false;
}
function updateSoldiers(dt) {
  gbTick(dt); enemyLineT -= dt;
  const pdist = s => Math.hypot(player.pos.x - s.pos.x, player.pos.z - s.pos.z);
  for (const s of soldiers) {
    if (!s.alive) { if (!s.gone) showSoldier(s, dt); continue; }
    if (s.on) { rideSoldier(s, dt); showSoldier(s, dt); continue; } // riding in a landing vehicle, or running down its ramp
    if (s.out) { mouthRun(s, dt); showSoldier(s, dt); continue; } // coming out of a tunnel, or running at the tank
    if ((s.thinkT -= dt) <= 0) { s.thinkT = 0.25; if (s.de) thinkEnemy(s); else thinkAlly(s); }
    s.moving = 0; if (s.pinT > 0) s.pinT -= dt;
    if (s.de) {
      if (s.role === 'crew') { s.crouch = true; s.yaw += (s.homeYaw - s.yaw) * Math.min(1, dt); } // at a machine gun (its fire is handled with the guns)
      else if (gbMove(s, dt)) { /* running to better cover, or firing where you were */ }
      else if (s.target && s.seen) fightBack(s, dt, true);
      else if (!s.target) { s.yaw += (s.homeYaw - s.yaw) * Math.min(1, dt); s.crouch = true; }
    } else if (s.pinT > 0) s.crouch = true; // a shell is coming down close by: head down
    else if (s.role === 'follow') { // your squad: follow you, spread out behind
      const a = foot.yaw + (s.slot - 1) * 0.6, r = 3.5 + (s.slot % 2) * 2; // (sin yaw, cos yaw) points behind you
      const tx = player.pos.x + Math.sin(a) * r, tz = player.pos.z + Math.cos(a) * r, d = Math.hypot(tx - s.pos.x, tz - s.pos.z), far = pdist(s);
      if (d > 1.5 && !(s.seen && far < 14)) moveSoldier(s, tx, tz, (far > 20 ? 5.5 : 3.6) * sandHold(s.pos.x, s.pos.z), dt, !inView(s.pos) || far > 30);
      s.crouch = s.seen || (foot.crouch && s.moving === 0) || (war.on && s.moving === 0);
    } else if (s.role === 'hold') { // other Marines: go to their spot and stay there
      if (s.pos.distanceTo(s.home) > 0.8) moveSoldier(s, s.home.x, s.home.z, (s.speed || 2.4) * sandHold(s.pos.x, s.pos.z), dt, true); else if (!s.crouch && war.on) s.crouch = true;
      if (s.moving) s.crouch = false; else if (s.stay) s.crouch = true;
    } else s.crouch = true;
    if (!s.de && s.target && s.seen && s.target.alive) {
      if (s.moving === 0) { const tp = tpos(s.target); faceTo(s, tp.x, tp.z); }
      if ((s.fireT -= dt) <= 0) { s.fireT = rand(1.4, 2.8); soldierShot(s, s.target, false); }
    }
    showSoldier(s, dt);
  }
}
function fightBack(s, dt, crouchDown) { // an enemy shooting from where he is
  const tp = tpos(s.target); faceTo(s, tp.x, tp.z);
  if (crouchDown) s.crouch = true;
  if ((s.fireT -= dt) <= 0) { s.fireT = rand(2.2, 3.8) * (s.target === 'P' ? 1 : 1.4) * (s.gbKeen > mt ? 0.55 : 1); soldierShot(s, s.target, false); }
}

/* ---------- Your rifle (an M1 Garand) ---------- */
const rifleView = new THREE.Group(); rifleView.visible = false; camera.add(rifleView);
const rifleFlash = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: '#ffcf70', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
rifleFlash.scale.set(0.3, 0.3, 1); rifleFlash.visible = false; rifleView.add(rifleFlash); // (the gun and hands come from ww2weapons.glb)
const RIFLE_HIP = V(0.19, -0.19, -0.42), RIFLE_AIM = V(0, 0, -0.2);

/* ---------- Grenades ---------- */
const nades = [];
const nadeGeo = new THREE.SphereGeometry(0.045, 8, 6), nadeMat = new THREE.MeshBasicMaterial({ color: '#2a2f22' });
function throwNade() {
  if (foot.carry || foot.fixed || foot.seated || foot.nades <= 0 || foot.nadeCool > 0 || foot.reloadT > 0 || foot.climb) return;
  foot.nades--; foot.nadeCool = 1.3; foot.throwT = 0.5;
  camera.getWorldDirection(T1);
  const mesh = new THREE.Mesh(nadeGeo, nadeMat); scene.add(mesh);
  nades.push({ mesh, pos: camera.position.clone().addScaledVector(T1, 0.5), vel: T1.clone().multiplyScalar(17).add(T2.set(0, 4, 0)), t: 3.4 });
  noise(0.05, 'highpass', 3000, 0.25); noise(0.2, 'bandpass', 500, 0.15, 0.3);
  callout('Grenade out!', false, 'You');
}
function updateNades(dt) {
  for (let i = nades.length - 1; i >= 0; i--) {
    const n = nades[i];
    n.vel.y -= 9.8 * dt;
    const nx = n.pos.x + n.vel.x * dt, nz = n.pos.z + n.vel.z * dt;
    if (gridAt(nx, nz) === 1 && n.pos.y - groundY(nx, nz) < 3) { n.vel.x *= -0.35; n.vel.z *= -0.35; } else { n.pos.x = nx; n.pos.z = nz; }
    n.pos.y += n.vel.y * dt;
    const ngy = groundY(n.pos.x, n.pos.z);
    if (n.pos.y < ngy + 0.05) { n.pos.y = ngy + 0.05; n.vel.y *= -0.3; n.vel.x *= 0.55; n.vel.z *= 0.55; }
    n.mesh.position.copy(n.pos);
    if ((n.t -= dt) <= 0) {
      explosion(T1.copy(n.pos).setY(groundY(n.pos.x, n.pos.z) + 0.6), 5);
      postBlast(n.pos, true); // (a gun post near enough?)
      for (const s of soldiers) if (s.de && s.alive && !s.post) {
        const d = s.pos.distanceTo(T2.set(n.pos.x, 0, n.pos.z));
        if (d < 7.5 && los(n.pos.x, n.pos.z, s.pos.x, s.pos.z)) killSoldier(s, true);
        else if (d < 25) s.alerted = true;
      }
      const pd = Math.hypot(player.pos.x - n.pos.x, player.pos.z - n.pos.z);
      if (pd < 9 && los(n.pos.x, n.pos.z, player.pos.x, player.pos.z)) hitPlayerFoot((1 - pd / 9) * 110, n.pos);
      if (pd < 20) { shake = Math.max(shake, 1.2 - pd / 20); muffle(clamp(1 - pd / 20, 0.2, 1)); }
      scene.remove(n.mesh); nades.splice(i, 1);
    }
  }
}
/* ---------- Sounds for the ground fight ---------- */
const SV1 = V(), SV2 = V();
function noiseAt(dur, type, freq, vol, pos, when = 0) { // a sound coming from a place: quieter far away, and from the left or right
  if (!ac) return;
  const d = camera.position.distanceTo(pos), v = vol * clamp(14 / (d + 4), 0, 1);
  if (v < 0.003) return;
  const t = ac.currentTime + when, src = ac.createBufferSource(); src.buffer = noiseBuf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq * (d > 150 ? 0.6 : 1);
  const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f); f.connect(g);
  if (ac.createStereoPanner) {
    const p = ac.createStereoPanner();
    SV1.setFromMatrixColumn(camera.matrixWorld, 0); SV2.subVectors(pos, camera.position).normalize();
    p.pan.value = clamp(SV1.dot(SV2), -1, 1) * 0.85; g.connect(p); p.connect(master);
  } else g.connect(master);
  src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
}
function sndGarand() { if (recShot('garand')) return; noise(0.3, 'lowpass', 1000, 0.75); noise(0.05, 'bandpass', 2200, 0.45); noise(1.1, 'lowpass', 260, 0.22, 0.05); }
function sndGarandAt(p) { if (recShot(Math.random() < 0.8 ? 'garand' : 'carbine', p)) return; noiseAt(0.3, 'lowpass', 900, 0.8, p); noiseAt(0.05, 'bandpass', 2000, 0.4, p); }
function sndPing() { // the famous "ping" of the empty Garand clip flying out
  if (!ac) return;
  const t = ac.currentTime + 0.05;
  for (const [f, v] of [[2650, 0.1], [3980, 0.05]]) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.75);
  }
}

const foot = { yaw: 0, pitch: 0, crouch: false, aim: 0, ammo: 8, spare: 64, nades: 3, reloadT: 0, fireCool: 0, kick: 0, bobPh: 0, stepT: 0,
  lastHit: -99, lastShot: -99, hitDirs: [], stage: '', stageT: 0, kills: 0, found: 0, score: 0, jumpScore: 0, checkpoint: 'gather', startPos: V(), startYaw: 0,
  lastClick: -99, nadeCool: 0, throwT: 0, killMarker: 0, hitMarker: 0, speedNow: 0, shots: 0, hits: 0, deadT: 0, eye: 1.65, locked: false, aimTouch: false };
const objective = $('obj');
function setObjective(text) { objective.textContent = text; }
function hitPlayerFoot(dmg, from) {
  if (phase !== 'foot' || dmg <= 0) return; dmg *= DIFF.hurt;
  player.hp = Math.max(0, player.hp - dmg); foot.lastHit = mt; player.hits++; hurt = 1; shake = Math.max(shake, 0.6);
  foot.hitDirs.push({ x: from.x, z: from.z, t: 1.2 }); sndThud();
  if (player.hp <= 0) { phase = 'footDead'; foot.deadT = 0; rifleView.visible = false; tommyView.visible = false; foot.trigger = false; document.exitPointerLock?.(); $('fade').style.transition = 'opacity 2.5s'; $('fade').style.opacity = 0.85; msg('You were hit', 3); }
}
function shoot() {
  if (phase !== 'foot' || foot.carry || foot.fixed || foot.seated || foot.reloadT > 0 || foot.fireCool > 0 || foot.throwT > 0 || foot.swapT > 0 || foot.climb) return;
  if (foot.ammo <= 0) { reload(); return; }
  foot.ammo--; foot.fireCool = wSpec().fireDelay; const tommy = foot.weapon === 'tommy'; foot.kick = 1; foot.lastShot = mt; foot.shots++;
  const fl = tommy ? tommyFlash : rifleFlash; if (tommy) sndTommy(); else sndGarand(); fl.visible = true; fl.material.rotation = rand(0, 6); setTimeout(() => { fl.visible = false; }, 40);
  camera.getWorldDirection(T1); lightFlash(T2.copy(camera.position).addScaledVector(T1, 1), 1.5);
  const spread = (foot.aim > 0.8 ? (tommy ? 0.012 : 0.0015) + (foot.speedNow > 0.5 ? 0.006 : 0) : (tommy ? 0.04 : 0.03) + (foot.speedNow > 0.5 ? 0.025 : 0)) * (tommy ? 1 + foot.burst * 0.04 : 1); // the Thompson climbs in long bursts
  foot.burst = tommy && mt - foot.lastShot2 < 0.15 ? Math.min(15, foot.burst + 1) : 0; foot.lastShot2 = mt;
  T1.add(T2.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(spread)).normalize();
  const o = camera.position;
  let endT = 300; // how far until the bullet hits a hedge, wall or the ground
  for (let t = 1; t < 300; t += 0.8) { const y = o.y + T1.y * t; if (y < groundY(o.x + T1.x * t, o.z + T1.z * t) || (y - groundY(o.x + T1.x * t, o.z + T1.z * t) < 10 && gridAt(o.x + T1.x * t, o.z + T1.z * t) === 1) || (y - groundY(o.x + T1.x * t, o.z + T1.z * t) < 1.05 && gridAt(o.x + T1.x * t, o.z + T1.z * t) === 3)) { endT = t; break; } }
  let hit = null, ht = endT;
  const dxz = Math.hypot(T1.x, T1.z);
  for (const s of soldiers) {
    if (!s.de || !s.alive || s.post) continue; // (men inside a gun post are behind concrete)
    const sx = s.pos.x - o.x, sz = s.pos.z - o.z, t = (sx * T1.x + sz * T1.z) / (dxz * dxz);
    if (t <= 0 || t >= ht) continue;
    const off = Math.hypot(o.x + T1.x * t - s.pos.x, o.z + T1.z * t - s.pos.z), y = o.y + T1.y * t, top = s.crouch ? 1.3 : 1.75;
    if (off < DIFF.aim && y - baseY(s) > 0.1 && y - baseY(s) < top) { hit = s; ht = t; }
  }
  if (hit && tommy && ht * dxz > 45 && Math.random() > CW.tommy.longRangeKill) { foot.hitMarker = 0.15; hit = null; } // far away, the Thompson's little bullets often don't stop a man
  if (!hit) { menNearMiss(o, T1, endT); gbNear(o, T1, endT); }
  if (hit) { killSoldier(hit, true); foot.hits++; foot.hitMarker = 0.25; }
  else if (endT < 300) { // dust or wood chips where the bullet hits
    T3.copy(o).addScaledVector(T1, endT - 0.3);
    puff(smokePool, T3, { life: 0.8, s0: 0.3, s1: 1.2, color: '#3b3735', op: 0.8, vy: 0.6 }); postHit(T3);
  }
  for (const s of soldiers) if (s.de && s.alive && s.pos.distanceTo(T5.set(player.pos.x, 0, player.pos.z)) < 150) { s.alerted = true; if (!s.target && los(s.pos.x, s.pos.z, player.pos.x, player.pos.z)) { s.target = 'P'; faceTo(s, player.pos.x, player.pos.z); } }
  if (foot.ammo === 0) { if (!tommy) sndPing(); setTimeout(() => { if (phase === 'foot') reload(); }, 350); }
}
function reload() {
  if (foot.climb || foot.carry || foot.fixed || foot.seated) return;
  if (foot.reloadT > 0 || foot.swapT > 0 || foot.ammo === wSpec().clip || foot.spare <= 0) { if (foot.spare <= 0 && foot.ammo === 0) msg('Out of ammo!', 1.5); return; }
  foot.reloadT = wSpec().reload; foot.trigger = false; noise(0.05, 'bandpass', 3000, 0.2, 0.3); noise(0.06, 'bandpass', 2200, 0.25, 1.4); noise(0.07, 'bandpass', 1700, 0.3, 1.9); if (foot.weapon === 'tommy') boltClack(wSpec().reload - 0.25);
}

/* ---------- Jumping, and climbing over low things ----------
   Settings in CONFIG.jump. Low things are the squares marked 3 on the walking map (logs, barricades,
   banks of earth); trees, thick woods and the edge of the map (1 and 2) still stop you. */
const JP = CONFIG.jump;
const jumpOn = () => JP.on && !foot.seated;
const jumpFresh = () => ({ climb: null, lift: 0, jumpV: 0, dip: 0, jumpWait: 0, tilt: 0, lowT: 0, lowNear: null });
function climbSpot(dx, dz) { // the free spot behind something low, in this direction (or null)
  const x = player.pos.x, z = player.pos.z, corner = (a, b) => Math.max(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => { const v = gridAt(a + i * 0.36, b + j * 0.36); return v === 0 ? 0 : v === 3 ? 1 : 9; }));
  let low = false;
  for (let d = 0.1; d <= JP.climbReach + JP.climbMax; d += 0.1) {
    const v = corner(x + dx * d, z + dz * d); if (v === 9) return null; // a tree or a wall is in the way
    if (v === 1) low = true; else if (low) return { x: x + dx * d, z: z + dz * d, d }; else if (d > JP.climbReach) return null;
  }
  return null;
}
function climbAhead() { // straight ahead first, then a little to the sides
  const a = Math.atan2(foot.goX, foot.goZ); let best = null;
  for (const o of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) { const s = climbSpot(Math.sin(a + o), Math.cos(a + o)); if (s && (!best || s.d < best.d - 0.6)) best = s; }
  return best;
}
function jump() {
  if (phase !== 'foot' || !jumpOn() || foot.climb || foot.carry || foot.fixed || foot.seated || foot.lift > 0 || foot.jumpWait > 0) return;
  if (foot.crouch) { foot.crouch = false; $('fbCrouch').classList.remove('on'); }
  const s = climbAhead(); if (s) { climbStart(s); return; }
  foot.jumpV = Math.sqrt(2 * 9.8 * JP.height); foot.lift = 0.001;
  noise(0.09, 'bandpass', 420, 0.14); noise(0.12, 'highpass', 2600, 0.05); // boots push off, the webbing rattles
}
function climbStart(s) {
  foot.climb = { x0: player.pos.x, z0: player.pos.z, x1: s.x, z1: s.z, t: 0, dur: JP.climbTime * clamp(0.6 + s.d * 0.16, 0.8, 1.25), y0: foot.lift, side: Math.random() < 0.5 ? -1 : 1 }; foot.jumpV = 0; foot.trigger = false;
  noise(0.16, 'bandpass', 520, 0.16); noise(0.2, 'highpass', 2400, 0.06, 0.12); noise(0.1, 'lowpass', 260, 0.2, 0.3); // hands on the wood, cloth, a knee on top
}
function jumpLand(v) { foot.dip = Math.min(0.16, 0.04 + v * 0.03); foot.jumpWait = JP.wait; foot.lift = 0; foot.jumpV = 0; noise(0.09, 'lowpass', 210, 0.3); noise(0.07, 'bandpass', 700, 0.08, 0.03); }
function jumpTick(dt, fwd, str) {
  const on = jumpOn(), b = $('fbJump'); if (b.classList.contains('show') !== on) b.classList.toggle('show', on);
  foot.jumpWait -= dt; foot.dip *= Math.exp(-dt * 9); foot.tilt *= Math.exp(-dt * 10); if (!on || dt <= 0) return;
  // which way you mean to go: the way you walk, or the way you look when standing still
  const sx = -Math.sin(foot.yaw), sz = -Math.cos(foot.yaw), go = Math.hypot(fwd, str) > 0.2; foot.goX = go ? fwd * sx - str * sz : sx; foot.goZ = go ? fwd * sz + str * sx : sz;
  const c = foot.climb;
  if (c) {
    c.t = Math.min(1, c.t + dt / c.dur); const k = c.t * c.t * (3 - 2 * c.t);
    player.pos.x = c.x0 + (c.x1 - c.x0) * k; player.pos.z = c.z0 + (c.z1 - c.z0) * k;
    foot.lift = Math.max(c.y0 * (1 - c.t), Math.sin(Math.PI * Math.pow(c.t, 0.8)) * JP.climbRise); foot.tilt = Math.sin(Math.PI * c.t) * 0.07 * c.side;
    if (c.t >= 1) { foot.climb = null; jumpLand(2.4); }
    return;
  }
  if (foot.lift > 0) { // in the air
    foot.jumpV -= 9.8 * dt; foot.lift += foot.jumpV * dt; if (foot.lift <= 0) { jumpLand(-foot.jumpV); return; }
    if (go) { const s = climbSpot(foot.goX / Math.hypot(foot.goX, foot.goZ), foot.goZ / Math.hypot(foot.goX, foot.goZ)); if (s) climbStart(s); } // (jumped a bit early: you still catch the edge)
    return;
  }
  if ((foot.lowT -= dt) <= 0) { // the button lights up when there is something to climb; a short reminder the first times it stops you
    foot.lowT = 0.12; foot.lowNear = foot.seated ? null : climbAhead(); b.classList.toggle('on', !!foot.lowNear);
    if (foot.lowNear && fwd > 0.5 && foot.speedNow < 0.5 && jumpTick.told < 3 && mt - jumpTick.at > 8) { jumpTick.told++; jumpTick.at = mt; msg(document.body.classList.contains('touch') ? 'JUMP: climb over it' : 'Space: climb over it', 1.6); }
    if (mt < jumpTick.at) jumpTick.at = -99;
  }
}
jumpTick.told = 0; jumpTick.at = -99;
const climbLower = () => foot.climb ? Math.sin(Math.PI * Math.min(1, foot.climb.t * 1.05)) * 1.3 : 0; // your weapon comes down while your hands are busy

function updateFoot(dt) {
  updateStage(dt);
  if (phase !== 'foot') return;
  // turning: mouse (grabbed or at the screen edge), arrow keys, or touch
  if (!foot.locked && usingMouse) {
    const ex = Math.abs(mouse.x) > 0.7 ? (Math.abs(mouse.x) - 0.7) / 0.3 * Math.sign(mouse.x) : 0;
    foot.yaw -= ex * 2.2 * dt; foot.pitch += (mouse.y * 0.9 - foot.pitch) * Math.min(1, 6 * dt);
  }
  if (keys.ArrowLeft) foot.yaw += 2 * dt; if (keys.ArrowRight) foot.yaw -= 2 * dt;
  if (keys.ArrowUp) foot.pitch += 1.2 * dt; if (keys.ArrowDown) foot.pitch -= 1.2 * dt;
  foot.pitch = clamp(foot.pitch, -1.2, 1.2);
  // moving
  let fwd = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + stick.y, str = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + stick.x;
  const mag = Math.hypot(fwd, str); if (mag > 1) { fwd /= mag; str /= mag; }
  const aimingNow = (keys.KeyZ || aimMouse || foot.aimTouch) && foot.reloadT <= 0 && !foot.climb;
  const run = (keys.ShiftLeft || keys.ShiftRight || (stick.id !== null && stick.y > 0.92)) && !foot.crouch && !aimingNow && !foot.carry && fwd > 0.3;
  const wet = iwDepth(player.pos.x, player.pos.z) > 0.25;
  let speed = foot.crouch ? GC.crouchSpeed : run ? GC.runSpeed : GC.walkSpeed;
  if (aimingNow) speed *= 0.6; if (wet) speed *= GC.waterSlow; 
  const sx = -Math.sin(foot.yaw), sz = -Math.cos(foot.yaw); speed *= sandPull(fwd * sx + str * -sz, fwd * sz + str * sx); // loose sand, and banks of it
  const vx = (fwd * sx + str * -sz) * speed, vz = (fwd * sz + str * sx) * speed;
  const nx = player.pos.x + (foot.seated || foot.climb || foot.fixed ? 0 : vx * dt), nz = player.pos.z + (foot.seated || foot.climb || foot.fixed ? 0 : vz * dt); // (sitting in the boat, you can't walk)
  const ox = player.pos.x, oz = player.pos.z;
  if (!blocked(nx, player.pos.z)) player.pos.x = nx;
  if (!blocked(player.pos.x, nz)) player.pos.z = nz;
  foot.speedNow = Math.hypot(player.pos.x - ox, player.pos.z - oz) / Math.max(dt, 0.001);
  jumpTick(dt, fwd, str);
  if (foot.speedNow > 0.4 && !foot.lift) { // head bob and footsteps
    foot.bobPh += dt * foot.speedNow * 2.1;
    if ((foot.stepT -= dt * foot.speedNow) <= 0) { foot.stepT = 1.5; wet ? noise(0.15, 'bandpass', 700, 0.09) : sandStep(); }
  }
  // health comes back slowly once you're out of the line of fire
  if (mt - foot.lastHit > GC.regenDelay / DIFF.heal) player.hp = Math.min(GC.health, player.hp + GC.regenPerSecond * DIFF.heal * dt);
  // rifle
  foot.fireCool -= dt; foot.nadeCool -= dt; foot.throwT -= dt;
  if (foot.reloadT > 0 && !foot.climb && (foot.reloadT -= dt) <= 0) { foot.spare += foot.ammo; foot.ammo = Math.min(wSpec().clip, foot.spare); foot.spare -= foot.ammo; }
  foot.aim += ((aimingNow ? 1 : 0) - foot.aim) * Math.min(1, 10 * dt);
  foot.kick = Math.max(0, foot.kick - dt * 6);
  const lower = foot.climb ? climbLower() : foot.reloadT > 0 ? Math.sin(Math.min(1, (wSpec().reload - foot.reloadT) / wSpec().reload) * Math.PI) : foot.throwT > 0 ? 0.8 : 0;
  rifleView.position.lerpVectors(RIFLE_HIP, RIFLE_AIM, foot.aim);
  rifleView.position.y += -lower * 0.25 + Math.sin(foot.bobPh) * 0.008 * (1 - foot.aim * 0.7);
  rifleView.position.z += foot.kick * 0.06; rifleView.rotation.set(foot.kick * 0.08 + lower * 0.5, 0, 0);
  const fov = 70 - foot.aim * 24; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  // camera
  foot.eye += ((foot.crouch ? 1.05 : 1.65) - (wet ? 0.45 : 0) - foot.eye) * Math.min(1, 8 * dt);
  if (foot.seated) seatCamera(dt); else {
  const camY = groundY(player.pos.x, player.pos.z) + foot.eye + foot.lift - foot.dip + Math.abs(Math.sin(foot.bobPh)) * 0.035 * (1 - foot.aim * 0.7);
  camera.position.set(player.pos.x, Math.max(camY, 0.5), player.pos.z); }
  camera.rotation.set(foot.pitch + foot.kick * 0.03 + rand(-1, 1) * shake * 0.006, foot.yaw + rand(-1, 1) * shake * 0.006, foot.tilt);
  foot.hitDirs = foot.hitDirs.filter(h => (h.t -= dt) > 0);
  foot.hitMarker -= dt; foot.killMarker -= dt;
  setSound(foot.seated ? 0.16 : tankHum(), part === 3 ? 0.06 + 0.09 * clamp((player.pos.x + 200) / -160, 0, 1) : 0.02, 1.25); // (it is windier up on the volcano)
  updateWeapons(dt);
  // ammo display
  $('ammoNum').textContent = foot.reloadT > 0 ? '…' : foot.ammo; $('ammoSpare').textContent = foot.spare; $('nades').textContent = `${WNAME[foot.weapon]} · Grenades ${foot.nades}`;
  $('hpBar2').style.width = player.hp + '%';
  $('hpBar2').style.background = player.hp > 50 ? '#9fc46a' : player.hp > 25 ? '#e8b04a' : '#d9534f';
}
function updateFootDead(dt) {
  foot.deadT += dt;
  camera.position.y += (groundY(camera.position.x, camera.position.z) + 0.3 - camera.position.y) * Math.min(1, 3 * dt);
  camera.rotation.z += (0.9 - camera.rotation.z) * Math.min(1, 3 * dt);
  if (foot.deadT > 3) endPart(false);
}

function whistle(dur = 0.9) { // an incoming shell: a falling whistle that ends as it lands
  if (!ac) return;
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(420, t + dur * 0.95);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(dur > 1.2 ? 0.07 : 0.045, t + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.98);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur);
}

const CW = CONFIG.weapons;
const wSpec = () => CW[foot.weapon];
// the Thompson: wooden stock and front grip, a plain barrel, a straight 30-round magazine
const tommyView = new THREE.Group(); tommyView.visible = false; camera.add(tommyView);
const tommyFlash = new THREE.Sprite(new THREE.SpriteMaterial({ map: SOFT, color: '#ffcf70', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
tommyFlash.scale.set(0.25, 0.25, 1); tommyFlash.visible = false; tommyView.add(tommyFlash);
const TOMMY_HIP = V(0.17, -0.16, -0.3), TOMMY_AIM = V(0, -0.002, -0.15);
const WNAME = { tommy: 'Thompson', garand: 'Garand' };
function gunView() { return foot.weapon === 'tommy' ? tommyView : rifleView; }
function selectWeapon(w, quiet) { // put away the gun you hold and take up another
  foot.mags[foot.weapon] = { ammo: foot.ammo, spare: foot.spare };
  foot.weapon = w;
  ({ ammo: foot.ammo, spare: foot.spare } = foot.mags[w]);
  foot.swapT = 0.45; foot.fireCool = 0.45; foot.trigger = false; foot.reloadT = 0;
  tommyView.visible = w === 'tommy'; rifleView.visible = w === 'garand';
  noise(0.08, 'bandpass', 1400, 0.2); if (!quiet) msg({ tommy: 'Thompson submachine gun', garand: 'M1 Garand rifle' }[w], 1.2);
}
function swapWeapon() {
  if (foot.reloadT > 0 || foot.throwT > 0 || foot.swapT > 0 || foot.climb || foot.carry || foot.fixed || foot.seated) return;
  const order = ['garand', 'tommy'];
  selectWeapon(order[(order.indexOf(foot.weapon) + 1) % order.length]);
}
fbtn('fbSwap', () => swapWeapon());
addEventListener('keydown', e => { if (e.code === 'KeyQ' && !e.repeat && phase === 'foot') swapWeapon(); });
// holding the trigger (the Thompson keeps firing): mouse button, Space, or the FIRE button
canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0 && foot.locked) foot.trigger = true; });
addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && e.button === 0) foot.trigger = false; });
addEventListener('keydown', e => { if (e.code === 'Space' && !jumpOn()) foot.trigger = true; });
addEventListener('keyup', e => { if (e.code === 'Space') foot.trigger = false; });
$('fbFire').addEventListener('pointerdown', () => { foot.trigger = true; });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('fbFire').addEventListener(ev, () => { foot.trigger = false; });
function sndTommy() { if (recShot('thompson')) return; noise(0.07, 'bandpass', 1200, 0.5); noise(0.14, 'lowpass', 600, 0.5); } // a deeper thump than the Thompson
function updateWeapons(dt) {
  foot.swapT -= dt;
  if (foot.trigger && foot.weapon === 'tommy' && phase === 'foot') shoot();
  // the Thompson view follows the same moves as the rifle (aiming, kick, reloading)
  if (foot.weapon === 'tommy') {
    const v = tommyView;
    const lower = foot.climb ? climbLower() : foot.reloadT > 0 ? Math.sin(Math.min(1, (wSpec().reload - foot.reloadT) / wSpec().reload) * Math.PI) : foot.throwT > 0 || foot.swapT > 0 ? 0.8 : 0;
    v.position.lerpVectors(TOMMY_HIP, TOMMY_AIM, foot.aim);
    v.position.y += -lower * 0.25 + Math.sin(foot.bobPh) * 0.008 * (1 - foot.aim * 0.7) + rand(-1, 1) * foot.kick * 0.004;
    v.position.z += foot.kick * 0.03; v.rotation.set(foot.kick * 0.035 + lower * 0.5, 0, 0);
  } else if (foot.swapT > 0) rifleView.position.y -= foot.swapT * 0.5;
}

const COZY = { pathAfter: 0.35, pathReach: 30, pathsPerFrame: 1 }; // seconds stuck before he looks for a way round; how far it may wander (m); how many are worked out per frame
let pathBudget = 0;
function soldierPath(s, tx, tz) {
  if (s.path && Math.hypot(s.pathGoal.x - tx, s.pathGoal.z - tz) > 2.5) s.path = null; // he's heading somewhere else now
  s.pathCool = (s.pathCool || 0) - 1 / 60;
  if (!s.path && s.stuckT > COZY.pathAfter && s.pathCool <= 0 && pathBudget > 0) {
    pathBudget--; s.pathCool = 1.5;
    const cs = GRID.cs, ci = x => Math.floor((x - GRID.x0) / cs), cj = z => Math.floor((z - GRID.z0) / cs);
    const n = Math.ceil(COZY.pathReach / cs), si = ci(s.pos.x), sj = cj(s.pos.z);
    const i0 = Math.min(si, ci(tx)) - n, j0 = Math.min(sj, cj(tz)) - n;                      // corner of the search area
    const w = Math.min(Math.max(si, ci(tx)) + n, si + 2 * n) - i0, h = Math.min(Math.max(sj, cj(tz)) + n, sj + 2 * n) - j0;
    const wx = i => GRID.x0 + (i0 + i + 0.5) * cs, wz = j => GRID.z0 + (j0 + j + 0.5) * cs;
    const free = (i, j) => i >= 0 && j >= 0 && i <= w && j <= h && !blocked(wx(i), wz(j));
    const goal = [clamp(ci(tx) - i0, 0, w), clamp(cj(tz) - j0, 0, h)];
    const cells = CozyKit.findPath(free, w + 1, [si - i0, sj - j0], goal);
    s.path = cells.map(([i, j]) => ({ x: wx(i), z: wz(j) })); s.pathGoal = { x: tx, z: tz };
    if (cells.length && cells[cells.length - 1][0] === goal[0] && cells[cells.length - 1][1] === goal[1]) s.path.push({ x: tx, z: tz }); // the last bit, straight to the spot
  }
  if (!s.path) return null;
  let p = s.path[0];
  while (p && Math.hypot(p.x - s.pos.x, p.z - s.pos.z) < 0.45) { s.path.shift(); p = s.path[0]; }
  if (!p) s.path = null;
  return p || null;
}

/* ---------- HUD ---------- */
let msgT = 0, calloutT = 0, clockAdd = 0; // clockAdd: extra minutes so the night passes faster on the ground
function msg(text, dur) { const m = $('msg'); m.textContent = text; m.style.opacity = 1; msgT = dur; }
function callout(text, important, speaker) {
  if (!isPlaying() || (!important && calloutT > 0)) return;
  const el = $('callout'); el.textContent = '';
  const who = document.createElement('b'); who.textContent = speaker + ': ';
  el.append(who, text); el.style.opacity = 1; calloutT = 2.2;
}
function setPrompt(text, small, bar) {
  $('prompt').style.display = text ? 'block' : 'none';
  if (!text) return;
  $('promptText').textContent = text; $('promptSmall').textContent = small || ''; $('cutBar').style.display = bar ? 'block' : 'none';
}
function updateHUD(dt) {
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').style.opacity = 0;
  if (calloutT > 0 && (calloutT -= dt) <= 0) $('callout').style.opacity = 0;
  hurt = Math.max(0, hurt - dt * 1.5); $('hurt').style.opacity = Math.max(hurt, player.hp < 40 ? 0.35 : 0);
  screenFlash = Math.max(0, screenFlash - dt * 2.5); $('blast').style.opacity = screenFlash;
  const mins = CONFIG.clockStart + Math.floor(mt * CONFIG.clockMinutesPerSecond + clockAdd);
  const hr = Math.floor(mins / 60) % 24; $('clock').textContent = `${hr % 12 || 12}:${String(mins % 60).padStart(2, '0')} ${hr < 12 ? 'AM' : 'PM'}`;
}
// 2D overlay: drop zone marker and searchlight glare
const overlay = $('overlay'), g2 = overlay.getContext('2d');
let W = 1, H = 1;
function drawStick() {
  if (stick.id === null) return;
  g2.fillStyle = 'rgba(255,255,255,.12)'; g2.strokeStyle = 'rgba(255,255,255,.5)';
  g2.beginPath(); g2.arc(stick.ox, stick.oy, 60, 0, Math.PI * 2); g2.fill(); g2.stroke();
  g2.beginPath(); g2.arc(stick.ox + stick.x * 60, stick.oy - stick.y * 60, 24, 0, Math.PI * 2); g2.fillStyle = 'rgba(255,255,255,.35)'; g2.fill();
}
const MARK_NEAR = 30, MARK_LOST = 100; // metres: how close you must be before a waypoint shows; and after how many seconds in one stage it shows anyway
function markShows() { return mark.p.y > 6 || foot.stageT > MARK_LOST || Math.hypot(mark.p.x - player.pos.x, mark.p.z - player.pos.z) < MARK_NEAR; }
function screenMark(p, label, color) { // a label over a point, or an arrow at the edge of the screen if it's behind you or off to the side
  T2.copy(p).applyMatrix4(camera.matrixWorldInverse); T3.copy(p).project(camera);
  g2.fillStyle = color; g2.textAlign = 'center'; g2.font = '500 14px Oswald, sans-serif';
  if (T2.z < 0 && Math.abs(T3.x) < 0.9 && Math.abs(T3.y) < 0.9) {
    const sx = (T3.x + 1) / 2 * W, sy = (1 - T3.y) / 2 * H;
    g2.fillText(label, sx, sy - 16);
    g2.beginPath(); g2.moveTo(sx, sy - 4); g2.lineTo(sx - 5, sy - 11); g2.lineTo(sx + 5, sy - 11); g2.closePath(); g2.fill();
  } else {
    let ax = T2.x, ay = -T2.y * 0.3; if (T2.z > 0 && Math.abs(ax) < 1) ax = ax < 0 ? -1 : 1;
    const a = Math.atan2(ay, ax), r = Math.min(W, H) * 0.4, sx = W / 2 + Math.cos(a) * r, sy = H / 2 + Math.sin(a) * r;
    g2.save(); g2.translate(sx, sy); g2.rotate(a); g2.beginPath(); g2.moveTo(12, 0); g2.lineTo(-5, -8); g2.lineTo(-5, 8); g2.closePath(); g2.fill(); g2.restore();
    g2.fillText(label, sx, sy + 24);
  }
}
function drawFootOverlay() {
  const cx = W / 2, cy = H / 2;
  if (phase === 'foot') {
    if (foot.aim < 0.5 && foot.reloadT <= 0) { // small hip-fire crosshair (when aiming you use the rifle's own sights)
      const gap = 6 + (foot.speedNow > 0.5 ? 6 : 0) + foot.kick * 8;
      g2.strokeStyle = 'rgba(240,235,220,.7)'; g2.lineWidth = 2; g2.beginPath();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g2.moveTo(cx + dx * gap, cy + dy * gap); g2.lineTo(cx + dx * (gap + 7), cy + dy * (gap + 7)); }
      g2.stroke();
    }
    if (foot.hitMarker > 0 || foot.killMarker > 0) { // you hit someone
      g2.strokeStyle = foot.killMarker > 0 ? 'rgba(255,90,70,.95)' : 'rgba(255,255,255,.9)'; g2.lineWidth = 2.5; g2.beginPath();
      for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g2.moveTo(cx + dx * 6, cy + dy * 6); g2.lineTo(cx + dx * 14, cy + dy * 14); }
      g2.stroke();
    }
    for (const s of soldiers) { // squad mates: their names when close
      if (s.de || !s.alive) continue;
      const d = Math.hypot(s.pos.x - player.pos.x, s.pos.z - player.pos.z);
      if (s.name && d < 30 && inView(s.pos)) screenMark(T1.copy(s.pos).setY(baseY(s) + 2), s.name, 'rgba(160,210,255,.75)');
    }
    if (mark.on && markShows()) screenMark(mark.p, `${mark.label} ${Math.round(Math.hypot(mark.p.x - player.pos.x, mark.p.z - player.pos.z))} m`, 'rgba(255,200,90,.9)');
    if (part === 3) flagOverlay();
  }
  for (const h of foot.hitDirs) { // red marks showing which way the shot came from
    const a = Math.atan2(h.x - player.pos.x, h.z - player.pos.z) - (foot.yaw + Math.PI), r = Math.min(W, H) * 0.22;
    const sx = cx - Math.sin(a) * r, sy = cy - Math.cos(a) * r;
    g2.save(); g2.translate(sx, sy); g2.rotate(-a); g2.fillStyle = `rgba(220,30,30,${Math.min(1, h.t) * 0.8})`;
    g2.beginPath(); g2.moveTo(0, -14); g2.lineTo(-22, 4); g2.lineTo(22, 4); g2.closePath(); g2.fill(); g2.restore();
  }
  drawStick();
}
function drawOverlay() {
  g2.clearRect(0, 0, W, H); 
  if (phase === 'foot' || phase === 'footDead') drawFootOverlay();
}
function resize() {
  W = innerWidth; H = innerHeight;
  renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  const dpr = Math.min(devicePixelRatio || 1, 2); overlay.width = W * dpr; overlay.height = H * dpr; g2.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize); resize();

