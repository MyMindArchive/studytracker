import type { DbNode } from "../types";
import { aboutHours, type DayPlan, type NodeForecast } from "./forecast";
import { childrenOf, hoursPerUnit } from "./rollup";
import type { VelocityRow } from "./stats";
import { fmtDate, fromIso, relativeDue } from "./time";

/**
 * The verdict by hours instead of by percent per day: does the work of all projects fit before the deadlines, at the
 * daily target. It is the same plan as the line for today, so the two never disagree. Percent cannot say this: it takes
 * a small chapter for a large one, and each project for the only one.
 *
 * A project stays with its pace while nothing says how long it takes, and when only some of it is known and that fits.
 */
export function byHours(velocity: VelocityRow[], plan: DayPlan, target: number): VelocityRow[] {
  return velocity.map((v) => {
    const o = v.outlook;
    const fit = plan.projects.get(v.subjectId);
    if (!o || o.inherited || o.verdict === "done" || o.verdict === "overdue" || !fit || (fit.unknown && fit.short === 0)) return v;
    const gets = (share: number) => v.currentPct + (100 - v.currentPct) * share;
    const latelyPct = fit.lately === null ? null : gets(fit.lately);
    return {
      ...v,
      outlook: {
        ...o,
        projectedPct: gets(fit.share),
        verdict: fit.short > 0 ? "behind" : latelyPct !== null && latelyPct < 100 ? "tight" : "on-track",
        hours: { short: fit.short, target, studyDays: plan.studyDays, recent: plan.recent, latelyPct },
      },
    };
  });
}

/** "4h a day", with the days a week where they are not all of them. */
const atTarget = ({ target, studyDays }: { target: number; studyDays: number }) => `${target}h a day${studyDays < 7 ? `, ${studyDays} days a week` : ""}`;

/** Whether the headline counts a project as behind: past its own deadline, or not done by then. */
const isBehind = (v: VelocityRow): boolean => v.outlook !== null && !v.outlook.inherited && (v.outlook.verdict === "behind" || v.outlook.verdict === "overdue");

export interface OutlookSummary {
  title: string;
  detail: string;
  /** projects with a deadline of their own that are not finished, worst first */
  rows: VelocityRow[];
}

/**
 * The one line the dashboard opens with: will the deadlines be met.
 *
 * Only a project's own deadline counts. A date borrowed from one of its tasks
 * says when that task is due, and holding the whole project to it would report
 * a miss that is not one. Where such a date is the only thing that does not fit (`short`, from the plan of the day),
 * the detail says it.
 */
export function outlookSummary(velocity: VelocityRow[], short: DayPlan["short"] = null): OutlookSummary {
  const s = summaryOf(velocity);
  if (!short || s.rows.length === 0 || s.rows.some(isBehind)) return s;
  return { ...s, detail: `${s.detail} But about ${aboutHours(short.hours)} too much is due by ${fmtDate(fromIso(short.date), { month: "short", day: "numeric" })}, with ${short.most.name} the largest part.` };
}

