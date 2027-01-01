import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { StudyBars, timeAxis } from "../components/dashboard/StudyChart";
import { Worn } from "../components/ui/Worn";
import { UNASSIGNED } from "../lib/stats";
import { fmtDate } from "../lib/time";
import { useApp } from "../store/app";

const series = {
  keys: [{ key: "a", name: "A", color: "#6366f1" }, { key: "b", name: "B", color: "#0ea5e9" }, { key: UNASSIGNED, name: UNASSIGNED, color: null }],
  rows: Array.from({ length: 14 }, (_, i) => ({ bucket: `2026-11-${String(i + 1).padStart(2, "0")}`, a: i % 3, b: i === 4 ? 0 : 0.5, [UNASSIGNED]: i === 13 ? 1 : 0 })),
};
const draw = (w: number, target: number | null = 4) => renderToStaticMarkup(createElement(StudyBars, { series, target, w, at: null }));
const bars = (html: string) => [...html.matchAll(/class="study-bar" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map((m) => m.slice(1).map(Number));

describe("the chart of the hours studied", () => {
  // the dates below are of 2026; read in another year they carry it and are wider
  beforeAll(() => void vi.useFakeTimers({ now: new Date(2026, 10, 15), toFake: ["Date"] }));
  afterAll(() => void vi.useRealTimers());

  it("draws a bar for every project with hours on a day, as high as the hours are", () => {
    const html = draw(1000);
    const all = bars(html);
    expect(all).toHaveLength(series.rows.reduce((n, r) => n + [r.a, r.b, r[UNASSIGNED]].filter((v) => Number(v) > 0).length, 0));
    const hours = series.rows.reduce((n, r) => n + Number(r.a) + Number(r.b) + Number(r[UNASSIGNED]), 0);
    // four hours are the whole height, which is 192
    expect(all.reduce((n, [, , , high]) => n + high, 0)).toBeCloseTo((hours / 4) * 192, 3);
    expect(html).toContain("target 4h");
    expect(html).not.toMatch(/NaN|undefined/);
  });

  it("names the target beside the bars and never on one", () => {
    const html = draw(1000);
    const at = Number(html.match(/class="target-label" x="([\d.]+)"/)![1]);
    expect(at).toBeGreaterThan(Math.max(...bars(html).map(([x, , wide]) => x + wide)));
    expect(at + "target 4h".length * 6.6).toBeLessThanOrEqual(1000);
    // without a target the bars take the whole width
    expect(Math.max(...bars(draw(1000, null)).map(([x]) => x))).toBeGreaterThan(Math.max(...bars(html).map(([x]) => x)));
  });

  it("stacks the projects of a day without a gap", () => {
    const columns = new Map<number, number[][]>();
    for (const b of bars(draw(1000))) columns.set(b[0], [...(columns.get(b[0]) ?? []), b]);
    for (const stack of columns.values()) {
      expect(stack[0][1] + stack[0][3]).toBeCloseTo(210, 6);
      for (let i = 1; i < stack.length; i++) expect(stack[i][1] + stack[i][3]).toBeCloseTo(stack[i - 1][1], 6);
    }
  });

  it("drops dates that would touch each other, and never the last one", () => {
    const dates = (w: number) => [...draw(w).matchAll(/text-anchor="middle">([^<]+)</g)].map((m) => m[1]);
    expect(dates(1000)).toHaveLength(14);
    expect(dates(360).length).toBeLessThan(8);
    expect(dates(360).at(-1)).toBe(dates(1000).at(-1));
  });

  it("keeps one unit on its axis", () => {
    expect(timeAxis(0.6).minutes).toBe(true);
    expect(timeAxis(12.4)).toEqual({ minutes: false, ticks: [0, 4, 8, 12, 16] });
    expect(timeAxis(0).ticks.length).toBeGreaterThan(1);
  });
});

describe("a picture that belongs to one skin", () => {
  it("is in the page only while that skin is worn", () => {
    const worn = useApp.getInitialState().settings.skin;
    for (const by of ["louvre", "kyoto", "paris", "vietnam"] as const) expect(renderToStaticMarkup(createElement(Worn, { by, children: "here" }))).toBe(by === worn ? "here" : "");
  });
});

describe("dates", () => {
  it("read as the browser would write them, and a broken one does not stop the page", () => {
    const d = new Date(2026, 10, 5);
    for (const form of [{}, { month: "short", day: "numeric" }, { weekday: "short" }] as Intl.DateTimeFormatOptions[]) expect(fmtDate(d, form)).toBe(d.toLocaleDateString(undefined, form));
    expect(fmtDate(new Date(NaN))).toBe("\u2013");
  });
});
