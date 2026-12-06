'use strict';
function startForecast(sims, progressive) {
  fjob = { progressive, painted: 0, R0: cloneRace(race), left: sims, total: sims, wins: new Float64Array(entries.length), rng: mulberry32((Math.random() * 2 ** 31) | 0), n: entries.length };
}
function forecastSlice() {
  if (!fjob) return;
  if (fjob.n !== entries.length) { fjob = null; return; }
  const t0 = performance.now();
  while (fjob.left > 0 && performance.now() - t0 < 6) { const b = Math.min(fjob.n > 60 ? 1 : 4, fjob.left); forecast(fjob.R0, fjob.rng, b, fjob.wins); fjob.left -= b; }
  const done = fjob.total - fjob.left;
  if (fjob.left <= 0 || (fjob.progressive && done - fjob.painted >= 80)) {
    odds = Array.from(fjob.wins, w => w / done); oddsSims = done; fjob.painted = done;
    if (fjob.left <= 0) fjob = null;
    paintOdds();
  }
}
function scheduleCardForecast() {
  clearTimeout(forecastTimer);
  if (evenOdds) { odds = entries.map(() => 1 / entries.length); oddsSims = 0; fjob = null; paintOdds(); return; }
  odds = []; paintOdds();
  forecastTimer = setTimeout(() => { if (phase === 'card') startForecast(clamp(Math.round(6000 / entries.length), 100, 800), true); }, 120);
}

