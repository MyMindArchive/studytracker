# StudyTracker

Local-first desktop app for tracking study workload across subjects. Structure each
subject as a tree of tasks with estimated effort, run countdown sessions against those
tasks, type percent complete per leaf, and read effort-weighted progress and time
statistics. Everything lives in one SQLite file plus CSV mirrors you can open in Excel
or Python while the app is running. No accounts, no network.

Webversion: https://mymindarchive.github.io/studytracker/
## Stack

| Layer | Choice |
| --- | --- |
| UI | React 19, TypeScript, Tailwind v4, Radix primitives, Recharts, lucide icons |
| Shell | Tauri 2 (macOS `.app`, Windows `.exe`/NSIS cross-built from macOS; Linux untested) |
| Storage | SQLite via `tauri-plugin-sql`; sql.js + IndexedDB when run in a plain browser |
| Export | the workbook's XML written by the app and zipped with fflate, Tauri fs plugin for CSV mirrors |

## Run

```bash
npm install
npm run tauri dev        # native window (needs Rust: https://rustup.rs)
npm run dev              # browser-only mode at http://localhost:1420 (IndexedDB storage)
npm test                 # acceptance tests (vitest, in-memory sql.js)
npm run tauri build      # produces src-tauri/target/release/bundle/macos/StudyTracker.app
npm run install:mac      # build the .app and copy it into /Applications
npm run release:mac      # universal (Intel + Apple silicon) app zipped into release/
npm run release:web      # browser build zipped into release/
npm run release:win-web  # browser build + double-click launcher for Windows, zipped into release/
npm run release:win      # Windows .exe + installer cross-compiled with cargo-xwin (see below)
```

To update an app you built yourself: quit it, `git pull`, `npm ci`, `npm run install:mac`. That replaces only the app; the data in
`~/StudyTracker` stays, and the app makes a copy of it every day.

## Sharing the app with other people

* **macOS, no install**: `npm run release:mac` builds a universal (Intel + Apple silicon)
  app and zips it to `release/StudyTracker-mac.zip`. Send that zip plus `INSTALL.txt`.
  The recipient unzips and double-clicks; because the build is only ad-hoc signed they
  approve it once under System Settings → Privacy & Security → "Open Anyway". Removing
  that prompt needs an Apple Developer ID certificate and notarization
  (`bundle.macOS.signingIdentity` in `tauri.conf.json`, then `xcrun notarytool`).
* **Web, any OS**: `npm run release:web` builds the browser version into
  `release/StudyTracker-web.zip`. Host the contents on any static host (GitHub Pages,
  Netlify, Vercel, Cloudflare Pages) or serve locally with `npx serve dist`. Pushing to
  GitHub also publishes it automatically via `.github/workflows/pages.yml` once GitHub
  Pages is enabled with "GitHub Actions" as the source. Browser mode keeps data in
  IndexedDB and has no CSV mirror or folder picker; exports download.
* **Windows, no install (browser edition)**: `npm run release:win-web` builds
  `release/StudyTracker-windows-web.zip`. The recipient unzips it and double-clicks
  `StudyTracker.cmd`: a bundled PowerShell script serves the `app/` folder on
  `http://localhost:4173` and opens it in an app-style Edge/Chrome window with its own
  profile. Nothing to install, no admin rights; data lives in that browser profile under
  `%LOCALAPPDATA%\StudyTracker`. Sources are in `windows-launcher/`.
