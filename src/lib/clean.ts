/**
 * What a value has to look like before it may be stored. Every way into the
 * database (the app's own edits, a CSV merge, a restore) goes through these, so
 * the CHECKs in the schema are a backstop and never the first to notice.
 *
 * A value that cannot be read comes back as null. Nothing here guesses.
 */

/** A moment, always as `2026-12-22T09:30:00.000Z`, so sorting the text sorts the time. */
export function cleanInstant(v: unknown): string | null {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}/.test(v.trim())) return null;
  const d = new Date(v.trim());
  return Number.isFinite(d.getTime()) ? d.toISOString() : null;
}

/** The given moment, or one millisecond after `last` when that is not later. */
export function momentAfter(last: string | null | undefined, at = new Date().toISOString()): string {
  return last && at <= last ? new Date(new Date(last).getTime() + 1).toISOString() : at;
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * A calendar day, always as `2026-12-31`. Spreadsheets rewrite dates on save, so
 * 31.12.2026 and 31/12/2026 are read too. 03/04/2026 is not: it is March in one
 * country and April in another.
 */
export function cleanDay(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  let y: number, m: number, d: number;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/.exec(s);
  const local = /^(\d{1,2})([./])(\d{1,2})\2(\d{4})$/.exec(s);
  if (iso) [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  else if (local) {
    const [a, b] = [Number(local[1]), Number(local[3])];
    y = Number(local[4]);
    if (local[2] === "." || a > 12 || a === b) [d, m] = [a, b];
    else if (b > 12) [m, d] = [a, b];
    else return null;
  } else return null;
  const at = new Date(Date.UTC(y, m - 1, d));
  if (y < 1000 || at.getUTCMonth() !== m - 1 || at.getUTCDate() !== d) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** A whole number the INTEGER columns can take, whatever it is given. */
export function cleanWhole(v: unknown): number {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(-1e12, Math.min(1e12, n)) || 0 : 0;
}

/** A number of zero or more, or null. */
export function cleanAmount(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
