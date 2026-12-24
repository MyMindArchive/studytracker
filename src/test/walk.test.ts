import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Easel, rungAt } from "../components/walk/Easel";
import { GreenRoom } from "../components/walk/GreenRoom";
import { Metro } from "../components/walk/Metro";
import { Plan } from "../components/walk/Plan";
import { Stairs } from "../components/walk/Stairs";
import { Store } from "../components/walk/Store";
import { sectionId, Workbench } from "../components/walk/Workbench";
import { hang, PAINTINGS, wallOf } from "../lib/paintings";
import { computeRollup } from "../lib/rollup";
import { VICTORY } from "../lib/victory";
import { finishedWorks, floorPlan, halls, roomier, roomOf, spread, uncross } from "../lib/walk";
import type { DbNode, PctHistory, RollupMode, Session } from "../types";

// the plan draws itself once it knows its width, which a page made of text does not have
vi.mock("../lib/resize", async (real) => ({ ...(await real<typeof import("../lib/resize")>()), useWidth: () => [{ current: null }, 900] }));

function node(p: Partial<DbNode> & { id: string }): DbNode {
  return {
    parent_id: null, name: p.id, depth: 0, sort_order: 0, est_effort: null, pct_complete: 0, deadline: null, planned_start: null, status: null, priority: null, note: null,
    created_at: "2026-10-01T08:00:00.000Z", updated_at: "2026-10-01T08:00:00.000Z", weight: 1, rollup_mode: null, unit: null, hours_per_unit: null, weekly_target_hours: null, color: "#6366f1", ...p,
  };
}
const session = (id: string, node_id: string | null, minutes: number) =>
  ({ id, node_id, cycle_id: null, mode: "single", planned_seconds: minutes * 60, actual_seconds: minutes * 60, started_at: "2026-10-05T08:00:00.000Z", ended_at: "2026-10-05T09:00:00.000Z", ended_reason: "completed", note: null, source: "timer" }) as Session;

const TREE = [
  node({ id: "thesis" }),
  node({ id: "read", parent_id: "thesis", depth: 1, sort_order: 0, est_effort: 5, pct_complete: 80, weight: 3 }),
  node({ id: "write", parent_id: "thesis", depth: 1, sort_order: 1, est_effort: 15, weight: 1 }),
  node({ id: "intro", parent_id: "write", depth: 2, sort_order: 0, est_effort: 5, pct_complete: 50 }),
  node({ id: "rest", parent_id: "write", depth: 2, sort_order: 1, est_effort: 10, pct_complete: 10 }),
  node({ id: "idea", sort_order: 1 }),
  node({ id: "licence", sort_order: 2 }),
  node({ id: "theory", parent_id: "licence", depth: 1, pct_complete: 100 }),
];

