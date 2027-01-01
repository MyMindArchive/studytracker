import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DbNode, PctHistory, Session } from "../types";
import { SqlJsDriver } from "../db/sqljs";
import { migrate } from "../db/migrations";
import * as repo from "../db/repo";
import { aboutHours, dayPlan, firstTask, forecast, forecastLater, forecastWhy, studyDaysPerWeek } from "../lib/forecast";
import { computeRollup, rootTotals } from "../lib/rollup";
import { focusItems } from "../lib/focus";
import { behindProjects, byHours, byOutlook, outlookSummary } from "../lib/outlook";
import { velocity } from "../lib/stats";
import { useApp } from "../store/app";

const NOW = new Date(2026, 9, 14, 12); // Wed 14 Oct 2026, noon
const day = (ago: number, hour = 9) => new Date(2026, 9, 14 - ago, hour).toISOString();

/** A small study history: tasks with the hours that went in and what was said about them. */
function world(opts: { since?: string } = {}) {
  const nodes: DbNode[] = [];
  const sessions: Session[] = [];
  const history: PctHistory[] = [];
  const add = (id: string, parent: string | null, more: Partial<DbNode> = {}) => {
    const depth = parent ? nodes.find((n) => n.id === parent)!.depth + 1 : 0;
    nodes.push({
      id, parent_id: parent, name: id, depth, sort_order: nodes.length, est_effort: null, pct_complete: 0, deadline: null, planned_start: null, status: null, priority: null, note: null,
      created_at: day(300), updated_at: day(300), weight: 1, rollup_mode: null, unit: parent ? null : "hours", hours_per_unit: null, weekly_target_hours: null, color: null, ...more,
    });
  };
  const log = (id: string | null, hours: number, ago: number, hour = 9) =>
    sessions.push({
      id: `s${sessions.length}`, node_id: id, cycle_id: null, mode: "single", planned_seconds: hours * 3600, actual_seconds: hours * 3600, started_at: day(ago, hour), ended_at: day(ago, hour),
      ended_reason: "completed", note: null, source: "timer", tz_offset: null,
    });
  const say = (id: string, pct: number, ago: number, hour = 20) => {
    nodes.find((n) => n.id === id)!.pct_complete = pct;
    history.push({ id: `h${history.length}`, node_id: id, pct, changed_at: day(ago, hour) });
  };
  /** finished in so many hours */
  const done = (id: string, parent: string, hours: number, ago = 50) => {
    add(id, parent);
    if (hours) log(id, hours, ago);
    say(id, 100, ago);
  };
  // a list of its own each time, as the store makes one: what belongs to a list is remembered with it
  const read = () => forecast({ nodes: [...nodes], sessions, history, estimatesSince: opts.since ?? "" });
  return { nodes, sessions, history, add, log, say, done, read, left: (id: string) => read().get(id)!.hoursLeft };
}

