import type { SqlDriver } from "./driver";
import type { ImportedNodeRow } from "../lib/csv";
import type { ChecklistItem, DbNode, MediaAsset, NodeStatus, PctHistory, RollupMode, Session, SessionSource, Settings, StatusHistory } from "../types";
import { clampPriority, DEFAULT_SETTINGS, PACE_PERIODS, ROLLUP_MODES, SEASON_CHOICES, SESSION_SOURCES, nextSubjectColor } from "../types";
import { cleanAmount, cleanDay, cleanInstant, cleanWhole, momentAfter } from "../lib/clean";
import { RETIRED_SKINS, SKIN_IDS } from "../lib/skins";
import { uid, nowIso } from "../lib/ids";
import type { BackupData } from "../lib/backup";
import { orderNodesForInsert } from "../lib/backup";

/* ------------------------------------------------------------------ nodes */

export interface NewNodeInput {
  parent_id: string | null;
  name: string;
  est_effort?: number | null;
  deadline?: string | null;
  planned_start?: string | null;
  /** rank from PRIORITY_LEVELS; omitted or null = none set */
  priority?: number | null;
  weight?: number;
  rollup_mode?: RollupMode | null;
  unit?: string | null;
  hours_per_unit?: number | null;
  weekly_target_hours?: number | null;
  color?: string | null;
  id?: string;
}

/** Column order shared by every INSERT so a schema change is made in one place. */
export const NODE_INSERT_COLUMNS = [
  "id",
  "parent_id",
  "name",
  "depth",
  "sort_order",
  "est_effort",
  "pct_complete",
  "deadline",
  "planned_start",
  "status",
  "priority",
  "note",
  "created_at",
  "updated_at",
  "weight",
  "rollup_mode",
  "unit",
  "hours_per_unit",
  "weekly_target_hours",
  "color",
] as const satisfies readonly (keyof DbNode)[];

const NODE_INSERT_SQL = `INSERT INTO nodes (${NODE_INSERT_COLUMNS.join(",")}) VALUES (${NODE_INSERT_COLUMNS.map(() => "?").join(",")})`;

/** Every node from one downwards: `WITH ${SUBTREE} SELECT … WHERE id IN sub`, one parameter. */
const SUBTREE = "RECURSIVE sub(id) AS (SELECT ? UNION SELECT n.id FROM nodes n JOIN sub ON n.parent_id = sub.id)";

/** In column order; what is left out is stored as NULL. */
function nodeValues(n: Partial<DbNode>): unknown[] {
  return NODE_INSERT_COLUMNS.map((c) => n[c] ?? null);
}

export async function listNodes(db: SqlDriver): Promise<DbNode[]> {
  return db.select<DbNode>("SELECT * FROM nodes ORDER BY depth, sort_order, created_at");
}

export async function getNode(db: SqlDriver, id: string): Promise<DbNode | undefined> {
  const rows = await db.select<DbNode>("SELECT * FROM nodes WHERE id = ?", [id]);
  return rows[0];
}

async function nextSortOrder(db: SqlDriver, parentId: string | null): Promise<number> {
  const rows = await db.select<{ m: number | null }>(
    parentId === null
      ? "SELECT MAX(sort_order) AS m FROM nodes WHERE parent_id IS NULL"
      : "SELECT MAX(sort_order) AS m FROM nodes WHERE parent_id = ?",
    parentId === null ? [] : [parentId],
  );
  return (rows[0]?.m ?? -1) + 1;
}

export async function createNode(db: SqlDriver, input: NewNodeInput): Promise<DbNode> {
  const id = input.id ?? uid();
  const ts = nowIso();
  let depth = 0;
  if (input.parent_id) {
    const parent = await getNode(db, input.parent_id);
    if (!parent) throw new Error("Parent not found");
    depth = parent.depth + 1;
  }
  const sort = await nextSortOrder(db, input.parent_id);
  const node: DbNode = {
    id,
    parent_id: input.parent_id,
    name: input.name,
    depth,
    sort_order: sort,
    est_effort: input.est_effort ?? null,
    pct_complete: 0,
    deadline: input.deadline ?? null,
    planned_start: input.planned_start ?? null,
    status: null,
    priority: clampPriority(input.priority),
    note: null,
    created_at: ts,
    updated_at: ts,
    weight: input.weight ?? 1,
    rollup_mode: input.rollup_mode ?? null,
    unit: input.parent_id === null ? (input.unit ?? "hours") : null,
    hours_per_unit: input.parent_id === null ? (input.hours_per_unit ?? null) : null,
    weekly_target_hours: input.parent_id === null ? (input.weekly_target_hours ?? null) : null,
    color: input.parent_id === null ? (input.color ?? null) : null,
  };
  await db.execute(NODE_INSERT_SQL, nodeValues(node));
  if (input.parent_id) {
    await db.execute("UPDATE nodes SET updated_at = ? WHERE id = ?", [ts, input.parent_id]);
  }
  return node;
}

export type NodePatch = Partial<
  Pick<
    DbNode,
    "name" | "est_effort" | "deadline" | "planned_start" | "priority" | "note" | "weight" | "rollup_mode" | "unit" | "hours_per_unit" | "weekly_target_hours" | "color"
  >
>;

