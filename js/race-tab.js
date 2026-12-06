'use strict';
const rtEl = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

const TL_FOLDS_KEY = 'fluff-stakes-tl-folds';
let tlFolded = {};
try { tlFolded = JSON.parse(localStorage.getItem(TL_FOLDS_KEY) || '{}') || {}; } catch (e) {   }
function tlSet(body, open) {
  const b = document.querySelector(`#raceSet .tl .sec-toggle[aria-controls="${body.id}"]`);
  b.setAttribute('aria-expanded', open); body.hidden = !open;
  if (open) delete tlFolded[body.id]; else tlFolded[body.id] = 1;
  try { localStorage.setItem(TL_FOLDS_KEY, JSON.stringify(tlFolded)); } catch (e) {   }
}
function tlOpen(id) { const body = document.getElementById(id); if (body && body.hidden) tlSet(body, true); }
function initTlFolds() {
  for (const b of document.querySelectorAll('#raceSet .tl .sec-toggle')) {
    const body = document.getElementById(b.getAttribute('aria-controls'));
    if (tlFolded[body.id]) { b.setAttribute('aria-expanded', 'false'); body.hidden = true; }
    b.addEventListener('click', () => tlSet(body, body.hidden));
  }
}

function paintLenLimits() {
  const span = $('#lenLimits'); if (!span) return;
  const t = s => s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`;
  const [lo, hi] = secsRange(), n = entries.length;
  span.textContent = `${FT_MIN} to ${FT_MAX} ft, or about ${t(lo)} to ${t(hi)} with ${n} ${n === 1 ? 'silkie' : 'silkies'}.`;
}

const RACE_TYPE_NOTES = {
  '1': 'Every silkie has the same chance, so 5 silkies means 5 chances.',
  '0': 'Each silkie gets its own Pace, Focus, Zoomies and a quirk, so some win more often. The Silkies tab shows each one’s chance.',
};
function paintRaceType() {
  const even = $('#optEven').checked;
  for (const b of document.querySelectorAll('[data-even]')) b.setAttribute('aria-pressed', String((b.dataset.even === '1') === even));
  $('#raceTypeNote').textContent = RACE_TYPE_NOTES[even ? '1' : '0'];
}

function paintStay() {
  const leave = $('#optRemove').checked;
  for (const b of document.querySelectorAll('[data-leave]')) b.setAttribute('aria-pressed', String((b.dataset.leave === '1') === leave));
}

const STARTER_NAMES = new Set(NAMES);
const isStarterName = nm => { if (STARTER_NAMES.has(nm)) return true; const m = /^(.+) \d+$/.exec(nm); return !!m && STARTER_NAMES.has(m[1]); };
const fieldMix = () => { const f = rosterNow(), n = f.length, r = f.filter(e => e.rnd === 0 || e.rnd === 1 ? e.rnd === 1 : isStarterName(e.name)).length; return { n, r, mine: n - r }; };
const fieldKey = () => entries.map(e => e.id).join(',');
let setupOkKey = null;
function paintSetup() {
  const card = $('#setupCard'); if (!card) return;
  const f = fieldMix(), ok = $('#setupOk'), tag = $('#setupTag'), faces = $('#setupFaces');
  if (!ok.hidden && fieldKey() !== setupOkKey) ok.hidden = true;
  card.classList.toggle('list', f.mine > 0);
  $('#setupN').textContent = `${f.n} ${f.n === 1 ? 'silkie' : 'silkies'}`;
  tag.textContent = f.mine === 0 ? 'Random starters' : f.r === 0 ? 'Your list' : 'Your list + random';
  tag.classList.toggle('mine', f.mine > 0);
  tag.disabled = f.mine === 0;
  if (f.mine) { tag.title = 'See your list in the Silkies tab'; tag.setAttribute('aria-label', tag.textContent + ': open the Silkies tab'); }
  else { tag.removeAttribute('title'); tag.removeAttribute('aria-label'); }
  const field = rosterNow();
  faces.replaceChildren(...field.slice(0, 8).map((e, i) => { const cv = rtEl('canvas'); drawPortrait(cv, e.variety, 30, wearKey(e)); cv.title = e.name; cv.style.setProperty('--i', i); return cv; }));
  if (f.n > 8) faces.append(rtEl('span', 'setup-more', `+${f.n - 8}`));
  const per = new Map(); for (const e of field) per.set(e.name, (per.get(e.name) || 0) + 1);
  const shown = [...per].slice(0, 3), left = [...per].slice(3).reduce((a, [, c]) => a + c, 0);
  $('#setupNames').textContent = shown.map(([nm, c]) => c > 1 ? `${nm} ×${c}` : nm).join(', ') + (left ? ` and ${left} more` : '');
  const set = seriesStarted();
  const note = set ? (f.mine === 0 ? 'The field is set for this series. To change it, start a new series or enter your own names.'
      : 'Your list is set for this series. Edit anyone in the Silkies tab, or enter a new list to start a new series.')
    : f.mine === 0 ? ''
    : 'To add someone, press + and type the name at the bottom of your list. Edit anyone in the Silkies tab.';
  $('#setupNote').textContent = note; $('#setupNote').hidden = !note;
  $('#more').setAttribute('aria-label', f.mine && !set ? 'Add a name at the bottom of your list' : 'One more silkie');
  $('#openEntries').textContent = f.mine === 0 ? 'Enter your names' : 'Edit your list';
}
let setupQueued = false;
function paintSetupSoon() { if (setupQueued) return; setupQueued = true; requestAnimationFrame(() => { setupQueued = false; paintSetup(); }); }
let platesQueued = false;
function paintPlatesSoon() { if (platesQueued) return; platesQueued = true; requestAnimationFrame(() => { platesQueued = false; paintPlates(); }); }

function initLenSpin() {
  const boxes = ['#distM', '#distI', '#distMin', '#distS'].map(q => $(q));
  const range = box => box.id === 'distM' ? [FT_MIN, FT_MAX] : box.id === 'distI' ? [0, 11] : box.id === 'distMin' ? secsRange().map(t => Math.floor(t / 60)) : [0, 59];
  const put = (box, n, commit) => { box.value = n; box.dispatchEvent(new Event('input')); if (commit) box.dispatchEvent(new Event('change')); };
  for (const box of boxes) {
    const wrap = box.closest('.spin'), caret = wrap.querySelector('.spin-open'), drop = wrap.querySelector('.spin-drop'), wheel = drop.querySelector('.spin-wheel');
    let rowH = 0, settle = 0;
    const fill = () => {
      const [lo, hi] = range(box); wheel.replaceChildren();
      for (let n = lo; n <= hi; n++) { const r = rtEl('div', 'spin-row', String(n)); r.dataset.n = n; r.setAttribute('role', 'option'); wheel.append(r); }
    };
    const mark = () => { const cur = String(Math.round(parseFloat(box.value))); for (const r of wheel.children) r.classList.toggle('on', r.dataset.n === cur); };
    const centre = smooth => { const r = wheel.querySelector('.on') || wheel.firstElementChild; wheel.scrollTo({ top: r.offsetTop - (wheel.clientHeight - r.offsetHeight) / 2, behavior: smooth ? 'smooth' : 'auto' }); };
    const open = () => {
      if (box.disabled || !drop.hidden) return;
      for (const o of document.querySelectorAll('.spin-drop')) if (o !== drop && !o.hidden) o.closeSpin();
      fill(); drop.hidden = false; wrap.classList.add('open'); mark(); rowH = wheel.firstElementChild.offsetHeight; centre(false);
    };
    const close = commit => { if (drop.hidden) return; clearTimeout(settle); drop.hidden = true; wrap.classList.remove('open'); if (commit) box.dispatchEvent(new Event('change')); };
    drop.closeSpin = () => close(true);
    let aim = -1;
    wheel.addEventListener('scroll', () => {
      clearTimeout(settle);
      settle = setTimeout(() => {
        if (drop.hidden) return;
        aim = -1;
        const mid = wheel.scrollTop + wheel.clientHeight / 2, r = [...wheel.children].find(x => x.offsetTop <= mid && x.offsetTop + rowH > mid);
        if (r && r.dataset.n !== box.value) { put(box, r.dataset.n, false); mark(); }
      }, 90);
    });
    let acc = 0;
    wheel.addEventListener('wheel', e => {
      e.preventDefault();
      let n;
      if (e.deltaMode || Math.abs(e.deltaY) >= 50) { n = Math.sign(e.deltaY) * Math.max(1, Math.round(Math.abs(e.deltaY) / (e.deltaMode ? 3 : 100))); acc = 0; }
      else { acc += e.deltaY; n = Math.trunc(acc / 50); if (!n) return; acc -= n * 50; }
      if (aim < 0) aim = Math.round((wheel.scrollTop + wheel.clientHeight / 2 - wheel.firstElementChild.offsetTop - rowH / 2) / rowH);
      aim = Math.max(0, Math.min(wheel.children.length - 1, aim + n));
      const r = wheel.children[aim]; wheel.scrollTo({ top: r.offsetTop - (wheel.clientHeight - rowH) / 2, behavior: 'smooth' });
    }, { passive: false });
    wheel.addEventListener('click', e => { const r = e.target.closest('.spin-row'); if (!r) return; put(box, r.dataset.n, false); mark(); centre(true); setTimeout(() => close(true), 160); });
    box.addEventListener('click', open); caret.addEventListener('click', () => (drop.hidden ? open() : close(true)));
    box.addEventListener('input', () => { if (!drop.hidden) mark(); });
    box.addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Enter') close(true); });
    document.addEventListener('pointerdown', e => { if (!drop.hidden && !wrap.contains(e.target)) close(true); });
  }
}

const PP_ORDER = ['off', 'both', 'finish'];
const PP_NOTES = {
  off: 'No plates. The winner card still shows the top places.',
  both: 'The leaders wear plates as they run, changing hands as the lead does, and keep them from the finish line on.',
  finish: 'Each top silkie gets its plate as it crosses the line and keeps it through the winner card.',
};
const PP_NAMES = ['Bo', 'Pip', 'Dot', 'Kit'];
const PV_LW = 640, PV_LH = 198, PV_FOOT = 44, PV_FIN = PV_LW - 130;
const ppNow = () => plates === 'race' ? 'both' : plates;
function drawPlatesPic(cv, mode, plated) {
  const w = cv.clientWidth || 320, dpr = Math.min(3, window.devicePixelRatio || 1), m = w * dpr / PV_LW, LH = PV_LH + PV_FOOT;
  cv.width = Math.round(PV_LW * m); cv.height = Math.round(LH * m);
  const c = cv.getContext('2d'), base = () => c.setTransform(m, 0, 0, m, 0, 0);
  base();
  c.fillStyle = col.pad; c.fillRect(0, 0, PV_LW, LH);
  const field = entries.slice(0, 4), lanes = [1, 0, 3, 2];
  const feetY = lane => 60 + lane * 40;
  for (let l = 0; l < 4; l++) if (l % 2) { c.fillStyle = col.pad2; c.fillRect(0, feetY(l) - 32, PV_LW, 40); }
  for (let y = 0, k = 0; y < LH; y += 6, k++) for (let x = 0; x < 2; x++) { c.fillStyle = (k + x) % 2 ? col.ink : '#fff'; c.fillRect(PV_FIN + x * 6, y, 6, 6); }
  const xs = mode === 'race' ? [PV_FIN - 60, PV_FIN - 125, PV_FIN - 230, PV_FIN - 330] : [PV_FIN + 100, PV_FIN + 78, PV_FIN + 58, PV_FIN - 90];
  const S = 44, B = { a: m, b: 0, c: 0, d: m, e: 0, f: 0 }, pos = field.map((e, r) => [xs[r], feetY(lanes[r]), e]);
  for (const [x, y, e] of [...pos].sort((a, b) => a[1] - b[1])) { drawChick(c, B, x, y, S, variety(e.variety), REST, wearKey(e)); base(); }
  if (!plated) return;
  const own = g; g = c;
  try { for (let r = Math.min(platesN, field.length) - 1; r >= 0; r--) { base(); const [x, y] = pos[r]; drawPlate(r + 1, x, y, S, REST, PP_NAMES[r], col.ink); } }
  finally { g = own; }
}
let ppSig = '';
function paintPlates() {
  const box = $('#platesPic'); if (!box) return;
  const k = ppNow(), mode = k === 'finish' ? 'finish' : 'race', on = k !== 'off';
  $('#platesNote').textContent = PP_NOTES[k];
  for (const x of document.querySelectorAll('[data-pp]')) x.classList.toggle('on', x.dataset.pp === k);
  box.last = [mode, on];
  if (!box.offsetWidth || !col.pad) return;
  drawPlatesPic(box.querySelector('canvas'), mode, on);
  box.classList.toggle('off', !on);
  const sig = k + platesN + entries.length;
  if (ppSig && ppSig !== sig) { box.classList.remove('swap'); void box.offsetWidth; box.classList.add('swap'); }
  ppSig = sig;
  if (box.zoomPaint) box.zoomPaint();
}

const ZOOM_MAX = 2, zooms = [], hoverMQ = matchMedia('(hover: hover) and (pointer: fine)');
function addZoom(box, render) {
  const z = { box, render, big: null, timer: 0, w: 0 };
  zooms.push(z);
  box.zoomPaint = () => { if (z.big) z.render(z.big, z.w); };
}
function showZoom(z) {
  if (ui >= ZOOM_MAX) return;
  const r = z.box.getBoundingClientRect(), m = $('#menu').getBoundingClientRect(), right = document.documentElement.dataset.menu !== 'l';
  const edge = right ? m.left - 12 : m.right + 12, room = right ? edge - 12 : innerWidth - edge - 12;
  const w = Math.min(r.width * 2.2, room); if (w < r.width * 1.2) return;
  const big = rtEl('div', z.box.className + ' preview-big'); big.setAttribute('aria-hidden', 'true'); big.style.width = w + 'px';
  (document.fullscreenElement || document.body).append(big);
  z.big = big; z.w = w; z.render(big, w);
  const h = big.offsetHeight, left = right ? edge - w : edge, top = Math.min(Math.max(8, r.top + r.height / 2 - h / 2), innerHeight - h - 8);
  big.style.left = left + 'px'; big.style.top = top + 'px';
  big.style.transform = `translate(${r.left - left}px, ${r.top - top}px) scale(${r.width / w})`; big.style.opacity = '0';
  void big.offsetWidth; big.classList.add('anim'); big.style.transform = ''; big.style.opacity = '';
}
function hideZoom(z) { clearTimeout(z.timer); z.timer = 0; if (z.big) { z.big.remove(); z.big = null; } }
function cardZoomRender(box) {
  return (big, w) => {
    const src = box.firstElementChild, copy = src.cloneNode(true);
    const from = [src, ...src.querySelectorAll('*')], to = [copy, ...copy.querySelectorAll('*')];
    from.forEach((el, i) => {
      if (el.style && el.style.cssText) to[i].style.cssText = el.style.cssText;
      if (el.tagName === 'CANVAS' && el.width && el.height) { to[i].width = el.width; to[i].height = el.height; to[i].getContext('2d').drawImage(el, 0, 0); }
    });
    big.replaceChildren(copy);
    const k = w / copy.offsetWidth; copy.style.transform = `scale(${k})`; big.style.height = Math.ceil(copy.offsetHeight * k) + 'px';
  };
}
function platesZoomRender(box) {
  return big => {
    let cv = big.querySelector('canvas'), name = big.querySelector('.preview-name');
    if (!cv) { cv = rtEl('canvas'); name = rtEl('span', 'preview-name'); big.replaceChildren(cv, name); }
    const [mode, on] = box.last || ['race', true];
    drawPlatesPic(cv, mode, on); big.classList.toggle('off', !on);
    name.textContent = $('[data-pp].on').textContent;
  };
}
function initZooms() {
  addZoom($('#platesPic'), platesZoomRender($('#platesPic')));
  addZoom($('#cardPreview'), cardZoomRender($('#cardPreview')));
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || !hoverMQ.matches) return;
    for (const z of zooms) {
      const r = z.box.getBoundingClientRect(), inside = r.width > 0 && $('#menu').classList.contains('open') && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (inside && !z.big && !z.timer) z.timer = setTimeout(() => { z.timer = 0; showZoom(z); }, 180);
      else if (!inside) hideZoom(z);
    }
  });
  for (const ev of ['resize', 'blur']) addEventListener(ev, () => zooms.forEach(hideZoom));
  document.addEventListener('scroll', () => zooms.forEach(hideZoom), true);
}

function initRaceTab() {
  const even = $('#optEven');
  for (const b of document.querySelectorAll('[data-even]')) b.addEventListener('click', () => {
    if (even.checked !== (b.dataset.even === '1')) { even.checked = b.dataset.even === '1'; even.dispatchEvent(new Event('change')); }
    paintRaceType();
  });
  even.addEventListener('change', paintRaceType);
  paintRaceType();
  const remove = $('#optRemove');
  for (const b of document.querySelectorAll('[data-leave]')) b.addEventListener('click', () => {
    if (remove.checked !== (b.dataset.leave === '1')) { remove.checked = b.dataset.leave === '1'; remove.dispatchEvent(new Event('change')); }
    paintStay();
  });
  remove.addEventListener('change', paintStay);
  paintStay();
  const sheetEl = $('#sheet'), text = $('#entryText'), card = $('#setupCard'), ok = $('#setupOk');
  $('#openEntries').addEventListener('click', () => { if (!sheetEl.hidden && fieldMix().mine === 0) { text.value = ''; text.dispatchEvent(new Event('input')); } paintSetupSoon(); });
  $('#entryCancel').addEventListener('click', paintSetupSoon);
  sheetEl.addEventListener('submit', () => {
    if (!sheetEl.hidden) return;
    const n = entries.length;
    ok.textContent = `Your ${n === 1 ? 'name is' : n + ' names are'} in. Good luck, everyone!`;
    setupOkKey = fieldKey(); ok.hidden = false;
    card.classList.remove('hop'); void card.offsetWidth; card.classList.add('hop');
    setTimeout(() => card.classList.remove('hop'), 2200);
    card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  $('#setupTag').addEventListener('click', () => { if (fieldMix().mine) $('#tab-silkies').click(); });
  for (const b of document.querySelectorAll('[data-pp-step]')) b.addEventListener('click', () => {
    const i = PP_ORDER.indexOf(ppNow()), dir = +b.dataset.ppStep;
    plates = PP_ORDER[(i + dir + PP_ORDER.length) % PP_ORDER.length]; platesUI(); cardShowChanged();
  });
  new ResizeObserver(() => paintPlates()).observe($('#platesPic'));
  const ownPrev = paintPreview;
  paintPreview = (...a) => { ownPrev(...a); paintPlates(); $('#cardPreview').zoomPaint(); paintHdrPreviewSoon(); };
  initZooms();
  const ownSave = save; save = (...a) => { const r = ownSave(...a); paintSetupSoon(); paintPlatesSoon(); return r; };
  paintSetup();
  initLenSpin();
  initTlFolds();
}
