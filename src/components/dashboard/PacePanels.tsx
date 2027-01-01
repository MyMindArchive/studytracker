import { useMemo } from "react";
import { cn } from "../../lib/cn";
import { aboutHours } from "../../lib/forecast";
import { ownDeadline, pacePanels, type PacePanel, type PacePoint } from "../../lib/pace";
import type { DeadlineOutlook, DeadlineVerdict, VelocityRow } from "../../lib/stats";
import { projectColor } from "../../lib/projectColor";
import { useWidth } from "../../lib/resize";
import { fmtDate } from "../../lib/time";

const TONE: Record<DeadlineVerdict, string> = {
  "on-track": "text-ok",
  tight: "text-warn",
  behind: "text-danger",
  overdue: "text-overdue",
  done: "text-ok",
};

/** The words under the axis in pixels, each with the gap it needs: the first day, "today", a deadline. */
const LABEL = { start: 48, today: 42, date: 48 };

/** Up to three projects share a row; from four on, rows of two or four leave the fewest gaps. */
const COLUMNS = ["grid-cols-1", "grid-cols-2", "grid-cols-3"];

/** One chart per project on shared axes: what is done, where the pace leads, and what the deadline needs. */
export function PacePanels({ rows }: { rows: VelocityRow[] }) {
  const { panels, today, from } = useMemo(() => pacePanels(rows), [rows]);
  return (
    <>
      <div className={cn("mt-4 grid gap-6", COLUMNS[panels.length - 1] ?? "grid-cols-2 xl:grid-cols-4")}>
        {panels.map((p) => (
          <Panel key={p.row.subjectId} panel={p} today={today} from={from} />
        ))}
      </div>
      <p className="pace-key mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
        <Key>
          <line x1="0" y1="5" x2="20" y2="5" stroke="currentColor" strokeWidth="2.5" />
        </Key>
        <span className="-ml-3">done so far</span>
        <Key>
          <line x1="0" y1="5" x2="20" y2="5" stroke="currentColor" strokeWidth="2.5" strokeDasharray="4 3" />
        </Key>
        <span className="-ml-3">where this pace leads</span>
        <Key>
          <line x1="0" y1="5" x2="20" y2="5" stroke="currentColor" strokeWidth="1" />
        </Key>
        <span className="-ml-3">what the deadline needs</span>
      </p>
    </>
  );
}

function Key({ children }: { children: React.ReactNode }) {
  return (
    <svg width="20" height="10" className="self-center" aria-hidden>
      {children}
    </svg>
  );
}

const path = (pts: PacePoint[]) => pts.map((p, i) => `${i === 0 ? "M" : "L"}${(p.x * 100).toFixed(2)} ${(100 - p.y).toFixed(2)}`).join("");

function Panel({ panel, today, from }: { panel: PacePanel; today: number; from: Date }) {
  const { row, history, projected, needed, cut } = panel;
  const color = projectColor(row.color);
  const deadline = ownDeadline(row);
  const goal = needed?.[1];
  const landing = projected?.[1] ?? (needed ? { x: needed[1].x, y: row.currentPct } : undefined);
  const start = history[0];
  // the words under the chart are as wide in a narrow panel as in a wide one, so where they fit goes by pixels
  const [axis, width] = useWidth<HTMLDivElement>();
  const todayAt = Math.max(today * width, LABEL.start + LABEL.today / 2);
  const showToday = today * width > LABEL.start && (!goal || goal.x * width - todayAt > (LABEL.today + LABEL.date) / 2);
  // a deadline days away stands where the first day does, and it is the one that counts
  const showStart = !goal || goal.x > 0.88 || goal.x * width > LABEL.start + LABEL.date / 2;
  return (
    <figure className="@container min-w-0" title={paceWhy(row)}>
      {/* the verdict goes under the name in a narrow panel, where the two would cut each other */}
      <figcaption className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-2 text-sm @min-[24rem]:grid-cols-[auto_minmax(0,1fr)_auto]">
        <span className="dot h-2.5 w-2.5" style={{ background: color }} />
        <span className="truncate font-medium" title={row.name}>
          {row.name}
        </span>
        <span className="col-start-2 @min-[24rem]:col-start-3">
          <Verdict v={row} />
        </span>
      </figcaption>
      <div className="pace-plot">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <line className="pace-goal" x1="0" x2="100" y1="0" y2="0" />
          <line className="pace-base" x1="0" x2="100" y1="100" y2="100" />
          <line className="pace-today" x1={today * 100} x2={today * 100} y1="0" y2="100" />
          {history.length > 1 && (
            <>
              <path d={`${path(history)}L${today * 100} 100L${(start.x * 100).toFixed(2)} 100Z`} style={{ fill: color }} opacity={0.2} />
              <path className="pace-line" d={path(history)} style={{ stroke: color }} />
            </>
          )}
          {needed && <path className="pace-needed" d={path(needed)} />}
          {projected && <path className="pace-line" data-kind="projected" d={path(projected)} style={{ stroke: color }} />}
          {/* the gap itself, on the day it counts */}
          {goal && landing && !cut && goal.y - landing.y > 0.5 && (
            <line className={cn("pace-gap", row.outlook && "text-muted")} x1={goal.x * 100} x2={goal.x * 100} y1={100 - goal.y} y2={100 - landing.y} />
          )}
        </svg>
        <span className="pace-full" aria-hidden>
          100%
        </span>
        <span className="pace-dot" style={{ left: `${today * 100}%`, top: `${100 - row.currentPct}%`, background: color }} />
      </div>
      <div ref={axis} className="relative h-4 text-xs text-muted" aria-hidden>
        {showStart && <span className="absolute left-0">{day(from)}</span>}
        {showToday && <AxisLabel x={todayAt / width}>today</AxisLabel>}
        {goal && deadline && <AxisLabel x={goal.x}>{cut ? `${day(deadline)} \u203a` : day(deadline)}</AxisLabel>}
      </div>
      <p className="mt-2 text-xs text-muted">{sentence(row)}</p>
    </figure>
  );
}

