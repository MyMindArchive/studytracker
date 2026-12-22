import { useMemo } from "react";
import { useApp } from "../../store/app";
import { dayMeasures, ringRadii, sector } from "../../lib/measure";
import { hoursToday } from "../../lib/stats";
import { fmtHours } from "../../lib/time";
import { Arch } from "../ui/Arch";
import { Pyramid } from "../ui/Pyramid";

const R = 104;
/** Rings of the half disc: today, then the days before it going inwards. */
const DAYS = 3;
/** Arches of the bridge, one per day up to today: the Pont des Arts has seven too. */
const ARCHES = 7;
const RADII = ringRadii(DAYS, R, 66);
/** First letter of the weekday that many days ago. */
const weekday = (ago: number) => {
  const d = new Date();
  d.setDate(d.getDate() - ago);
  return d.toLocaleDateString(undefined, { weekday: "narrow" });
};
/** The half circle runs from nine o'clock to three, so a full day is half a turn. */
const half = (v: number) => -0.25 + v / 2;

/**
 * Today's hours against the daily target, at the foot of the sidebar on every
 * screen. Drawn as a half disc, as a pyramid, and as a bridge or the tides over the
 * last seven days; the skin shows one.
 */
export function TodayFigure() {
  const nodes = useApp((s) => s.nodes);
  const sessions = useApp((s) => s.sessions);
  const target = useApp((s) => s.settings.daily_target_hours);
  const week = useMemo(() => dayMeasures(nodes, sessions, target, ARCHES), [nodes, sessions, target]);
  const days = week.slice(0, DAYS);
  return (
    <div className="today-figure @max-[9rem]/nav:hidden">
      <p className="today-text">
        <span className="stat text-2xl">{fmtHours(hoursToday(sessions))}</span> <span className="text-xs text-muted">of {fmtHours(target, target % 1 ? 1 : 0)} today</span>
      </p>
      <svg className="disc w-full" viewBox={`0 0 ${R * 2} ${R}`} role="img" aria-label={`Today is the outer ring, the ${DAYS - 1} days before it are inside`}>
        {days.map((day, i) => (
          <g key={day.key}>
            <title>{day.title}</title>
            <path d={sector(R, R, RADII[i + 1], RADII[i], half(0), half(1))} style={{ fill: "var(--disc-rest)" }} />
            {day.parts.map((p) => (
              <path key={p.from} d={sector(R, R, RADII[i + 1], RADII[i], half(p.from), half(p.to))} style={{ fill: p.color }} />
            ))}
            {i > 0 && <circle cx={R} cy={R} r={RADII[i]} className="disc-line" />}
          </g>
        ))}
      </svg>
      <Pyramid parts={days[0].parts} className="w-full" />
      <ol className="bridge week-bridge" aria-label={`The last ${ARCHES} days against the daily target`}>
        {week
          .map((day, ago) => (
            <li key={day.key} title={day.title} data-today={ago === 0}>
              <span>{weekday(ago)}</span>
              <Arch parts={day.parts} reflection />
            </li>
          ))
          .reverse()}
      </ol>
      {/* one tide a day: high water is the target */}
      <ol className="tides" aria-label={`The last ${ARCHES} days against the daily target`}>
        {week
          .map((day, ago) => (
            <li key={day.key} title={day.title} data-today={ago === 0} style={{ "--tide": day.parts.at(-1)?.to ?? 0 } as React.CSSProperties}>
              <span>{weekday(ago)}</span>
            </li>
          ))
          .reverse()}
      </ol>
    </div>
  );
}