* **Windows desktop app, built on this Mac**: `npm run release:win` cross-compiles with
  `cargo-xwin` and produces `release/StudyTracker-windows-portable.zip` (just
  `StudyTracker.exe`, unzip and double-click). It then tries to make the NSIS installer
  (`release/StudyTracker_<version>_x64-setup.exe`, per-user, no admin); Homebrew's `makensis`
  currently crashes with `std::bad_alloc` on macOS, in which case the script just warns and the
  installer comes from the GitHub workflow instead. One-time setup: `brew install nsis llvm lld`,
  `rustup target add x86_64-pc-windows-msvc`, `cargo install --locked cargo-xwin`
  (the first build also downloads the Windows SDK, ~1 GB, into `~/Library/Caches/cargo-xwin`).
  Windows 10/11 ship the WebView2 runtime the exe needs; the installer fetches it if missing.
  Recipients click "More info → Run anyway" on SmartScreen once; a code-signing certificate
  removes that. The same artefacts are built by `.github/workflows/release.yml` when a
  `v*` tag is pushed, or when it is run by hand on the Actions page; both make a draft release.
* Desktop builds keep data in `~/StudyTracker` (`%USERPROFILE%\StudyTracker` on Windows).

## Where data lives

On first launch the app asks for a folder (default `~/StudyTracker`). It contains:

```
studytracker.db        SQLite database (WAL mode)
nodes.csv              regenerated on every write when the CSV mirror is on
sessions.csv
pct_history.csv
checklist.csv
weekly_summary.csv
backups/               daily copy of the .db, last seven kept, plus one from before each upgrade
```

The chosen path is remembered in the webview's localStorage; change it under Settings.

## Backup and restore

**Settings → Backup & restore → Download backup** writes one `.json` file holding everything:
projects and tasks, logged sessions, percent and status history, checklists and settings.
Keep it wherever you keep your own files — it is the copy that survives a lost laptop, a
cleared browser or a move between the desktop app and the browser edition.

**Restore from backup…** takes that file back in. It also accepts:

* `studytracker.db` — the database file itself (the desktop app's, or **Download .db** in
  the browser edition), and
* the exported CSVs — pick `nodes.csv` together with `sessions.csv`, `pct_history.csv`,
  `status_history.csv` and `checklist.csv` in one go and everything comes back with them.
  Files are recognised by their header, so `nodes (1).csv` works too. CSVs carry no
  settings, so targets, presets and the backdrop are left as they are.

A restore replaces everything currently in the app, so it shows what the file holds against
what is there now and offers to save a copy of the current data first. Either the whole
restore lands or none of it does — a failure part way leaves the database untouched.

The desktop app also keeps seven daily copies of the database in `backups/`, and one named
`before-upgrade-from-v6-<date>.db` whenever a new version rewrites the file. The browser
edition has no such folder: it offers the file as it was before the last upgrade in the same
place in Settings, and otherwise the downloaded backup is the only copy.

Two browser tabs can be open at once: each takes in what the other saves.

## Data model

The rules behind it, what the database itself refuses, and the books they come from are in
[DATABASE.md](DATABASE.md).

`nodes` — id, parent_id (null for subjects), name, depth, sort_order, est_effort,
pct_complete (leaves only), deadline, planned_start, status, priority, note, created_at,
updated_at, weight (share among siblings, default 1), rollup_mode
(`equal`|`weight`|`effort`|null = inherit), and subject-only fields unit,
hours_per_unit, weekly_target_hours, color.

`nodes.priority` is an INTEGER rank, not a word: ordering is the whole point of the
field, and a text column would sort `emergency` before `high` before `low`, so every
query and comparator would need a lookup table to undo it. The five levels are Low 10,
Medium 20, High 30, Urgent 40 and Emergency 50 — spaced by ten so a level can be slipped
in later without rewriting every row or invalidating backups already on disk. The column
`CHECK`s the range (1–100) rather than the five exact values, so a file written by a
future version with more levels still restores; anything between two known levels reads
as the lower one. NULL means nothing was said, which is not the same as Low. The CSV
mirror writes the word (`urgent`) for legibility and reads back either the word or the
rank.

`nodes.note` (schema v6) is free text on any node, project or task, edited in the
details pane under the checklist (tasks) or the children list (groups) and saved when the
box loses focus. NULL means no note; clearing the box writes NULL, not an empty string.
It travels with backups, the CSV mirror, CSV merge (a blank cell leaves the note alone)
and Duplicate. Rows with a note show a small note mark; hovering it shows the start.

