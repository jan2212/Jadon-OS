// newme.js: New Me. Old patterns broken, new ones built, one rep at a time (2 Corinthians 5:17).
//   Pattern 01 = Perfection → Whole (stronghold.js: the morning practice, the interrupt, the cycle).
//   Pattern 02 = People-pleasing → Boundaries (this file): responsible TO people, not FOR them.
// Everything personal (your own documents) lives in your data, never in this public code.

let nmPat = localStorage.getItem('nmPat') || 'perfection';   // which pattern is open (this device only)
let bdSeg = 'today';   // 'today' | 'truths' | 'doc' | 'pause'
let bdDocEdit = false;

const NM_VERSE = ['Therefore if anyone is in Christ, he is a new creation. The old has passed away. Behold, the new has come!', '2 Corinthians 5:17'];

// Old pattern → new pattern. The page's spine: what you're breaking, what you're building.
const NM_SWAP = {
  perfection: [['Perfect before I act', 'Act, then improve'], ['Work for approval', 'Work from approval'], ['Judge myself harder', 'The verdict is in'],
    ['Hide until it\'s ready', 'Ship it weekly'], ['Spiral after a miss', 'Confess, receive, begin again']],
  boundaries: [['Yes when I mean no', 'A kind, clear no'], ['Fix how they feel', 'Treat them well. Let them feel it.'], ['Carry their backpack', 'Help with the boulder'],
    ['Keep the peace', 'Make peace honestly'], ['Always available', 'Withdraw to pray']],
};

// Lie / Truth (Berean Standard Bible)
const BD_TRUTHS = [
  { lie: 'If they\'re upset, I\'ve failed them.', v: 'Carry one another\'s burdens… For each one should carry his own load.', ref: 'Galatians 6:2, 5',
    note: 'Burden (baros) is a boulder: help carry it. Load (phortion) is a daily backpack: theirs to carry.' },
  { lie: 'Saying no is unloving.', v: 'Love your neighbor as yourself.', ref: 'Mark 12:31', note: 'As yourself. Not instead of yourself.' },
  { lie: 'A good man is always available.', v: '"Everyone is looking for You." But Jesus replied, "Let us go on to the neighboring towns so I can preach there as well, for that is why I have come."', ref: 'Mark 1:37–38',
    note: 'The whole town wanted Him. He said no, and kept His mission.' },
  { lie: 'I can\'t step away. They need me.', v: 'Yet He frequently withdrew to the wilderness to pray.', ref: 'Luke 5:16', note: 'Even Jesus withdrew. Often.' },
  { lie: 'If they walk away, I failed.', v: 'Jesus looked at him and loved him… And the man went away in sorrow.', ref: 'Mark 10:21–22',
    note: 'He loved him and let him walk away. No chasing, no fixing.' },
  { lie: 'I need everyone to be okay with me.', v: 'The fear of man is a snare, but whoever trusts in the LORD is set securely on high.', ref: 'Proverbs 29:25',
    note: 'People-pleasing is the fear of man in a nice suit.' },
  { lie: 'Keeping them happy keeps the peace.', v: 'Am I now seeking the approval of men, or of God?… If I were still pleasing men, I would not be a servant of Christ.', ref: 'Galatians 1:10' },
  { lie: 'I have to explain and justify my no.', v: 'Simply let your "Yes" be "Yes," and your "No," "No."', ref: 'Matthew 5:37' },
];

// The pause: three questions before you answer a request.
const BD_PAUSE = [
  ['Boulder or backpack?', 'A crisis they can\'t carry, or their everyday load?'],
  ['Love or fear?', 'Am I saying yes to love them, or to be liked?'],
  ['To, not for.', 'I\'m responsible for how I treat them. Not for how they feel.'],
];

// Reps. held: 1 = the new pattern, 0 = the old one.
const BD_KINDS = [
  ['no', 'Said no', 1], ['need', 'Said what I need', 1], ['let', 'Let them carry it', 1], ['love', 'Yes, freely', 1], ['later', 'Took time to answer', 1],
  ['yes', 'Yes, meant no', 0], ['fix', 'Fixed their feelings', 0], ['quiet', 'Kept quiet for peace', 0],
];
const BD_QUICK = ['no', 'need', 'let', 'yes', 'fix', 'quiet'];

const BD_BOOKS = [
  ['boundaries', 'Boundaries', 'Henry Cloud & John Townsend', 'Start here'],
  ['nice', 'No More Mr. Nice Guy', 'Robert Glover', 'The pattern, in men'],
  ['ehs', 'Emotionally Healthy Spirituality', 'Peter Scazzero', 'Faith and feelings'],
];

