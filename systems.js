// systems.js: build and break systems (v3, spec section 06). A system is a cue, a routine, and whatever makes it run
// without willpower. Each one is a 14-day experiment: run it, review it at day 14 (Keep / Tweak / Kill), keep what works.
//
// state.systems[]: { id, name, type: 'build'|'break', cue, routine, minimum, pairing, setup, trigger, runs, cost, friction,
//   replacement, days: { mode: 'daily'|'weekdays'|'chosen'|'perweek', dows: [0-6], n }, evidence: [{ key, op, v }],
//   premortem, private, principle: 'bookId|principle title', stage: 'draft'|'trial'|'forming'|'automatic'|'killed',
//   start, nextReview, versions: [{ at, part, from, to, why }], verStart, reviews: [{ at, day, d, fail, part, why, pct }],
//   learned, created, at }
// state.sysRuns[id][date]: { s: 'ran'|'min'|'missed'|'quiet'|'caught'|'ranme', at, cap: { when, tags, avoided, next, out } }
// Nothing personal lives in this file: templates are generic, and your own words stay in your data.

// ---------- Limits (named, so a decision can be flipped in one line) ----------
const SYS_MAX_ACTIVE = 3;         // trial + forming (automatic ones go quiet and don't count)
const SYS_MAX_BREAK_TRIAL = 1;    // a second break system waits until the first has passed its day-14 review
const SYS_GAP_DAYS = 14;          // one new system per 14 days (the first two can start together)
const SYS_TRIAL_DAYS = 14;
const SYS_REVIEW2_DAY = 42;       // reviewed again at day 42
const SYS_AUTO_DAY = 66, SYS_AUTO_DAY_SUBST = 90;   // Lally: 66 is a median checkpoint. Substance/porn systems wait 90.
const SYS_AUTO_PCT = 0.85, SYS_DEMOTE_PCT = 0.6;
const SYS_SUBST = ['drinks', 'cigs', 'porn'];
const SYS_REFUSE = 'Better to succeed in a few than to fail by overcommitment.';   // Hughes

const SYS_GOOD = { build: ['ran', 'min'], break: ['quiet', 'caught'] };
const SYS_BAD = ['missed', 'ranme'];
const SYS_LABEL = { ran: 'Ran', min: 'Minimum', missed: 'Missed', quiet: 'Quiet', caught: 'Caught it', ranme: 'It ran me' };

const SYS_PARTS = {
  build: [
    ['cue', 'Cue', 'When and where. "After I … at …"', 'After lunch, from the office door'],
    ['routine', 'Routine', 'The version you\'ll do on a normal day.', '20 min walk with the book'],
    ['minimum', 'Minimum', 'Optional. Still counts on a bad day.', '5 minutes, or one page'],
    ['pairing', 'Pairing', 'Optional. Something you enjoy that only happens during it.', 'The audiobook, only while walking'],
    ['setup', 'Set-up', 'Optional. What\'s ready in advance.', 'Book in the bag'],
  ],
  break: [
    ['trigger', 'Trigger', 'When, where, what state.', 'In bed, late, tired'],
    ['runs', 'What it runs', 'What happens when it runs you.', 'Scroll, sleep late, wake late'],
    ['cost', 'Cost', 'Optional. One line.', 'Mornings and the first hour'],
    ['friction', 'Friction', 'What makes the old routine harder.', 'Charger lives in the kitchen'],
    ['replacement', 'Replacement', 'Same trigger, a new routine you can actually do.', 'Paper book on the pillow'],
  ],
};
// Design moves (spec 6.6), shown as chips under the question they help with.
const SYS_MOVES = {
  anchor: ['Anchor it', 'cue', 'Tie it to something you already do every day.'],
  shrink: ['Shrink it', 'minimum', 'The 2-minute version still counts on bad days. (Clear: a new habit should take less than two minutes to start.)'],
  pair: ['Pair it', 'pairing', 'Something you enjoy that only happens during it. Milkman, Minson and Volpp (2014) tested this as "temptation bundling": gym-only access to page-turner audiobooks raised gym visits.'],
  setup: ['Set it up', 'setup', 'Get it ready the night before, so the start is one step.'],
  friction: ['Add friction', 'friction', 'Distance, steps, delay. Charger out of the bedroom. App off the home screen.'],
  remove: ['Remove the cue', 'friction', 'Don\'t keep it in the house. Don\'t walk past it.'],
  replace: ['Replace', 'replacement', 'Same trigger, a new routine. Something you can actually do when it hits.'],
  witness: ['Tell your witness', '', 'Tell him what you\'re testing and when it\'s reviewed. Telling him yourself is the muscle.'],
};
const SYS_MOVES_FOR = { cue: ['anchor', 'witness'], minimum: ['shrink'], pairing: ['pair'], setup: ['setup'], friction: ['friction', 'remove'], replacement: ['replace', 'witness'] };
// Review → Tweak: what failed decides which moves are shown (effort → shrink; strategy → the design; support → a person).
const SYS_FAIL = {
  effort: ['Effort', 'It was too big for a bad day.', { build: ['minimum', 'routine'], break: ['replacement'] }],
  strategy: ['Strategy', 'The design didn\'t fit: the cue, the pairing, the friction.', { build: ['cue', 'pairing', 'setup'], break: ['trigger', 'friction', 'replacement'] }],
  support: ['Support', 'I tried to carry it alone.', { build: [], break: [] }],
};

// Generic templates. Times come from Settings, never hard-coded.
const SYS_TEMPLATES = {
  walkread: () => ({ type: 'build', name: 'Walk + read', cue: '', routine: '20 min walk with the book', minimum: '5 minutes and one page', pairing: 'The book only comes out on the walk',
    setup: 'Book in the bag', evidence: [{ key: 'readMin', op: '>=', v: null }], principle: 'clear|Make it obvious, attractive, easy, satisfying' }),
  phone: () => { const s = state.settings, cut = minToHM((toMin(s.bedTarget || '22:00') || 1320) - 60);
    return { type: 'break', name: 'Phone out of the bedroom', trigger: `Phone in hand after ${cut}`, runs: 'Scroll in bed, sleep late, wake late', cost: 'Mornings and the first hour',
      friction: 'After I log the evening, the charger goes to the kitchen', replacement: 'Bible or a paper book on the pillow',
      evidence: [{ key: 'bed', op: '<=', v: null }, { key: 'scrollMin', op: '<=', v: null }], principle: 'hughes|Purity is won before the moment' }; },
};
const minToHM = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

// ---------- Model ----------
let sysF = null;        // the build/break form draft
let sysOpen = null;     // a system page
let sysCap = null;      // the It-ran-me capture draft
let sysRev = null;      // the review draft
let sysAuditPick = null;

const sysAll = () => state.systems || (state.systems = []);
const sysById = id => sysAll().find(x => x.id === id);
const sysActive = () => sysAll().filter(s => s.stage === 'trial' || s.stage === 'forming');
const sysLive = () => sysAll().filter(s => ['trial', 'forming', 'automatic'].includes(s.stage));
const sysRunsOf = id => (state.sysRuns || (state.sysRuns = {}))[id] || {};
const sysRun = (id, d) => sysRunsOf(id)[d] || null;
const sysDay = (s, d = today()) => daysBetween(s.start, d) + 1;
const sysName = (s, pub) => pub && s.private ? 'A private system' : s.name;
const sysDue = s => (s.stage === 'trial' || s.stage === 'forming') && !!s.nextReview && today() >= s.nextReview;
const sysStage = s => s.stage === 'automatic' ? 'automatic' : sysDue(s) ? 'review' : s.stage;
const DOW_ABBR = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function sysOn(s, d) {
  if (!s.start || d < s.start || s.stage === 'draft') return false;
  const m = (s.days && s.days.mode) || 'daily', dow = parseKey(d).getDay();
  if (m === 'weekdays') return dow >= 1 && dow <= 5;
  if (m === 'chosen') return ((s.days && s.days.dows) || []).includes(dow);
  return true;   // daily, and N-a-week (any day can count)
}
const daysTxt = s => { const D = s.days || {}; return D.mode === 'weekdays' ? 'Weekdays' : D.mode === 'chosen' ? (D.dows || []).sort().map(x => DOW_ABBR[x]).join(' ') : D.mode === 'perweek' ? `${D.n || 3} a week` : 'Daily'; };

