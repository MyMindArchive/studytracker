import { memo, useState } from "react";
import { LARGEST, sky } from "../../lib/kyoto";
import { Slip } from "./Slip";

const part = (name: string, on: number) => (on > 0 ? <i key={name} className={`festival-${name}`} style={{ "--on": Math.round(on * 1000) / 1000 } as React.CSSProperties} /> : null);

/**
 * The river festival, on summer nights: the smith and the fox spirit have the night off, and the session opens one
 * firework after the other, small and plain ones first. The one at the side says the same in numbers. Near the end a
 * rocket climbs into the empty middle of the sky, and the largest opens at the goal, for real and once (`data-live`):
 * whoever comes back to the page later finds it hanging there. Nothing else moves by itself.
 */
export const Festival = memo(function Festival({ share, label }: { share: number; label?: string }) {
  const { open, rocket, rise, lit } = sky(share);
  const [live] = useState(share < 1);
  return (
    <div className="garden festival" data-live={live}>
      <div className="garden-picture">
        {part("lit", lit)}
        {open.map((on, i) => part(`glow${i}`, on))}
        {part("rocket", rocket)}
        {part("rise", rise)}
        {open.map((on, i) => part(`ripples${i}`, on))}
        {part("willow", open[LARGEST])}
        {live && part(`burst${LARGEST}`, open[LARGEST])}
        {open.map((on, i) => i !== LARGEST && part(`burst${i}`, on))}
        <i className="garden-tray" />
        <Slip view="川床花火" />
        {label && (
          <p className="garden-label">
            <span className="stat text-2xl">{Math.floor(share * 100 + 1e-6)}%</span> <span className="text-xs">{label}</span>
          </p>
        )}
      </div>
    </div>
  );
});