// ---------- helpers ----------
const bdKind = k => BD_KINDS.find(x => x[0] === k) || BD_KINDS[0];
const bdTruthIdx = k => { const e = state.days[k]; return e && e.bdTruth != null ? e.bdTruth : hash(k + 'boundaries') % BD_TRUTHS.length; };
const nm = () => state.newme;
function bdWeek(wk) {
  const t = today(), reps = [];
  for (let d = wk; d <= addDays(wk, 6) && d <= t; d = addDays(d, 1)) reps.push(...(((state.days[d] || {}).bdReps) || []));
  const held = reps.filter(x => bdKind(x.kind)[2] === 1).length;
  return { reps, held, caved: reps.length - held };
}
// Days in a row (back from today, or yesterday if today is still empty) with at least one boundary held.
function bdStreak() {
  let n = 0, d = today();
  const held = k => ((state.days[k] || {}).bdReps || []).some(x => bdKind(x.kind)[2] === 1);
  if (!held(d)) d = addDays(d, -1);
  while (held(d)) { n++; d = addDays(d, -1); }
  return n;
}
function bdAdd(kind, note = '') {
  const t = today(), list = [...((state.days[t] || {}).bdReps || [])];
  list.push({ at: new Date().toISOString(), kind, note });
  setDay(t, { bdReps: list }); save();
  if (bdKind(kind)[2]) { Sound.kept(); toast('Held', bdWeek(weekStart(t)).held + ' this week. That\'s the new pattern.', 'gold'); }
  else { Sound.tap(); toast('Logged', 'No condemnation. Notice it sooner next time.'); }
}

// ---------- the page ----------
function viewNewMe() {
  if (nmPat === 'perfection' && shSeg === 'catch') return shCatchView();
  if (nmPat === 'boundaries' && bdSeg === 'pause') return bdPauseView();
  const t = today(), wk = weekStart(t), sw = shWeek(wk), bw = bdWeek(wk), broken = shLinks(sw).filter(x => x[0]).length;
  const pats = [
    ['perfection', 'Perfection', 'Whole', dm(String(shStreak()) + 'd'), 'streak', broken / 6, `${broken}/6 links`, shAmDone(state.days[t]) ? pill('Declared', 'ok') : pill('Today', 'live')],
    ['boundaries', 'People-pleasing', 'Boundaries', dm(String(bw.held)), 'held this week', bw.reps.length ? bw.held / bw.reps.length : 0,
      bw.reps.length ? `${bw.held}/${bw.reps.length} reps` : 'no reps yet', bw.caved > bw.held ? pill('Slipping', 'warn') : bw.held ? pill('Holding', 'ok') : pill('Start', 'live')],
  ];
  return `<section class="bookhead nmhead">
    ${watermark('NEW ME')}
    <div class="eyebrow">New Me <span class="dim">· ${NM_VERSE[1]}</span></div>
    <h1 class="btitle">The old has gone. <span>The new is here.</span></h1>
  </section>
  <section class="nmpats">${pats.map(([k, old, nu, big, lab, p, sub, st], i) => `
    <button class="icard nmpat ${nmPat === k ? 'on' : ''}" data-act="nmPat" data-v="${k}">
      ${ihead(i + 1, 'Pattern', st)}
      <div class="nmswap"><s>${esc(old)}</s><b>${esc(nu)}</b></div>
      <div class="nmnum">${dring(p, big)}<span>${esc(lab)}<em>${esc(sub)}</em></span></div>
    </button>`).join('')}
  </section>
  <section class="nmswaps">
    <div class="eyebrow">Old <span class="dim">→ new</span></div>
    <ol>${NM_SWAP[nmPat].map(([o, n]) => `<li><s>${esc(o)}</s><b>${esc(n)}</b></li>`).join('')}</ol>
  </section>
  ${nmPat === 'boundaries' ? bdPattern() : shPattern()}`;
}

function bdPattern() {
  const seg = `<div class="seg">${[['today', 'Today'], ['truths', 'Truths'], ['doc', 'Document']].map(([k, l]) =>
    `<button class="${bdSeg === k ? 'on' : ''}" data-act="bdSeg" data-v="${k}">${l}</button>`).join('')}</div>`;
  return seg + (bdSeg === 'truths' ? bdTruthsView() : bdSeg === 'doc' ? bdDocView() : bdTodayView());
}

