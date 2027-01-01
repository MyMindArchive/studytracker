import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Gallery } from "../components/ui/Gallery";
import { Seine } from "../components/ui/Seine";
import { Tower } from "../components/ui/Tower";
import type { DbNode, Session } from "../types";
import { dayMeasures, projectMeasures, ringRadii, sector, sessionShare } from "../lib/measure";
import { behindProjects, byOutlook, outlookSummary } from "../lib/outlook";
import { pacePanels } from "../lib/pace";
import { attentionFinding, estimateFinding, hoursFinding, leftFinding, lookBackFinding, paceFinding, studyFinding, timerFinding, treeFinding, weekFinding } from "../lib/findings";
import { reach } from "../lib/brush";
import { between, brushEdge, CANVAS, COURT, LARGE, PAINTINGS } from "../lib/paintings";
import { courtColumns, PANES } from "../lib/pyramid";
import { circleLevel } from "../lib/water";
import { BUNCHES, bulk, LANES, laneOf, LOAD, opened, petals, RINGS, shine, stepsOf, TUFTS, WAITING } from "../lib/vietnam";
import { DayBasket } from "../components/vietnam/DayBasket";
import { Pass } from "../components/vietnam/Pass";
import { Porch } from "../components/vietnam/Porch";
import { Stall } from "../components/vietnam/Stall";
import { Street } from "../components/vietnam/Street";
import { nodeWeeks } from "../lib/stats";
import type { AgingRow, BiasRow, DeadlineOutlook, PlannedActualRow, SessionStats, SubjectWeek, VelocityRow } from "../lib/stats";

function row(name: string, currentPct: number, outlook: Partial<DeadlineOutlook> | null): VelocityRow {
  return {
    subjectId: name,
    name,
    color: "#111111",
    currentPct,
    periodDays: 3,
    series: [],
    velocity: 1,
    activePace: 1,
    gained: 1,
    basisPeriods: 1,
    activePeriods: 1,
    forecastPeriods: 1,
    etaDate: null,
    confidence: "good",
    status: "ok",
    startedAt: null,
    outlook: outlook && { date: new Date(2026, 9, 20), inherited: false, daysLeft: 10, needed: 1, projectedPct: 50, verdict: "behind", pacePct: outlook.projectedPct ?? 60, ...outlook },
  };
}

describe("behindProjects", () => {
  const node = (id: string, parent_id: string | null, more: Partial<DbNode> = {}) => ({ id, parent_id, name: id, sort_order: 0, est_effort: null, pct_complete: 0, deadline: null, unit: null, hours_per_unit: null, created_at: "", ...more }) as DbNode;
  const now = new Date(2026, 11, 27, 12);

  it("names the projects the headline counts, and no others", () => {
    const rows = [row("Late", 48, { verdict: "overdue", projectedPct: 48 }), row("Slow", 43, { projectedPct: 67 }), row("Near", 90, { verdict: "tight", projectedPct: 95 }), row("Borrowed", 10, { inherited: true }), row("Fine", 70, { verdict: "on-track", projectedPct: 100 })];
    const nodes = [node("Late", null, { deadline: "2026-12-25" }), ...["Slow", "Near", "Borrowed", "Fine"].map((n) => node(n, null))];
    const behind = behindProjects(rows, nodes, now);
    expect(behind.map((b) => [b.name, b.why])).toEqual([["Late", "2d overdue"], ["Slow", "33 points short by the deadline"]]);
    expect(outlookSummary(rows).title).toBe(`${behind.length} of 4 projects are behind schedule`);
  });

  it("adds up what is open at any depth, in hours, the largest task first", () => {
    const nodes = [
      node("P", null, { unit: "pages", hours_per_unit: 0.5 }),
      node("Part", "P"),
      node("Small", "Part", { est_effort: 10, pct_complete: 50 }),
      node("Done", "Part", { est_effort: 90, pct_complete: 100 }),
      node("Large", "P", { est_effort: 18 }),
      node("Unknown", "P"),
    ];
    const [p] = behindProjects([row("P", 20, {})], nodes, now);
    expect(p.hoursLeft).toBeCloseTo(11.5);
    expect(p.open.map((t) => t.name)).toEqual(["Large", "Small", "Unknown"]);
    expect(leftFinding(p)).toBe("11.5h of work left: Large 9h, Small 2.5h, 1 more");
  });

  it("does without hours, and without tasks", () => {
    const [a, b] = behindProjects([row("A", 0, { projectedPct: 10 }), row("B", 0, { projectedPct: 20 })], [node("A", null, { unit: "pages" }), node("Read", "A", { est_effort: 5 }), node("B", null, { est_effort: 4 })], now);
    expect(leftFinding(a)).toBe("Still open: Read");
    expect(leftFinding(b)).toBe("4h of work left");
  });
});

