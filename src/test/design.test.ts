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
