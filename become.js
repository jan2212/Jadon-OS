// become.js: who you're becoming, as a gallery. Six rooms on one level:
//   I Ideal · II Identity · III The gap · IV Missions · V Ship · VI Breaking · VII Why it works
// Tap a room to open it; ← Become brings you back.
//
// How the pieces fit (one concept each, no overlap):
//   Vision  (vision.js) = where you're going. Pictures at 1, 3, 10 years. Not measured. Changes only in review windows.
//   Mission (here)      = the vehicle. A locked 30–365 day commitment, with a why, a 7-day first step, an if-then plan,
//                         an optional number to hit, and the vision item it serves. 1 main + up to 2 side.
//                         (Missions replace the old separate "goals" and "projects".)
//   Standards/identity  = the daily votes that make the mission happen.

let bOpen = null;     // which room is open: null = the gallery
let bEdit = null;     // 'identity' | 'pattern' | 'mission'
let bDraft = null;    // draft for the open form
let mLog = null, stopOpen2 = null;
const MAX_SIDE = 2;
// Approved 23 Dec (coach-2 Q11): Jan–Mar runs the main mission plus ONE side mission; the third slot stays empty until the
// April review. A soft default: it asks, it never deletes or blocks.
const Q1_ONE_SIDE_UNTIL = '2027-04-01';

function defaultIdeal() {
  return {
    vision: '',
    images: ['w:porsche-studio', 'w:porsche-rain', 'w:city-night'],
    identities: [
      { id: 'i1', text: 'I keep my word to myself.', stds: ['wake', 'bible', 'output'] },
      { id: 'i2', text: 'I am a man of God.', stds: ['bible', 'clean'] },
      { id: 'i3', text: 'I train like it matters.', stds: ['gym', 'protein'] },
      { id: 'i4', text: 'I say what I mean.', stds: ['spoke'] },
      { id: 'i5', text: 'I guard my mind.', stds: ['scroll', 'read', 'clean'] },
    ],
    patterns: [
      { id: 'p1', text: 'Fear of man', std: 'spoke' },
      { id: 'p2', text: 'Night-time scrolling', std: 'scroll' },
      { id: 'p3', text: 'Porn', std: 'clean' },
      { id: 'p4', text: 'Sleeping in', std: 'wake' },
    ],
  };
}

const findWall = id => wallPool(state.feed, true).find(w => w.id === id);
const fmtNum = n => (Math.round(Number(n) * 100) / 100).toLocaleString();
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

// ---------- Missions: helpers ----------
const missions = (st = 'active') => state.projects.filter(p => p.status === st);
const mainMission = () => missions().find(p => p.type === 'main');
const sideMissions = () => missions().filter(p => p.type !== 'main');
// Day-counted missions have no number to reach: ongoing ones (a body, a business) count the days you showed up,
// abstain ones (Dry Year) count the days the rule held. The counting lives in missions.js.
const isOngoing = p => p.kind === 'ongoing' || p.kind === 'abstain';
const shows = p => mCount(p).counted;
const weekShows = p => mCount(p).week;
const missionP = p => { if (isOngoing(p)) return mCount(p).p;
  const m = p.measure; if (!m) return null; const span = m.target - m.base; return span === 0 ? 1 : Math.max(0, Math.min(1, (m.current - m.base) / span)); };
const timeP = p => Math.max(0, Math.min(1, (daysBetween(p.start, today()) + 1) / Math.max(1, daysBetween(p.start, p.lockUntil))));
const visionOf = p => p.vision ? state.vision.items.find(x => x.id === p.vision) : null;
const missionImg = p => { const v = visionOf(p); return v && v.image ? findWall(v.image) : null; };
const goalP = p => missionP(p) ?? timeP(p);      // kept for older callers

// Realistic timelines: required pace vs your real pace over the last 4 weeks.
function goalForecast(p) {
  const m = p.measure;
  if (!m || p.status !== 'active' || isOngoing(p)) return null;
  const t = today(), dir = Math.sign(m.target - m.base) || 1;
  const left = (m.target - m.current) * dir, weeksLeft = Math.max(1 / 7, daysBetween(t, p.lockUntil) / 7);
  const need = Math.max(0, left / weeksLeft);
  const since = addDays(t, -28), base = [...m.entries].reverse().find(e => e.date <= since);
  const fromV = base ? base.value : m.base, fromD = base ? base.date : (p.start > since ? p.start : since);
  const rate = m.entries.length ? (m.current - fromV) * dir / Math.max(7, daysBetween(fromD, t)) * 7 : null;
  let eta = null, late = false, lateBy = 0;
  if (rate > 0) { eta = addDays(t, Math.ceil(left / rate * 7)); late = eta > p.lockUntil; lateBy = late ? daysBetween(p.lockUntil, eta) : 0; }
  return { need, rate, eta, late, lateBy };
}

