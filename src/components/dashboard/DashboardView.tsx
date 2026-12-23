import { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useApp } from "../../store/app";
import {
  agingWip,
  estimateBias,
  plannedVsActual,
  reworkRate,
  sessionStats,
  thisWeekBySubject,
  timeBySubject,
  velocity,
  IDLE_DAYS,
  MIN_SUPPORT,
  PACE_WINDOW_PERIODS,
  UNASSIGNED,
  type AgingFlag,
  type AgingRow,
  type BiasRow,
  type PlannedActualRow,
  type SessionStats,
} from "../../lib/stats";
import {
  attentionFinding,
  estimateFinding,
  FLAG_LABEL,
  hoursFinding,
  lookBackFinding,
  paceFinding,
  sessionFinding,
  shortHours,
  studyFinding,
  weekFinding,
} from "../../lib/findings";
import { byOutlook } from "../../lib/outlook";
import { dayKey, fmtDuration, fmtHours, fmtKeyShort } from "../../lib/time";
import type { SessionSource } from "../../types";
import { cn } from "../../lib/cn";
import { readJson, writeJson } from "../../lib/resize";
import { projectColor } from "../../lib/projectColor";
import { InfoTip } from "../ui/Field";
import { HourBar } from "./HourBar";
import { finishedWorks } from "../../lib/walk";
import { wallOf } from "../../lib/paintings";
import { GreenRoom } from "../walk/GreenRoom";
import { StampBook } from "../kyoto/StampBook";
import { Outlook } from "./Outlook";
import { PacePanels } from "./PacePanels";

const UNASSIGNED_COLOR = "#9ca3af";
/** As many tasks as stand beside this week without making the row taller. */
const AGING_SHOWN = 5;
/** Whether the cards about the past are open; it belongs to the screen, not to the study data. */
const LOOK_BACK_KEY = "studytracker.look_back";