describe("hours left in a task", () => {
  it("says nothing when there is nothing to go by", () => {
    const w = world();
    w.add("p", null);
    w.add("a", "p");
    expect(w.read().get("a")).toMatchObject({ hoursLeft: null, unknown: 1, basis: null });
    expect(w.read().get("p")).toMatchObject({ hoursLeft: null, unknown: 1 });
  });

  it("goes by the finished tasks beside it", () => {
    const w = world();
    w.add("p", null);
    w.done("a", "p", 4);
    w.done("b", "p", 6);
    w.add("c", "p");
    expect(w.read().get("c")).toMatchObject({ basis: "siblings", samples: 2 });
    expect(w.left("c")).toBeCloseTo(5);
    w.say("c", 50, 1);
    expect(w.left("c")).toBeCloseTo(2.5);
  });

  it("lets the nearer history win, and a far one help where there is none", () => {
    const w = world();
    w.add("p", null);
    w.done("a", "p", 2);
    w.add("q", null);
    w.add("x", "q");
    expect(w.read().get("x")).toMatchObject({ basis: "all", hoursLeft: 2 });
    for (let i = 0; i < 5; i++) w.done(`b${i}`, "q", 8);
    expect(w.left("x")).toBeCloseTo((2 + 40) / 6);
  });

  it("counts a project once, however many tasks it has", () => {
    const w = world();
    w.add("p", null);
    for (let i = 0; i < 50; i++) w.done(`a${i}`, "p", 1);
    w.add("q", null);
    w.done("b", "q", 9);
    w.add("r", null);
    w.add("x", "r");
    expect(w.left("x")).toBeCloseTo(3); // between 1 and 9, not 1.2
  });

  it("learns from its own hours as it moves", () => {
    const w = world();
    w.add("p", null);
    w.done("a", "p", 4);
    w.add("b", "p");
    w.log("b", 6, 3);
    w.say("b", 50, 3);
    // 12h at its own speed, 4h as usual: its own counts far more
    expect(w.left("b")).toBeGreaterThan(4.5);
    expect(w.left("b")).toBeLessThan(6);
    expect(w.read().get("b")!.basis).toBe("own");
  });

  it("takes a skipped update for not known, not for no progress", () => {
    const w = world();
    w.add("p", null);
    w.done("a", "p", 5);
    w.add("b", "p");
    w.log("b", 3, 1);
    expect(w.left("b")).toBeCloseTo(2);
    w.log("b", 3, 0);
    // more than usual without a word: never used up, and never a jump to 11h a task
    expect(w.left("b")).toBeGreaterThan(0.5);
    expect(w.left("b")).toBeLessThan(2);
    expect(w.read().get("b")!.since).toBe(6);
    // and "still 25%" is a word
    w.say("b", 25, 0);
    expect(w.left("b")).toBeGreaterThan(8);
  });

  it("leaves out work that was done without the timer", () => {
    const w = world();
    w.add("p", null);
    w.done("a", "p", 5);
    for (const id of ["b", "c", "d"]) w.done(id, "p", 0);
    w.done("e", "p", 0.02); // a timer started by mistake
    w.add("x", "p");
    expect(w.left("x")).toBeCloseTo(5);
  });

  it("takes hours typed in after a task was ticked off, but not going over it again", () => {
    const w = world();
    w.add("p", null);
    w.add("a", "p");
    w.say("a", 100, 9);
    w.log("a", 5, 8);
    w.add("x", "p");
    expect(w.left("x")).toBeCloseTo(5);
    const v = world();
    v.add("p", null);
    v.done("a", "p", 5, 9);
    v.log("a", 3, 2);
    v.add("x", "p");
    expect(v.left("x")).toBeCloseTo(5);
  });

  it("makes no speed of the first few percent when there is nothing else to go by", () => {
    const w = world();
    w.add("p", null);
    w.add("x", "p");
    w.log("x", 3, 2);
    w.say("x", 5, 2);
    expect(w.left("x")).toBeNull();
    w.log("x", 3, 1);
    w.say("x", 30, 1);
    expect(w.left("x")).toBeGreaterThan(5);
    expect(w.left("x")).toBeLessThan(20);
  });

  it("measures the speed only from where the timer came in", () => {
    const w = world();
    w.add("p", null);
    w.add("a", "p");
    w.say("a", 50, 10); // half of it untimed
    w.log("a", 2, 5);
    w.say("a", 75, 5); // 2h for a quarter: 8h a task
    expect(w.left("a")).toBeCloseTo(2);
  });

  it("does not choke on a percent that went back", () => {
    const w = world();
    w.add("p", null);
    w.done("z", "p", 4);
    w.add("a", "p");
    w.say("a", 60, 9);
    w.log("a", 2, 5);
    w.say("a", 40, 5);
    expect(w.left("a")).toBeGreaterThan(0);
    expect(w.left("a")).toBeLessThanOrEqual(0.6 * 4);
  });
});

describe("estimates", () => {
  it("uses a typed one as it is, and corrects it by the finished ones", () => {
    const w = world();
    w.add("p", null);
    w.add("x", "p", { est_effort: 3 });
    expect(w.read().get("x")).toMatchObject({ hoursLeft: 3, basis: "estimate", samples: 0 });
    for (const id of ["a", "b", "c", "d"]) {
      w.done(id, "p", 4);
      w.nodes.find((n) => n.id === id)!.est_effort = 2;
    }
    expect(w.left("x")).toBeGreaterThan(4); // they took twice as long as said
    expect(w.left("x")).toBeLessThan(6);
  });

  it("does not take the 1 that the app used to fill in for an estimate", () => {
    const w = world({ since: day(100) });
    w.add("p", null);
    w.add("old", "p", { est_effort: 1 });
    w.add("typed", "p", { est_effort: 1, created_at: day(5) });
    expect(w.left("old")).toBeNull();
    expect(w.left("typed")).toBe(1);
    w.done("a", "p", 5);
    expect(w.left("old")).toBeCloseTo(5);
  });

  it("converts units, and ignores an estimate that cannot be converted", () => {
    const w = world();
    w.add("p", null, { unit: "pages", hours_per_unit: 0.1 });
    w.add("x", "p", { est_effort: 80 });
    expect(w.left("x")).toBeCloseTo(8);
    w.nodes[0].hours_per_unit = null;
    expect(w.left("x")).toBeNull();
  });
});

