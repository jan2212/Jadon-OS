// analysis.js: dates, derived values, status rules, buddy line, insights.

// ---------- Tunable thresholds (spec §7.1) ----------
const CFG = {
  sleep:  { onMaxSleptIn: 1, slipMaxSleptIn: 3, sleptInAfterMin: 30, napCountsMin: 30 },
  body:   { gymOn: 4, proteinOn: 5, gymSlip: 2 },
  mind:   { overthinkOn: 3.5 },                 // scroll limit comes from Settings
  spirit: { bibleOn: 6, bibleSlip: 3, pornSlipMax: 1 },
  exec:   { outputOn: 3.5, outputSlip: 2.5 },
  insights: { minDays: 14, minPairs: 14, minR: 0.3, top: 6, minSlipDays: 3 },
};

// ---------- Dates (always local time) ----------
const pad = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => dkey(new Date());
const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dkey(d); };
const daysBetween = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 864e5);
const lastN = (n, end = today()) => Array.from({ length: n }, (_, i) => addDays(end, i - n + 1));
const weekStart = k => { const d = parseKey(k); d.setDate(d.getDate() - d.getDay()); return dkey(d); };
const toMin = t => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const fmtDate = k => parseKey(k).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

// ---------- Derived values ----------
function sleepHours(e) {
  const b = toMin(e && e.bed), w = toMin(e && e.wake);
  if (b == null || w == null) return null;
  const mins = b >= 720 ? (1440 - b) + w : w - b;
  const h = mins / 60;
  return h <= 0 || h >= 16 ? null : Math.round(h * 100) / 100;
}
function wakeLateMin(e, s) {
  const w = toMin(e && e.wake), t = toMin(s.wakeTarget);
  return w == null || t == null ? null : w - t;
}
function sleptIn(e, s) {
  const l = wakeLateMin(e, s);
  return l == null ? null : l > CFG.sleep.sleptInAfterMin;
}
function derived(e, s) {
  return { sleepHours: sleepHours(e), wakeLateMin: wakeLateMin(e, s), sleptIn: sleptIn(e, s) };
}

// ---------- Small helpers ----------
const isLogged = e => !!e && allFields().some(f => e[f.key] !== undefined);
const nums = a => a.filter(v => typeof v === 'number' && !isNaN(v));
const avg = a => { const x = nums(a); return x.length ? x.reduce((p, c) => p + c, 0) / x.length : null; };
const r1 = v => v == null ? '–' : (Math.round(v * 10) / 10).toString();
const count = (es, k, v = 1) => es.filter(e => e[k] === v).length;
const has = (es, k) => es.some(e => e[k] !== undefined);
const RANK = { nodata: -1, on: 0, slip: 1, off: 2 };
const LABEL = { on: 'On track', slip: 'Slipping', off: 'Off track', nodata: 'No data' };

function activeProject(state, type) {
  return state.projects.find(p => p.type === type && p.status === 'active');
}

function pornFreeStreak(days) {
  let k = today();
  if (!days[k] || days[k].porn === undefined) k = addDays(k, -1);
  let n = 0;
  while (days[k] && days[k].porn === 0) { n++; k = addDays(k, -1); }
  return n;
}