export function DashboardView() {
  const nodes = useApp((s) => s.nodes);
  const sessions = useApp((s) => s.sessions);
  const history = useApp((s) => s.history);
  const statusHistory = useApp((s) => s.statusHistory);
  const rollup = useApp((s) => s.rollup);
  const dailyTarget = useApp((s) => s.settings.daily_target_hours);
  const periodDays = useApp((s) => s.settings.pace_period_days);
  const select = useApp((s) => s.select);
  const setView = useApp((s) => s.setView);
  const [period, setPeriod] = useState<"day" | "week" | "month">("day");
  const [showLeaves, setShowLeaves] = useState(false);
  const [allAging, setAllAging] = useState(false);
  const [lookBack, setLookBack] = useState(() => readJson(LOOK_BACK_KEY, false, (v): v is boolean => typeof v === "boolean"));
  const toggleLookBack = () => {
    setLookBack(!lookBack);
    writeJson(LOOK_BACK_KEY, !lookBack);
  };

  const now = new Date();
  const week = useMemo(() => thisWeekBySubject(nodes, sessions, now), [nodes, sessions]); // eslint-disable-line react-hooks/exhaustive-deps
  const series = useMemo(() => timeBySubject(nodes, sessions, period, now), [nodes, sessions, period]); // eslint-disable-line react-hooks/exhaustive-deps
  const pva = useMemo(() => plannedVsActual(nodes, sessions, rollup), [nodes, sessions, rollup]);
  const vel = useMemo(() => byOutlook(velocity(nodes, history, sessions, now, undefined, undefined, periodDays)), [nodes, history, sessions, periodDays]); // eslint-disable-line react-hooks/exhaustive-deps
  const stats = useMemo(() => sessionStats(sessions, now), [sessions]); // eslint-disable-line react-hooks/exhaustive-deps
  const aging = useMemo(() => agingWip(nodes, history, sessions, statusHistory, now), [nodes, history, sessions, statusHistory]); // eslint-disable-line react-hooks/exhaustive-deps
  const bias = useMemo(() => estimateBias(nodes, sessions), [nodes, sessions]);
  const rework = useMemo(() => reworkRate(nodes, history), [nodes, history]);

  const finished = useMemo(() => finishedWorks(nodes, rollup, history, sessions), [nodes, rollup, history, sessions]);
  const wall = useMemo(() => wallOf(nodes), [nodes]);

  const reworkTotal = rework[0];
  const behind = week.filter((w) => w.behindTwoWeeks);
  /** What the bars are measured against: the daily target, or the weekly targets together. */
  const weekTarget = week.reduce((a, w) => a + (w.target ?? 0), 0);
  const target = period === "day" && dailyTarget > 0 ? dailyTarget : period === "week" && weekTarget > 0 ? weekTarget : null;
  const studied = series.rows.reduce((a, r) => a + series.keys.reduce((b, k) => b + (Number(r[k.key]) || 0), 0), 0);
  /** One unit for every tick on the time axis: minutes while the tallest bar is
   *  under an hour, hours after that. Mixing "1.1h" and "42m" on one axis made
   *  the gaps between ticks look uneven when they were not. */
  const axis = useMemo(() => {
    const max = Math.max(0, target ?? 0, ...series.rows.map((r) => series.keys.reduce((a, k) => a + (Number(r[k.key]) || 0), 0)));
    return timeAxis(max);
  }, [series, target]);
  const subjectsPva = pva.filter((r) => r.level === "subject");
  /** What the folded cards found, so folding them hides the charts and not the answers. */
  const pastFindings = [
    ["Hours", hoursFinding(subjectsPva)],
    ["Estimates", estimateFinding(bias)],
    ["Sessions", sessionFinding(stats)],
  ].filter(([, finding]) => finding);
  /** Every bar in a card is drawn on the same scale, so their lengths compare. */
  const weekScale = Math.max(...week.map((w) => Math.max(w.hours, w.target ?? 0)), 0);
  const hoursScale = Math.max(...subjectsPva.map((r) => Math.max(r.hoursLogged, r.estHours ?? 0)), 0);
  const leavesBySubject = new Map<string, typeof pva>();
  for (const r of pva) if (r.level === "leaf") leavesBySubject.set(r.subjectId, [...(leavesBySubject.get(r.subjectId) ?? []), r]);

  return (
    <div className="dash h-full overflow-y-auto p-5">
      <div className="dash-grid grid grid-cols-12 gap-4">
        <Outlook velocity={vel} />

        <section className="card col-span-12 xl:col-span-7">
          <CardTitle finding={attentionFinding(aging)}>Needs attention</CardTitle>
          {aging.length === 0 ? (
            <Empty>No single task is overdue, blocked, running long or gone quiet.</Empty>
          ) : (
            <AgingTable
              rows={allAging ? aging : aging.slice(0, AGING_SHOWN)}
              now={now}
              onOpen={(id) => {
                select(id);
                setView("tree");
              }}
            />
          )}
          {aging.length > AGING_SHOWN && (
            <button className="btn btn-sm mt-3" onClick={() => setAllAging(!allAging)} aria-expanded={allAging}>
              {allAging ? `Show the first ${AGING_SHOWN}` : `Show all ${aging.length}`}
            </button>
          )}
        </section>

        <section className="card col-span-12 flex flex-col xl:col-span-5">
          <CardTitle finding={weekFinding(week)}>This week</CardTitle>
          {week.length === 0 ? (
            <Empty>Add projects with a weekly target to track them here.</Empty>
          ) : (
            <>
              <ul className="mt-4 flex flex-1 flex-col justify-around gap-3">
                {week.map((w) => (
                  <li key={w.subjectId}>
                    <div className="flex items-baseline gap-2 text-sm">
                      <span className="dot h-2.5 w-2.5" style={{ background: projectColor(w.color) }} />
                      <span className="min-w-0 flex-1 truncate">{w.name}</span>
                      <span className="whitespace-nowrap tabular-nums">
                        {shortHours(w.hours)}
                        {w.target != null && <span className="text-muted"> of {shortHours(w.target)}</span>}
                      </span>
                    </div>
                    <HourBar hours={w.hours} target={w.target} scale={weekScale} color={w.color} />
                  </li>
                ))}
              </ul>
              {behind.length > 0 && (
                <p className="mt-4 flex items-baseline gap-1.5 text-xs text-warn">
                  <AlertTriangle size={12} className="shrink-0 translate-y-0.5" />
                  {behind.length === week.length && week.length > 1 ? "Every project" : behind.map((w) => w.name).join(", ")} missed the target in both of the last two weeks.
                </p>
              )}
            </>
          )}
        </section>

        <section className="card col-span-12">
          <CardTitle finding={paceFinding(vel)}>Pace</CardTitle>
          {vel.length === 0 ? (
            <Empty>Percent history drives this once you start updating tasks.</Empty>
          ) : (
            <>
              <PacePanels rows={vel} />
              <Explainer>
                Pace is the points you gained divided by the days it took, counted from the day a project started (at most {PACE_WINDOW_PERIODS} periods of {periodDays} days back; the
                period length is in Settings). A project starts when it was created or at its first logged session, whichever came first, so filling in hours you already put in corrects
                the pace. What the deadline needs is the pace that would take the project from today to 100% on the day.
              </Explainer>
            </>
          )}
        </section>

        <section className="card col-span-12">
          <div className="flex items-start justify-between gap-4">
            <CardTitle finding={studyFinding(studied, series.rows.length, period, stats.streakDays)}>Study time</CardTitle>
            <div className="seg shrink-0">
              {(["day", "week", "month"] as const).map((p) => (
                <button key={p} onClick={() => setPeriod(p)} className="seg-item" data-active={period === p}>
                  {p}
                </button>
              ))}
            </div>
          </div>
          {/* The key carries each project's total, so it is part of the data. */}
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs">
            {series.keys.map((k) => {
              const total = series.rows.reduce((a, r) => a + (Number(r[k.key]) || 0), 0);
              if (total === 0) return null;
              return (
                <li key={k.key} className="flex items-baseline gap-1.5">
                  <span className="dot h-2 w-2" style={{ background: k.key === UNASSIGNED ? UNASSIGNED_COLOR : projectColor(k.color) }} />
                  {k.name} <span className="tabular-nums text-muted">{shortHours(total)}</span>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series.rows} margin={{ top: 18, right: 0, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="bucket" axisLine={{ stroke: "var(--border)" }} tickLine={false} tick={AXIS_TEXT} tickFormatter={(v: string) => fmtKeyShort(v)} minTickGap={10} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={AXIS_TEXT}
                  width={34}
                  domain={[0, axis.ticks[axis.ticks.length - 1]]}
                  ticks={axis.ticks}
                  tickFormatter={(v: number) => fmtAxis(v, axis.minutes)}
                />
                <Tooltip
                  cursor={{ fill: "var(--panel-2)" }}
                  contentStyle={tooltipStyle}
                  formatter={(v: number) => fmtHours(Number(v))}
                  labelFormatter={(v: string) => (period === "week" ? `Week of ${fmtKeyShort(v)}` : fmtKeyShort(v))}
                  labelStyle={{ color: "var(--muted)" }}
                />
                {/* the line in the colour of the card keeps two projects of equal lightness apart */}
                {series.keys.map((k) => (
                  <Bar
                    key={k.key}
                    dataKey={k.key}
                    name={k.name}
                    stackId="t"
                    fill={k.key === UNASSIGNED ? UNASSIGNED_COLOR : projectColor(k.color)}
                    stroke="var(--panel)"
                    strokeWidth={1.5}
                    radius={0}
                    maxBarSize={56}
                  />
                ))}
                {target !== null && (
                  <ReferenceLine
                    y={target}
                    stroke="var(--fg)"
                    strokeWidth={1.5}
                    label={{ value: `target ${shortHours(target)}`, position: "insideBottomRight", fontSize: 12, fill: "var(--fg)", className: "target-label" }}
                  />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card col-span-12">
          <div className="flex items-start justify-between gap-4">
            <CardTitle finding={lookBackFinding(stats)}>Look back</CardTitle>
            <button className="btn btn-sm shrink-0" onClick={toggleLookBack} aria-expanded={lookBack}>
              {lookBack ? "Hide" : "Show"} hours, estimates and sessions
            </button>
          </div>
          {!lookBack && pastFindings.length > 0 && (
            <ul className="mt-3 grid gap-x-8 gap-y-2 text-sm lg:grid-cols-3">
              {pastFindings.map(([name, finding]) => (
                <li key={name}>
                  <span className="font-medium">{name}</span> <span className="text-muted">{finding}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {lookBack && (
          <>
            <section className="card col-span-12 xl:col-span-7">
              <div className="flex items-start justify-between gap-4">
                <CardTitle finding={hoursFinding(subjectsPva)}>Hours</CardTitle>
                <label className="mt-1 flex shrink-0 items-center gap-1.5 text-xs text-muted">
                  <input type="checkbox" checked={showLeaves} onChange={(e) => setShowLeaves(e.target.checked)} /> show tasks
                </label>
              </div>
              {subjectsPva.length === 0 ? (
                <Empty>No projects yet.</Empty>
              ) : (
                <>
                  <ul className="mt-4 flex flex-col gap-3">
                    {subjectsPva.map((s) => (
                      <li key={s.id}>
                        <PlannedRow row={s} scale={hoursScale} />
                        {(showLeaves ? leavesBySubject.get(s.subjectId) ?? [] : []).map((l) => (
                          <PlannedRow key={l.id} row={l} scale={hoursScale} leaf />
                        ))}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 text-xs text-muted">
                    The bar is hours spent and the upright line is hours planned. The diamond is how much of the plan the finished work stands for: a bar well past it costs more than it should.
                  </p>
                </>
              )}
            </section>

            <section className="card col-span-12 xl:col-span-5">
              <CardTitle finding={estimateFinding(bias)}>Estimates</CardTitle>
              <BiasTable rows={bias} />
              {/* nothing went backwards: nothing to say */}
              {reworkTotal.backwards > 0 && (
                <p className="mt-4 flex items-baseline gap-1 text-xs text-muted">
                  {`A percent went down ${reworkTotal.backwards} time${reworkTotal.backwards === 1 ? "" : "s"}, ${(reworkTotal.rate * 100).toFixed(0)}% of all changes, giving back ${reworkTotal.pointsLost.toFixed(reworkTotal.pointsLost >= 1 ? 0 : 1)} points.`}
                  <InfoTip text="A percent that drops means work was redone, called done too early, or re-scoped. Pace only ever shows the net." className="translate-y-0.5" />
                </p>
              )}
            </section>

            <section className="card col-span-12">
              <CardTitle finding={sessionFinding(stats)}>Sessions</CardTitle>
              {stats.count === 0 ? (
                <Empty>Finish a timer or log some time and your study hours show up here.</Empty>
              ) : (
                <>
                  <div className="mt-3 flex flex-wrap items-baseline gap-x-10 gap-y-2">
                    <Figure value={fmtHours(stats.totalHours, 0)}>studied in total</Figure>
                    <Figure value={String(stats.daysLogged)}>day{stats.daysLogged === 1 ? "" : "s"} with something logged</Figure>
                    {stats.completionRate !== null && <Figure value={`${Math.round(stats.completionRate * 100)}%`}>of timers ran to the end</Figure>}
                  </div>
                  <Heatmap data={stats.heatmap} note={HEATMAP_NOTE[stats.heatmapBasis]} />
                  <Explainer>
                    Lengths are the median, not the average: one long Sunday would drag an average to a length no session ever had. The longest fifth of your blocks run{" "}
                    {fmtDuration(stats.p85Seconds)} or more. Counted here: {sourceLine(stats.sources)}.
                  </Explainer>
                </>
              )}
            </section>
          </>
        )}
        {nodes.length > 0 && (
          <>
            <GreenRoom works={finished} wall={wall} />
            <StampBook works={finished} wall={wall} />
          </>
        )}
      </div>
    </div>
  );
}

/** A title and, in a quieter tone on the same line, what the card found. */
/** A number stays on the line of the word it counts. */
function CardTitle({ children, finding }: { children: React.ReactNode; finding: string }) {
  return (
    <h2 className="section-title min-w-0">
      {children} {finding && <span className="finding">{finding.replace(/(\d\S*) /g, "$1\u00a0")}</span>}
    </h2>
  );
}

/** A number that carries its own label: "68h studied in total". */
function Figure({ value, children }: { value: string; children: React.ReactNode }) {
  return (
    <p>
      <span className="stat text-2xl">{value}</span> <span className="text-sm text-muted">{children}</span>
    </p>
  );
}

/* ------------------------------------------------- needs attention */

const FLAG_CLASS: Record<AgingFlag, string> = {
  late: "text-danger",
  blocked: "text-warn",
  overrun: "text-warn",
  idle: "text-muted",
  "not-started": "text-muted",
};

const FLAG_WHY: Record<AgingFlag, string> = {
  late: "Past its deadline and not finished.",
  blocked: "Flagged as waiting on something. Clear the flag on the task when it frees up.",
  overrun: "Open longer than 85% of your comparable finished tasks took.",
  idle: `Nothing logged and no percent moved for ${IDLE_DAYS} days or more.`,
  "not-started": "Still at 0% after the day it was meant to begin.",
};

/** "6 days", "3 weeks", "4 months": the resolution the number actually has. */
function fmtDays(d: number | null): string {
  if (d === null) return "\u2013";
  const n = Math.max(0, d);
  if (n < 1) return "today";
  const [value, unit] = n < 14 ? [n, "day"] : n < 60 ? [n / 7, "week"] : [n / 30.44, "month"];
  return `${Math.round(value)} ${unit}${Math.round(value) === 1 ? "" : "s"}`;
}

/**
 * Each task as a stretch of time on one shared axis that ends today: solid while it
 * was worked on, pale since it went quiet. How long and how stale are then two
 * lengths to compare, not two columns to subtract.
 */
function AgingTable({ rows, now, onOpen }: { rows: AgingRow[]; now: Date; onOpen: (id: string) => void }) {
  const span = Math.max(7, ...rows.map((r) => r.ageDays ?? 0));
  const typical = rows.some((r) => r.typicalDays !== null);
  return (
    <>
      <table className="mt-3 w-full table-fixed text-sm">
        <colgroup>
          <col className="w-[40%]" />
          <col className="w-[19%]" />
          <col className="w-[21%]" />
          <col className="w-[11%]" />
          <col className="w-[9%]" />
        </colgroup>
        <thead className="table-head text-left">
          <tr>
            <th className="py-1">Task</th>
            <th className="py-1">Why</th>
            <th className="py-1">
              <span className="flex justify-between">
                <span>{fmtKeyShort(dayKey(new Date(now.getTime() - span * 86_400_000)), now)}</span>
                <span>today</span>
              </span>
            </th>
            <th className="py-1 text-right">Spent</th>
            <th className="py-1 text-right">Done</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <AgingRowView key={r.id} r={r} span={span} onOpen={() => onOpen(r.id)} />
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-muted">
        Solid while you worked on it, pale since the last hour logged or percent changed.{typical ? " The upright line is when tasks like it are usually done." : ""}
      </p>
    </>
  );
}

function AgingRowView({ r, span, onOpen }: { r: AgingRow; span: number; onOpen: () => void }) {
  const why = [
    ...r.flags.map((f) => FLAG_WHY[f]),
    r.startedAt ? `First worked on ${r.startedAt.toLocaleDateString()}.` : "No hours logged and no percent above zero yet.",
    r.typicalDays !== null
      ? `Comparable finished tasks ${r.typicalFrom === "project" ? "in this project" : "across all projects"}: 85% were done within ${fmtDays(r.typicalDays)}.`
      : `Not enough finished tasks yet to say what is typical (needs ${MIN_SUPPORT}).`,
    r.blockedDays !== null ? `Blocked for ${fmtDays(r.blockedDays)}.` : null,
  ]
    .filter(Boolean)
    .join("\n");
  const at = (daysAgo: number) => `${Math.max(0, Math.min(100, 100 - (daysAgo / span) * 100))}%`;
  const color = projectColor(r.color);
  const idle = r.idleDays ?? 0;

  return (
    <tr className="border-t border-app align-middle" title={why}>
      <td className="py-2 pr-3">
        <button className="flex w-full items-start gap-2 text-left" onClick={onOpen} title={`${r.subjectName} \u203a ${r.name}`}>
          <span className="dot mt-1.5 h-2 w-2" style={{ background: color }} />
          <span className="min-w-0">
            <span className="line-clamp-2 hover:underline">{r.name}</span>
            <span className="block truncate text-xs text-muted">{r.subjectName}</span>
          </span>
        </button>
      </td>
      <td className="py-2 pr-3">
        <span className="flex flex-wrap gap-1">
          {r.flags.map((f) => (
            <span key={f} className={cn("tag", FLAG_CLASS[f])} title={FLAG_WHY[f]}>
              {f === "idle" ? "quiet" : FLAG_LABEL[f]}
              {f === "blocked" && r.blockedDays !== null && r.blockedDays >= 1 ? ` ${fmtDays(r.blockedDays)}` : ""}
              {f === "idle" ? ` ${fmtDays(r.idleDays)}` : ""}
            </span>
          ))}
        </span>
      </td>
      <td className="py-2">
        {r.ageDays === null ? (
          <span className="text-xs text-muted">not started</span>
        ) : (
          <span className="age-bar" role="img" aria-label={`Open ${fmtDays(r.ageDays)}, quiet ${fmtDays(r.idleDays)}`}>
            <span style={{ left: at(r.ageDays), right: 0, background: `color-mix(in srgb, ${color} 28%, var(--panel))` }} />
            <span style={{ left: at(r.ageDays), right: `calc(100% - ${at(idle)})`, background: color, minWidth: 3 }} />
            {r.typicalDays !== null && r.typicalDays <= r.ageDays && <i style={{ left: at(r.ageDays - r.typicalDays) }} />}
          </span>
        )}
      </td>
      <td className="py-2 text-right tabular-nums">{fmtHours(r.hoursLogged)}</td>
      <td className="py-2 text-right tabular-nums">{r.pct.toFixed(0)}%</td>
    </tr>
  );
}

/* ----------------------------------------------------- estimate bias */

/** "1.8x over", "0.7x under", "on the money". */
function fmtRatio(ratio: number | null): { text: string; cls: string } {
  if (ratio === null) return { text: "\u2013", cls: "text-muted" };
  if (ratio >= 0.9 && ratio <= 1.1) return { text: `${ratio.toFixed(2)}\u00d7`, cls: "text-ok" };
  return { text: `${ratio.toFixed(2)}\u00d7`, cls: ratio > 1 ? "text-warn" : "" };
}

function BiasTable({ rows }: { rows: BiasRow[] }) {
  const pooled = rows[0];
  if (!pooled || pooled.samples === 0) {
    return <Empty>Finish a task that had an estimate and some logged hours, and the bias shows up here.</Empty>;
  }
  return (
    <>
      {pooled.ratio !== null && pooled.ratio > 1.1 && <p className="mt-1 text-sm text-muted">A four-hour estimate usually costs {shortHours(4 * pooled.ratio)}.</p>}
      <table className="mt-3 w-full text-sm">
        <thead className="table-head text-left">
          <tr>
            <th className="w-2/5 py-1.5">Project</th>
            <th className="py-1.5 text-right">Tasks</th>
            <th className="py-1.5 text-right">Planned</th>
            <th className="py-1.5 text-right">Took</th>
            <th className="py-1.5 text-right" title="Median of actual ÷ estimate, averaged in log space so 2x over and 2x under cancel out">
              Typical
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const f = fmtRatio(r.fallback ? null : r.ratio);
            return (
              <tr
                key={r.subjectId ?? "all"}
                className={cn("border-t border-app", r.subjectId === null && "font-medium")}
                title={
                  r.fallback
                    ? `Only ${r.samples} finished task${r.samples === 1 ? "" : "s"} here, fewer than ${MIN_SUPPORT}: too few to call anything typical.`
                    : `${r.samples} finished task${r.samples === 1 ? "" : "s"} behind this ratio.`
                }
              >
                <td className="max-w-0 truncate py-1.5">
                  {r.color && <span className="dot mr-2 h-2 w-2" style={{ background: projectColor(r.color) }} />}
                  {r.name}
                </td>
                <td className="py-1.5 text-right tabular-nums">{r.samples}</td>
                <td className="py-1.5 text-right tabular-nums text-muted">{fmtHours(r.estHours)}</td>
                <td className="py-1.5 text-right tabular-nums">{fmtHours(r.actualHours)}</td>
                <td className={cn("py-1.5 text-right tabular-nums", f.cls)}>
                  {f.text}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}

/* ---------------------------------------------------------- sessions */

const HEATMAP_NOTE: Record<SessionStats["heatmapBasis"], string> = {
  timer: "timed blocks only",
  entered: "start times as you typed them",
  none: "",
};

/** "12 timed · 40 logged by hand" — what the numbers above are actually made of. */
function sourceLine(sources: Record<SessionSource, number>): string {
  const parts: string[] = [];
  if (sources.timer) parts.push(`${sources.timer} timed`);
  if (sources.manual) parts.push(`${sources.manual} logged by hand`);
  if (sources.imported) parts.push(`${sources.imported} imported`);
  if (sources.unknown) parts.push(`${sources.unknown} before this was recorded`);
  return parts.join(" \u00b7 ");
}

/**
 * Round tick steps in a single unit: minutes while the tallest bar is under an
 * hour, hours after that. Mixing "1.1h" and "42m" on one axis, at steps of
 * 0.35 h, made the spacing look uneven when it was not.
 */
function timeAxis(maxHours: number): { minutes: boolean; ticks: number[] } {
  const minutes = maxHours < 1;
  const steps = minutes ? [5, 10, 15, 30].map((m) => m / 60) : [0.25, 0.5, 1, 2, 4, 5, 10, 20, 25, 50, 100];
  const top = Math.max(maxHours, minutes ? 5 / 60 : 1);
  const step = steps.find((st) => top / st <= 4) ?? steps[steps.length - 1];
  const n = Math.ceil(top / step - 1e-9);
  return { minutes, ticks: Array.from({ length: n + 1 }, (_, i) => i * step) };
}

/** Axis label in the one unit the whole axis uses (see timeAxis). */
function fmtAxis(v: number, minutes: boolean): string {
  if (v === 0) return "0";
  if (minutes) return `${Math.round(v * 60)}m`;
  return `${Math.round(v * 100) / 100}h`;
}

/** The bars' labels take a style object, not a class: the small size, spelled out. */
const AXIS_TEXT = { fontSize: 12, fill: "var(--muted)" };
const tooltipStyle = { background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12, color: "var(--fg)" };

function PlannedRow({ row, scale, leaf }: { row: PlannedActualRow; scale: number; leaf?: boolean }) {
  const planned = row.estHours || null; // no estimate, or one of zero, is nothing to measure against
  return (
    <div className={cn("grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_8.5rem] items-center gap-4 text-sm", leaf && "mt-1 text-xs text-muted")}>
      <span className={cn("flex min-w-0 items-center gap-2", leaf && "pl-[1.125rem]")}>
        {!leaf && <span className="dot h-2.5 w-2.5" style={{ background: projectColor(row.color) }} />}
        <span className="truncate" title={row.name}>
          {row.name}
        </span>
      </span>
      <HourBar hours={row.hoursLogged} target={planned} done={planned === null ? undefined : (planned * row.pct) / 100} scale={scale} color={row.color} thin={leaf} />
      <span className="whitespace-nowrap text-right tabular-nums">
        {row.overrun && (
          <span className="text-warn" title="Hours spent are past the plan with under 80% done">
            <AlertTriangle size={12} className="mr-1 inline align-[-1px]" aria-label="over" />
          </span>
        )}
        {shortHours(row.hoursLogged)}
        {planned !== null && <span className="text-muted"> of {shortHours(planned)}</span>}
        <span className="ml-2 inline-block w-9">{row.pct.toFixed(0)}%</span>
      </span>
    </div>
  );
}

/** Method notes stay one click away instead of a paragraph under every chart. */
function Explainer({ children }: { children: React.ReactNode }) {
  return (
    <details className="explainer mt-2 text-xs text-muted">
      <summary>How is this calculated?</summary>
      <p className="mt-1.5 max-w-[60ch] leading-5">{children}</p>
    </details>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="py-8 text-center text-xs text-muted">{children}</div>;
}

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Hours by weekday and time of day: the stronger the colour, the more. Only the part of the day that was ever used is drawn. */
function Heatmap({ data, note }: { data: number[][]; note: string }) {
  const max = Math.max(0, ...data.flat());
  if (max === 0) return null;
  const used = Array.from({ length: 24 }, (_, h) => h).filter((h) => data.some((d) => d[h] > 0));
  // whole blocks of three hours, so the first label always stands over the first column
  const first = Math.floor(used[0] / 3) * 3;
  const last = Math.min(24, Math.max(first + 12, Math.ceil((used[used.length - 1] + 1) / 3) * 3));
  const from = Math.min(first, last - 12);
  const hours = Array.from({ length: last - from }, (_, i) => from + i);
  return (
    <div className="mt-4">
      <div className="grid gap-0.5" style={{ gridTemplateColumns: `2.25rem repeat(${hours.length}, minmax(0, 1fr))` }}>
        <div />
        {hours.map((h) => (
          <div key={h} className="whitespace-nowrap text-xs text-muted">
            {h % 3 === 0 ? `${h}:00` : ""}
          </div>
        ))}
        {data.map((row, d) => (
          <RowCells key={d} label={DOW[d]} row={row} hours={hours} max={max} />
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">
        The strongest square is {fmtHours(max)}
        {note ? `, ${note}` : ""}.
      </p>
    </div>
  );
}
function RowCells({ label, row, hours, max }: { label: string; row: number[]; hours: number[]; max: number }) {
  return (
    <>
      <div className="text-xs leading-5 text-muted">{label}</div>
      {hours.map((h) => (
        <div
          key={h}
          className="h-5"
          title={`${label} ${h}:00, ${fmtHours(row[h])}`}
          style={{ background: row[h] > 0 ? `color-mix(in srgb, var(--accent) ${Math.round(15 + (row[h] / max) * 85)}%, var(--panel-2))` : "var(--panel-2)" }}
        />
      ))}
    </>
  );
}
