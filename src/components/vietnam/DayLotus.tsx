import { dayLotus } from "../../lib/vietnam";

/** Today at the foot of the menu: a lotus, stitched as far as the daily target is reached. */
export function DayLotus({ share }: { share: number }) {
  return (
    <span className="day-lotus" aria-hidden>
      <i className="day-lotus-plan" />
      <i className="day-lotus-thread" style={{ clipPath: dayLotus(share) }} />
    </span>
  );
}
