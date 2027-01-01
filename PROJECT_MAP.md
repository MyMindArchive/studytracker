# StudyTracker — Project Map

Handoff note for a fresh session. Describes what lives where and how the pieces
connect. Folder on disk is `~/Downloads/Pomofocus`; the app itself is named
**StudyTracker** (`package.json` name `studytracker`). **Not a git repo** (no `.git`),
though `.github/workflows` exist for when it is pushed.

## What it is

Local-first study/workload tracker. Subjects are trees of tasks with estimated effort;
countdown (Pomodoro-style) sessions log time against tasks; percent complete rolls up
the tree; a dashboard reads time and progress statistics. One SQLite file + CSV mirrors.
No accounts, no network.

Two runtimes from one React codebase:
- **Desktop (Tauri 2)** — SQLite via `tauri-plugin-sql`, real folder on disk, CSV mirror,
  native notifications, daily DB backups.
- **Browser (vite dev / static host)** — sql.js + IndexedDB, exports become downloads,
  no folder picker and no CSV mirror.

## Top level

```
.claude/launch.json        preview server configs: "studytracker-web" (npm run dev, :1420),
                           "studytracker-dist" (python http.server on dist, :4173)
.github/workflows/
  pages.yml                pushes browser build to GitHub Pages on push to main
  release.yml              on tag v*, or by hand, builds macOS universal .app + Windows NSIS -> draft release
index.html                 vite entry, mounts #root
vite.config.ts             react + tailwind v4 plugins; base "./"; dev port 1420 (strictPort);
                           vitest config lives here (environment node, src/**/*.test.ts)
tsconfig.json              strict, ES2022, jsx react-jsx, path alias @/* -> src/*
package.json               scripts: dev, build, test, tauri, install:mac, release:mac, release:web,
                           release:win-web (browser build + Windows launcher), release:win (cargo-xwin cross-build)
scripts/release-win.sh     Windows cross-build: needs brew nsis/llvm/lld + cargo-xwin + msvc target
windows-launcher/          StudyTracker.cmd + serve.ps1 (PowerShell HttpListener static server on :4173,
                           opens Edge/Chrome --app window with its own profile) + README-Windows.txt
README.md                  full spec: data model, roll-up rules, screens, skins, keyboard, assumptions
DATABASE.md                the database rules, the book behind each, what is kept over time
DESIGN.md                  the design rules, the book behind each, and where the app follows it
art/kyoto/                 the code that draws the pictures of the Kyoto skin into src/assets/kyoto; the app never runs it.
                           Its README.md says how
art/skins/                 shoots the small pictures of the skins for Settings, into src/assets/skins (see its README)
art/vietnam/               the same for the Vietnam skin, into src/assets/vietnam, and the numbers in src/lib/vietnam.json. Its README says how
INSTALL.txt                note shipped next to release/StudyTracker-mac.zip (Gatekeeper steps)
dist/                      build output (gitignored; `npm run build` recreates it)
release/                   packaged zips: StudyTracker-mac.zip, StudyTracker-web.zip,
                           StudyTracker-windows-portable.zip, StudyTracker-windows-web.zip, INSTALL.txt
node_modules/              247M
src-tauri/target/          Rust build cache (gitignored, multi-GB; `cargo clean` or delete freely,
                           the next `npm run tauri build` recreates it)
```

## src/ — frontend (React 19 + TS, ~4.9k lines)

```
main.tsx                   ReactDOM root; in DEV exposes window.__app / window.__timer
App.tsx                    boot gate: phase booting | pick-storage | ready | error
index.css                  ALL styling: the five text sizes, design tokens on :root, semantic classes
                           (.btn .input .card .seg .nav-item .menu .dialog .toast .pill
                           .choice .progress .round-btn), then one
                           html[data-skin="…"] block per skin. Components never branch on skin.
phone.css                  the browser version up to 640px wide, for all skins; loaded after index.css and outside its layers
types.ts                   DbNode, Session, ChecklistItem, PctHistory, Settings (incl.
                           timer_background / timer_overlay / timer_overlay_tone / timer_background_quality / bell),
                           MediaAsset (name + data: URL), DEFAULT_SETTINGS, RollupMode,
                           SkinId, SeasonChoice, SUBJECT_COLORS
assets/kyoto/              the pictures of the Kyoto skin, layer by layer (-day and -night, the scenes for each season), its paper,
                           and the font for the characters on the signs. Loaded by the CSS of that skin only
platform.ts                Tauri-vs-browser shim: homeDir, pickFolder/pickOpenFile/pickSaveFile,
                           ensureDir, writeText/writeBytes/readText, downloadBlob, saveBytes,
                           openPath, notify, backupDatabase, readBytes,
                           playChime(customDataUrl?) — custom bell falls back to the synth chime
```

