import type { VelocityRow } from "./stats";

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
  const behind = rows.filter((v) => v.outlook!.verdict === "behind" || v.outlook!.verdict === "overdue");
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