const listEl = $('#entries'), countEl = $('#count'), rows = new Map();
function pips(box, x) {
  const on = 1 + Math.round(x * 4);
  box.append(...[1, 2, 3, 4, 5].map(q => mkEl('u', [], q <= on ? 'on' : '')));
}
const TIPS = {
  menuBtn: 'Menu: race settings, silkies, stats, prizes and settings', fsMenu: 'Menu: race settings, silkies, stats, prizes and settings', gearInfo: 'About The Fluff Stakes',
  chatToggle: 'Show or hide the race call',
  go: 'Start the race (after a race, the next one)', goMore: 'More ways to start: line up at the start or across the paddock',
  lineUp: 'Walk everyone to the start line and wait there', lineAcross: 'Walk everyone into rows across the paddock, where every name can be read',
  shuffleMain: 'Give everyone a new lane at random: same silkies, new order', shuffleLanes: 'Give everyone a new lane at random: same silkies, new order',
  pause: 'Pause the race; press again to carry on', skip: 'Jump straight to the result', restart: 'Call this race off and walk everyone back; it does not count',
  'tab-card': 'Race settings: distance, odds, winners and podium plates', 'tab-silkies': 'The field: names, how many, the participants and the live standings', 'tab-season': 'Winners, leaderboard, awards and totals', 'tab-prizes': 'Prizes: what each race’s 1st, 2nd and 3rd place take home', 'tab-settings': 'Settings: speed, look, sound and starting over',
  menuClose: 'Close the menu',
  distM: 'Race distance in feet, 2 to 98', distS: 'How long the winner usually takes, in seconds; type a time and the distance follows',
  restartPanel: 'Call this race off and walk everyone back; it does not count (only during a race)', openEntries: 'Paste a list of names, one per line',
  less: 'One fewer silkie', more: 'One more silkie', count: 'How many silkies race: tap, type a number, press Enter',
  listToggle: 'Show or hide the list of participants', listSearch: 'Find a participant by name, or #12 for number 12',
  boardSearch: 'Find a silkie on the leaderboard by name', statsCsv: 'Save every silkie’s career numbers as a spreadsheet (CSV)',
  sp1: 'Normal speed', sp2: 'Twice as fast', sp4: 'Four times as fast',
  plates1: 'A gold plate for 1st', plates2: 'Gold for 1st, silver for 2nd', plates3: 'Gold, silver and bronze for the top 3',
  lite1: 'Uses much less memory: for older or slower devices and big fields', lite0: 'Full-quality drawing',
  names1: 'Show every silkie’s name in the paddock', names0: 'Just a few names: the spotlit silkie, and the leader during a race', nos1: 'Show each silkie’s ID number on it', nos0: 'Hide the ID numbers',
  look: 'Light or dark colours; Auto follows your device', theme: 'Decorate the paddock: a season, a holiday, or by today’s date', scale: 'How big everything is on the screen',
  sound: 'Little peeps during the race',
  resetField: 'Wipe the all-time Stats: leaderboard, awards, records and totals (asks first)',
  startFresh: 'Back to a first visit: forgets the silkies, winners, Stats and every setting on this device (asks first)',
  newSeries: 'Start over with the same silkies: winners come back, the winners list clears, races count from 1; Stats are kept (asks first)',
  again: 'Start the next race', replay: 'Run that race again exactly as it happened; it does not count', saveCard: 'Save this card as a picture',
  againMore: 'More ways to go on: line up at the start or across the paddock', againLine: 'Walk everyone to the start line and wait there',
  againAcross: 'Walk everyone into rows across the paddock, where every name can be read',
  cardA: 'The winner in a prize rosette, 2nd and 3rd on ribbon tags, the awards as badges',
  cardB: 'The top three hop on a gold, silver and bronze podium; the awards as a list',
  cardC: 'A snapshot of the winner with an OFFICIAL stamp, the placings like the race program, the awards as stickers',
};
const LABEL_TIPS = { optEven: 'Every silkie gets identical ratings, so the result is pure luck', optRemove: 'After each race the winner sits out, so someone new can win' };
function applyTips() {
  for (const [id, t] of Object.entries(TIPS)) { const el = document.getElementById(id); if (el) el.title = t; }
  for (const [id, t] of Object.entries(LABEL_TIPS)) { const el = document.querySelector(`label[for="${id}"]`); if (el) el.title = t; }
}
function buildCard() {
  listEl.textContent = ''; rows.clear();
  entries.forEach((e, i) => {
    const li = document.createElement('li');
    li.className = 'entry';
    li.append(fromTpl('tpl-entry'));
    li.querySelector('.name').id = `name-${e.id}`;
    li.querySelector('.name').setAttribute('aria-label', `Name of silkie ${i + 1}`);
    li.querySelector('.rm').id = `rm-${e.id}`;
    li.querySelector('select').id = `var-${e.id}`;
    const [pP, pF, pZ] = li.querySelectorAll('.pips');
    pips(pP, e.pace); pips(pF, e.focus); pips(pZ, e.zoom);
    const name = li.querySelector('.name'), sel = li.querySelector('select'), cv = li.querySelector('canvas');
    name.value = e.name;
    for (const v of VARIETIES) sel.add(new Option(v.n, v.k));
    if (!VARIETIES.some(v => v.k === e.variety)) sel.add(new Option(variety(e.variety).n, e.variety));
    sel.value = e.variety;
    li.querySelector('.quirk').textContent = QUIRKS[e.quirk].name;
    drawPortrait(cv, e.variety, 44, wearKey(e));
    name.addEventListener('input', () => { e.name = name.value.trim(); e.rnd = 0; save(); layout(); paintCard(); });
    sel.addEventListener('change', () => { e.variety = sel.value; drawPortrait(cv, e.variety, 44, wearKey(e)); save(); });
    li.querySelector('.rm').addEventListener('click', () => {
      if (entries.length <= 2 || fieldLocked() || seriesStarted()) return;
      entries = entries.filter(x => x !== e); if (pickId === e.id) pickId = null;
      fieldChanged();
    });
    listEl.append(li); rows.set(e.id, li);
  });
  countEl.value = entries.length + benched.length;
  paintCard(); paintOdds(); filterList();
}
const listToggle = $('#listToggle'), listSearch = $('#listSearch');
function filterList() {
  const q = listSearch.value.trim().toLowerCase(), num = /^#?\d+$/.test(q) ? +q.replace('#', '') : null;
  let shown = 0;
  for (const e of entries) {
    const li = rows.get(e.id); if (!li) continue;
    const hit = !q || (num != null && e.no === num) || (!q.startsWith('#') && (e.name || '').toLowerCase().includes(q));
    li.hidden = !hit; if (hit) shown++;
  }
  $('#listCount').textContent = q ? `(${shown} of ${entries.length})` : `(${entries.length})`;
  $('#listNone').hidden = !q || shown > 0;
}
function setList(open, keep) {
  listToggle.setAttribute('aria-expanded', open); listEl.hidden = !open;
  if (!open) $('#listNone').hidden = true; else filterList();
  if (!keep) try { localStorage.setItem('fluff-stakes-list', open ? '1' : '0'); } catch (e) {   }
}
listToggle.addEventListener('click', () => setList(listEl.hidden));
listSearch.addEventListener('input', () => { if (listEl.hidden) setList(true); filterList(); });
try { if (localStorage.getItem('fluff-stakes-list') === '0') setList(false, true); } catch (e) {   }
function standings() {
  return race.chicks.slice().sort((a, b) => (a.place || 1e9) - (b.place || 1e9) || b.x - a.x || a.i - b.i);
}
function paintCard() {
  const live = phase === 'racing' || phase === 'finished';
  $('#card').classList.toggle('racing', live);
  $('#card').classList.toggle('even', evenOdds);
  $('#card').classList.toggle('season', !!season);
  const locked = phase === 'racing' || phase === 'countdown' || phase === 'herd';
  for (const el of [$('#raceSet'), $('#setup')]) {
    el.classList.toggle('locked', locked);
    for (const ctl of el.querySelectorAll('input, select, textarea, button:not(.sec-toggle):not(#restartPanel)')) {
      if (locked && !ctl.disabled) { ctl.disabled = true; ctl.dataset.locked = '1'; }
      else if (!locked && ctl.dataset.locked) { ctl.disabled = false; delete ctl.dataset.locked; }
    }
  }
  $('#lockNote').hidden = !locked;
  syncPrizes();
  $('#restartPanel').disabled = phase !== 'racing' && phase !== 'countdown';
  $('#newSeries').disabled = locked;
  $('#cardTitle').textContent = phase === 'finished' ? 'Final order' : live ? 'Standings' : 'Race card';
  const totals = new Map(), seen = new Map();
  for (const e of entries) { const k = e.name.trim().toLowerCase(); totals.set(k, (totals.get(k) || 0) + 1); }
  const dup = entries.map(e => {
    const k = e.name.trim().toLowerCase(), t = totals.get(k);
    if (!k || t < 2) return '';
    seen.set(k, (seen.get(k) || 0) + 1);
    return `silkie ${seen.get(k)} of ${t}`;
  });
  const order = live ? standings().map(c => c.i) : entries.map((e, i) => i);
  const key = order.join(',');
  if (key !== orderKey) { for (const i of order) listEl.append(rows.get(entries[i].id)); orderKey = key; }
  order.forEach((i, rank) => {
    const e = entries[i], li = rows.get(e.id), c = race.chicks[i], mine = e.id === pickId;
    li.classList.toggle('mine', mine);
    li.querySelector('.pos').textContent = live ? rank + 1 : i + 1;
    li.querySelector('.name').disabled = phase === 'racing' || phase === 'countdown';
    const st = li.querySelector('.status');
    if (live) st.textContent = c.done ? c.time.toFixed(2) + ' s' : phase === 'finished' ? 'still out there, ' + STATUS[c.st] : STATUS[c.st];
    const w = li.querySelector('.wins');
    if (season && e.sn) { w.hidden = false; w.textContent = e.sn.pts + (e.sn.pts === 1 ? ' pt' : ' pts'); }
    else { w.hidden = !e.wins; if (e.wins) w.textContent = e.wins === 1 ? '1 win' : e.wins + ' wins'; }
    const d = li.querySelector('.dup');
    d.hidden = !dup[i]; d.textContent = dup[i];
    const nb = li.querySelector('.no');
    nb.hidden = !showNos; nb.textContent = '#' + e.no;
  });
  const set = seriesStarted();
  $('#less').disabled = locked || set || fieldNow().length <= 2; $('#more').disabled = locked || set || entries.length + benched.length >= MAX;
  countEl.disabled = locked || set;
  if (document.activeElement !== countEl) countEl.value = entries.length + benched.length;
  for (const b of listEl.querySelectorAll('.rm')) b.disabled = locked || set || entries.length <= 2;
}
function paintOdds() {
  entries.forEach((e, i) => {
    const li = rows.get(e.id); if (!li) return;
    const o = odds[i], el = li.querySelector('.odds');
    el.firstElementChild.textContent = o == null ? '–' : o > 0 && o < .01 ? '<1%' : Math.round(o * 100) + '%';
    el.lastElementChild.style.setProperty('--p', o == null ? '0%' : Math.round(o * 100) + '%');
    el.title = o == null ? 'Working out the chances' : 'Chance of winning';
  });
  const cardNote = $('#cardNote');
  cardNote.textContent = phase === 'racing'
    ? 'Win chance is rerun from the current positions about once a second.'
    : phase === 'finished' ? 'Change anything here to set up the next race.'
    : entries.length < 2 ? 'Enter at least two names to race.'
    : evenOdds ? ''
    : oddsSims && odds.length ? `Win chance comes from ${oddsSims} practice races of this exact field.`
    : 'Working out the chances…';
  cardNote.hidden = !cardNote.textContent;
}
function paintMeta() {
  const m = metresOf(LEN());
  const b = t => mkEl('b', [String(t)]);
  const bits = [mkEl('span', [b(entries.length), ` ${entries.length === 1 ? 'silkie' : 'silkies'}`]), mkEl('span', [b((t => `${Math.floor(t / 12)} ft${t % 12 ? ` ${t % 12} in` : ''}`)(Math.round(m / INCH))), ' race, about ', b(`${Math.round(secsFor(m))} s`)])];
  if (season) bits.push(mkEl('span', ['Season ', b(`${season.done} of ${season.total}`), ' races run']));
  else if (raceNo) bits.push(mkEl('span', ['Race ', b(raceNo)]));
  if (raceNo) bits.push(mkEl('span', ['Draw ', b(`#${seed}`)]));
  $('#meta').replaceChildren(...bits);
}

