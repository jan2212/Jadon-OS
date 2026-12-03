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
  } catch (err) { return out({ ok:false, error: String(err.message || err) }); }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  writeTable(ss, 'Days', body.days || []);
  writeTable(ss, 'Projects', body.projects || []);
  writeTable(ss, 'Weekly', body.weekly || []);
  writeTable(ss, 'Goals', body.goals || []);
  writeTable(ss, 'Regulate', body.regulate || []);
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