describe("outlookSummary", () => {
  it("leads with the project that lands furthest from done", () => {
    const s = outlookSummary([row("A", 40, { projectedPct: 60 }), row("B", 20, { projectedPct: 30 }), row("C", 80, { projectedPct: 100, verdict: "on-track" })]);
    expect(s.rows.map((r) => r.name)).toEqual(["B", "A", "C"]);
    expect(s.title).toBe("2 of 3 projects are behind schedule");
    expect(s.detail).toBe("The widest gap is B. At this pace it reaches 30% by its deadline.");
  });

  it("says both for two and all for more", () => {
    const late = (n: number) => outlookSummary(Array.from({ length: n }, (_, i) => row(`P${i}`, 20, { projectedPct: 30 }))).title;
    expect(late(2)).toBe("Both projects are behind schedule");
    expect(late(3)).toBe("All 3 projects are behind schedule");
  });

  it("does not repeat the name of a single project", () => {
    const s = outlookSummary([row("Thesis", 40, { projectedPct: 60 })]);
    expect(s.title).toBe("Thesis is behind schedule");
    expect(s.detail).toBe("At this pace it reaches 60% by its deadline.");
  });

  it("ignores finished projects and dates borrowed from a task", () => {
    const s = outlookSummary([row("Done", 100, { verdict: "done", projectedPct: 100 }), row("Borrowed", 10, { inherited: true }), row("None", 10, null)]);
    expect(s.rows).toEqual([]);
    expect(s.title).toBe("No open project deadlines");
  });

  it("says so when the work is on pace, or only just short", () => {
    expect(outlookSummary([row("A", 90, { projectedPct: 100, verdict: "on-track" })]).title).toBe("On pace for your deadline");
    expect(outlookSummary([row("A", 90, { projectedPct: 95, verdict: "tight" })]).title).toBe("A lands just short");
  });
});

describe("byOutlook", () => {
  it("keeps every project: own deadlines worst first, then the rest, finished ones last", () => {
    const rows = [{ ...row("Done", 100, null), status: "done" as const }, row("None", 10, null), row("Better", 40, { projectedPct: 70 }), row("Worse", 40, { projectedPct: 50 })];
    expect(byOutlook(rows).map((r) => r.name)).toEqual(["Worse", "Better", "None", "Done"]);
  });
});

describe("pace", () => {
  const now = new Date(2026, 9, 10, 12);
  const series = [
    { key: "2026-09-25", pct: 0 },
    { key: "2026-09-28", pct: 0 },
    { key: "2026-10-01", pct: 0 },
    { key: "2026-10-04", pct: 10 },
    { key: "2026-10-07", pct: 25 },
  ];
  const at = (v: VelocityRow) => ({ ...v, series });

  it("starts where the work started and ends on the last deadline", () => {
    const a = at(row("A", 30, { date: new Date(2026, 9, 20), projectedPct: 60 }));
    const b = at(row("B", 30, { date: new Date(2026, 9, 16), projectedPct: 45 }));
    const f = pacePanels([a, b], now);
    expect(f.from).toEqual(new Date(2026, 9, 4)); // the last period still at zero
    expect(f.to).toEqual(new Date(2026, 9, 20));
    const [pa, pb] = f.panels;
    expect(pa.history[0]).toEqual({ x: 0, y: 0 });
    expect(pa.history.at(-1)).toEqual({ x: f.today, y: 30 }); // the live number, not the last snapshot
    expect(pa.projected![1]).toEqual({ x: 1, y: 60 });
    expect(pa.needed![1]).toEqual({ x: 1, y: 100 });
    expect(pb.needed![1].x).toBeCloseTo(12 / 16); // same axis for both
  });

  it("cuts a far deadline instead of squeezing the others, on the same slope", () => {
    const f = pacePanels([at(row("Far", 30, { date: new Date(2027, 9, 10, 12), projectedPct: 100 }))], now);
    const [p] = f.panels;
    expect(p.cut).toBe(true);
    expect(p.needed![1].x).toBe(1);
    const share = (f.to.getTime() - now.getTime()) / (new Date(2027, 9, 10, 12).getTime() - now.getTime());
    expect(p.needed![1].y).toBeCloseTo(30 + 70 * share);
  });

  it("asks nothing of a project whose only date is a task's", () => {
    const [p] = pacePanels([at(row("Borrowed", 30, { inherited: true }))], now).panels;
    expect(p.needed).toBeNull();
    expect(p.projected).not.toBeNull();
  });

  it("copes with a project that never moved and with a single point", () => {
    const f = pacePanels([{ ...row("New", 0, null), series: [], status: "stalled" }], now);
    expect(f.today).toBeGreaterThan(0);
    expect(f.today).toBeLessThan(1);
    expect(f.panels[0].history).toEqual([{ x: f.today, y: 0 }]);
    expect(f.panels[0].projected).toBeNull();
  });

  it("names the project that is furthest from the pace it needs", () => {
    const slow = { ...row("Slow", 20, { needed: 8 }), velocity: 1 };
    const near = { ...row("Near", 20, { needed: 2.3 }), velocity: 1 };
    expect(paceFinding([near, slow])).toBe("Slow needs 8 times its pace");
    expect(paceFinding([near])).toBe("Near needs 2.3 times its pace");
    expect(paceFinding([near, { ...slow, velocity: 0 }])).toBe("Slow is not moving");
    expect(paceFinding([row("A", 90, { verdict: "on-track", projectedPct: 100 })])).toBe("fast enough for the deadline");
    expect(paceFinding([row("A", 90, { verdict: "overdue", needed: null })])).toBe("A is past its deadline");
    expect(paceFinding([row("A", 90, { inherited: true })])).toBe("no project deadline to measure against");
  });
});

