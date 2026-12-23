// life.js: the instrument layer. Dot-matrix numbers, dotted rings and bars, status pills, and scroll reveal.
// Every helper returns plain markup. Styles live in life.css. Remove both files' tags and the app still works
// (the views fall back to plain numbers).

// 5×7 dot font. Each glyph is 7 rows of bits; narrow glyphs are narrower.
const DM_FONT = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  '%': ['11000', '11001', '00010', '00100', '01000', '10011', '00011'],
  '/': ['00001', '00001', '00010', '00100', '01000', '10000', '10000'],
  'd': ['00001', '00001', '01101', '10011', '10001', '10011', '01101'],
  'h': ['10000', '10000', '10110', '11001', '10001', '10001', '10001'],
  'k': ['10000', '10000', '10010', '10100', '11000', '10100', '10010'],
  'm': ['00000', '00000', '11010', '10101', '10101', '10001', '10001'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '-': ['000', '000', '000', '111', '000', '000', '000'],
  '.': ['0', '0', '0', '0', '0', '0', '1'],
  ',': ['0', '0', '0', '0', '0', '1', '1'],
  ':': ['0', '0', '1', '0', '1', '0', '0'],
  ' ': ['00', '00', '00', '00', '00', '00', '00'],
};

// dm('42%') → an LED-style number. Unlit dots stay faintly visible: that's the texture.
// Falls back to plain text if a character isn't in the font.
function dm(str, cls = '') {
  const s = String(str).replace(/[–—]/g, '-');
  if (![...s].every(c => DM_FONT[c])) return `<b class="dmtxt ${cls}">${esc(s)}</b>`;
  let x = 0, dots = '', col = 0;
  for (const c of s) {
    const g = DM_FONT[c], w = g[0].length;
    for (let cx = 0; cx < w; cx++, col++) for (let y = 0; y < 7; y++)
      dots += `<circle cx="${x + cx + .5}" cy="${y + .5}" r=".36"${g[y][cx] === '1' ? ` class="on" style="--c:${col}"` : ''}/>`;
    x += w + 1;
  }
  return `<svg class="dm ${cls}" viewBox="0 0 ${Math.max(1, x - 1)} 7" preserveAspectRatio="xMinYMid meet" role="img" aria-label="${esc(s)}">${dots}</svg>`;
}

// A ring of dots: p = 0..1. Lit dots run clockwise from 12 o'clock.
function dring(p, inner = '', cls = '') {
  const N = 40, r = 26, lit = Math.round(Math.max(0, Math.min(1, p || 0)) * N);
  let dots = '';
  for (let i = 0; i < N; i++) {
    const a = -Math.PI / 2 + i / N * Math.PI * 2;
    dots += `<circle cx="${(32 + r * Math.cos(a)).toFixed(2)}" cy="${(32 + r * Math.sin(a)).toFixed(2)}" r="1.5"${i < lit ? ` class="on" style="--c:${i}"` : ''}/>`;
  }
  return `<div class="dring ${cls}"><svg viewBox="0 0 64 64" aria-hidden="true">${dots}</svg><div class="dri">${inner}</div></div>`;
}

// Columns of dots, lit from the bottom. vals: numbers (null = no data). Optional labels under each column.
function dbars(vals, { max, h = 8, labels, hi } = {}) {
  const top = max || Math.max(1, ...vals.filter(v => v != null));
  return `<div class="dbars" style="--h:${h}">${vals.map((v, i) => {
    const lit = v == null ? 0 : Math.max(v > 0 ? 1 : 0, Math.round(v / top * h));
    return `<div class="dcol ${v == null ? 'none' : ''} ${hi === i ? 'hi' : ''}" title="${v == null ? '' : esc(String(v))}">
      ${Array.from({ length: h }, (_, j) => `<i class="${h - j <= lit ? 'on' : ''}" style="--c:${i}"></i>`).join('')}
      ${labels ? `<span>${esc(labels[i])}</span>` : ''}</div>`;
  }).join('')}</div>`;
}

// A dotted line: one dot per value (null = gap), faint dot grid behind, optional dotted average line.
function dline(vals, { avg: line } = {}) {
  const xs = vals.map((v, i) => [i, v]).filter(x => x[1] != null);
  if (!xs.length) return '';
  const lo = Math.min(...xs.map(x => x[1])), hi = Math.max(...xs.map(x => x[1])), span = hi - lo || 1;
  const X = 8, W = Math.max(2, vals.length - 1) * X, H = 24, y = v => (H - 2 - (v - lo) / span * (H - 4)).toFixed(2);
  let g = '';
  for (let x = 0; x <= W; x += X) for (let yy = 2; yy <= H - 2; yy += 4) g += `<circle class="g" cx="${x}" cy="${yy}" r=".35"/>`;
  const last = xs[xs.length - 1][0];
  const dots = xs.map(([i, v]) => `<circle class="v ${i === last ? 'last' : ''}" cx="${i * X}" cy="${y(v)}" r="${i === last ? 1.6 : 1.1}" style="--c:${i}"/>`).join('');
  const av = line != null ? `<line class="avg" x1="0" x2="${W}" y1="${y(line)}" y2="${y(line)}"/>` : '';
  return `<svg class="dline" viewBox="-2 0 ${W + 4} ${H}" aria-hidden="true">${g}${av}${dots}</svg>`;
}

// A row of dots, one per item: 'on' | 'off' | 'bad' | '' (empty).
const drow = states => `<div class="drow">${states.map((s, i) => `<i class="${s}" style="--c:${i}"></i>`).join('')}</div>`;

