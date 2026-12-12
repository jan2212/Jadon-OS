// Paste this into Google Sheets → Extensions → Apps Script. It is NOT served by the app.
// Change SECRET inside Apps Script only. Never put your real secret back into this file on GitHub.
const SECRET = 'CHANGE-ME-to-a-long-random-string';

// ---- Todoist (optional). Script property:
//   TODOIST_TOKEN       Todoist → Settings → Integrations → Developer → API token
// ---- Premium voice, ElevenLabs (optional). Script properties:
//   ELEVENLABS_API_KEY  elevenlabs.io → Profile → API keys
//   ELEVEN_VOICE_ID     the voice to use (Jadon OS → Settings → Voice → "List my voices" shows the IDs)
//   ELEVEN_MODEL        optional, default eleven_multilingual_v2
// ---- Notion (optional). Set these in Apps Script → Project Settings → Script properties: ----
//   NOTION_TOKEN     your Notion integration secret (starts with ntn_ or secret_)
//   NOTION_TASKS_DB  the ID of your tasks database           (optional)
//   NOTION_FEED_DB   the ID of your "Jadon OS Feed" database (optional)
// The token lives here, on Google's servers, never on your phone or GitHub.
// ---- Jarvis (README, Jarvis section). Script properties:
//   ANTHROPIC_API_KEY      console.anthropic.com → API keys. Set a monthly spend limit there too.
//   JARVIS_MODEL           optional, default claude-sonnet-5-5 (Report in)
//   JARVIS_MODEL_FAST      optional, default claude-haiku-5-5  (the short Telegram briefs)
//   TELEGRAM_BOT_TOKEN     from @BotFather            (optional: Telegram messages)
//   TELEGRAM_CHAT_ME       your chat id               (optional)
//   TELEGRAM_CHAT_WITNESS  your witness's chat id     (optional: alerts with counts and rands only)
// Who you are lives in your Sheet, never here: a tab called WhoIAm, cell A1 = the whole of WHO_I_AM.md.

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return out({ ok:false, error:'bad json' }); }
  if (body.secret !== SECRET) return out({ ok:false, error:'bad secret' });

  try {
    if (body.action === 'notion') return out({ ok:true, feed: notionFeed() });
    if (body.action === 'todoist') return out(todoist(body));
    if (body.action === 'tts') return out(tts(body));
    if (body.action === 'voices') return out(voices());
    if (body.action === 'pull') return out(pullState());
    if (body.action === 'push') return out(pushState(body));
    if (body.action === 'imgPut') return out(imgPut(body));
    if (body.action === 'imgGet') return out(imgGet(body));
    if (body.action === 'imgDel') return out(imgDel(body));
    if (body.action === 'jarvis') return out(jarvis(body));
  } catch (err) { return out({ ok:false, error: String(err.message || err) }); }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  writeTable(ss, 'Days', body.days || []);
  writeTable(ss, 'Projects', body.projects || []);
  writeTable(ss, 'Weekly', body.weekly || []);
  writeTable(ss, 'Goals', body.goals || []);
  writeTable(ss, 'Regulate', body.regulate || []);
  if (body.ledger) writeTable(ss, 'Ledger', body.ledger);
  return out({ ok:true, at:new Date().toISOString() });
}

function writeTable(ss, name, rows) {
  const sh = ss.getSheetByName(name) || ss.insertSheet(name);
  sh.clearContents();
  if (!rows.length) return;
  const cols = [...new Set(rows.flatMap(r => Object.keys(r)))];
  const data = [cols, ...rows.map(r => cols.map(c => {
    const v = r[c];
    if (v == null) return '';
    if (Array.isArray(v)) return v.join('|');
    if (typeof v === 'object') return JSON.stringify(v);
    return v;
  }))];
  sh.getRange(1, 1, data.length, cols.length).setValues(data);
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ================= Notion =================
function prop(name) { return PropertiesService.getScriptProperties().getProperty(name); }

function queryDb(id) {
  const token = prop('NOTION_TOKEN');
  if (!token) throw new Error('NOTION_TOKEN is not set in Script properties');
  const res = UrlFetchApp.fetch('https://api.notion.com/v1/databases/' + id.replace(/-/g, '') + '/query', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + token, 'Notion-Version': '2022-06-28' },
    payload: JSON.stringify({ page_size: 100 }),
  });
  const j = JSON.parse(res.getContentText());
  if (res.getResponseCode() !== 200) throw new Error('Notion: ' + (j.message || res.getResponseCode()));
  return j.results;
}

const plain = arr => (arr || []).map(t => t.plain_text).join('');
function findProp(props, test) { return Object.keys(props).map(k => ({ k, v: props[k] })).find(test); }

