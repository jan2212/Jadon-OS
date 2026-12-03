# Jadon OS: Build Spec (v1)

A personal "buddy" app. It tracks daily data, forces commitment to projects, and shows where I stand across body, mind, spirit and execution. It's built to be extended with statistics and machine learning once enough data exists.

This file is the brief for building it in VS Code. Build in the phase order at the bottom. Don't build v2/v3 features until v1 has been in daily use for 3 weeks.

---

## 1. Purpose

1. **Where do I stand?** A plain status across 5 areas for the last 7 days, compared with my targets.
2. **Commit and execute.** Hard limits on how many projects I can run. Starting and stopping is logged, so the start/stop pattern becomes visible.
3. **Accountability.** A daily check-in, a weekly review, and a buddy line telling me the one thing to fix next.
4. **Understand myself.** Patterns between inputs (sleep, scrolling, gym, porn, overthinking) and outcomes (morale, output). Correlations first, ML later.

## 2. Principles (non-negotiable)

- **Daily check-in under 90 seconds total.** If a field makes it slower, cut the field.
- **Privacy first.** Personal data never goes into the GitHub repo. The repo holds code only. Data lives on the phone and, optionally, in my private Google Sheet.
- **Outcomes are logged every day.** Morale and output are what every analysis predicts. No outcomes, no insight.
- **Plain language.** No hype, no streak confetti, no motivational fluff. The buddy speaks like a direct friend.
- **Works offline.** It's a PWA, installable on Android from Chrome.
- **Correlation is not proof.** Every insight screen says so.

## 3. Platform and stack

| Piece | Choice | Why |
|---|---|---|
| App | PWA: static HTML/CSS/JS (vanilla, or Vite + vanilla/Preact if preferred) | Hosts on GitHub Pages, installs on Android, works offline |
| Hosting | GitHub Pages | Free; code only, no data |
| Local storage | IndexedDB (or localStorage for v1; data is small) | Data stays on the phone |
| Sync / backup | Google Apps Script web app → private Google Sheet | Same pattern as Founder's Life; keeps API keys and data out of the repo |
| Analysis (v2) | Python (pandas, statsmodels, scikit-learn) reading the Sheet or a CSV export | Uses stats training; doubles as daily Python practice |
| Phone | Samsung Galaxy S24 (Android) | |
| Band (optional) | Samsung Galaxy Fit (current model) | Sleep and wake data. No cloud API, so values are typed in or imported from a Samsung Health export |
| Gym | FitNotes | CSV export → import (v2) |
| Habit history | HabitNow, 2 years | Export → import (v2) |

**Known constraint:** a web app cannot read Samsung Health or Health Connect. That data lives on the device and needs a native Android app. So for v1, sleep and wake times are typed in from the band (about 15 seconds). Automatic sync is a v3 option: a small native Android app (Kotlin + Health Connect) that pushes to the same Sheet.

## 4. File structure

```
jadon-os/
  index.html          app shell
  styles.css
  app.js              state, views, events
  analysis.js         status rules, buddy line, correlations
  storage.js          load/save, export/import, sync
  fields.js           daily field definitions (single source of truth)
  sw.js               service worker (offline cache)
  manifest.json       PWA manifest
  icon-192.png, icon-512.png
  apps-script/Code.gs Google Sheet sync (paste into Apps Script; not served)
  analysis/           v2 Python notebooks (not served)
  README.md
```

`.gitignore` must exclude `*.json` backups, `*.csv` exports and any `data/` folder.

## 5. Data model

```js
state = {
  settings: {
    wakeTarget: "05:00", bedTarget: "22:00",
    proteinTarget: 150, scrollLimit: 20, readTarget: 20,
    lockDays: 90,
    truths: ["text | reference", ...],
    sheetUrl: "", sheetSecret: "", lastSync: ""
  },
  days: { "YYYY-MM-DD": DayEntry },
  projects: [Project],
  weekly: [WeeklyReview]
}
```

### DayEntry (one per date, keyed by local date)