// ---------- Status (last 7 days) ----------
function computeStatus(state) {
  const s = state.settings;
  const es = lastN(7).map(k => state.days[k]).filter(Boolean);
  const out = { logged: es.filter(isLogged).length };

  { // Sleep
    const withWake = es.filter(e => e.wake);
    const n = withWake.filter(e => sleptIn(e, s)).length;
    const naps = es.filter(e => e.napMin > CFG.sleep.napCountsMin).length;   // a 20-minute rest isn't day sleep
    const level = !withWake.length ? 'nodata'
      : n <= CFG.sleep.onMaxSleptIn ? 'on' : n <= CFG.sleep.slipMaxSleptIn ? 'slip' : 'off';
    out.sleep = { level, n, detail: `slept in ${n}/7 · avg ${r1(avg(es.map(sleepHours)))} h · day sleep ${naps} days` };
  }
  { // Body
    const g = count(es, 'gym'), p = count(es, 'protein');
    const level = !(has(es, 'gym') || has(es, 'protein') || has(es, 'dietQ')) ? 'nodata'
      : g >= CFG.body.gymOn && p >= CFG.body.proteinOn ? 'on' : g >= CFG.body.gymSlip ? 'slip' : 'off';
    out.body = { level, gym: g, protein: p, detail: `gym ${g}/7 · protein ${p}/7 · diet ${r1(avg(es.map(e => e.dietQ)))}` };
  }
  { // Mind
    const sc = avg(es.map(e => e.scrollMin)), ot = avg(es.map(e => e.overthink)), rd = avg(es.map(e => e.readMin));
    const lim = s.scrollLimit;
    let level;
    if (sc == null && ot == null) level = 'nodata';
    else if ((sc == null || sc <= lim) && (ot == null || ot < CFG.mind.overthinkOn)) level = 'on';
    else if (sc == null || sc <= 2 * lim) level = 'slip';
    else level = 'off';
    out.mind = { level, scroll: sc, overthink: ot, detail: `scroll ${r1(sc)} min · reading ${r1(rd)} min · overthink ${r1(ot)}` };
  }
  { // Spirit: worst of Bible and porn
    const b = count(es, 'bible'), pn = count(es, 'porn');
    const bl = !has(es, 'bible') ? 'nodata' : b >= CFG.spirit.bibleOn ? 'on' : b >= CFG.spirit.bibleSlip ? 'slip' : 'off';
    const pl = !has(es, 'porn') ? 'nodata' : pn === 0 ? 'on' : pn <= CFG.spirit.pornSlipMax ? 'slip' : 'off';
    const level = RANK[bl] >= RANK[pl] ? bl : pl;
    out.spirit = { level, bible: b, porn: pn, pornProblem: RANK[pl] > 0 && RANK[pl] >= RANK[bl],
      detail: `Bible ${b}/7 · porn-free ${pornFreeStreak(state.days)} days · spoke up ${count(es, 'spokeUp')}/7` };
  }
  { // Execution
    const main = activeProject(state, 'main') || activeProject(state, 'side');
    const o = avg(es.map(e => e.output));
    let level;
    if (!main) level = 'off';
    else if (o == null) level = 'nodata';
    else level = o >= CFG.exec.outputOn ? 'on' : o >= CFG.exec.outputSlip ? 'slip' : 'off';
    out.exec = { level, noMain: !main, output: o, detail: `${main ? main.name : 'No main project'} · output ${r1(o)}` };
  }
  return out;
}

// Priority order for the buddy line, and display order for tiles.
const AREAS = [['exec', 'Execution'], ['spirit', 'Spirit'], ['sleep', 'Sleep'], ['body', 'Body'], ['mind', 'Mind']];
const TILE_ORDER = [['sleep', 'Sleep'], ['body', 'Body'], ['mind', 'Mind'], ['spirit', 'Spirit'], ['exec', 'Execution']];

// ---------- Buddy line (spec §7.2) ----------
function buddyLine(state, st) {
  const s = state.settings;
  if (st.exec.noMain) return 'No main project is committed. Pick one and lock it in Projects.';
  if (st.logged < 3) return 'Log today, morning and evening. The insights start working once there are 14 days of data.';
  const pick = lvl => AREAS.find(([k]) => st[k].level === lvl);
  const a = pick('off') || pick('slip');
  if (!a) return 'Everything is on track this week. Keep the standard.';
  const x = st[a[0]];
  switch (a[0]) {
    case 'exec': return `Output is averaging ${r1(x.output)}/5. Write tomorrow's one objective tonight, before bed.`;
    case 'spirit': return x.pornProblem
      ? `${x.porn} slip${x.porn === 1 ? '' : 's'} this week. Look at the state tags in Insights: the pattern before it is the thing to break.`
      : `Bible reading ${x.bible} of 7 days. Read before you open your phone tomorrow.`;
    case 'sleep': return `You slept past ${s.wakeTarget} on ${x.n} of the last 7 days. Phone charges outside the bedroom tonight; lights out by ${s.bedTarget}.`;
    case 'body': return `Gym ${x.gym} of 7 days, protein target ${x.protein} of 7. Decide tomorrow's session time now and prep the first meal tonight.`;
    case 'mind': return x.overthink != null && x.overthink >= CFG.mind.overthinkOn
      ? `Overthinking is averaging ${r1(x.overthink)}/5. Pick the decision you're stuck on, set a deadline, and decide it.`
      : `Doomscrolling is averaging ${Math.round(x.scroll)} min a day against a ${s.scrollLimit}-min limit. Take the worst app off your home screen today.`;
  }
}

