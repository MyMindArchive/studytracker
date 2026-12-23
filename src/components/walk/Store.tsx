import { memo } from "react";
import type { Session } from "../../types";
import { fmtSpan, fromIso } from "../../lib/time";
import { Regular } from "../ui/Visitors";

/** The newest ones stand here; the table under the shelf has all. */
const SHELF = 12;

/** The back of a canvas. It stretches with the time, so its lines keep their width and only the shape gives. */
const Back = () => (
  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
    <path className="back-edge" d="M0 1L100 0L99.500 100L.5 99Z" />
    <path className="back-cloth" d="M5 7L95 6L95 94L5 93Z" />
    <path className="back-cross" d="M50 6V94M5 50H95" />
    <path className="back-wood" d="M4 5.500L96 5L96 95L4 94.500Z" />
    <path className="back-line" d="M8 10L92 9.500L92 90.500L8 90ZM0 1L8 10M100 0L92 9.500M99.500 100L92 90.500M.5 99L8 90" />
  </svg>
);

/**
 * The store behind the galleries. A session without a task is a canvas nobody has named yet: it stands with its
 * face to the wall, as wide as it was long in time, and its tag says only when and how long. A click ticks it in
 * the table. For the skin that shows it; the table says the same in words.
 */
export const Store = memo(function Store({ sessions, ticked, onTick }: { sessions: Session[]; ticked: Set<string>; onTick: (id: string) => void }) {
  const here = sessions.slice(0, SHELF);
  const more = sessions.length - here.length;
  return (
    <div className="store" data-bare={here.length === 0} aria-hidden>
      <div className="store-shelf">
        {here.map((s) => {
          const when = fromIso(s.started_at);
          return (
            <div key={s.id} className="store-work" data-ticked={ticked.has(s.id)} style={{ "--min": Math.max(1, s.actual_seconds / 60) } as React.CSSProperties} onClick={() => onTick(s.id)} title={`${fmtSpan(s.actual_seconds)}, ${when.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}${s.note ? `: ${s.note}` : ""}`}>
              <Back />
              <span className="store-tag text-xs">
                <b>{fmtSpan(s.actual_seconds)}</b>
                <span>{when.toLocaleDateString(undefined, { weekday: "short" })}</span>
              </span>
            </div>
          );
        })}
        {more > 0 && <span className="store-more text-xs">{more} more in the list</span>}
      </div>
      <svg className="store-keeper" viewBox="-60 -110 150 118">
        {/* a crate that is still nailed shut */}
        <path className="crate" d="M22-46H84V0H22Z" />
        <path className="crate-line" d="M22-31H84M22-15.500H84M29-46V0M77-46V0" />
        <g transform="translate(-18 0)">
          <Regular />
        </g>
      </svg>
    </div>
  );
});
