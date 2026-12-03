// app.js: screens, briefing, motion, events.

let state = Storage.load();
let view = 'home';
let curDate = today();
let stopOpen = null;          // project whose "Stop it" form is open
let shuffle = 0;              // ↻ on Home cycles to another set of content
let feedFilter = 'verse';
let draft = null;             // Feed item being added/edited
let brief = {};               // what Home is showing, for "Brief me"
const imgURL = new Map();     // your own images: id → object URL

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

let savedTimer;
function save() {
  Storage.save(state);
  const el = $('#saved');
  el.classList.add('show');
  clearTimeout(savedTimer);
  savedTimer = setTimeout(() => el.classList.remove('show'), 1100);
}

const VIEWS = { home: viewHome, log: viewLog, vision: viewVision, become: viewBecome, stats: viewStats, steady: viewSteady, library: viewLibrary, settings: viewSettings };
const ALIAS = { projects: 'become', review: 'stats', feed: 'library' };

function render(animate) {
  if (curDate > today()) curDate = today();
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.view === view));
  document.body.dataset.screen = view;
  document.body.classList.toggle('mono', !!state.settings.mono);
  const m = $('#main');
  m.innerHTML = VIEWS[view]();
  [...m.children].forEach((c, i) => c.style.setProperty('--i', i));
  if (animate) { m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter'); countUp(); }
}

