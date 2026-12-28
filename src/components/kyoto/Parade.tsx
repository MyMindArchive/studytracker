import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { PARADE_LAST, PARADE_ORDER, PARADE_PARTS, paradeBox, paradeLight, paradeStep, paradeWalk, ghostBox, ghostPlace, LATE, LATE_WALK, placeStyle, farFrom, isFar } from "../../lib/kyoto";
import { useApp } from "../../store/app";
import { Cat } from "./Cat";
import { Slip } from "./Slip";

const PRINTS = import.meta.glob<string>("../../assets/kyoto/parade-*.webp", { eager: true, query: "?url", import: "default" });
const print = (part: string) => PRINTS[`../../assets/kyoto/parade-${part}.webp`];

/** How long one of them takes from one place to the next. */
const WALK = 2600;
/** The same for whoever has several places to go, as at the goal. */
const HURRY = 1200;
/** And how long one step of that is. */
const PACE = 650;

/** Whether anybody walks before the eyes of whoever is there: not on a hidden page, not when held still, and not for less motion. */
const mayWalk = () => !document.hidden && useApp.getState().settings.falling && !matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * One of the parade. It stands at `at`, a place on the way, and walks there from the place it had before, along the way and round its bends.
 * Only then does it move, on the graphics chip, and between two steps of the session nothing is drawn.
 */
function Ghost({ is, at, from, late }: { is: string; at: number; from: number | null; late?: boolean }) {
  const one = useRef<HTMLDivElement>(null);
  const was = useRef(from ?? at);
  const free = useApp((s) => s.settings.falling);
  const going = useRef<Animation[]>([]);
  // before the picture is painted, or whoever comes would stand there for a moment and then walk in
  useLayoutEffect(() => {
    const [begin, el] = [was.current, one.current];
    was.current = at;
    if (!el || begin === at || !mayWalk()) return;
    const way = late ? LATE_WALK : paradeWalk(begin, at);
    const far = at - begin;
    const time = late ? WALK * 1.6 : far > 1 ? HURRY * far : WALK;
    const wait = late ? WALK : 0;
    const [body, light] = el.querySelectorAll("img");
    const turn = late ? null : farFrom(begin, at);
    const fade = (from: number, to: number) => [{ opacity: from }, { opacity: from, offset: Math.max(0, turn! - 0.04) }, { opacity: to, offset: Math.min(1, turn! + 0.04) }, { opacity: to }];
    going.current = [
      ...(turn === null ? [] : [body.animate(fade(1, 0), time), light.animate(fade(0, 1), time)]),
      el.animate(way, { duration: time, delay: wait, fill: "backwards" }),
      el.firstElementChild!.animate([{ transform: "rotate(-2.5deg)" }, { transform: "translateY(-3%)" }, { transform: "rotate(2.5deg)" }, { transform: "translateY(-3%)" }, { transform: "rotate(-2.5deg)" }], { duration: PACE * 2, delay: wait, iterations: Math.max(1, Math.round(time / (PACE * 2))) }),
    ];
  }, [at, late]);
  // held still, they are where they were going
  useEffect(() => {
    if (!free) going.current.forEach((a) => a.finish());
  }, [free]);
  useLayoutEffect(() => {
    const begin = from ?? at;
    return () => {
      was.current = begin;
      going.current.forEach((a) => a.cancel());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="parade-one" ref={one} style={late ? LATE : placeStyle(at)} data-far={!late && isFar(at)}>
      <div className="parade-body">
        <img src={print(is)} style={ghostBox(is)} alt="" />
        <img className="parade-light" src={print("far")} style={ghostBox("far")} alt="" />
      </div>
    </div>
  );
}

/**
 * The parade of a hundred ghosts, on every other autumn night: they come out of the dark one after the other and climb to a small shrine,
 * a place on with every step of the session, while the smith and the fox spirit watch from behind a bush. The maples and the stone
 * lanterns take light as the first of them comes by, and never lose it again. At the goal the shrine is lit, the others go in, and an
 * umbrella comes running after them, because one is always late. `share` is how far the work is and never goes back; `clock` says how far
 * the clock is, which is less once minutes were added.
 */
export const Parade = memo(function Parade({ share, clock = share, label }: { share: number; clock?: number; label?: string }) {
  const step = paradeStep(share);
  // whoever comes back to the page finds them where they are; only what happens before their eyes is walked
  const [first] = useState(step);
  const [last, keep] = useState(step);
  const [fresh, renew] = useState(first);
  // a new session: nobody walks backwards
  if (step < last) renew(step);
  if (step !== last) keep(step);
  const live = step !== fresh;
  const goal = step > PARADE_LAST;
  const { warm, groves, stones } = paradeLight(step);
  // whoever comes next is loaded before it is needed, and nobody before the clock starts
  const coming = step < PARADE_LAST ? PARADE_ORDER[step + 1] : undefined;
  const next = share === 0 ? undefined : step === PARADE_LAST ? "late" : coming === undefined ? undefined : `ghost${coming}`;
  useEffect(() => {
    if (next) new Image().src = print(next);
  }, [next]);
  const lit = (part: string, on: number) => on > 0 && <img key={part} className="parade-part" src={print(part)} style={{ ...paradeBox(part), opacity: on }} alt="" />;
  return (
    <div className="garden parade" data-live={live}>
      <div className="garden-picture">
        {lit("warm", warm)}
        {PARADE_PARTS.groves.map((part, i) => lit(part, groves[i]))}
        {PARADE_PARTS.stones.map((part, i) => lit(part, stones[i]))}
        {PARADE_ORDER.map((is, i) => {
          const at = ghostPlace(i, step);
          return at === null ? null : <Ghost key={`${fresh}-${i}`} is={`ghost${is}`} at={at} from={live ? -1 : null} />;
        })}
        {goal && <Ghost key={`${fresh}-late`} is="late" at={0} from={live ? -1 : null} late />}
        <img className="parade-part" src={print("front")} style={paradeBox("front")} alt="" />
        <i className="garden-tray" />
        <Cat share={share} at="parade" />
        <Slip view="百鬼夜行" />
        {label && (
          <p className="garden-label">
            <span className="stat text-2xl">{Math.floor(clock * 100 + 1e-6)}%</span> <span className="text-xs">{label}</span>
          </p>
        )}
      </div>
    </div>
  );
});
