import { memo } from "react";
import { Boat } from "./Boat";
import { Scenery } from "./Scenery";

/**
 * The session as a large sail in four panels, dyed as the clock runs and full at the goal. In a cycle a fainter dye
 * runs ahead, as far as the running round will get. The clock beside it says the same in numbers.
 */
export const Junk = memo(function Junk({ share, round, color, label }: { share: number; round: number; color: string; label?: string }) {
  return (
    <div className="junk h-scene">
      <Scenery />
      <Boat large at={{ x: 0.467, y: 204, k: 2.62 }} share={share} round={round} color={color} />
      <div className="junk-words">
        {label && (
          <p>
            <span className="stat text-2xl">{Math.round(share * 100)}%</span> <span className="text-sm">{label}</span>
          </p>
        )}
        <p className="text-xs">{label ? "Each panel of the sail is a quarter of it." : "The sail takes its colour while the clock runs."}</p>
      </div>
    </div>
  );
});