`pct_history`: one row per percent change (id, node_id, pct, changed_at), one per task and
moment. `nodes.pct_complete` is always its last row: triggers copy it across. Undoing a
change takes its row out again.

`status_history`: the same for being blocked (id, node_id, status, changed_at, note), with
`nodes.status` as its last row.

`checklist_items` — tick boxes under a leaf task (id, node_id, label, done, sort_order,
created_at). While a task has items, its percent is derived: done ÷ total, each item
counting equally, written through the normal percent path so it appears in `pct_history`.
The slider and percent field are locked until the last item is removed.

`sessions` — id, node_id (nullable), cycle_id (nullable), mode (`single`|`cycle`),
planned_seconds, actual_seconds, started_at, ended_at, ended_reason
(`completed`|`aborted_credited`|`aborted_discarded`), note, source
(`timer`|`manual`|`imported`|`unknown`), tz_offset (minutes east of UTC where and when it
started, NULL if unknown). Discarded sessions are stored
with `actual_seconds = 0` so no time is counted, but they still appear in completion rate.

`settings` — key/value JSON. Schema is versioned with `PRAGMA user_version`; migrations
live in `src/db/migrations.ts`.

### Roll-up rules

Every parent combines its **direct children** with one of three rules. The default rule
lives in Settings → Progress (`rollup_mode` setting, default `equal`); any subject or
group can override it from its detail panel (`nodes.rollup_mode`), and the override is
inherited by everything beneath it.

| Rule | Parent percent |
| --- | --- |
| `equal` | mean of child percents — a group counts once, however many tasks it holds |
| `weight` | Σ(child `weight` × child pct) ÷ Σ child `weight`; weights default to 1, 0 excludes a child |
| `effort` | Σ(leaf `est_effort` × leaf pct) ÷ Σ leaf `est_effort` over all descendant leaves; leaves without an estimate carry no weight, and if none has one the mean of leaf percents is used |

* `estTotal` is always the plain sum of descendant leaf estimates so hour statistics are
  comparable across rules; `doneTotal = estTotal × pct / 100` follows the displayed percent.
* Status is derived: 0 → Not started, 100 → Done, otherwise In progress.
* Root shows overall percent and total hours logged. Projects weigh by their estimated hours, and one
  without any estimate weighs as much as the average of the others, so finishing it always shows. The hours left are the
  forecasts of all projects added up (see *Hours left*), and say *at least* while some have none.

## Screens

* **Tree** — collapsible tree, inline rename/effort/percent (slider or typed), per-task
  checklist in the detail panel (e.g. Theory / Exercise / Review) that drives the task's
  percent and shows as a 2/3 chip on the row, drag rows
  to reorder (drop on upper/lower quarter) or re-nest (drop on the middle), right-click
  for add child / start timer / rename / duplicate / delete. A new project or task opens with its
  name ready to type over. A **Due** column shows each
  row's deadline relative to today (today / in 3d / 2d overdue; finished work is struck
  through, or says "was due Dec 7" once that day is over); a parent without its own date shows, in italics, the earliest deadline among
  its open tasks. Each row can carry a **priority** — Low, Medium, High, Urgent or
  Emergency — set from the detail panel or the row's right-click menu, and shown as a
  coloured chip on the name (in the Paris skin its first letter, stronger in colour and form with every level); a group with no priority of its own shows, hollow
  or in the Paris skin in italics, the highest one still open beneath it. The header's sort control orders every sibling group
  by priority (highest first, ties broken on the deadline, no priority last), urgency
  (remaining effort per day until due), due date, progress, remaining effort or name;
  manual order is the stored drag-and-drop order and the only mode where dragging is
  enabled. The numeric columns (%, Est. effort, Weight, Due) and the details pane are
  resizable by dragging their dividers (double-click to reset) and remembered per device;
  Name and Progress keep their own flexible widths, up to a limit, so that a name and its bar
  stay close on a wide screen. A blocked task says *blocked* on its name. The right panel holds
  the details: name, status and whether it is blocked, percent, dates, checklist, notes, the last eight weeks
  (hours above, percent below) and the sessions; with nothing selected it lists the next five tasks, each with a Start
  button. An open task also has one on its row. Header shows root totals and a subject filter.
  The details pane, here and on Focus, gives way before the names in the list do; where both do not
  fit it opens as a drawer over the list.
