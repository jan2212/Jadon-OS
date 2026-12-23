// metrics.js: the metric registry (v3). What the Log renders, what the Dashboard measures.
// FIELDS (fields.js) is the seed: every built-in metric starts from its entry there. The registry adds what a metric
// means: its objective, whether higher or lower is better, its daily target, and whether it's private.
// Private metrics show only in the Log and on the Dashboard: never sent to Jarvis, never read aloud.
//
// Entry: { key, label, type, section, objective, builtIn, better, target, private, status, addedAt, lockUntil, paid }
//   status: 'active' | 'retired' (hidden from the Log, history kept)
//   target: { op: '<=' | '>=' | '==', v } daily, or { wk: n } (yes/no, n days a week).
//           `ref` instead of `v` reads the number from Settings, so the Dashboard follows your Settings.

const OBJECTIVES0 = [{ id: 'body', name: 'Body' }, { id: 'sleep', name: 'Sleep' }, { id: 'mind', name: 'Mind' },
  { id: 'spirit', name: 'Spirit' }, { id: 'exec', name: 'Execution' }];

// What each built-in means. [objective, better, target, private]
const METRIC_META = {
  bed:       ['sleep', 'low', { op: '<=', ref: 'bedTarget' }],
  wake:      ['sleep', 'low', { op: '<=', ref: 'wakeTarget' }],
  bible:     ['spirit', 'high', { op: '==', v: 1 }],
  bibleMin:  ['spirit', 'high', null],
  weight:    ['body', 'low', null],
  gym:       ['body', 'high', { wk: 4, ref: 'gymPerWeek' }],
  gymQ:      ['body', 'high', { op: '>=', v: 3 }],
  protein:   ['body', 'high', { op: '==', v: 1 }],
  dietQ:     ['body', 'high', { op: '>=', v: 4 }],
  scrollMin: ['mind', 'low', { op: '<=', ref: 'scrollLimit' }],
  readMin:   ['mind', 'high', { op: '>=', ref: 'readTarget' }],
  napMin:    ['sleep', 'low', { op: '<=', v: 0 }],
  drinks:    ['body', 'low', { op: '<=', v: 0 }],
  cigs:      ['body', 'low', { op: '<=', v: 0 }],
  llmMin:    ['exec', 'high', null],
  llmDid:    ['exec', null, null],
  porn:      ['spirit', 'low', { op: '==', v: 0 }, true],
  pornTime:  ['spirit', null, null, true],
  pornTags:  ['spirit', null, null, true],
  overthink: ['mind', 'low', { op: '<=', v: 2 }],
  stuck:     ['mind', null, null, true],
  spokeUp:   ['exec', 'high', { op: '==', v: 1 }],
  morale:    ['mind', 'high', { op: '>=', v: 4 }],
  output:    ['exec', 'high', { op: '>=', v: 4 }],
  note:      ['mind', null, null, true],
};
const MEASURABLE = new Set(['yesno', 'scale', 'number', 'time']);
const MAX_ACTIVE_METRICS = 20;   // Phase 4 enforces it for custom metrics

function seedMetric(f, at) {
  const [objective, better, target, priv] = METRIC_META[f.key] || ['mind', 'high', null, false];
  return { key: f.key, label: f.label, type: f.type, section: f.section, objective, builtIn: true, better, target: target ? { ...target } : null,
    private: !!priv, status: 'active', addedAt: at || today(), lockUntil: null, paid: 0 };
}
const seedMetrics = at => FIELDS.map(f => seedMetric(f, at));

// Registry → the shape FIELDS has, so the Log, CSV and analysis read it unchanged. Built-ins keep their showIf.
function fieldOf(m) {
  if (m.builtIn) { const f = FIELDS.find(x => x.key === m.key); if (f) return { ...f, label: m.label || f.label, section: m.section || f.section }; }
  return { key: m.key, label: m.label, type: m.type, section: m.section || 'evening', options: m.options, hint: m.hint, decimal: m.decimal };
}
const registry = () => (state && state.metrics && state.metrics.length ? state.metrics : seedMetrics());
const activeFields = () => registry().filter(m => m.status !== 'retired').map(fieldOf);
// Retired too: their history still exports and still counts as logged. Cached: isLogged runs it for every day.
let afCache = null, afOf = null, afN = -1;
const allFields = () => { const r = registry(); if (r !== afOf || r.length !== afN) { afCache = r.map(fieldOf); afOf = r; afN = r.length; } return afCache; };
const metricByKey = k => registry().find(m => m.key === k);
const objName = id => ((state.objectives || OBJECTIVES0).find(o => o.id === id) || {}).name || id;
const measurable = () => registry().filter(m => MEASURABLE.has(m.type));

