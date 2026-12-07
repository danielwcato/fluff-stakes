'use strict';
const SC_KEY = w => w.no != null ? 'n' + w.no : 'k' + w.name + '|' + (w.variety || w.v);
const scSame = (e, s) => s.no != null ? e.no === s.no : e.name === s.name && e.variety === s.v;
function seriesData() {
  const by = new Map(), stops = [];
  for (const w of winners) {
    const k = SC_KEY(w);
    if (!by.has(k)) by.set(k, { key: k, name: w.name, v: w.variety, wk: w.wk || w.variety, no: w.no });
    stops.push({ s: by.get(k), race: w.race, time: w.time, first: stops.every(x => x.s.key !== k) });
  }
  stops.sort((a, b) => a.race - b.race);
  let fast = null;
  for (const w of winners) if (Number.isFinite(w.time) && (!fast || w.time < fast.time)) fast = w;
  const last = winners[winners.length - 1];
  return { stops, list: [...by.values()], prizes: prizeBook ? prizeBook.given() : [], races: raceNo, at: Date.now(),
    fast: fast ? fast.race : null, fastText: fast ? `${fast.name}, ${fast.time.toFixed(2)} s in race ${fast.race}` : '', last: last ? SC_KEY(last) : null };
}

const SC_INK = [28, 47, 94];
const scRgb = c => { const t = wcEl('span'); t.style.color = c; document.body.append(t); const m = getComputedStyle(t).color.match(/[\d.]+/g).map(Number); t.remove(); return m; };
const scLum = ([r, g, b]) => { const f = x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
function seriesLabel(race, key) {
  const V = variety(key), bg = V.bands ? V.bands[(Math.imul(race, 2654435761) >>> 0) % V.bands.length] : V.body;
  const el = wcEl('span', 'sc-flag', `Race ${race}`), L = scLum(scRgb(bg));
  el.style.background = bg;
  el.style.color = (L + .05) / (scLum(SC_INK) + .05) >= 1.05 / (L + .05) ? '#1c2f5e' : '#fff';
  return el;
}
function seriesStamp(D) {
  const el = wcEl('div', 'wm-stamp'), n = D.list.length;
  const date = wcEl('span', 'wm-st-date', STAMP_DATE.format(new Date(D.at))), foot = wcEl('span', 'wm-st-foot', `${D.races} ${D.races === 1 ? 'race' : 'races'} · ${n} ${n === 1 ? 'winner' : 'winners'}`);
  date.setAttribute('aria-hidden', 'true'); foot.setAttribute('aria-hidden', 'true');
  el.append(wcEl('span', 'wm-st-word', 'Final'), date, foot);
  return el;
}
function seriesTrophy() {
  const s = svgEl('svg', { viewBox: '0 0 120 128', class: 'sc-cup', 'aria-hidden': 'true' }), I = '#1c2f5e', G = '#f2c14e';
  for (const d of ['M32 26 C8 26 6 60 38 64', 'M88 26 C112 26 114 60 82 64']) {
    s.append(svgEl('path', { d, fill: 'none', stroke: I, 'stroke-width': '10', 'stroke-linecap': 'round' }), svgEl('path', { d, fill: 'none', stroke: G, 'stroke-width': '4.5', 'stroke-linecap': 'round' }));
  }
  s.append(svgEl('rect', { x: 50, y: 76, width: 20, height: 22, rx: 3, fill: G, stroke: I, 'stroke-width': '3' }));
  s.append(svgEl('path', { d: 'M26 12 H94 V38 C94 66 78 82 60 82 C42 82 26 66 26 38 Z', fill: G, stroke: I, 'stroke-width': '3.5', 'stroke-linejoin': 'round' }));
  s.append(svgEl('path', { d: 'M38 22 V40 C38 54 44 62 50 67', fill: 'none', stroke: '#fff6d8', 'stroke-width': '4.5', 'stroke-linecap': 'round' }));
  let d = '';
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 6 : 14; d += (k ? ' L' : 'M') + (64 + Math.cos(a) * r).toFixed(1) + ' ' + (42 + Math.sin(a) * r).toFixed(1); }
  s.append(svgEl('path', { d: d + ' Z', fill: '#fff6d8', stroke: I, 'stroke-width': '2', 'stroke-linejoin': 'round' }));
  s.append(svgEl('rect', { x: 34, y: 96, width: 52, height: 13, rx: 3, fill: '#a86a3a', stroke: I, 'stroke-width': '3' }));
  s.append(svgEl('rect', { x: 26, y: 108, width: 68, height: 15, rx: 3, fill: '#7a4a26', stroke: I, 'stroke-width': '3' }));
  return s;
}
function seriesPrize(t, who) {
  const row = wcEl('span', 'sc-pz'), pic = prizePic(t), name = wcEl('span', 'sc-pz-name', t.name || prizeKind(t.kind));
  pic.classList.add('sc-pz-ico');
  if (who) name.append(' ', wcEl('span', 'sc-by', who));
  row.append(pic, name);
  return row;
}
function buildSeries(D) {
  const head = wcEl('div', 'sc-head'), txt = wcEl('div', 'sc-txt'), n = D.list.length;
  txt.append(wcEl('p', 'wm-kicker', 'The Fluff Stakes · Series over'), wavy('Race by race', 'wm-head'),
    wcEl('p', 'wm-sub', `${D.races} ${D.races === 1 ? 'race' : 'races'}, ${n} ${n === 1 ? 'winner' : 'winners'}.` + (D.fastText ? ` Fastest win: ${D.fastText}.` : '')));
  head.append(txt, seriesStamp(D));
  const trail = wcEl('ol', 'sc-trail');
  if (D.prizes.length) trail.classList.add('prized');
  D.stops.forEach((x, k) => {
    const li = wcEl('li', 'sc-stop' + (x.race === D.fast ? ' fast' : '') + (k === 0 ? ' start' : ''));
    const pic = cardPortrait({ v: x.s.v, wk: x.s.wk, place: 1 }, 56, 'sc-seat');
    if (x.first) pic.dataset.key = x.s.key;
    li.append(wcEl('span', 'sc-road'), seriesLabel(x.race, x.s.v), pic, wcEl('span', 'sc-mound'), wcEl('b', 'sc-name', x.s.name),
      wcEl('span', 'sc-time', Number.isFinite(x.time) ? x.time.toFixed(2) + ' s' : ''));
    const pr = D.prizes.find(r => r.race === x.race);
    if (pr) {
      const ol = wcEl('ul', 'sc-stop-pz');
      for (const p of pr.places) {
        const row = wcEl('li'), things = wcEl('span', 'sc-things');
        p.things.forEach((t, j) => things.append(seriesPrize(t, j === 0 && p.place ? p.who.name : '')));
        row.append(wcEl('small', 'sc-at ' + WM_METAL[p.place], WM_PLACE[p.place]), things);
        ol.append(row);
      }
      li.append(ol);
    }
    trail.append(li);
  });
  const end = wcEl('li', 'sc-stop end' + (D.stops.length ? '' : ' start'));
  end.append(wcEl('span', 'sc-road'), seriesTrophy(), wcEl('b', 'sc-name', 'Series over'));
  trail.append(end);
  return [head, trail];
}
function seriesButtons() {
  const acts = wcEl('div', 'actions'), mid = wcEl('div', 'res-mid'), side = wcEl('div', 'res-side'), tpl = $('#tpl-results-actions').content;
  const split = wcEl('div', 'split sc-new'), go = wcEl('button', 'btn primary', 'New series'), more = wcEl('button', 'btn primary split-more');
  const menu = wcEl('div', 'split-menu'), keep = wcEl('button', null, 'New series, keep stats'), save = wcEl('button', 'btn icon-btn');
  go.type = more.type = keep.type = save.type = 'button';
  go.id = 'seriesNew'; more.id = 'seriesNewMore'; menu.id = 'seriesMenu'; keep.id = 'seriesNewKeep'; save.id = 'seriesSave';
  go.title = 'Start over with the same silkies: winners come back, the winners list clears, races count from 1, and the all-time Stats are wiped (asks first)';
  more.setAttribute('aria-label', 'More ways to start over'); more.setAttribute('aria-haspopup', 'menu'); more.setAttribute('aria-expanded', 'false'); more.setAttribute('aria-controls', 'seriesMenu');
  more.append(tpl.querySelector('#againMore svg').cloneNode(true));
  menu.setAttribute('role', 'menu'); menu.hidden = true;
  keep.setAttribute('role', 'menuitem');
  keep.append(wcEl('small', null, 'Winners come back and races count from 1; the Stats tab keeps its totals'));
  menu.append(keep); split.append(go, more, menu);
  save.setAttribute('aria-label', 'Save card'); save.title = 'Save this card as a picture';
  save.append(tpl.querySelector('#saveCard svg').cloneNode(true));
  mid.append(split); side.append(save); acts.append(mid, side);
  const open = o => { menu.hidden = !o; more.setAttribute('aria-expanded', o); };
  more.addEventListener('click', () => { open(menu.hidden); if (!menu.hidden) keep.focus(); });
  menu.addEventListener('keydown', e => { if (e.key === 'Escape') { open(false); more.focus(); } });
  split.addEventListener('focusout', e => { if (!split.contains(e.relatedTarget)) open(false); });
  askTwice(go, 'New series', 'Really start a new series?', () => seriesNew(false));
  keep.addEventListener('click', () => { open(false); seriesNew(true); });
  save.addEventListener('click', () => { const D = seriesUp && seriesUp.D; if (D) savePicture(save, () => seriesImage(D), `fluff-stakes-series-${D.races}-races.png`, 'The Fluff Stakes: series results'); });
  return acts;
}
async function seriesImage(D) {
  const card = wcEl('div', 'results wm sc');
  card.replaceChildren(...buildSeries(D));
  return cardPicture(card, D.at, c => {
    const tr = c.querySelector('.sc-trail');
    if (tr && tr.scrollWidth > tr.clientWidth + 1) c.style.width = (c.offsetWidth + tr.scrollWidth - tr.clientWidth) + 'px';
  }, SC_PIC);
}
const SC_PIC = { side: 32000, area: 12e6 };

