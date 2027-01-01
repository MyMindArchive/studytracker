import { useMemo } from "react";
import { addDays, startOfDay } from "date-fns";
import { Play } from "lucide-react";
import { useApp } from "../../store/app";
import { useTimer } from "../../store/timer";
import { useNext } from "../ui/useNext";
import { aboutHours, dayPlan, firstTask, forecastLater, forecastWhy, type DayPlan } from "../../lib/forecast";
import { fmtDate } from "../../lib/time";
import { cn } from "../../lib/cn";

/**
 * What to do now, for how long, and whether everything still fits, in a line or two. The sum behind it stands under
 * "Why?": all projects share the same hours, so what is due is added up date by date.
 */
export function TodayLine({ className, start = false }: { className?: string; /** with a button that starts the timer on it */ start?: boolean }) {
  const nodes = useApp((s) => s.nodes);
  const rollup = useApp((s) => s.rollup);
  const sessions = useApp((s) => s.sessions);
  const forecast = useApp((s) => s.forecast);
  const target = useApp((s) => s.settings.daily_target_hours);
  const [top] = useNext(1);
  const today = startOfDay(new Date()).getTime();
  const plan = useMemo(() => dayPlan({ nodes, rollup, sessions, forecast, dailyTargetHours: target, now: new Date() }), [nodes, rollup, sessions, forecast, target, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const task = useMemo(() => (top ? firstTask(top.node.id, nodes, forecast) : null), [top, nodes, forecast]);
  const f = task && forecast.get(task.id);
  if (!task && plan.stops.length === 0) return null;
  const { short } = plan;
  return (
    <section className={cn("today-line text-sm", className)} aria-label="Today">
      {task && (
        <div className="flex items-center gap-3">
          {start && (
            <button className="start-btn shrink-0" aria-label={`Start the timer on ${task.name}`} title="Start the timer on this task" onClick={() => useTimer.getState().startFor(task.id)}>
              <Play size={12} />
            </button>
          )}
          <p className="min-w-0">
            <span className="text-muted">Today: </span>
            <span className="font-medium">{task.name}</span>
            {f && <span title={forecastWhy(f)}>{f.hoursLeft === null ? ", no forecast yet" : `, about ${aboutHours(f.hoursLeft)} left`}</span>}
          </p>
        </div>
      )}
      {short ? (
        <p className="text-warn">
          {plan.unknown > 0 ? "At least" : "About"} {aboutHours(short.hours)} more work than fits by {dateOf(short.days)}{short.later > 0 && `, counting ${aboutHours(short.later)} that may still turn up`}, with {short.most.name} the largest part. Drop something, move a date or add hours.
        </p>
      ) : (
        plan.stops.length > 0 && <p className="text-muted">{paceOf(plan)}</p>
      )}
      {(plan.stops.length > 0 || plan.unknown > 0) && (
        <details className="explainer text-xs text-muted">
          <summary>Why?</summary>
          {plan.stops.length > 0 && (
            <table className="mb-1 mt-1 tabular-nums">
              <thead>
                <tr className="text-left">
                  <th className="pr-4 font-medium">Due</th>
                  <th className="pr-4 font-medium">Mostly</th>
                  <th className="pr-4 text-right font-medium">Work by then</th>
                  <th className="text-right font-medium">Time by then</th>
                </tr>
              </thead>
              <tbody>
                {plan.stops.slice(0, STOPS_SHOWN).map((s) => (
                  <tr key={s.date} className={cn(target > 0 && s.days >= 0 && s.date === short?.date && "text-warn")}>
                    <td className="whitespace-nowrap pr-4">{s.days < 0 ? "overdue" : dateOf(s.days)}</td>
                    <td className="max-w-40 truncate pr-4">{s.node.name}</td>
                    <td className="pr-4 text-right">{aboutHours(s.work)}</td>
                    <td className="text-right">{s.days < 0 || target <= 0 ? "–" : s.room < 0.1 ? "0h" : aboutHours(s.room)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p>
            {target > 0 && `Time is your daily target of ${target}h on ${plan.studyDays === 7 ? "every day" : `${plan.studyDays} days a week`}. `}
            Work is learned from the hours your finished tasks took. {plan.stops.length > 0 && forecastLater(plan.later, plan.laterFrom)}
            {plan.unknown > 0 && ` ${plan.unknown} ${plan.unknown === 1 ? "task with a deadline has" : "tasks with a deadline have"} no forecast yet.`}
          </p>
        </details>
      )}
    </section>
  );
}

const STOPS_SHOWN = 6;
const dateOf = (days: number) => (days === 0 ? "today" : days === 1 ? "tomorrow" : fmtDate(addDays(new Date(), days), { month: "short", day: "numeric" }));

function paceOf(plan: DayPlan): string {
  const late = plan.stops.some((s) => s.days < 0);
  if (plan.today < 0.1) return late ? "Enough for today. Some work is still overdue." : "Enough for today: every deadline still fits.";
  const hours = `${plan.unknown > 0 ? "At least" : "About"} ${aboutHours(plan.today)}${plan.today < plan.perDay - 0.1 ? " more" : ""} today`;
  return late ? `${hours}, the overdue work first.` : `${hours} keeps every deadline.`;
}
