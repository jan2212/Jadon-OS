// libview.js: the Library tab. The Code, the books, your reading notes, and Feed curation.

let libSeg = 'code';      // 'code' | 'books' | 'feed'
let libOpen = null;       // open book id

const ADLER_QS = [
  ['whole', 'What is the book about as a whole?'],
  ['detail', 'What is being said in detail, and how?'],
  ['true', 'Is it true, in whole or part? Where do I disagree?'],
  ['whatof', 'What of it? What changes in my life because of it?'],
];
const libBook = id => (state.library.books[id] = state.library.books[id] || { status: 'unread', notes: {} });
const notesDone = id => { const b = state.library.books[id]; return !!b && ADLER_QS.every(([k]) => (b.notes[k] || '').trim().length >= 20); };

// Steady lives here too (and on Home when a day goes rough). Never locked: help is not a reward.
const steadyEntry = () => `<section class="card steadyentry"><div class="row"><div><div class="eyebrow">Steady</div><p>Name it. Breathe. Reflect.</p></div>
  <button class="btn" data-act="steadyOpen" data-v="now">Open</button></div></section>`;
function viewLibrary() {
  if (!earned().ok) return steadyEntry() + lockCard('The Library');
  const seg = `<div class="seg">${[['code', 'The Code'], ['books', 'Books'], ['feed', 'Feed']].map(([k, l]) =>
    `<button class="${libSeg === k ? 'on' : ''}" data-act="libSeg" data-v="${k}">${l}</button>`).join('')}</div>`;
  if (libSeg === 'feed') return seg + viewFeed();
  if (libSeg === 'books' && libOpen) return bookDetail(bookById(libOpen));
  if (libSeg === 'books') return seg + bookList();
  return steadyEntry() + seg + codeView();
}

function codeView() {
  return `<section class="code-hero">
    <div class="eyebrow">Built from ${BOOKS.length} books</div>
    <h1 class="headline"><span style="--w:0">The</span> <span style="--w:1">Code.</span></h1>
    <p class="muted">One operating philosophy, built by reading the whole library against one question: how does a man become who God made him to be?</p>
  </section>
  ${CODE.map(c => `<section class="law">
    <div class="lawn">${c.n}</div>
    <div><h3 class="lawt">${esc(c.law)}</h3><p>${esc(c.text)}</p>
    <div class="srcs">${c.from.map(id => `<button class="src" data-act="libBook" data-id="${id}">${esc(bookById(id).title)}</button>`).join('')}</div></div>
  </section>`).join('')}`;
}

function bookList() {
  const read = Object.values(state.library.books).filter(b => b.status === 'read').length;
  return `<p class="muted">${read} of ${BOOKS.length} read · tap a book for its principles, how to apply them, and your notes.</p>
  ${Object.entries(PILLARS).map(([pk, pl]) => {
    const bs = BOOKS.filter(b => b.pillar === pk);
    return `<div><h2 class="section">${pl}</h2>${bs.map(b => {
      const st = (state.library.books[b.id] || {}).status || 'unread';
      const off = state.library.off.includes(b.id);
      return `<button class="bookrow ${off ? 'off' : ''}" data-act="libBook" data-id="${b.id}">
        <div><b>${esc(b.title)}</b><span>${esc(b.author)}</span></div>
        <em class="st-${st}">${st === 'unread' ? `${b.principles.length} principles` : st}${notesDone(b.id) ? ' · notes ✓' : ''}</em></button>`;
    }).join('')}</div>`;
  }).join('')}`;
}