| Key | Section | Type | Notes |
|---|---|---|---|
| bed | Morning | "HH:MM" | Bedtime last night (from band) |
| wake | Morning | "HH:MM" | Wake time (from band) |
| bible | Morning | 0/1 | |
| bibleMin | Morning | int | Only shown if bible = 1 |
| gym | Evening | 0/1 | |
| gymQ | Evening | 1–5 | Session quality; only if gym = 1 |
| protein | Evening | 0/1 | Protein target hit |
| dietQ | Evening | 1–5 | 1 junk all day, 5 clean |
| scrollMin | Evening | int | From Digital Wellbeing |
| readMin | Evening | int | |
| napMin | Evening | int | Day sleep; 0 if none |
| porn | Evening | 0/1 | |
| pornTime | Evening | Morning / Afternoon / Evening / Late night | Only if porn = 1 |
| pornTags | Evening | string[] | Tired, Bored, Alone, Stressed, After scrolling, Felt rejected, Avoiding work, Late night phone. Only if porn = 1 |
| overthink | Evening | 1–5 | 1 clear, 5 spinning |
| stuck | Evening | text | Optional: "What am I stuck deciding?" |
| spokeUp | Evening | 0/1 | Said what I wanted / held a boundary (Nice Guy signal) |
| **morale** | Evening | 1–5 | **Outcome** |
| **output** | Evening | 1–5 | **Outcome**: did I do what I set out to do? |
| note | Evening | text | Optional one line |
| updated | auto | ISO timestamp | |

**Derived (calculated, never entered):**
- `sleepHours`: from bed and wake. If bed is after 12:00, sleep = (1440 − bed) + wake; otherwise sleep = wake − bed, in minutes ÷ 60. Ignore results ≤ 0 or ≥ 16 h.
- `wakeLateMin` = wake − wakeTarget.
- `sleptIn` = wakeLateMin > 30.

Field definitions live in **one array** (`fields.js`) that drives the form, the CSV export and the analysis. Adding a field means adding one entry.

### Project

```js
{ id, type: "main" | "side", name, why, first /* what exists in 7 days */,
  start: "YYYY-MM-DD", lockUntil: start + lockDays,
  status: "active" | "done" | "killed", end, reason, early: bool,
  weekly: [] /* optional per-project notes */ }
```

### WeeklyReview

```js
{ week: "YYYY-MM-DD" /* Sunday that starts the week */, shipped, spoke, fear, one, saved }
```

## 6. Screens

Bottom nav: **Today · Projects · Review · Settings**. Dark theme, mobile-first, large tap targets.

### 6.1 Today
1. **Truth card.** One scripture/truth per day, rotating through `settings.truths` by day number. Defaults (KJV):
   - The fear of man bringeth a snare: but whoso putteth his trust in the LORD shall be safe. | Proverbs 29:25
   - Trust in the LORD with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths. | Proverbs 3:5-6
   - For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind. | 2 Timothy 1:7
   - But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you. | Matthew 6:33
   - And whatsoever ye do in word or deed, do all in the name of the Lord Jesus, giving thanks to God and the Father by him. | Colossians 3:17
   - If any of you lack wisdom, let him ask of God, that giveth to all men liberally, and upbraideth not; and it shall be given him. | James 1:5
   - I can do all things through Christ which strengtheneth me. | Philippians 4:13
2. **Buddy card.** One line from the buddy logic (§7.2). On Sundays, if no weekly review exists yet, show a "Do the weekly review" button.
3. **Date bar.** ‹ date › to backfill earlier days. Can't go past today.
4. **Morning card** and **Evening card**, rendered from `fields.js`:
   - yes/no → two buttons
   - 1–5 → five buttons
   - picks/tags → chip buttons
   - numbers/times → native inputs
   - Tapping a selected button clears it.
   - Conditional fields appear only when their parent is set.
   - Autosave on every change, with a small "saved" indicator.

