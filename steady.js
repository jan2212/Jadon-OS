// steady.js: emotional regulation. Name it → pick a tool → re-rate. Before/after is logged, so you learn what works for you.

let sMode = 'home';
let sDraft = null;          // { emotion, before, halt[], trigger, tool, reframe{}, started }
let sBreathMin = 2;
let sTimers = [];
let sVerseSeed = '';

function steadyStop() { sTimers.forEach(t => { clearTimeout(t); clearInterval(t); }); sTimers = []; }
const fmtMs = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
// v3: Steady is a sheet, not a screen. Now = regulate; Reflect = New Me (Perfection + Boundaries).
let sTab = 'now';
const steadyShown = () => !!document.querySelector('#sheetwrap .sheet.steady');
function steadySheetHTML() {
  return `<div class="row steadyhead"><div class="seg">${[['now', 'Now'], ['reflect', 'Reflect']].map(([k, l]) => `<button class="${sTab === k ? 'on' : ''}" data-act="sTab" data-v="${k}">${l}</button>`).join('')}</div>
    <button class="link" data-act="sheetClose">Close</button></div>
    <div class="steadybody">${sTab === 'reflect' ? viewNewMe() : viewSteady()}</div>`;
}
function steadyOpen(tab) {
  if (tab) sTab = tab;
  if (sTab === 'reflect') shEnter();
  openSheet(steadySheetHTML(), { label: 'Steady', cls: 'steady' });
}
function steadyRefresh(top) {
  if (!steadyShown()) return;
  const sh = document.querySelector('#sheetwrap .sheet'), y = sh.scrollTop;
  openSheet(steadySheetHTML(), { label: 'Steady', cls: 'steady' });
  sh.scrollTop = top ? 0 : y;
}
function steadyClosed() { steadyStop(); if (['breathe', 'urge'].includes(sMode)) sMode = 'after'; }
const sRender = () => { if (steadyShown()) { render(false); steadyRefresh(true); } else steadyOpen(); };

function viewSteady() {
  switch (sMode) {
    case 'check': return steadyCheck();
    case 'tool': return steadyTool();
    case 'breathe': return `<section class="steady-tool">
        <div class="eyebrow">Cyclic sigh · Balban et al., 2023</div>
        <div class="orbwrap"><div id="orb" class="orb"></div><div id="bPhase" class="bphase">Ready</div></div>
        <div class="btime" id="bTime">${sBreathMin}:00</div>
        <p class="muted center">Two breaths in through the nose, the second one short to top up. Then one long, slow breath out through the mouth.</p>
        <div class="row center"><button class="btn primary" data-act="sAfter">Done</button></div></section>`;
    case 'urge': return `<section class="steady-tool">
        <div class="eyebrow">Urge surfing · Bowen & Marlatt, 2009</div>
        <svg class="wave" viewBox="0 0 400 120" preserveAspectRatio="none"><path class="w1" d="M0 70 Q 50 30 100 70 T 200 70 T 300 70 T 400 70 V120 H0Z"/><path class="w2" d="M0 80 Q 50 50 100 80 T 200 80 T 300 80 T 400 80 V120 H0Z"/></svg>
        <div class="btime" id="uTime">0:00</div>
        <p class="uprompt" id="uPrompt">${URGE_PROMPTS[0]}</p>
        <div class="row center"><button class="btn primary" data-act="sAfter">It passed</button><button class="btn" data-act="sTool" data-v="breathe">Add breathing</button></div>
        <p class="dim small center">Ride it 10 minutes. You can watch it without obeying it.</p></section>`;
    case 'reframe': return `<section>
        <div class="eyebrow">Reappraisal · Gross, 1998</div>
        ${REFRAME_QS.map(([k, q]) => `<label>${q}<textarea rows="2" data-rf="${k}">${esc((sDraft.reframe || {})[k])}</textarea></label>`).join('')}
        <button class="btn primary wide" data-act="sAfter">Done</button></section>`;
    case 'after': return `<section class="steady-tool">
        <div class="eyebrow">Re-rate</div>
        <p class="big">${esc(sDraft.emotion)}: where is it now?</p>
        <p class="muted">Before: ${sDraft.before}/10</p>
        <div class="ctl scale10">${[...Array(11).keys()].map(n => `<button class="opt" data-act="sSave" data-v="${n}">${n}</button>`).join('')}</div></section>`;
    default: return steadyHome();
  }
}