export async function updateNode(db: SqlDriver, id: string, patch: NodePatch): Promise<void> {
  const keys = Object.keys(patch) as (keyof NodePatch)[];
  if (keys.length === 0) return;
  const sets = keys.map((k) => `${k} = ?`).join(", ");
  const vals = keys.map((k) => patch[k] ?? null);
  await db.execute(`UPDATE nodes SET ${sets}, updated_at = ? WHERE id = ?`, [...vals, nowIso(), id]);
}

/** 0..100, NaN/undefined become 0 so the CHECK constraint can never reject a write. */
export function clampPct(pct: number | null | undefined): number {
  const n = Number(pct);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, n));
}

/* ------------------------------------------------- percent and status over time */

/*
 * Both histories say what was true from a moment on, not what was typed when. So a
 * mistake that is undone is taken out of them again, and a change is only ever an
 * insert here: triggers set `nodes.pct_complete` and `nodes.status` to the last row.
 */
const PCT_INSERT_SQL = `INSERT INTO pct_history (id,node_id,pct,changed_at) VALUES (?,?,?,?)
     ON CONFLICT(node_id, changed_at) DO UPDATE SET pct = excluded.pct`;
const STATUS_INSERT_SQL = `INSERT INTO status_history (id,node_id,status,changed_at,note) VALUES (?,?,?,?,?)
     ON CONFLICT(node_id, changed_at) DO UPDATE SET status = excluded.status, note = excluded.note`;
const pctValues = (h: PctHistory): unknown[] => [h.id, h.node_id, h.pct, h.changed_at];
const statusValues = (h: StatusHistory): unknown[] => [h.id, h.node_id, h.status, h.changed_at, h.note];
const TOUCH_SQL = "UPDATE nodes SET updated_at = ? WHERE id = ?";

type HistoryTable = "pct_history" | "status_history";

async function lastEntry(db: SqlDriver, table: HistoryTable, nodeId: string): Promise<{ id: string; changed_at: string } | undefined> {
  const rows = await db.select<{ id: string; changed_at: string }>(`SELECT id, changed_at FROM ${table} WHERE node_id = ? ORDER BY changed_at DESC LIMIT 1`, [nodeId]);
  return rows[0];
}

/** Takes the newest entry out again. False when something was written after it, which an undo must not jump over. */
async function removeIfLast(db: SqlDriver, table: HistoryTable, row: { id: string; node_id: string }): Promise<boolean> {
  if ((await lastEntry(db, table, row.node_id))?.id !== row.id) return false;
  await db.transaction(async (tx) => {
    await tx.execute(`DELETE FROM ${table} WHERE id = ?`, [row.id]);
    await tx.execute(TOUCH_SQL, [nowIso(), row.node_id]);
  });
  return true;
}

/**
 * Set a leaf's percent by adding a history row. Without a moment it counts from
 * now, and always after the row before it, even if the clock was set back.
 */
export async function setPct(db: SqlDriver, id: string, pct: number, changedAt?: string): Promise<PctHistory> {
  const at = changedAt ?? momentAfter((await lastEntry(db, "pct_history", id))?.changed_at);
  const row: PctHistory = { id: uid(), node_id: id, pct: clampPct(pct), changed_at: at };
  await db.transaction(async (tx) => {
    await tx.execute(PCT_INSERT_SQL, pctValues(row));
    await tx.execute(TOUCH_SQL, [at, id]);
  });
  return row;
}

/** Undo a `setPct`: it was a slip, so the history forgets it. */
export async function undoPct(db: SqlDriver, row: PctHistory, before: number): Promise<void> {
  if (!(await removeIfLast(db, "pct_history", row))) await setPct(db, row.node_id, before);
}

/**
 * Flag a node as blocked (or clear the flag) by adding a status_history row, so
 * "how long was this waiting" stays answerable later. Re-setting the status it
 * already has is a no-op rather than a second row.
 */
export async function setStatus(
  db: SqlDriver,
  id: string,
  status: NodeStatus | null,
  note: string | null = null,
  changedAt?: string,
): Promise<StatusHistory | null> {
  const cur = await getNode(db, id);
  if (!cur || (cur.status ?? null) === status) return null;
  const at = changedAt ?? momentAfter((await lastEntry(db, "status_history", id))?.changed_at);
  const row: StatusHistory = { id: uid(), node_id: id, status, changed_at: at, note };
  await db.transaction(async (tx) => {
    await tx.execute(STATUS_INSERT_SQL, statusValues(row));
    await tx.execute(TOUCH_SQL, [at, id]);
  });
  return row;
}

/** Undo a `setStatus`. The entry before it counts again, with its own date and reason. */
export async function undoStatus(db: SqlDriver, row: StatusHistory, before: NodeStatus | null): Promise<void> {
  if (!(await removeIfLast(db, "status_history", row))) await setStatus(db, row.node_id, before);
}

export async function listStatusHistory(db: SqlDriver, nodeId?: string): Promise<StatusHistory[]> {
  return nodeId
    ? db.select<StatusHistory>("SELECT * FROM status_history WHERE node_id = ? ORDER BY changed_at", [nodeId])
    : db.select<StatusHistory>("SELECT * FROM status_history ORDER BY changed_at");
}

