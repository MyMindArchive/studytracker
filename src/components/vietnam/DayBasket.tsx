import { glowBox, opened, stepsOf } from "../../lib/vietnam";
import { useDark } from "../../lib/useDark";
import { Steps } from "./Steps";

/** Today at the foot of the menu: eight bunches in a basket, or eight lanterns in a boat, each an eighth of the daily target. */
export function DayBasket({ share, night }: { share: number; night?: boolean }) {
  const dark = useDark();
  const late = night ?? dark;
  const name = late ? "today-night" : "today-day";
  const all = stepsOf(name).length;
  const open = opened(share, all);
  return (
    <span className="v-basket" aria-hidden>
      {late && open > 0 && <i className="v-glow" style={{ ...glowBox("today-night-glow", "today-night"), opacity: open / all }} />}
      <Steps key={name} of={name} open={open} />
    </span>
  );
}