// ---------- The gallery ----------
function becomeData() {
  const k28 = lastN(28), p28 = lastN(28, addDays(today(), -28));
  const gaps = STANDARDS.map(st => {
    const now = stdRate(st.key, k28), prev = stdRate(st.key, p28);
    return { st, now, prev, fit: now ? Math.min(1, now.pct / st.ideal) : null, pfit: prev ? Math.min(1, prev.pct / st.ideal) : null };
  });
  const align = avg(gaps.map(g => g.fit)), palign = avg(gaps.map(g => g.pfit));
  return { k28, p28, gaps, align, dAlign: align != null && palign != null ? Math.round((align - palign) * 100) : null };
}

function viewBecome() {
  const D = becomeData();
  if (bOpen && ROOMS[bOpen]) return `<div class="broom-back"><button class="link back" data-act="bRoom" data-v="">← Direction</button></div>` + ROOMS[bOpen].view(D);

  const I = state.ideal, c = gameContext(), main = mainMission(), V = state.vision;
  const votes = I.identities.reduce((a, x) => a + x.stds.reduce((s, k) => s + (c.total[k] || 0), 0), 0);
  const pat = I.patterns.map(x => { const n = x.std ? stdRate(x.std, D.k28) : null, p = x.std ? stdRate(x.std, D.p28) : null; return n && p ? n.pct - p.pct : null; }).filter(x => x != null);
  const improving = pat.filter(x => x >= 0).length;
  const hero = main && missionImg(main) || (V.items[0] && findWall(V.items[0].image));

  const tiles = {
    ideal: { t: 'Vision', big: V.items.length ? `${V.items.length} picture${V.items.length > 1 ? 's' : ''}` : '—',
      line: V.text ? V.text.split(/(?<=\.)\s/)[0] : 'Write the man you\'re becoming.', img: hero },
    identity: { t: 'Identity', big: fmtNum(votes), unit: 'votes', line: I.identities[0] ? I.identities[0].text : 'Add who you are.' },
    gap: { t: 'The gap', big: D.align == null ? '—' : Math.round(D.align * 100) + '%', unit: 'aligned',
      line: D.dAlign == null ? 'Last 28 days vs the ideal.' : `${D.dAlign >= 0 ? '▲' : '▼'} ${Math.abs(D.dAlign)} pts vs the 28 days before.`, cls: D.dAlign == null ? '' : D.dAlign >= 0 ? 'up' : 'down' },
    patterns: { t: 'Breaking', big: `${improving}/${pat.length || I.patterns.length}`, unit: 'improving', line: I.patterns.map(x => x.text).slice(0, 3).join(' · ') || 'Old patterns become break systems.' },
    why: { t: 'Why it works', big: PRINCIPLES.length, unit: 'principles', line: 'The research behind every feature.' },
  };
  // Objectives: the five areas, each with what serves it. Tap → the Dashboard filtered to it.
  const objs = (state.objectives || OBJECTIVES0).map(o => {
    const ms = missions().filter(p => (p.objectives || []).includes(o.id)).length, mt = registry().filter(m => m.objective === o.id && m.status !== 'retired' && MEASURABLE.has(m.type)).length;
    return `<button class="objc" data-act="dirObj" data-v="${o.id}"><b>${esc(o.name)}</b><span>${ms} mission${ms === 1 ? '' : 's'} · ${mt} metrics</span></button>`;
  }).join('');
  return `<section class="bgal">
    ${watermark('DIRECTION')}
    <div class="eyebrow">Direction</div>
    <h2 class="btitle">Where you're going.<br><span>And who you're becoming.</span></h2>
    <div class="bgrid">${Object.entries(tiles).map(([k, x], i) => `
      <button class="btile ${k}" data-act="bRoom" data-v="${k}">
        ${x.img ? `<div class="bimg" style="background-image:url('${esc(wallSrc(x.img))}')"></div>` : ''}
        <span class="bnum">${ROMAN[i]}</span><span class="bname">${x.t}</span>
        <b class="bbig ${x.cls || ''}">${esc(x.big)}${x.unit ? ` <small>${esc(x.unit)}</small>` : ''}</b>
        <span class="bline">${esc(x.line)}</span>
      </button>`).join('')}</div>
  </section>
  <section><div class="eyebrow">Objectives</div><div class="objs">${objs}</div></section>`;
}

