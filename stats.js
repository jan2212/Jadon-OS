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
    <div class="kpi">${scoreRing(todayS)}<span>Today</span></div>
    <div class="kpi"><b>${w7 == null ? '–' : `<i data-count="${Math.round(w7 * 100)}">${Math.round(w7 * 100)}</i>%`}</b><span>7-day standard</span>
      ${d7 == null ? '' : `<em class="${d7 >= 0 ? 'up' : 'down'}">${d7 >= 0 ? '▲' : '▼'} ${Math.abs(d7)} pts</em>`}</div>
    <div class="kpi"><b data-count="${clean}">${clean}</b><span>Porn-free days</span><em class="dim">best ${c.best.clean}</em></div>
    <div class="kpi"><b data-count="${logged}">${logged}</b><span>Days logged</span></div>
  </div>`;
  // Giving and the weekly review never lock. The deep views are earned each day (Jarvis spec 5.4).
  if (!earned().ok) { const wk = weekStart(t); return kpis + givingSection() + lockCard('The deep stats', 'open') + weeklyCard(wk, state.weekly.find(x => x.week === wk) || {}); }
  return kpis + givingSection() + `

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

ACTIONS.goStats = () => go('stats');
