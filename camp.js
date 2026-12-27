/* =====================================================================
   PLAYERS, DIFFICULTY AND THE CAMPAIGN RECORD, shared by all six battles
   and the front page (saved on this device only).
   ===================================================================== */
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
