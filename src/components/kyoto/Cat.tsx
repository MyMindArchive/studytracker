import { memo, useState } from "react";
import { catBox, catLayers, catPose } from "../../lib/kyoto";
import type { Night } from "../../lib/kyoto";

const PRINTS = import.meta.glob<string>("../../assets/kyoto/cat-*-*.webp", { eager: true, query: "?url", import: "default" });

/**
 * The cat on the veranda in front of every picture of the timer. He does one thing for as long as the work goes on, and at the goal
 * he sits up and looks at whoever got there. Now and then he blinks or flicks his tail, on the graphics chip like the petals and held
 * by the same button. `at` is the night's picture he is in, or null for the garden by day.
 */
export const Cat = memo(function Cat({ share, at }: { share: number; at: Night | null }) {
  const pose = catPose(share, at);
  // whoever comes back to the page finds him there; only what happens before their eyes comes slowly
  const [[now, before, still], turn] = useState<[string, string | null, string]>([pose, null, pose]);
  if (now !== pose) turn([pose, now, ""]);
  const him = (is: string, gone: boolean) => (
    <div key={is} className="cat" data-gone={gone} data-live={!gone && is !== still}>
      {catLayers(is).map(([part, moves]) => (
        <img key={part} className={`cat-part ${moves ? `cat-${moves}` : ""}`} src={PRINTS[`../../assets/kyoto/cat-${is}-${part}.webp`]} style={catBox(is, part)} alt="" />
      ))}
    </div>
  );
  return (
    <>
      {before !== null && before !== pose && him(before, true)}
      {him(pose, false)}
    </>
  );
});