### src/db/ — storage
```
driver.ts                  SqlDriver interface (select/execute/transaction/close/location)
                           + isTauri()
params.ts                  normalizeParam(): undefined->NULL, bool->0/1, NaN->NULL, Date->ISO (both drivers)
index.ts                   openDatabase(path): picks driver, sets a copy aside, runs migrate();
                           storage-path memory in localStorage ("studytracker.storage_path");
                           DB_FILENAME = studytracker.db; defaultStoragePath = ~/StudyTracker/…
tauri.ts                   TauriSqlDriver — tauri-plugin-sql; multi-statement writes go
                           through the Rust `sql_batch` command (pool would split BEGIN/COMMIT)
sqljs.ts                   SqlJsDriver: sql.js in the browser, saved through idb.ts (debounced,
                           chained in order, flushed on pagehide); execute() waits while a
                           transaction is open; nested transaction() joins the outer one;
                           remembers unsaved writes and does them again on top when another
                           tab saved first; also used in-memory by the tests
idb.ts                     FileStore: the file and its revision in IndexedDB, save only if the
                           revision is still the expected one, news of other tabs' saves
migrations.ts              versioned schema via PRAGMA user_version; MIGRATIONS array,
                           CURRENT_SCHEMA_VERSION, migrate() (version bump inside the same
                           transaction as the DDL; refuses newer-schema or foreign SQLite files).
                           Never edit a shipped entry. v7 holds the CHECKs and the triggers
                           that keep nodes.pct_complete / nodes.status at the last history row
repo.ts                    every SQL call: nodes CRUD, setPct/undoPct (pct_history), setStatus/
                           undoStatus (status_history), snapshotSubtree/restoreSubtree (undo),
                           mergeNodes (CSV merge),
                           moveNode, duplicateNode, checklist CRUD + checklistPct/
                           syncChecklistPct, sessions (insert/assign/note/delete; every
                           insert carries `source` and `tz_offset`), loadSettings/saveSetting,
                           readAll/replaceAll (backup + restore; replaceAll wipes and
                           re-inserts everything in one transaction, recomputes depth,
                           and keeps the settings when the file carries none)
dbfile.ts                  backupFromDbBytes(): opens a picked .db in a throwaway sql.js
                           connection, migrates it, and reads it out as a backup
```

Tables: `nodes`, `sessions`, `pct_history`, `status_history`, `checklist_items`,
`settings` (key/value JSON).

Schema v4 added the provenance the analytics need: `sessions.source`
(timer | manual | imported | unknown) and `sessions.tz_offset`, plus
`nodes.planned_start`, `nodes.status` (NULL = read it off the percent,
'blocked' = waiting on something) and the `status_history` table behind it.
Rows written before v4 carry source 'unknown' rather than a guess.

Schema v5 added `nodes.priority`: an INTEGER rank (Low 10 … Emergency 50, spaced
by ten so a level can be slipped in later without rewriting rows or breaking
backups), NULL = none set. Integer rather than TEXT because the field exists to
be ordered and a text column sorts 'emergency' < 'high' < 'low'. The CHECK
guards the range 1-100, not the five exact values, so a file from a later
version restores; a rank between two known levels displays as the lower one.

Schema v7 moved the rules into the database (STRICT tables, CHECKs, one history row
per task and moment, triggers) and repaired what earlier versions let through. Why, and
what was left alone, is in `DATABASE.md`.

