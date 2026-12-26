import { describe, expect, it } from "vitest";
import { WINDOW_STEPS } from "../lib/kyoto";
import { readdirSync, readFileSync } from "node:fs";
import { projectColor } from "../lib/projectColor";
import { SKINS } from "../lib/skins";
import { STAGES, TERRACES } from "../lib/vietnam";
import { PRIORITY_LEVELS, SEASON_CHOICES, SUBJECT_COLORS } from "../types";

// read from disk: the test runner hands out stylesheets empty
const css = readFileSync(new URL("../index.css", import.meta.url), "utf8");

/** The rules of DESIGN.md that a machine can check. */
const sources = import.meta.glob<string>("../**/*.tsx", { query: "?raw", import: "default", eager: true });

describe("type scale", () => {
  it("has five sizes, none under 12px", () => {
    const sizes = [...css.matchAll(/--text-[a-z0-9]+: ([\d.]+)rem/g)].map((m) => Number(m[1]) * 16);
    expect(sizes).toEqual([12, 14, 18, 24, 36]);
  });

  it("is the only source of text sizes in the stylesheet, the timer's digits aside", () => {
    expect(css).toContain("font-size: var(--text-xs)");
    const own = [...css.matchAll(/font-size: ([^;}]+)/g)].map((m) => m[1].trim()).filter((v) => !v.startsWith("var(--text-") && !v.endsWith("cqw"));
    expect(own).toEqual([]);
  });

  it("is the only source of text sizes in the components", () => {
    expect(Object.keys(sources).length).toBeGreaterThan(20);
    const stray = Object.entries(sources).flatMap(([file, text]) =>
      [...text.matchAll(/\btext-(?:\[\d[^\]]*\]|base|xl|3xl|[5-9]xl)(?![\w-])/g)].map((m) => `${file}: ${m[0]}`),
    );
    expect(stray).toEqual([]);
  });
});

describe("the wall of the Louvre skin", () => {
  const light = (rgb: number[]) => {
    const [r, g, b] = rgb.map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const skin = css.slice(css.indexOf("Skin: Louvre"), css.indexOf("Skin: Paris"));

  it("carries every tone of its words at 4.5:1 where its light is strongest, by day and by night", () => {
    const words = skin.match(/\.card\.outlook \{([^}]*)\}/)![1];
    const inks = ["fg", "muted", "danger", "warn", "ok"].map((name) => [name, words.match(new RegExp(`--${name}: (#[0-9a-f]{6})`))![1]]);
    const walls = [...skin.matchAll(/--wall: radial-gradient\([^r]*rgba\((\d+), (\d+), (\d+), ([\d.]+)\), transparent\), linear-gradient\(([^)]*)\)/g)];
    expect(walls).toHaveLength(2);
    for (const [, r, g, b, a, ground] of walls) {
      // the words stand beside the middle, where at most three quarters of the light arrive
      const lit = rgb(ground.match(/#[0-9a-f]{6}/)![0]).map((c, i) => c + ([r, g, b].map(Number)[i] - c) * Number(a) * 0.75);
      for (const [name, ink] of inks) expect((light(rgb(ink)) + 0.05) / (light(lit) + 0.05), name).toBeGreaterThanOrEqual(4.5);
    }
  });
});

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);

