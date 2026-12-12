// jarvis.js: Report in, and the two mission coaches (Jarvis spec parts 4–6).
// The brain lives in your Apps Script (Code.gs → jarvis), which holds the API key, reads WHO I AM from your Sheet,
// and keeps patience, the open commitment and lockouts. This screen sends your report and shows what comes back.
// Never locked: Steady, the Log, and a message about your safety.

let jvSeg = 'talk';      // 'talk' | 'body' | 'build'
let jvBusy = false;

function defaultMilestones() {
  return [
    'Run a small open model locally (e.g. Ollama) and chat with it from the terminal',
    'Call it from a small script',
    'Point Jarvis at the local model on your laptop as a test',
    'Explain a transformer in your own words (write it up and show someone)',
    'Fine-tune a small model on your own data',
    'Deploy something someone else can use',
  ].map((t, i) => ({ id: 'ms' + i, t, done: '' }));
}

// ---------- Shared helpers (Home, locks) ----------
const jv = () => state.jarvis;
const jvLocked = () => jv().lockedUntil && Date.now() < jv().lockedUntil;
const hhmm = ms => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
function dueText(ms) {
  const d = ms - Date.now(), m = Math.round(Math.abs(d) / 60000), h = Math.floor(m / 60), txt = h ? `${h}h ${String(m % 60).padStart(2, '0')}m` : `${m} min`;
  return d >= 0 ? `${txt} left` : `overdue by ${txt}`;
}
const patMarks = n => [0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('');

// Today's work, which earns the Library and the deep stats: your word is set, and one mission action is done.
function earned() {
  const t = today(), word = !!(state.days[t] && state.days[t].promise), ms = missions();
  const acted = ms.some(p => isOngoing(p) ? (p.shows || []).includes(t) : ((p.measure && p.measure.entries) || []).some(x => x.date === t));
  return { ok: word && acted, word, acted, ms: ms.length };
}
function lockCard(what, verb = 'opens') {
  const e = earned(), o = jv().open;
  return `<section class="lockcard">
    <div class="eyebrow">Locked <span class="dim">· opens again each day</span></div>
    <h1 class="headline"><span style="--w:0">Earn</span> <span style="--w:1" class="tone">it.</span></h1>
    <p>${esc(what)} ${verb} when today's work is done.</p>
    <ul class="lockl">
      <li class="${e.word ? 'ok' : ''}">${e.word ? '✓' : '○'} Your word for today is set</li>
      <li class="${e.acted ? 'ok' : ''}">${e.acted ? '✓' : '○'} Today's mission action is done <span class="dim">(either mission)</span></li>
    </ul>
    ${o && !o.done ? `<p class="muted">Jarvis's action: <b>${esc(o.action)}</b></p>` : ''}
    <div class="row">${!e.word ? `<button class="btn primary" data-act="nav" data-v="home">Give my word</button>` : ''}
      ${!e.acted ? `<button class="btn ${e.word ? 'primary' : ''}" data-act="${e.ms ? 'bRoomGo' : 'nav'}" data-v="${e.ms ? 'missions' : 'become'}">${e.ms ? 'Show up for a mission' : 'Commit a mission'}</button>` : ''}</div>
    <p class="dim small">Steady and the Log are never locked.</p>
  </section>`;
}

// A few short lines for Home's order section. Only what needs saying.
function jarvisHomeLines() {
  const o = jv().open, g = ledger(), dr = drift(state), out = [];
  if (jvLocked()) out.push(`<div class="jvline down">Jarvis is quiet until ${hhmm(jv().lockedUntil)}. You know what's outstanding.</div>`);
  if (o && !o.done) out.push(`<div class="jvline">Your action: <b>${esc(o.action)}</b> · <span class="${o.deadline < Date.now() ? 'down' : 'dim'}" data-due="${o.deadline}">${dueText(o.deadline)}</span></div>`);
  if (dr && dr.level) out.push(`<div class="jvline down" data-act="nav" data-v="jarvis">${dr.level === 'hard' ? 'Hard drift' : 'Drift'}: ${esc(dr.signals.slice(0, 3).join(', '))}${dr.signals.length > 3 ? ` and ${dr.signals.length - 3} more` : ''}. This is the fade. Adjust the plan, don't drop the goal.</div>`);
  if (g.owed) out.push(`<div class="jvline ${g.overdue ? 'down' : ''}" data-act="goStats">${rands(g.owed)} owed to Giving${g.overdue ? ` · ${rands(g.overdue)} past 48 hours. Set it aside today.` : ''}</div>`);
  return out.join('');
}

// ---------- What gets sent (private details stay out: no slip tags, notes or stronghold) ----------
const JV_KEYS = ['bed', 'wake', 'bible', 'gym', 'gymQ', 'protein', 'dietQ', 'scrollMin', 'readMin', 'napMin', 'porn', 'overthink', 'spokeUp',
  'morale', 'output', 'drinks', 'cigs', 'llmMin', 'llmDid', 'weight', 'promise', 'kept', 'brokeWhy'];
function jvDay(k) {
  const e = state.days[k]; if (!e) return null;
  const o = { date: k }; JV_KEYS.forEach(x => { if (e[x] !== undefined && e[x] !== '') o[x] = e[x]; });
  return Object.keys(o).length > 1 ? o : null;
}
function jvPayload(message) {
  const t = today(), g = ledger(), talk = jv().talk.filter(m => m.role === 'user' || m.role === 'jarvis');
  const hist = [];
  for (const m of talk.slice(-8)) {
    const role = m.role === 'user' ? 'user' : 'assistant', last = hist[hist.length - 1];
    if (last && last.role === role) last.content += '\n' + m.text; else hist.push({ role, content: m.text });
  }
  while (hist.length && hist[0].role !== 'user') hist.shift();
  if (hist.length && hist[hist.length - 1].role === 'user') hist.pop();   // the new message follows an assistant turn
  return {
    message, history: hist,
    today: jvDay(t) || { date: t }, last14: lastN(14).map(jvDay).filter(Boolean),
    missions: missions().map(p => ({ name: p.name, type: p.type, kind: isOngoing(p) ? 'ongoing' : 'finish', why: p.why || '',
      perWeek: p.perWeek, shownThisWeek: isOngoing(p) ? weekShows(p) : undefined, actedToday: isOngoing(p) ? (p.shows || []).includes(t) : undefined })),
    ledgerOwed: g.owed, ledgerOverdue: g.overdue, drift: drift(state), earnedToday: earned().ok,
    firstToday: !talk.some(m => m.role === 'user' && dkey(new Date(m.at)) === t),
    targets: { gymPerWeek: state.settings.gymPerWeek, llmHoursPerWeek: state.settings.llmHours },
  };
}
function jvApply(j) {
  const J = jv();
  ['patience', 'open', 'lockedUntil', 'lockouts'].forEach(k => { if (j[k] !== undefined) J[k] = j[k]; });
  J.at = new Date().toISOString();
}

// ---------- Screen ----------
function viewJarvis() {
  const seg = `<div class="seg">${[['talk', 'Report in'], ['body', 'Body'], ['build', 'LLM']].map(([k, l]) =>
    `<button class="${jvSeg === k ? 'on' : ''}" data-act="jvSeg" data-v="${k}">${l}</button>`).join('')}</div>`;
  return seg + (jvSeg === 'body' ? bodyCoach() : jvSeg === 'build' ? buildCoach() : talkView());
}

function talkView() {
  const J = jv(), o = J.open, dr = drift(state), connected = !!(state.settings.sheetUrl && state.settings.sheetSecret);
  const msgs = J.talk.slice(-16);
  return `<section class="jvhead">
    <div class="eyebrow">Jarvis <span class="pat" title="Patience">${patMarks(J.patience)}</span> <span class="dim">patience</span></div>
    <h1 class="headline"><span style="--w:0">Report</span> <span style="--w:1" class="tone">in.</span></h1>
    <p class="muted">What you did, what you didn't, what's in the way. Plainly. To talk, tap the mic on your keyboard.</p>
  </section>
  ${!connected ? `<div class="card"><p>Jarvis needs your Apps Script connection.</p><p class="muted">Settings → Connection, then the Jarvis steps in the README (API key, WHO I AM in the Sheet).</p></div>` : ''}
  ${jvLocked() ? `<div class="card jvlock"><div class="eyebrow">Locked out</div><p>No plans, no talk until ${hhmm(J.lockedUntil)}. Only the outstanding action.</p>
    <p class="dim small">Steady and the Log stay open. If you're not safe, say so here: that always gets through.</p></div>` : ''}
  ${o && !o.done ? `<div class="card jvopen ${o.deadline < Date.now() ? 'over' : ''}">
    <div class="eyebrow">Open commitment</div><p class="big">${esc(o.action)}</p>
    <div class="row"><span class="${o.deadline < Date.now() ? 'down' : 'dim'}">Due ${hhmm(o.deadline)} · <span data-due="${o.deadline}">${dueText(o.deadline)}</span></span>
    <button class="btn primary" data-act="jvDone" ${jvBusy ? 'disabled' : ''}>I did it</button></div></div>` : ''}
  ${dr && dr.level ? `<div class="jvline down">${dr.level === 'hard' ? 'Hard drift' : 'Drift'}: ${esc(dr.signals.join(', '))}.</div>` : ''}
  <section class="jvthread">${msgs.length ? msgs.map(m => `<div class="jvmsg ${m.role}">
      ${m.role === 'jarvis' && m.pattern ? `<div class="jvtag">${esc(m.pattern)}</div>` : ''}
      <p>${esc(m.text)}</p>
      ${m.role === 'jarvis' && m.action ? `<div class="jvact"><span class="dim">Do</span> ${esc(m.action)}${m.deadline ? ` <span class="dim">· by ${hhmm(m.deadline)}</span>` : ''}</div>` : ''}
      <div class="dim small">${new Date(m.at).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</div></div>`).join('')
    : '<p class="muted">Nothing yet. Start with where you actually are today.</p>'}
    ${jvBusy ? '<div class="jvmsg jarvis busy"><p>…</p></div>' : ''}</section>
  <div class="jvcomp"><textarea id="jv-msg" rows="3" placeholder="Report in…" ${jvBusy ? 'disabled' : ''}></textarea>
    <button class="btn primary" data-act="jvSend" ${jvBusy || !connected ? 'disabled' : ''}>Send</button></div>`;
}

// ---------- Body coach: judge the trend, not the mirror ----------
function weekRows(n) {
  const w0 = weekStart(today());
  return Array.from({ length: n }, (_, i) => addDays(w0, -7 * (n - 1 - i))).map(wk => {
    const es = Array.from({ length: 7 }, (_, j) => state.days[addDays(wk, j)]).filter(Boolean);
    const sum = k => es.reduce((a, e) => a + (Number(e[k]) || 0), 0);
    return { wk, gym: es.filter(e => e.gym === 1).length, gymQ: avg(es.map(e => e.gymQ)), protein: es.filter(e => e.protein === 1).length,
      drinks: sum('drinks'), cigs: sum('cigs'), llm: sum('llmMin'), current: wk === w0 };
  });
}
const wAvg = (end) => avg(lastN(7, end).map(k => (state.days[k] || {}).weight));
function bodyCoach() {
  const s = state.settings, rows = weekRows(4), now = wAvg(today()), then = wAvg(addDays(today(), -28));
  const trend = now == null ? 'Log your weight on Mondays and the 7-day average appears here.'
    : then == null ? `7-day average: <b>${r1(now)} kg</b>. The 4-week trend shows once there's a month of data.`
    : `7-day average <b>${r1(now)} kg</b>, ${now <= then ? `down ${r1(then - now)}` : `up ${r1(now - then)}`} kg on 4 weeks ago.`;
  return `<section class="jvhead"><div class="eyebrow">Mission · Body</div>
    <h1 class="headline"><span style="--w:0">Trend,</span> <span style="--w:1" class="tone">not mirror.</span></h1>
    <p class="muted">Progress is the last four weeks, never how you look today. When effort slips, refine the strategy (lighter session, simpler meals, earlier bed). Never drop the goal.</p></section>
  <div class="card"><p>${trend}</p></div>
  <div class="card"><table class="jvtab"><tr><th>Week of</th><th>Gym</th><th>Quality</th><th>Protein</th><th>Drinks</th><th>Cigs</th></tr>
    ${rows.map(r => `<tr class="${r.current ? 'cur' : ''}"><td>${fmtShort(r.wk)}</td><td class="${r.gym >= (s.gymPerWeek || 4) ? 'up' : ''}">${r.gym}/${s.gymPerWeek || 4}</td>
      <td>${r1(r.gymQ)}</td><td>${r.protein}/7</td><td class="${r.drinks ? 'down' : ''}">${r.drinks}</td><td class="${r.cigs ? 'down' : ''}">${r.cigs}</td></tr>`).join('')}</table>
    <p class="dim small">Targets: gym ${s.gymPerWeek || 4}×/week, quality 3+, protein most days, 0 drinks, 0 cigarettes. Change them in Settings → Jarvis.</p></div>
  <div class="row"><button class="btn primary" data-act="jvAsk" data-v="Body check-in. Look at my last 4 weeks and tell me the one adjustment for this week.">Ask Jarvis about Body</button></div>`;
}

// ---------- LLM coach: smaller step, same direction ----------
function buildCoach() {
  const s = state.settings, rows = weekRows(4), goal = (Number(s.llmHours) || 5) * 60, ms = state.coach.milestones;
  const cur = ms.find(m => !m.done);
  const did = Object.keys(state.days).sort().reverse().map(k => ({ k, t: state.days[k].llmDid, m: state.days[k].llmMin })).filter(x => x.t).slice(0, 8);
  return `<section class="jvhead"><div class="eyebrow">Mission · LLM</div>
    <h1 class="headline"><span style="--w:0">Stay with</span> <span style="--w:1" class="tone">the hard part.</span></h1>
    <p class="muted">Feeling dumb is the price of entry. When you're stuck: extend the timeline, keep the goal. Smaller step, same direction.</p></section>
  <div class="card"><div class="eyebrow">Hands-on minutes <span class="dim">· target ${goal} a week</span></div>
    ${rows.map(r => `<div class="row small"><span class="${r.current ? '' : 'dim'}">Week of ${fmtShort(r.wk)}</span><span><b>${r.llm}</b> <span class="dim">min</span></span></div>
      <div class="gbar"><i style="--w:${Math.min(100, r.llm / goal * 100)}%"></i></div>`).join('')}</div>
  <div class="card"><div class="eyebrow">The route <span class="dim">· edit it, it's not gospel</span></div>
    <ol class="mslist">${ms.map(m => `<li class="${m.done ? 'done' : m === cur ? 'cur' : ''}">
      <button class="tick ${m.done ? 'on' : ''}" data-act="msTog" data-id="${m.id}" aria-label="${m.done ? 'Not done' : 'Done'}">${m.done ? '✓' : ''}</button>
      <span>${esc(m.t)}${m.done ? ` <span class="dim small">· ${fmtShort(m.done)}</span>` : m === cur ? ' <span class="dim small">· now</span>' : ''}</span>
      <button class="msdel" data-act="msDel" data-id="${m.id}" aria-label="Remove">×</button></li>`).join('')}</ol>
    <div class="tadd word"><input id="ms-new" type="text" placeholder="Add a milestone"><button class="btn" data-act="msAdd">Add</button></div></div>
  ${did.length ? `<div class="card"><div class="eyebrow">What you built or understood</div>
    <ul class="ledger">${did.map(x => `<li><span class="dim">${fmtShort(x.k)}${x.m ? ` · ${x.m} min` : ''}</span> ${esc(x.t)}</li>`).join('')}</ul></div>` : ''}
  <div class="row"><button class="btn primary" data-act="jvAsk" data-v="LLM check-in. Current milestone: ${esc(cur ? cur.t : 'all done')}. What's the next smallest step?">Ask Jarvis about LLM</button></div>`;
}

// ---------- Talking to the brain ----------
const jvScroll = () => { const t = document.querySelector('.jvthread'); if (t && t.lastElementChild) t.lastElementChild.scrollIntoView({ block: 'end' }); };
async function jvSend(text) {
  const msg = String(text || '').trim();
  if (!msg || jvBusy) return;
  const J = jv(), at = () => new Date().toISOString();
  const payload = jvPayload(msg);
  J.talk.push({ role: 'user', text: msg, at: at() });
  jvBusy = true; jvSeg = 'talk'; save(); render(false); jvScroll();
  try {
    const j = await Storage.jarvis(state, payload);
    jvApply(j);
    J.talk.push({ role: 'jarvis', text: j.reply, pattern: j.pattern || '', action: j.action || '', deadline: j.deadline || 0, at: at() });
    if (j.action && j.open && j.open.action === j.action) { Sound.kept(); toast('Committed', `${j.action} · by ${hhmm(j.deadline)}`); }
    if (j.done) { Sound.complete(); }
    if (j.locked && !j.safety) Sound.low();
    if (state.settings.jarvisVoice && j.reply) { speakingBook = null; const line = [[j.reply, 0]]; if (premiumOn()) sayPremium(line); else say(line); }
  } catch (e) {
    J.talk.push({ role: 'note', text: 'Jarvis could not answer: ' + e.message, at: at() });
  }
  J.talk = J.talk.slice(-60);
  jvBusy = false; save(); render(false); jvScroll();
}

// Opening the screen: fetch the latest patience / commitment / lockout (deadlines may have passed).
async function jvEnter() {
  if (!state.settings.sheetUrl || !state.settings.sheetSecret || !navigator.onLine) return;
  try { const j = await Storage.jarvis(state, { op: 'state' }); jvApply(j); save(); if (view === 'jarvis' && !jvBusy && document.activeElement.id !== 'jv-msg') render(false); }
  catch (e) { /* offline or not set up yet: show what we have */ }
}

Object.assign(ACTIONS, {
  jvSeg: b => { jvSeg = b.dataset.v; render(false); },
  jvSend: () => { const el = $('#jv-msg'); if (el) jvSend(el.value); },
  jvDone: () => { const o = jv().open; if (o) jvSend(`Done: ${o.action}.`); },
  jvAsk: b => jvSend(b.dataset.v),
  msTog: b => { const m = state.coach.milestones.find(x => x.id === b.dataset.id); m.done = m.done ? '' : today(); state.coach.at = new Date().toISOString();
    save(); if (m.done) { Sound.unlock(); toast('Milestone', m.t, 'gold'); } else Sound.tap(); render(false); },
  msDel: b => { if (!confirm('Remove this milestone?')) return; state.coach.milestones = state.coach.milestones.filter(x => x.id !== b.dataset.id); state.coach.at = new Date().toISOString(); save(); render(false); },
  msAdd: () => { const v = $('#ms-new').value.trim(); if (!v) return $('#ms-new').focus();
    state.coach.milestones.push({ id: uid(), t: v, done: '' }); state.coach.at = new Date().toISOString(); save(); render(false); },
});

// Ctrl/Cmd + Enter sends from the keyboard.
document.addEventListener('keydown', e => { if (e.target.id === 'jv-msg' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); jvSend(e.target.value); } });
