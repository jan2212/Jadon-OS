// vision.js: the Vision Board. Pictures of the life, with rules so it stops changing every week,
// and one timeline for everything with a date on it (vision targets, goal deadlines, project locks).
//
// The rules (why: constant re-planning feels like progress but resets commitment; Gollwitzer & Oettingen):
//   1. Edit or remove only in a review window: the first 7 days of Jan, Apr, Jul, Oct.
//      (First 14 days after you start the board are open too, to set it up.)
//   2. At most 3 items per horizon (1, 3, 10 years). Focus beats spread.
//   3. The target date is set once, when you add the item. It doesn't move.
//   4. Every 1-year item needs a bridge: a mission (Become) working on it now.
//   Adding into an empty slot is allowed any time. Filling a gap isn't changing your mind.

let vDraft = null;      // item being added / edited, or { text } when editing the statement
const HORIZONS = [['1y', '1 year', 12, 6, 18], ['3y', '3 years', 36, 24, 48], ['10y', '10 years', 120, 84, 144]];   // key, label, default months, min, max
const SLOTS = 3, GRACE = 14, WIN_MONTHS = [0, 3, 6, 9], WIN_DAYS = 7;

const addMonths = (k, n) => { const d = parseKey(k); d.setMonth(d.getMonth() + n); return dkey(d); };
const monthsBetween = (a, b) => Math.round(daysBetween(a, b) / 30.44);

function inWindow(t = today()) {
  const d = parseKey(t);
  return WIN_MONTHS.includes(d.getMonth()) && d.getDate() <= WIN_DAYS;
}
function inGrace(t = today()) { const c = state.vision.created; return !c || daysBetween(c, t) < GRACE; }
const canEdit = () => inWindow() || inGrace();
function nextWindow(t = today()) {
  const d = parseKey(t);
  for (let i = 0; i < 13; i++) {
    const m = new Date(d.getFullYear(), d.getMonth() + i, 1);
    if (WIN_MONTHS.includes(m.getMonth()) && dkey(m) > t) return dkey(m);
  }
}
function windowEnds(t = today()) { const d = parseKey(t); return dkey(new Date(d.getFullYear(), d.getMonth(), WIN_DAYS)); }

// Images on Home: your vision board, not a random shuffle.
function visionWalls() {
  const ids = state.vision.items.map(x => x.image).filter(Boolean);
  return (ids.length ? ids : state.ideal.images || []).map(findWall).filter(Boolean);
}

// A vision item's bridge = the active mission that serves it (set on the mission).
function bridgeOf(x) {
  const o = state.projects.find(p => p.vision === x.id && p.status === 'active');
  return o ? { o, live: true } : null;
}

function viewVision() {
  const V = state.vision, t = today(), open = canEdit();
  const status = inWindow() ? `Review window open until ${fmtDate(windowEnds())}. Change what needs changing, then leave it.`
    : inGrace() ? `Setup period: ${GRACE - (V.created ? daysBetween(V.created, t) : 0)} days left to shape the board freely.`
    : `Locked. Next review window opens ${fmtDate(nextWindow())} (${daysBetween(t, nextWindow())} days).`;

  return `
  <section class="vhead">
    <div class="eyebrow">Vision</div>
    ${vDraft && vDraft.statement
      ? `<textarea id="v-text" rows="7" placeholder="Present tense. How he wakes, prays, trains, works, speaks, loves. What he owns. Where he lives.">${esc(vDraft.text)}</textarea>
         <div class="row"><button class="btn primary" data-act="vTextSave">Save</button><button class="btn" data-act="vCancel">Cancel</button></div>`
      : `<p class="vision ${V.text ? '' : 'empty'}">${esc(V.text) || 'Write him down. Present tense. How he wakes, prays, trains, works, speaks. What he drives.'}</p>
         ${open || !V.text ? `<button class="link" data-act="vTextEdit">Edit statement</button>` : ''}`}
  </section>

  <section class="vrules">
    <div class="vstatus ${open ? 'open' : 'locked'}"><i></i>${esc(status)}</div>
    <details><summary>The rules</summary><ol>
      <li>Change or remove items only in a review window: the first ${WIN_DAYS} days of January, April, July and October.</li>
      <li>Three items per horizon, at most.</li>
      <li>The target date is set once, when you add the item. It doesn't move.</li>
      <li>Every 1-year item needs a bridge: a mission working on it right now (Become → Missions).</li>
      <li>Empty slots can be filled any time. Filling a gap isn't changing your mind.</li>
    </ol><p class="muted small">Why: re-planning feels like progress but quietly resets commitment. A fixed picture with fixed dates lets the daily work compound.</p></details>
  </section>

  ${HORIZONS.map(([h, label]) => {
    const items = V.items.filter(x => x.horizon === h);
    return `<section class="vhz">
      <div class="eyebrow">${label} <span class="dim">· ${items.length}/${SLOTS}</span></div>
      <div class="vgrid">${items.map(x => visionCard(x, open)).join('')}</div>
      ${vDraft && !vDraft.statement && vDraft.horizon === h ? visionForm() : items.length < SLOTS ? `<button class="btn" data-act="vNew" data-v="${h}">+ Add a ${label} picture</button>` : ''}
    </section>`;
  }).join('')}

  <section class="vtimeline">
    <div class="eyebrow">Timeline <span class="dim">· everything with a date</span></div>
    ${timelineHTML()}
    ${state.settings.todoistOn ? taskAdd() : ''}
  </section>`;
}

