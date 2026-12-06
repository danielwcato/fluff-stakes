'use strict';
const DT = 1 / 60;
let last = performance.now();
let drawFailed = false, bandFailed = false;
const loopFailed = new Set();
const failOnce = (part, err) => { if (!loopFailed.has(part)) { loopFailed.add(part); console.error(`The ${part} failed:`, err); } };
let raceFailRun = 0, raceFailNoted = false;
function tick(now) {
  if (wiping) return;
  try { frame(now); hdrPrevTick(); } finally { requestAnimationFrame(tick); }
}
function frame(now) {
  const real = clamp((now - last) / 1000, 0, .1); last = now;
  let dtA = real;
  try {
    if (phase === 'countdown') {
      if (!exiting) countdownT += real;
      if (countdownT >= countdownLen()) {
        const go = theme.go || 'And they are off. Mostly.'; addLog(go, false, false, false, 4); setHeadline(go, 2);
        phase = 'racing'; startRace(race, rng, emit);
        peep(3400, .1); syncControls(); paintCard(); paintOdds(); nextForecastAt = now + 300;
      }
    } else if (phase === 'herd') {
      herd.t += real;
      if (herd.t >= herd.dur) { const then = herd.then; herd = null; then(); }
    } else if (phase === 'racing') {
      if (paused) dtA = 0;
      else {
        dtA = real * speed; acc += dtA;
        while (acc >= DT && phase === 'racing') {
          step(race, DT, rng, emit); acc -= DT;
          if (raceOver(race)) finish();
        }
        if (phase === 'racing') afterSteps(now);
      }
    }
    raceFailRun = 0;
  } catch (err) {
    failOnce('race step', err);
    acc = 0;
    if (++raceFailRun >= 30 && !raceFailNoted) {
      raceFailNoted = true;
      const msg = 'Something went wrong with this race. Reload the page to start again.';
      try { addLog(msg, false, true, true, 5); setHeadline(msg, 5); } catch (e) {   }
    }
  }
  try { animT += dtA; stepExit(real); updateRender(dtA); } catch (err) { failOnce('silkies\' movement', err); }
  try { drawScene(); } catch (err) {
    if (!drawFailed) { drawFailed = true; console.error('Drawing the paddock failed:', err); }
    if (liteDraw && !liteBroken) { liteBroken = true; liteRelease(); }
  }
  try { forecastSlice(); } catch (err) { failOnce('win chances', err); }
  try { pumpChat(now); } catch (err) { failOnce('race call', err); }
  try { paintBand(); } catch (err) { if (!bandFailed) { bandFailed = true; console.error('The header band failed:', err); } }
}
function afterSteps(now) {
  if (race.nDone === 0) {
    let lead = race.chicks[0];
    for (const c of race.chicks) if (c.x > lead.x) lead = c;
    if (lead.i !== leaderI) { leaderI = lead.i; leaderSince = race.t; }
    else if (race.t > 4 && leaderSince > 0 && race.t - leaderSince > .7 && race.t - lastLeadCall > 3) { emit('lead', lead); lastLeadCall = race.t; leaderSince = -1; }
  }
  if (now - lastOrderAt > 400) {
    lastOrderAt = now;
    topRank = standings().slice(0, 3).map(c => c.i);
    topSet = new Set(topRank);
    paintCard();
  }
  if (race.nDone > 0) {
    if (odds.some(o => o > 0 && o < 1) || !odds.length) { odds = race.chicks.map(c => c.place === 1 ? 1 : 0); fjob = null; paintOdds(); }
  } else if (!fjob && now >= nextForecastAt && entries.length <= 60) {
    startForecast(clamp(Math.round(3600 / entries.length), 24, 300));
    nextForecastAt = now + 1000;
  }
}

