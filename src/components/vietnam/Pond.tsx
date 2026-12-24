import { memo } from "react";
import { raised, risen } from "../../lib/vietnam";
import type { VelocityRow } from "../../lib/stats";
import { projectColor } from "../../lib/projectColor";
import { Lotus } from "./Lotus";

/**
 * The pond behind the opening of the dashboard. Every project is a lotus, all measured by one scale, with its name in the
 * strip under it. The pagoda on its one pillar is all work together: stitched from the foot up, and pencilled above that.
 */
export const Pond = memo(function Pond({ fleet, overall, active }: { fleet: VelocityRow[]; /** 0 to 1 */ overall: number; active: string | null }) {
  const dim = (v: VelocityRow) => (active !== null && active !== v.subjectId ? "h-dim" : undefined);
  return (
    <div className="pond v-scene" style={{ "--n": Math.max(1, fleet.length) } as React.CSSProperties}>
      <i className="v-hills" />
      <i className="v-water" />
      <i className="v-sky" />
      {risen(fleet.map((v) => v.currentPct / 100)) && <i className="v-dragon" />}
      <i className="v-parapet" />
      <i className="v-pagoda-plan" />
      <i className="v-pagoda" style={{ clipPath: raised(overall) }} />
      {fleet.length > 0 && (
        <p className="v-share v-tag text-xs">
          <b className="text-lg">{Math.round(overall * 100)}%</b> of all work
        </p>
      )}
      <i className="v-leaves" />
      <i className="v-boat" />
      <i className="v-dragonfly" />
      {fleet.map((v, i) => (
        <Lotus key={v.subjectId} no={i} of={fleet.length} share={v.currentPct / 100} color={projectColor(v.color)} className={dim(v)} />
      ))}
      <i className="v-front" />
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
