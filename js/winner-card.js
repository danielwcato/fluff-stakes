'use strict';
const SVGNS = 'http://www.w3.org/2000/svg';
let cardStyle = (() => { try { const v = localStorage.getItem('fluff-stakes-card'); return ['a', 'b', 'c'].includes(v) ? v : 'a'; } catch (e) { return 'a'; } })();
let cardData = null, runPending = false;
let seriesUp = null;
const wcEl = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const svgEl = (tag, attrs) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
function cardPortrait(p, size, cls) {
  const cv = document.createElement('canvas');
  drawPortrait(cv, p.v, size, p.wk, p.place === 1);
  if (cls) cv.className = cls;
  if (p.i != null) { cv.dataset.lane = p.i; cv.dataset.place = p.place; }
  return cv;
}
const graphemes = (() => {
  try { const sg = new Intl.Segmenter(undefined, { granularity: 'grapheme' }); return s => Array.from(sg.segment(s), x => x.segment); }
  catch (e) { return s => Array.from(s); }
})();
const JOINED = /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Nko}\p{Script=Mongolian}\p{Script=Adlam}\p{Script=Mandaic}]/u;
function wavy(text, cls) {
  const h = wcEl('h2', cls);
  h.append(wcEl('span', 'sr-only', text));
  let i = 0;
  for (const word of text.split(' ')) {
    const w = wcEl('span', 'wm-word'); w.setAttribute('aria-hidden', 'true');
    for (const ch of JOINED.test(word) ? [word] : graphemes(word)) { const s = wcEl('span', 'wm-l', ch); s.style.animationDelay = (i++ * .06) + 's'; w.append(s); }
    h.append(w, ' ');
  }
  return h;
}
const STAMP_DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), STAMP_TIME = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
function stamp(D) {
  const el = wcEl('div', 'wm-stamp'), at = new Date(D.at || Date.now());
  const date = wcEl('span', 'wm-st-date', STAMP_DATE.format(at)), foot = wcEl('span', 'wm-st-foot', `${STAMP_TIME.format(at)} · Race ${D.race}`);
  date.setAttribute('aria-hidden', 'true'); foot.setAttribute('aria-hidden', 'true');
  el.append(wcEl('span', 'wm-st-word', 'Official'), date, foot);
  return el;
}
const stampInk = new Image();
stampInk.addEventListener('load', () => document.documentElement.classList.add('ink-ok'));
stampInk.src = 'img/stamp-ink.png';
function rosette() {
  const s = svgEl('svg', { viewBox: '0 0 140 170', class: 'wm-rosette-svg', 'aria-hidden': 'true' });
  const tail = (x, rot) => svgEl('path', { d: 'M-13 0 L13 0 L13 70 L0 58 L-13 70 Z', transform: `translate(${x} 92) rotate(${rot})`, fill: '#4f86d6', stroke: '#1c2f5e', 'stroke-width': '2.5', 'stroke-linejoin': 'round' });
  s.append(tail(52, 14), tail(88, -14));
  let d = ''; const N = 18;
  for (let k = 0; k <= N; k++) {
    const a = k / N * Math.PI * 2, b = (k + .5) / N * Math.PI * 2, x = 70 + Math.cos(a) * 58, y = 70 + Math.sin(a) * 58;
    d += k ? ` Q ${(70 + Math.cos(b - Math.PI / N) * 70).toFixed(1)} ${(70 + Math.sin(b - Math.PI / N) * 70).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}` : `M ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  s.append(svgEl('path', { d: d + ' Z', fill: '#f2c14e', stroke: '#1c2f5e', 'stroke-width': '2.5', 'stroke-linejoin': 'round' }));
  s.append(svgEl('circle', { cx: 70, cy: 70, r: 47, fill: '#fff6d8', stroke: '#1c2f5e', 'stroke-width': '2', 'stroke-dasharray': '4 4' }));
  return s;
}
let prizeBook = null;
const WM_PLACE = ['1st', '2nd', '3rd'], WM_METAL = ['gold', 'silver', 'bronze'];
const cardPrizes = race => prizeBook ? prizeBook.won(race) : null;
function prizeTicket(list, k) {
  const t = wcEl('div', 'wm-ticket ' + WM_METAL[k]), stub = wcEl('span', 'wm-stub'), body = wcEl('div', 'wm-items'), MAX = 3;
  stub.append(wcEl('b', null, WM_PLACE[k]), wcEl('small', null, 'prize'));
  for (const p of list.slice(0, list.length > MAX ? MAX - 1 : MAX)) {
    const row = wcEl('span', 'wm-thing'), pic = prizePic(p);
    pic.classList.add('wm-pz');
    row.append(pic, wcEl('span', 'wm-pz-name', p.name || prizeKind(p.kind)));
    body.append(row);
  }
  if (list.length > MAX) body.append(wcEl('span', 'wm-more', `and ${list.length - MAX + 1} more`));
  t.append(stub, body);
  return t;
}
function fitPairs(el) {
  const box = el.querySelector('.wm-hero > .wm-tags');
  if (!box) return;
  const pairs = box.querySelectorAll(':scope > .wm-pair');
  if (!pairs.length) return;
  box.style.removeProperty('--pw');
  const w = Math.max(...[...pairs].map(e => e.offsetWidth));
  if (w > 0) box.style.setProperty('--pw', Math.ceil(w) + 'px');
}
const cardN = () => platesN || 3;
function buildDesign(d, D) {
  D = Object.assign({}, D, { top: D.top.slice(0, cardN()) });
  const [w, s2, s3] = D.top, nodes = [], P = D.top.map((_, k) => D.prizes && D.prizes[k]);
  if (d === 'a') {
    const hero = wcEl('div', 'wm-hero'), ros = wcEl('div', 'wm-rosette');
    ros.append(rosette(), cardPortrait(w, 84, 'wm-dance'));
    const txt = wcEl('div', 'wm-txt');
    const wt = wcEl('p', 'wm-wtime'); wt.append(wcEl('span', 'wm-place', '1st'), wcEl('b', null, w.time));
    const wrow = wcEl('div', 'wm-wrow'); wrow.append(wt, stamp(D));
    txt.append(wcEl('p', 'wm-kicker', `Race ${D.race} · The Fluff Stakes`), wavy(`${w.name} wins!`, 'wm-head'), wrow);
    if (P[0]) { txt.append(prizeTicket(P[0], 0)); hero.classList.add('wm-prized'); }
    txt.append(wcEl('p', 'wm-sub', D.sub));
    const tags = wcEl('div', 'wm-tags');
    [s2, s3].forEach((p, q) => {
      if (!p) return;
      const t = wcEl('div', 'wm-tag ' + (q ? 'bronze' : 'silver')), who = wcEl('span', 'wm-who');
      who.append(wcEl('b', null, p.name), wcEl('small', null, p.time));
      t.append(wcEl('span', 'wm-place', q ? '3rd' : '2nd'), cardPortrait(p, 56, 'wm-hop'), who);
      if (P[q + 1]) { const pair = wcEl('div', 'wm-pair'); pair.append(t, prizeTicket(P[q + 1], q + 1)); tags.append(pair); }
      else tags.append(t);
    });
    hero.append(ros, txt); if (tags.childElementCount) hero.append(tags); else hero.classList.add('wm-solo');
    nodes.push(hero);
    if (D.awards.length) {
      const aw = wcEl('ul', 'wm-badges');
      D.awards.forEach(([k, v], i) => { const li = wcEl('li'); li.style.animationDelay = (.5 + i * .12) + 's'; li.append(wcEl('span', 'wm-dot'), wcEl('span', 'wm-k', k), wcEl('span', 'wm-v', v)); aw.append(li); });
      nodes.push(aw);
    }
  } else if (d === 'b') {
    nodes.push(wavy(`${w.name} wins the Fluff Stakes!`, 'wm-head'), wcEl('p', 'wm-sub', D.sub));
    const pod = wcEl('div', 'wm-podium');
    for (const [p, cls, n] of [[s2, 'silver', '2'], [w, 'gold', '1'], [s3, 'bronze', '3']]) {
      if (!p) continue;
      const col = wcEl('div', 'wm-col ' + cls), stand = wcEl('div', 'wm-stand'), plate = wcEl('div', 'wm-plate');
      stand.append(cardPortrait(p, n === '1' ? 100 : 72, n === '1' ? 'wm-dance' : 'wm-hop'));
      plate.append(wcEl('b', null, p.name), wcEl('small', null, p.time));
      col.append(stand, plate);
      if (P[n - 1]) col.append(prizeTicket(P[n - 1], n - 1));
      col.append(wcEl('div', 'wm-step', n)); pod.append(col);
    }
    pod.append(stamp(D));
    if (D.top.length === 2) pod.classList.add('wm-two');
    nodes.push(pod);
    if (D.awards.length) {
      const aw = wcEl('dl', 'wm-dots');
      D.awards.forEach(([k, v]) => { const r = wcEl('div'); r.append(wcEl('dt', null, k), wcEl('dd', null, v)); aw.append(r); });
      nodes.push(aw);
    }
  } else {
    const grid = wcEl('div', 'wm-print'), snap = wcEl('figure', 'wm-snap'), txt = wcEl('div', 'wm-txt'), ol = wcEl('ol', 'wm-program');
    snap.append(wcEl('span', 'wm-tape'), cardPortrait(w, 110, 'wm-dance'), wcEl('figcaption', null, `${w.name} · ${w.time}`));
    txt.append(wcEl('p', 'wm-kicker', `${D.close ? 'Photo finish' : 'Result'} · race ${D.race}`), wavy(D.close ? `${w.name} by a beak!` : `${w.name} wins it!`, 'wm-head'), wcEl('p', 'wm-sub', D.sub));
    D.top.forEach((p, q) => {
      const li = wcEl('li', ['gold', 'silver', 'bronze'][q]);
      li.append(wcEl('span', 'wm-num', String(q + 1)), cardPortrait(q ? p : Object.assign({}, p, { i: null }), 30, q ? 'wm-hop' : 'wm-dance'),
         wcEl('span', 'wm-name', p.name), wcEl('span', 'wm-lead'), wcEl('span', 'wm-time', p.time));
      ol.append(li);
    });
    txt.append(ol);
    if (P.some(Boolean)) {
      const tix = wcEl('div', 'wm-tix');
      P.forEach((p, k) => { if (p) tix.append(prizeTicket(p, k)); });
      txt.append(tix);
    }
    grid.append(snap, txt, stamp(D)); nodes.push(grid);
    if (D.awards.length) {
      const st = wcEl('ul', 'wm-stickers');
      D.awards.forEach(([k, v], i) => { const li = wcEl('li'); li.style.animationDelay = (.6 + i * .15) + 's'; li.append(wcEl('span', 'wm-k', k), wcEl('span', 'wm-v', v)); st.append(li); });
      nodes.push(st);
    }
  }
  return nodes;
}
const fitNarrow = el => el.classList.toggle('wm-narrow', el.offsetWidth < 960 * ui);
new ResizeObserver(() => { fitNarrow(resultsEl); fitPairs(resultsEl); }).observe(resultsEl);
function showWinnerCard(D) {
  if (!('prizes' in D)) D.prizes = cardPrizes(D.race);
  cardData = D; cardHide.clear();
  renderCard();
}
function renderCard() {
  if (!cardData || seriesUp) return;
  const keep = [...resultsEl.querySelectorAll(':scope > .actions, :scope > .results-close')];
  resultsEl.classList.remove('wm-a', 'wm-b', 'wm-c', 'wm');
  void resultsEl.offsetWidth;
  resultsEl.classList.add('wm', 'wm-' + cardStyle);
  resultsEl.replaceChildren(...buildDesign(cardStyle, cardData), ...keep);
  fitPairs(resultsEl);
  if (runPending) for (const el of resultsEl.querySelectorAll('canvas[data-lane]')) el.classList.add('wm-wait');
  paintPreview();
}

const frameOrigin = () => { const fr = frameEl.getBoundingClientRect(); return [fr.left + frameEl.clientLeft, fr.top + frameEl.clientTop]; };
const padBox = (px, py, sz) => {
  const [ox, oy] = frameOrigin(), tr = canvas.getBoundingClientRect(), w = sz * ui / .84;
  return { x: tr.left - ox + px * ui, y: tr.top - oy + py * ui - w * .45, w };
};
const elBox = el => { const [ox, oy] = frameOrigin(), r = el.getBoundingClientRect(); return { x: r.left - ox + r.width / 2, y: r.top - oy + r.height / 2, w: el.offsetWidth }; };
function fly(el, from, to, delay, done) {
  const ghost = document.createElement('canvas');
  drawPortrait(ghost, el.dataset.v, +el.dataset.sz, el.dataset.w || el.dataset.v, el.dataset.crown === '1');
  delete ghost.dataset.v;
  ghost.className = 'wm-ghost'; ghost.setAttribute('aria-hidden', 'true');
  ghost.style.width = ghost.style.height = to.w + 'px'; ghost.style.left = (to.x - to.w / 2) + 'px'; ghost.style.top = (to.y - to.w / 2) + 'px';
  frameEl.append(ghost);
  const dx = from.x - to.x, dy = from.y - to.y, s0 = clamp(from.w / to.w, .2, 5), face = dx > 0 ? -1 : 1, N = 24;
  const dist = Math.hypot(dx, dy), hops = Math.max(3, Math.round(dist / 90)), lift = Math.min(Math.max(from.w, to.w) * .45, 26), kf = [];
  for (let q = 0; q <= N; q++) {
    const u = q / N, e = u * u * (3 - 2 * u), hop = Math.abs(Math.sin(u * Math.PI * hops)) * lift * (1 - u * .4);
    const sc = s0 + (1 - s0) * e, f = q === N ? 1 : face, tilt = q === N ? 0 : Math.sin(u * Math.PI * hops * 2) * 8;
    kf.push({ transform: `translate(${(dx * (1 - e)).toFixed(1)}px, ${(dy * (1 - e) - hop).toFixed(1)}px) rotate(${tilt.toFixed(1)}deg) scale(${(sc * f).toFixed(3)}, ${sc.toFixed(3)})` });
  }
  const a = ghost.animate(kf, { duration: clamp(dist * 1.6, 900, 1700), delay, easing: 'linear', fill: 'both' });
  a.onfinish = () => { ghost.remove(); done(); };
  return { a, ghost };
}
function runIn() {
  const first = [...resultsEl.querySelectorAll('canvas[data-lane]')];
  for (const el of first) cardHide.add(+el.dataset.lane);
  if (reduceMotion || !first.length) return;
  const show = el => el.classList.remove('wm-wait');
  for (const el of first) { el.classList.add('wm-wait'); cardHide.delete(+el.dataset.lane); }
  runPending = true;
  setTimeout(() => {
    runPending = false;
    const slots = [...resultsEl.querySelectorAll('canvas[data-lane]')];
    if (resultsEl.hidden || phase !== 'finished') { slots.forEach(show); for (const el of slots) cardHide.add(+el.dataset.lane); return; }
    slots.sort((a, b) => a.dataset.place - b.dataset.place).forEach((el, k) => {
      const i = +el.dataset.lane, lp = entries[i] && lastPos.get(entries[i].id), to = elBox(el);
      if (!lp || !to.w || !el.isConnected) { show(el); cardHide.add(i); return; }
      cardHide.add(i);
      const { a, ghost } = fly(el, padBox(...lp), to, k * 220, () => { show(el); el.animate([{ scale: '1.18 .8' }, { scale: '.94 1.08' }, { scale: '1 1' }], { duration: 320, easing: 'ease-out' }); });
      const stop = () => { if (resultsEl.hidden || phase !== 'finished' || !el.isConnected) { a.cancel(); ghost.remove(); show(el); } else if (ghost.isConnected) requestAnimationFrame(stop); };
      requestAnimationFrame(stop);
    });
  }, 720);
}
function cardSpots() {
  const out = new Map();
  if (resultsEl.hidden) return out;
  const tr = canvas.getBoundingClientRect();
  for (const el of resultsEl.querySelectorAll('canvas[data-lane]')) {
    const i = +el.dataset.lane, r = el.getBoundingClientRect(), w = el.offsetWidth;
    if (!cardHide.has(i) || el.classList.contains('wm-wait') || !w) continue;
    out.set(i, [(r.left + r.width / 2 - tr.left) / ui, (r.top + r.height / 2 + w * .45 - tr.top) / ui, w * .84 / ui]);
  }
  return out;
}
function cardSpotsToPaddock() { for (const [i, at] of cardSpots()) if (entries[i]) lastPos.set(entries[i].id, at); }
resultsEl.addEventListener('click', e => {
  if (!e.target.closest('.results-close') || reduceMotion) return;
  const going = [];
  for (const el of resultsEl.querySelectorAll('canvas[data-lane]')) {
    const i = +el.dataset.lane;
    if (cardHide.has(i) && !el.classList.contains('wm-wait') && entries[i] && lastPos.get(entries[i].id)) { going.push([i, el, elBox(el)]); cardBack.add(i); }
  }
  setTimeout(() => {
    for (const [i, el, from] of going) {
      const lp = lastPos.get(entries[i].id);
      if (!lp) { cardBack.delete(i); continue; }
      const { a, ghost } = fly(el, from, padBox(...lp), (+el.dataset.place - 1) * 120, () => cardBack.delete(i));
      const stop = () => { if (phase !== 'finished') { a.cancel(); ghost.remove(); cardBack.delete(i); } else if (ghost.isConnected) requestAnimationFrame(stop); };
      requestAnimationFrame(stop);
    }
  }, 0);
}, true);

function wireAgain() {
  const more = resultsEl.querySelector('#againMore'), am = resultsEl.querySelector('#againMenu');
  if (!more) return;
  const line = am.querySelector('#againLine'), across = am.querySelector('#againAcross');
  more.disabled = entries.length < 2;
  more.addEventListener('click', () => {
    const open = am.hidden;
    if (open) { line.disabled = !canLineUp(); across.disabled = !canLineAcross(); }
    setAgainMenu(open);
    if (open) { const f = [line, across].find(b => !b.disabled); if (f) f.focus(); }
  });
  line.addEventListener('click', () => { setAgainMenu(false); lineUp(); goBtn.focus(); });
  across.addEventListener('click', () => { setAgainMenu(false); lineAcross(); goBtn.focus(); });
}
function setAgainMenu(open) {
  const more = resultsEl.querySelector('#againMore'), am = resultsEl.querySelector('#againMenu');
  if (more) { am.hidden = !open; more.setAttribute('aria-expanded', open); }
}
document.addEventListener('click', e => { const sp = resultsEl.querySelector('.res-split'); if (sp && !sp.contains(e.target)) setAgainMenu(false); });
document.addEventListener('keydown', e => {
  const m = resultsEl.querySelector('#againMenu');
  if (e.key === 'Escape' && m && !m.hidden) { setAgainMenu(false); resultsEl.querySelector('#againMore').focus(); }
});

const cssPx = v => parseFloat(v) || 0;
const fontOf = cs => `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
const cssLen = (s, full) => {
  s = s.trim();
  const m = /^calc\((-?[\d.]+)% ([+-]) ([\d.]+)px\)$/.exec(s);
  if (m) return full * m[1] / 100 + (m[2] === '-' ? -1 : 1) * m[3];
  return s.endsWith('%') ? full * parseFloat(s) / 100 : cssPx(s);
};
function radiiOf(cs, r) {
  return ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(k => {
    const [a, b = a] = cs['border' + k + 'Radius'].split(' ');
    if (!a.endsWith('%') && !b.endsWith('%')) return cssPx(a);
    const x = a.endsWith('%') ? parseFloat(a) / 100 * r.width : cssPx(a), y = b.endsWith('%') ? parseFloat(b) / 100 * r.height : cssPx(b);
    return Math.abs(x - y) < .01 ? x : { x, y };
  });
}
const radiiIn = (rad, d) => rad.map(v => typeof v === 'number' ? Math.max(0, v - d) : { x: Math.max(0, v.x - d), y: Math.max(0, v.y - d) });
function paintBox(g, cs, r) {
  const rad = radiiOf(cs, r), box = () => { g.beginPath(); g.roundRect(r.left, r.top, r.width, r.height, rad); };
  const shadows = cs.boxShadow === 'none' ? [] : cs.boxShadow.split(/,(?![^(]*\))/).map(s => {
    const col = (/rgba?\([^)]*\)|#[0-9a-f]+/i.exec(s) || ['rgba(0,0,0,0)'])[0], n = (s.replace(col, '').match(/-?[\d.]+px/g) || []).map(cssPx);
    return { col, x: n[0] || 0, y: n[1] || 0, spread: n[3] || 0, inset: /\binset\b/.test(s) };
  });
  for (const s of shadows) if (!s.inset) {
    g.fillStyle = s.col; g.beginPath();
    g.roundRect(r.left + s.x - s.spread, r.top + s.y - s.spread, r.width + 2 * s.spread, r.height + 2 * s.spread, rad); g.fill();
  }
  if (!/^rgba\(.*,\s*0\)$|^transparent$/.test(cs.backgroundColor)) { g.fillStyle = cs.backgroundColor; box(); g.fill(); }
  if (cs.backgroundImage.startsWith('repeating-linear-gradient(90deg')) {
    const stops = [];
    for (const m of cs.backgroundImage.matchAll(/(rgba?\([^)]*\))((?:\s+-?[\d.]+px)+)/g)) for (const p of m[2].trim().split(/\s+/)) stops.push([m[1], cssPx(p)]);
    const per = stops.length ? stops[stops.length - 1][1] : 0;
    if (per > 0) {
      g.save(); box(); g.clip();
      for (let x0 = r.left + cssPx(cs.borderLeftWidth) - per; x0 < r.right; x0 += per) for (let k = 0; k + 1 < stops.length; k++) {
        if (stops[k][0] !== stops[k + 1][0]) continue;
        g.fillStyle = stops[k][0]; g.fillRect(x0 + stops[k][1], r.top, stops[k + 1][1] - stops[k][1], r.height);
      }
      g.restore();
    }
  }
  for (const s of shadows) if (s.inset) {
    g.save(); box(); g.clip(); g.fillStyle = s.col; g.beginPath();
    g.rect(r.left, r.top, r.width, r.height); g.rect(r.left + s.x, r.top + s.y, r.width, r.height); g.fill('evenodd'); g.restore();
  }
  const sides = ['Top', 'Right', 'Bottom', 'Left'].map(k => ({ k, w: cssPx(cs['border' + k + 'Width']), st: cs['border' + k + 'Style'], col: cs['border' + k + 'Color'] }))
    .filter(s => s.w > 0 && s.st !== 'none' && s.st !== 'hidden');
  if (!sides.length) return;
  const { w, st, col } = sides[0];
  g.save(); g.strokeStyle = col; g.lineWidth = w;
  if (st === 'dashed') g.setLineDash([w * 2, w * 1.6]);
  if (st === 'dotted') { g.setLineDash([0, w * 2]); g.lineCap = 'round'; }
  g.beginPath();
  if (sides.length === 1) {
    const k = sides[0].k, y = k === 'Top' ? r.top + w / 2 : r.bottom - w / 2, x = k === 'Left' ? r.left + w / 2 : r.right - w / 2;
    if (k === 'Top' || k === 'Bottom') { g.moveTo(r.left, y); g.lineTo(r.right, y); } else { g.moveTo(x, r.top); g.lineTo(x, r.bottom); }
  } else if (sides.length === 2 && sides[0].k === 'Top' && sides[1].k === 'Bottom') {
    g.moveTo(r.left, r.top + w / 2); g.lineTo(r.right, r.top + w / 2); g.moveTo(r.left, r.bottom - w / 2); g.lineTo(r.right, r.bottom - w / 2);
  } else {
    const out = k => sides.some(s => s.k === k) ? 0 : w, L = out('Left'), T = out('Top'), Rt = out('Right'), B = out('Bottom');
    if (L + T + Rt + B) { g.rect(r.left, r.top, r.width, r.height); g.clip(); g.beginPath(); }
    g.roundRect(r.left - L + w / 2, r.top - T + w / 2, r.width + L + Rt - w, r.height + T + B - w, radiiIn(rad, w / 2));
  }
  g.stroke(); g.restore();
}
const ascentOf = (g, cs) => { const m = g.measureText('Hg'); return m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent ?? cssPx(cs.fontSize) * .8; };
const words = (() => {
  try { const sg = new Intl.Segmenter(undefined, { granularity: 'word' }); return s => Array.from(sg.segment(s), x => [x.index, x.segment]); }
  catch (e) { return s => Array.from(s.matchAll(/\S+/g), m => [m.index, m[0]]); }
})();
function paintText(g, node, cs) {
  const s = node.data;
  if (!s.trim()) return;
  g.font = fontOf(cs); g.fillStyle = cs.color; g.textBaseline = 'alphabetic'; g.direction = 'ltr'; g.textAlign = 'left';
  const spaced = cssPx(cs.letterSpacing) !== 0, canSpace = 'letterSpacing' in g;
  if (canSpace) g.letterSpacing = spaced ? cs.letterSpacing : '0px';
  const whole = (!spaced || canSpace) && !/tabular/.test(cs.fontVariantNumeric);
  const up = cs.textTransform === 'uppercase', asc = ascentOf(g, cs), rg = document.createRange();
  const put = (i, t) => {
    rg.setStart(node, i); rg.setEnd(node, i + t.length);
    const rs = [...rg.getClientRects()].filter(b => b.width);
    if (rs.length > 1) return false;
    if (rs.length) g.fillText(up ? t.toUpperCase() : t, rs[0].left, rs[0].top + asc);
    return true;
  };
  for (const [i, w] of words(s)) {
    if (!w.trim() || (whole && put(i, w))) continue;
    let j = i;
    for (const ch of graphemes(w)) { if (ch.trim()) put(j, ch); j += ch.length; }
  }
}
function paintEllipsis(g, el, cs, r) {
  const t = [...el.childNodes].find(n => n.nodeType === 3 && n.data.trim());
  if (!t) return;
  g.font = fontOf(cs); g.fillStyle = cs.color; g.textBaseline = 'alphabetic'; g.direction = 'ltr'; g.textAlign = 'left';
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  const avail = el.clientWidth - cssPx(cs.paddingLeft) - cssPx(cs.paddingRight), gs = graphemes(t.data.trim());
  let txt = gs.join('');
  while (gs.length && g.measureText(txt + '…').width > avail) { gs.pop(); txt = gs.join(''); }
  const rg = document.createRange(); rg.selectNodeContents(t);
  const b = rg.getClientRects()[0];
  g.fillText(txt + '…', r.left + cssPx(cs.borderLeftWidth) + cssPx(cs.paddingLeft), (b ? b.top : r.top) + ascentOf(g, cs));
}
function paintSvg(g, svg, r) {
  const vb = svg.viewBox.baseVal;
  if (!vb || !vb.width) return;
  const s = Math.min(r.width / vb.width, r.height / vb.height);
  g.save(); g.translate(r.left + (r.width - vb.width * s) / 2 - vb.x * s, r.top + (r.height - vb.height * s) / 2 - vb.y * s); g.scale(s, s);
  paintSvgKids(g, svg);
  g.restore();
}
function paintSvgKids(g, parent) {
  for (const n of parent.children) {
    g.save();
    for (const m of (n.getAttribute('transform') || '').matchAll(/(translate|rotate|scale)\(([^)]*)\)/g)) {
      const a = m[2].trim().split(/[\s,]+/).map(Number);
      if (m[1] === 'translate') g.translate(a[0], a[1] || 0);
      else if (m[1] === 'scale') g.scale(a[0], a.length > 1 ? a[1] : a[0]);
      else if (a.length >= 3) { g.translate(a[1], a[2]); g.rotate(a[0] * Math.PI / 180); g.translate(-a[1], -a[2]); }
      else g.rotate(a[0] * Math.PI / 180);
    }
    const tag = n.tagName.toLowerCase(), at = k => n.getAttribute(k), num = k => +(at(k) || 0);
    if (tag === 'g') { paintSvgKids(g, n); g.restore(); continue; }
    let p = null;
    if (tag === 'path') p = new Path2D(at('d'));
    else if (tag === 'circle') { p = new Path2D(); p.arc(num('cx'), num('cy'), num('r'), 0, Math.PI * 2); }
    else if (tag === 'rect') { p = new Path2D(); p.roundRect(num('x'), num('y'), num('width'), num('height'), num('rx')); }
    if (p) {
      const cs = getComputedStyle(n), f = at('fill') || cs.fill, st = at('stroke') || cs.stroke, da = at('stroke-dasharray') || cs.strokeDasharray;
      g.globalAlpha *= cssPx(cs.opacity);
      if (f && f !== 'none') { g.fillStyle = f; g.fill(p); }
      if (st && st !== 'none') {
        g.strokeStyle = st; g.lineWidth = parseFloat(at('stroke-width') || cs.strokeWidth) || 1;
        g.lineJoin = at('stroke-linejoin') || cs.strokeLinejoin || 'miter'; g.lineCap = at('stroke-linecap') || cs.strokeLinecap || 'butt';
        g.setLineDash(da && da !== 'none' ? da.split(/[\s,]+/).map(parseFloat).filter(Number.isFinite) : []); g.stroke(p);
      }
    }
    g.restore();
  }
}
function paintLeader(g, row) {
  const dt = row.querySelector('dt'), dd = row.querySelector('dd'), cs = getComputedStyle(row, '::after'), w = cssPx(cs.borderBottomWidth);
  const t = dd && [...dd.childNodes].find(n => n.nodeType === 3 && n.data.trim());
  if (!dt || !t || !w) return;
  const gap = cssPx(getComputedStyle(row).columnGap), a = dt.getBoundingClientRect(), b = dd.getBoundingClientRect(), rg = document.createRange();
  rg.selectNodeContents(t);
  const dcs = getComputedStyle(dd), x1 = a.right + gap + w, x2 = b.left - gap - w, first = rg.getClientRects()[0];
  if (x2 <= x1 || !first) return;
  g.font = fontOf(dcs);
  const y = first.top + ascentOf(g, dcs) - w / 2;
  g.save(); g.strokeStyle = cs.borderBottomColor; g.lineWidth = w; g.setLineDash([0, w * 2]); g.lineCap = 'round';
  g.beginPath(); g.moveTo(x1, y); g.lineTo(x2, y); g.stroke(); g.restore();
}
function paintInk(g, el, cs, r, turns) {
  const sheet = document.createElement('canvas'); sheet.width = g.canvas.width; sheet.height = g.canvas.height;
  const sg = sheet.getContext('2d');
  sg.setTransform(g.getTransform());
  paintInside(sg, el, cs, r, turns);
  const size = (cs.maskSize || cs.webkitMaskSize || '').split(' ').map(cssPx), pos = (cs.maskPosition || cs.webkitMaskPosition || '').split(' ').map(v => parseFloat(v) / 100);
  const tw = size[0] || 240 * ui, th = size[1] || 150 * ui, px = Number.isFinite(pos[0]) ? pos[0] : .3, py = Number.isFinite(pos[1]) ? pos[1] : .4;
  const pat = sg.createPattern(stampInk, 'repeat');
  pat.setTransform(new DOMMatrix().translate(r.left + (r.width - tw) * px, r.top + (r.height - th) * py).scale(tw / stampInk.naturalWidth, th / stampInk.naturalHeight));
  sg.globalCompositeOperation = 'destination-in'; sg.fillStyle = pat;
  sg.fillRect(r.left, r.top, r.width, r.height);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sheet, 0, 0); g.restore();
}
function paintEl(g, el, turns) {
  const cs = getComputedStyle(el);
  if (cs.display === 'none' || cs.visibility === 'hidden' || el.classList.contains('sr-only')) return;
  const r = el.getBoundingClientRect();
  g.save();
  g.globalAlpha *= cssPx(cs.opacity);
  const t = turns.get(el);
  if (t) {
    const [tx, ty = '0px'] = t.translate === 'none' ? ['0px'] : t.translate.split(' '), [ox, oy] = t.origin.split(' ').map(cssPx);
    g.translate(cssLen(tx, r.width), cssLen(ty, r.height));
    if (t.rotate !== 'none') { g.translate(r.left + ox, r.top + oy); g.rotate(parseFloat(t.rotate) * Math.PI / 180); g.translate(-r.left - ox, -r.top - oy); }
  }
  if (el.classList.contains('wm-stamp') && stampInk.naturalWidth && document.documentElement.classList.contains('ink-ok')) paintInk(g, el, cs, r, turns);
  else paintInside(g, el, cs, r, turns);
  g.restore();
}
function paintInside(g, el, cs, r, turns) {
  g.save();
  const poly = /^polygon\((.*)\)$/.exec(cs.clipPath);
  if (poly) {
    g.beginPath();
    poly[1].split(/,(?![^(]*\))/).forEach((p, i) => {
      const [a, b] = p.trim().split(/\s+(?![^(]*\))/), x = r.left + cssLen(a, r.width), y = r.top + cssLen(b, r.height);
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    });
    g.closePath(); g.clip();
  }
  paintBox(g, cs, r);
  if (el instanceof HTMLCanvasElement) {
    const bw = cssPx(cs.borderTopWidth);
    g.drawImage(el, r.left + bw, r.top + bw, r.width - 2 * bw, r.height - 2 * bw);
  } else if (el instanceof SVGSVGElement) paintSvg(g, el, r);
  else {
    if (cs.overflowX !== 'visible') { g.beginPath(); g.rect(r.left, r.top, r.width, r.height); g.clip(); }
    if (cs.textOverflow === 'ellipsis' && !el.children.length && el.scrollWidth > el.clientWidth + 1) { paintEllipsis(g, el, cs, r); g.restore(); return; }
    const later = [];
    for (const n of el.childNodes) {
      if (n.nodeType === 3) paintText(g, n, cs);
      else if (n.nodeType === 1) { if (cssPx(getComputedStyle(n).zIndex) > 0) later.push(n); else paintEl(g, n, turns); }
    }
    for (const n of later) paintEl(g, n, turns);
    if (el.matches('.wm-dots > div')) paintLeader(g, el);
  }
  g.restore();
}
async function cardImage(D, style) {
  const card = wcEl('div', 'results wm wm-' + style);
  card.replaceChildren(...buildDesign(style, D));
  card.classList.toggle('wm-narrow', resultsEl.classList.contains('wm-narrow'));
  return cardPicture(card, D.at, fitPairs);
}
async function cardPicture(card, at, ready, cap = { side: 3000 }) {
  try { await document.fonts.ready; } catch (e) {   }
  const live = getComputedStyle(resultsEl), host = wcEl('div', 'wm-export');
  host.setAttribute('aria-hidden', 'true'); host.inert = true;
  card.style.width = (resultsEl.offsetWidth || 720 * ui) + 'px'; card.style.padding = live.padding;
  const when = new Date(at || Date.now());
  card.append(wcEl('p', 'wm-when', new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(when)));
  host.append(card); document.body.append(host);
  if (ready) ready(card);
  try {
    for (const cv of card.querySelectorAll('canvas[data-v]')) drawPortrait(cv, cv.dataset.v, +cv.dataset.sz * 2, cv.dataset.w, cv.dataset.crown === '1');
    const turns = new Map();
    for (const el of [card, ...card.querySelectorAll('*')]) {
      const cs = getComputedStyle(el);
      if (cs.rotate !== 'none' || cs.translate !== 'none') turns.set(el, { rotate: cs.rotate, translate: cs.translate, origin: cs.transformOrigin });
    }
    host.classList.add('wm-flat');
    const R = card.getBoundingClientRect(), cv = document.createElement('canvas');
    const k = Math.min(3, Math.max(2, window.devicePixelRatio || 1), cap.side / Math.max(R.width, R.height, 1), cap.area ? Math.sqrt(cap.area / Math.max(R.width * R.height, 1)) : 3);
    cv.width = Math.ceil(R.width * k); cv.height = Math.ceil(R.height * k);
    const g = cv.getContext('2d');
    g.scale(k, k); g.translate(-R.left, -R.top);
    paintEl(g, card, turns);
    return await new Promise(res => cv.toBlob(res, 'image/png'));
  } finally { host.remove(); }
}
const fileSafe = (s, dflt) => (s || dflt).normalize('NFC').replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 40) || dflt;
async function saveCard(btn) {
  const D = cardData, style = cardStyle;
  if (!D) return;
  await savePicture(btn, () => cardImage(D, style), `fluff-stakes-race-${D.race}-${fileSafe(D.top[0].name, 'winner')}.png`, `${D.top[0].name} wins the Fluff Stakes`);
}
async function savePicture(btn, make, name, title) {
  if (btn.disabled) return;
  const kids = [...btn.childNodes];
  let failed = false;
  btn.disabled = true;
  try {
    const blob = await make();
    if (!blob) { failed = true; return; }
    const file = new File([blob], name, { type: 'image/png' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title }); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'), url = URL.createObjectURL(blob);
    a.href = url; a.download = name; a.hidden = true; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  } catch (e) {
    failed = true; console.error('Save card failed', e);
  } finally {
    if (!failed) btn.disabled = false;
    else { btn.textContent = 'Could not save'; btn.classList.add('says'); setTimeout(() => { btn.replaceChildren(...kids); btn.classList.remove('says'); btn.disabled = false; }, 2500); }
  }
}
function wireSave() {
  const b = resultsEl.querySelector('#saveCard');
  if (!b) return;
  b.hidden = !cardData;
  b.addEventListener('click', () => saveCard(b));
}

