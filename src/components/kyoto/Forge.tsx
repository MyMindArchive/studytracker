import { memo, useEffect, useRef } from "react";
import { BLOW, FORGE_CELLS, forgeBox, STEELS } from "../../lib/kyoto";
import { Slip } from "./Slip";

/** The parts that move, in the order of BLOW. */
const PARTS = ["fire", "fox", "smith", "over", "sparks"];

/**
 * Shows one moment of the blow after the other, over and over, and touches only the parts that change. A CSS animation in
 * steps would have the browser style the page sixty times a second, for hours, for a picture that changes four times.
 */
function strike(room: HTMLElement): () => void {
  const strips = PARTS.map((part) => room.querySelector<HTMLElement>(`.forge-${part}`));
  const seen = PARTS.map(() => 0);
  const show = (cells: number[]) =>
    strips.forEach((strip, i) => {
      if (!strip || seen[i] === cells[i]) return;
      seen[i] = cells[i];
      Object.assign(strip.style, FORGE_CELLS[PARTS[i]][cells[i]]);
    });
  let timer = 0;
  let at = 0;
  const next = () => {
    const [ms, ...cells] = BLOW[at];
    show(cells);
    at = (at + 1) % BLOW.length;
    timer = window.setTimeout(next, ms);
  };
  next();
  return () => {
    window.clearTimeout(timer);
    show(PARTS.map(() => 0));
  };
}

const cell = (part: string, i = 0) => <i className={`forge-${part}`} style={{ ...forgeBox(part), ...FORGE_CELLS[part][i] }} />;

/**
 * The forge from the veranda, on autumn nights: the session draws a short bar of steel out into a sword. The smith and
 * the fox spirit strike it while they are `busy` and rest with the clock. The one at the side says the same in numbers.
 * Every part is a sheet of small pictures over the still one, of which one is seen. At the end the
 * sword stands finished on the block, and nobody strikes any more, also when a count-up runs on past its goal.
 */
export const Forge = memo(function Forge({ share, busy, label }: { share: number; busy: boolean; label?: string }) {
  const room = useRef<HTMLDivElement>(null);
  const done = share >= 1;
  const strikes = busy && !done;
  useEffect(() => {
    if (strikes && room.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) return strike(room.current);
  }, [strikes]);
  return (
    <div className="garden forge" data-busy={strikes} ref={room}>
      <div className="garden-picture">
        {done ? (
          cell("done")
        ) : (
          <>
            {cell("fire")}
            {cell("fox")}
            {cell("smith")}
            {cell("steel", Math.round(share * (STEELS - 1)))}
            {cell("over")}
            {cell("sparks")}
          </>
        )}
        <i className="garden-tray" />
        <Slip view="小鍛冶" />
        {label && (
          <p className="garden-label">
            <span className="stat text-2xl">{Math.floor(share * 100 + 1e-6)}%</span> <span className="text-xs">{label}</span>
          </p>
        )}
      </div>
    </div>
  );
});
