# Database rules

How StudyTracker decides what is stored, and what the database itself refuses. The
schema is in `src/db/migrations.ts` (version 7), the SQL in `src/db/repo.ts`.

## Rules

1. **A history says what was true, not what was typed.** `pct_history` and
   `status_history` answer "how far was this task on the 3rd?". So a slip that is undone
   is taken out again, and an entry with an older date may be added later. A log of
   keystrokes would be the opposite: only ever added to. Mixing the two made an undone
   slip count as a setback. (Snodgrass 8.10)
2. **One value per task and moment.** `UNIQUE (node_id, changed_at)` is the real key of
   both histories. A row holds from its moment until the next one, so only the start is
   stored and rows can neither overlap nor leave a gap. (Snodgrass 5.3, 5.5, 8.1)
3. **The value on the node is the last entry of its history.** `nodes.pct_complete` and
   `nodes.status` are copies, kept because every screen reads them. Triggers write them, so
   code adds to a history and never sets the copy. (Snodgrass 8.1 on triggers; Kleppmann on
   derived data)
4. **A new entry is always later than the one before it.** If the computer's clock was set
   back, the entry is dated one millisecond after the last. (Snodgrass 8.7 on how clock
   and order can disagree)
5. **One spelling for time.** Moments are UTC with milliseconds and a `Z`, days are
   `2026-12-31`, and the database checks both. Sorting the text then sorts the time.
6. **The hour belongs to the place where it happened.** `sessions.tz_offset` is the offset at
   the start of the session, not at the time of typing it in: July hours entered in
   December are summer time. NULL means nobody knows, and stays NULL.
   (Snodgrass 11.3.2 on keeping the zone with the first instant)
7. **What cannot be read is said, not guessed.** 03/04/2026 is March or April depending on
   the country, so a CSV import leaves it out and names it. A restore keeps such a date as
   words in the note.
8. **Closed lists are checked by the database, open ones by the code.** The code branches on
   every `mode` and `ended_reason`, so a new one is a code change anyway. `source`, `status`,
   `rollup_mode` and the priority levels can grow, and a list inside a `CHECK` could only
   grow by rewriting the table. (Karwin, "31 Flavors")
9. **Write first, ask afterwards.** A finished countdown is saved to the inbox before the
   question which task it was.
10. **A save never puts an old copy over a newer one.** Each browser tab holds the whole
    database. The stored file carries a revision, and a tab that finds a newer one takes it
    in and does its own unsaved changes again on top.

## What is kept over time

Each field, and whether its past is stored. Deciding this in words, field by field, is the
method of Snodgrass chapter 11.

| Field | Past kept | Why |
|---|---|---|
| percent of a task | yes, `pct_history` | pace, forecasts and rework read it |
| blocked or not | yes, `status_history` | "waiting since when, and for what" |
| logged time | each session is its own event | |
| when a task began to exist | `created_at`, or its first history entry | a task added today must not lower last week |
| parent, weight, estimate, roll-up rule | no | see below |
| name, note, colour, deadline, priority | no | nothing asks for their past |
| deleted tasks | no, their hours go to the inbox | see below |

Past percentages are therefore worked out **against today's plan**: moving a task to another
project, changing a weight or deleting a finished task also changes what the charts show for
last month. That keeps one plan comparable over time. The price is that a chart is not a
record of what the screen said back then.

## Looked at and left as it is

* **The tree**: `parent_id` plus a stored `depth`. Its weak spot is reading a whole branch,
  and one recursive query does that now. `depth` is a copy, so it is always recounted on
  restore and the database refuses a project with a depth or a task without one.
  (Karwin, "Naive Trees")
* **Projects and tasks in one table.** Unit, hours per unit, weekly target and colour
  belong to projects only. A second table would hold those four and cost a join on every
  screen, and a task can become a project by dragging it. A `CHECK` keeps them empty on
  tasks instead. (Hernandez on subset tables)
* **Settings as key and JSON value.** They are read all at once and checked in
  `sanitizeSettings`.

## Changing the schema

Add a version to `MIGRATIONS`, never edit a shipped one. The upgrade is one transaction and
has to accept every row an earlier version could have stored, because a row it refuses
locks someone out of their data. `src/test/database.test.ts` feeds it deliberately broken
databases (`SEED=5 ROUNDS=700 npx vitest run src/test/database.test.ts` for more of them)
and checks that good data comes out unchanged. Before an upgrade the desktop app
copies the file to `backups/before-upgrade-from-v6-<date>.db`, and the browser edition keeps
the old file: Settings, Backup & restore, "Download copy from before the upgrade".

On the desktop an upgrade runs on a connection of its own, and the one that was open before
keeps the old column order in mind. So the app opens a new one afterwards. Try every new
version in the real desktop app with a folder of the version before: the browser and the
in-memory tests cannot show this.

A backup from a newer version still restores. What this version does not know is left out,
and the dialog says so.

## Books and what was read of them

| Book | Read |
|---|---|
| Richard T. Snodgrass, *Developing Time-Oriented Database Applications in SQL* | sections 5.1 to 5.6, 5.9, 6.2, 6.5, 6.7, 8.1 to 8.8, 8.10 and parts of chapter 11, in the [PDF from the author](https://www2.cs.arizona.edu/~rts/publications.html) |
| Bill Karwin, *SQL Antipatterns, Volume 1* | not the book: its contents and [a reader's summary](https://dev.to/treaz/book-summary-sql-antipatterns-1a5l) |
| Martin Kleppmann and Chris Riccomini, *Designing Data-Intensive Applications*, 2nd edition | not the book: chapter openings and summaries of its split between records and derived data |
| Michael J. Hernandez, *Database Design for Mere Mortals*, 4th edition | not the book: its [contents](https://www.informit.com/store/database-design-for-mere-mortals-25th-anniversary-edition-9780136788041) only |

Where the last three are named above, the reasoning is common database practice and the book
is where to read more. If the book says otherwise, the book wins.