// Written for the ear: the book's distilled content, in order, with pauses. The third value marks what's being read.
function bookScript(b) {
  const s = t => String(t || '').replace(/\s+/g, ' ').trim().replace(/([^.!?…"'”])$/, '$1.');
  const ear = t => s(t).replace(/(\d+):(\d+)/g, '$1, verse $2').replace(/\be\.g\./g, 'for example').replace(/\bi\.e\./g, 'that is');
  return [
    [`${s(b.title)} By ${s(b.author)}`, 900],
    b.lens && [`How to hold this book. ${ear(b.lens)}`, 900, 'bk-lens'],
    [`The argument. ${ear(b.thesis)}`, 1000, 'bk-thesis'],
    b.quote && [`In the author's words. ${ear(b.quote[0])}`, 1000, 'bk-quote'],
    ...b.principles.flatMap((p, i) => [[`Principle ${i + 1}. ${ear(p.t)} ${ear(p.x)}`, 500, 'bk-p' + i], [`Apply it. ${ear(p.a)}`, 1000, 'bk-p' + i]]),
    [`In Jadon OS. ${ear(b.os)}`, 0, 'bk-os'],
  ].filter(Boolean);
}

function bookDetail(b) {
  const me = libBook(b.id), off = state.library.off.includes(b.id);
  const codeRefs = CODE.filter(c => c.from.includes(b.id));
  return `<button class="link back" data-act="libBack">‹ Books</button>
  <section class="bookhead">
    <div class="eyebrow">${PILLARS[b.pillar]}</div>
    <h1 class="btitle">${esc(b.title)}</h1>
    <div class="bauthor">${esc(b.author)}</div>
    <div class="row blisten"><button class="ghost" data-act="bookSpeak" data-id="${b.id}"><svg viewBox="0 0 24 24" width="14" height="14"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg> <span>${speaking && speakingBook === b.id ? 'Stop' : 'Listen'}</span></button>
      <span class="dim small">About ${Math.max(1, Math.round(bookScript(b).reduce((a, [t]) => a + t.split(' ').length, 0) / 150))} min</span></div>
  </section>
  ${b.lens ? `<section class="lens" id="bk-lens"><div class="eyebrow">How to hold this book</div><p>${esc(b.lens)}</p></section>` : ''}
  <section id="bk-thesis"><div class="eyebrow">The argument</div><p class="thesis">${esc(b.thesis)}</p></section>
  ${b.quote ? `<section class="verse" id="bk-quote"><p class="vtext">${esc(b.quote[0])}</p><div class="vref">${esc(b.author)} · ${esc(b.quote[1])}</div></section>` : ''}
  <section><div class="eyebrow">Principles</div>
    ${b.principles.map((p, i) => `<div class="prin" id="bk-p${i}"><div class="pn">${String(i + 1).padStart(2, '0')}</div><div>
      <h3>${esc(p.t)}</h3><p>${esc(p.x)}</p><p class="apply"><b>Apply.</b> ${esc(p.a)}</p></div></div>`).join('')}
  </section>
  <section id="bk-os"><div class="eyebrow">In Jadon OS</div><p>${esc(b.os)}</p>
    ${codeRefs.length ? `<p class="dim small">Feeds The Code: ${codeRefs.map(c => `${c.n}. ${esc(c.law)}`).join(' · ')}</p>` : ''}</section>
  <section><div class="eyebrow">Your reading</div>
    <div class="seg small">${['unread', 'reading', 'read'].map(s => `<button class="${me.status === s ? 'on' : ''}" data-act="libStatus" data-id="${b.id}" data-v="${s}">${s}</button>`).join('')}</div>
    <button class="toggle ${off ? '' : 'on'}" data-act="libRot" data-id="${b.id}"><span>In the daily lesson rotation</span><i></i></button>
  </section>
  <section><div class="eyebrow">Notes <span class="dim">· Adler's four questions</span></div>
    <p class="muted">Writing is thinking on paper (Zinsser). Answer these in your own words and you'll own the book.</p>
    ${ADLER_QS.map(([k, q]) => `<label>${q}<textarea rows="3" data-ln="${k}" data-id="${b.id}">${esc(me.notes[k])}</textarea></label>`).join('')}
    <button class="btn primary" data-act="libNotesSave" data-id="${b.id}">Save notes</button>
  </section>`;
}

Object.assign(ACTIONS, {
  libSeg: b => { libSeg = b.dataset.v; libOpen = null; draft = null; render(false); },
  bookSpeak: b => {
    if (speaking) { const same = speakingBook === b.dataset.id; stopVoice(); if (same) return; }
    const book = BOOKS.find(x => x.id === b.dataset.id); speakingBook = book.id;
    const lines = bookScript(book);
    if ('mediaSession' in navigator) try { navigator.mediaSession.metadata = new MediaMetadata({ title: book.title, artist: book.author, album: 'Jadon OS · Library' }); } catch (e) { /* optional */ }
    if (premiumOn()) sayPremium(lines); else say(lines);
  },
  libBook: b => { libSeg = 'books'; libOpen = b.dataset.id; if (view !== 'library') view = 'library'; render(true); window.scrollTo(0, 0); },
  libBack: () => { libOpen = null; render(false); },
  libStatus: b => {
    const me = libBook(b.dataset.id), was = me.status;
    me.status = b.dataset.v; me.updated = new Date().toISOString(); save();
    if (me.status === 'read' && was !== 'read') { Sound.complete(); toast('Read · ' + bookById(b.dataset.id).title, notesDone(b.dataset.id) ? 'And you wrote it down. That\'s how it stays.' : 'Now answer the four questions, or it will fade.'); }
    else Sound.tap();
    checkAchievements(); render(false);
  },
  libRot: b => { const o = new Set(state.library.off), id = b.dataset.id; o.has(id) ? o.delete(id) : o.add(id); state.library.off = [...o]; save(); render(false); },
  libNotesSave: b => {
    const had = notesDone(b.dataset.id);
    document.querySelectorAll(`[data-ln][data-id="${b.dataset.id}"]`).forEach(el => { libBook(b.dataset.id).notes[el.dataset.ln] = el.value; });
    libBook(b.dataset.id).updated = new Date().toISOString(); save();
    if (notesDone(b.dataset.id) && !had) { Sound.complete(); toast('Notes complete', 'You\'ve analysed this book, not just read it.'); } else Sound.kept();
    checkAchievements();
  },
  lesson: b => ACTIONS.libBook(b),
});

// Notes autosave as you type, so nothing is lost if you switch tabs.
document.addEventListener('input', ev => {
  const el = ev.target;
  if (!el.dataset || !el.dataset.ln) return;
  libBook(el.dataset.id).notes[el.dataset.ln] = el.value;
  Storage.save(state);
});
