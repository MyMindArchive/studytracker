import { memo, type CSSProperties } from "react";
import { bulk, WAITING } from "../../lib/vietnam";
import { fmtDate, fmtSpan, fromIso } from "../../lib/time";
import { useDark } from "../../lib/useDark";
import type { Session } from "../../types";

/**
 * The sessions without a task: by day buckets of flowers that nobody has fetched yet, by night basket boats still out in the
 * bay. The longer the session, the larger the bunch or the boat. A click ticks the row in the list.
 */
export const Porch = memo(function Porch({ sessions, ticked, onTick, night }: { sessions: Session[]; ticked: Set<string>; onTick: (id: string) => void; night?: boolean }) {
  const dark = useDark();
  const late = night ?? dark;
  const waiting = sessions.slice(0, WAITING);
  const more = sessions.length - waiting.length;
  const sizes = bulk(waiting.map((s) => s.actual_seconds));
  return (
    <div className="v-porch" aria-hidden>
      {sessions.length > 0 && (
        <p className="v-note text-xs">
          {late ? "A boat comes ashore once its session has a task. Click a boat to tick its row." : "A bunch goes to its owner once its session has a task. Click a bunch to tick its row."}
          {more > 0 && ` ${more} more in the list.`}
        </p>
      )}
      <div className="v-scene" style={{ "--n": Math.max(1, waiting.length) } as CSSProperties}>
        <i className="v-field" />
        {waiting.map((s, i) => (
          <div
            key={s.id}
            className="v-waiting"
            data-ticked={ticked.has(s.id)}
            style={{ "--i": i, "--no": i % 3, "--k": sizes[i] } as CSSProperties}
            onClick={() => onTick(s.id)}
            title={`${fmtSpan(s.actual_seconds)}, ${fmtDate(fromIso(s.started_at), { weekday: "long", month: "short", day: "numeric" })}${s.note ? `: ${s.note}` : ""}`}
          >
            <i className={late ? "v-basket-boat" : "v-bucket"} />
            <b className="v-tag text-xs">{fmtSpan(s.actual_seconds)}</b>
          </div>
        ))}
      </div>
    </div>
  );
});
