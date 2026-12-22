import { useMemo } from "react";
import { useApp } from "../../store/app";
import { dayMeasures, ringRadii, sector } from "../../lib/measure";
import { hoursToday } from "../../lib/stats";
import { fmtHours } from "../../lib/time";
import { Mont } from "../ui/Mont";
import { Pyramid } from "../ui/Pyramid";
import { Tower } from "../ui/Tower";

const R = 104;
const [OUTER, INNER] = ringRadii(1, R, 72);
/** The half circle runs from nine o'clock to three, so a full day is half a turn. */
const half = (v: number) => -0.25 + v / 2;

/**
 * Today's hours against the daily target, at the foot of the menu on every screen: the
 * skin's own symbol, full when the target is reached. A half ring, the pyramid, the
 * tower or the Mont; the skin shows one.
 */
export function TodayFigure() {
  const nodes = useApp((s) => s.nodes);
  const sessions = useApp((s) => s.sessions);
  const target = useApp((s) => s.settings.daily_target_hours);
  const [today] = useMemo(() => dayMeasures(nodes, sessions, target, 1), [nodes, sessions, target]);
  const share = today.parts.at(-1)?.to ?? 0;
  return (
    <div className="today-figure @max-[9rem]/nav:hidden" title={today.title}>
      <p className="today-text">
        <span className="stat text-2xl">{fmtHours(hoursToday(sessions))}</span> <span className="text-xs text-muted">of {fmtHours(target, target % 1 ? 1 : 0)} today</span>
      </p>
      <svg className="disc w-full" viewBox={`0 0 ${R * 2} ${R}`} aria-hidden>
        <path d={sector(R, R, INNER, OUTER, half(0), half(1))} style={{ fill: "var(--disc-rest)" }} />
        {today.parts.map((p) => (
          <path key={p.from} d={sector(R, R, INNER, OUTER, half(p.from), half(p.to))} style={{ fill: p.color }} />
        ))}
      </svg>
      <Pyramid parts={today.parts} className="w-full" />
      <Tower share={share} className="tower" />
      <Mont share={share} />
    </div>
  );
}
