// game.js: real-data motivation. Standards, day score, streaks, achievements, sound, toasts.
// Nothing here is a made-up point system: every number is counted from what you logged.

const ACTIONS = {};   // extra tap handlers registered by become.js / stats.js / steady.js

// ---------- Standards: the daily bar the ideal man clears ----------
// test → true (kept) / false (missed) / null (not logged). daily:false = doesn't count against the day if missed (rest days).
const STANDARDS = [
  { key: 'wake',    label: 'Up on time',     ideal: 1,    test: (e, s) => e.wake ? !sleptIn(e, s) : null },
  { key: 'bible',   label: 'Bible',          ideal: 1,    test: e => e.bible == null ? null : e.bible === 1 },
  { key: 'gym',     label: 'Trained',        ideal: 4 / 7, daily: false, test: e => e.gym == null ? null : e.gym === 1 },
  { key: 'protein', label: 'Protein',        ideal: 1,    test: e => e.protein == null ? null : e.protein === 1 },
  { key: 'clean',   label: 'Porn-free',      ideal: 1,    test: e => e.porn == null ? null : e.porn === 0 },
  { key: 'scroll',  label: 'Scroll ≤ limit', ideal: 1,    test: (e, s) => e.scrollMin == null ? null : e.scrollMin <= s.scrollLimit },
  { key: 'read',    label: 'Read',           ideal: 1,    test: (e, s) => e.readMin == null ? null : e.readMin >= s.readTarget },
  { key: 'spoke',   label: 'Spoke up',       ideal: 1,    test: e => e.spokeUp == null ? null : e.spokeUp === 1 },
  { key: 'output',  label: 'Delivered (4+)', ideal: 1,    test: e => e.output == null ? null : e.output >= 4 },
];
const stdByKey = k => STANDARDS.find(s => s.key === k);

function keptSet(e, s) { const r = {}; for (const st of STANDARDS) r[st.key] = e ? st.test(e, s) : null; return r; }

function dayScore(e, s) {
  if (!e) return null;
  let kept = 0, of = 0;
  for (const st of STANDARDS) {
    const v = st.test(e, s);
    if (v == null || (st.daily === false && v === false)) continue;
    of++; if (v) kept++;
  }
  return of ? { kept, of, pct: kept / of } : null;
}

// Rate of a standard over a list of day keys: kept / measured.
function stdRate(key, keys) {
  const st = stdByKey(key), s = state.settings;
  let kept = 0, n = 0;
  for (const k of keys) { const e = state.days[k]; if (!e) continue; const v = st.test(e, s); if (v == null) continue; n++; if (v) kept++; }
  return n ? { pct: kept / n, kept, n } : null;
}

function currentStreak(key) {
  const st = stdByKey(key), s = state.settings;
  let k = today();
  if (!state.days[k] || st.test(state.days[k], s) == null) k = addDays(k, -1);
  let n = 0;
  while (state.days[k] && st.test(state.days[k], s) === true) { n++; k = addDays(k, -1); }
  return n;
}

// "Never miss twice": the last two measured days were both misses.
function missedTwice(key) {
  const st = stdByKey(key), s = state.settings, res = [];
  for (let i = 0, k = today(); i < 10 && res.length < 2; i++, k = addDays(k, -1)) {
    const e = state.days[k]; if (!e) continue; const v = st.test(e, s); if (v != null) res.push(v);
  }
  return res.length === 2 && !res[0] && !res[1];
}

function rollingScores(n, win = 7) {
  const keys = lastN(n + win - 1);
  const daily = keys.map(k => { const d = dayScore(state.days[k], state.settings); return d ? d.pct : null; });
  return keys.slice(win - 1).map((k, i) => ({ k, v: avg(daily.slice(i, i + win)) }));
}

