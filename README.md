# Jadon OS

Your personal operating system. Each time you open it, it gives you a briefing: a word for the day, scripture, a line that speaks life, today's order, the state of your five systems, your main mission and your Todoist tasks. Behind that sits a fast daily check-in, a commitment engine for projects, and a review screen that learns your patterns.

- **Your data never leaves your phone** unless you connect your own Google Apps Script.
- The code goes on GitHub (free hosting). **Your data never does.**
- It works offline once installed.

You do not need to know how to code. Follow the steps in order. Each step says what you should see when it worked.

---

## Contents

1. [The screens](#1-the-screens)
2. [Try it on your computer first](#2-try-it-on-your-computer-first-optional-5-min) (optional)
3. [Put it online with GitHub Pages](#3-put-it-online-with-github-pages-15-min)
4. [Install it on your Samsung S24](#4-install-it-on-your-samsung-s24-2-min)
5. [Connect Google Sheet, Todoist + Notion](#5-connect-google-sheet-todoist--notion-optional-20-min) (optional)
6. [Premium voice with ElevenLabs](#6-premium-voice-with-elevenlabs-optional-10-min) (optional, paid)
   - [6b. Jarvis: the brain, consequences and Telegram](#6b-jarvis-the-brain-consequences-and-telegram-30-min) (free: Ollama)
7. [Curating what you're fed](#7-curating-what-youre-fed)
8. [Backups](#8-backups)
9. [Changing the app later](#9-changing-the-app-later)
10. [Troubleshooting](#10-troubleshooting)
11. [What each file does](#11-what-each-file-does)

---

## 1. The screens

The menu sits on the left: **Home · Jarvis · New Me · Log · Vision · Become · Stats · Steady · Library**, with **Settings** at the bottom. On a computer it's always visible. On the phone, tap **☰** (top left) to slide it out, and tap outside it to close.

The idea behind it: **the ideal man** is out ahead of you. **The current you** has real flaws, habits and moods. Jadon OS measures the gap between the two every day and gives you the tools to close it.

| Screen | What it does |
|---|---|
| **Home** | Built for focus. The image and headline, one row of numbers (day, today's score, week, focus area), **today's order** with your next action, your top 5 **Todoist tasks** (tap the circle to complete), your **main mission** with any side missions under it, one scripture and one lesson. **▶ Brief me** reads it aloud, including the speak-life line and rule. Detailed numbers live on Stats. |
| **Jarvis** | Your mentor. **Report in**: type (or use the keyboard mic) what you did and didn't do; Jarvis names the pattern, reminds you who you are and gives **one action with a deadline**, which becomes your **open commitment** with a countdown. **Patience** (●●●) drops when you make excuses, talk without acting, or miss a deadline. At zero, Jarvis goes quiet for 24 hours: a lockout, which costs R50 and tells your witness. **Body** shows the 4-week trend (weight average, gym, quality, protein, drinks, cigarettes). **LLM** shows your weekly build minutes, your route of milestones and what you built. Steady, the Log and anything about your safety are never locked. |
| **New Me** | Old patterns broken, new ones built (2 Corinthians 5:17). Two patterns, each a card at the top with its own dial: **01 Perfection → Whole** and **02 People-pleasing → Boundaries**. Under them, the **old → new** swaps for the open pattern. **Perfection** keeps everything the Stronghold had: **Today** (the morning practice before the phone, **That's the stronghold** with its 10-minute clock, the evening review, the Sunday check), **Truths**, **The cycle** and your **Document**. **Boundaries** (responsible *to* people, not *for* them): **Pause** when someone asks something of you (three questions: boulder or backpack, love or fear, to not for; then answer and it's logged), today's truth, **reps** (said no, said what I need, let them carry it, or the old pattern: yes when I meant no, fixed their feelings, kept quiet) with a dotted week chart, the guardrail, the next steps (*Boundaries*, *No More Mr. Nice Guy*, *Emotionally Healthy Spirituality*, a Christian counsellor), the truths, and your own boundaries **Document**. Your documents are saved in your data, never in the app's code. |
| **Log** | The daily check-in. The ring at the top fills **live** as you keep standards, with a chime for each one. Finishing the day plays a completion sound. Logging a slip opens the **reset protocol**. |
| **Vision** | Your **Vision Board**: the vision statement plus pictures of the life at **1 year, 3 years and 10 years** (max 3 each). It has rules so it stops changing: you can only edit or remove items in a **review window** (the first 7 days of January, April, July and October; the first 14 days after you start the board are open too). Each item's **target date is fixed** the moment you add it. Every 1-year item needs a **mission** serving it. Below that is one **timeline** with every date that matters: vision targets, mission finish dates and the next review window, with a **Today** marker. |
| **Become** | A gallery of six rooms on one level, so nothing is buried: **I Ideal** (your vision and pictures), **II Identity** (statements that count real votes), **III The gap** (ideal vs your last 28 days, "% aligned"), **IV Missions**, **V Breaking** (patterns you're ending) and **VI Why it works** (the research). Each tile shows its headline number; tap to open, **← Become** to go back. |
| **Stats** | **Giving** first (owed, set aside, given), then the dashboard: today, the 7-day standard and its change, porn-free streak, days logged. A 90-day trend line, an 18-week heatmap, every standard with its streak and best, **achievements**, the weekly review, trends, insights and a regulation summary. |
| **Steady** | Emotional regulation. **I feel an urge** (urge surfing), **I'm overwhelmed** (paced breathing), **Name what I feel** (labelling plus a HALT check), and a 1-minute breath. Each tool gives the opposite action and a matching scripture, then asks you to re-rate the feeling, so the app learns which tools actually work for you. |
| **Library** | Your knowledge base, so you don't need to go anywhere else. **The Code**: 17 laws, one operating philosophy built from all 28 books, each linked to its sources. **Books**: every book distilled into its argument, its principles (idea + how to apply it), a verified quote, how Jadon OS uses it, and, for books like *The 48 Laws of Power* or *The Rational Male*, **how to hold it** as a Christian man. Track reading status and write notes with Adler's four questions. **Feed**: curate scriptures, speak-life lines, headlines, rules and images. |

**The library feeds the OS.** Home shows **Today's lesson**: a principle chosen to match your weakest area, with an "Apply today" action, and **▶ Brief me** reads it aloud. Steady shows wisdom matched to the emotion you named. The reset protocol after a slip draws on Syed and Frankl. Achievements reward finished books with full notes. Switch any book out of the daily rotation from its page.

### Consequences (Jarvis)

- **Giving, the church ledger.** Every miss adds R50 to **Owed**: a broken word, a drink, a cigarette, porn, a day not logged by 10:00 the next morning, a Jarvis lockout, or a missed planned gym day. Move the money into your **Giving** account within 48 hours and tap **I've set aside**. Past 48 hours it shows red on Home. When it's gone to church, tap **has gone to church**. Choose the amount, what counts and your gym days in **Settings → Jarvis**, then **lock them for 90 days**. If you correct a log entry, a miss that hasn't been set aside is voided (it stays visible). A day not logged and a lockout can't be undone.
- **The Library and the deep stats are earned each day.** They open once your word for today is set *and* you've done one mission action (shown up for either mission). Giving and the weekly review are never locked.
- **The drift alarm.** Each time you open the app, it compares the last 7 days with the 14 before: gym, quality, diet, protein, scrolling, day sleep, drinks and cigarettes, LLM minutes, morale and output. Two signals is **drift** (a line on Home, and Jarvis opens with it); three or more is **hard drift**, which also goes to your phone by Telegram. It needs at least 4 logged days in the last week and 7 in the two before.

### Vision, missions, standards: how they fit
- **Vision** (Vision page) is *where* you're going: pictures at 1, 3 and 10 years. Not measured, and it only changes in a review window.
- **Missions** (Become → IV) are *the vehicle*: a locked commitment of 30 days to 1 year, with a why, what will exist in 7 days, an if-then plan, an optional number to hit (it shows the pace needed and your real pace), and the vision picture it serves. **Up to one main and two side missions.** Missions replace the old separate goals and projects; your old ones were carried over automatically.
- **Standards and identities** are *the daily votes* that move the mission.
- Missions come in two kinds. A **finish line** is done by a date. An **ongoing** mission (your body, a business) is never "done": you set how many days to show up (e.g. 200) and how many a week, and tap **I showed up today**. Any mission can be main or side; use **Make main / Make side** and **Edit** on its card.

### Accountability: the app as your partner
- **Ship** (Home, and Become → V): every week, commit to putting one real thing in front of real people. Say what it is and who will see it, mark it shipped, then write what they said and what stung. The streak counts weeks shipped.
- **Your word** (Home): one promise each morning, judged each evening as kept or broken. Breaking it needs a real sentence about what happened. Home's **Word** figure is your kept rate over 30 days.
- **Ground** (Home, and on each mission card): progress you can lose. You earn it by acting: showing up (+10), a strong output day (+10), logging progress (+10), keeping your word (+5), shipping (+30), the New Me morning practice (+5), catching the stronghold and moving (+5), holding a boundary (+5 a day). New Me never costs Ground: a missed morning is met with grace, not a penalty, because working *for* the verdict is the stronghold. You lose it by slipping, and losses weigh more: porn (−30), breaking your word (−15), a day not logged (−10), doomscrolling past your limit (−10), sleeping in (−5), each missed show-up day (−15), a week with nothing shipped (−40). The thin line on each bar is where you should be by now. Every loss brings up a warning showing what it cost each mission, which you must acknowledge. The weights are at the top of `ground.js` and can be tuned.
- **Partner** (top of Home): the one thing that most needs saying today. For example: nothing shipped last week, feedback not written down, days without showing up for a mission, a broken word, or a mission behind pace.

### Gamification that isn't fake
- **Standards** are the daily bar: up on time, Bible, trained, protein, porn-free, scrolling under the limit, read, spoke up, delivered (output 4+). Your **day score** is simply standards kept ÷ standards logged. Rest days don't count against you for gym.
- **Streaks** show the current run and your best. Two misses in a row raise a **"never miss twice"** flag. One miss doesn't, because research on habit formation found a single missed day doesn't undo a habit (Lally 2010).
- **Achievements** (21) only unlock from real thresholds in your log, such as 30 days porn-free, a full 90-day lock completed, or bouncing back with a 75%+ day straight after a sub-40% day. Your existing history is counted quietly the first time you open this version.
- **Sounds and vibration:** a chime when you keep a standard, a chord when a day is complete, a bigger chord for achievements, finished projects and goals. Switch them off in ⚙ Settings.
- **Mission images:** a mission shows the picture of the vision item it serves. It starts blurred and dark, and becomes sharper and brighter as you get closer.

### The psychology (short version)
Self-discrepancy theory (Higgins) → the Ideal vs Now gap. WOOP and if-then plans (Oettingen; Gollwitzer) → how goals are set. Goal-setting theory (Locke & Latham) → number, deadline and pace line. Goal-gradient (Kivetz) → milestones and the image reveal. The progress principle (Amabile) → instant feedback on small wins. Identity votes (Bem; Clear) → identity statements. Abstinence violation effect (Marlatt) and self-compassion (Breines & Chen) → how defeat is handled. Fresh start effect (Dai, Milkman & Riis) → Mondays and the 1st of the month. Affect labelling (Lieberman), the process model (Gross), cyclic sighing (Balban 2023), urge surfing (Bowen & Marlatt) and DBT's STOP and opposite action (Linehan) → Steady. The full write-ups are in the app under **Become → Why this works**.

**How the briefing thinks:** it finds your weakest area this week (Execution → Spirit → Sleep → Body → Mind), then picks content tagged for that area. For example, a week of porn slips pulls *purity* and *faith* content, and having no main project pulls *execution* and *fear*. The picks stay the same all day and change at midnight.

---

## 2. Try it on your computer first (optional, 5 min)

1. Open VS Code. **File → Open Folder…** and pick the `Jadon OS` folder.
2. Click the **Extensions** icon on the left (four little squares). Search **Live Server** (by Ritwick Dey). Click **Install**.
3. Right-click `index.html` → **Open with Live Server**. A browser tab opens with the app.
4. To see it phone-sized: press **F12**, then click the small phone icon at the top of the panel that opens.

> Data you enter here stays in *this computer's browser only*. Treat it as a test.

---

## 3. Put it online with GitHub Pages (15 min)

### 3a. Create a GitHub account
Go to <https://github.com> and sign up (free). Skip this if you already have one.

### 3b. Create a repository
1. Click **+** at the top right → **New repository**.
2. **Name:** `jadon-os` · choose **Public** (free Pages needs public; only code goes here) · don't tick any boxes → **Create repository**.

### 3c. Upload the files
1. On the empty repo page, click **uploading an existing file**.
2. From the `Jadon OS` folder, drag in:
   - `index.html`, `styles.css`, `app.js`, `analysis.js`, `content.js`, `storage.js`, `fields.js`, `sw.js`, `manifest.json`
   - `game.js`, `psych.js`, `become.js`, `stats.js`, `steady.js`, `library.js`, `libview.js`
   - `icon-192.png`, `icon-512.png`, `README.md`, `.gitignore`
   - the folders **`assets`**, **`apps-script`** and **`analysis`** (drag the folders themselves)
3. **Do not upload:** backup files (`jadon-os-backup-….json`, `….csv`) or `JADON_OS_BUILD.md` (keep your design notes private).
4. Click **Commit changes**.

> **Can't see `.gitignore`?** In File Explorer: **View → Show → Hidden items**. If it still won't drag, skip it.

### 3d. Turn on GitHub Pages
1. In the repo: **Settings** → **Pages** (left menu).
2. **Source:** Deploy from a branch · **Branch:** `main` and `/ (root)` → **Save**.
3. Wait 1–2 minutes and refresh. You'll see **"Your site is live at https://YOUR-USERNAME.github.io/jadon-os/"**. That link is your app.

---

## 4. Install it on your Samsung S24 (2 min)

1. On the phone, open **Chrome** (not Samsung Internet) and go to your link.
2. **⋮** menu → **Add to Home screen** → **Install**.
3. Open it from the home screen icon from now on. You'll see a short start-up animation, then your briefing.

**Check that offline works:** open it once, turn on Airplane mode, close it fully and reopen it. It should still load.

> Your data is stored inside Chrome on the phone. **Clearing Chrome's data wipes it.** Make backups (section 7).

---

## 5. Connect Google Sheet, Todoist + Notion (optional, 20 min)

You set up one Google Apps Script that does several jobs. It backs up your data to a private Sheet, fetches your Todoist tasks, pulls your Notion content, and (section 6) makes the premium voice. All your keys are stored inside Google's servers, never on your phone or on GitHub.

### 5a. The Apps Script (do this first)
1. Go to <https://sheets.google.com> → blank spreadsheet. Name it **Jadon OS Data**.
2. **Extensions → Apps Script.** Delete everything in the editor.
3. Open `apps-script/Code.gs` from this folder (VS Code or Notepad), copy all of it, and paste it in.
4. On the first code line, replace `CHANGE-ME-to-a-long-random-string` with your own long password, e.g. `kT9!vQ2-mangoes-river-8812`. Keep the quotes around it. **Write it down.**
5. Click 💾 **Save**.
6. **Deploy → New deployment** → ⚙ next to "Select type" → **Web app**. Set **Execute as: Me**, **Who has access: Anyone** → **Deploy**.
7. Click **Authorize access** → choose your account. If you see "Google hasn't verified this app", click **Advanced → Go to (project) (unsafe)** → **Allow**. It's your own script, so this is safe.
8. Copy the **Web app URL** (it ends in `/exec`).
9. In the app: ⚙ **Settings → Connection**. Paste the URL and type your secret. Tap **Sync to Sheet**. You should see "Synced". The Sheet gets **Days**, **Projects**, **Weekly**, **Goals** and **Regulate** tabs. (If you set up the script before this version, paste the new `Code.gs` in and redeploy as a new version.)

"Anyone" is safe because the script ignores any request without your secret. Never share the URL or the secret.

### Phone ⇄ computer sync
Once the Apps Script is connected **on each device** (same URL and secret in **Settings → Connection**), they stay in step automatically: each device fetches the shared copy when you open the app and sends its changes a few seconds after you make them. The shared copy lives in a hidden **State** tab in your Sheet. If both devices changed things while one was offline, nothing is thrown away: new items from both are kept, and for a day logged on both, the most recently edited version wins. **Settings → Connection → Sync now** forces it. Not synced: photos you added from a phone (they stay on that device), voice and Todoist caches, and the connection details themselves.

### 5b. Todoist (your tasks on Home)
1. In Todoist (web or app): **Settings → Integrations → Developer** → copy your **API token**.
2. In Apps Script: ⚙ **Project Settings** (left side) → **Script properties** → **Add script property**: `TODOIST_TOKEN` → paste the token. **Save script properties.**
3. If you'd pasted `Code.gs` before this version, paste the new one in now (keep your own secret on the first line).
4. **Redeploy:** **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. The URL stays the same.
5. In the app: **Settings → Connection** → turn on **Show Todoist tasks on Home** → tap **Test Todoist**. You should see "Todoist OK: N open tasks".

Home shows tasks matching the **Todoist filter** (default `today | overdue`, the same filter language as in Todoist, e.g. `today | overdue | p1`). Tap the circle to complete a task; it's marked done in Todoist too. Red circles are priority 1. Tasks refresh each time you open the app (at most every 10 minutes) or when you tap **Refresh**.

### 5c. Notion (content only)
Todoist now handles tasks. Notion is still used for your content library (verses, speak-life lines, headlines, rules) if you want to curate in Notion.

**Step 1: create a Notion connection (your key)**
1. Go to <https://www.notion.so/profile/integrations> → **New integration**.
2. Name: `Jadon OS` · pick your workspace · Type: **Internal** → **Save**.
3. Copy the **Internal Integration Secret**. It starts with `ntn_` or `secret_`.

**Step 2: share your databases with it**
1. In Notion, open your **Jadon OS Feed** database (Step 3 below) as a full page.
2. **•••** (top right) → **Connections** → **Connect to** → `Jadon OS`.
3. Copy the database ID. Click **Share → Copy link**. The link looks like `notion.so/yourname/`**`1a2b3c4d5e6f…`**`?v=…`. The ID is the 32-character code before `?v=`.

**Step 3: (optional) a Notion page for curating content**
Create a new **database** in Notion called **Jadon OS Feed** with these exact columns:

| Column | Type | Example |
|---|---|---|
| **Text** | Title | `Bold as a lion.` |
| **Kind** | Select with options: `Verse`, `Speak life`, `Headline`, `Reminder` | `Headline` |
| **Reference** | Text | `Proverbs 28:1` |
| **Tags** | Multi-select: faith, fear, discipline, purity, focus, peace, rest, identity, execution | `fear`, `identity` |
| **Active** | Checkbox (optional) | ☑ |

Connect it to `Jadon OS` the same way and copy its ID.

**Step 4: give the IDs to the Apps Script**
1. In Apps Script: ⚙ **Project Settings** (left side) → scroll to **Script properties** → **Add script property**. Add:
   - `NOTION_TOKEN` → your secret from Step 1
   - `NOTION_FEED_DB` → the feed database ID
2. **Save script properties.**
3. **Redeploy** (needed after any script change): **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. The URL stays the same.

**Step 5: pull it in**
In the app: **Library → Feed → Pull from Notion**.

---

## 6. Premium voice with ElevenLabs (optional, 10 min)

The phone's built-in voices sound robotic and there's no way around that. **ElevenLabs** makes voices that sound like a real narrator. It costs money, so here are the numbers:

- You pay per character read. The **Starter plan is about $6/month for 30,000 characters**.
- A full briefing is roughly **1,000–1,300 characters**. Every line is saved on your phone after the first play, so replaying it costs nothing.
- So Starter covers about **3 weeks of daily briefings**. If you use it every day, the next plan up gives plenty of room. Check current prices at <https://elevenlabs.io/pricing>.

(OpenAI's voices weren't used: OpenAI is shutting down those voice models in January 2027.)

**Steps**
1. Sign up at <https://elevenlabs.io> and choose the plan.
2. **Pick a voice:** open **Voices → Voice Library**, search for something like `deep narrator`, `British male` or `documentary`, play a few, and tap **Add to my voices** on the one you like.
3. **Get your key:** profile icon → **API keys** → **Create**. Copy it.
4. In Apps Script → ⚙ **Project Settings → Script properties**, add `ELEVENLABS_API_KEY` → your key. **Save**, then **redeploy as a new version** (as in 5b step 4).
5. In the app: **Settings → Voice → Premium (ElevenLabs)** → **List my voices** → tap your voice → **Test premium voice**.
6. Tap **▶ Brief me** on Home. The first time each day it takes a few seconds to prepare; tap again to stop.

**Optional:** turn on **Prepare the briefing in the background** so it's ready the instant you tap (it uses credits every day, even if you don't listen). If anything fails (no internet, out of credits), the app falls back to the phone voice automatically.

---

## 6b. Jarvis: the brain, consequences and Telegram (30 min)

Jarvis's brain is a **free, open model running in Ollama**. The rules (patience, lockouts, the Talks log) always run in your Apps Script, so they can't be skipped, and nothing personal goes into the GitHub code: **who you are lives in your Google Sheet**.

**Where the brain runs.** Two places, and you can use both:
- **Your laptop (free, private).** The app talks to Ollama on your computer directly. Nothing you say to Jarvis leaves your laptop except to your own Apps Script. This only works on the laptop: your phone can't reach it.
- **The server (for your phone).** Set `OLLAMA_URL` in Script properties to an Ollama your Apps Script can reach over the internet: Ollama's own cloud (`https://ollama.com`, needs an account and API key; it has a free allowance, check ollama.com for current limits) or a tunnel to your laptop. Without it, the phone shows "no brain is reachable".

**Settings → Jarvis → brain** chooses: **Auto** (Ollama on this computer when it's running, otherwise the server), **This computer** or **Server**. **Test Ollama** shows whether it's running and which models you have; tap one to use it.

**What gets sent to the model.** Your WHO I AM, your last 14 days (sleep, gym, food, scrolling, reading, porn yes/no, drinks, cigarettes, LLM minutes, morale, output, your word), your missions and what you type. It does **not** send slip tags, slip times, notes, "stuck deciding", your New Me documents or your boundary reps.

**Step 1: Ollama on your laptop**
1. Ollama is already installed. Open a terminal and download a model: `ollama pull qwen3:4b` (about 2.5 GB). It suits a laptop with 16 GB of memory and no graphics card. If replies come quickly and you want sharper ones, try `ollama pull qwen3:8b` and set it as the model in Settings.
2. Let the app talk to it. In a terminal: `setx OLLAMA_ORIGINS "https://jan2212.github.io"`. Then quit Ollama (right-click its icon by the clock → **Quit Ollama**) and open it again. Without this, Ollama refuses the app (Test Ollama says *Not reachable*).
3. In the app on the laptop: **Settings → Jarvis → Test Ollama**. You want **Online** and your model in green. If Chrome or Edge asks whether the site may access devices or apps on this computer, choose **Allow**.
4. A first reply can take a minute on a laptop (the model reads all of WHO I AM). Later replies are faster while Ollama keeps the model loaded (30 minutes).

**Step 2: the Apps Script**
1. Apps Script → ⚙ **Project Settings**: set the **Time zone** to `(GMT+02:00) Johannesburg`.
2. Copy the new `apps-script/Code.gs` into the Apps Script editor **but keep your own SECRET line** (don't paste `CHANGE-ME…` over it). Save.
3. In your Google Sheet, add a tab called **WhoIAm**. Paste the whole of your finished `WHO_I_AM.md` into cell **A1**. (Update it there whenever it changes. It's private: it isn't in the repo.)
4. Optional, for the phone: **Script properties** → `OLLAMA_URL` = `https://ollama.com`, `OLLAMA_API_KEY` = your key from ollama.com, `OLLAMA_MODEL` = one of its cloud models.
5. Pick **testJarvis** in the function menu → **Run** → allow access. The log says which brain the server has (or that it has none, which is fine for laptop-only), and whether the WhoIAm tab was found.
6. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy.**
7. In the app: **Jarvis → Report in**. Write where you actually are today and press **Send** (or Ctrl+Enter on a computer). The pill under *Jarvis* shows which brain answers: **Ollama · here** or **Ollama · server**.

Other Script properties: `OLLAMA_NUM_CTX` (default 16384: how much Jarvis can read at once). A paid `ANTHROPIC_API_KEY` still works as the server brain if you ever want it, but only when `OLLAMA_URL` is empty.

**Step 3: Telegram (Jarvis comes to you)**
1. In Telegram, message **@BotFather** → `/newbot` → follow the steps → copy the **token**. Add it as `TELEGRAM_BOT_TOKEN`.
2. Send your new bot any message. Then open `https://api.telegram.org/bot<TOKEN>/getUpdates` in a browser (with your token in place of `<TOKEN>`) and find `"chat":{"id": …}`. Add that number as `TELEGRAM_CHAT_ME`.
3. Run **testTelegram**. A test message should arrive.
4. Run **installJarvisTriggers** once (run it again if you installed it before: that removes the old 06:00 brief). From then on you'll get:
   - **10:00** a message if yesterday isn't logged
   - **21:00** the danger-window check (your word, your open commitment)
   - **23:00** deadlines, drift, repeat misses and overdue money are checked, and the **Ledger** tab is refreshed

Telegram reads your data from the copy that device sync keeps, so keep **Settings → Connection → Keep this device in sync** on. Messages never name porn: they say "a boundary".

**Step 4: your witness**
Tell him first what he'll get and what you want from him (a call, a hard question). Then he messages your bot once (bots can't message someone first), you find his chat id the same way, and you add it as `TELEGRAM_CHAT_WITNESS`. He's told automatically, with counts and rands only, when:
- the same miss happens two days running
- Jarvis locks you out
- you go two days without logging
- money owed to church is more than a week overdue

**Step 5: the rules**
In the app: **Settings → Jarvis**. Set the amount, what counts as a miss and your planned gym days, then tap **Lock these rules for 90 days**. Open a separate bank account or pocket called **Giving**: money that goes in never comes back out.

---

## 7. Curating what you're fed

Open **Library → Feed**. Pick a type: **Verse**, **Speak life**, **Headline**, **Reminder** or **Images**.

- **+ Add**: write your own. Tag it so the briefing knows when to use it.
- **★**: the item shows up three times as often.
- **On/Off**: keep it in your library without it showing.
- **Edit / Delete**: change or remove anything, including the starting content.
- **Images → + Add images from phone**: add your own wallpapers (like the GOD'S PLAN, lock in., Trust in GOD and portrait images). They're shrunk and **kept on the phone only**. They aren't uploaded to GitHub.
- **Pull from Notion**: replaces your Notion items with what's currently in your Notion feed database. Items you wrote in the app aren't touched.

The images that ship with the app (city, Porsches, crosses, names of God, faces) are in `assets/wall/`. The three images with people in them weren't included because the repo is public. Add them from your phone instead.

---

## 8. Backups

Until Sheet sync is set up, do this **every week**: ⚙ **Settings → Export JSON**. The file goes to **Downloads**. Copy it to Google Drive.

**To restore:** ⚙ **Settings → Restore from JSON**. This replaces everything in the app.

The JSON backup includes your logs, projects, reviews and Feed text. It **does not include images you added from your phone**. Keep the originals.

**Never upload backup files to GitHub.**

---

## 9. Changing the app later

Ask Claude in VS Code to make the change. Then:

1. Open `sw.js` and bump the version: `jadon-os-v14` → `jadon-os-v15` (and so on). **If you skip this, the phone keeps the old version.**
2. On GitHub: repo → **Add file → Upload files** → drag in the changed files → **Commit changes**.
3. Wait 1–2 minutes. Close the app fully and reopen it, twice if needed.

Your data isn't affected by code updates.

- **Add a daily field:** one line in `fields.js`. (Rule: if you add a field, remove one.)
- **Tune the status thresholds:** the `CFG` block at the top of `analysis.js`.
- **Change the starting content library:** `content.js` (affects fresh installs only; use the Feed tab for your own phone).

---

## 10. Troubleshooting

| Problem | Fix |
|---|---|
| GitHub page shows **404** | Wait 2 more minutes. `index.html` must be at the top level of the repo, not inside a folder. |
| Home image is black / font looks plain | The `assets` folder wasn't uploaded, or it's nested wrongly. It should be `jadon-os/assets/wall/…` and `jadon-os/assets/fonts/…`. |
| No **Install** option | Use Chrome, and check that the address starts with `https://`. Reload and try again. |
| Changes don't show on the phone | Bump the version in `sw.js`. Close and reopen the app twice. |
| **Sync failed: bad secret** | The secret in the app must exactly match the one in Code.gs (it's case-sensitive). |
| **Failed to fetch** | Check internet. The URL must end in `/exec` and access must be **Anyone**. |
| **Todoist failed: 401** | The token is wrong or missing. Copy it again into `TODOIST_TOKEN`, then redeploy as a new version. |
| **Premium voice failed** toast | Check `ELEVENLABS_API_KEY`, that you redeployed, and that you have credits left. Meanwhile it uses the phone voice. |
| Can't edit the Vision Board | That's the rule working. Edits open in the first 7 days of Jan, Apr, Jul and Oct. You can still fill an empty slot any time. |
| **Notion: Could not find database** | Connect the database to the `Jadon OS` integration (5c Step 2) and check the ID. |
| **NOTION_TOKEN is not set** | Add it in Script properties, then redeploy as a new version. |
| Something worked, now fails after editing the script | Redeploy as a new version (5b step 4). |
| **▶ Brief me** is silent, or the voice is weak | Turn the volume up. For a real narrator voice, set up section 6. In ⚙ **Settings → Voice**, try each voice with **Test voice** and lower Depth and Pace. For more voices on the S24: phone **Settings → General management → Text-to-speech → Preferred engine: Speech Recognition and Synthesis from Google → ⚙ → Install voice data → English (United Kingdom)**, then try the male voices. |
| The start-up animation is annoying | It only plays when you first open the app. Tap it to skip. If the phone's "Remove animations" accessibility setting is on, it's skipped entirely. |
| **Jarvis could not answer: no brain is reachable** | On the laptop: open Ollama, then **Settings → Jarvis → Test Ollama**. On the phone: the server needs `OLLAMA_URL` (6b, Step 2.4). |
| **Jarvis could not answer: can't reach Ollama** / Test Ollama says **Not reachable** | Ollama isn't running, or it refuses the app: set `OLLAMA_ORIGINS` and restart Ollama (6b, Step 1.2). |
| **Ollama doesn't have qwen3:4b** | Run `ollama pull qwen3:4b`, or pick a model you have under **Test Ollama**. |
| Jarvis is very slow | Use a smaller model (`qwen3:4b` or `llama3.2:3b`). Close heavy apps: the model uses your laptop's memory. |
| **Ollama: 401** (server) | `OLLAMA_API_KEY` is wrong or missing. |
| Jarvis talks about you generically | The **WhoIAm** tab is missing or A1 is empty. Run **testJarvis** to check. |
| No Telegram messages | Run **testTelegram**. Check you messaged the bot first, the chat id is right, you ran **installJarvisTriggers**, and device sync is on. |
| Telegram arrives at the wrong hour | Apps Script → Project Settings → Time zone → Johannesburg. Triggers fire within the hour, not on the exact minute. |
| The Library says **Earn it** | That's the rule: set your word for today and show up for a mission. Steady and the Log are always open. |
| Data disappeared | Chrome's site data was cleared. Restore from your latest JSON backup. |

---

## 11. What each file does

| File | What it is |
|---|---|
| `index.html` | Page skeleton: start-up screen, left menu, phone top bar |
| `tokens.css` | The design system ("Wayne / Night"): colours, type, spacing, buttons. Change the look here first. |
| `styles.css` | The whole look: black and white, heavy type, grain, red light-line, motion |
| `app.js` | Screens, briefing, Brief me voice (phone + ElevenLabs), Feed editor, Todoist |
| `content.js` | Starting library (scriptures, speak-life lines, headlines, rules) and how picks are made |
| `game.js` | Standards, day score, streaks, achievements, sounds, toasts |
| `psych.js` | The research write-ups, the emotion → tool map, urge-surfing prompts |
| `vision.js` | Vision Board, its rules, and the timeline |
| `become.js` | Identities, the gap, goals (WOOP, pace and forecast), patterns |
| `stats.js` | The dashboard: trend line, heatmap, standards, achievements |
| `steady.js` | Emotional regulation: naming, breathing, urge surfing, reframing |
| `library.js` | The 28 books distilled (principles, quotes, lenses) and The Code |
| `libview.js` | The Library screen: The Code, book pages, reading notes |
| `ground.js` | Ground: progress earned and lost per mission, and the loss warning |
| `partner.js` | Accountability: Ship, your word, the Partner call-out |
| `jarvis.js` | Jarvis: Report in, patience and the open commitment, the Body and LLM coaches, the daily lock |
| `giving.js` | The church ledger: misses, owed / set aside / given, the rules and their 90-day lock |
| `newme.js` | The New Me page: the two pattern cards, old → new, and the Boundaries pattern (pause, reps, truths, next steps, your document) |
| `stronghold.js` | New Me pattern 01, Perfection: the daily practice, the interrupt, the truths, the cycle, your document |
| `depth.css` | Design v2: texture and volume (grain, shadows, materials). Remove its line in `index.html` to switch it off |
| `life.css`, `life.js` | Design v3: dot-matrix numbers, dotted rings and charts, numbered instrument cards, status pills, the ivory panel, the outlined watermark and scroll reveal |
| `analysis.js` | Status rules, today's order, insights, thresholds (`CFG`), the drift alarm |
| `fields.js` | Daily check-in fields (single source of truth) |
| `storage.js` | Saving on the phone, backups, Sheet sync, Todoist/Notion/voice calls, your images and voice clips |
| `sw.js` | Offline mode (bump the version on every update) |
| `manifest.json`, `icon-*.png` | Lets Android install it as an app |
| `assets/fonts/` | Cormorant Garamond (display), Inter (text and buttons), JetBrains Mono (labels and data), all open licence |
| `assets/wall/` | Built-in wallpaper images |
| `apps-script/Code.gs` | Paste into Google Apps Script: Sheet backup, device sync, Todoist, ElevenLabs voice, Notion, Jarvis (the Ollama brain, patience, lockouts) and Telegram |
| `analysis/` | Space for the v2 Python notebooks |

---

## Roadmap toward "Jarvis"

- **Now:** a briefing every time you open the app, chosen from your own data. Premium voice read-out. Todoist tasks, a Vision Board with fixed dates, and curated content.
- **Next (after 3 weeks of data):** import your HabitNow and FitNotes history, run the Python analysis, and sharpen today's order with what actually predicts your good days.
- **Later, opt-in:** an AI-written daily briefing and replies when you talk back. This sends some of your data to an outside AI service, so it will be a switch you turn on. Push notifications at set times need a small server, which can be added through the same Apps Script.

**Privacy:** there's no in-app PIN, so your phone's screen lock is the protection. Sensitive answers only show in your own Log form, and the voice briefing never reads porn-related lines aloud. Correlation is not proof.