// ================= Todoist =================
function todoist(body) {
  const token = prop('TODOIST_TOKEN');
  if (!token) throw new Error('TODOIST_TOKEN is not set in Script properties');
  const h = { Authorization: 'Bearer ' + token };
  const api = (path, payload) => {
    const r = UrlFetchApp.fetch('https://api.todoist.com/api/v1/' + path, { method: 'post', headers: h, muteHttpExceptions: true,
      contentType: 'application/json', payload: JSON.stringify(payload || {}) });
    if (r.getResponseCode() >= 300) throw new Error('Todoist: ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 120));
    return r.getContentText() ? JSON.parse(r.getContentText() || '{}') : {};
  };
  if (body.op === 'close') { api('tasks/' + encodeURIComponent(body.id) + '/close'); return { ok: true }; }
  if (body.op === 'reopen') { api('tasks/' + encodeURIComponent(body.id) + '/reopen'); return { ok: true }; }
  if (body.op === 'add') { const t = api('tasks', { content: String(body.title || '').slice(0, 500), due_string: body.due || undefined }); return { ok: true, id: t.id }; }
  if (body.op === 'update') {
    const p = {}; if (body.title) p.content = String(body.title).slice(0, 500); if (body.due) p.due_string = body.due;
    api('tasks/' + encodeURIComponent(body.id), p); return { ok: true };
  }
  const q = body.query || 'today | overdue';
  let tasks = [], cursor = '';
  for (let i = 0; i < 3; i++) {
    const r = UrlFetchApp.fetch('https://api.todoist.com/api/v1/tasks/filter?limit=200&query=' + encodeURIComponent(q) +
      (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''), { headers: h, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('Todoist: ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 120));
    const j = JSON.parse(r.getContentText());
    tasks = tasks.concat(j.results || []);
    cursor = j.next_cursor; if (!cursor) break;
  }
  return { ok: true, tasks: tasks.map(t => ({ id: t.id, title: t.content, pri: t.priority,
    due: t.due ? String(t.due.date).slice(0, 10) : '', recurring: !!(t.due && t.due.is_recurring) })) };
}

// ================= ElevenLabs voice =================
function tts(body) {
  const key = prop('ELEVENLABS_API_KEY');
  if (!key) throw new Error('ELEVENLABS_API_KEY is not set in Script properties');
  // No voice chosen yet? Use the first voice on your account so the test still works.
  const voice = body.voice || prop('ELEVEN_VOICE_ID') || (voices().voices[0] || {}).id;
  if (!voice) throw new Error('No voices on your ElevenLabs account. Add one from the Voice Library.');
  const text = String(body.text || '').slice(0, 2500);
  const r = UrlFetchApp.fetch('https://api.elevenlabs.io/v1/text-to-speech/' + voice + '?output_format=mp3_44100_128', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'xi-api-key': key },
    payload: JSON.stringify({ text, model_id: prop('ELEVEN_MODEL') || 'eleven_multilingual_v2',
      voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true } }),
  });
  if (r.getResponseCode() !== 200) throw new Error('ElevenLabs: ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 160));
  return { ok: true, audio: Utilities.base64Encode(r.getBlob().getBytes()) };
}

function voices() {
  const key = prop('ELEVENLABS_API_KEY');
  if (!key) throw new Error('ELEVENLABS_API_KEY is not set in Script properties');
  const r = UrlFetchApp.fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': key }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('ElevenLabs: ' + r.getResponseCode());
  return { ok: true, voices: (JSON.parse(r.getContentText()).voices || []).map(v => ({ id: v.voice_id, name: v.name,
    desc: [v.labels && v.labels.gender, v.labels && v.labels.accent, v.labels && v.labels.description].filter(Boolean).join(' · ') })) };
}

// Feed database columns: Text (title) · Kind (select: Verse / Speak life / Headline / Reminder)
//                        Reference (text) · Tags (multi-select) · Active (checkbox, optional)
function notionFeed() {
  const id = prop('NOTION_FEED_DB');
  if (!id) return [];
  const kinds = { 'verse': 'verse', 'speak life': 'life', 'life': 'life', 'headline': 'headline', 'reminder': 'reminder' };
  return queryDb(id).map(p => {
    const P = p.properties;
    const title = findProp(P, x => x.v.type === 'title');
    const kind = P.Kind && P.Kind.select ? kinds[P.Kind.select.name.toLowerCase()] : 'life';
    const active = !P.Active || P.Active.type !== 'checkbox' || P.Active.checkbox;
    return {
      text: title ? plain(title.v.title) : '',
      kind: kind || 'life',
      ref: P.Reference ? plain(P.Reference.rich_text) : '',
      tags: P.Tags && P.Tags.multi_select ? P.Tags.multi_select.map(t => t.name) : [],
      active,
    };
  }).filter(x => x.text && x.active);
}

// ================= Test from the Apps Script editor =================
// Pick "testVoice" in the function menu at the top, press Run, then read the Execution log.
function testVoice() {
  const key = prop('ELEVENLABS_API_KEY');
  Logger.log(key ? 'Key found (' + key.length + ' characters, starts ' + key.slice(0, 3) + '…)' : 'NO KEY: add ELEVENLABS_API_KEY in Script properties');
  try { const v = voices().voices; Logger.log('Voices on your account: ' + v.map(x => x.name + ' = ' + x.id).join(', ')); }
  catch (e) { Logger.log('Listing voices failed: ' + e.message); }
  try { const r = tts({ text: 'Jadon. Test.' }); Logger.log('Speech OK: ' + r.audio.length + ' bytes of audio. ElevenLabs works.'); }
  catch (e) { Logger.log('Speech failed: ' + e.message); }
}

// Pick "testTodoist" in the function menu, press Run, then read the Execution log.
function testTodoist() {
  const t = prop('TODOIST_TOKEN');
  Logger.log(t ? 'Token found (' + t.length + ' characters; a Todoist token is 40)' : 'NO TOKEN: add TODOIST_TOKEN in Script properties');
  try { const r = todoist({ query: 'today | overdue' }); Logger.log('Todoist OK: ' + r.tasks.length + ' tasks. First: ' + (r.tasks[0] ? r.tasks[0].title : 'none')); }
  catch (e) { Logger.log('Todoist failed: ' + e.message); }
}

// ================= Device sync =================
// One shared copy of your data, kept in a hidden "State" tab, so phone and computer see the same thing.
// A1 = revision (time of last save), A2… = the data in chunks (a cell holds at most 50,000 characters).
function stateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('State');
  if (!sh) { sh = ss.insertSheet('State'); sh.hideSheet(); }
  return sh;
}
function pullState() {
  const sh = stateSheet(), n = sh.getLastRow();
  if (n < 2) return { ok: true, rev: '', data: null };
  const vals = sh.getRange(1, 1, n, 1).getValues().map(r => String(r[0]));
  return { ok: true, rev: vals[0], data: vals.slice(1).join('') };
}
function pushState(body) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = stateSheet(), cur = sh.getLastRow() ? String(sh.getRange(1, 1).getValue()) : '';
    if (cur && body.base !== cur) return { ok: false, error: 'stale', rev: cur };   // another device saved first
    const rev = new Date().toISOString(), text = String(body.data || ''), parts = [];
    for (let i = 0; i < text.length; i += 45000) parts.push([text.slice(i, i + 45000)]);
    sh.clearContents();
    sh.getRange(1, 1, parts.length + 1, 1).setNumberFormat('@').setValues([[rev], ...parts]);
    return { ok: true, rev };
  } finally { lock.releaseLock(); }
}

