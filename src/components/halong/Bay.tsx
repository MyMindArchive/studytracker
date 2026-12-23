import { memo, useMemo } from "react";
import { moor } from "../../lib/halong";
import type { VelocityRow } from "../../lib/stats";
import { projectColor } from "../../lib/projectColor";
import { Boat } from "./Boat";
import { Scenery } from "./Scenery";

/** The bay behind the opening of the dashboard: a boat for every project, its sails dyed as far as it is done, and its name in the strip under it. A finished one flies a pennant. */
export const Bay = memo(function Bay({ fleet, active }: { fleet: VelocityRow[]; active: string | null }) {
  const boats = useMemo(() => {
    const at = moor(fleet.length);
    return fleet.map((v, no) => ({ v, no, at: at[no] })).sort((a, b) => a.at.y - b.at.y); // the near ones over the far ones
  }, [fleet]);
  const dim = (v: VelocityRow) => (active !== null && active !== v.subjectId ? "h-dim" : undefined);
  return (
    <div className="bay h-scene" style={{ "--n": Math.max(1, fleet.length) } as React.CSSProperties}>
      <Scenery />
      {boats.map(({ v, no, at }) => (
        <Boat key={v.subjectId} no={no} at={at} share={v.currentPct / 100} color={projectColor(v.color)} className={dim(v)} />
      ))}
      <div className="bay-names text-xs">
        {fleet.map((v) => (
          <span key={v.subjectId} className={dim(v)}>
            <i style={{ background: projectColor(v.color) }} />
            <span className="truncate">{v.name}</span>
            <b>{Math.round(v.currentPct)}%</b>
          </span>
        ))}
      </div>
    </div>
  );
});
