import { memo, useEffect, useRef, useState } from "react";
import sword from "../../assets/kyoto/forge-done.webp";
import { BLOW, FORGE_CELLS, forgeBox, STEELS } from "../../lib/kyoto";
import { Cat } from "./Cat";
import { Slip } from "./Slip";

/** The parts that move, in the order of BLOW. */
const PARTS = ["fire", "fox", "smith", "over", "sparks"];
/** The first moment in which she lifts the hammer: before it both rest, and only the fire moves. */
const LIFT = BLOW.findIndex(([, , fox]) => fox > 0);
/** The moment the large hammer lands, with its first sparks. */
const LANDS = BLOW.findIndex(([, , , smith, , sparks]) => smith > 0 && sparks > 4);

/**
 * Shows one moment of the blow after the other, over and over, and touches only the parts that change. A CSS animation in
 * steps would have the browser style the page sixty times a second, for hours, for a picture that changes four times.
 * A hammer that is up comes down first: the blow is always finished, and `ended` is called when the two are at rest.
 */
function strike(room: HTMLElement, on: { busy: () => boolean; landed: () => void; ended: () => void }): () => void {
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
  const stop = () => {
    window.clearTimeout(timer);
    show(PARTS.map(() => 0));
    on.ended();
  };
  const next = () => {
    // a page that nobody sees gets so few ticks that a blow would take minutes
    if (!on.busy() && (at < LIFT || document.hidden)) return stop();
    const [ms, ...cells] = BLOW[at];
    show(cells);
    if (at === LANDS || document.hidden) on.landed();
    at = (at + 1) % BLOW.length;
    timer = window.setTimeout(next, ms);
  };
  next();
  return stop;
}

const cell = (part: string, i = 0) => <i className={`forge-${part}`} style={{ ...forgeBox(part), ...FORGE_CELLS[part][i] }} />;

/**
 * No night shows it now: the parade has its place, see NIGHTS in lib/kyoto.ts. It is kept, whole and tested.
 * The forge from the veranda, on autumn nights: the session draws a short bar of steel out into a sword. The smith and
 * the fox spirit strike it while they are `busy` and rest with the clock, and the steel gets longer under the hammer and at
 * no other time. The one at the side says the same in numbers, by the `clock`, which goes back when minutes are added.
 * Every part is a sheet of small pictures over the still one, of which one is seen. At the end the sword comes up on the
 * block after the last blow, and nobody strikes any more, also when a count-up runs on past its goal.
 */
export const Forge = memo(function Forge({ share, clock = share, busy, label }: { share: number; clock?: number; busy: boolean; label?: string }) {
  const room = useRef<HTMLDivElement>(null);
  const goal = share >= 1;
  const strikes = busy && !goal;
  const [moving, move] = useState(false);
  const done = goal && !moving;
  // whoever comes back to the page finds the sword there; it only comes up before the eyes of those who were there
  const [live, setLive] = useState(!goal);
  if (!goal && !live) setLive(true);

  const reached = Math.round(share * (STEELS - 1));
  const [steel, draw] = useState(reached);
  // at rest it stays as the last blow left it, unless there is a new bar on the block or the clock was set
  if (reached < steel || (!moving && !strikes && reached > steel + 1)) draw(reached);

  const now = useRef({ strikes, reached });
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => {
    now.current = { strikes, reached };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return draw(reached);
    if (strikes && !stop.current && room.current) {
      move(true);
      stop.current = strike(room.current, {
        busy: () => now.current.strikes,
        landed: () => draw(now.current.reached),
        ended: () => {
          stop.current = null;
          move(false);
        },
      });
    } else if (!strikes && document.hidden) stop.current?.();
  }, [strikes, reached]);
  useEffect(() => () => stop.current?.(), []);

  const near = share >= 0.9 && !goal;
  useEffect(() => {
    if (near) new Image().src = sword;
  }, [near]);

  return (
    <div className="garden forge" data-busy={strikes || moving} data-done={done} ref={room}>
      <div className="garden-picture">
        {(!done || live) && (
          <>
            {cell("fire")}
            {cell("fox")}
            {cell("smith")}
            {cell("steel", steel)}
            {cell("over")}
            {cell("sparks")}
          </>
        )}
        {done && cell("done")}
        <i className="garden-tray" />
        <Cat share={share} at="forge" />
        <Slip view="小鍛冶" />
        {label && (
          <p className="garden-label">
            <span className="stat text-2xl">{Math.floor(clock * 100 + 1e-6)}%</span> <span className="text-xs">{label}</span>
          </p>
        )}
      </div>
    </div>
  );
});