// ---------- Truth of the day ----------
function parseTruth(line) {
  const i = line.lastIndexOf('|');
  return i < 0 ? { text: line.trim(), ref: '' } : { text: line.slice(0, i).trim(), ref: line.slice(i + 1).trim() };
}
function truthFor(settings, k) {
  const t = (settings.truths || []).filter(x => x.trim());
  if (!t.length) return null;
  const d = parseKey(k);
  const dayNum = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  return parseTruth(t[dayNum % t.length]);
}

// ---------- Insights (spec §7.3) ----------
const INPUTS = [
  ['Sleep hours', e => sleepHours(e)],
  ['Wake-late minutes', (e, s) => wakeLateMin(e, s)],
  ['Gym', e => e.gym], ['Protein', e => e.protein], ['Diet quality', e => e.dietQ],
  ['Doomscrolling', e => e.scrollMin], ['Reading', e => e.readMin], ['Day sleep', e => e.napMin],
  ['Bible', e => e.bible], ['Porn', e => e.porn], ['Overthinking', e => e.overthink], ['Spoke up', e => e.spokeUp],
];
const OUTCOMES = [['morale', 'morale', 0], ['output', 'output', 0], ['morale', 'next-day morale', 1], ['output', 'next-day output', 1]];

function pearson(xs, ys) {
  const mx = avg(xs), my = avg(ys);
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < xs.length; i++) { const a = xs[i] - mx, b = ys[i] - my; sxy += a * b; sxx += a * a; syy += b * b; }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null;
}

function correlations(state) {
  const s = state.settings, days = state.days, res = [];
  const keys = Object.keys(days).sort();
  for (const [iname, get] of INPUTS) for (const [ok, oname, lag] of OUTCOMES) {
    const xs = [], ys = [];
    for (const k of keys) {
      const x = get(days[k], s), y = (days[addDays(k, lag)] || {})[ok];
      if (typeof x === 'number' && typeof y === 'number') { xs.push(x); ys.push(y); }
    }
    if (xs.length < CFG.insights.minPairs) continue;
    const r = pearson(xs, ys);
    if (r != null && Math.abs(r) >= CFG.insights.minR) res.push({ input: iname, outcome: oname, r, n: xs.length });
  }
  return res.sort((a, b) => Math.abs(b.r) - Math.abs(a.r)).slice(0, CFG.insights.top);
}

