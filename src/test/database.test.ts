import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { beforeUpgradePath } from "../db";
import type { FileStore } from "../db/idb";
import { SqlJsDriver } from "../db/sqljs";
import { CURRENT_SCHEMA_VERSION, MIGRATIONS, migrate } from "../db/migrations";
import * as repo from "../db/repo";
import { backupFromCsv, type BackupData } from "../lib/backup";
import { cleanDay, cleanInstant, momentAfter } from "../lib/clean";
import { nodesCsv, parseNodesCsv } from "../lib/csv";
import { pctAsOf, reworkRate } from "../lib/stats";
import type { DbNode, SessionMode } from "../types";
import { useApp } from "../store/app";
import { useTimer } from "../store/timer";

const app = () => useApp.getState();
const fresh = async () => {
  const db = await SqlJsDriver.openMemory();
  await migrate(db);
  return db;
};
const tick = () => new Promise((r) => setTimeout(r, 3));
const worked = { cycle_id: null, mode: "single" as SessionMode, planned_seconds: 60, actual_seconds: 60, ended_reason: "completed" as const, note: null };

/** What must hold after any write: the value on a node is the last entry of its history. */
async function expectInStep(db: SqlJsDriver) {
  const rows = await db.select<{ name: string }>(`SELECT name FROM nodes n WHERE
    pct_complete IS NOT COALESCE((SELECT pct FROM pct_history WHERE node_id = n.id ORDER BY changed_at DESC LIMIT 1), 0)
    OR status IS NOT (SELECT status FROM status_history WHERE node_id = n.id ORDER BY changed_at DESC LIMIT 1)`);
  expect(rows).toEqual([]);
  expect(await db.select("PRAGMA foreign_key_check")).toEqual([]);
}

// SQLite is loaded once, the way Node does it, before a window is faked below.
beforeAll(async () => void (await SqlJsDriver.openMemory()));

let db: SqlJsDriver;
beforeEach(async () => {
  vi.stubGlobal("document", { documentElement: { classList: { toggle() {} }, dataset: {} } });
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false, addEventListener() {} }) });
  db = await fresh();
  useApp.setState({ db, undoStack: [], toasts: [], phase: "ready", selectedNodeId: null });
  await app().reload();
});
const project = async () => {
  const p = await app().addSubject("P");
  return { p, t: await app().addChild(p.id, "T") };
};
const node = (id: string) => app().nodes.find((n) => n.id === id);

