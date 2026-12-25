import { memo, useEffect, useState } from "react";
import { WINDOW_STEPS, windowBox, windowStep } from "../../lib/kyoto";
import { Slip } from "./Slip";

/** Every step is a file of its own, so that a session loads each when its time comes. */
const PRINTS = import.meta.glob<string>("../../assets/kyoto/window-*.webp", { eager: true, query: "?url", import: "default" });
const print = (step: number) => PRINTS[`../../assets/kyoto/window-${step < WINDOW_STEPS ? String(step).padStart(2, "0") : "done"}.webp`];

/**
 * The round window, on winter nights: from a dark room we see the smith and the fox spirit build a rooster and a fox of
 * snow, as far as the session is, while two cushions wait by the kettle. At the goal both come in for tea. The one at the
 * side says the same in numbers. A new step comes up slowly over the one before it, and nothing else moves by itself.
 */
export const RoundWindow = memo(function RoundWindow({ share, label }: { share: number; label?: string }) {
  const step = windowStep(share);
  // whoever comes back to the page finds the picture there; only what happens before their eyes comes up slowly
  const [first] = useState(step);
  const [[now, before], turn] = useState([step, 0]);
  if (now !== step) turn([step, step > now ? now : 0]);
  // the next step is loaded before it is needed, and none before the clock starts
  const next = share > 0 && step < WINDOW_STEPS ? print(step + 1) : null;
  useEffect(() => {
    if (next) new Image().src = next;
  }, [next]);
  return (
    <div className="garden round-window">
      <div className="garden-picture">
        {[before, step].map((s) => s !== 0 && <img key={s} className="window-step" data-live={s !== first} src={print(s)} style={windowBox(s)} alt="" />)}
        <i className="garden-tray" />
        <Slip view="円窓雪見" />
        {label && (
          <p className="garden-label">
            <span className="stat text-2xl">{Math.floor(share * 100 + 1e-6)}%</span> <span className="text-xs">{label}</span>
          </p>
        )}
      </div>
    </div>
  );
});