goBtn.addEventListener('click', nextRace);
function setGoMenu(open) {
  if (open) {
    const ok = canLineUp();
    lineUpBtn.disabled = !ok;
    $('#lineUpNote').textContent = ok ? 'Everybody walks to the start line and waits there' : 'They are already on the start line';
    const ok2 = canLineAcross();
    lineAcrossBtn.disabled = !ok2;
    $('#lineAcrossNote').textContent = ok2 ? 'Everybody waits in rows across the paddock, every name readable'
      : 'They are already lined up across the paddock';
  }
  goMenu.hidden = !open; goMore.setAttribute('aria-expanded', open);
}
goMore.addEventListener('click', () => { setGoMenu(goMenu.hidden); if (!goMenu.hidden) { const f = [lineUpBtn, lineAcrossBtn].find(b => !b.disabled); if (f) f.focus(); } });
lineUpBtn.addEventListener('click', () => { setGoMenu(false); lineUp(); goBtn.focus(); });
lineAcrossBtn.addEventListener('click', () => { setGoMenu(false); lineAcross(); goBtn.focus(); });
document.addEventListener('click', e => { if (!goMenu.hidden && !goSplit.contains(e.target)) setGoMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !goMenu.hidden) { setGoMenu(false); goMore.focus(); } });

const NAME_MAX = 24;
function cutName(s) {
  if (s.length <= NAME_MAX) return s;
  const fit = parts => { let out = ''; for (const ch of parts) { if (out.length + ch.length > NAME_MAX) break; out += ch; } return out.trimEnd(); };
  return fit(graphemes(s)) || fit(Array.from(s));
}
function parseNames(text) {
  let parts = text.split(/\r?\n/);
  if (parts.filter(s => s.trim()).length === 1 && /[,;]/.test(text)) parts = text.split(/[,;]/);
  const names = [], people = new Set();
  let total = 0, cut = 0;
  for (const raw of parts) {
    let s = raw.trim().replace(/^(?:[-*•]\s+|\d+[.)]\s+)/, '');
    if (!s) continue;
    let count = 1;
    const m = /^(.*\S)(?:\s+[x×*]\s*|\t+)(\d{1,3})$/i.exec(s);
    if (m) { s = m[1].trim(); count = Math.max(1, +m[2]); }
    s = s.replace(/\s+/g, ' ');
    if (s.length > NAME_MAX) { s = cutName(s); if (names.length < MAX) cut++; }
    people.add(s.toLowerCase()); total += count;
    for (let q = 0; q < count && names.length < MAX; q++) names.push(s);
  }
  return { names, people: people.size, total, cut };
}
const sheet = $('#sheet'), entryText = $('#entryText'), entryCount = $('#entryCount'), openBtn = $('#openEntries');
function countNames() {
  const r = parseNames(entryText.value);
  entryCount.textContent = !r.names.length ? 'No names yet.'
    : `${r.names.length} ${r.names.length === 1 ? 'silkie' : 'silkies'} for ${r.people} ${r.people === 1 ? 'person' : 'people'}.`
      + (r.total > MAX ? ` The list has ${r.total} entries and the paddock holds ${MAX}, so only the first ${MAX} get in.` : '')
      + (r.cut ? ` ${r.cut === 1 ? '1 name is' : r.cut + ' names are'} longer than ${NAME_MAX} characters and will be cut short.` : '');
  return r;
}
function showSheet(open) {
  sheet.hidden = !open; openBtn.setAttribute('aria-expanded', open);
  if (open) { entryText.value = entries.map(e => e.name).join('\n'); countNames(); entryText.focus(); entryText.select(); }
}
openBtn.addEventListener('click', () => showSheet(sheet.hidden));
function addToList() {
  showSheet(true);
  entryText.value = entryText.value.replace(/\s*$/, '') + '\n';
  const end = entryText.value.length; entryText.setSelectionRange(end, end); entryText.scrollTop = entryText.scrollHeight;
  countNames(); sheet.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
$('#entryCancel').addEventListener('click', () => showSheet(false));
entryText.addEventListener('input', countNames);
sheet.addEventListener('submit', ev => {
  ev.preventDefault();
  const r = countNames();
  if (r.names.length < 2) { entryCount.textContent = 'A race needs at least two silkies. Add another name.'; return; }
  const pool = new Map();
  if (!seriesStarted()) for (const e of entries) { if (!pool.has(e.name)) pool.set(e.name, []); pool.get(e.name).push(e); }
  const kept = r.names.map(nm => (pool.get(nm) || []).shift() || null);
  entries = kept.filter(Boolean); benched = []; pickId = null; pendingWinnerId = null; winners = []; cancelExit();
  if (!entries.length) { hueCount = 0; hueBase = Math.random() * 360; }
  raceNo = 0; tally = { made: 0, won: 0 };
  resetPrizes();
  const made = r.names.map((name, i) => { if (kept[i]) return kept[i]; addEntry(); const e = entries[entries.length - 1]; e.name = name; return e; });
  entries = made; entries.forEach((e, i) => { e.no = i + 1; e.wins = 0; e.rnd = 0; delete e.sn; });
  evenOdds = true; $('#optEven').checked = true; paintRaceType();
  try { localStorage.setItem('fluff-stakes-even', '1'); } catch (e) {   }
  showSheet(false);
  fieldChanged();
});
$('#optEven').addEventListener('change', ev => {
  evenOdds = ev.target.checked; save();
  try { localStorage.setItem('fluff-stakes-even', evenOdds ? '1' : '0'); } catch (e) {   }
  if (phase === 'card') toCard(); else paintCard();
});
$('#optRemove').addEventListener('change', ev => { removeWinner = ev.target.checked; save(); });
function platesUI() {
  for (const b of document.querySelectorAll('[data-plates]')) b.setAttribute('aria-pressed', +b.dataset.plates === platesN);
  paintPlates();
  try { localStorage.setItem('fluff-stakes-plates', plates); localStorage.setItem('fluff-stakes-plates-n', platesN); localStorage.removeItem('fluff-stakes-dance'); } catch (e) {   }
}
for (const b of document.querySelectorAll('[data-plates]')) b.addEventListener('click', () => {
  platesN = +b.dataset.plates;
  platesUI(); cardShowChanged();
});
pauseBtn.addEventListener('click', () => { paused = !paused; syncControls(); });
restartBtn.addEventListener('click', restartRace);
shuffleBtn.addEventListener('click', shuffleLanes);
function syncResults() { frameEl.classList.toggle('with-results', !resultsEl.hidden); }
new MutationObserver(syncResults).observe(resultsEl, { attributes: true, attributeFilter: ['hidden'] });
function askTwice(b, label, really, act) {
  b.addEventListener('click', () => {
    if (b.dataset.armed) { b.dataset.armed = ''; b.textContent = label; return act(); }
    b.dataset.armed = '1'; b.textContent = really;
    setTimeout(() => { if (b.dataset.armed) { b.dataset.armed = ''; b.textContent = label; } }, 3500);
  });
}
askTwice($('#resetField'), 'Clear stats', 'Really clear all stats?', clearStats);
function startFresh() {
  wiping = true;
  try {
    const ours = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k === 'fluff-stakes' || k.startsWith('fluff-stakes-')) ours.push(k); }
    ours.forEach(k => localStorage.removeItem(k));
  } catch (e) {   }
  location.reload();
}
askTwice($('#startFresh'), 'Start fresh', 'Really reset everything?', startFresh);
askTwice($('#newSeries'), 'New series', 'Really start a new series?', () => { if (phase === 'card' || phase === 'finished') newSeries(); });
skipBtn.addEventListener('click', () => {
  quiet = true; paused = false;
  let guard = 0;
  while (!raceOver(race) && guard++ < 200000) step(race, DT, rng, emit);
  quiet = false; finish();
});
const distIn = $('#distM'), inIn = $('#distI'), minIn = $('#distMin'), secIn = $('#distS');
const boxSecs = () => (parseFloat(minIn.value) || 0) * 60 + (parseFloat(secIn.value) || 0);
const showSecs = t => { t = Math.round(t); minIn.value = Math.floor(t / 60); secIn.value = t % 60; };
const boxLen = () => ((parseFloat(distIn.value) || 0) * 12 + (parseFloat(inIn.value) || 0)) * INCH;
let distShownN = 0;
function showDist(keepSecs) {
  distShownN = entries.length;
  const t = Math.round(distM / INCH); distIn.value = Math.floor(t / 12); inIn.value = t % 12; if (!keepSecs) showSecs(secsFor(distM));
  const [lo, hi] = secsRange(); minIn.min = lo; minIn.max = hi;
  paintLenLimits();
}
function setDist(m, keepSecs) {
  if (!(m > 0)) return showDist();
  distM = clamp(Math.round(m / INCH), FT_MIN * 12, FT_MAX * 12) * INCH; showDist(keepSecs);
  try { localStorage.setItem('fluff-stakes-distance', distM); } catch (e) {   }
  if (phase === 'card') toCard();
}
for (const b of [distIn, inIn]) b.addEventListener('input', () => { const m = boxLen(); if (m >= FT_MIN * FOOT && m <= FT_MAX * FOOT) showSecs(secsFor(m)); });
for (const b of [minIn, secIn]) b.addEventListener('input', () => { const t = boxSecs(), [lo, hi] = secsRange(); if (t >= lo && t <= hi) { const n = Math.round(metresFor(t) / INCH); distIn.value = Math.floor(n / 12); inIn.value = n % 12; } });
for (const b of [distIn, inIn]) b.addEventListener('change', () => setDist(boxLen()));
for (const b of [minIn, secIn]) b.addEventListener('change', () => {
  const t = boxSecs();
  if (!(t > 0)) return showDist();
  const [lo, hi] = secsRange(), tt = clamp(Math.round(t), lo, hi); showSecs(tt);
  setDist(metresFor(tt), true);
});
for (const b of document.querySelectorAll('[data-speed]')) b.addEventListener('click', () => {
  speed = +b.dataset.speed;
  for (const o of document.querySelectorAll('[data-speed]')) o.setAttribute('aria-pressed', o === b);
});
$('#sound').addEventListener('click', e => {
  sound = !sound;
  if (sound && !actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (err) { sound = false; } }
  if (sound && actx.state === 'suspended') actx.resume();
  e.currentTarget.setAttribute('aria-pressed', sound); e.currentTarget.textContent = sound ? 'Peeps on' : 'Peeps off';
  peep(3200, .08);
});
const liteBtns = [...document.querySelectorAll('[data-lite]')];
function applyLite() { for (const b of liteBtns) b.setAttribute('aria-pressed', (b.dataset.lite === '1') === liteDraw); liteBroken = false; liteRelease(); }
for (const b of liteBtns) b.addEventListener('click', () => {
  if ((b.dataset.lite === '1') === liteDraw) return;
  liteDraw = b.dataset.lite === '1';
  try { localStorage.setItem('fluff-stakes-lite', liteDraw ? '1' : '0'); } catch (e) {   }
  applyLite();
});
const namesBtns = [...document.querySelectorAll('[data-names]')];
function paintNames() { for (const b of namesBtns) b.setAttribute('aria-pressed', (b.dataset.names === '1') === allNames); }
function applyNames() { paintNames(); layout(); }
for (const b of namesBtns) b.addEventListener('click', () => {
  if ((b.dataset.names === '1') === allNames) return;
  allNames = b.dataset.names === '1';
  try { localStorage.setItem('fluff-stakes-names', allNames ? '1' : '0'); } catch (e) {   }
  applyNames();
});
const nosBtns = [...document.querySelectorAll('[data-nos]')];
function paintNos() { for (const b of nosBtns) b.setAttribute('aria-pressed', (b.dataset.nos === '1') === showNos); }
for (const b of nosBtns) b.addEventListener('click', () => {
  if ((b.dataset.nos === '1') === showNos) return;
  showNos = b.dataset.nos === '1';
  try { localStorage.setItem('fluff-stakes-numbers', showNos ? '1' : '0'); } catch (e) {   }
  paintNos();
  paintCard();
});
const fieldLocked = () => phase === 'racing' || phase === 'countdown' || phase === 'herd';
function setCount(n) {
  if (fieldLocked() || seriesStarted()) return;
  settleWinner();
  const total = entries.length + benched.length;
  n = clamp(Math.round(n) || total, benched.length + 2, MAX);
  if (n > total && fieldMix().mine) n = total;
  while (entries.length + benched.length < n) addEntry();
  while (entries.length + benched.length > n) { const e = entries.pop(); if (e.id === pickId) pickId = null; }
  fieldChanged();
}
$('#less').addEventListener('click', () => setCount(entries.length + benched.length - 1));
$('#more').addEventListener('click', () => {
  if (fieldMix().mine && !seriesStarted() && !fieldLocked()) addToList(); else setCount(entries.length + benched.length + 1);
});
countEl.addEventListener('change', () => setCount(parseInt(countEl.value, 10) || entries.length + benched.length));
for (const box of [countEl, $('#distM'), $('#distI'), $('#distMin'), $('#distS')]) {
  box.addEventListener('focus', () => setTimeout(() => { try { box.select(); } catch (e) {   } }, 0));
  box.addEventListener('keydown', e => { if (e.key === 'Enter') box.blur(); });
}
$('#restartPanel').addEventListener('click', () => { restartRace(); });