// The numbers for one system over the last n days (to today). Missing data is "not recorded", never a miss.
function sysStats(s, n = 14, end = today()) {
  const good = SYS_GOOD[s.type] || SYS_GOOD.build, t = today();
  let g = 0, exp = 0, bad = 0, caught = 0, ranme = 0;
  const strip = lastN(n, end).map(d => {
    if (d < s.start || !sysOn(s, d)) return '';
    const r = sysRun(s.id, d);
    if (r && good.includes(r.s)) g++;
    if (r && SYS_BAD.includes(r.s)) bad++;
    if (r && r.s === 'caught') caught++;
    if (r && r.s === 'ranme') ranme++;
    if (d < t || r) exp++;
    return !r ? (d === t ? 'now' : '') : r.s === 'caught' ? 'c' : good.includes(r.s) ? 'on' : 'bad';
  });
  if (s.days && s.days.mode === 'perweek') { const span = Math.min(n, Math.max(1, daysBetween(s.start, end) + 1)); exp = Math.max(1, Math.round((s.days.n || 3) * span / 7)); }
  return { good: g, exp, bad, caught, ranme, pct: exp ? Math.min(1, g / exp) : null, strip };
}
// The 14 trial days, day 1 to day 14 (future days empty).
function sysTrialStrip(s) {
  const good = SYS_GOOD[s.type], t = today();
  return Array.from({ length: SYS_TRIAL_DAYS }, (_, i) => {
    const d = addDays(s.start, i);
    if (d > t || !sysOn(s, d)) return '';
    const r = sysRun(s.id, d);
    return !r ? (d === t ? 'now' : '') : r.s === 'caught' ? 'c' : good.includes(r.s) ? 'on' : 'bad';
  });
}
// Evidence: does this day's Log already show the system ran? (A suggestion only. It's never saved for you.)
function evCond(c) {
  const m = metricByKey(c.key); if (!m) return null;
  let op = c.op, v = c.v;
  if (v == null || v === '') { const tg = targetOf(m); if (!tg || tg.wk != null) return null; op = tg.op; v = tg.v; }
  else if (m.type === 'time' && typeof v === 'string') v = metricVal(m, { [m.key]: v });
  return { m, op, v: Number(v) };
}
function evMet(s, d) {
  const ev = (s.evidence || []).filter(c => c && c.key);
  if (!ev.length) return null;
  const e = state.days[d], parts = [];
  for (const c of ev) {
    const x = evCond(c); if (!x) return null;
    const val = metricVal(x.m, e); if (val == null || !passes(val, x.op, x.v)) return null;
    parts.push(`<b>${esc(x.m.label)} ${esc(fmtMetric(x.m, val))}</b>`);
  }
  return parts.join(' and ');
}
const evTxt = s => (s.evidence || []).map(c => { const x = evCond(c); return x ? `${x.m.label} ${OPTXT[x.op] || x.op} ${fmtMetric(x.m, x.v)}` : ''; }).filter(Boolean).join(' · ');

const sysAutoDay = s => (s.evidence || []).some(c => SYS_SUBST.includes(c.key)) ? SYS_AUTO_DAY_SUBST : SYS_AUTO_DAY;
const sysReadyAuto = s => s.stage === 'forming' && !sysDue(s) && sysDay(s) >= sysAutoDay(s) && (sysStats(s, 28).pct || 0) >= SYS_AUTO_PCT;

// Why a new system can't start right now ('' = it can).
function sysBlock(type) {
  const act = sysActive();
  if (act.length >= SYS_MAX_ACTIVE) return `${act.length}/${SYS_MAX_ACTIVE} running. ${SYS_REFUSE}`;
  if (type === 'break' && act.filter(s => s.type === 'break' && s.stage === 'trial').length >= SYS_MAX_BREAK_TRIAL)
    return 'One break system at a time. The next can start once this one passes its day-14 review.';
  const started = sysAll().filter(s => s.start && s.stage !== 'draft').map(s => s.start).sort();
  if (started.length >= 2) { const last = started[started.length - 1], free = addDays(last, SYS_GAP_DAYS); if (today() < free) return `One new system per ${SYS_GAP_DAYS} days. Next free ${fmtDate(free)}.`; }
  return '';
}

// Once per load: seed the Walk + read draft (fixed id, so two devices can't seed it twice); demote automatic systems that slipped.
function sysMaint() {
  if (!state.systems) state.systems = [];
  if (!state.sysRuns) state.sysRuns = {};
  if (!state.settings.sysSeeded) {
    if (!sysById('seed-walkread')) state.systems.push({ id: 'seed-walkread', ...SYS_TEMPLATES.walkread(), stage: 'draft', days: { mode: 'weekdays' }, created: new Date().toISOString(), at: new Date().toISOString() });
    state.settings.sysSeeded = true; Storage.save(state);
  }
  for (const s of state.systems) if (s.stage === 'automatic' && s.autoAt && daysBetween(s.autoAt, today()) >= 7) {
    const w = sysStats(s, 7, addDays(today(), -1));
    if (w.pct != null && w.pct < SYS_DEMOTE_PCT) { s.stage = 'forming'; s.at = new Date().toISOString(); logEvent('system.demote', s.id, { pct: w.pct }); toast('Back to Forming', `${sysName(s, true)} dropped below 60% last week. It's back in the daily Log.`); Storage.save(state); }
  }
}

function sysSetRun(s, d, val, cap) {
  const runs = state.sysRuns[s.id] || (state.sysRuns[s.id] = {});
  const was = runs[d] && runs[d].s;
  if (!val) delete runs[d];
  else runs[d] = { s: val, at: new Date().toISOString(), ...(cap ? { cap } : {}) };
  // a cleared day is kept as {s:null} so the clear syncs to the other device
  if (!val && was) runs[d] = { s: null, at: new Date().toISOString() };
  s.at = new Date().toISOString();
  logEvent('system.run', s.id, { d, s: val || null, from: was || null });
}

// ---------- Log: the Systems card (between Morning and Evening) ----------
function sysLogCard(d) {
  const t = d || today(), sun = parseKey(t).getDay() === 0;
  const list = sysLive().filter(s => sysOn(s, t) && (s.stage !== 'automatic' || sun))
    .sort((a, b) => (a.stage === 'trial' ? 0 : 1) - (b.stage === 'trial' ? 0 : 1));
  if (!list.length) return sysAll().some(s => s.stage !== 'killed') || sysAll().length ? '' : '';
  const done = list.filter(s => { const r = sysRun(s.id, t); return r && r.s; }).length;
  return `<div class="card syslog">
    <div class="row"><h2>Systems</h2><span class="dim">${done}/${list.length}</span></div>
    <div class="tail thin"><i style="--w:${list.length ? done / list.length * 100 : 0}%"></i></div>
    ${list.map(s => sysRow(s, t)).join('')}</div>`;
}
function sysRow(s, d) {
  const r = sysRun(s.id, d), cur = r && r.s, S = sysStats(s), day = sysDay(s, d);
  const met = !cur ? evMet(s, d) : null, pre = met ? (s.type === 'build' ? 'ran' : 'quiet') : '';
  const opts = s.type === 'build' ? ['ran', ...(s.minimum ? ['min'] : []), 'missed'] : ['quiet', 'caught', 'ranme'];
  const meta = `${s.type === 'build' ? 'Build' : 'Break'} · ${s.stage === 'trial' ? 'trial ' : ''}day ${day}${S.pct != null ? ` · <span class="k">${Math.round(S.pct * 100)}%</span>` : ''}`;
  const back = cur == null && SYS_BAD.includes((sysRun(s.id, addDays(d, -1)) || {}).s) ? `<span class="pill">Back on it</span>` : '';
  const hint = met ? `<p class="syshint">${met} meets the evidence. Tap ${SYS_LABEL[pre]} to confirm.</p>`
    : cur === 'ranme' && r.cap ? `<p class="syshint">Saved with the capture${r.cap.next ? `. Next time: ${esc(r.cap.next)}` : ''}.</p>`
    : cur === 'min' && s.minimum ? `<p class="syshint">Minimum: ${esc(s.minimum)}. It counts.</p>` : '';
  return `<div class="sysrow ${s.stage === 'automatic' ? 'quiet' : ''}">
    <div class="sysh"><b>${esc(s.name)} ${back}</b><span class="sysm">${meta}</span></div>
    ${drow(S.strip)}
    <div class="ctl">${opts.map(o => `<button class="opt ${cur === o ? 'sel' : ''} ${o === 'ranme' ? 'ranme' : ''} ${pre === o ? 'pre' : ''}" data-act="sysSet" data-id="${s.id}" data-v="${o}" data-d="${d}">${SYS_LABEL[o]}</button>`).join('')}</div>
    ${hint}</div>`;
}

