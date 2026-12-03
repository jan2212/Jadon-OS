// become.js: Ideal self → the gap → the bridge (goals, projects) → patterns you're breaking.

let bEdit = null;     // 'vision' | 'imgs' | 'identity' | 'pattern' | 'goal'
let bDraft = null;    // draft object for identity/pattern/goal forms
let gLog = null, gDrop = null;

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

function viewBecome() {
  const I = state.ideal;
  const k28 = lastN(28), p28 = lastN(28, addDays(today(), -28));
  const c = gameContext();
  const week = lastN(7);

  // Alignment = how close "now" is to "ideal", averaged across standards with data.
  const gaps = STANDARDS.map(st => {
    const now = stdRate(st.key, k28), prev = stdRate(st.key, p28);
    return { st, now, prev, fit: now ? Math.min(1, now.pct / st.ideal) : null, pfit: prev ? Math.min(1, prev.pct / st.ideal) : null };
  });
  const align = avg(gaps.map(g => g.fit)), palign = avg(gaps.map(g => g.pfit));
  const dAlign = align != null && palign != null ? Math.round((align - palign) * 100) : null;

  const imgs = I.images.map(findWall).filter(Boolean);
  const active = state.goals.filter(g => g.status === 'active');
  const closedGoals = state.goals.filter(g => g.status !== 'active');

  return `
  <section class="ideal">
    <div class="eyebrow">01 · Ideal: the man I'm becoming</div>
    ${bEdit === 'vision'
      ? `<textarea id="b-vision" rows="7" placeholder="Present tense. How he wakes, prays, trains, works, speaks, loves. What he owns. Where he lives.">${esc(I.vision)}</textarea>
         <div class="row"><button class="btn primary" data-act="bVisionSave">Save</button><button class="btn" data-act="bCancel">Cancel</button></div>`
      : `<p class="vision ${I.vision ? '' : 'empty'}">${esc(I.vision) || 'Write him down. Present tense. How he wakes, prays, trains, works, speaks. What he drives.'}</p>
         <button class="link" data-act="bEdit" data-v="vision">Edit vision</button>`}
  </section>

  <section class="vboard">
    ${bEdit === 'imgs'
      ? `<div class="wallgrid">${wallPool(state.feed, true).map(w => `<button class="wimg pick ${I.images.includes(w.id) ? 'sel' : ''}" data-act="bImg" data-id="${w.id}"><div class="wpic" style="background-image:url('${esc(wallSrc(w))}')"></div></button>`).join('')}</div>
         <button class="btn primary" data-act="bCancel">Done</button>`
      : `<div class="strip">${imgs.map((w, i) => `<div class="sframe" style="--i:${i}"><div class="wpic" style="background-image:url('${esc(wallSrc(w))}')"></div></div>`).join('') || '<p class="muted">No vision images yet.</p>'}</div>
         <button class="link" data-act="bEdit" data-v="imgs">Choose vision images</button>`}
  </section>

  <section>
    <div class="eyebrow">Identity: every action is a vote</div>
    ${I.identities.map(x => {
      const votes = x.stds.reduce((a, k) => a + (c.total[k] || 0), 0);
      const wk = x.stds.reduce((a, k) => a + ((stdRate(k, week) || {}).kept || 0), 0);
      return `<div class="ident">
        <p>${esc(x.text)}</p>
        <div class="row"><span class="votes"><b data-count="${votes}">${votes}</b> votes <span class="dim">· ${wk} this week · ${x.stds.map(k => stdByKey(k).label).join(', ')}</span></span>
        <span><button class="link" data-act="bIdEdit" data-id="${x.id}">Edit</button></span></div></div>`;
    }).join('')}
    ${bEdit === 'identity' ? identityForm() : `<button class="btn" data-act="bIdNew">+ Identity</button>`}
  </section>

  <section>
    <div class="eyebrow">02 · Now: the gap <span class="dim">· last 28 days</span></div>
    <div class="align"><b>${align == null ? '–' : `<span data-count="${Math.round(align * 100)}">${Math.round(align * 100)}</span>%`}</b>
      <span>aligned with the ideal${dAlign == null ? '' : ` <em class="${dAlign >= 0 ? 'up' : 'down'}">${dAlign >= 0 ? '▲' : '▼'} ${Math.abs(dAlign)} pts vs previous 28 days</em>`}</span></div>
    <div class="gaps">${gaps.map(g => `<div class="gap">
      <div class="row"><span>${g.st.label}</span><span class="dim">${g.now ? `${pctTxt(g.now.pct)} · ideal ${pctTxt(g.st.ideal)}` : 'no data'}${g.now && g.prev ? ` · <em class="${g.now.pct >= g.prev.pct ? 'up' : 'down'}">${g.now.pct >= g.prev.pct ? '▲' : '▼'}${Math.abs(Math.round((g.now.pct - g.prev.pct) * 100))}</em>` : ''}</span></div>
      <div class="gbar"><i style="--w:${g.now ? g.now.pct * 100 : 0}%" class="${g.fit >= 1 ? 'full' : ''}"></i><s style="left:${g.st.ideal * 100}%"></s></div></div>`).join('')}</div>
  </section>

  <section>
    <div class="eyebrow">03 · Bridge: goals <span class="dim">· ${active.length}/3 active</span></div>
    ${active.map(goalCard).join('')}
    ${bEdit === 'goal' ? goalForm() : active.length < 3 ? `<button class="btn primary wide" data-act="bGoalNew">+ Set a goal</button>` : '<p class="muted">Three active goals is the limit. Focus beats spread.</p>'}
    ${closedGoals.length ? `<div class="closed">${closedGoals.map(g => `<div class="row"><span>${esc(g.name)}</span><span class="tag ${g.status}">${g.status === 'achieved' ? 'Achieved ' + fmtDate(g.end) : 'Dropped'}</span></div>`).join('')}</div>` : ''}
  </section>

  <section class="projwrap">
    <div class="eyebrow">Bridge: projects</div>
    ${viewProjects()}
  </section>

  <section>
    <div class="eyebrow">What I'm breaking</div>
    ${I.patterns.map(x => {
      const now = x.std ? stdRate(x.std, k28) : null, prev = x.std ? stdRate(x.std, p28) : null;
      const better = now && prev ? now.pct - prev.pct : null;
      return `<div class="pattern"><div><b>${esc(x.text)}</b>
        <div class="dim small">${x.std ? `${stdByKey(x.std).label}: ${now ? pctTxt(now.pct) : 'no data'}${better != null ? ` · ${better >= 0 ? 'improving' : 'slipping'} (${better >= 0 ? '+' : ''}${Math.round(better * 100)} pts)` : ''}` : 'not linked to a standard'}</div></div>
        <button class="link" data-act="bPatDel" data-id="${x.id}">Remove</button></div>`;
    }).join('')}
    ${bEdit === 'pattern' ? patternForm() : `<button class="btn" data-act="bPatNew">+ Pattern</button>`}
  </section>

  <section>
    <div class="eyebrow">Why this works</div>
    ${PRINCIPLES.map(p => `<details class="principle"><summary>${p.title}</summary><p>${esc(p.idea)}</p><p class="muted"><b>In Jadon OS:</b> ${esc(p.use)}</p><p class="dim small">${esc(p.src)}</p></details>`).join('')}
  </section>`;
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

function goalForm() {
  const d = bDraft, pool = wallPool(state.feed, true);
  const f = (k, label, type = 'text', ph = '') => `<label>${label}<input data-g="${k}" type="${type}" value="${esc(d[k])}" placeholder="${esc(ph)}" ${type === 'number' ? 'inputmode="decimal"' : ''}></label>`;
  return `<div class="card">
    <p class="muted">WOOP (Oettingen): name the wish, feel the outcome, face the inner obstacle, write the if-then plan.</p>
    ${f('name', 'Wish: the goal', 'text', 'Porsche 911 fund')}
    <div class="grid2">${f('start', 'Start value', 'number', '0')}${f('target', 'Target', 'number', '250000')}</div>
    <div class="grid2">${f('unit', 'Unit', 'text', 'R saved / kg / clients')}${f('deadline', 'Deadline', 'date')}</div>
    ${f('outcome', 'Outcome: how will it feel / what changes?', 'text', 'Proof that I finish what I start')}
    ${f('obstacle', 'Obstacle: what in ME gets in the way?', 'text', 'Impulse spending when I feel low')}
    ${f('plan', 'Plan: If [obstacle], then I will…', 'text', 'If I want to buy something, I wait 48 hours')}
    <div class="flabel">Image (it sharpens as you progress)</div>
    <div class="wallgrid small">${pool.map(w => `<button class="wimg pick ${d.image === w.id ? 'sel' : ''}" data-act="bdGImg" data-id="${w.id}"><div class="wpic" style="background-image:url('${esc(wallSrc(w))}')"></div></button>`).join('')}</div>
    <div class="row"><button class="btn primary" data-act="bGoalSave">Commit to this goal</button><button class="btn" data-act="bCancel">Cancel</button></div></div>`;
}

const goalP = g => { const span = g.target - g.start; return span === 0 ? 1 : Math.max(0, Math.min(1, (g.current - g.start) / span)); };

function goalCard(g) {
  const p = goalP(g), w = g.image && findWall(g.image);
  let pace = '';
  if (g.deadline) {
    const total = Math.max(1, daysBetween(g.created, g.deadline)), gone = Math.max(0, daysBetween(g.created, today()));
    const exp = Math.min(1, gone / total), diff = p - exp, units = Math.abs(diff * (g.target - g.start));
    const left = daysBetween(today(), g.deadline);
    pace = left < 0 ? `<span class="down">Deadline passed</span>` : Math.abs(diff) < 0.04 ? 'On pace' : diff > 0
      ? `<span class="up">Ahead by ${fmtNum(units)} ${esc(g.unit)}</span>` : `<span class="down">Behind by ${fmtNum(units)} ${esc(g.unit)}</span>`;
    pace += ` <span class="dim">· ${Math.max(0, left)} days left</span>`;
  }
  const pts = [{ v: g.start }, ...g.entries.map(e => ({ v: e.value }))];
  const lo = Math.min(g.start, g.target, ...pts.map(x => x.v)), hi = Math.max(g.start, g.target, ...pts.map(x => x.v));
  const spark = pts.length > 1 ? `<svg class="gspark" viewBox="0 0 200 40" preserveAspectRatio="none"><polyline points="${pts.map((x, i) => `${(i / (pts.length - 1) * 200).toFixed(1)},${(38 - (x.v - lo) / ((hi - lo) || 1) * 36).toFixed(1)}`).join(' ')}"/></svg>` : '';
  return `<div class="card goal">
    ${w ? revealImg(wallSrc(w), p, 'gimg') : ''}
    <div class="mname">${esc(g.name)}</div>
    <div class="mday"><b>${fmtNum(g.current)}</b><span>/ ${fmtNum(g.target)} ${esc(g.unit)}</span></div>
    <div class="tail ticks"><i style="--w:${p * 100}%"></i><s style="left:25%"></s><s style="left:50%"></s><s style="left:75%"></s></div>
    <div class="row small"><span><b>${Math.round(p * 100)}%</b></span><span>${pace}</span></div>
    ${spark}
    <details class="woop"><summary>WOOP</summary>
      ${g.outcome ? `<p><span class="dim">Outcome</span> ${esc(g.outcome)}</p>` : ''}
      ${g.obstacle ? `<p><span class="dim">Obstacle</span> ${esc(g.obstacle)}</p>` : ''}
      ${g.plan ? `<p><span class="dim">If-then</span> ${esc(g.plan)}</p>` : ''}
    </details>
    ${gLog === g.id ? `<div class="row"><input id="g-val" type="number" inputmode="decimal" placeholder="New total (${esc(g.unit)})" style="flex:1"><button class="btn primary" data-act="gLogSave" data-id="${g.id}">Save</button></div>`
    : gDrop === g.id ? `<label>What evidence says drop it? (at least 20 characters)<textarea id="g-reason" rows="2"></textarea></label>
        <div class="row"><button class="btn danger" data-act="gDropSave" data-id="${g.id}">Drop goal</button><button class="btn" data-act="gCancel">Cancel</button></div>`
    : `<div class="row"><button class="btn primary" data-act="gLog" data-id="${g.id}">Log progress</button><button class="btn" data-act="gDrop" data-id="${g.id}">Drop</button></div>`}
  </div>`;
}

// ---------- handlers ----------
const bRender = () => render(false);
Object.assign(ACTIONS, {
  bEdit: b => { bEdit = b.dataset.v; bRender(); },
  bCancel: () => { bEdit = null; bDraft = null; bRender(); },
  bVisionSave: () => { state.ideal.vision = $('#b-vision').value.trim(); bEdit = null; save(); Sound.kept(); bRender(); },
  bImg: b => { const a = state.ideal.images, id = b.dataset.id; state.ideal.images = a.includes(id) ? a.filter(x => x !== id) : [...a, id]; save(); bRender(); },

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

  bGoalNew: () => { bEdit = 'goal'; bDraft = { name: '', start: '0', target: '', unit: '', deadline: '', outcome: '', obstacle: '', plan: '', image: '' }; bRender(); },
  bdGImg: b => { bDraft.image = bDraft.image === b.dataset.id ? '' : b.dataset.id; bRender(); },
  bGoalSave: () => {
    const d = bDraft, start = Number(d.start || 0), target = Number(d.target);
    if (!d.name.trim() || d.target === '' || isNaN(target)) return alert('A goal needs a name and a number target.');
    if (!d.plan.trim()) return alert('Write the if-then plan. It\'s the part that makes goals happen (Gollwitzer).');
    state.goals.push({ id: uid(), name: d.name.trim(), unit: d.unit.trim(), start, target, current: start, deadline: d.deadline, created: today(),
      outcome: d.outcome.trim(), obstacle: d.obstacle.trim(), plan: d.plan.trim(), image: d.image, entries: [], status: 'active', end: '', reason: '' });
    bEdit = null; bDraft = null; save(); Sound.complete(); toast('Goal set', 'Specific, hard, with a plan. Now feedback.'); bRender();
  },

  gLog: b => { gLog = b.dataset.id; gDrop = null; bRender(); $('#g-val').focus(); },
  gDrop: b => { gDrop = b.dataset.id; gLog = null; bRender(); },
  gCancel: () => { gLog = gDrop = null; bRender(); },
  gLogSave: b => {
    const g = state.goals.find(x => x.id === b.dataset.id), v = Number($('#g-val').value);
    if ($('#g-val').value === '' || isNaN(v)) return;
    const before = goalP(g);
    g.current = v; g.entries.push({ date: today(), value: v });
    const after = goalP(g);
    gLog = null;
    if (after >= 1) {
      g.status = 'achieved'; g.end = today();
      save(); Sound.unlock(); toast('Goal achieved · ' + g.name, 'Write the next one before the feeling fades.', 'gold'); checkAchievements();
    } else {
      const crossed = [0.25, 0.5, 0.75].filter(m => before < m && after >= m).pop();
      save();
      if (crossed) { Sound.complete(); toast(`${crossed * 100}% · ${g.name}`, crossed >= 0.75 ? 'The finish line pulls harder from here. Lean in.' : 'Progress is the fuel. Keep feeding it.'); }
      else if (after > before) Sound.kept(); else Sound.low();
    }
    bRender();
  },
  gDropSave: b => {
    const g = state.goals.find(x => x.id === b.dataset.id), r = $('#g-reason').value.trim();
    if (r.length < 20) return alert('Dropping needs a real reason (20+ characters). What evidence says stop?');
    Object.assign(g, { status: 'dropped', end: today(), reason: r }); gDrop = null; save(); bRender();
  },
});

document.addEventListener('input', ev => {
  const el = ev.target;
  if (!bDraft) return;
  if (el.id === 'bd-text') bDraft.text = el.value;
  if (el.dataset.g) bDraft[el.dataset.g] = el.value;
});
