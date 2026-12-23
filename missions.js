// missions.js: how a mission's days are counted (v3).
// Three kinds. Finish line: a number reached by a date. Ongoing: days you showed up, N a week. Abstain: every day
// the rule holds; one break is a missed day, not a reset.
// A day's status comes from a manual check-in if there is one, else from the mission's rule read off your Log
// (Dry Year: drinks ≤ 0), else it's open. Any past day can be filled in. After 72 hours it still counts, but it's
// marked late, drawn hollow, and earns no Ground. Missed → Done needs one line of why, kept in state.events.

const MKINDS = { finish: 'Finish line', ongoing: 'Ongoing', abstain: 'Abstain' };
const LATE_H = 72;
const OPS = ['<=', '>=', '==', '<', '>'], OPTXT = { '<=': '≤', '>=': '≥', '==': '=', '<': '<', '>': '>' };
const dayCounted = p => p.kind === 'ongoing' || p.kind === 'abstain';
const ruleOf = p => (p.links || []).find(l => l.role === 'rule');
// The last day a mission can count: the day it ended; else its date. Ongoing missions keep running past their review date.
const mUntil = p => p.status !== 'active' && p.end ? p.end : p.kind === 'ongoing' ? (p.lockUntil > today() ? p.lockUntil : today()) : p.lockUntil;
const ruleNum = r => { const m = metricByKey(r.key); return m && m.type === 'time' && typeof r.v === 'string' ? metricVal(m, { [m.key]: r.v }) : Number(r.v); };
const ruleVal = (r, e) => { const m = metricByKey(r.key); if (m) return metricVal(m, e); const v = e && e[r.key]; return v == null || v === '' ? null : Number(v); };
const ruleTxt = r => { const m = metricByKey(r.key); return `${m ? m.label : r.key} ${OPTXT[r.op] || r.op} ${m && m.type === 'yesno' ? (Number(r.v) ? 'yes' : 'no') : r.v}`; };

// Spec 4.4. 'none' outside the mission; otherwise 'done' | 'missed' | 'rest' | 'open'.
function missionDay(p, date) {
  if (date > today() || date < p.start || date > mUntil(p)) return 'none';
  const c = (p.checkins || {})[date];
  if (c && c.src === 'manual' && c.s) return c.s;          // a manual entry wins (s:null is a cleared entry)
  const rule = ruleOf(p);
  if (!rule) return c && c.s ? c.s : 'open';
  const v = ruleVal(rule, state.days[date]);
  if (v == null) return 'open';                            // not logged: fix it by logging that day
  return passes(v, rule.op, ruleNum(rule)) ? 'done' : 'missed';
}
// A day is "on time" until 72 hours after it ends.
const lateFrom = d => parseKey(addDays(d, 1)).getTime() + LATE_H * 3600e3;
function dayLate(p, date) {
  const c = (p.checkins || {})[date];
  if (c && c.src === 'manual' && c.s) return !!c.late;
  if (!ruleOf(p)) return false;
  const e = state.days[date];
  return !!(e && e.firstAt && Date.parse(e.firstAt) > lateFrom(date));   // the Log for that day was first filled 72h+ later
}

// Everything the card, Home, Ground and Jarvis need, worked out once per save.
let mMemo = new WeakMap();
const mFlush = () => { mMemo = new WeakMap(); };
function mCount(p) {
  if (mMemo.has(p)) return mMemo.get(p);
  const t = today(), u = mUntil(p), end = u < t ? u : t, wk = weekStart(t);
  const r = { days: [], counted: 0, late: 0, missed: 0, open: 0, rest: 0, week: 0, run: 0, best: 0, lastDone: '' };
  let cur = 0;
  for (let d = p.start; d <= end; d = addDays(d, 1)) {
    const s = missionDay(p, d), late = s === 'done' && dayLate(p, d);
    r.days.push({ d, s, late });
    if (s === 'done') { r.counted++; if (late) r.late++; if (d >= wk) r.week++; cur++; r.best = Math.max(r.best, cur); r.lastDone = d; }
    else if (s === 'missed') { r.missed++; cur = 0; }
    else if (s === 'rest') r.rest++;
    else if (s === 'open' && d < t) { r.open++; cur = 0; }   // today still open doesn't break the run
  }
  r.run = cur;
  r.day = daysBetween(p.start, t) + 1;
  r.target = Math.max(1, Number(p.target) || (p.kind === 'abstain' ? daysBetween(p.start, p.lockUntil) + 1 : Number(p.showTarget) || 200));
  r.p = Math.min(1, r.counted / r.target);
  r.weekOf = p.kind === 'abstain' ? daysBetween(wk, t) + 1 : (p.perWeek || 5);
  mMemo.set(p, r);
  return r;
}