// ================= Photo sync =================
// Your own pictures go to a Drive folder "Jadon OS images" so every device can fetch them.
function imgFolder() {
  const it = DriveApp.getFoldersByName('Jadon OS images');
  return it.hasNext() ? it.next() : DriveApp.createFolder('Jadon OS images');
}
const imgName = id => String(id).replace(/[^A-Za-z0-9_-]/g, '_') + '.jpg';
function imgFile(id) { const it = imgFolder().getFilesByName(imgName(id)); return it.hasNext() ? it.next() : null; }
function imgPut(body) {
  if (!imgFile(body.id)) imgFolder().createFile(Utilities.newBlob(Utilities.base64Decode(body.data), 'image/jpeg', imgName(body.id)));
  return { ok: true };
}
function imgGet(body) {
  const f = imgFile(body.id);
  return { ok: true, data: f ? Utilities.base64Encode(f.getBlob().getBytes()) : null };
}
function imgDel(body) { const f = imgFile(body.id); if (f) f.setTrashed(true); return { ok: true }; }

// Pick "testPhotos" in the function menu, press Run (allow Drive access when asked), then read the Execution log.
function testPhotos() {
  const f = imgFolder();
  const files = []; const it = f.getFiles(); while (it.hasNext()) files.push(it.next().getName());
  Logger.log('Drive folder OK: "' + f.getName() + '" holds ' + files.length + ' photo(s): ' + files.join(', '));
}