describe("the plan at the entrance", () => {
  it("colours as much of a wing as its project is done, by every way of adding up", () => {
    for (const mode of ["even", "weight", "effort"] as RollupMode[]) {
      const rollup = computeRollup(TREE, mode);
      const wings = floorPlan(TREE, rollup);
      expect(wings.map((w) => w.id), mode).toEqual(["thesis", "idea"]);
      for (const w of wings) {
        expect(w.rooms.reduce((a, r) => a + r.share, 0), mode).toBeCloseTo(1);
        expect(w.rooms.reduce((a, r) => a + r.share * r.done, 0) * 100, `${w.id} by ${mode}`).toBeCloseTo(rollup.get(w.id)!.pct);
      }
    }
  });

  it("gives a project without tasks one room of its own", () => {
    expect(floorPlan(TREE, computeRollup(TREE))[1].rooms).toEqual([{ id: "idea", name: "idea", share: 1, done: 0 }]);
  });

  it("finds the room of a task however deep it sits", () => {
    expect(["rest", "write", "thesis", null, "gone"].map((id) => roomOf(id, TREE))).toEqual(["write", "write", "thesis", null, null]);
  });

  it("has room for ten wings, and says how many more are in the list", () => {
    const wings = (n: number) => floorPlan(...(() => { const nodes = Array.from({ length: n }, (_, i) => node({ id: `wing-${i}.`, sort_order: i })); return [nodes, computeRollup(nodes)] as const; })());
    const html = (n: number) => renderToStaticMarkup(createElement(Plan, { wings: wings(n), to: null, here: false, onOpen: vi.fn(), onPoint: vi.fn() }));
    for (let i = 0; i < 10; i++) expect(html(10)).toContain(`wing-${i}.`);
    expect(html(10)).not.toContain("more in the list");
    expect(html(12)).toContain("2 more in the list");
  });

  it("draws one way, and leaves the names of the rooms to the list and to the one pointed at", () => {
    const wings = floorPlan(TREE, computeRollup(TREE));
    const html = renderToStaticMarkup(createElement(Plan, { wings, to: "write", here: true, onOpen: vi.fn(), onPoint: vi.fn() }));
    expect(html.match(/class="plan-way"/g)).toHaveLength(1);
    for (const name of ["thesis", "idea"]) expect(html).toContain(`>${name}<`);
    for (const name of ["read", "write"]) expect(html).not.toContain(name);
    // both ends of the way: the door of the pyramid, and the pin in the middle of the room
    const pin = html.match(/class="plan-pin" cx="([\d.]+)" cy="([\d.]+)"/)!;
    expect(html.match(/class="plan-way" d="([^"]+)"/)![1].endsWith(`H${pin[1]}`)).toBe(true);
    expect(html).not.toMatch(/NaN|undefined/);
    expect(renderToStaticMarkup(createElement(Plan, { wings, to: null, here: false, onOpen: vi.fn(), onPoint: vi.fn() }))).not.toContain('class="plan-way"');
  });

  it("gathers the tasks of a large project, and the way finds into every room", () => {
    const nodes = [2, 9, 12, 3].flatMap((n, i) => [node({ id: `p${i}`, sort_order: i }), ...Array.from({ length: n }, (_, k) => node({ id: `p${i}t${k}`, parent_id: `p${i}`, depth: 1, sort_order: k, pct_complete: k % 2 ? 100 : 30 }))]);
    const wings = floorPlan(nodes, computeRollup(nodes));
    const html = (to: string) => renderToStaticMarkup(createElement(Plan, { wings, to, here: false, onOpen: vi.fn(), onPoint: vi.fn() }));
    const wide = (kind: string) => [...html("p2t1").matchAll(new RegExp(`class="${kind}"[^>]* width="([\\d.]+)"`, "g"))].map((m) => +m[1]);
    // the colour covers the percent, in a hall as in a room
    expect(wide("plan-done").reduce((a, v) => a + v, 0)).toBeCloseTo(wings.reduce((a, l, i) => a + l.done * wide("plan-floor")[i], 0), 3);
    expect(html("p2t0")).toContain("6 done");
    for (const to of nodes.filter((n) => n.parent_id).map((n) => n.id)) {
      const pin = html(to).match(/class="plan-pin" cx="([\d.]+)" cy="([\d.]+)"/)!;
      expect(html(to).match(/class="plan-way" d="([^"]+)"/)![1]).toMatch(new RegExp(` ${pin[2]}H${pin[1]}$`));
      expect(html(to)).not.toMatch(/NaN|undefined|Infinity/);
    }
  });

  it("gives more room to those with the most tasks when there is not enough for all", () => {
    expect(roomier([8, 7, 12], () => true)).toEqual([true, false, true]);
    expect(roomier([8, 7, 12, 8], (_, large) => large <= 2)).toEqual([false, false, true, false]);
    expect(roomier([20, 20], (_, large) => large === 0)).toEqual([false, false]);
  });

  it("keeps apart the tasks that matter now, what is done before them and the rest after them", () => {
    const rooms = (done: number[]) => done.map((d, i) => ({ id: `${i}`, name: `n${i}`, share: 1 / done.length, done: d }));
    const drawn = (done: number[], to: string | null) => halls(rooms(done), to).map((h) => h.tasks.map((t) => +t.id));
    expect(drawn([1, 1, 0.5, 0, 0, 0, 0], "3")).toEqual([[0], [1], [2], [3], [4], [5], [6]]);
    expect(drawn([1, 1, 0.5, 0, 0, 0, 0, 0, 0], "3")).toEqual([[0, 1], [2], [3], [4], [5, 6, 7, 8]]);
    expect(drawn([1, 0, 0, 0, 0, 0, 0, 0.2, 1], "5")).toEqual([[0, 8], [1], [5], [7], [2, 3, 4, 6]]);
    // the open task has a room even if it is done, and a hall of one is a room
    expect(drawn([1, 1, 1, 1, 1, 1, 1, 1, 0], "2")).toEqual([[0, 1, 3, 4, 5, 6, 7], [2], [8]]);
    expect(drawn([1, 0, 0, 0, 0, 0, 0, 0], null)[0]).toEqual([0]);
    const all = halls(rooms([1, 1, 0.5, 0.4, 0.3, 0.2, 0.1, 0]), null);
    expect(all.reduce((a, h) => a + h.share, 0)).toBeCloseTo(1);
    expect(all.reduce((a, h) => a + h.share * h.done, 0)).toBeCloseTo(3.5 / 8);
  });
});

