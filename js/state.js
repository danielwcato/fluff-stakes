'use strict';
const VARIETIES = [
  { k: 'white', n: 'White', body: '#fcfbf6', shade: '#dde6f3', det: '#8fa3c7' },
  { k: 'buff', n: 'Buff', body: '#f2cc8a', shade: '#e2b064', det: '#a8762b' },
  { k: 'black', n: 'Black', body: '#353850', shade: '#262940', det: '#7d84aa' },
  { k: 'blue', n: 'Blue', body: '#93a5bf', shade: '#788caa', det: '#4f6183' },
  { k: 'splash', n: 'Splash', body: '#eef1f6', shade: '#d5dcea', det: '#7386ad', pat: 'splash' },
  { k: 'partridge', n: 'Partridge', body: '#c68b58', shade: '#a96d3d', det: '#5a3520', pat: 'stripe', crest: '#8e5a34' },
  { k: 'lavender', n: 'Lavender', body: '#d6ceeb', shade: '#bbb1d9', det: '#857aad' },
  { k: 'paint', n: 'Paint', body: '#fbfaf6', shade: '#e2e6ee', det: '#2c2e3e', pat: 'paint' },
  { k: 'gray', n: 'Gray', body: '#bfc3cc', shade: '#a2a7b3', det: '#6d7384' },
  { k: 'cuckoo', n: 'Cuckoo', body: '#e0e3e9', shade: '#c3c8d2', det: '#666c7e', pat: 'bars' },
  { k: 'red', n: 'Red', body: '#c0633b', shade: '#9c4727', det: '#6a2a12' },
  { k: 'chocolate', n: 'Chocolate', body: '#7c5542', shade: '#603e2e', det: '#3c241a' },
  { k: 'porcelain', n: 'Porcelain', body: '#f0e2c9', shade: '#cfc8e0', det: '#9a8fb8' },
  { k: 'strawberry', n: 'Strawberry', body: '#f7b9c6', shade: '#ee97aa', det: '#b9566e' },
  { k: 'mint', n: 'Mint', body: '#bfe8d5', shade: '#97d3b9', det: '#4d9478' },
  { k: 'peach', n: 'Peach', body: '#fbcfab', shade: '#f3b183', det: '#c27a45' },
  { k: 'lilac', n: 'Lilac', body: '#dcbff0', shade: '#c69fe2', det: '#8a5fae' },
  { k: 'lemon', n: 'Lemon', body: '#f8e993', shade: '#ecd562', det: '#a8901f' },
  { k: 'coral', n: 'Coral', body: '#f39a88', shade: '#e37a66', det: '#a8442f' },
  { k: 'teal', n: 'Teal', body: '#7fcac5', shade: '#5cb0ab', det: '#2f7672' },
  { k: 'pride', n: 'Pride', body: '#fff8f0', shade: 'rgba(255, 255, 255, .45)', det: '#4b3b78', pat: 'flag', bands: ['#ef5b5b', '#f8a23d', '#f6dd55', '#5cbf6b', '#4f86d6', '#9b5fc6'] },
];
const VAR_BY_KEY = Object.assign(Object.create(null), Object.fromEntries(VARIETIES.map(v => [v.k, v])));
function variety(key) {
  if (VAR_BY_KEY[key]) return VAR_BY_KEY[key];
  const m = /^hue:(\d+):(\d+)$/.exec(key);
  const h = m ? +m[1] : 200, no = m ? +m[2] : 1;
  const dl = [0, -6, 5][no % 3], ds = [0, 10, -12][Math.floor(no / 3) % 3];
  return VAR_BY_KEY[key] = { k: key, n: 'Sorbet no. ' + no, body: `hsl(${h} ${72 + ds}% ${80 + dl}%)`, shade: `hsl(${h} ${58 + ds}% ${68 + dl}%)`, det: `hsl(${h} 45% 38%)` };
}
const NAMES = ['Mochi', 'Biscuit', 'Dumpling', 'Noodle', 'Pudding', 'Marshmallow', 'Pompom', 'Truffle', 'Waffle', 'Peep',
  'Dandelion', 'Cotton', 'Tofu', 'Crumpet', 'Pickle', 'Butterbean', 'Custard', 'Sprout', 'Pebble', 'Clover', 'Muffin', 'Dot',
  'Puff', 'Gnocchi', 'Scone', 'Bean', 'Tater', 'Figgy', 'Bao', 'Churro', 'Pippin', 'Mallow', 'Poppy', 'Wren', 'Oat', 'Barley',
  'Sesame', 'Miso', 'Tapioca', 'Flan', 'Macaron', 'Cashew', 'Pistachio', 'Meringue', 'Boba', 'Yuzu', 'Nori', 'Taro', 'Kiwi',
  'Peaches', 'Honey', 'Maple', 'Pepper', 'Ginger', 'Olive', 'Juniper', 'Bramble', 'Thistle', 'Fern', 'Moss', 'Daisy', 'Tulip',
  'Birdie', 'Dusty', 'Snowball', 'Cloud', 'Smudge', 'Inky', 'Cinder', 'Fluffernutter'];
