import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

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
  const skin = css.slice(css.indexOf("Skin: Mont-Saint-Michel"));

  it("holds no red and nothing near it, in either theme", () => {
    // every rule that paints the menu, and the tokens those rules read
    const rules = skin.split("\n").filter((l) => /\.(sidebar|nav-|tides|brand|today-)|--(sea|sea-2|foam|gilt|gilt-ink|tab|tab-fg):/.test(l));
    const block = skin.match(/:is\(\.sidebar, \.outlook-next\) \{([^}]*)\}/)![1];
    const colours = [...(rules.join("\n") + block).matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0]);
    expect(colours.length).toBeGreaterThan(12);
    const red = colours.filter((c) => {
      const { deg, chroma } = hue(c);
      return chroma > 0.08 && (deg < 35 || deg > 300);
    });
    expect(red).toEqual([]);
    // what is red elsewhere has another colour in the menu
    for (const token of ["--danger", "--warn", "--accent"]) expect(block).toContain(`${token}: var(--gilt)`);
  });
});

