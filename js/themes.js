'use strict';
const THEMES = {
  plain: {
    n: 'Plain', pad: '#d5e9bf', pad2: '#cae2b1',
    fence: [{ k: 'wood' }],
    ground: [['clover'], ['pebble'], ['straw'], ['tuft']],
  },
  spring: {
    n: 'Spring', pad: '#d4ecc7', pad2: '#c8e4ba',
    fence: [{ k: 'tops', t: 'daisy', c: ['#f7a8c0', '#fbfbf6', '#c9a7ea', '#f8d86a'] }],
    ground: [['daisy', ['#fbfbf6', '#f7a8c0', '#c9a7ea', '#f8d86a']], ['petal', ['#f7b9c6', '#fbe3ea']]],
    air: [{ k: 'petals', c: ['#f7b9c6', '#fbe3ea', '#fbfbf6'] }],
    wear: [['flower', 1]], wc: ['#f7a8c0', '#fbfbf6', '#c9a7ea', '#f8d86a', '#ff9e80'],
    go: 'And they are off, mostly, through the daisies.',
  },
  summer: {
    n: 'Summer', pad: '#dcedaa', pad2: '#d0e59a',
    fence: [{ k: 'tops', t: 'sunflower' }],
    ground: [['daisy', ['#fbfbf6', '#f8d86a']], ['clover']],
    air: [{ k: 'butterflies', c: ['#f2a03d', '#7fb5f0', '#f7a8c0', '#f8d86a'] }],
    wear: [['shades', 3], ['straw', 2], ['straw+shades', 2]], wc: ['#e2574c', '#3a7bd5', '#2f9a75', '#e8579a'],
    go: 'And they are off. It is far too hot for this.',
  },
  autumn: {
    n: 'Autumn', pad: '#efdcb6', pad2: '#e8d2a6',
    fence: [{ k: 'leafy', c: ['#d9632b', '#e0a43a', '#b5562f', '#8c9a3d'] }],
    ground: [['leaf', ['#d9632b', '#e0a43a', '#b5562f', '#c7892f', '#8c9a3d']], ['leaf', ['#d9632b', '#e0a43a']], ['acorn']],
    air: [{ k: 'leaves', c: ['#d9632b', '#e0a43a', '#b5562f', '#c7892f'] }],
    wear: [['scarf', 1]], wc: ['#d9632b', '#e0a43a', '#8c3b2e', '#6e8b3d', '#3f6aa8', '#7d4f9e'],
    go: 'And they are off, crunching through the leaves.',
  },
  winter: {
    n: 'Winter', pad: '#edf3fb', pad2: '#e2eaf6',
    fence: [{ k: 'snow' }],
    ground: [['drift'], ['sparkle']],
    air: [{ k: 'snow' }],
    wear: [['beanie', 3], ['beanie+scarf', 2], ['scarf', 1]], wc: ['#d64545', '#3a6fd6', '#2f9a75', '#f2c14e', '#8e5cc9', '#e8579a'],
    go: 'And they are off. Mostly. Some of them are just cold.',
  },
  easter: {
    n: 'Easter', pad: '#e1f0cb', pad2: '#d6e9bc',
    fence: [{ k: 'bunting', c: ['#f7b9c6', '#bfe8d5', '#d6ceeb', '#f8e993', '#bcd7f5'] }, { k: 'tops', t: 'egg', c: ['#f7b9c6', '#bfe8d5', '#d6ceeb', '#f8e993', '#bcd7f5'] }],
    ground: [['egg', ['#f7b9c6', '#bfe8d5', '#d6ceeb', '#f8e993', '#bcd7f5']], ['daisy', ['#fbfbf6', '#f8e993']]],
    air: [{ k: 'petals', c: ['#f7b9c6', '#d6ceeb', '#fbfbf6'] }],
    wear: [['ears', 3], ['shell', 2], ['flower', 1]], wc: ['#f7b9c6', '#bfe8d5', '#d6ceeb', '#f8e993', '#bcd7f5'],
    go: 'And they are off. Nobody has found an egg yet.',
  },
  halloween: {
    n: 'Halloween', pad: '#d9c8ea', pad2: '#cebbe3',
    fence: [{ k: 'bunting', c: ['#f08a2c', '#3a2f55', '#8e5cc9'] }, { k: 'tops', t: 'jack' }],
    ground: [['candycorn'], ['pumpkin'], ['leaf', ['#f08a2c', '#b5562f']]],
    air: [{ k: 'bats' }],
    wear: [['witch', 3], ['cat', 2]], wc: ['#f08a2c', '#8e5cc9', '#5fbf6a'],
    go: 'And they are off. Spookily. Mostly.',
  },
  thanksgiving: {
    n: 'Thanksgiving', pad: '#efdcb4', pad2: '#e7d1a3',
    fence: [{ k: 'leafy', c: ['#d9632b', '#e0a43a', '#b5562f', '#8c9a3d'] }, { k: 'tops', t: 'pumpkin' }],
    ground: [['leaf', ['#d9632b', '#e0a43a', '#b5562f', '#c7892f']], ['acorn'], ['pumpkin']],
    air: [{ k: 'leaves', c: ['#d9632b', '#e0a43a', '#b5562f', '#c7892f'] }],
    wear: [['tophat', 3], ['scarf', 1]], wc: ['#d9632b', '#e0a43a', '#8c3b2e', '#6e8b3d'],
    hat: { hat: '#2e2b33', band: '#17151c', buckle: '#e6c35a' },
    go: 'And they are off, grateful to be here.',
  },
  christmas: {
    n: 'Christmas', pad: '#eef4fb', pad2: '#e2eaf6',
    fence: [{ k: 'snow' }, { k: 'lights', c: ['#e2483d', '#2fa35a', '#f2c14e', '#3a7bd5'] }],
    ground: [['drift'], ['present', ['#e2483d', '#2fa35a', '#3a7bd5', '#f2c14e']], ['candycane'], ['sparkle']],
    air: [{ k: 'snow' }],
    wear: [['santa', 4], ['elf', 2], ['antlers', 2]], wc: ['#e2483d'],
    go: 'And they are off, jingling.',
  },
};
let themePref = 'auto', themeKey = 'plain', theme = THEMES.plain;

