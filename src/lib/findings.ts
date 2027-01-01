import type { AgingFlag, AgingRow, BiasRow, PlannedActualRow, SessionStats, SubjectWeek, VelocityRow } from "./stats";
import { aboutHours } from "./forecast";
import type { BehindRow } from "./outlook";
import { ownDeadline } from "./pace";
import type { RootTotals } from "./rollup";
import { fmtHours } from "./time";

/**
 * What each screen and each card on the dashboard found, in the words that follow its title.
 * A chart is read through the words beside it, so they say the result and not the method.
 */

/** Hours in a sentence: "8h", "2.3h". */
export function shortHours(h: number): string {
  return fmtHours(h, Number.isInteger(Math.round(h * 10) / 10) ? 0 : 1);
}

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "2.3", "8": a multiple with no more precision than it has. */
function times(ratio: number): string {
  return ratio >= 20 ? "over 20" : ratio >= 3 ? ratio.toFixed(0) : ratio.toFixed(1);
}

/** The whole tree in a line. `left` is the forecast of all projects together. */
export function treeFinding(root: RootTotals, loggedHours: number, left: { hours: number; unknown: number; later?: number } | null = null): string {
  if (root.subjectCount === 0) return "no projects yet";
  const parts = [`${Math.round(root.pct)}% done`, `${shortHours(loggedHours)} logged`];
  if (left && left.hours > 0) parts.push(`${left.unknown > 0 ? "at least" : "about"} ${aboutHours(left.hours)} left${left.later ? ` and ${aboutHours(left.later)} that may turn up` : ""}`);
  return parts.join(", ");
}

export function timerFinding(sessionsToday: number): string {
  return sessionsToday === 0 ? "nothing logged yet today" : `${count(sessionsToday, "session")} logged today`;
}

export function weekFinding(week: SubjectWeek[]): string {
  const spent = week.reduce((a, w) => a + w.hours, 0);
  const target = week.reduce((a, w) => a + (w.target ?? 0), 0);
  return target > 0 ? `${shortHours(spent)} of ${shortHours(target)} planned` : `${shortHours(spent)} so far`;
}

/** The stretch the chart shows. Today alone is not repeated here: the sidebar has it. */
export function studyFinding(hours: number, buckets: number, period: "day" | "week" | "month", streakDays: number): string {
  return `${shortHours(hours)} in ${buckets} ${period}s${streakDays > 1 ? `, studied ${streakDays} days in a row` : ""}`;
}

export const FLAG_LABEL: Record<AgingFlag, string> = {
  late: "overdue",
  blocked: "blocked",
  overrun: "running long",
  idle: "gone quiet",
  "not-started": "not started",
};

/** The projects that are behind, then every task once, under its most serious flag. */
export function attentionFinding(rows: AgingRow[], behind = 0): string {
  const by = new Map<AgingFlag, number>();
  for (const r of rows) by.set(r.flags[0], (by.get(r.flags[0]) ?? 0) + 1);
  const tasks = (Object.keys(FLAG_LABEL) as AgingFlag[])
    .filter((f) => by.has(f))
    // after the projects, the first number has to say that it counts tasks
    .map((f, i) => `${behind > 0 && i === 0 ? count(by.get(f)!, "task") : by.get(f)} ${FLAG_LABEL[f]}`);
  return [...(behind > 0 ? [`${count(behind, "project")} behind`] : []), ...tasks].join(", ");
}

/** What is left in a project that is behind: "12.9h of work left: Paper 9h, Problem set 3.9h". */
export function leftFinding({ hoursLeft, open, later }: Pick<BehindRow, "hoursLeft" | "open"> & { later?: number }, named = 2): string {
  const tasks = open.slice(0, named).map((t) => (t.hoursLeft === null ? t.name : `${t.name} ${shortHours(t.hoursLeft)}`));
  if (open.length > named) tasks.push(`${open.length - named} more`);
  const lead = hoursLeft === null ? "Still open" : `${shortHours(hoursLeft)} of work left`;
  const more = later ? `. About ${aboutHours(later)} more may turn up` : "";
  return (tasks.length > 0 ? `${lead}: ${tasks.join(", ")}` : lead) + more;
}

export function paceFinding(rows: VelocityRow[]): string {
  const own = rows.filter((v) => ownDeadline(v) !== null);
  if (own.length === 0) return rows.some((v) => v.status !== "done") ? "no project deadline to measure against" : "";
  const late = own.find((v) => v.outlook!.verdict === "overdue");
  // this card is about points a day only; whether the hours fit is for the headline to say
  const slow = own.filter((v) => v.outlook!.needed !== null && v.outlook!.pacePct < 100);
  const still = slow.find((v) => v.velocity <= 0);
  if (still) return `${still.name} is not moving`;
  const [worst] = slow.map((v) => ({ v, ratio: v.outlook!.needed! / v.velocity })).sort((a, b) => b.ratio - a.ratio);
  if (worst) return `${worst.v.name} needs ${times(worst.ratio)} times its pace`;
  if (late) return `${late.name} is past its deadline`;
  if (own.some((v) => v.outlook!.verdict === "behind")) return "";
  return own.length === 1 ? "fast enough for the deadline" : "fast enough for every deadline";
}

/** Hours spent against hours planned, beside the share of that plan that is done. */
export function hoursFinding(subjects: PlannedActualRow[]): string {
  const rows = subjects.filter((r) => r.estHours !== null && r.estHours > 0);
  const est = rows.reduce((a, r) => a + r.estHours!, 0);
  if (est === 0) return "";
  const spent = rows.reduce((a, r) => a + r.hoursLogged, 0);
  const done = rows.reduce((a, r) => a + r.estHours! * r.pct, 0) / est;
  return `${Math.round((spent / est) * 100)}% of the hours spent, ${Math.round(done)}% of the work done`;
}

export function estimateFinding(rows: BiasRow[]): string {
  const pooled = rows[0];
  if (!pooled || pooled.ratio === null || pooled.samples === 0) return "";
  const { ratio, samples } = pooled;
  const tasks = count(samples, "finished task");
  if (ratio >= 0.9 && ratio <= 1.1) return `${tasks} took about as long as planned`;
  // The ratio is the median task's, so it is not what the two totals below divide to.
  return `${tasks}, typically ${ratio.toFixed(ratio >= 10 ? 0 : 2)} times the estimate`;
}

/** What stands beside "Look back" while its cards are folded away. */
export function lookBackFinding(stats: SessionStats): string {
  return stats.count === 0 ? "nothing logged yet" : `${fmtHours(stats.totalHours, 0)} studied over ${count(stats.daysLogged, "day")}`;
}

export function sessionFinding(stats: SessionStats): string {
  if (stats.count === 0) return "";
  const minutes = Math.round(stats.medianSeconds / 60);
  const byHour = Array.from({ length: 24 }, (_, h) => stats.heatmap.reduce((a, day) => a + day[h], 0));
  const peak = byHour.indexOf(Math.max(...byHour));
  return `${stats.count} so far, usually ${count(minutes, "minute")} long${byHour[peak] > 0 ? `, busiest around ${peak}:00` : ""}`;
}