const QUIRK_KEYS = Object.keys(QUIRKS);
const STATUS = [];
STATUS[RUN] = 'running'; STATUS[STOP] = 'stopped'; STATUS[STAND] = 'standing around'; STATUS[CONFUSED] = 'confused';
STATUS[PECK] = 'pecking at something'; STATUS[PREEN] = 'fixing a feather'; STATUS[WRONG] = 'going the wrong way';
STATUS[NAP] = 'napping'; STATUS[DUST] = 'dust bathing'; STATUS[STARTLE] = 'startled'; STATUS[ZOOM] = 'zoomies';
STATUS[JOIN] = 'keeping a friend company'; STATUS[WAIT] = 'waiting for the others'; STATUS[ADMIRE] = 'admiring the finish line';
STATUS[DONE] = 'finished';
STATUS[SUN] = 'sunbathing'; STATUS[STRETCH] = 'stretching'; STATUS[SCRATCH] = 'scratching about'; STATUS[BUG] = 'chasing a bug';
STATUS[DOZE] = 'dozing off'; STATUS[CHEEP] = 'cheeping loudly'; STATUS[FOLLOW] = 'following a friend'; STATUS[STARE] = 'staring at you';
STATUS[FLUTTER] = 'attempting flight'; STATUS[TRIP] = 'fallen over'; STATUS[WANDER] = 'wandering off'; STATUS[SPIN] = 'going in circles';
STATUS[CROUCH] = 'hiding from a shadow'; STATUS[TREAT] = 'after the mealworms'; STATUS[CUDDLE] = 'in a nap pile'; STATUS[EGG] = 'laying an egg';