function easterDay(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const gg = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - gg + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return new Date(y, Math.floor(n / 31) - 1, n % 31 + 1);
}
function themeForDate(d) {
  const y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate(), today = new Date(y, m - 1, day);
  const near = (when, before, after) => { const diff = Math.round((today - when) / 864e5); return diff >= -before && diff <= after; };
  if (m === 12 && day <= 26) return 'christmas';
  if (near(easterDay(y), 7, 1)) return 'easter';
  if (m === 10 && day >= 17) return 'halloween';
  if (m === 11) {
    const first = new Date(y, 10, 1).getDay(), tg = new Date(y, 10, 1 + (4 - first + 7) % 7 + 21);
    if (near(tg, 7, 1)) return 'thanksgiving';
  }
  return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
}

const TALL = new Set(['tophat', 'santa', 'elf', 'antlers', 'witch', 'cat', 'ears', 'shell', 'beanie']);
const wearCache = new Map();
const strHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
function wearFor(key) {
  if (!theme.wear) return null;
  const id = themeKey + '|' + key;
  let w = wearCache.get(id);
  if (w) return w;
  const h = strHash(id), tot = theme.wear.reduce((a, x) => a + x[1], 0);
  let u = (h % 9973) / 9973 * tot, k = theme.wear[0][0];
  for (const [kk, wt] of theme.wear) { if (u < wt) { k = kk; break; } u -= wt; }
  const pal = theme.wc, a = (h >>> 13) % pal.length, b = pal.length > 1 ? (a + 1 + (h >>> 21) % (pal.length - 1)) % pal.length : a;
  const ks = k.split('+');
  w = { ks, c: pal[a], c2: pal[b], tall: ks.some(x => TALL.has(x)) };
  wearCache.set(id, w);
  return w;
}

