import { describe, expect, it } from "vitest";
import type { DbNode } from "../types";
import { computeRollup } from "../lib/rollup";
import { focusItems, headStartDays, NO_DEADLINE_DAYS, sortFocus, spareDays, upNext } from "../lib/focus";

const TODAY = new Date(2026, 9, 4); // 2026-10-04 local

function node(p: Partial<DbNode> & { id: string; name: string }): DbNode {
  return {
    parent_id: null,
    depth: 0,
    sort_order: 0,
    est_effort: null,
    pct_complete: 0,
    deadline: null,
    planned_start: null,
    status: null,
    priority: null,
    note: null,
    created_at: "2026-09-01T00:00:00.000Z",
    updated_at: "2026-09-01T00:00:00.000Z",
    weight: 1,
    rollup_mode: null,
    unit: p.parent_id ? null : "hours",
    hours_per_unit: null,
    weekly_target_hours: null,
    color: null,
    ...p,
  };
}

const ctxOf = (nodes: DbNode[], dailyTargetHours = 4) => ({ nodes, rollup: computeRollup(nodes), dailyTargetHours, today: TODAY });
const ids = (nodes: DbNode[]) => focusItems(ctxOf(nodes)).map((i) => i.node.id);

describe("which nodes the Focus list shows", () => {
  const calc = node({ id: "calc", name: "Calculus" });
  const ch1 = node({ id: "ch1", name: "Chapter 1", parent_id: "calc", depth: 1, priority: 40 });
  const partA = node({ id: "a", name: "Part A", parent_id: "ch1", depth: 2, priority: 40, est_effort: 2 });
  const partB = node({ id: "b", name: "Part B", parent_id: "ch1", depth: 2, sort_order: 1, est_effort: 2 });

  it("shows only the deepest marked node", () => {
    expect(ids([calc, ch1, partA, partB])).toEqual(["a"]);
  });

  it("brings the parent back once the deeper one is finished", () => {
    expect(ids([calc, ch1, { ...partA, pct_complete: 100 }, partB])).toEqual(["ch1"]);
  });

  it("drops everything once the marked group is finished", () => {
    expect(ids([calc, ch1, { ...partA, pct_complete: 100 }, { ...partB, pct_complete: 100 }])).toEqual([]);
  });

  it("counts a deadline alone as marked", () => {
    expect(ids([calc, { ...ch1, priority: null }, { ...partA, priority: null }, { ...partB, deadline: "2026-10-10" }])).toEqual(["b"]);
  });

  it("shows nothing when nothing is marked", () => {
    expect(ids([calc, { ...ch1, priority: null }, { ...partA, priority: null }, partB])).toEqual([]);
  });

  it("inherits priority and deadline from above and names the project", () => {
    const items = focusItems(ctxOf([calc, { ...ch1, deadline: "2026-10-07" }, { ...partA, priority: null, deadline: null, status: "blocked" }, { ...partB, deadline: "2026-10-09" }]));
    const b = items.find((i) => i.node.id === "b")!;
    expect(b.priority).toBe(40);
    expect(b.priorityInherited).toBe(true);
    expect(b.deadline).toBe("2026-10-09");
    expect(b.deadlineInherited).toBe(false);
    expect(b.subject.id).toBe("calc");
    expect(b.ancestors.map((a) => a.id)).toEqual(["calc", "ch1"]);
  });
});

describe("spare days", () => {
  it("takes the work left off the days left, today included", () => {
    expect(spareDays(3, 2)).toBe(2);
    expect(spareDays(0, 0)).toBe(1);
  });

  it("stops at 0 for work that no longer fits and puts overdue just before it", () => {
    expect(spareDays(1, 9)).toBe(0);
    expect(spareDays(-1, 0.1)).toBe(-1);
    expect(spareDays(-30, 9)).toBe(-1);
  });

  it("treats no deadline as two weeks out", () => {
    expect(spareDays(null, 3)).toBe(NO_DEADLINE_DAYS);
  });

  it("gives each priority level a head start, and none to an unset one", () => {
    expect([null, 10, 20, 30, 40, 50].map(headStartDays)).toEqual([0, 1, 2, 3, 7, 14]);
    expect(headStartDays(35)).toBe(3); // between two levels reads as the lower one
  });

  it("flags a deadline that has no estimate to work from", () => {
    const nodes = [node({ id: "s", name: "S" }), node({ id: "t", name: "T", parent_id: "s", depth: 1, deadline: "2026-10-11" })];
    const [t] = focusItems(ctxOf(nodes));
    expect(t.noEstimate).toBe(true);
    expect(t.workDays).toBe(0);
    expect(t.spare).toBe(8);
  });

  it("converts units to hours through the project", () => {
    const nodes = [
      node({ id: "s", name: "Reading", unit: "pages", hours_per_unit: 0.1 }),
      node({ id: "t", name: "Book", parent_id: "s", depth: 1, est_effort: 80, deadline: "2026-10-05" }),
    ];
    const [t] = focusItems(ctxOf(nodes));
    // 80 pages × 0.1h = 8h = two days at 4h/day, and there are exactly two left
    expect(t.workDays).toBe(2);
    expect(t.spare).toBe(0);
  });
});