describe("a task and the tasks in it", () => {
  it("adds up what is in a group, whatever its percent says", () => {
    const w = world();
    w.add("p", null);
    w.add("c1", "p");
    w.add("c2", "p");
    for (const id of ["a", "b"]) w.done(id, "c1", 1);
    for (let i = 0; i < 8; i++) w.add(`t${i}`, "c2");
    const roll = computeRollup(w.nodes);
    expect(roll.get("p")!.pct).toBe(50);
    expect(w.left("p")).toBeCloseTo(8);
    expect(w.left("c1")).toBe(0);
  });

  it("does the same with estimates alone, where the percent used to decide", () => {
    const w = world();
    w.add("p", null, { deadline: "2026-10-20" });
    w.add("c1", "p");
    w.add("c2", "p");
    for (const id of ["a", "b"]) w.add(id, "c1", { est_effort: 1, pct_complete: 100 });
    for (let i = 0; i < 8; i++) w.add(`t${i}`, "c2", { est_effort: 1 });
    const rollup = computeRollup(w.nodes);
    expect(focusItems({ nodes: w.nodes, rollup, dailyTargetHours: 4, today: NOW })[0].workHours).toBe(8);
    expect(rootTotals(w.nodes, rollup).remainingHours).toBe(8);
  });

  it("compares a chapter that is not split with whole chapters, not with exercises", () => {
    const w = world();
    w.add("p", null);
    for (const c of ["c1", "c2"]) {
      w.add(c, "p");
      for (let i = 0; i < 10; i++) w.done(`${c}-${i}`, c, 2);
    }
    w.add("c3", "p");
    expect(w.left("c3")).toBeCloseTo(20);
    // once it is split, its exercises take over
    for (let i = 0; i < 6; i++) w.add(`c3-${i}`, "c3");
    expect(w.left("c3")).toBeCloseTo(12);
  });

  it("goes by the chapters of other projects before the exercises of its own", () => {
    const w = world();
    w.add("q", null);
    w.add("qc", "q");
    for (let i = 0; i < 5; i++) w.done(`q${i}`, "qc", 4);
    w.add("p", null);
    w.add("c1", "p");
    w.done("e1", "c1", 4);
    w.done("e2", "c1", 4);
    w.add("e3", "c1");
    w.add("c2", "p");
    expect(w.left("c2")).toBeCloseTo(20);
    expect(w.left("e3")).toBeCloseTo(4);
  });

  it("spreads time logged on the group over what moved in it", () => {
    const w = world();
    w.add("p", null);
    w.add("c", "p");
    for (const id of ["a", "b"]) w.add(id, "c");
    w.log("c", 6, 5);
    w.say("a", 100, 5);
    w.say("b", 100, 5);
    w.add("x", "c");
    expect(w.left("x")).toBeCloseTo(3);
  });

  it("puts a little time on the group on top of the tasks that were timed", () => {
    const w = world();
    w.add("p", null);
    w.add("c", "p");
    w.done("a", "c", 4);
    w.done("untimed", "c", 0);
    w.log("c", 1, 51);
    w.add("x", "c");
    expect(w.left("x")).toBeCloseTo(5);
  });

  it("keeps the hours from before a task was split on the parent", () => {
    const w = world();
    w.add("p", null);
    w.done("z", "p", 3);
    w.add("c", "p");
    w.log("c", 2, 6);
    w.say("c", 40, 6);
    w.add("c-1", "c", { created_at: day(5) });
    w.add("c-2", "c", { created_at: day(5) });
    const f = w.read();
    expect(f.get("c-1")!.hoursLeft).toBeCloseTo(3);
    expect(f.get("c")!.hoursLeft).toBeCloseTo(6);
  });

  it("counts hours on the group that nothing was said about as work done", () => {
    const w = world();
    w.add("p", null);
    w.done("a", "p", 4);
    w.add("x", "p");
    w.add("y", "p");
    expect(w.left("p")).toBeCloseTo(8);
    w.log("p", 2, 0);
    expect(w.left("p")).toBeCloseTo(6);
  });

  it("does not take going over a finished chapter for the time it took", () => {
    const w = world();
    w.add("p", null);
    w.add("c", "p");
    w.done("a", "c", 5, 9);
    w.add("next", "p");
    expect(w.left("next")).toBeCloseTo(5);
    w.log("c", 6, 2);
    expect(w.left("next")).toBeCloseTo(5);
  });

  it("takes hours typed in on a group after all of it was ticked off", () => {
    const w = world();
    w.add("p", null);
    w.add("c", "p");
    for (const id of ["a", "b"]) w.done(id, "c", 0, 9);
    w.log("c", 6, 8);
    w.add("d", "p");
    w.add("x", "d");
    expect(w.left("x")).toBeCloseTo(3);
  });

  it("says when a sum leaves something out", () => {
    const w = world();
    w.add("p", null);
    w.add("a", "p", { est_effort: 3 });
    w.add("b", "p");
    expect(w.read().get("p")).toMatchObject({ hoursLeft: 3, unknown: 1 });
  });
});