function steadyHome() {
  const R = state.regulate;
  const byTool = {}; R.filter(r => r.after != null).forEach(r => { (byTool[r.tool || 'none'] = byTool[r.tool || 'none'] || []).push(r.before - r.after); });
  const halt = {}; R.forEach(r => (r.halt || []).forEach(h => { halt[h] = (halt[h] || 0) + 1; }));
  const tod = { Morning: 0, Afternoon: 0, Evening: 0, 'Late night': 0 };
  R.filter(r => r.emotion === 'Urge').forEach(r => { const h = new Date(r.at).getHours(); tod[h < 12 && h >= 5 ? 'Morning' : h < 17 && h >= 5 ? 'Afternoon' : h < 22 && h >= 5 ? 'Evening' : 'Late night']++; });
  const toolName = { breathe: 'Breathing', urge: 'Urge surf', reframe: 'Reframe', none: 'Naming only' };
  return `
  <section class="steady-hero">
    <h1 class="headline"><span style="--w:0">STEADY.</span></h1>
    <p class="muted">Name it. Breathe. Choose the next move. The feeling is real; it doesn't get the final say.</p>
  </section>
  <section class="sos">
    <button class="sosbtn urge" data-act="sStart" data-v="Urge"><b>I feel an urge</b><span>Surf it. Don't obey it.</span></button>
    <button class="sosbtn" data-act="sStart" data-v="Stressed"><b>I'm overwhelmed</b><span>Breathe first. Then think.</span></button>
    <button class="sosbtn" data-act="sStart" data-v=""><b>Name what I feel</b><span>Name it to tame it.</span></button>
    <button class="sosbtn ghostb" data-act="sQuick"><b>1-minute breath</b><span>No questions.</span></button>
  </section>
  <section>
    <div class="eyebrow">STOP <span class="dim">· DBT, Linehan</span></div>
    <div class="stop"><div><b>S</b>top. Freeze. Don't act yet.</div><div><b>T</b>ake a step back. One slow breath.</div><div><b>O</b>bserve. What am I feeling? What's actually happening?</div><div><b>P</b>roceed: what would the man I'm becoming do?</div></div>
  </section>
  <section>
    <div class="eyebrow">What works for you <span class="dim">· ${R.length} check-ins</span></div>
    ${R.length < 5 ? `<p class="muted">After 5 check-ins this shows which tools actually bring your intensity down, and when urges hit. ${R.length}/5.</p>` : `
      <div class="gaps">${Object.entries(byTool).map(([k, v]) => `<div class="gap"><div class="row"><span>${toolName[k] || k}</span><span class="dim">avg drop ${r1(avg(v))} · ${v.length}×</span></div>
        <div class="gbar"><i style="--w:${Math.max(0, Math.min(100, avg(v) * 10))}%"></i></div></div>`).join('')}</div>
      ${Object.keys(halt).length ? `<p class="small"><span class="dim">HALT</span> ${Object.entries(halt).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(' · ')}</p>` : ''}
      ${Object.values(tod).some(Boolean) ? `<p class="small"><span class="dim">Urges by time</span> ${Object.entries(tod).map(([k, n]) => `${k} ${n}`).join(' · ')}</p>` : ''}`}
  </section>`;
}