* **Focus** — the same work as a flat list, without the tree. It lists the *deepest open
  node you marked* with a priority or a deadline: if Chapter 1 is Urgent and Part A inside
  it is Urgent too, only Part A is listed, and Chapter 1 comes back once Part A is finished.
  A listed task without its own priority or deadline takes the nearest ancestor's. Three
  orders: **Priority** (ties on the deadline), **Deadline** (ties on priority) and
  **Combined**, fewest *spare days* first. Spare days are the days left (today included) minus
  the days the remaining work takes at the daily target, never below 0; overdue work comes
  just before that. Priority is a head start on the same scale: Low 1 day, Medium 2, High 3,
  Urgent 7, Emergency 14. No deadline counts as 14 days out. The work left is the
  forecast below. A task without one counts as no work, so what is not known never moves a task up.
  On top stands the line for **today**: the task to sit down to, about how long it takes, and how much study a day keeps
  every deadline, or how many hours too many there are and by when. *Why?* shows the sum. The Timer shows the same line.
  Blocked work sits at the bottom, its bar faded. The list shows the spare days in a column of their own
  when it is wide enough. The project column opens the branch above the task
  (ancestors with their roll-up, the task among its siblings); leaf rows have the same
  progress slider as the tree; clicking a row opens the details pane, and the play button
  at its start runs the timer on it in one click. The Timer shows the top five as
  **Up next**, and its task picker lists them above the tree.
* **Timer**: opens in the mode used last, Count up the first time, and every Start button in the
  app uses that mode. Count up (below), Single (dial or typed duration, editable presets) or Cycle (work, break,
  rounds, long break every N). Each work block writes its own session row sharing a
  `cycle_id`; breaks are never logged. Pause/resume, +5/+10, abort with credit or discard.
  Settings › Backdrop & bell adds an optional backdrop image (shrunk to 1920px, stored in the
  database) with a dark or light translucent overlay of adjustable strength, and a custom
  bell sound (MP3/WAV/OGG/M4A up to 3 MB) in place of the built-in chime.
  **Count up** runs as a stopwatch towards a goal in hours, set beside the clock and kept as a
  setting. Once round the ring is the goal, and past it the ring stays full; the dial says at what
  time the goal is reached. The skin's figure fills up to it as well. In the Louvre, Kyoto and Paris it is a
  large picture with the clock small beside it, and there it also fills through a Single or a Cycle. Reaching
  the goal rings once and the clock goes on. If you finish before it, the picture stays as far as you got until the next session. The session is written when you press Finish, and at 12 h it stops by itself
  and logs the 12 h. It is stored as a single block whose planned time equals the time
  counted, since the sessions table only knows single and cycle.
  After a Single comes a break of 5 minutes (0 to 60, set under the presets; 0 for none). The skin keeps its finished
  picture through it. Skip starts the next countdown, End goes back to the clock, and a Start button cuts it short.
  A running Count up or Single is noted every ten seconds: after a crash or a closed window it is
  back, paused, at the time last noted. Cycles are not.
  Untagged sessions trigger one skippable tag prompt per run.
  A tagged run ends with a small card that asks how far the task is now (one tap: a quarter, half, most of it,
  finished, or still where it was; an exact percent; or its checklist) and takes a note; a cycle asks once, at the end. A timer that is already
  running is never moved to another task: starting a second one says so and changes nothing.
  **Log time** at the top records hours worked away from the timer, as on the Inbox.
  An idle timer carries the first task of the Focus order until another one, or Untagged, is
  picked, or it is finished; where a group comes first, the first open task in it. Inside the dial, one ring (or water, by skin) shows today; full is the daily target. The
  running clock is already counted in, there and at the foot of the menu.
