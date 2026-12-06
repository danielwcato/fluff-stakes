'use strict';

const L = 100, V0 = 3.6, HAZ = 0.25;
const RUN = 0, STOP = 1, STAND = 2, CONFUSED = 3, PECK = 4, PREEN = 5, WRONG = 6, NAP = 7,
      DUST = 8, STARTLE = 9, ZOOM = 10, JOIN = 11, WAIT = 12, ADMIRE = 13, DONE = 14,
      SUN = 15, STRETCH = 16, SCRATCH = 17, BUG = 18, DOZE = 19, CHEEP = 20, FOLLOW = 21, STARE = 22,
      FLUTTER = 23, TRIP = 24, WANDER = 25, SPIN = 26, CROUCH = 27, TREAT = 28, CUDDLE = 29, EGG = 30;
const BASE_W = [[STOP, 18], [STAND, 16], [CONFUSED, 16], [PECK, 12], [PREEN, 6], [WRONG, 7], [NAP, 3], [DUST, 3], [STARTLE, 5], [ZOOM, 14],
  [SUN, 4], [STRETCH, 6], [SCRATCH, 9], [BUG, 8], [DOZE, 6], [CHEEP, 5], [FOLLOW, 6], [STARE, 6], [FLUTTER, 6], [TRIP, 6], [WANDER, 7], [SPIN, 4], [EGG, 3]];
const DUR = [];
DUR[STOP] = [0.5, 1.8]; DUR[STAND] = [1.8, 4.5]; DUR[CONFUSED] = [1.4, 3.2]; DUR[PECK] = [1.0, 2.4];
DUR[PREEN] = [1.4, 2.8]; DUR[WRONG] = [1.0, 2.4]; DUR[NAP] = [3.0, 6.0]; DUR[DUST] = [2.4, 4.0];
DUR[STARTLE] = [0.45, 0.45]; DUR[ZOOM] = [1.4, 2.8]; DUR[JOIN] = [1, 3]; DUR[WAIT] = [1.5, 3.0]; DUR[ADMIRE] = [1.2, 2.5];
DUR[SUN] = [3.0, 5.5]; DUR[STRETCH] = [0.9, 1.6]; DUR[SCRATCH] = [1.4, 2.6]; DUR[BUG] = [1.8, 3.4]; DUR[DOZE] = [2.2, 4.0];
DUR[CHEEP] = [1.6, 3.0]; DUR[FOLLOW] = [2.5, 5.0]; DUR[STARE] = [1.6, 3.2]; DUR[FLUTTER] = [0.6, 0.9]; DUR[TRIP] = [0.9, 1.5];
DUR[WANDER] = [2.2, 3.6]; DUR[SPIN] = [1.2, 2.2]; DUR[EGG] = [2.4, 4.0]; DUR[CROUCH] = [1.3, 2.2]; DUR[TREAT] = [3.0, 4.5]; DUR[CUDDLE] = [1, 3];
const CATCHING = [];
CATCHING[STAND] = CATCHING[PECK] = CATCHING[NAP] = CATCHING[DUST] = CATCHING[SUN] = true;
const QUIRKS = {
  daydreamer: { name: 'Daydreamer', w: { [STAND]: 3 } },
  napper:     { name: 'Napper', w: { [NAP]: 5 } },
  forager:    { name: 'Forager', w: { [PECK]: 3, [SCRATCH]: 2.5 } },
  bughunter:  { name: 'Bug hunter', w: { [BUG]: 4 } },
  sunseeker:  { name: 'Sun seeker', w: { [SUN]: 5, [DOZE]: 2 } },
  clumsy:     { name: 'Clumsy', w: { [TRIP]: 4 } },
  loud:       { name: 'Loud', w: { [CHEEP]: 4 } },
  aviator:    { name: 'Aviator', w: { [FLUTTER]: 4 } },
  nosy:       { name: 'Nosy', w: { [STARE]: 3, [WANDER]: 2.5 } },
  explorer:   { name: 'Explorer', w: { [WRONG]: 3.5 } },
  jumpy:      { name: 'Jumpy', w: { [STARTLE]: 4 } },
  rocket:     { name: 'Rocket', w: { [ZOOM]: 2.2 } },
  fusspot:    { name: 'Fusspot', w: { [PREEN]: 4, [DUST]: 3 } },
  steady:     { name: 'Oddly focused', haz: 0.7 },
  clingy:     { name: 'Clingy', w: { [FOLLOW]: 3 }, join: 2.5 },
};

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function newRace(entries, len = L) {
  return {
    L: len, t: 0, nDone: 0, winnerT: -1, started: false,
    shadowed: false, shadowT: -99, treatN: 0, treatT: -99, treatX: 0,
    chicks: entries.map((e, i) => {
      const q = QUIRKS[e.quirk] || {};
      const w = BASE_W.map(([st, wt]) => {
        let x = wt * ((q.w && q.w[st]) || 1);
        if (st === ZOOM) x *= 0.5 + 1.5 * e.zoom;
        return [st, x];
      });
      return {
        i, pace: 0.90 + 0.20 * e.pace, haz: HAZ * (q.haz || 1) / (0.65 + 0.85 * e.focus), joinP: q.join || 1,
        w, wSum: w.reduce((s, a) => s + a[1], 0),
        x: 0, st: RUN, tl: 0, calm: 0, gait: 1, gaitT: 0.5, lastV: V0,
        done: false, time: 0, place: 0, admired: false, buddy: -1,
        idle: 0, events: 0, back: 0, zooms: 0, tl0: 0, tx: 0,
        late: 0, acts: new Array(31).fill(0), ph: 0,
      };
    }),
  };
}

