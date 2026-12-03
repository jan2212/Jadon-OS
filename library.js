// library.js: the books, distilled. Jadon OS is the source; you shouldn't need to go elsewhere.
// Each book: thesis, principles (idea + how to apply), a verified quote, and how the OS uses it.
// Principles carry the same tags as the Feed, so the daily lesson matches your weakest area.
// Quotes were checked against the source texts. Everything else is a summary in plain words.

const PILLARS = {
  faith: 'Faith', man: 'Manhood', mind: 'Mind', body: 'Body', exec: 'Execution', people: 'People', power: 'Power & its dangers',
};

const BOOKS = [
  // ===================== FAITH =====================
  { id: 'hughes', pillar: 'faith', title: 'Disciplines of a Godly Man', author: 'R. Kent Hughes',
    thesis: 'Godliness is not a mood. It is trained. Paul uses an athletic word: discipline yourself like a man in the gym, by grace and not by legalism, across purity, the mind, prayer, the tongue, work, friendship and leadership.',
    quote: ['…a word with the smell of the gym in it, the sweat of a good workout.', 'on 1 Timothy 4:7'],
    principles: [
      { t: 'Sweat for godliness', x: '"Discipline yourself for the purpose of godliness" (1 Tim 4:7). Spiritual strength is built the way physical strength is: reps, resistance, consistency.', a: 'Bible before phone, every day. Treat it like a training session you don\'t skip.', tags: ['faith', 'discipline'] },
      { t: 'Purity is won before the moment', x: 'Men fall through a slow setup: idle time, unguarded eyes, private fantasy, then the act. Joseph didn\'t debate temptation. He ran.', a: 'Remove the setup: phone out of the bedroom, no idle late-night scrolling. When it rises, leave the room.', tags: ['purity', 'discipline'] },
      { t: 'Guard the mind', x: 'You become what you feed your mind. Hours of entertainment against minutes of Scripture produce a predictable man.', a: 'Compare your scroll minutes with your Bible and reading minutes. The ratio is the forecast.', tags: ['focus', 'purity'] },
      { t: 'Integrity is wholeness', x: 'Integrity means being the same man in private as in public. Small lies and cut corners are cracks in the foundation.', a: 'Log honestly, including the bad days. Honesty in small things trains honesty in large ones.', tags: ['identity'] },
      { t: 'Master the tongue', x: 'James 3: the tongue steers the whole life like a rudder. Discipline of speech is a mark of maturity.', a: 'Say what you mean, kindly and directly. No gossip, no sarcasm as a weapon.', tags: ['fear', 'identity'] },
      { t: 'Friendship among men', x: 'Most men have acquaintances, not friends. A godly man needs brothers who know his struggles and will call him out.', a: 'Name one man who knows your real battles. If there isn\'t one, that\'s this month\'s project.', tags: ['faith'] },
      { t: 'Discipline by grace', x: 'Legalism trains pride and despair. Grace trains joy. You discipline yourself because you are loved, not to earn love.', a: 'After a slip: confess, receive grace, get back to the reps. No self-punishment rituals.', tags: ['identity', 'purity'] },
    ],
    os: 'The Bible and purity standards, the reset protocol after a slip, and Today\'s order.' },

  { id: 'munroe', pillar: 'faith', title: 'Understanding the Purpose and Power of Men', author: 'Myles Munroe',
    thesis: 'You cannot know what a man is for by asking culture. Ask the Creator. Adam was placed in the garden, in God\'s presence, before Eve: to dwell with God, work, cultivate, protect, receive the word and teach it.',
    quote: ['Where purpose is not known, abuse is inevitable.', 'purpose principle 4'],
    principles: [
      { t: 'Purpose before performance', x: 'If you don\'t know what something is for, you will misuse it. A man who doesn\'t know his purpose misuses his strength, his sexuality and his time.', a: 'Write your vision in Become. It\'s the purpose statement everything else serves.', tags: ['identity', 'faith'] },
      { t: 'Ask the Creator, not the creation', x: 'The maker defines the product. Your purpose is found in God\'s mind, not in comparison or in trends.', a: 'When you\'re unsure about a direction, pray and read before you poll people.', tags: ['faith', 'fear'] },
      { t: 'The presence comes first', x: 'Man was placed in God\'s presence (the garden) before he was given work or a wife. Everything flows from that source.', a: 'Morning order: presence (Bible, prayer), then work, then everything else.', tags: ['faith'] },
      { t: 'Work is not the curse', x: 'Adam was given work before the fall: to cultivate and keep. Work is part of a man\'s design, not a punishment.', a: 'Treat your main project as cultivation. Show up even when it\'s dull.', tags: ['execution'] },
      { t: 'Protector and teacher', x: 'Man was given the instruction and the responsibility to guard what was entrusted to him, and to pass it on.', a: 'Ask: who am I responsible for, and am I guarding them, myself included?', tags: ['identity'] },
    ],
    os: 'Your vision statement, identity statements, and the morning order (Bible before the phone).' },

  { id: 'wilkinson', pillar: 'faith', title: 'The Dream Giver', author: 'Bruce Wilkinson',
    thesis: 'A parable. Ordinary lives in the Land of Familiar until he accepts the Big Dream the Dream Giver placed in him. To reach it he must leave his Comfort Zone, face Border Bullies, endure the Wasteland, rest in the Sanctuary, fight in the Valley of Giants, and give the dream back to God before he receives it fully. (Your PDF of this book was damaged, so this summary is written from the published book.)',
    principles: [
      { t: 'The dream is given', x: 'The Big Dream isn\'t invented. It is placed in you by God, for a Big Need in the world.', a: 'Ask: what need do I see that won\'t leave me alone? That\'s where the dream points.', tags: ['faith', 'identity'] },
      { t: 'Comfort is a border', x: 'Every dream starts with leaving the Comfort Zone. The discomfort is not a sign you\'re wrong. It\'s the border.', a: 'The fear you feel before the hard call is the border. Cross it today.', tags: ['fear', 'execution'] },
      { t: 'Border Bullies', x: 'People who love you will often oppose the dream: from fear, not malice. Hear them, but don\'t let them hold the map.', a: 'Note where fear of man showed up this week (Sunday review). Name the bully, keep going.', tags: ['fear'] },
      { t: 'The Wasteland trains you', x: 'After the first step comes a long dry stretch where nothing seems to work. It is where faith and character are built.', a: 'Day 30 to 60 of a project feels like the Wasteland. That\'s why the 90-day lock exists.', tags: ['discipline', 'faith', 'execution'] },
      { t: 'Surrender the dream', x: 'At the lowest point, Ordinary gives the dream back to the Dream Giver. Then it becomes God\'s work through him, not his ego project.', a: 'Pray over your main project by name: "It\'s yours. Use me."', tags: ['faith', 'peace'] },
      { t: 'Giants are expected', x: 'The Valley of Giants is where the dream meets real opposition. Giants are faced in God\'s strength, one at a time.', a: 'List the giant in front of the project. One action against it this week.', tags: ['fear', 'execution'] },
    ],
    os: 'Projects (the 90-day lock carries you through the Wasteland), weekly fear review.' },

  { id: 'karamazov', pillar: 'faith', title: 'The Brothers Karamazov', author: 'Fyodor Dostoevsky',
    thesis: 'Three brothers, three answers to God and freedom: Dmitri\'s passion, Ivan\'s reason without God, Alyosha\'s faith expressed as love. Through Father Zosima the novel argues that the remedy for doubt is not argument but active love, and that each of us is responsible for all.',
    quote: ['Above all, don\'t lie to yourself. The man who lies to himself and listens to his own lie comes to such a pass that he cannot distinguish the truth within him, or around him…', 'Father Zosima'],
    principles: [
      { t: 'Don\'t lie to yourself', x: 'Self-deception is the root. The man who believes his own excuses loses the ability to see truth, then loses respect for himself and others.', a: 'Your log is the anti-lie. Record the real number, not the one you wish was true.', tags: ['identity', 'purity'] },
      { t: 'Active love', x: 'Asked how to be sure of faith, Zosima answers: by the experience of active love. Love in dreams wants quick heroics and applause. Active love is labour and patience.', a: 'One concrete act of love today, done quietly.', tags: ['faith'] },
      { t: 'Responsible for all', x: 'Zosima\'s brother teaches that each man is responsible to all men for all and everything. It ends blame and begins ownership.', a: 'In the weekly review, write what you own about the bad week, not what others did.', tags: ['identity'] },
      { t: 'Ivan\'s warning', x: 'Ivan\'s brilliant reasoning without God ends in "everything is permitted" and then in his own torment. Intellect without humility destroys the thinker.', a: 'Read the hard books, but read them on your knees.', tags: ['faith', 'focus'] },
      { t: 'Dmitri\'s fall and rise', x: 'Dmitri is ruled by passion and shame, yet he wants to be good. His suffering becomes the path to his renewal.', a: 'Your worst pattern isn\'t your identity. It can become your testimony.', tags: ['purity', 'identity'] },
    ],
    os: 'Honest logging, the weekly review, and how defeat is handled.' },

  // ===================== MANHOOD =====================
  { id: 'eldredge', pillar: 'man', title: 'Wild at Heart', author: 'John Eldredge',
    thesis: 'God made men with three desires: a battle to fight, an adventure to live, a beauty to rescue. Underneath every man is the question "Do I have what it takes?" A father wound and the safety of the Poser leave it unanswered. Only the Father can answer it.',
    quote: ['What makes you come alive? If you could do what you\'ve always wanted to do, what would it be?', 'on calling'],
    principles: [
      { t: 'A battle to fight', x: 'Men need something worth fighting for. Without a battle, the warrior heart goes passive or turns on itself.', a: 'Your main project is your battle. Name the enemy it defeats.', tags: ['execution', 'identity'] },
      { t: 'Adam\'s sin was silence', x: 'Adam stood by and said nothing while Eve was deceived. The core male failure is passivity: refusing to step in and risk.', a: 'Where are you silent when you should speak? That\'s the Spoke up standard.', tags: ['fear'] },
      { t: 'The question', x: '"Do I have what it takes?" Every man carries it. Men seek the answer from women, money or performance, which can\'t give it.', a: 'Notice when you look to a woman or to applause for validation. Take the question to God.', tags: ['identity', 'purity'] },
      { t: 'Drop the Poser', x: 'Men build a false self to hide the wound, either hard or nice. The poser feels safe but kills the heart.', a: 'One conversation this week where you drop the act.', tags: ['identity', 'fear'] },
      { t: 'Calling is written on the heart', x: 'Ask what makes you come alive. Desire, surrendered to God, points to calling.', a: 'Write down what makes you come alive. Compare it with how you spent this week.', tags: ['identity', 'faith'] },
    ],
    os: 'The Spoke up standard, the main project as your battle, identity work in Become.' },

  { id: 'newell', pillar: 'man', title: 'The Code of Man', author: 'Waller R. Newell',
    thesis: 'Drawing on the classical and Western tradition, Newell argues that real manliness is the honourable channelling of male energy into five things: love, courage, pride, family and country. That means neither brute machismo nor a man with the energy taken out of him.',
    principles: [
      { t: 'Love', x: 'Honourable love is a school of character. A man becomes worthy of what he loves by restraining himself and serving.', a: 'Let your standards be shaped by who you want to deserve.', tags: ['purity', 'identity'] },
      { t: 'Courage', x: 'Courage is the virtue that makes the others possible. Without it, every good intention fails under pressure.', a: 'Daily: one small act of courage. Make the call, ask the question, say no.', tags: ['fear'] },
      { t: 'Proper pride', x: 'Not vanity, but self-respect: holding yourself to a standard because of who you are. Classical honour belongs to the man who claims greatness and deserves it.', a: 'Keep the standard because it\'s yours, not because anyone\'s watching.', tags: ['identity', 'discipline'] },
      { t: 'Family', x: 'A man\'s strength finds its fullest form in protecting and providing for the people entrusted to him.', a: 'Build habits now that your future family will depend on.', tags: ['identity'] },
      { t: 'Country and duty', x: 'Manliness serves something beyond the self: community, nation, the common good.', a: 'Your work should serve people, not only your ego. Who does your project serve?', tags: ['execution'] },
    ],
    os: 'The identity statements and the "Why this, now? Who does it serve?" question on projects.' },

  { id: 'ong', pillar: 'man', title: 'Fighting for Life', author: 'Walter J. Ong',
    thesis: 'A Jesuit scholar\'s study of "adversativeness": contest runs deep in biology, education and consciousness, and especially in male identity, which is felt as something won by proving oneself against opposition. Contest can be destructive, or it can be ritualised into growth.',
    principles: [
      { t: 'Masculinity is felt as earned', x: 'Men tend to experience manhood as something achieved through trial, not simply given. That fuels drive and insecurity alike.', a: 'Pick worthy trials (training, building, speaking) so the need to prove yourself goes somewhere good.', tags: ['identity', 'discipline'] },
      { t: 'Choose your contest', x: 'The urge to compete will express itself. Left unchosen, it becomes petty rivalry or online combat.', a: 'Compete with yesterday\'s version of you. The Stats tab is your scoreboard.', tags: ['focus', 'execution'] },
      { t: 'Ceremonial contest', x: 'Ritualised contest (sport, debate, disputation) turns aggression into skill and keeps people safe.', a: 'Train hard. Your body is the safest arena for aggression.', tags: ['discipline'] },
      { t: 'Contest sharpens thought', x: 'Western learning grew through debate: testing ideas against opposition.', a: 'Argue against your own plan before you commit to it.', tags: ['focus'] },
    ],
    os: 'Stats as your scoreboard against yourself, training as an outlet.' },

  { id: 'tomassi', pillar: 'man', title: 'The Rational Male', author: 'Rollo Tomassi',
    lens: 'Read with discernment. It has useful observations about frame, mission and the trap of seeking validation. Its cynicism about women, and practices like "plate theory" (dating several women at once), contradict Christ and your purity standard, so they are rejected here.',
    thesis: 'A secular manosphere book on intersexual dynamics. Its useful core for a Christian man: hold your own frame, make your mission central, and don\'t build your life around winning a woman\'s approval.',
    principles: [
      { t: 'Hold your frame', x: 'Frame is whose reality defines the relationship. Men who surrender all frame to win approval lose respect, including their own.', a: 'Decide your values before the relationship, not during it. Make Christ your frame.', tags: ['identity', 'fear'] },
      { t: 'Beware oneitis', x: 'Obsessing over one woman before there\'s any commitment makes her the centre of your life and makes you needy.', a: 'If a woman occupies your mind more than your mission, rebalance: mission and God first.', tags: ['focus', 'purity'] },
      { t: 'Mission first', x: 'A man with direction is more attractive and more stable than a man whose direction is a woman.', a: 'Your main project and goals are not just productivity. They\'re part of becoming a man worth following.', tags: ['execution', 'identity'] },
      { t: 'Self-improvement is not for her', x: 'Improve because it\'s right and because it\'s yours, not as a strategy to be chosen.', a: 'Lift, read, build, pray. For God and yourself first.', tags: ['discipline', 'identity'] },
    ],
    os: 'Identity work, and the Nice Guy signal in your log (Spoke up).' },

  // ===================== MIND =====================
  { id: 'frankl', pillar: 'mind', title: 'Man\'s Search for Meaning', author: 'Viktor E. Frankl',
    thesis: 'Frankl survived the Nazi camps and saw that those with a why endured. Meaning is found in three ways: in work or deeds, in love, and in the attitude we take toward suffering we cannot avoid. Logotherapy points a man toward meaning, not toward pleasure or power.',
    quote: ['…everything can be taken from a man but one thing: the last of the human freedoms, to choose one\'s attitude in any given set of circumstances, to choose one\'s own way.', 'Part One'],
    principles: [
      { t: 'The last freedom', x: 'Circumstances can strip everything except your choice of response. That freedom is never confiscated.', a: 'In Steady, before any tool, decide: how will I respond to this?', tags: ['peace', 'identity'] },
      { t: 'A why carries any how', x: 'Frankl quotes Nietzsche: "He who has a why to live can bear with almost any how." People without meaning collapse first.', a: 'Reread your vision when discipline gets hard. The why carries the how.', tags: ['faith', 'discipline'] },
      { t: 'Three sources of meaning', x: 'Meaning comes from creating a work or doing a deed, from loving someone, and from the courage you show in suffering you cannot avoid.', a: 'On a low-morale day ask: what can I create, whom can I love, how can I bear this well?', tags: ['identity', 'peace'] },
      { t: 'The existential vacuum', x: 'Boredom and emptiness are the modern disease. Men fill the vacuum with pleasure, distraction and power.', a: 'When bored and drifting toward the phone or porn, you\'re in the vacuum. Fill it with meaning.', tags: ['purity', 'focus'] },
      { t: 'Paradoxical intention', x: 'For anticipatory anxiety, Frankl had patients intend the very thing they feared, with humour, which drained its power.', a: 'Afraid of looking foolish when you speak up? Decide to be gloriously awkward. The fear shrinks.', tags: ['fear', 'peace'] },
    ],
    os: 'Steady, the vision statement, and reframing low-morale days.' },

  { id: 'dweck', pillar: 'mind', title: 'Mindset', author: 'Carol S. Dweck',
    thesis: 'A fixed mindset believes abilities are set, so every challenge is a verdict. A growth mindset believes abilities are built through effort, strategy and help from others, so every challenge is training. The mindset you hold shapes how you meet failure.',
    quote: ['This growth mindset is based on the belief that your basic qualities are things you can cultivate through your efforts, your strategies, and help from others.', 'chapter 1'],
    principles: [
      { t: 'Verdict or training?', x: 'In the fixed mindset, failure says "you are a failure". In the growth mindset it says "you haven\'t got there yet".', a: 'Low day score? It\'s a training result, not a verdict. Adjust the strategy.', tags: ['identity'] },
      { t: 'Effort is the path', x: 'Fixed-mindset people see effort as proof they lack talent. Growth-mindset people see effort as the thing that builds talent.', a: 'Value the reps. The heatmap is a picture of effort.', tags: ['discipline'] },
      { t: 'Seek challenge', x: 'The fixed mindset avoids hard things to protect its image. The growth mindset seeks stretch.', a: 'Pick the goal that scares you a little. Make it the one you set.', tags: ['fear', 'execution'] },
      { t: 'Criticism is information', x: 'The growth mindset learns from feedback instead of defending against it.', a: 'When someone corrects you, ask one follow-up question before defending yourself.', tags: ['identity', 'fear'] },
      { t: 'Others\' success is inspiration', x: 'The fixed mindset is threatened by others\' success. The growth mindset studies it.', a: 'Envy someone? Study what they did, then copy one habit.', tags: ['focus'] },
    ],
    os: 'How defeat is framed everywhere: data, not identity.' },

  { id: 'syed', pillar: 'mind', title: 'Black Box Thinking', author: 'Matthew Syed',
    thesis: 'Aviation became extraordinarily safe because every failure is investigated (the black box) and the lessons spread. Fields that hide failure behind blame and ego stay in "closed loops" and repeat their mistakes. Progress requires facing failure, testing and iterating.',
    principles: [
      { t: 'Open the black box', x: 'After a failure, aviation asks "what happened and why?" without blame. That is how the whole system improves.', a: 'After a slip or a bad day, run the box: what was the state, the trigger, the time?', tags: ['identity', 'purity'] },
      { t: 'Closed loops', x: 'When failure is denied or reinterpreted, nothing is learned, and the same mistake comes back.', a: 'If the same pattern keeps returning, you\'re in a closed loop. Look at Insights → Before a slip.', tags: ['focus'] },
      { t: 'Cognitive dissonance', x: 'Smart people protect their self-image by explaining failures away, and the more invested they are, the harder they do it.', a: 'Watch for "that day didn\'t count". It counted.', tags: ['identity'] },
      { t: 'Marginal gains', x: 'Break performance into parts and improve each one by a small amount. The gains compound.', a: 'Don\'t fix everything. Raise one standard by 10 points this month.', tags: ['execution', 'discipline'] },
      { t: 'Test, don\'t guess', x: 'Iterating through trial and error beats top-down genius. Run small experiments.', a: 'Try one change for two weeks (phone out of the bedroom), then check the data.', tags: ['execution', 'focus'] },
    ],
    os: 'The reset protocol, Insights, and the correlation engine.' },

  { id: 'ruggiero', pillar: 'mind', title: 'The Art of Thinking', author: 'Vincent Ryan Ruggiero',
    thesis: 'Thinking is a skill in four parts: be aware (of your habits and errors), be creative (produce many ideas), be critical (evaluate them honestly), and communicate them persuasively.',
    principles: [
      { t: 'Be aware', x: 'Most poor thinking comes from habits we don\'t notice: conformity, face-saving, resisting change, assuming "mine is better".', a: 'When you notice you\'re defending an idea out of pride, stop and examine it.', tags: ['focus', 'identity'] },
      { t: 'Quantity, then quality', x: 'Creative thinking produces many ideas before judging any. The first idea is rarely the best.', a: 'Stuck deciding? Write 10 options before picking one.', tags: ['focus'] },
      { t: 'Opinions differ in quality', x: 'Not all opinions are equal. The test is evidence and reasoning, not how strongly it\'s felt.', a: 'When you feel certain, ask: what\'s my evidence?', tags: ['focus'] },
      { t: 'Avoid errors of judgement', x: 'Common errors: hasty conclusions, oversimplifying, double standards, unwarranted assumptions.', a: 'Before a big decision, check: am I jumping, simplifying, or assuming?', tags: ['focus', 'peace'] },
    ],
    os: 'The "stuck deciding" field and the Overthinking path in Steady.' },

  { id: 'adler', pillar: 'mind', title: 'How to Read a Book', author: 'Mortimer J. Adler & Charles Van Doren',
    thesis: 'Reading is active. There are four levels: elementary, inspectional (systematic skimming), analytical (thorough understanding) and syntopical (comparing many books on one subject). Every serious reader asks four questions of a book.',
    principles: [
      { t: 'Four questions', x: 'What is the book about as a whole? What is being said in detail, and how? Is the book true, in whole or part? What of it?', a: 'Answer these four in a book\'s Notes here before you call it "read".', tags: ['focus'] },
      { t: 'Inspect first', x: 'Skim systematically before reading deeply: title, contents, index, opening and closing chapters. Decide if it deserves analytical reading.', a: 'Give a new book 20 minutes of inspection before committing weeks to it.', tags: ['focus'] },
      { t: 'Read actively', x: 'Mark the book, argue with it, outline it. A passive reader remembers almost nothing.', a: 'Write as you read. Your notes here are the margin.', tags: ['focus', 'discipline'] },
      { t: 'Syntopical reading', x: 'The highest level: reading many books on one question and building your own answer.', a: 'The Code below is syntopical: one answer built from all these books.', tags: ['focus'] },
    ],
    os: 'Library notes (the four questions) and the reading standard.' },

  { id: 'zinsser', pillar: 'mind', title: 'Writing to Learn', author: 'William Zinsser',
    thesis: 'Writing is thinking on paper. Anyone who thinks clearly can write clearly, about any subject, and writing about a subject is one of the best ways to learn it.',
    quote: ['Writing is thinking on paper. Anyone who thinks clearly should be able to write clearly—about any subject at all.', 'chapter 1'],
    principles: [
      { t: 'Write to find out', x: 'You often don\'t know what you think until you write it. Writing forces vague ideas into clear ones.', a: 'When you\'re overthinking, write the decision down in two sentences.', tags: ['focus', 'peace'] },
      { t: 'Clarity is respect', x: 'Clear writing comes from clear thinking. Fog on the page means fog in the head.', a: 'If you can\'t state your project\'s goal in one line, you don\'t know it yet.', tags: ['execution', 'focus'] },
      { t: 'Learn any field by writing it', x: 'Explaining a subject in plain words is how you master it.', a: 'After each book, write one paragraph in your own words in its Notes.', tags: ['focus'] },
    ],
    os: 'The note field, the weekly review, and Library notes.' },

  { id: 'gardner', pillar: 'mind', title: 'Frames of Mind', author: 'Howard Gardner',
    thesis: 'Intelligence is not one thing. Gardner proposed several relatively independent intelligences: linguistic, logical-mathematical, spatial, musical, bodily-kinesthetic, interpersonal and intrapersonal. Each person has a different profile.',
    principles: [
      { t: 'Know your profile', x: 'People are strong in different intelligences. A single IQ number hides your real strengths.', a: 'Name your top two intelligences. Build your work around them.', tags: ['identity'] },
      { t: 'Intrapersonal intelligence', x: 'Knowing your own feelings, motives and patterns is an intelligence in its own right, and it can be developed.', a: 'Logging and Steady train this directly.', tags: ['peace', 'focus'] },
      { t: 'Interpersonal intelligence', x: 'Reading other people\'s moods, intentions and motives is a distinct capacity, central to leadership.', a: 'Pair it with the People books. Practise reading the room.', tags: ['fear'] },
      { t: 'The body thinks', x: 'Bodily-kinesthetic intelligence is real intelligence: skilled movement is a form of knowing.', a: 'Training isn\'t time away from growth. It is growth.', tags: ['discipline'] },
    ],
    os: 'Steady and the log as training for self-knowledge.' },

  // ===================== BODY =====================
  { id: 'hack', pillar: 'body', title: 'The Way to Live', author: 'George Hackenschmidt',
    thesis: 'From a world champion wrestler and strongman: health and strength come from a simple, disciplined way of living. That means daily exercise, moderation in everything, plain nutrition, fresh air, cleanliness, and rest and sound sleep. Controlling the body strengthens the will.',
    quote: ['Hence to obey your body weakens the will, whilst to control it gives one strength of mind.', 'on training'],
    principles: [
      { t: 'Control the body, strengthen the will', x: 'Each time you obey an impulse, the will weakens. Each time you govern the body, the mind grows strong.', a: 'Every early wake-up and every refused urge is will training.', tags: ['discipline', 'purity'] },
      { t: 'Moderation in everything', x: 'Hackenschmidt\'s first rule: moderation in everything, of whatever nature. Excess in food, drink or pleasure drains strength.', a: 'Track diet quality honestly. Moderation, not perfection.', tags: ['discipline'] },
      { t: 'Daily exercise, no feats of exhaustion', x: 'Train every day, but avoid great feats that exhaust you. Consistency beats heroics.', a: 'Four solid sessions a week beats one destroying session.', tags: ['discipline'] },
      { t: 'Rest is the remedy', x: 'The natural remedy for an exhausted body is rest and healthy sleep, both physical and mental.', a: 'Lights out on time is part of training, not a break from it.', tags: ['rest'] },
      { t: 'Guard what you take in', x: 'He warns against excess in reading too, especially erotic material, because it disturbs sleep and strength.', a: 'What you watch at night shapes your sleep, purity and morning.', tags: ['purity', 'rest'] },
    ],
    os: 'The Body area, the gym, protein and diet standards, and the sleep targets.' },

  // ===================== EXECUTION =====================
  { id: 'clear', pillar: 'exec', title: 'Atomic Habits', author: 'James Clear',
    thesis: 'Tiny changes compound into remarkable results. Focus on systems rather than goals, build identity-based habits, and use four laws: make it obvious, attractive, easy and satisfying. Invert them to break bad habits.',
    quote: ['You do not rise to the level of your goals. You fall to the level of your systems.', 'chapter 1'],
    principles: [
      { t: 'Systems over goals', x: 'Winners and losers share the same goals. The difference is the system: the daily process.', a: 'Your standards are the system. Goals are just direction.', tags: ['execution', 'discipline'] },
      { t: 'Votes for identity', x: 'Every action you take is a vote for the type of person you wish to become. No single vote transforms you, but the votes add up to evidence.', a: 'Become → Identity counts your votes from real actions.', tags: ['identity'] },
      { t: 'Make it obvious, attractive, easy, satisfying', x: 'The four laws of behaviour change. Cues, craving, response, reward.', a: 'Bible on the pillow (obvious), gym bag packed (easy), chime when you log it (satisfying).', tags: ['discipline'] },
      { t: 'Invert for bad habits', x: 'Make it invisible, unattractive, difficult, unsatisfying.', a: 'Delete the app (invisible), phone charges outside the bedroom (difficult).', tags: ['purity', 'focus'] },
      { t: 'Never miss twice', x: 'Missing once is an accident. Missing twice is the start of a new habit.', a: 'Stats flags any standard you\'ve missed twice in a row.', tags: ['discipline', 'identity'] },
      { t: '1% compounding', x: 'Get 1 percent better each day for a year and you end up about 37 times better. Decline compounds just as fast.', a: 'Don\'t chase a perfect day. Chase a slightly better week.', tags: ['execution'] },
      { t: 'Environment design', x: 'The environment shapes behaviour more than motivation does. Make the good choice the default.', a: 'Redesign one room this week around the man you\'re becoming.', tags: ['discipline', 'purity'] },
    ],
    os: 'Standards, identity votes, never miss twice, and the sounds that make it satisfying.' },

  { id: 'goldratt', pillar: 'exec', title: 'The Goal', author: 'Eliyahu M. Goldratt',
    thesis: 'A novel about a failing factory that teaches the Theory of Constraints. Every system is limited by its bottleneck, and improving anything else is an illusion. Find the constraint, exploit it, subordinate everything to it, elevate it, repeat.',
    quote: ['…an hour lost at a bottleneck is an hour lost for the entire system.', 'Jonah'],
    principles: [
      { t: 'Know the goal', x: 'Every activity is judged by whether it moves the system toward its goal. Busyness isn\'t progress.', a: 'Ask of every hour: did this move the main project?', tags: ['execution', 'focus'] },
      { t: 'Find the bottleneck', x: 'The system can only move as fast as its slowest constraint (Herbie on the scout hike).', a: 'What\'s your personal bottleneck? Often it\'s sleep: everything else waits on it.', tags: ['execution', 'rest'] },
      { t: 'The five focusing steps', x: 'Identify the constraint. Exploit it. Subordinate everything else to it. Elevate it. Then repeat, and don\'t let inertia become the constraint.', a: 'Look at the gap in Become. Your worst standard is the constraint this month.', tags: ['execution'] },
      { t: 'Local optima are a lie', x: 'Making a non-bottleneck more efficient doesn\'t help the whole system and often hurts it.', a: 'Don\'t optimise your note-taking app while your wake time is the problem.', tags: ['focus'] },
    ],
    os: 'Today\'s order picks your weakest area, which is your bottleneck.' },

  { id: 'maruska', pillar: 'exec', title: 'How Great Decisions Get Made', author: 'Don Maruska',
    thesis: 'Good decisions come from a process, not from a clash of positions. Ten steps: enlist everyone, discover shared hopes, uncover the real issues, identify all options, gather the right information, get everything on the table, write down choices that support shared hopes, map the solutions, look ahead, and stay charged up.',
    principles: [
      { t: 'Start with hopes', x: 'Begin from what you (and others) hope for, not from fixed positions. Hopes reveal common ground.', a: 'For a stuck decision, write your hope first, then the options.', tags: ['focus', 'peace'] },
      { t: 'Uncover the real issue', x: 'The stated problem is rarely the real one. Listen to thoughts and to feelings.', a: 'In Steady → Reframe: what\'s the real issue under this?', tags: ['peace', 'focus'] },
      { t: 'See the whole tree', x: 'Identify all the options before going out on a limb. Premature choice is the enemy.', a: 'List at least five options before deciding.', tags: ['focus'] },
      { t: '100% information, 0% debate', x: 'Get everything on the table without arguing first. Debate comes after the full picture is in.', a: 'Write everything down before you judge it.', tags: ['focus'] },
      { t: 'Look ahead', x: 'Prepare alternatives in case the chosen path hits trouble.', a: 'Every goal gets an if-then plan. That\'s looking ahead.', tags: ['execution'] },
      { t: 'Stay charged up', x: 'Celebrate results and renew your hopes. Energy is part of the process.', a: 'Achievements and milestone sounds exist for this.', tags: ['execution'] },
    ],
    os: 'Overthinking support, if-then plans, and milestone celebration.' },

  { id: 'musashi', pillar: 'exec', title: 'The Book of Five Rings', author: 'Miyamoto Musashi',
    thesis: 'The undefeated swordsman\'s strategy in five books (Ground, Water, Fire, Wind, Void): train relentlessly, see clearly, stay fluid, master timing, and apply the Way to every area of life.',
    quote: ['Do not think dishonestly. The Way is in training. Become acquainted with every art. Know the Ways of all professions.', 'the first rules for those who want to learn his strategy'],
    principles: [
      { t: 'The Way is in training', x: 'Mastery is not a secret technique. It is daily practice over years.', a: 'Your day score is your training log.', tags: ['discipline'] },
      { t: 'Do not think dishonestly', x: 'Strategy begins with seeing things as they are, not as you wish.', a: 'Read your Stats like a swordsman: no flattery, no despair.', tags: ['identity', 'focus'] },
      { t: 'Perception over sight', x: 'See the whole situation, beyond surface appearances. Pay attention even to small things.', a: 'Small signals (late phone use, skipped protein) predict big outcomes. Watch them.', tags: ['focus'] },
      { t: 'Like water', x: 'Water adapts to any container yet keeps its nature. Be fluid in method, fixed in purpose.', a: 'If a plan fails, change the method, not the mission.', tags: ['execution', 'peace'] },
      { t: 'Timing', x: 'There is timing in everything. Know when to strike and when to wait.', a: 'Do the hard thing at your peak hours. Guard the morning.', tags: ['execution'] },
    ],
    os: 'Discipline as daily practice, honest stats.' },

  // ===================== PEOPLE =====================
  { id: 'ferrazzi', pillar: 'people', title: 'Never Eat Alone', author: 'Keith Ferrazzi',
    thesis: 'Success comes through relationships built on generosity. Connect before you need anything, never keep score, follow up, and make yourself useful to others.',
    principles: [
      { t: 'Generosity first', x: 'The currency of real networking is generosity: helping others succeed. Don\'t keep score.', a: 'Help one person this week with no expectation of return.', tags: ['faith'] },
      { t: 'Build before you need it', x: 'Relationships take time to grow. Start long before you\'ll need them.', a: 'Message one person you admire today, just to add value.', tags: ['fear', 'execution'] },
      { t: 'Follow up', x: 'Most people never follow up after meeting someone. The fortune is in the follow-up.', a: 'After any meeting, send a thank-you or next step within a day.', tags: ['execution'] },
      { t: 'Never eat alone', x: 'Meals and everyday moments are chances to deepen relationships.', a: 'Turn one solo meal this week into a conversation.', tags: ['fear'] },
      { t: 'Audacity', x: 'Reaching out to people "above" you takes nerve. The worst answer is usually silence.', a: 'This is fear of man in action. Send the bold message.', tags: ['fear'] },
    ],
    os: 'The Spoke up standard and the weekly "Who did you speak to?" question.' },

  { id: 'superconnector', pillar: 'people', title: 'Superconnector', author: 'Scott Gerber & Ryan Paugh',
    thesis: 'Stop transactional networking (business cards, collecting contacts). Superconnectors build communities and relationships with an interest in other people\'s success, not only their own, and they connect people with intention.',
    principles: [
      { t: 'Stop networking', x: 'Transactional networking (what can you do for me?) produces shallow contacts. People sense it.', a: 'Go to an event to learn about people, not to pitch.', tags: ['fear'] },
      { t: 'Invest in others\' success', x: 'Superconnectors are interested in the success of others as well as their own.', a: 'Ask "what are you working on, and how can I help?"', tags: ['faith'] },
      { t: 'Connect people deliberately', x: 'Introductions are valuable when they\'re thoughtful: the right two people, for the right reason.', a: 'Make one introduction this month between people who should know each other.', tags: ['execution'] },
      { t: 'Depth over breadth', x: 'A small circle of deep, trusted relationships beats a big list of weak ties.', a: 'List your five closest allies. Invest there first.', tags: ['focus'] },
    ],
    os: 'The People principles behind the weekly review.' },

  { id: 'lowndes', pillar: 'people', title: 'How to Talk to Anyone', author: 'Leil Lowndes',
    thesis: '92 concrete techniques for confident, likeable communication, from first impressions to small talk to the way you speak and listen.',
    principles: [
      { t: 'The Flooding Smile', x: 'Don\'t flash an instant smile. Look at the person, pause, then let a big smile flood your face, so it feels personal.', a: 'Try it at your next introduction.', tags: ['fear'] },
      { t: 'Sticky eyes', x: 'Hold eye contact a beat longer than feels natural, even after the other person finishes speaking. It signals confidence and interest.', a: 'Practise in your next conversation. Notice the discomfort and hold anyway.', tags: ['fear'] },
      { t: 'Make them the star', x: 'People like those who make them feel important. Ask about them and listen for what they care about.', a: 'In conversations, ask two questions before you share.', tags: ['fear', 'faith'] },
      { t: 'Look like a Somebody', x: 'Great posture, a heads-up look, a confident smile and a direct gaze. People read who you are before you speak.', a: 'Before you walk into a room: shoulders back, chin up, slow down.', tags: ['identity', 'fear'] },
    ],
    os: 'Small, practical drills for the Spoke up standard.' },

  // ===================== POWER & ITS DANGERS =====================
  { id: 'greene', pillar: 'power', title: 'The 48 Laws of Power', author: 'Robert Greene & Joost Elffers',
    lens: 'Study it to recognise the game, not to become the player. Many laws require deception ("Conceal your intentions", "Use selective honesty and generosity to disarm your victim", "Get others to do the work but always take the credit"), which a godly man refuses. Keep what is wise and honest. Reject the rest. Jesus defined power as service (Mark 10:42–45).',
    thesis: 'A study of how power has been won and lost across history, from courts to battlefields. Useful as a manual of human nature, and as a defence against manipulators.',
    principles: [
      { t: 'Always say less than necessary', x: 'Once the words are out, you can\'t take them back. Talking too much reveals weakness and creates problems.', a: 'In tense moments, say less. Let silence work.', tags: ['peace', 'fear'] },
      { t: 'Win through actions, not argument', x: 'Arguments produce resentment. Demonstrations persuade.', a: 'Don\'t argue for your project. Ship it.', tags: ['execution'] },
      { t: 'Concentrate your forces', x: 'Intensity defeats extensity. Scattered effort accomplishes little.', a: 'This is why you only get one main and one side project.', tags: ['focus', 'execution'] },
      { t: 'Plan all the way to the end', x: 'Most failures come from not thinking through the consequences and the ending.', a: 'Every goal has a deadline and an if-then plan. Think to the end before you start.', tags: ['execution'] },
      { t: 'Enter action with boldness', x: 'Hesitation and timidity are noticed and exploited. Boldness commands respect and covers mistakes.', a: 'If you\'re going to speak up, do it clearly, not apologetically.', tags: ['fear'] },
      { t: 'Recognise the manipulator', x: 'Flattery, dependency and manufactured urgency are tools of control.', a: 'When someone makes you dependent or flatters you before a request, slow down.', tags: ['focus'] },
    ],
    os: 'Focus (one main project), boldness in speaking up, if-then plans.' },

  { id: 'machiavelli', pillar: 'power', title: 'The Prince', author: 'Niccolò Machiavelli',
    lens: 'Machiavelli separates power from morality. A Christian man takes his realism about human nature and preparation, and rejects the ends-justify-the-means ethic.',
    thesis: 'A handbook for rulers on gaining and keeping power, based on how men actually behave rather than how they ought to. Fortune controls half our affairs. Virtù (capability and decisiveness) governs the rest.',
    quote: ['…it is much safer to be feared than loved, if the one must cede to the other.', 'chapter XVII'],
    principles: [
      { t: 'Build dykes in calm weather', x: 'Fortune is like a flooding river. A wise man builds defences while times are calm, so that when the flood comes, it is contained.', a: 'Build habits, savings and relationships in good weeks. Bad weeks come.', tags: ['discipline', 'execution'] },
      { t: 'Rely on your own arms', x: 'Machiavelli warns against mercenaries and borrowed forces. Real security comes from capabilities you own.', a: 'Build skills you own, not dependence on others\' approval.', tags: ['identity', 'execution'] },
      { t: 'Realism about people', x: 'He writes that men in general are ungrateful and fickle. Expect inconsistency. Don\'t build your stability on others\' praise.', a: 'Fear of man loosens when you stop expecting people to be your foundation.', tags: ['fear'] },
      { t: 'Avoid flatterers', x: 'A prince must choose wise advisers and let them speak the truth, or he drowns in flattery.', a: 'Who in your life tells you the truth? Keep them close.', tags: ['identity'] },
    ],
    os: 'Preparation (build dykes) and seeing people realistically.' },

  { id: 'goldsworthy', pillar: 'power', title: 'Philip and Alexander', author: 'Adrian Goldsworthy',
    thesis: 'Philip II built Macedon from a vulnerable backwater into a power: army reform, the pike phalanx, diplomacy, relentless campaigning. Alexander inherited that machine and conquered Persia, but his drinking, rage and paranoia grew, and he died at 32 without a settled succession, so the empire broke apart.',
    principles: [
      { t: 'The builder makes the conqueror', x: 'Alexander\'s conquests rested on the army, system and state his father built over decades.', a: 'Be a Philip first. Build the system before you chase the glory.', tags: ['execution', 'discipline'] },
      { t: 'Lead from the front', x: 'Alexander led personally in battle, which created extraordinary loyalty.', a: 'Do the hard thing yourself first. Example before instruction.', tags: ['identity', 'fear'] },
      { t: 'Character caps conquest', x: 'Drink, rage and the killing of Cleitus show that a man can conquer the world and not himself.', a: 'Every standard you keep is self-conquest, the one that lasts.', tags: ['discipline', 'purity'] },
      { t: 'Legacy needs succession', x: 'Without a plan for after him, Alexander\'s empire fragmented immediately.', a: 'Build things that outlast your attention: systems, people, written processes.', tags: ['execution'] },
    ],
    os: 'Systems before glory, self-mastery as the real conquest.' },

  { id: 'benghiat', pillar: 'power', title: 'Strongmen', author: 'Ruth Ben-Ghiat',
    thesis: 'How authoritarian leaders, from Mussolini to the present, get to power, rule and lose power: through propaganda, corruption, violence and a performance of macho virility. Their strength is counterfeit, and it fails through isolation and overreach.',
    principles: [
      { t: 'Counterfeit masculinity', x: 'The strongman performs dominance and virility to hide insecurity and to sell an image.', a: 'Real strength is quiet: self-control, service, truth. Watch for the performance in yourself.', tags: ['identity'] },
      { t: 'Loyalty over truth is fatal', x: 'Strongmen surround themselves with loyalists and punish truth-tellers. They lose touch with reality.', a: 'Reward people who correct you.', tags: ['identity', 'focus'] },
      { t: 'Propaganda works on the self too', x: 'Repeated stories shape belief, whether a regime\'s or your own excuses.', a: 'Check your stories against your data.', tags: ['focus'] },
      { t: 'Overreach brings the fall', x: 'Unchecked power expands until it breaks. Limits are protection.', a: 'Hard limits (two project slots, three goals) protect you from your own overreach.', tags: ['execution', 'discipline'] },
    ],
    os: 'Identity (true vs performed strength), and the limits on projects and goals.' },

  { id: 'arendt', pillar: 'power', title: 'Eichmann in Jerusalem', author: 'Hannah Arendt',
    thesis: 'Covering the trial of Adolf Eichmann, Arendt found not a monster but a careerist bureaucrat who spoke in clichés. The "banality of evil": great evil can be done by ordinary men through thoughtlessness, an inability to think from the standpoint of somebody else.',
    quote: ['…an inability to think, namely, to think from the standpoint of somebody else.', 'on Eichmann'],
    principles: [
      { t: 'Evil can be banal', x: 'Terrible harm doesn\'t require monsters, only men who stop thinking and follow the system and their careers.', a: 'Ask about your work: who does this actually affect?', tags: ['identity'] },
      { t: 'Thoughtlessness', x: 'Eichmann couldn\'t think from another person\'s point of view. That inability enabled everything.', a: 'Before a hard decision, write it from the other person\'s side.', tags: ['focus', 'faith'] },
      { t: 'Clichés shield conscience', x: 'He hid behind stock phrases and official language that kept reality at a distance.', a: 'Notice when you use a cliché to avoid a hard truth ("everyone does it").', tags: ['identity', 'purity'] },
      { t: 'Obedience is not innocence', x: '"Following orders" is not a moral defence. Each man is responsible for what he does.', a: 'Fear of man taken to its end is complicity. Speak up when it costs something.', tags: ['fear'] },
    ],
    os: 'Conscience, speaking up, and responsibility.' },
];

