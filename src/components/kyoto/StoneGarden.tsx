import { memo } from "react";
import { Cat } from "./Cat";
import { Slip } from "./Slip";
import { Weather } from "./Weather";

/**
 * The dry garden from the veranda: the session rakes the gravel, from the left to as far as it is. In a cycle the lines
 * go on faintly as far as the running round will get. For the skin that shows it; the clock beside it says the same in
 * numbers.
 */
export const StoneGarden = memo(function StoneGarden({ share, round, label }: { share: number; round: number; label?: string }) {
  return (
    <div className="garden" style={{ "--share": share, "--round": Math.max(share, round) } as React.CSSProperties}>
      <div className="garden-picture">
        <i className="garden-view" />
        <i className="garden-tray" />
        <div className="garden-gravel">
          {round > share && <i className="garden-round" />}
          <i className="garden-raked" />
          {label && <i className="garden-edge" />}
        </div>
        <i className="garden-man" />
        <Cat share={share} at={null} />
        <Weather />
        <Slip view="石庭" />
        {label && (
          <p className="garden-label">
            <span className="stat text-2xl">{Math.round(share * 100)}%</span> <span className="text-xs">{label}</span>
          </p>
        )}
      </div>
    </div>
  );
});