/** Delete a node with everything under it. Its logged time stays, untagged (see the foreign keys). */
export async function deleteNode(db: SqlDriver, id: string): Promise<void> {
  // As a transaction, because on the desktop those run on a connection that is
  // sure to enforce foreign keys, and they do the rest of the deleting.
  await db.transaction(async (tx) => void (await tx.execute("DELETE FROM nodes WHERE id = ?", [id])));
}

/** Subtree snapshot used by undo-delete. */
export interface NodeSnapshot {
  nodes: DbNode[];
  pctHistory: PctHistory[];
  statusHistory: StatusHistory[];
  checklist: ChecklistItem[];
  sessionIds: string[];
}

export async function snapshotSubtree(db: SqlDriver, rootId: string): Promise<NodeSnapshot> {
  const under = <T>(what: string, order: string) => db.select<T>(`WITH ${SUBTREE} SELECT ${what} IN sub ORDER BY ${order}`, [rootId]);
  const [nodes, pctHistory, statusHistory, checklist, sessions] = await Promise.all([
    under<DbNode>("* FROM nodes WHERE id", "depth, sort_order, created_at"),
    under<PctHistory>("* FROM pct_history WHERE node_id", "changed_at"),
    under<StatusHistory>("* FROM status_history WHERE node_id", "changed_at"),
    under<ChecklistItem>("* FROM checklist_items WHERE node_id", "sort_order, created_at"),
    under<{ id: string }>("id FROM sessions WHERE node_id", "id"),
  ]);
  return { nodes, pctHistory, statusHistory, checklist: checklist.map(normaliseItem), sessionIds: sessions.map((s) => s.id) };
}

/** Put a deleted subtree back. Rows that exist are left alone, so doing it twice changes nothing. */
export async function restoreSubtree(db: SqlDriver, snap: NodeSnapshot, sessionNodeMap: Record<string, string>): Promise<void> {
  const root = snap.nodes[0];
  if (root?.parent_id && !(await getNode(db, root.parent_id))) {
    throw new Error(`what "${root.name}" was in has been deleted too. Bring that back first`);
  }
  const again = (sql: string) => `${sql} ON CONFLICT DO NOTHING`;
  await db.transaction(async (tx) => {
    for (const n of snap.nodes) await tx.execute(again(NODE_INSERT_SQL), nodeValues(n));
    for (const h of snap.pctHistory) await tx.execute(PCT_INSERT_SQL, pctValues(h));
    for (const h of snap.statusHistory) await tx.execute(STATUS_INSERT_SQL, statusValues(h));
    for (const it of snap.checklist) await tx.execute(again(CHECKLIST_INSERT_SQL), checklistValues(it));
    for (const [sid, nid] of Object.entries(sessionNodeMap)) {
      await tx.execute("UPDATE sessions SET node_id = ? WHERE id = ?", [nid, sid]);
    }
  });
}

/** Move a node under a new parent at a given index among siblings. */
export async function moveNode(
  db: SqlDriver,
  id: string,
  newParentId: string | null,
  index: number,
): Promise<void> {
  const all = await listNodes(db);
  const byId = new Map(all.map((n) => [n.id, n]));
  const node = byId.get(id);
  if (!node) throw new Error("Node not found");
  // Prevent dropping into own subtree
  let p: string | null = newParentId;
  while (p) {
    if (p === id) throw new Error("Cannot move a node into its own subtree");
    p = byId.get(p)?.parent_id ?? null;
  }
  const newParent = newParentId ? byId.get(newParentId) : null;
  const newDepth = newParent ? newParent.depth + 1 : 0;
  const depthDelta = newDepth - node.depth;

  const siblings = all
    .filter((n) => n.parent_id === newParentId && n.id !== id)
    .sort((a, b) => a.sort_order - b.sort_order);
  const clampedIndex = Math.max(0, Math.min(index, siblings.length));
  siblings.splice(clampedIndex, 0, node);

  const ts = nowIso();
  await db.transaction(async (tx) => {
    // Unit, target and colour belong to projects: a task that becomes one gets
    // them, a project that becomes a task loses them.
    const fields =
      newDepth === 0
        ? "unit = COALESCE(unit, 'hours'), color = COALESCE(color, ?)"
        : "unit = NULL, hours_per_unit = NULL, weekly_target_hours = NULL, color = NULL";
    const color = newDepth === 0 ? [nextSubjectColor(siblings.length - 1)] : [];
    await tx.execute(`UPDATE nodes SET parent_id = ?, depth = ?, updated_at = ?, ${fields} WHERE id = ?`, [newParentId, newDepth, ts, ...color, id]);
    for (let i = 0; i < siblings.length; i++) {
      await tx.execute("UPDATE nodes SET sort_order = ? WHERE id = ?", [i, siblings[i].id]);
    }
    if (depthDelta !== 0) {
      // update depth of subtree
      const stack = all.filter((c) => c.parent_id === id).map((c) => c.id);
      while (stack.length) {
        const cur = stack.pop()!;
        const n = byId.get(cur)!;
        await tx.execute("UPDATE nodes SET depth = ? WHERE id = ?", [n.depth + depthDelta, cur]);
        for (const c of all) if (c.parent_id === cur) stack.push(c.id);
      }
    }
  });
}

