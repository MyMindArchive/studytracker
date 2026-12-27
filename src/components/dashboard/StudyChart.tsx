import { useMemo, useState } from "react";
import { UNASSIGNED, type TimeSeries } from "../../lib/stats";
import { shortHours } from "../../lib/findings";
import { projectColor } from "../../lib/projectColor";
import { useWidth } from "../../lib/resize";
import { fmtHours, fmtKeyShort } from "../../lib/time";

export const UNASSIGNED_COLOR = "#9ca3af";
export const seriesColor = (k: TimeSeries["keys"][number]) => (k.key === UNASSIGNED ? UNASSIGNED_COLOR : projectColor(k.color));

/** The picture is 240 high; the bars stand between TOP and FOOT, to the right of the hours. */
const HIGH = 240;
const TOP = 18;
const FOOT = 210;
const LEFT = 34;
/** A bar takes this much of its place, and is never wider than WIDEST. */
const SHARE = 0.8;
const WIDEST = 56;
/** About as wide as a letter of the small size is, for the room a date needs. */
const LETTER = 6.6;

const targetLabel = (target: number) => `target ${shortHours(target)}`;
/** Where the bars end: the target's line is named to the right of them, because on a bar nobody could read it. */
const endOf = (w: number, target: number | null) => (target === null ? w : w - targetLabel(target).length * LETTER - 8);

/**
 * One unit for every tick on the time axis: minutes while the tallest bar is under an hour, hours after that. Mixing
 * "1.1h" and "42m" on one axis made the gaps between ticks look uneven when they were not.
 */
export function timeAxis(maxHours: number): { minutes: boolean; ticks: number[] } {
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

const hoursOf = (row: TimeSeries["rows"][number], key: string) => Number(row[key]) || 0;

/** The bars, `w` wide. `at` is the one that is pointed at. */
export function StudyBars({ series, target, w, at }: { series: TimeSeries; target: number | null; w: number; at: number | null }) {
  const { minutes, ticks } = useMemo(() => timeAxis(Math.max(0, target ?? 0, ...series.rows.map((r) => series.keys.reduce((a, k) => a + hoursOf(r, k.key), 0)))), [series, target]);
  const y = (hours: number) => FOOT - (hours / ticks[ticks.length - 1]) * (FOOT - TOP);
  const end = endOf(w, target);
  const place = (end - LEFT) / series.rows.length;
  const bar = Math.min(WIDEST, place * SHARE);
  const dates = series.rows.map((r) => fmtKeyShort(String(r.bucket)));
  // every date, or every second or third one if they would touch; the last is always there
  const every = Math.max(1, Math.ceil((Math.max(...dates.map((d) => d.length)) * LETTER + 10) / place));
  return (
    <svg className="study-bars" width={w} height={HIGH} role="img" aria-label={`Hours studied, ${dates[0]} to ${dates[dates.length - 1]}`}>
      <path className="study-grid" d={ticks.map((t) => `M${LEFT} ${y(t)}H${end}`).join("")} />
      {at !== null && <rect className="study-here" x={LEFT + at * place} y={TOP} width={place} height={FOOT - TOP} />}
      {ticks.map((t) => (
        <text key={t} x={LEFT - 8} y={y(t)} dy="0.355em" textAnchor="end">
          {fmtAxis(t, minutes)}
        </text>
      ))}
      {series.rows.map((row, i) => {
        let sum = 0;
        return (
          <g key={dates[i] + i}>
            {series.keys.map((k) => {
              const hours = hoursOf(row, k.key);
              if (hours <= 0) return null;
              sum += hours;
              return <rect key={k.key} className="study-bar" x={LEFT + i * place + (place - bar) / 2} y={y(sum)} width={bar} height={y(sum - hours) - y(sum)} fill={seriesColor(k)} />;
            })}
            {(series.rows.length - 1 - i) % every === 0 && (
              <text x={LEFT + (i + 0.5) * place} y={FOOT + 8} dy="0.71em" textAnchor="middle">
                {dates[i]}
              </text>
            )}
          </g>
        );
      })}
      {target !== null && (
        <>
          <path className="study-target" d={`M${LEFT} ${y(target)}H${end}`} />
          <text className="target-label" x={end + 6} y={y(target)} dy="0.355em">
            {targetLabel(target)}
          </text>
        </>
      )}
    </svg>
  );
}

/**
 * Hours per day, week or month, a bar for each with the projects on top of each other. Pointing at a bar names what is
 * in it, in the order it is stacked; what is not in it is left out.
 */
export function StudyChart({ series, target, period }: { series: TimeSeries; target: number | null; period: "day" | "week" | "month" }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  const place = (endOf(w, target) - LEFT) / series.rows.length;
  // another period can have fewer bars than the one that was pointed at
  const row = at === null ? undefined : series.rows[at];
  const parts = row ? series.keys.map((k) => ({ ...k, hours: hoursOf(row, k.key) })).filter((k) => k.hours > 0).reverse() : [];
  const label = row && fmtKeyShort(String(row.bucket));
  const middle = LEFT + ((at ?? 0) + 0.5) * place;
  const room = Math.min(WIDEST, place * SHARE) / 2 + 10;
  return (
    <div
      ref={ref}
      className="relative mt-2 h-60"
      onPointerMove={(e) => {
        const k = Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - LEFT) / place);
        setAt(k >= 0 && k < series.rows.length ? k : null);
      }}
      onPointerLeave={() => setAt(null)}
    >
      {w > LEFT && <StudyBars series={series} target={target} w={w} at={row ? at : null} />}
      {row && (
        <div className="study-tip text-xs" style={middle < w / 2 ? { left: middle + room } : { right: w - middle + room }}>
          <p className="flex justify-between gap-4 text-muted">
            {period === "week" ? `Week of ${label}` : label} <span className="tabular-nums">{fmtHours(parts.reduce((a, k) => a + k.hours, 0))}</span>
          </p>
          {parts.map((k) => (
            <p key={k.key} className="flex items-center gap-2">
              <span className="dot h-2 w-2" style={{ background: seriesColor(k) }} />
              <span className="min-w-0 flex-1 truncate">{k.name}</span>
              <span className="tabular-nums">{fmtHours(k.hours)}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
