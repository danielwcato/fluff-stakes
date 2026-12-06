'use strict';
const callEl = $('#call'), logEl = $('#log'), chatTime = $('#chatTime');
const chatEl = $('#chat'), chatToggle = $('#chatToggle');
const phoneMQ = matchMedia('(max-width: 700px), (max-height: 520px)');
const chatKey = () => phoneMQ.matches ? 'fluff-stakes-ticker' : 'fluff-stakes-chat';
function setChat(open, keep) {
  chatEl.classList.toggle('collapsed', !open); chatToggle.setAttribute('aria-expanded', open);
  if (!keep) try { localStorage.setItem(chatKey(), open ? '1' : '0'); } catch (e) {   }
}
chatToggle.addEventListener('click', () => { setChat(chatEl.classList.contains('collapsed')); fitTicker(); });
window.addEventListener('resize', () => fitTicker());
{ let w = 0; new ResizeObserver(() => requestAnimationFrame(() => { if (chatEl.offsetWidth !== w) { w = chatEl.offsetWidth; fitTicker(); } })).observe(chatEl); }
function restoreChat() {
  let pref = null;
  try { pref = localStorage.getItem(chatKey()); } catch (e) {   }
  setChat(pref === null || pref === '1', true);
}
restoreChat();
phoneMQ.addEventListener('change', () => { restoreChat(); fitTicker(); });
function setHeadline(text, imp) {
  const now = performance.now();
  if (imp < headImp && now - headAt < 1300) return;
  if (imp === headImp && imp < 3 && now - headAt < 700) return;
  callEl.textContent = text; headImp = imp; headAt = now;
}
const CHAT_KEEP = 3;
const readSecs = text => clamp(.9 + .045 * text.length, 2.5, 4.5);
function queueLine(Q, line) {
  Q.push(line);
  while (Q.length > CHAT_KEEP) {
    let k = -1;
    for (let j = 0; j < Q.length; j++) if (!Q[j].keep && (k < 0 || Q[j].imp < Q[k].imp)) k = j;
    Q.splice(k < 0 ? 0 : k, 1);
  }
}
function lineLive(q, R, leader, now) {
  if (q.st == null) return true;
  if (q.st === 'lead') return R.nDone === 0 && leader === q.c.i;
  if (typeof q.st === 'number') return q.c.st === q.st;
  return now - q.at < 4;
}
function homeLine(names, k, max = 3) {
  const all = names.length <= max + 1, shown = all ? names : names.slice(0, max);
  const list = all ? shown.slice(0, -1).join(', ') + (shown.length > 1 ? ' and ' : '') + shown[shown.length - 1]
    : shown.join(', ') + ' and ' + (names.length - max) + ' more';
  return FINISH.fold[k % FINISH.fold.length].replace('{list}', () => list);
}
const FOLD_FROM = 8;
let chatQueue = [], chatNext = 0;
let homeBuf = [], homeT = 0, lastPackCall = -99;
function addLog(text, mine, plain, keep, imp = 1, c = null, st = null) {
  queueLine(chatQueue, { text, mine, keep, imp: imp + (mine ? .5 : 0), c, st, t: plain ? null : race.t, at: performance.now() / 1000 });
}
let winLine = '';
function winnersCall() {
  const k = clamp(platesN || 1, 1, race.chicks.length);
  if (k === 1) { chatQueue = chatQueue.filter(q => q.text !== winLine); addLog(winLine, false, false, true, 5); }
  else {
    const top = race.chicks.map((c, i) => [c.place, i]).filter(([p]) => p >= 1 && p <= k).sort((a, b) => a[0] - b[0]);
    addLog('Winners: ' + top.map(([p, i]) => `${ordinal(p)} ${nameOf(i)}`).join(', ') + '.', false, false, true, 5);
    chatQueue[chatQueue.length - 1].places = top.map(([p, i]) => [p, nameOf(i)]);
  }
  chatQueue[chatQueue.length - 1].win = true;
}
function callOff(text) { chatQueue = []; chatNext = 0; homeBuf = []; addLog(text, false, false, false, 4); }
function dropRaceLines() { chatQueue = chatQueue.filter(q => q.st == null); }
function clearLog() { chatQueue = []; chatNext = 0; homeBuf = []; lastPackCall = -99; logEl.replaceChildren(mkEl('li', ['Nothing has happened yet. Give it a second.'], 'empty')); }
let preN = 0, preK = 0, lastShout = -1, preHold = 0;
function raceDetails() {
  const n = entries.length, m = metresOf(LEN()), d = [];
  d.push(`Up next: ${n} ${n === 1 ? 'silkie' : 'silkies'} over ${fmtFt(m)}, about ${Math.round(secsFor(m))} seconds.`);
  if (raceNo) d.push(`This will be race ${raceNo + 1} of the evening.`);
  if (evenOdds && n > 1) d.push(`Even odds: every silkie has the same 1 in ${n} chance.`);
  if (removeWinner && n > 2) d.push('The winner takes a bow and leaves the field after this one.');
  const last = winners[winners.length - 1];
  if (last) d.push(`Last time out, ${last.name} won in ${last.time.toFixed(2)} seconds.`);
  if (stats.fastest) d.push(`Fastest win on record: ${stats.fastest.a}, ${fmt1(stats.fastest.cps / 2.54)} inches a second.`);
  if (stats.races) d.push(`${stats.races} ${stats.races === 1 ? 'race' : 'races'} run, ${Object.values(stats.chicks).filter(r => r.wins).length} different winners so far.`);
  return d;
}
const fillLine = (text, vals) => text.replace(/\{(\w+)\}/g, (all, k) => Object.prototype.hasOwnProperty.call(vals, k) ? String(vals[k]) : all);
const SHOUTS = ['Give it up for {n}, #{no}!', 'Shout-out to {n}!', '{n} is ready. Probably.', 'Keep an eye on {n}.', '{n} has been practising.',
  'A big cheep for {n}!', '{n} is stretching. Or napping.', 'Nobody tell {n} it is a race.', 'Say hello to {n}, #{no}.', '{n} feels lucky.',
  'Here is {n}, fully fluffed.', 'Wave to {n}!', '{n} is wearing #{no}.'];