// ---------- The rooms ----------
const ROOMS = {
  ideal: { view: () => viewVision() },
  idealOld: { view: () => `
  <section class="ideal">
    <div class="eyebrow">I · Ideal</div>
    <p class="vision ${state.vision.text ? '' : 'empty'}">${esc(state.vision.text) || 'Your vision statement and pictures live on the Vision page.'}</p>
    ${state.vision.items.length ? `<div class="strip">${state.vision.items.map((x, i) => { const w = findWall(x.image); return w ? `<div class="sframe" style="--i:${i}"><div class="wpic" style="background-image:url('${esc(wallSrc(w))}')"></div></div>` : ''; }).join('')}</div>` : ''}
    <button class="link" data-act="nav" data-v="vision">Open the Vision Board</button>
  </section>` },

  identity: { view: () => {
    const I = state.ideal, c = gameContext(), week = lastN(7);
    return `<section>
    <div class="eyebrow">II · Identity <span class="dim">every action is a vote</span></div>
    ${I.identities.map(x => {
      const votes = x.stds.reduce((a, k) => a + (c.total[k] || 0), 0);
      const wk = x.stds.reduce((a, k) => a + ((stdRate(k, week) || {}).kept || 0), 0);
      return `<div class="ident">
        <p>${esc(x.text)}</p>
        <div class="row"><span class="votes"><b data-count="${votes}">${votes}</b> votes <span class="dim">· ${wk} this week · ${x.stds.map(k => stdByKey(k).label).join(', ')}</span></span>
        <span><button class="link" data-act="bIdEdit" data-id="${x.id}">Edit</button></span></div></div>`;
    }).join('')}
    ${bEdit === 'identity' ? identityForm() : `<button class="btn" data-act="bIdNew">+ Identity</button>`}
  </section>`; } },

  gap: { view: D => `<section>
    <div class="eyebrow">III · The gap <span class="dim">last 28 days</span></div>
    <div class="align"><b>${D.align == null ? '–' : `<span data-count="${Math.round(D.align * 100)}">${Math.round(D.align * 100)}</span>%`}</b>
      <span>aligned with the ideal${D.dAlign == null ? '' : ` <em class="${D.dAlign >= 0 ? 'up' : 'down'}">${D.dAlign >= 0 ? '▲' : '▼'} ${Math.abs(D.dAlign)} pts vs previous 28 days</em>`}</span></div>
    <div class="gaps">${D.gaps.map(g => `<div class="gap">
      <div class="row"><span>${g.st.label}</span><span class="dim">${g.now ? `${pctTxt(g.now.pct)} · ideal ${pctTxt(g.st.ideal)}` : 'no data'}${g.now && g.prev ? ` · <em class="${g.now.pct >= g.prev.pct ? 'up' : 'down'}">${g.now.pct >= g.prev.pct ? '▲' : '▼'}${Math.abs(Math.round((g.now.pct - g.prev.pct) * 100))}</em>` : ''}</span></div>
      <div class="gbar"><i style="--w:${g.now ? g.now.pct * 100 : 0}%" class="${g.fit >= 1 ? 'full' : ''}"></i><s style="left:${g.st.ideal * 100}%"></s></div></div>`).join('')}</div>
  </section>` },

  missions: { view: () => {
    const main = mainMission(), sides = sideMissions(), closed = state.projects.filter(p => p.status !== 'active').sort((a, b) => (b.end || '').localeCompare(a.end || ''));
    const s = projectStats(state.projects);
    return `<section>
    <div class="eyebrow">IV · Missions <span class="dim">1 main · up to ${MAX_SIDE} side</span></div>
    <p class="muted">A mission is the vehicle to a vision. <b>Finish line</b>: a number reached by a date. <b>Ongoing</b>: something you show up for, N days a week. <b>Abstain</b>: a rule that holds every day; one break is a missed day, not a reset.</p>
    ${convPending().map(convCard).join('')}
    ${[main, ...sides].filter(Boolean).map(p => bEdit === 'mission' && bDraft.id === p.id ? missionForm() : missionCard(p)).join('')}
    ${bEdit === 'mission' && !bDraft.id ? missionForm() : bEdit === 'mission' ? '' : `<div class="row">${!main ? `<button class="btn primary" data-act="mNew" data-v="main">+ Main mission</button>` : ''}${sides.length < MAX_SIDE ? `<button class="btn" data-act="mNew" data-v="side">+ Side mission</button>` : ''}</div>`}
    <div class="card stats">
      <div><b data-count="${s.started}">${s.started}</b>started</div><div><b data-count="${s.finished}">${s.finished}</b>finished</div>
      <div><b data-count="${s.stopped}">${s.stopped}</b>stopped</div><div><b data-count="${s.early}">${s.early}</b>early</div>
    </div>
    ${closed.length ? `<details class="closed"><summary>History · ${closed.length}</summary>${closed.map(p => `<div class="row"><span>${esc(p.name)} <span class="dim">· ${fmtDate(p.start)} → ${fmtDate(p.end)}</span></span><span class="tag ${p.status}">${p.status === 'done' ? 'Done' : p.early ? 'Stopped early' : 'Stopped'}</span></div>${p.reason ? `<p class="muted small">${esc(p.reason)}</p>` : ''}`).join('')}</details>` : ''}
  </section>`; } },

  ship: { view: () => shipRoom() },

  patterns: { view: D => `<section>
    <div class="eyebrow">VI · Breaking</div>
    ${state.ideal.patterns.map(x => {
      const now = x.std ? stdRate(x.std, D.k28) : null, prev = x.std ? stdRate(x.std, D.p28) : null;
      const better = now && prev ? now.pct - prev.pct : null;
      return `<div class="pattern"><div><b>${esc(x.text)}</b>
        <div class="dim small">${x.std ? `${stdByKey(x.std).label}: ${now ? pctTxt(now.pct) : 'no data'}${better != null ? ` · ${better >= 0 ? 'improving' : 'slipping'} (${better >= 0 ? '+' : ''}${Math.round(better * 100)} pts)` : ''}` : 'not linked to a standard'}</div></div>
        <button class="link" data-act="bPatDel" data-id="${x.id}">Remove</button></div>`;
    }).join('')}
    ${bEdit === 'pattern' ? patternForm() : `<button class="btn" data-act="bPatNew">+ Pattern</button>`}
  </section>` },

  why: { view: () => `<section>
    <div class="eyebrow">VII · Why it works</div>
    ${PRINCIPLES.map(p => `<details class="principle"><summary>${p.title}</summary><p>${esc(p.idea)}</p><p class="muted"><b>In Jadon OS:</b> ${esc(p.use)}</p><p class="dim small">${esc(p.src)}</p></details>`).join('')}
  </section>` },
};

