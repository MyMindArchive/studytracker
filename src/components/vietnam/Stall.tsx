import { memo } from "react";
import { BUNCHES, glowBox, opened, shine } from "../../lib/vietnam";
import { useDark } from "../../lib/useDark";
import { Steps } from "./Steps";

/**
 * The session: by day the bicycle of a flower seller, by night a boat on the river of Hoi An. One of 25 bunches opens, or one
 * of 25 lanterns is lit, for each 4%. The clock beside it says the same in numbers.
 */
export const Stall = memo(function Stall({ share, label, night }: { share: number; label?: string; night?: boolean }) {
  const dark = useDark();
  const late = night ?? dark;
  const open = opened(share, BUNCHES);
  const [big, small] = shine(open);
  return (
    <div className="v-stall">
      <div className="v-stall-picture">
        {late && open > 0 && (
          <>
            <i className="v-glow" style={{ ...glowBox("timer-night-glow", "timer-night"), opacity: +big.toFixed(3) }} />
            {small > 0 && <i className="v-glow v-glow-2" style={{ ...glowBox("timer-night-glow-2", "timer-night"), opacity: +small.toFixed(3) }} />}
          </>
        )}
        <Steps key={late ? "night" : "day"} of={late ? "timer-night" : "timer-day"} open={open} />
      </div>
      <div className="v-words">
        {label && (
          <p>
            <span className="stat text-2xl">{Math.floor(share * 100 + 1e-6)}%</span> <span className="text-sm">{label}</span>
          </p>
        )}
        <p className="text-xs">{late ? "Every 4% lights one more lantern." : "Every 4% opens one more bunch of flowers."}</p>
      </div>
    </div>
  );
});