describe("marks on a line", () => {
  it("move apart no further than they have to, in their own order", () => {
    expect(spread([10, 50, 90], 20)).toEqual([10, 50, 90]);
    expect(spread([50, 50], 20)).toEqual([40, 60]);
    const crowd = spread([80, 10, 78, 82], 20);
    expect(crowd[1]).toBe(10);
    const sorted = [...crowd].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) expect(sorted[i] - sorted[i - 1]).toBeGreaterThanOrEqual(20 - 1e-9);
    expect(crowd[2]).toBeLessThan(crowd[0]);
  });

  it("stay between the ends", () => {
    const at = spread([99, 99, 99], 20, 0, 100);
    expect(Math.max(...at)).toBeLessThanOrEqual(100);
    expect(Math.min(...spread([1, 1, 1], 20, 0, 100))).toBeGreaterThanOrEqual(0);
    expect(spread([], 20, 0, 100)).toEqual([]);
  });
});

/** Whether two lines cross each other somewhere along their way. */
const crossing = ([a, b, c, d]: number[], [e, f, g, h]: number[]) => {
  const side = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) => (qx - px) * (ry - py) - (qy - py) * (rx - px);
  return side(a, b, c, d, e, f) * side(a, b, c, d, g, h) < 0 && side(e, f, g, h, a, b) * side(e, f, g, h, c, d) < 0;
};

describe("lines from marks to their places", () => {
  it("never cross, and every mark keeps a place of its own", () => {
    const from: [number, number][] = [[0, 0], [0, 10], [0, 20], [5, 5]];
    const to: [number, number][] = [[50, 20], [50, 0], [60, 10], [55, -10]];
    const at = uncross(from, to);
    expect([...at].sort()).toEqual([0, 1, 2, 3]);
    const lines = from.map((p, i) => [...p, ...to[at[i]]]);
    for (let i = 0; i < lines.length; i++) for (let j = 0; j < i; j++) expect(crossing(lines[i], lines[j])).toBe(false);
    expect(uncross([], [])).toEqual([]);
  });
});