### 6.2 Projects (the commitment engine)
- **Two slots only: 1 main, 1 side.** If a slot is full, the start form isn't shown.
- **Start form:** name, "Why this, now? Who does it serve?" (required), "What will exist in 7 days?". The button reads "Commit for 90 days".
- **Active card:** progress bar (day X of 90), lock date, first deliverable, and buttons "Shipped / done" and "Stop it".
- **Stopping before the lock date** requires a reason of at least 20 characters ("What evidence says stop?") and is flagged `early: true`.
- **Stats (last 12 months):** started · finished · stopped · stopped early. This is where the start/stop tendency gets measured.
- **History list:** closed projects with dates and reasons.

### 6.3 Review
1. **Where you stand: last 7 days.** Five area tiles (§7.1), each showing On track / Slipping / Off track / No data plus a one-line detail. Also "X/7 days logged".
2. **Weekly review form:**
   - What shipped?
   - Who did you speak to?
   - Where did fear of man show up?
   - The one thing for next week.
3. **Trends:** 28-day bar charts for morale, output, sleep hours and doomscrolling (capped at 180). Plain SVG, no chart library needed.
4. **Insights** (§7.3).

### 6.4 Settings
- Targets: wake, bed, protein, scroll limit, lock days.
- Truths: a textarea, one per line, "text | reference".
- Sheet sync: URL, secret, "Sync now", last sync time.
- Backup: export JSON (full), export CSV (days, flattened, with derived columns), restore from JSON.

## 7. Logic

### 7.1 Status rules (window = last 7 days)

| Area | On track | Slipping | Off track | Detail line |
|---|---|---|---|---|
| Sleep | slept in ≤ 1 day | 2–3 | ≥ 4 | slept in X/7 · avg sleep h · day-sleep days |
| Body | gym ≥ 4 and protein ≥ 5 | gym ≥ 2 | otherwise | gym X/7 · protein X/7 · avg diet |
| Mind | avg scroll ≤ limit and avg overthink < 3.5 | avg scroll ≤ 2× limit | otherwise | scroll avg · reading avg · overthink avg |
| Spirit | worst of (Bible: ≥ 6 days good, ≥ 3 slipping) and (porn: 0 good, 1 slipping, ≥ 2 off) | | | Bible X/7 · porn-free streak · spoke up X/7 |
| Execution | avg output ≥ 3.5 | ≥ 2.5 | < 2.5 **or no main project** | project name · output avg |

"No data" applies when none of the area's fields were logged in the window. Thresholds live in one config object so they can be tuned.

**Porn-free streak:** count consecutive days with porn = 0, going back from today. If today isn't logged yet, start from yesterday.

### 7.2 Buddy line
Pick the first area that is **Off track**, in priority order Execution → Spirit → Sleep → Body → Mind. If none, pick the first that is **Slipping**. Use that area's message:

- **Execution (no main project):** "No main project is committed. Pick one and lock it in Projects."
- **Execution (low output):** "Output is averaging {x}/5. Write tomorrow's one objective tonight, before bed."
- **Spirit (porn ≥ Bible as the problem):** "{n} slip(s) this week. Look at the state tags in Insights: the pattern before it is the thing to break."
- **Spirit (Bible):** "Bible reading {n} of 7 days. Read before you open your phone tomorrow."
- **Sleep:** "You slept past {wakeTarget} on {n} of the last 7 days. Phone charges outside the bedroom tonight; lights out by {bedTarget}."
- **Body:** "Gym {n} of 7 days, protein target {n} of 7. Decide tomorrow's session time now and prep the first meal tonight."
- **Mind (overthinking):** "Overthinking is averaging {x}/5. Pick the decision you're stuck on, set a deadline, and decide it."
- **Mind (scrolling):** "Doomscrolling is averaging {x} min a day against a {limit}-min limit. Take the worst app off your home screen today."
- **Fewer than 3 days logged:** "Log today, morning and evening. The insights start working once there are 14 days of data."
- **All on track:** "Everything is on track this week. Keep the standard."