describe("work that is not in the list yet", () => {
  /** a finished project: so many tasks from the start, and so many that turned up along the way, a day and 4h each */
  const old = (w: ReturnType<typeof world>, id: string, planned: number, found: number, ago = 100) => {
    w.add(id, null, { created_at: day(ago + 1) });
    for (let i = 0; i < planned + found; i++) {
      const on = ago - i;
      // what turned up did so a little before its turn
      w.add(`${id}${i}`, id, { created_at: day(i < planned ? ago + 1 : on + 2, 7) });
      w.log(`${id}${i}`, 4, on);
      w.say(`${id}${i}`, 100, on);
    }
  };
  const fresh = (w: ReturnType<typeof world>, tasks = 10, more: Partial<DbNode> = {}) => {
    w.add("new", null, { created_at: day(3), ...more });
    for (let i = 0; i < tasks; i++) w.add(`new${i}`, "new", { created_at: day(3) });
  };

  it("is allowed for as the finished projects grew, and kept apart from the list", () => {
    const w = world();
    for (const id of ["a", "b", "c"]) old(w, id, 10, 10, { a: 250, b: 200, c: 150 }[id]);
    fresh(w);
    const f = w.read().get("new")!;
    expect(f.hoursLeft).toBeCloseTo(40);
    expect(f.laterFrom).toBe(3);
    expect(f.later).toBeGreaterThan(24);
    expect(f.later).toBeLessThan(40);
    // all of it nearer the end
    for (let i = 0; i < 9; i++) w.say(`new${i}`, 100, 1);
    expect(w.read().get("new")!.later).toBeLessThan(f.later);
  });

  it("tells the middle from the end by how much the list has grown, when both look nearly done", () => {
    // ten tasks at first, and ten more that each turn up just before their turn
    const at = (done: number) => {
      const w = world();
      for (const id of ["a", "b", "c"]) old(w, id, 10, 10, { a: 250, b: 200, c: 150 }[id]);
      w.add("new", null, { created_at: day(done + 1) });
      for (let i = 0; i < Math.max(10, done + 2); i++) w.add(`new${i}`, "new", { created_at: day(i < 10 ? done + 1 : done - i + 2, 7) });
      for (let i = 0; i < done; i++) {
        w.log(`new${i}`, 4, done - i);
        w.say(`new${i}`, 100, done - i);
      }
      return w.read().get("new")!;
    };
    const middle = at(10);
    const end = at(17);
    // two tasks left in the list both times; 32h and 4h are still to turn up
    expect(middle.hoursLeft).toBeCloseTo(end.hoursLeft!);
    expect(middle.later).toBeGreaterThan(18);
    expect(end.later).toBeLessThan(9);
  });

  it("is nothing where nothing turned up, and unknown before a project is finished", () => {
    const w = world();
    old(w, "a", 12, 0);
    fresh(w);
    expect(w.read().get("new")).toMatchObject({ later: 0, laterFrom: 1 });
    const v = world();
    v.add("p", null);
    v.done("x", "p", 4);
    v.add("y", "p");
    expect(v.read().get("p")).toMatchObject({ later: 0, laterFrom: 0 });
  });

  it("does not take splitting a chapter for new work", () => {
    const w = world();
    w.add("o", null, { created_at: day(120) });
    for (let c = 0; c < 4; c++) {
      w.add(`c${c}`, "o", { created_at: day(120) });
      for (let i = 0; i < 4; i++) {
        const on = 100 - c * 8 - i;
        w.add(`c${c}-${i}`, `c${c}`, { created_at: day(100 - c * 8, 7) });
        w.log(`c${c}-${i}`, 3, on);
        w.say(`c${c}-${i}`, 100, on);
      }
    }
    fresh(w);
    expect(w.read().get("new")).toMatchObject({ later: 0, laterFrom: 1 });
  });

  it("learns nothing from a project that was typed in after it was over", () => {
    const w = world();
    w.add("o", null, { created_at: day(20) });
    for (let i = 0; i < 12; i++) {
      w.add(`o${i}`, "o", { created_at: day(20, 8 + Math.floor(i / 2)) });
      w.say(`o${i}`, 100, 20);
    }
    fresh(w);
    expect(w.read().get("new")!.laterFrom).toBe(0);
  });

  it("does not take a task for found that was worked on before it was written down", () => {
    const w = world();
    w.add("o", null, { created_at: day(120) });
    for (let i = 0; i < 12; i++) {
      w.add(`o${i}`, "o", { created_at: day(i < 6 ? 120 : 60) });
      w.log(`o${i}`, 3, 119);
      w.say(`o${i}`, 100, 60 - i);
    }
    fresh(w);
    expect(w.read().get("new")!.later).toBe(0);
  });

  it("counts in the plan of the day, in the Focus order and in the words, by the deadline of the project", () => {
    const w = world();
    for (const id of ["a", "b", "c"]) old(w, id, 10, 10, { a: 250, b: 200, c: 150 }[id]);
    fresh(w, 10, { deadline: "2026-10-30" });
    const f = w.read();
    const rollup = computeRollup([...w.nodes]);
    const plan = dayPlan({ nodes: w.nodes, rollup, sessions: w.sessions, forecast: f, dailyTargetHours: 4, now: NOW });
    expect(plan.later).toBeCloseTo(f.get("new")!.later);
    expect(plan.stops[0].work).toBeCloseTo(40 + plan.later);
    expect(plan.stops[0].later).toBeCloseTo(plan.later);
    expect(focusItems({ nodes: w.nodes, rollup, dailyTargetHours: 4, today: NOW, forecast: f })[0].workHours).toBeCloseTo(40 + plan.later);
    expect(forecastLater(plan.later, plan.laterFrom)).toContain("3 finished projects");
    // finished means finished
    for (let i = 0; i < 10; i++) w.say(`new${i}`, 100, 0, 10);
    expect(w.read().get("new")!.later).toBe(0);
  });

  it("stays a sane number in any order of the rows, whatever the lists looked like", () => {
    let seed = Number(process.env.SEED ?? 1) * 7919;
    const r = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    const mix = <T,>(list: T[]) => list.map((x) => [r(1e6), x] as const).sort((x, y) => x[0] - y[0]).map(([, x]) => x);
    for (let t = 0; t < 60; t++) {
      const w = world();
      for (let p = 0; p < 4; p++) {
        w.add(`p${p}`, null, { created_at: day(r(200)) });
        const ids = [`p${p}`];
        for (let i = 0; i < 4 + r(14); i++) {
          const parent = ids[r(Math.min(4, ids.length))];
          const id = `p${p}-${i}`;
          w.add(id, parent, { created_at: day(r(200), r(24)) });
          ids.push(id);
          if (r(3)) w.log(id, 0.1 + r(50) / 10, r(200), r(24));
          if (p < 3 || r(2)) w.say(id, p < 3 && r(20) ? 100 : r(101), r(200), r(24));
        }
      }
      const a = w.read();
      const b = forecast({ nodes: mix(w.nodes), sessions: mix(w.sessions), history: mix(w.history), estimatesSince: "" });
      for (const [id, f] of a) {
        expect(f.later).toBeGreaterThanOrEqual(0);
        expect(Number.isFinite(f.later)).toBe(true);
        expect(b.get(id)!.later).toBeCloseTo(f.later, 6);
      }
    }
  });
});