// ---------- values ----------
const hm = s => { const [h, m] = String(s).split(':').map(Number); return h * 60 + m; };
// Time → minutes. Bedtimes after midnight count as late (00:30 → 24:30), so averages make sense.
function metricVal(m, e) {
  if (!e) return null;
  const v = e[m.key];
  if (v === undefined || v === null || v === '') return null;
  if (m.type === 'time') { const x = hm(v); return isNaN(x) ? null : (m.key === 'bed' && x < 12 * 60 ? x + 1440 : x); }
  const n = Number(v);
  return isNaN(n) ? null : n;
}
const r1m = n => Math.round(n * 10) / 10;
function fmtMetric(m, v, agg) {
  if (v == null || isNaN(v)) return '–';
  if (m.type === 'time') { const x = Math.round(v) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; }
  if (m.type === 'yesno' && !agg) return v ? '✓' : '–';
  return String(Number.isInteger(v) ? v : r1m(v));
}
function targetOf(m) {
  const t = m.target; if (!t) return null;
  const s = state.settings || {};
  let v = t.ref != null && s[t.ref] != null && s[t.ref] !== '' ? s[t.ref] : t.v;
  if (t.wk != null) return { wk: Number(t.ref != null && s[t.ref] ? s[t.ref] : t.wk) };
  if (m.type === 'time' && typeof v === 'string') v = metricVal(m, { [m.key]: v });
  return v == null ? null : { op: t.op, v: Number(v) };
}
function targetLabel(m) {
  const t = targetOf(m); if (!t) return '';
  if (t.wk != null) return `${t.wk}/wk`;
  if (m.type === 'yesno') return t.v ? 'yes' : 'no';
  return `${{ '<=': '≤', '>=': '≥', '==': '=', '<': '<', '>': '>' }[t.op]} ${fmtMetric(m, t.v, true)}`;
}
// true = kept, false = missed, null = not logged or no daily target
function hitOn(m, v) {
  if (v == null) return null;
  const t = targetOf(m); if (!t || t.wk != null) return null;
  return passes(v, t.op, t.v);
}
const passes = (v, op, x) => ({ '<=': v <= x, '>=': v >= x, '==': v == x, '<': v < x, '>': v > x })[op];

// The numbers for one metric, as of today. Yes/no metrics count "yes" days; the rest average the days logged.
function metricStats(m) {
  const t = today(), at = k => metricVal(m, state.days[k]);
  const span = (n, end = t) => lastN(n, end).map(at);
  const agg = vals => { const xs = vals.filter(v => v != null); if (!xs.length) return null; return m.type === 'yesno' ? xs.filter(Boolean).length : xs.reduce((a, b) => a + b, 0) / xs.length; };
  const d7 = span(7), p7 = span(7, addDays(t, -7)), d28 = span(28);
  const a7 = agg(d7), b7 = agg(p7), a28 = agg(d28);
  const tg = targetOf(m);
  let hit = null;
  if (tg && tg.wk != null) {
    const weeks = [0, 1, 2, 3].map(i => lastN(7, addDays(t, -7 * i)).map(at));
    const judged = weeks.filter(w => w.some(v => v != null));
    hit = judged.length ? judged.filter(w => w.filter(v => v === 1).length >= tg.wk).length / judged.length : null;
  } else if (tg) {
    const hs = d28.map(v => hitOn(m, v)).filter(x => x != null);
    hit = hs.length ? hs.filter(Boolean).length / hs.length : null;
  }
  const delta = a7 != null && b7 != null ? a7 - b7 : null;
  const good = delta == null || delta === 0 || !m.better ? null : (m.better === 'low') === (delta < 0);
  const strip = lastN(14).map(k => { const v = at(k); return { k, v, hit: hitOn(m, v) }; });
  return { today: at(t), a7, a28, b7, delta, good, hit, strip, n7: d7.filter(v => v != null).length };
}

// ---------- retire / restore (built-ins are free; custom metrics and their cost come in Phase 4) ----------
function logEvent(type, ref, data) {
  if (!state.events) state.events = [];
  state.events.push({ at: new Date().toISOString(), type, ref: ref || '', data: data || {} });
  if (state.events.length > 2000) state.events = state.events.slice(-2000);
}
// Why a metric can't be retired right now ('' = it can). Morale and output feed the day score and the coaches;
// the Giving miss rules read drinks, cigs, porn and gym while their lock runs; a mission's rule reads its metric.
function retireBlock(m) {
  if (['morale', 'output'].includes(m.key)) return `${m.label} feeds your day score. It stays.`;
  const s = state.settings;
  if (['drinks', 'cigs', 'porn', 'gym'].includes(m.key) && s.rulesUntil && s.rulesUntil >= today()) return `A locked Giving rule reads this until ${fmtDate(s.rulesUntil)}.`;
  const p = missions().find(q => (q.links || []).some(l => l.role === 'rule' && l.key === m.key));
  if (p) return `${p.name} counts its days from this.`;
  return '';
}
// Registered in stats.js (ACTIONS lives in game.js, which loads after this file).
const METRIC_ACTIONS = {
  metricRetire: b => {
    const m = state.metrics.find(x => x.key === b.dataset.k); if (!m) return;
    if (m.status === 'retired') { m.status = 'active'; logEvent('metric.restore', m.key); toast('Back in the Log', m.label); }
    else {
      const why = retireBlock(m); if (why) return toast('Can\'t retire it', why);
      if (!confirm(`Hide "${m.label}" from the Log? Its history stays on the Dashboard, and you can restore it here.`)) return;
      m.status = 'retired'; logEvent('metric.retire', m.key); toast('Retired', `${m.label} is off the Log. History kept.`);
    }
    save(); render(false);
  },
};
