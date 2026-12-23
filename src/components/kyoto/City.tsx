import { memo } from "react";
import { Cloud } from "./Cloud";
import { Pagoda } from "./Pagoda";
import { Slip } from "./Slip";

/** The view over the city behind the opening of the dashboard. The pagoda is all work together; the rest stands for nothing. */
export const City = memo(function City({ overall, label }: { overall: number; label?: string }) {
  return (
    <div className="city">
      <div className="city-land" />
      <i className="city-pine" />
      <i className="city-near" />
      <Slip view="屏風" />
      <Pagoda share={overall} line={label !== undefined} />
      {label && (
        <p className="city-share">
          <Cloud shape="share" />
          <span className="stat text-2xl">{Math.round(overall * 100)}%</span> <span className="text-xs">{label}</span>
        </p>
      )}
    </div>
  );
});
