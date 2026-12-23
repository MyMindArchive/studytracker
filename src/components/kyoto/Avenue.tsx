import type { Part } from "../../lib/measure";

/** Every avenue starts at another house of the same long street. */
const APART = 337;

/**
 * A project is an avenue through the city, and all have one length, so they compare. The part that is done lies in
 * clear view with its people and shops, mist lies over the part its pace still reaches by the deadline, and a cloud
 * hides what is missing then. The float stands where the work is. In every row of the table, which says the same in
 * numbers; for the skin that shows it.
 */
export function Avenue({ parts, no, color }: { parts: Part[]; no: number; color: string }) {
  const now = parts.find((p) => !p.soft)?.to ?? 0;
  const lands = parts.at(-1)?.to ?? 0;
  return (
    <span className="avenue" style={{ "--now": now, "--lands": lands, "--way": color, "--from": `${-no * APART}px`, "--no": no } as React.CSSProperties} aria-hidden>
      <span className="avenue-street">
        {lands > now && <i className="avenue-mist" />}
        {now > 0 && (
          <i className="avenue-clear">
            <i className="avenue-leaf" />
            <i className="avenue-cloth" />
          </i>
        )}
        {lands < 1 && <i className="avenue-cloud" />}
      </span>
      <i className="avenue-float">
        <i />
      </i>
      <i className="avenue-end" />
    </span>
  );
}