function cloneRace(R) {
  return Object.assign({}, R, { chicks: R.chicks.map(c => Object.assign({}, c, { acts: c.acts.slice() })) });
}

function startRace(R, rng, emit) {
  R.started = true;
  for (const c of R.chicks) {
    c.calm = rng() * 1.5;
    c.gaitT = rng() * 0.5;
    if (rng() < 0.1) {
      c.st = CONFUSED; c.tl = 0.8 + rng() * 1.4; c.events++; c.late = 1;
      if (emit) emit('late', c);
    }
  }
}

function enter(R, c, st, rng, emit, noSpread) {
  const cs = R.chicks;
  let other;
  if (st === FOLLOW) {
    for (let j = c.i - 3; j <= c.i + 3; j++) {
      const o = cs[((j % cs.length) + cs.length) % cs.length];
      if (o && o !== c && !o.done && o.x > c.x + 1 && o.x < c.x + 14 && (!other || o.x < other.x)) other = o;
    }
    if (other) c.buddy = other.i; else st = STAND;
  }
  const d = DUR[st];
  c.st = st; c.tl = c.tl0 = d[0] + rng() * (d[1] - d[0]); c.events++; c.acts[st]++;
  if (st === BUG) c.ph = rng() * 6.2832;
  if (st === ZOOM) c.zooms++;
  if (emit) emit(st, c, other);
  if (noSpread) return;
  if (CATCHING[st]) {
    for (let j = c.i - 2; j <= c.i + 2; j++) {
      const o = cs[((j % cs.length) + cs.length) % cs.length];
      if (!o || o === c || o.done || o.st !== RUN) continue;
      if (Math.abs(o.x - c.x) < 6 && rng() < 0.2 * o.joinP) {
        o.st = st === NAP || st === SUN ? CUDDLE : JOIN;
        o.tl = o.tl0 = c.tl * (0.6 + 0.4 * rng()); o.buddy = c.i; o.events++;
        if (emit) emit(o.st, o, c);
      }
    }
  } else if (st === STARTLE) {
    for (let j = c.i - 2; j <= c.i + 2; j++) {
      const o = cs[((j % cs.length) + cs.length) % cs.length];
      if (!o || o === c || o.done || o.st !== RUN) continue;
      if (Math.abs(o.x - c.x) < 8 && rng() < 0.3) enter(R, o, STARTLE, rng, emit, true);
    }
  } else if (st === CHEEP) {
    for (let j = c.i - 2; j <= c.i + 2; j++) {
      const o = cs[((j % cs.length) + cs.length) % cs.length];
      if (!o || o === c || o.done || o.st !== RUN) continue;
      if (o.x > c.x + 2 && o.x < c.x + 14 && rng() < 0.3) {
        o.st = WRONG; o.tl = o.tl0 = 0.8 + rng(); o.events++;
        if (emit) emit('check', o, c);
      }
    }
  } else if (st === SCRATCH) {
    for (let j = c.i - 1; j <= c.i + 1; j++) {
      const o = cs[((j % cs.length) + cs.length) % cs.length];
      if (!o || o === c || o.done || o.st !== RUN) continue;
      if (o.x < c.x - 0.5 && o.x > c.x - 6 && rng() < 0.4) {
        o.st = STARTLE; o.tl = o.tl0 = 0.45; o.events++;
        if (emit) emit('dirt', o, c);
      }
    }
  }
}

