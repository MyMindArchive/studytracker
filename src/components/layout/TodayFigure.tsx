import { fmtHours } from "../../lib/time";
import { useToday } from "../timer/useToday";
import { DaySail } from "../halong/DaySail";
import { DayLotus } from "../vietnam/DayLotus";
import { Pyramid } from "../ui/Pyramid";
import { Tower } from "../ui/Tower";
import { Worn } from "../ui/Worn";

/**
 * Today's hours against the daily target, at the foot of the menu on every screen: the
 * skin's own symbol, full when the target is reached. The pyramid, the tower, the
 * sail of a boat, a lotus or a paper window that lights up; the skin shows one.
 */
export function TodayFigure() {
  const { hours, target, measure: today } = useToday();
  const share = today.parts.at(-1)?.to ?? 0;
  return (
    <div className="today-figure @max-[9rem]/nav:hidden" title={today.title}>
      <p className="today-text">
        <span className="stat text-2xl">{fmtHours(hours)}</span> <span className="text-xs text-muted">of {fmtHours(target, target % 1 ? 1 : 0)} today</span>
      </p>
      <Worn by="louvre">
        <Pyramid parts={today.parts} className="w-full" />
      </Worn>
      <Worn by="paris">
        <Tower share={share} className="tower" />
      </Worn>
      <Worn by="halong">
        <DaySail share={share} />
      </Worn>
      <Worn by="vietnam">
        <DayLotus share={share} />
      </Worn>
      <Worn by="kyoto">
        <i className="lamp" style={{ "--share": share } as React.CSSProperties} aria-hidden />
      </Worn>
    </div>
  );
}