// ---------- Mission card + form ----------
function missionCard(p) {
  const t = today(), total = Math.max(1, daysBetween(p.start, p.lockUntil)), day = daysBetween(p.start, t) + 1;
  const locked = t < p.lockUntil, m = isOngoing(p) ? null : p.measure, mp = missionP(p), w = missionImg(p), v = visionOf(p), fc = goalForecast(p);
  const on = isOngoing(p), dated = p.kind !== 'ongoing';
  let pace = '';
  if (m) {
    const diff = mp - timeP(p), units = Math.abs(diff * (m.target - m.base));
    pace = Math.abs(diff) < 0.04 ? 'On pace' : diff > 0 ? `<span class="up">Ahead by ${fmtNum(units)} ${esc(m.unit)}</span>` : `<span class="down">Behind by ${fmtNum(units)} ${esc(m.unit)}</span>`;
  }
  const pts = m ? [{ v: m.base }, ...m.entries.map(e => ({ v: e.value }))] : [];
  const lo = m ? Math.min(m.base, m.target, ...pts.map(x => x.v)) : 0, hi = m ? Math.max(m.base, m.target, ...pts.map(x => x.v)) : 1;
  const spark = pts.length > 1 ? `<svg class="gspark" viewBox="0 0 200 40" preserveAspectRatio="none"><polyline points="${pts.map((x, i) => `${(i / (pts.length - 1) * 200).toFixed(1)},${(38 - (x.v - lo) / ((hi - lo) || 1) * 36).toFixed(1)}`).join(' ')}"/></svg>` : '';
  return `<div class="card goal mission">
    ${w ? revealImg(wallSrc(w), mp ?? timeP(p), 'gimg') : ''}
    <div class="row small"><span><span class="tag">${p.type === 'main' ? 'Main' : 'Side'}</span> <span class="dim">${MKINDS[p.kind] || 'Finish line'}${(p.objectives || []).length ? ' · ' + p.objectives.map(objName).map(esc).join(' · ') : ''}${v ? ` → ${esc(v.title)}` : ''}</span></span>
      <span><button class="link" data-act="mType" data-id="${p.id}">Make ${p.type === 'main' ? 'side' : 'main'}</button> · <button class="link" data-act="mEdit" data-id="${p.id}">Edit</button></span></div>
    <div class="mname">${esc(p.name)}</div>
    ${on ? mBody(p)
    : m ? `<div class="mday"><b>${fmtNum(m.current)}</b><span>/ ${fmtNum(m.target)} ${esc(m.unit)}</span></div>
      <div class="tail ticks"><i style="--w:${mp * 100}%"></i><s style="left:25%"></s><s style="left:50%"></s><s style="left:75%"></s></div>
      <div class="row small"><b>${Math.round(mp * 100)}%</b><span>${pace} <span class="dim">· day ${day} of ${total}</span></span></div>${spark}`
    : `<div class="mday"><b data-count="${day}">${day}</b><span>/ ${total} days</span></div><div class="tail"><i style="--w:${timeP(p) * 100}%"></i></div>`}
    ${fc ? `<p class="forecast small"><span class="dim">Needs</span> ${fmtNum(fc.need)} ${esc(m.unit)}/week <span class="dim">· recent pace</span> ${fc.rate == null ? '–' : fmtNum(fc.rate) + ' ' + esc(m.unit) + '/week'}
      ${fc.eta ? `<br><span class="${fc.late ? 'down' : 'up'}">At this pace: ${fmtDate(fc.eta)}${fc.late ? ` · ${fc.lateBy} days after the finish date` : ''}</span>` : fc.rate != null && fc.rate <= 0 ? '<br><span class="down">No forward movement in the last 4 weeks.</span>' : ''}</p>` : ''}
    ${groundLedger(p)}
    <p class="muted small">${!dated ? (locked ? 'Review on' : 'Review due since') : locked ? 'Locked until' : 'Lock ended'} ${fmtDate(p.lockUntil)}${!dated && !locked ? '. Edit to set the next review.' : ''}</p>
    <details class="woop"><summary>Why · first step · plan</summary>
      ${p.why ? `<p><span class="dim">Why</span> ${esc(p.why)}</p>` : ''}
      ${p.first ? `<p><span class="dim">First 7 days</span> ${esc(p.first)}</p>` : ''}
      ${p.obstacle ? `<p><span class="dim">Obstacle</span> ${esc(p.obstacle)}</p>` : ''}
      ${p.plan ? `<p><span class="dim">If-then</span> ${esc(p.plan)}</p>` : ''}
    </details>
    ${mLog === p.id ? `<div class="row"><input id="g-val" type="number" inputmode="decimal" placeholder="New total (${esc(m.unit)})" style="flex:1"><button class="btn primary" data-act="mLogSave" data-id="${p.id}">Save</button></div>`
    : stopOpen2 === p.id ? `<label>What evidence says stop?${locked ? ' (at least 20 characters; this is an early stop)' : ''}<textarea id="stop-reason" rows="2"></textarea></label>
        <div class="row"><button class="btn danger" data-act="mStopSave" data-id="${p.id}">Stop mission</button><button class="btn" data-act="mCancel">Cancel</button></div>`
    : `<div class="row">${on ? todayBtn(p)
        : m ? `<button class="btn primary" data-act="mLog" data-id="${p.id}">Log progress</button>` : `<button class="btn primary" data-act="mDone" data-id="${p.id}">Mark done</button>`}
        <button class="btn" data-act="mStop" data-id="${p.id}">Stop</button></div>`}
  </div>`;
}