// ---------- Achievements: unlocked by real thresholds only ----------
function gameContext() {
  const s = state.settings, keys = Object.keys(state.days).sort();
  const c = { logged: 0, best: {}, total: {}, perfect: false, comeback: false };
  const run = {};
  STANDARDS.forEach(st => { c.best[st.key] = 0; c.total[st.key] = 0; });
  let prevK = null, prevS = null;
  for (const k of keys) {
    const e = state.days[k];
    if (!isLogged(e)) continue;
    c.logged++;
    for (const st of STANDARDS) {
      const v = st.test(e, s);
      if (v === true) {
        c.total[st.key]++;
        const r = run[st.key];
        run[st.key] = { n: r && r.last === addDays(k, -1) ? r.n + 1 : 1, last: k };
        c.best[st.key] = Math.max(c.best[st.key], run[st.key].n);
      } else if (v === false) run[st.key] = null;
    }
    const sc = dayScore(e, s);
    if (sc && sc.of >= 6 && sc.kept === sc.of) c.perfect = true;
    if (sc && prevS && prevK === addDays(k, -1) && prevS.pct < 0.4 && sc.pct >= 0.75) c.comeback = true;
    prevK = k; prevS = sc;
  }
  c.shipped = state.projects.filter(p => p.status === 'done').length;
  c.fullLock = state.projects.some(p => p.status === 'done' && p.end >= p.lockUntil);
  c.goals = state.projects.filter(p => p.status === 'done' && p.measure).length;
  c.reviews = state.weekly.filter(w => w.saved).length;
  c.steady = state.regulate.length;
  c.booksNoted = BOOKS.filter(b => notesDone(b.id)).length;
  c.booksRead = Object.values(state.library.books).filter(b => b.status === 'read').length;
  return c;
}

const ACHIEVEMENTS = [
  { id: 'log1',     name: 'First entry',        desc: 'Logged your first day.', test: c => c.logged >= 1 },
  { id: 'log7',     name: 'A week of truth',    desc: '7 days logged.', test: c => c.logged >= 7 },
  { id: 'log30',    name: 'Thirty days of data', desc: '30 days logged. The patterns are real now.', test: c => c.logged >= 30 },
  { id: 'log100',   name: 'The record',         desc: '100 days logged.', test: c => c.logged >= 100 },
  { id: 'perfect',  name: 'Clean sweep',        desc: 'Kept every standard in a day (6+ measured).', test: c => c.perfect },
  { id: 'comeback', name: 'Never missed twice', desc: 'A 75%+ day straight after a sub-40% day.', test: c => c.comeback },
  { id: 'clean7',   name: 'Seven clean',        desc: '7 days porn-free in a row.', test: c => c.best.clean >= 7 },
  { id: 'clean30',  name: 'Thirty clean',       desc: '30 days porn-free in a row.', test: c => c.best.clean >= 30 },
  { id: 'clean90',  name: 'Ninety clean',       desc: '90 days porn-free in a row.', test: c => c.best.clean >= 90 },
  { id: 'wake7',    name: 'First light',        desc: 'Up on time 7 days straight.', test: c => c.best.wake >= 7 },
  { id: 'wake30',   name: 'The 5 a.m. man',     desc: 'Up on time 30 days straight.', test: c => c.best.wake >= 30 },
  { id: 'bible7',   name: 'Daily bread',        desc: 'Bible 7 days straight.', test: c => c.best.bible >= 7 },
  { id: 'bible40',  name: 'Forty days',         desc: 'Bible on 40 days.', test: c => c.total.bible >= 40 },
  { id: 'gym10',    name: 'Ten sessions',       desc: '10 gym sessions logged.', test: c => c.total.gym >= 10 },
  { id: 'gym50',    name: 'Fifty sessions',     desc: '50 gym sessions logged.', test: c => c.total.gym >= 50 },
  { id: 'spoke10',  name: 'Voice',              desc: 'Spoke up or held a boundary 10 times.', test: c => c.total.spoke >= 10 },
  { id: 'ship1',    name: 'Shipped',            desc: 'Finished your first project.', test: c => c.shipped >= 1 },
  { id: 'lock90',   name: 'Full commitment',    desc: 'Shipped a project after riding out the full lock.', test: c => c.fullLock },
  { id: 'goal1',    name: 'Goal taken',         desc: 'Achieved your first goal.', test: c => c.goals >= 1 },
  { id: 'review4',  name: 'The examined month', desc: '4 weekly reviews done.', test: c => c.reviews >= 4 },
  { id: 'read1',    name: 'Owned a book',       desc: 'Answered all four questions on a book (Adler).', test: c => c.booksNoted >= 1 },
  { id: 'read5',    name: 'The syntopicon',     desc: 'Full notes on 5 books.', test: c => c.booksNoted >= 5 },
  { id: 'shelf10',  name: 'Ten read',           desc: 'Marked 10 library books as read.', test: c => c.booksRead >= 10 },
  { id: 'steady10', name: 'Steady hands',       desc: 'Used a regulation tool 10 times.', test: c => c.steady >= 10 },
];