// ---------- Home: the systems line and the in-the-moment pair ----------
function sysHome() {
  const act = sysLive().filter(s => s.stage !== 'automatic'), y = addDays(today(), -1);
  const due = act.filter(sysDue).length, ranYou = act.filter(s => (sysRun(s.id, y) || {}).s === 'ranme').length;
  const brk = act.filter(s => s.type === 'break');
  const line = act.length ? `<button class="sysline" data-act="nav" data-v="systems"><span><b>Systems</b> · ${act.length} running${due ? ` · ${due} in review` : ''}${ranYou ? ` · <span class="warnt">${ranYou} ran you yesterday</span>` : ''}</span></button>`
    : `<button class="sysline" data-act="nav" data-v="systems"><span><b>Systems</b> · none running · design one</span></button>`;
  return `<section class="syshome">${line}
    <div class="quick2 ${brk.length ? '' : 'one'}"><button class="bdk" data-act="sysCaughtPick"><i></i>Caught one</button>${brk.length ? `<button class="bdk caved" data-act="sysRanPick"><i></i>It ran me</button>` : ''}</div></section>`;
}
// Ember dot on the dock: a review is due, or it's evening and a running system has nothing today.
function sysBadge() {
  const t = today(), act = sysActive();
  if (act.some(sysDue)) return true;
  return new Date().getHours() >= 17 && act.some(s => sysOn(s, t) && !(sysRun(s.id, t) || {}).s);
}

// Partner: a system missed two days running comes right after "nothing shipped" (Jadon kept that first). Missing days don't count as misses.
function sysPartnerLine() {
  for (const s of sysActive()) {
    const ds = []; for (let i = 0, d = today(); i < 10 && ds.length < 2; i++, d = addDays(d, -1)) { if (!sysOn(s, d)) continue; const r = sysRun(s.id, d); if (r && r.s) ds.push(r.s); else if (d < today()) break; }
    if (ds.length === 2 && ds.every(x => SYS_BAD.includes(x)))
      return s.type === 'build' ? `${sysName(s, true)}: missed two days running. Never miss twice: today, just the minimum${s.minimum ? ` (${s.minimum})` : ''}.`
        : `${sysName(s, true)} ran you two days running. Use the replacement once today${s.replacement && !s.private ? `: ${s.replacement}` : ''}.`;
  }
  return '';
}

// The Home lesson follows the system on trial: the principle behind what you're running.
function sysLesson() {
  for (const s of sysActive().filter(x => x.stage === 'trial' && x.principle)) {
    const [b, t] = s.principle.split('|'), l = LESSONS.find(x => x.book.id === b && x.t === t);
    if (l && !((state.library && state.library.off) || []).includes(b)) return l;
  }
  return null;
}

// ---------- Systems screen ----------
function viewSystems() {
  document.body.classList.toggle('flow', !!sysF);
  if (sysF) return sysForm();
  if (sysOpen && sysById(sysOpen)) return sysPage(sysById(sysOpen));
  const all = sysAll(), act = sysActive(), trial = act.filter(s => s.stage === 'trial').length;
  const due = act.filter(sysDue), auto = all.filter(s => s.stage === 'automatic'), drafts = all.filter(s => s.stage === 'draft'), killed = all.filter(s => s.stage === 'killed');
  const ready = act.filter(sysReadyAuto);
  const bB = sysBlock('build'), bK = sysBlock('break');
  const R = due[0];
  return `<section class="bookhead syshead">
    ${watermark('SYSTEMS')}
    <div class="eyebrow">Systems <span class="dim">· ${act.length} running · ${trial}/${SYS_MAX_ACTIVE} in trial</span></div>
    <h1 class="btitle">Each system is a 14-day experiment. <span>Keep what works.</span></h1>
  </section>
  ${R ? `<section class="icard ivory review">
    ${ihead(1, `Review due · day ${sysDay(R)}`, pill('Today', 'live'))}
    <p class="statement sm">${esc(R.name)}. <span>Keep it, tweak one part, or kill it.</span></p>
    ${drow(sysStats(R).strip)}
    <div class="choose3"><button class="btn primary" data-act="sysReview" data-id="${R.id}" data-v="keep">Keep</button><button class="btn" data-act="sysReview" data-id="${R.id}" data-v="tweak">Tweak</button><button class="btn" data-act="sysReview" data-id="${R.id}" data-v="kill">Kill</button></div>
  </section>` : ''}
  ${ready.map(s => `<section class="card">
    <div class="eyebrow">Day ${sysDay(s)} · ${Math.round(sysStats(s, 28).pct * 100)}% over 28 days</div>
    <p class="big">${esc(s.name)}: does it happen without deciding?</p>
    <p class="muted">If yes, it goes quiet: no daily row, one check on Sundays. It comes back if a week drops below 60%.</p>
    <div class="row"><button class="btn primary" data-act="sysAuto" data-id="${s.id}" data-v="1">Yes, it's automatic</button><button class="btn" data-act="sysAuto" data-id="${s.id}" data-v="0">Not yet</button></div>
  </section>`).join('')}
  <section class="sysgrid">${act.length ? act.map((s, i) => sysCard(s, i + 1)).join('') : `<div class="card"><p class="big">No systems running.</p><p class="muted">Start with one. Build something good, or uproot something bad. The audit below finds the one costing you most.</p></div>`}</section>
  <section class="sysadd">
    <div class="row2">
      <div><button class="btn primary" data-act="sysNew" data-v="build" ${bB ? 'disabled' : ''}>+ Build</button></div>
      <div><button class="btn" data-act="sysNew" data-v="break" ${bK ? 'disabled' : ''}>+ Break</button></div>
    </div>
    ${bB || bK ? `<p class="sysno">${esc(bB && bK && bB !== bK ? bB : bB || bK)}</p>` : ''}
    ${drafts.length || !bK ? `<div class="systpl">
      ${drafts.map(s => `<button class="link" data-act="sysDraft" data-id="${s.id}">Finish the draft: ${esc(s.name)}</button>`).join('')}
      ${!bK && !all.some(s => s.name === 'Phone out of the bedroom' && s.stage !== 'killed') ? `<button class="link" data-act="sysTemplate" data-v="phone">Template: Phone out of the bedroom</button>` : ''}
    </div>` : ''}
  </section>
  ${sysAuditCard()}
  ${auto.length ? `<section><div class="eyebrow">Automatic <span class="dim">· quiet, checked on Sundays</span></div>
    ${auto.map(s => `<button class="audrow" data-act="sysPage" data-id="${s.id}"><b>${esc(s.name)}</b><span>day ${sysDay(s)} · ${Math.round((sysStats(s, 28).pct || 0) * 100)}%</span></button>`).join('')}</section>` : ''}
  ${killed.length ? `<section><details class="closed"><summary>Killed · what I learned · ${killed.length}</summary>
    ${killed.map(s => `<div class="row"><span>${esc(s.name)} <span class="dim">· ${fmtDate(s.start)} → day ${s.endDay || ''}</span></span></div>${s.learned ? `<p class="muted small">${esc(s.learned)}</p>` : ''}`).join('')}</details></section>` : ''}`;
}