const goSplit = $('#goSplit'), goMore = $('#goMore'), goMenu = $('#goMenu'), lineUpBtn = $('#lineUp'), lineAcrossBtn = $('#lineAcross');
const goBtn = $('#go'), shuffleBtn = $('#shuffleMain'), pauseBtn = $('#pause'), skipBtn = $('#skip'), restartBtn = $('#restart'), resultsEl = $('#results');
function resetRender() {
  eggs.length = 0;
  rs = entries.map((e, i) => ({ leg: hash(i) * 6, stT: 0, prev: -1, past: 0, pastMax: 1 + hash(i + 3) * .45, hx: 0, hface: 1 }));
  particles = [];
}
function toCard() {
  if (distShownN !== entries.length) showDist();
  phase = 'card'; paused = false; fjob = null; herd = null;
  race = newRace(simEntries(), raceUnits()); resetRender();
  resultsEl.hidden = true;
  headImp = 0;
  callEl.textContent = entries.length < 2
    ? `${nameOf(0)} is the only silkie left. Enter more names to race again.`
    : season ? `Season race ${Math.min(season.total, season.done + 1)} of ${season.total}. ${entries.length} silkies at the start line.`
    : `${entries.length} silkies at the start line. A few of them know why.`;
  syncControls(); paintCard(); paintMeta(); paintWinners(); paintSeason(); scheduleCardForecast();
  preRaceStart();
}
function settleWinner() {
  const id = pendingWinnerId; pendingWinnerId = null;
  if (id == null || !removeWinner || entries.length <= 1) return null;
  const i = entries.findIndex(e => e.id === id);
  if (i < 0) return null;
  const [e] = entries.splice(i, 1);
  benched.push(e);
  if (pickId === id) pickId = null;
  return { id, variety: e.variety, wk: wearKey(e), from: lastPos.get(id) || [W, H / 2], name: e.name || 'Silkie ' + (i + 1), no: e.no,
    plate: phase === 'finished' && platesN > 0 && (plates === 'finish' || plates === 'both') };
}
function herdTo(mutate, then, swirl, to) {
  cardSpotsToPaddock();
  const from = new Map(lastPos), leaving = settleWinner();
  if (to) waitAt = to;
  if (mutate) mutate();
  save(); orderKey = ''; fjob = null; paused = false; dropRaceLines();
  race = newRace(simEntries(), raceUnits()); buildCard(); applyScale(); resetRender();
  resultsEl.hidden = true;
  if (leaving) startExit(leaving);
  if (reduceMotion) { then(); if (leaving) callEl.textContent = exitText; return; }
  phase = 'herd';
  herd = { t: 0, dur: swirl > .6 ? 2.8 : 1.5, from, then, swirl, toGrid: inGrid(), salt: Math.floor(Math.random() * 1000) };
  if (!leaving) { headImp = 0; callEl.textContent = swirl > .6 ? 'Everybody find a new spot.' : 'Back to the start, please.'; }
  syncControls(); paintCard(); paintOdds(); paintMeta(); paintWinners(); paintSeason();
}
const rand32 = (() => {
  const buf = new Uint32Array(64);
  let p = buf.length;
  return () => { if (p === buf.length) { crypto.getRandomValues(buf); p = 0; } return buf[p++]; };
})();
function randBelow(n) {
  const lim = 2 ** 32 - 2 ** 32 % n;
  let x;
  do x = rand32(); while (x >= lim);
  return x % n;
}
function shuffleLanes() {
  if (phase !== 'card' && phase !== 'finished') return;
  herdTo(() => {
    for (let i = entries.length - 1; i > 0; i--) { const j = randBelow(i + 1); [entries[i], entries[j]] = [entries[j], entries[i]]; }
  }, toCard, 1);
}
function restartRace() {
  if (phase !== 'racing' && phase !== 'countdown') return;
  if (!replaying) raceNo = Math.max(0, raceNo - 1);
  paused = false;
  callOff('Race called off. Everybody back to the start.');
  herdTo(null, toCard, .35);
}
function newSeries() {
  pendingWinnerId = null;
  if (exiting) lastPos.set(exiting.id, [exiting.x, exiting.y, S]);
  lineToField();
  herdTo(() => {
    cancelExit();
    entries = entries.concat(benched).sort((a, b) => a.no - b.no); benched = [];
    for (const e of entries) { e.wins = 0; delete e.sn; }
    season = null; winners = []; raceNo = 0; tally = { made: 0, won: 0 };
    resetPrizes();
    clearLog();
  }, toCard, .35);
}
function clearStats() { stats = blankStats(); saveStats(); paintStats(); boardShown = BOARD_MIN; }
const canLineUp = () => entries.length >= 2 && (phase === 'finished' || (phase === 'card' && inGrid()));
function lineUp() {
  if (!canLineUp()) return;
  herdTo(null, toCard, .35, 'line');
}
const canLineAcross = () => entries.length >= 2 && !!form && (phase === 'finished' || (phase === 'card' && !inGrid()));
function lineAcross() {
  if (!canLineAcross()) return;
  herdTo(null, toCard, .35, 'grid');
}
function nextRace() {
  if (phase === 'finished' && season && season.over) herdTo(resetSeason, toCard, .35);
  else if (phase === 'finished') herdTo(null, () => begin(false), .35, 'line');
  else if (phase === 'card') begin(false);
}

