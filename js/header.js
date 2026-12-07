'use strict';
const BAND_V = ['a', 'b', 'c'];
const HDR_KEY = 'fluff-stakes-header', HDR_NAMES = { a: 'Fence signs', b: 'County fair', c: 'Scoreboard' };
const BAND_STATUS = { card: 'Up next', herd: 'Up next', countdown: 'Get set', racing: 'Racing', finished: 'Finished' };
let mkV = 'c';
try { const v = localStorage.getItem(HDR_KEY); if (BAND_V.includes(v)) mkV = v; } catch (e) {   }
document.documentElement.dataset.band = mkV;
const hdrEl = $('#band');
function bandHeight() { applyTier(); return hdrEl.offsetHeight / (typeof ui === 'number' ? ui : 1); }

const CALL_MIN = 300;
const sideMQ = matchMedia('(max-height: 520px)');
function tierTokens(w) {
  const t = [];
  if (w <= 700) t.push('phone');
  if (w <= 400) t.push('small');
  if (w <= 359) t.push('tiny');
  if (w > 700) {
    if (sideMQ.matches) t.push('side');
    if (w <= 1250) t.push('t1250');
    if (w <= 1000) t.push('compact'); else if (w <= 1250) t.push('narrow');
    if (w > 1000 && !sideMQ.matches) t.push('b1001');
    if (w > 1250 && !sideMQ.matches) t.push('roomy');
  }
  return t.join(' ');
}
let tierSig = '', fitKey = '', boardDirty = true;
function callWidth() {
  const ol = hdrEl.querySelector('.mk-lines'); if (!ol) return 1e9;
  return ol.getBoundingClientRect().width / (typeof ui === 'number' ? ui : 1);
}
function applyTier(force) {
  const u = typeof ui === 'number' ? ui : 1, px = hdrEl.getBoundingClientRect().width, w = px / u;
  const sig = px + '|' + u + '|' + sideMQ.matches + '|' + mkV + '|' + fitKey;
  if (!force && sig === tierSig) return;
  tierSig = sig; boardDirty = true;
  delete hdrEl.dataset.room;
  if (w <= 700) { hdrEl.dataset.t = tierTokens(w); return; }
  const list = [w]; if (w > 1250) list.push(1250); if (w > 1000) list.push(1000); if (!sideMQ.matches) list.push(700);
  for (const ew of list) {
    if (ew <= 700) { hdrEl.dataset.t = tierTokens(ew) + ' wide2'; delete hdrEl.dataset.room; return; }
    for (const room of ['', 'stack']) {
      hdrEl.dataset.t = tierTokens(ew); if (room) hdrEl.dataset.room = room; else delete hdrEl.dataset.room;
      if (callWidth() >= CALL_MIN) return;
    }
  }
}
let roomQueued = false;
const roomRO = new ResizeObserver(() => { if (roomQueued) return; roomQueued = true; requestAnimationFrame(() => { roomQueued = false; applyTier(true); }); });
if (document.fonts) document.fonts.ready.then(() => applyTier(true));

const CORNER_KEY = 'fluff-stakes-corner';
let corner = 'bl';
try { const c = localStorage.getItem(CORNER_KEY); if (c && /^[tb][lr]$/.test(c)) corner = 'b' + c[1]; } catch (e) {   }
const barSmallMQ = matchMedia('(max-width: 700px), (max-height: 520px)');
const barCorner = () => barSmallMQ.matches ? '' : corner;
{ const c = barCorner(); if (c) { document.documentElement.dataset.corner = c; document.documentElement.dataset.menu = c[1]; } }

const mkN = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const mkSvg = (tag, attrs) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const hk = (el, key) => { el.dataset.k = key; return el; };
const title = () => { const h = mkN('div', 'mk-title'); h.append(mkN('h1', null, 'The Fluff Stakes')); const c = mkN('p', 'mk-credit', 'brought to you by '); const a = mkN('button', 'mk-about'); a.type = 'button'; a.title = 'About The Fluff Stakes'; a.append(mkN('b', null, 'Cato’s Folly')); a.addEventListener('click', () => openAbout()); c.append(a); h.append(c); return h; };
const callList = () => hk(mkN('ol', 'mk-lines'), 'lines');
const hdrPips = () => hk(mkN('div', 'mk-pips'), 'pips');
const fieldLine = () => { const f = mkN('div', 'mk-field'); for (const [key, l] of [['started', 'started'], ['now', 'in'], ['left', 'left']]) { const s = mkN('span', 'mk-f-' + key); s.append(hk(mkN('b'), key), ' ' + l); f.append(s); } return f; };
const prog = () => { const p = mkN('div', 'mk-prog'); p.append(hk(mkN('i'), 'progFill'), hk(mkN('u'), 'progDot')); return p; };
function winBoard() {
  const b = mkN('div', 'wb'), head = mkN('div', 'wb-head'), title = mkN('div', 'wb-title');
  const crown = mkSvg('svg', { viewBox: '0 0 20 14', class: 'wb-crown', 'aria-hidden': 'true' });
  crown.append(mkSvg('path', { d: 'M2 12 1 3l5 4 4-6 4 6 5-4-1 9z' }));
  const badge = mkN('div', 'wb-badge'); badge.append(crown, hk(mkN('b', 'wb-count'), 'left'), mkN('small', 'wb-won', 'won'));
  title.append(mkN('small', null, 'The field'));
  const figs = mkN('div', 'wb-figs'), racing = mkN('span'), started = mkN('span');
  racing.append(hk(mkN('b'), 'now'), ' still racing'); started.append(hk(mkN('b'), 'started'), ' started');
  figs.append(racing, mkN('i', 'wb-dot', '·'), started);
  head.append(title, figs);
  b.append(head, badge, hk(mkN('div', 'mk-pips'), 'pips'));
  return b;
}