function sysCard(s, n) {
  const st = sysStage(s), S = sysStats(s), day = sysDay(s);
  const flow = s.type === 'break'
    ? `<s>${esc(s.runs || s.trigger || '')}</s><i>→</i><b>${esc(s.replacement || '')}</b>`
    : `<em>${esc(s.cue || 'Set the cue')}</em><i>→</i><b>${esc(s.routine || '')}</b>`;
  const ringP = s.type === 'break' ? (S.caught + S.ranme ? S.caught / (S.caught + S.ranme) : S.pct || 0) : (S.pct || 0);
  const ringN = s.type === 'break' ? (S.caught + S.ranme ? `${S.caught}/${S.caught + S.ranme}` : `${S.good}/${S.exp}`) : `${S.good}/${S.exp}`;
  const track = s.stage === 'trial' ? trialRow(sysTrialStrip(s)) : trialRow(S.strip, { review: false });
  const lab = s.stage === 'trial' ? `<b>D${day}</b>${st === 'review' ? 'Review today' : `Review in ${Math.max(0, daysBetween(today(), s.nextReview))} days`}`
    : `<b>${daysTxt(s)}</b>${s.nextReview ? `Next review day ${sysDay(s, s.nextReview)}` : `Automatic from day ${sysAutoDay(s)}`}`;
  const stages = ['trial', 'review', 'forming', 'automatic'], ci = stages.indexOf(st);
  return `<button class="icard syscard" data-act="sysPage" data-id="${s.id}">
    ${ihead(n, `${s.type === 'build' ? 'Build' : 'Break'} · ${st === 'review' ? 'Review' : st[0].toUpperCase() + st.slice(1)}`, st === 'review' ? pill('Review due', 'live') : s.stage === 'trial' ? pill(`Day ${day} / ${SYS_TRIAL_DAYS}`, 'live') : pill(`Day ${day}`, 'ok'))}
    <h3>${esc(s.name)}${s.private ? ` ${pill('Private')}` : ''}</h3>
    <div class="sysflow">${flow}</div>
    <div class="sysbody"><div>${track}<div class="triallab">${lab}</div></div>${dring(ringP, `<b class="dmtxt">${ringN}</b>`)}</div>
    <div class="stages">${stages.map((x, i) => `<span class="${i < ci ? 'done' : i === ci ? 'cur' : ''}">${x}</span>`).join('')}</div>
    ${insight('system:' + s.id)}
  </button>`;
}

function sysPage(s) {
  const st = sysStage(s), runs = sysRunsOf(s.id), parts = SYS_PARTS[s.type];
  const caps = Object.entries(runs).filter(([, r]) => r && r.s === 'ranme' && r.cap).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 12);
  const byHour = Array(8).fill(0); caps.forEach(([, r]) => { const h = new Date(r.at).getHours(); byHour[Math.floor(h / 3)]++; });
  return `<div class="broom-back"><button class="link back" data-act="sysPage" data-id="">← Systems</button></div>
  <section class="wide">${sysCard(s, 1)}</section>
  <section class="wide"><div class="eyebrow">28 days</div>
    ${trialRow(sysStats(s, 14, addDays(today(), -14)).strip, { review: false })}<div style="height:6px"></div>${trialRow(sysStats(s, 14).strip, { review: false })}
    <p class="muted small">${daysTxt(s)}${evTxt(s) ? ` · Evidence: ${esc(evTxt(s))}` : ''}</p></section>
  ${s.type === 'break' && caps.length ? `<section><div class="eyebrow">When it runs you <span class="dim">· ${caps.length} captures</span></div>
    ${dbars(byHour, { labels: ['0', '3', '6', '9', '12', '15', '18', '21'] })}
    <ul class="recs">${caps.map(([d, r]) => `<li><span>${esc(dayStamp(d))}</span><b>${esc((r.cap.tags || []).join(' · ') || '–')}</b><em>${esc(r.cap.avoided || '')}</em></li>`).join('')}</ul></section>` : ''}
  <section><div class="eyebrow">Design <span class="dim">· change it at a review</span></div>
    <dl class="sysparts">${parts.filter(([k]) => s[k]).map(([k, l]) => `<dt>${l}</dt><dd>${esc(s[k])}</dd>`).join('')}${s.premortem ? `<dt>Pre-mortem</dt><dd>${esc(s.premortem)}</dd>` : ''}</dl>
    ${st === 'review' ? `<button class="btn primary" data-act="sysReview" data-id="${s.id}" data-v="">Review now</button>` : ''}</section>
  ${(s.versions || []).length > 1 || (s.reviews || []).length ? `<section><div class="eyebrow">History</div><ul class="recs">
    ${(s.reviews || []).map(r => `<li><span>${esc(fmtDate(r.at))}</span><b>Day ${r.day} · ${esc(r.d)}</b><em>${esc([r.fail, r.why].filter(Boolean).join(' · '))}</em></li>`).join('')}
    ${(s.versions || []).filter(v => v.part).map(v => `<li><span>${esc(fmtDate(v.at))}</span><b>${esc(v.part)} changed</b><em>${esc(v.to || '')}</em></li>`).join('')}</ul></section>` : ''}`;
}

// ---------- The audit: candidates from your own Log, ranked by next-day cost ----------
const AUDIT_PREFILL = {
  nap: { name: 'Day sleep', trigger: 'Afternoon slump, near a bed or couch', runs: 'Day sleep over 30 minutes', ev: [{ key: 'napMin', op: '<=', v: 30 }] },
  scroll: { name: 'Scroll past the limit', trigger: 'Phone in hand with nothing to do', runs: 'Scrolling past my limit', ev: [{ key: 'scrollMin', op: '<=', v: null }] },
  wake: { name: 'Late start', trigger: 'The alarm goes off', runs: 'Back to sleep, a late start', ev: [{ key: 'wake', op: '<=', v: null }] },
  bed: { name: 'Late to bed', trigger: 'Still up after bedtime', runs: 'Late to bed, a short night', ev: [{ key: 'bed', op: '<=', v: null }] },
  drinks: { name: 'The first drink', trigger: 'The evening gets long, or a drink is offered', runs: 'A first drink', ev: [{ key: 'drinks', op: '<=', v: 0 }] },
  cigs: { name: 'Cigarettes', trigger: 'A break, or a drink in hand', runs: 'A cigarette', ev: [{ key: 'cigs', op: '<=', v: 0 }] },
  porn: { name: 'A boundary', trigger: '', runs: '', ev: [{ key: 'porn', op: '==', v: 0 }], private: true },
};
function sysAuditOpen() {
  const t = parseKey(today()), q = t.getMonth() % 3 === 0 && t.getDate() <= 7;   // first 7 days of a quarter
  return q || !sysAll().some(s => s.type === 'break' && s.stage !== 'draft');   // or: no break system yet (the once-in-v3 run)
}
function sysAuditCard() {
  if (!sysAuditOpen()) return '';
  const A = auditRank(state);
  if (!A) return `<section class="icard">${ihead(2, 'Bad-system audit')}<p class="muted">Needs 14 logged days in the last 28. Then it ranks what's costing you most, from your own Log.</p></section>`;
  if (!A.length) return `<section class="icard">${ihead(2, 'Bad-system audit')}<p class="muted">Nothing broke in the last 28 days. Keep going.</p></section>`;
  const pick = sysAuditPick || A[0].key, bK = sysBlock('break');
  return `<section class="icard wide">${ihead(2, 'Bad-system audit', pill('Last 28 days'))}
    <p class="muted">What's running you, ranked by what it costs the next day. Pick one: the one costing most.</p>
    <ul class="audit">${A.map((x, i) => `<li class="${pick === x.key ? 'on' : ''}" data-act="sysAuditPick" data-v="${x.key}"><i></i>
      <div><b>${esc(x.label)}${i === 0 && x.lost > 0 ? ' <span class="pill">likely</span>' : ''}</b><small>${x.priv ? 'Private · this device only' : esc(x.text)}</small></div>
      <span class="cnt">${x.broke}<span>/${x.of}</span></span></li>`).join('')}</ul>
    <p class="caveat">${esc(AUDIT_CAVEAT)}</p>
    <button class="btn primary" data-act="sysAuditGo" ${bK ? 'disabled' : ''}>Design a break system</button>${bK ? `<p class="sysno">${esc(bK)}</p>` : ''}
  </section>`;
}