function steadyCheck() {
  const d = sDraft;
  return `<section>
    <div class="eyebrow">Name it · Lieberman et al., 2007</div>
    <div class="flabel">What is it?</div>
    <div class="ctl">${Object.keys(EMOTIONS).map(k => `<button class="chip ${d.emotion === k ? 'sel' : ''} ${EMOTIONS[k].tool ? '' : 'pos'}" data-act="sEmo" data-v="${k}">${k}</button>`).join('')}</div>
    <div class="flabel" style="margin-top:18px">How strong? <span class="hint">0 nothing · 10 overwhelming</span></div>
    <div class="ctl scale10">${[...Array(11).keys()].map(n => `<button class="opt ${d.before === n ? 'sel' : ''}" data-act="sInt" data-v="${n}">${n}</button>`).join('')}</div>
    <div class="flabel" style="margin-top:18px">HALT check <span class="hint">am I…</span></div>
    <div class="ctl">${HALT.map(h => `<button class="chip ${d.halt.includes(h) ? 'sel' : ''}" data-act="sHalt" data-v="${h}">${h}</button>`).join('')}</div>
    <label style="margin-top:18px">What set it off? (optional)<input type="text" id="s-trig" value="${esc(d.trigger)}"></label>
    <button class="btn primary wide" data-act="sNext">Next</button>
  </section>`;
}

function steadyTool() {
  const d = sDraft, E = EMOTIONS[d.emotion];
  const verse = pickContent(state.feed, 'verse', sVerseSeed, E.tags);
  const haltTips = { Hungry: 'Eat something real first.', Angry: 'Move your body before you speak.', Lonely: 'Message one person now.', Tired: 'Your judgement is down. Decide nothing big tonight.' };
  const btn = (k, l) => `<button class="btn ${E.tool === k ? 'primary' : ''}" data-act="sTool" data-v="${k}">${l}</button>`;
  return `<section>
    <div class="eyebrow">Named</div>
    <p class="big">${esc(d.emotion)} · ${d.before}/10</p>
    <p class="muted">Naming it already turns the volume down.</p>
  </section>
  ${d.halt.length ? `<section><div class="eyebrow">HALT first</div>${d.halt.map(h => `<p>${h}: ${haltTips[h]}</p>`).join('')}</section>` : ''}
  <section><div class="eyebrow">Opposite action</div><p class="big">${esc(E.opposite)}</p></section>
  ${verse ? `<section class="verse"><p class="vtext">${esc(verse.text)}</p><div class="vref">${esc(verse.ref)}</div></section>` : ''}
  ${(() => { const l = pickLesson(sVerseSeed, E.tags); return l ? `<section class="lesson" data-act="lesson" data-id="${l.book.id}"><div class="eyebrow">Wisdom <span class="dim">· ${esc(l.book.title)}</span></div><h3 class="lt">${esc(l.t)}</h3><p>${esc(l.x)}</p><p class="apply"><b>Now.</b> ${esc(l.a)}</p></section>` : ''; })()}
  <section><div class="eyebrow">Tool</div>
    <div class="row">${btn('breathe', 'Breathe')}${btn('urge', 'Urge surf')}${btn('reframe', 'Reframe')}</div>
    <button class="link" data-act="sAfter" style="margin-top:10px">I'm OK now: re-rate</button></section>`;
}

function startBreath() {
  steadyStop();
  const end = Date.now() + sBreathMin * 60000;
  const phase = (txt, ms, scale) => {
    const o = $('#orb'), l = $('#bPhase'); if (!o) return;
    o.style.transitionDuration = ms + 'ms'; o.style.transform = `scale(${scale})`; l.textContent = txt;
    Sound.breath();
  };
  const cycle = () => {
    if (Date.now() >= end) { Sound.complete(); return ACTIONS.sAfter(); }
    phase('Breathe in', 2000, 0.85);
    sTimers.push(setTimeout(() => phase('In again', 1000, 1), 2000));
    sTimers.push(setTimeout(() => phase('Slow out…', 6000, 0.45), 3000));
    sTimers.push(setTimeout(cycle, 9000));
  };
  sTimers.push(setTimeout(cycle, 600));
  sTimers.push(setInterval(() => { const el = $('#bTime'); if (el) el.textContent = fmtMs(end - Date.now()); }, 500));
}