describe("rules the database keeps by itself", () => {
  it("refuses what the app should never write", async () => {
    const { p, t } = await project();
    await repo.setPct(db, t.id, 10, "2026-01-01T00:00:00.000Z");
    const s = (id: string, planned: number, from: string, to: string) =>
      `INSERT INTO sessions (id, mode, planned_seconds, actual_seconds, started_at, ended_at, ended_reason) VALUES (${id}, 'single', ${planned}, 1, '${from}', '${to}', 'completed')`;
    const [a, b] = ["2026-01-01T10:00:00.000Z", "2026-01-01T11:00:00.000Z"];
    const refused = [
      s("NULL", 1, a, b),
      s("'x'", -500, a, b),
      s("'x'", 1, b, a),
      s("'x'", 1, "yesterday", b),
      s("'x'", 1, "2026-01-01 10:00", b),
      `INSERT INTO pct_history VALUES ('x', '${t.id}', 20, '2026-01-01T00:00:00.000Z')`,
      `INSERT INTO pct_history VALUES ('x', '${t.id}', 900, '2026-01-02T00:00:00.000Z')`,
      `INSERT INTO pct_history VALUES ('x', 'nobody', 9, '2026-01-02T00:00:00.000Z')`,
      `UPDATE nodes SET deadline = '31/12/2026' WHERE id = '${t.id}'`,
      `UPDATE nodes SET deadline = '2026-02-31' WHERE id = '${t.id}'`,
      `UPDATE nodes SET est_effort = -5 WHERE id = '${t.id}'`,
      `UPDATE nodes SET est_effort = 'lots' WHERE id = '${t.id}'`,
      `UPDATE nodes SET color = '#ff0000' WHERE id = '${t.id}'`,
      `UPDATE nodes SET parent_id = id WHERE id = '${p.id}'`,
      `UPDATE nodes SET depth = 3 WHERE id = '${p.id}'`,
    ];
    for (const sql of refused) await expect(db.execute(sql), sql).rejects.toThrow(/constraint|cannot store/);
    await db.execute(s("'fine'", 1, a, b));
  });

  it("sets the percent and the status from the history, whoever writes the history", async () => {
    const { t } = await project();
    const at = (d: number) => `2026-01-0${d}T00:00:00.000Z`;
    const pct = async () => (await repo.getNode(db, t.id))!.pct_complete;
    await db.execute("INSERT INTO pct_history VALUES ('b', ?, 60, ?)", [t.id, at(5)]);
    expect(await pct()).toBe(60);
    await db.execute("INSERT INTO pct_history VALUES ('a', ?, 30, ?)", [t.id, at(2)]); // learned later, true earlier
    expect(await pct()).toBe(60);
    await db.execute("UPDATE pct_history SET pct = 65 WHERE id = 'b'");
    expect(await pct()).toBe(65);
    await db.execute("DELETE FROM pct_history WHERE id = 'b'");
    expect(await pct()).toBe(30);
    await db.execute("DELETE FROM pct_history");
    expect(await pct()).toBe(0);
  });

  it("stays in step through every operation the app has", async () => {
    const { p, t } = await project();
    const u = await app().addNear(t.id, "U");
    for (const step of [
      () => app().setPct(t.id, 40),
      () => app().setPct(t.id, 80),
      () => app().setNodeStatus(t.id, "blocked", "waiting"),
      () => app().addChecklistItem(u.id, "one"),
      () => app().addChecklistItem(u.id, "two"),
      () => app().toggleChecklistItem(app().checklist[0].id),
      () => app().deleteChecklistItem(app().checklist[1].id),
      () => app().undo(),
      () => app().duplicateNode(p.id),
      () => app().moveNode(t.id, null, 0),
      () => app().moveNode(t.id, u.id, 0),
      () => app().deleteNode(u.id),
      () => app().undo(),
      () => app().importNodes(parseNodesCsv(`id,parent_id,name,pct_complete\n${t.id},,T,55\nnew,${p.id},N,20\n`)),
      async () => void (await app().restoreBackup(await app().buildBackup())),
    ]) {
      await step();
      await expectInStep(db);
      await tick();
    }
    expect(node(t.id)!.pct_complete).toBe(55);
  });

  it("a clock that was set back cannot hide the newest percent", async () => {
    const { t } = await project();
    await repo.setPct(db, t.id, 20, new Date(Date.now() + 3600_000).toISOString());
    await repo.setPct(db, t.id, 70);
    expect((await repo.getNode(db, t.id))!.pct_complete).toBe(70);
    expect(momentAfter("2026-12-31T23:59:59.999Z", "2026-12-01T00:00:00.000Z")).toBe("2027-01-01T00:00:00.000Z");
  });
});