function leave(R, c, rng, emit) {
  const st = c.st;
  if (st === CONFUSED && rng() < 0.3) return enter(R, c, WRONG, rng, emit);
  if (st === STARTLE) return enter(R, c, rng() < 0.65 ? ZOOM : STOP, rng, emit, true);
  c.st = RUN; c.buddy = -1;
  c.calm = 0.8 + rng() * 1.2;
}

function step(R, dt, rng, emit) {
  const cs = R.chicks, n = cs.length;
  let sum = 0, lead = null, leadX = -1e9, secondX = -1e9;
  for (let i = 0; i < n; i++) {
    const x = cs[i].x; sum += x;
    if (x > leadX) { secondX = leadX; leadX = x; lead = cs[i]; }
    else if (x > secondX) secondX = x;
  }
  const mean = sum / n;
  R.t += dt;
  if (R.nDone === 0 && R.t > 5) {
    const u = rng();
    if (u < 0.03 * dt) {
      if (!R.shadowed) {
        R.shadowed = true; R.shadowT = R.t;
        if (emit) emit('shadow', null);
        for (let i = 0; i < n; i++) {
          const c = cs[i];
          if (c.done || c.st === NAP || c.st === SUN || c.st === CUDDLE) continue;
          c.st = CROUCH; c.tl = c.tl0 = 1.3 + rng() * 0.9; c.buddy = -1; c.events++; c.acts[CROUCH]++;
        }
      }
    } else if (u < 0.075 * dt) {
      if (R.treatN < 2 && R.t - R.treatT > 8) {
        R.treatN++; R.treatT = R.t; R.treatX = Math.min(R.L - 10, Math.max(8, mean + (rng() - 0.5) * 24));
        if (emit) emit('treat', null);
        for (let i = 0; i < n; i++) {
          const c = cs[i];
          if (c.done || c.st === NAP || c.st === SUN || c.st === CUDDLE) continue;
          if (Math.abs(c.x - R.treatX) > 18 || rng() > 0.75) continue;
          c.st = TREAT; c.tx = R.treatX + (rng() - 0.5) * 4; c.tl = c.tl0 = 3 + rng() * 1.5; c.buddy = -1; c.events++; c.acts[TREAT]++;
        }
      }
    }
  }
  let fin = null;
  for (let i = 0; i < n; i++) {
    const c = cs[i];
    if (c.done) continue;
    c.gaitT -= dt;
    if (c.gaitT <= 0) { c.gaitT += 0.5; c.gait = Math.min(1.14, Math.max(0.86, c.gait + (rng() + rng() - 1) * 0.07)); }
    const st = c.st;
    if (st === RUN) {
      let v = V0 * c.pace * c.gait;
      const behind = mean - c.x;
      if (behind > 0) v *= 1 + 0.3 * Math.min(1, behind / 25);
      c.lastV = v; c.x += v * dt;
      c.calm -= dt;
      if (c.calm <= 0) {
        const alone = c === lead && R.nDone === 0 && c.x - secondX > 10;
        const lam = c.haz * (alone ? 2 : 1);
        if (rng() < 1 - Math.exp(-lam * dt)) {
          if (alone && rng() < 0.5) enter(R, c, WAIT, rng, emit);
          else {
            let r = rng() * c.wSum, k = 0;
            while (k < c.w.length - 1 && (r -= c.w[k][1]) > 0) k++;
            enter(R, c, c.w[k][0], rng, emit);
          }
        }
      }
      if (!c.admired && c.x >= R.L - 5 && c.st === RUN) {
        c.admired = true;
        if (rng() < 0.07) enter(R, c, ADMIRE, rng, emit);
      }
    } else {
      if (st === ZOOM) { c.lastV = V0 * c.pace * 2.1; c.x += c.lastV * dt; }
      else if (st === WRONG) { const d = Math.min(c.x, 0.5 * V0 * dt); c.x -= d; c.back += d; }
      else if (st === FLUTTER) { c.lastV = V0 * c.pace * 1.5; c.x += c.lastV * dt; }
      else if (st === WANDER) { c.lastV = V0 * c.pace * 0.35; c.x += c.lastV * dt; }
      else if (st === BUG) {
        const v = V0 * (0.15 + 0.85 * Math.sin(c.tl * 4 + c.ph));
        if (v >= 0) { c.lastV = Math.max(v, 0.5); c.x += v * dt; }
        else { const d = Math.min(c.x, -v * dt); c.x -= d; c.back += d; }
      } else if (st === FOLLOW) {
        const b = cs[c.buddy];
        if (!b || b.done) c.tl = 0;
        else {
          const room = b.x - 3 - c.x;
          if (room > 0) { c.lastV = V0 * c.pace * 1.15; c.x += Math.min(room, c.lastV * dt); }
          else c.idle += dt;
        }
      } else if (st === TREAT) {
        const d = c.tx - c.x, m = Math.min(Math.abs(d), V0 * 1.9 * dt);
        if (Math.abs(d) <= 0.8) c.idle += dt;
        else if (d > 0) { c.lastV = V0 * 1.9; c.x += m; }
        else { c.x -= m; c.back += m; }
      }
      else c.idle += dt;
      c.tl -= dt;
      if (c.tl <= 0) leave(R, c, rng, emit);
    }
    if (c.x >= R.L) {
      c.time = R.t - (c.x - R.L) / c.lastV;
      c.x = R.L; c.done = true; c.st = DONE; c.buddy = -1;
      (fin || (fin = [])).push(c);
    }
  }
  if (fin) {
    fin.sort((a, b) => a.time - b.time);
    for (const c of fin) {
      c.place = ++R.nDone;
      if (c.place === 1) R.winnerT = c.time;
      if (emit) emit('finish', c);
    }
  }
}

function raceOver(R) { return R.nDone === R.chicks.length || (R.winnerT >= 0 && R.t > R.winnerT + 18); }

function forecast(R0, rng, sims, wins) {
  for (let s = 0; s < sims; s++) {
    const R = cloneRace(R0);
    if (!R.started) startRace(R, rng, null);
    let guard = 0;
    while (R.nDone === 0 && guard++ < 12000) step(R, 0.05, rng, null);
    let best = null;
    for (const c of R.chicks) if (c.place === 1) best = c;
    if (!best) for (const c of R.chicks) if (!best || c.x > best.x) best = c;
    wins[best.i]++;
  }
}
