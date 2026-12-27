import { memo, useEffect, useState } from "react";
import { WINDOW_STEPS, windowBox, windowStep } from "../../lib/kyoto";
import { Cat } from "./Cat";
import { Slip } from "./Slip";
import { Weather } from "./Weather";

/** Every step is a file of its own, so that a session loads each when its time comes. */
const PRINTS = import.meta.glob<string>("../../assets/kyoto/window-*.webp", { eager: true, query: "?url", import: "default" });
const print = (step: number | "gone" | "front") => PRINTS[`../../assets/kyoto/window-${step === WINDOW_STEPS ? "done" : String(step).padStart(2, "0")}.webp`];

/**
 * The round window, on winter nights: from a dark room we see the smith and the fox spirit build a rooster and a fox of
 * snow, while two cushions wait by the kettle. At the goal both leave the garden and then sit inside with their tea, so that
 * nobody is seen in two places. `share` is how far the work is and never goes back; `clock` says how far the clock is, which
 * is less once minutes were added. A new step comes up over the one before it, and nothing else moves by itself but the snow.
 */
export const RoundWindow = memo(function RoundWindow({ share, clock = share, label }: { share: number; clock?: number; label?: string }) {
  const step = windowStep(share);
  // whoever comes back to the page finds the picture there; only what happens before their eyes comes up slowly
  const [[now, before, still], turn] = useState([step, 0, step]);
  // the end is larger than the other prints, so none of them could cover it
  if (now !== step) turn([step, now < WINDOW_STEPS ? now : 0, now < WINDOW_STEPS && now === still ? still : 0]);
  // the next step is loaded before it is needed, and none before the clock starts
  const next = share > 0 && step < WINDOW_STEPS ? print(step + 1) : null;
  const last = share > 0 && step === WINDOW_STEPS - 1;
  useEffect(() => {
    for (const src of [next, last && print("gone"), last && print("front")]) if (src) new Image().src = src;
  }, [next, last]);
  return (
    <div className="garden round-window">
      <div className="garden-picture">
        {before !== 0 && <img key={before} className="window-step" data-live={before !== still} src={print(before)} style={windowBox(before)} alt="" />}
        {before !== 0 && step === WINDOW_STEPS && <img className="window-step window-gone" data-live src={print("gone")} style={windowBox(before)} alt="" />}
        {step !== 0 && <img key={step} className="window-step" data-live={step !== still} data-last={step === WINDOW_STEPS || undefined} src={print(step)} style={windowBox(step)} alt="" />}
        {/* it goes on at the goal and through the break. They sit inside then, so they are there once more, in front of it */}
        <Weather season="winter" />
        {step === WINDOW_STEPS && <img className="window-step" data-live={step !== still} data-last src={print("front")} style={windowBox("front")} alt="" />}
        <i className="garden-tray" />
        <Cat share={share} at="window" />
        <Slip view="円窓雪見" />
        {label && (
          <p className="garden-label">
            <span className="stat text-2xl">{Math.floor(clock * 100 + 1e-6)}%</span> <span className="text-xs">{label}</span>
          </p>
        )}
      </div>
    </div>
  );
});