describe("findings", () => {
  const week = (hours: number, target: number | null) => ({ hours, target }) as SubjectWeek;
  const plan = (hoursLogged: number, estHours: number | null, pct: number) => ({ hoursLogged, estHours, pct }) as PlannedActualRow;

  it("says how much of the week's plan is done, or just the hours without one", () => {
    expect(weekFinding([week(2.25, 6), week(0, 4)])).toBe("2.3h of 10h planned");
    expect(weekFinding([week(2, null)])).toBe("2h so far");
  });

  it("calls the estimate ratio typical, because it is a median and not the totals divided", () => {
    const pooled = (ratio: number, samples: number) => [{ ratio, samples, estHours: 45, actualHours: 48 }] as BiasRow[];
    expect(estimateFinding(pooled(1.12, 8))).toBe("8 finished tasks, typically 1.12 times the estimate");
    expect(estimateFinding(pooled(1.05, 1))).toBe("1 finished task took about as long as planned");
    expect(estimateFinding([])).toBe("");
  });

  it("describes the stretch the chart shows", () => {
    expect(studyFinding(17.04, 14, "day", 9)).toBe("17h in 14 days, studied 9 days in a row");
    expect(studyFinding(64.2, 12, "week", 1)).toBe("64.2h in 12 weeks");
  });

  it("weighs the work done by its hours and leaves out projects without an estimate", () => {
    expect(hoursFinding([plan(6, 10, 100), plan(9, 30, 0), plan(50, null, 80)])).toBe("38% of the hours spent, 25% of the work done");
    expect(hoursFinding([plan(5, null, 10)])).toBe("");
  });

  it("counts each task once, under its most serious flag", () => {
    const flags = (...f: AgingRow["flags"]) => ({ flags: f }) as AgingRow;
    expect(attentionFinding([flags("idle"), flags("late", "idle"), flags("idle")])).toBe("1 overdue, 2 gone quiet");
    expect(attentionFinding([])).toBe("");
    expect(attentionFinding([], 1)).toBe("1 project behind");
    expect(attentionFinding([flags("late"), flags("idle")], 2)).toBe("2 projects behind, 1 task overdue, 1 gone quiet");
  });

  it("sums up the tree, with the hours left as far as they are known", () => {
    const root = { pct: 30.6, estHours: 194, remainingHours: 134.6, subjectCount: 4 };
    expect(treeFinding(root, 102.4, { hours: 134.6, unknown: 0 })).toBe("31% done, 102.4h logged, about 135h left");
    expect(treeFinding(root, 2, { hours: 7.1, unknown: 3 })).toBe("31% done, 2h logged, at least 7h left");
    expect(treeFinding(root, 2, null)).toBe("31% done, 2h logged");
    expect(treeFinding({ pct: 0, estHours: null, remainingHours: null, subjectCount: 0 }, 0)).toBe("no projects yet");
  });

  it("says something at the top of the timer and beside the folded cards also when nothing is logged", () => {
    expect([0, 1, 2].map(timerFinding)).toEqual(["nothing logged yet today", "1 session logged today", "2 sessions logged today"]);
    const stats = (count: number, totalHours: number, daysLogged: number) => ({ count, totalHours, daysLogged }) as SessionStats;
    expect(lookBackFinding(stats(120, 102.4, 47))).toBe("102h studied over 47 days");
    expect(lookBackFinding(stats(0, 0, 0))).toBe("nothing logged yet");
  });
});