### src/store/ — zustand state (the hub; read these two first)
```
app.ts    (555)  useApp — db handle, nodes/sessions/history/checklist/settings,
                 derived rollup map + root totals, view/selection/expanded/subjectFilter,
                 toasts + undoStack. Actions: boot, chooseStorage, reload, node CRUD,
                 setPct, move/duplicate, checklist, sessions, updateSetting,
                 exportXlsx, importNodes, buildBackup/exportBackup/restoreBackup, undo. Also applyTheme() (sets data-skin +
                 .dark on <html>). Debounced CSV mirror write after each mutation.
timer.ts  (562)  useTimer: single vs cycle mode, phase idle/running/paused,
                 blockKind work/break/longbreak, wall-clock endsAt (survives throttling),
                 pause/resume/extend/abort(credit|discard)/skipBreak/stopCycle,
                 mode kept in settings.timer_mode,
                 single: a break of settings.single_break_minutes after it, with `finished` kept true so
                 the pictures stay; resting() tells that break; `added` keeps what is built when minutes are added,
                 `reached` keeps how far a count-up got that was ended before its goal,
                 count-up: rings once at settings.countup_goal_hours, stops at 12 h,
                 tag prompt for untagged sessions, startFor(id) (one-click start; refuses
                 to retag a running timer), checkIn. Writes sessions through useApp.
clockRecord.ts   the running clock, noted in localStorage (studytracker.clock) so a crash does not
                 lose it; a Web Lock tells a lost clock from one running in another tab
```