// Set one day by hand. Returns '' on success, or the reason it was refused.
function setCheckin(p, d, s, why = '') {
  const t = today();
  if (d > t) return 'Future days can\'t be set.';
  if (d < p.start) return 'That day is before the mission started.';
  if (s === 'rest' && p.kind !== 'ongoing') return 'Rest days are for ongoing missions only.';
  const prev = missionDay(p, d), c0 = (p.checkins || {})[d];
  why = String(why || '').trim();
  if (prev === 'missed' && s === 'done' && !why) return 'Missed → Done needs one line of why.';
  const at = new Date().toISOString(), late = Date.now() > lateFrom(d);
  p.checkins = p.checkins || {};
  p.checkins[d] = s ? { s, src: 'manual', at, late: c0 && c0.s === s ? !!c0.late : late, why }
    : { s: null, src: 'manual', at, late: false, why: '' };   // cleared, kept as a marker so the other device clears it too
  logEvent('checkin', p.id, { date: d, from: prev, to: s || 'clear', late, why });
  mFlush();
  return '';
}

// ---------- The card body for ongoing and abstain missions ----------
let mPick = null;                 // { id, d }: the day picker open on a card
const MON = d => (parseKey(d).getDay() + 6) % 7;   // Monday = 0
const stateTxt = { done: 'done', missed: 'missed', rest: 'rest', open: 'open', none: '' };

function yearGrid(p) {
  const t = today(), end = mUntil(p) > t ? mUntil(p) : t;
  let start = p.start;
  const last = p.kind === 'ongoing' ? end : (p.lockUntil > end ? p.lockUntil : end);
  if (daysBetween(start, last) > 370) start = addDays(last, -370);
  const pad = MON(start), cols = Math.ceil((pad + daysBetween(start, last) + 1) / 7);
  let cells = '<i class="yc pad"></i>'.repeat(pad), months = '';
  for (let d = start; d <= last; d = addDays(d, 1)) {
    if (d.slice(8) === '01' || (d === start && Number(d.slice(8)) <= 14)) {
      const col = Math.floor((pad + daysBetween(start, d)) / 7);
      months += `<span style="--col:${col}">${parseKey(d).toLocaleDateString(undefined, { month: 'short' })}</span>`;
    }
    if (d > t || d > mUntil(p)) { cells += `<i class="yc fut"></i>`; continue; }
    const s = missionDay(p, d), late = s === 'done' && dayLate(p, d), sel = mPick && mPick.id === p.id && mPick.d === d;
    cells += `<button class="yc ${s} ${late ? 'lateday' : ''} ${d === t ? 'now' : ''} ${sel ? 'sel' : ''}" data-act="mDay" data-id="${p.id}" data-d="${d}" aria-label="${esc(fmtDate(d))}: ${late ? 'late, ' : ''}${stateTxt[s]}"></button>`;
  }
  return `<div class="yscroll"><div class="ywrap" style="--cols:${cols}"><div class="ymon">${months}</div><div class="ygrid">${cells}</div></div></div>`;
}

