import { daySail } from "../../lib/halong";

/** Today at the foot of the menu: a sail in four panels, each a quarter of the daily target. */
export function DaySail({ share }: { share: number }) {
  return (
    <span className="day-sail" aria-hidden>
      <i style={{ clipPath: daySail(share) }} />
    </span>
  );
}