### src/lib/ — pure logic (all unit-testable, no React)
```
same.ts                    keepSame: rows read again keep their old objects when nothing in them changed,
                           so a write redraws only what it touched. The store uses it on every reload
rollup.ts   computeRollup(nodes, defaultMode) -> Map<id, NodeRollup>; the three rules
            equal | weight | effort; rootTotals, statusFor, hoursPerUnit, subjectIndex
forecast.ts hours left, learned from what finished work took: forecast (per node; a parent is the sum of its leaves),
            dayPlan (all projects against the same hours, date by date), firstTask, studyDaysPerWeek, isFilledIn
            (an estimate of 1 from before settings.estimates_since). Worked out once per reload in the store (useApp.forecast)
growth.ts   laterWork: hours that usually still turn up in an open project, from how the lists of finished ones grew.
            forecast adds them to the project as `later`; allLeft is both together
accuracy.ts the forecast tried on finished projects: replays (which evenings), saidOn (what it said then), testing (one step
            per forecast), accuracyOf and accuracyFinding (the typical miss, in words)
stats.ts    dashboard maths: hoursToday, thisWeekBySubject, timeBySubject,
            plannedVsActual, velocity (+weeks-to-100 forecast, and DeadlineOutlook: the
            pace needed from today, where today's pace lands on the deadline, and the
            verdict on-track|tight|behind|overdue|done), sessionStats, weeklySummary,
            pctAsOf, nodeWeeks (one node's hours and percent week by week),
            unassignedHours. UNASSIGNED bucket constant lives here.
            Also the three provenance-aware views: agingWip (open work flagged
            late | blocked | overrun | idle | not-started, measured against the
            p85 of comparable finished tasks), estimateBias (actual ÷ estimate as
            a log-median ratio, falling back to the pooled ratio under MIN_SUPPORT)
            and reworkRate (percent changes that went backwards). quantile/median
            live here too — nothing user-facing is reported as a mean.
focus.ts    Focus list: focusItems (deepest open node with its own priority or
            deadline; both inherited downward when missing), spareDays (days
            left minus days of work at the daily target), headStartDays (priority
            as days), sortFocus, upNext (Timer panel + NodePicker)
dueLine.ts  the line above the Focus list in the Paris skin: dueLine (tasks by the day they are due), weekAhead (its header:
            hours due in seven days against the daily target), fitting (which slanted names have room)
outlook.ts  outlookSummary: the dashboard's headline, from the projects with a
            deadline of their own, worst first; byOutlook puts all projects in that order;
            byHours: the verdict of each project from the plan of the day instead of its pace;
            behindProjects: those the headline counts as behind, with the work left in them
findings.ts the words after the title of each screen and dashboard card: what it found
pace.ts     pacePanels: one chart per project on shared axes (done, projected, needed)
measure.ts  Measure = one thing from 0 to 1 as coloured parts: projectMeasures (done, then
            the projection), dayMeasures (a day against the target, by project), sessionShare
            (how far the timer is: goal, minutes or rounds); sector()
            and ringRadii() (rings of equal area) are the ring geometry
pyramid.ts  the 100 panes of the pyramid, in the order they light up
walk.ts     what the rooms of the Louvre skin show: floorPlan (wings and rooms, wide as they count), roomOf,
            spread (keeps labels apart), uncross (which label belongs to which mark, so that no two of the lines
            between them cross), finishedWorks (projects at 100%, with date and hours)
canvases.ts the ten paintings of the Louvre skin and its large court, as lists of touches. Each is made when it is first looked at
brush.ts    what a painting is made of: Touch, the shapes (cloud, tree, person, ripples ...), and between(), which finds
            the touches that show between two heights
paintings.ts  which project gets which painting (wallOf: by the order they were made in, for good), and the rough
            edge of the paint. Chalk, underpaint and paint are all worked out from the same list
cycle.ts    cycleBlocks: the work and breaks of one cycle in the order the timer runs them, for the strip in Settings
days.ts     what the Paris inbox shows: openDays and dayAxis, runs (a cycle is sorted in one go), guesses (the tasks worked on
            closest to a session, with the reason), placeDay (blocks, their rows and the names under them)
near.ts     useNear: draw what lies far down the dashboard only when it is about to be seen
kyoto.ts    what the rooms of the Kyoto skin show: AVENUES, seasonOf (a date), useNight (the timer is the pond on a spring night, the river festival on a summer night, the parade on an autumn night; the forge is kept, and no night shows it),
            useSeason, PETALS (where each cherry petal starts, how it drifts and turns; kyoto/Weather lets snow and petals fall over the pictures, and its HoldAir is the button that holds them still),
            pondStation (which lanterns burn and where the two are), strands and blossoms (how far the light has come through the cherry), pondBox (from pond.json, written by art/kyoto/pond.py),
            paradeStep, ghostPlace and paradeWalk (where each of the parade is and how it gets there), paradeLight (what is lit), both from parade.json, written by art/kyoto/parade.py,
            catPose (what the cat does at a share of the session), catLayers and catBox (from cat.json, written by art/kyoto/catpaint.py; kyoto/Cat puts him into every picture of the timer),
            onTheClock (whether the street lantern of the dashboard says now or next; kyoto/StreetLantern draws it from lantern.json, written by art/kyoto/lantern.mjs),
            BLOW (one blow in the forge, moment by moment, printed by art/kyoto/forge.py), SHOW and sky (the fireworks at a share of the session), posts (labels on the garden path that
            no post crosses), chestSteps (which project gets the full width), parcel and cloth (a session as a parcel), pages (of the stamp book)
victory.ts  the shapes of the Winged Victory in three tones of marble and two of stone, traced off two photographs
dice.ts     the same "random" numbers every time, for leaves, clouds and strokes
water.ts    how high water stands in a circle when it covers a share of the area
time.ts     date-fns helpers; WEEK_STARTS_ON = 1 (Monday); day/week/month keys,
            fmtHours/fmtDuration/fmtClock, relativeDue (today / in 3d / 2d overdue),
            streak, listWeekStarts
treeSort.ts TreeSortKey (manual | priority | urgency | due | progress | remaining
            | name), sortSiblings (applied per sibling group, stable on manual
            order), effectiveDeadlines (own date else earliest open descendant),
            effectivePriorities (own rank else highest open below), urgencyScore
            (remaining effort / days until due). "priority" is the rank you set;
            "urgency" is the computed score that used to be called priority --
            the stored sort key moved to studytracker.tree_sort.v2 so anyone who
            had the old one selected keeps the sort they chose.
clean.ts    cleanInstant/cleanDay/cleanAmount/cleanWhole: what a value must look like
            to be stored; null when it cannot be read
csv.ts      csvEscape/toCsv, the column lists (NODE_COLUMNS, SESSION_COLUMNS, …),
            per-table csv writers, parseCsv + parseNodesCsv (merge import), and the
            full-fidelity readers used by a restore: csvRows/csvHasColumns,
            parseNodesFullCsv, parseSessionsCsv, parsePctHistoryCsv,
            parseStatusHistoryCsv, parseChecklistCsv
backup.ts   the .json backup format: buildBackup/parseBackup/backupFilename,
            backupCounts, backupFromCsv (+ classifyCsv, which names a mirror file
            from its header rather than its name) and orderNodesForInsert
            (parents before children; an orphan becomes a project)
restore.ts  backupFromFiles() — decides by content whether the picked files are a
            JSON backup, a SQLite database or a set of CSVs, and routes accordingly
mirror.ts   mirrorFiles() / writeMirror() — regenerates nodes.csv, sessions.csv,
            pct_history.csv, status_history.csv, checklist.csv, weekly_summary.csv.
            No-op outside Tauri.
xlsx.ts     the workbook for the export (frozen headers, autofit): its XML parts, zipped with fflate.
            Only writes; nothing in the app reads .xlsx files
track.ts    tracksOf: which lines pass, start or end beside each row of the tree, from the depths alone
projectColor.ts  the colour a project is drawn in: a skin's own tone of a swatch, or the stored one
vietnam.ts  what the Vietnam skin shows: opened (how many of a number of things a share of the work opens), stepsOf (where each of them lies on its
            picture and on its sheet), shine (light on the river), petals (a mask for a ring of lilies), laneOf, bulk. The places come from
            vietnam.json, which art/vietnam/press.py writes
useDark.ts  whether the page is dark now, for the skin whose day and night are different pictures
skins.ts    SKINS registry: louvre | kyoto | paris | vietnam (label, blurb, swatch); the first is the default
            plus SKIN_IDS, which sanitizeSettings validates against — never
            re-list the ids anywhere else.
            RETIRED_SKINS maps a removed skin to its successor
ids.ts      uid(), nowIso()
media.ts    pickMedia(image|audio) (native dialog in Tauri, <input type=file> in browser),
            shrinkImage (canvas, longest side 1920 for 1080p / 2560 for 2K, JPEG), data: URL helpers, size limits
cn.ts       clsx wrapper
resize.ts   useHorizontalDrag, the menu's widths (NAV, navWidth, navStep), the details pane's (PANE,
            paneFit: docked or drawer), useWidth, readJson/writeJson for widths kept in localStorage
keys.ts     MOD: the modifier key as this machine prints it, for labels and tooltips
```