function startUrge() {
  steadyStop();
  const t0 = Date.now();
  let i = 0;
  sTimers.push(setInterval(() => {
    const el = $('#uTime'); if (el) el.textContent = fmtMs(Date.now() - t0);
    const n = Math.floor((Date.now() - t0) / 30000) % URGE_PROMPTS.length;
    if (n !== i) { i = n; const p = $('#uPrompt'); if (p) { p.classList.remove('fade'); void p.offsetWidth; p.classList.add('fade'); p.textContent = URGE_PROMPTS[n]; } }
    if (Date.now() - t0 >= 600000 && !sDraft.tenMin) { sDraft.tenMin = true; Sound.complete(); toast('Ten minutes', 'You watched it without obeying it. That rewires the loop.'); }
  }, 500));
}

Object.assign(ACTIONS, {
  sTab: b => { sTab = b.dataset.v; if (sTab === 'reflect') shEnter(); Sound.tap(); steadyRefresh(true); },
  steadyOpen: b => steadyOpen(b.dataset.v || 'now'),
  sStart: b => { sDraft = { emotion: b.dataset.v, before: null, halt: [], trigger: '', tool: null, reframe: {}, started: new Date().toISOString() }; sVerseSeed = String(Date.now()); sMode = 'check'; Sound.tap(); sRender(); },
  sQuick: () => { sDraft = { emotion: 'Stressed', before: null, halt: [], trigger: '', tool: 'breathe', reframe: {}, quick: true }; sBreathMin = 1; sMode = 'breathe'; sRender(); startBreath(); },
  sEmo: b => { sDraft.emotion = b.dataset.v; Sound.tap(); sRender(); },
  sInt: b => { sDraft.before = Number(b.dataset.v); Sound.tap(); render(false); },
  sHalt: b => { const h = b.dataset.v; sDraft.halt = sDraft.halt.includes(h) ? sDraft.halt.filter(x => x !== h) : [...sDraft.halt, h]; render(false); },
  sNext: () => {
    if (!sDraft.emotion) return alert('Pick what you feel. Naming it is the first move.');
    if (sDraft.before == null) return alert('Rate how strong it is.');
    if (!EMOTIONS[sDraft.emotion].tool) { saveReg(null); Sound.kept(); toast('Logged', 'Notice what led here. That\'s your recipe.'); sMode = 'home'; return sRender(); }
    sMode = 'tool'; sRender();
  },
  sTool: b => {
    sDraft.tool = b.dataset.v; sMode = b.dataset.v; sRender();
    if (sMode === 'breathe') startBreath();
    if (sMode === 'urge') startUrge();
  },
  sAfter: () => {
    steadyStop();
    if (sDraft.quick) { state.regulate.push({ at: new Date().toISOString(), emotion: 'Quick breath', tool: 'breathe', before: null, after: null, halt: [] }); save(); sDraft = null; sMode = 'home'; toast('Done', 'Long exhales tell your body it\'s safe.'); checkAchievements(); return sRender(); }
    sMode = 'after'; sRender();
  },
  sSave: b => {
    const after = Number(b.dataset.v);
    saveReg(after);
    const drop = sDraft.before - after;
    if (drop > 0) { Sound.kept(); toast(`Down ${drop} point${drop > 1 ? 's' : ''}`, 'That\'s regulation. Logged.'); }
    else toast('Logged', 'Still there. Try another tool, or move your body. It will pass.');
    sDraft = null; sMode = 'home'; checkAchievements(); sRender();
  },
});

function saveReg(after) {
  const d = sDraft;
  state.regulate.push({ at: new Date().toISOString(), date: today(), emotion: d.emotion, before: d.before, after, halt: d.halt, trigger: d.trigger, tool: d.tool, reframe: d.reframe });
  save();
}

document.addEventListener('input', ev => {
  if (!sDraft) return;
  if (ev.target.id === 's-trig') sDraft.trigger = ev.target.value;
  if (ev.target.dataset.rf) sDraft.reframe[ev.target.dataset.rf] = ev.target.value;
});
