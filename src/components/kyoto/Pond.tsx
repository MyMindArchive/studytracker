import { memo, useEffect, useState, type CSSProperties } from "react";
import { blossoms, POND_BOUGHS, POND_ENDS, POND_FLOWS, POND_LAMPS, pondBox, pondCrop, pondStation } from "../../lib/kyoto";
import { Cat } from "./Cat";
import { Slip } from "./Slip";
import { Weather } from "./Weather";

const PRINTS = import.meta.glob<string>("../../assets/kyoto/pond-*.webp", { eager: true, query: "?url", import: "default" });
const print = (part: string) => PRINTS[`../../assets/kyoto/pond-${part}.webp`];

/** A part of the picture that takes the light of the lanterns: it comes out of the dark from left to right, strand by strand. */
const Lit = ({ part, share, style }: { part: string; share: number; style?: CSSProperties }) =>
  share > 0 ? <img className="pond-part" src={print(part)} style={{ ...style, maskImage: blossoms(share, part) }} alt="" /> : null;

/**
 * The temple pond, on spring nights: the smith lights five lanterns, one for every fifth of the session, while the fox spirit
 * holds the light for him, and over them the weeping cherry comes out of the dark. At the goal the two sit under it with their
 * tea. In the water she is a fox. The current, the hanging boughs, the reflection and the petals move, all of them on the
 * graphics chip and all held still by the same button. `share` is how far the work is and never goes back; `clock` says how
 * far the clock is, which is less once minutes were added.
 */
export const Pond = memo(function Pond({ share, clock = share, label }: { share: number; clock?: number; label?: string }) {
  const at = pondStation(share);
  // whoever comes back to the page finds the picture there; only what happens before their eyes comes slowly
  const [[now, before, still], turn] = useState<[number, number | null, number]>([at, null, at]);
  if (now !== at) turn([at, now, -1]);
  const live = at !== still;
  // the next picture of the two is loaded before it is needed, and none before the clock starts
  const next = share > 0 && at < POND_ENDS ? print(`folk${at + 1}`) : null;
  useEffect(() => {
    if (next) new Image().src = next;
  }, [next]);
  // they leave the one lantern, then they are at the next: nobody is seen in two places
  const folk = (
    <>
      {before !== null && <img key={`gone${before}`} className="pond-part pond-gone" src={print(`folk${before}`)} style={pondBox(`folk${before}`)} alt="" />}
      <img key={at} className="pond-part pond-folk" data-live={live} src={print(`folk${at}`)} style={pondBox(`folk${at}`)} alt="" />
    </>
  );
  const lights = (
    <>
      <Lit part="lit" share={share} style={pondBox("lit")} />
      {POND_LAMPS.map((_, i) => i < at && <img key={i} className="pond-part pond-lamp" data-live={live && i === at - 1} src={print(`lamp${i}`)} style={pondBox(`lamp${i}`)} alt="" />)}
    </>
  );
  return (
    <div className="garden pond">
      <div className="garden-picture">
        {lights}
        <div className="pond-below">{folk}</div>
        <div className="pond-water">
          {["a", "b"].map((lens) => (
            <div key={lens} className="pond-lens" data-lens={lens}>
              <div className="pond-mirror">
                {lights}
                {folk}
              </div>
            </div>
          ))}
          {POND_FLOWS.map(([name, box]) => (
            <i key={name} className={`pond-flow pond-flow-${name}`} style={box}>
              {/* the petals on the water gather while the work goes on */}
              <i style={{ opacity: Math.round(share * 20) / 20 }} />
            </i>
          ))}
        </div>
        <img className="pond-part" src={print("shore")} style={pondBox("shore")} alt="" />
        {POND_BOUGHS.map((bough) => (
          <div key={bough} className={`pond-bough pond-${bough}`} style={pondBox(bough)}>
            <img className="pond-part" src={print(`${bough}-dark`)} alt="" />
            <Lit part={`${bough}-lit`} share={share} />
          </div>
        ))}
        {/* behind the two, so that no petal crosses a face */}
        <Weather season="spring" />
        <div className="pond-above" style={pondCrop}>
          {folk}
        </div>
        <i className="garden-tray" />
        <Cat share={share} at="pond" />
        <Slip view="池夜桜" />
        {label && (
          <p className="garden-label">
            <span className="stat text-2xl">{Math.floor(clock * 100 + 1e-6)}%</span> <span className="text-xs">{label}</span>
          </p>
        )}
      </div>
    </div>
  );
});
