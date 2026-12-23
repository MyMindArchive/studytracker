import { describe, expect, it } from "vitest";
import { tracksOf } from "../lib/track";

describe("the line beside the tree", () => {
  it("runs from the project through its tasks and ends at the last one", () => {
    expect(tracksOf([0, 1, 1, 0])).toEqual([
      { first: false, more: false, past: [] },
      { first: true, more: true, past: [] },
      { first: false, more: false, past: [] },
      { first: false, more: false, past: [] },
    ]);
  });

  it("passes a group that has a task after it, and only then", () => {
    // project, group, two tasks in it, and with or without a task after the group
    expect(tracksOf([0, 1, 2, 2, 1]).map((t) => t.past)).toEqual([[], [], [1], [1], []]);
    expect(tracksOf([0, 1, 2, 2]).map((t) => t.past)).toEqual([[], [], [], []]);
    expect(tracksOf([0, 1, 2, 2, 1])[1].more).toBe(true);
    expect(tracksOf([0, 1, 2, 2])[1].more).toBe(false);
  });

  it("does not confuse the groups of two projects", () => {
    // the next project has rows of the same depth, but they are on another line
    expect(tracksOf([0, 1, 2, 0, 1, 2]).every((t) => !t.more && t.past.length === 0)).toBe(true);
  });

  it("keeps every line that is still open, however deep the tree", () => {
    expect(tracksOf([0, 1, 2, 3, 2, 1])[3]).toEqual({ first: true, more: false, past: [2, 1].sort() });
    expect(tracksOf([])).toEqual([]);
  });
});