describe("nodeWeeks", () => {
  const at = (day: number) => new Date(2026, 9, day, 12).toISOString();
  const node = (id: string, parent_id: string | null, est_effort: number | null, pct_complete: number) =>
    ({ id, parent_id, name: id, depth: parent_id ? 1 : 0, sort_order: 0, est_effort, pct_complete, status: null, weight: 1, rollup_mode: null, unit: null, hours_per_unit: null, created_at: at(6), updated_at: at(6) }) as unknown as DbNode;
  const nodes = [node("P", null, null, 0), node("a", "P", 9, 100), node("b", "P", 1, 0)];
  const history = [{ id: "h", node_id: "a", pct: 100, changed_at: at(14) }];
  const sessions = [{ id: "s", node_id: "a", actual_seconds: 5400, started_at: at(13), ended_at: at(13), ended_reason: "completed" }] as unknown as Session[];
  // Monday 5 October to Thursday 22 October 2026
  const weeks = (id: string, mode: "equal" | "effort") => nodeWeeks(id, nodes, sessions, history, mode, new Date(2026, 9, 22, 12), 4);

  it("puts hours in their week and says nothing about the time before the node existed", () => {
    expect(weeks("a", "equal").map((w) => w.hours)).toEqual([0, 0, 1.5, 0]);
    expect(weeks("a", "equal").map((w) => w.pct)).toEqual([null, 0, 100, 100]);
  });

  it("adds up a group by the rule in the settings, so that its last week is the percent on its row", () => {
    expect(weeks("P", "equal").at(-1)!.pct).toBeCloseTo(50);
    expect(weeks("P", "effort").at(-1)!.pct).toBeCloseTo(90);
  });
});

describe("measures", () => {
  it("draws what is done, then the projection as a softer part", () => {
    const [a, b, c] = projectMeasures([row("A", 40, { projectedPct: 60 }), row("B", 40, { projectedPct: 60, inherited: true }), row("C", 0, null)]);
    expect(a.parts).toEqual([
      { from: 0, to: 0.4, color: "#111111" },
      { from: 0.4, to: 0.6, color: "#111111", soft: true },
    ]);
    expect(b.parts).toHaveLength(1); // a task's date is not the project's
    expect(c.parts).toEqual([]);
  });

  const node = { id: "p", parent_id: null, name: "P", color: "#222222", depth: 0, sort_order: 0 } as DbNode;
  const now = new Date(2026, 9, 4, 20);
  const session = (id: string, daysAgo: number, hours: number, node_id: string | null): Session =>
    ({
      id,
      node_id,
      cycle_id: null,
      mode: "single",
      planned_seconds: hours * 3600,
      actual_seconds: hours * 3600,
      started_at: new Date(2026, 9, 4 - daysAgo, 10).toISOString(),
      ended_at: new Date(2026, 9, 4 - daysAgo, 10 + hours).toISOString(),
      ended_reason: "completed",
      note: null,
      source: "timer",
      tz_offset: 0,
    }) as Session;

  it("puts today first and shares a day out by project", () => {
    const days = dayMeasures([node], [session("1", 0, 1, "p"), session("2", 0, 1, null), session("3", 2, 2, "p")], 4, 3, now);
    expect(days.map((d) => d.key)).toEqual(["2026-10-04", "2026-10-03", "2026-10-02"]);
    expect(days[0].parts).toEqual([
      { from: 0, to: 0.25, color: "#222222" },
      { from: 0.25, to: 0.5, color: "var(--muted)" },
    ]);
    expect(days[1].parts).toEqual([]);
    expect(days[2].parts[0].to).toBe(0.5);
  });

  it("never runs past full on a day over the target", () => {
    const [today] = dayMeasures([node], [session("1", 0, 4, "p"), session("2", 0, 4, null)], 4, 1, now);
    expect(today.parts.map((p) => p.to)).toEqual([0.5, 1]);
  });
});