* **Inbox**: sessions with no task; assign one at a time, or tick several and the head of the
  list turns into the control that assigns them. Badge appears
  when untagged time exceeds the threshold setting. Assigning and deleting can be undone.
* **Dashboard**: opens with whether the deadlines will be met: one canvas (or avenue, or boat on the Seine,
  or the bicycle of a flower seller, depending on the skin) per project with what is done and, lighter, where it lands
  it by its own deadline, the same numbers as a table, and the next three tasks with a
  Start button. Every card below names its subject and then what it found: the projects that
  are behind with the hours and the largest tasks left in them, and open tasks that need attention, drawn from the day they were started, pale since they went quiet, the first
  five with a button for the rest; this week's hours against each weekly target; pace, one small
  chart per project; study time by day, week or month against the target. **Look back** says in a
  line each what the last cards found and opens them: hours spent against planned, with a
  diamond at what the finished work was worth and a warning past the plan under 80% done; how far
  estimates were off; how far the forecast would have been off on finished projects; sessions with an hour-of-day heatmap. Whether it is open is remembered per device.
* **Settings**: opens with a picture of every skin, by day or by night, to choose from. Then what is changed most: daily target, badge
  threshold, presets, cycle defaults (drawn as a strip, as long as they are), backdrop and sound; then how things are counted: the
  default rule for progress and the length of a pace period; then the data: **Backup & restore**, where it is kept, Excel and CSV
  export, and adding tasks from a CSV with a preview. The desktop app can also keep the CSV files up to date by itself.

### Hours left

`src/lib/forecast.ts` learns how long work takes from the hours that finished work took, so nobody has to estimate.

* Only tasks without children are forecast. A parent is the sum of its tasks, whatever its percent says.
* A task is expected to take what the finished ones beside it took; fewer than a handful are mixed with what is usual at
  its level of the project, and that with the other projects, each of them counting once. Another level of the project
  counts only when no project knows that level. A chapter that is not split is
  compared with whole chapters. With nothing to go by there is no forecast, and no number is made up.
* Its own hours take over as it moves: `(¼ × usual + hours) ÷ (¼ + share done)`.
* Hours since the percent was last said are work whose progress is not known. They count at the usual speed, and never
  use the task up.
* Work finished without the timer teaches nothing, and neither does going over finished work again. Time logged on a
  parent is spread over what moved in it; while nothing was said to have moved, it counts as work done on the open tasks.
* With nothing else to go by, a task's own speed counts from 20% on, not from the first few percent.
* A typed estimate is used, corrected by how far off the finished ones were. Older versions gave every new task a 1;
  `settings.estimates_since` holds when that ended, and a 1 from before is not taken for an estimate.
* Work that turns up along the way is allowed for (`src/lib/growth.ts`). Each task has the day it was added, so a finished
  project shows how much was missing from its list at any point; an open one is expected to grow as the finished ones did
  from the same point on: where as much of the list was done, and the list had grown by as much since the start. It is shown apart from the list and counts at the deadline of the project. Splitting a task is no
  new work, and a chapter that is not split yet is compared with whole ones, so nothing in it counts twice. Without a
  finished project only the list counts, and *Why?* says so.
* For the day, the work of all projects is added up in the order it is due and held against the daily target on the
  usual number of study days, five to seven a week, read from the last four weeks. A project at 100% asks for nothing more.

The dashboard goes by the same plan (`byHours` in `src/lib/outlook.ts`): a project is *behind* when its work does not fit
before its own deadline at the daily target, after all that is due earlier. It *fits only at the target* when the hours of
the last four weeks would not do. *By deadline* is how far it gets at the target. Where nothing says how long the work
takes, the verdict goes by the pace. The pace below is a separate figure, in percent per day.