describe("the day", () => {
  const plan = (w: ReturnType<typeof world>, target = 4, now = NOW) => dayPlan({ nodes: w.nodes, rollup: computeRollup([...w.nodes]), sessions: w.sessions, forecast: w.read(), dailyTargetHours: target, now });
  const three = () => {
    const w = world();
    for (const [id, hours, date] of [["Statistics", 8, "2026-10-16"], ["Essay", 10, "2026-10-18"], ["Law", 29, "2026-10-23"]] as const) {
      w.add(id, null, { deadline: date });
      w.add(`${id} work`, id, { est_effort: hours });
    }
    return w;
  };

  it("has tomorrow for what is due tomorrow, and names the largest part of what does not fit", () => {
    const w = world();
    w.add("big", null, { deadline: "2026-10-15" });
    w.add("b", "big", { est_effort: 8 });
    expect(plan(w).short).toBeNull();
    w.nodes[1].est_effort = 30;
    w.add("small", null, { deadline: "2026-10-16" });
    w.add("s", "small", { est_effort: 20 });
    expect(plan(w).short).toMatchObject({ date: "2026-10-16", most: { id: "big" } });
  });

  it("asks nothing more of a project at 100%, also with an extra left out of its percent", () => {
    const w = world();
    w.add("p", null, { deadline: "2026-10-20", rollup_mode: "weight" });
    w.done("a", "p", 2);
    w.add("extra", "p", { weight: 0, est_effort: 9 });
    expect(plan(w).stops).toHaveLength(0);
  });

  it("finds what is too much together though each project fits alone", () => {
    const p = plan(three());
    expect(p.stops.map((s) => [s.work, s.room])).toEqual([[8, 12], [18, 20], [47, 40]]);
    expect(p.short).toMatchObject({ hours: 7, date: "2026-10-23" });
    expect(p.short!.node.id).toBe("Law");
    expect(p.perDay).toBeCloseTo(4.7);
  });

  it("counts a task once, on its own date or an earlier one from above", () => {
    const w = world();
    w.add("p", null, { deadline: "2026-10-20" });
    w.add("a", "p", { est_effort: 2, deadline: "2026-10-16" });
    w.add("b", "p", { est_effort: 3, deadline: "2026-12-01" });
    w.add("c", "p", { est_effort: 4 });
    expect(plan(w).stops.map((s) => [s.date, s.work, s.node.id])).toEqual([["2026-10-16", 2, "a"], ["2026-10-20", 9, "p"]]);
  });

  it("takes off what was studied today, and asks for no more once it is done", () => {
    const w = world();
    w.add("p", null, { deadline: "2026-10-15" });
    w.add("a", "p", { est_effort: 6 });
    expect(plan(w).today).toBeCloseTo(3);
    w.log("a", 3, 0);
    const p = plan(w);
    expect(p.stops[0].work).toBeCloseTo(3);
    expect(p.today).toBeCloseTo(0);
    expect(p.short).toBeNull();
  });

  it("does not promise a day for what is overdue", () => {
    const w = world();
    w.add("p", null, { deadline: "2026-10-10" });
    w.add("a", "p", { est_effort: 20 });
    expect(plan(w)).toMatchObject({ perDay: 4, short: null });
    expect(plan(w, 0).short).toBeNull();
  });

  it("leaves out finished work, and counts what has no forecast", () => {
    const w = world();
    w.add("p", null, { deadline: "2026-10-20" });
    w.add("a", "p");
    w.add("b", "p", { pct_complete: 100 });
    expect(plan(w)).toMatchObject({ stops: [], unknown: 1, perDay: 0, short: null });
  });

  it("reads the study days from the last weeks, and every day until there is enough to read", () => {
    const w = world();
    for (let d = 1; d <= 10; d++) w.log(null, 1, d);
    expect(studyDaysPerWeek(w.sessions, NOW)).toBe(7);
    const v = world();
    for (let d = 1; d <= 40; d++) if (new Date(2026, 9, 14 - d).getDay() % 6) v.log(null, 1, d);
    expect(studyDaysPerWeek(v.sessions, NOW)).toBe(5);
    // a timer that is hardly used says nothing about the days
    const u = world();
    for (const d of [3, 12, 21, 30]) u.log(null, 1, d);
    expect(studyDaysPerWeek(u.sessions, NOW)).toBe(5);
  });

  it("names a task to sit down to, not the group, and no blocked one", () => {
    const w = world();
    w.add("p", null);
    w.add("c", "p");
    w.add("a", "c", { pct_complete: 100 });
    w.add("b", "c", { status: "blocked" });
    w.add("d", "c");
    expect(firstTask("p", w.nodes, w.read())!.id).toBe("d");
    w.nodes.find((n) => n.id === "c")!.status = "blocked";
    expect(firstTask("p", w.nodes, w.read())).toBeNull();
    expect(firstTask("gone", w.nodes, w.read())).toBeNull();
  });
});