/** `blank`: which tasks the copy gives no estimate, because theirs was never one. */
export async function duplicateNode(db: SqlDriver, id: string, blank: (n: DbNode) => boolean = () => false): Promise<string> {
  const snap = await snapshotSubtree(db, id);
  const idMap = new Map<string, string>();
  for (const n of snap.nodes) idMap.set(n.id, uid());
  const root = snap.nodes.find((n) => n.id === id)!;
  const sort = await nextSortOrder(db, root.parent_id);
  const ts = nowIso();
  await db.transaction(async (tx) => {
    for (const n of [...snap.nodes].sort((a, b) => a.depth - b.depth)) {
      const isRoot = n.id === id;
      await tx.execute(
        NODE_INSERT_SQL,
        nodeValues({
          ...n,
          id: idMap.get(n.id)!,
          parent_id: isRoot ? n.parent_id : idMap.get(n.parent_id!)!,
          name: isRoot ? `${n.name} (copy)` : n.name,
          sort_order: isRoot ? sort : n.sort_order,
          est_effort: blank(n) ? null : n.est_effort,
          // a copy is work not yet begun, so it is not waiting on anything either
          pct_complete: 0,
          status: null,
          created_at: ts,
          updated_at: ts,
        }),
      );
    }
    for (const it of snap.checklist) {
      await tx.execute(CHECKLIST_INSERT_SQL, checklistValues({ ...it, id: uid(), node_id: idMap.get(it.node_id)!, done: false, created_at: ts }));
    }
  });
  return idMap.get(id)!;
}

/* -------------------------------------------------------------- checklist */

const CHECKLIST_COLUMNS = ["id", "node_id", "label", "done", "sort_order", "created_at"] as const;
const CHECKLIST_INSERT_SQL = `INSERT INTO checklist_items (${CHECKLIST_COLUMNS.join(",")}) VALUES (${CHECKLIST_COLUMNS.map(() => "?").join(",")})`;

function checklistValues(it: ChecklistItem): unknown[] {
  return [it.id, it.node_id, it.label, it.done ? 1 : 0, it.sort_order, it.created_at];
}
/** SQLite stores `done` as 0/1. */
function normaliseItem(r: ChecklistItem): ChecklistItem {
  return { ...r, done: Boolean(r.done) };
}

export async function listChecklist(db: SqlDriver): Promise<ChecklistItem[]> {
  const rows = await db.select<ChecklistItem>("SELECT * FROM checklist_items ORDER BY node_id, sort_order, created_at");
  return rows.map(normaliseItem);
}

export async function addChecklistItem(db: SqlDriver, nodeId: string, label: string): Promise<ChecklistItem> {
  const rows = await db.select<{ m: number | null }>("SELECT MAX(sort_order) AS m FROM checklist_items WHERE node_id = ?", [nodeId]);
  const item: ChecklistItem = { id: uid(), node_id: nodeId, label, done: false, sort_order: (rows[0]?.m ?? -1) + 1, created_at: nowIso() };
  await db.execute(CHECKLIST_INSERT_SQL, checklistValues(item));
  return item;
}

export async function updateChecklistItem(db: SqlDriver, id: string, patch: { label?: string; done?: boolean }): Promise<void> {
  const sets: string[] = [];
  const vals: unknown[] = [];
  if (patch.label !== undefined) (sets.push("label = ?"), vals.push(patch.label));
  if (patch.done !== undefined) (sets.push("done = ?"), vals.push(patch.done ? 1 : 0));
  if (!sets.length) return;
  await db.execute(`UPDATE checklist_items SET ${sets.join(", ")} WHERE id = ?`, [...vals, id]);
}

export async function deleteChecklistItem(db: SqlDriver, id: string): Promise<void> {
  await db.execute("DELETE FROM checklist_items WHERE id = ?", [id]);
}

export async function restoreChecklistItem(db: SqlDriver, it: ChecklistItem): Promise<void> {
  await db.execute(`${CHECKLIST_INSERT_SQL} ON CONFLICT DO NOTHING`, checklistValues(it));
}

/** Percent implied by a checklist: done ÷ total, or null when there are no items. */
export function checklistPct(items: ChecklistItem[]): number | null {
  if (items.length === 0) return null;
  return (items.filter((i) => i.done).length / items.length) * 100;
}

/**
 * Write the percent a task's checklist implies, through setPct so the change
 * lands in pct_history like any other edit. Null when nothing had to change:
 * no items, or the value is already current.
 */
export async function syncChecklistPct(db: SqlDriver, nodeId: string): Promise<PctHistory | null> {
  const items = (await db.select<ChecklistItem>("SELECT * FROM checklist_items WHERE node_id = ?", [nodeId])).map(normaliseItem);
  const pct = checklistPct(items);
  if (pct === null) return null;
  const node = await getNode(db, nodeId);
  if (!node || Math.abs(node.pct_complete - pct) < 1e-9) return null;
  return setPct(db, nodeId, pct);
}

/* ------------------------------------------------------------ pct_history */

export async function listPctHistory(db: SqlDriver, nodeId?: string): Promise<PctHistory[]> {
  if (nodeId) {
    return db.select<PctHistory>("SELECT * FROM pct_history WHERE node_id = ? ORDER BY changed_at", [nodeId]);
  }
  return db.select<PctHistory>("SELECT * FROM pct_history ORDER BY changed_at");
}

/* --------------------------------------------------------------- sessions */

export async function listSessions(db: SqlDriver): Promise<Session[]> {
  return db.select<Session>("SELECT * FROM sessions ORDER BY started_at DESC");
}

