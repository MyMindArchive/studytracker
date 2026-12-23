import { memo } from "react";
import { ADRIFT } from "../../lib/halong";
import { fmtSpan, fromIso } from "../../lib/time";
import type { Session } from "../../types";
import { Boat } from "./Boat";
import { Scenery } from "./Scenery";

/** The sessions without a task: boats whose sails have no colour yet. A click ticks the row in the list. */
export const Adrift = memo(function Adrift({ sessions, ticked, onTick }: { sessions: Session[]; ticked: Set<string>; onTick: (id: string) => void }) {
  const boats = sessions.slice(0, ADRIFT.length);
  const more = sessions.length - boats.length;
  return (
    <div className="adrift" aria-hidden>
      {sessions.length > 0 && (
        <p className="adrift-note text-xs">
          A sail takes its colour once the session has a task. Click a boat to tick its row.
          {more > 0 && ` ${more} more in the list.`}
        </p>
      )}
      <div className="h-scene">
        <Scenery />
        {boats
          .map((s, i) => (
            <div key={s.id} className="adrift-boat" data-ticked={ticked.has(s.id)} onClick={() => onTick(s.id)} title={`${fmtSpan(s.actual_seconds)}, ${fromIso(s.started_at).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}${s.note ? `: ${s.note}` : ""}`}>
              <Boat no={i} at={ADRIFT[i]} share={0} />
              <b className="adrift-tag text-xs" style={{ left: `${ADRIFT[i].x * 100}%`, "--y": ADRIFT[i].y, "--k": ADRIFT[i].k } as React.CSSProperties}>
                {fmtSpan(s.actual_seconds)}
              </b>
            </div>
          ))
          .reverse()}
      </div>
    </div>
  );
});
