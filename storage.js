// storage.js: load/save on the phone, export/import, Google Sheet sync, Notion, your images.
// All data lives in this browser on this phone. Nothing is sent anywhere unless you
// connect your own Apps Script (Settings → Connection).

const Storage = (() => {
  const KEY = 'jadonos.v1';

  function defaults() {
    return {
      settings: {
        name: 'Jadon',
        wakeTarget: '05:00', bedTarget: '22:00',
        proteinTarget: 150, scrollLimit: 20, readTarget: 20, lockDays: 90,
        mono: true,                         // show images in black and white
        sound: true,                        // sounds + vibration on wins
        voiceName: '', voicePitch: 0.6, voiceRate: 0.88,   // Brief me voice: '' = auto-pick deepest
        todoistOn: false, todoistQuery: 'today | overdue',   // Todoist tasks on Home
        voiceMode: 'device',                // 'premium' = ElevenLabs via your Apps Script, 'device' = phone voice
        elevenVoice: '', elevenVoiceName: '', voicePrep: false,
        sheetUrl: '', sheetSecret: '', lastSync: '',
        autoSync: true, syncRev: '', syncDirty: false,
        shipStart: '',   // accountability (partner.js)   // keep phone and computer in step (via your Apps Script)
        // Jarvis (jarvis.js, giving.js)
        jarvisVoice: false,                 // speak Jarvis's replies
        missAmt: 50, missOn: {}, gymDays: [], rulesUntil: '', ledgerStart: '',   // church ledger: R per miss, which misses count, 90-day lock
        gymPerWeek: 4, llmHours: 5,         // weekly targets for the two coaches
        jarvisBrain: 'auto', ollamaUrl: '', ollamaModel: 'qwen3:4b', ollamaCtx: 16384,   // Jarvis's free brain (this device only)
      },
      days: {}, projects: [], weekly: [],
      feed: defaultFeed(),
      todoist: null,                        // { tasks: [], at: ISO } cached from last fetch
      vision: { text: '', items: [], created: '' },   // Vision Board (vision.js)
      ideal: defaultIdeal(),                // vision, identities, patterns (become.js)
      goals: [],                            // WOOP goals
      unlocked: {},                         // achievement id → date earned
      regulate: [],                         // Steady check-ins (before/after)
      library: { off: [], books: {} },      // reading status + Adler notes per book; books out of rotation
      daily: null,                          // today's theme, picked once: { date, seed, tags }
      ships: [],                            // Ship: weekly "put it in front of someone" + the feedback
      stronghold: { doc: '', at: '' },      // your own stronghold document (stronghold.js): data, never code
      newme: { doc: '', reading: {}, counsellor: '', at: '' },   // New Me → Boundaries (newme.js): your document, books read, counsellor booked
      ledger: { misses: {} },               // church ledger: miss id → { date, type, amt, at, setAside, given, void }
      jarvis: { patience: 3, open: null, lockedUntil: 0, lockouts: [], talk: [], at: '' },   // mirror of Apps Script's Jarvis state + the conversation
      coach: { milestones: defaultMilestones(), at: '' },   // LLM mission route
      // v3 (metrics.js, missions.js)
      v: 3,
      objectives: OBJECTIVES0.map(o => ({ ...o })),   // the five areas: renamable, not deletable
      metrics: seedMetrics(),               // the metric registry: what the Log asks, what the Dashboard measures
      actions: [],                          // { id, date, missionId|null, what, min, kind, data }
      events: [],                           // append-only: { at, type, ref, data } (check-in changes, retires…)
      systems: [],                          // build and break systems (systems.js)
      sysRuns: {},                          // systemId → date → { s, at, cap }
      insights: {},                         // key → { text, src, at }: lines a model wrote (empty until Phase 5)
    };
  }

  // v3: missions get kinds, check-ins, links and objectives. Safe to run on any state, any number of times:
  // it only adds what's missing and deletes nothing (shows[] stays, as a record).
  function missionV3(p) {
    const q = { kind: 'finish', objectives: [], links: [], checkins: {}, perWeek: 5, target: null, ...p };
    if (q.kind === 'ongoing' && q.target == null) q.target = Number(q.showTarget) || 200;
    if (q.kind === 'abstain' && q.target == null) q.target = Math.max(1, daysBetween(q.start, q.lockUntil) + 1);
    q.checkins = { ...(q.checkins || {}) };
    // Every day you tapped "I showed up" becomes a manual Done. A date already in checkins (even cleared) is left alone.
    for (const d of q.shows || []) if (!q.checkins[d]) q.checkins[d] = { s: 'done', src: 'manual', at: d + 'T12:00:00.000Z', late: false, why: '' };
    q.objectives = (q.objectives || []).slice(0, 2);
    q.links = q.links || [];
    return q;
  }
  function metricsV3(list) {
    const have = new Map((list || []).map(m => [m.key, m]));
    const at = today(), out = (list || []).map(m => ({ ...seedMetric(FIELDS.find(f => f.key === m.key) || m, at), ...m }));
    for (const m of out) if (m.key === 'napMin' && m.target && m.target.op === '<=' && m.target.v === 0) m.target = { op: '<=', v: 30 };   // v30: a short rest isn't day sleep
    for (const f of FIELDS) if (!have.has(f.key)) out.push(seedMetric(f, at));   // a built-in added in a later version
    return out;
  }

  function normalize(o) {
    const d = defaults();
    o = o || {};
    const settings = { ...d.settings, ...(o.settings || {}) };
    let feed = o.feed ? { ...d.feed, ...o.feed } : d.feed;
    // v1 → v2: carry over any custom truths you had written into the Feed as verses.
    if (!o.feed && Array.isArray(settings.truths)) {
      const known = new Set(feed.items.map(x => x.text));
      settings.truths.map(parseTruth).filter(t => t.text && !known.has(t.text)).forEach((t, i) =>
        feed.items.unshift({ id: 'm' + Date.now().toString(36) + i, kind: 'verse', text: t.text, ref: t.ref, tags: [], on: true, star: true, src: 'me' }));
    }
    delete settings.truths;
    // v6 → v7: goals and projects become one thing, "missions". Each old goal turns into a side mission
    // (same id, same numbers, same history); vision links follow.
    const projects = (o.projects || []).slice();
    for (const g of o.goals || []) {
      if (projects.some(p => p.id === g.id)) continue;
      const start = g.created || today();
      const status = g.status === 'achieved' ? 'done' : g.status === 'dropped' ? 'killed' : 'active';
      projects.push({ id: g.id, type: 'side', name: g.name, why: g.outcome || '', first: '', start,
        lockUntil: g.deadline || addDays(start, settings.lockDays || 90), status, end: g.end || '', reason: g.reason || '', early: false, weekly: [],
        vision: '', obstacle: g.obstacle || '', plan: g.plan || '', fromGoal: true,
        measure: { unit: g.unit || '', base: Number(g.start) || 0, target: Number(g.target), current: Number(g.current), entries: g.entries || [] } });
    }
    const vision0 = o.vision || { text: (o.ideal && o.ideal.vision) || '', items: [], created: '' };
    for (const x of vision0.items || []) {
      if (x.link) { const id = x.link.split(':')[1]; if (!x.vision) x.mission = id; }
    }
    for (const x of vision0.items || []) if (x.mission) { const p = projects.find(p => p.id === x.mission); if (p && !p.vision) p.vision = x.id; }
    o = { ...o, projects: projects.map(missionV3), goals: [], vision: vision0 };
    return { settings, days: o.days || {}, projects: o.projects || [], weekly: o.weekly || [], feed, todoist: o.todoist || null,
      vision: o.vision,
      ideal: { ...d.ideal, ...(o.ideal || {}) }, goals: o.goals || [], unlocked: o.unlocked || {}, regulate: o.regulate || [],
      library: { off: [], books: {}, ...(o.library || {}) }, daily: o.daily || null, ships: o.ships || [],
      stronghold: { ...d.stronghold, ...(o.stronghold || {}) },
      newme: { ...d.newme, ...(o.newme || {}), reading: { ...((o.newme || {}).reading || {}) } },
      ledger: { misses: { ...((o.ledger || {}).misses || {}) } },
      jarvis: { ...d.jarvis, ...(o.jarvis || {}) },
      coach: { ...d.coach, ...(o.coach || {}) },
      v: 3,
      objectives: OBJECTIVES0.map(x => ({ ...x, ...((o.objectives || []).find(y => y.id === x.id) || {}) })),
      metrics: metricsV3(o.metrics),
      actions: o.actions || [], events: o.events || [],
      systems: o.systems || [], sysRuns: o.sysRuns || {}, insights: o.insights || {} };
  }

  function load() {
    try { const raw = localStorage.getItem(KEY); return raw ? normalize(JSON.parse(raw)) : defaults(); }
    catch (e) { return defaults(); }
  }
  function save(state) { localStorage.setItem(KEY, JSON.stringify(state)); }
  function persist() { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); }

  function dayRows(state) {
    return Object.keys(state.days).sort().map(k => {
      const e = state.days[k], row = { date: k };
      for (const f of allFields()) { const v = e[f.key]; row[f.key] = Array.isArray(v) ? v.join('|') : (v ?? ''); }
      const d = derived(e, state.settings);
      for (const c of DERIVED) row[c] = d[c] == null ? '' : (typeof d[c] === 'boolean' ? (d[c] ? 1 : 0) : d[c]);
      row.updated = e.updated || '';
      return row;
    });
  }

  function csv(state) {
    const cols = ['date', ...allFields().map(f => f.key), ...DERIVED, 'updated'];
    const q = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    return [cols.join(','), ...dayRows(state).map(r => cols.map(c => q(r[c])).join(','))].join('\n');
  }

  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // Talk to your Apps Script. text/plain avoids the CORS preflight Apps Script can't answer.
  async function call(state, payload) {
    const s = state.settings;
    if (!s.sheetUrl || !s.sheetSecret) throw new Error('Add the Apps Script URL and secret in Settings first.');
    const res = await fetch(s.sheetUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ secret: s.sheetSecret, ...payload }) });
    const j = await res.json();
    if (!j.ok) throw new Error(j.error || 'Request failed');
    return j;
  }
  // Check-ins go to the Sheet as one short line (2027-01-02:done …), so a year of them fits in a cell.
  const sheetProject = ({ checkins, ...p }) => ({ ...p, checkins: Object.keys(checkins || {}).sort().filter(d => checkins[d].s).map(d => `${d}:${checkins[d].s}${checkins[d].late ? '*' : ''}`).join(' ') });
  const sync = async state => (await call(state, { days: dayRows(state), projects: state.projects.map(sheetProject), weekly: state.weekly,
    goals: state.goals.map(({ entries, ...g }) => ({ ...g, entries: entries.length })), regulate: state.regulate,
    ledger: Object.values(state.ledger.misses).sort((a, b) => a.date.localeCompare(b.date)).map(m => ({ date: m.date, miss: m.type, amount: m.amt, owedAt: m.at, setAsideAt: m.setAside, givenAt: m.given, voided: m.void ? 1 : '' })) })).at;
  const notion = state => call(state, { action: 'notion' });
  const todoist = (state, extra) => call(state, { action: 'todoist', query: `(${state.settings.todoistQuery || 'today'}) | overdue | next 14 days`, ...extra });   // + 2 weeks ahead for the timeline
  const tts = (state, text) => call(state, { action: 'tts', text, voice: state.settings.elevenVoice || undefined });
  const voices = state => call(state, { action: 'voices' });
  const jarvis = (state, payload) => call(state, { action: 'jarvis', ...payload });

  // ---------- Device sync (phone ⇄ computer) ----------
  // Settings that belong to one device only: never sent, never overwritten.
  const LOCAL = ['sheetUrl', 'sheetSecret', 'lastSync', 'syncRev', 'syncDirty', 'autoSync', 'voiceName', 'voicePitch', 'voiceRate', 'voicePrep', 'imgUp', 'jarvisBrain', 'ollamaUrl', 'ollamaModel', 'ollamaCtx'];
  const shareable = state => {
    const settings = { ...state.settings }; LOCAL.forEach(k => delete settings[k]);
    const { todoist, ...rest } = state;
    return JSON.stringify({ ...rest, settings });
  };
  const keepLocal = (local, remote) => { LOCAL.forEach(k => { if (k in local.settings) remote.settings[k] = local.settings[k]; }); remote.todoist = local.todoist; return remote; };
  const union = (r = [], l = [], key = 'id') => { const have = new Set(r.map(x => x[key])); return [...r, ...l.filter(x => !have.has(x[key]))]; };
  // Both devices changed things: keep everything from both. Same item edited on both → the shared copy wins,
  // except days, where the most recently edited version of each day wins.
  function merge(local, remote) {
    const m = keepLocal(local, remote);
    for (const k of new Set([...Object.keys(local.days), ...Object.keys(remote.days)])) {
      const a = local.days[k], b = remote.days[k];
      m.days[k] = !b ? a : !a ? b : (a.updated || '') > (b.updated || '') ? a : b;
    }
    m.projects = union(remote.projects, local.projects);
    // Check-ins: keep both devices' days. Same day set on both → the newest entry wins.
    for (const p of m.projects) {
      const l = local.projects.find(x => x.id === p.id), r = remote.projects.find(x => x.id === p.id);
      if (!l || !r) continue;
      const c = { ...(r.checkins || {}) };
      for (const [d, x] of Object.entries(l.checkins || {})) if (!c[d] || (x.at || '') > (c[d].at || '')) c[d] = x;
      p.checkins = c;
    }
    // Metrics: the shared copy wins per metric; a metric only one device has is kept.
    m.metrics = union(remote.metrics, local.metrics, 'key');
    m.actions = union(remote.actions, local.actions);
    const evKey = e => `${e.at}|${e.type}|${e.ref}`, seenEv = new Set((remote.events || []).map(evKey));
    m.events = [...(remote.events || []), ...(local.events || []).filter(e => !seenEv.has(evKey(e)))].sort((a, b) => a.at.localeCompare(b.at)).slice(-2000);
    m.objectives = remote.objectives || local.objectives;
    // Systems: keep both devices' systems; same system on both → the newer edit wins. Runs: per day, the newer entry wins.
    const ls = local.systems || [], rs = remote.systems || [];
    m.systems = [...rs.map(r => { const l = ls.find(x => x.id === r.id); return l && (l.at || '') > (r.at || '') ? l : r; }), ...ls.filter(l => !rs.some(r => r.id === l.id))];
    m.sysRuns = {};
    for (const id of new Set([...Object.keys(local.sysRuns || {}), ...Object.keys(remote.sysRuns || {})])) {
      const a = (local.sysRuns || {})[id] || {}, b = (remote.sysRuns || {})[id] || {}, c = { ...b };
      for (const [d, x] of Object.entries(a)) if (!c[d] || (x.at || '') > (c[d].at || '')) c[d] = x;
      m.sysRuns[id] = c;
    }
    m.insights = { ...(local.insights || {}), ...(remote.insights || {}) };
    m.weekly = union(remote.weekly, local.weekly, 'week');
    m.regulate = union(remote.regulate, local.regulate, 'at');
    m.vision.items = union(remote.vision.items, local.vision.items);
    m.ideal.identities = union(remote.ideal.identities, local.ideal.identities);
    m.ideal.patterns = union(remote.ideal.patterns, local.ideal.patterns);
    m.feed.items = union(remote.feed.items, local.feed.items);
    m.feed.myImages = union(remote.feed.myImages, local.feed.myImages);
    m.ships = union(remote.ships, local.ships);
    m.stronghold = (local.stronghold.at || '') > (remote.stronghold.at || '') ? local.stronghold : remote.stronghold;
    m.newme = (local.newme.at || '') > (remote.newme.at || '') ? local.newme : remote.newme;
    m.unlocked = { ...local.unlocked, ...remote.unlocked };
    // Ledger: keep every miss; where both have one, keep the copy that got further (given > set aside > owed).
    const rank = x => !x ? -1 : x.given ? 3 : x.setAside ? 2 : x.void ? 0 : 1;
    for (const id of new Set([...Object.keys(local.ledger.misses), ...Object.keys(remote.ledger.misses)])) {
      const a = local.ledger.misses[id], b = remote.ledger.misses[id];
      const w = rank(a) > rank(b) ? a : b, o = w === a ? b : a;
      m.ledger.misses[id] = o ? { ...w, told: w.told || o.told || undefined, voidWhy: w.voidWhy || o.voidWhy || undefined } : w;   // "I told him" and a void's why survive either copy
    }
    // Jarvis: the newer copy of the server state wins; the conversation is kept from both.
    const jn = (local.jarvis.at || '') > (remote.jarvis.at || '') ? local.jarvis : remote.jarvis;
    m.jarvis = { ...jn, talk: union(remote.jarvis.talk, local.jarvis.talk, 'at').sort((a, b) => a.at.localeCompare(b.at)).slice(-60) };
    m.coach = (local.coach.at || '') > (remote.coach.at || '') ? local.coach : remote.coach;
    m.library.books = { ...local.library.books, ...remote.library.books };
    return m;
  }
  const pull = state => call(state, { action: 'pull' });
  const push = state => call(state, { action: 'push', base: state.settings.syncRev || '', data: shareable(state) });

  const imgPut = (state, id, data) => call(state, { action: 'imgPut', id, data });
  const imgGet = (state, id) => call(state, { action: 'imgGet', id });
  const imgDel = (state, id) => call(state, { action: 'imgDel', id });
  return { load, save, normalize, persist, csv, download, sync, notion, todoist, tts, voices, jarvis, call, pull, push, merge, keepLocal, imgPut, imgGet, imgDel };
})();

// Your own images, stored on the phone in IndexedDB (they're too big for normal storage).
const ImageStore = (() => {
  let dbp;
  const db = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('jadonos-images', 2);
    r.onupgradeneeded = () => { for (const n of ['img', 'audio']) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  async function run(mode, fn, store = 'img') {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode), req = fn(t.objectStore(store));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
    });
  }
  // Shrink big photos so they load fast and don't fill the phone.
  async function shrink(file, max = 1440) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
  }
  return {
    put: (id, blob) => run('readwrite', s => s.put(blob, id)),
    get: id => run('readonly', s => s.get(id)),
    del: id => run('readwrite', s => s.delete(id)),
    shrink,
    // Premium voice clips, cached so each line is only paid for once.
    getAudio: id => run('readonly', s => s.get(id), 'audio'),
    putAudio: (id, blob) => run('readwrite', s => s.put(blob, id), 'audio'),
  };
})();