### src/components/ — UI, grouped by screen
```
layout/AppShell.tsx        layout is in classes (.app-shell, .sidebar, .nav-list …); nav (its width is dragged,
                           localStorage studytracker.nav_w) + view switch + global keyboard
                           (space, N, E, ⌘Z, Alt+↑/↓ reorder)
layout/ViewHeader.tsx      the strip every screen but the dashboard opens with: name, finding
                           (lib/findings), actions on the right; its left edge is 1.25rem, as in rows
layout/TodayFigure.tsx     today against the daily target, at the foot of the sidebar, as the
                           skin's symbol: pyramid, paper window, tower or sail
tree/TreeView.tsx          flattens nodes into FlatRow[] (sorted per sibling group by
                           useApp.treeSort), sort control, resizable columns + details-pane
                           splitter (widths in localStorage studytracker.tree_cols /
                           tree_detail_w; grid template via --tree-cols on the list container, in
                           cqw). The pane is docked or a drawer by paneFit(), from the room measured
tree/TreeRow.tsx           one row: name (only draggable part, manual order only), effort,
                           percent slider/input, checklist chip, Due column (relative label,
                           inherited = earliest open task below), context menu.
                           Exports fmtEffort, shortUnit.
tree/Rail.tsx              one row's piece of the Métro line with its station (.rail, Paris only); where the lines
                           run comes from lib/track.ts. Always in the row and hidden in the other skins, because it is only a few lines
tree/NodeDetail.tsx        right panel: name, status with its Blocked? form, fields, checklist editor,
                           notes, last 8 weeks (hours over percent), sessions. Exports StatusPill.
focus/FocusView.tsx        flat list from lib/focus (Combined | Priority | Deadline, kept in
                           localStorage studytracker.focus_sort), project column opens the
                           branch above the task, leaf slider, own details pane/drawer
focus/TodayLine.tsx        what to do today, for how long and whether it all fits; also on the idle timer
timer/TimerView.tsx        dial and Start on the left, mode/duration/task/Up next on the right, and
                           in every skin of today a large picture to the left of both;
                           single/cycle controls, presets, the count-up's goal (Goal, GoalPicker);
                           .timer-scene is the large picture of Paris (Seine without boats), of the
                           Louvre (walk/Easel), of Kyoto (kyoto/StoneGarden, on spring nights kyoto/Pond, on summer nights kyoto/Festival, on autumn nights kyoto/Parade (kyoto/Forge is kept and not shown), on winter nights kyoto/RoundWindow) and of Vietnam (vietnam/Stall),
                           all up to sessionShare; only the one of the skin is in the page (ui/Worn),
                           abort & tag dialogs; .timer-stage wrapper paints the optional backdrop (blob: URL from the stored
                           data: URL) + overlay; data-tone="dark" re-points colour tokens
timer/Dial.tsx             draggable SVG dial for the duration
timer/useToday.ts          today against the daily target with the running clock in it: menu and dial
timer/CheckIn.tsx          card after a tagged run: how far is the task now (one tap), plus a note
                           (rendered in Toasts, held in useTimer.checkIn)
inbox/InboxView.tsx        untagged sessions; ticking some turns the table head into the bulk assign
inbox/Days.tsx             Inbox in the Paris skin: the days with something to sort on one axis of hours, and the question about
                           the dark one (lib/days). The list is behind "Show as a list" and in narrow windows
dashboard/Outlook.tsx      top of the dashboard: the red gallery, the city, the Seine or the street (one
                           shown per skin), deadline table with a PaceBar (.pace-bar,
                           Vietnam only) and an Avenue (.avenue, Kyoto only) in each row, do next
dashboard/DashboardView.tsx the cards: needs attention, this week, pace, study time,
                           and under Look back (localStorage studytracker.look_back) hours,
                           estimates, sessions with a heatmap
dashboard/StudyChart.tsx   hours per day, week or month in stacked bars, drawn by hand: axis, target, and a box that says
                           what is in the bar you point at
dashboard/AccuracyTable.tsx what the forecast said on the way over what it took; useAccuracy.ts works it out between frames
dashboard/PacePanels.tsx   the pace charts; HourBar.tsx  hours against a target, on the scale
                           its card shares
settings/SettingsView.tsx  a picture of every skin, light/dark and season; then in two columns targets, timer, backdrop & bell,
                           progress (roll-up rule), pace, storage. Row is one setting: name and explanation left, control
                           right; with several buttons it is a `group`, never a label. xlsx/CSV export, CSV merge w/ preview,
                           Backup & restore (download one .json; restore from
                           .json / .db / the CSVs, with a before-and-after confirm)
settings/StoragePicker.tsx first-run folder choice
ui/Worn.tsx                keeps a picture out of the page unless its skin is worn. Every large picture stands in one
ui/Pyramid.tsx, ui/Seine.tsx  figures that draw a Measure. Seine is the whole picture: clouds, trees, tower, a boat per project
ui/Disc.tsx                today as a ring around the timer's clock (.disc), in the Louvre and Kyoto
ui/Gallery.tsx             the red wall of the Louvre skin: its canvases and their cards
ui/Canvas.tsx              one canvas in its frame, in three states (chalk, brown, paint), for wall, easel and green
                           room; Paints holds the filters that make a line unsteady and paint streaky. A state draws only the
                           touches that nothing covers
walk/                      the other rooms of the Louvre skin, one for each item of the menu. All show what the
                           list beside them says
walk/Plan.tsx              Tree: the floor plan, with the way to the open or next task (.plan)
walk/DueLine.tsx           Focus in the Paris skin: three weeks of deadlines on one line (lib/dueLine, .metro)
walk/Stairs.tsx            Focus: the first tasks on their way up, five percent a step; who has not begun waits at the foot (.stairs)
walk/Easel.tsx             Timer: the project's canvas, painted to sessionShare, inside .timer-scene (.studio). The painter
                           stands on the step of the ladder from which the brush meets the paint (rungAt)
walk/Store.tsx             Inbox: untagged sessions seen from the back, as wide as they were long (.store)
walk/GreenRoom.tsx         Dashboard: finished projects at the end of the page (.green-room)
walk/Workbench.tsx         Settings: a tool for every section, a click goes there (.workbench). A new section needs a
                           tool of the same title; walk.test.ts fails without
kyoto/                     the same for the Kyoto skin: City and Pagoda (dashboard), Avenue (a table row), Chest (Tree), GardenPath
                           (Focus), StoneGarden, Festival, Forge and Parade (Timer), Parcels (Inbox), StampBook (finished projects), Shelves (Settings;
                           a new section needs a thing of the same title, kyoto.test.ts fails without). Cloud is what the
                           foot of the garden path stands on, Slip the signs. The pictures themselves are CSS backgrounds
vietnam/                   the same for the Vietnam skin: Street (dashboard, a Seller for each project), Pass (Focus), Stall (Timer), Porch (Inbox),
                           DayBasket (menu). Steps lays what has opened over a picture in which everything is still closed
ui/Visitors.tsx            the people in those rooms and the parquet; they stand for nothing. Only on the stairs do people stand for tasks
ui/Strollers.tsx           the few people and animals beside the Seine; they stand for nothing
ui/Basin.tsx               the water inside the timer's dial, for skins with water (.basin)
ui/Tower.tsx               the Eiffel Tower, lit from the ground up to a share (.tower)
ui/EmptyFigure.tsx         the skin's figure with nothing done, for empty screens
ui/DoNext.tsx              the next tasks with a Start button: dashboard, and the tree's empty details pane. ui/useNext finds them, also
                           for the street lantern that takes the place of the list on the Kyoto dashboard
ui/                        Field/NumberInput, Modal, NodePicker, ProgressBar, RangeSlider,
                           Toasts (Radix primitives underneath)
```

