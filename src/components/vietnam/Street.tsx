import { memo, type CSSProperties } from "react";
import { opened, petals, TUFTS } from "../../lib/vietnam";
import type { VelocityRow } from "../../lib/stats";
import { projectColor } from "../../lib/projectColor";
import { useDark } from "../../lib/useDark";
import { Seller } from "./Seller";
import { Steps } from "./Steps";

/**
 * Behind the opening of the dashboard. By day a yellow wall: the words stand on its white wash, the bougainvillea over the
 * door is all work together, one tuft for each percent, and every project is the bicycle of a flower seller. By night a
 * river: the words stand on the shore, and the same work is lilies that open round the boats.
 */
export const Street = memo(function Street({ fleet, overall, active, night }: { fleet: VelocityRow[]; /** 0 to 1 */ overall: number; active: string | null; night?: boolean }) {
  const dark = useDark();
  const late = night ?? dark;
  const dim = (v: VelocityRow) => (active !== null && active !== v.subjectId ? "v-dim" : undefined);
  const percent = Math.round(overall * 100);
  const share = fleet.length === 0 ? (
    <p className="v-share text-sm">No projects yet</p>
  ) : (
    <p className="v-share text-xs">
      <span>
        <b className="stat text-4xl">{percent}%</b> <small className="text-xs">of all work</small>
      </span>
      <span>{late ? "One flower for each 1%" : "One tuft opens for each 1%"}</span>
    </p>
  );
  return (
    <div className="v-street v-scene" style={{ "--n": Math.max(1, fleet.length) } as CSSProperties}>
      {late ? (
        <>
          <i className="v-water" />
          <i className="v-land" />
          <i className="v-shore-foot" />
          <i className="v-shore-side" />
          <div className="v-pond">
            {percent > 0 && <i className="v-bloom" style={{ "--open": petals("large", opened(percent / 100, TUFTS)) } as CSSProperties} />}
            {share}
          </div>
        </>
      ) : (
        <>
          <i className="v-wall" />
          <i className="v-lime" />
          <i className="v-ground" />
          <div className="v-door">
            <Steps of="door" open={opened(percent / 100, TUFTS)} />
            {share}
          </div>
        </>
      )}
      {fleet.map((v, i) => (
        <Seller key={v.subjectId} no={i} share={v.currentPct / 100} color={projectColor(v.color)} night={late} className={dim(v)} style={{ "--i": i } as CSSProperties} />
      ))}
      <div className="v-names text-xs">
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
