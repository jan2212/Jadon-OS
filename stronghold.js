// stronghold.js: breaking the stronghold of perfection (2 Corinthians 10:5).
// It breaks the way it was built: one thought and one action at a time, replaced with truth, every day.
//   Today   = the practice: morning (declare, one truth, one imperfect action, pray), the interrupt during the day,
//             the evening review, the Sunday check.
//   Truths  = every lie answered by Scripture, the root, what "perfect" means, voices from the church.
//   Cycle   = the chain, link by link, and which links you broke this week. Your own map is read from your document.
//   Document = your own written stronghold document. It lives in your data (this device + your Sheet), never in this
//             public code, because it's personal.

let shSeg = 'today';    // 'today' | 'truths' | 'cycle' | 'doc' | 'catch'
let shCur = null;       // index of today's interrupt being worked through
let shTick = null;
let shDocEdit = false, shEveEdit = false;

const SH_VERSE = ['We demolish arguments and every presumption set up against the knowledge of God; and we take captive every thought to make it obedient to Christ.', '2 Corinthians 10:5'];
const SH_LIE = 'I have to be perfect before I act. If I\'m not the best, I\'m not good enough. If I\'m not good enough, people will see it.';

// Lie / Truth (Berean Standard Bible)
const SH_TRUTHS = [
  { lie: 'I have to be perfect before I act.', v: 'Abraham went without knowing where he was going.', ref: 'Hebrews 11:8', note: 'Faith moves before it\'s certain.' },
  { lie: 'It\'s not ready yet.', v: 'He who watches the wind will fail to sow, and he who observes the clouds will fail to reap.', ref: 'Ecclesiastes 11:4' },
  { lie: 'Small and imperfect isn\'t worth doing.', v: 'For who has despised the day of small things?', ref: 'Zechariah 4:10' },
  { lie: 'If I\'m weak, I\'m disqualified.', v: 'My grace is sufficient for you, for My power is perfected in weakness.', ref: '2 Corinthians 12:9' },
  { lie: 'People\'s opinion of me decides my worth.', v: 'Am I now seeking the approval of men, or of God?', ref: 'Galatians 1:10' },
  { lie: 'I need to judge myself harder.', v: 'In fact, I do not even judge myself… It is the Lord who judges me.', ref: '1 Corinthians 4:3–4' },
  { lie: 'I\'m on trial every day.', v: 'There is now no condemnation for those who are in Christ Jesus.', ref: 'Romans 8:1' },
  { lie: 'I\'m flawed, so God made a mistake.', v: 'I praise You, for I am fearfully and wonderfully made.', ref: 'Psalm 139:14' },
  { lie: 'Fear keeps me safe.', v: 'For God has not given us a spirit of fear, but of power, love, and self-control.', ref: '2 Timothy 1:7' },
  { lie: 'I can\'t stop this.', v: 'God is faithful; He will not let you be tempted beyond what you can bear.', ref: '1 Corinthians 10:13' },
  { lie: 'I\'m afraid, so holding back is wise.', v: 'So I was afraid and went out and hid your talent in the ground… You wicked, lazy servant!', ref: 'Matthew 25:25–26', note: 'Fear-driven inaction is not caution. It is burying what God gave me.' },
  { lie: 'I\'ll be loved once I\'m perfect.', v: 'There is no fear in love, but perfect love drives out fear.', ref: '1 John 4:18', note: 'God\'s love comes first.' },
];

// The interrupt: what the stronghold is doing right now → the truths that answer it.
const SH_KINDS = [
  ['delay', 'Delaying', 'It\'s not ready yet. After more research. Tomorrow.', [1, 0, 2]],
  ['compare', 'Comparing', 'They\'re ahead, I\'m behind. What will they think?', [4, 7]],
  ['freeze', 'Freezing', 'Afraid to start, send, ask or be seen.', [10, 8, 3]],
  ['counterfeit', 'Reaching for the counterfeit', 'The feeling without the risk.', [9]],
  ['spiral', 'Beating myself up', 'Furious at myself for not being better.', [6, 5]],
];
const SH_ESCAPE = ['Stand up.', 'Leave the room.', 'Twenty push-ups.', 'Pray the verse.', 'Don\'t negotiate with it.'];

const SH_DECL = [
  'In the name of Jesus, I renounce the lie of perfection.',
  'I am not on trial. The verdict is in. There is no condemnation for me in Christ Jesus.',
  'I am fearfully and wonderfully made. God did not make a mistake when He made me.',
  'People are not my judge. The Lord is my judge, and He is for me.',
  'I will not watch the wind. I will sow today.',
  'I do not despise the day of small things. I will take the next step without seeing the whole road, like Abraham.',
  'God has not given me a spirit of fear, but of power, love and self-control.',
  'His grace is enough. His power is made perfect in my weakness.',
  'Today I will act before I feel ready. I will create value for someone with what I have right now.',
  'This is the season of trying. The season of faith. The season of good enough.',
  'Amen.',
];
const SH_PRAYER = 'Lord, You are big and people are small. The verdict is in. I work from Your approval today, not for theirs.';

