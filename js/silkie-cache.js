'use strict';
let liteDraw = false, liteBroken = false;
const LITE_SHEET = 2048;
const LITE_SHEETS = matchMedia('(pointer: coarse)').matches ? 6 : 12;
const LITE_SETTLE = 12;
const LITE_POOL_IDLE = 10000;
const LITE_STALE = 30;
const LITE_LAYERS = {
  body: { back: .78, front: 1.08, t: 1.4, b: .18 },
  feet: { back: .72, front: .45, t: .3, b: .18 },
};
const LITE_FEET_MIN = [7, 5, 4], LITE_BODY_K = [8, 6, 5, 4, 3, 2, 1], LITE_FEET_MAX = 16;
const LITE_LEAN = .35;
const liteSets = new Map();
const litePool = [];
const liteSeen = new Map();
let liteMade = 0, liteClock = 0, liteFrame = 0, liteNow = 0;
let liteSig = '';

function litePark(sheets) { for (const sh of sheets) { sh.idle = liteNow; litePool.push(sh); } }
const liteSheetsOf = st => st.layers.body.sheets.concat(st.layers.feet.sheets);
function liteReset() {
  for (const st of liteSets.values()) litePark(liteSheetsOf(st));
  liteSets.clear(); liteSeen.clear();
}
const liteFree = sh => { sh.cv.width = sh.cv.height = 0; liteMade--; };
function liteRelease() {
  liteReset();
  for (const sh of litePool) liteFree(sh);
  litePool.length = 0; liteMade = 0; liteSig = '';
}
function liteSet(s, sc) {
  const key = s + '@' + sc;
  let st = liteSets.get(key);
  if (st) return st;
  const seen = liteSeen.get(key);
  if (!seen || liteFrame - seen.last > 2) { liteSeen.set(key, { first: liteFrame, last: liteFrame }); return null; }
  seen.last = liteFrame;
  if (liteFrame - seen.first < LITE_SETTLE) return null;
  for (const x of [...liteSets.values()]) if (liteFrame - x.frame > LITE_STALE) { litePark(liteSheetsOf(x)); liteSets.delete(x.key); }
  if (liteSets.size >= 2) {
    let old = null;
    for (const x of liteSets.values()) if (!old || x.used < old.used) old = x;
    litePark(liteSheetsOf(old)); liteSets.delete(old.key);
  }
  let taken = 0;
  for (const x of liteSets.values()) taken += x.layers.body.max + x.layers.feet.max;
  const most = LITE_SHEETS - taken;
  if (most < 2) return null;
  liteSeen.delete(key);
  const sd = s * sc, n = Math.max(1, entries.length), layers = {};
  for (const [name, B] of Object.entries(LITE_LAYERS)) {
    const ob = Math.ceil(B.back * sd) + 2, of = Math.ceil(B.front * sd) + 2, oy = Math.ceil(B.t * sd) + 2;
    const sw = ob + of, sh = oy + Math.ceil(B.b * sd) + 2, cols = Math.floor(LITE_SHEET / sw);
    layers[name] = { name, ob, of, oy, sw, sh, cols, per: cols * Math.floor(LITE_SHEET / sh), sheets: [], next: 0 };
  }
  const { body, feet } = layers, need = (k, L) => L.per ? Math.ceil(n * k / L.per) : Infinity;
  let kb = 0, kf = 0;
  find: for (const f of LITE_FEET_MIN) for (const b of LITE_BODY_K) if (need(b, body) + need(f, feet) <= most) { kb = b; kf = f; break find; }
  if (kb) {
    body.max = need(kb, body);
    kf = clamp(Math.floor((most - body.max) * feet.per / n), kf, LITE_FEET_MAX); feet.max = need(kf, feet);
  } else {
    kb = 1; kf = 4; feet.max = Math.min(most - 1, need(kf, feet)); body.max = most - feet.max;
  }
  body.k = kb; feet.k = kf;
  for (const L of [body, feet]) L.cap = L.per * L.max;
  st = { key, s, sc, layers, legN: feet.k >= 7 ? 6 : feet.k >= 5 ? 4 : 3, birds: new Map(), used: 0, tick: 0, frame: liteFrame };
  liteSets.set(key, st);
  return st;
}
function liteSheet(L, n) {
  const pg = Math.floor(n / L.per);
  if (pg >= L.max) return null;
  while (L.sheets.length <= pg) {
    let sh = litePool.pop();
    if (!sh) {
      if (liteMade >= LITE_SHEETS) return null;
      const cv = document.createElement('canvas'); cv.width = cv.height = LITE_SHEET;
      const g = cv.getContext('2d');
      if (!g) { cv.width = cv.height = 0; throw new Error('no canvas for Lighter drawing'); }
      sh = { cv, g, idle: 0 }; liteMade++;
    }
    L.sheets.push(sh);
  }
  return L.sheets[pg];
}
const liteX = (L, n) => (n % L.per % L.cols) * L.sw, liteY = (L, n) => Math.floor(n % L.per / L.cols) * L.sh;
const liteRestSize = s => Math.abs(s - S) < 1e-6 ? S : form && Math.abs(s - form.s) < 1e-6 ? form.s : 0;

