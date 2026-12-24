import { memo } from "react";
import type { Session } from "../../types";
import { fmtDate, fmtSpan, fromIso } from "../../lib/time";
import { Regular } from "../ui/Visitors";

/** The newest ones stand here; the table under the shelf has all. */
const SHELF = 12;

/** One corner of the frame behind the cloth: the mitre, the wedge that keeps the cloth tight, and three tacks. */
const Corner = ({ x, y }: { x: 0 | 1; y: 0 | 1 }) => (
  <svg x={x ? "100%" : 0} y={y ? "100%" : 0} overflow="visible">
    <g transform={`scale(${x ? -1 : 1} ${y ? -1 : 1})`}>
      <path className="back-wedge" d="M10 10H19L10 19Z" />
      <path className="back-line" d="M0 0L10 10" />
      <path className="back-tack" d="M4 13h.01M13 4h.01M4 31h.01" />
    </g>
  </svg>
);

/**
 * The back of a canvas: cloth in a frame of bars. It is as wide as the session was long, and only the lengths follow:
 * the picture has no viewBox, so its places are percents and everything else keeps its size.
 */
const Back = () => (
  <svg aria-hidden>
    <rect className="back-cloth" width="100%" height="100%" />
    <g className="back-cross">
      {["back-shade", "back-line", "back-wood"].map((c) => (
        <g key={c} className={c}>
          <line x1="50%" x2="50%" y1="0" y2="100%" />
          <line x1="0" x2="100%" y1="46%" y2="46%" />
        </g>
      ))}
      <line className="back-lit" x1="0" x2="100%" y1="46%" y2="46%" />
      <circle className="back-nail" cx="50%" cy="46%" r={1.8} />
    </g>
    {["back-shade", "back-line", "back-wood"].map((c) => (
      <rect key={c} className={`back-frame ${c}`} width="100%" height="100%" />
    ))}
    <rect className="back-lit" width="100%" height="100%" />
    {([0, 1] as const).flatMap((x) => ([0, 1] as const).map((y) => <Corner key={`${x}${y}`} x={x} y={y} />))}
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
            <div key={s.id} className="store-work" data-ticked={ticked.has(s.id)} style={{ "--min": Math.max(1, s.actual_seconds / 60) } as React.CSSProperties} onClick={() => onTick(s.id)} title={`${fmtSpan(s.actual_seconds)}, ${fmtDate(when, { weekday: "long", month: "short", day: "numeric" })}${s.note ? `: ${s.note}` : ""}`}>
              <Back />
              <span className="store-tag text-xs">
                <b>{fmtSpan(s.actual_seconds)}</b>
                <span>{fmtDate(when, { weekday: "short" })}</span>
              </span>
            </div>
          );
        })}
        {more > 0 && <span className="store-more text-xs">{more} more in the list</span>}
      </div>
      <svg className="store-keeper" viewBox="-60 -110 150 118">
        <ellipse className="visitor-shade" cx={-14} cy={0.5} rx={19} ry={2.600} />
        <ellipse className="visitor-shade" cx={56} cy={0.5} rx={40} ry={2.800} />
        {/* a crate that is still nailed shut, with a rope to carry it and the arrows that say which way is up */}
        <path className="crate" d="M22-46H84V0H22Z" />
        <path className="crate-side" d="M77-46H84V0H77Z" />
        <path className="crate-grain" d="M33-42Q46-40 58-42T73-41M33-35.500H50M56-36Q64-34 73-35.500M33-27Q42-25 52-27T73-26M34-20H46M60-20.500H72M33-11Q50-9 73-11M36-5H56M62-4.500H72" />
        <path className="crate-line" d="M22-31H84M22-15.500H84M29-46V0M77-46V0" />
        <path className="crate-rope" d="M22-27Q15-25 15.500-19T22-17" />
        <path className="crate-mark" d="M46-19V-28M42.500-24.500L46-28.500L49.500-24.500M60-19V-28M56.500-24.500L60-28.500L63.500-24.500M43-17.800H63" />
        <path className="crate-nail" d={[-38.500, -23, -7.500].map((y) => `M25.500 ${y}h.01M80.500 ${y}h.01`).join("")} />
        <g transform="translate(-18 0)">
          <Regular />
        </g>
      </svg>
    </div>
  );
});