const BUILD = {
  a() {
    const sign = mkN('div', 'a-sign'); sign.append(title()); sign.append(mkN('span', 'a-post a-post-l'), mkN('span', 'a-post a-post-r'));
    const board = mkN('div', 'a-chalk');
    const head = mkN('div', 'a-chalk-head'); head.append(mkN('span', null, 'Race call'));
    board.append(head, callList(), mkN('span', 'a-post a-post-l'), mkN('span', 'a-post a-post-r'));
    const tote = mkN('div', 'a-tote');
    const race = mkN('div', 'a-cell a-race'); race.append(mkN('small', null, 'Race'), hk(mkN('b'), 'race'), hk(mkN('i'), 'status'));
    const tm = mkN('div', 'a-cell a-time'); tm.append(mkN('small', null, 'Time'), hk(mkN('b'), 'time'), hk(mkN('i'), 'timeSub'));
    const go = mkN('div', 'a-cell a-go'); go.append(mkN('small', null, 'To go'), hk(mkN('b'), 'togo'), hk(mkN('i'), 'lead'));
    const fld = mkN('div', 'a-cell a-fld'); fld.append(fieldLine(), hdrPips(), winBoard());
    const inner = mkN('div', 'a-tote-in'); inner.append(race, tm, go, fld);
    tote.append(inner, mkN('span', 'a-post a-post-l'), mkN('span', 'a-post a-post-r'));
    return [sign, board, tote];
  },
  b() {
    const bunt = mkN('div', 'b-bunting'); bunt.append(mkSvg('svg', { 'aria-hidden': 'true' }));
    const end = side => { const e = mkN('span', 'b-end b-end-' + side), v = mkSvg('svg', { viewBox: '0 0 40 60', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
      v.append(mkSvg('polygon', { points: side === 'l' ? '0,0 40,0 40,60 0,60 13,30' : '0,0 40,0 27,30 40,60 0,60' })); e.append(v); return e; };
    const rib = mkN('div', 'b-ribbon'); rib.append(end('l'), end('r'), title());
    const card = mkN('div', 'b-card');
    const head = mkN('div', 'b-card-head'); head.append(mkMegaphone(), mkN('span', null, 'Race call'));
    card.append(mkN('span', 'b-peg b-peg-l'), mkN('span', 'b-peg b-peg-r'), head, callList());
    const prize = mkN('div', 'b-prize');
    const ros = mkN('div', 'b-rosette'); ros.append(mkRosette()); const rt = mkN('div', 'b-ros-txt'); rt.append(mkN('small', null, 'Race'), hk(mkN('b'), 'race'), hk(mkN('i'), 'status')); ros.append(rt);
    const tag = (cls, lbl, key, subKey) => { const t = mkN('div', 'b-tag ' + cls); t.append(mkN('small', null, lbl), hk(mkN('b'), key)); if (subKey) t.append(hk(mkN('i'), subKey)); return t; };
    const fld = mkN('div', 'b-tag b-fld'); fld.append(mkN('small', null, 'The field'), fieldLine(), hdrPips(), winBoard());
    prize.append(tag('b-time', 'Time', 'time', 'timeSub'), tag('b-go', 'To go', 'togo', 'lead'), fld, ros);
    return [bunt, rib, card, prize];
  },
  c() {
    const board = mkN('div', 'c-board');
    const call = mkN('div', 'c-call'); const head = mkN('div', 'c-head'); head.append(mkN('span', null, 'Race call')); call.append(head, callList());
    const cell = (cls, lbl, key, subKey) => { const c = mkN('div', 'c-cell ' + cls); c.append(mkN('small', null, lbl), hk(mkN('b'), key)); if (subKey) c.append(hk(mkN('i'), subKey)); return c; };
    const go = cell('c-go', 'To go', 'togo', 'lead'); go.append(prog());
    const fld = mkN('div', 'c-cell c-fld'); fld.append(mkN('small', null, 'Field'), fieldLine(), hdrPips(), winBoard());
    const stats = mkN('div', 'c-stats'); stats.append(cell('c-race', 'Race', 'race', 'status'), cell('c-time', 'Time', 'time', 'timeSub'), go, fld);
    board.append(title(), call, stats);
    return [board, mkN('span', 'c-leg c-leg-l'), mkN('span', 'c-leg c-leg-r')];
  },
};
function mkMegaphone() {
  const s = mkSvg('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' });
  s.append(mkSvg('path', { d: 'M3 8v4h3l7 4V4L6 8z', fill: 'currentColor' }), mkSvg('path', { d: 'M15.5 7.5a3.5 3.5 0 0 1 0 5', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round' }));
  return s;
}
function mkRosette() {
  const s = mkSvg('svg', { viewBox: '-50 -50 100 100', 'aria-hidden': 'true', class: 'b-ros-svg' });
  let d = '';
  for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, r = i % 2 ? 40 : 46; d += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); }
  s.append(mkSvg('path', { d: d + 'Z', class: 'ros-out' }), mkSvg('circle', { r: 33, class: 'ros-ring' }), mkSvg('circle', { r: 27, class: 'ros-in' }));
  return s;
}

const CONF = ['#ef5b5b', '#f8a23d', '#f6dd55', '#5cbf6b', '#4f86d6', '#9b5fc6', '#f7b9c6'];
function drawBunting(root = hdrEl) {
  const svg = root.querySelector('.b-bunting svg'); if (!svg) return;
  const w = root.clientWidth, u = typeof ui === 'number' ? ui : 1, sag = 16 * u, top = 4 * u, span = 260 * u, fl = 15 * u, fh = 19 * u;
  svg.setAttribute('viewBox', `0 0 ${w} ${top + sag + fh + 4}`); svg.setAttribute('width', w); svg.setAttribute('height', top + sag + fh + 4);
  svg.replaceChildren();
  const n = Math.max(1, Math.round(w / span)), sw = w / n;
  let ci = 0;
  for (let s = 0; s < n; s++) {
    const x0 = s * sw, x1 = x0 + sw, y = t => top + sag * 4 * t * (1 - t);
    svg.append(mkSvg('path', { d: `M${x0} ${top}Q${(x0 + x1) / 2} ${top + sag * 2} ${x1} ${top}`, class: 'b-string' }));
    const m = Math.floor(sw / (fl * 1.55));
    for (let j = 1; j < m; j++) {
      const t0 = (j - .5) / m, t1 = (j + .5) / m, tm = j / m, xa = x0 + sw * (t0 + .12 / m), xb = x0 + sw * (t1 - .12 / m), xm = x0 + sw * tm;
      svg.append(mkSvg('path', { d: `M${xa} ${y(t0 + .12 / m)}L${xb} ${y(t1 - .12 / m)}L${xm} ${y(tm) + fh}Z`, fill: CONF[ci++ % CONF.length], class: 'b-flag' }));
    }
  }
  svg.append(mkSvg('circle', { cx: 0, cy: top, r: 3 * u, class: 'b-hook' }), mkSvg('circle', { cx: w, cy: top, r: 3 * u, class: 'b-hook' }));
}

const linesW = new WeakMap(), linesRO = new ResizeObserver(es => { for (const e of es) { const w = Math.round(e.contentRect.width); if (linesW.get(e.target) !== w) { linesW.set(e.target, w); fitMedals(e.target); } } });
function mkBuild() {
  document.documentElement.dataset.band = mkV;
  const inner = mkN('div', 'mk-in'); inner.append(...BUILD[mkV]()); hdrEl.replaceChildren(inner);
  for (const l of hdrEl.querySelectorAll('.a-go > small, .b-go > small, .c-go > small')) l.dataset.k = 'goLbl';
  mkLast = {}; mkLinesSig = ''; winSig = ''; winSeen = null; winTip(null, null, 0, true);
  roomRO.disconnect(); for (const el of hdrEl.querySelectorAll('.a-sign, .a-tote, .b-ribbon, .b-prize, .c-board .mk-title, .c-stats')) roomRO.observe(el);
  linesRO.disconnect(); for (const el of hdrEl.querySelectorAll('[data-k="lines"]')) linesRO.observe(el);
  if (typeof layout === 'function') { layout(); drawBunting(); paintLines(); }
  for (const b of document.querySelectorAll('[data-hdr]')) b.setAttribute('aria-pressed', String(b.dataset.hdr === mkV));
}

const PAD_ORDER = ['auto', 'plain', 'spring', 'summer', 'autumn', 'winter', 'easter', 'halloween', 'thanksgiving', 'christmas'];
const PAD_HOLIDAYS = new Set(['easter', 'halloween', 'thanksgiving', 'christmas']);
const padName = k => k === 'auto' ? themeSel.options[0].textContent : THEMES[k].n;
const padMerged = () => { const t = themeForDate(new Date()); return PAD_HOLIDAYS.has(t) ? t : null; };
const padShown = () => themePref === padMerged() ? 'auto' : themePref;
function initPicker() {
  for (const b of document.querySelectorAll('[data-hdr]')) b.addEventListener('click', () => setHeader(b.dataset.hdr));
  for (const b of document.querySelectorAll('.pad-row > .pad-step[data-step]')) b.addEventListener('click', () => {
    const order = PAD_ORDER.filter(k => k !== padMerged()), dir = +b.dataset.step, i = order.indexOf(padShown());
    const k = order[(i + dir + order.length) % order.length];
    themeSel.value = k; themeSel.dispatchEvent(new Event('change'));
  });
  initPadDrop($('.pad-row:not(.card-stage)'), {
    build: (drop, opt) => {
      const skip = padMerged();
      for (const ch of themeSel.children) {
        const items = ch.tagName === 'OPTGROUP' ? [...ch.children] : [ch];
        if (ch.tagName === 'OPTGROUP') drop.append(mkN('div', 'pad-grp', ch.label));
        for (const o of items) if (o.value !== skip) drop.append(opt(padName(o.value), o.value));
      }
    },
    cur: padShown,
    pick: k => { themeSel.value = k; themeSel.dispatchEvent(new Event('change')); },
  });
  themeSel.addEventListener('change', () => { paintPad(); paintHdrPreviewSoon(); });
  paintPad();
  new ResizeObserver(hdrWrap).observe($('.hdr-pick'));
  let prevW = 0;
  new ResizeObserver(() => { const w = $('#hdrPreview').clientWidth; if (w && w !== prevW) { prevW = w; paintHdrPreviewSoon(); } else if (!w) prevW = 0; }).observe($('#hdrPreview'));
  window.addEventListener('resize', paintHdrPreviewSoon);
}
function initPadDrop(row, { build, cur, pick }) {
  const pill = row.querySelector('.pad-name'), drop = row.querySelector('.pad-drop');
  const opts = () => [...drop.querySelectorAll('.pad-opt')];
  const close = focus => {
    if (drop.hidden) return;
    drop.hidden = true; row.classList.remove('open'); pill.setAttribute('aria-expanded', 'false');
    if (focus) pill.focus();
  };
  const open = () => {
    const now = cur();
    drop.replaceChildren();
    build(drop, (label, v) => {
      const b = mkN('button', 'pad-opt', label); b.type = 'button'; b.dataset.v = v;
      b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(v === now));
      return b;
    });
    drop.hidden = false; row.classList.add('open'); pill.setAttribute('aria-expanded', 'true');
    drop.style.left = (pill.getBoundingClientRect().left - row.getBoundingClientRect().left) + 'px'; drop.style.minWidth = pill.offsetWidth + 'px';
    drop.classList.remove('up'); drop.style.maxHeight = '';
    let sc = row.parentElement; while (sc && sc !== document.body && !/auto|scroll/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
    const pr = pill.getBoundingClientRect(), sr = sc && sc !== document.body ? sc.getBoundingClientRect() : { top: 0, bottom: innerHeight };
    const gap = 12, below = Math.min(sr.bottom, innerHeight) - pr.bottom - gap, above = pr.top - Math.max(sr.top, 0) - gap, h = drop.offsetHeight;
    const up = below < Math.min(h, 150) && above > below, room = Math.max(up ? above : below, 90);
    if (up) drop.classList.add('up');
    if (h > room) drop.style.maxHeight = room + 'px';
    const on = drop.querySelector('[aria-selected="true"]');
    if (on) { drop.scrollTop = on.offsetTop - (drop.clientHeight - on.offsetHeight) / 2; on.focus({ preventScroll: true }); }
  };
  pill.addEventListener('click', () => (drop.hidden ? open() : close(false)));
  drop.addEventListener('click', e => {
    const b = e.target.closest('.pad-opt'); if (!b) return;
    close(true);
    if (b.dataset.v !== cur()) pick(b.dataset.v);
  });
  drop.addEventListener('keydown', e => {
    const list = opts(), i = list.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = list[Math.max(0, Math.min(list.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]; if (n) n.focus(); }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); list[e.key === 'Home' ? 0 : list.length - 1].focus(); }
    else if (e.key === 'Tab') close(false);
  });
  pill.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && drop.hidden) { e.preventDefault(); open(); } });
  document.addEventListener('pointerdown', e => { if (!drop.hidden && !pill.contains(e.target) && !drop.contains(e.target)) close(false); });
}
function paintPad() {
  for (const t of document.querySelectorAll('.pad-row .pad-name > [data-pad]')) { t.textContent = padName(t.dataset.pad); t.classList.toggle('on', t.dataset.pad === padShown()); }
}
function hdrWrap() {
  const seg = document.querySelector('.hdr-pick'); if (!seg) return;
  seg.classList.remove('wrapped');
  const b = seg.querySelectorAll('[data-hdr]');
  if (b.length > 1 && b[b.length - 1].offsetTop > b[0].offsetTop + 2) seg.classList.add('wrapped');
}
function setHeader(v) {
  mkV = v;
  try { localStorage.setItem(HDR_KEY, v); } catch (e) {   }
  mkBuild();
  paintHdrPreviewSoon();
}
const HDR_PREV_W = 1000;
let hdrPrevDue = 0;
function paintHdrPreviewSoon() { hdrPrevDue = 2; }
function hdrPrevTick() { if (hdrPrevDue && !--hdrPrevDue) paintHdrPreview(); }
function paintHdrPreview() {
  const box = $('#hdrPreview');
  if (!box || !box.offsetWidth) return;
  const inner = box.firstElementChild, u = typeof ui === 'number' ? ui : 1, w = hdrEl.clientWidth;
  if (!w || !hdrEl.offsetHeight) return;
  const copy = hdrEl.cloneNode(true), from = [hdrEl, ...hdrEl.querySelectorAll('*')], to = [copy, ...copy.querySelectorAll('*')];
  from.forEach((el, i) => { if (el.style && el.style.cssText) to[i].style.cssText = el.style.cssText; });
  copy.removeAttribute('id');
  const pw = Math.min(w, HDR_PREV_W * u);
  copy.style.width = pw + 'px'; inner.style.width = pw + 'px'; inner.style.transform = 'none';
  inner.replaceChildren(copy);
  if (pw < w) {
    copy.dataset.t = tierTokens(pw / u); delete copy.dataset.room;
    const ol = copy.querySelector('.mk-lines');
    if (ol && ol.offsetWidth / u < CALL_MIN) copy.dataset.room = 'stack';
    drawBunting(copy);
  }
  fitLines(copy); fitBoard(copy);
  const cr = canvas.getBoundingClientRect(), k = canvas.width / (cr.width || w), top = Math.max(0, hdrEl.getBoundingClientRect().bottom - cr.top);
  const strip = Math.round(copy.offsetHeight * .55 + 36 * u * pw / box.clientWidth), cv = document.createElement('canvas');
  cv.width = Math.round(pw * k); cv.height = Math.round(strip * k); cv.style.width = pw + 'px'; cv.style.height = strip + 'px';
  if (canvas.width && canvas.height) cv.getContext('2d').drawImage(canvas, 0, Math.round(top * k), cv.width, cv.height, 0, 0, cv.width, cv.height);
  inner.append(cv);
  const s = box.clientWidth / pw;
  inner.style.transform = `scale(${s})`; box.style.height = Math.ceil(inner.offsetHeight * s) + 'px';
}
const ftIn = cm => { let inch = Math.round(cm / 2.54); if (inch < 12) return inch + ' in'; const f = Math.floor(inch / 12); inch -= f * 12; return f + ' ft' + (inch ? ' ' + inch + ' in' : ''); };
function mkData() {
  const live = (phase === 'racing' || phase === 'finished') && race && race.chicks && race.chicks.length === entries.length;
  const pend = leavingWinner();
  const upNext = phase === 'card' || phase === 'herd';
  const d = { race: String(upNext ? raceNo + 1 : raceNo), status: BAND_STATUS[phase] || '', started: String(entries.length + benched.length), now: String(entries.length - pend), left: String(benched.length + pend) };
  d.startLbl = raceNo === 0 || (raceNo === 1 && phase === 'countdown' && !replaying) ? 'starting' : 'started';
  if (live) {
    d.time = race.t.toFixed(1) + ' s'; d.timeSub = phase === 'finished' ? 'final' : '';
    let best = -1, win = -1;
    race.chicks.forEach((c, i) => { if (c.place === 1) win = i; if (best < 0 || c.x > race.chicks[best].x) best = i; });
    if (win >= 0) { d.togo = 'Home!'; d.lead = ''; d.prog = 1; }
    else { d.togo = ftIn((race.L - race.chicks[best].x) * 3); d.lead = ''; d.prog = race.chicks[best].x / race.L; }
  } else if (phase === 'countdown') {
    d.time = countdownT < countdownLen() / 3 ? 'Ready' : countdownT < countdownLen() * 2 / 3 ? 'Steady' : 'Peep!'; d.timeSub = 'starting';
    d.togo = ftIn(LEN() * 3); d.lead = ''; d.prog = 0;
  } else {
    d.time = '≈ ' + Math.round(secsFor(distM)) + ' s'; d.timeSub = '';
    d.togo = ftIn(LEN() * 3); d.lead = ''; d.prog = 0;
  }
  { const inch = Math.round(LEN() * 3 / 2.54), F = Math.floor(inch / 12) - (inch % 12 ? 0 : 1); d.goMax = F >= 1 ? String(F).replace(/\d/g, '4') + ' ft 44 in' : '44 in'; }
  d.goLbl = live ? 'To go' : 'Distance';
  d.clock = live ? d.time : phase === 'countdown' ? '0.0 s' : 'up next';
  return d;
}
let mkLast = {}, mkLinesSig = '', mkW = 0;
function paintBand() {
  const d = mkData();
  for (const key of ['race', 'status', 'started', 'now', 'left', 'time', 'timeSub', 'togo', 'lead', 'goLbl', 'clock']) {
    if (mkLast[key] === d[key]) continue;
    for (const el of hdrEl.querySelectorAll(`[data-k="${key}"]`)) el.textContent = d[key];
    if (mkLast[key] != null && ['race', 'now', 'left', 'started'].includes(key)) for (const el of hdrEl.querySelectorAll(`[data-k="${key}"]`)) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  }
  if (mkLast.startLbl !== d.startLbl) for (const el of hdrEl.querySelectorAll('[data-k="started"]')) if (el.nextSibling) el.nextSibling.textContent = ' ' + d.startLbl;
  if (mkLast.startLbl !== d.startLbl) hdrEl.toggleAttribute('data-pre', d.startLbl === 'starting');
  if (mkLast.togo !== d.togo) for (const el of hdrEl.querySelectorAll('[data-k="togo"]')) el.toggleAttribute('data-home', d.togo === 'Home!');
  if (mkLast.goMax !== d.goMax) for (const el of hdrEl.querySelectorAll('[data-k="togo"]')) el.dataset.max = d.goMax;
  if (mkLast.prog !== d.prog) {
    for (const el of hdrEl.querySelectorAll('[data-k="progFill"]')) el.style.width = (d.prog * 100) + '%';
    for (const el of hdrEl.querySelectorAll('[data-k="progDot"]')) el.style.left = (d.prog * 100) + '%';
  }
  { const fk = [d.race, d.started, d.now, d.left].map(s => s.length).join('') + d.goMax + d.startLbl; if (fk !== fitKey) { fitKey = fk; applyTier(); } }
  if (mkLast.started !== d.started || mkLast.now !== d.now || mkLast.startLbl !== d.startLbl) boardDirty = true;
  hdrEl.dataset.phase = phase; hdrEl.dataset.theme = themeKey;
  if (mkLast.pad !== col.pad + col.pad2) { hdrEl.style.setProperty('--mk-pad', col.pad); hdrEl.style.setProperty('--mk-pad2', col.pad2); }
  d.pad = col.pad + col.pad2;
  if (hdrEl.clientWidth !== mkW) { mkW = hdrEl.clientWidth; drawBunting(); fitLines(); paintHdrPreviewSoon(); }
  mkLast = d;
  if (boardDirty) { boardDirty = false; fitBoard(); }
  paintWins();
}
const WB_FIT_MIN = .8;
function fitBoard(root = hdrEl) {
  for (const wb of root.querySelectorAll('.wb')) {
    const head = wb.querySelector('.wb-head'), title = wb.querySelector('.wb-title'), figs = wb.querySelector('.wb-figs');
    title.style.removeProperty('--u'); figs.style.removeProperty('--u');
    if (!head.getClientRects().length) continue;
    const u = parseFloat(getComputedStyle(head).getPropertyValue('--u')) || 1;
    let k = 1;
    for (let i = 0; i < 4; i++) {
      const hw = head.getBoundingClientRect().width, tw = title.getBoundingClientRect().width, fw = figs.getBoundingClientRect().width;
      const gap = tw ? parseFloat(getComputedStyle(head).columnGap) || 0 : 0;
      if (tw + gap + fw <= hw + .25) break;
      k = Math.max(WB_FIT_MIN, k * (hw - gap) / (tw + fw) - .004);
      title.style.setProperty('--u', u * k); figs.style.setProperty('--u', u * k);
      if (k === WB_FIT_MIN) break;
    }
  }
}
const WIN_PX = { a: 22, b: 20, c: 18 }, WB_PX = { a: 26, b: 24, c: 22 }, WIN_GAP = 3;
const WB_PHONE = { a: 18, b: 18, c: 16 }, WB_SIDE = { a: 16, b: 14, c: 14 };
function wbPx() {
  const t = hdrEl.dataset.t || '';
  if (/\bwide2\b/.test(t)) return WB_PX;
  return /\bside\b/.test(t) ? WB_SIDE : /\bphone\b/.test(t) ? WB_PHONE : WB_PX;
}
let winSig = '', winSeen = null;
const winTipEl = document.createElement('div'); winTipEl.className = 'mkw-tip'; winTipEl.hidden = true; document.body.append(winTipEl);
function paintWins() {
  const list = lineList(), boxes = [...hdrEl.querySelectorAll('[data-k="pips"]')];
  const sig = [list.map(e => e.id).join(','), showNos, mkV, ui, hdrEl.dataset.t, boxes.map(b => b.clientWidth).join(',')].join('|');
  if (sig === winSig) return;
  const fresh = winSeen ? list.filter(e => !winSeen.has(e.id)).map(e => e.id) : [];
  winTip(null, null, 0, true);
  winSig = sig; winSeen = new Set(list.map(e => e.id));
  for (const box of boxes) {
    box.className = 'mk-pips mkw';
    if (!box.clientWidth) { box.replaceChildren(); continue; }
    if (!list.length) { box.replaceChildren(mkN('span', 'mkw-none', 'No winners yet')); continue; }
    const px = (box.closest('.wb') ? wbPx() : WIN_PX)[mkV], step = (px + WIN_GAP) * ui, w = box.clientWidth;
    box.style.setProperty('--wp', px + 'px');
    const fits = Math.max(1, Math.floor((w + WIN_GAP * ui) / step));
    let show = list, extra = 0;
    if (list.length > fits) { const keep = Math.max(1, fits - 1); show = list.slice(-keep); extra = list.length - keep; }
    const kids = [];
    if (extra) { const m = mkN('span', 'mkw-more', '+' + extra); m.addEventListener('pointerenter', () => winTip(m, null, extra)); m.addEventListener('pointerleave', () => winTip(null)); kids.push(m); }
    for (const e of show) {
      const chip = mkN('span', 'mkw-chip' + (fresh.includes(e.id) ? ' pop' : '')), cv = document.createElement('canvas');
      drawPortrait(cv, e.variety, px, wearKey(e), true);
      chip.append(cv);
      if (showNos && e.no) chip.append(mkN('em', null, String(e.no)));
      chip.addEventListener('pointerenter', () => winTip(chip, e));
      chip.addEventListener('pointerleave', () => winTip(null));
      kids.push(chip);
    }
    box.replaceChildren(...kids);
  }
}
let winList = false, winOpenedAt = 0, winHideT = 0;
const winHide = () => { clearTimeout(winHideT); winList = false; winTipEl.classList.remove('cols', 'sticky'); winTipEl.hidden = true; };
winTipEl.addEventListener('pointerenter', () => clearTimeout(winHideT));
winTipEl.addEventListener('pointerleave', () => { if (winList) { clearTimeout(winHideT); winHideT = setTimeout(winHide, 180); } });
winTipEl.addEventListener('click', winHide);
addEventListener('click', e => { if (winList && !winTipEl.contains(e.target) && performance.now() - winOpenedAt > 350) winHide(); });
function winTip(chip, e, more, now) {
  if (!chip) {
    if (winList && !now) { clearTimeout(winHideT); winHideT = setTimeout(winHide, 180); }
    else winHide();
    return;
  }
  clearTimeout(winHideT);
  if (more) {
    if (winList && !winTipEl.hidden && winTipEl.dataset.n === String(more)) return;
    const ol = mkN('ol', 'mkw-tip-list');
    for (const w of lineList().slice(0, more)) {
      const li = mkN('li'); li.append(mkN('b', null, w.name || 'Silkie'));
      const r = raceOf(w); if (r) li.append(mkN('small', null, 'Race ' + r));
      ol.append(li);
    }
    winTipEl.replaceChildren(mkN('small', 'mkw-tip-head', more === 1 ? 'Earlier winner' : more + ' earlier winners'), ol);
    winTipEl.dataset.n = more; winTipEl.classList.toggle('cols', more > 8); winTipEl.classList.add('sticky');
    winList = true; winOpenedAt = performance.now();
  } else {
    winHide();
    const r = raceOf(e);
    winTipEl.replaceChildren(mkN('b', null, e.name || 'Silkie'), mkN('small', null, r ? `WON RACE ${r}` : 'WINNER'));
  }
  winTipEl.hidden = false;
  const c = chip.getBoundingClientRect(), t = winTipEl.getBoundingClientRect();
  winTipEl.style.left = Math.max(4, Math.min(innerWidth - t.width - 4, c.left + c.width / 2 - t.width / 2)) + 'px';
  winTipEl.style.top = (c.bottom + 6) + 'px';
  winTipEl.style.maxHeight = more ? Math.max(120, innerHeight - c.bottom - 18) + 'px' : '';
}
function paintLines() {
  const lis = [...document.querySelectorAll('#log li')].filter(li => !li.classList.contains('empty')).slice(-3).reverse();
  const sig = lis.map(li => li.textContent).join('|');
  if (sig === mkLinesSig) return; mkLinesSig = sig;
  for (const ol of hdrEl.querySelectorAll('[data-k="lines"]')) {
    const rows = lis.map((li, i) => {
      const r = mkN('li', (i === 0 ? 'new' : '') + (li.classList.contains('win') ? ' win' : '')), t = li.querySelector('time');
      if (t && t.textContent) r.append(mkN('time', null, t.textContent));
      const txt = [...li.querySelectorAll('.mq > span')].map(s => s.textContent).join('');
      if (li.classList.contains('win')) { const sp = mkN('span'); sp.append(mkN('mark', 'mk-hl', txt)); if (li.places) medals(sp, li.places); r.append(sp); } else r.append(mkN('span', null, txt));
      return r;
    });
    if (!rows.length) rows.push(mkN('li', 'new', 'Nothing has happened yet. Give it a second.'));
    ol.replaceChildren(...rows);
  }
  fitLines();
}
function medals(sp, places) {
  sp.classList.add('mk-has-medals'); sp.firstChild.classList.add('mk-words');
  const clip = mkN('i', 'mk-medals'), m = mkN('mark', 'mk-hl mk-slide');
  for (const [p, n] of places) m.append(mkN('b', 'mk-medal mk-m' + p, String(p)), mkN('i', 'mk-mname', n));
  clip.append(m); sp.append(clip);
}
function fitMedals(ol) {
  for (const li of ol.children) {
    const clip = li.querySelector('.mk-medals'), m = clip && clip.firstChild;
    const ms = m && getComputedStyle(m), over = m && clip.clientWidth && !reduceMotion ? m.offsetWidth + parseFloat(ms.marginLeft) + parseFloat(ms.marginRight) - clip.clientWidth : 0;
    const shift = over > 2 ? -Math.ceil(over + 4) + 'px' : '';
    if (li.style.getPropertyValue('--shift') === shift) continue;
    li.classList.toggle('mk-scroll', !!shift);
    if (shift) { li.style.setProperty('--shift', shift); li.style.setProperty('--dur', Math.max(3, 1.5 + over / 35).toFixed(1) + 's'); }
    else { li.style.removeProperty('--shift'); li.style.removeProperty('--dur'); }
  }
}
function fitLines(root = hdrEl) {
  for (const ol of root.querySelectorAll('[data-k="lines"]')) {
    const lis = [...ol.children]; lis.forEach(li => li.classList.remove('cut'));
    const room = ol.clientHeight, gapY = parseFloat(getComputedStyle(ol).rowGap) || 0;
    const shown = () => lis.filter(li => !li.classList.contains('cut') && getComputedStyle(li).display !== 'none');
    let v = shown();
    while (v.length > 1 && v.reduce((h, li) => h + li.offsetHeight, 0) + gapY * (v.length - 1) > room + 1) { v[v.length - 1].classList.add('cut'); v = shown(); }
    fitMedals(ol);
  }
}