const entryName = e => e.name || 'Silkie ' + (entries.indexOf(e) + 1);
function resetSeason() {
  season.done = 0; season.over = false;
  for (const e of entries) e.sn = blankSeason();
  winners = []; raceNo = 0; pendingWinnerId = null;
}
function startSeason(total) {
  const init = () => { season = { total, done: 0, over: false }; resetSeason(); };
  if (phase === 'finished') herdTo(init, toCard, .35);
  else if (phase === 'card') { init(); save(); toCard(); }
}
function endSeason() {
  const stop = () => { season = null; for (const e of entries) delete e.sn; };
  if (phase === 'finished') herdTo(stop, toCard, .35);
  else if (phase === 'card') { stop(); save(); toCard(); }
}
function scoreSeason(order) {
  order.forEach((c, r) => {
    const s = entries[c.i].sn, pts = c.done ? POINTS[r] || 0 : 0;
    s.pts += pts; s.last = pts; s.res.push(c.done ? r + 1 : 0);
    if (c.done) { s.best = Math.min(s.best, r + 1); s.time += c.time; if (r === 0) s.wins++; } else s.dnf++;
    s.idle += c.idle; s.events += c.events; s.back += c.back; s.zooms += c.zooms;
  });
  season.done++; season.over = season.done >= season.total;
}
const seasonOrder = () => entries.slice().sort((a, b) => b.sn.pts - a.sn.pts || b.sn.wins - a.sn.wins || a.sn.best - b.sn.best || a.sn.dnf - b.sn.dnf || a.sn.time - b.sn.time);
function paintSeason() {}
