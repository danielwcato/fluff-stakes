const WELCOME_KEY = 'fluff-stakes-welcome', NAMES_TIP_KEY = 'fluff-stakes-names-tip';
const wlSeen = k => { try { return localStorage.getItem(k) === '1'; } catch (e) { return false; } };
const wlMark = k => { try { localStorage.setItem(k, '1'); } catch (e) {   } };
let welcomeEl = null, namesTipEl = null;

function openNamesBox() {
  setMenu(true); showTab($('#tab-card')); tlOpen('tlBefore');
  if ($('#sheet').hidden) $('#openEntries').click();
  setTimeout(() => $('#sheet').scrollIntoView({ block: 'center' }), 60);
}

function wlButton(cls, kids, label) {
  const b = mkEl('button', kids, cls); b.type = 'button';
  if (label) b.setAttribute('aria-label', label);
  return b;
}
function wlStep(n, head, sub) {
  return mkEl('li', [mkEl('b', [String(n)], 'wl-n'), mkEl('span', [mkEl('strong', [head]), mkEl('small', [sub])])]);
}

function closeWelcome() {
  wlMark(WELCOME_KEY);
  if (welcomeEl) { welcomeEl.remove(); welcomeEl = null; }
  paintNamesTip();
}
function showWelcome() {
  const n = fieldMix().n;
  const close = wlButton('wl-x', ['×'], 'Close');
  const names = wlButton('btn primary', ['Enter your names']), watch = wlButton('btn', ['Just watch a race']);
  const h = mkEl('h2', ['Race your own silkies']); h.id = 'welcomeTitle';
  welcomeEl = mkEl('section', [
    close,
    mkEl('p', ['Welcome to the Fluff Stakes'], 'wl-kicker'),
    h,
    mkEl('ol', [
      wlStep(1, 'Enter your names', 'Paste a list, one name per line. Each name gets a silkie.'),
      wlStep(2, 'Set up your race', 'Pick the distance, the race type and the look in the gear menu.'),
      wlStep(3, 'Press Start race', 'Watch them run and see who wins.'),
    ], 'wl-steps'),
    mkEl('div', [names, watch], 'wl-acts'),
    mkEl('p', [`These ${n} are random silkies to try it out.`], 'wl-foot'),
  ], 'welcome');
  welcomeEl.setAttribute('aria-labelledby', 'welcomeTitle');
  close.addEventListener('click', closeWelcome);
  names.addEventListener('click', () => { closeWelcome(); openNamesBox(); });
  watch.addEventListener('click', () => { closeWelcome(); $('#go').click(); });
  $('#frame').append(welcomeEl);
}

const NT_GAP = 10;
function placeNamesTip() {
  const tip = namesTipEl;
  if (!tip || tip.hidden || !tip.offsetWidth) return;
  const bar = raceBtnsEl.getBoundingClientRect(), f = $('#frame').getBoundingClientRect();
  tip.classList.remove('above'); tip.style.top = tip.style.bottom = '';
  const fr = { left: f.left, right: f.right, width: f.width };
  const menu = $('#menu');
  if (menu.classList.contains('open')) {
    const m = menu.getBoundingClientRect(), t = $('#menuClose').getBoundingClientRect();
    if ((m.left + m.right) / 2 < (f.left + f.right) / 2) fr.left = Math.max(f.left, m.right, t.right);
    else fr.right = Math.min(f.right, m.left, t.left);
    fr.width = fr.right - fr.left;
    if (fr.width < tip.offsetWidth + 16) { fr.left = f.left; fr.right = f.right; fr.width = f.width; }
  }
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  const corner = document.documentElement.dataset.corner || '';
  const onLeft = corner ? corner.endsWith('l') : bar.left - fr.left < fr.right - bar.right;
  const roomR = fr.right - 8 - bar.right >= tw + NT_GAP, roomL = bar.left - fr.left - 8 >= tw + NT_GAP;
  const right = onLeft ? roomR : !roomL && roomR, left = !right && roomL;
  const fold = $('#raceFold').getBoundingClientRect(), rowMid = fold.top + fold.height / 2;
  if (right || left) {
    tip.style.left = (right ? bar.width + NT_GAP : -tw - NT_GAP) + 'px';
    tip.style.top = (rowMid - bar.top - th / 2) + 'px';
  } else {
    tip.classList.add('above');
    const x = clamp(fr.left + fr.width / 2 - tw / 2, fr.left + 8, Math.max(fr.left + 8, fr.right - 8 - tw));
    tip.style.left = (x - bar.left) + 'px'; tip.style.bottom = (bar.height + NT_GAP) + 'px';
  }
}
function paintNamesTip() {
  const show = !welcomeEl && fieldMix().mine === 0 && !wlSeen(NAMES_TIP_KEY);
  if (show && !namesTipEl) {
    const go = wlButton('nt-go', ['Got your own names? ', mkEl('b', ['Start here.'])]);
    const x = wlButton('wl-x', ['×'], 'Hide this');
    namesTipEl = mkEl('div', [go, x], 'names-tip');
    go.addEventListener('click', openNamesBox);
    x.addEventListener('click', () => { wlMark(NAMES_TIP_KEY); paintNamesTip(); });
    raceBtnsEl.append(namesTipEl);
  }
  if (namesTipEl) namesTipEl.hidden = !show;
  placeNamesTip();
}

function initWelcome() {
  if (fieldMix().mine === 0 && !seriesStarted() && !wlSeen(WELCOME_KEY)) showWelcome();
  paintNamesTip();
  const ownSave = save; save = (...a) => { const r = ownSave(...a); paintNamesTip(); return r; };
  const ro = new ResizeObserver(placeNamesTip); ro.observe(raceBtnsEl); ro.observe($('#frame'));
  new MutationObserver(placeNamesTip).observe(document.documentElement, { attributes: true, attributeFilter: ['data-corner'] });
  raceBtnsEl.addEventListener('transitionend', placeNamesTip);
  new MutationObserver(placeNamesTip).observe($('#menu'), { attributes: true, attributeFilter: ['class'] });
  $('#menu').addEventListener('transitionend', placeNamesTip);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && welcomeEl && !$('#menu').classList.contains('open')) closeWelcome(); });
}
initWelcome();
