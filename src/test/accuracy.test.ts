import { describe, expect, it } from "vitest";
import type { DbNode, PctHistory, Session } from "../types";
import { accuracyFinding, accuracyOf, replays, saidOn, testing, type Data, type Tested } from "../lib/accuracy";

const day = (ago: number, hour = 9) => new Date(2026, 9, 14 - ago, hour).toISOString();

function world() {
  const d: Data = { nodes: [], sessions: [], history: [], estimatesSince: "" };
  const add = (id: string, parent: string | null, ago: number, more: Partial<DbNode> = {}) =>
    d.nodes.push({
      id, parent_id: parent, name: id, depth: parent ? 1 : 0, sort_order: d.nodes.length, est_effort: null, pct_complete: 0, deadline: null, planned_start: null, status: null, priority: null, note: null,
      created_at: day(ago, 7), updated_at: day(ago, 7), weight: 1, rollup_mode: null, unit: parent ? null : "hours", hours_per_unit: null, weekly_target_hours: null, color: null, ...more,
    } as DbNode);
  const log = (id: string, hours: number, ago: number, hour = 9) =>
    d.sessions.push({
      id: `s${d.sessions.length}`, node_id: id, cycle_id: null, mode: "single", planned_seconds: hours * 3600, actual_seconds: hours * 3600, started_at: day(ago, hour), ended_at: day(ago, hour),
      ended_reason: "completed", note: null, source: "timer", tz_offset: null,
    } as Session);
  const say = (id: string, pct: number, ago: number, hour = 20) => {
    d.nodes.find((n) => n.id === id)!.pct_complete = pct;
    d.history.push({ id: `h${d.history.length}`, node_id: id, pct, changed_at: day(ago, hour) } as PctHistory);
  };
  /** a finished project: a task a day, all listed from the start */
  const project = (id: string, hours: number[], ago: number) => {
    add(id, null, ago + 1);
    hours.forEach((_, i) => add(`${id}${i}`, id, ago + 1));
    hours.forEach((h, i) => {
      log(`${id}${i}`, h, ago - i);
      say(`${id}${i}`, 100, ago - i);
    });
  };
  // lists of their own each time, as the store makes them
  const data = (): Data => ({ ...d, nodes: d.nodes.map((n) => ({ ...n })), sessions: [...d.sessions], history: [...d.history] });
  return { add, log, say, project, data };
}
const run = (d: Data): Tested[] => {
  const steps = testing(d);
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
  }
};

describe("the forecast tried on finished projects", () => {
  it("says what was said on the way against what it took", () => {
    const w = world();
    w.project("a", Array(8).fill(4), 100);
    const [a] = run(w.data());
    expect(a.stages.map((s) => s!.took)).toEqual([24, 16, 8]);
    a.stages.forEach((s) => expect(s!.said).toBeCloseTo(s!.took));
    expect(accuracyOf([a])).toMatchObject({ projects: 1, off: 1, lean: 1 });
    expect(accuracyFinding(accuracyOf([a]))).toBe("typically within 5%, on only 1 finished project");
  });

  it("knows nothing of what came after", () => {
    const build = (hours: number, found: number) => {
      const w = world();
      w.project("old", [3, 5, 4, 4], 200);
      w.project("a", [4, 4, 4, 4, ...Array(4).fill(hours)], 100);
      for (let i = 0; i < found; i++) {
        w.add(`late${i}`, "a", 95);
        w.log(`late${i}`, 6, 90 - i);
        w.say(`late${i}`, 100, 90 - i);
      }
      w.project("after", Array(6).fill(20), 60);
      w.log("a0", 9, 50);
      return w.data();
    };
    const evening = new Date(2026, 9, 14 - 98, 23, 59, 59, 999);
    const plain = saidOn(build(4, 0), "a", evening)!;
    expect(plain).toBeGreaterThan(0);
    expect(saidOn(build(40, 0), "a", evening)).toBeCloseTo(plain);
    expect(saidOn(build(4, 5), "a", evening)).toBeCloseTo(plain);
  });

  it("leaves out what has no known end, or whose hours are not known", () => {
    const w = world();
    w.project("open", [4, 4, 4, 4], 100);
    w.say("open3", 60, 50);
    w.project("small", [5, 5], 100);
    w.add("untimed", null, 100);
    for (let i = 0; i < 6; i++) {
      w.add(`untimed${i}`, "untimed", 100);
      w.say(`untimed${i}`, 100, 90 - i);
    }
    w.log("untimed0", 9, 90);
    expect(replays(w.data())).toHaveLength(0);
    expect(accuracyFinding(accuracyOf([]))).toBe("");
  });

  it("does not count going over a project again after it was finished", () => {
    const w = world();
    w.project("a", Array(8).fill(4), 100);
    w.log("a2", 30, 20);
    expect(run(w.data())[0].stages.map((s) => s!.took)).toEqual([24, 16, 8]);
  });

  it("looks at the ten that were finished last, the last one first", () => {
    const w = world();
    for (let i = 0; i < 12; i++) w.project(`p${i}-`, [4, 4, 4, 4], 300 - i * 20);
    const list = replays(w.data()).map((r) => r.project.id);
    expect(list).toHaveLength(10);
    expect(list[0]).toBe("p11-");
  });

  it("puts the miss in words", () => {
    const row = (...pairs: [number | null, number][]): Tested => ({ project: {} as DbNode, stages: pairs.map(([said, took]) => ({ said, took })) });
    expect(accuracyFinding(accuracyOf([row([8, 10], [8, 10]), row([8, 10]), row([8, 10])]))).toBe("typically off by about 25%, mostly too low, on 3 finished projects");
    expect(accuracyFinding(accuracyOf([row([30, 10]), row([30, 10]), row([30, 10])]))).toBe("typically off by a factor of 3.0, mostly too high, on 3 finished projects");
    expect(accuracyFinding(accuracyOf([row([null, 10])]))).toBe("");
  });
});
