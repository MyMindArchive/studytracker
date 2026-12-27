import { memo } from "react";
import { Pagoda } from "./Pagoda";
import { Slip } from "./Slip";
import { HoldAir, Weather } from "./Weather";

/** The view over the city behind the opening of the dashboard. The pagoda is all work together; the rest stands for nothing. */
export const City = memo(function City({ overall, label }: { overall: number; label?: string }) {
  return (
    <div className="city">
      <div className="city-land" />
      <i className="city-pine" />
      <i className="city-near" />
      <Pagoda share={overall} line={label !== undefined} />
      <Weather />
      <Slip view="屏風" />
      {label && (
        <p className="city-share" style={{ "--share": Math.min(1, Math.max(0, overall)) } as React.CSSProperties}>
          <span className="stat text-2xl">{Math.round(overall * 100)}%</span>
          <span className="text-xs">{label}</span>
        </p>
      )}
      <HoldAir />
    </div>
  );
});
