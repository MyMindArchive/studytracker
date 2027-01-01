import type { DbNode } from "../types";
import type { NodeForecast } from "./forecast";
import { childrenOf, hoursPerUnit } from "./rollup";
import type { VelocityRow } from "./stats";
import { relativeDue } from "./time";

/** Whether the headline counts a project as behind: past its own deadline, or not done by then at its pace. */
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
 * a miss that is not one.
 */
export function outlookSummary(velocity: VelocityRow[]): OutlookSummary {
  const rows = velocity
    .filter((v) => v.outlook !== null && !v.outlook.inherited && v.outlook.verdict !== "done")
    .sort((a, b) => a.outlook!.projectedPct - b.outlook!.projectedPct || a.outlook!.daysLeft - b.outlook!.daysLeft);
  if (rows.length === 0) {
    return { rows, title: "No open project deadlines", detail: "Give a project a deadline and this says whether your pace will make it." };
  }
  const behind = rows.filter(isBehind);
  const tight = rows.filter((v) => v.outlook!.verdict === "tight");
  if (behind.length > 0) {
    const worst = behind[0];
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
          : `${rows.length === 1 ? "" : `The widest gap is ${worst.name}. `}At this pace it reaches ${Math.round(worst.outlook!.projectedPct)}% by its deadline.`,
    };
  }
  if (tight.length > 0) {
    const [worst] = tight;
    return {
      rows,
      title: tight.length === 1 ? `${worst.name} lands just short` : `${tight.length} projects land just short`,
      detail: `At this pace ${worst.name} reaches ${Math.round(worst.outlook!.projectedPct)}% by its deadline. A little more each week closes it.`,
    };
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
  /** "2d overdue", or how much is missing at the deadline: "33 points short by the deadline" */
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
        why: v.outlook!.verdict === "overdue" && project.deadline ? relativeDue(project.deadline, now).label : `${short} ${short === 1 ? "point" : "points"} short by the deadline`,
        hoursLeft: known.length > 0 ? known.reduce((a, h) => a + h, 0) : null,
        later: forecast?.get(project.id)?.later ?? 0,
        open: open.filter((t) => t.id !== project.id).map(({ name, hoursLeft }) => ({ name, hoursLeft })),
      };
    });
}