const scaleSel = $('#scale'), fsCorner = $('#fsCorner');
function applyScale() {
  const auto = autoScale(), next = uiPref === 'auto' ? auto : clamp(+uiPref || 1, .5, 3), changed = next !== ui;
  ui = next;
  document.documentElement.style.setProperty('--u', ui);
  scaleSel.options[0].textContent = `Auto (${Math.round(auto * 100)}%)`;
  if (!race) return;
  if (changed) {
    redrawPortraits();
  }
  layout(); paintMeta();
}
scaleSel.addEventListener('change', () => {
  uiPref = scaleSel.value;
  try { localStorage.setItem('fluff-stakes-size', uiPref); } catch (e) {   }
  applyScale();
});
window.addEventListener('resize', applyScale);
if (!document.fullscreenEnabled) fsCorner.hidden = true;
const menu = $('#menu'), menuTab = $('#menuClose'), menuBtns = [$('#menuBtn'), $('#fsMenu')], menuHome = menu.parentNode, wrapEl = $('.wrap');
let menuReturn = null;
const ROOM_MIN = 800;
function menuPush() {
  let push = 0, covered = 0;
  const open = menu.classList.contains('open'), fs = document.fullscreenElement === frameEl;
  if (open && !fs) {
    const now = parseFloat(wrapEl.style.translate) || 0, r = wrapEl.getBoundingClientRect(), mw = menu.offsetWidth + menuTab.offsetWidth;
    push = Math.min(mw, Math.max(0, window.innerWidth - (r.right - now) - 8));
    covered = Math.max(0, mw - (r.left - now + push));
  } else if (open) covered = menu.offsetWidth + menuTab.offsetWidth;
  if (window.innerWidth - menu.offsetWidth < 320) covered = 0;
  let room = 0;
  if (covered) {
    const whole = fs ? window.innerWidth : wrapEl.clientWidth;
    if (whole - covered >= ROOM_MIN * ui) { room = Math.max(0, covered - menuTab.offsetWidth); covered = 0; }
  }
  wrapEl.style.setProperty('--room', (fs ? 0 : room) + 'px');
  frameEl.style.setProperty('--room', (fs ? room : 0) + 'px');
  wrapEl.style.translate = push ? push + 'px' : '';
  wrapEl.style.setProperty('--covered', covered / ui + 'px');
}
function setMenu(open) {
  menu.classList.toggle('open', open); menu.inert = !open;
  for (const b of menuBtns) b.setAttribute('aria-expanded', open);
  menuPush();
  if (open) paintPreview();
  if (open) { menuReturn = document.activeElement; $('[role="tab"][aria-selected="true"]').focus(); }
  else if (menuReturn && menuReturn.isConnected) { menuReturn.focus(); menuReturn = null; }
  topTap(open);
}
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let tapPark = 0, tapBack = 0, tapSpacer = null, tapQuiet = 0, tapTyped = 0, tapDone = false;
const typing = () => { const a = document.activeElement; return !!a && menu.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || performance.now() - tapTyped < 1000; };
function tapRepark() {
  if (!tapPark || typing()) return;
  if (tapSpacer) tapSpacer.style.height = (window.innerHeight + tapPark + 6) + 'px';
  if (window.scrollY !== tapPark) window.scrollTo(0, tapPark);
  tapDone = false;
}
function topTap(open) {
  if (!IOS) return;
  if (open && !tapPark) {
    tapBack = window.scrollY; tapPark = Math.max(2, tapBack);
    if (document.documentElement.scrollHeight < window.innerHeight + tapPark + 2) {
      tapSpacer = document.createElement('div');
      tapSpacer.setAttribute('aria-hidden', 'true');
      tapSpacer.style.cssText = 'position:absolute;top:0;left:0;width:1px;visibility:hidden;pointer-events:none';
      document.body.appendChild(tapSpacer);
    }
    tapRepark();
  } else if (!open && tapPark) {
    tapPark = 0; clearTimeout(tapQuiet);
    if (tapSpacer) { tapSpacer.remove(); tapSpacer = null; }
    if (window.scrollY !== tapBack) window.scrollTo(0, tapBack);
  }
}
if (IOS) {
  window.addEventListener('scroll', () => {
    if (!tapPark || typing()) return;
    if (!tapDone && window.scrollY < tapPark) { tapDone = true; menu.scrollTo({ top: 0, behavior: 'smooth' }); }
    clearTimeout(tapQuiet); tapQuiet = setTimeout(tapRepark, 200);
  }, { passive: true });
  menu.addEventListener('focusout', () => { tapTyped = performance.now(); clearTimeout(tapQuiet); tapQuiet = setTimeout(tapRepark, 1100); });
  window.addEventListener('resize', () => { clearTimeout(tapQuiet); tapQuiet = setTimeout(tapRepark, 200); });
}
for (const b of menuBtns) b.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
$('#menuClose').addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open') && gearMenu.hidden && !aboutPop.open) setMenu(false); });
document.addEventListener('pointerdown', e => {
  if (!menu.classList.contains('open') || menu.contains(e.target) || menuTab.contains(e.target) || menuBtns.some(b => b.contains(e.target))) return;
  if (raceFold.contains(e.target) || gearSplit.contains(e.target)) return;
  if (raceBtnsEl.contains(e.target)) { addEventListener('pointerup', () => setTimeout(() => setMenu(false), 0), { once: true }); return; }
  setMenu(false);
}, true);
window.addEventListener('resize', menuPush);
const tabs = [...document.querySelectorAll('[role="tab"]')];
const tabRow = $('.tabs'), tabsBar = $('#tabsBar');
function fitTabsBar() {
  const sw = tabRow.scrollWidth, cw = tabRow.clientWidth;
  tabsBar.hidden = !cw || sw - cw < 2;
  if (tabsBar.hidden) return;
  tabsBar.style.setProperty('--bar-width', (cw / sw * 100) + '%');
  tabsBar.style.setProperty('--bar-left', (tabRow.scrollLeft / sw * 100) + '%');
}
tabRow.addEventListener('scroll', fitTabsBar, { passive: true });
new ResizeObserver(fitTabsBar).observe(tabRow);
function showTab(tab, focus) {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
    $('#' + t.getAttribute('aria-controls')).hidden = !on;
  }
  if (focus) tab.focus();
  const row = tab.parentElement, rb = row.getBoundingClientRect(), tb = tab.getBoundingClientRect();
  if (tb.left < rb.left) row.scrollLeft -= rb.left - tb.left + 4;
  else if (tb.right > rb.right) row.scrollLeft += tb.right - rb.right + 4;
  fitTabsBar();
  try { localStorage.setItem('fluff-stakes-tab', tab.id); } catch (e) {   }
}
const aboutPop = $('#aboutPop');
function openAbout() {
  if (aboutPop.open) return;
  const host = document.fullscreenElement || document.body;
  if (aboutPop.parentNode !== host) host.append(aboutPop);
  aboutPop.showModal();
}
$('#aboutX').addEventListener('click', () => aboutPop.close());
aboutPop.addEventListener('click', e => { if (e.target === aboutPop) aboutPop.close(); });
for (const t of tabs) {
  t.addEventListener('click', () => showTab(t));
  t.addEventListener('keydown', e => {
    const k = tabs.indexOf(t), d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (d) { e.preventDefault(); showTab(tabs[(k + d + tabs.length) % tabs.length], true); }
  });
}
try { const last = document.getElementById(localStorage.getItem('fluff-stakes-tab') || ''); if (tabs.includes(last)) showTab(last); } catch (e) {   }

