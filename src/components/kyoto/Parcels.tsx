import { memo } from "react";
import type { Session } from "../../types";
import { cloth, shelve } from "../../lib/kyoto";
import { useWidth } from "../../lib/resize";
import { fmtSpan, fromIso } from "../../lib/time";
import { Slip } from "./Slip";

/** The newest ones stand here; the table under the shelf has all. */
const SHELF = 12;
/** Between two parcels there is room for the tags, which are wider than the smallest parcel. */
const GAP = 30;
const MORE = 116;

/**
 * The entrance of a town house. A session without a task is a parcel in its wrapping cloth: nobody knows yet what is
 * in it. It is as wide as the session was long, and a click ticks its row in the table. For the skin that shows it; the
 * table says the same in words.
 */
export const Parcels = memo(function Parcels({ sessions, ticked, onTick }: { sessions: Session[]; ticked: Set<string>; onTick: (id: string) => void }) {
  const [ref, room] = useWidth<HTMLDivElement>();
  const newest = sessions.slice(0, SHELF);
  const parcels = newest.length > 0 && room > 0 ? shelve(newest.map((s) => s.actual_seconds), room, GAP, MORE) : [];
  const more = sessions.length - parcels.length;
  return (
    <div className="entrance" data-bare={sessions.length === 0} aria-hidden>
      <div ref={ref} className="entrance-shelf">
        {parcels.map(({ width, drawn }, i) => {
          const s = newest[i];
          const when = fromIso(s.started_at);
          return (
            <div key={s.id} className="parcel" data-ticked={ticked.has(s.id)} data-drawn={drawn} style={{ "--wide": `${width}px`, "--cloth": cloth(s.id) } as React.CSSProperties} onClick={() => onTick(s.id)} title={`${fmtSpan(s.actual_seconds)}, ${when.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}${s.note ? `: ${s.note}` : ""}`}>
              <i />
              <span className="parcel-tag text-xs">
                <b>{fmtSpan(s.actual_seconds)}</b>
                <span>{when.toLocaleDateString(undefined, { weekday: "short" })}</span>
              </span>
            </div>
          );
        })}
        {more > 0 && <span className="entrance-more text-xs">{more} more in the list</span>}
      </div>
      <p className="entrance-note text-xs">{sessions.length > 0 ? "A parcel is a session without a task: nobody knows yet what is in it. Click one to tick its row. An empty shelf is the goal." : "The shelf is empty, and that is the goal."}</p>
      <Slip view="玄関" />
      <i className="entrance-tray" />
      <i className="entrance-sandals" />
      <i className="entrance-umbrella" />
    </div>
  );
});
