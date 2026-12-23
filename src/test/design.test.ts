import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { projectColor } from "../lib/projectColor";
import { SKINS } from "../lib/skins";
import { SEASON_CHOICES, SUBJECT_COLORS } from "../types";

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

describe("the menu of the Mont-Saint-Michel skin", () => {
  /** Hue in degrees and how colourful it is, both from the hex. */
  const hue = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b);
    const chroma = max - Math.min(r, g, b);
    if (chroma === 0) return { deg: 0, chroma };
    const deg = max === r ? ((g - b) / chroma) * 60 : max === g ? 120 + ((b - r) / chroma) * 60 : 240 + ((r - g) / chroma) * 60;
    return { deg: (deg + 360) % 360, chroma };
  };
  const skin = css.slice(css.indexOf("Skin: Mont-Saint-Michel"), css.indexOf("Skin: Kyoto"));

  it("holds no red and nothing near it, in either theme", () => {
    // every rule that paints the menu, and the tokens those rules read
    const rules = skin.split("\n").filter((l) => /\.(sidebar|nav-|brand|today-)|--(sea|sea-2|gilt|lime|lime-ink|tab|tab-fg):/.test(l));
    const block = skin.match(/:is\(\.sidebar, \.outlook-next\) \{([^}]*)\}/)![1];
    const colours = [...(rules.join("\n") + block).matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0]);
    expect(colours.length).toBeGreaterThan(12);
    const red = colours.filter((c) => {
      const { deg, chroma } = hue(c);
      return chroma > 0.08 && (deg < 35 || deg > 300);
    });
    expect(red).toEqual([]);
    // what is red elsewhere has another colour in the menu
    for (const token of ["--danger", "--warn"]) expect(block).toContain(`${token}: var(--gilt)`);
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
  const skin = css.slice(css.indexOf("Skin: Paris"), css.indexOf("Skin: Mont-Saint-Michel"));
  /** a token's value, in the order the themes are written: light, then dark */
  const token = (name: string) => [...skin.matchAll(new RegExp(`--${name}: (#[0-9a-f]{6})`, "g"))].map((m) => m[1]);
  const [bg, bgDark] = token("bg");
  const river = [...token("river-far"), ...token("river-near")];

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
    const asked = [...new Set([...skin.matchAll(/\.\/assets\/kyoto\/([\w-]+\.\w+)/g)].map((m) => m[1]))].sort();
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
