// partner.js: the app as accountability partner.
//   Ship     = every week, put one real thing in front of real people, and write down what they said (especially what stung).
//              Working alone is safe; nobody can tell you it's not good. Growth comes from exposure to that feedback.
//   Your word = one promise each morning, judged honestly each evening. Broken ones need a real reason, not an excuse.
//   Partner  = the one thing that most needs saying today, said plainly.

let shipForm = null;   // null | 'plan' | 'feedback'
let wordBreak = null;  // day key whose promise is being marked broken

// ---------- Ship: helpers ----------
const shipOf = wk => state.ships.find(x => x.week === wk);
const shippedWeeks = () => new Set(state.ships.filter(x => x.shipped).map(x => x.week));
function shipStreak() {
  const done = shippedWeeks(); let wk = weekStart(today()), n = 0;
  if (!done.has(wk)) wk = addDays(wk, -7);           // this week isn't over yet
  while (done.has(wk)) { n++; wk = addDays(wk, -7); }
  return n;
}
const lastShip = () => state.ships.filter(x => x.shipped).sort((a, b) => b.shipped.localeCompare(a.shipped))[0];
const pendingFeedback = () => state.ships.find(x => x.shipped && !x.said && !x.skipFb);

function shipBlock() {
  const t = today(), wk = weekStart(t), x = shipOf(wk), left = 7 - daysBetween(wk, t);
  const fb = pendingFeedback();
  let body;
  if (fb && shipForm === 'feedback') body = `
    <p class="muted">${esc(fb.what)} → ${esc(fb.who)}. Write it down while it's fresh, especially the part you'd rather not hear.</p>
    <label>What did they actually say?<textarea id="sh-said" rows="2"></textarea></label>
    <label>What stung? <span class="dim">(the useful part)</span><textarea id="sh-stung" rows="2"></textarea></label>
    <label>What will you change because of it?<input id="sh-change" type="text"></label>
    <div class="row"><button class="btn primary" data-act="shipFbSave" data-id="${fb.id}">Save</button><button class="btn" data-act="shipCancel">Later</button>
      <button class="link" data-act="shipNoFb" data-id="${fb.id}">Nobody responded</button></div>`;
  else if (fb) body = `<p><b>${esc(fb.what)}</b> went out. What did they say?</p>
    <div class="row"><button class="btn primary" data-act="shipFb">Write the feedback</button></div>`;
  else if (!x && shipForm === 'plan') body = `
    <label>What will you put out?<input id="sh-what" type="text" placeholder="SORTD landing page, a post, a pitch, a draft"></label>
    <label>In front of whom?<input id="sh-who" type="text" placeholder="3 potential customers, my mentor, LinkedIn"></label>
    <div class="row"><button class="btn primary" data-act="shipPlan">Commit</button><button class="btn" data-act="shipCancel">Cancel</button></div>`;
  else if (!x) body = `<p>Nothing committed this week. ${left} day${left === 1 ? '' : 's'} left.</p>
    <p class="muted">Work nobody sees can't be judged, so it can't get better. Name one thing and the people who'll see it.</p>
    <div class="row"><button class="btn primary" data-act="shipNew">Commit this week's ship</button></div>`;
  else if (!x.shipped) body = `<p><b>${esc(x.what)}</b> <span class="dim">→</span> ${esc(x.who)}</p>
    <p class="muted">${left} day${left === 1 ? '' : 's'} left this week.</p>
    <div class="row"><button class="btn primary" data-act="shipDone" data-id="${x.id}">It's out. Shipped.</button></div>`;
  else body = `<p>✓ <b>${esc(x.what)}</b> <span class="dim">→ ${esc(x.who)}</span></p>${x.change ? `<p class="muted">Changing: ${esc(x.change)}</p>` : ''}`;
  const st = shipStreak();
  return `<div class="eyebrow">Ship <span class="dim">· ${st ? `${st}-week streak` : 'in front of someone, every week'}</span></div>${body}`;
}

// ---------- Your word: helpers ----------
const word = k => state.days[k] && state.days[k].promise ? state.days[k] : null;
function wordRate(n = 30) {
  const ks = lastN(n).filter(k => word(k) && word(k).kept != null);
  return ks.length ? { kept: ks.filter(k => word(k).kept === 1).length, of: ks.length } : null;
}
function setDay(k, o) { state.days[k] = { ...(state.days[k] || {}), ...o, updated: new Date().toISOString() }; }