fsCorner.addEventListener('click', () => {
  setMenu(false); setGear(false);
  if (document.fullscreenElement) document.exitFullscreen();
  else frameEl.requestFullscreen().catch(() => { fsCorner.hidden = true; });
});
const raceFold = $('#raceFold');
function setFold(folded, keep) {
  raceBtnsEl.classList.toggle('folded', folded);
  raceFold.setAttribute('aria-expanded', !folded);
  raceFold.title = folded ? 'Show the race buttons' : 'Hide the race buttons'; raceFold.setAttribute('aria-label', raceFold.title);
  if (!keep) try { localStorage.setItem('fluff-stakes-btns', folded ? '0' : '1'); } catch (e) {   }
}
raceFold.addEventListener('click', () => setFold(!raceBtnsEl.classList.contains('folded')));
try { if (localStorage.getItem('fluff-stakes-btns') === '0') setFold(true, true); } catch (e) {   }
document.addEventListener('fullscreenchange', () => {
  const fs = document.fullscreenElement === frameEl;
  const fc = $('#fsCorner'); fc.replaceChildren(fromTpl(fs ? 'tpl-fs-out' : 'tpl-fs-in')); fc.title = fs ? 'Exit full screen' : 'Full screen'; fc.setAttribute('aria-label', fc.title);
  (fs ? frameEl : menuHome).append(menu, menuTab);
  menuPush();
  syncResults();
  layout();
});