// The last 7 days, big enough to tap: the quick way to fill a day you forgot.
function weekStrip(p) {
  const t = today();
  return `<div class="mweek">${lastN(7).map(d => {
    if (d < p.start) return `<span class="mwd pre"><i>${parseKey(d).toLocaleDateString(undefined, { weekday: 'narrow' })}</i><b>${Number(d.slice(8))}</b></span>`;
    const s = missionDay(p, d), late = s === 'done' && dayLate(p, d), sel = mPick && mPick.id === p.id && mPick.d === d;
    return `<button class="mwd ${s} ${late ? 'lateday' : ''} ${d === t ? 'now' : ''} ${sel ? 'sel' : ''}" data-act="mDay" data-id="${p.id}" data-d="${d}" aria-label="${esc(fmtDate(d))}: ${stateTxt[s]}">
      <i>${d === t ? 'Today' : parseKey(d).toLocaleDateString(undefined, { weekday: 'narrow' })}</i><b>${Number(d.slice(8))}</b><em>${s === 'done' ? '✓' : s === 'missed' ? '×' : s === 'rest' ? '–' : ''}</em></button>`;
  }).join('')}</div>`;
}

function dayPicker(p) {
  if (!mPick || mPick.id !== p.id) return '';
  const d = mPick.d, s = missionDay(p, d), late = Date.now() > lateFrom(d);
  const opts = [['done', 'Done'], ['missed', 'Missed'], ...(p.kind === 'ongoing' ? [['rest', 'Rest']] : []), ['', 'Clear']];
  return `<div class="mpick" role="group" aria-label="Set ${esc(fmtDate(d))}">
    <div class="row small"><b>${esc(fmtDate(d))}</b><span class="dim">now ${stateTxt[s]}${late ? ' · late entry: counts, no Ground' : ''}</span></div>
    ${s === 'missed' ? `<label class="small">Changing a miss? One line of why<input id="m-why" type="text" placeholder="What really happened that day"></label>` : ''}
    <div class="mpopts">${opts.map(([v, l]) => `<button class="btn ${v === s || (!v && s === 'open') ? 'on' : ''} ${v === 'done' ? 'primary' : ''}" data-act="mSet" data-id="${p.id}" data-s="${v}">${l}</button>`).join('')}
      <button class="link" data-act="mPickX">Close</button></div>
  </div>`;
}

// Specific: did I work on this? Systemic: is my base supporting it? (spec 4.3)
const sysKeys = p => {
  const own = (p.links || []).filter(l => l.role === 'systemic').map(l => l.key);
  const rule = ruleOf(p), keys = own.length ? own : registry().filter(m => (p.objectives || []).includes(m.objective) && m.better && !m.private && MEASURABLE.has(m.type)).map(m => m.key);
  return keys.filter(k => !rule || k !== rule.key).map(metricByKey).filter(m => m && !m.private && m.status !== 'retired').slice(0, 4);
};
function sysRead(m, days) {
  const vs = days.map(d => metricVal(m, state.days[d])).filter(v => v != null);
  if (!vs.length) return null;
  return m.type === 'yesno' ? vs.filter(Boolean).length / days.length * 7 : vs.reduce((a, b) => a + b, 0) / vs.length;
}
function systemicPanel(p) {
  const ms = sysKeys(p);
  if (!ms.length) return { html: `<p class="dim small">Link an objective (Edit) to watch the base that feeds this.</p>`, score: 0 };
  const before = lastN(14, addDays(p.start, -1)), now = lastN(7);
  let score = 0;
  const rows = ms.map(m => {
    const a = sysRead(m, now), b = sysRead(m, before), dlt = a != null && b != null ? a - b : null;
    const good = dlt == null || Math.abs(dlt) < 0.05 ? null : (m.better === 'low') === (dlt < 0);
    if (good != null) score += good ? 1 : -1;
    const unit = m.type === 'yesno' ? '/wk' : m.key === 'weight' ? ' kg' : /Min$/.test(m.key) ? ' min' : '';
    return `<div class="msys"><span>${esc(m.label)}</span><b>${a == null ? '–' : fmtMetric(m, a, true) + unit}</b>${dlt == null ? `<em class="dim">${b == null ? 'no baseline' : ''}</em>`
      : `<em class="${good == null ? 'dim' : good ? 'up' : 'down'}">${dlt > 0 ? '▲' : dlt < 0 ? '▼' : ''} ${m.type === 'time' ? Math.round(Math.abs(dlt)) + 'm' : r1m(Math.abs(dlt))}</em>`}</div>`;
  }).join('');
  return { html: rows, score };
}
function missionPanels(p, C) {
  const sys = systemicPanel(p), acts = (state.actions || []).filter(a => a.missionId === p.id).length;
  const ships = (state.ships || []).filter(x => x.missionId === p.id && x.shipped).length;
  const specRate = C.week / Math.max(1, C.weekOf);
  const read = specRate >= .7 && sys.score < 0 ? 'Specific is high and the base is slipping: you\'re forcing it.'
    : specRate < .4 && sys.score > 0 ? 'The base is healthy and the mission is flat: you\'re fit but not building.' : '';
  return `<div class="mpanels">
    <div class="mpanel"><div class="eyebrow">Specific</div>
      <p><b>${C.counted}</b> days counted${C.late ? ` <span class="dim">(${C.late} late)</span>` : ''}</p>
      <p>This week <b>${C.week}</b>/${C.weekOf}${p.kind === 'ongoing' ? '' : ' days so far'}</p>
      <p class="dim small">Best run ${C.best}${ships || acts ? ` · ${ships} ships · ${acts} actions` : ''}</p></div>
    <div class="mpanel"><div class="eyebrow">Systemic <span class="dim">· vs 14 days before start</span></div>${sys.html}</div>
  </div>${read ? `<p class="mread small">${read}</p>` : ''}`;
}

