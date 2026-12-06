'use strict';
const canvas = $('#track'), g0 = canvas.getContext('2d'), frameEl = $('#frame');
let g = g0;
let W = 0, H = 0, dpr = 1, S = 40, gap = 0, firstFeet = 0, x0 = 0, xf = 0, showAll = true, col = {}, tufts = [], decor = [];
let allNames = true, showNos = false, crowd = false;
let slant = 0;
let form = null;
const raceBtnsEl = $('#raceBtns');
const deskMQ = matchMedia('(min-width: 701px) and (min-height: 521px)');
let exitActChance = .25, exitForce = null;
const EXIT_ACTS = [
  { key: 'trip', weight: 1, len: 1.8, dust: .3, pose: k => tripPose(k),
    lines: ['{n} trips over its own feet on the way out.', 'Down goes {n}! Up again. The win still counts.', '{n} takes a tumble, checks nobody saw, and carries on.'] },
];
let exitActN = 0;
function pickExitAct() {
  if (exitForce) return EXIT_ACTS.find(a => a.key === exitForce) || null;
  if (Math.random() >= exitActChance) return null;
  let r = Math.random() * EXIT_ACTS.reduce((s, a) => s + a.weight, 0);
  return EXIT_ACTS.find(a => (r -= a.weight) < 0) || EXIT_ACTS[EXIT_ACTS.length - 1];
}
const EXIT_WAVE = 1.4, EXIT_PACE = .7, EXIT_WALK = 3.5, EXIT_HOP = .55;
let exiting = null;
function startExit(lv) {
  announceExit(lv.name, entries.length);
  if (reduceMotion) { exiting = null; lineNew = { id: lv.id, t: animT }; return; }
  const def = pickExitAct();
  exiting = Object.assign({}, lv, { t: 0, x: lv.from[0], y: lv.from[1], sz0: lv.from[2] || S, stage: 'wave', d: 0, D: 1, pace: 0, face: 1,
    act: def && { def, at: .2 + Math.random() * .5, t0: null, dusted: false } });
}
function cancelExit() {
  exiting = null; exitSaid = -1e9;
}
function exitSeat() {
  const e = exiting && benched.find(b => b.id === exiting.id);
  if (!e) return null;
  return lineSeats(lineList().concat([e])).seats.find(s => s.e === e) || null;
}
function stepExit(dt) {
  const e = exiting;
  if (!e) return;
  if (entries.some(x => x.id === e.id)) { exiting = null; return; }
  e.t += dt;
  const seat = exitSeat();
  if (!seat || e.t > 15) { exiting = null; return; }
  if (e.stage === 'wave') {
    if (e.t > EXIT_WAVE) { e.stage = 'walk'; e.D = Math.max(1, Math.hypot(seat.ax - e.x, seat.ay - e.y)); e.pace = Math.max(EXIT_PACE * S, e.D / EXIT_WALK); }
    return;
  }
  if (e.stage === 'walk') {
    const a = e.act;
    if (a && a.t0 == null && e.d / e.D >= a.at && e.D > S * 1.5) { a.t0 = e.t; announceExitAct(pick(a.def.lines, exitActN++).replace('{n}', () => e.name)); }
    const busy = a && a.t0 != null && e.t - a.t0 < a.def.len;
    if (busy) { if (a.def.dust != null && !a.dusted && e.t - a.t0 > a.def.dust) { a.dusted = true; puff(e.x + S * .25 * e.face, e.y, 7, S * .5); } return; }
    const dx = seat.ax - e.x, dy = seat.ay - e.y, dist = Math.hypot(dx, dy);
    const left = EXIT_WAVE + EXIT_WALK + (a && a.t0 != null ? a.def.len : 0) - e.t;
    const step = Math.max(e.pace, dist / Math.max(.6, left)) * dt;
    if (Math.abs(dx) > 2) e.face = dx > 0 ? 1 : -1;
    if (dist <= step) { e.x = seat.ax; e.y = seat.ay; e.stage = 'hop'; e.t1 = e.t; return; }
    e.x += dx / dist * step; e.y += dy / dist * step; e.d += step;
    if (e.t > (e.dustAt || 0)) { e.dustAt = e.t + .35; puff(e.x - S * .2 * e.face, e.y, 2, S * .2); }
    return;
  }
  if (e.t - e.t1 >= EXIT_HOP) { exiting = null; lineNew = { id: e.id, t: animT }; lineKey = ''; puff(seat.x, seat.y, 4, seat.s * .4); }
}
function tripPose(k) {
  const e = (a, b) => clamp((k - a) / (b - a), 0, 1), ease = u => u * u * (3 - 2 * u);
  if (k < .3) { const u = ease(e(0, .3)); return Object.assign({}, REST, { lean: .55 * u, flap: .5 + .5 * Math.sin(animT * 40), hop: .06 * Math.sin(u * Math.PI), moving: true, leg: animT * 14 }); }
  if (k < 1.1) { const u = ease(e(.3, .42)); return Object.assign({}, REST, { lean: .55 - .35 * u, sit: u, flat: u, legOut: true, eye: 1, flap: .25 + .1 * Math.sin(animT * 3), bob: -.01 * u }); }
  if (k < 1.4) { const u = 1 - ease(e(1.1, 1.4)); return Object.assign({}, REST, { lean: .2 * u, sit: u, flat: u, legOut: u > .5, eye: u > .5 ? 1 : 0, flap: .3 * u }); }
  const u = e(1.4, 1.8);
  return Object.assign({}, REST, { wiggle: Math.sin(u * Math.PI * 5) * (1 - u), flap: .6 * (1 - u) * (.5 + .5 * Math.sin(animT * 30)), head: .1 * Math.sin(u * Math.PI * 4) * (1 - u) });
}
function drawExit(T0) {
  const e = exiting, seat = exitSeat();
  if (!seat) return;
  const sz = e.stage === 'wave' ? e.sz0 + (S - e.sz0) * clamp(e.t / .5, 0, 1)
    : e.stage === 'walk' ? S + (seat.s - S) * clamp((e.d / e.D - .35) / .65, 0, 1) : seat.s;
  let px = e.x, py = e.y, p, tagA = clamp(e.t / .35, 0, 1);
  const a = e.act, k = a && a.t0 != null ? e.t - a.t0 : -1;
  if (e.stage === 'wave') p = Object.assign({}, REST, { flap: .5 + .5 * Math.sin(animT * 16), hop: Math.abs(Math.sin(animT * 5)) * .08 });
  else if (e.stage === 'walk' && k >= 0 && k < a.def.len) p = Object.assign(a.def.pose(k), { face: e.face });
  else if (e.stage === 'walk') p = Object.assign({}, REST, { face: e.face, moving: true, leg: animT * 8 * clamp(e.pace / (EXIT_PACE * S), 1, 2.5), lean: .05, hop: Math.abs(Math.sin(animT * 4)) * .05, flap: .12 });
  else {
    const u = clamp((e.t - e.t1) / EXIT_HOP, 0, 1);
    tagA = 1 - u;
    px = seat.ax + (seat.x - seat.ax) * u; py = seat.ay + (seat.y - seat.ay) * u - Math.sin(u * Math.PI) * seat.s * 1.1;
    p = Object.assign({}, REST, { flap: .9, crown: true, face: 1 });
  }
  if (e.stage !== 'hop') {
    g.fillStyle = col.ink; g.globalAlpha = .16;
    g.beginPath(); g.ellipse(px, py + sz * .02, sz * .3, sz * .06, 0, 0, TAU); g.fill();
    g.globalAlpha = 1;
  }
  drawChick(g, T0, px, py, sz, variety(e.variety), p, e.wk);
  if (showNos && e.no != null) {
    g.font = `600 ${Math.round((8 + 2 * clamp((sz - seat.s) / Math.max(1, S - seat.s), 0, 1)) * 2) / 2}px ${col.body}`;
    const badge = nameLabel(String(e.no), null, col.ink, true);
    g.drawImage(badge, px - sz * .04 * p.face - badge.lw / 2, py - sz * (.34 + p.hop) - badge.lh / 2, badge.lw, badge.lh);
  }
  if (tagA > 0) { g.globalAlpha = tagA; goldTag(e.name, 'OFF TO THE LINE', px, py - sz * (.95 + p.hop) - 4); g.globalAlpha = 1; }
}
const goldW = new Map();
function goldTag(name, cap, x, y) {
  const big = W >= 600, fName = `800 ${big ? 17 : 14}px ${col.body}`, fCap = `800 ${big ? 10 : 9}px ${col.body}`, nh = big ? 17 : 14, ch = big ? 10 : 9;
  const tw = (t, f) => { const k = t + '|' + f; let w = goldW.get(k); if (w == null) { g.font = f; w = g.measureText(t).width; if (goldW.size > 1000) goldW.clear(); goldW.set(k, w); } return w; };
  const w = Math.max(tw(name, fName), tw(cap, fCap)) + 22, h = ch + nh + 15;
  const lx = clamp(x - w / 2, 4, W - 4 - w), ly = clamp(y - h, 2, H - h - 2);
  g.fillStyle = '#f2c14e'; g.strokeStyle = col.ink; g.lineWidth = 1.5;
  g.beginPath(); g.roundRect(lx, ly, w, h, 10); g.fill(); g.stroke();
  g.fillStyle = '#3a2900'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = fName; g.fillText(name, lx + w / 2, ly + 6 + nh * .85);
  const a = g.globalAlpha; g.font = fCap; g.globalAlpha = a * .75; g.fillText(cap, lx + w / 2, ly + 9 + nh + ch * .8);
  g.globalAlpha = a; g.textAlign = 'left';
}
const LINE_MAX = .55, LINE_FPS = 12, LINE_CHEER = 2.4;
const lineCv = document.createElement('canvas'), lineG = lineCv.getContext('2d');
let lineKey = '', lineAt = -1e9, lineTopPx = 0, lineHits = [], lineNew = null, lineHover = null, cheerT = -1e9, cheerPhase = '', btnSeen = null;
const lineList = () => exiting ? benched.filter(e => e.id !== exiting.id) : benched;
const btnsLeft = () => (document.documentElement.dataset.corner || '').endsWith('l');
function btnBox() {
  if (!raceBtnsEl.classList.contains('folded')) {
    const r = raceBtnsEl.getBoundingClientRect(), c = canvas.getBoundingClientRect();
    const cov = !document.documentElement.dataset.corner ? 0
      : (parseFloat(getComputedStyle(wrapEl).getPropertyValue('--covered')) || 0) * (btnsLeft() ? -1 : 1);
    if (r.width) btnSeen = { l: (r.left - c.left) / ui + cov, r: (r.right - c.left) / ui + cov, t: (r.top - c.top) / ui };
  }
  return btnSeen;
}
function lineAbove(bb) {
  if (!bb) return W < 600;
  return (btnsLeft() ? W - bb.r : bb.l) - 8 < 150;
}
const lineRoom = () => benched.length && lineAbove(btnBox()) ? 30 : 0;
function lineSeats(list) {
  const bb = btnBox(), above = lineAbove(bb), left = above || !btnsLeft();
  const P = W < 600 ? 18 : clamp(S * .36, 18, 24), signW = W < 600 ? 50 : 62, y = above ? bb.t - 5 : H - 7;
  const fx = trackXY(LEN(), H - 4) + S * .36 - 12;
  const lo = left ? 8 + signW + 4 : bb ? bb.r + 14 : 8;
  const hi = left ? Math.min(fx, !above && bb ? bb.l - 14 : W - 8) : fx - signW - 4;
  const span = Math.max(P, Math.min(W * LINE_MAX, hi - lo)), n = list.length;
  let step = P * 1.05;
  while (step > P * .6 && span / step < n) step *= .9;
  const cap = Math.max(1, Math.floor(span / step)), ay = Math.min(y - P * 1.5, H - btnStrip - 12);
  const seats = list.slice(-cap).map((e, k) => {
    const x = left ? lo + P * .5 + k * step : hi - P * .5 - k * step;
    return { e, x, y, s: P, ax: x, ay };
  });
  return { seats, P, y, sx: left ? 8 + signW / 2 : fx - signW / 2 };
}
function linePose(k) {
  const p = idlePose(k + 40, animT);
  p.crown = true; p.lean *= .6;
  if (phase === 'racing' || phase === 'countdown') { p.face = 1; p.head = .05 * Math.sin(animT * 2 + k); }
  const c = animT - cheerT - (k % 6) * .07;
  if (c > 0 && c < LINE_CHEER && !reduceMotion) {
    const f = 1 - c / LINE_CHEER;
    p.face = 1; p.lean = 0; p.head = -.1; p.eye = 0;
    p.flap = (.5 + .5 * Math.sin(animT * 24 + k)) * f + .1; p.hop = Math.abs(Math.sin(c * 7 + k)) * .22 * f;
  }
  return p;
}
function drawLine() {
  if (phase !== cheerPhase) { if (phase === 'finished' && cheerPhase === 'racing') cheerT = animT; cheerPhase = phase; }
  const list = lineList();
  if (!list.length) { lineHits = []; return; }
  const L = lineSeats(exiting && benched.some(b => b.id === exiting.id) ? list.concat([benched.find(b => b.id === exiting.id)]) : list);
  const seats = L.seats.filter(s => !exiting || s.e.id !== exiting.id), P = L.P, fs = W < 600 ? 7.5 : 8.5;
  const top = L.y - Math.max(P * 1.5, P * 1.05 + fs * 1.45 + 6) - 4, topPx = Math.floor(top * dpr), hPx = Math.ceil((L.y + 5) * dpr) - topPx;
  const key = [W, H, dpr, topPx, hPx, L.sx, P, seats.length, list.length, seats.length && seats[0].e.id, seats.length && seats[seats.length - 1].e.id, showNos, col.ink, col.tag, col.body].join('|');
  const cheering = animT - cheerT < LINE_CHEER + .5;
  if (key !== lineKey || (!reduceMotion && (cheering || animT - lineAt >= 1 / LINE_FPS))) {
    if (lineCv.width !== Math.ceil(W * dpr) || lineCv.height !== hPx) { lineCv.width = Math.ceil(W * dpr); lineCv.height = hPx; }
    const gPrev = g; g = lineG;
    try {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, lineCv.width, lineCv.height);
      g.setTransform(dpr, 0, 0, dpr, 0, -topPx);
      const B = { a: dpr, b: 0, c: 0, d: dpr, e: 0, f: -topPx };
      g.fillStyle = col.ink; g.globalAlpha = .14;
      for (const st of seats) { g.beginPath(); g.ellipse(st.x, st.y + P * .02, P * .3, P * .06, 0, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
      const hits = [];
      seats.forEach((st, k) => {
        const p = linePose(k);
        drawChick(g, B, st.x, st.y, P, variety(st.e.variety), p, wearKey(st.e));
        if (showNos && st.e.no != null) {
          g.font = `600 8px ${col.body}`;
          const badge = nameLabel(String(st.e.no), null, col.ink, true);
          g.drawImage(badge, st.x - P * .04 * p.face - badge.lw / 2, st.y - P * (.34 + p.hop) - badge.lh / 2, badge.lw, badge.lh);
        }
        hits.push({ e: st.e, x: st.x, y: st.y - P * .4, r: P * .6, top: st.y - P * 1.4 });
      });
      g.strokeStyle = col.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(L.sx, L.y + 2); g.lineTo(L.sx, L.y - P * .9); g.stroke();
      g.strokeStyle = '#8a5a32'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(L.sx, L.y + 1.5); g.lineTo(L.sx, L.y - P * .9); g.stroke();
      signBoard('WINNERS', String(list.length), L.sx, L.y - P * 1.05, fs);
      lineHits = hits; lineKey = key; lineAt = animT; lineTopPx = topPx;
    } finally { g = gPrev; }
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(lineCv, 0, lineTopPx); g.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function signBoard(top, big, cx, cy, fs) {
  const f1 = `800 ${fs}px ${col.body}`, f2 = `800 ${fs * 1.7}px ${col.body}`;
  g.font = f1; const w1 = g.measureText(top).width; g.font = f2; const w2 = g.measureText(big).width;
  const w = Math.max(w1, w2) + 12, h = fs * 2.9 + 8, y = cy - h / 2;
  g.fillStyle = '#f0d9a6'; g.strokeStyle = col.ink; g.lineWidth = 1.5;
  g.beginPath(); g.roundRect(cx - w / 2, y, w, h, 3); g.fill(); g.stroke();
  g.fillStyle = '#4a3216'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = f1; g.fillText(top, cx, y + 4 + fs * .85);
  g.font = f2; g.fillText(big, cx, y + h - 5);
  g.textAlign = 'left';
}
function raceOf(e) {
  for (let k = winners.length - 1; k >= 0; k--) { const w = winners[k]; if (w.name === e.name && w.variety === e.variety) return w.race; }
  return null;
}
function drawLineTag() {
  let e = null, a = 1;
  if (lineHover && (lineHover.until == null || animT < lineHover.until)) e = lineHover.e;
  else if (lineNew && animT - lineNew.t < 3.5) { e = benched.find(b => b.id === lineNew.id); a = clamp((3.5 - (animT - lineNew.t)) / .4, 0, 1); }
  const h = e && lineHits.find(x => x.e === e);
  if (!h) return;
  const r = raceOf(e);
  g.globalAlpha = a; goldTag(e.name || 'Silkie', r ? `WON RACE ${r}` : 'WINNER', h.x, h.top); g.globalAlpha = 1;
}
function lineToField() { for (const s of lineSeats(lineList()).seats) lastPos.set(s.e.id, [s.x, s.y, s.s]); }
let padPtr = null;
const ptrAt = ev => { const c = canvas.getBoundingClientRect(); return { x: (ev.clientX - c.left) / ui, y: (ev.clientY - c.top) / ui }; };
function lineHitAt({ x, y }) {
  let best = null, bd = 1e9;
  for (const h of lineHits) { const d = Math.hypot(h.x - x, h.y - y); if (d < h.r && d < bd) { bd = d; best = h; } }
  return best;
}
frameEl.addEventListener('pointermove', ev => {
  if (ev.pointerType !== 'mouse') return;
  if (ev.target !== canvas) { padPtr = null; lineHover = null; return; }
  padPtr = ptrAt(ev); const h = lineHitAt(padPtr); lineHover = h ? { e: h.e } : null;
});
frameEl.addEventListener('pointerleave', () => {
  if (lineHover && lineHover.until == null) lineHover = null;
  if (padPtr && padPtr.until == null) padPtr = null;
});
frameEl.addEventListener('pointerdown', ev => {
  if (ev.pointerType === 'mouse' || ev.target !== canvas) return;
  const pt = ptrAt(ev), h = lineHitAt(pt);
  if (h) { lineHover = { e: h.e, until: animT + 3 }; padPtr = null; } else { lineHover = null; padPtr = Object.assign(pt, { until: animT + 3, id: null }); }
});
function fieldTag(pos, order, spotI) {
  const t = padPtr;
  if (!t || lineHover || (t.until != null && animT > t.until)) return;
  let i = t.id != null ? entries.findIndex(e => e.id === t.id) : -1;
  if (i < 0) {
    if (t.id != null) return;
    for (let k = order.length - 1; k >= 0 && i < 0; k--) {
      const j = order[k], [px, py, p, sz] = pos[j];
      if (!inCard(j) && Math.abs(t.x - px) < sz * .42 && t.y > py - sz * (.85 + p.hop) && t.y < py + sz * .05) i = j;
    }
    if (i < 0) return;
    if (t.until != null) t.id = entries[i].id;
  }
  if (i === spotI || inCard(i)) return;
  const [px, py, p, sz] = pos[i], e = entries[i];
  goldTag(e.name || 'Silkie ' + (i + 1), '#' + e.no, px, py - sz * (.95 + p.hop) - 4);
}
let btnBase = 46;
let btnStrip = 46;
const SPOT_EVERY = 3;
let spot = null, spotQ = [];
let walkIn = false;
let waitAt = null;
let autoGrid = false;
const inGrid = () => !!form && (waitAt ? waitAt === 'grid' : autoGrid);
function readTokens() {
  const cs = getComputedStyle(document.documentElement), t = n => cs.getPropertyValue(n).trim();
  col = { pad: t('--paddock'), pad2: t('--paddock-2'), ink: t('--paddock-ink'), tag: t('--paddock-tag'), berry: '#c2456b', display: t('--font-display'), body: t('--font-body') };
  if (theme.pad) {
    const sky = /^#([0-9a-f]{6})$/i.exec(t('--sky')), dark = sky && parseInt(sky[1].slice(2, 4), 16) < 90, night = [0x16, 0x26, 0x4f];
    const dim = h => dark ? '#' + [1, 3, 5].map((i, j) => Math.round(parseInt(h.slice(i, i + 2), 16) * .84 + night[j] * .16).toString(16).padStart(2, '0')).join('') : h;
    col.pad = dim(theme.pad); col.pad2 = dim(theme.pad2);
  }
  frameEl.style.background = col.pad;
}
function layout() {
  const n = entries.length;
  W = frameEl.clientWidth / ui; if (!W) return;
  const narrow = W < 600, top = 44;
  const fs = document.fullscreenElement === frameEl;
  const fb = parseFloat(getComputedStyle(frameEl).borderTopWidth) * 2 || 0;
  const band = bandHeight();
  const bh = raceBtnsEl.offsetHeight;
  if (bh) btnBase = (bh + parseFloat(getComputedStyle(raceBtnsEl).bottom) + 4) / ui;
  btnStrip = btnBase + lineRoom();
  H = (fs ? frameEl.clientHeight / ui : Math.max(180, (window.innerHeight - (frameEl.getBoundingClientRect().top + window.scrollY) - fb) / ui)) - band;
  canvas.style.marginTop = band * ui + 'px';
  S = clamp((H - top - 16) / n * 1.35, narrow ? 26 : 30, narrow ? 46 : 66);
  crowd = allNames && n > 14;
  if (crowd) {
    S = narrow ? 30 : 42;
    gap = Math.min(S * 1.1, (H - top - 12 - S * .84) / (n - 1));
  }
  dpr = Math.min(3, ui * Math.min(2, window.devicePixelRatio || 1));
  canvas.style.height = H * ui + 'px';
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  const lastFeet = H - 12 - btnStrip;
  firstFeet = top + S * .84;
  if (!crowd) gap = n > 1 ? Math.min(S * 1.1, (lastFeet - firstFeet) / (n - 1)) : 0;
  firstFeet += (lastFeet - firstFeet - gap * (n - 1)) / 2;
  showAll = allNames;
  let lwMax = 0;
  if (showAll) {
    g.font = crowd ? CROWD_FONT() : `600 12px ${col.body}`;
    for (const e of entries) lwMax = Math.max(lwMax, fitName(e.name || 'Silkie').w);
  }
  x0 = Math.max(showAll ? (crowd ? 26 : 16) + lwMax + S * .52 : 0, 8 + S * 1.21 * 1.4);
  xf = W - 12 - S * 2.15;
  slant = crowd && gap < S * .5 ? Math.min(W * .18, (H - top) * .35) : 0;
  const crowdGap = (lastFeet - top - (narrow ? 30 : 42) * .84) / Math.max(1, n - 1);
  autoGrid = crowd ? gap < 16 : crowdGap < 16;
  form = null;
  if (n >= 2) {
    const availH = H - top - 10 - btnStrip, availW = W - 16, named = crowd || showAll;
    let nameW = 0;
    if (named) {
      g.font = crowd ? `600 13px ${col.body}` : `600 12px ${col.body}`;
      const widths = entries.map(e => Math.min(130, g.measureText(e.name || 'Silkie 000').width)).sort((a, b) => a - b);
      nameW = (widths[Math.floor(widths.length * .9)] || 60) + (crowd ? 0 : 14);
    }
    const kmax = crowd ? Math.max(1, Math.min(1.7, S * .9 / 22)) : clamp(S / 22, 1, 3), fontK = k => crowd ? k : 1;
    const needAt = k => fontK(k) * nameW + k * (22 * .55 + 18);
    let k = kmax, rows, C;
    for (; ; k = Math.round((k - .05) * 100) / 100) {
      rows = Math.max(1, Math.floor(availH / (22 * k))); C = Math.ceil(n / rows);
      if (k <= 1 || availW / C >= needAt(k)) break;
    }
    k = Math.max(1, k);
    const need = needAt(k), Cmax = Math.max(C, Math.floor(availW / need));
    C = clamp(Math.ceil(n / Math.max(1, Math.floor(availH / (22 * k * 1.35)))), C, Cmax);
    const R = Math.ceil(n / C), ch = Math.min(availH / R, 22 * k * 1.35);
    const cw = Math.min(availW / C, need * 1.5);
    form = { R, C, ch, cw, s: 22 * k, k, ox: (availW - C * cw) / 2, oy: (availH - R * ch) / 2 };
  }
  const r = mulberry32(99);
  tufts = Array.from({ length: Math.round(W / 22) }, () => [r(), r(), r()]);
  scatterDecor();
}
const feetY = i => firstFeet + gap * i;
const LINE_TOP = 40, lineFoot = () => H - 2;
const offAtY = y => slant * clamp(1 - (y - LINE_TOP) / Math.max(1, lineFoot() - LINE_TOP), 0, 1);
const LEN = () => race ? race.L : raceUnits();
const trackXY = (x, y) => x0 + offAtY(y) + (xf - slant - x0) * x / LEN();
const metresOf = u => u * .03, trackFt = () => feetOf(metresOf(LEN()));
const marks = () => { const ft = trackFt(), st = [1, 2, 5, 10, 20, 25].find(s => ft / s <= 6) || 50, out = []; for (let k = st; k < ft - .05; k += st) out.push(k / ft); return out; };
const trackX = (x, i) => trackXY(x, feetY(i));
const CROWD_FONT = () => `500 15px ${col.body}`, GRID_FONT = () => `600 ${form ? Math.round(13 * form.k * 2) / 2 : 13}px ${col.body}`;
const countdownLen = () => walkIn ? 3 : 1.8;
const formPos = i => { const c = Math.floor(i / form.R), r = i % form.R; return [8 + form.ox + (c + 1) * form.cw - form.s * .45, 44 + form.oy + (r + 1) * form.ch - 3]; };

function tag(text, x, y, align) {
  g.font = `700 10px ${col.body}`;
  const w = g.measureText(text).width + 12, left = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  g.fillStyle = col.tag; g.strokeStyle = col.ink; g.lineWidth = 1.5;
  g.beginPath(); g.roundRect(left, y - 9, w, 18, 5); g.fill(); g.stroke();
  g.fillStyle = col.ink; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText(text, left + 6, y + .5);
}

function scatterDecor() {
  decor = [];
  if (!theme.ground || !W) return;
  const r = mulberry32(strHash(themeKey) % 100000 + 7), k = clamp(S / 44, .75, 1.3);
  const n = clamp(Math.round(W * (H - 50) / 5200), 14, 150);
  for (let q = 0; q < n; q++) {
    const [kind, pal] = theme.ground[Math.floor(r() * theme.ground.length)], x = r() * W, y = 46 + r() * (H - 52), xe = trackXY(LEN(), y) + S * .36;
    if (x > xe - 12 && x < xe + 24) continue;
    decor.push({ k: kind, x, y, s: k * (.8 + r() * .45), c: pal ? pal[Math.floor(r() * pal.length)] : null, rot: (r() - .5) * 2.4 });
  }
  decor.sort((a, b) => a.y - b.y);
}
function pumpkin(x, y, s, face) {
  g.fillStyle = '#5b7a2e'; g.fillRect(x - .8 * s, y - 5.4 * s, 1.6 * s, 2.4 * s);
  for (const [dx, rx, ry] of [[-2.3, 2.9, 3.4], [2.3, 2.9, 3.4], [0, 2.9, 3.7]]) { g.beginPath(); g.ellipse(x + dx * s, y, rx * s, ry * s, 0, 0, TAU); inked(g, '#f08a2c', .9); }
  if (face) {
    g.fillStyle = '#3a2f55'; g.beginPath();
    for (const sx of [-1, 1]) { g.moveTo(x + sx * 1.9 * s, y - 1.6 * s); g.lineTo(x + sx * .7 * s, y - .2 * s); g.lineTo(x + sx * 2.6 * s, y - .2 * s); }
    g.moveTo(x - 2.4 * s, y + 1 * s); g.lineTo(x + 2.4 * s, y + 1 * s); g.lineTo(x, y + 2.6 * s);
    g.fill();
  }
}
function drawItem(k, x, y, s, c, rot) {
  switch (k) {
    case 'daisy': daisy(g, x, y, 3 * s, c || '#fbfbf6', .9); break;
    case 'sunflower': daisy(g, x, y, 3.4 * s, '#f6c632', .9, '#7a4a22'); break;
    case 'petal': g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 2.6 * s, 1.3 * s, rot, 0, TAU); g.fill(); break;
    case 'leaf':
      g.save(); g.translate(x, y); g.rotate(rot);
      g.beginPath(); g.moveTo(-5 * s, 0); g.quadraticCurveTo(0, -3.3 * s, 5 * s, 0); g.quadraticCurveTo(0, 3.3 * s, -5 * s, 0); inked(g, c, .9);
      g.beginPath(); g.moveTo(-6.2 * s, 0); g.lineTo(3.5 * s, 0); g.lineWidth = .8; g.stroke();
      g.restore(); break;
    case 'acorn':
      g.beginPath(); g.ellipse(x, y + .6 * s, 2.5 * s, 3 * s, 0, 0, TAU); inked(g, '#b07a3c', .9);
      g.beginPath(); g.ellipse(x, y - 1.6 * s, 3.1 * s, 1.7 * s, 0, 0, TAU); inked(g, '#7a5230', .9);
      g.beginPath(); g.moveTo(x, y - 3.2 * s); g.lineTo(x + .8 * s, y - 4.6 * s); g.lineWidth = 1.1; g.stroke(); break;
    case 'drift':
      g.beginPath(); g.ellipse(x, y, (8 + Math.abs(rot) * 4) * s, 2.6 * s, 0, Math.PI, TAU); g.closePath();
      g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = INK; g.globalAlpha *= .3; g.lineWidth = 1; g.stroke(); g.globalAlpha = .92; break;
    case 'sparkle':
      g.strokeStyle = '#7fa6d8'; g.lineWidth = 1.1; g.beginPath();
      g.moveTo(x - 3 * s, y); g.lineTo(x + 3 * s, y); g.moveTo(x, y - 3 * s); g.lineTo(x, y + 3 * s); g.stroke(); break;
    case 'clover': shamrock(g, x, y, 3 * s, .9); break;
    case 'pebble':
      g.beginPath(); g.ellipse(x, y, 2.4 * s, 1.6 * s, rot * .4, 0, TAU); inked(g, '#c9c3b6', .7);
      g.beginPath(); g.ellipse(x + 3.4 * s, y + 1 * s, 1.4 * s, 1 * s, rot, 0, TAU); inked(g, '#b8b1a2', .6); break;
    case 'straw':
      g.strokeStyle = '#d9b75e'; g.lineWidth = 1.2; g.beginPath();
      for (let q = 0; q < 4; q++) { const a = rot + (q - 1.5) * .35, l = (4 + q % 2 * 2) * s; g.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l * .5); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * .5); }
      g.stroke(); break;
    case 'tuft':
      g.strokeStyle = '#6f9a4a'; g.lineWidth = 1.3; g.beginPath();
      for (const [dx, h] of [[-3, 5], [-1.2, 7], [.6, 8], [2.4, 6], [4, 4.5]]) { g.moveTo(x + dx * s, y); g.lineTo(x + (dx * 1.35 + rot * .8) * s, y - h * s); }
      g.stroke(); break;
    case 'egg':
      g.save(); g.translate(x, y); g.rotate(rot * .3);
      g.beginPath(); g.ellipse(0, 0, 2.9 * s, 3.8 * s, 0, 0, TAU); inked(g, c, .9);
      g.beginPath(); for (let q = 0; q <= 6; q++) g.lineTo(-2.7 * s + q * .9 * s, (q % 2 ? -.8 : .5) * s);
      g.strokeStyle = '#fbfbf6'; g.lineWidth = 1.1; g.stroke();
      g.restore(); break;
    case 'candycorn': {
      const tri = () => { g.beginPath(); g.moveTo(x - 3 * s, y + 2.5 * s); g.lineTo(x + 3 * s, y + 2.5 * s); g.lineTo(x, y - 4.5 * s); g.closePath(); };
      tri(); g.fillStyle = '#fbfbf6'; g.fill();
      g.save(); tri(); g.clip();
      g.fillStyle = '#f08a2c'; g.fillRect(x - 4 * s, y - 2.1 * s, 8 * s, 4.6 * s);
      g.fillStyle = '#f8d34a'; g.fillRect(x - 4 * s, y + .3 * s, 8 * s, 2.2 * s);
      g.restore(); tri(); g.strokeStyle = INK; g.lineWidth = .9; g.stroke(); break;
    }
    case 'pumpkin': pumpkin(x, y, s * .9, false); break;
    case 'jack': pumpkin(x, y, s, true); break;
    case 'present':
      g.beginPath(); g.rect(x - 4 * s, y - 6 * s, 8 * s, 6.5 * s); inked(g, c, .9);
      g.strokeStyle = '#fbfbf6'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y - 6 * s); g.lineTo(x, y + .5 * s); g.moveTo(x - 4 * s, y - 3 * s); g.lineTo(x + 4 * s, y - 3 * s); g.stroke();
      g.beginPath(); g.ellipse(x - 1.4 * s, y - 7 * s, 1.4 * s, .9 * s, .5, 0, TAU); g.ellipse(x + 1.4 * s, y - 7 * s, 1.4 * s, .9 * s, -.5, 0, TAU); inked(g, '#fbfbf6', .8); break;
    case 'candycane': {
      g.beginPath(); g.moveTo(x + 1.6 * s, y + 4 * s); g.lineTo(x + 1.6 * s, y - 2 * s); g.arc(x, y - 2 * s, 1.6 * s, 0, Math.PI, true);
      g.lineCap = 'butt'; g.strokeStyle = INK; g.lineWidth = 3.4; g.stroke();
      g.strokeStyle = '#fbfbf6'; g.lineWidth = 2; g.stroke();
      g.setLineDash([1.6, 1.6]); g.strokeStyle = '#e2483d'; g.stroke(); g.setLineDash([]); g.lineCap = 'round'; break;
    }
  }
}
function drawGroundDecor() {
  g.globalAlpha = .92; g.lineJoin = 'round'; g.lineCap = 'round';
  for (const d of decor) drawItem(d.k, d.x, d.y, d.s, d.c, d.rot);
  g.globalAlpha = 1;
}
function strung(d) {
  const lights = d.k === 'lights', y0 = lights ? 11 : 10, sag = lights ? 12 : 14, n = lights ? 6 : 5;
  let idx = 0;
  for (let x1 = -44; x1 < W; x1 += 68) {
    const x2 = x1 + 68, cx = (x1 + x2) / 2, cy = y0 + sag;
    g.strokeStyle = col.ink; g.globalAlpha = .6; g.lineWidth = 1.1;
    g.beginPath(); g.moveTo(x1, y0); g.quadraticCurveTo(cx, cy, x2, y0); g.stroke(); g.globalAlpha = 1;
    for (let q = 0; q < n; q++, idx++) {
      const t = (q + .5) / n, bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2, by = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y0;
      const c = d.c[idx % d.c.length];
      if (lights) {
        const lit = reduceMotion || Math.sin(animT * 2.2 + idx * 2.1) > -.35;
        if (lit) { g.globalAlpha = .28; g.fillStyle = c; g.beginPath(); g.arc(bx, by + 4, 6.5, 0, TAU); g.fill(); g.globalAlpha = 1; }
        g.globalAlpha = lit ? 1 : .55; g.beginPath(); g.ellipse(bx, by + 4, 2.3, 3.3, 0, 0, TAU); inked(g, c, .8); g.globalAlpha = 1;
        g.fillStyle = col.ink; g.fillRect(bx - 1.4, by - .2, 2.8, 1.8);
      } else { g.beginPath(); g.moveTo(bx - 4.2, by - .5); g.lineTo(bx + 4.2, by - .5); g.lineTo(bx, by + 9); g.closePath(); inked(g, c, .9); }
    }
  }
}
function drawFenceDecor(lightsOnly) {
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const d of theme.fence) {
    if ((d.k === 'lights') !== lightsOnly) continue;
    if (d.k === 'wood') {
      const rail = y => { g.beginPath(); g.rect(-4, y - 2.8, W + 8, 5.6); inked(g, '#d2a86f', 1.2);
        g.strokeStyle = '#a87c48'; g.globalAlpha = .55; g.lineWidth = .8; g.beginPath();
        for (let x = 10; x < W; x += 31) { g.moveTo(x, y - .6); g.lineTo(x + 14, y - .6); }
        g.stroke(); g.globalAlpha = 1; };
      g.fillStyle = 'rgba(28,47,94,.12)'; g.fillRect(0, 18.4, W, 2); g.fillRect(0, 30.4, W, 2);
      rail(15); rail(27);
      for (let x = 24; x < W; x += 68) {
        g.beginPath(); g.moveTo(x - 3.6, 38); g.lineTo(x - 3.6, 7.5); g.lineTo(x, 5); g.lineTo(x + 3.6, 7.5); g.lineTo(x + 3.6, 38); g.closePath(); inked(g, '#b98a54', 1.2);
        g.strokeStyle = '#8a6136'; g.globalAlpha = .6; g.lineWidth = .8; g.beginPath(); g.moveTo(x - 1, 11); g.lineTo(x - 1, 34); g.stroke(); g.globalAlpha = 1;
      }
    } else if (d.k === 'snow') {
      const r = mulberry32(5), p = new Path2D();
      for (const y of [15, 27]) for (let x = -4; x < W + 8; x += 7 + r() * 5) { const rx = 4 + r() * 3; p.moveTo(x + rx, y - 1.6); p.ellipse(x, y - 1.6, rx, 1.8 + r() * .8, 0, 0, TAU); }
      for (let x = 24; x < W; x += 68) { p.moveTo(x + 5, 6); p.ellipse(x, 6, 5, 3, 0, 0, TAU); }
      g.strokeStyle = col.ink; g.globalAlpha = .3; g.lineWidth = 1.6; g.stroke(p); g.globalAlpha = 1;
      g.fillStyle = '#ffffff'; g.fill(p);
    } else if (d.k === 'bunting' || d.k === 'lights') strung(d);
    else if (d.k === 'leafy') {
      g.strokeStyle = '#7a5230'; g.lineWidth = 1.3; g.beginPath();
      for (let x = 0; x <= W; x += 4) g.lineTo(x, 15 + Math.sin(x / 9) * 1.6);
      g.stroke();
      for (let x = 4, q = 0; x < W; x += 9, q++) drawItem('leaf', x, 15 + (q % 2 ? 3 : -3), .72, d.c[q % d.c.length], q % 2 ? .6 : -.6);
    } else if (d.k === 'tops') {
      let q = 0;
      for (let x = 24; x < W; x += 68, q++) drawItem(d.t, x, 6, 1.35, d.c ? d.c[q % d.c.length] : null, 0);
    }
  }
}
function drawAir() {
  const t = reduceMotion ? 0 : animT, kS = clamp(S / 44, .8, 1.3), area = W * H;
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const a of theme.air) {
    const k = a.k;
    if (k === 'snow' || k === 'petals' || k === 'leaves') {
      const n = Math.round(clamp(area / 6500, 24, 110) * (k === 'snow' ? 1 : k === 'petals' ? .4 : .22));
      const [v0, dv, sway] = k === 'snow' ? [16, 18, 10] : k === 'petals' ? [14, 12, 18] : [18, 12, 24];
      for (let q = 0; q < n; q++) {
        const hx = hash(q * 4 + 1), hy = hash(q * 4 + 2), hs = hash(q * 4 + 3), c = a.c ? a.c[Math.floor(hash(q * 4 + 4) * a.c.length)] : null;
        const y = (hy * (H + 20) + t * (v0 + hs * dv)) % (H + 20) - 10;
        let x = hx * W + Math.sin(t * (.6 + hs * .8) + q * 1.7) * sway; x = ((x % W) + W) % W;
        if (k === 'snow') {
          g.globalAlpha = .9; g.beginPath(); g.arc(x, y, (1.3 + hs * 1.9) * kS, 0, TAU);
          g.fillStyle = '#ffffff'; g.fill(); g.globalAlpha = .25; g.strokeStyle = col.ink; g.lineWidth = 1; g.stroke();
        } else if (k === 'petals') {
          g.globalAlpha = .85; g.fillStyle = c; g.beginPath();
          g.ellipse(x, y, 3 * kS, (.4 + 1.3 * Math.abs(Math.cos(t * 2 + q))) * kS, t * 1.5 + q, 0, TAU); g.fill();
        } else { g.globalAlpha = .92; drawItem('leaf', x, y, .9 * kS, c, t * 1.8 + q); }
      }
    } else {
      const bats = k === 'bats', n = Math.round(clamp(W / (bats ? 260 : 220), bats ? 2 : 3, bats ? 5 : 6));
      for (let q = 0; q < n; q++) {
        const hx = hash(q * 5 + 21), hy = hash(q * 5 + 22), hs = hash(q * 5 + 23), dir = hash(q * 5 + 24) > .5 ? 1 : -1;
        const x = ((hx * W + t * (bats ? 44 + hs * 20 : 18 + hs * 14) * dir) % (W + 40) + W + 40) % (W + 40) - 20;
        const y = bats ? 48 + hy * H * .5 + Math.sin(t * 2.2 + q) * 10 : 60 + hy * (H - 100) + Math.sin(t * 1.4 + q * 2) * 22 + Math.sin(t * 3.1 + q) * 6;
        const ax = dpr * dir * kS, ay = dpr * kS;
        g.setTransform(ax, 0, 0, ay, x * dpr, y * dpr); g.globalAlpha = bats ? .85 : 1;
        if (bats) {
          const f = Math.sin(t * 16 + q * 2);
          g.beginPath();
          for (const s of [-1, 1]) {
            g.moveTo(0, 0); g.quadraticCurveTo(s * 4, -5 - f * 4, s * 9, -2 - f * 5);
            g.lineTo(s * 7, 1); g.quadraticCurveTo(s * 5.5, -.5, s * 4.5, 1.5); g.quadraticCurveTo(s * 2.5, 0, 0, 2); g.closePath();
          }
          g.ellipse(0, .5, 1.8, 2.4, 0, 0, TAU);
          g.fillStyle = '#2a2440'; g.fill();
        } else {
          const f = .25 + .75 * Math.abs(Math.sin(t * 14 + q * 3)), c = a.c[q % a.c.length];
          g.setTransform(ax * f, 0, 0, ay, x * dpr, y * dpr);
          g.beginPath(); g.ellipse(-2.6, -2.6, 4.6, 3.4, -.5, 0, TAU); inked(g, c, .8);
          g.beginPath(); g.ellipse(-2, 1.8, 3.2, 2.4, .4, 0, TAU); inked(g, c, .8);
          g.setTransform(ax, 0, 0, ay, x * dpr, y * dpr);
          g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-1, 3); g.lineTo(1.5, -3); g.stroke();
        }
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
  }
  g.globalAlpha = 1;
}