function wordBlock() {
  const t = today(), y = addDays(t, -1), yw = word(y), tw = word(t), hour = new Date().getHours();
  const judge = k => wordBreak === k ? `
      <label>What actually happened? <span class="dim">(no excuses, just the truth)</span><textarea id="wd-why" rows="2"></textarea></label>
      <div class="row"><button class="btn danger" data-act="wordBrokeSave" data-v="${k}">I broke it</button><button class="btn" data-act="wordCancel">Cancel</button></div>`
    : `<div class="row"><button class="btn primary" data-act="wordKept" data-v="${k}">Kept it</button><button class="btn" data-act="wordBroke" data-v="${k}">Broke it</button></div>`;
  if (yw && yw.kept == null) return `<div class="eyebrow">Your word <span class="dim">· yesterday</span></div>
    <p>You said: <b>${esc(yw.promise)}</b>. Did you?</p>${judge(y)}`;
  if (!tw) return `<div class="eyebrow">Your word <span class="dim">· today</span></div>
    <div class="tadd word"><input id="wd-new" type="text" placeholder="Today I will… (one thing, done by tonight)"><button class="btn primary" data-act="wordGive">Give my word</button></div>`;
  if (tw.kept == null) return `<div class="eyebrow">Your word <span class="dim">· today</span></div>
    <p><b>${esc(tw.promise)}</b></p>${hour >= 17 || wordBreak === t ? judge(t) : '<p class="muted small">Judge it tonight. Kept or broken, nothing in between.</p>'}`;
  return `<div class="eyebrow">Your word <span class="dim">· today</span></div>
    <p>${tw.kept ? '✓' : '✗'} <b>${esc(tw.promise)}</b></p>${tw.kept ? '' : `<p class="muted small">${esc(tw.brokeWhy)}</p>`}`;
}

// ---------- Partner: the one thing that most needs saying ----------
function partnerCall() {
  const t = today(), wk = weekStart(t), prev = addDays(wk, -7), start = state.settings.shipStart || t;
  const last = lastShip(), since = last ? daysBetween(last.shipped, t) : daysBetween(start, t);
  const fb = pendingFeedback();
  const broken = lastN(7).filter(k => word(k) && word(k).kept === 0).length;
  const lapsed = missions().filter(p => isOngoing(p) && daysBetween(p.start, t) >= 3)
    .find(p => !(p.shows || []).some(d => d > addDays(t, -3)));
  const behind = missions().map(p => ({ p, fc: goalForecast(p) })).find(x => x.fc && x.fc.late);
  const sunday = parseKey(t).getDay() === 0, reviewDone = state.weekly.some(w => w.week === wk && w.saved);
  if (prev >= weekStart(start) && !shippedWeeks().has(prev)) return 'Last week nothing of yours reached anyone. That was the comfortable choice. Name this week\'s ship before anything else.';
  if (since >= 10 && !shipOf(wk)) return `${since} days since anything you made met a real person. Productive in private is still hiding.`;
  if (fb && daysBetween(fb.shipped, t) >= 2) return `"${fb.what}" went out ${daysBetween(fb.shipped, t)} days ago and you haven't written what they said. Feedback you don't record, you don't use.`;
  if (new Date().getHours() >= 11 && !shAmDone(state.days[t])) return 'No declaration yet today. Everything else rests on this: the stronghold rebuilds on every day it goes unchallenged. Ten minutes, now.';
  if (lapsed) return `${daysBetween((lapsed.shows || []).slice(-1)[0] || lapsed.start, t)} days without showing up for ${lapsed.name}. Today, just the minimum: ${lapsed.first || 'show up'}.`;
  if (broken >= 3) return `You broke your word to yourself ${broken} times this week. Make tomorrow's promise smaller, and keep it.`;
  if (behind) return `${behind.p.name} is behind: at this pace it lands ${fmtDate(behind.fc.eta)}, ${behind.fc.lateBy} days late. Change the pace or say so honestly.`;
  if (sunday && !reviewDone) return 'Sunday. Do the weekly review before the day ends.';
  return '';
}