### src/test/
```
acceptance.test.ts (382)   vitest against in-memory sql.js: roll-up rules, checklist,
                           migrations, sessions/cycles/undo, statistics, csv+xlsx round trip,
                           driver transaction serialisation. `npm test`
backup.test.ts             backup/restore: json round trip (exact), restore over a
                           non-empty database, the CSV mirror restored as a set,
                           .db files, content-based routing, and hand-edited files
                           (missing parents, bad depth, failed restore leaves the
                           database untouched)
track.test.ts              the lines beside the tree: branches, ends, and lines that pass by
treeSort.test.ts           tree sort keys, inherited deadlines, priority score, relativeDue
accuracy.test.ts           the forecast on finished projects: nothing from later gets in, what is left out, the words
forecast.test.ts           hours left: history, skipped updates, estimates, groups, the plan of the day; random data (SEED=5 for more)
timer.test.ts              the count-up's goal: rings once, keeps running, is remembered; one beat a second
chart.test.ts              the bars of the study chart, a skin's pictures, dates
walk.test.ts               the rooms of the Louvre skin: areas on the plan, steps on the stairs and lines that never cross, which painting a
                           project gets, the green room, a tool for every section, contrast in both themes
kyoto.test.ts              the rooms of the Kyoto skin: seasons, avenues, lanterns, drawers, the forge, the parade and the festival, snow and petals (their styles, times and files
                           follow the drawing), the characters of the signs, parcels, shelves, stamps
figures.test.ts            the dashboard headline, the measures, the rings, the pyramid's panes,
                           the water levels
                           and the pace charts
database.test.ts           the rules of DATABASE.md: constraints, undo, restore, upgrades from
                           broken data, two tabs on one file
design.test.ts             the five text sizes of DESIGN.md are the only ones in use; contrast of
                           every skin's inks and project colours; every picture of the Kyoto and Vietnam skins is there
```

