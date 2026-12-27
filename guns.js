/* ---------- Recorded guns ----------
   gun_rifle: "An M1 Garand being shot once in the woods" by serøutōnin//deprivəd (CC0). Every other gun is cut from it, at its own pitch and length.
   gun_bolt: Thompson bolt by American Sub Gunner, from smill.and.welson (CC BY 4.0). tank_*: from "Tiger II audio test" by newciv1 (CC BY-NC 3.0).
   Each one falls back to the game's own sound when its file isn't there. */
const REC = {}; let recVoices = 0;
const GUN_SOUND = { // rate: lower = deeper and heavier · dur: how much of the echo is kept (seconds) · vol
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
