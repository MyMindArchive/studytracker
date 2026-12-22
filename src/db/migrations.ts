import type { SqlDriver } from "./driver";

interface Migration {
  version: number;
  statements: string[];
}

/** The one spelling of a moment: UTC, milliseconds, `Z`. Unreadable text gives NULL. */
const moment = (c: string) => `strftime('%Y-%m-%dT%H:%M:%fZ', ${c})`;
const isMoment = (c: string) => `CHECK (${c} IS ${moment(c)})`;
const isDay = (c: string) => `CHECK (${c} IS date(${c}))`;

/* Reading what earlier versions let in (version 7). */
const readMoment = (c: string, otherwise: string) => `CASE WHEN ${moment(c)} GLOB '[0-9]*' THEN ${moment(c)} ELSE ${otherwise} END`;
const readDay = (c: string) => `CASE WHEN date(substr(${c}, 1, 10)) IS substr(${c}, 1, 10) THEN substr(${c}, 1, 10) END`;
const readAmount = (c: string) => `CASE WHEN typeof(${c}) IN ('integer', 'real') AND ${c} >= 0 THEN ${c} END`;
// far beyond any real value, and still a number JavaScript can hold exactly
const readWhole = (c: string) => `MAX(-1000000000000, MIN(1000000000000, CAST(${c} AS INTEGER)))`;
const readText = (c: string) => `CAST(${c} AS TEXT)`;
const readOptional = (c: string) => `NULLIF(CAST(${c} AS TEXT), '')`;
const readId = `COALESCE(${readOptional("id")}, lower(hex(randomblob(16))))`;
const rightNow = moment("'now'");

/**
 * The current value of a node is the last entry in its history. Triggers copy it
 * across, so the two cannot drift apart whichever code writes the history.
 */
const followHistory = (log: string, value: string, column: string, empty: string): string[] => {
  const follow = (row: string) =>
    `UPDATE nodes SET ${column} = COALESCE((SELECT ${value} FROM ${log} WHERE node_id = ${row}.node_id ORDER BY changed_at DESC LIMIT 1), ${empty}) WHERE id = ${row}.node_id;`;
  return [
    `CREATE TRIGGER ${log}_added AFTER INSERT ON ${log} BEGIN ${follow("NEW")} END`,
    `CREATE TRIGGER ${log}_changed AFTER UPDATE ON ${log} BEGIN ${follow("OLD")} ${follow("NEW")} END`,
    `CREATE TRIGGER ${log}_removed AFTER DELETE ON ${log} BEGIN ${follow("OLD")} END`,
  ];
};

/**
 * Schema is versioned with PRAGMA user_version. Add a new entry for every
 * change; never edit an existing one once shipped.
 */