function previewData() {
  if (cardData) return cardData;
  const pick = entries.slice(0, 3);
  if (!pick.length) return null;
  const t = [31.2, 32.85, 34.1], top = pick.map((e, q) => ({ place: q + 1, name: e.name || 'Silkie ' + (q + 1), time: t[q].toFixed(2) + ' s', v: e.variety, wk: wearKey(e) }));
  const n = top[0].name, m = top[1] ? top[1].name : n;
  const prizes = prizeBook ? prizeBook.next() : null;
  return { top, close: false, race: raceNo + 1, sub: `${t[0].toFixed(2)} seconds over ${fmtFt(distM)}.`, prizes,
    awards: [['Most time standing around', `${m}, 9.4 s`], ['Most easily distracted', `${n}, 6 interruptions`], ['Longest detour', `${m}, 7 inches the wrong way`], ['Most zoomies', `${n}, 2`], ['Bug hunter', `${m}, 3 bugs chased`], ['Mealworm magnet', `${n}, 2 trips to the mealworms`]] };
}
const afterPreview = [];
function paintPreview() { paintCardPreview(); for (const f of afterPreview) f(); }
function paintCardPreview() {
  const box = $('#cardPreview'), inner = box.firstElementChild;
  if (!box.offsetWidth) return;
  const D = previewData();
  if (!D) { inner.replaceChildren(); box.style.height = '0px'; return; }
  const acts = wcEl('div', 'actions'), sp = wcEl('span', 'split'), arrow = wcEl('span', 'btn primary split-more'), chev = svgEl('svg', { viewBox: '0 0 12 12' });
  chev.append(svgEl('path', { d: 'M3 7.5l3-3 3 3', stroke: 'currentColor', 'stroke-width': '1.8', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  arrow.append(chev); sp.append(wcEl('span', 'btn primary preview-again', 'Race again?'), arrow);
  const mid = wcEl('span', 'res-mid'), side = wcEl('span', 'res-side'), tpl = $('#tpl-results-actions').content;
  mid.append(sp, wcEl('span', 'res-or', 'or'), wcEl('span', 'btn danger', 'End Game?'));
  for (const id of ['replay', 'saveCard']) { const b = wcEl('span', 'btn icon-btn'); b.append(tpl.querySelector(`#${id} svg`).cloneNode(true)); side.append(b); }
  acts.append(mid, side);
  inner.className = 'results wm wm-narrow wm-' + cardStyle;
  inner.replaceChildren(...buildDesign(cardStyle, D), acts);
  fitPairs(inner);
  fitPreview();
}
function fitPreview() {
  const box = $('#cardPreview'), inner = box.firstElementChild;
  if (!box.offsetWidth || !inner.offsetWidth) return;
  const k = box.clientWidth / inner.offsetWidth;
  inner.style.transform = `scale(${k})`;
  box.style.height = Math.ceil(inner.offsetHeight * k) + 'px';
}
function setCard(d) {
  cardStyle = d;
  try { localStorage.setItem('fluff-stakes-card', d); } catch (e) {   }
  for (const x of document.querySelectorAll('[data-wc]')) x.classList.toggle('on', x.dataset.wc === d);
  if (cardData && !resultsEl.hidden && !seriesUp) renderCard(); else paintPreview();
}
const WC_ORDER = ['a', 'b', 'c'];
for (const b of document.querySelectorAll('[data-wc-step]')) b.addEventListener('click', () => {
  const i = WC_ORDER.indexOf(cardStyle), n = WC_ORDER.length;
  setCard(WC_ORDER[(i + +b.dataset.wcStep + n) % n]);
});
initPadDrop($('.card-stage'), {
  build: (drop, opt) => { for (const x of document.querySelectorAll('.card-stage .pad-name > [data-wc]')) drop.append(opt(x.textContent, x.dataset.wc)); },
  cur: () => cardStyle,
  pick: setCard,
});
function cardShowChanged() {
  if (!cardData || resultsEl.hidden || seriesUp) { paintPreview(); return; }
  renderCard();
  if (runPending) return;
  const now = new Set([...resultsEl.querySelectorAll('canvas[data-lane]')].map(el => +el.dataset.lane));
  for (const i of [...cardHide]) if (!now.has(i)) cardHide.delete(i);
  for (const i of now) cardHide.add(i);
}
setCard(cardStyle);
{
  const box = $('#cardPreview');
  let lastW = 0;
  new ResizeObserver(() => {
    const w = box.clientWidth;
    if (!w || w === lastW) return;
    const first = !lastW; lastW = w;
    if (first) paintPreview(); else fitPreview();
  }).observe(box);
}
