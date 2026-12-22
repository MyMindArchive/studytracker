import { describe, expect, it } from "vitest";
import { NAV, navStep, navWidth } from "../lib/resize";

describe("menu width", () => {
  it("is icons alone or wide enough for the words, never in between", () => {
    expect([0, 60, 111].map(navWidth)).toEqual([NAV.icons, NAV.icons, NAV.icons]);
    expect([112, 150, 208.4, 900].map(navWidth)).toEqual([NAV.min, NAV.min, 208, NAV.max]);
  });

  it("goes from one end to the other and back with the arrow keys", () => {
    const walk = (from: number, dir: 1 | -1) => Array.from({ length: 20 }).reduce<number>((w) => navStep(w, dir), from);
    expect(walk(NAV.normal, -1)).toBe(NAV.icons);
    expect(walk(NAV.icons, 1)).toBe(NAV.max);
  });
});