### 7.3 Insights (v1: correlations)
- Only show once **14 or more days** are logged. Before that, show "X of 14 days logged".
- **Inputs:** sleep hours, wake-late minutes, gym, protein, diet quality, scrolling, reading, day sleep, Bible, porn, overthinking, spoke up.
- **Outcomes:** morale, output (same day) and next-day morale, next-day output (lag 1).
- For each input/outcome pair with ≥ 14 paired days, compute Pearson r. Show the top 6 with |r| ≥ 0.3, phrased as: "**Sleep hours** moves with **next-day morale**: higher together (r = 0.42, 31 days)". Then the caveat line.
- **Before a slip** (needs ≥ 3 porn days and ≥ 3 clean days):
  - Most common state tags and times.
  - Average scrolling, sleep the night before, and overthinking on slip days vs clean days.
- **Start/stop:** from projects (see §6.2).

## 8. Google Sheet sync (Apps Script)

1. Create a private Google Sheet called "Jadon OS Data".
2. Extensions → Apps Script. Paste the code below.
3. Change `SECRET`.
4. Deploy → New deployment → Web app. Execute as: Me. Who has access: Anyone.
5. Copy the web app URL into Settings, along with the secret.

```js
const SECRET = 'CHANGE-ME-to-a-long-random-string';

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return out({ ok:false, error:'bad json' }); }
  if (body.secret !== SECRET) return out({ ok:false, error:'bad secret' });
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  writeTable(ss, 'Days', body.days || []);
  writeTable(ss, 'Projects', body.projects || []);
  writeTable(ss, 'Weekly', body.weekly || []);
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
```

**Client side:**
- POST with `Content-Type: text/plain;charset=utf-8`. This avoids a CORS preflight, which Apps Script doesn't handle.
- Body: `{ secret, days: flattenedDayRows, projects, weekly }`.
- The app is the source of truth, and each sync overwrites the Sheet.
- The URL and secret are stored on the phone only, never in the repo.

## 9. Privacy and security

- Public repo = code only. No personal data, no secrets, no Sheet URL in any committed file.
- Porn, overthinking and notes are sensitive. They are never shown on the Today screen after entry except as your own form values, and never in notifications.
- Rely on the phone's screen lock. An optional app PIN is a nice-to-have, not real security, since localStorage isn't encrypted.
- Export a JSON backup weekly until Sheet sync is set up.

## 10. Phases

### v1: daily use (build now; target 1 weekend)
- [ ] PWA shell, offline service worker, manifest, icons
- [ ] Today: truth, buddy, date bar, morning/evening forms with autosave
- [ ] Projects: 2 slots, 90-day lock, early-stop rule, stats, history
- [ ] Review: status tiles, weekly review, 28-day charts, insights (§7.3)
- [ ] Settings: targets, truths, export/import, Sheet sync
- [ ] Deploy to GitHub Pages; install on the S24 via Chrome → "Add to Home screen"

**Done when:** I can do a full check-in in under 90 seconds on the phone, offline, and it survives closing the app.

### v2: history and real analysis (after 3 weeks of v1 use)
- [ ] Export the HabitNow history and FitNotes CSV. Inspect the actual file formats first.
- [ ] Write importers to map those fields onto DayEntry, e.g. HabitNow "Bible reading" → `bible`, FitNotes sets/volume per day → `gym` + a new `gymVolume`.
- [ ] Samsung Health: personal data export → import sleep/wake history.
- [ ] Python notebook in `analysis/` that reads the Sheet or CSV:
  - lagged correlations
  - logistic regression for P(porn slip) and P(project stopped early) from preceding days' inputs
  - change-point detection on morale and wake time
  - output: a short "rules" list I can check myself against
- [ ] Feed the findings back into the buddy thresholds (§7.1).

### v3: optional
- [ ] Native Android companion (Kotlin, Health Connect) to push band sleep/wake to the Sheet automatically.
- [ ] AI weekly summary from the week's data (opt-in; note that it sends personal data to an external API).
- [ ] Reminders: Android alarms are fine for v1. Web push needs a server.

## 11. Out of scope for v1
Accounts, a multi-user setup, social features, gamification, deep learning, and anything that adds a field to the daily check-in without removing one.
