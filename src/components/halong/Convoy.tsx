import { memo } from "react";
import { QUEUE } from "../../lib/halong";
import type { Climbing } from "../walk/Stairs";
import { Boat } from "./Boat";
import { Scenery } from "./Scenery";

/** The first tasks of the Focus list as boats in a line: the nearest is what to do next. The list above says the same in words. */
export const Convoy = memo(function Convoy({ climbing, onOpen }: { climbing: Climbing[]; onOpen: (id: string) => void }) {
  const boats = climbing.slice(0, QUEUE.length);
  return (
    <div className="convoy" aria-hidden>
      <div className="h-scene">
        <Scenery />
        {boats
          .map((c, i) => (
            <div key={c.id} className="convoy-boat" onClick={() => onOpen(c.id)} title={`${c.name}, ${Math.round(c.pct)}%`}>
              <Boat no={i} at={QUEUE[i]} share={c.pct / 100} color={c.color} />
            </div>
          ))
          .reverse()}
      </div>
    </div>
  );
});