/** Column order shared by both session inserts. */
const SESSION_INSERT_SQL = `INSERT INTO sessions (id,node_id,cycle_id,mode,planned_seconds,actual_seconds,started_at,ended_at,ended_reason,note,source,tz_offset)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`;

function sessionValues(s: Session): unknown[] {
  return [s.id, s.node_id, s.cycle_id, s.mode, s.planned_seconds, s.actual_seconds, s.started_at, s.ended_at, s.ended_reason, s.note, s.source, s.tz_offset];
}

/**
 * Minutes east of UTC at a moment (the sign people expect: Berlin in summer = +120).
 * Always ask for the moment the work happened: July's hours logged in December
 * are an hour off otherwise.
 *
 * The `|| 0` is not redundant: at UTC the negation produces `-0`, which SQLite
 * stores and returns as `0`, and `Object.is(-0, 0)` is false — so the value in
 * memory would not compare equal to the same value read back.
 */
export function tzOffsetAt(d: Date): number {
  return Math.round(-d.getTimezoneOffset()) || 0;
}

export type SessionInput = Omit<Session, "id" | "source" | "tz_offset"> & {
  id?: string;
  source?: SessionSource;
  /** left out: worked out from the start. null: known to be unknown, and kept that way */
  tz_offset?: number | null;
};

const seconds = (v: unknown): number => Math.max(0, cleanWhole(v));
const isOneOf = <T extends string>(v: unknown, allowed: readonly T[]): v is T => (allowed as readonly unknown[]).includes(v);

/** The one way a session gets into the shape the table asks for, whoever sends it. */
function cleanSession(s: SessionInput, source: SessionSource): Session {
  const started_at = cleanInstant(s.started_at) ?? cleanInstant(s.ended_at) ?? nowIso();
  const ended_at = cleanInstant(s.ended_at) ?? started_at;
  const tz = s.tz_offset === undefined ? tzOffsetAt(new Date(started_at)) : numOrNull(s.tz_offset);
  return {
    id: str(s.id) || uid(),
    node_id: strOrNull(s.node_id),
    cycle_id: strOrNull(s.cycle_id),
    mode: s.mode === "cycle" ? "cycle" : "single",
    planned_seconds: seconds(s.planned_seconds),
    actual_seconds: seconds(s.actual_seconds),
    started_at,
    ended_at: ended_at < started_at ? started_at : ended_at,
    ended_reason: isOneOf(s.ended_reason, ["completed", "aborted_credited", "aborted_discarded"] as const) ? s.ended_reason : "completed",
    note: strOrNull(s.note),
    source: isOneOf(s.source, SESSION_SOURCES) ? s.source : source,
    tz_offset: tz !== null && Math.abs(tz) <= 1440 ? Math.round(tz) : null,
  };
}

export async function insertSession(db: SqlDriver, s: SessionInput): Promise<Session> {
  // An unlabelled row is an import in all but name, so it is never called a
  // timer block: nothing downstream should treat it as a countdown that ran.
  const full = cleanSession(s, "unknown");
  // The task may have been deleted while the countdown ran; the session must
  // still be saved (it lands in the inbox) rather than fail the FK constraint.
  if (full.node_id && !(await getNode(db, full.node_id))) full.node_id = null;
  await db.execute(SESSION_INSERT_SQL, sessionValues(full));
  return full;
}

/**
 * Insert many sessions in one transaction — used when backfilling time that
 * was worked before (or outside) the timer, which can be dozens of rows.
 */
export async function insertSessions(db: SqlDriver, list: SessionInput[]): Promise<Session[]> {
  if (list.length === 0) return [];
  const known = new Set((await listNodes(db)).map((n) => n.id));
  const full: Session[] = list.map((s) => ({
    ...cleanSession(s, "unknown"),
    node_id: s.node_id && known.has(s.node_id) ? s.node_id : null,
  }));
  await db.transaction(async (tx) => {
    for (const s of full) await tx.execute(SESSION_INSERT_SQL, sessionValues(s));
  });
  return full;
}

export async function assignSessions(db: SqlDriver, sessionIds: string[], nodeId: string | null): Promise<void> {
  if (sessionIds.length === 0) return;
  if (nodeId && !(await getNode(db, nodeId))) throw new Error("That task no longer exists");
  await db.transaction(async (tx) => {
    for (const id of sessionIds) {
      await tx.execute("UPDATE sessions SET node_id = ? WHERE id = ?", [nodeId, id]);
    }
  });
}

export async function updateSessionNote(db: SqlDriver, id: string, note: string | null): Promise<void> {
  await db.execute("UPDATE sessions SET note = ? WHERE id = ?", [note, id]);
}

export async function deleteSession(db: SqlDriver, id: string): Promise<void> {
  await db.execute("DELETE FROM sessions WHERE id = ?", [id]);
}

/* --------------------------------------------------------------- settings */

export async function loadSettings(db: SqlDriver): Promise<Settings> {
  const rows = await db.select<{ key: string; value: string }>("SELECT key, value FROM settings");
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    try {
      out[r.key] = JSON.parse(r.value);
    } catch {
      out[r.key] = r.value;
    }
  }
  return sanitizeSettings(out);
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const finiteOr = (v: unknown, d: number, min = 0): number => (typeof v === "number" && Number.isFinite(v) && v >= min ? v : d);
const isMedia = (v: unknown): v is MediaAsset =>
  isRecord(v) && typeof v.name === "string" && typeof v.data === "string" && v.data.startsWith("data:");