const CALLS = {
  [EGG]: ['{n} has sat down to lay an egg. Mid-race.', '{n} is laying an egg. Now. Of all times.', '{n} pauses for an egg. Everyone is very proud.'],
  [STOP]: ['{n} has stopped. No reason given.', '{n} pulls up. Nothing is wrong. It just stopped.', '{n} stops dead and stares into the middle distance.'],
  [STAND]: ['{n} is now simply standing there.', '{n} has decided to stand around instead.', '{n} is having a little stand.'],
  [CONFUSED]: ['{n} has forgotten what a race is.', '{n} is looking around for clues.', '{n} looks confused. More confused than usual.'],
  [PECK]: ['{n} has found something on the ground. It is nothing.', '{n} stops to peck at a speck.', '{n} is investigating a crumb.'],
  [PREEN]: ['{n} stops to fix a feather.', '{n} is fluffing up mid-race.', '{n} stops to sort out a stray feather.'],
  [WRONG]: ['{n} is going the wrong way.', '{n} heads back toward the start with total confidence.', '{n} has turned around. Nobody tell it.'],
  [NAP]: ['{n} has sat down for a nap.', '{n} is asleep on the track.', '{n} lies down for forty winks.'],
  [DUST]: ['{n} starts a dust bath mid-track.', '{n} is rolling in the dirt. Priorities.', '{n} settles into a dust bath.'],
  [STARTLE]: ['{n} was startled by nothing.', '{n} saw a leaf and panicked.', '{n} jumps at its own shadow.'],
  [ZOOM]: ['{n} has the zoomies!', '{n} takes off like someone rattled the feed tin!', '{n} is suddenly very fast!'],
  [JOIN]: ['{n} joins {m} to stand around together.', '{n} sees {m} has stopped and stops too.', '{n} keeps {m} company.'],
  [WAIT]: ['{n} looks back and waits for the others.', '{n} is out in front, alone, and does not like it.', '{n} waits up. Racing alone is no fun.'],
  [ADMIRE]: ['{n} stops one step short of the line to admire it.', '{n} reaches the line and stops to look at it.', '{n} is admiring the finish line from very close.'],
  [SUN]: ['{n} flops over to sunbathe. All is well.', '{n} is lying flat with one wing out. This is normal.', '{n} has found a sunny spot.'],
  [STRETCH]: ['{n} stops for a wing-and-leg stretch.', '{n} is doing silkie yoga.', '{n} stretches one leg way out behind.'],
  [SCRATCH]: ['{n} scratches for buried treasure.', '{n} digs for something. There is nothing.', '{n} is scratching up the track.'],
  [BUG]: ['{n} has spotted a bug and the race no longer matters.', '{n} is chasing a fly.', '{n} zigzags after a gnat.'],
  [DOZE]: ['{n} is falling asleep standing up.', '{n} nods off mid-stride.', '{n} closes its eyes. Just for a second.'],
  [CHEEP]: ['{n} cheeps loudly. It thinks it is lost.', '{n} stops to shout about something.', '{n} has a lot to say right now.'],
  [FOLLOW]: ['{n} follows {m} instead of racing.', '{n} tucks in behind {m}.', '{n} is copying everything {m} does.'],
  [STARE]: ['{n} has stopped to stare directly at you.', '{n} is looking at you. Do you have snacks?', '{n} gives you a long, hard look.'],
  [FLUTTER]: ['{n} attempts flight. Gains an inch and a half.', '{n} takes to the air, briefly.', '{n} flaps hard and hops a little.'],
  [TRIP]: ['{n} trips over its own fluffy feet.', '{n} cannot see past its own crest and falls over.', '{n} tumbles over, then carries on.'],
  [WANDER]: ['{n} wanders off across the track.', '{n} drifts sideways to see what is over there.', '{n} takes the scenic route.'],
  [SPIN]: ['{n} is going in circles.', '{n} turns around three times for no reason.', '{n} chases its own tail.'],
  [CUDDLE]: ['{n} joins {m} in a nap pile.', '{n} snuggles up to {m}.', '{n} and {m} curl up together.'],
  check: ['{n} goes back to check on {m}.', '{n} hears {m} cheeping and turns around.', '{n} turns back to see if {m} is all right.'],
  dirt: ['{m} kicks dirt all over {n}.', '{n} takes a face full of dirt from {m}.', '{m} sprays {n} with dirt.'],
  late: ['{n} has not noticed the race has started.', '{n} is still thinking about the starting line.', '{n} is still looking the other way.'],
  lead: ['{n} takes the lead.', '{n} moves to the front.', 'It is {n} in front now.', '{n} noses ahead.', '{n} hits the front.'],
  shadow: ['A shadow passes overhead. Everybody freezes.', 'Hawk! Everybody freeze!', 'Something big flies over. Nobody moves.', 'A shadow sweeps the paddock. Statues, all of them.'],
  treat: ['Somebody has thrown mealworms on the track!', 'Mealworms! The race is forgotten.', 'A handful of mealworms lands on the track. Chaos.', 'Mealworms! Everybody stops for a snack.'],
};
const FINISH = {
  win: ['{n} wins the Fluff Stakes in {t} seconds!', '{n} takes the Fluff Stakes in {t} seconds!', 'It is {n}! The winner, in {t} seconds!'],
  second: ['{n} takes second.', '{n} comes in second.', 'Second place: {n}.'],
  third: ['{n} takes third.', '{n} grabs third.', 'Third place goes to {n}.'],
  last: ['{n} comes home last. Eventually.', '{n} finishes last, in its own time.', 'And finally, {n}. Last, but home.'],
  place: ['{n} finishes {p}.', '{n} comes home {p}.'],
  fold: ['Then home: {list}.', 'Also home: {list}.'],
};

const BIG = new Set([WRONG, NAP, DUST, ZOOM, WAIT, ADMIRE, 'lead', SUN, BUG, CHEEP, FOLLOW, STARE, FLUTTER, TRIP, CUDDLE, 'check', 'dirt']);