function setMenuSide(side) {
  const d = document.documentElement;
  if ((d.dataset.menu || '') === side) return;
  for (const el of [menu, menuTab]) el.classList.add('no-anim');
  if (side) d.dataset.menu = side; else delete d.dataset.menu;
  void menu.offsetWidth;
  requestAnimationFrame(() => { for (const el of [menu, menuTab]) el.classList.remove('no-anim'); });
}
function applyCorner() {
  const c = barCorner(), d = document.documentElement;
  if (c) d.dataset.corner = c; else delete d.dataset.corner;
  raceBtnsEl.style.translate = '';
  const side = c ? c[1] : '';
  if (menu.classList.contains('open') && (d.dataset.menu || '') !== side) { setMenu(false); setTimeout(() => setMenuSide(side), 260); }
  else setMenuSide(side);
  layout();
}
function setCorner(c, from) {
  corner = c;
  try { localStorage.setItem(CORNER_KEY, c); } catch (e) {   }
  applyCorner();
  if (from && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const bar = raceBtnsEl, to = bar.getBoundingClientRect();
    bar.style.translate = `${from.left - to.left}px ${from.top - to.top}px`; void bar.offsetWidth;
    bar.classList.add('snap'); bar.style.translate = '';
    setTimeout(() => bar.classList.remove('snap'), 320);
  }
}
function initBarDrag() {
  const bar = raceBtnsEl;
  let d = null;
  bar.addEventListener('pointerdown', e => {
    if (!barCorner() || e.button !== 0 || e.target.closest('.split-menu')) return;
    d = { id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, r: bar.getBoundingClientRect() };
  });
  addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return;
    let dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.on) {
      if (Math.hypot(dx, dy) < 10) return;
      d.on = true; bar.classList.add('dragging');
      const gm = document.querySelector('#goMenu'); if (!gm.hidden) { gm.hidden = true; document.querySelector('#goMore').setAttribute('aria-expanded', 'false'); }
    }
    const f = canvas.getBoundingClientRect();
    dx = clamp(dx, f.left + 4 - d.r.left, f.right - 4 - d.r.right); dy = clamp(dy, f.top + 4 - d.r.top, f.bottom - 4 - d.r.bottom);
    bar.style.translate = `${dx}px ${dy}px`;
  });
  const end = e => {
    if (!d || e.pointerId !== d.id) return;
    const on = d.on; d = null;
    if (!on) return;
    const eat = ev => { ev.stopPropagation(); ev.preventDefault(); };
    addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', eat, { capture: true }), 0);
    const r = bar.getBoundingClientRect(), f = canvas.getBoundingClientRect();
    bar.classList.remove('dragging');
    setCorner('b' + ((r.left + r.right) / 2 < (f.left + f.right) / 2 ? 'l' : 'r'), r);
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
}

function menuPushRight(own) {
  if (document.documentElement.dataset.menu !== 'r') return own();
  let push = 0, covered = 0;
  const open = menu.classList.contains('open'), fs = document.fullscreenElement === frameEl, mw = menu.offsetWidth + menuTab.offsetWidth;
  if (open && !fs) {
    const now = parseFloat(wrapEl.style.translate) || 0, r = wrapEl.getBoundingClientRect();
    push = -Math.min(mw, Math.max(0, r.left - now - 8));
    covered = Math.max(0, mw - (window.innerWidth - (r.right - now + push)));
  } else if (open) covered = mw;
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

function initHeader() {
  initPicker();
  initBarDrag();
  barSmallMQ.addEventListener('change', applyCorner);
  { const c = barCorner(); setMenuSide(c ? c[1] : ''); }
  new MutationObserver(paintLines).observe($('#log'), { childList: true, subtree: true, characterData: true });
  new ResizeObserver(() => layout()).observe(hdrEl);
  mkBuild();
}
