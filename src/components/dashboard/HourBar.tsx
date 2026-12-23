import { projectColor } from "../../lib/projectColor";
/**
 * Hours against a target, drawn on a scale the whole card shares: twice as long is
 * twice the hours, in any row. The pale track runs to the target and an upright line
 * marks its end, so hours past the target still show where it was. The full width is
 * never less than an hour, and what reads as "0h" has no bar: a few seconds are not much.
 */
export function HourBar({
  hours,
  target,
  done,
  scale,
  color,
  thin,
}: {
  hours: number;
  target: number | null;
  /** hours of the target that the work done so far stands for; a diamond marks it */
  done?: number;
  /** hours at the full width */
  scale: number;
  color: string | null;
  thin?: boolean;
}) {
  const at = (h: number) => `${Math.min(100, (h / Math.max(scale, 1)) * 100)}%`;
  return (
    <div className="hour-bar" data-thin={thin} aria-hidden>
      {target !== null && <span className="hour-track" style={{ width: at(target) }} />}
      {hours >= 0.05 && <span className="hour-fill" style={{ width: at(hours), background: projectColor(color) }} />}
      {target !== null && target > 0 && <span className="hour-target" style={{ left: at(target) }} />}
      {done !== undefined && done > 0 && <span className="hour-done" style={{ left: at(done) }} />}
    </div>
  );
}