describe("the project colours of the Paris skin", () => {
  const skin = css.slice(css.indexOf("Skin: Paris"), css.indexOf("Skin: Ha Long Bay"));
  /** a token's value, in the order the themes are written: light, then dark */
  const token = (name: string) => [...skin.matchAll(new RegExp(`--${name}: (#[0-9a-f]{6})`, "g"))].map((m) => m[1]);
  const [bg, bgDark] = token("bg");
  const river = [...token("river-far"), ...token("river-near")];

  it("shows a priority as one letter, stronger with every level", () => {
    const night = token("night")[0];
    /** the value of a priority token by theme, wherever it is written as the night blue of the skin */
    const prio = (name: string) => [...skin.matchAll(new RegExp(`--prio-${name}: (#[0-9a-f]{6}|var\\(--night\\))`, "g"))].map((m) => (m[1][0] === "#" ? m[1] : night));
    const levels = ["low", "medium", "high", "urgent", "emergency"];
    for (const theme of [0, 1]) for (const level of levels) expect(contrast(prio(level)[theme], prio(`${level}-fg`)[theme]), `${level}, theme ${theme}`).toBeGreaterThanOrEqual(4.5);
    const rising = (of: number[]) => expect(of).toEqual([...of].sort((a, b) => a - b));
    const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    // the blue gets fuller, and an urgent square stands out more from the page than a high one: as a paler blue it looked less important
    for (const theme of [0, 1]) {
      rising(levels.slice(0, 4).map((level) => rgb(prio(level)[theme])).map((c) => Math.max(...c) - Math.min(...c)));
      const page = [bg, bgDark][theme];
      expect(contrast(prio("urgent")[theme], page), `urgent, theme ${theme}`).toBeGreaterThan(1.8 * contrast(prio("high")[theme], page));
    }
    // and so does the form: a bare letter, an outline, then full squares. All are of one size
    const form = levels.map((level) => skin.match(new RegExp(`\\.prio-dot\\)\\[data-level="${level}"\\] \\{([^}]*)\\}`))![1]);
    expect(form.map((f) => /--fill/.test(f))).toEqual([false, false, true, true, true]);
    expect(form.map((f) => /--edge/.test(f))).toEqual([false, true, false, false, false]);
    for (const f of form) expect(f).not.toMatch(/width|height|size|margin|padding/);
    // four of them are blue or grey and an emergency is the only warm one
    for (const theme of [0, 1]) for (const level of levels) expect(rgb(prio(level)[theme])[0] > rgb(prio(level)[theme])[2], `${level}, theme ${theme}`).toBe(level === "emergency");
    // on a closed project a letter is as strong as on the task itself, only in italics
    expect(skin).toMatch(/\.chip-priority\[data-inherited="true"\] \{ font-style: italic; \}/);
    expect(new Set(PRIORITY_LEVELS.map((level) => level.short)).size).toBe(levels.length);
    expect(skin).toMatch(/\.chip-priority > \.chip-word \{ display: none; \}/);
  });

  it("sails on water that carries white words and the cream edge of a sail, in either theme", () => {
    expect(river).toHaveLength(4);
    for (const water of river) for (const ink of ["#ffffff", "#fffaf0"]) expect(contrast(ink, water), `${ink} on ${water}`).toBeGreaterThanOrEqual(4.5);
    // the names and numbers are white whatever the theme makes of the card's own text
    expect(skin).toMatch(/\.river \{[^}]*color: #ffffff/);
    expect(skin).toMatch(/\.boat-sail \{[^}]*stroke: #fffaf0/);
  });

  it("has two mixes of every swatch, and each shows on what it is painted on", () => {
    for (const c of SUBJECT_COLORS) {
      const mixes = token(`project-${c.slice(1)}`);
      expect(mixes, c).toHaveLength(2);
      const [onPage, onDark] = mixes;
      expect(contrast(onPage, bg), `${c} on the page`).toBeGreaterThanOrEqual(3);
      expect(contrast(onDark, bgDark), `${c} at night`).toBeGreaterThanOrEqual(3);
    }
  });

  it("falls back to the stored colour in every other skin", () => {
    expect(projectColor("#84CC16")).toBe("var(--project-84cc16, #84cc16)");
    expect(projectColor("#123456")).toBe("#123456"); // not a swatch
    expect(projectColor(null)).toBe("var(--accent)");
    expect(projectColor(projectColor("#84cc16"))).toBe(projectColor("#84cc16"));
    expect(css.slice(0, css.indexOf("Skin: Paris"))).not.toContain("--project-");
  });
});

describe("the inks of the Ha Long Bay skin", () => {
  const skin = css.slice(css.indexOf("Skin: Ha Long Bay"), css.indexOf("Skin: Vietnam"));
  /** a token's value, in the order the themes are written: light, then dark */
  const token = (name: string) => [...skin.matchAll(new RegExp(`--${name}: (#[0-9a-f]{6})`, "g"))].map((m) => m[1]);

  it("can be read on gold leaf, on lacquer and in every field, by day and by night", () => {
    for (const theme of [0, 1]) {
      for (const ground of ["panel", "bg", "h-field", "h-head", "sel"])
        for (const ink of ["fg", "muted", "danger", "ok", "warn"]) {
          // the head of a screen writes its finding in the full ink
          if (ground === "h-head" && ink === "ok") continue;
          expect(contrast(token(ink)[theme], token(ground)[theme]), `${ink} on ${ground}, theme ${theme}`).toBeGreaterThanOrEqual(4.5);
        }
      expect(contrast(token("accent")[theme], token("accent-fg")[theme])).toBeGreaterThanOrEqual(4.5);
      for (const ink of ["h-cream", "h-tan", "h-gold"]) for (const wood of ["h-black", "h-box"]) expect(contrast(token(ink)[theme] ?? token(ink)[0], token(wood)[theme]), `${ink} on ${wood}`).toBeGreaterThanOrEqual(4.5);
    }
    // on the dashboard a missed deadline is a filled label at night
    expect(contrast(token("overdue")[0], token("danger")[1])).toBeGreaterThanOrEqual(4.5);
  });

  it("has two mixes of every project colour, for the day and for the night", () => {
    const [bg, bgDark] = token("bg");
    const [bar, barDark] = token("h-bar");
    for (const c of SUBJECT_COLORS) {
      const [day, night, ...more] = token(`project-${c.slice(1)}`);
      expect(more).toEqual([]);
      for (const [ink, ground] of [[day, bg], [day, bar], [night, bgDark], [night, barDark]]) expect(contrast(ink, ground), `${c} on ${ground}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("has every picture it asks for, and asks for every picture it has", () => {
    const asked = [...new Set([...skin.matchAll(/\.\/assets\/halong\/([\w-]+\.\w+)/g)].map((m) => m[1]))].sort();
    expect(asked.length).toBeGreaterThan(60);
    expect(asked).toEqual(readdirSync(new URL("../assets/halong", import.meta.url)).sort());
  });

  it("has all layers of every boat", () => {
    for (const no of [0, 1, 2, 3, 4, 5, "large"])
      for (const layer of ["plain", "dye", "main", "shine", ...(no === 3 ? [] : ["fore"])]) {
        expect(skin).toMatch(new RegExp(`\\.h-boat\\[data-cut="${no}"\\] \\{[^}]*--${layer}: var\\(--h-${layer}-${no}\\)`));
        expect(skin).toContain(`--h-${layer}-${no}: url(`);
      }
  });
});

describe("the inks of the Vietnam skin", () => {
  const skin = css.slice(css.indexOf("Skin: Vietnam"), css.indexOf("Skin: Kyoto"));
  /** a token's value, in the order the themes are written: light, then dark */
  const token = (name: string) => [...skin.matchAll(new RegExp(`--${name}: (#[0-9a-f]{6})`, "g"))].map((m) => m[1]);

  it("can be read on silk, on panels and in every field, by day and by night", () => {
    for (const theme of [0, 1]) {
      for (const ground of ["panel", "bg", "h-field", "h-head", "sel"])
        for (const ink of ["fg", "muted", "danger", "ok", "warn"]) expect(contrast(token(ink)[theme], token(ground)[theme]), `${ink} on ${ground}, theme ${theme}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(token("accent")[theme], token("accent-fg")[theme])).toBeGreaterThanOrEqual(4.5);
      for (const ink of ["h-cream", "h-tan"]) for (const silk of ["h-black", "h-box"]) expect(contrast(token(ink)[theme] ?? token(ink)[0], token(silk)[theme]), `${ink} on ${silk}`).toBeGreaterThanOrEqual(4.5);
      for (const prio of ["low", "medium", "high", "urgent", "emergency"]) {
        const words = theme ? (token(`prio-${prio}-fg`)[0] ?? "#ffffff") : "#ffffff";
        expect(contrast(token(`prio-${prio}`)[theme], words), `${prio}, theme ${theme}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    expect(contrast("#ffffff", token("v-rose")[0]), "the room you are in").toBeGreaterThanOrEqual(4.5);
    // on the dashboard a missed deadline is a filled label at night
    expect(contrast(token("overdue")[0], token("danger")[1])).toBeGreaterThanOrEqual(4.5);
  });

  it("has two mixes of every project colour, for ivory and for indigo", () => {
    for (const c of SUBJECT_COLORS) {
      const [day, night, ...more] = token(`project-${c.slice(1)}`);
      expect(more).toEqual([]);
      for (const [ink, ground] of [[day, token("bg")[0]], [day, token("h-bar")[0]], [night, token("bg")[1]], [night, token("h-bar")[1]]]) expect(contrast(ink, ground), `${c} on ${ground}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("has every picture it asks for, and asks for every picture it has", () => {
    const asked = [...new Set([...skin.matchAll(/\.\/assets\/vietnam\/([\w-]+\.\w+)/g)].map((m) => m[1]))].sort();
    expect(asked.length).toBeGreaterThan(60);
    expect(asked).toEqual(readdirSync(new URL("../assets/vietnam", import.meta.url)).sort());
  });

  it("has a thread and a shape for whatever takes a project's colour", () => {
    const pairs = [...STAGES.map((_, i) => [`.lotus[data-stage="${i}"]`, `lotus-${i}`]), ...Array.from({ length: TERRACES }, (_, i) => [`.terrace[data-row="${i}"]`, `terrace-${i}`])];
    for (const [rule, name] of pairs) expect(skin.split("\n").find((l) => l.includes(rule)), rule).toContain(`--thread: var(--v-${name}); --shape: var(--v-${name}-shape);`);
  });
});

describe("the inks of the Kyoto skin", () => {
  const skin = css.slice(css.indexOf("Skin: Kyoto"));
  /** a token's value, in the order the themes are written: light, then dark */
  const token = (name: string) => [...skin.matchAll(new RegExp(`--${name}: (#[0-9a-f]{6})`, "g"))].map((m) => m[1]);

  it("can be read on paper and on the page, by day and by night", () => {
    for (const theme of [0, 1]) {
      for (const ground of ["panel", "bg", "btn"])
        for (const ink of ["fg", "muted", "danger", "ok", "warn"]) expect(contrast(token(ink)[theme], token(ground)[theme]), `${ink} on ${ground}, theme ${theme}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(token("accent")[theme], token("accent-fg")[theme])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(token("seal")[theme], "#ffffff"), "words on a seal").toBeGreaterThanOrEqual(4.5);
      expect(contrast(token("k-ink")[theme], token("k-sheet")[theme]), "words in a picture").toBeGreaterThanOrEqual(4.5);
    }
  });

  it("has two mixes of every project colour, for paper and for the night", () => {
    const [bg, bgDark] = token("bg");
    for (const c of SUBJECT_COLORS) {
      const [onPage, onDark, ...more] = token(`project-${c.slice(1)}`);
      expect(more).toEqual([]);
      expect(contrast(onPage, bg), `${c} on the page`).toBeGreaterThanOrEqual(3);
      expect(contrast(onPage, "#ffffff"), `the name of the avenue on ${c}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(onDark, bgDark), `${c} at night`).toBeGreaterThanOrEqual(3);
      expect(contrast(onDark, "#10151d"), `the name of the avenue on ${c} at night`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("has every picture it asks for, and asks for every picture it has", () => {
    // the steps behind the round window are asked for one by one, by RoundWindow
    const steps = [...Array.from({ length: WINDOW_STEPS - 1 }, (_, i) => String(i + 1).padStart(2, "0")), "gone", "done"].map((n) => `window-${n}.webp`);
    const asked = [...new Set([...[...skin.matchAll(/\.\/assets\/kyoto\/([\w-]+\.\w+)/g)].map((m) => m[1]), ...steps])].sort();
    expect(asked.length).toBeGreaterThan(90);
    expect(asked).toEqual(readdirSync(new URL("../assets/kyoto", import.meta.url)).sort());
  });

  it("has a print of its own for every season, by day and by night", () => {
    for (const s of SEASON_CHOICES.filter((s) => s !== "auto")) {
      const block = (dark: string) => skin.match(new RegExp(`html\\[data-season="${s}"\\]${dark} \\{\\n([^}]*)\\}`))![1];
      for (const [dark, time] of [["", "day"], ["\\.dark", "night"]])
        for (const [name, file] of [["city", "city"], ["city-near", "city-near"], ["garden", "garden"], ["view", "veranda"], ["tray", "tray"]])
          expect(block(dark)).toContain(`--k-${name}: url("./assets/kyoto/${file}-${s}-${time}.webp")`);
      expect(block("")).toMatch(/--k-leaf: #[0-9a-f]{6}/);
    }
  });
});

describe("the hint under the timer's clock", () => {
  it("speaks of the ring or of the water, whichever the skin has", () => {
    for (const { id } of SKINS) {
      const rules = css.split("\n").filter((l) => l.includes(`html[data-skin="${id}"]`));
      const water = rules.some((l) => l.includes(".basin-note { display: inline; }"));
      const ringHidden = rules.some((l) => l.includes(".disc-note") && l.includes("display: none"));
      expect(ringHidden, id).toBe(water);
    }
  });
});

describe("the menu at its narrowest", () => {
  it("sets the name in Kyoto's wide serif one size down, and keeps the second lines whole", () => {
    expect(css).toMatch(/@container nav \(width < 12rem\) \{ html\[data-skin="kyoto"\] \.brand \{ font-size: var\(--text-lg\)/);
    expect(css).toMatch(/@container nav \(width < 13rem\) \{\n[^\n]*align-self: flex-start[^\n]*\n[^\n]*:is\(\.nav-room, \.nav-place\) \{ overflow: visible; \}/);
  });
});

describe("the canvases of the Louvre skin", () => {
  it("cast their shadow without drop-shadow(), which cuts a hole in the wall in WebKit", () => {
    const rules = css.split("\n").filter((l) => /\.canvas \{/.test(l));
    expect(rules).toHaveLength(2);
    for (const rule of rules) expect(rule).not.toContain("drop-shadow");
  });
});