function wireEnd() {
  const b = resultsEl.querySelector('#endGame');
  if (b) b.addEventListener('click', openSeries);
}
function seriesInSight(el, to) {
  const [ox, oy] = frameOrigin(), r = resultsEl.getBoundingClientRect(), tr = el.closest('.sc-trail');
  let L = r.left, R = r.right;
  if (tr && tr.scrollWidth > tr.clientWidth + 1) { const q = tr.getBoundingClientRect(); L = Math.max(L, q.left); R = Math.min(R, q.right); }
  const h = to.w / 2;
  return { x: Math.min(Math.max(to.x, L - ox + h), R - ox - h), y: Math.min(Math.max(to.y, r.top - oy + h), r.bottom - oy - h), w: to.w };
}
function seriesFly(el, from, to, delay, done, alive) {
  const { a, ghost } = fly(el, from, to, delay, done);
  const stop = () => { if (phase !== 'finished' || (alive && !alive())) { a.cancel(); ghost.remove(); done(); } else if (ghost.isConnected) requestAnimationFrame(stop); };
  requestAnimationFrame(stop);
}
function openSeries() {
  if (seriesUp || phase !== 'finished' || resultsEl.hidden) return;
  const D = seriesData();
  const spots = new Map([...resultsEl.querySelectorAll('canvas[data-lane]')].map(c => [+c.dataset.lane, c]));
  const L = benched.length ? lineSeats(lineList()) : null, onLine = new Map(L ? L.seats.map(st => [st.e.id, padBox(st.x, st.y, L.P)]) : []);
  const sign = L ? padBox(L.sx, L.y, L.P) : null, starts = new Map();
  for (const s of D.list) {
    const i = entries.findIndex(e => scSame(e, s));
    if (i >= 0) {
      const spot = spots.get(i), lp = lastPos.get(entries[i].id);
      starts.set(s.key, { lane: i, from: spot && !spot.classList.contains('wm-wait') ? elBox(spot) : lp ? padBox(...lp) : null });
    } else {
      const b = benched.find(e => scSame(e, s));
      if (b) starts.set(s.key, { line: b.id, from: onLine.get(b.id) || sign });
    }
  }
  for (const [i, c] of spots) {
    if (D.list.some(s => starts.get(s.key) && starts.get(s.key).lane === i)) continue;
    const lp = entries[i] && lastPos.get(entries[i].id);
    cardHide.delete(i);
    if (!lp || reduceMotion || c.classList.contains('wm-wait')) continue;
    cardBack.add(i);
    seriesFly(c, elBox(c), padBox(...lp), 0, () => cardBack.delete(i));
  }
  const close = resultsEl.querySelector(':scope > .results-close');
  seriesUp = { D, seats: [] };
  resultsEl.classList.remove('wm-a', 'wm-b', 'wm-c', 'wm');
  void resultsEl.offsetWidth;
  resultsEl.classList.add('wm', 'sc');
  resultsEl.replaceChildren(...buildSeries(D), seriesButtons(), close);
  resultsEl.scrollTop = 0;
  const tr = resultsEl.querySelector('.sc-trail'), fade = () => { tr.classList.toggle('more-r', tr.scrollLeft + tr.clientWidth < tr.scrollWidth - 2); tr.classList.toggle('more-l', tr.scrollLeft > 2); };
  tr.addEventListener('scroll', fade, { passive: true });
  seriesUp.watch = new ResizeObserver(fade); seriesUp.watch.observe(tr);
  for (const el of resultsEl.querySelectorAll('canvas[data-key]')) {
    const st = starts.get(el.dataset.key);
    if (!st) continue;
    seriesUp.seats.push(Object.assign({ el }, st));
    if (reduceMotion) { if (st.line != null) lineAway.add(st.line); else cardHide.add(st.lane); }
    else el.classList.add('wm-wait');
  }
  resultsEl.querySelector('#seriesNew').focus({ preventScroll: true });
  if (reduceMotion) return;
  const up = seriesUp;
  setTimeout(() => {
    if (seriesUp !== up) return;
    const order = up.seats.filter(st => st.el.dataset.key === D.last).concat(up.seats.filter(st => st.el.dataset.key !== D.last));
    const gap = Math.max(60, Math.min(220, 2400 / Math.max(1, order.length)));
    order.forEach((st, k) => {
      const show = () => { st.el.classList.remove('wm-wait'); if (seriesUp === up) st.el.animate([{ scale: '1.18 .8' }, { scale: '.94 1.08' }, { scale: '1 1' }], { duration: 320, easing: 'ease-out' }); };
      if (st.line != null) lineAway.add(st.line); else cardHide.add(st.lane);
      const to = elBox(st.el);
      if (!st.from || !to.w || !st.el.isConnected) { show(); return; }
      seriesFly(st.el, st.from, seriesInSight(st.el, to), k * gap, show, () => seriesUp === up);
    });
  }, 720);
}
function seriesHome() {
  const up = seriesUp;
  seriesUp = null;
  if (up.watch) up.watch.disconnect();
  const froms = up.seats.map(st => st.el.isConnected && !st.el.classList.contains('wm-wait') ? seriesInSight(st.el, elBox(st.el)) : null);
  resultsEl.classList.remove('sc');
  const L = benched.length ? lineSeats(lineList()) : null, onLine = new Map(L ? L.seats.map(st => [st.e.id, padBox(st.x, st.y, L.P)]) : []);
  up.seats.forEach((st, k) => {
    const from = froms[k];
    if (st.line != null) {
      const to = onLine.get(st.line);
      if (!from || !to || reduceMotion) { lineAway.delete(st.line); return; }
      seriesFly(st.el, from, to, k * 60, () => lineAway.delete(st.line));
    } else {
      const i = st.lane, lp = entries[i] && lastPos.get(entries[i].id);
      cardHide.delete(i);
      if (!from || !lp || reduceMotion) return;
      cardBack.add(i);
      seriesFly(st.el, from, padBox(...lp), k * 60, () => cardBack.delete(i));
    }
  });
  return up;
}
function seriesNew(keepStats) {
  if (!seriesUp || phase !== 'finished') return;
  resultsEl.hidden = true;
  newSeries(keepStats);
  goBtn.focus();
}
function wireSeries() {
  resultsEl.addEventListener('click', e => { if (seriesUp && e.target.closest('.results-close')) seriesHome(); }, true);
  new MutationObserver(() => {
    if (!resultsEl.hidden || !seriesUp) return;
    const up = seriesUp;
    seriesUp = null;
    if (up.watch) up.watch.disconnect();
    resultsEl.classList.remove('sc');
    for (const st of up.seats) if (st.line != null) lineAway.delete(st.line);
  }).observe(resultsEl, { attributes: true, attributeFilter: ['hidden'] });
}
