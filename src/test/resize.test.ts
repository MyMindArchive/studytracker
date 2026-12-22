import { describe, expect, it } from "vitest";
import { NAV, navStep, navWidth, PANE, paneFit } from "../lib/resize";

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

describe("the details pane beside a list", () => {
  const list = 740;
  it("has the width it was given while the list has room", () => {
    expect(paneFit(1712, PANE.normal, list)).toBe(PANE.normal);
    expect(paneFit(1712, 9999, list)).toBe(PANE.max);
  });

  it("gives way before the names in the list do", () => {
    expect(paneFit(1072, PANE.normal, list)).toBe(1072 - list);
    expect(paneFit(1072, PANE.max, list)).toBe(1072 - list);
  });

  it("lies over the list once even the narrowest pane does not fit", () => {
    expect(paneFit(list + PANE.min, PANE.normal, list)).toBe(PANE.min);
    expect(paneFit(list + PANE.min - 1, PANE.normal, list)).toBeNull();
  });
});