describe("the red gallery of the Louvre skin", () => {
  const { w, h } = CANVAS;

  it("ends the paint on average exactly at the share that is done", () => {
    for (const [wide, high] of [[w, h], [LARGE.w, LARGE.h]])
      for (const share of [0.02, 0.35, 0.5, 0.81, 0.99]) {
        // the height of the edge at every unit, read off the strokes
        const points = [...brushEdge(share, wide, high, 13).matchAll(/L([\d.-]+) ([\d.-]+)Q[\d.-]+ [\d.-]+ ([\d.-]+) ([\d.-]+)/g)].map((m) => m.slice(1).map(Number));
        const area = points.reduce((a, [x1, y1, x2, y2]) => a + ((y1 + y2) / 2) * (x2 - x1), 0) / points.reduce((a, [x1, , x2]) => a + x2 - x1, 0);
        expect(Math.abs(area - high * (1 - share)) / high, `${share}`).toBeLessThan(0.01);
      }
  });

  it("paints nothing at 0% and the whole canvas at 100%", () => {
    expect(brushEdge(0, w, h, 3)).toBe("M0 0Z");
    expect(brushEdge(1, w, h, 3)).toBe("M-9 -9h178v138h-178z");
  });

  it("has whole paths and plain inks, because every state of a canvas is worked out from them", () => {
    for (const touches of [COURT, ...PAINTINGS].map((p) => p.touches)) {
      expect(touches.length).toBeGreaterThan(10);
      for (const t of touches) {
        expect(t.d).toMatch(/^M/);
        expect(t.d).not.toMatch(/NaN|undefined/);
        for (const ink of [t.ink, t.to ?? t.ink]) expect(ink).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it("knows how high and how low a touch goes, never less than it is drawn", () => {
    expect(reach("M10 20h5v7h-5z")).toEqual([20, 27]);
    expect(reach("M0 5L9 30V2H4Z")).toEqual([2, 30]);
    expect(reach("M0 5q4-9 8 0q-4 9-8 0z")).toEqual([-4, 14]);
    expect(reach("M0 50C1 40 2 70 3 60")).toEqual([40, 70]);
    // after a Z the pen is back where the shape began
    expect(reach("M0 5v20zm0 1v1")).toEqual([5, 25]);
    const [top, foot] = reach("M10 50a4 6 0 1 0 8 0a4 6 0 1 0-8 0z");
    expect(top).toBeLessThanOrEqual(44);
    expect(foot).toBeGreaterThanOrEqual(56);
    for (const p of [COURT, ...PAINTINGS]) for (const t of p.touches) for (const y of reach(t.d)) expect(Number.isFinite(y), t.d.slice(0, 60)).toBe(true);
  });

  it("leaves out only what lies under the paint, or over it", () => {
    const { touches } = PAINTINGS[3];
    expect(between(touches, -99, h + 99)).toHaveLength(touches.length);
    const high = between(touches, 0, h / 3);
    expect(high.length).toBeLessThan(touches.length);
    for (const t of touches) if (!high.includes(t)) expect(reach(t.d)[0]).toBeGreaterThan(h / 3);
  });

  it("hangs one canvas per project and says how much is done, and an empty wall still has its drawing", () => {
    const works = ["a", "b"].map((key) => ({ key, title: key, color: "#123456", parts: [{ from: 0, to: 0.4, color: "#123456" }] }));
    const full = renderToStaticMarkup(createElement(Gallery, { works, overall: 0.4, active: null }));
    expect(full.match(/class="canvas"/g)).toHaveLength(3);
    expect(full.match(/40%/g)).toHaveLength(3);
    const ten = Array.from({ length: 10 }, (_, i) => ({ ...works[0], key: `p${i}`, title: `p${i}`, painting: i }));
    expect(renderToStaticMarkup(createElement(Gallery, { works: ten, overall: 0.4, active: null })).match(/class="canvas"/g)).toHaveLength(11);
    const bare = renderToStaticMarkup(createElement(Gallery, { works: [], overall: 0, active: null }));
    expect(bare.match(/class="canvas"/g)).toHaveLength(1);
    expect(bare).not.toContain("0%");
  });
});

describe("figures", () => {
  it("gives every ring of the disc the same area, so a percent weighs the same on each", () => {
    for (const n of [1, 4, 8]) {
      const r = ringRadii(n, 200, 78, 40);
      const areas = r.slice(1).map((inner, i) => r[i] ** 2 - inner ** 2);
      for (const a of areas) expect(a).toBeCloseTo(areas[0]);
      expect(r[n]).toBeGreaterThanOrEqual(78 - 1e-9);
      expect(r[0] - r[1]).toBeLessThanOrEqual(40 + 1e-9);
    }
  });

  it("the pyramid has one pane per percent, the widest row first", () => {
    expect(PANES).toHaveLength(100);
    expect(new Set(PANES.map((p) => p.d)).size).toBe(100);
    expect(PANES.slice(0, 19).every((p) => p.d.includes(" 124"))).toBe(true);
  });

  it("the canvases never leave one alone in a second row", () => {
    for (let n = 1; n <= 10; n++) {
      const last = n % courtColumns(n);
      expect(n <= courtColumns(n) || last !== 1, `${n} projects`).toBe(true);
      expect(courtColumns(n)).toBeGreaterThanOrEqual(3); // a project never as large as all the work
    }
  });

  it("a full ring keeps an area instead of collapsing", () => {
    const d = sector(200, 200, 100, 150, 0, 1);
    expect(d).not.toContain("NaN");
    const [start, end] = [d.match(/^M([\d.]+)/)![1], d.match(/1 1 ([\d.]+)/)![1]];
    expect(start).not.toBe(end);
  });
});

describe("water in the basin", () => {
  it("is empty at nothing and full at everything, also past either end", () => {
    expect([circleLevel(-0.2), circleLevel(0), circleLevel(1), circleLevel(1.4)]).toEqual([0, 0, 1, 1]);
  });

  it("covers the asked share of the circle, not of its height", () => {
    expect(circleLevel(0.5)).toBeCloseTo(0.5, 3);
    // the narrow top takes more height for the same amount of colour
    expect(circleLevel(1) - circleLevel(0.9)).toBeGreaterThan(circleLevel(0.6) - circleLevel(0.5));
  });

  it("only ever rises", () => {
    const heights = Array.from({ length: 101 }, (_, i) => circleLevel(i / 100));
    expect(heights.every((h, i) => i === 0 || h > heights[i - 1])).toBe(true);
  });
});

describe("the boats on the Seine", () => {
  const part = (from: number, to: number, soft = false) => ({ from, to, color: "#123456", soft });
  const draw = (parts: ReturnType<typeof part>[], overall = 0.5) =>
    renderToStaticMarkup(createElement(Seine, { lanes: [{ key: "a", title: "Thesis", color: "#123456", parts }], overall, active: null }));

  it("sails as far as the work is done, with the flag where the pace gets it", () => {
    const html = draw([part(0, 0.4), part(0.4, 0.7, true)]);
    expect(html).toContain("--way:#123456;--now:0.4;--lands:0.7");
    expect(html).toContain(">40%<");
    expect(html).toContain("where you get by the deadline");
  });

  it("plants no flag, and explains none, when nothing says where the pace leads", () => {
    const html = draw([part(0, 0.4)]);
    expect(html).not.toContain("lane-flag");
    expect(html).not.toContain("by the deadline");
  });

  it("keeps its colour in the harbour, before any work is done", () => {
    expect(draw([])).toContain("--way:#123456;--now:0;--lands:0");
  });

  it("hangs the number under the line once the tower is lit almost to the top", () => {
    expect(draw([part(0, 0.4)], 0.6)).toContain('data-high="false"');
    expect(draw([part(0, 1)], 0.97)).toContain('data-high="true"');
  });

  it("leaves only the hen and the fox beside the tower of the timer", () => {
    const folk = (quiet: boolean) => renderToStaticMarkup(createElement(Seine, { lanes: [], overall: 0.5, active: null, quiet })).match(/<svg class="seine-folk".*?<\/svg>/)![0];
    expect(folk(true)).toContain("hen-and-fox");
    expect(folk(true).match(/scale\(-?1 1\)/g)).toHaveLength(1);
    expect(folk(true)).not.toContain('class="birds"');
    expect(folk(false).match(/scale\(-?1 1\)/g)).toHaveLength(5);
  });

  it("is an empty river without projects", () => {
    const html = renderToStaticMarkup(createElement(Seine, { lanes: [], overall: 0, active: null }));
    expect(html).not.toMatch(/finished|of all work done|class="boat"/);
  });
});

describe("the flowers and the lanterns of the Vietnam skin", () => {
  const count = (html: string, what: string) => html.split(what).length - 1;
  const steps = (html: string) => count(html, 'class="v-step"');

  it("opens as many as the share of the work, and the last one at the end", () => {
    expect([0, 0.039, 0.04, 0.5, 0.999, 1, 1.4, -1].map((s) => opened(s, 25))).toEqual([0, 0, 1, 12, 24, 25, 25, 0]);
    // 0.29 * 100 is a hair under 29 in a computer
    for (let p = 0; p <= 100; p++) expect(opened(p / 100, TUFTS), `${p}%`).toBe(p);
  });

  it("has a place on the picture and on the sheet for every step", () => {
    expect([TUFTS, BUNCHES, stepsOf("timer-night").length, stepsOf("bunch").length, stepsOf("today-day").length, stepsOf("today-night").length]).toEqual([100, 25, 25, 4 * LOAD, 8, 8]);
    for (const name of ["timer-day", "timer-night", "today-day", "today-night", "door", "bunch"] as const)
      for (const s of stepsOf(name)) {
        const [left, top, width, height] = [s.left, s.top, s.width, s.height].map((v) => parseFloat(String(v)));
        expect(left >= 0 && top >= 0 && left + width <= 100.01 && top + height <= 100.01, name).toBe(true);
        for (const v of `${s["--at"]} ${s["--of"]}`.split(" ")) expect(parseFloat(v), name).toBeGreaterThanOrEqual(0);
      }
  });

  it("throws more light on the river with every lantern", () => {
    expect([shine(0), shine(17), shine(25)]).toEqual([[0, 0], [1, 0], [1, 1]]);
    for (let n = 1; n <= 22; n++) expect(shine(n)[0] + shine(n)[1]).toBeGreaterThan(shine(n - 1)[0] + shine(n - 1)[1]);
  });

  it("shows the lilies clockwise from the top, and none or all without a drawing", () => {
    expect(petals("small", 0)).toContain("transparent");
    expect(petals("small", RINGS.small.m)).toBe("none");
    const arc = (open: number) => decodeURIComponent(petals("large", open)).match(/ 0 ([01]) 1 ([-\d.]+),([-\d.]+)Z/)!.slice(1).map(Number);
    const [flag, x, y] = arc(25);
    expect([flag, x > 262, Math.abs(y - 262) < 1]).toEqual([0, true, true]);
    expect(arc(75)[0]).toBe(1);
    expect(arc(75)[1]).toBeLessThan(262);
  });

  it("puts few riders in the middle of the road, and never two in one lane", () => {
    expect([1, 2, 3, 5].map((n) => Array.from({ length: n }, (_, i) => laneOf(i, n)))).toEqual([[2], [1, 2], [1, 2, 3], [0, 1, 2, 3, 4]]);
  });

  it("makes the longest session the largest, and a short one no dot", () => {
    expect(bulk([3000, 1500, 0])).toEqual([1.16, 0.89, 0.62]);
    expect(bulk([])).toEqual([]);
  });

  const fleet = [row("a", 0, null), row("b", 44, null), row("c", 100, null)];

  it("has a bicycle and a name for every project, and the door for all of them", () => {
    const html = renderToStaticMarkup(createElement(Street, { fleet, overall: 0.48, active: "b", night: false }));
    expect(count(html, 'class="v-bike')).toBe(3);
    expect(steps(html)).toBe(48 + 0 + 4 + 10);
    for (const words of ["a", "b", "44%", "c", "100%", "48%", "of all work", "One tuft for each 1%"]) expect(html).toContain(words);
  });

  it("has a ring of lilies for every project by night", () => {
    const html = renderToStaticMarkup(createElement(Street, { fleet, overall: 0.48, active: null, night: true }));
    expect([count(html, 'class="v-berth'), count(html, "v-lilies"), count(html, "v-bloom"), steps(html)]).toEqual([3, 2, 1, 0]);
    expect(html).toContain("One flower for each 1%");
  });

  it("says so while there is no project", () => {
    for (const night of [false, true]) {
      const html = renderToStaticMarkup(createElement(Street, { fleet: [], overall: 0, active: null, night }));
      expect(html).toContain("No projects yet");
      expect(html).not.toMatch(/of all work|v-bike|v-berth/);
    }
  });

  it("opens a bunch or lights a lantern for each 4% of the session", () => {
    const html = (share: number, night: boolean) => renderToStaticMarkup(createElement(Stall, { share, label: "of it", night }));
    for (const night of [false, true]) expect([0, 0.62, 1].map((s) => steps(html(s, night)))).toEqual([0, 15, 25]);
    expect(html(0.62, false)).toContain("62%");
    // light on the water comes from a lantern that burns
    expect([0, 0.62, 1].map((s) => count(html(s, true), '<i class="v-glow'))).toEqual([0, 1, 2]);
    expect(html(1, false)).not.toContain("v-glow");
  });

  it("opens an eighth of the basket for each eighth of the day", () => {
    for (const night of [false, true]) expect([0, 0.52, 1, 2].map((share) => steps(renderToStaticMarkup(createElement(DayBasket, { share, night }))))).toEqual([0, 4, 8, 8]);
  });

  it("gives the first tasks a lane each, as far as they are done", () => {
    const climbing = Array.from({ length: 9 }, (_, i) => ({ id: `${i}`, name: `Task ${i}`, pct: i * 12, color: "#000000" }));
    const html = renderToStaticMarkup(createElement(Pass, { climbing, onOpen: () => {} }));
    expect(count(html, 'class="v-lane"')).toBe(LANES);
    expect(html).toMatch(/--lane:4;--share:0.48;[^>]*title="Task 4, 48%"/);
    expect(html).not.toContain("Task 5");
  });

  it("has a bucket or a boat for a session without a task, and says how many more there are", () => {
    const sessions = Array.from({ length: 7 }, (_, i) => ({ id: `${i}`, actual_seconds: 1500, started_at: "2026-03-02T09:00:00Z", note: null })) as unknown as Session[];
    for (const [night, thing] of [[false, "v-bucket"], [true, "v-basket-boat"]] as const) {
      const html = renderToStaticMarkup(createElement(Porch, { sessions, ticked: new Set(["1"]), onTick: () => {}, night }));
      expect(count(html, `class="${thing}"`)).toBe(WAITING);
      expect(count(html, 'data-ticked="true"')).toBe(1);
      expect(html).toContain("2 more in the list.");
      expect(renderToStaticMarkup(createElement(Porch, { sessions: [], ticked: new Set<string>(), onTick: () => {}, night }))).not.toMatch(/v-waiting|<p/);
    }
  });
});

describe("how far a session is", () => {
  const session = { mode: "countup" as const, elapsed: 0, goalSeconds: 7200, remaining: 0, plannedSeconds: 0, round: 0, rounds: 4, isBreak: false };

  it("counts up to the goal and stays full past it", () => {
    expect(sessionShare({ ...session, elapsed: 1800 })).toBe(0.25);
    expect(sessionShare({ ...session, elapsed: 9000 })).toBe(1);
  });

  it("goes through the minutes of a countdown, also when some are added", () => {
    expect(sessionShare({ ...session, mode: "single", plannedSeconds: 1500, remaining: 750 })).toBe(0.5);
    expect(sessionShare({ ...session, mode: "single", plannedSeconds: 1800, remaining: 1050 })).toBeCloseTo(0.416);
  });

  it("goes through all rounds of a cycle, and a break leaves it where it is", () => {
    const cycle = { ...session, mode: "cycle" as const, plannedSeconds: 1500 };
    expect(sessionShare({ ...cycle, round: 1, remaining: 1500 })).toBe(0);
    expect(sessionShare({ ...cycle, round: 2, remaining: 750 })).toBe(0.375);
    for (const remaining of [300, 150, 0]) expect(sessionShare({ ...cycle, round: 2, isBreak: true, plannedSeconds: 300, remaining })).toBe(0.5);
    expect(sessionShare({ ...cycle, round: 4, remaining: 0 })).toBe(1);
  });

  it("only moves in steps of a thousandth, so the picture is not drawn anew at every tick", () => {
    expect(sessionShare({ ...session, elapsed: 1800.25 })).toBe(sessionShare({ ...session, elapsed: 1803 }));
  });
});

describe("the Eiffel Tower", () => {
  it("draws every part of the iron clockwise, so that none cuts a hole in another", () => {
    const body = renderToStaticMarkup(createElement(Tower, { share: 0 })).match(/<path d="([^"]+)"/)![1];
    const [left, right, shaft, arch] = body.split("Z").filter(Boolean);
    for (const part of [left, right, shaft]) {
      const points = part.slice(1).split("L").map((xy) => xy.split(" ").map(Number));
      // twice the area; on a screen, where y grows downwards, it is positive for clockwise
      const area = points.reduce((sum, [x, y], i) => sum + x * points[(i + 1) % points.length][1] - points[(i + 1) % points.length][0] * y, 0);
      expect(area).toBeGreaterThan(0);
    }
    // over the top from left to right, and back underneath
    expect(arch).toMatch(/^M-41\S* \S+A41 41 0 0 1 41\S* \S+H37A37 37 0 0 0 -37/);
  });

  const [iron, braces, floors] = [...renderToStaticMarkup(createElement(Tower, { share: 0 })).matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);
  const points = (path: string) => [...path.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);

  it("lets the legs meet where the shaft begins", () => {
    // the right leg starts with its inner side, from the ground up
    const inside = points(iron.split("Z")[1]).slice(0, 41);
    expect(inside.at(-1)).toEqual([0.4, 140]);
    expect(inside.every(([x], i) => i === 0 || x < inside[i - 1][0])).toBe(true);
  });

  it("ends the shaft inside the lantern, where nothing pale looks out behind the cupola", () => {
    expect(Math.min(...points(iron.split("Z")[2]).map(([, y]) => y))).toBeGreaterThan(330 - 281);
  });

  it("stands the mast in the cupola without a hole", () => {
    const mast = floors.split("Z").find((part) => part.includes(" 0H"))!;
    expect(mast).toMatch(/^M1\.00 \S+H-1L-0\.4 0H0\.4$/); // clockwise, like the cupola
  });

  it("keeps the ribs of the arch off the legs", () => {
    // the short strokes that are neither upright nor in the legs' panels
    const ribs = braces.split("M").filter(Boolean).map((d) => points(`M${d}`)).filter((l) => l.length === 2 && Math.abs(Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) - 4) < 0.02);
    expect(ribs.length).toBeGreaterThan(5);
    for (const [, [x, y]] of ribs) expect(Math.abs(x)).toBeLessThan(26.6 + (y - 300) * 0.4);
  });
});