/**
 * Settings rows are free-form JSON written by older versions or by hand; a
 * missing nested key or a wrong type must never take the UI down.
 */
export function sanitizeSettings(raw: Record<string, unknown>): Settings {
  const d = DEFAULT_SETTINGS;
  const cd = isRecord(raw.cycle_defaults) ? raw.cycle_defaults : {};
  const presets = Array.isArray(raw.timer_presets)
    ? raw.timer_presets.map(Number).filter((n) => Number.isFinite(n) && n > 0)
    : [];
  const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
    typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
  return {
    daily_target_hours: finiteOr(raw.daily_target_hours, d.daily_target_hours),
    storage_path: typeof raw.storage_path === "string" ? raw.storage_path : d.storage_path,
    timer_presets: presets.length ? presets : d.timer_presets,
    timer_mode: oneOf(raw.timer_mode, ["single", "cycle", "countup"] as const, d.timer_mode),
    countup_goal_hours: Math.min(12, finiteOr(raw.countup_goal_hours, d.countup_goal_hours, 0.25)),
    single_break_minutes: Math.min(60, finiteOr(raw.single_break_minutes, d.single_break_minutes)),
    cycle_defaults: {
      workMinutes: finiteOr(cd.workMinutes, d.cycle_defaults.workMinutes, 1),
      breakMinutes: finiteOr(cd.breakMinutes, d.cycle_defaults.breakMinutes),
      rounds: Math.max(1, Math.round(finiteOr(cd.rounds, d.cycle_defaults.rounds, 1))),
      longBreakEvery: Math.round(finiteOr(cd.longBreakEvery, d.cycle_defaults.longBreakEvery)),
      longBreakMinutes: finiteOr(cd.longBreakMinutes, d.cycle_defaults.longBreakMinutes),
    },
    theme: oneOf(raw.theme, ["system", "light", "dark"] as const, d.theme),
    // Read from the registry rather than a second copy of the list: a skin added
    // to SKINS but missed here was silently reverted to the default on save.
    skin: oneOf(RETIRED_SKINS[String(raw.skin)] ?? raw.skin, SKIN_IDS, d.skin),
    season: oneOf(raw.season, SEASON_CHOICES, d.season),
    falling: typeof raw.falling === "boolean" ? raw.falling : d.falling,
    sound: typeof raw.sound === "boolean" ? raw.sound : d.sound,
    unassigned_badge_threshold_hours: finiteOr(raw.unassigned_badge_threshold_hours, d.unassigned_badge_threshold_hours),
    csv_mirror: typeof raw.csv_mirror === "boolean" ? raw.csv_mirror : d.csv_mirror,
    rollup_mode: oneOf(raw.rollup_mode, ROLLUP_MODES, d.rollup_mode),
    pace_period_days: (PACE_PERIODS as readonly unknown[]).includes(raw.pace_period_days) ? (raw.pace_period_days as Settings["pace_period_days"]) : d.pace_period_days,
    estimates_since: typeof raw.estimates_since === "string" && Number.isFinite(Date.parse(raw.estimates_since)) ? raw.estimates_since : d.estimates_since,
    timer_background: isMedia(raw.timer_background) ? raw.timer_background : null,
    timer_overlay: Math.min(0.9, finiteOr(raw.timer_overlay, d.timer_overlay)),
    timer_overlay_tone: oneOf(raw.timer_overlay_tone, ["dark", "light"] as const, d.timer_overlay_tone),
    timer_background_quality: oneOf(raw.timer_background_quality, ["1080p", "2k"] as const, d.timer_background_quality),
    bell: isMedia(raw.bell) ? raw.bell : null,
  };
}

export async function saveSetting<K extends keyof Settings>(db: SqlDriver, key: K, value: Settings[K]): Promise<void> {
  await db.execute("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [
    key,
    JSON.stringify(value),
  ]);
}

/* ----------------------------------------------------------- backup / restore */

/** Everything in the database, in the shape a backup file stores. */
export async function readAll(db: SqlDriver): Promise<BackupData> {
  const [nodes, sessions, pct, status, checklist, settingRows] = await Promise.all([
    listNodes(db),
    listSessions(db),
    listPctHistory(db),
    listStatusHistory(db),
    listChecklist(db),
    db.select<{ key: string; value: string }>("SELECT key, value FROM settings"),
  ]);
  const settings: Record<string, unknown> = {};
  for (const r of settingRows) {
    try {
      settings[r.key] = JSON.parse(r.value);
    } catch {
      settings[r.key] = r.value;
    }
  }
  return { nodes, sessions, pct_history: pct, status_history: status, checklist, settings };
}

const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : fallback);
const strOrNull = (v: unknown): string | null => (typeof v === "string" && v !== "" ? v : typeof v === "number" ? String(v) : null);
const numOr = (v: unknown, d: number): number => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : d);
const numOrNull = (v: unknown): number | null => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

/** A date that cannot be read is kept as words, in the note, rather than dropped without a trace. */
const unread = (what: string, v: unknown): string => (strOrNull(v) && !cleanDay(v) ? `${what} as it was written: ${str(v)}` : "");