/** Centred on its place, but never past the edge of the chart. */
function AxisLabel({ x, children }: { x: number; children: React.ReactNode }) {
  return (
    <span className="absolute whitespace-nowrap" style={x > 0.88 ? { right: 0 } : { left: `${x * 100}%`, transform: "translateX(-50%)" }}>
      {children}
    </span>
  );
}

function Verdict({ v }: { v: VelocityRow }) {
  if (v.status === "done") return <span className="text-xs text-ok">done</span>;
  const o = ownDeadline(v) ? v.outlook : null;
  if (!o) return <span className="text-xs text-muted">no deadline</span>;
  const short = 100 - Math.round(o.projectedPct);
  const byHours = o.hours && (o.verdict === "behind" ? `${aboutHours(o.hours.short)} short` : o.verdict === "tight" ? `fits at ${o.hours.target}h a day` : "fits");
  return (
    <span className={cn("whitespace-nowrap text-xs font-medium", TONE[o.verdict])}>
      {o.verdict === "overdue" ? "past its deadline" : byHours ? byHours : short < 1 ? "makes it" : `${short} point${short === 1 ? "" : "s"} short`}
    </span>
  );
}

const everyPeriod = (days: number) => (days === 7 ? "a week" : days === 1 ? "a day" : `every ${days} days`);
const day = (d: Date) => fmtDay(d);

function sentence(v: VelocityRow): React.ReactNode {
  if (v.status === "done") return "Finished.";
  if (v.status === "stalled" || v.etaDate === null) return "No points gained lately, so there is no pace to project.";
  const o = ownDeadline(v) ? v.outlook : null;
  return (
    <>
      Gains <Num>{fmtPts(v.velocity)}</Num> point{fmtPts(v.velocity) === "1.0" ? "" : "s"} {everyPeriod(v.periodDays)}
      {o && o.needed !== null && (
        <>
          , needs <Num>{fmtPts(o.needed)}</Num>
        </>
      )}
      . Done {finish(v.etaDate)} at this pace{v.confidence === "thin" ? ", going by one period only" : ""}.
    </>
  );
}

function Num({ children }: { children: React.ReactNode }) {
  return <span className="font-medium tabular-nums text-fg">{children}</span>;
}

/** A date more than a year away claims a precision that a pace does not have. */
function finish(d: Date, now = new Date()): string {
  return d.getTime() - now.getTime() > 365 * 86_400_000 ? "in over a year" : `by ${fmtDay(d, now)}`;
}

function fmtDay(d: Date, now = new Date()): string {
  const sameYear = d.getFullYear() === now.getFullYear() || Math.abs(d.getTime() - now.getTime()) < 120 * 86_400_000;
  return fmtDate(d, sameYear ? { month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "numeric" });
}

/** Whole numbers once the rate is big enough that a decimal is false precision. */
function fmtPts(n: number): string {
  return Math.abs(n) >= 10 ? n.toFixed(0) : n.toFixed(1);
}

function fmtSpan(days: number): string {
  if (days < 14) return `${Math.max(1, Math.round(days))} days`;
  const weeks = days / 7;
  return `${weeks < 3 ? weeks.toFixed(1) : Math.round(weeks)} weeks`;
}

const CONFIDENCE_WHY: Record<VelocityRow["confidence"], string> = {
  none: "Nothing has moved yet, so there is no pace to measure.",
  thin: "Only one period of real movement so far. One good or bad period will swing this a lot.",
  fair: "A few periods of movement. Usable, still jumpy.",
  good: "Several periods of steady movement behind this.",
};

/** What the numbers rest on, for the tooltip. */
function paceWhy(v: VelocityRow): string {
  const what = v.periodDays === 7 ? "week" : "period";
  return [
    `${v.gained >= 0 ? "+" : ""}${v.gained.toFixed(1)} points over ${fmtSpan(v.basisPeriods * v.periodDays)}`,
    `${v.activePeriods} ${what}${v.activePeriods === 1 ? "" : "s"} of that moved (${v.activePace.toFixed(1)} points each)`,
    v.startedAt ? `Started ${fmtDay(v.startedAt)}` : null,
    CONFIDENCE_WHY[v.confidence],
    v.outlook ? deadlineWhy(v, v.outlook) : "No deadline on this project or its tasks, so there is nothing to be on track for.",
  ]
    .filter(Boolean)
    .join("\n");
}

function deadlineWhy(v: VelocityRow, o: DeadlineOutlook): string {
  const when = fmtDay(o.date);
  if (o.verdict === "done") return `Finished. The deadline was ${when}.`;
  if (o.verdict === "overdue") return `The deadline ${when} has passed with ${(100 - v.currentPct).toFixed(0)} points still open.`;
  if (o.inherited) return `The project has no deadline of its own. Its next task is due ${when}.`;
  const days = o.daysLeft === 0 ? "today" : `in ${o.daysLeft} day${o.daysLeft === 1 ? "" : "s"}`;
  const fits = !o.hours ? "" : o.verdict === "behind" ? ` About ${aboutHours(o.hours.short)} too much at ${o.hours.target}h a day.` : ` The work fits at ${o.hours.target}h a day.`;
  return `Due ${when}, ${days}.${fits} At this pace it reaches ${o.pacePct.toFixed(0)}%.`;
}