function visionCard(x, open) {
  const w = x.image && findWall(x.image), t = today();
  const total = Math.max(1, daysBetween(x.created, x.target)), gone = Math.max(0, daysBetween(x.created, t));
  const br = bridgeOf(x), left = daysBetween(t, x.target);
  const bridge = x.horizon === '1y'
    ? br ? `<span class="up">Mission: ${esc(br.o.name)}</span>` : `<span class="down">No mission serving this yet. <button class="link" data-act="mNew" data-v="${mainMission() ? 'side' : 'main'}" data-id="${x.id}">Commit one</button></span>`
    : br ? `<span class="dim">Mission: ${esc(br.o.name)}</span>` : '';
  return `<div class="vcard">
    ${w ? `<div class="vpic" style="background-image:url('${esc(wallSrc(w))}')"></div>` : '<div class="vpic empty"></div>'}
    <div class="vbody">
      <div class="mname">${esc(x.title)}</div>
      ${x.why ? `<p class="muted small">${esc(x.why)}</p>` : ''}
      <div class="tail"><i style="--w:${Math.min(100, gone / total * 100)}%"></i></div>
      <div class="row small"><span>${fmtDate(x.target)}</span><span class="dim">${left >= 0 ? `${left > 90 ? monthsBetween(t, x.target) + ' months' : left + ' days'} left` : 'date passed: review it'}</span></div>
      <div class="small">${bridge}</div>
      ${open ? `<div class="row"><button class="link" data-act="vEdit" data-id="${x.id}">Edit</button><button class="link" data-act="vDel" data-id="${x.id}">Remove</button></div>` : ''}
    </div></div>`;
}