describe("ordering", () => {
  const s = node({ id: "s", name: "S" });
  const urgentFar = node({ id: "uf", name: "Urgent far", parent_id: "s", depth: 1, priority: 40, deadline: "2026-11-30" });
  const lowSoon = node({ id: "ls", name: "Low soon", parent_id: "s", depth: 1, sort_order: 1, priority: 10, deadline: "2026-10-04" });
  const highMid = node({ id: "hm", name: "High mid", parent_id: "s", depth: 1, sort_order: 2, priority: 30, deadline: "2026-10-08" });
  const blocked = node({ id: "bl", name: "Blocked", parent_id: "s", depth: 1, sort_order: 3, priority: 50, deadline: "2026-10-04", status: "blocked" });
  const items = focusItems(ctxOf([s, urgentFar, lowSoon, highMid, blocked]));

  it("sorts by priority, then deadline, blocked last", () => {
    expect(sortFocus(items, "priority").map((i) => i.node.id)).toEqual(["uf", "hm", "ls", "bl"]);
  });

  it("sorts by deadline, blocked last", () => {
    expect(sortFocus(items, "due").map((i) => i.node.id)).toEqual(["ls", "hm", "uf", "bl"]);
  });

  it("combines the spare days with the head start", () => {
    // ls: 1 − 1 = 0 · hm: 5 − 3 = 2 · uf: 58 − 7 = 51
    expect(sortFocus(items, "combined").map((i) => i.node.id)).toEqual(["ls", "hm", "uf", "bl"]);
  });

  it("leaves blocked work out of Up next", () => {
    expect(upNext(ctxOf([s, urgentFar, lowSoon, highMid, blocked]), 2).map((i) => i.node.id)).toEqual(["ls", "hm"]);
  });

  const order = (...tasks: Partial<DbNode>[]) =>
    sortFocus(focusItems(ctxOf([s, ...tasks.map((t, i) => node({ id: `t${i}`, name: `T${i}`, parent_id: "s", depth: 1, sort_order: i, ...t }))])), "combined").map((i) => i.node.name);

  it("never moves a task up for having no estimate", () => {
    expect(
      order(
        { name: "Due in 12 days, no estimate", priority: 30, deadline: "2026-10-16" },
        { name: "Due tomorrow", priority: 30, deadline: "2026-10-05", est_effort: 4, pct_complete: 67 },
      ),
    ).toEqual(["Due tomorrow", "Due in 12 days, no estimate"]);
    for (const est_effort of [0.5, 4, 40]) {
      const [first] = order({ name: "Estimated", deadline: "2026-10-10", est_effort }, { name: "Not", deadline: "2026-10-10" });
      expect(first).toBe("Estimated");
    }
  });

  it("does not let small work due soon sink below big work due later", () => {
    expect(order({ name: "Big, 15 days", deadline: "2026-10-19", est_effort: 5 }, { name: "Small, 3 days", deadline: "2026-10-07", est_effort: 0.8 })).toEqual(["Small, 3 days", "Big, 15 days"]);
  });

  it("starts big work before a slightly earlier small one when it has less room", () => {
    expect(order({ name: "Small, 4 days", deadline: "2026-10-08", est_effort: 1 }, { name: "Big, 6 days", deadline: "2026-10-10", est_effort: 24 })).toEqual(["Big, 6 days", "Small, 4 days"]);
  });

  it("ranks an emergency with no date like something due now", () => {
    expect(order({ name: "Tomorrow", deadline: "2026-10-05" }, { name: "Emergency", priority: 50 })).toEqual(["Emergency", "Tomorrow"]);
  });
});