## src-tauri/ — desktop shell (Rust)

```
src/lib.rs          commands: sql_batch (all statements in ONE transaction on ONE
                    connection — the SQL plugin pools, so front-end BEGIN/COMMIT can split),
                    home_dir, backup_database (VACUUM INTO snapshot so WAL content is
                    included, then wal_checkpoint; + prune_backups, keeps 7),
                    copy_database (VACUUM INTO, refuses overwrite; used by Settings > Change folder)
src/main.rs         calls lib::run()
Cargo.toml          tauri 2 + plugins sql/fs/dialog/notification/opener
tauri.conf.json     productName StudyTracker, identifier app.studytracker.desktop,
                    window 1280x820, bundles app/dmg/nsis, macOS min 12.0, NSIS per-user
capabilities/default.json  permission allowlist; fs scope $HOME/** etc.
icons/, icon.svg    generated icon set (mac/win/ios/android)
gen/                tauri-generated schemas (gitignored)
```

## Data on disk (desktop)

`~/StudyTracker/` — `studytracker.db` (WAL), the five CSV mirrors, `backups/` (7 daily
copies, and one from before each schema upgrade). Path is remembered in webview localStorage, changeable in Settings.

## Commands

```bash
npm install
npm run dev            # browser mode, http://localhost:1420 (IndexedDB)
npm run tauri dev      # native window (needs Rust)
npm test               # vitest acceptance suite
npm run build          # tsc -b && vite build -> dist/
npm run install:mac    # build .app and copy into /Applications
npm run release:mac    # universal app -> release/StudyTracker-mac.zip
npm run release:web    # browser build -> release/StudyTracker-web.zip
```