function visionForm() {
  const d = vDraft, hz = HORIZONS.find(h => h[0] === d.horizon), pool = wallPool(state.feed, true);
  return `<div class="card">
    <label>What it is<input id="v-title" type="text" value="${esc(d.title)}" placeholder="Porsche 911, paid in cash"></label>
    <label>Why it matters<input id="v-why" type="text" value="${esc(d.why)}" placeholder="Proof that discipline pays"></label>
    ${d.id ? `<p class="muted small">Target date: ${fmtDate(d.target)} (fixed when added)</p>`
      : `<label>Target date <span class="dim">(${hz[3]}–${hz[4]} months out; it can't move later)</span><input id="v-target" type="date" value="${esc(d.target)}" min="${addMonths(today(), hz[3])}" max="${addMonths(today(), hz[4])}"></label>`}
    ${d.horizon === '1y' ? '<p class="muted small">A 1-year item needs a mission working on it. After saving, tap “Commit one” on its card.</p>' : ''}
    <div class="flabel">Picture</div>
    <div class="wallgrid small">${pool.map(w => `<button class="wimg pick ${d.image === w.id ? 'sel' : ''}" data-act="vImg" data-id="${w.id}"><div class="wpic" style="background-image:url('${esc(wallSrc(w))}')"></div></button>`).join('')}</div>
    <label class="btn filebtn">Add your own picture<input type="file" id="addImg" accept="image/*" multiple></label>
    <div class="row"><button class="btn primary" data-act="vSave">${d.id ? 'Save' : 'Put it on the board'}</button><button class="btn" data-act="vCancel">Cancel</button></div></div>`;
}

// Todoist tasks for the next two weeks, one row per day (overdue ones sit on today).
function taskDays(t) {
  if (!state.settings.todoistOn || !state.todoist) return [];
  const by = {}, end = addDays(t, 14);
  for (const x of state.todoist.tasks || []) if (x.due && x.due <= end) (by[x.due < t ? t : x.due] = by[x.due < t ? t : x.due] || []).push(x);
  return Object.keys(by).map(d => ({ d, tasks: sortTasks(by[d]) }));
}

function timelineHTML() {
  const t = today();
  const ev = [
    ...state.projects.filter(p => p.status === 'active').map(p => {
      const fc = goalForecast(p);
      return { d: p.lockUntil, k: (p.type === 'main' ? 'Main' : 'Side') + (p.kind === 'ongoing' ? ' mission review' : ' mission finish'), n: p.name, warn: fc && fc.late ? `pace says ${fmtDate(fc.eta)}` : '' };
    }),
    ...state.vision.items.map(x => ({ d: x.target, k: 'Vision · ' + HORIZONS.find(h => h[0] === x.horizon)[1], n: x.title })),
    { d: nextWindow(), k: 'Next review window', n: 'Change the board only here' },
    ...taskDays(t),
  ].filter(e => e.d).sort((a, b) => a.d.localeCompare(b.d) || (b.tasks ? 1 : 0) - (a.tasks ? 1 : 0));
  if (ev.length <= 1) return '<p class="muted">Add missions and vision items. Their dates line up here so you can see what comes first.</p>';
  let marked = false;
  const rows = ev.map(e => {
    const pre = !marked && e.d >= t ? (marked = true, `<li class="tnow"><span>Today</span><b>${fmtDate(t)}</b></li>`) : '';
    const n = daysBetween(t, e.d);
    if (e.tasks) return pre + `<li class="tday"><span>${n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : parseKey(e.d).toLocaleDateString(undefined, { weekday: 'short' })}</span>
      <div><ul class="tlist">${e.tasks.map(x => `<li class="p${x.pri || 1}"><button class="tick" data-act="tdClose" data-id="${esc(x.id)}" aria-label="Complete"></button>
        <span class="tt">${esc(x.title)}</span>${x.due < t ? '<span class="late">overdue</span>' : ''}${!x.recurring && x.due <= t ? `<button class="link" data-act="tdLater" data-id="${esc(x.id)}">Tomorrow</button>` : ''}</li>`).join('')}</ul>
        <div class="dim small">Todoist · ${fmtDate(e.d)}</div></div></li>`;
    return pre + `<li class="${e.d < t ? 'past' : ''}"><span>${n < 0 ? Math.abs(n) + ' days ago' : n < 60 ? n + ' days' : monthsBetween(t, e.d) + ' months'}</span>
      <div><b>${esc(e.n)}</b><div class="dim small">${esc(e.k)} · ${fmtDate(e.d)}${e.warn ? ` · <em class="down">${esc(e.warn)}</em>` : ''}</div></div></li>`;
  }).join('');
  return `<ol class="tline">${rows}${marked ? '' : `<li class="tnow"><span>Today</span><b>${fmtDate(t)}</b></li>`}</ol>`;
}

// ---------- handlers ----------
function readVisionForm() {
  if (!vDraft || vDraft.statement) return;
  const v = id => { const el = $(id); return el ? el.value : undefined; };
  if (v('#v-title') !== undefined) vDraft.title = v('#v-title');
  if (v('#v-why') !== undefined) vDraft.why = v('#v-why');
  if (v('#v-target') !== undefined) vDraft.target = v('#v-target');
}
const startBoard = () => { if (!state.vision.created) state.vision.created = today(); };

Object.assign(ACTIONS, {
  vTextEdit: () => { vDraft = { statement: true, text: state.vision.text }; render(false); },
  vTextSave: () => { state.vision.text = $('#v-text').value.trim(); startBoard(); vDraft = null; save(); Sound.kept(); render(false); },
  vNew: b => {
    const hz = HORIZONS.find(h => h[0] === b.dataset.v);
    vDraft = { id: null, horizon: hz[0], title: '', why: '', image: '', target: addMonths(today(), hz[2]) };
    render(false);
  },
  vEdit: b => {
    if (!canEdit()) return alert(`The board is locked until ${fmtDate(nextWindow())}.`);
    vDraft = { ...state.vision.items.find(x => x.id === b.dataset.id) }; render(false);
  },
  vImg: b => { readVisionForm(); vDraft.image = vDraft.image === b.dataset.id ? '' : b.dataset.id; render(false); },
  vCancel: () => { vDraft = null; render(false); },
  vSave: () => {
    readVisionForm();
    const d = vDraft, hz = HORIZONS.find(h => h[0] === d.horizon);
    if (!d.title.trim()) return alert('Name it first.');
    if (!d.image) return alert('Pick a picture. The board is a picture of the life.');
    if (!d.id) {
      const m = d.target ? monthsBetween(today(), d.target) : NaN;
      if (!(m >= hz[3] && m <= hz[4])) return alert(`For ${hz[1]}, pick a date ${hz[3]}–${hz[4]} months out. Realistic, then fixed.`);
      if (!confirm(`Lock in ${fmtDate(d.target)} as the date? It can't be moved later.`)) return;
      startBoard();
      state.vision.items.push({ id: uid(), horizon: d.horizon, title: d.title.trim(), why: d.why.trim(), image: d.image, target: d.target, created: today() });
    } else {
      Object.assign(state.vision.items.find(x => x.id === d.id), { title: d.title.trim(), why: d.why.trim(), image: d.image });
    }
    vDraft = null; save(); Sound.complete(); render(false);
  },
  vDel: b => {
    if (!canEdit()) return alert(`The board is locked until ${fmtDate(nextWindow())}.`);
    if (!confirm('Take this off the board?')) return;
    state.vision.items = state.vision.items.filter(x => x.id !== b.dataset.id); save(); render(false);
  },
});

document.addEventListener('input', ev => { if (/^v-/.test(ev.target.id || '')) readVisionForm(); });
