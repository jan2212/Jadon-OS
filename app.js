// app.js: screens, briefing, motion, events.

let state = Storage.load();
let view = 'home';
let curDate = today();
let stopOpen = null;          // (legacy; missions use stopOpen2 in become.js)
let feedFilter = 'verse';
let draft = null;             // Feed item being added/edited
let brief = {};               // what Home is showing, for "Brief me"
const imgURL = new Map();     // your own images: id → object URL

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

let savedTimer;
function save(fromSync) {
  if (!fromSync) { state.settings.syncDirty = true; schedulePush(); }
  mFlush();
  Storage.save(state);
  const el = $('#saved');
  el.classList.add('show');
  clearTimeout(savedTimer);
  savedTimer = setTimeout(() => el.classList.remove('show'), 1100);
}

// v3 nav: eight screens. Vision + Become are one screen (Direction). Steady is a sheet, opened from Home or the Library.
const VIEWS = { home: viewHome, log: viewLog, dashboard: viewStats, systems: viewSystems, missions: viewMissions, direction: viewDirection, jarvis: viewJarvis, library: viewLibrary, settings: viewSettings };
const NAV = [['home', 'Home'], ['log', 'Log'], ['dashboard', 'Dashboard'], ['systems', 'Systems'], ['missions', 'Missions'], ['direction', 'Direction'], ['jarvis', 'Jarvis'], ['library', 'Library']];
const ALIAS = { projects: 'direction', become: 'direction', vision: 'direction', review: 'dashboard', stats: 'dashboard', feed: 'library' };
const SHEET_ALIAS = { steady: 'now', stronghold: 'reflect' };

function render(animate) {
  if (curDate > today()) curDate = today();
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.view === view));
  document.body.dataset.screen = view;
  document.body.classList.toggle('mono', !!state.settings.mono);
  try { ledgerSync(); } catch (e) { /* the ledger never blocks the screen */ }
  try { sysMaint(); } catch (e) { /* systems upkeep never blocks the screen */ }
  if (!VIEWS[view]) view = 'home';
  document.body.classList.toggle('flow', view === 'systems' && !!sysF);
  const m = $('#main');
  m.innerHTML = VIEWS[view]();
  [...m.children].forEach((c, i) => c.style.setProperty('--i', i));
  if (animate) { m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter'); countUp(); }
  try { lifeReveal(m); } catch (e) { /* motion is optional */ }
  try { mAfterRender(m); } catch (e) { /* scroll position only */ }
  try { groundWarn(); } catch (e) { /* never block the screen */ }
  try { dockSync(); steadyRefresh(); } catch (e) { /* chrome only */ }
}

