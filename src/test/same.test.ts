import { describe, expect, it } from "vitest";
import { parseISO } from "date-fns";
import { keepEntries, keepSame, same } from "../lib/same";
import { fromIso } from "../lib/time";

describe("rows read again", () => {
  const read = () => [{ id: "a", pct: 10 }, { id: "b", pct: 20 }];

  it("is the same list when nothing changed", () => {
    const before = read();
    expect(keepSame(before, read())).toBe(before);
  });

  it("replaces only the row that changed", () => {
    const before = read();
    const after = keepSame(before, [{ id: "a", pct: 10 }, { id: "b", pct: 21 }]);
    expect(after).not.toBe(before);
    expect(after[0]).toBe(before[0]);
    expect(after[1]).toEqual({ id: "b", pct: 21 });
  });

  it("sees rows that moved, came or went", () => {
    const before = read();
    expect(keepSame(before, read().reverse()).map((r) => r.id)).toEqual(["b", "a"]);
    expect(keepSame(before, read().slice(1))).toEqual([{ id: "b", pct: 20 }]);
    expect(keepSame(before, [...read(), { id: "c", pct: 0 }])).toHaveLength(3);
  });

  it("keeps the entries of a map that came out as they were", () => {
    const before = new Map([["a", { pct: 1 }], ["b", { pct: 2 }]]);
    const after = keepEntries(before, new Map([["a", { pct: 1 }], ["c", { pct: 2 }]]));
    expect(after.get("a")).toBe(before.get("a"));
    expect([...after.keys()]).toEqual(["a", "c"]);
  });

  it("tells values apart by what is in them", () => {
    expect(same({ a: [1, { b: null }] }, { a: [1, { b: null }] })).toBe(true);
    expect(same({ a: undefined }, { b: undefined })).toBe(false);
    expect(same([], {})).toBe(false);
    expect(same(null, {})).toBe(false);
  });
});

describe("reading a date", () => {
  it("gives what the strict reader gives, the fast way or not", () => {
    for (const s of ["2026-12-23T17:32:50.123Z", "2024-02-29T00:00:00.000Z", "2026-02-30T10:00:00.000Z", "2026-13-01T10:00:00.000Z", "2026-05-01T24:00:00.000Z", "2026-05-01T10:61:00.000Z", "2026-05-01", "2026-05-01T10:00:00", "2026-05-01T10:00:00+02:00", ""])
      expect(fromIso(s).getTime(), s).toBe(parseISO(s).getTime());
  });
});
