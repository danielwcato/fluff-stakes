'use strict';
const INK = '#1c2f5e', SLATE = '#4b5a7d';

const pen = {
  g: null, m: new Float64Array(6 * 32), k: 0,
  at(g, B) {
    this.g = g; this.k = 0; const m = this.m;
    m[0] = B.a; m[1] = B.b; m[2] = B.c; m[3] = B.d; m[4] = B.e; m[5] = B.f;
  },
  set() { const m = this.m, k = this.k; this.g.setTransform(m[k], m[k + 1], m[k + 2], m[k + 3], m[k + 4], m[k + 5]); },
  push() { const m = this.m, k = this.k; for (let j = 0; j < 6; j++) m[k + 6 + j] = m[k + j]; this.k = k + 6; },
  pop() { this.k -= 6; this.set(); },
  t(x, y) { const m = this.m, k = this.k; m[k + 4] += m[k] * x + m[k + 2] * y; m[k + 5] += m[k + 1] * x + m[k + 3] * y; this.set(); },
  s(x, y) { const m = this.m, k = this.k; m[k] *= x; m[k + 1] *= x; m[k + 2] *= y; m[k + 3] *= y; this.set(); },
  r(a) {
    const m = this.m, k = this.k, co = Math.cos(a), si = Math.sin(a), A = m[k], B = m[k + 1], C = m[k + 2], D = m[k + 3];
    m[k] = A * co + C * si; m[k + 1] = B * co + D * si; m[k + 2] = C * co - A * si; m[k + 3] = D * co - B * si; this.set();
  },
};
function cloud(rx, ry, bumps, amp, sd) {
  const r = mulberry32(sd), p = new Path2D(), A = [];
  for (let i = 0; i < bumps; i++) A.push((i + (r() - .5) * .3) / bumps * TAU);
  for (let i = 0; i < bumps; i++) {
    const a0 = A[i], a1 = i + 1 < bumps ? A[i + 1] : A[0] + TAU, am = (a0 + a1) / 2, h = (a1 - a0) / 2;
    const k = 2 * (1 + amp * (.75 + .5 * r())) - Math.cos(h);
    if (!i) p.moveTo(Math.cos(a0) * rx, Math.sin(a0) * ry);
    p.quadraticCurveTo(Math.cos(am) * rx * k, Math.sin(am) * ry * k, Math.cos(a1) * rx, Math.sin(a1) * ry);
  }
  p.closePath();
  return p;
}
const P = {
  body: cloud(.33, .27, 11, .11, 7), tail: cloud(.15, .13, 6, .24, 11), head: cloud(.185, .175, 9, .10, 23),
  cheek: cloud(.11, .09, 5, .18, 31), crest: cloud(.18, .14, 8, .30, 43), wing: cloud(.17, .115, 8, .2, 57), foot: cloud(.085, .05, 5, .22, 61),
};
const SPOTS = [[-.14, -.43, .05], [.06, -.29, .042], [-.2, -.27, .034], [.1, -.46, .03], [-.02, -.52, .026]];
const FLECKS = [[-.2, -.45], [-.08, -.5], [.05, -.47], [.14, -.38], [-.16, -.3], [-.02, -.25], [.1, -.24], [-.25, -.37], [.0, -.4]];