### How good the forecast is

`src/lib/accuracy.ts` tries the forecast on the ten projects that were finished last. Each is put back to the evening when a
quarter, half and three quarters of its hours were done, with the tasks, percents, sessions and other projects of that
evening and nothing from later. What the forecast says then is held against the hours that came. The typical miss is the
median. A typed estimate has no date, so it counts as it is now, and hours typed in later count on the day they were
typed in for. It is worked out one forecast at a time after the dashboard has opened (`useAccuracy`).

### Pace & finish

Each project gets a small chart on axes they all share: what is done, a dashed line for
where the current pace leads, a thin line for what the deadline *needs*, and a bar on the
day itself for the gap between the two. Only the project's own deadline counts here, as at
the top of the dashboard; a date on one of its tasks shows in the tooltip. A deadline very
far out is cut at the edge so the others stay readable. Pace is points gained divided by
the days it took, counted from the day the project started, so a project started this
morning reads as a day's work rather than an hour's. A pace that rests on a single period
says so.

## The top of a screen

Every screen but one opens with the same strip, from the same left edge: its name, what there is to
know, and on the right what can be done there. The dashboard starts at that edge with its finding
in large letters and has no strip.

## The menu

On a phone the browser version has its menu at the foot and one column: see `src/phone.css`. The rest of this section describes the desktop.

The menu stands on the left. Drag its edge to make it wider, or narrow enough that only the icons
stay; double-click the edge to reset it, or focus it and use ← →. The width is remembered per
device. In a window under 1000px it is always icons.

## Skins

The rules behind the look, and the books they come from, are in [DESIGN.md](DESIGN.md).

Four skins restyle the whole app without touching layout or data, each in light and dark:

* **Louvre** (the default): a wall in the red picture galleries (by lamplight in the dark theme), courtyard stone and slate, headings in
  Garamond. Each project is a canvas in a gilt frame on its way from a chalk drawing to a painting: painted from the foot up is
  what is done, laid in with brown is how far it gets by the deadline, bare chalk is what is still missing then. The large
  one, the court with the pyramid, is all work together. Point at a canvas to see which painting in the Louvre it is after. Up to ten
  projects hang there, each with a painting of its own. A few visitors keep it company; they stand for nothing and never move. The menu is one walk through the museum, a room for every screen:
  * *Tree, the plan*: a wing for every open project, a room for every task, coloured as far as it is done, and a dotted line to
    the open task or the next one. Point at a room to see its name and its row in the list, click it to go to its task.
    In a project with more than seven tasks those that are done share a room, and so do those that are far off.
  * *Focus, the stairs*: the first six tasks climb to the Winged Victory, one step for every five percent. Those not begun wait at the foot. The red label is what to do next.
  * *Timer, the studio*: the project's canvas on an easel, painted as far as the session is, with the painter on a ladder where the paint ends.
    By day the light comes from the window, in the dark theme from a lamp over the picture.
  * *Inbox, the store*: every session without a task is a canvas with its face to the wall, as wide as it was long. Click one to tick it.
  * *Dashboard, the red room*, and at the end of the page a green room for finished projects, with the date and the hours on a brass plate.
  * *Settings, the workshop*: a tool for every section. Click one to go there.

  A project keeps the same painting in all rooms. In a narrow or low window the plan and the stairs give way to the lists.
  Today's hours are a glass pyramid of 100 panes at the foot of the menu, one lit pane for each percent. Priority runs from light to dark slate.
