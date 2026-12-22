import { useMemo } from "react";
import { useApp } from "../../store/app";
import { dayMeasures, ringRadii, sector } from "../../lib/measure";
import { hoursToday } from "../../lib/stats";
import { fmtHours } from "../../lib/time";
import { Pyramid } from "../ui/Pyramid";

const R = 104;
/** Rings of the half disc: today, then the days before it going inwards. */
const DAYS = 3;
const RADII = ringRadii(DAYS, R, 66);
/** The half circle runs from nine o'clock to three, so a full day is half a turn. */
const half = (v: number) => -0.25 + v / 2;

/**
 * Today's hours against the daily target, at the foot of the sidebar on every
 * screen. Drawn both as a half disc and as a pyramid; the skin shows one.
 */
export function TodayFigure() {
  const nodes = useApp((s) => s.nodes);
  const sessions = useApp((s) => s.sessions);
  const target = useApp((s) => s.settings.daily_target_hours);
  const days = useMemo(() => dayMeasures(nodes, sessions, target, DAYS), [nodes, sessions, target]);
  return (
    <div className="today-figure max-[999px]:hidden">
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
    </div>
  );
}