function drawChick(g, B, px, py, s, v, p, wk = v.k, only = 'all') {
  const lw = Math.max(0.034, 1.25 / s), join = g.lineJoin, cap = g.lineCap;
  const done = () => { g.setTransform(B.a, B.b, B.c, B.d, B.e, B.f); g.lineJoin = join; g.lineCap = cap; };
  pen.at(g, B);
  pen.t(px, py - p.hop * s);
  pen.s(s * p.face, s);
  if (p.wiggle) pen.r(p.wiggle);
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (p.front) { drawFront(g, v, p, lw, wk); done(); return; }

  if (only !== 'body' && p.legOut) {
    g.strokeStyle = SLATE; g.lineWidth = lw * 1.6;
    g.beginPath(); g.moveTo(-.2, -.12); g.lineTo(-.5, -.04); g.stroke();
    pen.push(); pen.t(-.52, -.04); pen.r(.3);
    g.strokeStyle = INK; g.lineWidth = lw * 2; g.stroke(P.foot);
    g.fillStyle = v.body; g.fill(P.foot);
    pen.pop();
  }
  if (only !== 'body' && p.sit < 0.5) {
    const sw = p.moving ? Math.sin(p.leg) * .11 : 0, cw = p.moving ? Math.cos(p.leg) : 0;
    const feet = [[-.07 - sw, -.035 - Math.max(0, -cw) * .06], [.07 + sw, -.035 - Math.max(0, cw) * .06]];
    for (const [fx, fy] of p.legOut ? feet.slice(1) : feet) {
      g.strokeStyle = SLATE; g.lineWidth = lw * 1.1;
      g.beginPath(); g.moveTo(fx + .04, fy + .025); g.lineTo(fx + .14, fy + .03); g.moveTo(fx + .03, fy + .035); g.lineTo(fx + .11, fy + .055); g.stroke();
      pen.push(); pen.t(fx, fy);
      g.strokeStyle = INK; g.lineWidth = lw * 2; g.stroke(P.foot);
      g.fillStyle = v.body; g.fill(P.foot);
      pen.pop();
    }
  }
  if (only === 'feet') { done(); return; }

  pen.t(0, -p.bob + p.sit * .11);
  pen.r(p.lean);
  if (p.sit || p.flat) pen.s(1 + p.sit * .07 + p.flat * .16, 1 - p.sit * .10 - p.flat * .2);
  const headT = fn => { pen.push(); pen.t(.10, -.50); pen.r(p.head); pen.t(-.10, .50); fn(); pen.pop(); };
  const part = (path, x, y, r, fn) => { pen.push(); pen.t(x, y); if (r) pen.r(r); fn(path); pen.pop(); };
  const shapes = fn => {
    part(P.tail, -.32, -.52, -.3 - p.flap * .12, fn);
    part(P.body, -.02, -.36, 0, fn);
    headT(() => { part(P.cheek, .27, -.59, 0, fn); part(P.head, .20, -.67, 0, fn); part(P.crest, .17, -.86, -.1, fn); });
  };
  g.strokeStyle = INK; g.lineWidth = lw * 2;
  shapes(path => g.stroke(path));
  headT(() => {
    g.beginPath();
    if (p.beak) {
      g.moveTo(.355, -.705); g.lineTo(.47, -.70); g.lineTo(.355, -.668); g.closePath();
      g.moveTo(.355, -.652); g.lineTo(.455, -.615); g.lineTo(.355, -.618); g.closePath();
    } else { g.moveTo(.355, -.70); g.lineTo(.475, -.655); g.lineTo(.355, -.62); g.closePath(); }
    g.fillStyle = SLATE; g.fill(); g.lineWidth = lw; g.stroke();
  });
  g.fillStyle = v.body;
  shapes(path => { g.fillStyle = (path === P.crest && v.crest) || v.body; g.fill(path); });
  if (v.pat === 'flag') flagOver(g, shapes, v);

  if (v.pat === 'paint') { g.fillStyle = v.det; for (const [x, y, r] of SPOTS) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }
  else if (v.pat === 'splash') { g.fillStyle = v.det; for (const [x, y] of FLECKS) { g.beginPath(); g.ellipse(x, y, .022, .014, .6, 0, TAU); g.fill(); } }
  else if (v.pat === 'bars') {
    g.strokeStyle = v.det; g.lineWidth = lw * 1.5;
    for (const [x, y0, y1] of [[-.24, -.44, -.27], [-.13, -.51, -.2], [-.01, -.53, -.18], [.1, -.47, -.22]]) { g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + .04, (y0 + y1) / 2, x, y1); g.stroke(); }
  } else if (v.pat === 'stripe') {
    g.strokeStyle = v.det; g.lineWidth = lw * 2.2;
    g.beginPath(); g.moveTo(-.28, -.47); g.quadraticCurveTo(-.1, -.6, .08, -.52); g.moveTo(-.26, -.38); g.quadraticCurveTo(-.1, -.5, .06, -.44); g.stroke();
  }

  pen.push();
  pen.t(.05, -.33); pen.r(-p.flap * .9); pen.t(-.12, 0);
  g.fillStyle = v.shade; g.fill(P.wing);
  g.strokeStyle = v.det; g.lineWidth = lw * .8; g.stroke(P.wing);
  pen.pop();

  headT(() => {
    if (p.eye) { g.strokeStyle = INK; g.lineWidth = lw; g.beginPath(); g.arc(.275, -.70, .03, .15 * Math.PI, .85 * Math.PI); g.stroke(); }
    else { g.fillStyle = v.k === 'black' || v.k === 'chocolate' ? '#0d1226' : INK; g.beginPath(); g.arc(.278, -.695, .03, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(.287, -.705, .01, 0, TAU); g.fill(); }
  });
  const w = p.crown ? null : wearFor(wk);
  if (w) dress(g, w, lw, false, headT);
  if (p.crown) headT(() => drawCrown(g, lw, .17, -.9));
  done();
}

