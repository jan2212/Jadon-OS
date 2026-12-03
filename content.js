// content.js: the starting content library and how the briefing picks from it.
// You curate everything in the app (Feed tab). This file only sets what a fresh install starts with.
//
// Kinds:   verse (scripture) · life (speak-life line) · headline (big word on Home) · reminder (your own rules)
// Tags let the briefing match content to the area you're weakest in this week.

const TAGS = ['faith', 'fear', 'discipline', 'purity', 'focus', 'peace', 'rest', 'identity', 'execution'];
const KINDS = { verse: 'Verse', life: 'Speak life', headline: 'Headline', reminder: 'Reminder' };

// Weakest area this week → which tags to prefer.
const AREA_TAGS = {
  exec: ['execution', 'fear'], spirit: ['purity', 'faith'], sleep: ['rest', 'discipline'],
  body: ['discipline'], mind: ['focus', 'peace'],
};

const BUILTIN_WALL = ['city-night', 'porsche-rain', 'cross-clouds', 'hand-light', 'names-of-god', 'porsche-studio', 'two-faces']
  .map(n => ({ id: 'w:' + n, src: `assets/wall/${n}.jpg` }));

// [kind, text, reference / small line, tags]
const DEFAULT_FEED = [
  // ---- Verses (KJV) ----
  ['verse', 'The fear of man bringeth a snare: but whoso putteth his trust in the LORD shall be safe.', 'Proverbs 29:25', 'fear faith'],
  ['verse', 'Trust in the LORD with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths.', 'Proverbs 3:5-6', 'faith'],
  ['verse', 'For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.', '2 Timothy 1:7', 'fear identity'],
  ['verse', 'But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you.', 'Matthew 6:33', 'faith execution'],
  ['verse', 'And whatsoever ye do in word or deed, do all in the name of the Lord Jesus, giving thanks to God and the Father by him.', 'Colossians 3:17', 'execution'],
  ['verse', 'If any of you lack wisdom, let him ask of God, that giveth to all men liberally, and upbraideth not; and it shall be given him.', 'James 1:5', 'focus faith'],
  ['verse', 'I can do all things through Christ which strengtheneth me.', 'Philippians 4:13', 'identity discipline'],
  ['verse', 'A little one shall become a thousand, and a small one a strong nation: I the LORD will hasten it in his time.', 'Isaiah 60:22', 'execution faith'],
  ['verse', 'Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.', 'Joshua 1:9', 'fear'],
  ['verse', 'There hath no temptation taken you but such as is common to man: but God is faithful, who will not suffer you to be tempted above that ye are able; but will with the temptation also make a way to escape, that ye may be able to bear it.', '1 Corinthians 10:13', 'purity'],
  ['verse', 'Wherewithal shall a young man cleanse his way? by taking heed thereto according to thy word.', 'Psalm 119:9', 'purity'],
  ['verse', 'I will set no wicked thing before mine eyes.', 'Psalm 101:3', 'purity focus'],
  ['verse', 'Watch and pray, that ye enter not into temptation: the spirit indeed is willing, but the flesh is weak.', 'Matthew 26:41', 'purity'],
  ['verse', 'What? know ye not that your body is the temple of the Holy Ghost which is in you, which ye have of God, and ye are not your own? For ye are bought with a price: therefore glorify God in your body.', '1 Corinthians 6:19-20', 'purity discipline'],
  ['verse', 'And let us not be weary in well doing: for in due season we shall reap, if we faint not.', 'Galatians 6:9', 'discipline execution'],
  ['verse', 'Commit thy works unto the LORD, and thy thoughts shall be established.', 'Proverbs 16:3', 'execution focus'],
  ['verse', 'Whatsoever thy hand findeth to do, do it with thy might.', 'Ecclesiastes 9:10', 'execution'],
  ['verse', 'The thoughts of the diligent tend only to plenteousness; but of every one that is hasty only to want.', 'Proverbs 21:5', 'execution focus'],
  ['verse', 'Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God. And the peace of God, which passeth all understanding, shall keep your hearts and minds through Christ Jesus.', 'Philippians 4:6-7', 'peace'],
  ['verse', 'Thou wilt keep him in perfect peace, whose mind is stayed on thee: because he trusteth in thee.', 'Isaiah 26:3', 'peace focus'],
  ['verse', 'Be still, and know that I am God.', 'Psalm 46:10', 'peace'],
  ['verse', 'It is vain for you to rise up early, to sit up late, to eat the bread of sorrows: for so he giveth his beloved sleep.', 'Psalm 127:2', 'rest'],
  ['verse', 'It is of the LORD’S mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.', 'Lamentations 3:22-23', 'rest identity'],
  ['verse', 'How long wilt thou sleep, O sluggard? when wilt thou arise out of thy sleep?', 'Proverbs 6:9', 'discipline rest'],
  ['verse', 'But I keep under my body, and bring it into subjection.', '1 Corinthians 9:27', 'discipline'],
  ['verse', 'For do I now persuade men, or God? or do I seek to please men? for if I yet pleased men, I should not be the servant of Christ.', 'Galatians 1:10', 'fear'],
  ['verse', 'The wicked flee when no man pursueth: but the righteous are bold as a lion.', 'Proverbs 28:1', 'fear identity'],
  ['verse', 'And be not conformed to this world: but be ye transformed by the renewing of your mind.', 'Romans 12:2', 'focus identity'],
  ['verse', 'Therefore if any man be in Christ, he is a new creature: old things are passed away; behold, all things are become new.', '2 Corinthians 5:17', 'identity purity'],
  ['verse', 'For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.', 'Jeremiah 29:11', 'faith peace'],

  // ---- Speak life ----
  ['life', 'You are not behind. You are being built.', '', 'identity'],
  ['life', 'God finishes what He starts. So will you.', '', 'execution faith'],
  ['life', 'Their opinion is not your assignment.', '', 'fear'],
  ['life', 'You are a son, not a slave to your urges.', '', 'purity identity'],
  ['life', 'Small and faithful beats big and scattered.', '', 'execution focus'],
  ['life', 'One decision today. Make it before noon.', '', 'focus'],
  ['life', 'Rest is obedience too. Lights out on time.', '', 'rest'],
  ['life', 'Say the hard thing kindly, and say it today.', '', 'fear'],
  ['life', 'The phone can wait. Your calling can’t.', '', 'focus purity'],
  ['life', 'Build quietly. Let the work speak.', '', 'execution'],
  ['life', 'Train the body like it belongs to God. It does.', '', 'discipline'],
  ['life', 'Yesterday doesn’t get a vote. Today does.', '', 'identity purity'],
  ['life', 'Ask for wisdom, then act on it.', '', 'focus faith'],
  ['life', 'Grace covers the slip. Discipline closes the door.', '', 'purity discipline'],
  ['life', 'You don’t need more time. You need fewer things.', '', 'focus execution'],
  ['life', 'Lead yourself first.', '', 'discipline'],
  ['life', 'Trust the timing. Do the work.', '', 'faith execution'],
  ['life', 'Bold is the default. Fear is just noise.', '', 'fear identity'],
  ['life', 'Peace is not the absence of pressure. It’s Who you trust under it.', '', 'peace'],
  ['life', 'You were made for more than the scroll.', '', 'focus'],

  // ---- Headlines (text · small line above) ----
  ['headline', 'LOCK IN.', 'it’s never too late to', 'focus execution discipline'],
  ['headline', 'GOD’S PLAN.', 'Isaiah 60:22', 'faith execution'],
  ['headline', 'TRUST IN GOD.', '', 'faith peace'],
  ['headline', 'BUILD IN SILENCE.', '', 'execution'],
  ['headline', 'NO FEAR OF MAN.', 'Proverbs 29:25', 'fear'],
  ['headline', 'STAY READY.', '', 'discipline'],
  ['headline', 'FINISH.', 'Galatians 6:9', 'execution discipline'],
  ['headline', 'BE STILL.', 'Psalm 46:10', 'peace rest'],
  ['headline', 'BOLD AS A LION.', 'Proverbs 28:1', 'fear identity'],
  ['headline', 'NEW MERCIES.', 'Lamentations 3:23', 'identity purity rest'],
  ['headline', 'GUARD YOUR EYES.', 'Psalm 101:3', 'purity'],

  // ---- Reminders (your rules) ----
  ['reminder', 'Bible before phone.', '', 'faith focus'],
  ['reminder', 'Phone charges outside the bedroom.', '', 'rest purity'],
  ['reminder', 'Write tomorrow’s one objective before bed.', '', 'execution'],
  ['reminder', 'Protein at the first meal.', '', 'discipline'],
  ['reminder', 'When you feel the pull: stand up, leave the room, message someone.', '', 'purity'],
];

