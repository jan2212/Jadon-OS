// giving.js: the church ledger (Jarvis spec 5.2). Every miss costs money that goes to church.
//   Owed      = added automatically when a miss is logged.
//   Set aside = you tap it once the money is in your Giving account (within 48 hours).
//   Given     = you tap it once it has gone to church.
// Misses are found from your log, then written into state.ledger so they stay put. If you correct a log entry so a miss
// disappears, it's voided, never silently: the Log asks for one line of why, kept in the ledger and in state.events.
// "Day not logged" and lockouts can't be undone.

const MISS = {
  broke:   'Broke your word',
  drinks:  'Drank',
  cigs:    'Smoked',
  porn:    'Boundary (porn)',
  nolog:   'Day not logged by 10:00',
  lockout: 'Jarvis lockout',
  gym:     'Missed a planned gym day',
};
const STICKY = new Set(['nolog', 'lockout']);
// From the next 90-day lock (approved 23 Dec, coach-2 Q5): lockouts stop costing money, misses cap at R300 a week,
// and an optional regular monthly gift that has nothing to do with misses. The period already locked keeps its rules.
const GIVING_V2 = { lockoutFree: true, weekCap: 300 };
const rulesV2 = () => (state.settings.rulesV || 1) >= 2;
const DAYS3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const H48 = 48 * 3600e3;

const rulesLocked = () => !!state.settings.rulesUntil && state.settings.rulesUntil >= today();
const missOn = k => (state.settings.missOn || {})[k] !== false;
const rands = n => 'R' + Math.round(n).toLocaleString();

function missCandidates() {
  const s = state.settings, t = today(), now = Date.now(), out = [];
  const from = s.ledgerStart, gymDays = new Set(s.gymDays || []);
  // Device sync on, but not heard from the other device yet? Don't judge "not logged": it may be logged there.
  const canJudgeLog = syncedOnce || !syncOn();
  for (let d = from; d <= t; d = addDays(d, 1)) {
    const e = state.days[d], add = type => missOn(type) && out.push({ id: d + '|' + type, date: d, type });
    if (e && e.kept === 0) add('broke');
    if (e && e.drinks > 0) add('drinks');
    if (e && e.cigs > 0) add('cigs');
    if (e && e.porn === 1) add('porn');
    if (d < t && canJudgeLog && !isLogged(e) && now >= parseKey(addDays(d, 1)).getTime() + 10 * 3600e3) add('nolog');
    if (gymDays.has(parseKey(d).getDay()) && e && (e.gym === 0 || (d < t && isLogged(e) && e.gym === undefined))) add('gym');
  }
  for (const at of (state.jarvis && state.jarvis.lockouts) || []) {
    const d = dkey(new Date(at));
    if (d >= from && missOn('lockout') && !(rulesV2() && GIVING_V2.lockoutFree)) out.push({ id: d + '|lockout|' + at, date: d, type: 'lockout' });
  }
  return out;
}

// Runs before every screen. Cheap: only walks the days since the ledger started.
function ledgerSync() {
  const s = state.settings, L = state.ledger.misses;
  if (!s.ledgerStart) { s.ledgerStart = today(); save(); return; }
  const found = missCandidates(), ids = new Set(found.map(x => x.id)), now = new Date().toISOString();
  let changed = false;
  for (const x of found) {
    if (!L[x.id]) {
      let amt = Number(s.missAmt) || 50;
      if (rulesV2() && GIVING_V2.weekCap) { const wk = weekStart(x.date), so = weekMisses(wk).amt; amt = Math.max(0, Math.min(amt, GIVING_V2.weekCap - so)); }
      L[x.id] = { ...x, amt, at: now, setAside: '', given: '', void: false }; changed = true;
    }
    else if (L[x.id].void) { L[x.id].void = false; delete L[x.id].voidAt; changed = true; }
  }
  for (const m of Object.values(L)) {
    if (!ids.has(m.id) && !m.void && !m.setAside && !STICKY.has(m.type) && m.date >= s.ledgerStart) { m.void = true; m.voidAt = now; m.voidWhy = ''; changed = true; }
  }
  if (changed) save();
}