describe("the stairs", () => {
  const climbing = [0, 34, 62, 88, 88, 99.6].map((pct, i) => ({ id: `t${i}`, name: `Task ${i}`, pct, color: "#123456" }));
  const html = renderToStaticMarkup(createElement(Stairs, { climbing, onOpen: vi.fn() }));

  it("stand one task on every step it has earned, and nobody on the landing before it is done", () => {
    const feet = [...html.matchAll(/class="climber" transform="translate\(([\d.-]+) ([\d.-]+)\)/g)].map((m) => Number(m[2])).sort((a, b) => b - a);
    // the picture is 680 high, the foot of the stairs at 664, a step 14 high
    expect(feet.map((y) => (664 - y) / 14)).toEqual([0, 6, 12, 17, 17, 19]);
  });

  it("have no two lines that cross, whoever stands where", () => {
    // every crowd of six out of these, from all waiting to all nearly there
    const steps = [0, 0, 5, 12, 40, 41, 74, 76, 93, 99];
    for (let k = 0; k < 40; k++) {
      const six = Array.from({ length: 6 }, (_, i) => ({ id: `${i}`, name: `${i}`, pct: steps[(k * 7 + i * (1 + (k % 9))) % steps.length], color: "#123456" }));
      const lead = renderToStaticMarkup(createElement(Stairs, { climbing: six, onOpen: vi.fn() })).match(/class="stairs-lead" d="([^"]+)"/)![1];
      const lines = lead.split("M").slice(1).map((l) => l.split(/[L ]/).map(Number));
      expect(lines).toHaveLength(6);
      for (let i = 0; i < 6; i++) for (let j = 0; j < i; j++) expect(crossing(lines[i], lines[j]), six.map((s) => s.pct).join(" ")).toBe(false);
    }
  });

  it("mark the first of the list and only that one", () => {
    expect(html.match(/data-first="true"/g)).toHaveLength(1);
    expect(html).not.toMatch(/NaN|undefined/);
  });

  it("lead to a statue of whole shapes", () => {
    expect(VICTORY.length).toBeGreaterThan(10);
    for (const s of VICTORY) expect(s.d).toMatch(/^M(?!.*(NaN|undefined))/);
  });
});

describe("the wall", () => {
  const ids = Array.from({ length: PAINTINGS.length + 1 }, (_, i) => `project-${i * 37}`);

  it("has a different painting for each of ten projects", () => {
    expect(PAINTINGS.length).toBeGreaterThanOrEqual(10);
    expect(new Set(PAINTINGS.map((p) => p.after)).size).toBe(PAINTINGS.length);
  });

  it("shows every painting once before one comes back", () => {
    const wall = hang(ids);
    expect(new Set(ids.slice(0, PAINTINGS.length).map((id) => wall.get(id))).size).toBe(PAINTINGS.length);
    expect(wall.get(ids[PAINTINGS.length])).toBe(wall.get(ids[0]));
  });

  it("keeps a project's painting when another is added or the list is sorted anew", () => {
    const nodes = ids.map((id, i) => node({ id, created_at: `2026-01-${String(i + 1).padStart(2, "0")}T08:00:00.000Z` }));
    const all = wallOf(nodes);
    expect(wallOf([...nodes].reverse())).toEqual(all);
    const before = wallOf(nodes.slice(0, 4));
    for (const [id, at] of before) expect(all.get(id)).toBe(at);
    // a task is not a project
    expect(wallOf([...nodes, node({ id: "task", parent_id: ids[0], created_at: "2026-01-01T00:00:00.000Z" })])).toEqual(all);
  });
});

describe("the studio", () => {
  it("has the painter on the step of the ladder from which the brush meets the paint", () => {
    // the higher the paint, the smaller the number and the higher the step; near the floor nobody climbs
    expect(rungAt(700)).toBe(0);
    const steps = [560, 500, 440, 380, 320, 270].map(rungAt);
    for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeGreaterThan(steps[i - 1]);
    // and the brush is never further from the line than half a step
    for (let y = 280; y <= 516; y += 4) expect(Math.abs(752 - rungAt(y) * 30 - 236 - y)).toBeLessThanOrEqual(15);
  });

  it("says how far the session is only once there is one", () => {
    const at = (share: number, label?: string) => renderToStaticMarkup(createElement(Easel, { painting: 2, share, round: share, label }));
    expect(at(0)).not.toContain("0%");
    expect(at(0.62, "of 25 min")).toContain("62%");
    expect(at(0.62, "of 25 min")).toContain(PAINTINGS[2].after.replace("'", "&#x27;"));
    expect(renderToStaticMarkup(createElement(Easel, { painting: null, share: 0.2, round: 0.25 }))).toContain("The court of the Louvre");
  });
});

describe("the store", () => {
  it("keeps the newest twelve and says how many more there are", () => {
    const sessions = Array.from({ length: 15 }, (_, i) => session(`s${i}`, null, 10 + i));
    const html = renderToStaticMarkup(createElement(Store, { sessions, ticked: new Set(["s1"]), onTick: vi.fn() }));
    expect(html.match(/class="store-work"/g)).toHaveLength(12);
    expect(html.match(/data-ticked="true"/g)).toHaveLength(1);
    expect(html).toContain("3 more in the list");
    expect(html).toContain("--min:12");
  });
});

describe("the green room", () => {
  const nodes = [...TREE, node({ id: "excel", sort_order: 3, pct_complete: 100, updated_at: "2026-09-01T08:00:00.000Z" })];
  const history = [
    { id: "h1", node_id: "theory", pct: 100, changed_at: "2026-11-02T08:00:00.000Z" },
    { id: "h2", node_id: "read", pct: 100, changed_at: "2026-11-09T08:00:00.000Z" },
  ] as PctHistory[];

  it("holds every project at 100%, the last one first, with its hours", () => {
    const works = finishedWorks(nodes, computeRollup(nodes), history, [session("a", "theory", 90), session("b", "read", 60)]);
    expect(works.map((w) => [w.id, w.on.toISOString().slice(0, 10), w.hours])).toEqual([["licence", "2026-11-02", 1.5], ["excel", "2026-09-01", 0]]);
    const html = renderToStaticMarkup(createElement(GreenRoom, { works, wall: wallOf(nodes) }));
    expect(html.match(/class="canvas"/g)).toHaveLength(2);
    expect(html).toContain("2 projects");
  });

  it("is a free wall as long as nothing is finished", () => {
    const html = renderToStaticMarkup(createElement(GreenRoom, { works: [], wall: new Map() }));
    expect(html).toContain("This wall is free");
    expect(html).not.toContain('class="canvas"');
  });
});

describe("the workshop", () => {
  it("has a tool for every section of the settings, and no tool without one", () => {
    const view = readFileSync(new URL("../components/settings/SettingsView.tsx", import.meta.url), "utf8");
    const sections = [...view.matchAll(/<Section\s+title="([^"]+)"/g)].map((m) => sectionId(m[1])).sort();
    const tools = [...renderToStaticMarkup(createElement(Workbench)).matchAll(/<span>([^<]+)<\/span>/g)].map((m) => sectionId(m[1].replace("&amp;", "&"))).sort();
    expect(tools.length).toBeGreaterThan(5);
    expect(tools).toEqual(sections);
  });
});

describe("the words in the rooms", () => {
  const css = readFileSync(new URL("../index.css", import.meta.url), "utf8");
  const skin = css.slice(css.indexOf("Skin: Louvre"), css.indexOf("Skin: Paris"));
  const light = (rgb: number[]) => {
    const [r, g, b] = rgb.map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const contrast = (a: number[], b: number[]) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
  /** a token's value, in the order the themes are written: light, then dark */
  const token = (name: string) => [...skin.matchAll(new RegExp(`--${name}: (#[0-9a-f]{6}|\\d+%)`, "g"))].map((m) => m[1]);

  it("read at 4.5:1 on the plan, by day and by night", () => {
    for (const theme of [0, 1]) for (const under of ["plan", "plan-floor"]) expect(contrast(rgb(token("plan-ink")[theme]), rgb(token(under)[theme])), under).toBeGreaterThanOrEqual(4.5);
  });

  it("read at 4.5:1 on the wall and the stone of the stairs", () => {
    for (const theme of [0, 1]) for (const under of ["hall", "hall-far", "hall-stairs"]) expect(contrast(rgb(token("hall-ink")[theme]), rgb(token(under)[theme])), under).toBeGreaterThanOrEqual(4.5);
  });
});

describe("the map of the Paris skin", () => {
  const wings = floorPlan(TREE, computeRollup(TREE));
  const map = (lines = wings, next: string | null = null) => renderToStaticMarkup(createElement(Metro, { lines, next, onOpen: vi.fn() }));

  it("inks as much of a line as its project is done, and gives every project the same length", () => {
    const html = map();
    const length = (cls: string, part: string) => [...part.matchAll(new RegExp(`class="${cls}" d="M([\\d.]+) [\\d.]+H([\\d.]+)"`, "g"))].reduce((a, m) => a + Number(m[2]) - Number(m[1]), 0);
    const parts = html.split('class="metro-lead"').slice(1);
    expect(parts).toHaveLength(wings.length);
    const whole = length("metro-open", parts[0]);
    expect(whole).toBeGreaterThan(300);
    parts.forEach((part, i) => {
      expect(length("metro-open", part)).toBe(whole);
      expect(length("metro-done", part) / whole, wings[i].name).toBeCloseTo(wings[i].done, 2);
    });
    expect(html).not.toMatch(/NaN|undefined/);
  });

  it("marks one stop as the next one, and none when there is none", () => {
    expect(map(wings, "write").match(/r="8"/g)).toHaveLength(1);
    expect(map().match(/r="8"/g)).toBeNull();
  });

  it("has room for ten lines, says how many more there are, and is gone without any", () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ ...wings[0], id: `line-${i}` }));
    expect(map(many).match(/class="metro-lead"/g)).toHaveLength(10);
    expect(map(many)).toContain("2 more in the list");
    expect(map(many.slice(0, 10))).not.toContain("more in the list");
    expect(map([])).toBe('<div class="metro" aria-hidden="true"></div>');
  });
});
