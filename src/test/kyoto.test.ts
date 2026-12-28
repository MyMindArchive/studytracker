import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it, vi } from "vitest";
import { Avenue } from "../components/kyoto/Avenue";
import { Chest } from "../components/kyoto/Chest";
import { Festival } from "../components/kyoto/Festival";
import { RoundWindow } from "../components/kyoto/RoundWindow";
import { Forge } from "../components/kyoto/Forge";
import { applyTheme, turnEvening } from "../store/app";
import { Parade } from "../components/kyoto/Parade";
import { GardenPath } from "../components/kyoto/GardenPath";
import { Parcels } from "../components/kyoto/Parcels";
import { ON_THE_SHELF, Shelves } from "../components/kyoto/Shelves";
import { StampBook } from "../components/kyoto/StampBook";
import { StoneGarden } from "../components/kyoto/StoneGarden";
import { HoldAir, Weather } from "../components/kyoto/Weather";
import { sectionId } from "../components/walk/Workbench";
import catPlaces from "../lib/cat.json";
import pond from "../lib/pond.json";
import { Cat } from "../components/kyoto/Cat";
import { Pond } from "../components/kyoto/Pond";
import { AVENUES, blossoms, BLOW, catPose, FORGE_CELLS, chestSteps, cloth, LARGEST, nightOf, nightSeasonOf, pages, parcel, PARCELS, PETALS, POND_BOUGHS, POND_ENDS, POND_LAMPS, pondStation, posts, seasonOf, shelve, SHOW, sky, STEELS, strands, WINDOW_STEPS, windowBox, windowStep } from "../lib/kyoto";
import forge from "../lib/forge.json";
import parade from "../lib/parade.json";
import { farFrom, ghostPlace, isSecond, PARADE_GONE, PARADE_LAST, PARADE_ORDER, paradeLight, paradeStep, paradeWalk, placeStyle } from "../lib/kyoto";
import { PAINTINGS } from "../lib/paintings";
import { spread, type Wing } from "../lib/walk";
import type { Season, Session } from "../types";

vi.mock("../lib/resize", async (real) => ({ ...(await real<typeof import("../lib/resize")>()), useWidth: () => [{ current: null }, 1200] }));

const session = (id: string, minutes: number): Session => ({ id, node_id: null, cycle_id: null, mode: "single", planned_seconds: minutes * 60, actual_seconds: minutes * 60, started_at: "2026-10-05T08:00:00.000Z", ended_at: "2026-10-05T09:00:00.000Z", ended_reason: "completed", note: null, source: "timer", tz_offset: 0 });