function inked(g, fill, lw) { g.fillStyle = fill; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); }
function heartPath(g, x, y, s) {
  g.moveTo(x, y + s * .9);
  g.bezierCurveTo(x - s * 1.6, y - s * .2, x - s * .6, y - s * 1.3, x, y - s * .35);
  g.bezierCurveTo(x + s * .6, y - s * 1.3, x + s * 1.6, y - s * .2, x, y + s * .9);
}
function daisy(g, x, y, r, c, lw, centre = '#f2c14e') {
  for (let q = 0; q < 6; q++) {
    const a = q * TAU / 6;
    g.beginPath(); g.ellipse(x + Math.cos(a) * r * .95, y + Math.sin(a) * r * .95, r * .72, r * .4, a, 0, TAU); inked(g, c, lw);
  }
  g.beginPath(); g.arc(x, y, r * .45, 0, TAU); inked(g, centre, lw);
}
function shamrock(g, x, y, r, lw) {
  g.strokeStyle = INK; g.lineWidth = lw * 1.4;
  g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + r * .3, y + r * 1.1, x + r * .9, y + r * 1.5); g.stroke();
  for (const a of [-Math.PI / 2, Math.PI / 6, Math.PI * 5 / 6]) {
    const cx = x + Math.cos(a) * r * .62, cy = y + Math.sin(a) * r * .62, s = r * .62, co = -Math.sin(a), si = Math.cos(a);
    const X = (u, v) => cx + u * co - v * si, Y = (u, v) => cy + u * si + v * co;
    g.beginPath(); g.moveTo(X(0, s * .9), Y(0, s * .9));
    g.bezierCurveTo(X(-s * 1.6, -s * .2), Y(-s * 1.6, -s * .2), X(-s * .6, -s * 1.3), Y(-s * .6, -s * 1.3), X(0, -s * .35), Y(0, -s * .35));
    g.bezierCurveTo(X(s * .6, -s * 1.3), Y(s * .6, -s * 1.3), X(s * 1.6, -s * .2), Y(s * 1.6, -s * .2), X(0, s * .9), Y(0, s * .9));
    inked(g, '#3f9b4f', lw);
  }
}

function bandPath(pts, y0, y1) {
  const cut = (P, keep, yc) => {
    const out = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], ia = keep(a[1]), ib = keep(b[1]);
      if (ia) out.push(a);
      if (ia !== ib) { const u = (yc - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * u, yc]); }
    }
    return out;
  };
  const poly = cut(cut(pts, y => y >= y0, y0), y => y <= y1, y1), p = new Path2D();
  poly.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y));
  p.closePath();
  return p;
}
function curvePts(segs, n = 48) {
  const pts = [segs[0]];
  let sx = segs[0][0], sy = segs[0][1];
  for (const s of segs.slice(1)) {
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t;
      pts.push(s.length === 4 ? [u * u * sx + 2 * u * t * s[0] + t * t * s[2], u * u * sy + 2 * u * t * s[1] + t * t * s[3]]
        : [u * u * u * sx + 3 * u * u * t * s[0] + 3 * u * t * t * s[2] + t * t * t * s[4], u * u * u * sy + 3 * u * u * t * s[1] + 3 * u * t * t * s[3] + t * t * t * s[5]]);
    }
    sx = s[s.length - 2]; sy = s[s.length - 1];
  }
  return pts;
}
const TOPHAT = { hat: '#2e2b33', band: '#17151c', buckle: '#e6c35a' };
const BAND = {
  straw: bandPath(curvePts([[-.135, -.02], [-.135, -.19, .135, -.19, .135, -.02]]), -.07, -.025),
  witch: bandPath(curvePts([[-.12, -.02], [-.05, -.22, -.13, -.43], [.03, -.25, .12, -.02]]), -.095, -.04),
};

