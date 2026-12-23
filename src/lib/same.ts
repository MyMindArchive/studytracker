/** Whether two plain values hold the same: objects and lists are compared by what is in them. */
export function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const x = a as Record<string, unknown>;
  const y = b as Record<string, unknown>;
  const keys = Object.keys(x);
  return keys.length === Object.keys(y).length && keys.every((k) => k in y && same(x[k], y[k]));
}

/** The same for a map that is worked out anew: entries that came out as they were are the objects they were. Changes `after`. */
export function keepEntries<T>(before: ReadonlyMap<string, T>, after: Map<string, T>): Map<string, T> {
  for (const [id, v] of after) {
    const old = before.get(id);
    if (old !== undefined && same(old, v)) after.set(id, old);
  }
  return after;
}

/**
 * Rows read again from the database, with those that did not change being the very objects they were before, and the
 * whole list too when nothing in it changed. Every write reads all tables again, and without this each one would look
 * new to every screen, so a changed percent would work out all the hours again.
 */
export function keepSame<T extends { id: string }>(before: T[], after: T[]): T[] {
  const known = new Map(before.map((r) => [r.id, r]));
  const out = after.map((r) => {
    const old = known.get(r.id);
    return old && same(old, r) ? old : r;
  });
  return out.length === before.length && out.every((r, i) => r === before[i]) ? before : out;
}
