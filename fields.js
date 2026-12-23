// fields.js: the single source of truth for the daily check-in.
// Adding a field = adding one entry here. The form, CSV export and analysis all read this list.
//
// type: yesno (0/1) | scale (1-5) | pick (one option) | tags (several options) | number | time | text
// showIf: the field only appears (and is only kept) when this returns true.

const PORN_TAGS = ['Tired', 'Bored', 'Alone', 'Stressed', 'After scrolling', 'Felt rejected', 'Avoiding work', 'Late night phone'];
const STATE_TAGS = PORN_TAGS;   // v3 name: the same tags describe the state before any system runs you

const FIELDS = [
  // Morning
  { key: 'bed',      section: 'morning', type: 'time',   label: 'Bedtime last night' },
  { key: 'wake',     section: 'morning', type: 'time',   label: 'Wake time' },
  { key: 'bible',    section: 'morning', type: 'yesno',  label: 'Bible' },
  { key: 'bibleMin', section: 'morning', type: 'number', label: 'Bible minutes', showIf: e => e.bible === 1 },
  { key: 'weight',   section: 'morning', type: 'number', label: 'Weight (kg)', hint: 'Mondays only is fine', decimal: true },

  // Evening
  { key: 'gym',       section: 'evening', type: 'yesno',  label: 'Gym' },
  { key: 'gymQ',      section: 'evening', type: 'scale',  label: 'Session quality', hint: '1 poor · 5 great', showIf: e => e.gym === 1 },
  { key: 'protein',   section: 'evening', type: 'yesno',  label: 'Protein target hit' },
  { key: 'dietQ',     section: 'evening', type: 'scale',  label: 'Diet', hint: '1 junk · 5 clean' },
  { key: 'scrollMin', section: 'evening', type: 'number', label: 'Doomscrolling (min)', hint: 'Digital Wellbeing' },
  { key: 'readMin',   section: 'evening', type: 'number', label: 'Reading (min)' },
  { key: 'napMin',    section: 'evening', type: 'number', label: 'Day sleep (min)', hint: '0 if none' },
  { key: 'drinks',    section: 'evening', type: 'number', label: 'Drinks', hint: '0 if none' },
  { key: 'cigs',      section: 'evening', type: 'number', label: 'Cigarettes', hint: '0 if none' },
  { key: 'llmMin',    section: 'evening', type: 'number', label: 'LLM build (min)', hint: 'hands-on only' },
  { key: 'llmDid',    section: 'evening', type: 'text',   label: 'LLM: what I built or understood', placeholder: 'One line', showIf: e => e.llmMin > 0 },
  { key: 'porn',      section: 'evening', type: 'yesno',  label: 'Porn' },
  { key: 'pornTime',  section: 'evening', type: 'pick',   label: 'When', options: ['Morning', 'Afternoon', 'Evening', 'Late night'], showIf: e => e.porn === 1 },
  { key: 'pornTags',  section: 'evening', type: 'tags',   label: 'State before', options: PORN_TAGS, showIf: e => e.porn === 1 },
  { key: 'overthink', section: 'evening', type: 'scale',  label: 'Overthinking', hint: '1 clear · 5 spinning' },
  { key: 'stuck',     section: 'evening', type: 'text',   label: 'What am I stuck deciding?', placeholder: 'Optional' },
  { key: 'withPeople', section: 'evening', type: 'yesno', label: 'Real time with people', hint: 'not screens' },
  { key: 'spokeUp',   section: 'evening', type: 'yesno',  label: 'Spoke up / held a boundary' },
  { key: 'morale',    section: 'evening', type: 'scale',  label: 'Morale', hint: 'outcome' },
  { key: 'output',    section: 'evening', type: 'scale',  label: 'Output: did what I set out to do', hint: 'outcome' },
  { key: 'note',      section: 'evening', type: 'text',   label: 'Note', placeholder: 'Optional, one line' },
];

// Calculated columns, never typed in. Added to the CSV export.
const DERIVED = ['sleepHours', 'wakeLateMin', 'sleptIn'];