const $ = s => document.querySelector(s);
const fromTpl = id => document.getElementById(id).content.cloneNode(true);
function mkEl(tag, kids = [], cls) {
  const e = document.createElement(tag);
  if (cls != null) e.className = cls;
  e.append(...kids);
  return e;
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const TAU = Math.PI * 2;
const ordinal = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let entries = [], nextId = 1, hueCount = 0;
let raceNo = 0;
let benched = [];
const FOOT = .3048, FT_MIN = 2, FT_MAX = 98;
const feetOf = m => m / FOOT, INCH = .0254;
const fmtFt = m => { const t = Math.round(m / INCH), f = Math.floor(t / 12), i = t % 12; return f + (f === 1 ? ' foot' : ' feet') + (i ? ` ${i} ${i === 1 ? 'inch' : 'inches'}` : ''); };
const fmtLen = cm => { const inch = cm / 2.54; if (inch < 36) { const k = Math.round(inch); return k + (k === 1 ? ' inch' : ' inches'); } return String(Math.round(inch / 12 * 10) / 10) + ' feet'; };
let distM = 10 * FOOT;
const raceUnits = () => Math.round(distM * 100 / 3);
const TIMES_N = [2, 3, 4, 6, 8, 12, 20, 35, 60, 100, 200, 500];
const TIMES = [
  [.5, [4.9, 4.7, 4.6, 4.5, 4.4, 4.3, 3.6, 3.2, 3, 2.9, 2.7, 2.6]],
  [1, [11.3, 10.5, 9.7, 9, 8.6, 8.1, 7.2, 6.8, 6.5, 6.4, 6.2, 6.1]],
  [1.5, [17.9, 16.7, 15.8, 14.8, 14.1, 13.3, 12.6, 11.7, 11.2, 10.8, 10.5, 9.8]],
  [2, [24.6, 23, 22.1, 20.9, 19.9, 19, 18, 17, 16.2, 15.5, 14.8, 13.9]],
  [3, [37.2, 35.5, 34.3, 32.6, 31.5, 30.1, 28.6, 27.3, 26.2, 25.1, 24.4, 22.8]],
  [4, [49.9, 47.8, 46.3, 44.3, 43, 41.4, 39.6, 37.8, 36.4, 35.4, 34.2, 32.8]],
  [5, [62.6, 60.3, 58.6, 56.4, 54.9, 53.1, 51, 48.8, 47, 45.9, 44, 42.5]],
  [7, [86.9, 84.2, 81.9, 79.3, 77.7, 75.3, 72.7, 70.6, 68.5, 67, 64.3, 62.9]],
  [10, [123.4, 119.2, 116.8, 113.5, 111.4, 109, 106.3, 103.3, 101.3, 99.3, 96.9, 93]],
  [15, [183.2, 177.8, 174.2, 170.4, 168.2, 164.7, 161.8, 159, 156, 153.2, 150.2, 146.5]],
  [20, [243.6, 236.5, 231.7, 226.4, 224.2, 221, 217.1, 213.5, 211, 207.9, 204.5, 200.9]],
  [30, [363.2, 353.6, 346.4, 340.8, 335.5, 331.8, 327.8, 323.6, 320.4, 317.6, 313.8, 308.8]]];
function timesFor(n) {
  const x = Math.log(clamp(n || 8, 2, 500));
  let k = 0;
  while (k < TIMES_N.length - 2 && x > Math.log(TIMES_N[k + 1])) k++;
  const f = (x - Math.log(TIMES_N[k])) / (Math.log(TIMES_N[k + 1]) - Math.log(TIMES_N[k]));
  return TIMES.map(([m, row]) => [m, row[k] + (row[k + 1] - row[k]) * f]);
}
function interp(x, a, b, tab) {
  for (let k = 1; k < tab.length; k++) {
    const p = tab[k - 1], q = tab[k];
    if (x <= q[a] || k === tab.length - 1) return p[b] + (q[b] - p[b]) * (x - p[a]) / (q[a] - p[a]);
  }
}
const secsFor = (m, n = entries.length) => interp(m, 0, 1, timesFor(n)), metresFor = (t, n = entries.length) => interp(t, 1, 0, timesFor(n));
const secsRange = () => [Math.ceil(secsFor(FT_MIN * FOOT)), Math.floor(secsFor(FT_MAX * FOOT))];
const fmt1 = x => String(Math.round(x * 10) / 10);
let phase = 'card';
let race = null, rng = null, seed = 0, countdownT = 0, acc = 0;
let speed = 1, paused = false, sound = false, quiet = false;
let odds = [], oddsSims = 0, fjob = null, nextForecastAt = 0, forecastTimer = 0;
let plates = 'both';
let platesN = 3;
let rs = [], particles = [], animT = 0, topSet = new Set(), topRank = [], leaderI = -1, leaderSince = 0, lastLeadCall = 0;
let callN = 0, headImp = 0, headAt = 0, orderKey = '', lastOrderAt = 0;
let evenOdds = true, removeWinner = true, winners = [], pendingWinnerId = null, replaying = false, herd = null;
const MAX = 500, lastPos = new Map();
let ui = 1, uiPref = 'auto';
const autoScale = () => clamp(Math.floor(Math.min(window.innerWidth / 1300, window.innerHeight / 860) * 20) / 20, 1, 3);
const simEntries = (even = evenOdds) => even ? entries.map(() => ({ pace: .5, focus: .5, zoom: .5, quirk: null })) : entries;

function rollTraits() {
  let a = [Math.random(), Math.random(), Math.random()];
  const target = 1.25 + Math.random() * 0.5, s = a[0] + a[1] + a[2];
  a = a.map(x => clamp(x / s * target, 0, 1));
  return { pace: a[0], focus: a[1], zoom: a[2] };
}
function freeName() {
  const used = new Set(entries.map(e => e.name));
  const free = NAMES.filter(n => !used.has(n));
  if (free.length) return free[Math.floor(Math.random() * free.length)];
  return NAMES[Math.floor(Math.random() * NAMES.length)] + ' ' + (entries.length + 1);
}
let hueBase = Math.random() * 360;
function freeVariety() {
  const used = new Set(entries.map(e => e.variety));
  const free = VARIETIES.filter(v => !used.has(v.k));
  if (free.length) return free[Math.floor(Math.random() * free.length)].k;
  hueCount++;
  return `hue:${Math.round((hueBase + hueCount * 137.508) % 360)}:${hueCount}`;
}
const newWearSeed = () => Math.floor(Math.random() * 1e9);
const wearKey = e => e && e.ws != null ? 's' + e.ws : (e && e.variety) || '';
function addEntry() {
  const no = entries.concat(benched).reduce((m, e) => Math.max(m, e.no || 0), 0) + 1;
  entries.push(Object.assign({ id: nextId++, no, rnd: 1, name: freeName(), variety: freeVariety(), ws: newWearSeed(), quirk: QUIRK_KEYS[Math.floor(Math.random() * QUIRK_KEYS.length)], wins: 0 }, rollTraits()));
}
function newField(n) {
  entries = []; hueCount = 0; hueBase = Math.random() * 360;
  for (let i = 0; i < n; i++) addEntry();
}
const pendingAt = () => pendingWinnerId == null ? -1 : entries.findIndex(e => e.id === pendingWinnerId);
const leavingWinner = () => removeWinner && entries.length > 1 && !(replaying && (phase === 'countdown' || phase === 'racing')) && pendingWinnerId != null
  && entries.some(e => e.id === pendingWinnerId) ? 1 : 0;
const fieldNow = () => leavingWinner() ? entries.filter(e => e.id !== pendingWinnerId) : entries;
const rosterNow = () => entries.concat(benched).sort((a, b) => a.no - b.no);
const seriesStarted = () => raceNo > 0;
let wiping = false;
const afterSave = [];
function save() {
  if (!wiping) {
    try { localStorage.setItem('fluff-stakes', JSON.stringify({ entries, benched, nextId, hueCount, evenOdds, removeWinner, winners, raceNo, pendingAt: pendingAt() })); saveTrouble('field', null); }
    catch (e) { saveTrouble('field', e); }
  }
  for (const f of afterSave) f();
}
function savedMarks(key) {
  try { const v = JSON.parse(localStorage.getItem(key) || 'null'); if (v && typeof v === 'object' && !Array.isArray(v)) return v; } catch (e) {   }
  return {};
}
const saveBad = new Set();
let saveWarned = false;
function saveTrouble(what, err) {
  if (err) { saveBad.add(what); if (!saveWarned) { saveWarned = true; console.warn('This browser is not saving the race:', err); } }
  else saveBad.delete(what);
  const note = document.getElementById('saveNote'); if (note) note.hidden = !saveBad.size;
}