function litePrepare(T, pos) {
  if (!liteDraw || liteBroken || !T) return null;
  try {
    liteFrame++; liteNow = performance.now();
    let a = 0, b = 0;
    for (const e of entries) { a += e.id; b += e.id * e.id % 65521; }
    const sig = entries.length + ':' + a + ':' + b;
    if (sig !== liteSig) { liteReset(); liteSig = sig; }
    if (liteSeen.size > 8) for (const [k, x] of liteSeen) if (liteFrame - x.last > 2) liteSeen.delete(k);
    for (let k = litePool.length - 1; k >= 0; k--) if (liteNow - litePool[k].idle > LITE_POOL_IDLE) { liteFree(litePool[k]); litePool.splice(k, 1); }
    const out = new Array(pos.length);
    for (let i = 0; i < pos.length; i++) {
      const [, , p, sz, , still] = pos[i];
      if (!still || p.crown || Math.abs(p.lean) > LITE_LEAN) continue;
      const rs = liteRestSize(sz);
      if (rs && rs * T.a >= 4) out[i] = liteBird(T, entries[i], p, rs);
    }
    return out;
  } catch (err) {
    liteBroken = true; liteRelease(); console.warn('Lighter drawing is off for this visit:', err);
    return null;
  }
}
function liteBird(T, e, p, s) {
  const st = liteSet(s, T.a);
  if (!st) return undefined;
  st.used = ++liteClock; st.tick++; st.frame = liteFrame;
  const v = variety(e.variety), wk = wearKey(e);
  let bird = st.birds.get(e.id);
  if (!bird || bird.vk !== v.k || bird.th !== themeKey || bird.wk !== wk) {
    const rec = o => ({ poses: [], free: o ? o.free.concat(o.poses.map(x => x.slot)) : [], heat: 0, skip: 0 });
    bird = { vk: v.k, th: themeKey, wk, body: rec(bird && bird.body), feet: rec(bird && bird.feet) };
    st.birds.set(e.id, bird);
  }
  const q = (x, step) => Math.round(x / step), f = p.face < 0 ? -1 : 1;
  const ln = q(p.lean, .05), hd = q(p.head, .05), si = q(p.sit, .1), fl = q(p.flat, .1), fp = q(p.flap, .125), wg = q(p.wiggle, .04);
  const ey = p.eye ? 1 : 0, bk = p.beak ? 1 : 0;
  const bkey = (f < 0 ? 'b' : 'f') + (p.front ? 'x' : '') + ln + ',' + hd + ',' + si + ',' + fl + ',' + fp + ',' + wg + ',' + ey + bk;
  const bodyPose = () => ({ face: f, moving: false, leg: 0, lean: ln * .05, bob: 0, head: hd * .05, sit: si * .1, flat: fl * .1, flap: fp * .125,
    wiggle: wg * .04, eye: ey, beak: bk, legOut: false, front: !!p.front, hop: 0 });
  const bslot = litePicture(st, st.layers.body, bird.body, bkey, bodyPose, v, wk, p.front ? 'all' : 'body');
  if (bslot < 0) return undefined;
  const lift = p.front ? 0 : (p.bob - (p.sit - si * .1) * .11) * s;
  const hasFeet = p.sit < .5;
  if (p.front || (!hasFeet && !p.legOut)) return [st.layers.body, bslot, lift];
  const N = st.legN, mv = !!p.moving && hasFeet, lg = mv ? ((q(p.leg, TAU / N) % N) + N) % N : 0;
  const fkey = (f < 0 ? 'b' : 'f') + (hasFeet ? (mv ? lg : '-') : 's') + (p.legOut ? 'o' : '') + wg;
  const feetPose = () => ({ face: f, moving: mv, leg: lg * TAU / N, lean: 0, bob: 0, head: 0, sit: hasFeet ? 0 : 1, flat: 0, flap: 0,
    wiggle: wg * .04, eye: 0, beak: 0, legOut: !!p.legOut, front: false, hop: 0 });
  const fslot = litePicture(st, st.layers.feet, bird.feet, fkey, feetPose, v, wk, 'feet');
  if (fslot < 0) return undefined;
  return [st.layers.feet, fslot, 0, st.layers.body, bslot, lift];
}
function litePicture(st, L, rec, key, makePose, v, wk, only) {
  rec.heat *= .92;
  let hit = null;
  for (const x of rec.poses) if (x.key === key) { hit = x; break; }
  if (!hit) {
    const fresh = rec.poses.length < L.k && L.next < L.cap;
    if (!rec.free.length && !fresh) rec.heat += 1;
    if (rec.heat > 4 && (rec.skip = (rec.skip + 1) % 6)) return -1;
    let slot;
    if (rec.free.length) slot = rec.free.pop();
    else if (fresh) slot = L.next++;
    else if (rec.poses.length) {
      let old = 0;
      for (let k = 1; k < rec.poses.length; k++) if (rec.poses[k].t < rec.poses[old].t) old = k;
      slot = rec.poses[old].slot; rec.poses.splice(old, 1);
    } else return -1;
    const sh = liteSheet(L, slot);
    if (!sh) { L.cap = Math.min(L.cap, L.sheets.length * L.per); return -1; }
    const x = sh.g, sx = liteX(L, slot), sy = liteY(L, slot), sc = st.sc, pq = makePose();
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(sx, sy, L.sw, L.sh);
    x.save(); x.beginPath(); x.rect(sx, sy, L.sw, L.sh); x.clip();
    x.setTransform(sc, 0, 0, sc, 0, 0); SHEET_T.a = SHEET_T.d = sc;
    drawChick(x, SHEET_T, (sx + (pq.face > 0 ? L.ob : L.of)) / sc, (sy + L.oy) / sc, st.s, v, pq, wk, only);
    x.restore();
    hit = { key, slot, t: 0 };
    rec.poses.push(hit);
  }
  hit.t = st.tick;
  return hit.slot;
}

const SHEET_T = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

function drawSilkie(g, T, i, px, py, s, p, pics) {
  if (!pics) { const e = entries[i]; drawChick(g, T, px, py, s, variety(e.variety), p, wearKey(e)); return; }
  const x = Math.round(T.a * px + T.e), y = T.a * (py - p.hop * s) + T.f;
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (let k = 0; k < pics.length; k += 3) {
    const L = pics[k], n = pics[k + 1];
    g.drawImage(L.sheets[Math.floor(n / L.per)].cv, liteX(L, n), liteY(L, n), L.sw, L.sh,
      x - (p.face < 0 ? L.of : L.ob), Math.round(y - pics[k + 2] * T.a) - L.oy, L.sw, L.sh);
  }
  g.setTransform(T.a, T.b, T.c, T.d, T.e, T.f);
}