describe("the seasons of the Kyoto skin", () => {
  it("follow the date, with red maples until the end of the year", () => {
    const by = Array.from({ length: 12 }, (_, m) => seasonOf(new Date(2026, m, 15)));
    expect(by).toEqual(["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "summer", "autumn", "autumn", "autumn"]);
  });

  it("are offered in the settings, where only the skin with trees shows them", () => {
    const view = readFileSync(new URL("../components/settings/SettingsView.tsx", import.meta.url), "utf8");
    const css = readFileSync(new URL("../index.css", import.meta.url), "utf8");
    expect(view).toMatch(/className="season-field">\s*<Options label="Season"/);
    expect(css).toMatch(/\.season-field \{ display: none; \}/);
    expect([...css.matchAll(/html\[data-skin="(\w+)"\] \.season-field/g)].map((m) => m[1])).toEqual(["kyoto"]);
  });

  it("have every picture they ask for", () => {
    const css = readFileSync(new URL("../index.css", import.meta.url), "utf8");
    const asked = [...new Set([...css.matchAll(/\.\/assets\/kyoto\/([\w-]+\.\w+)/g)].map((m) => m[1]))];
    expect(asked.length).toBeGreaterThan(80);
    expect(asked.filter((name) => !existsSync(new URL(`../assets/kyoto/${name}`, import.meta.url)))).toEqual([]);
  });
});

describe("the prints of the Kyoto skin", () => {
  // the drawings themselves, before they are printed: art/kyoto writes them as SVG and needs no browser for that
  const load = createRequire(import.meta.url);
  const { S } = load("../../art/kyoto/layers.cjs") as { S: Record<string, () => [number, number, string]> };
  const { setN } = load("../../art/kyoto/kit.cjs") as { setN: (night: boolean) => void };
  const { inks } = load("../../art/kyoto/seasons.cjs") as { inks: (season: string) => { sky: [number, string][]; field: string[] } };
  const draw = (name: string, night: boolean) => {
    setN(night);
    const [, , svg] = S[name]();
    setN(false);
    return svg;
  };

  it("keep everything that grows or walks out of the river, in every season", () => {
    // a drawing that puts something in the water throws instead of being drawn
    for (const season of ["spring", "summer", "autumn", "winter"]) for (const night of [false, true]) expect(() => draw(`city-${season}`, night), `${season}, night ${night}`).not.toThrow();
    // and the tree close by is not there in the layout where the picture ends in the river
    const css = readFileSync(new URL("../index.css", import.meta.url), "utf8");
    expect(css).toMatch(/@container dash \(width < 62rem\) \{(?:(?!@container)[\s\S])*\.city-near \{ display: none; \}/);
  });

  it("are brighter in summer than in spring", () => {
    const light = (hex: string) => [1, 3, 5].reduce((sum, i, n) => sum + parseInt(hex.slice(i, i + 2), 16) * [0.2126, 0.7152, 0.0722][n], 0);
    const [spring, summer] = ["spring", "summer"].map((season) => [...inks(season).sky.map(([, ink]) => ink), ...inks(season).field].map(light));
    const mean = (l: number[]) => l.reduce((a, b) => a + b) / l.length;
    expect(mean(summer)).toBeGreaterThan(mean(spring));
  });

  it("have fireworks on a summer's night and at no other time", () => {
    const line = "#F7B75E"; // the gold of their lines, which nothing else has
    for (const scene of ["city", "garden", "veranda"])
      for (const season of ["spring", "summer", "autumn", "winter"])
        for (const night of [false, true]) expect(draw(`${scene}-${season}`, night).includes(line), `${scene}, ${season}, night ${night}`).toBe(season === "summer" && night);
  });
});

describe("an avenue", () => {
  it("is there for every place on the wall", () => {
    expect(AVENUES).toHaveLength(PAINTINGS.length);
    expect(new Set(AVENUES.map((a) => a.kanji)).size).toBe(AVENUES.length);
  });

  it("is clear up to what is done, misty up to where the pace gets, and cloudy after that", () => {
    const html = (parts: { from: number; to: number; color: string; soft?: boolean }[]) => renderToStaticMarkup(createElement(Avenue, { parts, no: 2, color: "red" }));
    const some = html([{ from: 0, to: 0.4, color: "red" }, { from: 0.4, to: 0.62, color: "red", soft: true }]);
    expect(some).toContain("--now:0.4;--lands:0.62");
    for (const layer of ["avenue-clear", "avenue-mist", "avenue-cloud"]) expect(some).toContain(layer);
    const all = html([{ from: 0, to: 1, color: "red" }]);
    expect(all).not.toMatch(/avenue-mist|avenue-cloud/);
    const none = html([]);
    expect(none).toContain("--now:0;--lands:0");
    expect(none).not.toMatch(/avenue-mist|avenue-clear/);
  });
});

describe("the garden path", () => {
  it("hangs the labels so that no post crosses one, however close the lanterns are", () => {
    for (const pcts of [[63, 40, 51, 44, 43, 3], [50, 50, 50, 50, 50, 50], [0, 0, 100], [10]]) {
      const p = posts(pcts, 0.03, spread);
      expect(p.map((x) => x.i).sort()).toEqual(pcts.map((_, i) => i));
      for (const a of p)
        for (const b of p) {
          if (a === b) continue;
          // the label of `a` runs away from its post; every post on that side has to start lower than it
          if (a.side === "left" ? b.at < a.at : b.at > a.at) expect(b.level, `${b.i} beside ${a.i} of ${pcts}`).toBeGreaterThan(a.level);
        }
    }
  });

  it("lights the lantern of the first task only", () => {
    const climbing = [63, 40, 51].map((pct, i) => ({ id: `t${i}`, name: `Task ${i}`, pct, color: "red" }));
    const html = renderToStaticMarkup(createElement(GardenPath, { climbing, onOpen: () => {} }));
    expect(html.match(/data-next="true"[\s\S]*?<\/div>/)![0]).toContain("Task 0");
    expect(html.match(/data-next="true"/g)).toHaveLength(1);
    expect(html.match(/path-stone/g)).toHaveLength(20);
  });
});

describe("the step chest", () => {
  const wing = (id: string, shares: [number, number][]): Wing =>
    ({ id, name: id, color: "#6366f1", done: shares.reduce((a, [s, d]) => a + s * d, 0), rooms: shares.map(([share, done], i) => ({ id: `${id}${i}`, name: `${id} ${i}`, share, done })) }) as Wing;

  it("has a drawer as wide as the task counts, dyed as far as it is done, and opens one", () => {
    const html = renderToStaticMarkup(createElement(Chest, { wings: [wing("a", [[0.25, 1], [0.75, 0.2]])], to: "a1", here: true, onOpen: () => {}, onPoint: () => {} }));
    expect(html).toContain("flex-grow:0.25;--done:1");
    expect(html).toContain("flex-grow:0.75;--done:0.2");
    expect(html.match(/data-open="true"/g)).toHaveLength(1);
    expect(html).toContain("40%");
    expect(html).toContain("the framed one is open");
  });

  it("leaves the names to the list and to the line above, and speaks of a frame only when there is one", () => {
    const html = renderToStaticMarkup(createElement(Chest, { wings: [wing("a", [[0.5, 1], [0.5, 0]])], to: null, here: false, onOpen: () => {}, onPoint: () => {} }));
    expect(html).not.toContain("a 0");
    expect(html).not.toContain("framed");
    expect(html).toContain("Point at one to find it in the list");
    const view = readFileSync(new URL("../components/tree/TreeView.tsx", import.meta.url), "utf8");
    expect(view).toContain("pointed={r.node.id === pointedRow}");
    // handles on the drawers looked like a row of eyes
    expect(readFileSync(new URL("../index.css", import.meta.url), "utf8")).not.toContain("--k-pull");
  });

  it("gives a project with many drawers the whole width, at the foot of the chest, as long as it stays four rows", () => {
    const rows = (d: number[]) => {
      const { cols, wide } = chestSteps(d);
      const w = wide.filter(Boolean).length;
      return Math.floor((d.length - w) / cols) + 1 + w;
    };
    expect(chestSteps([5, 1, 7, 1])).toEqual({ cols: 2, wide: [false, false, false, false], top: 1 });
    expect(chestSteps([5, 1, 8, 1])).toEqual({ cols: 2, wide: [false, false, true, false], top: 2 });
    // no rows for all: the fullest first, and none before another that is as full
    expect(chestSteps([12, 9, 9, 9, 3]).wide).toEqual([true, false, false, false, false]);
    expect(chestSteps(Array(8).fill(20)).wide).not.toContain(true);
    for (let n = 1; n <= 10; n++) for (const many of [0, 1, 2, 5, 10]) expect(rows(Array.from({ length: n }, (_, i) => (i < many ? 8 + i : 2)))).toBeLessThanOrEqual(4);
    const html = renderToStaticMarkup(createElement(Chest, { wings: [wing("big", Array(9).fill([1 / 9, 0.5])), wing("small", [[1, 0.5]])], to: null, here: false, onOpen: () => {}, onPoint: () => {} }));
    expect(html.indexOf(">small<")).toBeLessThan(html.indexOf(">big<"));
    expect(html.match(/data-wide="true"/g)).toHaveLength(1);
  });

  it("says how many projects had no room, and is not there without any", () => {
    const many = Array.from({ length: 13 }, (_, i) => wing(`w${i}`, [[1, 0.5]]));
    expect(renderToStaticMarkup(createElement(Chest, { wings: many, to: null, here: false, onOpen: () => {}, onPoint: () => {} }))).toContain("3 more in the list");
    expect(renderToStaticMarkup(createElement(Chest, { wings: [], to: null, here: false, onOpen: () => {}, onPoint: () => {} }))).toBe("");
  });
});

describe("the stone garden", () => {
  it("is raked as far as the session, and faintly as far as the round will get", () => {
    const html = renderToStaticMarkup(createElement(StoneGarden, { share: 0.3, round: 0.5, label: "of 4 rounds" }));
    expect(html).toContain("--share:0.3;--round:0.5");
    expect(html).toContain("garden-round");
    expect(html).toContain("30%");
    expect(renderToStaticMarkup(createElement(StoneGarden, { share: 0.3, round: 0.3 }))).not.toMatch(/garden-round|garden-label/);
  });
});

describe("the forge", () => {
  const css = readFileSync(new URL("../index.css", import.meta.url), "utf8");
  type Drawn = Record<"back" | "steel" | "man" | "fire" | "fox" | "sparks", string>;
  const art = createRequire(import.meta.url)("../../art/kyoto/forge.cjs") as {
    forge: (at: object, share: number) => Drawn;
    DONE: object;
    FRAMES: { ms: number; pose: string }[];
    STEEL: number;
    cells: Record<string, unknown[]>;
    plan: Record<string, number[]>;
  };

  it("is there on an autumn night and at no other time", () => {
    for (const season of ["spring", "summer", "autumn", "winter"]) for (const dark of [false, true]) expect(nightOf(season, dark) === "forge").toBe(season === "autumn" && dark);
    expect(nightOf(undefined, true)).toBeNull();
  });

  it("draws the steel out as far as the session is, and strikes only while the clock runs", () => {
    const html = (share: number, busy: boolean, label?: string) => renderToStaticMarkup(createElement(Forge, { share, busy, label }));
    const steel = (cell: number) => `background-position:${FORGE_CELLS.steel[cell].backgroundPosition};clip-path:${FORGE_CELLS.steel[cell].clipPath}`;
    expect(html(0, false)).toContain(steel(0));
    expect(html(0.44, true, "of 25 min")).toContain(steel(11));
    expect(html(0.44, true, "of 25 min")).toContain("44%");
    expect(html(0.995, true, "of 25 min")).toContain(steel(STEELS - 1));
    expect(html(0, false)).not.toContain("garden-label");
    expect(html(0.44, false, "of 25 min")).toContain('data-busy="false"');
// what moves is not even loaded before
    for (const part of ["fire", "fox", "smith", "sparks"]) expect([...css.matchAll(new RegExp(`(\\S+ \\S+) \\{ background-image: var\\(--k-forge-${part}\\); \\}`, "g"))].map((m) => m[1])).toEqual([`.forge[data-busy="true"] .forge-${part}`]);
  });

  it("rests with the hammer on the floor, in a break and at the end too", () => {
    // the still picture is the first moment; the hammer is over her head for less than a fifth of the time
    const up = art.FRAMES.filter(({ pose }) => "ABC".includes(pose)).reduce((sum, { ms }) => sum + ms, 0);
    expect(art.FRAMES[0].pose).toBe("R");
    expect(art.DONE).toMatchObject({ pose: "R" });
    expect(up / art.FRAMES.reduce((sum, { ms }) => sum + ms, 0)).toBeLessThan(0.2);
  });

  it("lets no spark cross a face", () => {
    // the sparks are drawn in the box of the fox spirit or of the smith, which lie 32 points apart; both faces are above 526 in either
    for (const frame of art.FRAMES)
      for (const [, x, y] of art.forge(frame, 0.5).sparks.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) if (Number(x) > 452 || Number(x) < 230) expect(Number(y)).toBeGreaterThan(526);
  });

  it("has a finished sword at the end, and nobody strikes it any more", () => {
    const html = renderToStaticMarkup(createElement(Forge, { share: 1, busy: true, label: "of your 2h goal" }));
    expect(html).toContain("forge-done");
    expect(html).toContain('data-busy="false"');
    expect(html).not.toMatch(/forge-(steel|sparks|smith|fox)/);
    expect(renderToStaticMarkup(createElement(Forge, { share: 0.995, busy: true }))).not.toContain("forge-done");
    expect(renderToStaticMarkup(createElement(Forge, { share: 0.6, clock: 0.4, busy: true, label: "of 40 min" }))).toContain("40%");
    expect(art.forge(art.DONE, 1).steel).toBe("");
  });

  it("changes nothing but the steel with the session", () => {
    const [start, end] = [art.forge({}, 0), art.forge({}, 1)];
    for (const part of ["back", "man", "fire", "fox", "sparks"] as const) expect(end[part]).toBe(start[part]);
    const right = (svg: string) => Math.max(...[...svg.matchAll(/[ML]([\d.]+) /g)].map((m) => +m[1]));
    expect(right(end.steel)).toBeGreaterThan(right(start.steel) + 40);
    // the hot tip stays clear of her robe
    expect(right(end.steel)).toBeLessThan(498);
  });

  it("has cells, times and files that follow the drawing", () => {
    /** how wide and high a WebP with a clear ground is, from its header */
    const size = (name: string) => { const file = readFileSync(new URL(`../assets/kyoto/${name}.webp`, import.meta.url)); return [file.readUIntLE(24, 3) + 1, file.readUIntLE(27, 3) + 1]; };
    expect(BLOW).toEqual(art.FRAMES.map((frame, i) => [frame.ms, ...["fire", "fox", "smith", "over", "sparks"].map((part) => art.plan[part][i])]));
    expect(art.STEEL).toBe(STEELS);
    for (const [part, cells] of [["steel", STEELS] as const, ...Object.entries(art.cells).map(([part, c]) => [part, c.length] as const)]) {
      const { sheet, cells: places } = (forge.parts as Record<string, { sheet: number[]; cells: number[][] }>)[part];
      expect(places.length, part).toBe(cells);
      expect(size(`forge-${part}`), part).toEqual(sheet);
      // a graphics chip takes no picture larger than this, and unpacked it is four bytes a point
      expect(Math.max(...sheet), part).toBeLessThanOrEqual(4096);
      for (const [, , w, h, x, y] of places) expect(x + w <= sheet[0] && y + h <= sheet[1], part).toBe(true);
    }
  });
});

describe("the river festival", () => {
  const css = readFileSync(new URL("../index.css", import.meta.url), "utf8");
  const art = createRequire(import.meta.url)("../../art/kyoto/festival.cjs") as { SHOW: { at: number; span: number; q: number }[]; lightOf: (share: number) => number };
  const html = (share: number, label?: string) => renderToStaticMarkup(createElement(Festival, { share, label }));

  it("is there on a summer night and at no other time", () => {
    for (const season of ["spring", "summer", "autumn", "winter"]) for (const dark of [false, true]) expect(nightOf(season, dark) === "festival").toBe(season === "summer" && dark);
  });

  it("opens one firework after the other, and loads none before the clock starts", () => {
    expect(html(0)).not.toContain("festival-");
    // a rocket takes two seconds and not a share of the session, so none hangs there for whoever comes in between
    expect(html(0.01)).not.toContain("festival-rocket");
    expect(sky(0.005).open[0]).toBeGreaterThan(0.3);
    const lit = (share: number) => [...html(share).matchAll(/festival-ripples/g)].length;
    expect([0, 0.1, 0.2, 0.4, 0.5, 0.7, 0.8, 0.995, 1].map(lit)).toEqual([0, 1, 2, 3, 4, 5, 5, 6, 7]);
    expect(html(0.44, "of 25 min")).toContain("44%");
  });

  it("goes by the work in the sky and by the clock in the number, which goes back when minutes are added", () => {
    const added = renderToStaticMarkup(createElement(Festival, { share: 0.6, clock: 0.4, label: "of 40 min" }));
    expect(added).toContain("40%");
    expect([...added.matchAll(/festival-ripples/g)]).toHaveLength(4);
  });

  it("keeps the largest for the goal, and its rocket for whoever is there then", () => {
    expect(html(0.995)).not.toContain("festival-rise");
    // and no 100% before it is there
    expect(html(0.995, "of 25 min")).toContain("99%");
    expect(html(0.29, "of 25 min")).toContain("29%");
    expect(html(0.995)).not.toMatch(/festival-(willow|burst6)/);
    expect(html(1)).toContain("festival-willow");
    expect(html(1)).not.toContain("festival-rise");
    // it opens in front of whoever was there, not again for whoever comes back
    expect(html(1)).not.toContain(`festival-burst${LARGEST}`);
    expect(sky(1).lit).toBeGreaterThan(sky(0.995).lit + 0.2);
  });

  it("goes from small to large, low before high, and never leaves the sky without news for long", () => {
    const { SHOW: show } = art;
    expect(Math.max(...show.map((o) => o.q))).toBe(show[LARGEST].q);
    expect(show.slice(0, 5).map((o) => o.q)).toEqual(show.slice(0, 5).map((o) => o.q).sort((a, b) => a - b));
    show.slice(1, LARGEST).forEach((o, i) => expect(o.at - show[i].at - show[i].span).toBeLessThan(0.03));
  });

  it("has times and places that follow the drawing", () => {
    expect(SHOW).toEqual(art.SHOW.map(({ at, span }) => [at, span]));
    for (const share of [0, 0.1, 0.5, 0.9, 1]) expect(sky(share).lit).toBeCloseTo(art.lightOf(share));
    for (const part of ["lit", "rocket", "rise", "willow", ...SHOW.flatMap((_, i) => [`burst${i}`, `ripples${i}`, `glow${i}`])]) expect(css).toMatch(new RegExp(`\\.festival-${part} \\{ left: `));
  });
});

describe("the round window", () => {
  const css = readFileSync(new URL("../index.css", import.meta.url), "utf8");
  const art = createRequire(import.meta.url)("../../art/kyoto/window.cjs") as { room: (share: number, gone?: boolean) => string; STEPS: number; at: (share: number) => { canes: number[]; snow: boolean; white: boolean; hen: boolean; fox: boolean } };
  const html = (share: number, label?: string) => renderToStaticMarkup(createElement(RoundWindow, { share, label }));
  const steps = (share: number) => [...html(share).matchAll(/<img[^>]*window-(\d\d|done)/g)].map((m) => m[1]);

  it("is there on a winter night and at no other time, from December on when the season goes by the date", () => {
    for (const season of ["spring", "summer", "autumn", "winter"]) for (const dark of [false, true]) expect(nightOf(season, dark) === "window").toBe(season === "winter" && dark);
    const months = Array.from({ length: 12 }, (_, m) => new Date(2026, m, 15));
    expect(months.map((d) => nightOf(nightSeasonOf(d), true))).toEqual(["window", "window", "pond", "pond", "pond", "festival", "festival", "festival", "festival", "forge", "forge", "window"]);
    expect(seasonOf(months[11])).toBe("autumn"); // by day the maples are still red
  });

  it("builds step by step, shows one print at a time and none before the clock starts", () => {
    expect(steps(0)).toEqual([]);
    expect(steps(0.05)).toEqual(["01"]);
    expect(steps(0.29)).toEqual(["05"]);
    expect(html(0.29, "of 25 min")).toContain("29%");
    // a share is a decimal, and no step may come late for it
    for (let i = 0; i < WINDOW_STEPS; i++) expect(windowStep(i / WINDOW_STEPS)).toBe(i);
  });

  it("lets nobody come in before the goal", () => {
    expect(steps(0.995)).toEqual([String(WINDOW_STEPS - 1)]);
    expect(html(0.995, "of 25 min")).toContain("99%");
    expect(steps(1)).toEqual(["done"]);
    expect([0.85, 0.9, 0.95].map((s) => art.at(s))).toMatchObject([{ hen: false }, { hen: true, fox: false }, { fox: true }]);
  });

  it("is built in the order one would build it: nothing stands before the clock starts, then the whole frame, then snow, then the faces", () => {
    const steps = Array.from({ length: WINDOW_STEPS }, (_, i) => art.at(i / WINDOW_STEPS));
    expect(steps[0].canes).toEqual([0, 0]);
    steps.forEach((s, i) => {
      if (!i) return;
      s.canes.forEach((n, k) => expect(n).toBeGreaterThanOrEqual(steps[i - 1].canes[k]));
      for (const k of ["snow", "white", "hen", "fox"] as const) if (steps[i - 1][k]) expect(s[k], `${k} at ${i}`).toBe(true);
      if (s.snow) expect(s.canes).toEqual(steps[WINDOW_STEPS - 1].canes);
      if (s.hen) expect(s.white).toBe(true);
    });
  });

  it("shows the number of the clock beside what is built, and has a garden without anybody for the moment before the tea", () => {
    const later = renderToStaticMarkup(createElement(RoundWindow, { share: 0.83, clock: 0.59, label: "of 35 min" }));
    expect(later).toContain("window-16");
    expect(later).toContain("59%");
    expect(existsSync(new URL("../assets/kyoto/window-gone.webp", import.meta.url))).toBe(true);
    expect(art.room(1, true)).not.toBe(art.room(1));
  });

  it("has steps, files and places that follow the drawing", () => {
    expect(art.STEPS).toBe(WINDOW_STEPS);
    expect(new Set(Array.from({ length: WINDOW_STEPS + 1 }, (_, i) => art.room(i / WINDOW_STEPS))).size).toBe(WINDOW_STEPS + 1);
    /** the size of a WebP without a clear ground, from its header */
    const size = (name: string) => {
      const file = readFileSync(new URL(`../assets/kyoto/${name}.webp`, import.meta.url));
      return [file.readUInt16LE(26) & 0x3fff, file.readUInt16LE(28) & 0x3fff];
    };
    for (let i = 1; i <= WINDOW_STEPS; i++) {
      const [w, h] = size(i < WINDOW_STEPS ? `window-${String(i).padStart(2, "0")}` : "window-done");
      expect(parseFloat(windowBox(i).width)).toBeCloseTo((w / 1163) * 100, 1);
      expect(parseFloat(windowBox(i).height)).toBeCloseTo((h / 1338) * 100, 1);
    }
    expect(css).toMatch(/html\[data-nights="winter"\]\.dark \{ --k-window:/);
  });
});

describe("the pond", () => {
  const css = readFileSync(new URL("../index.css", import.meta.url), "utf8");
  const art = createRequire(import.meta.url)("../../art/kyoto/pond.cjs") as { PARTS: Record<string, () => string>; LAMPS: number[]; FROM: number; TO: number; M: number; BOUGHS: string[][]; flow: (name: string, more?: number) => string };
  const html = (share: number, label?: string) => renderToStaticMarkup(createElement(Pond, { share, label }));
  const seen = (share: number, part: string) => [...new Set([...html(share).matchAll(new RegExp(`<img[^>]*src="[^"]*pond-(${part}\\d)`, "g"))].map((m) => m[1]))];

  it("is there on a spring night and at no other time", () => {
    for (const season of ["spring", "summer", "autumn", "winter"]) for (const dark of [false, true]) expect(nightOf(season, dark) === "pond").toBe(season === "spring" && dark);
    expect(css).toMatch(/html\[data-nights="spring"\]\.dark \{\n\s*--k-pond:/);
  });

  it("lights one lantern for every fifth of the session, with the two beside the one that was lit last", () => {
    expect([seen(0, "lamp"), seen(0, "folk")]).toEqual([[], ["folk0"]]);
    expect([seen(0.005, "lamp"), seen(0.005, "folk")]).toEqual([["lamp0"], ["folk1"]]);
    expect([seen(0.65, "lamp").length, seen(0.65, "folk")]).toEqual([4, ["folk4"]]);
    // a share is a decimal, and no lantern may come late for it
    for (let i = 0; i < POND_LAMPS.length; i++) expect(pondStation(i / POND_LAMPS.length + (i ? 0 : 0.005))).toBe(i + 1);
    expect(html(0.65, "of 25 min")).toContain("65%");
  });

  it("lets nobody sit down before the goal, and then lights every blossom", () => {
    expect(seen(0.995, "folk")).toEqual(["folk5"]);
    expect(seen(1, "folk")).toEqual([`folk${POND_ENDS}`]);
    expect(html(1)).not.toContain("linear-gradient");
    expect(html(0)).not.toContain("pond-lit");
  });

  it("lights the cherry from left to right, and no strand goes dark again", () => {
    const at = Array.from({ length: 201 }, (_, i) => strands(i / 200));
    at.forEach((now, i) => i && now.forEach((light, k) => expect(light).toBeGreaterThanOrEqual(at[i - 1][k])));
    expect([Math.max(...at[0]), Math.min(...at[199]), Math.min(...at[200])]).toEqual([0, expect.closeTo(1, 1), 1]);
    const half = at[100];
    expect(Math.min(...half.slice(0, 24))).toBe(1);
    expect(Math.max(...half.slice(-24))).toBe(0);
    // every place on the way through a mask is behind the one before it
    for (const part of ["lit", ...POND_BOUGHS.map((b) => `${b}-lit`)]) {
      const places = [...blossoms(0.4, part)!.matchAll(/\) (-?[\d.]+)%/g)].map((m) => Number(m[1]));
      expect(places).toEqual([...places].sort((a, b) => a - b));
    }
  });

  it("has places that follow the drawing, and one water's edge in the picture and in the rules", () => {
    expect([pond.lamps, pond.crown, pond.water]).toEqual([art.LAMPS, [art.FROM, art.TO], Math.round(art.M * 1.6)]);
    expect(POND_BOUGHS.length).toBe(art.BOUGHS.length);
    expect(css).toContain(`.pond-below { position: absolute; inset: 0; clip-path: inset(${Math.round((pond.water / pond.size[1]) * 1e5) / 1e3}% 0 0)`);
    for (const name of Object.keys(pond.flows)) for (const more of [0, 1]) expect(readFileSync(new URL(`../assets/kyoto/pond-${name}${more ? "-more" : ""}.svg`, import.meta.url), "utf8").trim()).toBe(art.flow(name, more));
  });

  it("moves water and boughs with the petals, on the graphics chip alone, and lets the petals fall behind the two", () => {
    for (const name of ["pond-flow", "pond-bough", "pond-lens"]) {
      const frames = css.match(new RegExp(`@keyframes ${name} \\{(.*)\\}`))![1];
      for (const [, property] of frames.matchAll(/([a-z-]+): /g)) expect(["translate", "transform"]).toContain(property);
    }
    const order = ["pond-flow-near", "pond-bough3", 'class="petal"', "pond-above"].map((part) => html(0.5).lastIndexOf(part));
    expect(order[0]).toBeGreaterThan(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(renderToStaticMarkup(createElement(HoldAir, { season: "spring", water: true }))).toContain('title="Hold the petals and the water still"');
  });
});

describe("the parade", () => {
  const css = readFileSync(new URL("../index.css", import.meta.url), "utf8");
  type Box = [number, number, number, number];
  const art = createRequire(import.meta.url)("../../art/kyoto/parade.cjs") as { PLAN: Omit<typeof parade, "size" | "parts" | "ghosts"> & { ghosts: number }; PLACES: number[]; boxOf: (d: number) => Box; hits: (a: Box, b: Box) => boolean };
  const html = (share: number, label?: string) => renderToStaticMarkup(createElement(Parade, { share, label }));
  const steps = Array.from({ length: PARADE_GONE + 1 }, (_, i) => i);
  const seen = (step: number) => PARADE_ORDER.map((_, i) => ghostPlace(i, step)).filter((at): at is number => at !== null && at < PARADE_GONE);

  it("takes turns with the forge on autumn nights, and is there at no other time", () => {
    for (const season of ["spring", "summer", "autumn", "winter"]) for (const dark of [false, true]) for (const second of [false, true]) expect(nightOf(season, dark, second) === "parade").toBe(season === "autumn" && dark && second);
    expect(nightOf("autumn", true)).toBe("forge");
    expect(css).toMatch(/html\[data-season="autumn"\]\.dark \{[^}]*--k-parade: url\("\.\/assets\/kyoto\/parade\.webp"\)/);
  });

  it("changes the evening at noon, every day, and never under somebody who works past midnight", () => {
    const day = (d: number, h: number, m = 0) => isSecond(new Date(2026, 9, d, h, m));
    for (let d = 1; d < 80; d++) {
      expect(day(d, 20), `${d}`).toBe(!day(d + 1, 20));
      expect([day(d, 12), day(d, 23, 59), day(d + 1, 0), day(d + 1, 11, 59)]).toEqual(Array(4).fill(day(d, 20)));
    }
  });

  it("is not taken away by a setting that changes while somebody works", () => {
    const root = { dataset: {} as Record<string, string>, classList: { toggle: () => false } };
    vi.stubGlobal("document", { documentElement: root });
    vi.stubGlobal("window", { matchMedia: () => ({ matches: true, addEventListener: () => {} }) });
    vi.useFakeTimers();
    try {
      const settings = { theme: "dark", skin: "kyoto", season: "autumn", falling: true } as const;
      vi.setSystemTime(new Date(2026, 9, 5, 11, 50));
      applyTheme(settings);
      const before = root.dataset.evening;
      vi.setSystemTime(new Date(2026, 9, 5, 12, 10));
      applyTheme({ ...settings, falling: false });
      expect([root.dataset.evening, root.dataset.air]).toEqual([before, "still"]);
      turnEvening();
      expect(root.dataset.evening).not.toBe(before);
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it("follows the drawing", () => {
    const near = (a: number[], b: number[]) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i], 1));
    expect([parade.pieces, parade.order, parade.track]).toEqual([art.PLAN.pieces, art.PLAN.order, art.PLAN.track]);
    near(parade.places, art.PLACES);
    near(parade.groves, art.PLAN.groves);
    near(parade.stones, art.PLAN.stones);
    expect(parade.track.length).toBe(PARADE_GONE * parade.pieces + 1);
  });

  it("goes one place on with every step, and nobody stands before another", () => {
    expect(steps.map((i) => paradeStep(i / PARADE_GONE))).toEqual(steps);
    expect([paradeStep(0), paradeStep(0.995)]).toEqual([0, PARADE_LAST]);
    for (const step of steps) expect(new Set(seen(step)).size).toBe(seen(step).length);
    art.PLACES.forEach((a, i) => art.PLACES.slice(i + 1).forEach((b) => expect(art.hits(art.boxOf(a), art.boxOf(b)), `${a} ${b}`).toBe(false)));
    // everybody has come before the goal, and nobody ever goes back
    expect(seen(PARADE_LAST)).toHaveLength(PARADE_ORDER.length);
    PARADE_ORDER.forEach((_, i) => steps.slice(1).forEach((step) => expect(ghostPlace(i, step) ?? -1).toBeGreaterThanOrEqual(ghostPlace(i, step - 1) ?? -1)));
  });

  it("walks along the way, from where they stood to where they stand", () => {
    for (let at = 0; at < PARADE_LAST; at++) {
      const way = paradeWalk(at, at + 1);
      expect(way).toHaveLength(parade.pieces + 1);
      expect([way[0], way.at(-1)]).toEqual([placeStyle(at), placeStyle(at + 1)]);
    }
    expect(paradeWalk(-1, 0).at(-1)).toEqual(placeStyle(0));
    expect(parade.track[0][0]).toBeGreaterThan(parade.size[0] + 100); // out of the dark, not out of the air
    expect(paradeWalk(PARADE_LAST, PARADE_GONE).map((s) => s.opacity)).toEqual([1, 0]);
    expect(farFrom(0, 1)).toBeNull();
    expect(farFrom(5, PARADE_LAST)).toBeGreaterThan(0.4);
  });

  it("lights the maples and the stone lanterns as the first comes by, and none goes dark again", () => {
    const all = steps.map((step) => { const { warm, groves, stones } = paradeLight(step); return [warm, ...groves, ...stones]; });
    all.forEach((now, i) => i && now.forEach((on, k) => expect(on).toBeGreaterThanOrEqual(all[i - 1][k])));
    expect(all[0].every((on) => on === 0)).toBe(true);
    expect(all.at(-1)!.every((on) => on === 1)).toBe(true);
    expect(all.at(-2)![0]).toBeLessThan(1); // the shrine keeps the last of its light for the goal
  });

  it("lets the umbrella run after them at the goal and not before", () => {
    expect(html(0.995, "of 50 min")).not.toContain("parade-late");
    expect(html(0.995, "of 50 min")).toContain("99%");
    expect(html(1).match(/<img[^>]*parade-late/g)).toHaveLength(1);
    // the one who comes back to the page finds everybody in place, before the two who watch
    expect(html(1)).toContain('data-live="false"');
    expect(html(1).lastIndexOf("parade-front")).toBeGreaterThan(html(1).lastIndexOf("parade-late"));
    expect(html(0).match(/class="parade-one"/g)).toHaveLength(1);
  });

  it("can be held still", () => {
    expect(renderToStaticMarkup(createElement(HoldAir, { season: "autumn", ghosts: true, cat: true }))).toContain('title="Hold the ghosts and the cat still"');
  });
});

describe("the cat on the veranda", () => {
  const css = readFileSync(new URL("../index.css", import.meta.url), "utf8");
  const layers = Object.entries(catPlaces as unknown as Record<string, [string, string | null, number[]][]>);
  const nights = ["pond", "festival", "forge", "parade", "window"] as const;
  const html = (share: number, at: (typeof nights)[number] | null) => renderToStaticMarkup(createElement(Cat, { share, at }));

  it("does one thing in every picture, and sits up at the goal and not before", () => {
    expect(nights.map((at) => catPose(0.4, at))).toEqual(["watch", "steal", "flop", "flop", "sleep"]);
    expect([0, 0.49, 0.5, 0.995, 1].map((share) => catPose(share, null))).toEqual(["loaf", "loaf", "nap", "nap", "glad"]);
    for (const at of nights) expect([catPose(0, at), catPose(0.995, at), catPose(1, at)]).toEqual([catPose(0.4, at), catPose(0.4, at), "goal"]);
    // the one who comes back to the page finds one cat, already there
    for (const at of [...nights, null]) expect(html(1, at).match(/class="cat"/g)).toHaveLength(1);
    expect(html(1, "window")).toContain('data-live="false"');
  });

  it("has every pose he takes, on the floor and in one piece", () => {
    expect(layers.map(([pose]) => pose).sort()).toEqual([...new Set([...nights, null].flatMap((at) => [0, 0.6, 1].map((share) => catPose(share, at))))].sort());
    for (const [pose, parts] of layers) {
      expect(parts[0][0], pose).toBe("floor");
      expect(new Set(parts.map(([part]) => part)).size).toBe(parts.length);
    }
  });

  it("keeps clear of the tray and of the label with the share", () => {
    for (const [pose, parts] of layers) for (const [, , [x, , w]] of parts) {
      expect(x + w, pose).toBeLessThan(530);
      if (!["steal", "sleep"].includes(pose)) expect(x, pose).toBeGreaterThan(225);
    }
  });

  it("moves on the graphics chip alone, rests most of the time, and is held by the button in every season", () => {
    for (const move of new Set(layers.flatMap(([, parts]) => parts.flatMap(([, move]) => move ?? [])))) {
      const frames = css.match(new RegExp(`@keyframes cat-${move} \\{(.*)\\}`))![1];
      for (const [, property] of frames.matchAll(/([a-z-]+): /g)) expect(["rotate", "transform", "opacity"]).toContain(property);
      // once each time he stirs, and over before he rests again: an animation that goes on costs the Mac app a third of a core, even while nothing moves
      const [, time, late] = css.match(new RegExp(`:where\\(\\.cat\\[data-act[^\\]]*\\]\\) \\.cat-${move} \\{ animation: cat-${move} ([\\d.]+)s steps\\(1\\)(?: ([\\d.]+)s)?; \\}`))!;
      expect(+time + +(late ?? 0)).toBeLessThan(4);
    }
    const button = (season: Season) => renderToStaticMarkup(createElement(HoldAir, { season, cat: true }));
    expect(button("summer")).toMatch(/title="Hold the cat still".*<\/span> moving<\/button>/);
    expect(button("winter")).toContain('title="Hold the snow and the cat still"');
    expect(renderToStaticMarkup(createElement(HoldAir, { season: "spring", water: true, cat: true }))).toContain('title="Hold the petals, the water and the cat still"');
  });
});

describe("what falls through the air", () => {
  const css = readFileSync(new URL("../index.css", import.meta.url), "utf8");
  const art = createRequire(import.meta.url)("../../art/kyoto/weather.cjs") as { SHEETS: Record<string, [w: number, h: number]>; snow: (sheet: string) => string; petals: (time: string) => string };
  const html = (season: Season) => renderToStaticMarkup(createElement(Weather, { season }));

  it("is snow in winter, petals in spring and nothing in the other seasons", () => {
    expect([...html("winter").matchAll(/class="snow /g)]).toHaveLength(3);
    expect([...html("spring").matchAll(/class="petal"/g)]).toHaveLength(PETALS.length);
    expect(html("summer") + html("autumn")).toBe("");
  });

  it("falls outside the round window all the time, and behind the two when they sit in the room", () => {
    const at = (share: number) => renderToStaticMarkup(createElement(RoundWindow, { share }));
    for (const share of [0, 0.5, 1]) expect(at(share)).toContain("snow-near");
    expect(at(0.95)).not.toContain("window-front");
    const order = ["window-done", "snow-near", "window-front"].map((part) => at(1).lastIndexOf(part)); // the first ones may be in a preload
    expect(order[0]).toBeGreaterThan(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("can be held still by a button, which is there only where something falls", () => {
    const button = (season: Season) => renderToStaticMarkup(createElement(HoldAir, { season }));
    expect(button("winter")).toMatch(/<button[^>]*title="Hold the snow still".*snow<\/span> falling<\/button>/);
    expect(button("spring")).toContain('title="Hold the petals still"');
    expect(button("summer") + button("autumn")).toBe("");
    // where they are, so not by taking the animation away
    expect(css).toContain('html[data-air="still"] :is(.snow, .petal, .pond-flow, .pond-bough, .pond-lens, .cat-part) { animation-play-state: paused; }');
    // a button inside a hidden picture could be reached and not be heard
    const path = renderToStaticMarkup(createElement(GardenPath, { climbing: [], onOpen: () => {} }));
    expect(path).toMatch(/^<div class="path"><div class="path-view" aria-hidden="true">/);
  });

  it("changes only what the graphics chip does alone, and in one animation for each piece", () => {
    for (const name of ["snow-fall", "petal-fall"]) {
      const frames = css.match(new RegExp(`@keyframes ${name} \\{(.*)\\}`))![1];
      expect(new Set([...frames.matchAll(/([a-z-]+): /g)].map((m) => m[1]).filter((p) => !["translate", "rotate", "opacity"].includes(p)))).toEqual(new Set());
    }
    for (const piece of ["snow", "petal"]) expect(css.match(new RegExp(`\\.${piece} \\{[^}]*animation: ([^;]+);`))![1]).not.toContain(",");
    // Safari and the Mac app give the graphics chip no animation in steps
    expect(css).toContain("@supports (-webkit-nbsp-mode: space) { html :is(.snow, .petal, .pond-flow, .pond-bough, .pond-lens) { animation-timing-function: linear; } }");
  });

  it("moves on in the same moment everywhere, thirty times a second", () => {
    const sheets = [...css.matchAll(/\.snow-(\w+) \{.*--wide: (\d+)px; --tall: (\d+)px;.*--pieces: (\d+); --fall: ([\d.]+)s;/g)];
    expect(sheets.map((m) => [m[1], +m[2], +m[3]])).toEqual(Object.entries(art.SHEETS).map(([name, [w, h]]) => [name, w, h]));
    for (const [, , , , pieces, fall] of sheets) expect((+pieces * 12) / +fall).toBeCloseTo(30);
    for (const petal of PETALS) {
      expect((Number(petal["--pieces"]) * 16) / parseFloat(String(petal["--fall"]))).toBeCloseTo(30);
      expect((parseFloat(String(petal["--late"])) * 30) % 1).toBeCloseTo(0);
    }
  });

  it("has files that follow the drawing", () => {
    const file = (name: string) => readFileSync(new URL(`../assets/kyoto/${name}.svg`, import.meta.url), "utf8").trim();
    for (const sheet of Object.keys(art.SHEETS)) expect(file(`snow-${sheet}`)).toBe(art.snow(sheet));
    for (const time of ["day", "night"]) expect(file(`petals-${time}`)).toBe(art.petals(time));
  });
});

describe("the signs", () => {
  it("have every one of their characters in the skin's own font", () => {
    const known = readFileSync(new URL("../../art/kyoto/kanji.py", import.meta.url), "utf8").match(/^T='(.+)'$/m)![1];
    const files = ["../components/layout/AppShell.tsx", ...["Slip", "StoneGarden", "Forge", "Parade", "Pond", "Festival", "RoundWindow", "City", "GardenPath", "Parcels", "Chest"].map((n) => `../components/kyoto/${n}.tsx`), "../lib/kyoto.ts"];
    const used = files.flatMap((f) => [...readFileSync(new URL(f, import.meta.url), "utf8")].filter((c) => /\p{Script=Han}|\p{Script=Hiragana}/u.test(c)));
    expect(new Set(used).size).toBeGreaterThan(20);
    expect([...new Set(used)].filter((c) => !known.includes(c))).toEqual([]);
  });
});

describe("the entrance", () => {
  it("wraps a longer session in a wider parcel, and always in the same cloth", () => {
    const wide = [5, 15, 25, 50, 90, 240].map((m) => parcel(m * 60));
    for (let i = 1; i < wide.length; i++) expect(wide[i].width).toBeGreaterThanOrEqual(wide[i - 1].width);
    for (const p of wide) {
      expect(PARCELS).toContain(p.drawn);
      expect(Math.max(p.width / p.drawn, p.drawn / p.width)).toBeLessThan(1.35); // hardly stretched
    }
    expect(cloth("some-session")).toBe(cloth("some-session"));
    for (const id of ["a", "b", "c", "session-17"]) expect([0, 1, 2, 3]).toContain(cloth(id));
  });

  it("never puts more on the shelf than fits, and keeps them comparable", () => {
    const gap = 30;
    for (const room of [120, 400, 634, 1100])
      for (const minutes of [[720, 20, 29, 38, 47, 56, 65, 74, 83, 92, 101, 110], [5, 5, 5], [240], Array.from({ length: 12 }, () => 240)]) {
        const p = shelve(minutes.map((m) => m * 60), room, gap, 116);
        const used = p.reduce((a, x) => a + x.width + gap, -gap);
        if (p.length > 1) expect(used + (p.length < minutes.length ? gap + 116 : 0), `${minutes} in ${room}`).toBeLessThanOrEqual(room + 1);
        expect(p.length).toBeGreaterThan(0);
        for (const x of p) expect(x.width).toBeGreaterThanOrEqual(PARCELS[0]);
      }
    // with room to spare nothing shrinks
    expect(shelve([50 * 60, 90 * 60], 1100, gap, 116)).toEqual([parcel(50 * 60), parcel(90 * 60)]);
  });

  it("has a parcel for each of the newest twelve, and counts the rest", () => {
    const props = { ticked: new Set(["s1"]), onTick: () => {} };
    const html = renderToStaticMarkup(createElement(Parcels, { ...props, sessions: Array.from({ length: 15 }, (_, i) => session(`s${i}`, 10)) }));
    expect(html.match(/class="parcel"/g)).toHaveLength(12);
    expect(html.match(/data-ticked="true"/g)).toHaveLength(1);
    expect(html).toContain("3 more in the list");
    expect(renderToStaticMarkup(createElement(Parcels, { ...props, sessions: [] }))).toContain("The shelf is empty");
  });
});

describe("the shelves", () => {
  it("hold one thing for every section of the settings, in the order of the page", () => {
    const view = readFileSync(new URL("../components/settings/SettingsView.tsx", import.meta.url), "utf8");
    const sections = [...view.matchAll(/<Section\s+title="([^"]+)"/g)].map((m) => sectionId(m[1])).sort();
    expect(ON_THE_SHELF.map((t) => sectionId(t.title)).sort()).toEqual(sections);
    expect(ON_THE_SHELF.map((t) => t.at).sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(renderToStaticMarkup(createElement(Shelves)).match(/<button/g)).toHaveLength(8);
  });
});

describe("the stamp book", () => {
  it("always has a free page after the last stamp, in whole rows", () => {
    expect([0, 1, 7, 8, 15].map(pages)).toEqual([8, 8, 8, 16, 16]);
  });

  it("stamps the finished projects and says how many there are", () => {
    const works = Array.from({ length: 17 }, (_, i) => ({ id: `p${i}`, name: `Project ${i}`, color: "#6366f1", on: new Date(2026, 5, i + 1), hours: 2 }));
    const html = renderToStaticMarkup(createElement(StampBook, { works, wall: new Map() }));
    expect(html.match(/stamp-done/g)).toHaveLength(15);
    expect(html.match(/stamp-free/g)).toHaveLength(1);
    expect(html).toContain("17 projects, 34h, the last 15 are here");
    expect(renderToStaticMarkup(createElement(StampBook, { works: [], wall: new Map() }))).toContain("nothing yet");
  });
});
