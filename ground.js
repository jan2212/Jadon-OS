// ground.js: progress you can lose.
// Every mission has GROUND: earned by acting, lost by compromising or by not acting. Losses weigh about 2-3x gains
// (loss aversion: Kahneman & Tversky), and each loss comes with a warning you have to acknowledge.
// Everything is recomputed from your data, so both devices agree, and the weights below can be refined over time.

const GROUND = {
  // gains
  show:     { pts: 10,  why: 'Showed up' },                 // ongoing/abstain mission, per day counted on time (late entries earn nothing)
  output:   { pts: 10,  why: 'Strong output day' },         // finish mission: output 4-5 in the evening log
  progress: { pts: 10,  why: 'Logged progress' },           // finish mission: moved the number that day
  word:     { pts: 5,   why: 'Kept your word' },
  ship:     { pts: 30,  why: 'Shipped' },
  declare:  { pts: 5,   why: 'Declared the truth' },        // stronghold: morning practice done
  moved:    { pts: 5,   why: 'Acted before ready' },        // stronghold: caught it and moved
  held:     { pts: 5,   why: 'Held a boundary' },           // New Me → Boundaries: at least one held that day
  sysRan:   { pts: 3,   why: 'A system ran' },              // systems.js
  sysMin:   { pts: 2,   why: 'A system ran (minimum)' },
  sysCaught:{ pts: 5,   why: 'Caught it' },
  sysReview:{ pts: 10,  why: 'Reviewed a system' },
  // losses
  porn:     { pts: -30, why: 'Porn' },
  broke:    { pts: -15, why: 'Broke your word' },
  nolog:    { pts: -10, why: 'Day not logged' },
  late:     { pts: -5,  why: 'Slept in' },
  scroll:   { pts: -10, why: 'Doomscrolled past your limit' },
  missShow: { pts: -15, why: 'Missed a show-up day' },      // per day short of your days-a-week
  slip:     { pts: -15, why: 'Broke the rule' },            // abstain mission: a missed day
  missShip: { pts: -40, why: 'Nothing shipped all week' },
  sysRanMe: { pts: -5,  why: 'A system ran you' },          // only without the capture note (systems.js)
};
// Approved 23 Dec (coach-2 Q2, Q3). Each is one switch.
const ONE_SLIP_ONE_COST = true;   // a slip Giving already charged costs no Ground (Ground just doesn't gain that day)
const LOSS_ONE_MISSION = true;    // a global loss lands on one mission (the main one), not on every mission at once
const LOSS_MODAL = false;         // no full-screen loss warning: a small card at the top of the next Log instead
const GIVING_TYPE = { porn: 'porn', broke: 'broke', nolog: 'nolog' };   // Ground loss → the Giving miss that already charged it
const givingCharged = (date, type) => !!type && Object.values((state.ledger && state.ledger.misses) || {}).some(m => m.date === date && m.type === type && !m.void);
const lossTarget = () => mainMission() || missions()[0] || null;
const PTS_PER_DAY = 10;   // a mission's 100% = its length in days × this

function groundStart() {
  if (!state.settings.groundStart) { state.settings.groundStart = today(); Storage.save(state); }
  return state.settings.groundStart;
}
const gTarget = p => isOngoing(p) ? mCount(p).target * PTS_PER_DAY : Math.max(1, daysBetween(p.start, p.lockUntil)) * PTS_PER_DAY;
const gExpected = p => p.kind === 'ongoing'
  ? Math.min(1, daysBetween(p.start, today()) / 7 * (p.perWeek || 5) / mCount(p).target)
  : p.kind === 'abstain' ? Math.min(1, daysBetween(p.start, today()) / mCount(p).target)
  : Math.min(1, Math.max(0, daysBetween(p.start, today()) / Math.max(1, daysBetween(p.start, p.lockUntil))));