Prefer `preview_start` with the `.claude/launch.json` name `studytracker-web` over running
vite from a shell.

## Conventions worth keeping

- Schema changes = a new entry in `MIGRATIONS`; never edit a shipped one.
- Database changes follow `DATABASE.md`. Never write `nodes.pct_complete` or `nodes.status`
  directly on an existing node: add a history row and the trigger does the rest.
- All SQL lives in `db/repo.ts`; components go through `useApp`, never touch the driver.
- New screens follow `DESIGN.md`. Styling goes through tokens/semantic classes in `index.css`; no per-skin branching in TSX.
  The one exception is `<Worn by="...">` around a large picture. Hidden with CSS alone, the pictures of the other three skins
  were still built and measured: thousands of elements that nobody saw.
- Nothing may move while nothing changes. A CSS transition that is started again by every tick of the clock never ends, and
  the browser then draws the whole picture sixty times a second. The ring of the timer did that until 1.16.1.
- The timer ticks once a second, exactly when its digits change. Read it with a selector that gives a finished text or number, in the
  smallest component that shows it; a tick read in `AppShell` or a screen draws all of it again.
- Pure logic belongs in `src/lib/` so the acceptance suite can cover it.
- Multi-statement desktop writes must use `sql_batch`, not a front-end BEGIN/COMMIT.
- Only a tree row's name is draggable (sliders/inputs keep their pointer gestures); the
  dragged id is module state because WebKit hides custom `dataTransfer` types on dragover.
  Drag & drop is only enabled in manual sort order so the stored order and a column sort
  never fight; other sorts are view-only and never rewrite `sort_order`.
- User media (backdrop, bell) is stored inline as a data: URL in the `settings` table so
  it works in both runtimes and follows the database; images are shrunk on import to keep
  the row a few hundred KB. `sanitizeSettings` drops anything that is not a data: URL.
- Per-device UI preferences (tree sort, column widths, details-pane width) live in
  localStorage under `studytracker.*`, not in the settings table.
- The Mac app draws with Safari's engine, not Chrome's. Without a Mac, look at it on Linux, where Tauri uses the same engine family: install
  `libwebkit2gtk-4.1-dev`, `librsvg2-dev` and `webkit2gtk-driver`, run `npx tauri build --debug --no-bundle`, and drive the program with `WebKitWebDriver`
  (`webkitgtk:browserOptions.binary`, with `TAURI_WEBVIEW_AUTOMATION=true`, or it never answers). It found a list 10 px too wide that Chrome did not show:
  WebKit takes `100cqw` before the scroll bar is there, so such a width also needs `max-width: 100%`. Text at 12 to 14 px is narrower there than on a Mac.
  Nor is anything made smaller with `zoom`: WebKit leaves lengths in rem as they are in it. For the phone layout, open the dev server in an iframe 390 px wide.
