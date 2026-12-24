import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Days } from "../components/inbox/Days";
import { SqlJsDriver } from "../db/sqljs";
import { migrate } from "../db/migrations";
import * as repo from "../db/repo";
import { dayAxis, guesses, openDays, placeDay, runs, type Block } from "../lib/days";
import { textWidth } from "../lib/dueLine";
import { useApp } from "../store/app";
import type { DbNode, Session } from "../types";

vi.mock("../lib/resize", async (real) => ({ ...(await real<typeof import("../lib/resize")>()), useWidth: () => [{ current: null }, 980] }));

/** October 2026: the day of the month and the hour it began, how many minutes, and the task. */
let n = 0;
function at(day: number, hour: number, minutes: number, node_id: string | null = null, more: Partial<Session> = {}): Session {
  const start = new Date(2026, 9, day, 0, Math.round(hour * 60));
  return {
    id: `s${n++}`, node_id, cycle_id: null, mode: "single", planned_seconds: minutes * 60, actual_seconds: minutes * 60, started_at: start.toISOString(), ended_at: new Date(+start + minutes * 60_000).toISOString(),
    ended_reason: "completed", note: null, source: "timer", tz_offset: 0, ...more,
  };
}
const node = (id: string, parent_id: string | null = "p"): DbNode => ({
  id, parent_id, name: id, depth: parent_id ? 1 : 0, sort_order: 0, est_effort: 2, pct_complete: 0, deadline: null, planned_start: null, status: null, priority: null, note: null, created_at: "2026-09-01T08:00:00.000Z",
  updated_at: "2026-09-01T08:00:00.000Z", weight: 1, rollup_mode: null, unit: parent_id ? null : "hours", hours_per_unit: null, weekly_target_hours: null, color: "#6366f1",
});
const NODES = [node("p", null), ...["a", "b", "c", "d"].map((id) => node(id))];

describe("the days of the inbox", () => {
  it("shows a day with something to sort, all that was done on it, and no other day", () => {
    const days = openDays([at(6, 9, 60, "a"), at(7, 14, 50), at(7, 9, 60, "a"), at(5, 20, 25), at(7, 11, 0, "b")]);
    expect(days.map((d) => [d.date.getDate(), d.blocks.map((b) => [b.from, b.session.node_id])])).toEqual([[7, [[9, "a"], [14, null]]], [5, [[20, null]]]]);
  });

  it("goes from eight to ten in the evening, and further only for work that was done then", () => {
    expect(dayAxis(openDays([at(7, 9, 60)]))).toEqual({ from: 8, to: 22 });
    expect(dayAxis(openDays([at(7, 5.5, 60), at(8, 23.5, 90)]))).toEqual({ from: 4, to: 26 });
    expect(dayAxis(openDays([at(7, 22, 60 * 12)])).to).toBe(28);
  });

  it("asks once about the rounds of one cycle, and goes back in time", () => {
    const cycle = { cycle_id: "x", mode: "cycle" as const };
    const open = runs([at(6, 8, 10), at(7, 10, 25, null, cycle), at(7, 9.5, 25, null, cycle), at(7, 9, 25, "a", cycle), at(8, 9, 40)]);
    expect(open.map((r) => [r.sessions.length, r.seconds / 60])).toEqual([[1, 40], [2, 50], [1, 10]]);
    expect(open[1].sessions[0].started_at < open[1].sessions[1].started_at).toBe(true);
  });
});

describe("the answers it offers", () => {
  const ask = (gap: Session, others: Session[], next: string[] = []) =>
    guesses(runs([gap])[0], [gap, ...others], NODES, next.map((id) => ({ node: node(id), subject: NODES[0] }) as never)).map((g) => [g.node.id, g.why]);

  it("takes the tasks that were worked on closest to it, each once", () => {
    expect(ask(at(7, 14, 60), [at(7, 9, 60, "a"), at(6, 10, 60, "b"), at(8, 9, 60, "b"), at(7, 13, 45, "c"), at(7, 12, 45, "a"), at(4, 9, 60, "d")])).toEqual([["c", "just before"], ["a", "same day"], ["b", "the day after"]]);
  });

  it("counts an entry typed in by hand for its day and not for its time", () => {
    const hand = { source: "manual" as const };
    expect(ask(at(7, 9, 60), [at(7, 10, 60, "a", hand), at(7, 18, 60, "b"), at(6, 9, 60, "c")])).toEqual([["b", "same day"], ["a", "same day"], ["c", "the day before"]]);
  });

  it("fills up from Focus, and forgets what is longer ago than two weeks", () => {
    expect(ask(at(30, 9, 60), [at(7, 9, 60, "a"), at(27, 9, 60, "b")], ["b", "c", "d"])).toEqual([["b", "3 days before"], ["c", "next on Focus"], ["d", "next on Focus"]]);
    expect(ask(at(30, 9, 60), [])).toEqual([]);
  });
});