// Events that hit every mission (your vices, your word, shipping, logging).
function globalEvents(from) {
  const t = today(), s = state.settings, out = [];
  const ev = (date, k, extra = {}) => {
    if (ONE_SLIP_ONE_COST && GROUND[k].pts < 0 && givingCharged(date, GIVING_TYPE[k])) return;
    out.push({ date, k, pts: GROUND[k].pts, why: GROUND[k].why, ...extra });
  };
  for (let d = from; d <= t; d = addDays(d, 1)) {
    const e = state.days[d];
    if (d < t && !isLogged(e)) ev(d, 'nolog');
    if (!e) continue;
    if (e.porn === 1) ev(d, 'porn');
    if (e.kept === 1) ev(d, 'word'); else if (e.kept === 0) ev(d, 'broke');
    if (shAmDone(e)) ev(d, 'declare');
    if ((e.shInt || []).some(x => x.moved === 1)) ev(d, 'moved');
    if ((e.bdReps || []).some(x => bdKind(x.kind)[2] === 1)) ev(d, 'held');
    const late = wakeLateMin(e, s); if (late != null && late > CFG.sleep.sleptInAfterMin) ev(d, 'late');
    if (e.scrollMin != null && s.scrollLimit && e.scrollMin > Number(s.scrollLimit)) ev(d, 'scroll');
  }
  for (const x of state.ships) if (x.shipped && x.shipped >= from) ev(x.shipped, 'ship', { note: x.what });
  try { sysGroundEvents(from, ev); } catch (e) { /* systems never block Ground */ }
  const shipFrom = s.shipStart && s.shipStart > from ? s.shipStart : from, done = shippedWeeks();
  for (let wk = weekStart(shipFrom); addDays(wk, 7) <= t; wk = addDays(wk, 7)) if (wk >= weekStart(from) && !done.has(wk)) ev(addDays(wk, 6), 'missShip');
  return out;
}

// Events for one mission only.
function missionEvents(p, from) {
  const t = today(), out = [];
  const ev = (date, k, n = 1) => out.push({ date, k, pts: GROUND[k].pts * n, why: GROUND[k].why + (n > 1 ? ` ×${n}` : ''), pid: p.id });
  if (isOngoing(p)) {
    // Day status from missions.js: check-ins, else the rule read off the Log. Late days count, but earn no Ground.
    const C = mCount(p), done = new Set(C.days.filter(x => x.s === 'done').map(x => x.d));
    for (const x of C.days) if (x.d >= from) {
      if (x.s === 'done' && !x.late) ev(x.d, 'show');
      if (x.s === 'missed' && p.kind === 'abstain') { const r = ruleOf(p); if (!(ONE_SLIP_ONE_COST && r && givingCharged(x.d, { drinks: 'drinks', cigs: 'cigs', porn: 'porn' }[r.key]))) ev(x.d, 'slip'); }
    }
    if (p.kind === 'ongoing') for (let wk = weekStart(from); addDays(wk, 7) <= t; wk = addDays(wk, 7)) {
      const a = wk < from ? from : wk, days = daysBetween(a, addDays(wk, 7));
      const need = Math.ceil((p.perWeek || 5) * days / 7), got = [...done].filter(d => d >= a && d < addDays(wk, 7)).length;
      if (got < need) ev(addDays(wk, 6), 'missShow', need - got);
    }
  } else {
    for (let d = from; d <= t; d = addDays(d, 1)) { const e = state.days[d]; if (e && e.output >= 4) ev(d, 'output'); }
    const days = new Set(((p.measure && p.measure.entries) || []).map(x => x.date).filter(d => d >= from));
    for (const d of days) ev(d, 'progress');
  }
  return out;
}

function ground(p) {
  const g0s = groundStart(), from = p.start > g0s ? p.start : g0s, target = gTarget(p);
  // What you'd already built before Ground existed counts as your starting point.
  const start = from === p.start ? 0 : Math.round(isOngoing(p) ? mCount(p).days.filter(x => x.d < from && x.s === 'done').length * PTS_PER_DAY
    : Math.min(1, daysBetween(p.start, from) / Math.max(1, daysBetween(p.start, p.lockUntil))) * target);
  const lt = lossTarget(), glob = globalEvents(from).filter(e => !LOSS_ONE_MISSION || e.pts >= 0 || !lt || lt.id === p.id);
  const events = [...glob, ...missionEvents(p, from)].sort((a, b) => a.date.localeCompare(b.date) || b.pts - a.pts);
  let pts = start;
  for (const e of events) { const before = pts; pts = Math.max(0, Math.min(target, pts + e.pts)); e.real = pts - before; }
  const t = today(), todayD = events.filter(e => e.date === t).reduce((a, e) => a + e.real, 0);
  const week = events.filter(e => e.date >= addDays(t, -6)).reduce((a, e) => a + e.real, 0);
  return { pts, target, pct: pts / target, expected: gExpected(p), todayD, week, events };
}