describe("whatever the data", () => {
  it("never gives an impossible number, and a parent is always the sum of its tasks", () => {
    let seed = Number(process.env.SEED ?? 3);
    const rnd = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    for (let round = 0; round < 400; round++) {
      const w = world({ since: rnd(2) ? day(rnd(200)) : "" });
      const size = 1 + rnd(25);
      for (let i = 0; i < size; i++) {
        const parent = i === 0 || rnd(6) === 0 ? null : `id ${rnd(i)}`;
        w.add(`id ${i}`, parent, {
          est_effort: [null, 0, 1, 3, 1e6][rnd(5)], deadline: [null, "2026-10-14", "2026-10-01", "2026-11-20", "soon"][rnd(5)], created_at: day(rnd(300)), pct_complete: [0, 0, 33.3, 100][rnd(4)],
          status: rnd(8) ? null : "blocked", unit: parent ? null : ["hours", "pages"][rnd(2)], hours_per_unit: [null, 0, 0.1][rnd(3)],
        });
      }
      for (let i = rnd(40); i > 0; i--) w.log(rnd(9) ? `id ${rnd(size + 1)}` : null, [0, 0.01, 1, 3, 40][rnd(5)], rnd(60) - 1, rnd(24));
      for (let i = rnd(30); i > 0; i--) w.say(`id ${rnd(size)}`, [0, 2, 25, 50, 99, 100][rnd(6)], rnd(60) - 1, rnd(24));
      const f = w.read();
      expect(f.size).toBe(size);
      for (const n of w.nodes) {
        const x = f.get(n.id)!;
        const inside = w.nodes.filter((c) => c.parent_id === n.id).map((c) => f.get(c.id)!);
        if (x.hoursLeft !== null) expect(Number.isFinite(x.hoursLeft) && x.hoursLeft >= 0).toBe(true);
        expect(forecastWhy(x)).not.toMatch(/NaN|undefined|null/);
        if (inside.length) {
          expect(x.hoursLeft ?? 0).toBeCloseTo(inside.reduce((a, c) => a + (c.hoursLeft ?? 0), 0), 4);
          expect(x.unknown).toBe(inside.reduce((a, c) => a + c.unknown, 0));
        } else expect(x.hoursLeft === 0).toBe(n.pct_complete >= 100);
      }
      const p = dayPlan({ nodes: w.nodes, sessions: w.sessions, forecast: f, dailyTargetHours: rnd(3) * 3, now: NOW });
      for (const v of [p.perDay, p.today, ...p.stops.flatMap((s) => [s.work, s.room])]) expect(Number.isFinite(v) && v >= 0).toBe(true);
      expect(p.stops.map((s) => s.date)).toEqual([...p.stops.map((s) => s.date)].sort());
    }
  });

  it("writes hours the way they are said", () => {
    expect([0, 0.1, 0.8, 0.95, 2.6, 9.8, 28.6].map(aboutHours)).toEqual(["15 min", "15 min", "45 min", "1h", "2.5h", "10h", "29h"]);
  });
});