const labelCache = new Map(), fitCache = new Map();
function fitName(raw, cap = crowd ? 150 : 104) {
  const k = raw + '|' + g.font + '|' + cap;
  let f = fitCache.get(k);
  if (!f) {
    let name = raw;
    if (g.measureText(name).width > cap) { while (name.length > 3 && g.measureText(name + '…').width > cap) name = name.slice(0, -1); name += '…'; }
    f = { name, w: g.measureText(name).width };
    if (fitCache.size > 4000) fitCache.clear();
    fitCache.set(k, f);
  }
  return f;
}
function nameLabel(text, w, color, small) {
  const k = text + '|' + color + '|' + col.tag + '|' + col.ink + '|' + dpr + '|' + g.font;
  let c = labelCache.get(k);
  if (!c) {
    const px = parseFloat(/(\d+(?:\.\d+)?)px/.exec(g.font)[1]);
    if (w == null) w = g.measureText(text).width;
    const pad = small ? Math.round(px * .4) : 5, hh = small ? Math.round(px * 1.4) : Math.round(px + 8), lw = w + pad * 2 + 2;
    c = document.createElement('canvas'); c.width = Math.ceil(lw * dpr); c.height = Math.ceil(hh * dpr);
    const x = c.getContext('2d');
    x.scale(dpr, dpr); x.font = g.font; x.textBaseline = 'middle';
    x.fillStyle = col.tag; x.strokeStyle = col.ink; x.lineWidth = small ? px / 10 : 1.3;
    x.beginPath(); x.roundRect(1, 1, lw - 2, hh - 2, small ? hh / 2 - 1 : 6); x.fill(); x.stroke();
    x.fillStyle = color; x.fillText(text, pad + 1, hh / 2 + .5);
    c.lw = lw; c.lh = hh;
    if (labelCache.size > 2000) labelCache.clear();
    labelCache.set(k, c);
  }
  return c;
}