describe("undo", () => {
  it("of an unblock brings back since when and why", async () => {
    const { t } = await project();
    await repo.setStatus(db, t.id, "blocked", "waiting for the library", "2026-12-01T09:00:00.000Z");
    await app().reload();
    await app().setNodeStatus(t.id, null);
    await app().undo();
    expect(node(t.id)!.status).toBe("blocked");
    expect(app().statusHistory).toMatchObject([{ status: "blocked", note: "waiting for the library", changed_at: "2026-12-01T09:00:00.000Z" }]);
  });

  it("of a slip leaves no setback behind", async () => {
    const { t } = await project();
    await app().setPct(t.id, 40);
    await app().setPct(t.id, 90);
    await app().undo();
    expect(node(t.id)!.pct_complete).toBe(40);
    expect(app().history.map((h) => h.pct)).toEqual([40]);
    expect(reworkRate(app().nodes, app().history)[0]).toMatchObject({ moves: 1, backwards: 0 });
  });

  it("of a percent does not erase what was written after it", async () => {
    const { t } = await project();
    await app().setPct(t.id, 20);
    await app().setPct(t.id, 50);
    await repo.setPct(db, t.id, 60); // not on the undo stack, like a checklist
    await app().undo();
    expect(node(t.id)!.pct_complete).toBe(20);
    expect(app().history.map((h) => h.pct)).toEqual([20, 50, 60, 20]);
  });

  it("of two deletes works in either order", async () => {
    const { p, t } = await project();
    await app().deleteNode(t.id);
    const undoTask = app().toasts.at(-1)!.action!.run;
    await app().deleteNode(p.id);
    undoTask(); // the task's toast is still there, but its project is gone
    await vi.waitFor(() => expect(app().toasts.at(-1)!.message).toMatch(/has been deleted too/));
    await app().undo();
    await app().undo();
    expect(app().nodes.map((n) => n.name)).toEqual(["P", "T"]);
  });

  it("of deleting a session does not invent its time zone", async () => {
    const s = await repo.insertSession(db, { ...worked, node_id: null, started_at: "2026-07-10T07:00:00.000Z", ended_at: "2026-07-10T08:00:00.000Z", tz_offset: null });
    expect(s.tz_offset).toBeNull();
    await app().reload();
    await app().deleteSession(s.id);
    await app().undo();
    expect(app().sessions[0]).toEqual(s);
  });
});