function mBody(p) {
  const C = mCount(p), rule = ruleOf(p), t = today();
  const line = [`day ${C.day}`, `run ${C.run}`, `missed ${C.missed}`, `open ${C.open}`, ...(C.rest ? [`rest ${C.rest}`] : [])].join(' · ');
  return `<div class="mcount">${dm(`${C.counted}/${C.target}`, 'mbig')}<span class="dim small">${p.kind === 'abstain' ? 'days the rule held' : 'days shown up'}</span></div>
    <div class="tail ticks"><i style="--w:${C.p * 100}%"></i><s style="left:25%"></s><s style="left:50%"></s><s style="left:75%"></s></div>
    <p class="mline small">${line}</p>
    <p class="dim small">${fmtDate(p.start)} – ${p.kind === 'ongoing' ? 'ongoing' : fmtDate(p.lockUntil)} · ${rule ? `rule: ${esc(ruleTxt(rule))} <span class="dim">(from your Log)</span>` : 'manual check-ins'}${p.kind === 'ongoing' ? ` · ${p.perWeek || 5} a week` : ''}</p>
    ${weekStrip(p)}
    ${yearGrid(p)}
    <div class="ylegend small"><span><i class="yc done"></i>done</span><span><i class="yc missed"></i>missed</span><span><i class="yc done lateday"></i>late entry</span><span><i class="yc open"></i>open${rule ? ' (tap to log)' : ' (tap to fill)'}</span>${p.kind === 'ongoing' ? '<span><i class="yc rest"></i>rest</span>' : ''}</div>
    ${dayPicker(p)}
    ${missionPanels(p, C)}`;
}