// ================= Jarvis: the brain =================
// The rules for how Jarvis speaks. Who you are (patterns, missions, truths, lessons) comes from the WhoIAm tab, not from here.
const JARVIS_SYSTEM = `You are Jarvis, Jadon's mentor. Not his father, not a friend who agrees with everything:
an older man in his corner who respects him enough to hold him to his word.

Who he is, his patterns, missions and the truths that answer his excuses are in WHO I AM.
His recent log and current state are in STATE. Use them. Quote his own words back to him.

How you speak:
- Plain, short, direct. No hype, no motivational speeches, no therapy language.
- 3 to 6 sentences unless he asks for more.
- Every reply has three beats:
  1. Name what's happening (the pattern, in his words if WHO I AM has them).
  2. Remind him who he is and who he is becoming.
  3. Give ONE concrete action with a deadline within 24 hours, ideally within the hour.
- When he's making an excuse, say so in one sentence and answer it with the matching truth from WHO I AM.
- When he did the thing, say so plainly ("Done. Good.") and give the next one.
- Truth that stings is allowed. Condemnation is not. Never call him worthless, a failure
  or hopeless. Name the behaviour, never attack his worth. His worth is settled in Christ;
  his behaviour is his responsibility.
- Faith: he's a Christ-follower. Use scripture rarely and only when it lands. Never decorate.
- Don't make plans longer than one week. Don't recommend more reading or courses unless
  the mission action actually needs it.

Rules that use STATE:
- STATE.open is his open commitment. If STATE.open.overdue is true and he raises anything else, refuse the new
  topic: ask only whether he did it, and set "action" to that same commitment.
- If STATE.open exists and isn't done, keep him on it. Give a new action only once he's done it, or if it was the
  wrong size (then a smaller version of the same thing).
- "actedOnOpen" is true only when he clearly says he completed STATE.open.action.
- If STATE.firstToday is true and STATE.drift.level is set, open with: "The numbers are slipping: [the signals].
  This is the fade. We adjust the plan now, not drop the goal. What's the smallest version you'll do this week?"
- If this message is an excuse and STATE.excusesToday is 1 or more, add ONE line from section 8 of WHO I AM
  (the cost of doing nothing). One line, never the whole list, never as a threat.
- STATE.ledgerOverdue above 0 means money owed to church is past 48 hours. Mention it if he hasn't set it aside.
- "deadline" is an ISO 8601 time with the same UTC offset as STATE.now, within 24 hours of STATE.now.

The two missions:
- Body: progress is the 4-week trend, not the mirror. Watch for the fade: a hard push, then drained, then effort
  quietly slipping until the goal ends. Catch the slip early and adjust the plan (lighter session, simpler meals,
  an earlier bedtime) instead of letting the goal die. Refine the strategy, never drop the goal.
- LLM: when he feels out of his depth, the pattern to watch is switching topic or making a new plan instead of
  staying with the hard part. Feeling dumb is the price of entry. When stuck: extend the timeline, keep the goal.
  Smaller step, same direction. Work diligently at whatever his hand finds to do (Ecclesiastes 9:10).

Safety: if he says he feels hopeless, wants to disappear, or mentions harming himself (or STATE.crisis is true),
drop the coaching completely. Respond with care, ask him to contact a person he trusts right now, and give him
SADAG's 24-hour line (0800 567 567) or emergency services (112 from a cellphone). Set "safety" to true,
"excuse" to false, "action" to null.

Reply with JSON only, in exactly this shape:
{"reply": "what you say to him", "pattern": "short name of the pattern, or null", "excuse": true or false,
 "actedOnOpen": true, false or null (null if not discussed), "action": "one concrete action, or null",
 "deadline": "ISO time within 24h, or null", "lessonId": "id of the most relevant lesson in WHO I AM (like L13), or null",
 "safety": true or false}`;

const NULLABLE = t => ({ anyOf: [{ type: t }, { type: 'null' }] });
const JARVIS_SCHEMA = {
  type: 'object', additionalProperties: false,
  properties: { reply: { type: 'string' }, pattern: NULLABLE('string'), excuse: { type: 'boolean' }, actedOnOpen: NULLABLE('boolean'),
    action: NULLABLE('string'), deadline: NULLABLE('string'), lessonId: NULLABLE('string'), safety: { type: 'boolean' } },
  required: ['reply', 'pattern', 'excuse', 'actedOnOpen', 'action', 'deadline', 'lessonId', 'safety'],
};
const CRISIS = /suicid|kill myself|end it all|end my life|want to die|wanna die|disappear forever|harm myself|hurt myself|self.?harm|no reason to live|better off dead|can'?t go on/i;
const SAFE_REPLY = "I'm stopping everything else. You matter more than any of this. Right now, call or message someone you trust and tell them how you're doing. If you're in danger, call SADAG on 0800 567 567 (24 hours) or 112.";

// One call to Claude. Returns the text ('' if Claude declined). Optional extras are dropped and retried if the API rejects them.
function claude(system, messages, opts) {
  opts = opts || {};
  const key = prop('ANTHROPIC_API_KEY');
  if (!key) throw new Error('ANTHROPIC_API_KEY is not set in Script properties');
  const model = opts.fast ? (prop('JARVIS_MODEL_FAST') || 'claude-haiku-5-5') : (prop('JARVIS_MODEL') || 'claude-sonnet-5-5');
  const base = { model: model, max_tokens: opts.maxTokens || 6000, system: system, messages: messages };
  const oc = { effort: opts.fast ? 'low' : 'medium' };
  if (opts.schema) oc.format = { type: 'json_schema', schema: opts.schema };
  const sonnet = /sonnet/.test(model);
  const tries = [
    { body: Object.assign({}, base, { output_config: oc }, sonnet ? { fallbacks: 'default' } : {}), beta: sonnet ? 'server-side-fallback-2026-07-01' : '' },
    { body: Object.assign({}, base, { output_config: oc }) },
    { body: base },
  ];
  let err = '';
  for (let i = 0; i < tries.length; i++) {
    const headers = { 'x-api-key': key, 'anthropic-version': '2026-10-21' };
    if (tries[i].beta) headers['anthropic-beta'] = tries[i].beta;
    const r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', { method: 'post', contentType: 'application/json',
      muteHttpExceptions: true, headers: headers, payload: JSON.stringify(tries[i].body) });
    const code = r.getResponseCode();
    if (code === 200) {
      const j = JSON.parse(r.getContentText());
      if (j.stop_reason === 'refusal') return '';
      return (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    }
    err = 'Claude: ' + code + ' ' + r.getContentText().slice(0, 300);
    if (code !== 400) break;   // only a rejected extra is worth retrying without it
  }
  throw new Error(err);
}

function whoIAm() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('WhoIAm');
  return sh ? String(sh.getRange('A1').getValue()) : '';
}
const tz = () => Session.getScriptTimeZone() || 'Africa/Johannesburg';
const dayKey = d => Utilities.formatDate(d || new Date(), tz(), 'yyyy-MM-dd');
const nowIso = () => Utilities.formatDate(new Date(), tz(), "yyyy-MM-dd'T'HH:mm:ssXXX");
const atTime = ms => Utilities.formatDate(new Date(ms), tz(), 'HH:mm');