describe("what is stored for it", () => {
  const app = () => useApp.getState();
  let db: SqlJsDriver;
  let project: string;

  beforeEach(async () => {
    db = await SqlJsDriver.openMemory();
    await migrate(db);
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false, addEventListener: () => {} }) });
    vi.stubGlobal("document", { documentElement: { classList: { toggle: () => {} }, dataset: {} } });
    useApp.setState({ db, undoStack: [], toasts: [], selectedNodeId: null, expanded: new Set() });
    project = (await repo.createNode(db, { parent_id: null, name: "P" })).id;
    await app().reload();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("starts a task without an estimate, except where progress goes by them", async () => {
    expect((await app().addChild(project)).est_effort).toBeNull();
    await app().patchNode(project, { rollup_mode: "effort" });
    const weighed = await app().addChild(project);
    expect(weighed.est_effort).toBe(1);
    expect((await app().addNear(weighed.id)).est_effort).toBe(1);
  });

  it("gives a copy no estimate where the first never had one", async () => {
    const old = await repo.createNode(db, { parent_id: project, name: "old", est_effort: 1 });
    const typed = await repo.createNode(db, { parent_id: project, name: "typed", est_effort: 3 });
    await new Promise((r) => setTimeout(r, 5));
    await app().updateSetting("estimates_since", new Date().toISOString());
    for (const n of [old, typed]) await app().duplicateNode(n.id);
    expect(app().nodes.filter((n) => n.name.endsWith("(copy)")).map((n) => n.est_effort)).toEqual([null, 3]);
  });

  it("keeps a confirmed percent as a word on the hours before it, and undo takes it back", async () => {
    const t = await app().addChild(project);
    await app().setPct(t.id, 50);
    await app().logSession({ node_id: t.id, mode: "single", planned_seconds: 7200, actual_seconds: 7200, started_at: new Date(Date.now() - 1000).toISOString(), ended_at: new Date().toISOString(), ended_reason: "completed" } as repo.SessionInput);
    const rows = app().history.length;
    await app().confirmPct(t.id);
    expect(app().history.length).toBe(rows + 1);
    expect(app().nodes.find((n) => n.id === t.id)!.pct_complete).toBe(50);
    await app().undo();
    expect(app().history.length).toBe(rows);
    expect(app().nodes.find((n) => n.id === t.id)!.pct_complete).toBe(50);
  });

  it("notes the day for a backup from before, so its filled-in estimates are known", async () => {
    await repo.createNode(db, { parent_id: project, name: "old", est_effort: 1 });
    const data = await repo.readAll(db);
    delete (data.settings as Record<string, unknown>).estimates_since;
    await new Promise((r) => setTimeout(r, 5));
    await app().restoreBackup(data);
    expect(app().settings.estimates_since).not.toBe("");
    expect(app().forecast.get(app().nodes.find((n) => n.name === "old")!.id)!.hoursLeft).toBeNull();
  });
});