// ---------- Dashboard (Home) ----------
function groundDash() {
  const ms = missions();
  if (!ms.length) return '';
  const rows = ms.map(p => {
    const g = ground(p), behind = g.pct < g.expected - 0.03, lastLoss = [...g.events].reverse().find(e => e.pts < 0);
    return `<div class="grow ${behind ? 'behind' : ''}" data-act="bRoomGo" data-v="missions">
      <div class="row small"><span><b>${esc(p.name)}</b> <span class="dim">${p.type === 'main' ? 'Main' : 'Side'}</span>${isOngoing(p) ? showBtn(p) : ''}</span>
        <span><b>${Math.round(g.pct * 100)}%</b>${g.todayD ? ` <span class="${g.todayD > 0 ? 'up' : 'down'}">${g.todayD > 0 ? '▲' : '▼'}${Math.abs(g.todayD)}</span>` : ''}</span></div>
      <div class="gbar"><i style="--w:${g.pct * 100}%"></i><s style="left:${g.expected * 100}%" title="Where you should be"></s></div>
      <div class="dim small">${behind ? `<span class="down">Behind where you should be (${Math.round(g.expected * 100)}%)</span>` : `On or ahead of pace (${Math.round(g.expected * 100)}%)`}${lastLoss ? ` · last loss: ${esc(lastLoss.why.toLowerCase())}, ${relDay(lastLoss.date)}` : ''}</div>
    </div>`;
  }).join('');
  return `<div class="eyebrow">Ground <span class="dim">· earned by acting, lost by slipping</span></div>${rows}`;
}
const relDay = d => { const n = daysBetween(d, today()); return n === 0 ? 'today' : n === 1 ? 'yesterday' : n + ' days ago'; };

function groundLedger(p) {
  const g = ground(p), ev = g.events.filter(e => e.real !== 0).slice(-14).reverse();
  return `<div class="gbar"><i style="--w:${g.pct * 100}%"></i><s style="left:${g.expected * 100}%"></s></div>
    <div class="row small"><span>Ground <b>${Math.round(g.pct * 100)}%</b> <span class="dim">· should be ${Math.round(g.expected * 100)}%</span></span>
      <span class="${g.week >= 0 ? 'up' : 'down'}">${g.week >= 0 ? '+' : ''}${g.week} this week</span></div>
    ${ev.length ? `<details class="woop"><summary>Ledger</summary><ul class="ledger">${ev.map(e => `<li><span class="${e.real > 0 ? 'up' : 'down'}">${e.real > 0 ? '+' : ''}${e.real}</span> ${esc(e.why)} <span class="dim">· ${relDay(e.date)}</span></li>`).join('')}</ul></details>` : ''}`;
}

// ---------- The warning: every loss has to be looked at ----------
const lossKey = e => `${e.date}|${e.k}|${e.pid || 'all'}`;
function unseenLosses() {
  const acked = new Set(state.settings.groundAck || []), seen = new Map();
  for (const p of missions()) {
    const g = ground(p);
    for (const e of g.events) if (e.pts < 0 && e.date >= addDays(today(), -14) && !acked.has(lossKey(e))) {
      const k = lossKey(e), x = seen.get(k) || { ...e, hits: [] };
      x.hits.push({ name: p.name, lost: -e.pts, pct: g.pct }); seen.set(k, x);
    }
  }
  return [...seen.values()].sort((a, b) => a.date.localeCompare(b.date));
}

