import { describe, expect, it } from "vitest";
import type { DbNode, Session } from "../types";
import { dayMeasures, projectMeasures, sector } from "../lib/measure";
import { outlookSummary } from "../lib/outlook";
import { PANES } from "../lib/pyramid";
import type { DeadlineOutlook, VelocityRow } from "../lib/stats";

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
    outlook: outlook && { date: new Date(2026, 9, 20), inherited: false, daysLeft: 10, needed: 1, projectedPct: 50, verdict: "behind", ...outlook },
  };
}

describe("outlookSummary", () => {
  it("leads with the project that lands furthest from done", () => {
    const s = outlookSummary([row("A", 40, { projectedPct: 60 }), row("B", 20, { projectedPct: 30 }), row("C", 80, { projectedPct: 100, verdict: "on-track" })]);
    expect(s.rows.map((r) => r.name)).toEqual(["B", "A", "C"]);
    expect(s.title).toBe("2 of 3 projects are behind schedule");
    expect(s.detail).toBe("The widest gap is B. At this pace it reaches 30% by its deadline.");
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

describe("figures", () => {
  it("the pyramid has one pane per percent, the widest row first", () => {
    expect(PANES).toHaveLength(100);
    expect(new Set(PANES.map((p) => p.d)).size).toBe(100);
    expect(PANES.slice(0, 19).every((p) => p.d.includes(" 124"))).toBe(true);
  });

  it("a full ring keeps an area instead of collapsing", () => {
    const d = sector(200, 200, 100, 150, 0, 1);
    expect(d).not.toContain("NaN");
    const [start, end] = [d.match(/^M([\d.]+)/)![1], d.match(/1 1 ([\d.]+)/)![1]];
    expect(start).not.toBe(end);
  });
});