export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    statements: [
      `CREATE TABLE IF NOT EXISTS nodes (
        id TEXT PRIMARY KEY,
        parent_id TEXT NULL REFERENCES nodes(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        depth INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0,
        est_effort REAL NULL,
        pct_complete REAL NOT NULL DEFAULT 0 CHECK (pct_complete >= 0 AND pct_complete <= 100),
        deadline TEXT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        unit TEXT NULL,
        hours_per_unit REAL NULL,
        weekly_target_hours REAL NULL,
        color TEXT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_nodes_parent ON nodes(parent_id, sort_order)`,
      `CREATE TABLE IF NOT EXISTS pct_history (
        id TEXT PRIMARY KEY,
        node_id TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
        pct REAL NOT NULL,
        changed_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_pct_history_node ON pct_history(node_id, changed_at)`,
      `CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        node_id TEXT NULL REFERENCES nodes(id) ON DELETE SET NULL,
        cycle_id TEXT NULL,
        mode TEXT NOT NULL CHECK (mode IN ('single','cycle')),
        planned_seconds INTEGER NOT NULL,
        actual_seconds INTEGER NOT NULL,
        started_at TEXT NOT NULL,
        ended_at TEXT NOT NULL,
        ended_reason TEXT NOT NULL CHECK (ended_reason IN ('completed','aborted_credited','aborted_discarded')),
        note TEXT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_sessions_started ON sessions(started_at)`,
      `CREATE INDEX IF NOT EXISTS idx_sessions_node ON sessions(node_id)`,
      `CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )`,
    ],
  },
  {
    version: 2,
    statements: [
      // Per-child share used by the "weight" roll-up rule; 1 = same as its siblings.
      `ALTER TABLE nodes ADD COLUMN weight REAL NOT NULL DEFAULT 1`,
      // Roll-up rule for a node's children ('equal' | 'weight' | 'effort'); NULL inherits.
      `ALTER TABLE nodes ADD COLUMN rollup_mode TEXT NULL`,
    ],
  },
  {
    version: 3,
    statements: [
      // Tick boxes under a leaf task; checking them sets the task's percent (equal weight per item).
      `CREATE TABLE IF NOT EXISTS checklist_items (
        id TEXT PRIMARY KEY,
        node_id TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
        label TEXT NOT NULL,
        done INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_checklist_node ON checklist_items(node_id, sort_order)`,
    ],
  },
  {
    version: 4,
    statements: [
      // Where a session came from. Existing rows predate the column, so they
      // get 'unknown' rather than a guess: the app has had manual logging for
      // a while and there is no honest way to tell those rows apart now.
      `ALTER TABLE sessions ADD COLUMN source TEXT NOT NULL DEFAULT 'unknown'`,
      // Minutes east of UTC at the moment it was recorded. Timestamps are
      // stored UTC, but "which hour do I study best" is a local-time question,
      // and reading it off the current zone re-dates all of history after a move.
      `ALTER TABLE sessions ADD COLUMN tz_offset INTEGER NULL`,
      `CREATE INDEX IF NOT EXISTS idx_sessions_source ON sessions(source)`,
      // The day work was meant to start (deadline's counterpart).
      `ALTER TABLE nodes ADD COLUMN planned_start TEXT NULL`,
      // NULL = status is whatever the percent says; 'blocked' = waiting on
      // something. Kept as an override rather than a parallel state machine so
      // the percent stays the single source of truth for progress.
      `ALTER TABLE nodes ADD COLUMN status TEXT NULL`,
      `CREATE TABLE IF NOT EXISTS status_history (
        id TEXT PRIMARY KEY,
        node_id TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
        status TEXT NULL,
        changed_at TEXT NOT NULL,
        note TEXT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_status_history_node ON status_history(node_id, changed_at)`,
    ],
  },
  {
    version: 5,
    statements: [
      // How much a node matters, set by hand: an integer rank rather than a
      // word, because ordering is the entire point of the field and a TEXT
      // column would sort 'emergency' before 'high' before 'low'. The app
      // writes the five ranks in PRIORITY_LEVELS (10/20/30/40/50, spaced so a
      // level can be slipped in later); the CHECK only guards the range, so a
      // backup written by a future version with more levels still restores.
      // NULL is "nothing said", which is deliberately not the same as low.
      `ALTER TABLE nodes ADD COLUMN priority INTEGER NULL CHECK (priority IS NULL OR (priority >= 1 AND priority <= 100))`,
      // Partial: most nodes never get a priority, and the ones that do are the
      // only ones any "show me what matters" query has to look at.
      `CREATE INDEX IF NOT EXISTS idx_nodes_priority ON nodes(priority DESC) WHERE priority IS NOT NULL`,
    ],
  },
  {
    version: 6,
    statements: [
      // Free-text notes on any node, project or task. NULL rather than '' for
      // "no note", so a cleared note and one never written read the same.
      `ALTER TABLE nodes ADD COLUMN note TEXT NULL`,
    ],
  },
  {
    version: 7,
    // The rules that only the app's code knew, now kept by the database as well.
    // SQLite cannot add a CHECK to a table that exists, so every table is written
    // again. The reasons are in DATABASE.md. The copy has to accept anything the
    // earlier versions could have stored: a row it refused would lock someone out.
    statements: [
      ...["idx_nodes_parent", "idx_nodes_priority", "idx_pct_history_node", "idx_sessions_started", "idx_sessions_node", "idx_sessions_source", "idx_checklist_node", "idx_status_history_node"].map((i) => `DROP INDEX IF EXISTS ${i}`),
      ...["nodes", "pct_history", "status_history", "checklist_items", "sessions", "settings"].map((t) => `ALTER TABLE ${t} RENAME TO old_${t}`),

      `CREATE TABLE nodes (
        id TEXT NOT NULL PRIMARY KEY CHECK (id <> ''),
        parent_id TEXT NULL REFERENCES nodes(id) ON DELETE CASCADE CHECK (parent_id <> id),
        name TEXT NOT NULL,
        depth INTEGER NOT NULL DEFAULT 0 CHECK (depth >= 0),
        sort_order INTEGER NOT NULL DEFAULT 0,
        est_effort REAL NULL CHECK (est_effort >= 0),
        pct_complete REAL NOT NULL DEFAULT 0 CHECK (pct_complete BETWEEN 0 AND 100),
        deadline TEXT NULL ${isDay("deadline")},
        planned_start TEXT NULL ${isDay("planned_start")},
        status TEXT NULL CHECK (status <> ''),
        priority INTEGER NULL CHECK (priority BETWEEN 1 AND 100),
        note TEXT NULL,
        created_at TEXT NOT NULL ${isMoment("created_at")},
        updated_at TEXT NOT NULL ${isMoment("updated_at")},
        weight REAL NOT NULL DEFAULT 1 CHECK (weight >= 0),
        rollup_mode TEXT NULL CHECK (rollup_mode <> ''),
        unit TEXT NULL,
        hours_per_unit REAL NULL CHECK (hours_per_unit >= 0),
        weekly_target_hours REAL NULL CHECK (weekly_target_hours >= 0),
        color TEXT NULL,
        CHECK (parent_id IS NULL OR (unit IS NULL AND hours_per_unit IS NULL AND weekly_target_hours IS NULL AND color IS NULL)),
        CHECK ((parent_id IS NULL) = (depth = 0))
      ) STRICT`,
      // Depth is counted from the top again. A node whose parent is missing, or
      // that hangs under itself, becomes a project: it was invisible until now.
      `WITH RECURSIVE tree(id, depth) AS (
        SELECT id, 0 FROM old_nodes WHERE parent_id IS NULL OR parent_id = id OR parent_id NOT IN (SELECT id FROM old_nodes WHERE id <> '')
        UNION ALL
        SELECT n.id, tree.depth + 1 FROM old_nodes n JOIN tree ON n.parent_id = tree.id WHERE n.parent_id <> n.id AND n.parent_id <> ''
      ),
      placed AS (SELECT o.*, o.rowid AS nr, COALESCE((SELECT depth FROM tree WHERE tree.id = o.id), 0) AS level FROM old_nodes o)
      INSERT INTO nodes (id, parent_id, name, depth, sort_order, est_effort, pct_complete, deadline, planned_start, status, priority, note,
                         created_at, updated_at, weight, rollup_mode, unit, hours_per_unit, weekly_target_hours, color)
      SELECT ${readId}, CASE WHEN level > 0 THEN parent_id END, ${readText("name")}, level, ${readWhole("sort_order")}, ${readAmount("est_effort")},
        MIN(100, MAX(0, CAST(pct_complete AS REAL))), ${readDay("deadline")}, ${readDay("planned_start")},
        CASE WHEN status = 'blocked' THEN status END, CAST(priority AS INTEGER),
        NULLIF(COALESCE(${readText("note")}, '')
          || CASE WHEN deadline <> '' AND ${readDay("deadline")} IS NULL THEN char(10) || 'Deadline as it was written: ' || ${readText("deadline")} ELSE '' END
          || CASE WHEN planned_start <> '' AND ${readDay("planned_start")} IS NULL THEN char(10) || 'Planned start as it was written: ' || ${readText("planned_start")} ELSE '' END, ''),
        ${readMoment("created_at", readMoment("updated_at", rightNow))}, ${readMoment("updated_at", readMoment("created_at", rightNow))},
        COALESCE(${readAmount("weight")}, 1), CASE WHEN rollup_mode IN ('equal', 'weight', 'effort') THEN rollup_mode END,
        CASE WHEN level = 0 THEN ${readOptional("unit")} END, CASE WHEN level = 0 THEN ${readAmount("hours_per_unit")} END,
        CASE WHEN level = 0 THEN ${readAmount("weekly_target_hours")} END, CASE WHEN level = 0 THEN ${readOptional("color")} END
      FROM placed ORDER BY level, nr`,
      `CREATE INDEX idx_nodes_parent ON nodes(parent_id, sort_order)`,

      // "This percent from this moment on, until the next row." Only the start is
      // stored, so two rows can neither overlap nor leave a gap, and one row per
      // task and moment is the whole key. It is also the index every read uses.
      `CREATE TABLE pct_history (
        id TEXT NOT NULL PRIMARY KEY CHECK (id <> ''),
        node_id TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
        pct REAL NOT NULL CHECK (pct BETWEEN 0 AND 100),
        changed_at TEXT NOT NULL ${isMoment("changed_at")},
        UNIQUE (node_id, changed_at)
      ) STRICT`,
      `INSERT INTO pct_history (id, node_id, pct, changed_at)
      SELECT ${readId}, node_id, MIN(100, MAX(0, CAST(pct AS REAL))), ${moment("changed_at")} FROM old_pct_history
      WHERE node_id IN (SELECT id FROM nodes) AND rowid IN
        (SELECT MAX(rowid) FROM old_pct_history WHERE ${moment("changed_at")} GLOB '[0-9]*' GROUP BY node_id, ${moment("changed_at")})
      ORDER BY rowid`,
      `CREATE TABLE status_history (
        id TEXT NOT NULL PRIMARY KEY CHECK (id <> ''),
        node_id TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
        status TEXT NULL CHECK (status <> ''),
        changed_at TEXT NOT NULL ${isMoment("changed_at")},
        note TEXT NULL,
        UNIQUE (node_id, changed_at)
      ) STRICT`,
      `INSERT INTO status_history (id, node_id, status, changed_at, note)
      SELECT ${readId}, node_id, CASE WHEN status = 'blocked' THEN status END, ${moment("changed_at")}, ${readOptional("note")} FROM old_status_history
      WHERE node_id IN (SELECT id FROM nodes) AND rowid IN
        (SELECT MAX(rowid) FROM old_status_history WHERE ${moment("changed_at")} GLOB '[0-9]*' GROUP BY node_id, ${moment("changed_at")})
      ORDER BY rowid`,
      // Where the history does not end at the value on screen, the screen is
      // believed and the history gets the entry it was missing.
      ...(
        [
          ["pct_history", "pct", "pct_complete", "0"],
          ["status_history", "status", "status", "NULL"],
        ] as const
      ).map(
        ([log, value, column, empty]) => `INSERT INTO ${log} (id, node_id, ${value}, changed_at)
      SELECT lower(hex(randomblob(16))), n.id, n.${column},
        CASE WHEN n.updated_at > COALESCE(l.changed_at, '') THEN n.updated_at ELSE ${moment("l.changed_at, '+0.001 seconds'")} END
      FROM nodes n LEFT JOIN ${log} l ON l.node_id = n.id AND l.changed_at = (SELECT MAX(changed_at) FROM ${log} WHERE node_id = n.id)
      WHERE n.${column} IS NOT COALESCE(l.${value}, ${empty})`,
      ),
      ...followHistory("pct_history", "pct", "pct_complete", "0"),
      ...followHistory("status_history", "status", "status", "NULL"),

      `CREATE TABLE checklist_items (
        id TEXT NOT NULL PRIMARY KEY CHECK (id <> ''),
        node_id TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
        label TEXT NOT NULL,
        done INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1)),
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL ${isMoment("created_at")}
      ) STRICT`,
      `INSERT INTO checklist_items (id, node_id, label, done, sort_order, created_at)
      SELECT ${readId}, node_id, ${readText("label")}, CAST(done AS INTEGER) <> 0, ${readWhole("sort_order")}, ${readMoment("created_at", rightNow)}
      FROM old_checklist_items WHERE node_id IN (SELECT id FROM nodes) ORDER BY rowid`,
      `CREATE INDEX idx_checklist_node ON checklist_items(node_id, sort_order)`,

      // mode and ended_reason are closed lists: the code branches on each value.
      // source is not, so it is checked in code and can grow without a rewrite.
      `CREATE TABLE sessions (
        id TEXT NOT NULL PRIMARY KEY CHECK (id <> ''),
        node_id TEXT NULL REFERENCES nodes(id) ON DELETE SET NULL,
        cycle_id TEXT NULL,
        mode TEXT NOT NULL CHECK (mode IN ('single', 'cycle')),
        planned_seconds INTEGER NOT NULL CHECK (planned_seconds >= 0),
        actual_seconds INTEGER NOT NULL CHECK (actual_seconds >= 0),
        started_at TEXT NOT NULL ${isMoment("started_at")},
        ended_at TEXT NOT NULL ${isMoment("ended_at")},
        ended_reason TEXT NOT NULL CHECK (ended_reason IN ('completed', 'aborted_credited', 'aborted_discarded')),
        note TEXT NULL,
        source TEXT NOT NULL DEFAULT 'unknown' CHECK (source <> ''),
        tz_offset INTEGER NULL CHECK (tz_offset BETWEEN -1440 AND 1440),
        CHECK (ended_at >= started_at)
      ) STRICT`,
      `INSERT INTO sessions (id, node_id, cycle_id, mode, planned_seconds, actual_seconds, started_at, ended_at, ended_reason, note, source, tz_offset)
      SELECT ${readId}, CASE WHEN node_id IN (SELECT id FROM nodes) THEN node_id END, ${readOptional("cycle_id")}, mode,
        MAX(0, ${readWhole("planned_seconds")}), MAX(0, ${readWhole("actual_seconds")}), start, MAX(start, ${readMoment("ended_at", "start")}),
        ended_reason, ${readOptional("note")}, CASE WHEN source IN ('timer', 'manual', 'imported') THEN source ELSE 'unknown' END,
        CASE WHEN typeof(tz_offset) IN ('integer', 'real') AND ABS(tz_offset) <= 1440 THEN CAST(tz_offset AS INTEGER) END
      FROM (SELECT *, rowid AS nr, ${readMoment("started_at", readMoment("ended_at", rightNow))} AS start FROM old_sessions) ORDER BY nr`,
      `CREATE INDEX idx_sessions_started ON sessions(started_at)`,
      `CREATE INDEX idx_sessions_node ON sessions(node_id)`,

      `CREATE TABLE settings (key TEXT NOT NULL PRIMARY KEY, value TEXT NOT NULL) STRICT`,
      `INSERT INTO settings (key, value) SELECT ${readText("key")}, ${readText("value")} FROM old_settings WHERE key IS NOT NULL`,

      // Whatever points at a table goes before it, so nothing is left to cascade into.
      ...["sessions", "checklist_items", "status_history", "pct_history", "nodes", "settings"].map((t) => `DROP TABLE old_${t}`),
    ],
  },
];

