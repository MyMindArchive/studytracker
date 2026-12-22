import { parseISO } from "date-fns";
import type { VelocityRow } from "./stats";

const DAY_MS = 86_400_000;
const PCT_NOISE = 0.05;

/** A project's own open deadline. A date borrowed from one of its tasks does not count (see outlookSummary). */
export function ownDeadline(v: VelocityRow): Date | null {
  return v.outlook && !v.outlook.inherited && v.outlook.verdict !== "done" ? v.outlook.date : null;
}

export interface PacePoint {
  /** 0..1 across the shared time axis */
  x: number;
  /** percent done, 0..100 */
  y: number;
}

export interface PacePanel {
  row: VelocityRow;
  history: PacePoint[];
  /** from today to the deadline at the current pace; null without a pace to extend */
  projected: [PacePoint, PacePoint] | null;
  /** from today to 100 at the deadline; null without an open deadline */
  needed: [PacePoint, PacePoint] | null;
  /** the deadline lies past the right edge, so both lines are cut there */
  cut: boolean;
}

export interface PacePanels {
  from: Date;
  to: Date;
  /** where today stands on the axis, 0..1 */
  today: number;
  panels: PacePanel[];
}

/**
 * One small chart per project, all on the same two axes so they can be compared.
 * Time starts just before the first project moved, not at a month of zeros, and
 * runs to the last deadline. A deadline very far out is cut off instead of
 * squeezing the others flat.
 */
export function pacePanels(rows: VelocityRow[], now = new Date()): PacePanels {
  const nowMs = now.getTime();
  const traces = rows.map((v) => {
    const pts = v.series.flatMap((s) => (s.pct === null ? [] : [{ t: Math.min(nowMs, parseISO(s.key).getTime() + v.periodDays * DAY_MS), y: s.pct }]));
    // the last period is still running: it ends now, at the live number
    return [...pts.filter((p) => p.t < nowMs), { t: nowMs, y: v.currentPct }];
  });
  const starts = traces.map((pts) => {
    const moved = pts.findIndex((p) => p.y > PCT_NOISE);
    return pts[Math.max(0, moved - 1)].t;
  });
  const period = (rows[0]?.periodDays ?? 7) * DAY_MS;
  const fromMs = Math.min(nowMs - 2 * period, ...starts);
  const past = nowMs - fromMs;
  const ends = rows.flatMap((v) => ownDeadline(v)?.getTime() ?? []).filter((t) => t > nowMs);
  const toMs = Math.max(nowMs + past * 0.2, Math.min(nowMs + past * 3, Math.max(nowMs + past * 0.2, ...ends)));
  const x = (t: number) => (t - fromMs) / (toMs - fromMs);

  return {
    from: new Date(fromMs),
    to: new Date(toMs),
    today: x(nowMs),
    panels: rows.map((row, i) => {
      const here = { x: x(nowMs), y: row.currentPct };
      const deadline = ownDeadline(row)?.getTime() ?? null;
      const open = deadline !== null && deadline > nowMs;
      const end = open ? Math.min(deadline, toMs) : toMs;
      const share = open ? (end - nowMs) / (deadline - nowMs) : 1;
      const lands = open ? row.outlook!.projectedPct : row.currentPct + (row.velocity * (toMs - nowMs)) / (row.periodDays * DAY_MS);
      const to = (y: number) => ({ x: x(end), y: Math.min(100, row.currentPct + (y - row.currentPct) * share) });
      return {
        row,
        history: traces[i].filter((p) => p.t >= fromMs).map((p) => ({ x: x(p.t), y: p.y })),
        projected: row.status === "ok" ? [here, to(lands)] : null,
        needed: open ? [here, to(100)] : null,
        cut: open && deadline > toMs,
      };
    }),
  };
}
