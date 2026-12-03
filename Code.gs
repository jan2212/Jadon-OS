// Paste this into Google Sheets → Extensions → Apps Script. It is NOT served by the app.
// Change SECRET inside Apps Script only. Never put your real secret back into this file on GitHub.
const SECRET = 'CHANGE-ME-to-a-long-random-string';

// ---- Notion (optional). Set these in Apps Script → Project Settings → Script properties: ----
//   NOTION_TOKEN     your Notion integration secret (starts with ntn_ or secret_)
//   NOTION_TASKS_DB  the ID of your tasks database           (optional)
//   NOTION_FEED_DB   the ID of your "Jadon OS Feed" database (optional)
// The token lives here, on Google's servers, never on your phone or GitHub.

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return out({ ok:false, error:'bad json' }); }
  if (body.secret !== SECRET) return out({ ok:false, error:'bad secret' });

  if (body.action === 'notion') {
    try { return out({ ok:true, tasks: notionTasks(), feed: notionFeed() }); }
    catch (err) { return out({ ok:false, error: String(err.message || err) }); }
  }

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

// Tasks: works with most task databases. It finds the title, the first date property,
// and a Status / Done / checkbox property automatically.
function notionTasks() {
  const id = prop('NOTION_TASKS_DB');
  if (!id) return [];
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const doneWords = /^(done|complete|completed|finished|shipped|archived|cancelled|canceled)$/i;
  return queryDb(id).map(p => {
    const P = p.properties;
    const title = findProp(P, x => x.v.type === 'title');
    const date = findProp(P, x => x.v.type === 'date');
    const stat = findProp(P, x => x.v.type === 'status') || findProp(P, x => x.v.type === 'select' && /status|state/i.test(x.k));
    const box = findProp(P, x => x.v.type === 'checkbox' && /done|complete/i.test(x.k));
    const statusName = stat ? ((stat.v.status || stat.v.select || {}).name || '') : '';
    const done = (box && box.v.checkbox) || doneWords.test(statusName);
    const due = date && date.v.date ? date.v.date.start.slice(0, 10) : '';
    return { title: title ? plain(title.v.title) : '(untitled)', due, status: statusName, done, url: p.url };
  })
  .filter(t => !t.done && (!t.due || t.due <= today))       // open, and due today, overdue or undated
  .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'))
  .slice(0, 12);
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