* **Kyoto**: the city as a woodblock print, in Prussian blue, straw and moss on paper, by day or by night, headings in Noto Serif. Each
  project is an avenue: clear with its shops and people as far as it is done, misty as far as it gets by the
  deadline, under a cloud where something is still missing then; at night lit, only outlined, and black. The festival float stands where the work is. The pagoda is all work
  together, printed in colour up to the share that is done. The menu leads through one house, a place for every screen:
  * *Tree, the chest*: a step for every open project, a drawer for every task, dyed as far as it is done. Point at a drawer to light up its row in the list, click it to go there.
  * *Focus, the garden path*: twenty stones to the tea house, five percent each. The first six tasks hang there as lanterns; the lit one is what to do next.
  * *Timer, the stone garden*: the gravel is raked as far as the session is. In the dark theme the gardener carries an oil lamp.
    On spring nights it is *the pond*: a smith and a fox spirit light five lanterns along a temple pond, one for every fifth of the session, and the light goes through a weeping cherry from left to right.
    At the goal they sit down under it with tea and dango.
    On autumn nights it is *the ghost parade*: old lanterns, a tea kettle that is also a badger, a paper door with eyes and others come out of the dark and climb to a small shrine, one place on with every nineteenth of the session,
    while the two watch from a straw mat. The maples and stone lanterns light up as they come by. At the goal the shrine is lit, and an umbrella comes running after them, too late.
    On summer nights it is *the river festival*: the same two watch from a deck over the river, and the session opens one
    firework after the other, from small to large. A rocket climbs at the start, and another at the goal, where the largest opens.
    On winter nights it is *the round window*: from a dark room you watch the two build a rooster and a fox of snow, first in bamboo, then in snow from the ground up,
    while the windows of the town light up. At the goal they come in for tea.
    A ginger cat keeps you company in all of them. By day he watches you work and falls asleep halfway through. At night he sits at the pond, reaches for your shaved ice at the festival,
    is too tired for the ghosts, and has taken one of the cushions behind the round window. At the goal he looks at you and closes his eyes slowly.
  * *Inbox, the entrance*: every session without a task is a wrapped parcel, as wide as it was long. Click one to tick it.
  * *Dashboard, the folding screen*, and at the end of the page a stamp book for finished projects, with the date and the hours.
    A street lantern under the picture shows what to do next, with a button to start it. It says 次 (next), and 今 (now) while the timer runs. It goes out when nothing is waiting.
  * *Settings, the shelves*: a thing for every section. Click one to go there.

  Only this skin has a **Season**, in Settings under Appearance: Spring, Summer, Autumn, Winter, or *By date*, which takes January and
  February as winter, March to May as spring, June to September as summer and October to December as autumn, because the maples of Kyoto are red
  that late. It changes the pictures, from the sky to the food on the tray, and no number. In winter snow falls and in spring cherry petals drift past, on the dashboard, in the gardens
  and outside the round window; they stand still if your system is set to less motion.
  If the movement distracts you, the small button on the picture (*falling* / *still*) holds them where they are, and with them the water and the boughs of the pond, the ghosts and the cat, on every screen, until you press it again. It is in Settings under Appearance too. A summer's day is the
  brightest of the year, and in the dark theme a summer's night has fireflies and fireworks over the river,
  with the festival in the timer, a spring night has the pond there, an autumn night has the ghost parade there, and a winter night the round window. By date, the timer has its winter
  nights from December on, one month before the other pictures.
  Today's hours are a paper window at the foot of the menu that lights up from below.
* **Paris**: a zinc grey page with a fair day on the Seine painted at the top of the dashboard (its evening
  in the dark theme), and headings in Bricolage Grotesque. The Eiffel Tower in the middle turns gold up to the share of
  all work that is done. Each project is a sailing boat, in a softer tone of its own colour, on its way to the pier where it is
  finished, with a flag where it gets by the deadline. Red appears only for a project past its deadline; a late task is
  filled amber, one due soon is plain amber. A few people and animals keep the scene company; they stand for nothing and never move.
  The tree is a map of the Métro: a project is a line, a task a station, a group a branch. A tick is a finished station, the wide ring
  is the task to do next.
  Focus has a line of its own: the next three weeks, with a station for every day on which something is due and a ring for each task.
  Overdue tasks wait before today, and the end of the line says how many are due later or have no date. Its header adds up the work due
  in the seven days from today, with what is overdue, against the hours your daily target gives in that time.
  The inbox shows every day with something to sort from morning to evening, with all you did on it, and asks what the dark session was.
  Press one of the three tasks you worked on closest to it, or pick another; it goes on to the next one. Click any dashed session to ask
  about that one, and **Show as a list** for many at once. A narrow window has the list.