// The Log's quiet card (replaces the modal): what happened, then one next step.
function groundCard() {
  const L = unseenLosses();
  if (!L.length) return '';
  const next = L.some(e => e.k === 'nolog') ? 'Log today before 22:00.' : L.some(e => e.k === 'porn' || e.k === 'slip') ? 'Tonight: the phone leaves the bedroom.'
    : L.some(e => e.k === 'broke') ? "Make tomorrow's word smaller, and keep it." : 'Win the first hour tomorrow.';
  return `<div class="card losscard"><div class="eyebrow">Ground <span class="dim">· since you last looked</span></div>
    <ul class="ledger">${L.slice(-5).map(e => `<li><span class="down">${e.pts}</span> ${esc(e.why)} <span class="dim">· ${relDay(e.date)}${e.hits.length ? ' · ' + esc(e.hits.map(h => h.name).join(', ')) : ''}</span></li>`).join('')}</ul>
    <p><b>Next:</b> ${esc(next)}</p><button class="btn" data-act="groundAck">Got it</button></div>`;
}

function groundWarn() {
  if (!LOSS_MODAL) return;
  const old = document.querySelector('.gwarn'), L = unseenLosses();
  if (old && old.dataset.n === String(L.length)) return;             // already showing these
  if (old) old.remove();
  if (!L.length || document.activeElement && document.activeElement.matches('input, textarea')) return;
  const per = new Map();
  for (const e of L) for (const h of e.hits) { const x = per.get(h.name) || { lost: 0, pct: h.pct }; x.lost += h.lost; per.set(h.name, x); }
  const worst = Math.max(...[...per.values()].map(x => x.lost)), days = Math.max(1, Math.round(worst / PTS_PER_DAY));
  const when = d => { const n = daysBetween(d, today()); return n === 0 ? 'Today' : parseKey(d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' }); };
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  const dayWord = WORDS[days] || String(days);
  const cost = [...per.entries()].map(([n, x]) => {
    const m = missions().find(q => q.name === n), tg = m ? gTarget(m) : 1, before = Math.min(1, x.pct + x.lost / tg);
    return `<li><div class="gw-name">${esc(n)}</div>
      <div class="gw-bar"><i class="was" style="--w:${before * 100}%"></i><i style="--w:${x.pct * 100}%"></i></div>
      <div class="gw-pct">${Math.round(before * 100)}<span>→</span><b>${Math.round(x.pct * 100)}%</b></div></li>`;
  }).join('');
  const el = document.createElement('div');
  el.className = 'gwarn'; el.dataset.n = String(L.length);
  el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-label', 'You lost ground');
  el.innerHTML = `<div class="gw">
    <header class="gw-top"><span>Ground lost</span><span>${dayStamp(today())}</span></header>
    <div class="gw-lead">
      <h2 class="gw-head">You gave back <span class="tone">${dayWord} day${days === 1 ? '' : 's'} of work.</span></h2>
      <div class="gw-stat"><b>−${worst}</b><span>Ground</span></div>
    </div>
    <div class="gw-body">
      <section><div class="eyebrow">What happened</div>
        <ol class="gw-list">${L.map(e => `<li><span>${when(e.date)}</span><b>${esc(e.why)}</b><em>−${-e.pts}</em></li>`).join('')}</ol></section>
      <section><div class="eyebrow">What it cost</div><ol class="gw-cost">${cost}</ol></section>
    </div>
    <footer class="gw-foot"><p>The gap doesn't close by itself.</p><button class="btn primary" data-act="groundAck">I own it</button></footer>
  </div>`;
  document.body.appendChild(el);
  document.body.classList.add('gw-open');
  Sound.low();
}

Object.assign(ACTIONS, {
  groundAck: () => {
    const keep = (state.settings.groundAck || []).filter(k => k.slice(0, 10) >= addDays(today(), -30));
    state.settings.groundAck = [...new Set([...keep, ...unseenLosses().map(lossKey)])];
    save(); const el = document.querySelector('.gwarn'); if (el) el.remove(); document.body.classList.remove('gw-open'); render(false);
  },
  bRoomGo: b => { if (b.dataset.v === 'missions') return go('missions'); go('direction'); bOpen = b.dataset.v; render(false); },
});