/** Repeated ids get a new one: rows copied in a spreadsheet are still rows. */
function withOwnIds<T extends { id: string }>(rows: T[]): T[] {
  const seen = new Set<string>();
  return rows.map((r) => {
    const id = r.id === "" || seen.has(r.id) ? uid() : r.id;
    seen.add(id);
    return id === r.id ? r : { ...r, id };
  });
}

/**
 * The history of one kind, ready to insert: known nodes only, one entry per
 * moment, and ending at the value the node itself has. A file can hold one
 * without the other (nodes.csv picked alone), and then the percent on screen is
 * believed and dated to the node's last edit.
 */
function cleanHistory<T extends { id: string; node_id: string; changed_at: string }>(
  raw: T[],
  nodes: DbNode[],
  read: (r: T) => T,
  valueOf: (r: T) => unknown,
  start: unknown,
  current: (n: DbNode) => T,
): T[] {
  const byNode = new Map<string, Map<string, T>>(nodes.map((n) => [n.id, new Map()]));
  for (const r of raw) {
    const at = r && cleanInstant(r.changed_at);
    // An entry without a moment does not say anything about when.
    if (at) byNode.get(str(r.node_id))?.set(at, { ...read(r), id: str(r.id), node_id: str(r.node_id), changed_at: at });
  }
  return withOwnIds(
    nodes.flatMap((n) => {
      const rows = [...byNode.get(n.id)!.values()].sort((a, b) => (a.changed_at < b.changed_at ? -1 : 1));
      const last = rows.at(-1);
      const now = current(n);
      if (valueOf(now) !== (last ? valueOf(last) : start)) rows.push({ ...now, id: "", node_id: n.id, changed_at: momentAfter(last?.changed_at, n.updated_at) });
      return rows;
    }),
  );
}

/**
 * Replaces the whole database with the contents of a backup, atomically: on
 * any error nothing is written, so a half-restored file can never be what the
 * user is left with. Rows are re-normalised on the way in because a backup may
 * have been edited by hand between export and restore.
 */
export async function replaceAll(db: SqlDriver, data: BackupData): Promise<void> {
  const ordered = orderNodesForInsert(
    data.nodes
      .filter((n) => n && typeof n === "object" && str((n as DbNode).id) !== "")
      .map((n) => {
        const created_at = cleanInstant(n.created_at) ?? cleanInstant(n.updated_at) ?? nowIso();
        return {
          id: str(n.id),
          parent_id: strOrNull(n.parent_id),
          name: str(n.name, "(unnamed)"),
          depth: 0, // recomputed below from the parent chain
          sort_order: cleanWhole(n.sort_order),
          est_effort: cleanAmount(n.est_effort),
          pct_complete: clampPct(numOr(n.pct_complete, 0)),
          deadline: cleanDay(n.deadline),
          planned_start: cleanDay(n.planned_start),
          status: n.status === "blocked" ? "blocked" : null,
          priority: clampPriority(numOrNull(n.priority)),
          note: strOrNull([strOrNull(n.note), unread("Deadline", n.deadline), unread("Planned start", n.planned_start)].filter(Boolean).join("\n")),
          created_at,
          updated_at: cleanInstant(n.updated_at) ?? created_at,
          weight: cleanAmount(n.weight) ?? 1,
          rollup_mode: ROLLUP_MODES.includes(n.rollup_mode as RollupMode) ? (n.rollup_mode as RollupMode) : null,
          unit: strOrNull(n.unit),
          hours_per_unit: cleanAmount(n.hours_per_unit),
          weekly_target_hours: cleanAmount(n.weekly_target_hours),
          color: strOrNull(n.color),
        } satisfies DbNode;
      }),
  );
  // Depth is derived, not trusted: the tree view orders by it, so a stale
  // value from a hand-edited file would draw the tree wrong.
  const depths = new Map<string, number>();
  for (const n of ordered) {
    const d = n.parent_id ? (depths.get(n.parent_id) ?? 0) + 1 : 0;
    depths.set(n.id, d);
    n.depth = d;
    if (d > 0) n.unit = n.hours_per_unit = n.weekly_target_hours = n.color = null; // projects only
  }

  const sessions = withOwnIds(
    data.sessions
      .filter((s) => s && typeof s === "object")
      .map((s) => cleanSession({ ...s, tz_offset: s.tz_offset ?? null }, "imported"))
      .map((s) => (s.node_id && !depths.has(s.node_id) ? { ...s, node_id: null } : s)),
  );
  const pct = cleanHistory(data.pct_history, ordered, (r) => ({ ...r, pct: clampPct(numOr(r.pct, 0)) }), (r) => r.pct, 0, (n) => ({ id: "", node_id: n.id, pct: n.pct_complete, changed_at: "" }));
  const status = cleanHistory(
    data.status_history,
    ordered,
    (r): StatusHistory => ({ ...r, status: r.status === "blocked" ? "blocked" : null, note: strOrNull(r.note) }),
    (r) => r.status,
    null,
    (n) => ({ id: "", node_id: n.id, status: n.status, changed_at: "", note: null }),
  );
  const checklist = withOwnIds(
    data.checklist
      .filter((r) => r && depths.has(str(r.node_id)))
      .map((r) => ({
        id: str(r.id),
        node_id: str(r.node_id),
        label: str(r.label),
        done: Boolean(r.done),
        sort_order: cleanWhole(r.sort_order),
        created_at: cleanInstant(r.created_at) ?? nowIso(),
      })),
  );

  await db.transaction(async (tx) => {
    // Children first so the foreign keys hold at every point in between.
    for (const t of ["sessions", "pct_history", "status_history", "checklist_items", "nodes"]) {
      await tx.execute(`DELETE FROM ${t}`);
    }
    for (const n of ordered) await tx.execute(NODE_INSERT_SQL, nodeValues(n));
    for (const s of sessions) await tx.execute(SESSION_INSERT_SQL, sessionValues(s));
    for (const r of pct) await tx.execute(PCT_INSERT_SQL, pctValues(r));
    for (const r of status) await tx.execute(STATUS_INSERT_SQL, statusValues(r));
    for (const r of checklist) await tx.execute(CHECKLIST_INSERT_SQL, checklistValues(r));
    // A file with no settings section (the CSV mirror) has nothing to say
    // about them, so the ones already here are kept rather than reset — which
    // is what the restore dialog promises. Where the database lives belongs to
    // this install, not to the backup, so it survives either way.
    const entries = Object.entries(data.settings).filter(([k]) => k !== "storage_path");
    if (entries.length) await tx.execute("DELETE FROM settings WHERE key <> 'storage_path'");
    for (const [key, value] of entries) {
      await tx.execute("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [
        key,
        JSON.stringify(value),
      ]);
    }
  });
}