describe("what gets written", () => {
  it("a session's offset is the one of the day it happened", async () => {
    const zone = process.env.TZ;
    process.env.TZ = "Europe/Berlin";
    try {
      const at = (m: string) => repo.insertSession(db, { ...worked, node_id: null, started_at: `2026-${m}-10T07:00:00.000Z`, ended_at: `2026-${m}-10T08:00:00.000Z` });
      expect([(await at("07")).tz_offset, (await at("12")).tz_offset]).toEqual([120, 60]);
    } finally {
      process.env.TZ = zone;
    }
  });

  it("a copy of a blocked task is not blocked", async () => {
    const { t } = await project();
    await app().setNodeStatus(t.id, "blocked");
    await app().duplicateNode(t.id);
    expect(node(app().selectedNodeId!)).toMatchObject({ name: "T (copy)", status: null, pct_complete: 0 });
  });

  it("a task that becomes a project gets a colour", async () => {
    const { p, t } = await project();
    await app().moveNode(t.id, null, 1);
    expect(node(t.id)!.color).toMatch(/^#/);
    expect(node(t.id)!.color).not.toBe(node(p.id)!.color);
  });

  it("a finished countdown is saved before anyone answers which task it was", async () => {
    const { t } = await project();
    useTimer.setState({ nodeId: null, mode: "single", singleMinutes: 25, phase: "idle", tagPrompt: null, checkIn: null });
    useTimer.getState().start();
    useTimer.getState().pause();
    useTimer.setState({ elapsedBefore: 1500 });
    useTimer.getState().confirmAbort(true);
    // the pictures of the timer hold their ending back from here on, and not only once the question is open
    expect(useTimer.getState()).toMatchObject({ tagPrompt: null, tagSoon: true });
    await vi.waitFor(() => expect(useTimer.getState()).toMatchObject({ tagPrompt: { node_id: null }, tagSoon: false }));
    expect(app().sessions).toMatchObject([{ actual_seconds: 1500, node_id: null }]);
    useTimer.getState().resolveTagPrompt(t.id);
    await vi.waitFor(() => expect(useTimer.getState().checkIn).not.toBeNull());
    expect(app().sessions).toMatchObject([{ actual_seconds: 1500, node_id: t.id }]);
  });
});

describe("merging a CSV", () => {
  it("reads the dates spreadsheets write, and never guesses", () => {
    expect(["2026-12-31", "2026-12-31T00:00:00.000Z", "31.12.2026", "31/12/2026", "12/31/2026", "1.2.2026", "05/05/2026"].map(cleanDay)).toEqual([
      "2026-12-31", "2026-12-31", "2026-12-31", "2026-12-31", "2026-12-31", "2026-02-01", "2026-05-05",
    ]);
    expect(["03/04/2026", "2026-02-31", "31.02.2026", "soon", "", 46022, null].map(cleanDay)).toEqual(Array(7).fill(null));
    expect(["2026-12-22T10:00:00Z", "2026-12-22T11:00:00+01:00", "01/12/2026", "garbage"].map(cleanInstant)).toEqual(["2026-12-22T10:00:00.000Z", "2026-12-22T10:00:00.000Z", null, null]);
  });

  it("leaves out what it cannot read and says so", async () => {
    const rows = parseNodesCsv("name,deadline,est_effort,weight\nX,soon,-5,2\nY,31.12.2026,3,\n");
    expect(rows.map((r) => r.unreadable)).toEqual([['est effort "-5"', 'deadline "soon"'], []]);
    await app().importNodes(rows);
    expect(app().nodes).toMatchObject([
      { name: "X", deadline: null, est_effort: null, weight: 2 },
      { name: "Y", deadline: "2026-12-31", est_effort: 3, weight: 1 },
    ]);
  });

  it("does not give a task the fields of a project", async () => {
    const { t } = await project();
    await app().importNodes(parseNodesCsv(`id,name,color,unit\n${t.id},T2,#ff0000,pages\n`));
    expect(node(t.id)).toMatchObject({ name: "T2", color: null, unit: null });
  });
});

describe("restoring", () => {
  it("nodes.csv alone gives a history that agrees with the percent", async () => {
    const { t } = await project();
    await app().setPct(t.id, 40);
    await app().setNodeStatus(t.id, "blocked");
    await app().restoreBackup(backupFromCsv([{ name: "nodes.csv", text: nodesCsv(app().nodes) }], CURRENT_SCHEMA_VERSION));
    expect(node(t.id)).toMatchObject({ pct_complete: 40, status: "blocked" });
    expect(pctAsOf(app().nodes, app().history, new Date()).find((n) => n.id === t.id)!.pct_complete).toBe(40);
    await expectInStep(db);
  });

  it("copes with a file edited by hand, and says what really went in", async () => {
    const { p, t } = await project();
    await app().setPct(t.id, 70);
    const s = await repo.insertSession(db, { ...worked, node_id: t.id, started_at: "2026-12-02T10:00:00.000Z", ended_at: "2026-12-02T11:00:00.000Z" });
    const b = (await app().buildBackup()) as BackupData;
    b.sessions = [s, { ...s }, { ...s, id: "backwards", ended_at: "2026-12-01T00:00:00.000Z" }];
    b.pct_history = [{ id: "a", node_id: t.id, pct: 10, changed_at: "01/12/2026" }, { ...b.pct_history[0], id: "b" }, { ...b.pct_history[0], id: "b", pct: 70 }, { id: "c", node_id: "gone", pct: 5, changed_at: "2026-12-01T00:00:00.000Z" }];
    b.nodes = b.nodes.map((n) => (n.id === t.id ? { ...n, deadline: "end of term", color: "#fff", weight: -1 } : n));
    const counts = await app().restoreBackup(b);
    expect(counts).toMatchObject({ nodes: 2, sessions: 3, history: 1 });
    expect(node(t.id)).toMatchObject({ pct_complete: 70, deadline: null, note: "Deadline as it was written: end of term", color: null, weight: 1, parent_id: p.id });
    await expectInStep(db);
  });
});

/* ----------------------------------------------------- upgrading from version 6 */

const v6 = async (fill: (db: SqlJsDriver) => Promise<void>) => {
  const old = await SqlJsDriver.openMemory();
  for (const m of MIGRATIONS.filter((x) => x.version <= 6)) for (const s of m.statements) await old.execute(s);
  await old.execute("PRAGMA user_version = 6");
  await fill(old);
  return old;
};
const insert = (d: SqlJsDriver, table: string, row: Record<string, unknown>) =>
  d.execute(`INSERT INTO ${table} (${Object.keys(row).join(",")}) VALUES (${Object.keys(row).map(() => "?").join(",")})`, Object.values(row));
const TABLES = ["nodes", "pct_history", "status_history", "checklist_items", "sessions", "settings"];
const dump = async (d: SqlJsDriver) => Object.fromEntries(await Promise.all(TABLES.map(async (t) => [t, await d.select(`SELECT * FROM ${t} ORDER BY 1`)] as const)));

describe("upgrading from version 6", () => {
  it("changes nothing in data that was already right", async () => {
    let n = 0;
    const at = () => new Date(Date.UTC(2026, 0, 1) + ++n * 7_654_321).toISOString();
    const old = await v6(async (d) => {
      const base = (id: string, parent: string | null, depth: number): Partial<DbNode> => ({ id, parent_id: parent, name: `${id} "quoted" é`, depth, sort_order: n, est_effort: 2.5, deadline: "2026-12-31", planned_start: null, priority: 40, note: "a\nb", created_at: at(), updated_at: at(), weight: 1.5, rollup_mode: "weight" });
      for (let i = 0; i < 4; i++) {
        await insert(d, "nodes", { ...base(`p${i}`, null, 0), pct_complete: 0, unit: "pages", hours_per_unit: 0.1, weekly_target_hours: 6, color: "#0ea5e9" });
        for (let k = 0; k < 12; k++) {
          const id = `p${i}t${k}`;
          const values = Array.from({ length: k }, (_, x) => (x * 100) / 7 % 100);
          await insert(d, "nodes", { ...base(id, k > 5 ? `p${i}t${k - 5}` : `p${i}`, k > 10 ? 3 : k > 5 ? 2 : 1), pct_complete: values.at(-1) ?? 0, status: k === 3 ? "blocked" : null });
          for (const pct of values) await insert(d, "pct_history", { id: `${id}h${n}`, node_id: id, pct, changed_at: at() });
          if (k === 3) await insert(d, "status_history", { id: `${id}s`, node_id: id, status: "blocked", changed_at: at(), note: "why" });
          if (k === 4) await insert(d, "checklist_items", { id: `${id}c`, node_id: id, label: "x", done: k % 2, sort_order: k, created_at: at() });
          const start = at();
          await insert(d, "sessions", { id: `${id}w`, node_id: k % 4 ? id : null, cycle_id: k % 3 ? null : "c", mode: "cycle", planned_seconds: 1500, actual_seconds: 1234, started_at: start, ended_at: at(), ended_reason: "aborted_credited", note: null, source: "timer", tz_offset: k % 2 ? 60 : null });
        }
      }
      await insert(d, "settings", { key: "skin", value: '"rythme"' });
    });
    const before = await dump(old);
    expect(before.pct_history.length).toBeGreaterThan(200);
    expect(await migrate(old)).toBe(CURRENT_SCHEMA_VERSION);
    expect(await dump(old)).toEqual(before);
    await expectInStep(old);
  });

  it("keeps every millisecond exactly", async () => {
    const rows = Array.from({ length: 4000 }, (_, i) => new Date(Date.UTC(1999, 0, 1) + i * 251_234_567_1 + (i % 1000)).toISOString());
    const [{ bad }] = await db.select<{ bad: number }>(`SELECT COUNT(*) AS bad FROM json_each(?) WHERE value IS NOT strftime('%Y-%m-%dT%H:%M:%fZ', value)`, [JSON.stringify(rows)]);
    expect(bad).toBe(0);
  });

  it("gives a percent the history entry it was missing, and a lost branch its place", async () => {
    const t = "2026-12-01T10:00:00.000Z";
    const old = await v6(async (d) => {
      const base = { depth: 0, sort_order: 0, created_at: t, updated_at: t };
      await insert(d, "nodes", { ...base, id: "p", name: "P" });
      await insert(d, "nodes", { ...base, id: "a", parent_id: "p", name: "no history", depth: 9, pct_complete: 35, deadline: "31/12/2026", note: "mine", color: "#fff" });
      await insert(d, "nodes", { ...base, id: "b", parent_id: "p", name: "history behind", depth: 1, pct_complete: 80, status: "blocked" });
      await insert(d, "pct_history", { id: "h", node_id: "b", pct: 50, changed_at: "2026-12-05T10:00:00.000Z" });
      await d.execute("PRAGMA foreign_keys = OFF");
      await insert(d, "nodes", { ...base, id: "x", parent_id: "y", name: "circle 1", depth: 1 });
      await insert(d, "nodes", { ...base, id: "y", parent_id: "x", name: "circle 2", depth: 2 });
      await insert(d, "nodes", { ...base, id: "o", parent_id: "gone", name: "orphan", depth: 1, unit: "hours" });
      await d.execute("PRAGMA foreign_keys = ON");
    });
    await migrate(old);
    const byId = Object.fromEntries((await repo.listNodes(old)).map((n) => [n.id, n]));
    expect(byId.a).toMatchObject({ depth: 1, pct_complete: 35, deadline: null, note: "mine\nDeadline as it was written: 31/12/2026", color: null });
    expect(byId.b).toMatchObject({ pct_complete: 80, status: "blocked" });
    expect([byId.x, byId.y, byId.o].map((n) => [n.parent_id, n.depth])).toEqual([[null, 0], [null, 0], [null, 0]]);
    expect((await repo.listPctHistory(old)).map((h) => [h.node_id, h.pct, h.changed_at])).toEqual([["a", 35, t], ["b", 50, "2026-12-05T10:00:00.000Z"], ["b", 80, "2026-12-05T10:00:00.001Z"]]);
    await expectInStep(old);
  });

  it("opens whatever an older version could have stored", async () => {
    // A small fixed-seed generator, so a failure here can be repeated.
    let seed = Number(process.env.SEED ?? 7);
    const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const junk = [null, "", "soon", "31/12/2026", "2026-12-31", "2026-02-31", "2026-12-22T10:00:00Z", "2026-12-22T10:00:00.123Z", "2026-12-22T11:00:00+01:00", "now", "5", 0, 1, -3, 2.75, 1e300, 9e15, "9".repeat(30), new Uint8Array([1, 2, 255]), "null", "blocked", "equal", "a'b\"c\n"];
    const any = () => junk[rnd(junk.length)];
    const some = <T,>(...xs: T[]) => xs[rnd(xs.length)];
    let kept = 0;
    for (let round = 0; round < Number(process.env.ROUNDS ?? 60); round++) {
      const old = await v6(async (d) => {
        await d.execute("PRAGMA foreign_keys = OFF");
        const tryInsert = async (table: string, row: Record<string, unknown>) => {
          // what the old checks refused could not have been stored either
          await insert(d, table, row).then(() => kept++, () => {});
        };
        const ids = ["a", "b", "c", "d", "", null, "5"];
        const id = () => ids[rnd(ids.length)];
        for (let i = 0; i < 9; i++) {
          await tryInsert("nodes", { id: some(id(), `n${i}`), parent_id: some(null, id(), `n${rnd(9)}`), name: some("x", any()), depth: some(0, 1, any()), sort_order: some(0, any()), est_effort: any(), pct_complete: some(0, 30, 99.5, any()), deadline: any(), planned_start: any(), status: any(), priority: some(null, 10, 33.3, any()), note: any(), created_at: some("2026-01-01T00:00:00.000Z", any()), updated_at: some("2026-01-02T00:00:00.000Z", any()), weight: some(1, any()), rollup_mode: any(), unit: any(), hours_per_unit: any(), weekly_target_hours: any(), color: any() });
          await tryInsert("pct_history", { id: some(id(), `h${i}`), node_id: some(id(), `n${rnd(9)}`), pct: some(10, 50, any()), changed_at: some("2026-01-03T00:00:00.000Z", any()) });
          await tryInsert("status_history", { id: some(id(), `s${i}`), node_id: some(id(), `n${rnd(9)}`), status: any(), changed_at: any(), note: any() });
          await tryInsert("checklist_items", { id: some(id(), `c${i}`), node_id: some(id(), `n${rnd(9)}`), label: any(), done: any(), sort_order: any(), created_at: any() });
          await tryInsert("sessions", { id: some(id(), `w${i}`), node_id: id(), cycle_id: any(), mode: "single", planned_seconds: any(), actual_seconds: any(), started_at: any(), ended_at: any(), ended_reason: "completed", note: any(), source: some("timer", any()), tz_offset: any() });
          await tryInsert("settings", { key: some(`k${i}`, any()), value: any() });
        }
        await d.execute("PRAGMA foreign_keys = ON");
      });
      const count = async (t: string) => (await old.select<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t}`))[0].n;
      const [nodes, sessions] = [await count("nodes"), await count("sessions")];
      await migrate(old);
      expect([await count("nodes"), await count("sessions")]).toEqual([nodes, sessions]); // no work and no hour is dropped
      expect(await old.select("PRAGMA integrity_check")).toEqual([{ integrity_check: "ok" }]);
      await expectInStep(old);
      // and what came out is a backup the app can restore without changing it again
      const all = await repo.readAll(old);
      const copy = await fresh();
      await repo.replaceAll(copy, all);
      const sorted = (d: BackupData) => ({ ...d, nodes: [...d.nodes].sort((x, y) => (x.id < y.id ? -1 : 1)), sessions: [...d.sessions].sort((x, y) => (x.id < y.id ? -1 : 1)), checklist: [...d.checklist].sort((x, y) => (x.id < y.id ? -1 : 1)), pct_history: [...d.pct_history].sort((x, y) => (x.id < y.id ? -1 : 1)), status_history: [...d.status_history].sort((x, y) => (x.id < y.id ? -1 : 1)), settings: 0 });
      expect(sorted(await repo.readAll(copy))).toEqual(sorted(all));
    }
    expect(kept).toBeGreaterThan(1500);
  });
});

/* ------------------------------------------------------------ two tabs, one file */

/** One stored file and any number of tabs on it, as the browser has it. */
function sharedFile() {
  let file: { bytes: Uint8Array | null; rev: number } = { bytes: null, rev: 0 };
  const tabs: ((rev: number) => void)[] = [];
  const tab = (hears = true): FileStore => {
    let me: ((rev: number) => void) | null = null;
    return {
      load: async () => ({ ...file }),
      save: async (bytes, rev) => {
        await tick();
        if (file.rev !== rev) return null;
        file = { bytes, rev: rev + 1 };
        for (const t of tabs) if (t !== me) t(file.rev);
        return file.rev;
      },
      onSavedElsewhere: (cb) => {
        me = cb;
        if (hears) tabs.push(cb);
      },
      keepEarlier: async () => {},
      close: () => {},
    };
  };
  return { tab, poke: (f: (x: typeof file) => typeof file) => (file = f(file)) };
}

describe("two tabs on the same data", () => {
  const openTab = async (store: FileStore) => {
    const d = await SqlJsDriver.openPersistent(store);
    await migrate(d);
    return d;
  };
  const names = async (d: SqlJsDriver) => (await repo.listNodes(d)).map((n) => n.name).sort();

  it("a tab takes in what the other one saved", async () => {
    const file = sharedFile();
    const a = await openTab(file.tab());
    await a.flush();
    const b = await openTab(file.tab());
    const heard = vi.fn();
    b.onChangedElsewhere = heard;
    await repo.createNode(a, { parent_id: null, name: "from A" });
    await a.flush();
    await vi.waitFor(() => expect(heard).toHaveBeenCalledWith(0));
    expect(await names(b)).toEqual(["from A"]);
  });

  it("both keep their work when they save at the same time, even if neither hears the other", async () => {
    const file = sharedFile();
    const a = await openTab(file.tab(false));
    await a.flush();
    const b = await openTab(file.tab(false));
    const pa = await repo.createNode(a, { parent_id: null, name: "from A" });
    const pb = await repo.createNode(b, { parent_id: null, name: "from B" });
    await repo.setPct(b, pb.id, 30);
    await Promise.all([a.flush(), b.flush()]);
    await repo.setPct(a, pa.id, 10);
    await a.flush();
    const c = await openTab(file.tab(false));
    expect(await names(c)).toEqual(["from A", "from B"]);
    expect((await repo.listPctHistory(c)).map((h) => h.pct).sort()).toEqual([10, 30]);
    await expectInStep(c);
  });

  it("says so when a change no longer fits, and keeps the rest", async () => {
    const file = sharedFile();
    const a = await openTab(file.tab(false));
    const p = await repo.createNode(a, { parent_id: null, name: "P" });
    await a.flush();
    const b = await openTab(file.tab(false));
    const lost = vi.fn();
    b.onChangedElsewhere = lost;
    await repo.deleteNode(a, p.id);
    await a.flush();
    await repo.createNode(b, { parent_id: p.id, name: "under a deleted project" });
    await repo.createNode(b, { parent_id: null, name: "Q" });
    await b.flush();
    expect(lost).toHaveBeenCalledWith(1);
    expect(await names(await openTab(file.tab(false)))).toEqual(["Q"]);
  });

  it("two tabs that upgrade the same old file do it once", async () => {
    const old = await v6((d) => insert(d, "nodes", { id: "p", name: "P", created_at: "2026-01-01T00:00:00.000Z", updated_at: "2026-01-01T00:00:00.000Z" }).then(() => {}));
    const file = sharedFile();
    file.poke(() => ({ bytes: old.exportBytes(), rev: 0 }));
    const [a, b] = await Promise.all([openTab(file.tab(false)), openTab(file.tab(false))]);
    const lost = vi.fn();
    a.onChangedElsewhere = b.onChangedElsewhere = lost;
    await repo.createNode(b, { parent_id: "p", name: "T" });
    await Promise.all([a.flush(), b.flush()]);
    expect(lost.mock.calls.flat()).toEqual([0]);
    expect(await names(await openTab(file.tab(false)))).toEqual(["P", "T"]);
  });

  it("stops saving, and says why, once a newer version has upgraded the file", async () => {
    const file = sharedFile();
    const a = await openTab(file.tab(false));
    await a.flush();
    const newer = await openTab(file.tab(false));
    await newer.execute(`PRAGMA user_version = ${CURRENT_SCHEMA_VERSION + 1}`);
    file.poke((f) => ({ bytes: newer.exportBytes(), rev: f.rev + 1 }));
    await repo.createNode(a, { parent_id: null, name: "from the old page" });
    await expect(a.flush()).rejects.toThrow(/newer StudyTracker/);
    await expect(a.flush()).rejects.toThrow(/newer StudyTracker/);
  });
});

describe("copy from before a desktop upgrade", () => {
  it("has its own name, so the daily clean-up never takes it for one of the seven", () => {
    const at = new Date("2026-12-22T18:05:09.123Z");
    expect(beforeUpgradePath("/home/a/StudyTracker/studytracker.db", 6, at)).toBe("/home/a/StudyTracker/backups/before-upgrade-from-v6-20261222-180509.db");
    expect(beforeUpgradePath("C:\\Users\\a\\StudyTracker\\studytracker.db", 6, at)).toBe(
      "C:\\Users\\a\\StudyTracker\\backups\\before-upgrade-from-v6-20261222-180509.db",
    );
  });
});