function defaultFeed() {
  return {
    items: DEFAULT_FEED.map(([kind, text, ref, tags], i) => ({ id: 'd' + i, kind, text, ref, tags: tags.split(' ').filter(Boolean), on: true, star: false, src: 'default' })),
    wallOff: [],      // ids of built-in images you switched off
    myImages: [],     // [{id, on}] your own images (stored on the phone in IndexedDB)
  };
}

// Stable "random": the same seed always gives the same pick, so the briefing doesn't change on every reload.
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

function pickContent(feed, kind, seed, focusTags) {
  const pool = feed.items.filter(x => x.on && x.kind === kind);
  const pref = focusTags && focusTags.length ? pool.filter(x => x.tags.some(t => focusTags.includes(t))) : [];
  const from = pref.length ? pref : pool;
  if (!from.length) return null;
  const weighted = from.flatMap(x => x.star ? [x, x, x] : [x]);   // starred items show up 3x as often
  return weighted[hash(seed + kind) % weighted.length];
}

function focusArea(st) {
  const a = AREAS.find(([k]) => st[k].level === 'off') || AREAS.find(([k]) => st[k].level === 'slip');
  return a ? a[0] : null;
}

function wallPool(feed, includeOff) {
  return [
    ...BUILTIN_WALL.filter(w => includeOff || !feed.wallOff.includes(w.id)).map(w => ({ ...w, on: !feed.wallOff.includes(w.id) })),
    ...feed.myImages.filter(m => includeOff || m.on).map(m => ({ id: m.id, mine: true, on: m.on })),
  ];
}