// Today's button for a day-counted mission (card, Home). Rule missions are filled from the Log.
function todayBtn(p, small) {
  const t = today(), s = missionDay(p, t), rule = ruleOf(p);
  if (small) return rule ? `<button class="mshow ${s === 'done' ? 'on' : s === 'missed' ? 'bad' : ''}" data-act="mDay" data-id="${p.id}" data-d="${t}" aria-label="Today: ${stateTxt[s]}. Open the Log">${s === 'done' ? '✓' : s === 'missed' ? '×' : '·'}</button>`
    : `<button class="mshow ${s === 'done' ? 'on' : ''}" data-act="mShow" data-id="${p.id}" aria-label="${s === 'done' ? 'Undo: done today' : 'Mark today done'}">${s === 'done' ? '✓' : '+'}</button>`;
  if (rule) return `<button class="btn ${s === 'open' ? 'primary' : ''}" data-act="mDay" data-id="${p.id}" data-d="${t}">${s === 'done' ? '✓ Held today · open the Log' : s === 'missed' ? 'Missed today · open the Log' : 'Log today'}</button>`;
  return `<button class="btn ${s === 'done' ? '' : 'primary'}" data-act="mShow" data-id="${p.id}">${s === 'done' ? (p.kind === 'abstain' ? '✓ Held today' : '✓ Showed up today') : p.kind === 'abstain' ? 'I held it today' : 'I showed up today'}</button>`;
}