/* ------------------------------------------------------------- merge from CSV */

/**
 * Update the nodes whose id is known and create the rest, in one transaction. A
 * blank cell says nothing, so it leaves the stored value alone. A percent is
 * written through the history like any other change.
 */
export async function mergeNodes(db: SqlDriver, rows: ImportedNodeRow[]): Promise<{ created: number; updated: number }> {
  const all = await listNodes(db);
  const existing = new Map(all.map((n) => [n.id, n]));
  const lastPct = new Map((await listPctHistory(db)).map((h) => [h.node_id, h.changed_at]));
  const depthOf = new Map(all.map((n) => [n.id, n.depth]));
  const nextSort = new Map<string | null, number>();
  for (const n of all) nextSort.set(n.parent_id, Math.max(nextSort.get(n.parent_id) ?? 0, n.sort_order + 1));

  // Parents before children, wherever they stand in the file.
  const known = new Set(existing.keys());
  const ordered: (ImportedNodeRow & { id: string })[] = [];
  let pending = rows;
  while (pending.length) {
    const wait: ImportedNodeRow[] = [];
    for (const r of pending) {
      if (r.parent_id && !known.has(r.parent_id)) {
        wait.push(r);
        continue;
      }
      const id = r.id ?? uid();
      known.add(id);
      ordered.push({ ...r, id });
    }
    if (wait.length === pending.length) throw new Error(`${wait.length} row(s) reference a parent_id that does not exist`);
    pending = wait;
  }

  let updated = 0;
  const made = new Set<string>();
  const ts = nowIso();
  await db.transaction(async (tx) => {
    for (const r of ordered) {
      const old = existing.get(r.id);
      const pct = r.pct_complete === null ? null : clampPct(r.pct_complete);
      // Whether it is a project is for the database to say, once it is in there.
      const isProject = old ? old.parent_id === null : !r.parent_id;
      const values: Partial<DbNode> = {
        name: r.name,
        est_effort: r.est_effort,
        deadline: r.deadline,
        planned_start: r.planned_start,
        priority: r.priority,
        note: r.note,
        weight: r.weight ?? undefined,
        rollup_mode: r.rollup_mode,
        ...(isProject && { unit: r.unit, hours_per_unit: r.hours_per_unit, weekly_target_hours: r.weekly_target_hours, color: r.color }),
      };
      if (old || made.has(r.id)) {
        const given = Object.entries(values).filter(([, v]) => v !== null && v !== undefined);
        await tx.execute(`UPDATE nodes SET ${given.map(([k]) => `${k} = ?`).join(", ")}, updated_at = ? WHERE id = ?`, [...given.map(([, v]) => v), ts, r.id]);
        if (old) updated++;
      } else {
        const depth = r.parent_id ? (depthOf.get(r.parent_id) ?? 0) + 1 : 0;
        const sort = cleanWhole(r.sort_order ?? nextSort.get(r.parent_id));
        depthOf.set(r.id, depth);
        nextSort.set(r.parent_id, Math.max(nextSort.get(r.parent_id) ?? 0, sort + 1));
        await tx.execute(
          NODE_INSERT_SQL,
          nodeValues({
            ...values,
            id: r.id,
            parent_id: r.parent_id,
            depth,
            sort_order: sort,
            pct_complete: 0,
            created_at: ts,
            updated_at: ts,
            weight: r.weight ?? 1,
            unit: isProject ? (r.unit ?? "hours") : null,
            color: isProject ? (r.color ?? nextSubjectColor(made.size)) : null,
          }),
        );
        made.add(r.id);
      }
      if (pct !== null && pct !== (old?.pct_complete ?? 0)) {
        await tx.execute(PCT_INSERT_SQL, pctValues({ id: uid(), node_id: r.id, pct, changed_at: momentAfter(lastPct.get(r.id), ts) }));
      }
    }
  });
  return { created: made.size, updated };
}