function bdTodayView() {
  const t = today(), e = state.days[t] || {}, tr = BD_TRUTHS[bdTruthIdx(t)], reps = e.bdReps || [], w = bdWeek(weekStart(t)), N = nm();
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart(t), i));
  const perDay = days.map(d => d > t ? null : ((state.days[d] || {}).bdReps || []).filter(x => bdKind(x.kind)[2]).length);
  return `<section class="ivory nmcall">
    <div class="eyebrow">Someone's asking <span class="dim">· before you answer</span></div>
    <p class="statement">Pause. <span>Three questions, then answer.</span></p>
    <div class="actions"><button class="btn primary" data-act="bdPause">Pause</button></div>
  </section>
  <section>
    <div class="eyebrow">Today's truth</div>
    <div class="shpair"><s>${esc(tr.lie)}</s><p>${esc(tr.v)}</p><span class="vref">${esc(tr.ref)}</span>${tr.note ? `<p class="muted">${esc(tr.note)}</p>` : ''}</div>
    <label>Where will I be tempted to say yes and mean no?<input id="bd-where" type="text" value="${esc(e.bdWhere || '')}" placeholder="Work, family, the group chat"></label>
    <button class="link" data-act="bdNext">Another truth</button>
  </section>
  <section>
    <div class="eyebrow">Reps <span class="dim">· ${w.held} held · ${w.caved} caved this week</span></div>
    <div class="icard">${ihead(1, 'This week', bdStreak() ? pill(bdStreak() + '-day streak', 'ok') : '')}
      ${dbars(perDay, { max: Math.max(3, ...perDay.filter(v => v != null)), h: 6, labels: days.map(d => DAYS3[parseKey(d).getDay()][0]), hi: days.indexOf(t) })}</div>
    <div class="bdquick">${BD_QUICK.map(k => { const K = bdKind(k); return `<button class="bdk ${K[2] ? 'held' : 'caved'}" data-act="bdRep" data-v="${k}"><i></i>${esc(K[1])}</button>`; }).join('')}</div>
    ${reps.length ? `<ol class="shlog">${reps.map(x => `<li><span>${shTime(x.at)}</span><div><b>${esc(bdKind(x.kind)[1])}</b>${x.note ? `<p class="muted">${esc(x.note)}</p>` : ''}</div>
      <em class="${bdKind(x.kind)[2] ? 'up' : 'dim'}">${bdKind(x.kind)[2] ? 'Held' : 'Old pattern'}</em></li>`).join('')}</ol>` : ''}
  </section>
  <section>
    <div class="eyebrow">The guardrail</div>
    <p class="statement sm">Not responsible for how they feel. <span>Responsible for how I treat them.</span></p>
    <p class="muted">A boundary without love becomes a wall.</p>
  </section>
  <section>
    <div class="eyebrow">Next steps <span class="dim">· in order</span></div>
    <ol class="nmsteps">${BD_BOOKS.map(([k, title, by, why], i) => `<li class="${N.reading[k] ? 'ok' : ''}">
      <button class="tick" data-act="bdBook" data-v="${k}" aria-label="${N.reading[k] ? 'Mark unread' : 'Mark read'}"></button>
      <div><b>${esc(title)}</b><span class="dim">${esc(by)} · ${esc(why)}</span></div><span class="inum">0${i + 1}</span></li>`).join('')}
      <li class="${N.counsellor ? 'ok' : ''}"><button class="tick" data-act="bdCounsel" aria-label="Done"></button>
        <div><b>See a Christian counsellor</b><span class="dim">${N.counsellor ? 'Booked ' + esc(fmtDate(N.counsellor)) : 'Book the first session'}</span></div><span class="inum">04</span></li>
    </ol>
  </section>`;
}

function bdPauseView() {
  return `<section class="shcatch bdpause">
    <div class="eyebrow">The pause <span class="dim">· breathe once</span></div>
    <h1 class="btitle">Someone's asking. <span>Don't answer yet.</span></h1>
    <ol class="bdqs">${BD_PAUSE.map(([q, s], i) => `<li style="--i:${i}"><span class="inum">0${i + 1}</span><b>${esc(q)}</b><p>${esc(s)}</p></li>`).join('')}</ol>
  </section>
  <section>
    <div class="eyebrow">Answer</div>
    <label>What did they ask? <span class="dim">(optional)</span><input id="bd-note" type="text" placeholder="Cover the shift on Saturday"></label>
    <div class="bdans">
      <button class="btn primary" data-act="bdAnswer" data-v="no">No, kindly</button>
      <button class="btn" data-act="bdAnswer" data-v="love">Yes, freely</button>
      <button class="btn" data-act="bdAnswer" data-v="later">Not yet: I'll think</button>
      <button class="btn ghostbad" data-act="bdAnswer" data-v="yes">I caved</button>
    </div>
    <p class="muted">Your "No" can be just "No". No speech needed.</p>
    <button class="link" data-act="bdSeg" data-v="today">Not now</button>
  </section>`;
}