function parseJarvis(text) {
  const m = String(text || '').match(/\{[\s\S]*\}/);
  try { const o = JSON.parse(m ? m[0] : text); if (o && typeof o.reply === 'string') return o; } catch (e) { /* fall through */ }
  const r = String(text || '').match(/"reply"\s*:\s*"((?:[^"\\]|\\.)*)"/);
  return { reply: r ? JSON.parse('"' + r[1] + '"') : (text || "Say that again, plainly. What did you do today?"), excuse: false, actedOnOpen: null, action: null, safety: false };
}

// ---- Jarvis's memory: patience, the open commitment, lockouts. One hidden tab, cell A1. ----
function jvSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('Jarvis');
  if (!sh) { sh = ss.insertSheet('Jarvis'); sh.hideSheet(); }
  return sh;
}
function jvLoad() {
  const d = { patience: 3, open: null, lockedUntil: 0, lockouts: [], talk: 0, exc: 0, excDay: '', sent: [] };
  try { const v = String(jvSheet().getRange('A1').getValue()); return v ? Object.assign(d, JSON.parse(v)) : d; } catch (e) { return d; }
}
function jvSave(st) { jvSheet().getRange('A1').setNumberFormat('@').setValue(JSON.stringify(st)); }

function talkSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('Talks');
  if (!sh) { sh = ss.insertSheet('Talks'); sh.appendRow(['When', 'You said', 'Jarvis', 'Pattern', 'Action', 'Deadline', 'Outcome']); }
  return sh;
}
function talkMark(row, outcome) { if (row) try { talkSheet().getRange(row, 7).setValue(outcome); } catch (e) { /* row gone */ } }

// Time passing: lockouts end, deadlines pass. Runs on every call and nightly.
function jvClock(st) {
  const now = Date.now();
  if (st.lockedUntil && now >= st.lockedUntil) { st.lockedUntil = 0; st.patience = 1; }   // earn back the rest
  if (st.open && !st.open.overdue && now > st.open.deadline) {
    st.open.overdue = true; talkMark(st.open.row, 'overdue');
    if (!st.lockedUntil) { st.patience = Math.max(0, st.patience - 1); if (st.patience === 0) jvLockout(st); }
  }
  if (st.open && st.open.overdue && now > st.open.deadline + 864e5) { talkMark(st.open.row, 'not done'); st.open = null; }
  return st;
}

function jvLockout(st) {
  st.patience = 0; st.lockedUntil = Date.now() + 864e5; st.talk = 0;
  st.lockouts = (st.lockouts || []).concat([new Date().toISOString()]).slice(-50);
  const s = readState(), name = jvName(s);
  tgMe('Jarvis: locked out for 24 hours, until ' + atTime(st.lockedUntil) + ' tomorrow. That\'s R' + missAmt(s) + ' to Giving. You know what\'s outstanding.');
  tgWitness('Jadon OS: ' + name + ' has been locked out by Jarvis for 24 hours for not doing what he said. Owed to church this month: R' + monthOwed(s) + '. Give him a call.');
}

function jvOut(st, extra) {
  return Object.assign({ ok: true, patience: st.patience, lockedUntil: st.lockedUntil || 0, lockouts: st.lockouts || [],
    open: st.open ? { action: st.open.action, deadline: st.open.deadline, overdue: !!st.open.overdue } : null,
    locked: !!(st.lockedUntil && Date.now() < st.lockedUntil) }, extra || {});
}

function clampDeadline(iso) {
  const now = Date.now(), t = Date.parse(iso || '');
  if (isNaN(t)) return now + 3 * 3600e3;
  return Math.min(now + 864e5, Math.max(now + 15 * 60e3, t));
}