// Phone dock: Home · Log · Dash · Systems · All. "All" opens the eight screens as a sheet.
const DOCK = [['home', 'Home', '01'], ['log', 'Log', '02'], ['dashboard', 'Dash', '03'], ['systems', 'Systems', '04']];
function dockSync() {
  const dk = document.querySelector('.dock');
  if (dk && !dk.children.length) dk.innerHTML = DOCK.map(([k, l, n]) => `<button data-view="${k}">${dm(n)}${l}</button>`).join('')
    + `<button data-act="allnav"><span class="nine">${'<i></i>'.repeat(9)}</span>All</button>`;
  document.querySelectorAll('.dock button[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === view));
  const all = document.querySelector('.dock [data-act="allnav"]');
  if (all) all.classList.toggle('on', !['home', 'log', 'dashboard', 'systems'].includes(view));
  const sb = document.querySelector('.dock [data-view="systems"]');
  if (sb) { const on = !!sysBadge(), had = sb.querySelector('.badge9'); if (on && !had) sb.insertAdjacentHTML('beforeend', '<span class="badge9" aria-label="Needs you"></span>'); if (!on && had) had.remove(); }
}
function allNavSheet() {
  openSheet(`<h3>All screens</h3><p class="sub">Eight screens · Steady opens from Home or the Library</p>
    <div class="allnav">${NAV.map(([k, l], i) => `<button class="${view === k ? 'on' : ''}" data-view="${k}"><b>${String(i + 1).padStart(2, '0')}</b>${l}</button>`).join('')}
    <button class="set ${view === 'settings' ? 'on' : ''}" data-view="settings">Settings</button></div>
    <div class="acts"><button class="btn" data-act="steadyOpen" data-v="now">Steady</button><button class="btn" data-act="sheetClose">Close</button></div>`, { label: 'All screens' });
}

function go(v) {
  if (SHEET_ALIAS[v]) { if (v === 'stronghold') { nmPat = 'perfection'; } return steadyOpen(SHEET_ALIAS[v]); }
  if (v === 'vision') { go('direction'); bOpen = 'ideal'; return render(false); }
  closeSheet();
  if (v === 'feed') libSeg = 'feed';
  if (v === 'library' && view !== 'library') libOpen = null;
  v = ALIAS[v] || v;
  if (v === 'dashboard' && view !== 'dashboard') dashMetric = null;
  if (v !== 'missions') mPick = null;
  if (v !== view || v === 'direction') bOpen = null;
  if (v !== view || v === 'systems') { sysOpen = null; sysF = null; }
  if (v === 'jarvis') jvEnter();
  view = v; stopOpen = null; draft = null; bEdit = null; bDraft = null; vDraft = null;
  document.body.classList.remove('menu');
  render(true); window.scrollTo(0, 0);
}

function countUp() {
  if (reduceMotion) return;
  document.querySelectorAll('[data-count]').forEach(el => {
    const to = Number(el.dataset.count), t0 = performance.now(), dur = 1100;
    const step = t => { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

function greeting() {
  const h = new Date().getHours(), n = state.settings.name || 'Jadon';
  if (h < 4) return `Still up, ${n}. Close it down.`;
  if (h < 12) return `Good morning, ${n}.`;
  if (h < 17) return `Good afternoon, ${n}.`;
  if (h < 22) return `Good evening, ${n}.`;
  return `Late one, ${n}. Wrap it up.`;
}

const dayStamp = k => parseKey(k).toLocaleDateString(undefined, { weekday: 'short', day: '2-digit', month: 'short' }).toUpperCase();
const wallSrc = w => !w ? '' : w.mine ? (imgURL.get(w.id) || '') : w.src;

// Steady shows on Home only when the day (or yesterday) went rough: a slip, a heavy night, low morale, "it ran me", or a broken word.
function roughDay() {
  const t = today();
  return [t, addDays(t, -1)].some(k => {
    const e = state.days[k] || {};
    if (e.porn === 1 || (e.drinks || 0) >= 4 || (e.morale != null && e.morale <= 2)) return true;
    if (sysAll().some(s => (sysRun(s.id, k) || {}).s === 'ranme')) return true;
    try { if (word(k).kept === 0) return true; } catch (er) { /* no word that day */ }
    return false;
  });
}

// =============== HOME (the briefing) ===============
function viewHome() {
  const t = today(), st = computeStatus(state), focus = focusArea(st);
  // One theme per day: picked once, saved (and synced), so it doesn't drift as you log or switch devices. ↻ re-picks.
  if (!state.daily || state.daily.date !== t) { state.daily = { date: t, seed: t, tags: focus ? AREA_TAGS[focus] : [] }; save(); }
  const { seed, tags } = state.daily;
  if (!state.settings.shipStart) { state.settings.shipStart = t; save(); }
  const call = partnerCall();
  const head = pickContent(state.feed, 'headline', seed, tags);
  const verse = pickContent(state.feed, 'verse', seed, tags);
  const life = pickContent(state.feed, 'life', seed, tags);
  const rem = pickContent(state.feed, 'reminder', seed, tags);
  // The hero is your vision, not a slot machine: one Vision Board image per week. ↻ doesn't change it.
  const vpool = visionWalls();
  const pool = vpool.length ? vpool : wallPool(state.feed);
  const wall = pool.length ? pool[hash(weekStart(t) + 'wall') % pool.length] : null;
  const order = buddyLine(state, st);
  const e = state.days[t] || {};
  const hour = new Date().getHours();
  const morningDone = !!e.wake, eveningDone = e.morale !== undefined && e.output !== undefined;
  const sunday = parseKey(t).getDay() === 0;
  const reviewDone = state.weekly.some(w => w.week === weekStart(t) && w.saved);
  const tasks = state.settings.todoistOn && state.todoist ? sortTasks((state.todoist.tasks || []).filter(x => !x.due || x.due <= t)) : null;
  const lesson = sysLesson() || pickLesson(seed, tags);
  brief = { greet: greeting(), head, verse, life, lesson, order: st.spirit.pornProblem && focus === 'spirit' ? '' : order, tasks };

  const actions = [
    `<button class="btn ${morningDone ? 'primary' : ''}" data-act="nav" data-v="jarvis">Report in</button>`,
    !morningDone && `<button class="btn primary" data-act="nav" data-v="log">Log morning</button>`,
    morningDone && !eveningDone && hour >= 17 && `<button class="btn primary" data-act="nav" data-v="log">Log evening</button>`,
    sunday && !reviewDone && `<button class="btn" data-act="goWeekly">Weekly review</button>`,
    roughDay() && `<button class="btn" data-act="steadyOpen" data-v="now">I'm struggling</button>`,
  ].filter(Boolean).join('');

  // Defeat and fresh starts, framed with Marlatt (one lapse ≠ relapse) and Dai/Milkman (fresh start effect).
  const yS = dayScore(state.days[addDays(t, -1)], state.settings);
  const todayS = dayScore(e, state.settings);
  const dt = parseKey(t);
  const mindset = yS && yS.pct < 0.5
    ? `Yesterday: ${yS.kept}/${yS.of}. A miss is data, not identity. Never miss twice. Win the first hour.`
    : dt.getDate() === 1 ? 'First of the month. Fresh start: a clean slate is real leverage. Set the tone today.'
    : dt.getDay() === 1 ? 'Monday. Fresh start. What you do this morning sets the week.'
    : yS && yS.pct >= 0.85 ? `Yesterday: ${yS.kept}/${yS.of}. That's who you are now. Again.` : '';

  // Sentence case, two-tone: the last word steps back in tone (DESIGN.md §4).
  const sentence = t => t.toLowerCase().replace(/(^|[.!?]\s+)(\p{L})/gu, (m, p, c) => p + c.toUpperCase()).replace(/\bgod\b/g, 'God').replace(/\bi\b/g, 'I');
  const words = head ? sentence(head.text).split(' ') : [];
  const main = activeProject(state, 'main'), side = activeProject(state, 'side');

  return `
  <section class="hero">
    <div class="hero-bg" style="background-image:url('${esc(wallSrc(wall))}')"></div>
    <div class="hero-shade"></div>
    <div class="hero-top"><span>Briefing</span><span>${dayStamp(t)}</span></div>
    <div class="hero-mid">
      <h1 class="headline">${words.map((w, i) => `<span style="--w:${i}" class="${i === words.length - 1 && words.length > 1 ? 'tone' : ''}">${esc(w)}</span>`).join(' ')}</h1>
    </div>
    <div class="hero-bottom">
      <div class="greet">${esc(brief.greet)}</div>
      <div class="hero-actions">
        <button class="ghost" data-act="speak"><svg viewBox="0 0 24 24" width="14" height="14"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg> Brief me</button>
        <button class="ghost icon" data-act="shuffle" aria-label="Show something else">↻</button>
      </div>
    </div>
  </section>

  <section class="hud">
    ${[['Day', dm(String(Object.keys(state.days).length).padStart(3, '0'))], ['Today', dm(todayS ? `${String(todayS.kept).padStart(2, '0')}/${String(todayS.of).padStart(2, '0')}` : '--/--')],
       ['Word', dm((r => r ? Math.round(r.kept / r.of * 100) + '%' : '--')(wordRate()))], ['Focus', `<b>${esc(focus ? AREAS.find(a => a[0] === focus)[1] : 'On track')}</b>`]]
      .map(([k, v]) => `<div><span>${k}</span>${v}</div>`).join('')}
  </section>

  ${sysHome()}

  <section class="order ivory">
    ${call ? `<div class="partner"><div class="eyebrow">Partner</div><p>${esc(call)}</p></div>` : ''}
    ${jarvisHomeLines()}
    <div class="eyebrow">Today's order</div>
    <p>${esc(order)}</p>
    ${mindset ? `<p class="mindset">${esc(mindset)}</p>` : ''}
    ${actions ? `<div class="actions">${actions}</div>` : ''}
  </section>

  <section class="word">${wordBlock()}</section>

  <section class="ship">${shipBlock()}</section>

  ${tasks ? `<section class="tasks">
    <div class="eyebrow">Tasks <span class="dim">· ${tasks.length} open</span></div>
    ${tasks.length ? `<ul class="tlist">${tasks.slice(0, 5).map(x => `<li class="p${x.pri || 1}">
      <button class="tick" data-act="tdClose" data-id="${esc(x.id)}" aria-label="Complete"></button>
      <span class="tt">${esc(x.title)}</span>${x.due && x.due < t ? `<span class="late">overdue</span>` : ''}</li>`).join('')}</ul>
      ${tasks.length > 5 ? `<p class="muted">+${tasks.length - 5} more in Todoist. Finish these first.</p>` : ''}` : '<p class="muted">Nothing due. Clear deck.</p>'}
    ${taskAdd()}
  </section>` : ''}

  <section class="mission">
    ${missions().length ? groundDash() : `<div class="eyebrow">Mission</div><p class="big">Nothing committed.</p><p class="muted">A man without a mission drifts. Pick one.</p>
      <button class="btn primary" data-act="mNew" data-v="main">Commit one</button>`}
  </section>

  ${verse ? `<section class="verse">
    <p class="vtext">${esc(verse.text)}</p>
    <div class="vref">${esc(verse.ref)}</div>
  </section>` : ''}

  ${lesson ? `<section class="lesson" data-act="lesson" data-id="${lesson.book.id}">
    <div class="eyebrow">Lesson <span class="dim">· ${esc(lesson.book.title)}</span></div>
    <h3 class="lt">${esc(lesson.t)}</h3><p class="apply">${esc(lesson.a)}</p>
  </section>` : ''}`;
}

function ring(name, s) {
  const p = { on: 1, slip: 0.55, off: 0.2, nodata: 0 }[s.level];
  return `<button class="ring ${s.level}" data-act="nav" data-v="stats">
    <svg viewBox="0 0 64 64"><circle class="track" cx="32" cy="32" r="27"/><circle class="val" cx="32" cy="32" r="27" style="--p:${p}"/></svg>
    <b>${name}</b><span>${LABEL[s.level]}</span></button>`;
}

const showBtn = p => todayBtn(p, true);
function missionBlock(p) {
  if (isOngoing(p)) { const C = mCount(p);
    return `<div class="mname">${esc(p.name)}</div>
    <div class="mday"><b>${C.counted}</b><span>/ ${C.target} ${p.kind === 'abstain' ? 'days held' : 'days shown up'} · this week ${C.week}/${C.weekOf}${C.run > 1 ? ` · run ${C.run}` : ''}</span></div>
    <div class="tail"><i style="--w:${C.p * 100}%"></i></div>
    <div class="row">${todayBtn(p)}${convPending().includes(p) ? `<button class="link" data-act="bRoomGo" data-v="missions">Count it from your Log</button>` : ''}</div>`; }
  const total = Math.max(1, daysBetween(p.start, p.lockUntil));
  const day = daysBetween(p.start, today()) + 1;
  const pct = Math.min(100, day / total * 100);
  return `<div class="mname">${esc(p.name)}</div>
    ${p.measure ? `<div class="mday"><b>${fmtNum(p.measure.current)}</b><span>/ ${fmtNum(p.measure.target)} ${esc(p.measure.unit)} · day ${day} of ${total}</span></div>
      <div class="tail"><i style="--w:${missionP(p) * 100}%"></i></div>`
    : `<div class="mday"><b data-count="${day}">${day}</b><span>/ ${total} days</span></div>
    <div class="tail"><i style="--w:${pct}%"></i></div>`}
    ${p.first && day <= 7 ? `<p class="muted">First 7 days: ${esc(p.first)}</p>` : ''}`;
}

// ---------- Voice: deep, slow, with beats between sections ----------
// Known deep/male voices across Android (Google), Windows, Mac. Higher score = preferred.
const DEEP = [/en-gb-x-rjs/i, /en-gb-x-gbd/i, /en-us-x-iom/i, /en-us-x-tpd/i, /en-au-x-aub/i, /daniel/i, /arthur/i, /george/i, /ryan/i, /guy/i,
  /thomas/i, /oliver/i, /alex/i, /fred/i, /david/i, /mark/i, /\bmale\b/i];
const englishVoices = () => !('speechSynthesis' in window) ? [] : speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
function boldVoice() {
  const vs = englishVoices(), s = state.settings;
  if (s.voiceName) { const v = vs.find(v => v.name === s.voiceName); if (v) return v; }
  const score = v => { const i = DEEP.findIndex(r => r.test(v.name) || r.test(v.voiceURI)); return (i < 0 ? 0 : 100 - i) + (/female|zira|samantha|susan|hazel|karen/i.test(v.name) ? -200 : 0) + (/GB/i.test(v.lang) ? 3 : 0); };
  return vs.sort((a, b) => score(b) - score(a))[0] || null;
}

let speaking = false, speakingBook = null;
// Mark the part being read (book pages): highlight it and keep it on screen.
function vMark(id) {
  document.querySelectorAll('.vreading').forEach(el => el.classList.remove('vreading'));
  const el = id && document.getElementById(id);
  if (el) { el.classList.add('vreading'); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  document.body.classList.toggle('reading-book', !!el);
}
function say(lines) {
  if (!('speechSynthesis' in window)) return alert('Speech is not available in this browser.');
  speechSynthesis.cancel();
  const s = state.settings, v = boldVoice();
  speaking = true;
  let i = 0;
  const next = () => {
    if (!speaking || i >= lines.length) { speaking = false; voiceUI(); return; }
    const [text, pause, mark] = lines[i++];
    vMark(mark);
    const u = new SpeechSynthesisUtterance(text);
    if (v) { u.voice = v; u.lang = v.lang; }
    u.pitch = Number(s.voicePitch); u.rate = Number(s.voiceRate); u.volume = 1;
    u.onend = () => setTimeout(next, pause);
    u.onerror = () => { speaking = false; voiceUI(); };
    speechSynthesis.speak(u);
  };
  voiceUI();
  next();
}

// ---------- Premium voice: ElevenLabs through your Apps Script, each line cached on the phone ----------
const premiumOn = () => state.settings.voiceMode === 'premium' && !!state.settings.sheetUrl;
const clipKey = text => 'a:' + (state.settings.elevenVoice || 'default') + ':' + hash(text) + ':' + text.length;
const clipCache = new Map();   // this session's in-flight / finished clips
let player = null;             // one <audio>, unlocked by your tap (iPhone needs that)
function silentWav() {
  const n = 800, buf = new ArrayBuffer(44 + n), d = new DataView(buf), w = (o, str) => [...str].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true);
  for (let i = 0; i < n; i++) d.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}
function clip(text) {
  const key = clipKey(text);
  if (!clipCache.has(key)) clipCache.set(key, (async () => {
    try { const hit = await ImageStore.getAudio(key); if (hit) return hit; } catch (e) { /* no cache, fetch */ }
    const j = await Storage.tts(state, text);
    const blob = new Blob([Uint8Array.from(atob(j.audio), c => c.charCodeAt(0))], { type: 'audio/mpeg' });
    ImageStore.putAudio(key, blob).catch(() => {});
    return blob;
  })().catch(e => { clipCache.delete(key); throw e; }));
  return clipCache.get(key);
}
async function sayPremium(lines) {
  if (!player) player = new Audio();
  player.src = silentWav(); player.play().catch(() => {});   // unlock inside the tap
  speaking = true; voiceUI('Preparing…');
  const clips = lines.map(([text]) => clip(text));            // fetch all at once, play in order
  clips.forEach(c => c.catch(() => {}));
  try {
    for (let i = 0; i < lines.length; i++) {
      const blob = await clips[i];
      if (!speaking) return;
      voiceUI(); vMark(lines[i][2]); if (i === 0) vMsg('Premium voice working.');
      const url = URL.createObjectURL(blob);
      player.src = url;
      await new Promise((res, rej) => { player.onended = res; player.onerror = () => rej(new Error('playback')); player.play().catch(rej); });
      URL.revokeObjectURL(url);
      if (!speaking) return;
      await new Promise(r => setTimeout(r, lines[i][1]));
    }
    speaking = false; voiceUI();
  } catch (e) {
    if (!speaking) return;
    speaking = false;
    vMsg('Premium voice failed: ' + e.message);
    toast('Premium voice failed. Using phone voice.', e.message);
    say(lines.slice(0));
  }
}
function vMsg(t) { const m = $('#vMsg'); if (m) m.textContent = t; }
function stopVoice() {
  speaking = false;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (player) { player.pause(); player.onended = null; }
  voiceUI();
}
function voiceUI(label) {
  const b = document.querySelector('[data-act="speak"]');
  if (b && b.lastChild) b.lastChild.textContent = ' ' + (label || (speaking ? 'Stop' : 'Brief me'));
  document.querySelectorAll('[data-act="bookSpeak"]').forEach(x => { const on = speaking && speakingBook === x.dataset.id; x.lastElementChild.textContent = on ? (label || 'Stop') : 'Listen'; });
  document.querySelectorAll('[data-act="shSpeak"]').forEach(x => { const on = speaking && speakingBook === 'sh:' + x.dataset.v; x.lastElementChild.textContent = on ? (label || 'Stop') : x.dataset.label; });
  if (!speaking) { vMark(null); speakingBook = null; }
}

// Written for the ear: short sentences, natural pauses, nothing a voice stumbles on.
function briefScript() {
  const b = brief, sentence = t => t.replace(/\s+/g, ' ').trim().replace(/([^.!?])$/, '$1.');
  const headline = b.head && sentence(b.head.text.toLowerCase().replace(/(^|[.!?]\s+)([a-z])/g, (m, p, c) => p + c.toUpperCase()));
  return [
    [b.greet.replace(/\.?$/, '.'), 600],
    headline && [headline, 900],
    b.verse && [`${sentence(b.verse.text)} ${b.verse.ref.replace(/(\d+):(\d+)/, '$1, verse $2')}.`, 900],
    b.life && [sentence(b.life.text), 900],
    b.lesson && [`Today's lesson comes from ${b.lesson.book.title}. ${sentence(b.lesson.t)} ${sentence(b.lesson.x)}`, 500],
    b.lesson && [`Apply it today. ${sentence(b.lesson.a)}`, 900],
    b.order && [sentence(b.order), 700],
    b.tasks && b.tasks.length && [`You have ${b.tasks.length} task${b.tasks.length > 1 ? 's' : ''} open. Start with ${sentence(b.tasks[0].title)}`, 600],
    ['Now move.', 0],
  ].filter(Boolean);
}
function speak() {
  if (speaking) return stopVoice();   // tap again to stop
  speakingBook = null;
  const lines = briefScript();
  if (premiumOn()) sayPremium(lines); else say(lines);
}
// Optional: build today's clips in the background so Brief me starts instantly (uses credits once a day).
function prepBrief() {
  if (!premiumOn() || !state.settings.voicePrep || !navigator.onLine || !brief.greet) return;
  briefScript().forEach(([text]) => clip(text).catch(() => {}));
}

// =============== LOG (daily check-in) ===============
function viewLog() {
  const e = state.days[curDate] || {};
  const sc = dayScore(e, state.settings);
  return `
    <div class="datebar">
      <button data-act="prevDay" aria-label="Previous day">‹</button>
      <div><div class="eyebrow center">${curDate === today() ? 'Today' : 'Backfill'}</div>${fmtDate(curDate)}</div>
      <button data-act="nextDay" aria-label="Next day" ${curDate >= today() ? 'disabled' : ''}>›</button>
    </div>
    <div class="logscore">${scoreRing(sc, 'md')}
      <div class="stdchips">${STANDARDS.map(st => { const v = st.test(e, state.settings); return `<span class="${v === true ? 'k' : v === false && st.daily !== false ? 'm' : ''}">${st.label}</span>`; }).join('')}</div></div>
    ${e.porn === 1 ? `<div class="card reset">
      <div class="eyebrow">Reset protocol</div>
      <p class="big">One slip is data. Not identity.</p>
      <p class="muted">The danger isn't the lapse. It's "I've blown it, so why stop?" (the abstinence violation effect, Marlatt). Grace covers this. Discipline closes the door.</p>
      <p>Open the black box (Syed): no blame, just facts. 1. Tag the state before it, below. 2. Name what you feel now. 3. Win tomorrow's first hour.</p>
      <p class="dim small">"Everything can be taken from a man but one thing: the last of the human freedoms, to choose one's attitude." (Frankl)</p>
      <button class="btn" data-act="steadyOpen" data-v="now">Open Steady</button></div>` : ''}
    ${voidCard()}${groundCard()}
    ${sectionCard('morning', 'Morning', e)}
    ${sysLogCard(curDate)}
    ${sectionCard('evening', 'Evening', e)}
    ${pruneCard()}`;
}

function sectionCard(sec, title, e) {
  const all = activeFields().filter(f => f.section === sec), fs = all.filter(f => (!f.showIf || f.showIf(e)) && f.type !== 'text');
  const done = fs.filter(f => e[f.key] !== undefined).length;
  return `<div class="card">
    <div class="row"><h2>${title}</h2><span class="dim">${done}/${fs.length}</span></div>
    <div class="tail thin"><i style="--w:${fs.length ? done / fs.length * 100 : 0}%"></i></div>
    ${all.map(f => fieldHTML(f, e)).join('')}</div>`;
}

const optBtn = (k, val, label, sel) =>
  `<button class="opt ${sel ? 'sel' : ''}" data-act="set" data-k="${k}" data-v="${esc(val)}">${esc(label)}</button>`;

function fieldHTML(f, e) {
  if (f.showIf && !f.showIf(e)) return '';
  const v = e[f.key];
  let c = '';
  switch (f.type) {
    case 'yesno': c = optBtn(f.key, 1, 'Yes', v === 1) + optBtn(f.key, 0, 'No', v === 0); break;
    case 'scale': c = [1, 2, 3, 4, 5].map(n => optBtn(f.key, n, n, v === n)).join(''); break;
    case 'pick':  c = f.options.map(o => optBtn(f.key, o, o, v === o)).join(''); break;
    case 'tags':  c = f.options.map(o => `<button class="chip ${(v || []).includes(o) ? 'sel' : ''}" data-act="tag" data-k="${f.key}" data-v="${esc(o)}">${esc(o)}</button>`).join(''); break;
    case 'number': c = `<input type="number" inputmode="${f.decimal ? 'decimal' : 'numeric'}" min="0" ${f.decimal ? 'step="0.1"' : ''} data-k="${f.key}" value="${v ?? ''}">`; break;
    case 'time':  c = `<input type="time" data-k="${f.key}" value="${v ?? ''}">`; break;
    case 'text':  c = `<input type="text" data-k="${f.key}" value="${esc(v)}" placeholder="${esc(f.placeholder || '')}">`; break;
  }
  return `<div class="field"><div class="flabel">${esc(f.label)}${f.hint ? ` <span class="hint">${esc(f.hint)}</span>` : ''}</div><div class="ctl ${f.type}">${c}</div></div>`;
}

// ---------- Real-time feedback while logging ----------
const dayDone = e => !!e && e.wake !== undefined && e.morale !== undefined && e.output !== undefined;
function snapshot() { const e = state.days[curDate]; return { k: keptSet(e, state.settings), done: dayDone(e) }; }
function feedback(b) {
  const e = state.days[curDate], k = keptSet(e, state.settings);
  const newly = STANDARDS.filter(st => k[st.key] === true && b.k[st.key] !== true);
  if (dayDone(e) && !b.done) {
    const sc = dayScore(e, state.settings);
    Sound.complete();
    toast(`Day logged · ${Math.round(sc.pct * 100)}%`, `${sc.kept} of ${sc.of} standards kept. The record grows.`);
  } else if (newly.length) Sound.kept();
  else Sound.tap();
  checkAchievements();
}
let pendingSnap = null;
document.addEventListener('focusin', ev => { if (ev.target.dataset && ev.target.dataset.k && view === 'log') pendingSnap = snapshot(); });
document.addEventListener('change', ev => {
  if (ev.target.dataset && ev.target.dataset.k && view === 'log' && pendingSnap) { feedback(pendingSnap); pendingSnap = null; render(false); }
});

function updateDay(fn) {
  const e = { ...(state.days[curDate] || {}) }, was = e.updated;
  fn(e);
  for (const f of allFields()) if (f.showIf && !f.showIf(e)) delete e[f.key];
  e.updated = new Date().toISOString();
  if (!e.firstAt) e.firstAt = was || e.updated;   // when this day was first logged: mission days logged 72h+ late earn no Ground
  state.days[curDate] = e;
  save();
}

// =============== REVIEW ===============
function viewReview() {
  const st = computeStatus(state);
  const wk = weekStart(today());
  const w = state.weekly.find(x => x.week === wk) || {};
  const loggedAll = Object.values(state.days).filter(isLogged).length;
  const days28 = lastN(28);
  const series = get => days28.map(k => { const e = state.days[k]; const v = e ? get(e) : null; return typeof v === 'number' ? v : null; });

  return `
    <div><h2 class="section">Where you stand <span class="dim">· ${st.logged}/7 days logged</span></h2>
    <div class="tiles">${TILE_ORDER.map(([k, name]) => `<div class="tile ${st[k].level}">
      <div class="row"><b>${name}</b><span>${LABEL[st[k].level]}</span></div>
      <div class="muted">${esc(st[k].detail)}</div></div>`).join('')}</div></div>

    ${weeklyCard(wk, w)}

    <div><h2 class="section">Trends <span class="dim">· 28 days</span></h2>
    <div class="card">
      ${chart('Morale', series(e => e.morale), 5)}
      ${chart('Output', series(e => e.output), 5)}
      ${chart('Sleep hours', series(sleepHours), 12)}
      ${chart('Doomscrolling (min)', series(e => e.scrollMin), 180)}
    </div></div>

    <div><h2 class="section">Insights</h2>${insightsHTML(loggedAll)}</div>`;
}

// The weekly review stays open even when Stats is locked: it's work, not a reward.
function weeklyCard(wk, w) {
  const wm = weekMisses(wk), dr = drift(state);
  return `<div id="weekly"><h2 class="section">Weekly review <span class="dim">· week of ${fmtDate(wk)}</span></h2>
    ${sysWeekly()}
    <div class="card">
      <div class="row"><span>Misses this week</span><span><b class="${wm.amt ? 'down' : ''}">R${wm.amt}</b> <span class="dim">· ${wm.n} miss${wm.n === 1 ? '' : 'es'}</span></span></div>
      ${wm.n ? `<p class="dim small">${esc(wm.list)}</p>` : ''}
      ${dr && dr.level ? `<p class="down small">${dr.level === 'hard' ? 'Hard drift' : 'Drift'}: ${esc(dr.signals.join(', '))}. Adjust the plan, don't drop the goal.</p>` : ''}
      <label>What shipped?<textarea id="wr-shipped" rows="2">${esc(w.shipped || (s => s && s.shipped ? `${s.what} → ${s.who}${s.said ? '. They said: ' + s.said : ''}` : '')(shipOf(wk)))}</textarea></label>
      <label>Who did you speak to?<textarea id="wr-spoke" rows="2">${esc(w.spoke)}</textarea></label>
      <label>Where did fear of man show up?<textarea id="wr-fear" rows="2">${esc(w.fear)}</textarea></label>
      <label>The one thing for next week<textarea id="wr-one" rows="2">${esc(w.one)}</textarea></label>
      <button class="btn primary" data-act="saveWeekly">Save review</button>
      ${w.saved ? `<span class="dim"> saved ${new Date(w.saved).toLocaleString()}</span>` : ''}
    </div></div>`;
}

function chart(title, vals, max) {
  const w = 280, h = 64, bw = w / vals.length, a = avg(vals);
  const bars = vals.map((v, i) => {
    if (v == null) return '';
    const bh = Math.max(1.5, Math.min(v, max) / max * h);
    return `<rect style="--d:${i * 18}ms" x="${(i * bw + 1).toFixed(1)}" y="${(h - bh).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${bh.toFixed(1)}"/>`;
  }).join('');
  const ay = a == null ? null : (h - Math.min(a, max) / max * h).toFixed(1);
  return `<div class="chart"><div class="row"><span>${title}</span><span class="dim">avg ${r1(a)}</span></div>
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${bars}${ay ? `<line class="avg" x1="0" x2="${w}" y1="${ay}" y2="${ay}"/>` : ''}</svg></div>`;
}

function insightsHTML(loggedAll) {
  const caveat = '<p class="caveat">Correlation is not proof. These show what moves together, not what causes what.</p>';
  if (loggedAll < CFG.insights.minDays) return `<div class="card"><div class="mday"><b data-count="${loggedAll}">${loggedAll}</b><span>/ ${CFG.insights.minDays} days logged</span></div>
    <div class="tail thin"><i style="--w:${loggedAll / CFG.insights.minDays * 100}%"></i></div><p class="muted">Insights unlock at ${CFG.insights.minDays} days.</p>${caveat}</div>`;
  const cs = correlations(state);
  const corr = cs.length ? cs.map(c => `<li><b>${c.input}</b> moves with <b>${c.outcome}</b>: ${c.r > 0 ? 'higher together' : 'one up, the other down'} <span class="dim">(r = ${c.r.toFixed(2)}, ${c.n} days)</span></li>`).join('')
    : '<li class="muted">No strong patterns yet (none with |r| ≥ 0.3).</li>';
  const sa = slipAnalysis(state);
  let slip;
  if (!sa.ok) slip = `<p class="muted">Needs at least 3 slip days and 3 clean days (have ${sa.slip} and ${sa.clean}).</p>`;
  else {
    const list = a => a.length ? a.slice(0, 4).map(([k, n]) => `${esc(k)} (${n})`).join(', ') : '–';
    const row = (name, x) => `<tr><td>${name}</td><td>${r1(x.slip)}</td><td>${r1(x.clean)}</td></tr>`;
    slip = `<p><span class="dim">Most common states</span> ${list(sa.tags)}</p>
      <p><span class="dim">Most common times</span> ${list(sa.times)}</p>
      <table><tr><th></th><th>Slip days</th><th>Clean days</th></tr>
        ${row('Scrolling (min)', sa.scroll)}${row('Sleep night before (h)', sa.sleep)}${row('Overthinking', sa.overthink)}</table>`;
  }
  const ps = projectStats(state.projects);
  return `<div class="card"><h3>Patterns</h3><ul>${corr}</ul>${caveat}</div>
    <div class="card"><h3>Before a slip</h3>${slip}${caveat}</div>
    <div class="card"><h3>Start / stop</h3><p>Last 12 months: ${ps.started} started · ${ps.finished} finished · ${ps.stopped} stopped · ${ps.early} stopped early.</p></div>`;
}

// =============== FEED (curate what you're fed) ===============
function viewFeed() {
  const f = state.feed;
  const filters = [...Object.entries(KINDS), ['images', 'Images']];
  const seg = `<div class="seg">${filters.map(([k, l]) => `<button class="${feedFilter === k ? 'on' : ''}" data-act="feedFilter" data-v="${k}">${l}</button>`).join('')}</div>`;

  if (feedFilter === 'images') {
    const all = wallPool(f, true);
    return `<div><h2 class="section">Your wall <span class="dim">· ${all.filter(w => w.on).length} on Home rotation</span></h2></div>${seg}
      <div class="wallgrid">${all.map(w => `<div class="wimg ${w.on ? '' : 'off'}">
        <div class="wpic" style="background-image:url('${esc(wallSrc(w))}')"></div>
        <div class="wbtns"><button data-act="wToggle" data-id="${w.id}">${w.on ? 'On' : 'Off'}</button>
        ${w.mine ? `<button data-act="wDel" data-id="${w.id}">Delete</button>` : ''}</div></div>`).join('')}</div>
      <div><label class="btn primary wide filebtn">+ Add images from phone<input type="file" id="addImg" accept="image/*" multiple></label>
      <p class="muted">Images you add stay on this phone only. They are not uploaded to GitHub and not in the JSON backup.</p></div>`;
  }

  const items = f.items.filter(x => x.kind === feedFilter);
  const notionBtn = state.settings.sheetUrl ? `<button class="btn" data-act="notionFeed">Pull from Notion</button>` : '';
  return `<div><h2 class="section">What you're fed <span class="dim">· ${items.filter(x => x.on).length} of ${items.length} on</span></h2>
    <p class="muted">The briefing picks from what's on, leaning toward tags that match your weakest area this week. ★ shows up three times as often.</p></div>
    ${seg}
    ${draft ? draftForm() : `<div class="row"><button class="btn primary" data-act="fNew">+ Add ${KINDS[feedFilter].toLowerCase()}</button>${notionBtn}</div>`}
    <div class="flist">${items.map(x => `<div class="fitem ${x.on ? '' : 'off'} ${x.kind}">
      <div class="fmeta">${x.tags.map(esc).join(' · ') || 'no tags'}${x.src === 'notion' ? ' · Notion' : x.src === 'me' ? ' · yours' : ''}</div>
      ${x.kind === 'headline' && x.ref ? `<div class="dim small">${esc(x.ref)}</div>` : ''}
      <p class="ftext">${esc(x.text)}</p>
      ${x.kind !== 'headline' && x.ref ? `<div class="fref">${esc(x.ref)}</div>` : ''}
      <div class="fbtns">
        <button class="${x.star ? 'star' : ''}" data-act="fStar" data-id="${x.id}">${x.star ? '★' : '☆'}</button>
        <button data-act="fToggle" data-id="${x.id}">${x.on ? 'On' : 'Off'}</button>
        <button data-act="fEdit" data-id="${x.id}">Edit</button>
        <button data-act="fDel" data-id="${x.id}">Delete</button>
      </div></div>`).join('') || '<p class="muted">Nothing here yet.</p>'}</div>`;
}

function draftForm() {
  const d = draft;
  const refLabel = { verse: 'Reference (e.g. Proverbs 3:5)', headline: 'Small line above (optional)', life: 'Source (optional)', reminder: 'Note (optional)' }[d.kind];
  return `<div class="card">
    <div class="seg small">${Object.entries(KINDS).map(([k, l]) => `<button class="${d.kind === k ? 'on' : ''}" data-act="dKind" data-v="${k}">${l}</button>`).join('')}</div>
    <label>${d.kind === 'headline' ? 'Headline (keep it short: 1–4 words)' : 'Text'}<textarea id="d-text" rows="3">${esc(d.text)}</textarea></label>
    <label>${refLabel}<input id="d-ref" type="text" value="${esc(d.ref)}"></label>
    <div class="flabel">Tags</div>
    <div class="ctl">${TAGS.map(t => `<button class="chip ${d.tags.includes(t) ? 'sel' : ''}" data-act="dTag" data-v="${t}">${t}</button>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn primary" data-act="dSave">Save</button><button class="btn" data-act="dCancel">Cancel</button></div>
  </div>`;
}

// =============== SETTINGS ===============
function viewSettings() {
  const s = state.settings;
  const inp = (k, type, label) => `<label>${label}<input type="${type}" data-s="${k}" value="${esc(s[k])}" ${type === 'number' ? 'inputmode="numeric" min="0"' : ''}></label>`;
  const tog = (k, label) => `<button class="toggle ${s[k] ? 'on' : ''}" data-act="sToggle" data-k="${k}"><span>${label}</span><i></i></button>`;
  return `
    <div><h2 class="section">You</h2>
    <div class="card">${inp('name', 'text', 'Name for the greeting')}${tog('mono', 'Black and white images')}${tog('sound', 'Sounds and vibration')}</div></div>
    <div><h2 class="section">Voice</h2>
    <div class="card">
      <div class="seg">${[['premium', 'Premium (ElevenLabs)'], ['device', 'Phone voice']].map(([v, l]) => `<button class="${s.voiceMode === v ? 'on' : ''}" data-act="vMode" data-v="${v}">${l}</button>`).join('')}</div>
      ${s.voiceMode === 'premium' ? `
        <p class="muted">A real studio-grade voice, generated through your Apps Script. Needs the Connection below and an ElevenLabs key (README section 6). Each line is cached on this phone, so repeats are free.</p>
        <label>Voice ID <span class="dim">(blank = the one in Script properties)</span><input type="text" data-s="elevenVoice" value="${esc(s.elevenVoice)}"></label>
        ${s.elevenVoiceName ? `<p class="muted">Using ${esc(s.elevenVoiceName)}</p>` : ''}
        <div class="row"><button class="btn" data-act="vList">List my voices</button><button class="btn primary" data-act="voiceTest">Test premium voice</button></div>
        <div id="vList">${voiceList ? voiceList.map(v => `<button class="vopt ${s.elevenVoice === v.id ? 'on' : ''}" data-act="vPick" data-id="${esc(v.id)}" data-v="${esc(v.name)}"><b>${esc(v.name)}</b><span class="dim">${esc(v.desc)}</span></button>`).join('') : ''}</div>
        <p class="muted" id="vMsg"></p>
        ${tog('voicePrep', 'Prepare the briefing in the background (instant start, uses credits daily)')}` : `
      <label>Voice<select data-s="voiceName">
        <option value="">Auto: deepest male voice found${boldVoice() && !s.voiceName ? ` (${esc(boldVoice().name)})` : ''}</option>
        ${'speechSynthesis' in window ? englishVoices().map(v => `<option value="${esc(v.name)}" ${s.voiceName === v.name ? 'selected' : ''}>${esc(v.name)} · ${esc(v.lang)}</option>`).join('') : ''}
      </select></label>
      <label>Depth <span class="dim">(lower = deeper)</span><input type="range" min="0.1" max="1.2" step="0.05" data-s="voicePitch" value="${s.voicePitch}"></label>
      <label>Pace <span class="dim">(lower = slower, heavier)</span><input type="range" min="0.6" max="1.2" step="0.02" data-s="voiceRate" value="${s.voiceRate}"></label>
      <button class="btn" data-act="voiceTest">Test voice</button>`}
    </div></div>
    ${jarvisSettings()}
    <div><h2 class="section">Targets</h2>
    <div class="card grid2">
      ${inp('wakeTarget', 'time', 'Wake target')}${inp('bedTarget', 'time', 'Bed target')}
      ${inp('proteinTarget', 'number', 'Protein (g)')}${inp('scrollLimit', 'number', 'Scroll limit (min)')}
      ${inp('readTarget', 'number', 'Reading (min)')}${inp('lockDays', 'number', 'Project lock (days)')}
    </div></div>
    <div><h2 class="section">Connection <span class="dim">· Apps Script</span></h2>
    <div class="card">
      ${inp('sheetUrl', 'url', 'Web app URL')}
      ${inp('sheetSecret', 'password', 'Secret')}
      ${tog('autoSync', 'Keep this device in sync with my other devices')}
      <button class="btn primary" data-act="devSync">Sync now</button>
      <p class="muted small">App version: <b>${esc((window.APPV || '').replace('jadon-os-', '') || 'unknown')}</b>. Both devices should show the same.</p>
      <p class="muted" id="devMsg">${s.syncRev ? 'Last synced version: ' + new Date(s.syncRev).toLocaleString() : 'Not synced between devices yet.'}</p>
      <button class="btn" data-act="sync">Back up to Sheet tabs</button>
      <p class="muted" id="syncMsg">${s.lastSync ? 'Last sync: ' + new Date(s.lastSync).toLocaleString() : 'Never synced'}</p>
      ${tog('todoistOn', 'Show Todoist tasks on Home')}
      <label>Todoist filter <span class="dim">(same syntax as in Todoist)</span><input type="text" data-s="todoistQuery" value="${esc(s.todoistQuery)}"></label>
      <button class="btn" data-act="tdTest">Test Todoist</button>
      <p class="muted" id="tdMsg">${state.todoist && state.todoist.at ? 'Todoist last fetched ' + new Date(state.todoist.at).toLocaleString() : 'Todoist not fetched yet. See README section 5.'}</p>
    </div></div>
    <div><h2 class="section">Backup</h2>
    <div class="card">
      <button class="btn" data-act="exportJSON">Export JSON (full backup)</button>
      <button class="btn" data-act="exportCSV">Export CSV (days)</button>
      <label class="btn filebtn">Restore from JSON<input type="file" id="restore" accept=".json,application/json"></label>
      <p class="muted">Data lives only on this phone. Export a JSON backup weekly until Sheet sync is set up.</p>
    </div></div>`;
}

// =============== DEVICE SYNC ===============
// On open (and whenever you come back to the app) it fetches the shared copy; a few seconds after any change it sends yours.
let pushTimer = null, syncBusy = false, syncedOnce = false;   // syncedOnce: heard from the shared copy this session
const syncOn = () => state.settings.autoSync && !!state.settings.sheetUrl && !!state.settings.sheetSecret && navigator.onLine;
function schedulePush() { clearTimeout(pushTimer); if (syncOn()) pushTimer = setTimeout(pushSync, 3000); }
function syncMsg(t) { const m = $('#devMsg'); if (m) m.textContent = t; }
async function pullSync(manual) {
  if (!syncOn() || syncBusy) return;
  syncBusy = true;
  try {
    const j = await Storage.pull(state);
    syncedOnce = true;
    if (!j.data) { syncBusy = false; return pushSync(); }                 // first device: start the shared copy
    if (j.rev === state.settings.syncRev) { if (state.settings.syncDirty) { syncBusy = false; return pushSync(); } syncMsg('Up to date · ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })); syncImages(); return; }
    const remote = Storage.normalize(JSON.parse(j.data));
    const dirty = state.settings.syncDirty || !state.settings.syncRev;   // first sync on this device: always merge, never replace
    state = dirty ? Storage.merge(state, remote) : Storage.keepLocal(state, remote);
    state.settings.syncRev = j.rev;
    save(true);
    syncMsg('Updated from your other device · ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    if (!bEdit && !vDraft && !draft) render(false);
    syncImages();
    if (dirty) { syncBusy = false; return pushSync(); }
  } catch (e) { syncMsg('Sync failed: ' + e.message); if (manual) alert('Sync failed: ' + e.message); }
  finally { syncBusy = false; }
}
async function pushSync() {
  if (!syncOn() || syncBusy) return;
  syncBusy = true;
  try {
    const j = await Storage.push(state);
    state.settings.syncRev = j.rev; state.settings.syncDirty = false; Storage.save(state);
    syncMsg('Synced · ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    syncImages();
  } catch (e) {
    syncBusy = false;
    if (e.message === 'stale') return pullSync();                         // the other device saved first: merge, then send
    syncMsg('Sync failed: ' + e.message);
  } finally { syncBusy = false; }
}

// Photos: send ones this device has that the Drive folder doesn't, fetch ones it's missing.
const toB64 = blob => new Promise(r => { const f = new FileReader(); f.onload = () => r(String(f.result).split(',')[1]); f.readAsDataURL(blob); });
const fromB64 = b => new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: 'image/jpeg' });
let imgBusy = false;
async function syncImages() {
  if (!syncOn() || imgBusy) return;
  imgBusy = true; let got = false;
  try {
    const up = new Set(state.settings.imgUp || []);
    for (const m of state.feed.myImages) {
      const blob = await ImageStore.get(m.id);
      if (blob && !up.has(m.id)) { await Storage.imgPut(state, m.id, await toB64(blob)); up.add(m.id); state.settings.imgUp = [...up]; Storage.save(state); }
      else if (!blob) {
        const j = await Storage.imgGet(state, m.id);
        if (j.data) { const b = fromB64(j.data); await ImageStore.put(m.id, b); imgURL.set(m.id, URL.createObjectURL(b)); up.add(m.id); state.settings.imgUp = [...up]; Storage.save(state); got = true; }
      }
    }
  } catch (e) { syncMsg('Photo sync failed: ' + e.message); }
  finally { imgBusy = false; }
  if (got && !bEdit && !vDraft && !draft) render(false);
}

// =============== TODOIST ===============
let tdBusy = false, voiceList = null;
// Add a task straight into Todoist. "When" takes Todoist's own words: today, fri, next week, 12 Jan.
const taskAdd = () => `<div class="tadd"><input id="tdNew" type="text" placeholder="Add a task"><input id="tdWhen" type="text" placeholder="today" aria-label="When">
  <button class="btn" data-act="tdAdd">Add</button></div>`;
const sortTasks = ts => [...ts].sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || (b.pri || 1) - (a.pri || 1));
async function refreshTodoist(manual) {
  if (tdBusy) return;
  const msg = () => $('#tdMsg');
  tdBusy = true;
  if (manual && msg()) msg().textContent = 'Fetching from Todoist…';
  try {
    const j = await Storage.todoist(state);
    state.todoist = { tasks: j.tasks || [], at: new Date().toISOString() };
    save();
    if (manual && msg()) msg().textContent = `Todoist OK: ${state.todoist.tasks.length} open tasks match "${state.settings.todoistQuery}".`;
    if ((view === 'home' || view === 'direction') && !document.activeElement.matches('input, textarea')) render(false);
  } catch (e) {
    if (manual) { if (msg()) msg().textContent = 'Todoist failed: ' + e.message; else toast('Todoist failed', e.message); }
  } finally { tdBusy = false; }
}
function autoTodoist() {
  const s = state.settings;
  if (!s.todoistOn || !s.sheetUrl || !navigator.onLine) return;
  const age = state.todoist && state.todoist.at ? Date.now() - new Date(state.todoist.at) : Infinity;
  if (age > 2 * 60 * 1000) refreshTodoist(false);   // changes made in Todoist show up within ~2 minutes
}

// =============== EVENTS ===============
document.addEventListener('click', async ev => {
  if (ev.target.closest('#boot')) return endBoot();
  const nb = ev.target.closest('[data-view]');
  if (nb) return go(nb.dataset.view);
  const b = ev.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act, k = b.dataset.k, id = b.dataset.id;
  const item = id ? state.feed.items.find(x => x.id === id) : null;

  switch (act) {
    case 'nav': go(b.dataset.v); break;
    case 'speak': speak(); break;
    case 'voiceTest': {
      if (speaking) { stopVoice(); break; }
      vMsg(premiumOn() ? 'Asking ElevenLabs…' : state.settings.voiceMode === 'premium' ? 'Premium needs the Apps Script URL and secret in Settings → Connection.' : '');
      const line = [[`${state.settings.name || 'Jadon'}. Be strong and courageous. Today you do the hard thing first.`, 0]];
      if (premiumOn()) sayPremium(line); else say(line);
      break;
    }
    case 'shuffle': state.daily = { ...state.daily, seed: today() + '#' + Date.now() }; save(); render(true); break;
    case 'goWeekly': go('stats'); { const w = $('#weekly'); if (w) w.scrollIntoView({ behavior: 'smooth' }); } break;
    case 'allnav': allNavSheet(); break;

    case 'set': {
      const f = allFields().find(x => x.key === k);
      const val = f.type === 'pick' ? b.dataset.v : Number(b.dataset.v);
      const before = snapshot();
      updateDay(e => { if (e[k] === val) delete e[k]; else e[k] = val; });
      feedback(before);
      render(false); break;
    }
    case 'tag':
      updateDay(e => {
        const a = new Set(e[k] || []);
        a.has(b.dataset.v) ? a.delete(b.dataset.v) : a.add(b.dataset.v);
        if (a.size) e[k] = [...a]; else delete e[k];
      });
      Sound.tap(); render(false); break;
    case 'prevDay': curDate = addDays(curDate, -1); render(false); break;
    case 'nextDay': if (curDate < today()) curDate = addDays(curDate, 1); render(false); break;

    case 'saveWeekly': {
      if (sysWeeklyBlocked()) { toast('Review your system first', 'A system is due its review. Keep, tweak or kill it, then save the week.'); break; }
      const wk = weekStart(today());
      let w = state.weekly.find(x => x.week === wk);
      if (!w) { w = { week: wk }; state.weekly.push(w); }
      for (const f of ['shipped', 'spoke', 'fear', 'one']) w[f] = $('#wr-' + f).value.trim();
      w.saved = new Date().toISOString();
      save(); render(false); break;
    }

    // Feed
    case 'feedFilter': feedFilter = b.dataset.v; draft = null; render(false); break;
    case 'fNew': draft = { id: null, kind: feedFilter, text: '', ref: '', tags: [] }; render(false); $('#d-text').focus(); break;
    case 'fEdit': draft = { ...item, tags: [...item.tags] }; render(false); window.scrollTo({ top: 0, behavior: 'smooth' }); break;
    case 'fStar': item.star = !item.star; save(); render(false); break;
    case 'fToggle': item.on = !item.on; save(); render(false); break;
    case 'fDel': if (confirm('Delete this item?')) { state.feed.items = state.feed.items.filter(x => x.id !== id); save(); render(false); } break;
    case 'dKind': draft.kind = b.dataset.v; render(false); break;
    case 'dTag': draft.tags = draft.tags.includes(b.dataset.v) ? draft.tags.filter(t => t !== b.dataset.v) : [...draft.tags, b.dataset.v]; render(false); break;
    case 'dCancel': draft = null; render(false); break;
    case 'dSave': {
      const text = draft.text.trim();
      if (!text) return alert('Add some text first.');
      const data = { kind: draft.kind, text: draft.kind === 'headline' ? text.toUpperCase() : text, ref: draft.ref.trim(), tags: draft.tags };
      if (draft.id) Object.assign(state.feed.items.find(x => x.id === draft.id), data);
      else state.feed.items.unshift({ id: uid(), ...data, on: true, star: false, src: 'me' });
      feedFilter = draft.kind; draft = null; save(); render(false); break;
    }
    case 'wToggle': {
      if (id.startsWith('w:')) { const off = new Set(state.feed.wallOff); off.has(id) ? off.delete(id) : off.add(id); state.feed.wallOff = [...off]; }
      else { const m = state.feed.myImages.find(x => x.id === id); m.on = !m.on; }
      save(); render(false); break;
    }
    case 'wDel':
      if (!confirm('Delete this image from the phone?')) return;
      state.feed.myImages = state.feed.myImages.filter(x => x.id !== id);
      await ImageStore.del(id); imgURL.delete(id); save(); render(false);
      if (syncOn()) Storage.imgDel(state, id).catch(() => {});
      break;
    case 'notionFeed': {
      let j;
      try { j = await Storage.notion(state); } catch (e) { return alert('Notion failed: ' + e.message); }
      const old = new Map(state.feed.items.filter(x => x.src === 'notion').map(x => [x.text, x]));
      const fresh = (j.feed || []).filter(x => x.text && KINDS[x.kind]).map(x => {
        const prev = old.get(x.text);
        return { id: prev ? prev.id : uid(), kind: x.kind, text: x.kind === 'headline' ? x.text.toUpperCase() : x.text, ref: x.ref || '',
          tags: (x.tags || []).map(t => t.toLowerCase()), on: prev ? prev.on : true, star: prev ? prev.star : false, src: 'notion' };
      });
      state.feed.items = [...fresh, ...state.feed.items.filter(x => x.src !== 'notion')];
      save(); render(false); alert(`Pulled ${fresh.length} items from Notion.`); break;
    }

    // Settings
    case 'sToggle': state.settings[k] = !state.settings[k]; save(); render(false); if (k === 'todoistOn' && state.settings.todoistOn) refreshTodoist(false); break;
    case 'menu': document.body.classList.toggle('menu'); break;
    case 'tdTest': case 'tdRefresh': refreshTodoist(true); break;
    case 'devSync': syncMsg('Syncing…'); if (!syncOn()) { syncMsg('Add the Apps Script URL and secret above, and switch sync on.'); break; } await pullSync(true); if (state.settings.syncDirty) await pushSync(); break;
    case 'tdClose': {
      const t = state.todoist && state.todoist.tasks.find(x => String(x.id) === id);
      if (!t) return;
      state.todoist.tasks = state.todoist.tasks.filter(x => x !== t);   // feels instant; undone if Todoist says no
      Sound.kept(); save(); render(false);
      try { await Storage.todoist(state, { op: 'close', id }); if (t.recurring) refreshTodoist(false); }
      catch (e) { state.todoist.tasks.push(t); save(); render(false); toast('Could not complete in Todoist', e.message); }
      break;
    }
    case 'tdAdd': {
      const title = $('#tdNew').value.trim(), due = $('#tdWhen').value.trim() || 'today';
      if (!title) return $('#tdNew').focus();
      const tmp = { id: 'tmp' + uid(), title, pri: 1, due: due === 'today' ? today() : '', recurring: false };
      state.todoist = state.todoist || { tasks: [], at: '' };
      state.todoist.tasks.push(tmp); save(); render(false);
      try { await Storage.todoist(state, { op: 'add', title, due }); Sound.kept(); }
      catch (e) { toast('Could not add to Todoist', e.message); }
      state.todoist.at = ''; refreshTodoist(false);
      break;
    }
    case 'tdLater': {
      const t = state.todoist && state.todoist.tasks.find(x => String(x.id) === id);
      if (!t || t.recurring) return;
      const was = t.due; t.due = addDays(today(), 1); save(); render(false);
      try { await Storage.todoist(state, { op: 'update', id, due: 'tomorrow' }); }
      catch (e) { t.due = was; save(); render(false); toast('Could not move it in Todoist', e.message); }
      break;
    }
    case 'vMode': state.settings.voiceMode = b.dataset.v; save(); render(false); break;
    case 'vList': {
      try { voiceList = (await Storage.voices(state)).voices; render(false); }
      catch (e) { alert('Could not list voices: ' + e.message); }
      break;
    }
    case 'vPick': state.settings.elevenVoice = id; state.settings.elevenVoiceName = b.dataset.v; save(); render(false); break;
    case 'sync': {
      const msg = $('#syncMsg');
      msg.textContent = 'Syncing…';
      try { state.settings.lastSync = await Storage.sync(state); save(); msg.textContent = 'Synced: ' + new Date(state.settings.lastSync).toLocaleString(); }
      catch (e) { msg.textContent = 'Sync failed: ' + e.message; }
      break;
    }
    case 'exportJSON': Storage.download(`jadon-os-backup-${today()}.json`, JSON.stringify(state, null, 2), 'application/json'); break;
    case 'exportCSV': Storage.download(`jadon-os-days-${today()}.csv`, Storage.csv(state), 'text/csv'); break;
    default: if (ACTIONS[act]) await ACTIONS[act](b, ev);
  }
});

document.addEventListener('input', ev => {
  const el = ev.target;
  if (el.id === 'd-text' && draft) draft.text = el.value;
  if (el.id === 'd-ref' && draft) draft.ref = el.value;
  if (el.dataset.k && view === 'log') {
    const f = allFields().find(x => x.key === el.dataset.k);
    updateDay(e => {
      const v = el.value.trim();
      if (v === '') delete e[f.key];
      else e[f.key] = f.type === 'number' ? (f.decimal ? Math.max(0, Math.round((parseFloat(v.replace(',', '.')) || 0) * 10) / 10) : Math.max(0, parseInt(v, 10) || 0)) : v;
    });
  }
  if (el.dataset.s) {
    const k = el.dataset.s, s = state.settings;
    if (el.type === 'number') { if (el.value !== '') s[k] = Number(el.value); }
    else s[k] = el.value.trim();
    save();
  }
});

document.addEventListener('change', async ev => {
  const el = ev.target;
  if (el.id === 'addImg') {
    for (const file of el.files) {
      try {
        const blob = await ImageStore.shrink(file), id = 'm:' + uid();
        await ImageStore.put(id, blob);
        imgURL.set(id, URL.createObjectURL(blob));
        state.feed.myImages.push({ id, on: true });
      } catch (e) { alert('Could not add ' + file.name + ': ' + e.message); }
    }
    save(); render(false);
  }
  if (el.id === 'restore') {
    const file = el.files[0];
    if (!file) return;
    try {
      const o = JSON.parse(await file.text());
      if (!o || typeof o.days !== 'object') throw new Error('not a Jadon OS backup');
      if (!confirm(`Restore ${Object.keys(o.days).length} days from this file? This replaces everything on this phone.`)) return;
      state = Storage.normalize(o); save(); render(true); alert('Restored.');
    } catch (e) { alert('Could not restore: ' + e.message); }
  }
});

// =============== CLOCK, DAY CHANGE, BOOT ===============
let lastToday = today();
function tick() {
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  $('#clock').textContent = now;
  $('#navClock').textContent = now + ' · ' + dayStamp(today());
  document.querySelectorAll('[data-due]').forEach(el => { el.textContent = dueText(Number(el.dataset.due)); });
  if (today() !== lastToday) { lastToday = today(); curDate = today(); if (view === 'home' || view === 'log') render(false); }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { tick(); autoTodoist(); pullSync(); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') document.body.classList.remove('menu');
  // Desktop: 1–8 jump to a screen (not while typing, not inside a sheet).
  if (/^[1-8]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !document.activeElement.matches('input, textarea, select') && !document.getElementById('sheetwrap')) go(NAV[Number(e.key) - 1][0]);
});

let bootDone = false;
function endBoot() {
  if (bootDone) return;
  bootDone = true;
  const b = $('#boot');
  b.classList.add('out');
  setTimeout(() => b.remove(), 700);
  render(true);
}
function boot() {
  const skip = reduceMotion || sessionStorage.getItem('booted');
  sessionStorage.setItem('booted', '1');
  if (skip) return endBoot();
  const st = $('#bootStatus');
  const lines = ['Loading your week', 'Reading the signals', greeting()];
  lines.forEach((l, i) => setTimeout(() => { if (!bootDone) st.textContent = l; }, 500 + i * 550));
  setTimeout(endBoot, 2400);
}

(async function start() {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
    // A new version took over: reload once so you see it straight away.
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !window.__reloaded) { window.__reloaded = true; location.reload(); } });
  }
  Storage.persist();
  if (window.caches) caches.keys().then(k => { window.APPV = k.filter(x => x.startsWith('jadon-os')).sort().pop(); }).catch(() => {});
  checkAchievements(true);   // count what your existing data already earned, quietly
  tick(); setInterval(tick, 15000);
  document.body.classList.toggle('mono', !!state.settings.mono);
  try {
    for (const m of state.feed.myImages) { const blob = await ImageStore.get(m.id); if (blob) imgURL.set(m.id, URL.createObjectURL(blob)); }
  } catch (e) { /* images unavailable; Home falls back to built-ins */ }
  if ('speechSynthesis' in window) {   // voices load late on Android; refresh the picker when they arrive
    speechSynthesis.getVoices();
    speechSynthesis.onvoiceschanged = () => { if (view === 'settings') render(false); };
  }
  boot();
  autoTodoist();
  pullSync();
  setTimeout(prepBrief, 4000);
})();
