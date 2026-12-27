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
  const quiet = phase === 'menu' || phase === 'paused' || phase === 'between' || (phase === 'end' && film.mode !== 'outro'), v = quiet ? 0 : warLevel(), slow = film.slowT > 0 ? 0.6 : 1;
  if (v !== WAR.vol) { WAR.vol = v; WAR.gain.gain.setTargetAtTime(v, ac.currentTime, quiet ? 0.12 : 1.2); }
  for (const l of WAR.loops) l.s.playbackRate.setTargetAtTime(l.rate * slow, ac.currentTime, 0.12);
  if (v > 0.1 && (WAR.blastT -= 0.2) <= 0) { WAR.blastT = 7 + Math.random() * 13; warBlast(v * (0.5 + Math.random() * 0.6), 350 + Math.random() * 700); }
}