// Status pill: kind = 'live' (ember pulse) | 'ok' (verdigris) | 'warn' (loss red) | '' (plain).
const pill = (text, kind = '') => `<span class="pill ${kind}"><i></i>${esc(text)}</span>`;

// Numbered instrument card header: "01 · Agent status ········ LIVE"
const ihead = (n, label, right = '') => `<div class="ihead"><span class="inum">${String(n).padStart(2, '0')}</span><span class="ilab">${esc(label)}</span>${right}</div>`;

// The huge outlined word behind a page head.
const watermark = w => `<div class="wm" aria-hidden="true">${esc(w)}</div>`;

// 14 days of a system: on (ran) · c (caught) · bad (missed / ran me) · now (today) · '' (not yet). review = the R ring at the end.
const trialRow = (states, { review = true } = {}) =>
  `<div class="trial ${review ? '' : 'nor'}" role="img" aria-label="Last 14 days">${states.map(s => `<i class="${s}"></i>`).join('')}${review ? '<u>R</u>' : ''}</div>`;

// The insight slot (spec 12): one line a model wrote, from state.insights[key]. Empty renders nothing. Model text is
// italic serif behind a dotted brass rule, so it can never be mistaken for a number the app computed.
function insight(key) {
  const x = state.insights && state.insights[key];
  if (!x || !x.text) return '';
  return `<div class="insight" aria-live="polite"><div class="ins-h">Jarvis · read</div><p class="ins-t">${esc(x.text)}</p>
    ${x.src || x.at ? `<div class="ins-f"><span class="src">${esc(x.src || '')}</span><span>${x.at ? esc(relDay(String(x.at).slice(0, 10))) : ''}</span></div>` : ''}</div>`;
}

// Bottom sheet on phone, centred dialog on desktop. One at a time. Focus goes to the title and comes back to the opener.
let sheetOpener = null;
function openSheet(html, { label = 'Dialog', cls = '' } = {}) {
  let w = document.getElementById('sheetwrap');
  const fresh = !w;
  if (fresh) {
    sheetOpener = document.activeElement;
    w = document.createElement('div'); w.id = 'sheetwrap';
    w.innerHTML = '<div class="sheetscrim" data-act="sheetClose"></div><div class="sheet" role="dialog" aria-modal="true"></div>';
    document.body.appendChild(w);
    document.body.classList.add('sheet-open');
  }
  const s = w.querySelector('.sheet');
  s.className = 'sheet' + (cls ? ' ' + cls : '');
  s.setAttribute('aria-label', label);
  s.innerHTML = html;
  if (fresh) { const h = s.querySelector('h3') || s; h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
}
function closeSheet() {
  const w = document.getElementById('sheetwrap');
  if (!w) return;
  const wasSteady = !!w.querySelector('.sheet.steady');
  w.remove(); document.body.classList.remove('sheet-open');
  if (wasSteady && typeof steadyClosed === 'function') steadyClosed();
  if (sheetOpener && document.contains(sheetOpener)) sheetOpener.focus({ preventScroll: true });
  sheetOpener = null;
}
document.addEventListener('keydown', e => {
  const w = document.getElementById('sheetwrap');
  if (!w) return;
  if (e.key === 'Escape') { closeSheet(); return; }
  if (e.key === 'Tab') {   // keep Tab inside the sheet
    const f = [...w.querySelectorAll('button, input, textarea, select, [tabindex]')].filter(x => !x.disabled);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
});

// Hold to commit: a button with data-hold="actionName" fires only after a 0.7 s press, so a statement isn't a stray tap.
// The dots under the label fill while you hold (they show progress, so they stay on with reduced motion). Keyboard: Enter runs it.
const HOLD_MS = 700;
const holdBtn = (act, label, attrs = '', cls = '') =>
  `<button class="btn hold ${cls}" data-hold="${act}" ${attrs}><span>${esc(label)}</span><span class="hdots">${'<i></i>'.repeat(10)}</span></button>`;
let holdT = null, holdEl = null;
function holdEnd(fire) {
  clearTimeout(holdT); holdT = null;
  if (holdEl) { holdEl.classList.remove('holding'); if (!fire) holdEl.classList.add('drain'); const el = holdEl; setTimeout(() => el.classList.remove('drain'), 220); }
  holdEl = null;
}
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-hold]');
  if (!b || b.disabled) return;
  holdEl = b; b.classList.remove('drain'); b.classList.add('holding');
  holdT = setTimeout(() => { const el = holdEl; holdEnd(true); if (el && ACTIONS[el.dataset.hold]) { el.classList.add('held'); ACTIONS[el.dataset.hold](el); } }, HOLD_MS);
});
['pointerup', 'pointerleave', 'pointercancel'].forEach(t => document.addEventListener(t, e => { if (holdT && (t !== 'pointerleave' || e.target === holdEl)) holdEnd(false); }, true));
document.addEventListener('click', e => {   // keyboard activation (detail 0) runs it straight away
  const b = e.target.closest('[data-hold]');
  if (b && e.detail === 0 && !b.disabled && ACTIONS[b.dataset.hold]) ACTIONS[b.dataset.hold](b);
});

// Scroll reveal: sections below the fold rise in as you reach them. Off for reduced motion.
let revealObs = null;
function lifeReveal(root) {
  if (reduceMotion || !('IntersectionObserver' in window) || window.__noReveal) return;
  if (revealObs) revealObs.disconnect();
  revealObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); revealObs.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  const fold = window.innerHeight;
  root.querySelectorAll(':scope > section, :scope > div, .icard').forEach(el => {
    if (el.classList.contains('hero') || el.getBoundingClientRect().top < fold * .92) return;
    el.classList.add('rv'); revealObs.observe(el);
  });
}