function summaryOf(velocity: VelocityRow[]): OutlookSummary {
  const rows = velocity
    .filter((v) => v.outlook !== null && !v.outlook.inherited && v.outlook.verdict !== "done")
    .sort((a, b) => a.outlook!.projectedPct - b.outlook!.projectedPct || (a.outlook!.hours?.latelyPct ?? 100) - (b.outlook!.hours?.latelyPct ?? 100) || a.outlook!.daysLeft - b.outlook!.daysLeft);
  if (rows.length === 0) {
    return { rows, title: "No open project deadlines", detail: "Give a project a deadline and this says whether the work fits before it." };
  }
  const behind = rows.filter(isBehind);
  const tight = rows.filter((v) => v.outlook!.verdict === "tight");
  if (behind.length > 0) {
    const worst = behind[0];
    const hours = worst.outlook!.hours;
    return {
      rows,
      title:
        rows.length === 1
          ? `${worst.name} is behind schedule`
          : behind.length === rows.length
            ? `${rows.length === 2 ? "Both" : `All ${rows.length}`} projects are behind schedule`
            : `${behind.length} of ${rows.length} projects ${behind.length === 1 ? "is" : "are"} behind schedule`,
      detail:
        worst.outlook!.verdict === "overdue"
          ? `${worst.name} is past its deadline at ${Math.round(worst.currentPct)}%.`
          : hours
            ? `${rows.length === 1 ? "About" : `The widest gap is ${worst.name}: about`} ${aboutHours(hours.short)} too much by ${fmtDate(worst.outlook!.date, { month: "short", day: "numeric" })}, at ${atTarget(hours)}.`
            : `${rows.length === 1 ? "" : `The widest gap is ${worst.name}. `}At this pace it reaches ${Math.round(worst.outlook!.projectedPct)}% by its deadline.`,
    };
  }
  if (tight.length > 0) {
    const [worst] = tight;
    const hours = worst.outlook!.hours;
    if (hours) {
      return {
        rows,
        title: `${tight.length === 1 ? worst.name : rows.length === tight.length ? (rows.length === 2 ? "Both projects" : `All ${rows.length} projects`) : `${tight.length} projects`} ${tight.length === 1 ? "fits" : "fit"} only at ${hours.target}h a day`,
        detail: `Lately it was ${(hours.recent ?? 0) < 0.1 ? "almost nothing" : `about ${aboutHours(hours.recent!)}`} a study day. At that rate ${worst.name} gets to ${Math.floor(hours.latelyPct!)}% by its deadline.`,
      };
    }
    return {
      rows,
      title: tight.length === 1 ? `${worst.name} lands just short` : `${tight.length} projects land just short`,
      detail: `At this pace ${worst.name} reaches ${Math.round(worst.outlook!.projectedPct)}% by its deadline. A little more each week closes it.`,
    };
  }
  const [first] = rows;
  if (rows.every((v) => v.outlook!.hours)) {
    return { rows, title: rows.length === 1 ? "On schedule for your deadline" : `On schedule for all ${rows.length} deadlines`, detail: `The work of all projects fits at ${atTarget(first.outlook!.hours!)}.` };
  }
  return { rows, title: rows.length === 1 ? "On pace for your deadline" : `On pace for all ${rows.length} deadlines`, detail: "Your recent pace finishes the work in time." };
}

/** Every project, in the order the dashboard opens with: own deadlines worst first, then the rest, finished ones last. */
export function byOutlook(velocity: VelocityRow[]): VelocityRow[] {
  const { rows } = outlookSummary(velocity);
  const rest = velocity.filter((v) => !rows.includes(v));
  return [...rows, ...rest.filter((v) => v.status !== "done"), ...rest.filter((v) => v.status === "done")];
}

export interface BehindRow {
  id: string;
  name: string;
  color: string | null;
  /** "2d overdue", or how much is missing at the deadline: "3h short by the deadline", in points when it goes by the pace */
  why: string;
  /** hours in its open tasks; null when none has a forecast */
  hoursLeft: number | null;
  /** hours that usually still turn up in it */
  later: number;
  /** its open tasks, the one with the most work left first; empty when the project has no tasks */
  open: { name: string; hoursLeft: number | null }[];
}

/** The projects the headline counts as behind, worst first, with the work that is left in them. */
export function behindProjects(velocity: VelocityRow[], nodes: DbNode[], now = new Date(), forecast?: ReadonlyMap<string, NodeForecast>): BehindRow[] {
  const kids = childrenOf(nodes);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const leavesOf = (n: DbNode): DbNode[] => {
    const below = kids.get(n.id) ?? [];
    return below.length === 0 ? [n] : below.flatMap(leavesOf);
  };
  return outlookSummary(velocity)
    .rows.filter(isBehind)
    .flatMap((v) => {
      const project = byId.get(v.subjectId);
      if (!project) return [];
      const unit = hoursPerUnit(project);
      const open = leavesOf(project)
        .filter((n) => n.pct_complete < 100)
        .map((n) => ({ id: n.id, name: n.name, hoursLeft: forecast ? (forecast.get(n.id)?.hoursLeft ?? null) : unit === null || n.est_effort === null ? null : n.est_effort * unit * (1 - n.pct_complete / 100) }))
        .sort((a, b) => (b.hoursLeft ?? -1) - (a.hoursLeft ?? -1));
      const known = open.flatMap((t) => t.hoursLeft ?? []);
      const short = Math.max(1, 100 - Math.round(v.outlook!.projectedPct));
      return {
        id: v.subjectId,
        name: v.name,
        color: v.color,
        why: v.outlook!.verdict === "overdue" && project.deadline ? relativeDue(project.deadline, now).label : v.outlook!.hours ? `${aboutHours(v.outlook!.hours.short)} short by the deadline` : `${short} ${short === 1 ? "point" : "points"} short by the deadline`,
        hoursLeft: known.length > 0 ? known.reduce((a, h) => a + h, 0) : null,
        later: forecast?.get(project.id)?.later ?? 0,
        open: open.filter((t) => t.id !== project.id).map(({ name, hoursLeft }) => ({ name, hoursLeft })),
      };
    });
}
