'use strict';
const STATS_KEY = 'fluff-stakes-stats', STATS_CAP = 2000;
const blankStats = () => ({ races: 0, starts: 0, time: 0, naps: 0, zooms: 0, back: 0, events: 0, treats: 0, hawks: 0, dnfs: 0, late: 0, bugs: 0, closest: null, biggest: null, fastest: null, chicks: {} });
const blankRec = () => ({ name: '', v: null, races: 0, wins: 0, seconds: 0, thirds: 0, lasts: 0, dnfs: 0, pct: 0, best: 0, idle: 0, events: 0, naps: 0, zooms: 0, back: 0, bugs: 0, stares: 0, spins: 0, trips: 0, suns: 0, dusts: 0, cheeps: 0, flutters: 0, treats: 0, late: 0, eggs: 0 });
let stats = blankStats();
function cleanStats(st) {
  const out = blankStats(), num = Number.isFinite, str = s => typeof s === 'string';
  if (!st || typeof st !== 'object' || !st.chicks || typeof st.chicks !== 'object') return out;
  for (const k of Object.keys(out)) if (typeof out[k] === 'number') out[k] = num(st[k]) ? st[k] : 0;
  out.eggs = num(st.eggs) ? st.eggs : 0;
  const f = st.fastest;
  if (f && num(f.cps) && num(f.t) && num(f.m) && num(f.race) && str(f.a)) out.fastest = f;
  for (const k of ['closest', 'biggest']) { const r = st[k]; if (r && num(r.m) && num(r.race) && str(r.a) && str(r.b)) out[k] = r; }
  const fields = Object.keys(blankRec());
  for (const [key, r] of Object.entries(st.chicks)) {
    if (!r || typeof r !== 'object' || !str(r.name)) continue;
    const rec = Object.assign(blankRec(), r);
    for (const k of fields) if (k !== 'name' && k !== 'v' && !num(rec[k])) rec[k] = 0;
    if (!str(rec.v)) rec.v = null;
    if (rec.w != null && !str(rec.w)) delete rec.w;
    out.chicks[key] = rec;
  }
  return out;
}
try { const st = JSON.parse(localStorage.getItem(STATS_KEY) || 'null'); if (st) stats = cleanStats(st); } catch (e) {   }
function saveStats() { if (wiping) return; try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); saveTrouble('stats', null); } catch (e) { saveTrouble('stats', e); } }
function statsKey(e) {
  const nm = (e.name || '').trim().toLowerCase(), same = entries.concat(benched).filter(x => (x.name || '').trim().toLowerCase() === nm).sort((a, b) => a.no - b.no);
  return nm + '#' + (same.indexOf(e) + 1);
}
function recordStats(order) {
  const n = order.length, cm = race.L * 3, st = stats;
  st.races++; st.starts += n; st.time += race.t; st.treats += race.treatN; if (race.shadowed) st.hawks++;
  order.forEach((c, k) => {
    const e = entries[c.i], key = statsKey(e), r = st.chicks[key] || (st.chicks[key] = blankRec()), a = c.acts;
    r.name = nameOf(c.i); r.v = e.variety; r.w = wearKey(e); r.races++;
    if (c.done) {
      r.best = Math.max(r.best, cm / c.time);
      if (k === 0) r.wins++; else if (k === 1) r.seconds++; else if (k === 2) r.thirds++;
    } else { r.dnfs++; st.dnfs++; }
    if (k === n - 1 && n > 2) r.lasts++;
    r.pct += n > 1 ? k / (n - 1) : 0;
    const naps = a[NAP] + a[DOZE];
    r.idle += c.idle; r.events += c.events; r.zooms += c.zooms; r.back += c.back * 3; r.naps += naps; r.late += c.late;
    r.bugs += a[BUG]; r.stares += a[STARE]; r.spins += a[SPIN]; r.trips += a[TRIP]; r.suns += a[SUN]; r.dusts += a[DUST];
    r.cheeps += a[CHEEP]; r.flutters += a[FLUTTER]; r.treats += a[TREAT]; r.eggs = (r.eggs || 0) + a[EGG];
    st.naps += naps; st.zooms += c.zooms; st.back += c.back * 3; st.events += c.events; st.late += c.late; st.bugs += a[BUG]; st.eggs = (st.eggs || 0) + a[EGG];
  });
  const w = order[0], s2 = order[1], wn = nameOf(w.i);
  if (s2 && s2.done) {
    const m = s2.time - w.time;
    if (!st.closest || m < st.closest.m) st.closest = { m, a: wn, b: nameOf(s2.i), race: st.races };
    if (!st.biggest || m > st.biggest.m) st.biggest = { m, a: wn, b: nameOf(s2.i), race: st.races };
  }
  const sp = cm / w.time;
  if (!st.fastest || sp > st.fastest.cps) st.fastest = { cps: sp, a: wn, race: st.races, m: metresOf(race.L), t: w.time };
  const ids = Object.keys(st.chicks);
  if (ids.length > STATS_CAP) { ids.sort((x, y) => st.chicks[x].races - st.chicks[y].races); for (const id of ids.slice(0, ids.length - STATS_CAP)) delete st.chicks[id]; }
  saveStats();
}
const plural = (v, one, many) => `${v} ${v === 1 ? one : many || one + 's'}`;
const fmtDur = sec => sec < 60 ? Math.round(sec) + ' s' : sec < 3600 ? `${Math.floor(sec / 60)} min ${Math.round(sec % 60)} s` : `${Math.floor(sec / 3600)} h ${Math.round(sec % 3600 / 60)} min`;
const BOARD_MIN = 3, BOARD_STEP = 25;
let boardShown = BOARD_MIN, boardFound = BOARD_STEP;
const boardSearch = $('#boardSearch');
const pod = r => r.wins + r.seconds + r.thirds, beat = r => r.races ? 1 - r.pct / r.races : 0;
const boardOrder = () => Object.values(stats.chicks).sort((a, b) => b.wins - a.wins || pod(b) - pod(a) || beat(b) - beat(a) || b.races - a.races);
function paintBoard() {
  const all = boardOrder();
  const q = boardSearch.value.trim().toLowerCase();
  const board = all.map((r, k) => ({ r, k })).filter(x => !q || x.r.name.toLowerCase().includes(q));
  const min = q ? BOARD_STEP : BOARD_MIN, shownN = q ? boardFound : boardShown;
  $('#boardNone').hidden = !q || board.length > 0;
  const tb = $('#boardTable tbody'); tb.textContent = '';
  board.slice(0, shownN).forEach(({ r, k }) => {
    const tr = document.createElement('tr'), cv = document.createElement('canvas'), who = document.createElement('td');
    who.className = 'who'; if (r.v) { drawPortrait(cv, r.v, 44, r.w || r.v); who.append(cv); } who.append(r.name);
    const td = (t, cls) => { const x = document.createElement('td'); x.textContent = t; if (cls) x.className = cls; return x; };
    tr.append(td(k + 1, 'num'), who, td(r.races, 'num'), td(r.wins, 'num pts'), td(pod(r), 'num'), td(Math.round(beat(r) * 100) + '%', 'num'));
    tb.append(tr);
  });
  const left = board.length - shownN;
  $('#boardTable').closest('.tablewrap').hidden = !board.length;
  $('#boardMore').hidden = board.length <= min;
  $('#boardMoreBtn').hidden = left <= 0; $('#boardMoreBtn').textContent = `show ${Math.min(BOARD_STEP, left)} more` + (left > BOARD_STEP ? ` (${left} to go)` : '');
  $('#boardLess').hidden = shownN <= min;
}
function statsCsv() {
  const cell = v => {
    let t = String(v);
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  };
  const cols = [['Place', (r, k) => k + 1], ['Silkie', r => r.name], ['Races', r => r.races], ['Wins', r => r.wins], ['Second places', r => r.seconds],
    ['Third places', r => r.thirds], ['Top 3', pod], ['Last places', r => r.lasts], ['Unfinished races', r => r.dnfs],
    ['Beat (% of field finished ahead of)', r => Math.round(beat(r) * 100)], ['Best speed (inches/s)', r => r.best ? (r.best / 2.54).toFixed(1) : ''],
    ['Standing around (s)', r => r.idle.toFixed(1)], ['Distractions', r => r.events], ['Distractions per race', r => (r.events / r.races).toFixed(1)],
    ['Naps', r => r.naps], ['Zoomies', r => r.zooms], ['Walked the wrong way (inches)', r => Math.round(r.back / 2.54)], ['Bugs chased', r => r.bugs],
    ['Stares', r => r.stares], ['Sunbathing breaks', r => r.suns], ['Dust baths', r => r.dusts], ['Spins', r => r.spins], ['Trips', r => r.trips],
    ['Flight attempts', r => r.flutters], ['Cheeping fits', r => r.cheeps], ['Mealworm dashes', r => r.treats], ['Eggs laid', r => r.eggs || 0], ['Late starts', r => r.late]];
  const lines = [cols.map(c => cell(c[0])).join(',')];
  boardOrder().forEach((r, k) => lines.push(cols.map(c => cell(c[1](r, k))).join(',')));
  return '﻿' + lines.join('\r\n') + '\r\n';
}
$('#statsCsv').addEventListener('click', () => {
  const d = new Date(), pad = n => String(n).padStart(2, '0');
  const filename = `fluff-stakes-stats-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.csv`, data = statsCsv(), note = $('#csvNote');
  note.textContent = '';
  const url = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a');
  a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
});
$('#boardMoreBtn').addEventListener('click', () => { if (boardSearch.value.trim()) boardFound += BOARD_STEP; else boardShown += BOARD_STEP; paintBoard(); });
$('#boardLess').addEventListener('click', () => { if (boardSearch.value.trim()) boardFound = BOARD_STEP; else boardShown = BOARD_MIN; paintBoard(); $('#boardTable').closest('.tablewrap').scrollTop = 0; });
boardSearch.addEventListener('input', () => { boardFound = BOARD_STEP; paintBoard(); $('#boardTable').closest('.tablewrap').scrollTop = 0; });
function paintStats() {
  const st = stats, recs = Object.values(st.chicks), has = st.races > 0;
  $('#statsNone').hidden = has;
  for (const id of ['#statsBoard', '#statsFun', '#statsTotals']) $(id).hidden = !has;
  const tiles = $('#statsTiles'); tiles.textContent = '';
  const row = (dl, label, value, sub) => {
    const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = label; dd.textContent = value;
    if (sub) { const sm = document.createElement('small'); sm.textContent = sub; dd.append(sm); }
    d.append(dt, dd); dl.append(d);
  };
  if (!has) return;
  const winnersN = recs.filter(r => r.wins).length;
  row(tiles, 'Races run', st.races, `${plural(st.starts, 'start')} in all`);
  row(tiles, 'Silkies raced', recs.length, `${plural(winnersN, 'different winner')}`);
  if (st.fastest) row(tiles, 'Fastest win', st.fastest.a, `${fmt1(st.fastest.cps / 2.54)} inches a second: ${fmtFt(st.fastest.m)} in ${st.fastest.t.toFixed(2)} s, race ${st.fastest.race}`);
  if (st.closest) row(tiles, 'Closest finish', st.closest.m.toFixed(2) + ' s', `${st.closest.a} over ${st.closest.b}, race ${st.closest.race}`);
  if (st.biggest) row(tiles, 'Biggest win', st.biggest.m.toFixed(1) + ' s', `${st.biggest.a}, clear of ${st.biggest.b}, race ${st.biggest.race}`);
  row(tiles, 'Time spent racing', fmtDur(st.time), `about ${fmtDur(st.time / st.races)} a race`);
  paintBoard();
  const fun = $('#funList'); fun.textContent = '';
  const minRaces = recs.some(r => r.races >= 2) ? 2 : 1;
  const list = names => names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  const award = (label, f, fmt, pool = recs) => {
    let v = 0;
    for (const r of pool) v = Math.max(v, f(r));
    if (v <= 0) return;
    const names = pool.filter(r => Math.abs(f(r) - v) <= 1e-9).map(r => r.name);
    const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'), who = document.createElement('span');
    dt.textContent = label;
    who.textContent = names.length > 3 ? names.slice(0, 3).join(', ') : list(names);
    dd.append(who);
    if (names.length > 3) {
      const more = document.createElement('button'); more.type = 'button'; more.className = 'more-btn';
      const show = open => { who.textContent = open ? list(names) : names.slice(0, 3).join(', '); more.textContent = open ? 'show less' : `show ${names.length - 3} more`; more.setAttribute('aria-expanded', open); };
      more.addEventListener('click', () => show(more.getAttribute('aria-expanded') !== 'true'));
      show(false); dd.append(' ', more);
    }
    const sm = document.createElement('small'); sm.textContent = fmt(v) + (names.length > 1 ? ` each (${names.length}-way tie)` : ''); dd.append(sm);
    d.append(dt, dd); fun.append(d);
  };
  award('Sleepiest', r => r.naps, v => plural(v, 'nap'));
  award('Zoomies champion', r => r.zooms, v => plural(v, 'burst') + ' of zoomies');
  award('Worst sense of direction', r => r.back, v => fmtLen(v) + ' walked the wrong way');
  award('Champion loafer', r => r.idle, v => fmtDur(v) + ' standing around');
  award('Most easily distracted', r => r.events / r.races, v => fmt1(v) + ' distractions a race', recs.filter(r => r.races >= minRaces));
  award('Bug hunter', r => r.bugs, v => plural(v, 'bug') + ' chased');
  award('Stares at the audience', r => r.stares, v => plural(v, 'long stare'));
  award('Sun worshipper', r => r.suns, v => plural(v, 'sunbathing break'));
  award('Dust bath enthusiast', r => r.dusts, v => plural(v, 'dust bath'));
  award('Goes in circles', r => r.spins, v => plural(v, 'spin') + ' on the spot');
  award('Trips over own feet', r => r.trips, v => plural(v, 'trip'));
  award('Thinks it can fly', r => r.flutters, v => plural(v, 'attempt') + ' at flight');
  award('Loudest', r => r.cheeps, v => plural(v, 'cheeping fit'));
  award('Egg-cellent', r => r.eggs || 0, v => plural(v, 'egg') + ' laid mid-race');
  award('Mealworm magnet', r => r.treats, v => plural(v, 'dash', 'dashes') + ' for mealworms');
  award('Missed the start', r => r.late, v => plural(v, 'late start'));
  award('Always the bridesmaid', r => r.seconds, v => plural(v, 'second place'));
  award('Saving the best for last', r => r.lasts, v => plural(v, 'last place'));
  award('Still out there', r => r.dnfs, v => plural(v, 'unfinished race'));
  award('Most races without a win', r => r.wins ? 0 : r.races, v => plural(v, 'race') + ', no wins yet');
  const tot = $('#totalsList'); tot.textContent = '';
  row(tot, 'Naps taken', st.naps); row(tot, 'Bursts of zoomies', st.zooms); row(tot, 'Bugs chased', st.bugs); row(tot, 'Eggs laid', st.eggs || 0);
  row(tot, 'Walked the wrong way', fmtLen(st.back)); row(tot, 'Distractions', st.events);
  row(tot, 'Mealworm showers', st.treats); row(tot, 'Hawk scares', st.hawks); row(tot, 'Late starts', st.late);
  row(tot, 'Unfinished runs', st.dnfs);
}
{
  let folded = {};
  try { folded = JSON.parse(localStorage.getItem('fluff-stakes-folds') || '{}') || {}; } catch (e) {   }
  for (const b of document.querySelectorAll('#pane-season .sec-toggle')) {
    const body = document.getElementById(b.getAttribute('aria-controls')), key = body.id;
    const set = open => { b.setAttribute('aria-expanded', open); body.hidden = !open; };
    if (folded[key]) set(false);
    b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') !== 'true'; set(open);
      if (open) delete folded[key]; else folded[key] = 1;
      try { localStorage.setItem('fluff-stakes-folds', JSON.stringify(folded)); } catch (e) {   }
    });
  }
}
function paintWinners() {
  paintStats();
  const list = $('#winners');
  list.textContent = '';
  if (!winners.length) list.append(mkEl('li', ['No winners yet. Each race winner appears here.'], 'empty'));
  for (const w of winners) {
    const li = document.createElement('li'), cv = document.createElement('canvas'), who = document.createElement('span'), sm = document.createElement('small');
    drawPortrait(cv, w.variety, 44, w.wk || w.variety);
    who.textContent = w.name; sm.textContent = `Race ${w.race}, ${w.time.toFixed(2)} s`;
    who.append(sm); li.append(cv, who); list.append(li);
  }
}
function fieldChanged() {
  settleWinner();
  showDist();
  save(); orderKey = '';
  race = newRace(simEntries(), raceUnits());
  buildCard(); applyScale(); toCard();
}
let lastRun = null;
function begin(sameDraw) {
  if (entries.length < 2) return toCard();
  walkIn = phase === 'card' && inGrid();
  waitAt = null;
  replaying = !!sameDraw; herd = null;
  if (season && season.over && !sameDraw) resetSeason();
  if (!sameDraw) seed = 1 + randBelow(2 ** 32 - 1);
  raceNo++;
  rng = mulberry32(seed);
  if (!sameDraw || !lastRun) lastRun = { even: evenOdds, len: raceUnits() };
  race = newRace(simEntries(lastRun.even), lastRun.len); resetRender();
  phase = 'countdown'; countdownT = 0; acc = 0; paused = false; quiet = false; fjob = null;
  leaderI = -1; lastLeadCall = 0; topSet = new Set(); topRank = []; headImp = 0; callN = seed % 7;
  resultsEl.hidden = true;
  clearLog(); keepFarewell();
  callEl.textContent = 'The silkies are at the line. Sort of.';
  syncControls(); paintCard(); paintOdds(); paintMeta();
  if (frameEl.getBoundingClientRect().top < 0) frameEl.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}