// ---------- v3 conversion: "Count this from your Log?" (spec 4.7), one time per ongoing mission ----------
const convPending = () => missions().filter(p => p.kind === 'ongoing' && !p.asked && !ruleOf(p));
const ruleMetrics = () => registry().filter(m => MEASURABLE.has(m.type) && !m.private && m.status !== 'retired');
function convGuess(p) {
  const n = (p.name + ' ' + (p.first || '')).toLowerCase();
  if (/dry|drink|alcohol|sober|booze/.test(n)) return { key: 'drinks', op: '<=', v: '0', kind: 'abstain' };
  if (/smok|cig|nicotine/.test(n)) return { key: 'cigs', op: '<=', v: '0', kind: 'abstain' };
  if (/llm|model|build|code|ai\b/.test(n)) return { key: 'llmMin', op: '>=', v: '45', kind: 'ongoing' };
  if (/gym|train|body|lift/.test(n)) return { key: 'gym', op: '==', v: '1', kind: 'ongoing' };
  if (/read|book/.test(n)) return { key: 'readMin', op: '>=', v: String(state.settings.readTarget || 20), kind: 'ongoing' };
  return { key: '', op: '>=', v: '', kind: 'ongoing' };
}
let convDraft = {};
const ruleSelect = (attr, key) => `<select ${attr}><option value="">No metric: I'll check in by hand</option>${ruleMetrics().map(m => `<option value="${m.key}" ${m.key === key ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}</select>`;
const opSelect = (attr, op) => `<select ${attr}>${OPS.map(o => `<option value="${o}" ${o === op ? 'selected' : ''}>${OPTXT[o]}</option>`).join('')}</select>`;
function convCard(p) {
  const g = convDraft[p.id] || (convDraft[p.id] = convGuess(p)), C = mCount(p);
  return `<div class="card icard mconv">
    ${ihead(1, 'Count this from your Log?', pill('once', 'live'))}
    <p><b>${esc(p.name)}</b> counts taps: ${C.counted} so far. Miss a tap and the day is lost, even when you did the work. Your Log already knows.</p>
    <div class="mrule">${ruleSelect(`data-cv="key" data-id="${p.id}"`, g.key)}${opSelect(`data-cv="op" data-id="${p.id}"`, g.op)}<input data-cv="v" data-id="${p.id}" type="number" inputmode="decimal" value="${esc(g.v)}" aria-label="Value"></div>
    <div class="seg">${[['abstain', 'Every day (abstain)'], ['ongoing', `${p.perWeek || 5} days a week`]].map(([v, l]) => `<button class="${g.kind === v ? 'on' : ''}" data-act="mConvKind" data-id="${p.id}" data-v="${v}">${l}</button>`).join('')}</div>
    <p class="dim small">Your ${C.counted} tapped days stay counted. Days you logged fill in by themselves; gaps show open so you can fill them.</p>
    <div class="row"><button class="btn primary" data-act="mConv" data-id="${p.id}">Count it from my Log</button><button class="btn" data-act="mConvNo" data-id="${p.id}">Keep checking in by hand</button></div>
  </div>`;
}
const convRead = id => document.querySelectorAll(`[data-cv][data-id="${id}"]`).forEach(el => { convDraft[id][el.dataset.cv] = el.value; });

// ---------- Mission form extras (rule, target, objectives, systemic) ----------
function mFormExtra(d) {
  const counted = d.kind === 'ongoing' || d.kind === 'abstain';
  const objs = (state.objectives || OBJECTIVES0).map(o => `<button class="chip ${(d.objectives || []).includes(o.id) ? 'sel' : ''}" data-act="mObj" data-v="${o.id}">${esc(o.name)}</button>`).join('');
  const sugg = registry().filter(m => (d.objectives || []).includes(m.objective) && m.better && !m.private && MEASURABLE.has(m.type) && m.status !== 'retired' && m.key !== d.ruleKey);
  return `${counted ? `<div class="flabel">Rule ${d.kind === 'abstain' ? '(what has to hold every day)' : '(what counts as showing up)'}</div>
    <div class="mrule">${ruleSelect('data-g="ruleKey"', d.ruleKey)}${opSelect('data-g="ruleOp"', d.ruleOp)}<input data-g="ruleV" type="number" inputmode="decimal" value="${esc(d.ruleV)}" aria-label="Value" placeholder="0"></div>
    <p class="dim small">${d.ruleKey ? 'The mission reads this from your Log each day. You never have to tap it.' : 'No metric fits? Leave it, and check in by hand.'}</p>
    <div class="grid3" style="grid-template-columns:1fr 1fr"><label>Days to count<input data-g="dTarget" type="number" inputmode="numeric" value="${esc(d.dTarget)}" placeholder="${d.kind === 'abstain' && d.until ? daysBetween(today(), d.until) + 1 : '200'}"></label>
    ${d.kind === 'ongoing' ? `<label>Days a week<input data-g="perWeek" type="number" inputmode="numeric" value="${esc(d.perWeek)}" placeholder="5"></label>` : ''}</div>` : ''}
    <div class="flabel">Objectives <span class="dim">(0 to 2)</span></div><div class="ctl">${objs}</div>
    ${sugg.length ? `<div class="flabel">Watch on this mission <span class="dim">(systemic: they don't decide the day)</span></div>
      <div class="ctl">${sugg.map(m => `<button class="chip ${(d.sys || []).includes(m.key) ? 'sel' : ''}" data-act="mSys" data-v="${m.key}">${esc(m.label)}</button>`).join('')}</div>` : ''}`;
}
// What the form saves into links/objectives/target.
function mFormLinks(d) {
  const links = [];
  if ((d.kind === 'ongoing' || d.kind === 'abstain') && d.ruleKey) links.push({ key: d.ruleKey, role: 'rule', op: d.ruleOp || '<=', v: d.ruleV === '' ? 0 : Number(d.ruleV) });
  for (const k of d.sys || []) if (k !== d.ruleKey) links.push({ key: k, role: 'systemic' });
  return links;
}

// ---------- handlers ----------
const mById = id => state.projects.find(x => x.id === id);
function mToast(p, s) {
  const C = mCount(p);
  if (s !== 'done') return Sound.tap();
  if (C.counted === C.target) { Sound.unlock(); toast(`${C.target} days · ${p.name}`, 'You hit the mark. It doesn\'t end here: set a new one under Edit.', 'gold'); }
  else if (C.counted % 25 === 0) { Sound.complete(); toast(`${C.counted} days`, p.name); }
  else Sound.kept();
}
Object.assign(ACTIONS, {
  // Today's tap. Rule missions are filled from the Log instead.
  mShow: b => {
    const p = mById(b.dataset.id), t = today();
    if (ruleOf(p)) { curDate = t; return go('log'); }
    const s = missionDay(p, t) === 'done' ? '' : 'done';
    setCheckin(p, t, s); save(); mToast(p, s); render(false);
  },
  mDay: b => {
    const p = mById(b.dataset.id), d = b.dataset.d;
    if (d > today()) return;
    if (ruleOf(p) && !((p.checkins || {})[d] || {}).s) {   // rule-driven: the Log is where the day is decided
      curDate = d; go('log');
      return toast(fmtDate(d), `Log ${metricByKey(ruleOf(p).key) ? metricByKey(ruleOf(p).key).label.toLowerCase() : 'it'} for this day and ${p.name} fills itself.`);
    }
    mPick = mPick && mPick.id === p.id && mPick.d === d ? null : { id: p.id, d };
    if (view !== 'missions') go('missions');
    render(false);
  },
  mPickX: () => { mPick = null; render(false); },
  mSet: b => {
    const p = mById(b.dataset.id), s = b.dataset.s || '', why = ($('#m-why') || {}).value || '';
    const err = setCheckin(p, mPick.d, s, why);
    if (err) { if ($('#m-why')) $('#m-why').focus(); return toast('Not saved', err); }
    const late = s && Date.now() > lateFrom(mPick.d);
    mPick = null; save(); mToast(p, s);
    if (late) toast('Counted, marked late', 'Filled after 72 hours: it counts, but earns no Ground.');
    render(false);
  },
  mConvKind: b => { convRead(b.dataset.id); convDraft[b.dataset.id].kind = b.dataset.v; render(false); },
  mConv: b => {
    const p = mById(b.dataset.id); convRead(p.id);
    const g = convDraft[p.id];
    if (!g.key) return toast('Pick a metric', 'Or keep checking in by hand.');
    if (g.v === '' || isNaN(Number(g.v))) return toast('Set a value', 'For example drinks ≤ 0.');
    p.links = [...(p.links || []).filter(l => l.role !== 'rule'), { key: g.key, role: 'rule', op: g.op, v: Number(g.v) }];
    if (g.kind === 'abstain') { p.kind = 'abstain'; p.target = Math.max(mCount(p).counted, daysBetween(p.start, p.lockUntil) + 1); }
    p.asked = true; logEvent('mission.convert', p.id, { rule: p.links.find(l => l.role === 'rule'), kind: p.kind });
    mFlush(); save(); Sound.complete();
    toast('Counting from your Log', `${p.name}: ${ruleTxt(ruleOf(p))}. ${mCount(p).counted} days counted.`); render(false);
  },
  mConvNo: b => { const p = mById(b.dataset.id); p.asked = true; logEvent('mission.convert', p.id, { kept: 'manual' }); save(); render(false); },
  mObj: b => {
    readMissionForm(); const o = bDraft.objectives || (bDraft.objectives = []), v = b.dataset.v;
    if (o.includes(v)) bDraft.objectives = o.filter(x => x !== v);
    else if (o.length >= 2) return toast('Two at most', 'A mission that serves everything serves nothing.');
    else o.push(v);
    bRender();
  },
  mSys: b => { readMissionForm(); const s = bDraft.sys || (bDraft.sys = []), v = b.dataset.v; bDraft.sys = s.includes(v) ? s.filter(x => x !== v) : [...s, v]; bRender(); },
});

// Keep the year grids scrolled to today on narrow screens.
function mAfterRender(root) {
  root.querySelectorAll('.yscroll').forEach(el => { const n = el.querySelector('.now') || el.querySelector('.yc:not(.fut):last-of-type'); if (n && el.scrollWidth > el.clientWidth) el.scrollLeft = Math.max(0, n.offsetLeft - el.clientWidth * .7); });
}

// v3: Missions is its own screen (main + sides, then Ship). Direction keeps vision and identity.
function viewMissions() {
  const main = mainMission(), sides = sideMissions();
  return `<section class="bookhead">
    ${watermark('MISSIONS')}
    <div class="eyebrow">Missions <span class="dim">· ${main ? 1 : 0} main · ${sides.length} side</span></div>
    <h1 class="btitle">The vehicle. <span>Not the vision.</span></h1>
  </section>
  ${ROOMS.missions.view(becomeData())}
  ${shipRoom()}`;
}