const SH_ROOT = [
  ['Fear of man', 'People became bigger than God. Their opinion, their judgement, their rejection became the thing I served.', 'The fear of man is a snare, but whoever trusts in the LORD is set securely on high.', 'Proverbs 29:25'],
  ['Pride wearing the mask of humility', 'Being furious at myself for being imperfect looks like high standards. It is actually refusing to accept that I\'m human. Francis de Sales taught that anger at our own imperfections comes from hidden pride.'],
  ['Trying to earn the verdict', 'Living as if I\'m on trial every day, needing to perform to be declared acceptable.', 'Are you so foolish? After starting in the Spirit, are you now finishing in the flesh?', 'Galatians 3:3'],
];
const SH_VOICES = [
  ['Francis de Sales', '1567–1622', 'Have patience with all things, but chiefly have patience with yourself. Do not lose courage in considering your own imperfections but instantly set about remedying them. Every day begin the task anew.'],
  ['Thérèse of Lisieux', '1873–1897', 'She could never climb the staircase to holiness on her own strength. Jesus\'s arms were the elevator. Her smallness stopped being an obstacle and became the way: ordinary things done with great love, no performance needed.'],
  ['Tim Keller', 'The Freedom of Self-Forgetfulness', 'Only in the gospel do you get the verdict before the performance. Gospel humility isn\'t thinking less of yourself. It\'s thinking of yourself less.'],
  ['Ed Welch', 'When People Are Big and God Is Small', 'When we fear people, they have grown too big in our lives and God too small. The goal: need people less, love people more.'],
  ['Ignatius of Loyola', 'Rules for the Discernment of Spirits', 'The enemy uses discouragement and impossible standards to stall a soul that is moving toward God. Discouragement is not from God.'],
];
const SH_SHIP = [
  ['Change the question.', 'Stop asking "Is it the best?" Ask "Is it faithful, honest and finished?"'],
  ['Ship weekly.', 'One real thing, in front of one real person, every week. Done before ready.'],
  ['Use the 10-minute rule.', 'Procrastinating? Commit to 10 minutes of the actual task. Starting is the hardest part.'],
  ['Show up.', 'Presence beats a perfect performance. Showing up imperfectly is faithfulness.'],
  ['Count shipped, not planned.', 'The scoreboard is what went out the door.'],
];
const SH_WEEKQ = [['shipped', 'What did I ship this week, imperfectly?'], ['fear', 'Where did fear of man make a decision for me?'],
  ['win', 'One win to thank God for.'], ['courage', 'One act of courage for next week.']];

// The chain, and what breaks each link.
const SH_CYCLE = ['Perfection', 'Fear of being seen as not enough', 'Avoidance', 'The counterfeit', 'Shame', '"See, I\'m not good enough"'];
const SH_BREAKERS = ['The morning declaration', 'One truth, read three times', 'One imperfect action, kept', 'The interrupt: caught and moved', 'The evening review: no condemnation', 'The Sunday check'];

// ---------- helpers ----------
const shAmDone = e => !!(e && e.shDecl && (e.shRead || 0) >= 3 && e.promise && e.shPray);
const shTruthIdx = k => { const e = state.days[k]; return e && e.shTruth != null ? e.shTruth : hash(k + 'stronghold') % SH_TRUTHS.length; };
const shEar = r => r.replace(/^1 /, 'First ').replace(/^2 /, 'Second ').replace(/(\d+):(\d+)–(\d+)/, '$1, verses $2 to $3').replace(/(\d+):(\d+)/, '$1, verse $2');
const shFmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const shTime = iso => new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
const shDoc = () => (state.stronghold && state.stronghold.doc) || '';

function shWeek(wk) {
  const t = today(), end = addDays(wk, 6) < t ? addDays(wk, 6) : t, ks = [];
  for (let d = wk; d <= end; d = addDays(d, 1)) ks.push(d);
  const es = ks.map(k => state.days[k] || {}), ints = es.flatMap(e => e.shInt || []);
  const ship = shipOf(wk);
  return { days: ks.length, need: Math.max(1, Math.round(ks.length * 5 / 7)),
    declared: es.filter(shAmDone).length, truths: es.filter(e => (e.shRead || 0) >= 3).length,
    kept: es.filter(e => e.kept === 1).length, judged: es.filter(e => e.kept != null).length,
    caught: ints.length, moved: ints.filter(x => x.moved === 1).length, reviews: es.filter(e => e.shEve).length,
    ship: !!(ship && ship.shipped), weekly: es.some(e => e.shWk) };
}
function shLinks(w) {
  return [
    [w.declared >= w.need, `${w.declared}/${w.days} days declared`],
    [w.truths >= w.need, `${w.truths} truth${w.truths === 1 ? '' : 's'} taken in`],
    [w.kept >= w.need, `${w.kept} promise${w.kept === 1 ? '' : 's'} kept${w.ship ? ' · shipped' : ''}`],
    [w.moved >= 1 && w.moved * 2 >= w.caught, `${w.caught} caught · ${w.moved} moved`],
    [w.reviews >= w.need, `${w.reviews} review${w.reviews === 1 ? '' : 's'}`],
    [w.weekly, w.weekly ? 'Done' : 'Sunday'],
  ];
}
function shStreak() {
  let k = today(), n = 0;
  if (!shAmDone(state.days[k])) k = addDays(k, -1);
  while (shAmDone(state.days[k])) { n++; k = addDays(k, -1); }
  return n;
}

