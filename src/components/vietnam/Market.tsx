import { memo } from "react";
import { MARKET } from "../../lib/vietnam";
import { fmtSpan, fromIso } from "../../lib/time";
import type { Session } from "../../types";

/** The sessions without a task: boats of a floating market with goods nobody has sorted yet. A click ticks the row in the list. */
export const Market = memo(function Market({ sessions, ticked, onTick }: { sessions: Session[]; ticked: Set<string>; onTick: (id: string) => void }) {
  const boats = sessions.slice(0, MARKET.length);
  const more = sessions.length - boats.length;
  return (
    <div className="market" aria-hidden>
      {sessions.length > 0 && (
        <p className="adrift-note text-xs">
          A boat rows home once its session has a task. Click a boat to tick its row.
          {more > 0 && ` ${more} more in the list.`}
        </p>
      )}
      <div className="v-scene">
        <i className="v-river" />
        <i className="v-bank" />
        {boats
          .map((s, i) => {
            const { x, y, k, cargo, flip } = MARKET[i];
            return (
              <div
                key={s.id}
                className="market-boat"
                data-ticked={ticked.has(s.id)}
                style={{ left: `${x * 100}%`, "--y": y, "--k": k } as React.CSSProperties}
                onClick={() => onTick(s.id)}
                title={`${fmtSpan(s.actual_seconds)}, ${fromIso(s.started_at).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}${s.note ? `: ${s.note}` : ""}`}
              >
                <i className="sampan" data-cargo={cargo} data-flip={flip} />
                <b className="market-tag v-tag text-xs">{fmtSpan(s.actual_seconds)}</b>
              </div>
            );
          })
          .reverse()}
      </div>
    </div>
  );
});