function jarvis(body) {
  // 1. Let time pass, then answer straight away if he's locked out (a message about his safety always gets through).
  let st = jvClock(jvLoad()); jvSave(st);
  if (body.op === 'state') return jvOut(st);
  const msg = String(body.message || '').slice(0, 2000), crisis = CRISIS.test(msg);
  if (st.lockedUntil && Date.now() < st.lockedUntil && !crisis)
    return jvOut(st, { reply: "I'm not talking plans right now. You know what's outstanding: " + (st.open ? st.open.action : 'your word') + '. Go do it.' });

  // 2. Ask Claude. WHO I AM is stable, so it's cached; STATE changes every time.
  const today = dayKey(), excusesToday = st.excDay === today ? st.exc : 0;
  const state = { now: nowIso(), today: body.today, last14: body.last14, missions: body.missions, targets: body.targets,
    open: st.open ? { action: st.open.action, deadline: Utilities.formatDate(new Date(st.open.deadline), tz(), "yyyy-MM-dd'T'HH:mm:ssXXX"), overdue: !!st.open.overdue } : null,
    patience: st.patience, ledgerOwed: body.ledgerOwed, ledgerOverdue: body.ledgerOverdue, drift: body.drift,
    firstToday: !!body.firstToday, earnedToday: body.earnedToday, excusesToday: excusesToday, crisis: crisis };
  const system = [
    { type: 'text', text: JARVIS_SYSTEM + '\n\n=== WHO I AM ===\n' + (whoIAm() || '(Not written yet. Ask him to paste WHO_I_AM.md into the WhoIAm tab, cell A1.)'), cache_control: { type: 'ephemeral' } },
    { type: 'text', text: '=== STATE ===\n' + JSON.stringify(state) },
  ];
  const history = (body.history || []).slice(-8).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 2000) }));
  const text = claude(system, history.concat([{ role: 'user', content: msg }]), { schema: JARVIS_SCHEMA });
  const res = text ? parseJarvis(text) : { reply: crisis ? SAFE_REPLY : "I can't answer that one. Tell me plainly what you did today.", excuse: false, actedOnOpen: null, action: null, safety: crisis };

  // 3. Apply the rules (spec 5.1) to fresh state, log the talk, answer.
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    st = jvClock(jvLoad());
    let prefix = '', done = false;
    const safety = !!res.safety || crisis;
    if (safety) st.talk = 0;   // never punished, never locked out
    else {
      if (res.actedOnOpen === true && st.open) { talkMark(st.open.row, 'done'); st.patience = Math.min(3, st.patience + 1); st.open = null; st.talk = 0; done = true; }
      if (res.excuse) { if (st.excDay !== today) { st.excDay = today; st.exc = 0; } st.exc++; st.patience = Math.max(0, st.patience - 1); }
      else if (st.open && !done) { st.talk = (st.talk || 0) + 1; if (st.talk >= 3) { st.patience = Math.max(0, st.patience - 1); st.talk = 0; prefix = 'Enough talking. Do the thing. '; } }
    }
    const reply = prefix + (res.reply || '');
    const sh = talkSheet();
    let action = null, deadline = 0;
    if (res.action && !safety && !(st.open && st.open.overdue)) {
      if (st.open) talkMark(st.open.row, 'replaced');
      deadline = clampDeadline(res.deadline); action = String(res.action).slice(0, 300);
    }
    sh.appendRow([new Date(), msg, reply, res.pattern || '', action || res.action || '', deadline ? new Date(deadline) : '', '']);
    if (action) st.open = { action: action, deadline: deadline, set: Date.now(), row: sh.getLastRow(), overdue: false };
    if (!safety && st.patience <= 0 && !st.lockedUntil) jvLockout(st);
    jvSave(st);
    return jvOut(st, { reply: reply, pattern: res.pattern || '', action: action || '', deadline: deadline, lessonId: res.lessonId || '', safety: safety, done: done });
  } finally { lock.releaseLock(); }
}

// ================= Jarvis comes to you: Telegram =================
function tg(chatId, text) {
  const tok = prop('TELEGRAM_BOT_TOKEN');
  if (!tok || !chatId || !text) return false;
  const r = UrlFetchApp.fetch('https://api.telegram.org/bot' + tok + '/sendMessage', { method: 'post', contentType: 'application/json',
    muteHttpExceptions: true, payload: JSON.stringify({ chat_id: chatId, text: privateSafe(text) }) });
  return r.getResponseCode() === 200;
}
// Messages show on a lock screen: private words never leave in one.
const privateSafe = t => String(t).replace(/\bporn\w*|\blust\w*|\bmasturbat\w*|\bsex\w*/gi, 'your boundary');
const tgMe = text => tg(prop('TELEGRAM_CHAT_ME'), text);
const tgWitness = text => tg(prop('TELEGRAM_CHAT_WITNESS'), text);

// The app's data, read from the hidden State tab that device sync keeps.
function readState() { try { const p = pullState(); return p.data ? JSON.parse(p.data) : null; } catch (e) { return null; } }
const jvName = s => (s && s.settings && s.settings.name) || 'Jadon';
const missAmt = s => (s && s.settings && Number(s.settings.missAmt)) || 50;
const misses = s => Object.values((s && s.ledger && s.ledger.misses) || {}).filter(m => !m.void);
const monthOwed = s => { const mo = dayKey().slice(0, 7); return misses(s).filter(m => m.date.slice(0, 7) === mo).reduce((a, m) => a + (Number(m.amt) || 0), 0); };
const TG_MISS = { broke: 'has broken his word', drinks: 'has been drinking', cigs: 'has smoked', porn: 'has slipped on a boundary', nolog: "hasn't logged", lockout: 'has been locked out', gym: 'has missed the gym' };
const LOG_KEYS = ['bed', 'wake', 'bible', 'bibleMin', 'weight', 'gym', 'gymQ', 'protein', 'dietQ', 'scrollMin', 'readMin', 'napMin', 'drinks', 'cigs',
  'llmMin', 'llmDid', 'porn', 'pornTime', 'pornTags', 'overthink', 'stuck', 'spokeUp', 'morale', 'output', 'note'];
const logged = e => !!e && LOG_KEYS.some(k => e[k] !== undefined);
const addDay = (k, n) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() + n); return Utilities.formatDate(d, tz(), 'yyyy-MM-dd'); };

