import { memo, useEffect, useState } from "react";
import fire from "../../assets/kyoto/festival-fire.webp";
import last from "../../assets/kyoto/festival-last.webp";
import { LARGEST, sky } from "../../lib/kyoto";
import { Cat } from "./Cat";
import { Slip } from "./Slip";

const part = (name: string, on: number) => (on > 0 ? <i key={name} className={`festival-${name}`} style={{ "--on": Math.round(on * 1000) / 1000 } as React.CSSProperties} /> : null);
const rocket = (name: string) => <i key={name} className={`festival-${name}`} />;

/**
 * The river festival, on summer nights: the smith and the fox spirit have the night off, and the session opens one
 * firework after the other, small and plain ones first. The one at the side says the same in numbers, by the `clock`, which
 * goes back when minutes are added, while no firework closes again. Two rockets climb, in the two seconds a rocket takes: one
 * when the session begins, and one at the goal, where the largest opens. Both only before the eyes of whoever is there:
 * whoever comes back to the page later finds the sky as it is. Nothing else moves by itself.
 */
export const Festival = memo(function Festival({ share, clock = share, busy = false, label }: { share: number; clock?: number; busy?: boolean; label?: string }) {
  const { open, lit } = sky(share);
  const done = share >= 1;
  const [live, setLive] = useState(!done);
  if (!done && !live) setLive(true);
  const [begun, begin] = useState(share === 0);
  if (share === 0 && !begun) begin(true);
  // a rocket cannot wait for its picture
  const soon = !done && share >= 0.92 ? last : busy ? fire : null;
  useEffect(() => {
    if (soon) new Image().src = soon;
  }, [soon]);
  return (
    <div className="garden festival" data-live={live} data-begun={begun} data-done={done}>
      <div className="garden-picture">
        {part("lit", lit)}
        {open.map((on, i) => part(`glow${i}`, on))}
        {begun && share > 0 && rocket("rocket")}
        {live && done && rocket("rise")}
        {open.map((on, i) => part(`ripples${i}`, on))}
        {part("willow", open[LARGEST])}
        {live && part(`burst${LARGEST}`, open[LARGEST])}
        {open.map((on, i) => i !== LARGEST && part(`burst${i}`, on))}
        <i className="garden-tray" />
        <Cat share={share} at="festival" />
        <Slip view="川床花火" />
        {label && (
          <p className="garden-label">
            <span className="stat text-2xl">{Math.floor(clock * 100 + 1e-6)}%</span> <span className="text-xs">{label}</span>
          </p>
        )}
      </div>
    </div>
  );
});