// ---------- Ship room (Become) ----------
function shipRoom() {
  const all = [...state.ships].sort((a, b) => b.week.localeCompare(a.week));
  const shipped = all.filter(x => x.shipped), stung = shipped.filter(x => x.stung);
  return `<section>
    <div class="eyebrow">V · Ship <span class="dim">· in front of someone, every week</span></div>
    <p class="muted">You can be productive alone forever because nobody can tell you it's not good. Growth comes from the feedback that hurts. One real thing, to real people, every week.</p>
    <div class="card">${shipBlock()}</div>
    <div class="card stats"><div><b>${shipped.length}</b>shipped</div><div><b>${shipStreak()}</b>week streak</div><div><b>${stung.length}</b>hard truths heard</div><div><b>${all.filter(x => !x.shipped && x.week < weekStart(today())).length}</b>missed</div></div>
    ${all.length ? `<ol class="shiplog">${all.map(x => `<li class="${x.shipped ? '' : 'missed'}"><div class="row small"><span class="dim">Week of ${fmtDate(x.week)}</span><span class="tag">${x.shipped ? 'Shipped' : x.week < weekStart(today()) ? 'Missed' : 'This week'}</span></div>
      <b>${esc(x.what)}</b> <span class="dim">→ ${esc(x.who)}</span>
      ${x.said ? `<p><span class="dim">They said</span> ${esc(x.said)}</p>` : ''}${x.stung ? `<p><span class="dim">Stung</span> ${esc(x.stung)}</p>` : ''}${x.change ? `<p><span class="dim">Changed</span> ${esc(x.change)}</p>` : ''}</li>`).join('')}</ol>` : ''}
  </section>`;
}

// ---------- handlers ----------
const pRender = () => render(false);
Object.assign(ACTIONS, {
  shipNew: () => { shipForm = 'plan'; pRender(); $('#sh-what') && $('#sh-what').focus(); },
  shipCancel: () => { shipForm = null; pRender(); },
  shipPlan: () => {
    const what = $('#sh-what').value.trim(), who = $('#sh-who').value.trim();
    if (!what || !who) return alert('Name both: what goes out, and who will see it. "Who" is the point.');
    if (!state.settings.shipStart) state.settings.shipStart = today();
    state.ships.push({ id: uid(), week: weekStart(today()), what, who, planned: today(), shipped: '', said: '', stung: '', change: '' });
    shipForm = null; save(); Sound.complete(); toast('Committed', `${what} → ${who}. Before Sunday.`); pRender();
  },
  shipDone: b => {
    const x = state.ships.find(s => s.id === b.dataset.id); x.shipped = today();
    save(); Sound.unlock(); toast('Shipped', 'It\'s out of your hands. Now listen to what comes back.', 'gold'); shipForm = 'feedback'; pRender();
  },
  shipFb: () => { shipForm = 'feedback'; pRender(); },
  shipFbSave: b => {
    const x = state.ships.find(s => s.id === b.dataset.id), said = $('#sh-said').value.trim();
    if (!said) return alert('Write what they said, even if it was one line.');
    Object.assign(x, { said, stung: $('#sh-stung').value.trim(), change: $('#sh-change').value.trim() });
    shipForm = null; save(); Sound.kept(); if (x.stung) toast('Hard truth logged', 'That\'s the useful kind. Act on it.'); pRender();
  },
  shipNoFb: b => {
    const x = state.ships.find(s => s.id === b.dataset.id);
    Object.assign(x, { said: 'No response.', skipFb: true });
    shipForm = null; save(); toast('Silence is feedback too', 'Next time, ask someone directly what they think.'); pRender();
  },
  wordGive: () => {
    const v = $('#wd-new').value.trim();
    if (v.length < 4) return $('#wd-new').focus();
    setDay(today(), { promise: v }); save(); Sound.kept(); pRender();
  },
  wordKept: b => { setDay(b.dataset.v, { kept: 1 }); wordBreak = null; save(); Sound.complete(); pRender(); },
  wordBroke: b => { wordBreak = b.dataset.v; pRender(); $('#wd-why') && $('#wd-why').focus(); },
  wordCancel: () => { wordBreak = null; pRender(); },
  wordBrokeSave: b => {
    const why = $('#wd-why').value.trim();
    if (why.length < 15) return alert('A real sentence. What actually happened?');
    setDay(b.dataset.v, { kept: 0, brokeWhy: why }); wordBreak = null; save(); Sound.low(); toast('Logged honestly', 'Tomorrow, a smaller promise you will keep.'); pRender();
  },
});
