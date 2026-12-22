import { useMemo } from "react";
import { useApp } from "../../store/app";
import { dayMeasures, sector } from "../../lib/measure";
import { hoursToday } from "../../lib/stats";
import { fmtHours } from "../../lib/time";
import { Pyramid } from "../ui/Pyramid";

const R = 104;
const RING = 24;
/** The rings inside today's, left and right half of each: colour only, no data. */
const INNER = [
  { r: 80, left: 1, right: 2 },
  { r: 56, left: 3, right: 4 },
  { r: 32, left: 2, right: 1 },
];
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
  const [day] = useMemo(() => dayMeasures(nodes, sessions, target, 1), [nodes, sessions, target]);
  const text = `${fmtHours(hoursToday(sessions))} of ${fmtHours(target)} today`;
  return (
    <div className="max-[999px]:hidden">
      <div className="px-4 pb-2 text-xs text-muted">{text}</div>
      <svg className="disc w-full" viewBox={`0 0 ${R * 2} ${R}`} aria-hidden>
        <path d={sector(R, R, R - RING, R, half(0), half(1))} style={{ fill: "var(--disc-rest)" }} />
        {day.parts.map((p) => (
          <path key={p.from} d={sector(R, R, R - RING, R, half(p.from), half(p.to))} style={{ fill: p.color }} />
        ))}
        {INNER.map(({ r, left, right }, i) => {
          const inner = INNER[i + 1]?.r ?? 0;
          return (
            <g key={r}>
              <path d={sector(R, R, inner, r, -0.25, 0)} style={{ fill: `var(--disc-core-${left})` }} />
              <path d={sector(R, R, inner, r, 0, 0.25)} style={{ fill: `var(--disc-core-${right})` }} />
            </g>
          );
        })}
      </svg>
      <Pyramid parts={day.parts} className="w-full" />
    </div>
  );
}