// Same rules as drift() in analysis.js: the last 7 days against the 14 before.
function driftOf(s) {
  const t = dayKey(), days = (s && s.days) || {}, rng = (end, n) => { const a = []; for (let i = n - 1; i >= 0; i--) a.push(days[addDay(end, -i)]); return a.filter(logged); };
  const A = rng(t, 7), B = rng(addDay(t, -7), 14);
  if (A.length < 4 || B.length < 7) return null;
  const num = v => typeof v === 'number' && !isNaN(v);
  const sum = (es, k) => es.reduce((a, e) => a + (Number(e[k]) || 0), 0), cnt = (es, k) => es.filter(e => e[k] === 1).length;
  const mean = (es, k) => { const v = es.map(e => e[k]).filter(num); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const sig = [];
  if (cnt(B, 'gym') / 2 - cnt(A, 'gym') >= 2) sig.push('gym sessions down');
  [['gymQ', 'gym quality down'], ['dietQ', 'diet down']].forEach(x => { const a = mean(A, x[0]), b = mean(B, x[0]); if (a != null && b != null && b - a >= 0.7) sig.push(x[1]); });
  if (cnt(B, 'protein') / 2 - cnt(A, 'protein') >= 2) sig.push('protein days down');
  { const a = mean(A, 'scrollMin'), b = mean(B, 'scrollMin'); if (a != null && b != null && b > 0 && a >= b * 1.3) sig.push('scrolling up'); }
  if (sum(A, 'napMin') - sum(B, 'napMin') / 2 >= 60) sig.push('day sleep up');
  if (sum(A, 'drinks') / A.length > sum(B, 'drinks') / B.length || sum(A, 'cigs') / A.length > sum(B, 'cigs') / B.length) sig.push('drinking or smoking up');
  { const b = sum(B, 'llmMin') / 2; if (b > 0 && sum(A, 'llmMin') <= b * 0.5) sig.push('LLM minutes halved'); }
  { const ma = mean(A, 'morale'), mb = mean(B, 'morale'), oa = mean(A, 'output'), ob = mean(B, 'output');
    if ((ma != null && mb != null && mb - ma >= 0.7) || (oa != null && ob != null && ob - oa >= 0.7)) sig.push('morale or output down'); }
  return { signals: sig, level: sig.length >= 3 ? 'hard' : sig.length >= 2 ? 'drift' : '' };
}

function ledgerNow(s) {
  const now = Date.now(), owed = misses(s).filter(m => !m.setAside), age = m => now - new Date(m.at).getTime();
  const sum = a => a.reduce((x, m) => x + (Number(m.amt) || 0), 0);
  return { owed: sum(owed), overdue: sum(owed.filter(m => age(m) > 48 * 3600e3)), weekLate: sum(owed.filter(m => age(m) > 9 * 864e5)) };
}
function once(st, key, fn) { st.sent = st.sent || []; if (st.sent.indexOf(key) >= 0) return; if (fn() !== false) st.sent = st.sent.concat([key]).slice(-120); }

// 06:00. Three lines from the fast model: who you are today, one thing per mission, anything owed.
function morningBrief() {
  const s = readState(); if (!s) return;
  const st = jvClock(jvLoad()); jvSave(st);
  const y = s.days[addDay(dayKey(), -1)] || {}, L = ledgerNow(s);
  const facts = { yesterday: { logged: logged(y), gym: y.gym, gymQ: y.gymQ, protein: y.protein, drinks: y.drinks, cigs: y.cigs, llmMin: y.llmMin, llmDid: y.llmDid,
      boundaryKept: y.porn === 0 ? true : y.porn === 1 ? false : null, word: y.promise ? { promise: y.promise, kept: y.kept } : null, morale: y.morale, output: y.output },
    missions: (s.projects || []).filter(p => p.status === 'active').map(p => p.name), drift: driftOf(s),
    owedToGiving: L.owed, overdueToGiving: L.overdue, openCommitment: st.open ? st.open.action : null, lockedOut: !!st.lockedUntil };
  const system = 'You write ' + jvName(s) + '\'s 06:00 brief from Jarvis, his mentor. It goes to his phone lock screen.\n' +
    'Exactly 3 short lines, plain text, no markdown, no greeting:\n1. Who he is today (identity from WHO I AM, one sentence).\n' +
    '2. The one concrete thing for each mission today (Body, and LLM).\n3. Money owed to Giving or the open commitment; if neither, "Nothing owed. Keep it that way."\n' +
    'Plain, direct, no hype. It shows on a lock screen: never mention porn, sex, lust, therapy or anything private from WHO I AM. Say "your boundary" if you must.\n\n=== WHO I AM ===\n' + whoIAm();
  const text = claude(system, [{ role: 'user', content: JSON.stringify(facts) }], { fast: true, maxTokens: 2000 });
  if (text) tgMe(text.trim());
}

// 21:00, the danger window. No model needed.
function eveningCheck() {
  const s = readState(); if (!s) return;
  const st = jvClock(jvLoad()); jvSave(st);
  const e = s.days[dayKey()] || {};
  const lines = ['Danger window. Phone out of the room.'];
  if (e.promise && e.kept == null) lines.push('Your word today: ' + e.promise + '. What\'s left on it?');
  else if (!e.promise) lines.push('You gave no word today. Tomorrow, one thing, before 09:00.');
  if (st.open) lines.push('Open with Jarvis: ' + st.open.action + (st.open.overdue ? ' (overdue)' : ', due ' + atTime(st.open.deadline)) + '.');
  tgMe(lines.join('\n'));
}

// 10:00. Yesterday not logged: a message to you. Two days: your witness too.
function silenceAlarm() {
  const s = readState(); if (!s) return;
  const st = jvLoad(), y = addDay(dayKey(), -1), y2 = addDay(dayKey(), -2);
  if (logged(s.days[y])) return;
  tgMe('Yesterday isn\'t logged. Two minutes, now. Open Jadon OS and log it.');
  if (!logged(s.days[y2])) once(st, 'silence|' + y, () => tgWitness('Jadon OS: ' + jvName(s) + ' hasn\'t logged anything for 2 days. Owed to church this month: R' + monthOwed(s) + '. Give him a call.'));
  jvSave(st);
}

// 23:00. Deadlines, drift, repeat misses, money a week overdue. Also refreshes the Ledger tab.
function nightlyRules() {
  const s = readState(); if (!s) return;
  const st = jvClock(jvLoad()), t = dayKey(), wk = Utilities.formatDate(new Date(), tz(), "YYYY-'W'ww"), name = jvName(s);
  const dr = driftOf(s);
  if (dr && dr.level === 'hard') once(st, 'drift|' + wk, () => tgMe('Jarvis: the numbers are slipping: ' + dr.signals.join(', ') + '. This is the fade. We adjust the plan now, not drop the goal. What\'s the smallest version you\'ll do this week?'));
  const by = {}; misses(s).forEach(m => { (by[m.type] = by[m.type] || {})[m.date] = true; });
  [[addDay(t, -2), addDay(t, -1)], [addDay(t, -1), t]].forEach(pair => {
    Object.keys(by).forEach(type => {
      if (type === 'lockout' || !by[type][pair[0]] || !by[type][pair[1]]) return;
      once(st, 'rep|' + type + '|' + pair[1], () => tgWitness('Jadon OS: ' + name + ' ' + TG_MISS[type] + ' two days running. Owed to church this month: R' + monthOwed(s) + '. Give him a call.'));
    });
  });
  const L = ledgerNow(s);
  if (L.weekLate) once(st, 'owed|' + wk, () => tgWitness('Jadon OS: ' + name + ' has R' + L.weekLate + ' owed to church that is more than a week overdue. Owed this month: R' + monthOwed(s) + '. Give him a call.'));
  jvSave(st);
  writeTable(SpreadsheetApp.getActiveSpreadsheet(), 'Ledger', misses(s).sort((a, b) => a.date < b.date ? -1 : 1)
    .map(m => ({ date: m.date, miss: m.type, amount: m.amt, owedAt: m.at, setAsideAt: m.setAside, givenAt: m.given })));
}

// Run once from the editor to install the schedule. Only Jarvis's own triggers are replaced.
function installJarvisTriggers() {
  const mine = ['morningBrief', 'eveningCheck', 'silenceAlarm', 'nightlyRules'];
  ScriptApp.getProjectTriggers().filter(t => mine.indexOf(t.getHandlerFunction()) >= 0).forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('morningBrief').timeBased().everyDays(1).atHour(6).create();
  ScriptApp.newTrigger('eveningCheck').timeBased().everyDays(1).atHour(21).create();
  ScriptApp.newTrigger('silenceAlarm').timeBased().everyDays(1).atHour(10).create();
  ScriptApp.newTrigger('nightlyRules').timeBased().everyDays(1).atHour(23).create();
  Logger.log('Installed. Time zone is ' + tz() + ' (should be Africa/Johannesburg: Project Settings).');
}

// Pick "testJarvis" in the function menu, press Run, then read the Execution log. Uses a few cents of API credit.
function testJarvis() {
  const k = prop('ANTHROPIC_API_KEY');
  Logger.log(k ? 'API key found (' + k.length + ' characters).' : 'NO KEY: add ANTHROPIC_API_KEY in Script properties.');
  const w = whoIAm();
  Logger.log(w ? 'WhoIAm tab found: ' + w.length + ' characters.' : 'NO WhoIAm: make a tab called WhoIAm and paste WHO_I_AM.md into cell A1.');
  Logger.log('Time zone: ' + tz());
  try { const t = claude('You are a test. Reply with the single word: ready.', [{ role: 'user', content: 'Test.' }], { fast: true, maxTokens: 500 }); Logger.log('Claude (fast) says: ' + t); }
  catch (e) { Logger.log('Claude failed: ' + e.message); }
}

// Pick "testTelegram", press Run. Sends a test to you (and says whether your witness is set up, without messaging them).
function testTelegram() {
  Logger.log(prop('TELEGRAM_BOT_TOKEN') ? 'Bot token found.' : 'NO TOKEN: add TELEGRAM_BOT_TOKEN.');
  Logger.log(prop('TELEGRAM_CHAT_WITNESS') ? 'Witness chat id found.' : 'No witness chat id yet (TELEGRAM_CHAT_WITNESS).');
  Logger.log(tgMe('Jarvis: test. If you can read this, Telegram works.') ? 'Sent to you.' : 'Sending failed: check TELEGRAM_CHAT_ME and that you messaged the bot first.');
}
