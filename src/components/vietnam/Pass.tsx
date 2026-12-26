import { memo, type CSSProperties } from "react";
import { LANES, laneOf } from "../../lib/vietnam";
import type { Climbing } from "../walk/Stairs";

/**
 * The first tasks of the Focus list as motorbikes on the pass above the sea, each as far as its task is done; the crossing
 * is 100%. The list above says the same in words.
 */
export const Pass = memo(function Pass({ climbing, onOpen }: { climbing: Climbing[]; onOpen: (id: string) => void }) {
  const riders = climbing.slice(0, LANES);
  return (
    <div className="v-pass" aria-hidden>
      <div className="v-scene">
        <i className="v-road" />
        {riders.map((c, i) => (
          <div key={c.id} className="v-lane" style={{ "--lane": laneOf(i, riders.length), "--share": Math.min(1, Math.max(0, c.pct / 100)), "--way": c.color } as CSSProperties} onClick={() => onOpen(c.id)} title={`${c.name}, ${Math.round(c.pct)}%`}>
            <i className="v-track" />
            <i className="v-beam" />
            <i className="v-rider" style={{ "--no": i } as CSSProperties} />
            <span className="v-tag text-xs">
              <span className="truncate">{c.name}</span> <b>{Math.round(c.pct)}%</b>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
});