function slipAnalysis(state) {
  const all = Object.values(state.days);
  const slip = all.filter(e => e.porn === 1), clean = all.filter(e => e.porn === 0);
  const ok = slip.length >= CFG.insights.minSlipDays && clean.length >= CFG.insights.minSlipDays;
  if (!ok) return { ok, slip: slip.length, clean: clean.length };
  const tally = arr => { const c = {}; arr.forEach(v => { c[v] = (c[v] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1]); };
  const cmp = get => ({ slip: avg(slip.map(get)), clean: avg(clean.map(get)) });
  return {
    ok, slip: slip.length, clean: clean.length,
    tags: tally(slip.flatMap(e => e.pornTags || [])),
    times: tally(slip.map(e => e.pornTime).filter(Boolean)),
    scroll: cmp(e => e.scrollMin), sleep: cmp(sleepHours), overthink: cmp(e => e.overthink),
  };
}

function projectStats(projects) {
  const since = addDays(today(), -365);
  const closed = st => projects.filter(p => p.status === st && p.end && p.end >= since);
  return {
    started: projects.filter(p => p.start >= since).length,
    finished: closed('done').length,
    stopped: closed('killed').length,
    early: closed('killed').filter(p => p.early).length,
  };
}

// ---------- Drift alarm (Jarvis spec 6.4): catch the fade at week 3, not month 3 ----------
// The last 7 days against the 14 before. 2 signals = drift, 3+ = hard drift. Needs enough logged days in both windows.
// The same rules run nightly in Apps Script (driftOf in Code.gs); keep the two in step.
function drift(st) {
  const days = st.days, t = today();
  const A = lastN(7, t).map(k => days[k]).filter(isLogged), B = lastN(14, addDays(t, -7)).map(k => days[k]).filter(isLogged);
  if (A.length < 4 || B.length < 7) return null;
  const sum = (es, k) => es.reduce((a, e) => a + (Number(e[k]) || 0), 0);
  const cnt = (es, k) => es.filter(e => e[k] === 1).length;
  const mean = (es, k) => avg(es.map(e => e[k]));
  const perDay = (es, k) => sum(es, k) / es.length;
  const sig = [];
  if (cnt(B, 'gym') / 2 - cnt(A, 'gym') >= 2) sig.push('gym sessions down');
  const dq = (k, label) => { const a = mean(A, k), b = mean(B, k); if (a != null && b != null && b - a >= 0.7) sig.push(label); };
  dq('gymQ', 'gym quality down'); dq('dietQ', 'diet down');
  if (cnt(B, 'protein') / 2 - cnt(A, 'protein') >= 2) sig.push('protein days down');
  { const a = mean(A, 'scrollMin'), b = mean(B, 'scrollMin'); if (a != null && b != null && b > 0 && a >= b * 1.3) sig.push('scrolling up'); }
  if (sum(A, 'napMin') - sum(B, 'napMin') / 2 >= 60) sig.push('day sleep up');
  if (perDay(A, 'drinks') > perDay(B, 'drinks') || perDay(A, 'cigs') > perDay(B, 'cigs')) sig.push('drinking or smoking up');
  { const b = sum(B, 'llmMin') / 2; if (b > 0 && sum(A, 'llmMin') <= b * 0.5) sig.push('LLM minutes halved'); }
  { const ma = mean(A, 'morale'), mb = mean(B, 'morale'), oa = mean(A, 'output'), ob = mean(B, 'output');
    if ((ma != null && mb != null && mb - ma >= 0.7) || (oa != null && ob != null && ob - oa >= 0.7)) sig.push('morale or output down'); }
  return { signals: sig, level: sig.length >= 3 ? 'hard' : sig.length >= 2 ? 'drift' : '' };
}

// ---------- Bad-system audit (spec 6.5): what's running you, ranked by what it costs the next day ----------
// For each link: days it broke in the last 28, and output on the day it lands (evening links → the next day) when it broke
// vs when it held. Needs 14 logged days, and 4+ days on each side before it claims a cost. "Likely", never proof.
const AUDIT_CAVEAT = 'Before and after, not proof. It shows what moves together, not what causes what.';
const bedMin = t => { const m = toMin(t); return m == null ? null : m < 12 * 60 ? m + 1440 : m; };
const AUDIT_LINKS = [
  ['bed', 'Late to bed', (e, s) => e.bed ? bedMin(e.bed) > bedMin(s.bedTarget || '22:00') : null, 0],
  ['wake', 'Woke late', (e, s) => e.wake ? sleptIn(e, s) : null, 0],
  ['scroll', 'Scrolling past the limit', (e, s) => e.scrollMin == null ? null : e.scrollMin > Number(s.scrollLimit || 0), 1],
  ['nap', 'Day sleep over 30 min', e => e.napMin == null ? null : e.napMin > CFG.sleep.napCountsMin, 1],
  ['drinks', 'Drinks', e => e.drinks == null ? null : e.drinks > 0, 1],
  ['cigs', 'Cigarettes', e => e.cigs == null ? null : e.cigs > 0, 1],
  ['porn', 'A boundary', e => e.porn == null ? null : e.porn === 1, 1, true],
];
function auditRank(st) {
  const s = st.settings, days = lastN(28), logged = days.filter(k => isLogged(st.days[k])).length;
  if (logged < 14) return null;
  const out = [];
  for (const [key, label, test, next, priv] of AUDIT_LINKS) {
    const B = [], H = [];
    let broke = 0, of = 0;
    for (const k of days) {
      const e = st.days[k]; if (!e) continue;
      const v = test(e, s); if (v == null) continue;
      of++; if (v) broke++;
      const o = (st.days[next ? addDays(k, 1) : k] || {}).output;
      if (typeof o === 'number') (v ? B : H).push(o);
    }
    if (!broke) continue;
    const ok = B.length >= 4 && H.length >= 4, lost = ok ? avg(H) - avg(B) : 0;
    const when = next ? 'the next day' : 'that day';
    const text = ok ? `Output ${when}: ${r1(avg(B))} after it vs ${r1(avg(H))} without (${B.length} vs ${H.length} days)` : `${broke} of ${of} days · not enough days yet to compare`;
    out.push({ key, label, broke, of, lost, text, priv: !!priv, score: ok && lost > 0 ? lost * broke : broke * 0.01 });
  }
  return out.sort((a, b) => b.score - a.score);
}