const PLATE = ['#f2c14e', '#a9b3c1', '#c98042'];
function plateOf(i) {
  if (plates === 'off' || !platesN) return 0;
  const c = race.chicks[i], done = c.place && c.place <= platesN ? c.place : 0;
  if (phase === 'finished') return plates === 'race' ? 0 : done;
  if (phase !== 'racing') return 0;
  if (plates === 'finish') return done;
  const k = topRank.indexOf(i) + 1;
  return k <= platesN ? k : 0;
}
function drawPlate(k, px, py, sz, p, nm, color) {
  g.font = `700 ${W < 600 ? 14 : 17}px ${col.body}`;
  const lab = nameLabel(nm, null, color);
  let lx = px - sz * .62 - lab.lw;
  if (lx < 5) lx = px + sz * .66;
  const ly = py - sz * .5 - lab.lh / 2 - p.hop * sz;
  g.fillStyle = PLATE[k - 1]; g.strokeStyle = col.ink; g.lineWidth = 1.5;
  g.beginPath(); g.roundRect(lx - 4, ly - 4, lab.lw + 8, lab.lh + 8, 10); g.fill(); g.stroke();
  g.drawImage(lab, lx, ly, lab.lw, lab.lh);
}

const HAWK_LEAD = [[.10, .06], [.17, .26], [.18, .46], [.15, .58], [.10, .76], [.05, .9]];
const HAWK_FINGERS = [[.01, 1.0], [-.055, .985], [-.105, .945], [-.145, .885], [-.175, .81]];
const HAWK_TRAIL = [[-.2, .7], [-.215, .5], [-.19, .3], [-.13, .13], [-.07, .06]];
function hawkParts(flex) {
  const parts = [], k = 1 - .1 * Math.abs(flex), sw = .04 * flex;
  const pt = (x, y, s) => [x + sw * y * y, s * y * k];
  const smooth = (p, pts) => {
    for (let i = 1; i < pts.length - 1; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1]; p.quadraticCurveTo(x1, y1, (x1 + x2) / 2, (y1 + y2) / 2); }
    p.lineTo(...pts[pts.length - 1]);
  };
  let p = new Path2D(); parts.push(p);
  p.ellipse(.02, 0, .3, .085, 0, 0, TAU); p.ellipse(.33, 0, .085, .062, 0, 0, TAU);
  p.moveTo(.4, -.022); p.lineTo(.46, 0); p.lineTo(.4, .022); p.closePath();
  p = new Path2D(); parts.push(p);
  p.moveTo(-.2, -.055); p.lineTo(-.56, -.15); p.quadraticCurveTo(-.63, 0, -.56, .15); p.lineTo(-.2, .055); p.closePath();
  for (const s of [-1, 1]) {
    p = new Path2D(); parts.push(p);
    const lead = HAWK_LEAD.map(([x, y]) => pt(x, y, s));
    p.moveTo(...lead[0]); smooth(p, lead);
    HAWK_FINGERS.forEach(([fx, fy], i) => {
      const [tx, ty] = pt(fx, fy, s), nxt = HAWK_FINGERS[i + 1];
      p.quadraticCurveTo(tx + .02, ty - s * .04 * k, tx, ty);
      if (nxt) { const [nx, ny] = pt((fx + nxt[0]) / 2 + .005, (fy + nxt[1]) / 2 - .1, s); p.quadraticCurveTo(tx - .012, ty - s * .02 * k, nx, ny); }
    });
    const trail = HAWK_TRAIL.map(([x, y]) => pt(x, y, s));
    p.lineTo(...trail[0]); smooth(p, trail); p.closePath();
  }
  return parts;
}
const hawkCv = document.createElement('canvas'), hawkG = hawkCv.getContext('2d');
function drawHawk(x, y, span, ang, flex, alpha) {
  const size = Math.ceil(span * 1.3), px = Math.ceil(size * dpr), off = 10000;
  if (hawkCv.width !== px) hawkCv.width = hawkCv.height = px; else hawkG.clearRect(0, 0, px, px);
  hawkG.save(); hawkG.translate(px / 2, px / 2); hawkG.rotate(ang); hawkG.scale(span * dpr / 2, span * dpr / 2);
  hawkG.fillStyle = col.ink; for (const part of hawkParts(flex)) hawkG.fill(part);
  hawkG.restore();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.shadowColor = col.ink; g.shadowBlur = span * .012 * dpr; g.shadowOffsetX = off; g.globalAlpha = alpha;
  g.drawImage(hawkCv, Math.round((x - size / 2) * dpr) - off, Math.round((y - size / 2) * dpr));
  g.restore();
}
const bgCanvas = document.createElement('canvas'), bgG = bgCanvas.getContext('2d');
let bgKey = '';
function drawStatic() {
  const n = entries.length;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = col.pad; g.fillRect(0, 0, W, H);
  if (n <= 16 && gap > 0) {
    g.fillStyle = col.pad2;
    for (let i = 0; i < n; i += 2) g.fillRect(0, feetY(i) - gap * .72, W, gap);
  }
  g.strokeStyle = col.ink; g.globalAlpha = .2; g.lineWidth = 1.3; g.lineCap = 'round';
  g.beginPath();
  for (const [u, v, w] of tufts) {
    const x = u * W, y = 48 + v * (H - 54), h = 3 + w * 4;
    g.moveTo(x - 3, y - h); g.lineTo(x, y); g.lineTo(x + 3, y - h - 1);
  }
  g.stroke();
  g.globalAlpha = 1;
  if (decor.length) drawGroundDecor();
  g.strokeStyle = col.ink; g.globalAlpha = .38; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, 15); g.lineTo(W, 15); g.moveTo(0, 27); g.lineTo(W, 27);
  for (let x = 24; x < W; x += 68) { g.moveTo(x, 7); g.lineTo(x, 36); }
  g.stroke();
  g.globalAlpha = 1;
  if (theme.fence) drawFenceDecor(false);
  const sx = y => trackXY(0, y) + S * .36, fx = y => trackXY(LEN(), y) + S * .36, yb = lineFoot();
  g.strokeStyle = col.ink; g.lineWidth = 2; g.setLineDash([6, 6]);
  g.beginPath(); g.moveTo(sx(LINE_TOP), LINE_TOP); g.lineTo(sx(yb), yb); g.stroke(); g.setLineDash([]);
  for (let y = LINE_TOP, r = 0; y < yb; y += 6, r++) {
    const y2 = Math.min(y + 6, yb), a = fx(y), b = fx(y2);
    for (let cx = 0; cx < 2; cx++) {
      g.fillStyle = (r + cx) % 2 ? col.ink : col.tag;
      g.beginPath(); g.moveTo(a + cx * 6, y); g.lineTo(a + cx * 6 + 6, y); g.lineTo(b + cx * 6 + 6, y2); g.lineTo(b + cx * 6, y2); g.closePath(); g.fill();
    }
  }
  g.strokeStyle = col.ink; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(fx(LINE_TOP), LINE_TOP); g.lineTo(fx(LINE_TOP) + 12, LINE_TOP); g.lineTo(fx(yb) + 12, yb); g.lineTo(fx(yb), yb); g.closePath(); g.stroke();
  const xs = sx(LINE_TOP), xe = fx(LINE_TOP);
  g.globalAlpha = .45; g.lineWidth = 1.5;
  for (const f of marks()) { const x = xs + (xe - xs) * f; g.beginPath(); g.moveTo(x, 40); g.lineTo(x, 48); g.stroke(); }
  g.globalAlpha = 1;
}
const cardHide = new Set(), cardBack = new Set();
const inCard = i => (cardHide.has(i) && phase === 'finished' && !resultsEl.hidden) || cardBack.has(i);
const CONFETTI = ['#ef5b5b', '#f8a23d', '#f6dd55', '#5cbf6b', '#4f86d6', '#9b5fc6', '#f7b9c6'];
const confetti = [];
let confT = 0;
function celebrate([px, py, p, sz], r) {
  if (reduceMotion) return;
  const dt = clamp(animT - confT, 0, .1); confT = animT;
  const cx = px, cy = py - sz * (.6 + p.hop);
  const add = k => { for (let q = 0; q < k; q++) {
    const a = -Math.PI / 2 + (Math.random() - .5) * 2.4, v = sz * (2.5 + Math.random() * 4);
    confetti.push({ x: cx + (Math.random() - .5) * sz * .4, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: Math.random() * TAU, vr: (Math.random() - .5) * 14,
      w: sz * (.07 + Math.random() * .05), h: sz * (.035 + Math.random() * .03), c: CONFETTI[Math.floor(Math.random() * CONFETTI.length)], life: 2.2 + Math.random() * 1.4 });
  } };
  if (!r.burst) { r.burst = true; add(70); }
  else if (dt > 0 && confetti.length < 160 && Math.random() < dt * 14) add(1);
  for (let k = confetti.length - 1; k >= 0; k--) {
    const f = confetti[k];
    f.vy += sz * 7 * dt; f.vx *= 1 - 1.6 * dt; f.vy *= 1 - 1.2 * dt;
    f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt; f.life -= dt;
    if (f.life <= 0 || f.y > H) { confetti.splice(k, 1); continue; }
    const co = Math.cos(f.rot) * dpr, si = Math.sin(f.rot) * dpr;
    g.setTransform(co, si, -si, co, f.x * dpr, f.y * dpr); g.globalAlpha = Math.min(1, f.life * 2);
    g.fillStyle = f.c; g.fillRect(-f.w / 2, -f.h / 2, f.w, f.h * Math.abs(Math.cos(f.rot * 1.7)) + .5);
  }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1;
  for (let k = 0; k < 7; k++) {
    const a = animT * .9 + k * TAU / 7, rr = sz * (.75 + .18 * Math.sin(animT * 2 + k)), tw = Math.max(0, Math.sin(animT * 5 + k * 1.9));
    if (tw < .05) continue;
    const sx = cx + Math.cos(a) * rr, sy = cy + Math.sin(a) * rr * .8, s2 = sz * .1 * tw;
    g.beginPath();
    g.moveTo(sx, sy - s2 * 1.6); g.quadraticCurveTo(sx, sy, sx + s2, sy); g.quadraticCurveTo(sx, sy, sx, sy + s2 * 1.6);
    g.quadraticCurveTo(sx, sy, sx - s2, sy); g.quadraticCurveTo(sx, sy, sx, sy - s2 * 1.6);
    g.fillStyle = k % 3 ? '#f6dd55' : '#fffbe6'; g.fill(); g.strokeStyle = col.ink; g.lineWidth = .8; g.globalAlpha = .9; g.stroke(); g.globalAlpha = 1;
  }
}
function drawScene() {
  if (!W) return;
  const n = entries.length, cs = race.chicks;
  const key = [W, H, dpr, n, themeKey, x0, xf, S, gap, firstFeet, slant, LEN(), col.pad, col.ink, col.tag, decor.length].join('|');
  if (key !== bgKey) {
    bgCanvas.width = canvas.width; bgCanvas.height = canvas.height;
    g = bgG; drawStatic(); g = g0; bgKey = key;
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bgCanvas, 0, 0);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (theme.fence) drawFenceDecor(true);
  const xs = trackXY(0, 40) + S * .36, xe = trackXY(LEN(), 40) + S * .36;
  tag('START', xs, 21, 'center'); tag('FINISH', Math.min(xe + 6, W - 30), 21, 'center');
  const mk = marks();
  if (mk.length && (xe - xs) * Math.min(mk[0], mk.length > 1 ? mk[1] - mk[0] : 1) > 60) for (const f of mk) tag(Math.round(f * trackFt()) + ' ft', xs + (xe - xs) * f, 21, 'center');
  drawLine();
  const clock = phase === 'racing' || phase === 'finished' ? race.t.toFixed(1) + ' s' : phase === 'countdown' ? '0.0 s' : 'up next';
  if (chatTime.textContent !== clock) chatTime.textContent = clock;

  const live = phase === 'racing' || phase === 'finished';
  if (live && race.treatN && race.t - race.treatT < 6) {
    g.globalAlpha = clamp(6 - (race.t - race.treatT), 0, 1);
    g.fillStyle = '#b07a3c'; g.strokeStyle = col.ink; g.lineWidth = 1;
    for (let q = 0; q < 16; q++) {
      const y = 52 + hash(q + 40) * (H - 62), x = trackXY(race.treatX, y) + S * .3 + (hash(q + 1) - .5) * S * 1.4;
      g.beginPath(); g.ellipse(x, y, 4, 1.8, hash(q + 80) * 3, 0, TAU); g.fill(); g.stroke();
    }
    g.globalAlpha = 1;
  }

  if (live) for (const eg of eggs) {
    const ex = trackX(eg.x, eg.i) - S * .32, ey = feetY(eg.i) - S * .1, grow = clamp((animT - eg.t) / .25, 0, 1), er = S * .16 * grow;
    if (er <= 0) continue;
    g.beginPath(); g.ellipse(ex, ey, er * .8, er, 0, 0, TAU);
    g.fillStyle = '#fbf3e4'; g.fill(); g.strokeStyle = col.ink; g.lineWidth = 1.5; g.stroke();
    g.beginPath(); g.ellipse(ex - er * .25, ey - er * .35, er * .18, er * .28, -.4, 0, TAU); g.fillStyle = '#fff'; g.fill();
  }
  const pickI = entries.findIndex(e => e.id === pickId);
  let spotI = -1;
  if (n > 1 && phase === 'card') {
    if (!spot || animT - spot.t0 > SPOT_EVERY || !entries.some(e => e.id === spot.id)) {
      if (!spotQ.length) { spotQ = entries.map(e => e.id); for (let k = spotQ.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [spotQ[k], spotQ[j]] = [spotQ[j], spotQ[k]]; } }
      let id;
      do id = spotQ.pop(); while (id != null && !entries.some(e => e.id === id));
      spot = id != null ? { id, t0: animT } : null;
      if (spot) preRaceLine(spot.id);
    }
    if (spot) spotI = entries.findIndex(e => e.id === spot.id);
  } else spot = null;
  const pos = [], order = [];
  let winI = -1;
  lastPos.clear();
  for (let i = 0; i < n; i++) {
    const c = cs[i], r = rs[i];
    let px = trackX(c.x, i) + r.past * S, py = feetY(i), p, sz = S, still = true;
    if (phase === 'card' && inGrid()) { [px, py] = formPos(i); sz = form.s; p = idlePose(i, animT); }
    else if (form && phase === 'countdown' && walkIn) {
      const [fx, fy] = formPos(i);
      let u = clamp((countdownT - hash(i + 3) * .4) / 2.1, 0, 1); u = u * u * (3 - 2 * u);
      if (u > 0 && u < 1 && Math.abs(px - fx) > 1) r.hface = px > fx ? 1 : -1;
      px = fx + (px - fx) * u; py = fy + (py - fy) * u; sz = form.s + (S - form.s) * u; still = u === 0 || u === 1;
      p = u > 0 && u < 1 ? Object.assign({}, REST, { moving: true, leg: animT * 18 + i, lean: .1, face: r.hface || 1, bob: Math.abs(Math.sin(animT * 18 + i)) * .035 }) : idlePose(i, animT);
    } else if (phase === 'herd') {
      const f = herd.from.get(entries[i].id) || [-S, py, S];
      const toGrid = form && herd.toGrid;
      if (toGrid) [px, py] = formPos(i);
      let u = clamp((herd.t - hash(i + 5) * .35) / (herd.dur - .5), 0, 1); u = u * u * (3 - 2 * u);
      sz = (f[2] || S) + ((toGrid ? form.s : S) - (f[2] || S)) * u; still = u === 0 || u === 1;
      const wob = Math.sin(u * Math.PI) * herd.swirl, hx = hash(i + 11 + herd.salt);
      px = Math.min(W - S * .5, f[0] + (px - f[0]) * u + wob * S * (herd.swirl > .6 ? 1.5 + 4.5 * hx : 1.8 * (hx - .25)));
      py = clamp(f[1] + (py - f[1]) * u + (wob * 1.4 + Math.sin(u * TAU) * herd.swirl * .9) * S * (hash(i + 17 + herd.salt) - .5), 44 + sz * .84, H - 8);
      if (u > 0 && u < 1) {
        if (Math.abs(px - r.hx) > .15) r.hface = px > r.hx ? 1 : -1;
        p = Object.assign({}, REST, { moving: true, leg: r.leg, lean: .1, face: r.hface, bob: Math.abs(Math.sin(r.leg)) * .035 });
      } else p = idlePose(i, animT);
      r.hx = px;
    } else if (!live) p = idlePose(i, animT);
    else {
      if (c.st === WANDER && c.tl0) {
        const dir = i === 0 ? 1 : i === n - 1 ? -1 : hash(i * 7 + c.events) > .5 ? 1 : -1;
        py = clamp(py + Math.sin(Math.PI * clamp(1 - c.tl / c.tl0, 0, 1)) * Math.max(gap * 1.3, S * .5) * dir, 44 + S * .84, H - 8);
      } else if (c.st === SPIN) px += Math.sin(r.stT * 14) * S * .08;
      p = poseFor(c, r, animT);
      let sway = 0;
      if (c.place === 1) {
        const t = animT - (r.dt0 ??= animT);
        winI = i; r.pastMax = 1.25;
        p = reduceMotion ? Object.assign({}, p, { crown: true })
          : Object.assign({}, p, { hop: Math.abs(Math.sin(t * 7)) * .2, face: Math.floor(t / .55) % 2 ? -1 : 1, flap: .5 + .5 * Math.sin(t * 22), wiggle: Math.sin(t * 7) * .12, moving: false, crown: true });
        sway = reduceMotion ? 0 : Math.sin(t * 2.2) * S * .25;
        px = Math.min(px, W - S * .95);
      }
      px += sway;
    }
    const sz0 = sz;
    if (i === spotI) {
      still = false;
      const u = animT - spot.t0, grow = reduceMotion ? 1 : clamp(Math.min(u, SPOT_EVERY - u) / .25, 0, 1);
      sz *= 1 + .4 * grow * grow * (3 - 2 * grow);
      if (!reduceMotion) {
        const h = u < .9 ? Math.abs(Math.sin(u * Math.PI / .45)) * .22 : 0;
        p = Object.assign({}, p, { hop: h, flap: h > .04 ? .6 : 0, face: u < .9 && Math.floor(u / .45) % 2 ? -p.face : p.face });
      }
    }
    pos.push([px, py, p, sz, sz0, still]); order.push(i);
    lastPos.set(entries[i].id, [px, py, sz]);
  }
  order.sort((a, b) => pos[a][1] - pos[b][1] || pos[b][0] - pos[a][0]);
  let litTag = null;
  const plated = [];
  const T0 = g.getTransform(), T = !T0.b && !T0.c && T0.a === T0.d ? T0 : null;
  const pics = litePrepare(T, pos);
  for (const i of order) {
    if (inCard(i)) continue;
    const [px, py, p, sz, sz0] = pos[i];
    g.fillStyle = col.ink; g.globalAlpha = .16;
    g.beginPath(); g.ellipse(px, py + sz * .02, sz * .3 * (1 - p.hop * .8), sz * .06, 0, 0, TAU); g.fill();
    g.globalAlpha = 1;
    if (i === pickI) {
      g.strokeStyle = col.berry; g.lineWidth = 2.5;
      g.beginPath(); g.ellipse(px, py + sz * .02, sz * .42, sz * .1, 0, 0, TAU); g.stroke();
    }
    const e = entries[i], mine = i === pickI, small = form && sz0 < (form.s + S) / 2, lit = i === spotI;
    const pk = live ? plateOf(i) : 0;
    if (pk) plated.push([pk, px, py, sz, p, e.name || 'Silkie ' + (i + 1), mine ? col.berry : col.ink]);
    const tag = () => {
      if (pk || (!crowd && !lit)) return;
      if (lit) {
        const fpx = small ? Math.round(13 * Math.min(form.k, 1.7) * 1.3 * 2) / 2 : 19;
        g.font = `700 ${fpx}px ${col.body}`;
        const nm = e.name || 'Silkie ' + (i + 1), lab = nameLabel(nm, null, mine ? col.berry : col.ink);
        let lx = px - sz * .62 - lab.lw;
        if (lx < 5) lx = px + sz * .66;
        const ly = (small ? py - form.ch / 2 + 1 : py - sz * .5) - lab.lh / 2 - p.hop * sz;
        g.fillStyle = '#f2c14e'; g.strokeStyle = col.ink; g.lineWidth = 1.5;
        g.beginPath(); g.roundRect(lx - 4, ly - 4, lab.lw + 8, lab.lh + 8, 10); g.fill(); g.stroke();
        g.drawImage(lab, lx, ly, lab.lw, lab.lh);
      } else {
        g.font = small ? GRID_FONT() : CROWD_FONT();
        const { name, w } = fitName(e.name || 'Silkie ' + (i + 1), small ? Math.max(40, form.cw - sz * .55 - 16) : 150);
        const lab = nameLabel(name, w, mine ? col.berry : col.ink);
        g.drawImage(lab, Math.max(2, px - (small ? sz * .3 : sz * .45) - lab.lw), small ? py - form.ch / 2 + 1 - lab.lh / 2 : py - sz * .5 - lab.lh / 2, lab.lw, lab.lh);
      }
    };
    if (lit) litTag = tag;
    drawSilkie(g, T0, i, px, py, sz, p, pics && pics[i]);
    if (showNos) {
      const by = py - sz * (.34 + p.hop) + sz * .1 * p.sit;
      g.font = `600 ${lit ? Math.round(sz / sz0 * 20) / 2 : 10}px ${col.body}`;
      const nt = String(e.no), badge = nameLabel(nt, null, mine ? col.berry : col.ink, true);
      g.drawImage(badge, px - sz * .04 * p.face - badge.lw / 2, by - badge.lh / 2, badge.lw, badge.lh);
    }
    if (!lit) tag();
  }
  if (winI >= 0 && !inCard(winI)) celebrate(pos[winI], rs[winI]);
  else if (confetti.length) confetti.length = 0;
  fieldTag(pos, order, spotI);
  drawLineTag();
  if (exiting) drawExit(T0);
  for (const d of particles) {
    g.globalAlpha = Math.max(0, d.life / d.max) * .7; g.fillStyle = col.tag;
    g.beginPath(); g.arc(d.x, d.y, d.r * (1.6 - d.life / d.max), 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
  if (theme.air) drawAir();
  if (live) {
    for (let i = 0; i < n; i++) if (cs[i].st === BUG) {
      const [px, py, p] = pos[i], br = Math.max(1.6, S * .035);
      const bx = px + p.face * S * (.62 + .12 * Math.sin(animT * 9 + i)), by = py - S * (.8 + .14 * Math.sin(animT * 13 + i));
      g.fillStyle = col.tag; g.globalAlpha = .85;
      g.beginPath(); g.ellipse(bx - br, by - br, br * 1.2, br * .7, -.6, 0, TAU); g.fill();
      g.beginPath(); g.ellipse(bx + br, by - br, br * 1.2, br * .7, .6, 0, TAU); g.fill();
      g.globalAlpha = 1; g.fillStyle = col.ink;
      g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fill();
    }
    const u = (race.t - race.shadowT) / 1.8;
    if (u >= 0 && u <= 1) {
      const span = Math.min(H * .82, W * .65), run = W + span * 1.3, bx = -span * .65 + u * run, by = H * .5 + Math.sin(u * 5) * H * .08;
      const ang = Math.atan2(Math.cos(u * 5) * 5 * H * .08, run);
      drawHawk(bx, by, span, ang, reduceMotion ? 0 : Math.sin(u * TAU * 1.5) * .6, .22);
    }
  }
  if (phase === 'racing' || phase === 'finished') for (let i = 0; i < n; i++) {
    if (inCard(i)) continue;
    const c = cs[i], [px, py, p] = pos[i], st = c.st;
    const wr = wearFor(wearKey(entries[i])), lift = wr && wr.tall ? S * .26 : 0;
    const ex = px + S * .2 * p.face, ey = py - S * 1.14 - lift - p.hop * S + Math.sin(animT * 3 + i) * 2;
    const fs = Math.max(13, S * .42);
    g.lineJoin = 'round';
    const glyph = st === CONFUSED ? '?' : st === STARTLE || st === CROUCH ? '!' : st === NAP || st === DOZE ? 'z' : st === CHEEP ? 'peep!' : '';
    if (glyph) {
      g.font = `${fs}px ${col.display}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      const reps = st === NAP ? 2 : 1;
      for (let q = 0; q < reps; q++) {
        const dx = q * fs * .5, dy = -q * fs * .45 - (st === NAP ? ((animT * .6 + i) % 1) * 5 : 0);
        g.font = `${(st === CHEEP ? fs * .6 : fs) * (1 - q * .25)}px ${col.display}`;
        g.strokeStyle = col.tag; g.lineWidth = 4; g.strokeText(glyph, ex + dx, ey + dy);
        g.fillStyle = col.ink; g.fillText(glyph, ex + dx, ey + dy);
      }
    } else if (st === STAND || st === WAIT) {
      for (let q = 0; q < 3; q++) {
        g.fillStyle = col.ink; g.globalAlpha = .35 + .65 * (Math.floor(animT * 2.5) % 3 >= q ? 1 : 0);
        g.beginPath(); g.arc(ex + (q - 1) * fs * .32, ey - fs * .25, fs * .09, 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
    } else if (st === JOIN || st === CUDDLE) {
      const hs = fs * .3, hx = ex, hy = ey - fs * .3;
      g.fillStyle = col.berry; g.strokeStyle = col.tag; g.lineWidth = 2;
      g.beginPath(); g.moveTo(hx, hy + hs * .9);
      g.bezierCurveTo(hx - hs * 1.6, hy - hs * .2, hx - hs * .6, hy - hs * 1.3, hx, hy - hs * .35);
      g.bezierCurveTo(hx + hs * .6, hy - hs * 1.3, hx + hs * 1.6, hy - hs * .2, hx, hy + hs * .9);
      g.stroke(); g.fill();
    } else if (st === ADMIRE) {
      const r1 = fs * .34 * (.8 + .2 * Math.sin(animT * 6)), hy = ey - fs * .3;
      g.fillStyle = '#f2c14e'; g.strokeStyle = col.ink; g.lineWidth = 1.2;
      g.beginPath();
      for (let q = 0; q < 8; q++) { const a = q * TAU / 8, rr = q % 2 ? r1 * .35 : r1; g.lineTo(ex + Math.cos(a) * rr, hy + Math.sin(a) * rr); }
      g.closePath(); g.fill(); g.stroke();
    }
  }
  g.font = `600 12px ${col.body}`; g.textBaseline = 'middle';
  const tagOrder = [...Array(n).keys()];
  if (live && showAll && !crowd) {
    const ahead = i => { const c = cs[i]; return c.done && c.place ? 1e6 - c.place : c.x; };
    tagOrder.sort((a, b) => ahead(a) - ahead(b) || a - b);
  }
  for (const i of tagOrder) {
    if (crowd) break;
    if (i === spotI || (!showAll && i !== pickI && !(phase === 'racing' && i === leaderI))) continue;
    if (live && plateOf(i)) continue;
    if (inCard(i)) continue;
    const [px, py, , sz] = pos[i];
    const { name, w } = fitName(entries[i].name || 'Silkie ' + (i + 1));
    let lx = px - sz * .5 - w - 8;
    if (lx < 8) lx = 8;
    const ly = py - sz * .14;
    g.textAlign = 'left';
    g.globalAlpha = .82; g.fillStyle = col.tag; g.beginPath(); g.roundRect(lx - 5, ly - 9, w + 10, 18, 9); g.fill(); g.globalAlpha = 1;
    g.fillStyle = i === pickI ? col.berry : col.ink; g.fillText(name, lx, ly + .5);
  }
  if (litTag) litTag();
  plated.sort((a, b) => b[0] - a[0]);
  for (const pl of plated) drawPlate(...pl);
  let banner = '';
  if (phase === 'countdown') banner = countdownT < countdownLen() / 3 ? 'Ready' : countdownT < countdownLen() * 2 / 3 ? 'Steady' : 'Peep!';
  else if (phase === 'racing' && paused) banner = 'Paused';
  if (banner) {
    let fs = clamp(W * .09, 34, 78);
    g.font = `${fs}px ${col.display}`; fs = Math.min(fs, fs * W * .9 / g.measureText(banner).width);
    const rc = frameEl.getBoundingClientRect();
    const vt = frameEl.scrollTop + Math.max(0, -rc.top), vb = frameEl.scrollTop + Math.min(frameEl.clientHeight, window.innerHeight - rc.top);
    const by = vb > vt ? clamp((vt + vb) / 2 / ui, 40 + fs / 2, H - fs / 2) : H / 2 + 14;
    g.font = `${fs}px ${col.display}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.strokeStyle = col.tag; g.lineWidth = fs * .16; g.lineJoin = 'round'; g.strokeText(banner, W / 2, by);
    g.fillStyle = col.ink; g.fillText(banner, W / 2, by);
  }
}

function puff(x, y, nPuffs, spread) {
  if (particles.length > 260) return;
  for (let q = 0; q < nPuffs; q++) {
    const life = .35 + Math.random() * .35;
    particles.push({ x: x + (Math.random() - .5) * spread, y: y - Math.random() * S * .12, vx: (Math.random() - .7) * S * .9, vy: -Math.random() * S * .5, r: S * (.04 + Math.random() * .05), life, max: life });
  }
}

const eggs = [];
function updateRender(dtA) {
  const cs = race.chicks;
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i], r = rs[i];
    if (c.st !== r.prev) {
      if (r.prev === EGG && (phase === 'racing' || phase === 'finished')) eggs.push({ i, x: c.x, t: animT });
      if (phase === 'racing' && (c.st === STOP || c.st === STARTLE || c.st === TRIP)) puff(trackX(c.x, i) + S * .2, feetY(i), 4, S * .3);
      r.prev = c.st; r.stT = 0;
    } else r.stT += dtA;
    const racing = phase === 'racing';
    if (phase === 'herd') r.leg += dtA * 18;
    else if (racing && c.st === RUN) r.leg += dtA * 15 * c.pace * c.gait;
    else if (racing && LEGS[c.st]) {
      r.leg += dtA * LEGS[c.st];
      if (c.st === ZOOM && Math.random() < dtA * 22) puff(trackX(c.x, i) - S * .3, feetY(i), 1, S * .15);
      else if (c.st === SCRATCH && Math.random() < dtA * 14) puff(trackX(c.x, i) - S * .35, feetY(i), 1, S * .2);
    }
    else if (racing && c.st === DUST && Math.random() < dtA * 16) puff(trackX(c.x, i), feetY(i), 1, S * .6);
    if (c.done && r.past < r.pastMax) {
      r.past = Math.min(r.pastMax, r.past + dtA * 1.5);
      r.leg += dtA * 15;
    }
  }
  for (let q = particles.length - 1; q >= 0; q--) {
    const d = particles[q];
    d.life -= dtA; d.x += d.vx * dtA; d.y += d.vy * dtA;
    if (d.life <= 0) particles.splice(q, 1);
  }
}
