'use strict';
const PRIZE_KEY = 'fluff-stakes-prizes';
const PRIZE_PLACES = 3;
const PRIZE_THINGS = 6;
const PRIZE_RACES = 200;
const PRIZE_LEN = 60;
const PRIZE_KINDS = [['eggs', 'Hatching eggs'], ['bird', 'Chickens'], ['item', 'Item'], ['other', 'Other']];
let prizeList = [];
let prizeShown = '';

const prizeKind = k => (PRIZE_KINDS.find(x => x[0] === k) || PRIZE_KINDS[2])[1];
const prizeText = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, PRIZE_LEN);
const prizeColour = () => VARIETIES[Math.floor(Math.random() * VARIETIES.length)].k;
function prizeThing(t) {
  const kind = t && PRIZE_KINDS.some(x => x[0] === t.kind) ? t.kind : 'item', o = { kind, name: prizeText(t && t.name) };
  if (kind === 'bird') o.v = VARIETIES.some(x => x.k === t.v) ? t.v : VARIETIES[0].k;
  return o;
}
function savePrizes() {
  if (wiping) return;
  try { localStorage.setItem(PRIZE_KEY, JSON.stringify({ v: 1, list: prizeList })); saveTrouble('prizes', null); }
  catch (e) { saveTrouble('prizes', e); }
}
function loadPrizes() {
  try {
    const saved = JSON.parse(localStorage.getItem(PRIZE_KEY) || 'null');
    if (!saved || !Array.isArray(saved.list)) return;
    prizeList = saved.list.slice(0, PRIZE_RACES).map(r => {
      const read = (r && Array.isArray(r.places) ? r.places : []).slice(0, PRIZE_PLACES)
        .map(p => (Array.isArray(p) ? p : []).slice(0, PRIZE_THINGS).map(prizeThing));
      const kept = read.map((p, k) => k).filter(k => read[k].length), places = kept.map(k => read[k]);
      const o = { places };
      if (r && r.fold) o.fold = true;
      if (r && Array.isArray(r.won) && r.race > 0) {
        o.race = Math.floor(r.race);
        o.won = kept.map(k => { const w = r.won[k]; return w && typeof w.name === 'string' ? { name: w.name.slice(0, 40), variety: String(w.variety || ''), wk: String(w.wk || w.variety || '') } : null; });
      }
      return o;
    }).filter(r => r.places.length);
  } catch (e) {   }
}
loadPrizes();
prizeBook = {
  won(race) {
    const r = prizeList.find(x => x.won && x.race === race);
    if (!r) return null;
    const out = [0, 1, 2].map(k => r.places[k] && r.places[k].length && r.won[k] ? r.places[k].map(t => ({ kind: t.kind, name: t.name, v: t.v })) : null);
    return out.some(Boolean) ? out : null;
  },
  given() {
    return prizeList.filter(r => r.won && r.race > 0).sort((a, b) => a.race - b.race).map(r => ({ race: r.race,
      places: r.places.map((things, place) => ({ place, things: things.map(t => ({ kind: t.kind, name: t.name, v: t.v })), who: r.won[place] }))
        .filter(p => p.who && p.things.length) })).filter(r => r.places.length);
  },
  next() {
    const r = prizeList.find(x => !x.won);
    if (!r) return null;
    const out = [0, 1, 2].map(k => r.places[k] && r.places[k].length ? r.places[k].map(t => ({ kind: t.kind, name: t.name, v: t.v })) : null);
    return out.some(Boolean) ? out : null;
  },
};

function awardPrizes(order) {
  const r = prizeList.find(x => !x.won);
  if (!r) return;
  r.race = raceNo;
  r.won = r.places.map((_, k) => {
    const c = order[k];
    if (!c || !c.done) return null;
    const e = entries[c.i];
    return { name: nameOf(c.i), variety: e.variety, wk: wearKey(e) };
  });
  savePrizes(); prizeShown = '';
}
function resetPrizes() {
  if (!prizeList.some(r => r.won)) return;
  for (const r of prizeList) { delete r.won; delete r.race; }
  savePrizes(); prizeShown = '';
}
const prizesLocked = () => phase === 'racing' || phase === 'countdown' || phase === 'herd';
const prizesRacing = () => (phase === 'racing' || phase === 'countdown') && !replaying;
function syncPrizes() {
  const now = [prizesLocked(), prizesRacing(), raceNo].join('|');
  if (now !== prizeShown) paintPrizes();
}