new ResizeObserver(() => { layout(); }).observe(frameEl);
let raceBtnsH = 0;
new ResizeObserver(() => {
  const h = raceBtnsEl.offsetHeight;
  if (h && h !== raceBtnsH) { raceBtnsH = h; layout(); }
}).observe(raceBtnsEl);
const retheme = () => { readTokens(); };
const lookSel = $('#look');
let lookPref = 'auto';
function applyLook() {
  if (lookPref === 'auto') document.documentElement.removeAttribute('data-look');
  else document.documentElement.setAttribute('data-look', lookPref);
  retheme();
}
lookSel.addEventListener('change', () => {
  lookPref = lookSel.value;
  try { localStorage.setItem('fluff-stakes-look', lookPref); } catch (e) {   }
  applyLook();
});

const themeSel = $('#theme');
function applyTheme() {
  const today = themeForDate(new Date()), k = themePref === 'auto' ? today : themePref;
  themeKey = THEMES[k] ? k : 'plain'; theme = THEMES[themeKey];
  themeSel.options[0].textContent = `By date (${THEMES[today].n})`;
  canvas.setAttribute('aria-label', 'Paddock' + (theme.pad && themeKey !== 'plain' ? ` decorated for ${theme.n}` : '') + ', with silkies racing from left to right');
  readTokens(); layout(); redrawPortraits();
}
themeSel.addEventListener('change', () => {
  themePref = themeSel.value;
  try { localStorage.setItem('fluff-stakes-theme', themePref); } catch (e) {   }
  applyTheme();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);
new MutationObserver(retheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => layout());

function start(data) {
  let saved = data && data.entries ? data : null;
  if (!saved) { try { saved = JSON.parse(localStorage.getItem('fluff-stakes') || 'null'); } catch (e) { saved = null; } }
  const readable = e => e && typeof e.name === 'string';
  const some = a => a[Math.floor(Math.random() * a.length)];
  const restore = (e, i) => {
    const t = [e.pace, e.focus, e.zoom].every(x => x >= 0 && x <= 1) ? e : rollTraits();
    return { id: nextId++, no: e.no > 0 ? e.no | 0 : i + 1, name: cutName(e.name), variety: typeof e.variety === 'string' ? e.variety : some(VARIETIES).k,
      ws: e.ws != null ? e.ws : newWearSeed(), quirk: QUIRKS[e.quirk] ? e.quirk : some(QUIRK_KEYS), wins: e.wins | 0, pace: t.pace, focus: t.focus, zoom: t.zoom, sn: e.sn,
      rnd: e.rnd === 0 || e.rnd === 1 ? e.rnd : undefined };
  };
  const savedList = a => Array.isArray(a) ? a.slice(0, MAX) : [];
  const kept = (saved ? savedList(saved.entries) : []).map((e, at) => ({ e, at })).filter(k => readable(k.e));
  if (kept.length) {
    entries = kept.map((k, i) => restore(k.e, i));
    benched = savedList(saved.benched).filter(readable).map((e, i) => restore(e, entries.length + i));
    for (const e of entries) delete e.sn;
    hueCount = saved.hueCount | 0;
    evenOdds = saved.evenOdds !== false; removeWinner = saved.removeWinner !== false;
    const okWin = w => w && typeof w.name === 'string' && typeof w.variety === 'string' && Number.isFinite(w.time) && Number.isFinite(w.race);
    if (Array.isArray(saved.winners)) winners = saved.winners.filter(okWin).slice(-2000);
    raceNo = Math.max(0, saved.raceNo | 0);
    if (data && data.tally) tally = data.tally;
    const p = kept.findIndex(k => k.at === saved.pendingAt);
    if (p >= 0) { pendingWinnerId = entries[p].id; settleWinner(); }
  } else newField(8);
  evenOdds = true;
  try { localStorage.setItem('fluff-stakes-even', '1'); } catch (e) {   }
  $('#optEven').checked = evenOdds; $('#optRemove').checked = removeWinner;
  try { const s = localStorage.getItem('fluff-stakes-plates'); if (['off', 'race', 'finish', 'both'].includes(s)) plates = s === 'race' ? 'both' : s; } catch (e) {   }
  try { const s = localStorage.getItem('fluff-stakes-plates-n'); if (['0', '1', '2', '3'].includes(s)) { platesN = +s; if (!platesN) { platesN = 3; plates = 'off'; } } } catch (e) {   }
  platesUI();
  try { const s = localStorage.getItem('fluff-stakes-size'); if (s && [...scaleSel.options].some(o => o.value === s)) uiPref = s; } catch (e) {   }
  scaleSel.value = uiPref;
  try { const s = localStorage.getItem('fluff-stakes-theme'); if (s && [...themeSel.options].some(o => o.value === s)) themePref = s; } catch (e) {   }
  themeSel.value = themePref;
  try { const s = localStorage.getItem('fluff-stakes-look'); if (s === 'light' || s === 'dark') lookPref = s; } catch (e) {   }
  lookSel.value = lookPref;
  if (lookPref !== 'auto') document.documentElement.setAttribute('data-look', lookPref);
  try { allNames = localStorage.getItem('fluff-stakes-names') !== '0'; } catch (e) {   }
  paintNames();
  try { showNos = localStorage.getItem('fluff-stakes-numbers') !== '0'; } catch (e) {   }
  try { liteDraw = localStorage.getItem('fluff-stakes-lite') === '1'; } catch (e) {   }
  applyLite();
  try { const d = parseFloat(localStorage.getItem('fluff-stakes-distance')); if (d >= .5 && d <= 30) distM = clamp(Math.round(d / INCH), FT_MIN * 12, FT_MAX * 12) * INCH; } catch (e) {   }
  showDist();
  paintNos();
  applyScale();
  applyTheme();
  race = newRace(simEntries(), raceUnits()); resetRender();
  buildCard(); layout(); toCard();
  applyTips(); paintPreview();
  requestAnimationFrame(tick);
}
start({});

const gearSplit = $('#gearSplit'), gearBtn = $('#gearBtn'), gearMenu = $('#gearMenu');
function setGear(open) {
  if (open) {
    const b = raceBtnsEl.getBoundingClientRect(), small = matchMedia('(max-width: 700px), (max-height: 520px)').matches;
    const top = small ? 8 : frameEl.getBoundingClientRect().top + 12 * ui;
    gearMenu.style.setProperty('--gear-max', Math.max(140, b.top - 8 * ui - top) + 'px');
    gearMenu.style.setProperty('--gear-bottom', (window.innerHeight - b.top + 8 * ui) + 'px');
    gearMenu.style.setProperty('--gear-right', Math.max(8, document.documentElement.clientWidth - b.right) + 'px');
  }
  gearMenu.hidden = !open; gearBtn.setAttribute('aria-expanded', open);
}
gearBtn.addEventListener('click', () => setGear(gearMenu.hidden));
const gearMini = $('#gearMini');
function setMini(on, keep) {
  gearMenu.classList.toggle('mini', on); gearMini.setAttribute('aria-pressed', on);
  gearMini.setAttribute('aria-label', on ? 'Show all settings' : 'Compact settings'); gearMini.title = on ? 'Show everything' : 'Make smaller';
  if (!keep) try { localStorage.setItem('fluff-stakes-gear-mini', on ? '1' : '0'); } catch (e) {   }
}
gearMini.addEventListener('click', () => setMini(!gearMenu.classList.contains('mini')));
$('#gearInfo').addEventListener('click', openAbout);
let miniSaved = null;
try { miniSaved = localStorage.getItem('fluff-stakes-gear-mini'); } catch (e) {   }
if (miniSaved !== '0') setMini(true, true);
function refitGear() { if (!gearMenu.hidden) setGear(true); }
window.addEventListener('resize', refitGear);
new ResizeObserver(refitGear).observe(frameEl);
document.addEventListener('click', e => {
  if (gearMenu.hidden || gearSplit.contains(e.target) || aboutPop.contains(e.target)) return;
  if (menu.contains(e.target) || menuTab.contains(e.target) || menuBtns.some(b => b.contains(e.target))) return;
  setGear(false);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !gearMenu.hidden && !aboutPop.open) { setGear(false); gearBtn.focus(); } });
initHeader();
initRaceTab();