function finish() {
  phase = 'finished'; fjob = null;
  const order = standings(), win = order[0], e = entries[win.i];
  odds = race.chicks.map(c => c === win ? 1 : 0); oddsSims = 0;
  if (!replaying) {
    e.wins++;
    winners.push({ name: nameOf(win.i), variety: e.variety, wk: wearKey(e), race: raceNo, time: win.time });
    if (season) scoreSeason(order); else pendingWinnerId = e.id;
    recordStats(order);
    awardPrizes(order);
  }
  const margin = order[1] && order[1].done ? order[1].time - win.time : null;
  const best = (f) => race.chicks.reduce((a, c) => f(c) > f(a) ? c : a);
  const idle = best(c => c.idle), busy = best(c => c.events), back = best(c => c.back), zoom = best(c => c.zooms);
  const dnf = race.chicks.filter(c => !c.done).length;
  const sub = [
    `${win.time.toFixed(2)} seconds over ${fmtFt(metresOf(race.L))}.`,
    margin != null && margin < .15 ? `A photo finish, ${margin.toFixed(2)} s ahead of ${nameOf(order[1].i)}.` : '',
    dnf ? `${dnf} ${dnf === 1 ? 'silkie was' : 'silkies were'} still out there when the stewards gave up.` : '',
    !season && removeWinner && pendingWinnerId != null && entries.length > 1
      ? `${nameOf(win.i)} leaves the field now, so ${entries.length - 1} ${entries.length === 2 ? 'silkie remains' : 'silkies remain'}.` : '',
  ].filter(Boolean).join(' ');
  const awards = [];
  if (idle.idle > 0.5) awards.push(['Most time standing around', `${nameOf(idle.i)}, ${idle.idle.toFixed(1)} s`]);
  if (busy.events > 0) awards.push(['Most easily distracted', `${nameOf(busy.i)}, ${busy.events} ${busy.events === 1 ? 'interruption' : 'interruptions'}`]);
  if (back.back > 0.5) awards.push(['Longest detour', `${nameOf(back.i)}, ${fmtLen(back.back * 3)} the wrong way`]);
  if (zoom.zooms > 0) awards.push(['Most zoomies', `${nameOf(zoom.i)}, ${zoom.zooms}`]);
  if (!season) {
    const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;
    const extras = [
      ['Sleepiest', c => c.acts[NAP] + c.acts[DOZE], n => pl(n, 'nap', 'naps')],
      ['Bug hunter', c => c.acts[BUG], n => pl(n, 'bug', 'bugs') + ' chased'],
      ['Stares at the audience', c => c.acts[STARE], n => `stared ${pl(n, 'time', 'times')}`],
      ['Sun worshipper', c => c.acts[SUN], n => pl(n, 'sunbathe', 'sunbathes')],
      ['Dust bath enthusiast', c => c.acts[DUST], n => pl(n, 'dust bath', 'dust baths')],
      ['Goes in circles', c => c.acts[SPIN], n => pl(n, 'spin', 'spins')],
      ['Trips over own feet', c => c.acts[TRIP], n => `fell over ${pl(n, 'time', 'times')}`],
      ['Thinks it can fly', c => c.acts[FLUTTER], n => pl(n, 'flight attempt', 'flight attempts')],
      ['Loudest', c => c.acts[CHEEP], n => pl(n, 'cheeping fit', 'cheeping fits')],
      ['Egg-cellent', c => c.acts[EGG], n => `laid ${pl(n, 'egg', 'eggs')}`],
      ['Mealworm magnet', c => c.acts[TREAT], n => pl(n, 'trip', 'trips') + ' to the mealworms'],
    ].map(([k, f, t]) => { const c = best(f), n = f(c); return n > 0 ? [k, `${nameOf(c.i)}, ${t(n)}`] : null; }).filter(Boolean);
    const pick = mulberry32(seed ^ 0x5eed);
    while (awards.length < 6 && extras.length) awards.push(extras.splice(Math.floor(pick() * extras.length), 1)[0]);
  }
  resultsEl.replaceChildren();
  if (season) {
    resultsEl.append(fromTpl('tpl-results'));
    resultsEl.querySelector('h2').textContent = `${nameOf(win.i)} wins race ${season.done} of ${season.total}`;
    resultsEl.querySelector('.sub').textContent = sub;
    const pod = resultsEl.querySelector('.podium');
    order.slice(0, 3).forEach((c, q) => {
      const li = document.createElement('li'), cv = document.createElement('canvas');
      drawPortrait(cv, entries[c.i].variety, 44, wearKey(entries[c.i]));
      const pl = document.createElement('span'); pl.className = 'place'; pl.textContent = ordinal(q + 1);
      const who = document.createElement('span'); who.className = 'who'; who.textContent = nameOf(c.i);
      const tm = document.createElement('span'); tm.className = 'time';
      tm.textContent = (c.done ? c.time.toFixed(2) + ' s' : 'did not finish') + (c.done ? `, +${POINTS[q]} pts` : '');
      who.append(tm); li.append(pl, cv, who); pod.append(li);
    });
    const aw = resultsEl.querySelector('.awards');
    for (const [label, text] of awards) { const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = label; dd.textContent = text; d.append(dt, dd); aw.append(d); }
  }
  resultsEl.append(fromTpl('tpl-results-actions'));
  if (season && season.over) {
    const so = seasonOrder(), ch = so[0], box = document.createElement('div'), txt = document.createElement('div');
    box.className = 'champ';
    const cv = document.createElement('canvas'); drawPortrait(cv, ch.variety, 72, wearKey(ch));
    const h = document.createElement('h2'); h.textContent = `${entryName(ch)} wins the season`;
    const p = document.createElement('p'); p.className = 'sub';
    p.textContent = `${ch.sn.pts} points from ${season.total} races, with ${ch.sn.wins} ${ch.sn.wins === 1 ? 'win' : 'wins'}.`
      + (so[1] ? ` ${entryName(so[1])} is second on ${so[1].sn.pts}` + (so[2] ? ` and ${entryName(so[2])} third on ${so[2].sn.pts}.` : '.') : '');
    const dl = document.createElement('dl'); dl.className = 'awards';
    const sAward = (label, f, text) => {
      const top = entries.reduce((a, b) => f(b.sn) > f(a.sn) ? b : a);
      if (f(top.sn) <= 0) return;
      const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = label; dd.textContent = `${entryName(top)}, ${text(top.sn)}`; d.append(dt, dd); dl.append(d);
    };
    sAward('Season: most time standing around', s => s.idle, s => `${s.idle.toFixed(0)} s`);
    sAward('Season: most easily distracted', s => s.events, s => `${s.events} interruptions`);
    sAward('Season: longest detour', s => s.back, s => `${fmtLen(s.back * 3)} the wrong way`);
    sAward('Season: races not finished', s => s.dnf, s => `${s.dnf} of ${season.total}`);
    txt.append(h, p); box.append(cv, txt, dl);
    resultsEl.prepend(box);
    callEl.textContent = `${entryName(ch)} is the season champion!`; headImp = 9; headAt = performance.now();
    resultsEl.querySelector('#again').textContent = 'New season';
    const out = document.createElement('button'); out.className = 'btn'; out.type = 'button'; out.textContent = 'Back to single races';
    out.addEventListener('click', endSeason);
    resultsEl.querySelector('.actions').append(out);
  }
  const shut = document.createElement('button');
  shut.className = 'btn small results-close'; shut.type = 'button'; shut.textContent = '×'; shut.setAttribute('aria-label', 'Close the results');
  shut.addEventListener('click', () => { resultsEl.hidden = true; goBtn.focus(); });
  resultsEl.append(shut);
  resultsEl.classList.remove('wm', 'wm-a', 'wm-b', 'wm-c'); cardData = null;
  if (!season) showWinnerCard({
    top: order.slice(0, 3).map((c, q) => ({ i: c.i, place: q + 1, name: nameOf(c.i), time: c.done ? c.time.toFixed(2) + ' s' : 'did not finish', v: entries[c.i].variety, wk: wearKey(entries[c.i]) })),
    close: margin != null && margin < .5, race: raceNo, sub, awards, at: Date.now() });
  wireAgain(); wireSave();
  resultsEl.hidden = false;
  applyTips();
  resultsEl.querySelector('#again').addEventListener('click', nextRace);
  resultsEl.querySelector('#replay').addEventListener('click', () => { raceNo--; begin(true); });
  syncControls(); orderKey = ''; paintCard(); paintOdds(); paintMeta(); paintWinners(); paintSeason(); save();
  if (!season) runIn();
}
function syncControls() {
  goSplit.hidden = phase === 'racing' || phase === 'countdown' || phase === 'herd';
  goMore.disabled = entries.length < 2; setGoMenu(false);
  goBtn.textContent = phase !== 'finished' ? 'Start race' : season && season.over ? 'New season' : 'Next race';
  goBtn.disabled = entries.length < 2;
  const soon = phase === 'countdown' || (phase === 'herd' && !!herd && herd.toRace);
  for (const b of [pauseBtn, skipBtn, restartBtn]) { b.hidden = phase !== 'racing' && !soon; b.disabled = phase !== 'racing'; }
  pauseBtn.textContent = paused ? 'Resume' : 'Pause';
  shuffleBtn.hidden = phase !== 'card' && phase !== 'finished'; shuffleBtn.disabled = entries.length < 2;
  $('.wrap').classList.add('show-chat');
}