describe("the blocks of a day", () => {
  const AXIS = { from: 8, to: 22 };
  const W = 980; // 70 an hour
  const place = (sessions: Session[], words = (b: Block) => b.session.node_id ?? b.session.note ?? "") => placeDay(openDays([...sessions, at(7, 8, 0)])[0].blocks.filter((b) => b.to > b.from), AXIS, W, words);

  it("are as wide as they were long, and stay on the axis", () => {
    const { placed, lanes } = place([at(7, 9, 60, "a"), at(7, 12, 120), at(7, 21.5, 120, "b")]);
    expect(placed.map((p) => [p.x, p.w])).toEqual([[70, 70], [280, 140], [945, 35]]);
    expect(lanes).toBe(1);
  });

  it("stand under each other when they were at the same time, or too close to be told apart by a finger", () => {
    expect(place([at(7, 9, 60, "a"), at(7, 9.5, 60), at(7, 11, 60)]).placed.map((p) => p.lane)).toEqual([0, 1, 0]);
    expect(place([at(7, 9, 2), at(7, 9.1, 2)]).lanes).toBe(2);
  });

  it("have words that never touch, whatever the day", () => {
    const names = ["Valuation methods", "WACC and capital structure", "x", "Instrumental variables, second chapter"];
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let round = 0; round < 200; round++) {
      const day = Array.from({ length: 1 + Math.floor(rnd() * 9) }, () => at(7, 8 + rnd() * 13.9, 1 + rnd() * 150, rnd() < 0.5 ? null : `t${Math.floor(rnd() * 4)}`));
      const { placed } = place(day, (b) => names[b.session.node_id ? Number(b.session.node_id[1]) : 0]);
      for (const p of placed) {
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x + p.w).toBeLessThanOrEqual(W + 0.01);
        for (const q of placed) {
          if (q === p || q.lane !== p.lane) continue;
          expect(p.x + p.w <= q.x + 0.51 || q.x + q.w <= p.x + 0.51).toBe(true);
          if (!p.label || !q.label || p.label.x > q.label.x) continue;
          expect(p.label.x + Math.min(p.label.room, textWidth(p.label.text, 12))).toBeLessThan(q.label.x);
        }
        if (p.label) expect(p.label.x + p.label.room).toBeLessThanOrEqual(W + 0.01);
      }
    }
  });

  it("name a task or a cycle once when it goes on", () => {
    const cycle = { cycle_id: "x" };
    expect(place([at(7, 9, 25, null, cycle), at(7, 9.5, 25, null, cycle), at(7, 12, 25)], () => "2 rounds").placed.map((p) => p.label?.text)).toEqual(["2 rounds", undefined, "2 rounds"]);
    expect(place([at(7, 9, 25, "a"), at(7, 9.5, 25, "a"), at(7, 10, 25, "b"), at(7, 10.5, 25, "a")], (b) => `task ${b.session.node_id}`).placed.map((p) => p.label?.text)).toEqual(["task a", undefined, undefined, "task a"]);
  });
});

describe("sorting in the inbox", () => {
  const app = () => useApp.getState();
  let task: string;
  let ids: string[];

  beforeEach(async () => {
    const db = await SqlJsDriver.openMemory();
    await migrate(db);
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false, addEventListener: () => {} }) });
    vi.stubGlobal("document", { documentElement: { classList: { toggle: () => {} }, dataset: {} } });
    useApp.setState({ db, undoStack: [], toasts: [], selectedNodeId: null, expanded: new Set() });
    const project = (await repo.createNode(db, { parent_id: null, name: "Finance" })).id;
    task = (await repo.createNode(db, { parent_id: project, name: "Valuation", est_effort: 4 })).id;
    ids = (await repo.insertSessions(db, [at(7, 9, 50), at(7, 11, 30), at(7, 14, 60, task)])).map((s) => s.id);
    await app().reload();
  });
  afterEach(() => vi.unstubAllGlobals());
  const taskOf = (id: string) => app().sessions.find((s) => s.id === id)?.node_id;

  it("takes one step back for one answer, also where a session had a task before", async () => {
    await app().assignSessions([ids[0], ids[1]], task);
    expect(ids.map(taskOf)).toEqual([task, task, task]);
    await app().undo();
    expect(ids.map(taskOf)).toEqual([null, null, task]);
    await app().assignSessions([ids[2]], null);
    await app().undo();
    expect(taskOf(ids[2])).toBe(task);
  });

  it("brings back all that was deleted in one go", async () => {
    const before = [...app().sessions];
    await app().deleteSessions([ids[0], ids[1]]);
    expect(app().sessions).toHaveLength(1);
    await app().undo();
    expect(app().sessions).toEqual(before);
  });

  it("asks about the latest session, with the task of that day as an answer", () => {
    // drawn without a page, a view reads what the store began with
    const began = { ...useApp.getInitialState() };
    Object.assign(useApp.getInitialState(), app());
    const html = renderToStaticMarkup(createElement(Days));
    Object.assign(useApp.getInitialState(), began);
    expect(html).toContain("30 min");
    expect(html).toContain("What did you work on?");
    expect(html).toMatch(/Valuation.*same day, Finance/);
    expect(html.match(/class="days-gap"/g)).toHaveLength(2);
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html.match(/class="days-block"/g)).toHaveLength(1);
  });
});