function go(v) {
  if (v === 'feed') libSeg = 'feed';
  if (v === 'library' && view !== 'library') libOpen = null;
  v = ALIAS[v] || v;
  steadyStop();
  if (v === 'steady' && ['breathe', 'urge'].includes(sMode)) sMode = 'after';   // timers stopped; go straight to re-rating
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

// =============== HOME (the briefing) ===============
function viewHome() {
  const t = today(), st = computeStatus(state), focus = focusArea(st);
  const tags = focus ? AREA_TAGS[focus] : [];
  const seed = t + '#' + shuffle;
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
  const tasks = state.settings.todoistOn && state.todoist ? sortTasks(state.todoist.tasks || []) : null;
  const lesson = pickLesson(seed, tags);
  brief = { greet: greeting(), head, verse, life, lesson, order: st.spirit.pornProblem && focus === 'spirit' ? '' : order, tasks };

  const actions = [
    !morningDone && `<button class="btn primary" data-act="nav" data-v="log">Log morning</button>`,
    morningDone && !eveningDone && hour >= 17 && `<button class="btn primary" data-act="nav" data-v="log">Log evening</button>`,
    sunday && !reviewDone && `<button class="btn" data-act="goWeekly">Weekly review</button>`,
    `<button class="btn" data-act="nav" data-v="steady">I'm struggling</button>`,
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
  const goal = state.goals.find(g => g.status === 'active');
  const gW = goal && goal.image && findWall(goal.image);

  const words = head ? head.text.split(' ') : [];
  const main = activeProject(state, 'main'), side = activeProject(state, 'side');

  return `
  <section class="hero">
    <div class="hero-bg" style="background-image:url('${esc(wallSrc(wall))}')"></div>
    <div class="hero-shade"></div>
    <div class="hero-top"><span>Briefing</span><span>${dayStamp(t)}</span></div>
    <div class="hero-mid">
      ${head && head.ref ? `<div class="kicker">${esc(head.ref)}</div>` : ''}
      <h1 class="headline">${words.map((w, i) => `<span style="--w:${i}">${esc(w)}</span>`).join(' ')}</h1>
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
    ${[['Day', String(Object.keys(state.days).length).padStart(3, '0')], ['Today', todayS ? `${String(todayS.kept).padStart(2, '0')}/${String(todayS.of).padStart(2, '0')}` : '--/--'],
       ['Week', String(Math.ceil((daysBetween(t.slice(0, 4) + '-01-01', t) + 1) / 7)).padStart(2, '0')], ['Focus', focus ? AREAS.find(a => a[0] === focus)[1] : 'On track']]
      .map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}
  </section>

  <section class="marquee" aria-hidden="true"><div class="mtrack">${[0, 1].map(() => `<span>${state.ideal.identities.map(x => `${esc(x.text)} <i>✦</i> `).join('')}</span>`).join('')}</div></section>

  ${verse ? `<section class="verse">
    <p class="vtext">${esc(verse.text)}</p>
    <div class="vref">${esc(verse.ref)}</div>
  </section>` : ''}

  ${life ? `<section class="life"><div class="eyebrow">Speak life</div><p>${esc(life.text)}</p></section>` : ''}

  ${lesson ? `<section class="lesson" data-act="lesson" data-id="${lesson.book.id}">
    <div class="eyebrow">Today's lesson <span class="dim">· ${esc(lesson.book.title)}</span></div>
    <h3 class="lt">${esc(lesson.t)}</h3><p>${esc(lesson.x)}</p><p class="apply"><b>Apply today.</b> ${esc(lesson.a)}</p>
  </section>` : ''}

  <section class="order">
    <div class="eyebrow">Today's order</div>
    <p>${esc(order)}</p>
    ${mindset ? `<p class="mindset">${esc(mindset)}</p>` : ''}
    ${actions ? `<div class="actions">${actions}</div>` : ''}
  </section>

  <section class="today-score" data-act="nav" data-v="stats">
    ${scoreRing(todayS, 'md')}
    <div><div class="eyebrow">Standard today</div>
      <p>${todayS ? `${todayS.kept} of ${todayS.of} kept so far.` : 'Nothing logged yet today.'}</p>
      <div class="minidots">${STANDARDS.map(st => { const v = st.test(e, state.settings); return `<i class="${v === true ? 'k' : v === false && st.daily !== false ? 'm' : ''}" title="${st.label}"></i>`; }).join('')}</div></div>
  </section>

  ${goal ? `<section class="goalstrip" data-act="nav" data-v="become">
    ${gW ? revealImg(wallSrc(gW), goalP(goal), 'gimg') : ''}
    <div class="eyebrow">Goal</div>
    <div class="mname">${esc(goal.name)}</div>
    <div class="tail ticks"><i style="--w:${goalP(goal) * 100}%"></i><s style="left:25%"></s><s style="left:50%"></s><s style="left:75%"></s></div>
    <div class="row small"><b>${Math.round(goalP(goal) * 100)}%</b><span class="dim">${fmtNum(goal.current)} / ${fmtNum(goal.target)} ${esc(goal.unit)}</span></div>
  </section>` : ''}

  <section class="systems">
    <div class="eyebrow">Systems <span class="dim">· last 7 days · ${st.logged}/7 logged</span></div>
    <div class="rings">${TILE_ORDER.map(([k, n]) => ring(n, st[k])).join('')}</div>
  </section>

  <section class="mission">
    <div class="eyebrow">Main mission</div>
    ${main ? missionBlock(main) : `<p class="big">Nothing committed.</p><p class="muted">A man without a main project drifts. Pick one.</p>
      <button class="btn primary" data-act="nav" data-v="become">Commit one</button>`}
    ${side ? `<div class="side"><span class="dim">Side</span> ${esc(side.name)} <span class="dim">· day ${daysBetween(side.start, t) + 1}</span></div>` : ''}
  </section>

  ${tasks ? `<section class="tasks">
    <div class="eyebrow">Todoist <span class="dim">· ${tasks.length} open · ${state.todoist.at ? new Date(state.todoist.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
      <button class="link" data-act="tdRefresh">Refresh</button></div>
    ${tasks.length ? `<ul class="tlist">${tasks.slice(0, 12).map(x => `<li class="p${x.pri || 1}">
      <button class="tick" data-act="tdClose" data-id="${esc(x.id)}" aria-label="Complete"></button>
      <span class="tt">${esc(x.title)}</span>${x.due ? `<span class="${x.due < t ? 'late' : 'dim'}">${x.due < t ? 'overdue' : x.due === t ? 'today' : esc(x.due)}</span>` : ''}</li>`).join('')}</ul>
      ${tasks.length > 12 ? `<p class="muted">+${tasks.length - 12} more in Todoist.</p>` : ''}` : '<p class="muted">Nothing due. Clear deck.</p>'}
  </section>` : ''}

  ${rem ? `<section class="reminder"><div class="eyebrow">Rule</div><p>${esc(rem.text)}</p></section>` : ''}

  <footer class="sign">${esc(focus ? `Focus this week: ${AREAS.find(a => a[0] === focus)[1]}` : 'All systems on track')}</footer>`;
}

function ring(name, s) {
  const p = { on: 1, slip: 0.55, off: 0.2, nodata: 0 }[s.level];
  return `<button class="ring ${s.level}" data-act="nav" data-v="stats">
    <svg viewBox="0 0 64 64"><circle class="track" cx="32" cy="32" r="27"/><circle class="val" cx="32" cy="32" r="27" style="--p:${p}"/></svg>
    <b>${name}</b><span>${LABEL[s.level]}</span></button>`;
}

function missionBlock(p) {
  const total = Math.max(1, daysBetween(p.start, p.lockUntil));
  const day = daysBetween(p.start, today()) + 1;
  const pct = Math.min(100, day / total * 100);
  return `<div class="mname">${esc(p.name)}</div>
    <div class="mday"><b data-count="${day}">${day}</b><span>/ ${total} days</span></div>
    <div class="tail"><i style="--w:${pct}%"></i></div>
    ${p.first ? `<p class="muted">7-day target: ${esc(p.first)}</p>` : ''}`;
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

let speaking = false;
function say(lines) {
  if (!('speechSynthesis' in window)) return alert('Speech is not available in this browser.');
  speechSynthesis.cancel();
  const s = state.settings, v = boldVoice();
  speaking = true;
  let i = 0;
  const next = () => {
    if (!speaking || i >= lines.length) { speaking = false; voiceUI(); return; }
    const [text, pause] = lines[i++];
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
      voiceUI();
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
    toast('Premium voice failed. Using phone voice.', e.message);
    say(lines.slice(0));
  }
}
function stopVoice() {
  speaking = false;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (player) { player.pause(); player.onended = null; }
  voiceUI();
}
function voiceUI(label) {
  const b = document.querySelector('[data-act="speak"]');
  if (b && b.lastChild) b.lastChild.textContent = ' ' + (label || (speaking ? 'Stop' : 'Brief me'));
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
      <button class="btn" data-act="nav" data-v="steady">Open Steady</button></div>` : ''}
    ${sectionCard('morning', 'Morning', e)}
    ${sectionCard('evening', 'Evening', e)}`;
}

function sectionCard(sec, title, e) {
  const fs = FIELDS.filter(f => f.section === sec && (!f.showIf || f.showIf(e)) && f.type !== 'text');
  const done = fs.filter(f => e[f.key] !== undefined).length;
  return `<div class="card">
    <div class="row"><h2>${title}</h2><span class="dim">${done}/${fs.length}</span></div>
    <div class="tail thin"><i style="--w:${fs.length ? done / fs.length * 100 : 0}%"></i></div>
    ${FIELDS.filter(f => f.section === sec).map(f => fieldHTML(f, e)).join('')}</div>`;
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
    case 'number': c = `<input type="number" inputmode="numeric" min="0" data-k="${f.key}" value="${v ?? ''}">`; break;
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
  const e = { ...(state.days[curDate] || {}) };
  fn(e);
  for (const f of FIELDS) if (f.showIf && !f.showIf(e)) delete e[f.key];
  e.updated = new Date().toISOString();
  state.days[curDate] = e;
  save();
}

// =============== PROJECTS ===============
function viewProjects() {
  const slots = ['main', 'side'].map(t => {
    const p = activeProject(state, t);
    return `<div><h2 class="section">${t === 'main' ? 'Main project' : 'Side project'}</h2>${p ? projectCard(p) : startForm(t)}</div>`;
  }).join('');
  const s = projectStats(state.projects);
  const closed = state.projects.filter(p => p.status !== 'active').sort((a, b) => (b.end || '').localeCompare(a.end || ''));
  return `${slots}
    <div><h2 class="section">Last 12 months</h2>
    <div class="card stats">
      <div><b data-count="${s.started}">${s.started}</b>started</div><div><b data-count="${s.finished}">${s.finished}</b>finished</div>
      <div><b data-count="${s.stopped}">${s.stopped}</b>stopped</div><div><b class="${s.early ? 'red' : ''}" data-count="${s.early}">${s.early}</b>early</div>
    </div></div>
    <div><h2 class="section">History</h2>
    ${closed.length ? closed.map(p => `<div class="card hist">
      <div class="row"><b>${esc(p.name)}</b><span class="tag ${p.status}">${p.status === 'done' ? 'Shipped' : p.early ? 'Stopped early' : 'Stopped'}</span></div>
      <div class="muted">${p.type} · ${fmtDate(p.start)} → ${fmtDate(p.end)} · ${daysBetween(p.start, p.end) + 1} days</div>
      ${p.reason ? `<div class="reason">${esc(p.reason)}</div>` : ''}</div>`).join('') : '<p class="muted">No closed projects yet.</p>'}</div>`;
}

function startForm(t) {
  return `<div class="card">
    <label>Name<input id="pn-${t}" type="text"></label>
    <label>Why this, now? Who does it serve?<textarea id="pw-${t}" rows="2"></textarea></label>
    <label>What will exist in 7 days?<input id="pf-${t}" type="text"></label>
    <button class="btn primary wide" data-act="startProject" data-t="${t}">Commit for ${state.settings.lockDays} days</button>
  </div>`;
}

function projectCard(p) {
  const total = Math.max(1, daysBetween(p.start, p.lockUntil));
  const day = daysBetween(p.start, today()) + 1;
  const locked = today() < p.lockUntil;
  return `<div class="card">
    <div class="mname">${esc(p.name)}</div>
    <div class="mday"><b data-count="${day}">${day}</b><span>/ ${total} days</span></div>
    <div class="tail"><i style="--w:${Math.min(100, day / total * 100)}%"></i></div>
    <div class="muted">${locked ? 'Locked until' : 'Lock ended'} ${fmtDate(p.lockUntil)}</div>
    ${p.why ? `<p><span class="dim">Why</span> ${esc(p.why)}</p>` : ''}
    ${p.first ? `<p><span class="dim">In 7 days</span> ${esc(p.first)}</p>` : ''}
    ${stopOpen === p.id ? `
      <label>What evidence says stop?${locked ? ' (at least 20 characters; this is an early stop)' : ''}
        <textarea id="stop-reason" rows="3"></textarea></label>
      <div class="row"><button class="btn danger" data-act="confirmStop" data-id="${p.id}">Stop it</button>
        <button class="btn" data-act="cancelStop">Cancel</button></div>`
    : `<div class="row"><button class="btn primary" data-act="doneProject" data-id="${p.id}">Shipped / done</button>
        <button class="btn" data-act="openStop" data-id="${p.id}">Stop it</button></div>`}
  </div>`;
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

    <div id="weekly"><h2 class="section">Weekly review <span class="dim">· week of ${fmtDate(wk)}</span></h2>
    <div class="card">
      <label>What shipped?<textarea id="wr-shipped" rows="2">${esc(w.shipped)}</textarea></label>
      <label>Who did you speak to?<textarea id="wr-spoke" rows="2">${esc(w.spoke)}</textarea></label>
      <label>Where did fear of man show up?<textarea id="wr-fear" rows="2">${esc(w.fear)}</textarea></label>
      <label>The one thing for next week<textarea id="wr-one" rows="2">${esc(w.one)}</textarea></label>
      <button class="btn primary" data-act="saveWeekly">Save review</button>
      ${w.saved ? `<span class="dim"> saved ${new Date(w.saved).toLocaleString()}</span>` : ''}
    </div></div>

    <div><h2 class="section">Trends <span class="dim">· 28 days</span></h2>
    <div class="card">
      ${chart('Morale', series(e => e.morale), 5)}
      ${chart('Output', series(e => e.output), 5)}
      ${chart('Sleep hours', series(sleepHours), 12)}
      ${chart('Doomscrolling (min)', series(e => e.scrollMin), 180)}
    </div></div>

    <div><h2 class="section">Insights</h2>${insightsHTML(loggedAll)}</div>`;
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
        ${tog('voicePrep', 'Prepare the briefing in the background (instant start, uses credits daily)')}` : `
      <label>Voice<select data-s="voiceName">
        <option value="">Auto: deepest male voice found${boldVoice() && !s.voiceName ? ` (${esc(boldVoice().name)})` : ''}</option>
        ${'speechSynthesis' in window ? englishVoices().map(v => `<option value="${esc(v.name)}" ${s.voiceName === v.name ? 'selected' : ''}>${esc(v.name)} · ${esc(v.lang)}</option>`).join('') : ''}
      </select></label>
      <label>Depth <span class="dim">(lower = deeper)</span><input type="range" min="0.1" max="1.2" step="0.05" data-s="voicePitch" value="${s.voicePitch}"></label>
      <label>Pace <span class="dim">(lower = slower, heavier)</span><input type="range" min="0.6" max="1.2" step="0.02" data-s="voiceRate" value="${s.voiceRate}"></label>
      <button class="btn" data-act="voiceTest">Test voice</button>`}
    </div></div>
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
      <button class="btn primary" data-act="sync">Sync to Sheet</button>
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

// =============== TODOIST ===============
let tdBusy = false, voiceList = null;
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
    if (view === 'home') render(false);
  } catch (e) {
    if (manual) { if (msg()) msg().textContent = 'Todoist failed: ' + e.message; else toast('Todoist failed', e.message); }
  } finally { tdBusy = false; }
}
function autoTodoist() {
  const s = state.settings;
  if (!s.todoistOn || !s.sheetUrl || !navigator.onLine) return;
  const age = state.todoist && state.todoist.at ? Date.now() - new Date(state.todoist.at) : Infinity;
  if (age > 10 * 60 * 1000) refreshTodoist(false);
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
      const line = [[`${state.settings.name || 'Jadon'}. Be strong and courageous. Today you do the hard thing first.`, 0]];
      if (premiumOn()) sayPremium(line); else say(line);
      break;
    }
    case 'shuffle': shuffle++; render(true); break;
    case 'goWeekly': go('stats'); $('#weekly').scrollIntoView({ behavior: 'smooth' }); break;

    case 'set': {
      const f = FIELDS.find(x => x.key === k);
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

    case 'startProject': {
      const t = b.dataset.t;
      const name = $('#pn-' + t).value.trim(), why = $('#pw-' + t).value.trim(), first = $('#pf-' + t).value.trim();
      if (activeProject(state, t)) return;
      if (!name || !why) return alert('Name and "Why this, now?" are both required.');
      const start = today();
      state.projects.push({ id: uid(), type: t, name, why, first, start,
        lockUntil: addDays(start, Number(state.settings.lockDays) || 90), status: 'active', end: '', reason: '', early: false, weekly: [] });
      save(); render(true); break;
    }
    case 'doneProject': {
      const p = state.projects.find(x => x.id === id);
      if (!confirm(`Mark "${p.name}" as shipped / done?`)) return;
      Object.assign(p, { status: 'done', end: today() });
      save(); Sound.unlock(); toast('Shipped · ' + p.name, `${daysBetween(p.start, p.end) + 1} days from commit to done. Finishers finish.`, 'gold');
      checkAchievements(); render(true); break;
    }
    case 'openStop': stopOpen = id; render(false); $('#stop-reason').focus(); break;
    case 'cancelStop': stopOpen = null; render(false); break;
    case 'confirmStop': {
      const p = state.projects.find(x => x.id === id);
      const reason = $('#stop-reason').value.trim();
      const early = today() < p.lockUntil;
      if (early && reason.length < 20) return alert('Stopping before the lock date needs a reason of at least 20 characters. What evidence says stop?');
      Object.assign(p, { status: 'killed', end: today(), reason, early });
      stopOpen = null; save(); render(true); break;
    }

    case 'saveWeekly': {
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
      await ImageStore.del(id); imgURL.delete(id); save(); render(false); break;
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
    case 'tdClose': {
      const t = state.todoist && state.todoist.tasks.find(x => String(x.id) === id);
      if (!t) return;
      state.todoist.tasks = state.todoist.tasks.filter(x => x !== t);   // feels instant; undone if Todoist says no
      Sound.kept(); save(); render(false);
      try { await Storage.todoist(state, { op: 'close', id }); if (t.recurring) refreshTodoist(false); }
      catch (e) { state.todoist.tasks.push(t); save(); render(false); toast('Could not complete in Todoist', e.message); }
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
    const f = FIELDS.find(x => x.key === el.dataset.k);
    updateDay(e => {
      const v = el.value.trim();
      if (v === '') delete e[f.key];
      else e[f.key] = f.type === 'number' ? Math.max(0, parseInt(v, 10) || 0) : v;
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
  if (today() !== lastToday) { lastToday = today(); curDate = today(); shuffle = 0; if (view === 'home' || view === 'log') render(false); }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { tick(); autoTodoist(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.body.classList.remove('menu'); });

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

// Desktop only: a small cursor ring that grows over anything clickable.
if (matchMedia('(pointer: fine)').matches && !reduceMotion) {
  const c = document.createElement('i'); c.id = 'cursor'; document.body.appendChild(c);
  let x = 0, y = 0, cx = 0, cy = 0;
  addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; c.classList.toggle('hot', !!e.target.closest('button, a, [data-act], [data-view], label, input, select, textarea')); });
  (function loop() { cx += (x - cx) * .22; cy += (y - cy) * .22; c.style.transform = `translate(${cx}px, ${cy}px)`; requestAnimationFrame(loop); })();
}

(async function start() {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');
  Storage.persist();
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
  setTimeout(prepBrief, 4000);
})();