// ===================== THE CODE =====================
// One operating philosophy, built syntopically (Adler) from the whole library.
const CODE = [
  { n: 'I', law: 'God first. Then the work.', text: 'My purpose is found in my Maker, not in the crowd. Presence comes before performance: Bible before phone.', from: ['munroe', 'hughes', 'wilkinson'] },
  { n: 'II', law: 'Know the why.', text: 'A man with a why can bear almost any how. When discipline thins, I reread the vision.', from: ['frankl', 'munroe'] },
  { n: 'III', law: 'I train. I don\'t wish.', text: 'Godliness, strength and skill are built by reps. The Way is in training.', from: ['hughes', 'musashi', 'hack'] },
  { n: 'IV', law: 'Systems, not moods.', text: 'I fall to the level of my systems, so I build them: obvious, easy, satisfying. Every action is a vote.', from: ['clear', 'syed'] },
  { n: 'V', law: 'Never miss twice.', text: 'A miss is data, not identity. I run the black box, receive grace, and win the next rep.', from: ['clear', 'syed', 'dweck', 'hughes'] },
  { n: 'VI', law: 'Don\'t lie to myself.', text: 'I log the real number. Honest stats, no flattery, no despair.', from: ['karamazov', 'musashi'] },
  { n: 'VII', law: 'Fix the bottleneck.', text: 'One constraint limits everything. I find it, attack it, then find the next.', from: ['goldratt', 'syed'] },
  { n: 'VIII', law: 'Concentrate force.', text: 'One main mission, one side. Focus beats spread. I plan to the end before I begin.', from: ['greene', 'goldratt', 'clear'] },
  { n: 'IX', law: 'Speak. Don\'t hide.', text: 'Adam\'s sin was silence. I say what I mean, kindly and directly. Their opinion is not my assignment.', from: ['eldredge', 'newell', 'arendt', 'lowndes'] },
  { n: 'X', law: 'Govern the body.', text: 'To obey the body weakens the will. To control it gives strength of mind. Moderation in everything.', from: ['hack', 'hughes'] },
  { n: 'XI', law: 'Guard the eyes and the frame.', text: 'Purity is won before the moment. My centre is Christ and mission, not a woman\'s approval or a screen.', from: ['hughes', 'tomassi', 'eldredge'] },
  { n: 'XII', law: 'Give first.', text: 'Generosity is the currency. I build relationships before I need them and never keep score.', from: ['ferrazzi', 'superconnector'] },
  { n: 'XIII', law: 'Choose my response.', text: 'The last human freedom can\'t be taken. I name what I feel and choose my way.', from: ['frankl', 'gardner'] },
  { n: 'XIV', law: 'Think, then write.', text: 'Writing is thinking on paper. I read actively, question books, and decide on paper, not in loops.', from: ['zinsser', 'adler', 'ruggiero', 'maruska'] },
  { n: 'XV', law: 'Strength is service.', text: 'Counterfeit strength performs. Real strength serves, protects and tells the truth. I study power so I\'m never used by it, and never use it wrongly.', from: ['benghiat', 'machiavelli', 'greene', 'newell'] },
  { n: 'XVI', law: 'Build like Philip.', text: 'Systems before glory. Build in calm weather. Conquer yourself, or the conquest won\'t last.', from: ['goldsworthy', 'machiavelli'] },
  { n: 'XVII', law: 'Love actively.', text: 'Not love in dreams, but labour and patience. I am responsible for all.', from: ['karamazov', 'newell'] },
];

// All principles flattened, for the daily lesson and matching.
const LESSONS = BOOKS.flatMap(b => b.principles.map((p, i) => ({ ...p, book: b, id: b.id + ':' + i })));

function pickLesson(seed, tags) {
  const off = new Set((state.library && state.library.off) || []);
  const pool = LESSONS.filter(l => !off.has(l.book.id));
  const pref = tags && tags.length ? pool.filter(l => l.tags.some(t => tags.includes(t))) : [];
  const from = pref.length ? pref : pool;
  return from.length ? from[hash(seed + 'lesson') % from.length] : null;
}
const bookById = id => BOOKS.find(b => b.id === id);