// ---------- The form: what → design → proof ----------
function sysBlank(type) { return { step: 1, type, name: '', cue: '', routine: '', minimum: '', pairing: '', setup: '', trigger: '', runs: '', cost: '', friction: '', replacement: '',
  days: { mode: 'daily', dows: [], n: 3 }, evidence: [], premortem: '', private: false, start: 'today', principle: '', move: '' }; }
function sysForm() {
  const f = sysF, steps = ['What', 'Design', 'Proof'];
  const head = `<div class="broom-back"><button class="link back" data-act="sysFormX">× Cancel</button></div>
    <div class="stepdots">${drow(steps.map((_, i) => i < f.step ? 'on' : ''))}<span>${f.step} of 3 · ${steps[f.step - 1]}</span></div>`;
  const q = (n, title, help, inner) => `<div class="qnum"><span class="inum">${String(n).padStart(2, '0')}</span><div><b>${esc(title)}</b>${help ? `<p>${esc(help)}</p>` : ''}${inner}</div></div>`;
  const inp = (k, ph) => `<input type="text" data-sf="${k}" value="${esc(f[k])}" placeholder="${esc(ph || '')}">`;
  let body = '';
  if (f.step === 1) {
    body = `<div class="row2">${[['build', 'Build', 'Add something good · pays later'], ['break', 'Break', 'Uproot something · pays now, costs later']].map(([k, l, sub]) =>
      `<button class="icard kindcard ${f.type === k ? 'on' : ''}" data-act="sysFType" data-v="${k}"><b>${l}</b><span>${sub}</span></button>`).join('')}</div>
      ${q(1, 'Name it', 'Two or three words you\'ll recognise in the Log.', inp('name', f.type === 'break' ? 'Phone in bed' : 'Walk + read'))}`;
  } else if (f.step === 2) {
    body = SYS_PARTS[f.type].map(([k, l, help, ph], i) => q(i + 1, l, help, inp(k, ph) + ((SYS_MOVES_FOR[k] || []).length ? `<div class="moves">${SYS_MOVES_FOR[k].map(m =>
      `<button class="chip ${f.move === m ? 'sel' : ''}" data-act="sysMove" data-v="${m}">${SYS_MOVES[m][0]}</button>`).join('')}</div>${(SYS_MOVES_FOR[k] || []).includes(f.move) ? `<p class="small muted">${esc(SYS_MOVES[f.move][2])}</p>` : ''}` : ''))).join('');
  } else {
    const D = f.days, metrics = registry().filter(m => MEASURABLE.has(m.type) && m.status !== 'retired' && (!m.private || f.private));
    const ev = f.evidence[0] || {}, ev2 = f.evidence.slice(1);
    body = q(1, 'Which days?', 'Days it isn\'t scheduled never show as misses.', `<div class="seg small">${[['daily', 'Daily'], ['weekdays', 'Weekdays'], ['chosen', 'Chosen days'], ['perweek', 'N a week']].map(([k, l]) =>
        `<button class="${D.mode === k ? 'on' : ''}" data-act="sysFDays" data-v="${k}">${l}</button>`).join('')}</div>
        ${D.mode === 'chosen' ? `<div class="ctl">${DOW_ABBR.map((x, i) => `<button class="chip ${(D.dows || []).includes(i) ? 'sel' : ''}" data-act="sysFDow" data-v="${i}">${x}</button>`).join('')}</div>` : ''}
        ${D.mode === 'perweek' ? `<label>Times a week<input type="number" inputmode="numeric" min="1" max="7" data-sfn="n" value="${D.n || 3}"></label>` : ''}`)
      + q(2, 'Evidence', 'Optional. When your Log shows it, the row is suggested for one-tap confirmation. Never saved for you.',
        `<div class="evrow"><select data-sfe="key"><option value="">No evidence metric</option>${metrics.map(m => `<option value="${m.key}" ${ev.key === m.key ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}</select>
        ${ev.key ? `${opSelect('data-sfe="op"', ev.op || '>=')}<input type="text" data-sfe="v" value="${esc(ev.v == null ? '' : ev.v)}" placeholder="target">` : ''}</div>
        ${ev.key && (ev.v == null || ev.v === '') ? `<p class="small muted">Blank uses the metric's own target${evCond(ev) ? ` (${esc(evTxt({ evidence: [ev] }))})` : ''}.</p>` : ''}
        ${ev2.length ? `<p class="small muted">Also: ${esc(evTxt({ evidence: ev2 }))}</p>` : ''}`)
      + q(3, 'Pre-mortem', 'Optional. It\'s day 14 and this failed. The most likely reason?', inp('premortem', 'I skipped it on busy days'))
      + q(4, 'Private', 'A private system shows by name only in the Log and here. Everywhere else it\'s "a private system".',
        `<button class="toggle ${f.private ? 'on' : ''}" data-act="sysFPriv"><span>Keep it private</span><i></i></button>`)
      + q(5, 'Start', 'Today or tomorrow. Never "Monday".', `<div class="seg small">${[['today', 'Today'], ['tomorrow', 'Tomorrow']].map(([k, l]) =>
        `<button class="${f.start === k ? 'on' : ''}" data-act="sysFStart" data-v="${k}">${l}</button>`).join('')}</div>`);
  }
  const block = f.step === 3 ? sysBlock(f.type) : '';
  return `${head}<section class="sysform wide">
    <div class="eyebrow">${f.type === 'break' ? 'Break system' : 'Build system'} <span class="dim">· ${f.step === 2 ? (f.type === 'break' ? 'same trigger, new routine' : 'make it easy to start') : f.step === 3 ? 'how you\'ll know' : 'what'}</span></div>
    ${body}
    <div class="sysbar">${f.step > 1 ? `<button class="btn" data-act="sysFStep" data-v="-1">Back</button>` : ''}
      ${f.step < 3 ? `<button class="btn primary" data-act="sysFStep" data-v="1">Next</button>` : holdBtn('sysFSave', f.start === 'tomorrow' ? 'Start tomorrow' : 'Start today', block ? 'disabled' : '', 'primary')}</div>
    ${block ? `<p class="sysno">${esc(block)}</p>` : f.step === 3 ? `<p class="small muted">Hold to start a 14-day trial. Reviewed on day 14.</p>` : ''}
  </section>`;
}
function sysFormCheck(f, step) {
  if (step >= 1 && !f.name.trim()) return 'Name it first.';
  if (step >= 2) {
    if (f.type === 'build') {
      if (f.cue.trim().split(/\s+/).filter(Boolean).length < 3) return 'Make the cue specific: at least three words. "After I … at …"';
      if (!f.routine.trim()) return 'Write the routine: the version you\'ll do on a normal day.';
    } else {
      if (!f.trigger.trim()) return 'Name the trigger: when, where, what state.';
      if (!f.replacement.trim()) return 'Name the replacement: what you\'ll do instead when it hits.';
    }
  }
  if (step >= 3 && f.days.mode === 'chosen' && !(f.days.dows || []).length) return 'Pick at least one day.';
  return '';
}
function sysFormRead() {
  if (!sysF) return;
  document.querySelectorAll('[data-sf]').forEach(el => { sysF[el.dataset.sf] = el.value; });
  document.querySelectorAll('[data-sfn]').forEach(el => { sysF.days[el.dataset.sfn] = Math.max(1, Math.min(7, Number(el.value) || 3)); });
  const ev = {}; document.querySelectorAll('[data-sfe]').forEach(el => { ev[el.dataset.sfe] = el.value; });
  if ('key' in ev) {
    const rest = sysF.evidence.slice(1), cur = sysF.evidence[0] || {};
    if (!ev.key) sysF.evidence = rest.length ? [] : [];
    else sysF.evidence = [{ key: ev.key, op: ev.op || cur.op || (metricByKey(ev.key) && metricByKey(ev.key).better === 'low' ? '<=' : '>='), v: ev.v === undefined ? (cur.key === ev.key ? cur.v : null) : (ev.v === '' ? null : ev.v) }, ...(cur.key === ev.key ? rest : [])];
  }
}

// ---------- It-ran-me capture (a sheet) ----------
function capSheet() {
  const c = sysCap, s = sysById(c.id);
  if (c.done) {
    const month = Object.entries(sysRunsOf(s.id)).filter(([d, r]) => r && r.s === 'ranme' && d.slice(0, 7) === c.d.slice(0, 7)).length;
    const ord = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 >> 3 ^ 1 && n % 10) || 0] || 'th');
    return `<h3>Saved</h3><p class="sub">${ord(month)} time this month · ${esc(s.name)}</p>
      <p class="big">Data, not identity. Fix the design.</p>
      <p class="muted">${month >= 3 ? 'Three in a month on the same system usually means the design, not you. At the review, change one part.' : 'Next time it hits, the replacement is ready. Use it once.'}</p>
      <p class="dim small">${SYS_RANME_NOTE_FREE ? 'No Ground lost: the note is worth more than the points.' : `Ground ${GROUND.sysRanMe.pts}`}</p>
      <div class="acts"><button class="btn primary" data-act="sheetClose">Done</button></div>`;
  }
  const lonely = (c.tags || []).some(t => ['Alone', 'Felt rejected', 'Tired'].includes(t));
  return `<h3>It ran me</h3><p class="sub">${esc(s.name)} · ${esc(fmtDate(c.d))}</p>
    <div class="flabel">When</div>
    <div class="ctl">${[['now', 'Just now'], ['today', 'Earlier today'], ['night', 'Last night']].map(([k, l]) => `<button class="chip ${c.when === k ? 'sel' : ''}" data-act="capWhen" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="flabel">State before</div>
    <div class="ctl">${STATE_TAGS.map(t => `<button class="chip ${(c.tags || []).includes(t) ? 'sel' : ''}" data-act="capTag" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <label>What was I avoiding feeling?<input type="text" data-cap="avoided" value="${esc(c.avoided)}" placeholder="One line"></label>
    <label>Next time, the replacement is…<input type="text" data-cap="next" value="${esc(c.next)}"></label>
    ${lonely ? `<button class="chip ${c.out ? 'sel' : ''}" data-act="capOut">Take it to God, then message a brother</button>` : ''}
    <p class="dim small">Data, not identity. Fix the design.</p>
    <div class="acts"><button class="btn" data-act="sheetClose">Cancel</button><button class="btn primary" data-act="capSave">Save</button></div>`;
}
const capRead = () => document.querySelectorAll('[data-cap]').forEach(el => { sysCap[el.dataset.cap] = el.value; });
function capOpen(id, d) {
  const s = sysById(id), r = sysRun(id, d), old = r && r.s === 'ranme' && r.cap;
  sysCap = { id, d, when: old ? old.when : d === today() ? 'now' : 'night', tags: old ? [...(old.tags || [])] : [], avoided: old ? old.avoided || '' : '', next: old ? old.next || '' : s.replacement || s.minimum || '', out: old ? old.out || 0 : 0 };
  openSheet(capSheet(), { label: 'It ran me' });
}

// ---------- Review (a sheet): evidence → Keep / Tweak / Kill ----------
function revSheet() {
  const r = sysRev, s = sysById(r.id), S = sysStats(s, Math.min(SYS_TRIAL_DAYS, Math.max(1, sysDay(s))) || 14), day = sysDay(s);
  const head = `<h3>${esc(s.name)}</h3><p class="sub">Day ${day} review · ${S.good} of ${S.exp} ${s.type === 'build' ? 'ran' : 'held'}${S.pct != null ? ` · ${Math.round(S.pct * 100)}%` : ''}</p>
    ${s.stage === 'trial' ? trialRow(sysTrialStrip(s)) : trialRow(sysStats(s).strip, { review: false })}
    ${s.premortem ? `<p class="small muted" style="margin-top:12px">Your pre-mortem: <b>${esc(s.premortem)}</b></p>` : ''}
    ${insight('review:' + s.id)}`;
  if (r.step === 'tweak') {
    const parts = r.fail ? SYS_FAIL[r.fail][2][s.type] : [];
    return `${head}<div class="flabel" style="margin-top:16px">What failed?</div>
      <div class="ctl">${Object.entries(SYS_FAIL).map(([k, [l]]) => `<button class="chip ${r.fail === k ? 'sel' : ''}" data-act="revFail" data-v="${k}">${l}</button>`).join('')}</div>
      ${r.fail ? `<p class="small muted">${esc(SYS_FAIL[r.fail][1])}</p>` : ''}
      ${r.fail === 'support' ? `<p>${esc(SYS_MOVES.witness[2])}</p>` : ''}
      ${parts.length ? `<div class="flabel">Change one part</div><div class="ctl">${parts.map(k => { const P = SYS_PARTS[s.type].find(x => x[0] === k); return `<button class="chip ${r.part === k ? 'sel' : ''}" data-act="revPart" data-v="${k}">${P ? P[1] : k}</button>`; }).join('')}</div>` : ''}
      ${r.part ? `<label>${esc((SYS_PARTS[s.type].find(x => x[0] === r.part) || [])[1] || r.part)}<input type="text" data-rev="val" value="${esc(r.val)}" placeholder="${esc(s[r.part] || '')}"></label>
        ${(SYS_MOVES_FOR[r.part] || []).map(m => `<p class="small muted">${esc(SYS_MOVES[m][0])}: ${esc(SYS_MOVES[m][2])}</p>`).join('')}` : ''}
      <div class="acts"><button class="btn" data-act="revStep" data-v="">Back</button><button class="btn primary" data-act="revSave" data-v="tweak" ${r.fail && (r.fail === 'support' || r.part) ? '' : 'disabled'}>Save the tweak</button></div>`;
  }
  if (r.step === 'kill') return `${head}<p class="big" style="margin-top:16px">The system failed, not you. What did it teach you?</p>
    <label>What I learned<input type="text" data-rev="why" value="${esc(r.why)}" placeholder="Not working, or did it get hard?"></label>
    <div class="acts"><button class="btn" data-act="revStep" data-v="">Back</button><button class="btn primary" data-act="revSave" data-v="kill">Kill it</button></div>`;
  if (r.step === 'keepwhy') return `${head}<p class="big" style="margin-top:16px">Under half. What evidence says keep?</p>
    <label>One line<input type="text" data-rev="why" value="${esc(r.why)}" placeholder="It's working on the days I start it"></label>
    <div class="acts"><button class="btn" data-act="revStep" data-v="">Back</button><button class="btn primary" data-act="revSave" data-v="keep">Keep it</button></div>`;
  return `${head}<div class="choose3"><button class="btn primary" data-act="revPick" data-v="keep">Keep</button><button class="btn" data-act="revPick" data-v="tweak">Tweak</button><button class="btn" data-act="revPick" data-v="kill">Kill</button></div>
    <p class="small muted" style="margin-top:12px">Keep runs it as is. Tweak changes one part and keeps the history. Kill archives it with what you learned.</p>`;
}
const revRead = () => document.querySelectorAll('[data-rev]').forEach(el => { sysRev[el.dataset.rev] = el.value; });
function revOpen(id, step) { sysRev = { id, step: '', fail: '', part: '', val: '', why: '' }; openSheet(revSheet(), { label: 'Review' }); if (step) ACTIONS.revPick({ dataset: { v: step } }); }
function revFinish(s, d) {
  const r = sysRev, S = sysStats(s, Math.min(SYS_TRIAL_DAYS, Math.max(1, sysDay(s)))), day = sysDay(s), now = new Date().toISOString();
  s.reviews = [...(s.reviews || []), { at: today(), day, d, fail: r.fail || '', part: r.part || '', why: (r.why || '').trim(), pct: S.pct }];
  if (d === 'kill') { s.stage = 'killed'; s.learned = (r.why || '').trim(); s.endDay = day; s.nextReview = null; }
  else {
    if (d === 'tweak' && r.part && r.val.trim()) { s.versions = [...(s.versions || []), { at: today(), part: r.part, from: s[r.part] || '', to: r.val.trim(), why: r.fail }]; s[r.part] = r.val.trim(); s.verStart = today(); }
    if (d === 'tweak' && !r.part) s.versions = [...(s.versions || []), { at: today(), part: '', to: 'Told the witness', why: r.fail }];
    s.stage = 'forming';
    s.nextReview = day < SYS_REVIEW2_DAY ? addDays(s.start, SYS_REVIEW2_DAY - 1) : null;
  }
  s.at = now; logEvent('system.review', s.id, { d, day, fail: r.fail, part: r.part });
  sysRev = null; closeSheet(); save(); Sound.complete();
  toast(d === 'kill' ? 'Killed, with a lesson' : d === 'tweak' ? 'Tweaked' : 'Kept', d === 'kill' ? 'The system failed, not you.' : s.nextReview ? `Next review on day ${SYS_REVIEW2_DAY}. Ground +${GROUND.sysReview.pts}.` : `Ground +${GROUND.sysReview.pts}.`, 'gold');
  render(false);
}

// ---------- Weekly review: systems first ----------
function sysWeekly() {
  const act = sysActive(), due = act.filter(sysDue);
  if (!act.length) return '';
  return `<div class="flabel">Systems</div>
    ${act.map(s => { const S = sysStats(s, 7); return `<div class="row small"><span>${esc(s.name)} ${drow(S.strip)}</span><span>${sysDue(s) ? `<button class="btn" data-act="sysReview" data-id="${s.id}" data-v="">Review</button>` : `<span class="dim">${S.good}/${S.exp}</span>`}</span></div>`; }).join('')}
    ${due.length ? `<p class="small down">Answer the review${due.length > 1 ? 's' : ''} above before you save.</p>` : ''}`;
}
const sysWeeklyBlocked = () => sysActive().some(sysDue);
// "Changes you said you'd make": the Next-time lines from this week's captures (at most 3).
function sysChanges(wk) {
  const out = [];
  for (const s of sysAll()) for (const [d, r] of Object.entries(sysRunsOf(s.id)))
    if (r && r.s === 'ranme' && r.cap && r.cap.next && d >= addDays(wk, -7) && d < addDays(wk, 7)) out.push({ id: s.id + '|' + d, s, d, next: r.cap.next });
  return out.sort((a, b) => b.d.localeCompare(a.d)).slice(0, 3);
}

// ---------- Dashboard ----------
function sysDash() {
  const act = sysLive();
  if (!act.length) return '';
  return `<div><h2 class="section">Systems <span class="dim">· 14 days</span></h2><div class="card">
    ${act.map(s => { const S = sysStats(s); return `<button class="audrow" data-act="sysGo" data-id="${s.id}"><b>${esc(s.name)}</b>${trialRow(S.strip, { review: false })}<span>${S.pct == null ? '–' : Math.round(S.pct * 100) + '%'}${s.nextReview ? ` · review ${esc(dayStamp(s.nextReview))}` : ''}</span></button>`; }).join('')}
  </div></div>`;
}

// ---------- Ground events (weights live in GROUND, ground.js) ----------
const SYS_RANME_DAY_CAP = -10;
const SYS_RANME_NOTE_FREE = true;   // approved 23 Dec (coach-2 Q1)
const capNoted = c => !!c && (!!(c.avoided || '').trim() || (c.tags || []).length > 0 || !!(c.next || '').trim());
function sysGroundEvents(from, ev) {
  const t = today();
  for (const s of sysAll()) {
    for (const [d, r] of Object.entries(sysRunsOf(s.id))) {
      if (!r || !r.s || d < from || d > t) continue;
      if (r.s === 'ran') ev(d, 'sysRan', { note: s.name });
      else if (r.s === 'min') ev(d, 'sysMin', { note: s.name });
      else if (r.s === 'caught') ev(d, 'sysCaught', { note: s.name });
    }
    for (const r of s.reviews || []) if (r.at >= from && r.at <= t) ev(r.at, 'sysReview', { note: s.name });
  }
  // It ran me: free when the capture note is done (Jadon, 23 Dec: the capture is the most valuable data; never charge for it).
  // Without a note: −5 each, never more than −10 in a day across all systems.
  const per = {};
  for (const s of sysAll()) for (const [d, r] of Object.entries(sysRunsOf(s.id))) if (r && r.s === 'ranme' && d >= from && d <= t && !(SYS_RANME_NOTE_FREE && capNoted(r.cap))) per[d] = (per[d] || 0) + 1;
  for (const [d, n] of Object.entries(per)) for (let i = 0; i < Math.min(n, Math.floor(SYS_RANME_DAY_CAP / GROUND.sysRanMe.pts)); i++) ev(d, 'sysRanMe');
}

// ---------- Handlers ----------
const sysRerender = () => render(false);
Object.assign(ACTIONS, {
  sheetClose: () => { sysCap = null; sysRev = null; closeSheet(); render(false); },
  sysPage: b => { sysOpen = b.dataset.id || null; render(true); window.scrollTo(0, 0); },
  sysGo: b => { go('systems'); sysOpen = b.dataset.id; render(false); },
  sysSet: b => {
    const s = sysById(b.dataset.id), d = b.dataset.d || today(), v = b.dataset.v, cur = (sysRun(s.id, d) || {}).s;
    if (v === 'ranme') return capOpen(s.id, d);
    sysSetRun(s, d, cur === v ? '' : v); save();
    if (cur !== v) {
      if (v === 'caught') { Sound.kept(); toast('Caught it', 'That\'s the hard kind of courage.', 'gold'); }
      else if (v === 'ran' || v === 'min' || v === 'quiet') Sound.kept(); else Sound.tap();
    } else Sound.tap();
    render(false);
  },
  capWhen: b => { capRead(); sysCap.when = b.dataset.v; openSheet(capSheet()); },
  capTag: b => { capRead(); const a = new Set(sysCap.tags); a.has(b.dataset.v) ? a.delete(b.dataset.v) : a.add(b.dataset.v); sysCap.tags = [...a]; openSheet(capSheet()); },
  capOut: () => { capRead(); sysCap.out = sysCap.out ? 0 : 1; openSheet(capSheet()); if (sysCap.out) toast('Good', 'Pray first. Then send the message, today.'); },
  capSave: () => {
    capRead(); const c = sysCap, s = sysById(c.id);
    sysSetRun(s, c.d, 'ranme', { when: c.when, tags: c.tags, avoided: (c.avoided || '').trim(), next: (c.next || '').trim(), out: c.out || 0 });
    save(); Sound.tap(); c.done = true; openSheet(capSheet());
    if (view !== 'home') render(false);
  },
  sysCaughtPick: () => {
    const brk = sysActive().filter(s => s.type === 'break');
    openSheet(`<h3>Caught one</h3><p class="sub">What did you catch?</p>
      <div class="pickl">${brk.map(s => `<button class="btn" data-act="sysCaughtGo" data-id="${s.id}">${esc(sysName(s, true))}</button>`).join('')}
      <button class="btn" data-act="sysCaughtSh">That's the stronghold</button>
      <button class="btn" data-act="sysCaughtBd">Someone's asking: pause</button>
      <button class="btn" data-act="sysCaughtSteady">It's still pulling: steady me</button></div>
      <div class="acts"><button class="btn" data-act="sheetClose">Cancel</button></div>`, { label: 'Caught one' });
  },
  sysCaughtGo: b => { const s = sysById(b.dataset.id); closeSheet(); sysSetRun(s, today(), 'caught'); save(); Sound.kept(); toast('Caught it', 'That\'s the hard kind of courage.', 'gold'); render(false); },
  sysCaughtSh: () => { closeSheet(); ACTIONS.shGo({ dataset: { v: 'catch' } }); },
  sysCaughtBd: () => { closeSheet(); ACTIONS.bdPause(); },
  sysCaughtSteady: () => { closeSheet(); steadyOpen('now'); },
  sysRanPick: () => {
    const brk = sysActive().filter(s => s.type === 'break');
    if (brk.length === 1) return capOpen(brk[0].id, today());
    openSheet(`<h3>It ran me</h3><p class="sub">Which one?</p><div class="pickl">${brk.map(s => `<button class="btn" data-act="sysRanGo" data-id="${s.id}">${esc(sysName(s, true))}</button>`).join('')}</div>
      <div class="acts"><button class="btn" data-act="sheetClose">Cancel</button></div>`, { label: 'It ran me' });
  },
  sysRanGo: b => capOpen(b.dataset.id, today()),

  sysReview: b => revOpen(b.dataset.id, b.dataset.v || ''),
  revPick: b => {
    const s = sysById(sysRev.id), v = b.dataset.v;
    if (v === 'keep') { const S = sysStats(s, Math.min(SYS_TRIAL_DAYS, Math.max(1, sysDay(s)))); if ((S.pct || 0) < 0.5 && sysRev.step !== 'keepwhy') { sysRev.step = 'keepwhy'; return openSheet(revSheet()); } return revFinish(s, 'keep'); }
    sysRev.step = v; openSheet(revSheet());
  },
  revStep: b => { revRead(); sysRev.step = b.dataset.v || ''; openSheet(revSheet()); },
  revFail: b => { revRead(); sysRev.fail = b.dataset.v; sysRev.part = ''; openSheet(revSheet()); },
  revPart: b => { revRead(); sysRev.part = b.dataset.v; openSheet(revSheet()); },
  revSave: b => {
    revRead(); const s = sysById(sysRev.id), d = b.dataset.v;
    if (d === 'kill' && !(sysRev.why || '').trim()) return toast('One line first', 'What did it teach you?');
    if (d === 'keep' && sysRev.step === 'keepwhy' && !(sysRev.why || '').trim()) return toast('One line first', 'What evidence says keep?');
    if (d === 'tweak' && sysRev.part && !(sysRev.val || '').trim()) return toast('Write the new version', 'Change one part, then save.');
    revFinish(s, d);
  },
  sysAuto: b => {
    const s = sysById(b.dataset.id);
    if (b.dataset.v === '1') { s.stage = 'automatic'; s.autoAt = today(); logEvent('system.automatic', s.id, {}); Sound.complete(); toast('Automatic', `${s.name} goes quiet. One check on Sundays.`, 'gold'); }
    else { s.autoAsk = today(); s.nextReview = addDays(today(), 14); }
    s.at = new Date().toISOString(); save(); render(false);
  },

  sysNew: b => { const t = b.dataset.v, why = sysBlock(t); if (why) return toast('Not yet', why); sysF = sysBlank(t); sysOpen = null; render(true); window.scrollTo(0, 0); },
  sysTemplate: b => { const why = sysBlock('break'); if (why) return toast('Not yet', why); sysF = { ...sysBlank('break'), ...SYS_TEMPLATES[b.dataset.v](), step: 2 }; render(true); window.scrollTo(0, 0); },
  sysDraft: b => { const s = sysById(b.dataset.id); sysF = { ...sysBlank(s.type), ...s, step: 2, draftId: s.id, days: { mode: 'daily', dows: [], n: 3, ...(s.days || {}) }, evidence: [...(s.evidence || [])], start: 'today' };
    render(true); window.scrollTo(0, 0); setTimeout(() => { const el = document.querySelector('[data-sf="cue"]'); if (el && !el.value) el.focus(); }, 50); },
  sysAuditPick: b => { sysAuditPick = b.dataset.v; render(false); },
  sysAuditGo: () => {
    const A = auditRank(state) || [], k = sysAuditPick || (A[0] || {}).key, P = AUDIT_PREFILL[k];
    if (!P) return; const why = sysBlock('break'); if (why) return toast('Not yet', why);
    sysF = { ...sysBlank('break'), name: P.name, trigger: P.trigger, runs: P.runs, evidence: P.ev.map(x => ({ ...x })), private: !!P.private, step: 1, from: 'audit:' + k };
    logEvent('system.audit', k, {}); render(true); window.scrollTo(0, 0);
  },
  sysFormX: () => { sysF = null; render(true); },
  sysFType: b => { sysFormRead(); sysF.type = b.dataset.v; render(false); },
  sysMove: b => { sysFormRead(); sysF.move = sysF.move === b.dataset.v ? '' : b.dataset.v; render(false); },
  sysFDays: b => { sysFormRead(); sysF.days.mode = b.dataset.v; render(false); },
  sysFDow: b => { sysFormRead(); const i = Number(b.dataset.v), a = new Set(sysF.days.dows || []); a.has(i) ? a.delete(i) : a.add(i); sysF.days.dows = [...a]; render(false); },
  sysFPriv: () => { sysFormRead(); sysF.private = !sysF.private; render(false); },
  sysFStart: b => { sysFormRead(); sysF.start = b.dataset.v; render(false); },
  sysFStep: b => {
    sysFormRead(); const n = Number(b.dataset.v);
    if (n > 0) { const err = sysFormCheck(sysF, sysF.step); if (err) return toast('Not yet', err); }
    sysF.step = Math.max(1, Math.min(3, sysF.step + n)); render(false); window.scrollTo(0, 0);
  },
  sysFSave: () => {
    sysFormRead(); const f = sysF, err = sysFormCheck(f, 3) || sysBlock(f.type);
    if (err) return toast('Not yet', err);
    const start = f.start === 'tomorrow' ? addDays(today(), 1) : today(), now = new Date().toISOString();
    const keys = ['name', 'type', 'cue', 'routine', 'minimum', 'pairing', 'setup', 'trigger', 'runs', 'cost', 'friction', 'replacement', 'premortem', 'principle'];
    const data = Object.fromEntries(keys.map(k => [k, typeof f[k] === 'string' ? f[k].trim() : f[k] || '']));
    const s = { id: f.draftId || uid(), ...data, days: { ...f.days }, evidence: (f.evidence || []).filter(c => c.key), private: !!f.private, stage: 'trial', start,
      nextReview: addDays(start, SYS_TRIAL_DAYS - 1), versions: [{ at: start, part: '', to: 'started' }], verStart: start, reviews: [], created: now, at: now };
    state.systems = [...sysAll().filter(x => x.id !== s.id), s];
    logEvent('system.start', s.id, { type: s.type, from: f.from || '' });
    sysF = null; document.body.classList.remove('flow'); save(); Sound.complete();
    toast(f.start === 'tomorrow' ? 'Starts tomorrow' : 'Day 1', `${s.name}: a 14-day trial. Reviewed ${fmtDate(s.nextReview)}.`, 'gold');
    render(true); window.scrollTo(0, 0);
  },
});
document.addEventListener('input', ev => {
  const el = ev.target;
  if (sysF && (el.dataset.sf || el.dataset.sfn)) sysFormRead();
  if (sysCap && el.dataset.cap) sysCap[el.dataset.cap] = el.value;
  if (sysRev && el.dataset.rev) sysRev[el.dataset.rev] = el.value;
});
document.addEventListener('change', ev => { if (sysF && ev.target.dataset.sfe) { sysFormRead(); render(false); } });