function ledger() {
  const all = Object.values(state.ledger.misses).filter(m => !m.void).sort((a, b) => b.date.localeCompare(a.date) || b.at.localeCompare(a.at));
  const owedL = all.filter(m => !m.setAside), now = Date.now();
  const overdueL = owedL.filter(m => now - new Date(m.at).getTime() > H48);
  const asideL = all.filter(m => m.setAside && !m.given), givenL = all.filter(m => m.given);
  const sum = a => a.reduce((x, m) => x + (Number(m.amt) || 0), 0);
  return { all, owed: sum(owedL), overdue: sum(overdueL), aside: sum(asideL), given: sum(givenL), owedN: owedL.length, overdueN: overdueL.length };
}

function weekMisses(wk) {
  const ms = Object.values(state.ledger.misses).filter(m => !m.void && m.date >= wk && m.date <= addDays(wk, 6));
  const tally = {}; ms.forEach(m => { tally[MISS[m.type]] = (tally[MISS[m.type]] || 0) + 1; });
  return { n: ms.length, amt: ms.reduce((a, m) => a + (Number(m.amt) || 0), 0), list: Object.entries(tally).map(([k, n]) => `${k}${n > 1 ? ' ×' + n : ''}`).join(' · ') };
}

// Voided by an edit and not yet explained: the Log asks for one line.
const voidsToExplain = () => Object.values(state.ledger.misses).filter(m => m.void && m.voidAt && !m.voidWhy && m.date >= addDays(today(), -30));
function voidCard() {
  const v = voidsToExplain()[0];
  if (!v) return '';
  return `<div class="card voidcard"><div class="eyebrow">Ledger <span class="dim">· a miss disappeared</span></div>
    <p>You changed ${esc(fmtShort(v.date))}, so <b>${esc(MISS[v.type] || v.type)}</b> (${rands(v.amt)}) is no longer a miss. One line: why?</p>
    <label>Why<input type="text" id="void-why" placeholder="Typo: I logged the wrong day"></label>
    <div class="row"><button class="btn primary" data-act="voidWhy" data-id="${esc(v.id)}">Save</button></div></div>`;
}
const missStatus = m => m.void ? 'voided' : m.given ? 'given' : m.setAside ? 'set aside' : Date.now() - new Date(m.at).getTime() > H48 ? 'overdue' : 'owed';

