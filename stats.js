// stats.js: the dashboard. Every number is computed from your log. Nothing is invented.

function viewStats() {
  const s = state.settings, t = today();
  const todayS = dayScore(state.days[t], s);
  const w7 = avg(lastN(7).map(k => (dayScore(state.days[k], s) || {}).pct));
  const p7 = avg(lastN(7, addDays(t, -7)).map(k => (dayScore(state.days[k], s) || {}).pct));
  const d7 = w7 != null && p7 != null ? Math.round((w7 - p7) * 100) : null;
  const logged = Object.values(state.days).filter(isLogged).length;
  const clean = currentStreak('clean');
  const c = gameContext();
  const unlocked = ACHIEVEMENTS.filter(a => state.unlocked[a.id]).length;

  const kpis = `
  <div class="kpis">
    <div class="kpi">${dring(todayS ? todayS.pct : 0, `<div>${dm(todayS ? String(Math.round(todayS.pct * 100)) : '--')}<small>${todayS ? `${todayS.kept}/${todayS.of}` : 'today'}</small></div>`, todayS && todayS.pct < 0.4 ? 'bad' : '')}<span>Today</span></div>
    <div class="kpi">${dm(w7 == null ? '--' : Math.round(w7 * 100) + '%')}<span>7-day standard</span>
      ${d7 == null ? '' : `<em class="${d7 >= 0 ? 'up' : 'down'}">${d7 >= 0 ? '▲' : '▼'} ${Math.abs(d7)} pts</em>`}</div>
    <div class="kpi">${dm(String(clean))}<span>Porn-free days</span><em class="dim">best ${c.best.clean}</em></div>
    <div class="kpi">${dm(String(logged))}<span>Days logged</span></div>
  </div>`;
  // v3: the Dashboard is never locked. The numbers are the truth, and the truth is always open. (The Library keeps its lock.)
  if (dashMetric && metricByKey(dashMetric)) return metricPage(metricByKey(dashMetric));
  return kpis + metricsOverview() + sysDash() + givingSection() + `

  <div><h2 class="section">Standard kept · 7-day rolling <span class="dim">· 90 days</span></h2>
  <div class="card">${lineChart(rollingScores(90))}</div></div>

  <div><h2 class="section">Every day <span class="dim">· 18 weeks</span></h2>
  <div class="card">${heatmap(18)}</div></div>

  <div><h2 class="section">Standards <span class="dim">· 28 days · streak · best</span></h2>
  <div class="card stdlist">${STANDARDS.map(st => {
    const r = stdRate(st.key, lastN(28)), cur = currentStreak(st.key), twice = missedTwice(st.key);
    return `<div class="std ${twice ? 'warn' : ''}">
      <div class="row"><span>${st.label}</span><span class="dim">${r ? pctTxt(r.pct) : '–'} · ${st.daily === false ? `${(stdRate(st.key, lastN(7)) || {}).kept || 0}/wk` : `streak ${cur}`} · ${c.best[st.key]}</span></div>
      <div class="gbar"><i style="--w:${r ? r.pct * 100 : 0}%" class="${r && r.pct >= st.ideal ? 'full' : ''}"></i><s style="left:${st.ideal * 100}%"></s></div>
      ${twice ? `<div class="nmt">Missed twice. Not a verdict. A signal: win it today.</div>` : ''}</div>`;
  }).join('')}</div></div>

  <div><h2 class="section">Achievements <span class="dim">· ${unlocked}/${ACHIEVEMENTS.length}</span></h2>
  <div class="ach">${ACHIEVEMENTS.map(a => `<div class="badge ${state.unlocked[a.id] ? 'got' : ''}">
    <div class="bmark">${state.unlocked[a.id] ? '✦' : '·'}</div><b>${a.name}</b><span>${a.desc}</span>
    ${state.unlocked[a.id] ? `<em>${fmtDate(state.unlocked[a.id])}</em>` : ''}</div>`).join('')}</div>
  <p class="caveat">Every badge unlocks from real logged actions. None can be bought, faked or farmed.</p></div>

  ${viewReview()}

  ${regulationSummary()}`;
}