function missionForm() {
  const d = bDraft;
  const f = (k, label, type = 'text', ph = '', extra = '') => `<label>${label}<input data-g="${k}" type="${type}" value="${esc(d[k])}" placeholder="${esc(ph)}" ${type === 'number' ? 'inputmode="decimal"' : ''} ${extra}></label>`;
  const days = d.until ? daysBetween(today(), d.until) : NaN, on = d.kind === 'ongoing', ab = d.kind === 'abstain';
  const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${d[k] === v ? 'on' : ''}" data-act="mSeg" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const minD = d.id ? d.lockMin : addDays(today(), 30);
  const kindTxt = { ongoing: 'Ongoing: never \u201cdone\u201d. You commit to showing up N days a week, and it counts the days.',
    abstain: 'Abstain: a rule that holds every day, read from your Log. One break is a missed day, not a reset.',
    finish: 'Finish line: complete it by a date, optionally with a number to hit.' }[d.kind] || '';
  return `<div class="card">
    <div class="eyebrow">${d.id ? 'Edit mission' : 'New mission'}</div>
    <div class="flabel">Where it sits</div>${seg('type', [['main', 'Main'], ['side', 'Side']])}
    <div class="flabel">What kind</div>${seg('kind', [['finish', 'Finish line'], ['ongoing', 'Ongoing'], ['abstain', 'Abstain']])}
    <p class="muted small">${kindTxt}</p>
    ${f('name', 'What are you committing to?', 'text', on ? 'Build the body' : ab ? 'Dry Year' : 'Launch SORTD v1')}
    ${f('why', 'Why this, now? Who does it serve?', 'text', 'Proof that I finish what I start')}
    ${f('first', on ? 'What does showing up mean? (the minimum)' : ab ? 'What will you do instead, the first 7 days?' : 'What will exist in 7 days?', 'text', on ? 'Train or walk 30 min' : ab ? 'Sparkling water at every braai' : 'Landing page live')}
    ${f('until', on ? 'Review on (30 days to 1 year)' : d.id ? (ab ? 'Runs until (you can only move it later)' : 'Finish by (you can only move it later)') : ab ? 'Runs until (locked; 30 days to 1 year)' : 'Finish by (locked; 30 days to 1 year)', 'date', '', `min="${minD}" max="${addDays(today(), 365)}"`)}
    ${mFormExtra(d)}
    <label>Serves which vision?<select data-g="vision"><option value="">None</option>${state.vision.items.map(x => `<option value="${x.id}" ${d.vision === x.id ? 'selected' : ''}>${esc(x.title)} · ${x.horizon}</option>`).join('')}</select></label>
    ${on || ab || d.id ? '' : `<div class="flabel">A number to hit (optional)</div>
    <div class="grid3">${f('base', 'From', 'number', '0')}${f('target', 'To', 'number', '50000')}${f('unit', 'Unit', 'text', 'R saved')}</div>`}
    ${d.kind === 'finish' && !d.id && d.until && !isNaN(Number(d.target)) && d.target !== '' && days >= 30 && days <= 365 ? `<p class="muted small">That's ${fmtNum(Math.abs(Number(d.target) - Number(d.base || 0)) / (days / 7))} ${esc(d.unit)} per week for ${Math.round(days / 7)} weeks. Can you sustain that on a bad week? If not, move the date now, not later.</p>` : ''}
    ${f('obstacle', 'Obstacle: what in ME gets in the way?', 'text', 'Impulse spending when I feel low')}
    ${f('plan', 'Plan: If [obstacle], then I will…', 'text', 'If I want to buy something, I wait 48 hours')}
    <div class="row"><button class="btn primary" data-act="mSave">${d.id ? 'Save' : 'Commit'}</button><button class="btn" data-act="bCancel">Cancel</button></div></div>`;
}

const stdChips = (sel, act) => STANDARDS.map(st => `<button class="chip ${sel.includes(st.key) ? 'sel' : ''}" data-act="${act}" data-v="${st.key}">${st.label}</button>`).join('');

function identityForm() {
  return `<div class="card"><label>I am a man who…<input id="bd-text" type="text" value="${esc(bDraft.text)}" placeholder="I keep my word to myself."></label>
    <div class="flabel">Counts votes from</div><div class="ctl">${stdChips(bDraft.stds, 'bdStd')}</div>
    <div class="row" style="margin-top:12px"><button class="btn primary" data-act="bIdSave">Save</button><button class="btn" data-act="bCancel">Cancel</button>
    ${bDraft.id ? `<button class="btn" data-act="bIdDel">Delete</button>` : ''}</div></div>`;
}

function patternForm() {
  return `<div class="card"><label>The pattern<input id="bd-text" type="text" value="${esc(bDraft.text)}" placeholder="People-pleasing"></label>
    <div class="flabel">Measured by (optional)</div><div class="ctl">${stdChips(bDraft.std ? [bDraft.std] : [], 'bdPatStd')}</div>
    <div class="row" style="margin-top:12px"><button class="btn primary" data-act="bPatSave">Save</button><button class="btn" data-act="bCancel">Cancel</button></div></div>`;
}

// ---------- handlers ----------
const bRender = () => render(false);
Object.assign(ACTIONS, {
  bRoom: b => { bOpen = b.dataset.v || null; bEdit = null; bDraft = null; mLog = stopOpen2 = null; render(true); window.scrollTo(0, 0); },
  bCancel: () => { bEdit = null; bDraft = null; bRender(); },

  bIdNew: () => { bEdit = 'identity'; bDraft = { id: null, text: '', stds: [] }; bRender(); },
  bIdEdit: b => { const x = state.ideal.identities.find(i => i.id === b.dataset.id); bEdit = 'identity'; bDraft = { ...x, stds: [...x.stds] }; bRender(); },
  bdStd: b => { const k = b.dataset.v; bDraft.stds = bDraft.stds.includes(k) ? bDraft.stds.filter(x => x !== k) : [...bDraft.stds, k]; bRender(); },
  bIdSave: () => {
    if (!bDraft.text.trim()) return alert('Write the identity first.');
    const data = { text: bDraft.text.trim(), stds: bDraft.stds };
    if (bDraft.id) Object.assign(state.ideal.identities.find(i => i.id === bDraft.id), data);
    else state.ideal.identities.push({ id: uid(), ...data });
    bEdit = null; bDraft = null; save(); Sound.kept(); bRender();
  },
  bIdDel: () => { if (!confirm('Delete this identity?')) return; state.ideal.identities = state.ideal.identities.filter(i => i.id !== bDraft.id); bEdit = null; bDraft = null; save(); bRender(); },

  bPatNew: () => { bEdit = 'pattern'; bDraft = { text: '', std: '' }; bRender(); },
  bdPatStd: b => { bDraft.std = bDraft.std === b.dataset.v ? '' : b.dataset.v; bRender(); },
  bPatSave: () => { if (!bDraft.text.trim()) return alert('Name the pattern first.'); state.ideal.patterns.push({ id: uid(), text: bDraft.text.trim(), std: bDraft.std }); bEdit = null; bDraft = null; save(); bRender(); },
  bPatDel: b => { if (!confirm('Remove this pattern?')) return; state.ideal.patterns = state.ideal.patterns.filter(p => p.id !== b.dataset.id); save(); bRender(); },

  mNew: b => {
    let type = b.dataset.v || 'main';
    if (type === 'main' && mainMission()) type = 'side';
    if (type === 'side' && sideMissions().length >= MAX_SIDE && !mainMission()) type = 'main';
    if (view !== 'missions') { view = 'missions'; window.scrollTo(0, 0); }
    bOpen = 'missions'; bEdit = 'mission';
    bDraft = { id: null, type, kind: 'finish', name: '', why: '', first: '', until: addDays(today(), Number(state.settings.lockDays) || 90), vision: b.dataset.id || '',
      base: '', target: '', unit: '', obstacle: '', plan: '', showTarget: '200', perWeek: '5', objectives: [], sys: [], ruleKey: '', ruleOp: '<=', ruleV: '', dTarget: '' };
    render(true);
  },
  mEdit: b => {
    const p = state.projects.find(x => x.id === b.dataset.id);
    if (view !== 'missions') { view = 'missions'; window.scrollTo(0, 0); }
    bOpen = 'missions'; bEdit = 'mission';
    bDraft = { id: p.id, type: p.type, kind: p.kind || 'finish', name: p.name, why: p.why || '', first: p.first || '', until: p.lockUntil, vision: p.vision || '',
      base: '', target: '', unit: '', obstacle: p.obstacle || '', plan: p.plan || '', showTarget: String(p.showTarget || 200), perWeek: String(p.perWeek || 5),
      objectives: [...(p.objectives || [])], sys: (p.links || []).filter(l => l.role === 'systemic').map(l => l.key),
      ruleKey: (ruleOf(p) || {}).key || '', ruleOp: (ruleOf(p) || {}).op || '<=', ruleV: ruleOf(p) ? String(ruleOf(p).v) : '', dTarget: p.target != null && isOngoing(p) ? String(p.target) : '',
      lockMin: p.kind === 'ongoing' ? addDays(today(), 1) : (p.lockUntil > today() ? p.lockUntil : addDays(today(), 1)) };
    bRender();
  },
  mSeg: b => { readMissionForm(); bDraft[b.dataset.k] = b.dataset.v; bRender(); },
  mSave: () => {
    readMissionForm();
    const d = bDraft, days = d.until ? daysBetween(today(), d.until) : NaN, on = d.kind === 'ongoing', counted = on || d.kind === 'abstain';
    const others = missions().filter(p => p.id !== d.id);
    if (d.type === 'main' && others.some(p => p.type === 'main')) return alert('You already have a main mission. Make it a side one first (the link on its card), or choose Side.');
    if (d.type !== 'main' && others.filter(p => p.type !== 'main').length >= MAX_SIDE) return alert(`Up to ${MAX_SIDE} side missions. Focus beats spread.`);
    if (!d.name.trim() || !d.why.trim()) return alert('Name it and say why. Both are required.');
    if (!d.id && today() < Q1_ONE_SIDE_UNTIL && missions().length >= 2 && !confirm('Until the April review: one main mission plus one side mission. The third slot stays empty so the first two get your best. Start a third anyway?')) return;
    if (d.id) { if (!(d.until >= d.lockMin && days <= 365)) return alert(on ? 'Pick a review date from tomorrow up to a year out.' : 'A finish date can only move later, and at most a year out.'); }
    else if (!(days >= 30 && days <= 365)) return alert(on ? 'Pick a review date 30 days to a year out.' : 'Pick a finish date 30 days to a year out. Shorter is a task; longer belongs on the Vision Board.');
    if (!d.plan.trim()) return alert('Write the if-then plan. It\'s the part that makes commitments happen (Gollwitzer).');
    if (counted && d.ruleKey && (d.ruleV === '' || isNaN(Number(d.ruleV)))) return alert('Give the rule a value, for example drinks ≤ 0. Or pick "No metric" and check in by hand.');
    const perWeek = Math.max(1, Math.min(7, Math.round(Number(d.perWeek) || 5)));
    const start0 = d.id ? state.projects.find(x => x.id === d.id).start : today();
    const target = !counted ? null : Number(d.dTarget) > 0 ? Math.round(Number(d.dTarget)) : on ? 200 : daysBetween(start0, d.until) + 1;
    const fields = { type: d.type === 'main' ? 'main' : 'side', kind: on ? 'ongoing' : counted ? 'abstain' : 'finish', name: d.name.trim(), why: d.why.trim(), first: d.first.trim(),
      lockUntil: d.until, vision: d.vision, obstacle: d.obstacle.trim(), plan: d.plan.trim(), perWeek, target,
      objectives: (d.objectives || []).slice(0, 2), links: mFormLinks(d) };
    if (on) fields.showTarget = target;
    if (d.id) {
      const p = state.projects.find(x => x.id === d.id);
      if (ruleOf(p) && !d.ruleKey || !ruleOf(p) && d.ruleKey) p.asked = true;
      Object.assign(p, fields); if (!p.checkins) p.checkins = {}; mFlush();
      bEdit = null; bDraft = null; save(); toast('Mission updated', p.name); return bRender();
    }
    const hasM = !on && d.target !== '' && !isNaN(Number(d.target));
    const base = Number(d.base || 0);
    state.projects.push({ id: uid(), ...fields, start: today(), status: 'active', end: '', reason: '', early: false, weekly: [], shows: [], checkins: {}, asked: true,
      measure: hasM ? { unit: d.unit.trim(), base, target: Number(d.target), current: base, entries: [] } : null });
    bEdit = null; bDraft = null; save(); Sound.complete();
    toast('Mission committed', on ? `Show up ${perWeek} days a week. Review on ${fmtDate(d.until)}.` : counted ? `Every day until ${fmtDate(d.until)}. One break is a missed day, not a reset.` : `Locked until ${fmtDate(d.until)}. Now the first 7 days.`); bRender();
  },
  mType: b => {
    const p = state.projects.find(x => x.id === b.dataset.id), cur = mainMission();
    if (p.type === 'main') {
      if (sideMissions().length >= MAX_SIDE) return alert(`You already have ${MAX_SIDE} side missions. Make one of them main first, or stop one.`);
      p.type = 'side';
    } else { if (cur) cur.type = 'side'; p.type = 'main'; }   // swapping: the old main steps down to side
    save(); bRender();
  },
  mLog: b => { mLog = b.dataset.id; stopOpen2 = null; bRender(); $('#g-val').focus(); },
  mStop: b => { stopOpen2 = b.dataset.id; mLog = null; bRender(); },
  mCancel: () => { mLog = stopOpen2 = null; bRender(); },
  mLogSave: b => {
    const p = state.projects.find(x => x.id === b.dataset.id), m = p.measure, v = Number($('#g-val').value);
    if ($('#g-val').value === '' || isNaN(v)) return;
    const before = missionP(p);
    m.current = v; m.entries.push({ date: today(), value: v });
    const after = missionP(p);
    mLog = null;
    if (after >= 1) {
      Object.assign(p, { status: 'done', end: today() });
      save(); Sound.unlock(); toast('Mission done · ' + p.name, 'Write the next one before the feeling fades.', 'gold'); checkAchievements();
    } else {
      const crossed = [0.25, 0.5, 0.75].filter(x => before < x && after >= x).pop();
      save();
      if (crossed) { Sound.complete(); toast(`${crossed * 100}% · ${p.name}`, crossed >= 0.75 ? 'The finish line pulls harder from here. Lean in.' : 'Progress is the fuel. Keep feeding it.'); }
      else if (after > before) Sound.kept(); else Sound.low();
    }
    bRender();
  },
  mDone: b => {
    const p = state.projects.find(x => x.id === b.dataset.id);
    if (!confirm(`Mark "${p.name}" as done?`)) return;
    Object.assign(p, { status: 'done', end: today() });
    save(); Sound.unlock(); toast('Done · ' + p.name, `${daysBetween(p.start, p.end) + 1} days from commit to done. Finishers finish.`, 'gold');
    checkAchievements(); bRender();
  },
  mStopSave: b => {
    const p = state.projects.find(x => x.id === b.dataset.id), reason = $('#stop-reason').value.trim(), early = today() < p.lockUntil;
    if (early && reason.length < 20) return alert('Stopping before the lock date needs a reason of at least 20 characters. What evidence says stop?');
    Object.assign(p, { status: 'killed', end: today(), reason, early }); stopOpen2 = null; save(); bRender();
  },
});

function readMissionForm() { if (bEdit !== 'mission' || !bDraft) return; document.querySelectorAll('[data-g]').forEach(el => { bDraft[el.dataset.g] = el.value; }); }
document.addEventListener('change', ev => {
  if (bEdit === 'mission' && bDraft && ['until', 'target', 'base', 'unit', 'vision', 'ruleKey'].includes(ev.target.dataset.g)) { bDraft[ev.target.dataset.g] = ev.target.value; bRender(); }
});
document.addEventListener('input', ev => {
  const el = ev.target;
  if (!bDraft) return;
  if (el.id === 'bd-text') bDraft.text = el.value;
  if (el.dataset.g) bDraft[el.dataset.g] = el.value;
});

const viewDirection = viewBecome;
Object.assign(ACTIONS, { dirObj: b => { go('dashboard'); dashObj = b.dataset.v; dashMis = ''; render(false); } });