// ---------- your document: a small Markdown reader ----------
const mdInline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*\w])\*(?!\s)(.+?)\*(?!\w)/g, '$1<em>$2</em>');
const mdCells = l => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
const mdSep = l => /^\s*\|?\s*:?-{3,}/.test(l);
function mdRender(md) {
  const L = md.replace(/\r/g, '').split('\n'), out = [];
  let i = 0;
  const take = test => { const a = []; while (i < L.length && test(L[i])) a.push(L[i++]); return a; };
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{1,4})\s+(.*)/))) { i++; if (m[1].length > 1) out.push(`<h${m[1].length + 1}>${mdInline(m[2])}</h${m[1].length + 1}>`); continue; }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) { i++; out.push('<hr>'); continue; }
    if (/^\s*>/.test(l)) { const q = take(x => /^\s*>/.test(x)).map(x => x.replace(/^\s*>\s?/, ''));
      out.push(`<blockquote>${q.join('\n').split(/\n\s*\n/).map(p => `<p>${mdInline(p.replace(/\n/g, ' '))}</p>`).join('')}</blockquote>`); continue; }
    if (/^\s*\|/.test(l)) { const rows = take(x => /^\s*\|/.test(x)).filter(x => !mdSep(x)).map(mdCells);
      out.push(`<div class="mdtable"><table><thead><tr>${rows[0].map(c => `<th>${mdInline(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map(c => `<td>${mdInline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`); continue; }
    if (/^\s*[-*]\s+/.test(l)) { out.push(`<ul>${take(x => /^\s*[-*]\s+/.test(x)).map(x => `<li>${mdInline(x.replace(/^\s*[-*]\s+/, ''))}</li>`).join('')}</ul>`); continue; }
    if (/^\s*\d+\.\s+/.test(l)) { out.push(`<ol>${take(x => /^\s*\d+\.\s+/.test(x)).map(x => `<li>${mdInline(x.replace(/^\s*\d+\.\s+/, ''))}</li>`).join('')}</ol>`); continue; }
    out.push(`<p>${mdInline(take(x => x.trim() && !/^(#{1,4}\s|\s*>|\s*\||\s*[-*]\s+|\s*\d+\.\s+|\s*-{3,}\s*$)/.test(x)).join(' '))}</p>`);
  }
  return out.join('');
}
// Your map: the table in your document whose first column is "Area".
function shMap(md) {
  const L = md.replace(/\r/g, '').split('\n');
  for (let i = 0; i < L.length; i++) {
    if (!/^\s*\|/.test(L[i]) || !/^area$/i.test(mdCells(L[i])[0].replace(/\*/g, ''))) continue;
    const rows = [];
    for (let j = i + 1; j < L.length && /^\s*\|/.test(L[j]); j++) if (!mdSep(L[j])) rows.push(mdCells(L[j]).map(c => c.replace(/\*\*/g, '').replace(/^"(.*)"$/, '$1')));
    return rows;
  }
  return [];
}
function shCycle(md) {
  const m = md.match(/\*\*The cycle:?\*\*:?\s*(.+)/i);
  if (!m) return SH_CYCLE;
  // Short link names only: the brackets stay in your document, not on the chain.
  const parts = m[1].split('→').map(s => s.replace(/\s*\([^)]*\)/g, '').trim().replace(/\.$/, '')).filter(s => s && !/back to the start/i.test(s));
  return parts.length === 6 ? parts.map(s => s.replace(/^(["'“]?)(\p{L})/u, (x, q, c) => q + c.toUpperCase())) : SH_CYCLE;
}

// ---------- Home ----------
function shHome() {
  const t = today(), e = state.days[t] || {}, done = shAmDone(e), tr = SH_TRUTHS[shTruthIdx(t)], hour = new Date().getHours();
  const st = shStreak(), eve = hour >= 17 && !e.shEve;
  return `<div class="eyebrow">Stronghold <span class="dim">· ${st ? `${st}-day streak` : 'perfection'}</span></div>
    ${done ? `<div class="shpair sm"><s>${esc(tr.lie)}</s><p>${esc(tr.v)}</p><span class="vref">${esc(tr.ref)}</span></div>`
      : hour < 12 ? `<p class="shcall">Before the phone: the truth first.</p><p class="muted">Declare it. One truth. One imperfect action. Pray. Ten minutes, and the first link is broken.</p>`
      : `<p class="shcall">No declaration yet today.</p><p class="muted">It isn't too late. Every day it goes unchallenged, the stronghold rebuilds. Ten minutes, now.</p>`}
    <div class="actions">
      ${!done ? '<button class="btn primary" data-act="shGo" data-v="today">Begin the morning</button>' : ''}
      ${done && eve ? '<button class="btn primary" data-act="shGo" data-v="evening">Evening review</button>' : ''}
      <button class="btn" data-act="shCatch">That's the stronghold</button>
    </div>`;
}

// ---------- the page ----------
function viewStronghold() {
  if (shSeg === 'catch') return shCatchView();
  const w = shWeek(weekStart(today())), broken = shLinks(w).filter(x => x[0]).length;
  const seg = `<div class="seg">${[['today', 'Today'], ['truths', 'Truths'], ['cycle', 'The cycle'], ['doc', 'Document']].map(([k, l]) =>
    `<button class="${shSeg === k ? 'on' : ''}" data-act="shSeg" data-v="${k}">${l}</button>`).join('')}</div>`;
  const body = shSeg === 'truths' ? shTruthsView() : shSeg === 'cycle' ? shCycleView(w) : shSeg === 'doc' ? shDocView() : shTodayView(w);
  return `<section class="bookhead shhead">
    <div class="eyebrow">Stronghold <span class="dim">· ${SH_VERSE[1]}</span></div>
    <h1 class="btitle">Breaking the stronghold <span>of perfection.</span></h1>
    <p class="shlie">${esc(SH_LIE)}</p>
    <p class="muted">It breaks the way it was built: one thought and one action at a time, replaced with truth, every day. Trying harder to be perfect <em>is</em> the stronghold. The way out is receiving what God has already said, and acting from it.</p>
  </section>
  <section class="hud">${[['Streak', `${shStreak()}d`], ['Caught', String(w.caught)], ['Moved', String(w.moved)], ['Links broken', `${broken}/6`]]
    .map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</section>
  ${seg}${body}`;
}

function shTodayView(w) {
  const t = today(), e = state.days[t] || {}, tr = SH_TRUTHS[shTruthIdx(t)], reads = e.shRead || 0, hour = new Date().getHours();
  const step = (n, title, ok, body, summary) => `<li class="shstep ${ok ? 'ok' : ''}"><div class="shn">${ok ? '✓' : '0' + n}</div><div><h3>${title}</h3>${ok ? summary : body}</div></li>`;
  const pair = (x, cls = '') => `<div class="shpair ${cls}"><s>${esc(x.lie)}</s><p>${esc(x.v)}</p><span class="vref">${esc(x.ref)}</span>${x.note ? `<p class="muted">${esc(x.note)}</p>` : ''}</div>`;
  const ints = e.shInt || [];
  const sunday = parseKey(t).getDay() === 0, wkDay = lastN(7).find(k => k >= weekStart(t) && state.days[k] && state.days[k].shWk), wk = wkDay && state.days[wkDay].shWk;
  const ship = shipOf(weekStart(t)), ev = e.shEve;
  const moves = ints.filter(x => x.moved === 1 && x.act).map(x => x.act);

  const morning = `<section>
    <div class="eyebrow">Morning <span class="dim">· 10 minutes, before the phone</span></div>
    <ol class="shsteps">
      ${step(1, 'Declare it.', e.shDecl, `<p class="muted">Out loud. Your voice, not just your eyes.</p>
        <div class="shdecl">${SH_DECL.map((l, i) => `<p id="sh-d${i}">${esc(l)}</p>`).join('')}</div>
        <div class="actions"><button class="btn primary" data-act="shDo" data-v="decl">I declared it out loud</button>${spk('decl', 'Read with me')}</div>`,
        '<p class="muted">Declared out loud.</p>')}
      ${step(2, 'One truth.', reads >= 3, `${pair(tr)}
        <p class="muted">Read it slowly, three times. Tap once for each reading.</p>
        <div class="shreads">${[1, 2, 3].map(i => `<button class="${reads >= i ? 'on' : ''}" data-act="shDo" data-v="read" aria-label="Reading ${i}">${i}</button>`).join('')}</div>
        <label>Where will this lie try to show up today?<input id="sh-where" type="text" value="${esc(e.shWhere || '')}" placeholder="The email I keep rewriting, class, the gym"></label>
        <button class="link" data-act="shDo" data-v="next">Another truth</button>`,
        `${pair(tr, 'sm')}${e.shWhere ? `<p class="muted">Watch for it: ${esc(e.shWhere)}</p>` : ''}`)}
      ${step(3, 'One imperfect action.', !!e.promise, `<p class="muted">The one thing you'll ship, send, ask or do today, before it feels ready. It becomes your word for today, judged tonight.</p>
        <div class="tadd word"><input id="sh-act" type="text" placeholder="Send it before it feels ready"><button class="btn primary" data-act="shDo" data-v="act">Give my word</button></div>`,
        `<p>Your word today: <b>${esc(e.promise)}</b></p>`)}
      ${step(4, 'Pray.', e.shPray, `<p class="shprayer">${esc(SH_PRAYER)}</p><button class="btn primary" data-act="shDo" data-v="pray">Amen</button>`, '<p class="muted">Prayed.</p>')}
    </ol>
    ${shAmDone(e) ? '<p class="shdone">The verdict is in. Work from it today, not for it.</p>' : ''}
  </section>`;

  const during = `<section>
    <div class="eyebrow">During the day <span class="dim">· the interrupt</span></div>
    <p>Delaying, comparing, freezing, reaching for the counterfeit? Name it. Take it captive. Move within ten minutes.</p>
    <div class="actions"><button class="btn primary" data-act="shCatch">That's the stronghold</button></div>
    ${ints.length ? `<ol class="shlog">${ints.map((x, i) => { const K = SH_KINDS.find(k => k[0] === x.kind) || SH_KINDS[0];
      return `<li><span>${shTime(x.at)}</span><div><b>${esc(K[1])}</b>${x.act ? `<p class="muted">${esc(x.act)}</p>` : ''}</div>
        ${x.moved === 1 ? '<em class="up">Moved</em>' : x.moved === 0 ? '<em class="dim">Not this time</em>'
          : `<span class="row"><button class="link" data-act="shOpen" data-v="${i}">Back to it</button></span>`}</li>`; }).join('')}</ol>` : ''}
  </section>`;

  const evening = `<section id="sh-eve">
    <div class="eyebrow">Evening <span class="dim">· 5 minutes, the review</span></div>
    ${ev && !shEveEdit ? `<dl class="shans">
        ${ev.lie ? `<dt>Where the lie showed up</dt><dd>${esc(ev.lie)}</dd>` : ''}
        ${ev.acted ? `<dt>Where I acted anyway</dt><dd>${esc(ev.acted)}</dd>` : ''}
        ${ev.gave ? `<dt>Where I gave in</dt><dd>${esc(ev.gave)}</dd>` : ''}</dl>
      ${ev.acted ? '<p class="shprayer">Thank God for it.</p>' : ''}
      ${ev.gave ? `<div class="shgrace"><p>Confess it. Receive forgiveness. Begin again tomorrow.</p>
        <p class="vtext">${esc(SH_TRUTHS[6].v)}</p><div class="vref">Romans 8:1</div>
        <p class="muted">No spiralling. Spiralling is the stronghold again.</p></div>` : ''}
      <button class="link" data-act="shEveEdit">Edit</button>`
    : `${hour < 17 && !ev ? '<p class="muted">For tonight. Honest, short, no spiralling.</p>' : ''}
      <label>Where did the lie show up today?<textarea id="sh-e-lie" rows="2">${esc(ev ? ev.lie : '')}</textarea></label>
      <label>Where did I act anyway?${moves.length ? ` <span class="dim">(you moved on: ${esc(moves.join(', '))})</span>` : ''}<textarea id="sh-e-acted" rows="2">${esc(ev ? ev.acted : '')}</textarea></label>
      <label>Where did I give in?<textarea id="sh-e-gave" rows="2">${esc(ev ? ev.gave : '')}</textarea></label>
      <div class="actions"><button class="btn primary" data-act="shEveSave">Save the review</button></div>`}
  </section>`;

  const weekly = sunday || wk ? `<section>
    <div class="eyebrow">Sunday <span class="dim">· the weekly check</span></div>
    <p class="muted">This week: declared ${w.declared}/${w.days} days · word kept ${w.kept}/${w.judged || 0} · caught it ${w.caught} times, moved ${w.moved} · ${ship && ship.shipped ? `shipped "${esc(ship.what)}"` : 'nothing shipped yet'}.</p>
    ${wk ? `<dl class="shans">${SH_WEEKQ.filter(([k]) => wk[k]).map(([k, q]) => `<dt>${q}</dt><dd>${esc(wk[k])}</dd>`).join('')}</dl>`
      : `${SH_WEEKQ.map(([k, q]) => `<label>${q}<textarea id="sh-w-${k}" rows="2">${k === 'shipped' && ship ? esc(ship.what) : ''}</textarea></label>`).join('')}
      <div class="actions"><button class="btn primary" data-act="shWkSave">Save the week</button></div>`}
  </section>` : '';

  return morning + during + evening + weekly;
}

function shTruthsView() {
  const ti = shTruthIdx(today());
  return `<section>
    <div class="eyebrow">Lie / Truth <span class="dim">· answer the lie with the truth next to it</span></div>
    <div class="actions">${spk('truths', 'Listen to all twelve')}</div>
    <ol class="shpairs">${SH_TRUTHS.map((x, i) => `<li id="sh-t${i}" class="${i === ti ? 'today' : ''}">
      <s>${esc(x.lie)}</s><p>${esc(x.v)}</p><span class="vref">${esc(x.ref)}</span>${x.note ? `<p class="muted">${esc(x.note)}</p>` : ''}
      ${i === ti ? '<span class="shtag">Today\'s truth</span>' : `<button class="link" data-act="shPick" data-v="${i}">Make it today's truth</button>`}</li>`).join('')}</ol>
  </section>
  <section>
    <div class="eyebrow">Declaration <span class="dim">· out loud, every morning</span></div>
    <div class="shdecl">${SH_DECL.map((l, i) => `<p id="sh-d${i}">${esc(l)}</p>`).join('')}</div>
    <div class="actions">${spk('decl', 'Read with me')}</div>
  </section>
  <section>
    <div class="eyebrow">The root <span class="dim">· what's underneath it</span></div>
    <ol class="shroot">${SH_ROOT.map(([h, p, v, r], i) => `<li><span class="shn">0${i + 1}</span><div><h3>${esc(h)}</h3><p>${esc(p)}</p>
      ${v ? `<p class="shv">${esc(v)} <span class="vref">${esc(r)}</span></p>` : ''}</div></li>`).join('')}</ol>
    <div class="shgrace"><div class="eyebrow">The truth that breaks the root</div>
      <p>In Christ, the verdict comes <em>before</em> the performance (Tim Keller). God has already declared me accepted. So I don't work <em>for</em> approval. I work <em>from</em> it. The work is then free to be imperfect, because my worth isn't riding on it.</p>
      <p class="vtext">${esc(SH_TRUTHS[6].v)}</p><div class="vref">Romans 8:1</div></div>
  </section>
  <section>
    <div class="eyebrow">"Perfect" means whole</div>
    <p class="shlead">When Jesus says "be perfect" (Matthew 5:48), the Greek word is <em>teleios</em>: complete, mature, full-grown. The Hebrew counterpart, <em>tamim</em>, means whole, sound, having integrity.</p>
    <p>God is calling me to wholeness and maturity, which grows over time. He is not calling me to a flawless performance before I'm allowed to move.</p>
    <p class="shv">Not that I have already obtained all this, or have already been made perfect, but I press on. <span class="vref">Philippians 3:12</span></p>
    <p class="muted">Paul, who wrote half the New Testament, said he wasn't perfect. He pressed on anyway.</p>
  </section>
  <section>
    <div class="eyebrow">Voices from the church</div>
    <ol class="shroot">${SH_VOICES.map(([n, s, p]) => `<li><span class="shn">—</span><div><h3>${esc(n)} <span class="dim">${esc(s)}</span></h3><p>${esc(p)}</p></div></li>`).join('')}</ol>
  </section>
  <section>
    <div class="eyebrow">Work, study, shipping</div>
    <p class="shlead">Good enough and finished beats perfect and imaginary.</p>
    <ol class="shroot">${SH_SHIP.map(([h, p], i) => `<li><span class="shn">0${i + 1}</span><div><h3>${esc(h)}</h3><p>${esc(p)}</p></div></li>`).join('')}</ol>
  </section>`;
}

function shCycleView(w) {
  const doc = shDoc(), names = shCycle(doc), links = shLinks(w), map = doc ? shMap(doc) : [];
  const n = links.filter(x => x[0]).length, wk0 = weekStart(today());
  const rec = Array.from({ length: 8 }, (_, i) => addDays(wk0, -7 * i)).filter(wk => wk >= weekStart(Object.keys(state.days).sort()[0] || today()));
  return `<section>
    <div class="eyebrow">The cycle <span class="dim">· this week</span></div>
    <p class="shlead">Every link is a lie. Break any link and the chain weakens. Break the first one and it falls.</p>
    <ol class="shchain">${names.map((nm, i) => `<li class="${links[i][0] ? 'broke' : ''}">
      <span class="shn">0${i + 1}</span><b>${esc(nm)}</b><em>${esc(SH_BREAKERS[i])}</em>
      <span class="shm">${links[i][0] ? 'Broken · ' : ''}${esc(links[i][1])}</span></li>`).join('')}</ol>
    <p class="muted">↺ Then back to the start. ${n ? `This week you've broken ${n} of 6 links.` : 'No link broken yet this week. Start with the first: declare it tomorrow morning.'}</p>
  </section>
  <section>
    <div class="eyebrow">Where it shows up <span class="dim">· your map</span></div>
    ${map.length ? `<ol class="shmap">${map.map(r => `<li><span class="shtag">${esc(r[0])}</span><p class="shq">${esc(r[1] || '')}</p>
      ${r[2] ? `<p><span class="dim">What I did</span> ${esc(r[2])}</p>` : ''}${r[3] ? `<p><span class="dim">What it cost</span> ${esc(r[3])}</p>` : ''}</li>`).join('')}</ol>`
      : `<p class="muted">${doc ? 'No map found. Your document needs a table whose first column is "Area".' : 'Add your stronghold document (Document tab) and your map of where it has run your life shows here.'}</p>
         ${doc ? '' : '<button class="link" data-act="shSeg" data-v="doc">Add your document</button>'}`}
  </section>
  <section>
    <div class="eyebrow">Record <span class="dim">· week by week</span></div>
    <ol class="shrec"><li class="h"><span>Week of</span><span>Declared</span><span>Caught · moved</span><span>Word</span><span>Shipped</span></li>
      ${rec.map(wk => { const x = shWeek(wk); return `<li><span>${parseKey(wk).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
        <span>${x.declared}/${x.days}</span><span>${x.caught} · ${x.moved}</span><span>${x.judged ? `${x.kept}/${x.judged}` : '–'}</span><span>${x.ship ? '✓' : wk < wk0 ? '✗' : '–'}</span></li>`; }).join('')}</ol>
  </section>`;
}

function shDocView() {
  const doc = shDoc();
  if (!doc || shDocEdit) return `<section>
    <div class="eyebrow">Your document</div>
    <p>Your own stronghold document: where it has run your life, the battles, your plan.</p>
    <p class="muted">Choose the file or paste it below. It's saved in your data on this device and synced through your own Sheet. It never goes into the app's public code. Your map on The cycle tab is read from its "Area" table.</p>
    <div class="actions"><label class="btn filebtn">Choose file<input type="file" id="sh-file" accept=".md,.txt,text/markdown,text/plain"></label></div>
    <label>Or paste it<textarea id="sh-doc" rows="12">${esc(doc)}</textarea></label>
    <div class="actions"><button class="btn primary" data-act="shDocSave">Save</button>${doc ? '<button class="btn" data-act="shDocEdit" data-v="0">Cancel</button>' : ''}</div>
  </section>`;
  return `<section class="shdoc">
    <div class="eyebrow">Your document <span class="dim">· saved ${esc(fmtDate(state.stronghold.at.slice(0, 10)))}</span></div>
    <div class="shmd">${mdRender(doc)}</div>
    <div class="actions"><button class="btn" data-act="shDocEdit" data-v="1">Replace it</button></div>
  </section>`;
}

function shCatchView() {
  const t = today(), e = state.days[t] || {}, x = shCur != null ? (e.shInt || [])[shCur] : null;
  if (!x) return `<section class="shcatch">
    <div class="eyebrow">The interrupt <span class="dim">· name it</span></div>
    <h1 class="btitle">That's the stronghold. <span>What is it doing right now?</span></h1>
    <ol class="shkinds">${SH_KINDS.map(([k, l, sub]) => `<li><button data-act="shKind" data-v="${k}"><b>${esc(l)}</b><span>${esc(sub)}</span></button></li>`).join('')}</ol>
    <button class="link" data-act="shGo" data-v="today">Not now</button>
  </section>`;
  const K = SH_KINDS.find(k => k[0] === x.kind) || SH_KINDS[0], tr = SH_TRUTHS[x.ti] || SH_TRUTHS[0];
  const left = Math.max(0, 600 - (Date.now() - new Date(x.at)) / 1000);
  setTimeout(shTimer, 0);
  return `<section class="shcatch">
    <div class="eyebrow">Take it captive <span class="dim">· ${esc(K[1])}</span></div>
    <div class="shpair lg"><s>${esc(tr.lie)}</s><p>${esc(tr.v)}</p><span class="vref">${esc(tr.ref)}</span>${tr.note ? `<p class="muted">${esc(tr.note)}</p>` : ''}</div>
    <div class="actions">${spk('catch', 'Say it with me')}</div>
  </section>
  ${x.kind === 'counterfeit' ? `<section>
    <div class="eyebrow">The way out <span class="dim">· there is always one</span></div>
    <ol class="shescape">${SH_ESCAPE.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    <p class="muted">A fall is not a verdict. But you don't have to fall: this is the escape God provides. Take it now.</p>
    <div class="actions"><button class="btn" data-act="nav" data-v="steady">Ride the urge out</button></div>
  </section>` : ''}
  ${x.kind === 'spiral' ? `<section>
    <div class="eyebrow">No spiralling</div>
    <p class="shlead">Shame says "you're the problem." Conviction says "come back."</p>
    <p>Confess it. Receive forgiveness. Then do the next right thing, imperfectly.</p>
  </section>` : ''}
  <section>
    <div class="eyebrow">Move <span class="dim">· within ten minutes</span></div>
    <div class="shclock" id="shClock" data-at="${esc(x.at)}">${left > 0 ? shFmt(left) : 'Time. Did you move?'}</div>
    <label>The smallest real version of the thing<input id="sh-move" type="text" value="${esc(x.act || '')}" placeholder="Send the message. Open the doc. Walk out the door."></label>
    <div class="actions"><button class="btn primary" data-act="shMove" data-v="1">I moved</button><button class="btn" data-act="shMove" data-v="0">Not this time</button></div>
  </section>`;
}

function shTimer() {
  clearInterval(shTick);
  const tick = () => {
    const el = document.getElementById('shClock');
    if (!el) { clearInterval(shTick); shTick = null; return; }
    const left = Math.max(0, 600 - (Date.now() - new Date(el.dataset.at)) / 1000);
    el.textContent = left > 0 ? shFmt(left) : 'Time. Did you move?';
    el.classList.toggle('over', left <= 0);
  };
  tick(); shTick = setInterval(tick, 1000);
}

// ---------- voice ----------
const spk = (v, label) => `<button class="btn" data-act="shSpeak" data-v="${v}" data-label="${esc(label)}"><span>${speaking && speakingBook === 'sh:' + v ? 'Stop' : esc(label)}</span></button>`;
function shScript(v) {
  if (v === 'decl') return SH_DECL.map((l, i) => [l, 900, 'sh-d' + i]);
  if (v === 'truths') return SH_TRUTHS.flatMap((x, i) => [[`The lie. ${x.lie}`, 500, 'sh-t' + i], [`The truth. ${x.v} ${shEar(x.ref)}.${x.note ? ' ' + x.note : ''}`, 1200, 'sh-t' + i]]);
  const x = (state.days[today()].shInt || [])[shCur], tr = SH_TRUTHS[x ? x.ti : 0];
  return [[`The lie. ${tr.lie}`, 700], [`The truth. ${tr.v} ${shEar(tr.ref)}.`, 700], tr.note && [tr.note, 0]].filter(Boolean);
}

// ---------- handlers ----------
function shSet(o) {
  const t = today(), before = shAmDone(state.days[t]);
  setDay(t, o); save();
  if (!before && shAmDone(state.days[t])) { Sound.unlock(); toast('The verdict is in.', 'Morning done. Now work from it, not for it.', 'gold'); }
}
function shEnter() {
  const x = shCur != null && ((state.days[today()] || {}).shInt || [])[shCur];
  if (shSeg === 'catch' && (!x || x.moved != null)) { shSeg = 'today'; shCur = null; }
}
function shOpenView(seg) {
  shSeg = seg; shDocEdit = false; shEveEdit = false;
  if (view !== 'stronghold') go('stronghold'); else { render(false); window.scrollTo(0, 0); }
}
Object.assign(ACTIONS, {
  shSeg: b => { shSeg = b.dataset.v; shDocEdit = false; shEveEdit = false; render(false); },
  shGo: b => {
    const v = b.dataset.v || 'today'; shCur = null;
    shOpenView(v === 'evening' ? 'today' : v);
    if (v === 'evening') setTimeout(() => { const el = $('#sh-eve'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
  },
  shCatch: () => { shCur = null; Sound.tap(); shOpenView('catch'); },
  shDo: b => {
    const t = today(), e = state.days[t] || {};
    switch (b.dataset.v) {
      case 'decl': if (speaking && speakingBook === 'sh:decl') stopVoice(); shSet({ shDecl: 1 }); break;
      case 'read': shSet({ shRead: Math.min(3, (e.shRead || 0) + 1) }); if ((e.shRead || 0) < 2) Sound.tap(); break;
      case 'next': setDay(t, { shTruth: (shTruthIdx(t) + 1) % SH_TRUTHS.length, shRead: 0 }); save(); break;
      case 'act': { const v = $('#sh-act').value.trim(); if (v.length < 4) return $('#sh-act').focus(); shSet({ promise: v }); Sound.kept(); break; }
      case 'pray': shSet({ shPray: 1 }); break;
    }
    render(false);
  },
  shPick: b => { setDay(today(), { shTruth: Number(b.dataset.v), shRead: 0 }); save(); Sound.tap(); toast('Today\'s truth', 'Read it three times this morning.'); render(false); },
  shKind: b => {
    const t = today(), list = [...((state.days[t] || {}).shInt || [])], K = SH_KINDS.find(k => k[0] === b.dataset.v);
    const n = list.filter(x => x.kind === K[0]).length;
    list.push({ at: new Date().toISOString(), kind: K[0], ti: K[3][n % K[3].length], act: '', moved: null });
    setDay(t, { shInt: list }); shCur = list.length - 1; save(); Sound.kept(); render(false); window.scrollTo(0, 0);
  },
  shOpen: b => { shCur = Number(b.dataset.v); shOpenView('catch'); },
  shMove: b => {
    const t = today(), list = [...((state.days[t] || {}).shInt || [])], i = shCur, moved = Number(b.dataset.v), act = ($('#sh-move') || {}).value || '';
    if (i == null || !list[i]) return;
    if (moved && act.trim().length < 3) { alert('Name what you did, in a few words.'); return $('#sh-move').focus(); }
    list[i] = { ...list[i], act: act.trim(), moved }; setDay(t, { shInt: list }); save();
    if (speaking) stopVoice();
    if (moved) { Sound.complete(); toast('A link broken', 'You acted before it felt ready. That is the way out.', 'gold'); }
    else { Sound.tap(); toast('Logged', 'No condemnation. Catch it sooner next time.'); }
    shCur = null; shOpenView('today');
  },
  shEveEdit: () => { shEveEdit = true; render(false); },
  shEveSave: () => {
    const v = id => $(id).value.trim(), ev = { lie: v('#sh-e-lie'), acted: v('#sh-e-acted'), gave: v('#sh-e-gave'), at: new Date().toISOString() };
    if (!ev.lie && !ev.acted && !ev.gave) return $('#sh-e-lie').focus();
    setDay(today(), { shEve: ev }); shEveEdit = false; save(); Sound.kept();
    toast(ev.gave ? 'Received' : 'Thank God for it', ev.gave ? 'No condemnation. Begin again tomorrow.' : 'You acted anyway. That\'s the way out.');
    render(false);
  },
  shWkSave: () => {
    const wk = {}; for (const [k] of SH_WEEKQ) wk[k] = $('#sh-w-' + k).value.trim();
    if (!wk.courage) { alert('Name one act of courage for next week. That\'s the point of the check.'); return $('#sh-w-courage').focus(); }
    setDay(today(), { shWk: wk }); save(); Sound.complete(); toast('Week checked', `Next week: ${wk.courage}`); render(false);
  },
  shSpeak: b => {
    const key = 'sh:' + b.dataset.v;
    if (speaking) { const same = speakingBook === key; stopVoice(); if (same) return; }
    speakingBook = key;
    const lines = shScript(b.dataset.v);
    if (premiumOn()) sayPremium(lines); else say(lines);
  },
  shDocEdit: b => { shDocEdit = b.dataset.v === '1'; render(false); },
  shDocSave: () => {
    const doc = $('#sh-doc').value.trim();
    if (doc.length < 40) return $('#sh-doc').focus();
    state.stronghold = { doc, at: new Date().toISOString() }; shDocEdit = false; save(); Sound.kept();
    const m = shMap(doc).length;
    toast('Document saved', m ? `Your map has ${m} areas. See The cycle.` : 'Saved. No "Area" table found for your map.');
    render(false);
  },
});

// Autosave "where will the lie show up", and read a chosen document file into the box.
document.addEventListener('input', ev => {
  if (ev.target.id === 'sh-where') { setDay(today(), { shWhere: ev.target.value }); save(); }
});
document.addEventListener('change', ev => {
  if (ev.target.id !== 'sh-file' || !ev.target.files[0]) return;
  const r = new FileReader();
  r.onload = () => { const box = $('#sh-doc'); if (box) box.value = String(r.result || ''); };
  r.readAsText(ev.target.files[0]);
});