function checkAchievements(silent) {
  const c = gameContext();
  const fresh = ACHIEVEMENTS.filter(a => !state.unlocked[a.id] && a.test(c));
  if (!fresh.length) return;
  fresh.forEach(a => { state.unlocked[a.id] = today(); });
  Storage.save(state);
  if (silent) return;
  Sound.unlock();
  fresh.slice(0, 3).forEach(a => toast('Unlocked · ' + a.name, a.desc, 'gold'));
  if (fresh.length > 3) toast(`+${fresh.length - 3} more unlocked`, 'See Stats → Achievements');
}

// ---------- Sound (synthesised, no files) ----------
const Sound = (() => {
  let ctx;
  const ac = () => { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };
  const on = () => state.settings.sound !== false;
  const vib = p => { if (navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  function tone(f, t0, dur, type = 'sine', vol = 0.14) {
    const c = ac(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  const safe = fn => () => { if (!on()) return; try { fn(); } catch (e) {} };
  return {
    tap: safe(() => tone(1200, 0, 0.04, 'triangle', 0.03)),
    kept: safe(() => { tone(660, 0, 0.2); tone(990, 0.07, 0.3); vib(12); }),
    complete: safe(() => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.45, 'sine', 0.11)); vib([20, 40, 20]); }),
    unlock: safe(() => { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.7, 'triangle', 0.09)); tone(1568, 0.42, 1.2, 'sine', 0.05); vib([30, 50, 30, 50, 80]); }),
    low: safe(() => tone(196, 0, 0.5, 'sine', 0.07)),
    breath: safe(() => tone(330, 0, 0.6, 'sine', 0.03)),
  };
})();

// ---------- Toasts ----------
const toastQ = [];
let toastBusy = false;
function toast(title, sub, kind = '') { toastQ.push({ title, sub, kind }); if (!toastBusy) nextToast(); }
function nextToast() {
  const t = toastQ.shift();
  if (!t) { toastBusy = false; return; }
  toastBusy = true;
  const el = document.createElement('div');
  el.className = 'toast ' + t.kind;
  el.innerHTML = `<div class="t1">${esc(t.title)}</div>${t.sub ? `<div class="t2">${esc(t.sub)}</div>` : ''}`;
  document.body.appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
  setTimeout(() => { el.classList.remove('in'); setTimeout(() => { el.remove(); nextToast(); }, 450); }, 2800);
}

// ---------- Shared bits ----------
// Progress-reveal image: the picture gains focus and colour as progress rises.
function revealImg(src, p, cls = '') {
  const blur = ((1 - p) * 10).toFixed(1), gray = (1 - p).toFixed(2), bright = (0.45 + 0.55 * p).toFixed(2);
  return `<div class="reveal ${cls}"><div class="rpic" style="background-image:url('${esc(src)}');filter:blur(${blur}px) grayscale(${gray}) brightness(${bright})"></div></div>`;
}
function pctTxt(p) { return p == null ? '–' : Math.round(p * 100) + '%'; }
function scoreRing(sc, size = 'lg') {
  const p = sc ? sc.pct : 0;
  return `<div class="sring ${size}"><svg viewBox="0 0 64 64"><circle class="track" cx="32" cy="32" r="27"/><circle class="val ${p >= 0.75 ? 'hi' : p < 0.4 && sc ? 'lo' : ''}" cx="32" cy="32" r="27" style="--p:${p}"/></svg>
    <div class="sr-in"><b>${sc ? Math.round(p * 100) : '–'}</b><span>${sc ? `${sc.kept}/${sc.of}` : 'today'}</span></div></div>`;
}