function lineChart(pts) {
  const w = 300, h = 90, n = pts.length;
  const xy = pts.map((p, i) => p.v == null ? null : [i / (n - 1) * w, h - 4 - p.v * (h - 8)]);
  const segs = []; let cur = [];
  xy.forEach(p => { if (p) cur.push(p); else if (cur.length) { segs.push(cur); cur = []; } });
  if (cur.length) segs.push(cur);
  const last = [...xy].reverse().find(Boolean);
  const y80 = h - 4 - 0.8 * (h - 8);
  if (!segs.length) return '<p class="muted">Log a few days and your line appears here.</p>';
  const lastV = [...pts].reverse().find(p => p.v != null).v;
  return `<div class="row"><span class="dim small">dashed = 80% standard</span><span><b>${pctTxt(lastV)}</b> <span class="dim small">now</span></span></div>
  <svg class="line" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
    <line class="ref" x1="0" x2="${w}" y1="${y80}" y2="${y80}"/>
    ${segs.map(sg => `<path class="area" d="M${sg[0][0]},${h} ${sg.map(p => `L${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')} L${sg[sg.length - 1][0]},${h}Z"/>
      <polyline pathLength="1" points="${sg.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}"/>`).join('')}
    ${last ? `<circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3.5"/>` : ''}
  </svg>`;
}

function heatmap(weeks) {
  const s = state.settings, t = today();
  const end = addDays(weekStart(t), 6), start = addDays(end, -(weeks * 7) + 1);
  const cells = [];
  for (let i = 0; i < weeks * 7; i++) {
    const k = addDays(start, i), sc = k > t ? null : dayScore(state.days[k], s);
    const lvl = sc == null ? 0 : sc.pct >= 0.9 ? 4 : sc.pct >= 0.7 ? 3 : sc.pct >= 0.4 ? 2 : 1;
    cells.push(`<i class="h${lvl} ${k === t ? 'now' : ''} ${k > t ? 'fut' : ''}" style="--d:${i * 6}ms" title="${k}${sc ? ' · ' + pctTxt(sc.pct) : ''}"></i>`);
  }
  return `<div class="heat" style="grid-template-columns:repeat(${weeks},1fr)">${cells.join('')}</div>
    <div class="row small dim" style="margin-top:8px"><span>${fmtDate(start)}</span><span class="legend">less <i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i> more</span></div>`;
}

function regulationSummary() {
  const R = state.regulate;
  if (!R.length) return '';
  const done = R.filter(r => r.after != null && r.before != null);
  const drop = avg(done.map(r => r.before - r.after));
  const tally = {}; R.forEach(r => { tally[r.emotion] = (tally[r.emotion] || 0) + 1; });
  const top = Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 4);
  return `<div><h2 class="section">Regulation</h2><div class="card">
    <div class="row"><span>${R.length} check-ins</span><span>avg drop <b>${r1(drop)}</b> <span class="dim">/10</span></span></div>
    <p class="dim small">Most often: ${top.map(([k, n]) => `${esc(k)} (${n})`).join(', ')}</p></div></div>`;
}



// ================= Metrics (v3) =================
// Every metric in the registry, grouped by objective: today, 7 days, 28 days, the change on last week, the target,
// how often you hit it, and the last 14 days as numbers. Private metrics live here and in the Log, nowhere else.
let dashObj = '', dashMis = '', dashMetric = null, dashPage = 0;
const TREND = new Set(['weight']);   // judge the trend, not the mirror: the 7-day average is the headline
const WD = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const dashMetrics = () => registry().filter(m => MEASURABLE.has(m.type) && m.status !== 'retired');
function misKeys(p) {
  const ks = new Set((p.links || []).map(l => l.key));
  registry().filter(m => (p.objectives || []).includes(m.objective)).forEach(m => ks.add(m.key));
  return ks;
}
const aggTxt = (m, v, n = 7) => v == null ? '–' : m.type === 'yesno' ? `${v}/${n}` : fmtMetric(m, v, true);
// Times stack hours over minutes so they fit a phone-width cell.
const stripVal = (m, v) => v == null ? '·' : m.type === 'time' ? fmtMetric(m, v).split(':').map(x => `<b>${x}</b>`).join('') : esc(fmtMetric(m, v));
function deltaTxt(m, S) {
  if (S.delta == null) return '<span class="dim">–</span>';
  const d = S.delta, n = m.type === 'time' ? Math.round(Math.abs(d)) + 'm' : r1m(Math.abs(d));
  return `<span class="${S.good == null ? 'dim' : S.good ? 'up' : 'down'}">${d > 0 ? '▲' : d < 0 ? '▼' : '='} ${d === 0 ? '' : n}</span>`;
}
function stripHTML(m, S) {
  return `<div class="mstrip" aria-label="Last 14 days">${S.strip.map(x => `<span class="${x.hit === true ? 'ok' : x.hit === false ? 'bad' : ''} ${x.k === today() ? 'now' : ''}" title="${esc(fmtDate(x.k))}"><i>${parseKey(x.k).toLocaleDateString(undefined, { weekday: 'narrow' })}</i>${stripVal(m, x.v)}</span>`).join('')}</div>`;
}
function metricRow(m) {
  const S = metricStats(m), trend = TREND.has(m.key);
  return `<button class="mrow" data-act="dashOpen" data-k="${m.key}">
    <span class="mr-name">${esc(m.label)}${m.private ? ' <span class="dim small">private</span>' : ''}</span>
    <span class="mr-c mr-today ${trend ? 'dimv' : ''}" data-l="Today">${trend ? esc(fmtMetric(m, S.today)) : `<b>${esc(fmtMetric(m, S.today))}</b>`}</span>
    <span class="mr-c ${trend ? 'trend' : ''}" data-l="${trend ? '7d avg' : '7d'}">${trend ? `<b>${aggTxt(m, S.a7)}</b>` : aggTxt(m, S.a7)}</span>
    <span class="mr-c" data-l="28d">${aggTxt(m, S.a28, 28)}</span>
    <span class="mr-c" data-l="Δ7d">${deltaTxt(m, S)}</span>
    <span class="mr-c" data-l="Target">${esc(targetLabel(m)) || '<span class="dim">–</span>'}</span>
    <span class="mr-c" data-l="Hit 28d">${S.hit == null ? '<span class="dim">–</span>' : Math.round(S.hit * 100) + '%'}</span>
    ${stripHTML(m, S)}
  </button>`;
}
function metricsOverview() {
  const objs = state.objectives || OBJECTIVES0, ms = missions();
  let list = dashMetrics();
  if (dashObj) list = list.filter(m => m.objective === dashObj);
  const mp = dashMis && ms.find(p => p.id === dashMis);
  if (mp) { const ks = misKeys(mp); list = list.filter(m => ks.has(m.key)); }
  const groups = objs.map(o => [o, list.filter(m => m.objective === o.id)]).filter(g => g[1].length);
  const retired = registry().filter(m => m.status === 'retired');
  return `<section class="mdash">
    ${ihead(1, 'Metrics', `<span class="dim small">${list.length} of ${dashMetrics().length}</span>`)}
    <div class="mfilters">
      <div class="ctl"><button class="chip ${!dashObj ? 'sel' : ''}" data-act="dashObj" data-v="">All</button>${objs.map(o => `<button class="chip ${dashObj === o.id ? 'sel' : ''}" data-act="dashObj" data-v="${o.id}">${esc(o.name)}</button>`).join('')}</div>
      ${ms.length ? `<div class="ctl"><span class="dim small">Mission</span>${ms.map(p => `<button class="chip ${dashMis === p.id ? 'sel' : ''}" data-act="dashMis" data-v="${p.id}">${esc(p.name)}</button>`).join('')}</div>` : ''}
    </div>
    <div class="mtable">
      <div class="mrow mhead" aria-hidden="true"><span class="mr-name">Metric</span><span class="mr-c">Today</span><span class="mr-c">7d</span><span class="mr-c">28d</span><span class="mr-c">Δ7d</span><span class="mr-c">Target</span><span class="mr-c">Hit 28d</span><span class="mstrip-h">Last 14 days</span></div>
      ${groups.length ? groups.map(([o, xs]) => `<div class="mgroup"><div class="eyebrow">${esc(o.name)}</div>${xs.map(metricRow).join('')}</div>`).join('')
        : '<p class="muted">Nothing matches. Clear a filter.</p>'}
    </div>
    ${retired.length ? `<details class="closed"><summary>Retired · ${retired.length}</summary>${retired.map(m => `<div class="row"><span>${esc(m.label)}</span><button class="link" data-act="metricRetire" data-k="${m.key}">Restore</button></div>`).join('')}</details>` : ''}
  </section>`;
}

// ---------- One metric ----------
function metricChart(m) {
  const days = lastN(90), yes = m.type === 'yesno';
  // Yes/no plots a rolling 7-day count; everything else the value itself.
  const vals = days.map((k, i) => yes ? (() => { const w = lastN(7, k).map(d => metricVal(m, state.days[d])); return w.some(v => v != null) ? w.filter(v => v === 1).length : null; })() : metricVal(m, state.days[k]));
  const xs = vals.filter(v => v != null);
  if (xs.length < 2) return '<p class="muted">Log a few days and the line appears here.</p>';
  const tg = targetOf(m), tv = tg ? (tg.wk != null ? tg.wk : yes ? tg.v * 7 : tg.v) : null;
  let lo = Math.min(...xs, ...(tv != null ? [tv] : [])), hi = Math.max(...xs, ...(tv != null ? [tv] : []));
  if (hi === lo) { hi += 1; lo -= 1; }
  const W = 300, H = 100, y = v => (H - 6 - (v - lo) / (hi - lo) * (H - 12)).toFixed(1), x = i => (i / (days.length - 1) * W).toFixed(1);
  // One line through every logged day: a gap in logging shouldn't read as a gap in the trend (weigh-ins are weekly).
  const segs = [vals.map((v, i) => v == null ? null : `${x(i)},${y(v)}`).filter(Boolean)];
  const dots = vals.map((v, i) => v == null ? '' : `<circle cx="${x(i)}" cy="${y(v)}" r="1.6" class="${hitOn(m, yes ? null : v) === false ? 'bad' : ''}"/>`).join('');
  return `<div class="row small"><span class="dim">${yes ? 'yes days in the last 7, rolling' : 'each logged day'} · 90 days${tv != null ? ' · dashed = target' : ''}</span><span class="dim">${esc(aggTxt(m, hi))} / ${esc(aggTxt(m, lo))}</span></div>
    <svg class="line mchart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      ${tv != null ? `<line class="ref" x1="0" x2="${W}" y1="${y(tv)}" y2="${y(tv)}"/>` : ''}
      ${segs.map(sg => `<polyline pathLength="1" points="${sg.join(' ')}"/>`).join('')}${dots}
    </svg>
    <div class="row small dim"><span>${fmtDate(days[0])}</span><span>today</span></div>`;
}
function weekdayAvg(m) {
  const sums = Array(7).fill(0), ns = Array(7).fill(0);
  for (const k of lastN(91)) { const v = metricVal(m, state.days[k]); if (v == null) continue; const i = (parseKey(k).getDay() + 6) % 7; sums[i] += v; ns[i]++; }
  const av = sums.map((s, i) => ns[i] ? s / ns[i] : null);
  if (!av.some(v => v != null)) return '';
  const lo = m.type === 'time' ? Math.min(...av.filter(v => v != null)) - 30 : 0;
  const shown = av.map(v => v == null ? null : v - lo), best = m.better ? av.reduce((bi, v, i) => v == null ? bi : bi < 0 || (m.better === 'low' ? v < av[bi] : v > av[bi]) ? i : bi, -1) : -1;
  return `<div class="card"><div class="eyebrow">By weekday <span class="dim">· 13 weeks</span></div>
    ${dbars(shown, { h: 8, labels: WD, hi: best })}
    <div class="mwdv small">${av.map((v, i) => `<span>${v == null ? '–' : m.type === 'yesno' ? Math.round(v * 100) + '%' : esc(fmtMetric(m, v, true))}</span>`).join('')}</div></div>`;
}
function bestWorst(m) {
  if (!m.better) return '';
  const weeks = [];
  for (let i = 0; i < 26; i++) {
    const end = addDays(today(), -7 * i), ks = lastN(7, end), vs = ks.map(k => metricVal(m, state.days[k])).filter(v => v != null);
    if (vs.length < (m.type === 'yesno' ? 1 : 3)) continue;
    weeks.push({ from: ks[0], v: m.type === 'yesno' ? vs.filter(Boolean).length : vs.reduce((a, b) => a + b, 0) / vs.length });
  }
  if (weeks.length < 2) return '';
  const sorted = [...weeks].sort((a, b) => m.better === 'low' ? a.v - b.v : b.v - a.v), b = sorted[0], w = sorted[sorted.length - 1];
  if (b.v === w.v) return '';   // a flat line has no best or worst
  return `<div class="card mbw"><div><div class="eyebrow">Best week</div><b>${esc(aggTxt(m, b.v))}</b><span class="dim small">from ${esc(fmtDate(b.from))}</span></div>
    <div><div class="eyebrow">Worst week</div><b>${esc(aggTxt(m, w.v))}</b><span class="dim small">from ${esc(fmtDate(w.from))}</span></div></div>`;
}
function metricPage(m) {
  const S = metricStats(m), trend = TREND.has(m.key), big = trend ? S.a7 : S.today;
  const recs = Object.keys(state.days).filter(k => metricVal(m, state.days[k]) != null).sort().reverse();
  const pages = Math.max(1, Math.ceil(recs.length / 30)); dashPage = Math.min(dashPage, pages - 1);
  const page = recs.slice(dashPage * 30, dashPage * 30 + 30), blk = m.status !== 'retired' ? retireBlock(m) : '';
  const bigTxt = big == null ? '--' : m.type === 'yesno' && !trend ? (big ? 'Yes' : 'No') : fmtMetric(m, big, true);
  return `<div class="broom-back"><button class="link back" data-act="dashOpen" data-k="">← Dashboard</button></div>
  <section class="mpage">
    <div class="eyebrow">${esc(objName(m.objective))}${m.private ? ' · private' : ''}</div>
    <h2 class="btitle">${esc(m.label)}</h2>
    <div class="mpbig">${dm(bigTxt, 'mbig')}<span class="dim small">${trend ? `7-day average · today ${esc(fmtMetric(m, S.today))}` : 'today'}${targetLabel(m) ? ` · target ${esc(targetLabel(m))}` : ''}</span></div>
    <div class="kpis mpk">
      <div class="kpi"><b>${esc(aggTxt(m, S.a7))}</b><span>7 days</span><em>${deltaTxt(m, S)}</em></div>
      <div class="kpi"><b>${esc(aggTxt(m, S.a28, 28))}</b><span>28 days</span></div>
      <div class="kpi"><b>${S.hit == null ? '–' : Math.round(S.hit * 100) + '%'}</b><span>Hit · 28 days</span></div>
      <div class="kpi"><b>${recs.length}</b><span>Days logged</span></div>
    </div>
    <div class="card">${metricChart(m)}</div>
    ${stripHTML(m, S)}
    ${weekdayAvg(m)}
    ${bestWorst(m)}
    <div class="card mrecs"><div class="eyebrow">Records <span class="dim">· newest first · ${recs.length}</span></div>
      ${page.length ? page.map(k => { const v = metricVal(m, state.days[k]), h = hitOn(m, v);
        return `<div class="row"><span>${esc(fmtDate(k))}</span><span><b class="${h === false ? 'down' : ''}">${esc(fmtMetric(m, v))}</b> <button class="link" data-act="dashEdit" data-v="${k}">Edit</button></span></div>`; }).join('') : '<p class="muted">Nothing logged yet.</p>'}
      ${pages > 1 ? `<div class="row small"><button class="link" data-act="dashPg" data-v="-1" ${dashPage ? '' : 'disabled'}>Newer</button><span class="dim">page ${dashPage + 1} of ${pages}</span><button class="link" data-act="dashPg" data-v="1" ${dashPage < pages - 1 ? '' : 'disabled'}>Older</button></div>` : ''}
    </div>
    <div class="row small"><span class="dim">${blk ? esc(blk) : m.status === 'retired' ? 'Retired: hidden from the Log, history kept.' : 'Retire hides it from the Log. History stays.'}</span>
      ${blk ? '' : `<button class="btn" data-act="metricRetire" data-k="${m.key}">${m.status === 'retired' ? 'Restore to the Log' : 'Retire'}</button>`}</div>
  </section>`;
}

Object.assign(ACTIONS, METRIC_ACTIONS, {
  goStats: () => go('dashboard'),
  dashObj: b => { dashObj = b.dataset.v; render(false); },
  dashMis: b => { dashMis = dashMis === b.dataset.v ? '' : b.dataset.v; render(false); },
  dashOpen: b => { dashMetric = b.dataset.k || null; dashPage = 0; render(true); window.scrollTo(0, 0); },
  dashPg: b => { dashPage = Math.max(0, dashPage + Number(b.dataset.v)); render(false); },
  dashEdit: b => { curDate = b.dataset.v; go('log'); },
});
