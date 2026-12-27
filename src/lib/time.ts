import { startOfWeek, format, parseISO, startOfDay, startOfMonth, addWeeks, differenceInCalendarDays, isValid } from "date-fns";

export const WEEK_STARTS_ON = 1; // Monday

export function weekStart(d: Date): Date {
  return startOfWeek(d, { weekStartsOn: WEEK_STARTS_ON });
}

export function dayKey(d: Date): string {
  return format(d, "yyyy-MM-dd");
}
export function weekKey(d: Date): string {
  return format(weekStart(d), "yyyy-MM-dd");
}
export function monthKey(d: Date): string {
  return format(startOfMonth(d), "yyyy-MM");
}

export function bucketKey(d: Date, period: "day" | "week" | "month"): string {
  return period === "day" ? dayKey(d) : period === "week" ? weekKey(d) : monthKey(d);
}

export function iso(d: Date): string {
  return d.toISOString();
}
/** The form `iso` writes, which is nearly every date the app reads. */
const OWN_FORM = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;
export function fromIso(s: string): Date {
  // The charts read thousands of these, and the browser is many times faster at it. It lets the 30th of February
  // pass as a day in March, so a date that comes out on another day goes to the strict reader after all.
  if (OWN_FORM.test(s)) {
    const d = new Date(s);
    if (d.getUTCDate() === Number(s.slice(8, 10))) return d;
  }
  return parseISO(s);
}

export function isSameLocalDay(a: Date, b: Date): boolean {
  return startOfDay(a).getTime() === startOfDay(b).getTime();
}

export function secondsToHours(s: number): number {
  return s / 3600;
}

export function fmtHours(h: number, digits = 1): string {
  if (!Number.isFinite(h)) return "–";
  return `${h.toFixed(digits)}h`;
}

const formats = new Map<string, Intl.DateTimeFormat>();
/**
 * A date the way the reader writes it, the same as `toLocaleDateString`. That one works out the rules of the language on
 * every call, and a chart asks for hundreds of dates; here each form is worked out once.
 */
export function fmtDate(d: Date, form: Intl.DateTimeFormatOptions = {}): string {
  if (!isValid(d)) return "\u2013";
  const key = JSON.stringify(form);
  let f = formats.get(key);
  if (!f) formats.set(key, (f = new Intl.DateTimeFormat(undefined, form)));
  return f.format(d);
}

/**
 * A day or month key ("2026-09-14", "2026-09") in the same short local form the
 * tables use for dates ("14 Sept" / "Sep 14"), so a chart axis and the row under
 * it never spell the same date two ways. The year appears only when it differs.
 */
export function fmtKeyShort(key: string, now = new Date()): string {
  const month = key.length === 7;
  const d = parseISO(month ? `${key}-01` : key);
  if (!isValid(d)) return key;
  const sameYear = d.getFullYear() === now.getFullYear();
  const opts: Intl.DateTimeFormatOptions = month ? { month: "short" } : { month: "short", day: "numeric" };
  if (!sameYear) opts.year = month ? "numeric" : "2-digit";
  return fmtDate(d, opts);
}

export function fmtDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  if (m > 0) return `${m}m ${String(sec).padStart(2, "0")}s`;
  return `${sec}s`;
}

/** A length of time to the minute, for planning with rather than for watching: "1h 25m", "40 min". */
export function fmtSpan(seconds: number): string {
  const m = Math.max(0, Math.round(seconds / 60));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

export function fmtClock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Consecutive local days ending today (or yesterday) with at least one entry. */
export function streak(days: Set<string>, today = new Date()): number {
  let count = 0;
  let cursor = startOfDay(today);
  if (!days.has(dayKey(cursor))) {
    cursor = new Date(cursor.getTime() - 86_400_000);
    if (!days.has(dayKey(cursor))) return 0;
  }
  while (days.has(dayKey(cursor))) {
    count++;
    cursor = new Date(cursor.getTime() - 86_400_000);
  }
  return count;
}

export function weeksBetween(a: Date, b: Date): number {
  return Math.round(differenceInCalendarDays(b, a) / 7);
}

export function listWeekStarts(from: Date, to: Date): Date[] {
  const out: Date[] = [];
  let cur = weekStart(from);
  const end = weekStart(to);
  while (cur.getTime() <= end.getTime()) {
    out.push(cur);
    cur = addWeeks(cur, 1);
  }
  return out;
}

export type DueTone = "overdue" | "today" | "soon" | "normal";

/** For finished work whose deadline has passed: "was due Dec 7", or "was due Dec 2025" in another year. It is done, so it is not overdue, however late it was. */
export function wasDue(isoDate: string, today = new Date()): string {
  const d = parseISO(isoDate);
  return `was due ${format(d, d.getFullYear() === today.getFullYear() ? "MMM d" : "MMM yyyy")}`;
}

/**
 * Short relative label for a deadline: "today", "tomorrow", "in 3d",
 * "2d overdue", or the calendar date once it is more than two weeks out.
 */
export function relativeDue(isoDate: string, today = new Date()): { label: string; tone: DueTone; days: number } {
  const d = parseISO(isoDate);
  if (!isValid(d)) return { label: isoDate, tone: "normal", days: Number.NaN };
  const days = differenceInCalendarDays(d, startOfDay(today));
  if (days < 0) return { label: `${-days}d overdue`, tone: "overdue", days };
  if (days === 0) return { label: "today", tone: "today", days };
  if (days === 1) return { label: "tomorrow", tone: "soon", days };
  if (days <= 3) return { label: `in ${days}d`, tone: "soon", days };
  if (days <= 14) return { label: `in ${days}d`, tone: "normal", days };
  const sameYear = d.getFullYear() === today.getFullYear();
  return { label: format(d, sameYear ? "MMM d" : "MMM d, yyyy"), tone: "normal", days };
}