* **Vietnam**: painted in gouache with a flat brush, flowers and sun by day, lanterns and light on dark water by night, with headings in
  Paytone One and text in Be Vietnam Pro. Day and night are two different pictures on every screen, with one rule: a picture has a fixed number
  of things in it, and as many of them are open or lit as the share of the work that is done. On the dashboard every project is the bicycle of a
  flower seller with a bunch for each 10%, or a boat in a ring of water lilies, in the project's own colour, and the bougainvillea over the door or the great ring of
  lilies is all work together, one flower for each percent. Focus is the road over the Hai Van pass, with a motorbike for each of the first five
  tasks; the crossing is 100%. The timer is a bicycle with 25 bunches of flowers or a boat with 25 lanterns on the river of Hoi An, one for each
  4%. In the inbox a session without a task is a bucket of flowers in front of the hydrangeas of Da Lat, or a basket boat that is still out.

At the foot of the menu each skin shows today against the daily target as its own symbol: the pyramid,
the window, the tower, or a basket of flowers that is a boat with lanterns at night.

The canvases, the avenues, the boats and the bicycles are charts of the same numbers. Only the one of the skin
you wear is drawn. Someone whose saved skin no longer exists gets the default, or its successor: the Vietnam of today took
the place of Mont-Saint-Michel, of Ha Long Bay and of an older Vietnam in silk embroidery.

A skin is pure CSS: `src/index.css` defines the design tokens (colours, fonts, radii,
border widths, shadows) on `:root`, a set of semantic component classes
(`.btn`, `.input`, `.card`, `.seg`, `.nav-item`, `.menu`, `.dialog`, `.toast`, `.pill`,
`.choice`, `.progress`, `.round-btn`, …) that read only those tokens, and then
one `html[data-skin="…"]` block per skin that overrides the tokens plus a few class-level
tweaks. Components do not branch on the skin; only `<Worn>` leaves the pictures of the other skins out of the page. The registry of skins is
`src/lib/skins.ts`; `applyTheme()` in `src/store/app.ts` sets `data-skin` and the
`.dark` class on `<html>`.

## Keyboard

`space` start/pause timer · `N` new task: inside the selected project or group, or
right below the selected task (with nothing selected, a new project) ·
`E` edit percent of the selected row · `⌘Z` undo (added tasks, delete, percent edits, session delete) ·
`Alt+↑` / `Alt+↓` move the selected row among its siblings (manual order only).

## Assumptions carried from the spec

* Tree depth is unlimited; the UI is tuned for three levels.
* Deadlines drive the Due column and the sort orders; there is no burn-down chart.
* Break blocks are never study time.
* Weeks start on Monday.
* Subject colours propagate to every chart.
* A subject with `unit = hours` and no `hours_per_unit` converts 1:1.
* A new child task starts without an estimate and with `weight = 1`. Under the `effort` rule it starts with
  `est_effort = 1`, because without one it would not count; clear the estimate to exclude it, under the `weight` rule
  set the weight to 0.

## Implementation notes

* Multi-statement writes go through the Rust `sql_batch` command, which runs them in one
  transaction on a single SQLite connection. The SQL plugin's `execute` is pooled, so a
  front-end `BEGIN`/`COMMIT` pair can land on different connections and hold a write lock.
* Only the name cell of a tree row is draggable, so sliders and inputs keep their own
  pointer gestures. The dragged id is tracked in module state because WebKit does not
  expose custom `dataTransfer` types during `dragover`.