function bdTruthsView() {
  const ti = bdTruthIdx(today());
  return `<section>
    <div class="eyebrow">Lie / Truth</div>
    <ol class="shpairs">${BD_TRUTHS.map((x, i) => `<li class="${i === ti ? 'today' : ''}">
      <s>${esc(x.lie)}</s><p>${esc(x.v)}</p><span class="vref">${esc(x.ref)}</span>${x.note ? `<p class="muted">${esc(x.note)}</p>` : ''}
      ${i === ti ? '<span class="shtag">Today\'s truth</span>' : `<button class="link" data-act="bdPick" data-v="${i}">Make it today's truth</button>`}</li>`).join('')}</ol>
  </section>
  <section>
    <div class="eyebrow">Jesus said no</div>
    <ol class="bdno">${[['To the crowd', 'Mark 1:37–38'], ['To the need', 'Luke 5:16'], ['To chasing', 'Mark 10:21–22']]
      .map(([h, r], i) => `<li><span class="inum">0${i + 1}</span><b>${h}</b><span class="vref">${r}</span></li>`).join('')}</ol>
  </section>`;
}

function bdDocView() {
  const N = nm(), doc = N.doc || '';
  if (!doc || bdDocEdit) return `<section>
    <div class="eyebrow">Your document</div>
    <p class="muted">Your own boundaries document. Saved in your data and your Sheet, never in the app's code.</p>
    <div class="actions"><label class="btn filebtn">Choose file<input type="file" id="bd-file" accept=".md,.txt,text/markdown,text/plain"></label></div>
    <label>Or paste it<textarea id="bd-doc" rows="12">${esc(doc)}</textarea></label>
    <div class="actions"><button class="btn primary" data-act="bdDocSave">Save</button>${doc ? '<button class="btn" data-act="bdDocEdit" data-v="0">Cancel</button>' : ''}</div>
  </section>`;
  return `<section class="shdoc">
    <div class="eyebrow">Your document <span class="dim">· saved ${esc(fmtDate((N.at || '').slice(0, 10)))}</span></div>
    <div class="shmd">${mdRender(doc)}</div>
    <div class="actions"><button class="btn" data-act="bdDocEdit" data-v="1">Replace it</button></div>
  </section>`;
}

// ---------- handlers ----------
function nmOpen(pat, seg) {
  nmPat = pat; localStorage.setItem('nmPat', pat);
  if (pat === 'boundaries' && seg) bdSeg = seg;
  if (view !== 'stronghold') go('stronghold'); else { render(false); window.scrollTo(0, 0); }
}
const nmTouch = o => { state.newme = { ...state.newme, ...o, at: new Date().toISOString() }; save(); };
Object.assign(ACTIONS, {
  nmPat: b => { nmPat = b.dataset.v; localStorage.setItem('nmPat', nmPat); shSeg = shSeg === 'catch' ? 'today' : shSeg; Sound.tap(); render(false); },
  bdSeg: b => { bdSeg = b.dataset.v; bdDocEdit = false; render(false); window.scrollTo(0, 0); },
  bdPause: () => { Sound.tap(); nmOpen('boundaries', 'pause'); },
  bdRep: b => { bdAdd(b.dataset.v); render(false); },
  bdAnswer: b => { bdAdd(b.dataset.v, (($('#bd-note') || {}).value || '').trim()); bdSeg = 'today'; render(false); window.scrollTo(0, 0); },
  bdNext: () => { const t = today(); setDay(t, { bdTruth: (bdTruthIdx(t) + 1) % BD_TRUTHS.length }); save(); render(false); },
  bdPick: b => { setDay(today(), { bdTruth: Number(b.dataset.v) }); save(); Sound.tap(); toast('Today\'s truth', 'Carry it into every conversation.'); render(false); },
  bdBook: b => { const r = { ...nm().reading }; r[b.dataset.v] = r[b.dataset.v] ? '' : today(); nmTouch({ reading: r }); if (r[b.dataset.v]) Sound.kept(); render(false); },
  bdCounsel: () => { nmTouch({ counsellor: nm().counsellor ? '' : today() }); if (nm().counsellor) { Sound.complete(); toast('Booked', 'That\'s courage. Go.', 'gold'); } render(false); },
  bdDocEdit: b => { bdDocEdit = b.dataset.v === '1'; render(false); },
  bdDocSave: () => {
    const doc = $('#bd-doc').value.trim();
    if (doc.length < 40) return $('#bd-doc').focus();
    nmTouch({ doc }); bdDocEdit = false; Sound.kept(); toast('Document saved', 'Kept in your data, not in the code.'); render(false);
  },
});
document.addEventListener('input', ev => {
  if (ev.target.id === 'bd-where') { setDay(today(), { bdWhere: ev.target.value }); save(); }
});
document.addEventListener('change', ev => {
  if (ev.target.id !== 'bd-file' || !ev.target.files[0]) return;
  const r = new FileReader();
  r.onload = () => { const box = $('#bd-doc'); if (box) box.value = String(r.result || ''); };
  r.readAsText(ev.target.files[0]);
});