// Full view (Stats, never locked).
function givingSection() {
  const g = ledger(), s = state.settings;
  const recent = Object.values(state.ledger.misses).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14);
  return `<div><h2 class="section">Giving <span class="dim">· ${rands(s.missAmt || 50)} a miss, to church</span></h2>
  <div class="card">
    ${ihead(1, 'Church ledger', g.overdue ? pill('Overdue', 'warn') : g.owed ? pill('Owed', 'live') : pill('Clear', 'ok'))}
    <div class="stats giving"><div>${dm('R' + Math.round(g.owed), g.overdue ? 'down' : '')}owed</div><div>${dm('R' + Math.round(g.aside))}set aside</div><div>${dm('R' + Math.round(g.given))}given</div></div>
    ${g.overdue ? `<p class="down small">${rands(g.overdue)} is past 48 hours. Move it into Giving today.</p>` : ''}
    <div class="row">${g.owed ? `<button class="btn primary" data-act="gvAside">I've set aside ${rands(g.owed)}</button>` : ''}
      ${g.aside ? `<button class="btn" data-act="gvGiven">${rands(g.aside)} has gone to church</button>` : ''}</div>
    ${recent.length ? `<ul class="ledger gvlist">${recent.map(m => `<li class="${m.void ? 'void' : ''}"><span class="dim">${fmtShort(m.date)}</span> ${esc(MISS[m.type] || m.type)}${m.void && m.voidWhy ? ` <span class="dim">· ${esc(m.voidWhy)}</span>` : ''}
      <span class="${missStatus(m) === 'overdue' ? 'down' : 'dim'}">${rands(m.amt)} · ${missStatus(m)}${!m.void && m.type !== 'lockout' ? (m.told ? ' · told him' : ` · <button class="link" data-act="gvTold" data-id="${esc(m.id)}">I told him</button>`) : ''}</span></li>`).join('')}</ul>
      <p class="dim small">Tell your witness yourself first and tap "I told him": the automatic alert for that miss stays quiet.</p>`
      : '<p class="muted">No misses yet. Keep it that way.</p>'}
    ${Number(s.monthlyGift) > 0 ? `<p class="small">Regular gift: <b>${rands(s.monthlyGift)} a month</b> <span class="dim">· not tied to misses</span></p>` : ''}
    <p class="dim small">${rulesLocked() ? `Rules locked until ${fmtDate(s.rulesUntil)}.` : 'Rules not locked yet: Settings → Jarvis.'}${rulesV2() ? ` Lockouts are free; misses cap at ${rands(GIVING_V2.weekCap)} a week.` : ''} Money in Giving never comes back to you.</p>
  </div></div>`;
}
const fmtShort = k => parseKey(k).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

// Settings → Jarvis: what counts, how much, and the 90-day lock.
function jarvisSettings() {
  const s = state.settings, lk = rulesLocked(), dis = lk ? 'disabled' : '';
  const tog = (k, label) => `<button class="toggle ${s[k] ? 'on' : ''}" data-act="sToggle" data-k="${k}"><span>${label}</span><i></i></button>`;
  const b = s.jarvisBrain || 'auto';
  return `<div><h2 class="section">Jarvis <span class="dim">· brain</span></h2>
  <div class="card">
    <div class="flabel">Where his brain runs <span class="dim">· free, Ollama</span></div>
    <div class="ctl">${[['auto', 'Auto'], ['local', 'This computer'], ['server', 'Server']].map(([k, l]) =>
      `<button class="chip ${b === k ? 'sel' : ''}" data-act="jvBrain" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="grid2">
      <label>Ollama address<input type="text" data-s="ollamaUrl" value="${esc(s.ollamaUrl)}" placeholder="http://localhost:11434"></label>
      <label>Model<input type="text" data-s="ollamaModel" value="${esc(s.ollamaModel)}" placeholder="qwen3:4b"></label>
    </div>
    <div class="jvbrain"><button class="btn" data-act="olTest">Test Ollama</button><span id="olRes">${olSeen.at ? olStatus() : ''}</span></div>
    <p class="dim small">Auto uses Ollama on this computer when it's running, and the server's brain everywhere else.</p>
  </div></div>
  <div><h2 class="section">Jarvis <span class="dim">· consequences</span></h2>
  <div class="card">
    ${tog('jarvisVoice', 'Speak Jarvis\'s replies')}
    <label>Amount per miss (R)<input type="number" inputmode="numeric" min="0" data-s="missAmt" value="${esc(s.missAmt)}" ${dis}></label>
    <p class="muted small">Set it at a level you'll pay every single time. A rule you keep beats a bigger rule you dodge.</p>
    <div class="flabel">What counts as a miss</div>
    ${Object.entries(MISS).map(([k, l]) => `<button class="toggle ${missOn(k) ? 'on' : ''}" data-act="missTog" data-k="${k}" ${dis}><span>${esc(l)}</span><i></i></button>`).join('')}
    <div class="flabel">Planned gym days</div>
    <div class="ctl">${DAYS3.map((d, i) => `<button class="chip ${(s.gymDays || []).includes(i) ? 'sel' : ''}" data-act="gymDay" data-v="${i}" ${dis}>${d}</button>`).join('')}</div>
    <div class="grid2">
      <label>Gym sessions a week<input type="number" inputmode="numeric" min="0" data-s="gymPerWeek" value="${esc(s.gymPerWeek)}"></label>
      <label>LLM build hours a week<input type="number" inputmode="numeric" min="0" data-s="llmHours" value="${esc(s.llmHours)}"></label>
    </div>
    <label>Regular monthly gift (R, optional)<input type="number" inputmode="numeric" min="0" data-s="monthlyGift" value="${esc(s.monthlyGift || '')}" ${dis}></label>
    <p class="muted small">${rulesV2() ? 'Your current rules:' : 'From your next lock:'} lockouts cost nothing, misses cap at ${rands(GIVING_V2.weekCap)} a week, and a regular gift can sit apart from misses.</p>
    ${lk ? `<p class="muted">Locked until <b>${fmtDate(s.rulesUntil)}</b>. You set these when you were thinking clearly. They hold.</p>`
      : `<button class="btn primary" data-act="rulesLock">Lock these rules for 90 days</button>
         <p class="muted small">Until you lock them you can change anything. After that, nothing for 90 days.</p>`}
    <p class="dim small">Telegram and your witness are set up in Apps Script (README, Jarvis section). Your witness only ever sees counts and rands.</p>
  </div></div>`;
}

// Ollama on this computer: running? which models? is the chosen one there?
function olStatus() {
  if (!olSeen.ok) return pill(olSeen.err === 'timeout' ? 'Not answering' : 'Not reachable', 'warn');
  const has = olSeen.models.includes(olModel()) || olSeen.models.includes(olModel() + ':latest');
  return `${pill('Online', 'ok')} ${has ? pill(olModel(), 'ok') : pill(`ollama pull ${olModel()}`, 'warn')}
    ${olSeen.models.filter(m => m !== olModel()).slice(0, 6).map(m => `<button class="chip" data-act="olPick" data-v="${esc(m)}">${esc(m)}</button>`).join('')}`;
}

Object.assign(ACTIONS, {
  jvBrain: b => { state.settings.jarvisBrain = b.dataset.v; olSeen.at = 0; save(); render(false); },
  olPick: b => { state.settings.ollamaModel = b.dataset.v; save(); render(false); },
  olTest: async () => { const el = $('#olRes'); if (el) el.innerHTML = pill('Checking', 'live'); await olTags(true); render(false); },
  gvAside: () => {
    const g = ledger();
    if (!g.owed || !confirm(`Is ${rands(g.owed)} actually in your Giving account now?`)) return;
    const now = new Date().toISOString();
    Object.values(state.ledger.misses).forEach(m => { if (!m.void && !m.setAside) m.setAside = now; });
    save(); Sound.kept(); toast('Set aside', 'That money is God\'s now. It only goes to church.'); render(false);
  },
  gvGiven: () => {
    const g = ledger();
    if (!g.aside || !confirm(`Has ${rands(g.aside)} gone to church?`)) return;
    const now = new Date().toISOString();
    Object.values(state.ledger.misses).forEach(m => { if (!m.void && m.setAside && !m.given) m.given = now; });
    save(); Sound.complete(); toast('Given', 'Paid in full. Now don\'t owe it again.'); render(false);
  },
  gvTold: b => { const m = state.ledger.misses[b.dataset.id]; if (!m) return; m.told = new Date().toISOString(); logEvent('ledger.told', m.id, { type: m.type, date: m.date }); save(); Sound.kept(); toast('Told him', "That's the muscle. No automatic alert for this one.", 'gold'); render(false); },
  voidWhy: b => {
    const m = state.ledger.misses[b.dataset.id], why = (($('#void-why') || {}).value || '').trim();
    if (!m) return; if (!why) return $('#void-why').focus();
    m.voidWhy = why; logEvent('ledger.void', m.id, { type: m.type, date: m.date, amt: m.amt, why });
    save(); toast('Recorded', 'Kept in the ledger with your reason.'); render(false);
  },
  missTog: b => { if (rulesLocked()) return; const o = { ...(state.settings.missOn || {}) }; o[b.dataset.k] = !missOn(b.dataset.k); state.settings.missOn = o; save(); render(false); },
  gymDay: b => {
    if (rulesLocked()) return;
    const d = new Set(state.settings.gymDays || []), v = Number(b.dataset.v);
    d.has(v) ? d.delete(v) : d.add(v); state.settings.gymDays = [...d].sort(); save(); render(false);
  },
  rulesLock: () => {
    const s = state.settings, on = Object.keys(MISS).filter(missOn).map(k => MISS[k]).join(', ');
    if (!confirm(`Lock for 90 days?\n\n${rands(s.missAmt || 50)} per miss: ${on}.\nGym days: ${(s.gymDays || []).map(i => DAYS3[i]).join(', ') || 'none'}.\n\nYou can't change these until ${fmtDate(addDays(today(), 90))}.`)) return;
    s.rulesUntil = addDays(today(), 90); s.rulesV = 2; save(); Sound.unlock(); toast('Locked for 90 days', 'Now keep them.'); render(false);
  },
});