describe("the dashboard by hours", () => {
  const board = (w: ReturnType<typeof world>, target = 4) => {
    const f = w.read();
    const nodes = [...w.nodes];
    const plan = dayPlan({ nodes, rollup: computeRollup(nodes), sessions: w.sessions, forecast: f, dailyTargetHours: target, now: NOW });
    const rows = byOutlook(byHours(velocity(nodes, w.history, w.sessions, NOW), plan, target));
    return { plan, rows, of: (id: string) => rows.find((r) => r.subjectId === id)!.outlook!, sum: outlookSummary(rows, plan.short), late: behindProjects(rows, nodes, NOW, f) };
  };
  const project = (w: ReturnType<typeof world>, id: string, hours: number, deadline: string) => {
    w.add(id, null, { deadline });
    w.add(`${id} work`, id, { est_effort: hours });
  };
  /** so many hours on each of the last days */
  const habit = (w: ReturnType<typeof world>, hours: number, days = 27) => {
    for (let i = 1; i <= days; i++) w.log(null, hours, i);
  };

  it("does not call a project behind that was not begun and fits", () => {
    const w = world();
    project(w, "Essay", 8, "2026-10-20");
    const b = board(w);
    expect(b.of("Essay")).toMatchObject({ verdict: "on-track", projectedPct: 100, pacePct: 0 });
    expect(b.sum.title).toBe("On schedule for your deadline");
    expect(b.late).toHaveLength(0);
  });

  it("counts what is due earlier in other projects first", () => {
    const w = world();
    project(w, "First", 10, "2026-10-16");
    project(w, "Second", 10, "2026-10-17");
    // 12h until the 16th and 16h until the 17th: 6h are left for ten
    const b = board(w);
    expect(b.of("First").verdict).toBe("on-track");
    expect(b.of("Second")).toMatchObject({ verdict: "behind" });
    expect(b.of("Second").hours!.short).toBeCloseTo(4);
    expect(b.of("Second").projectedPct).toBeCloseTo(60);
    expect(b.sum).toMatchObject({ title: "1 of 2 projects is behind schedule", detail: "The widest gap is Second: about 4h too much by Oct 17, at 4h a day." });
    expect(b.late[0].why).toBe("4h short by the deadline");
  });

  it("lets projects due on the same day get equally far", () => {
    const w = world();
    project(w, "A", 12, "2026-10-16");
    project(w, "B", 12, "2026-10-16");
    const b = board(w);
    expect(b.of("A").projectedPct).toBeCloseTo(50);
    expect(b.of("B").projectedPct).toBeCloseTo(50);
  });

  it("says when it fits at the target, but not at the hours of the last weeks", () => {
    const w = world();
    project(w, "Law", 20, "2026-10-20");
    habit(w, 1.5);
    const b = board(w);
    expect(b.plan.recent).toBeCloseTo(1.5);
    expect(b.of("Law")).toMatchObject({ verdict: "tight", projectedPct: 100 });
    expect(b.of("Law").hours!.latelyPct).toBeCloseTo((7 * 1.5 * 100) / 20);
    expect(b.sum.title).toBe("Law fits only at 4h a day");
    expect(b.sum.detail).toBe("Lately it was about 1.5h a study day. At that rate Law gets to 52% by its deadline.");
    expect(b.late).toHaveLength(0);
    const keen = world();
    project(keen, "Law", 20, "2026-10-20");
    habit(keen, 6);
    expect(board(keen).of("Law").verdict).toBe("on-track");
  });

  it("names a chapter that does not make its own date though the project does", () => {
    const w = world();
    project(w, "Law", 5, "2026-10-30");
    w.add("Chapter 1", "Law", { est_effort: 12, deadline: "2026-10-14" });
    const b = board(w);
    expect(b.of("Law").verdict).toBe("on-track");
    expect(b.sum.detail).toBe("The work of all projects fits at 4h a day. But about 8h too much is due by Oct 14, with Chapter 1 the largest part.");
  });

  it("stays with the pace where nothing says how long the work takes, and without a target", () => {
    const w = world();
    w.add("p", null, { deadline: "2026-10-20" });
    w.add("a", "p");
    expect(board(w).of("p").hours).toBeUndefined();
    const v = world();
    project(v, "q", 8, "2026-10-20");
    expect(board(v, 0).of("q").hours).toBeUndefined();
  });

  it("leaves a date that has passed and finished work as they are", () => {
    const w = world();
    project(w, "late", 2, "2026-10-10");
    project(w, "done", 2, "2026-10-20");
    w.say("done work", 100, 1);
    const b = board(w);
    expect(b.of("late").verdict).toBe("overdue");
    expect(b.of("done").verdict).toBe("done");
  });

  it("never disagrees with the line for today, whatever the projects are", () => {
    let seed = Number(process.env.SEED ?? 1) * 104729;
    const r = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    let early = 0;
    for (let t = 0; t < 150; t++) {
      const w = world();
      for (let p = 0; p < 1 + r(5); p++) {
        project(w, `p${p}`, 1 + r(t % 2 ? 40 : 8), `2026-10-${14 + r(17)}`);
        w.add(`p${p} more`, `p${p}`, { est_effort: 1 + r(9), deadline: r(3) ? null : `2026-10-${14 + r(17)}` });
      }
      if (r(2)) habit(w, 0.5 + r(60) / 10);
      if (r(2)) w.log("p0 work", 1 + r(5), 0);
      const b = board(w);
      expect(b.late.length > 0 || b.sum.detail.includes("too much")).toBe(b.plan.short !== null);
      if (b.late.length === 0 && b.plan.short) early++;
      for (const v of b.rows) {
        const o = v.outlook!;
        expect(o.projectedPct).toBeGreaterThanOrEqual(v.currentPct);
        expect(o.projectedPct).toBeLessThanOrEqual(100);
        expect(o.hours!.short > 0).toBe(o.verdict === "behind");
        if (o.hours!.latelyPct !== null) expect(o.hours!.latelyPct).toBeLessThanOrEqual(o.projectedPct + 1e-9);
      }
    }
    if (!process.env.SEED) expect(early).toBeGreaterThan(0);
  });
});