const HAT = {
  santa(g, w, lw, o = {}) {
    if (o.flip) pen.s(-1, 1);
    g.beginPath(); g.moveTo(-.16, -.02); g.quadraticCurveTo(-.15, -.2, -.29, -.19); g.quadraticCurveTo(-.06, -.46, .15, -.02); g.closePath();
    inked(g, o.main || '#d8413b', lw * 1.6);
    g.beginPath(); g.roundRect(-.185, -.075, .37, .1, .05); inked(g, o.trim || '#fbfbf6', lw * 1.4);
    g.beginPath(); g.arc(-.3, -.19, .055, 0, TAU); inked(g, o.pom || '#fbfbf6', lw * 1.4);
  },
  elf(g, w, lw) { HAT.santa(g, w, lw, { main: '#2f9a55', trim: '#d8413b', pom: '#f2c14e', flip: true }); },
  tophat(g, w, lw) {
    const o = theme.hat || TOPHAT;
    g.beginPath(); g.ellipse(0, -.01, .21, .045, 0, 0, TAU); inked(g, o.hat, lw * 1.5);
    const crown = () => { g.beginPath(); g.moveTo(-.12, -.02); g.lineTo(-.115, -.25); g.lineTo(.115, -.25); g.lineTo(.12, -.02); g.closePath(); };
    crown(); g.fillStyle = o.hat; g.fill();
    g.beginPath(); g.rect(-.12, -.085, .24, .055); g.fillStyle = o.band; g.fill();
    crown(); g.strokeStyle = INK; g.lineWidth = lw * 1.5; g.stroke();
    g.beginPath(); g.ellipse(0, -.25, .115, .03, 0, 0, TAU); inked(g, o.hat, lw * 1.3);
    if (o.buckle) { g.strokeStyle = o.buckle; g.lineWidth = lw * 1.6; g.strokeRect(-.035, -.08, .07, .045); }
  },
  straw(g, w, lw) {
    g.beginPath(); g.ellipse(0, -.01, .28, .055, 0, 0, TAU); inked(g, '#f0d58a', lw * 1.4);
    const crown = () => { g.beginPath(); g.moveTo(-.135, -.02); g.bezierCurveTo(-.135, -.19, .135, -.19, .135, -.02); g.closePath(); };
    crown(); g.fillStyle = '#f0d58a'; g.fill();
    g.fillStyle = w.c; g.fill(BAND.straw);
    crown(); g.strokeStyle = INK; g.lineWidth = lw * 1.4; g.stroke();
  },
  witch(g, w, lw) {
    g.beginPath(); g.ellipse(0, -.01, .25, .05, 0, 0, TAU); inked(g, '#3a2f55', lw * 1.5);
    const cone = () => { g.beginPath(); g.moveTo(-.12, -.02); g.quadraticCurveTo(-.05, -.22, -.13, -.43); g.quadraticCurveTo(.03, -.25, .12, -.02); g.closePath(); };
    cone(); g.fillStyle = '#3a2f55'; g.fill();
    g.fillStyle = w.c; g.fill(BAND.witch);
    cone(); g.strokeStyle = INK; g.lineWidth = lw * 1.5; g.stroke();
  },
  cat(g, w, lw) {
    for (const [x, r] of [[-.1, -.28], [.1, .28]]) {
      pen.push(); pen.t(x, -.07); pen.r(r);
      g.beginPath(); g.moveTo(-.075, .04); g.lineTo(0, -.15); g.lineTo(.075, .04); g.closePath(); inked(g, '#2a2440', lw * 1.4);
      g.beginPath(); g.moveTo(-.035, .02); g.lineTo(0, -.08); g.lineTo(.035, .02); g.closePath(); g.fillStyle = '#f58aa8'; g.fill();
      pen.pop();
    }
    g.beginPath(); g.arc(0, .06, .17, Math.PI * 1.08, Math.PI * 1.92); g.strokeStyle = '#2a2440'; g.lineWidth = .035; g.stroke();
  },
  ears(g, w, lw) {
    for (const [x, y, r] of [[-.07, -.24, -.24], [.06, -.25, .14]]) {
      pen.push(); pen.t(x, y); pen.r(r);
      g.beginPath(); g.ellipse(0, 0, .052, .17, 0, 0, TAU); inked(g, '#fbfbf6', lw * 1.4);
      g.beginPath(); g.ellipse(0, .015, .022, .12, 0, 0, TAU); g.fillStyle = '#f7b0c2'; g.fill();
      pen.pop();
    }
    g.beginPath(); g.arc(0, .06, .17, Math.PI * 1.08, Math.PI * 1.92); g.strokeStyle = '#fbfbf6'; g.lineWidth = .035; g.stroke();
  },
  shell(g, w, lw) {
    pen.r(-.12);
    g.beginPath(); g.moveTo(-.17, 0);
    for (const [x, y] of [[-.12, -.05], [-.07, .01], [-.02, -.05], [.03, .01], [.08, -.05], [.13, .01], [.17, -.01]]) g.lineTo(x, y);
    g.bezierCurveTo(.17, -.3, -.17, -.3, -.17, 0); g.closePath(); inked(g, '#fbf6e8', lw * 1.4);
    g.fillStyle = w.c;
    for (const [x, y, r] of [[-.07, -.13, .025], [.05, -.17, .02], [.08, -.08, .018]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  },
  flower(g, w, lw) { daisy(g, -.1, -.03, .06, w.c2, lw * .7); daisy(g, .06, -.09, .08, w.c, lw * .7); },
  antlers(g, w, lw) {
    g.strokeStyle = INK; g.lineWidth = .05 + lw * 2; g.stroke(ANTLERS);
    g.strokeStyle = '#9a6a3c'; g.lineWidth = .05; g.stroke(ANTLERS);
  },
  beanie(g, w, lw) {
    pen.r(-.12);
    g.beginPath(); g.moveTo(-.165, -.02); g.bezierCurveTo(-.165, -.28, .165, -.28, .165, -.02); g.closePath(); inked(g, w.c, lw * 1.5);
    g.beginPath(); g.roundRect(-.18, -.075, .36, .09, .035); inked(g, w.c2, lw * 1.4);
    g.strokeStyle = INK; g.globalAlpha = .35; g.lineWidth = lw * .8; g.beginPath();
    for (let x = -.14; x <= .14; x += .04) { g.moveTo(x, -.065); g.lineTo(x, .005); }
    g.stroke(); g.globalAlpha = 1;
    g.beginPath(); g.arc(0, -.245, .06, 0, TAU); inked(g, w.c2, lw * 1.4);
  },
};
const ANTLERS = (() => {
  const p = new Path2D();
  for (const s of [-1, 1]) {
    const b = s * .06;
    p.moveTo(b, -.03); p.quadraticCurveTo(b + s * .02, -.18, b + s * .08, -.3);
    p.moveTo(b + s * .02, -.13); p.lineTo(b + s * .11, -.16);
    p.moveTo(b + s * .045, -.22); p.lineTo(b - s * .005, -.3);
  }
  return p;
})();
const SCARF = [false, true].map(front => {
  const wrap = new Path2D(), tail = new Path2D();
  if (front) { wrap.moveTo(-.19, -.56); wrap.quadraticCurveTo(0, -.44, .19, -.56); tail.moveTo(.09, -.51); tail.lineTo(.13, -.33); }
  else { wrap.moveTo(-.05, -.61); wrap.quadraticCurveTo(.12, -.45, .3, -.55); tail.moveTo(.0, -.54); tail.lineTo(-.08, -.35); }
  return [tail, wrap];
});
function scarf(g, w, lw, front) {
  for (const path of SCARF[front ? 1 : 0]) {
    g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = .085 + lw * 2; g.stroke(path);
    g.strokeStyle = w.c; g.lineWidth = .085; g.stroke(path);
    g.lineCap = 'butt'; g.setLineDash([.025, .05]); g.strokeStyle = w.c2; g.stroke(path); g.setLineDash([]);
  }
  g.lineCap = 'round';
}
function shades(g, lw, front) {
  g.fillStyle = '#1d2238'; g.strokeStyle = INK; g.lineWidth = lw * 1.2;
  if (front) {
    for (const x of [-.085, .085]) { g.beginPath(); g.ellipse(x, -.7, .06, .045, 0, 0, TAU); g.fill(); g.stroke(); }
    g.beginPath(); g.moveTo(-.03, -.71); g.lineTo(.03, -.71); g.stroke();
  } else {
    g.beginPath(); g.ellipse(.292, -.70, .062, .044, 0, 0, TAU); g.fill(); g.stroke();
    g.lineWidth = lw * 1.4; g.beginPath(); g.moveTo(.232, -.712); g.lineTo(.12, -.735); g.stroke();
  }
  g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = lw * .9;
  g.beginPath();
  if (front) for (const x of [-.085, .085]) { g.moveTo(x - .03, -.715); g.lineTo(x - .005, -.728); }
  else { g.moveTo(.262, -.712); g.lineTo(.29, -.726); }
  g.stroke();
}
function dress(g, w, lw, front, headT) {
  if (w.ks.includes('scarf')) scarf(g, w, lw, front);
  headT(() => {
    for (const k of w.ks) {
      if (k === 'shades') shades(g, lw, front);
      else if (HAT[k]) {
        pen.push();
        if (front) pen.t(0, -.87); else { pen.t(.17, -.86); pen.r(-.1); }
        HAT[k](g, w, lw);
        pen.pop();
      }
    }
  });
}

const REST = { face: 1, lean: 0, bob: 0, head: 0, sit: 0, hop: 0, leg: 0, moving: false, flap: 0, eye: 0, wiggle: 0, flat: 0, legOut: false, front: false, beak: 0 };
const LEGS = [];
LEGS[BUG] = 18; LEGS[WANDER] = 7; LEGS[SPIN] = 14; LEGS[FLUTTER] = 30; LEGS[FOLLOW] = 16; LEGS[TREAT] = 26; LEGS[SCRATCH] = 24; LEGS[WRONG] = 9; LEGS[ZOOM] = 30;
function drawPortrait(cv, key, size = 44, wk = key, crown = false) {
  const dpr = Math.min(4, (window.devicePixelRatio || 1) * ui);
  cv.width = cv.height = size * dpr;
  cv.dataset.v = key; cv.dataset.sz = size; cv.dataset.w = wk;
  if (crown) cv.dataset.crown = '1'; else delete cv.dataset.crown;
  const g = cv.getContext('2d'), w = wearFor(wk);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, size, size);
  const B = { a: dpr, b: 0, c: 0, d: dpr, e: 0, f: 0 };
  const s = crown ? .72 : w && w.tall ? .7 : w && w.ks.includes('straw') ? .76 : .84;
  drawChick(g, B, size * (!crown && w && w.ks.includes('straw') ? .5 : .46), size * .95, size * s, variety(key), crown ? Object.assign({}, REST, { crown: true }) : REST, wk);
}
const redrawPortraits = () => { for (const cv of document.querySelectorAll('canvas[data-v]')) drawPortrait(cv, cv.dataset.v, +cv.dataset.sz, cv.dataset.w || cv.dataset.v, cv.dataset.crown === '1'); };

const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function idlePose(i, t) {
  const p = Object.assign({}, REST);
  if (reduceMotion) return p;
  const cyc = (t * (0.09 + hash(i) * 0.05) + hash(i + 9)) % 1;
  p.bob = .008 * Math.sin(t * 2 + i);
  if (cyc < .1) { const q = Math.max(0, Math.sin(cyc * 90)); p.lean = .4 + .3 * q; p.head = .3 + .25 * q; }
  else if (cyc > .45 && cyc < .58) p.face = -1;
  else p.head = .06 * Math.sin(t * 1.3 + i * 2);
  p.eye = ((t + i * 1.7) % 3.3) < .12 ? 1 : 0;
  return p;
}

function poseFor(c, r, t) {
  const p = Object.assign({}, REST), k = r.stT;
  p.leg = r.leg;
  p.eye = ((t + c.i * 1.7) % 3.3) < .12 ? 1 : 0;
  switch (c.st) {
    case RUN: p.moving = true; p.lean = .07; p.bob = Math.abs(Math.sin(r.leg)) * .035; break;
    case ZOOM: p.moving = true; p.lean = .2; p.bob = Math.abs(Math.sin(r.leg)) * .05; p.flap = .5 + .5 * Math.sin(t * 34 + c.i); break;
    case WRONG: p.moving = true; p.face = -1; p.lean = .05; p.bob = Math.abs(Math.sin(r.leg)) * .03; break;
    case STOP: p.lean = -.12 * Math.exp(-k * 3); break;
    case WAIT: p.face = -1; p.head = .08 * Math.sin(t * 1.6 + c.i); p.bob = .008 * Math.sin(t * 2 + c.i); break;
    case STAND: case ADMIRE: p.head = .06 * Math.sin(t * 1.3 + c.i * 2); p.bob = .008 * Math.sin(t * 2 + c.i); break;
    case JOIN: { const b = race.chicks[c.buddy]; p.face = b && b.x < c.x ? -1 : 1; p.head = .1 * Math.sin(t * 1.8 + c.i); break; }
    case CONFUSED: p.face = Math.floor(k / .55 + c.i) % 2 ? -1 : 1; p.head = .26 * Math.sin(k * 5); break;
    case PECK: { const q = Math.max(0, Math.sin(k * 8)); p.lean = .42 + .3 * q; p.head = .32 + .25 * q; break; }
    case PREEN: p.head = .55 + .1 * Math.sin(k * 15); p.flap = .25 + .15 * Math.sin(k * 15); p.eye = 1; break;
    case NAP: p.sit = 1; p.eye = 1; p.head = .12; p.bob = .008 * Math.sin(t * 1.5); break;
    case DUST: p.sit = .8; p.wiggle = .16 * Math.sin(k * 22); p.flap = .5 + .5 * Math.sin(k * 18); p.eye = 1; break;
    case STARTLE: p.hop = Math.sin(Math.min(1, k / .45) * Math.PI) * .35; p.flap = 1; break;
    case SUN: p.sit = 1; p.flat = 1; p.lean = -.18; p.flap = .85; p.legOut = true; p.eye = 1; p.bob = .006 * Math.sin(t * 1.2); break;
    case STRETCH: { const q = Math.sin(Math.min(1, k / .35) * Math.PI / 2); p.lean = .14 * q; p.head = -.18 * q; p.flap = .75 * q; p.legOut = true; break; }
    case SCRATCH: p.moving = true; p.lean = .28; p.head = .3; break;
    case BUG: p.moving = true; p.face = Math.sin(c.tl * 4 + c.i) < -.18 ? -1 : 1; p.head = -.22; p.lean = .1; p.bob = Math.abs(Math.sin(r.leg)) * .03; break;
    case DOZE: { const q = (k % 1.7) / 1.7; p.head = q * .6; p.lean = q * .12; p.eye = q > .25 ? 1 : 0; p.hop = q < .07 ? .06 : 0; break; }
    case CHEEP: p.head = -.3 + .05 * Math.sin(k * 20); p.beak = Math.sin(k * 11) > -.2 ? 1 : 0; p.eye = 0; break;
    case FOLLOW: {
      const b = race.chicks[c.buddy];
      if (b && b.x - 3 - c.x > .05) { p.moving = true; p.lean = .08; p.bob = Math.abs(Math.sin(r.leg)) * .035; }
      else p.head = .05 * Math.sin(t * 1.5 + c.i);
      break;
    }
    case STARE: p.front = true; p.head = .22 * Math.sin(k * 1.6); p.eye = 0; break;
    case FLUTTER: p.moving = true; p.lean = .12; p.hop = Math.sin(clamp(k / (c.tl0 || .8), 0, 1) * Math.PI) * .45; p.flap = .5 + .5 * Math.sin(t * 40); break;
    case TRIP: { const d = c.tl0 || 1.2; p.lean = 1.2 * Math.min(1, k / .14, clamp((d - k) / .3, 0, 1)); p.head = .15; p.eye = 1; break; }
    case WANDER: p.moving = true; p.lean = .04; p.head = -.1 + .12 * Math.sin(t * 2); p.bob = Math.abs(Math.sin(r.leg)) * .025; break;
    case SPIN: p.moving = true; p.face = Math.floor(k / .24) % 2 ? -1 : 1; p.lean = .1; break;
    case CROUCH: p.sit = .75; p.flat = .25; p.head = .25; p.eye = 0; break;
    case TREAT:
      if (Math.abs(c.tx - c.x) > .8) { p.moving = true; p.face = c.tx < c.x ? -1 : 1; p.lean = .2; p.flap = .5 + .5 * Math.sin(t * 34 + c.i); p.bob = Math.abs(Math.sin(r.leg)) * .05; }
      else { const q = Math.max(0, Math.sin(k * 9 + c.i)); p.lean = .42 + .3 * q; p.head = .32 + .25 * q; }
      break;
    case EGG: {
      const d = c.tl0 || 3; p.sit = k < d - .35 ? 1 : 0; p.wiggle = .06 * Math.sin(k * 9); p.eye = k > .4 && k < d - .5 ? 1 : 0;
      p.hop = k >= d - .35 ? Math.sin((k - d + .35) / .35 * Math.PI) * .25 : 0; p.flap = p.hop > .05 ? .7 : 0; break;
    }
    case CUDDLE: { const b = race.chicks[c.buddy]; p.face = b && b.x < c.x ? -1 : 1; p.sit = 1; p.eye = 1; p.head = .12; p.bob = .008 * Math.sin(t * 1.5 + c.i); break; }
    case DONE:
      if (r.past < r.pastMax) { p.moving = true; p.lean = .07; p.bob = Math.abs(Math.sin(r.leg)) * .035; }
      if (k < 1.2) { p.hop = Math.abs(Math.sin(k * 8)) * .2 * (1 - k / 1.2); p.flap = .6 * (1 - k / 1.2); }
      else if (!p.moving) { const q = idlePose(c.i, t); q.leg = r.leg; return q; }
      break;
  }
  return p;
}