function shoutOut(e) {
  const nm = e.name || 'Silkie #' + e.no, r = stats.chicks[statsKey(e)];
  if (r && r.races && Math.random() < .35) {
    if (r.wins) return `${nm}: ${r.wins} ${r.wins === 1 ? 'win' : 'wins'} so far!`;
    if (r.naps > 1) return `${nm} has napped ${r.naps} times mid-race.`;
    return `${nm} wants a first win.`;
  }
  let k; do k = Math.floor(Math.random() * SHOUTS.length); while (k === lastShout && SHOUTS.length > 1);
  lastShout = k;
  return fillLine(SHOUTS[k], { n: nm, no: e.no });
}
function preRaceStart() {
  if (performance.now() - exitSaid < EXIT_HOLD) { preN = 0; preK = 0; preHold = exitSaid + EXIT_HOLD; return; }
  clearLog(); preN = 0; preK = 1; showLine({ text: raceDetails()[0], mine: false, t: null }); preHold = performance.now() + scrollPass();
}
const EXIT_LINES = ['{n} takes a bow and joins the winners\u2019 line. {r}.', '{n} lines up with the other winners. {r}.', 'Off to the winners\u2019 line goes {n}. {r}.'];
const EXIT_HOLD = 4500;
let exitSaid = -1e9, exitN = 0, exitText = '';
function announceExitAct(text) {
  showLine({ text, mine: false, t: null }); exitText = text; exitSaid = Math.max(exitSaid, performance.now() - EXIT_HOLD + 3000);
  if (phase === 'card') preHold = Math.max(preHold, performance.now() + 3000);
  headImp = 0; setHeadline(text, 3);
}
function keepFarewell() { if (performance.now() - exitSaid < EXIT_HOLD) showLine({ text: exitText, mine: false, t: null }); }
function announceExit(name, remain) {
  const text = fillLine(pick(EXIT_LINES, exitN++), { n: name, r: remain === 1 ? '1 silkie remains' : `${remain} silkies remain` });
  const waiting = chatQueue; clearLog(); chatQueue = waiting;
  showLine({ text, mine: false, t: null }); exitSaid = performance.now(); exitText = text;
  headImp = 0; setHeadline(text, 3);
}
function preRaceLine(id) {
  const e = entries.find(x => x.id === id);
  if (!e || phase !== 'card' || performance.now() < preHold) return;
  if (++preN % 4 === 0) { const d = raceDetails(); showLine({ text: d[preK++ % d.length], mine: false, t: null }); }
  else showLine({ text: shoutOut(e), mine: e.id === pickId, t: null });
  preHold = performance.now() + scrollPass();
}
function pumpChat(now) {
  if ((!chatQueue.length && !homeBuf.length) || now < chatNext || (phase === 'racing' && paused)) return;
  let q;
  do q = chatQueue.shift(); while (q && (!lineLive(q, race, leaderI, now / 1000) || (q.fold && !homeBuf.length)));
  if (!q && homeBuf.length) q = { fold: true, mine: false, t: race.t };
  if (!q) return;
  if (q.fold) { q.text = homeLine(homeBuf, callN++, phoneMQ.matches ? 1 : 3); q.t = homeT; homeBuf = []; setHeadline(q.text, 3); }
  showLine(q);
  chatNext = now + Math.max(readSecs(q.text) * 1000, scrollPass());
}
const scrollPass = () => lastLi && lastLi.classList.contains('scrolls') ? 800 + parseFloat(lastLi.style.getPropertyValue('--dur')) * 880 + 700 : 0;
let lastLi = null;
function showLine(q) {
  if (logEl.firstElementChild && logEl.firstElementChild.classList.contains('empty')) logEl.textContent = '';
  const li = document.createElement('li'), mq = document.createElement('span');
  if (q.mine) li.className = 'mine';
  if (q.win) li.classList.add('win');
  if (q.places) li.places = q.places;
  const tm = document.createElement('time'); tm.textContent = q.t == null ? '' : q.t.toFixed(1) + ' s';
  const sp = document.createElement('span'); sp.textContent = q.text;
  mq.className = 'mq'; if (q.t == null) mq.append(sp); else mq.append(tm, sp); li.append(mq);
  logEl.append(li);
  while (logEl.childElementCount > 40) logEl.firstElementChild.remove();
  fitTicker();
  lastLi = li;
}
function fitTicker() {
  const wrap = deskMQ.matches;
  for (const li of logEl.children) {
    const mq = li.firstElementChild;
    if (!mq || !mq.classList.contains('mq')) continue;
    li.classList.remove('scrolls');
    if (wrap) continue;
    const over = li.offsetWidth ? mq.scrollWidth - (li.clientWidth - parseFloat(getComputedStyle(li).paddingLeft) * 2) : 0;
    if (over > 2 && !reduceMotion) {
      li.classList.add('scrolls');
      li.style.setProperty('--shift', -Math.ceil(over + 2) + 'px');
      li.style.setProperty('--dur', Math.max(3, 1.5 + over / 35).toFixed(1) + 's');
    }
  }
  cutLines();
}
function cutLines() {
  const lis = [...logEl.children];
  for (const li of lis) li.classList.remove('cut');
  if (!deskMQ.matches || chatEl.classList.contains('collapsed')) return;
  const limit = chatEl.parentElement === frameEl ? logEl.getBoundingClientRect().bottom + .5 : frameEl.getBoundingClientRect().top - 2;
  const shown = lis.filter(li => li.offsetParent), rects = shown.map(li => li.getBoundingClientRect());
  let cut = false;
  for (let k = shown.length - 2; k >= 0; k--) {
    if (cut || rects[k].bottom > limit) { cut = true; shown[k].classList.add('cut'); }
  }
}
const nameOf = i => entries[i].name || 'Silkie ' + (i + 1);
const PACK_EVERY = 5;
const pick = (arr, k) => arr[k % arr.length];
function emit(type, c, other) {
  if (type === 'shadow' || type === 'treat') {
    if (quiet) return;
    const line = pick(CALLS[type], callN++);
    if (type === 'treat') peep(3600, .08);
    addLog(line, false, false, false, 4); setHeadline(line, 4);
    return;
  }
  const mine = entries[c.i].id === pickId, n = nameOf(c.i), total = entries.length;
  let text, imp, qi = 0;
  if (type === 'finish') {
    const k = callN++;
    if (c.place === 1) { text = pick(FINISH.win, k).replace('{t}', () => c.time.toFixed(2)); imp = 5; peep(3200, .09); setTimeout(() => peep(3900, .12), 110); }
    else if (c.place === total) { text = pick(FINISH.last, k); imp = 3; }
    else if (c.place <= 3) { text = pick(c.place === 2 ? FINISH.second : FINISH.third, k); imp = 4; }
    else if (total > FOLD_FROM) {
      if (!homeBuf.length) homeT = race.t;
      homeBuf.push(n);
      if (!chatQueue.some(q => q.fold)) queueLine(chatQueue, { fold: true, text: '', mine: false, imp: 4.05, st: null, t: race.t, at: performance.now() / 1000 });
      return;
    }
    else { text = pick(FINISH.place, k).replace('{p}', () => ordinal(c.place)); imp = 2; }
    text = text.replaceAll('{n}', () => n);
    if (c.place === 1) winLine = text;
    qi = c.place === 2 ? 4.2 : c.place === 3 ? 4.1 : c.place === total ? 4 : 2;
    if (quiet && c.place !== 1) { addLog(text, mine, false, false, qi); if (c.place === total && total > 1) winnersCall(); return; }
  } else {
    if (quiet) return;
    const arr = CALLS[type];
    text = fillLine(arr[(callN++ + c.i) % arr.length], { n, m: other ? nameOf(other.i) : '' });
    imp = BIG.has(type) ? 2 : 1;
    if (type === ZOOM || type === STARTLE) peep(2700 + hash(c.i) * 900, .07);
    if (imp === 1 && phoneMQ.matches) return;
    if (!mine && !topSet.has(c.i) && (total > 30 || (imp === 1 && total > 12))) {
      if (imp === 1 || race.t - lastPackCall < PACK_EVERY) return;
      lastPackCall = race.t;
    }
  }
  if (type === 'finish') {
    addLog(text, mine, false, c.place === 1, qi);
    if (c.place === 1) chatQueue[chatQueue.length - 1].win = true;
    if (c.place === total && total > 1) winnersCall();
  } else addLog(text, mine, false, false, imp, c, type);
  if (mine) imp += .5;
  setHeadline(text, imp);
}

let actx = null, lastPeep = 0;
function peep(f, d) {
  if (!sound || !actx) return;
  const t = actx.currentTime;
  if (t - lastPeep < .07) return;
  lastPeep = t;
  const o = actx.createOscillator(), a = actx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.35, t + d * .4); o.frequency.exponentialRampToValueAtTime(f * .8, t + d);
  a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(.05, t + .012); a.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(a).connect(actx.destination); o.start(t); o.stop(t + d + .03);
}
