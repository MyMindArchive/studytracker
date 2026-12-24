import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DueLine } from "../components/walk/DueLine";
import { cut, dueLine, fitting, LINE_DAYS, SLANT, textWidth, weekAhead } from "../lib/dueLine";
import { focusItems, sortFocus, type FocusItem } from "../lib/focus";
import { computeRollup } from "../lib/rollup";
import type { DbNode } from "../types";

const width = vi.hoisted(() => ({ now: 1200 }));
vi.mock("../lib/resize", async (real) => ({ ...(await real<typeof import("../lib/resize")>()), useWidth: () => [{ current: null }, width.now] }));

const TODAY = new Date(2026, 9, 7); // a Wednesday
const day = (n: number) => {
  const d = new Date(2026, 9, 7 + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
function node(p: Partial<DbNode> & { id: string }): DbNode {
  return {
    parent_id: null, name: p.id, depth: 0, sort_order: 0, est_effort: null, pct_complete: 0, deadline: null, planned_start: null, status: null, priority: null, note: null,
    created_at: "2026-09-01T08:00:00.000Z", updated_at: "2026-09-01T08:00:00.000Z", weight: 1, rollup_mode: null, unit: p.parent_id ? null : "hours", hours_per_unit: null, weekly_target_hours: null, color: "#6366f1", ...p,
  };
}
/** One project with a task per entry: the days until it is due, and what else is special about it. */
function list(tasks: [string, number | null, Partial<DbNode>?][]): FocusItem[] {
  const nodes = [node({ id: "p", name: "Project" }), ...tasks.map(([id, d, more], i) => node({ id, parent_id: "p", depth: 1, sort_order: i, priority: 20, est_effort: 2, deadline: d === null ? null : day(d), ...more }))];
  return sortFocus(focusItems({ nodes, rollup: computeRollup(nodes), dailyTargetHours: 4, today: TODAY }), "combined");
}
const draw = (items: FocusItem[]) => renderToStaticMarkup(createElement(DueLine, { items, today: TODAY.getTime(), onOpen: vi.fn() }));

describe("the days on the line of deadlines", () => {
  it("puts every task in one place: on its day, before today, after the end, or undated", () => {
    const items = list([["a", 3], ["b", 3], ["late", -1], ["later still", -40], ["today", 0], ["end", LINE_DAYS], ["after", LINE_DAYS + 1], ["whenever", null]]);
    const { stops, later, undated } = dueLine(items);
    expect(stops.map((s) => [s.day, s.rings.length])).toEqual([[-1, 2], [0, 1], [3, 2], [LINE_DAYS, 1]]);
    expect([later, undated]).toEqual([1, 1]);
    expect(stops.flatMap((s) => s.rings).reduce((a, r) => a + r.count, 0) + later + undated).toBe(items.length);
  });

  it("lets one ring stand for the rest of a crowded day, and loses none", () => {
    const of = (n: number) => dueLine(list(Array.from({ length: n }, (_, i) => [`t${i}`, 5]))).stops[0].rings.map((r) => r.count);
    expect(of(3)).toEqual([1, 1, 1]);
    expect(of(4)).toEqual([1, 1, 2]);
    expect(of(9)).toEqual([1, 1, 7]);
  });
});

describe("the week ahead", () => {
  it("counts seven days with today, the work left in them and what is overdue", () => {
    const items = list([["late", -2, { pct_complete: 50 }], ["today", 0], ["last", 6], ["next week", 7], ["whenever", null]]);
    expect(weekAhead(items, 4)).toEqual({ overdue: 1, due: 2, hours: 5, partial: false, room: 28, until: 6 });
  });

  it("says when a task without an estimate makes the sum too small", () => {
    expect(weekAhead(list([["a", 1], ["b", 2, { est_effort: null }]]), 4)).toMatchObject({ hours: 2, partial: true });
  });
});

describe("the names on the line", () => {
  it("cuts a name to its room and leaves a short one alone", () => {
    expect(cut("Memo", 13, 100)).toBe("Memo");
    const long = cut("A very long name that no station could ever carry", 13, 100);
    expect(long).toMatch(/…$/);
    expect(textWidth(long, 13)).toBeLessThanOrEqual(100);
  });

  it("keeps the first of two names that would touch, and both where there is room", () => {
    const at = (x: number) => ({ x, y: 100, length: 120 });
    expect(fitting([at(100), at(115)], [])).toEqual([true, false]);
    expect(fitting([at(100), at(130)], [])).toEqual([true, true]);
  });

  it("leaves out a name that would run through a ring", () => {
    const rise = Math.tan((SLANT * Math.PI) / 180) * 50;
    expect(fitting([{ x: 100, y: 100, length: 120 }], [{ x: 150, y: 100 - rise, reach: 6 }])).toEqual([false]);
  });
});

describe("the line above the Focus list", () => {
  /** where the ring of each task stands */
  const places = (html: string) => new Map([...html.matchAll(/<title>([^\n<]+)[^<]*<\/title><circle class="due-reach" cx="([\d.]+)"/g)].map((m) => [m[1], Number(m[2])]));

  it("places a task as far along as its day is away", () => {
    const at = places(draw(list([["a", 0], ["b", 7], ["c", 14], ["d", 21]])));
    const step = at.get("b")! - at.get("a")!;
    expect(step).toBeGreaterThan(200);
    expect(at.get("c")! - at.get("b")!).toBeCloseTo(step, 0);
    expect(at.get("d")! - at.get("c")!).toBeCloseTo(step, 0);
  });

  it("gives the wide ring to the first task that can be worked on", () => {
    const html = draw(list([["stuck", 1, { status: "blocked", priority: 50 }], ["go", 2], ["wait", 9]]));
    expect(html.match(/r="8"/g)).toHaveLength(1);
    expect(html).toMatch(/data-next="true"[^>]*><title>go\n/);
    expect(html).toContain('data-blocked="true"');
  });

  it("always names the task to do next, however crowded the days are", () => {
    for (const now of [560, 700, 900, 1600]) {
      width.now = now;
      const html = draw(list(Array.from({ length: 22 }, (_, i) => [`Task number ${i}`, i, { priority: i === 9 ? 50 : 20 }])));
      expect(html, String(now)).toMatch(/data-next="true"[^>]*>(?:(?!<\/g>).)*<text class="due-name"/s);
      expect(html).not.toMatch(/NaN|undefined/);
    }
    width.now = 1200;
  });

  it("shows no broken stretch while nothing is overdue, and nothing at all without a date or without room", () => {
    expect(draw(list([["a", -3]]))).toContain("due-late");
    expect(draw(list([["a", 3]]))).not.toContain("due-late");
    const empty = '<div class="metro" aria-hidden="true"></div>';
    expect(draw(list([["a", null], ["b", 90]]))).toBe(empty);
    width.now = 500;
    expect(draw(list([["a", 3]]))).toBe(empty);
    width.now = 1200;
  });
});