function drawCrown(g, lw, cx, by) {
  const w = .5, h = .3, x0 = cx - w / 2;
  g.beginPath();
  g.moveTo(x0, by); g.lineTo(x0 - .015, by - h * .78); g.lineTo(x0 + w * .25, by - h * .42); g.lineTo(cx, by - h);
  g.lineTo(x0 + w * .75, by - h * .42); g.lineTo(x0 + w + .015, by - h * .78); g.lineTo(x0 + w, by); g.closePath();
  g.fillStyle = '#f2c14e'; g.fill(); g.strokeStyle = INK; g.lineWidth = lw * 1.6; g.stroke();
  g.fillStyle = '#fff3c4'; g.fillRect(x0 + .02, by - .045, w - .04, .025);
  for (const [x, y, c] of [[x0 - .015, by - h * .78, '#e2483d'], [cx, by - h, '#4f86d6'], [x0 + w + .015, by - h * .78, '#e2483d']]) {
    g.beginPath(); g.arc(x, y, .038, 0, TAU); g.fillStyle = c; g.fill(); g.lineWidth = lw; g.stroke();
  }
  g.save(); g.translate(cx, by - h * .42); g.scale(pen.m[pen.k] < 0 ? -.013 : .013, .013);
  g.fillStyle = INK; g.font = `800 13px ${col.body}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', 0, .5); g.restore();
}

const flagRel = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
function flagOver(g, shapes, v) {
  const m = pen.m, k0 = pen.k, A = m[k0], B = m[k0 + 1], C = m[k0 + 2], D = m[k0 + 3], E = m[k0 + 4], F = m[k0 + 5];
  const det = A * D - B * C, ia = D / det, ib = -B / det, ic = -C / det, id = A / det, ie = (C * F - D * E) / det, iff = (B * E - A * F) / det;
  const clip = new Path2D();
  shapes(path => {
    const k = pen.k, a = m[k], b = m[k + 1], c = m[k + 2], d = m[k + 3], e = m[k + 4], f = m[k + 5], R = flagRel;
    R.a = ia * a + ic * b; R.b = ib * a + id * b; R.c = ia * c + ic * d; R.d = ib * c + id * d;
    R.e = ia * e + ic * f + ie; R.f = ib * e + id * f + iff;
    clip.addPath(path, R);
  });
  g.save(); g.clip(clip);
  const top = -1.02, bot = -.04, h = (bot - top) / v.bands.length;
  v.bands.forEach((c, i) => { g.fillStyle = c; g.fillRect(-.8, top + i * h - .003, 1.7, h + .006); });
  if (v.tri) { g.fillStyle = v.tri; g.beginPath(); g.moveTo(-.8, top); g.lineTo(-.12, (top + bot) / 2); g.lineTo(-.8, bot); g.closePath(); g.fill(); }
  g.restore();
}

function drawFront(g, v, p, lw, wk = v.k) {
  for (const fx of [-.1, .1]) {
    g.strokeStyle = SLATE; g.lineWidth = lw * 1.1;
    g.beginPath(); g.moveTo(fx - .03, -.02); g.lineTo(fx - .06, .03); g.moveTo(fx, -.02); g.lineTo(fx, .04); g.moveTo(fx + .03, -.02); g.lineTo(fx + .06, .03); g.stroke();
    pen.push(); pen.t(fx, -.04);
    g.strokeStyle = INK; g.lineWidth = lw * 2; g.stroke(P.foot); g.fillStyle = v.body; g.fill(P.foot);
    pen.pop();
  }
  pen.t(0, -p.bob);
  const part = (path, x, y, r, fn) => { pen.push(); pen.t(x, y); if (r) pen.r(r); fn(path); pen.pop(); };
  const headT = fn => { pen.push(); pen.t(0, -.5); pen.r(p.head); pen.t(0, .5); fn(); pen.pop(); };
  const shapes = fn => {
    part(P.tail, -.29, -.36, 1.2, fn); part(P.tail, .29, -.36, -1.2, fn);
    part(P.body, .02, -.35, 0, fn);
    headT(() => { part(P.cheek, -.13, -.6, 0, fn); part(P.cheek, .13, -.6, 0, fn); part(P.head, 0, -.67, 0, fn); part(P.crest, 0, -.87, 0, fn); });
  };
  g.strokeStyle = INK; g.lineWidth = lw * 2;
  shapes(path => g.stroke(path));
  shapes(path => { g.fillStyle = (path === P.crest && v.crest) || v.body; g.fill(path); });
  if (v.pat === 'flag') flagOver(g, shapes, v);
  if (v.pat === 'paint') { g.fillStyle = v.det; for (const [x, y, r] of SPOTS) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }
  else if (v.pat === 'splash') { g.fillStyle = v.det; for (const [x, y] of FLECKS) { g.beginPath(); g.ellipse(x, y, .022, .014, .6, 0, TAU); g.fill(); } }
  headT(() => {
    g.beginPath(); g.moveTo(-.04, -.66); g.lineTo(.04, -.66); g.lineTo(0, -.6); g.closePath();
    g.fillStyle = SLATE; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
    for (const ex of [-.08, .08]) {
      g.fillStyle = v.k === 'black' || v.k === 'chocolate' ? '#0d1226' : INK; g.beginPath(); g.arc(ex, -.7, .03, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + .009, -.71, .01, 0, TAU); g.fill();
    }
  });
  const w = p.crown ? null : wearFor(wk);
  if (w) dress(g, w, lw, true, headT);
  if (p.crown) headT(() => drawCrown(g, lw, 0, -.92));
}