export const CURRENT_SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;

/** Sanity check that the file is a StudyTracker database (or brand new). */
async function assertKnownDatabase(db: SqlDriver, version: number): Promise<void> {
  if (version > CURRENT_SCHEMA_VERSION) {
    throw new Error(
      `This database was created by a newer StudyTracker (schema v${version}, this app knows v${CURRENT_SCHEMA_VERSION}). Update the app or pick another folder.`,
    );
  }
  if (version === 0) {
    // A foreign SQLite file with user_version 0 would silently get our tables
    // bolted on; refuse if it already has tables we do not know about.
    const tables = await db.select<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'");
    const known = new Set(["nodes", "pct_history", "sessions", "settings", "checklist_items", "status_history"]);
    const foreign = tables.map((t) => t.name).filter((n) => !known.has(n));
    if (foreign.length) throw new Error(`This file is not a StudyTracker database (contains tables: ${foreign.join(", ")}).`);
  }
}

export async function migrate(db: SqlDriver): Promise<number> {
  const rows = await db.select<{ user_version: number }>("PRAGMA user_version");
  let version = Number(rows[0]?.user_version ?? 0);
  await assertKnownDatabase(db, version);
  for (const m of MIGRATIONS) {
    if (m.version <= version) continue;
    // The version bump is part of the same transaction: a crash between the
    // DDL and the PRAGMA would otherwise replay ALTER TABLE on the next start
    // and fail with "duplicate column".
    await db.transaction(async (tx) => {
      for (const s of m.statements) await tx.execute(s);
      await tx.execute(`PRAGMA user_version = ${m.version}`);
    });
    version = m.version;
  }
  return version;
}