const prizesEl = $('#prizesList');
function prizePic(t) {
  const box = mkEl('span', [], 'pz-ico');
  if (t.kind === 'bird') { const cv = document.createElement('canvas'); drawPortrait(cv, t.v, 44); box.append(cv); }
  else box.append(fromTpl('tpl-pz-' + t.kind));
  box.title = prizeKind(t.kind);
  return box;
}
function prizeWinner(w) {
  if (!w) return mkEl('span', ['No finisher'], 'pz-by none');
  const cv = document.createElement('canvas'); drawPortrait(cv, w.variety, 44, w.wk || w.variety);
  return mkEl('span', [cv, mkEl('b', [w.name])], 'pz-by');
}
function prizeName(t, fixed, label, at) {
  const s = mkEl('span', t.name ? [t.name] : [], 'pz-name');
  if (fixed) { if (!t.name) s.textContent = prizeKind(t.kind); return s; }
  try { s.contentEditable = 'plaintext-only'; } catch (e) { s.contentEditable = 'true'; }
  s.spellcheck = false; s.dataset.at = at; s.dataset.ph = 'Name this prize';
  s.setAttribute('role', 'textbox'); s.setAttribute('aria-label', label);
  s.addEventListener('beforeinput', e => { if (e.inputType === 'insertText' && s.textContent.length >= PRIZE_LEN && getSelection().isCollapsed) e.preventDefault(); });
  s.addEventListener('input', () => { if (!s.textContent.trim()) s.replaceChildren(); t.name = prizeText(s.textContent); savePrizes(); });
  s.addEventListener('drop', e => e.preventDefault());
  s.addEventListener('paste', e => {
    if (s.contentEditable === 'plaintext-only' && !/[\r\n]/.test(e.clipboardData.getData('text/plain'))) return;
    e.preventDefault();
    const sel = getSelection(), text = prizeText(e.clipboardData.getData('text/plain'));
    if (!sel.rangeCount || !text) return;
    const rg = sel.getRangeAt(0); rg.deleteContents(); rg.insertNode(document.createTextNode(text)); sel.collapseToEnd();
    t.name = prizeText(s.textContent); savePrizes();
  });
  s.addEventListener('blur', () => { t.name = prizeText(s.textContent); if (s.textContent !== t.name || s.childElementCount) s.textContent = t.name; savePrizes(); });
  s.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); s.blur(); } });
  return s;
}
function prizeBtn(text, cls, tip, at, fn) {
  const b = mkEl('button', [text], cls); b.type = 'button'; b.dataset.at = at;
  if (tip) { b.title = tip; if (text === '×') b.setAttribute('aria-label', tip); }
  b.disabled = prizesLocked();
  b.addEventListener('click', () => { const to = fn(); savePrizes(); paintPrizes(to || at); });
  return b;
}
function paintPrizes(focus) {
  const locked = prizesLocked(), racing = prizesRacing();
  prizeShown = [locked, racing, raceNo].join('|');
  const all = prizeList.reduce((n, r) => n + r.places.length, 0), got = prizeList.reduce((n, r) => n + (r.won ? r.places.length : 0), 0);
  $('#prizesLock').hidden = !locked;
  $('#prizesCount').hidden = locked || !all;
  $('#prizesCount').textContent = got ? `${got} of ${all} won` : all === 1 ? '1 prize' : `${all} prizes`;
  $('#prizesNone').hidden = !!all;
  const next = racing ? raceNo : raceNo + 1;
  let ahead = 0;
  prizesEl.textContent = '';
  prizeList.forEach((r, i) => {
    const first = !r.won && !ahead, no = r.won ? r.race : next + ahead++, open = !r.fold;
    const li = mkEl('li', [], r.won ? 'won' : first ? 'next' : 'later');
    if (!r.won && locked) li.classList.add('locked');
    const tg = mkEl('button', [mkEl('span', [`Race ${no}`]), fromTpl('tpl-pz-fold')], 'sec-toggle');
    tg.type = 'button'; tg.dataset.at = `${i}.fold`; tg.setAttribute('aria-expanded', open); tg.setAttribute('aria-controls', `prizes-${i}`);
    tg.addEventListener('click', () => { if (r.fold) delete r.fold; else r.fold = true; savePrizes(); paintPrizes(`${i}.fold`); });
    const when = mkEl('h3', [tg], 'pz-when');
    if (r.won) when.append(mkEl('span', ['Finished'], 'pz-tag'));
    else if (first) when.append(mkEl('span', [racing ? 'Racing now' : 'Up next'], 'pz-tag next'));
    const body = mkEl('div', [], 'pz-body'); body.id = `prizes-${i}`; body.hidden = !open;
    r.places.forEach((things, k) => {
      const place = ordinal(k + 1), head = mkEl('div', [mkEl('h4', [mkEl('span', [place], 'pz-plate p' + (k + 1)), ' place'])], 'pz-place-head');
      if (r.won) head.append(prizeWinner(r.won[k]));
      else if (things.length < PRIZE_THINGS) head.append(prizeBtn('+ Add more', 'more-btn', `Add another prize for ${place} place`, `${i}.${k}.more`, () => { things.push({ kind: 'item', name: '' }); return `${i}.${k}.${things.length - 1}.name`; }));
      const rows = things.map((t, j) => {
        const what = mkEl('div', [prizeName(t, r.won || locked, `Race ${no}, ${place} place: what the prize is`, `${i}.${k}.${j}.name`)], 'pz-what');
        if (r.won) what.append(mkEl('p', [prizeKind(t.kind)], 'note'));
        else {
          const sel = mkEl('select', PRIZE_KINDS.map(([v, n]) => { const o = mkEl('option', [n]); o.value = v; return o; }), 'pz-kind');
          sel.value = t.kind; sel.disabled = locked; sel.dataset.at = `${i}.${k}.${j}.kind`; sel.setAttribute('aria-label', 'The kind of prize: it sets the picture'); sel.title = 'The kind of prize: it sets the picture';
          sel.addEventListener('change', () => { t.kind = sel.value; if (t.kind === 'bird' && !t.v) t.v = prizeColour(); savePrizes(); paintPrizes(sel.dataset.at); });
          what.append(sel);
        }
        const row = mkEl('div', [prizePic(t), what], 'pz-it');
        if (!r.won) row.append(prizeBtn('×', 'rm', 'Take this prize off the list', `${i}.${k}.${j}.rm`, () => {
          things.splice(j, 1);
          if (!things.length) r.places.splice(k, 1);
          if (!r.places.length) prizeList.splice(i, 1);
          return 'add';
        }));
        return row;
      });
      body.append(mkEl('div', [head, ...rows], 'pz-place'));
    });
    if (!r.won && r.places.length < PRIZE_PLACES) {
      const nth = ordinal(r.places.length + 1);
      body.append(mkEl('div', [prizeBtn(`+ Add a ${nth} place prize`, 'more-btn', '', `${i}.place`, () => { r.places.push([{ kind: 'item', name: '' }]); return `${i}.${r.places.length - 1}.0.name`; })], 'pz-more'));
    }
    li.append(when, body); prizesEl.append(li);
  });
  if (prizeList.length < PRIZE_RACES) {
    const add = prizeBtn(all ? 'Add a race' : 'Add a prize', 'btn small primary', all ? 'Add the prizes of one more race' : '', 'add', () => { prizeList.push({ places: [[{ kind: 'item', name: '' }]] }); return `${prizeList.length - 1}.0.0.name`; });
    prizesEl.append(mkEl('li', [add], 'add' + (all ? '' : ' only')));
  }
  if (focus) { const el = prizesEl.querySelector(`[data-at="${focus}"]`) || prizesEl.querySelector('[data-at="add"]'); if (el && !el.disabled) el.focus(); }
}
