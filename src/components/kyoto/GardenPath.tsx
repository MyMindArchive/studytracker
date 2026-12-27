import { memo } from "react";
import { posts } from "../../lib/kyoto";
import { useWidth } from "../../lib/resize";
import { spread } from "../../lib/walk";
import type { Climbing } from "../walk/Stairs";
import { Cloud } from "./Cloud";
import { Slip } from "./Slip";
import { HoldAir, Weather } from "./Weather";

/** The picture is 468 high, and everything in it is placed in that measure; --u is one of them. */
const STONES = 20;
/** The path winds: how high it lies, `at` of the way. */
const height = (at: number) => Math.round((380 + Math.sin(at * 11 + 0.6) * 30) * 10) / 10;
/** From the gate to the tea house. */
const along = (at: number, width: string) => `(var(--u) * 176 + ${Math.round(at * 1e4) / 1e4} * (${width} - var(--u) * 404))`;
const place = (at: number) => `calc${along(at, "100%")}`;
/** How far apart two lanterns stand, in pixels. */
const GAP = 25;
const STONE = Array.from({ length: STONES }, (_, i) => (i + 0.5) / STONES);

/**
 * The path through a tea garden, from the gate to the tea house: twenty stones, five percent each. The first tasks of
 * the Focus list hang there as lanterns, as far along as they are done, and the lit one is what to do next. For the skin
 * that shows it; the list above it says the same in words.
 */
export const GardenPath = memo(function GardenPath({ climbing, onOpen }: { climbing: Climbing[]; onOpen: (id: string) => void }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const lanterns = posts(climbing.map((c) => c.pct), GAP / Math.max(300, w - 404), spread).map((p) => ({ ...p, ...climbing[p.i] }));
  return (
    <div ref={ref} className="path">
      <div className="path-view" aria-hidden>
        <div className="path-land" />
        <i className="path-gate" />
        <i className="path-house" />
        {STONE.map((at, i) => (
          <i key={i} className="path-stone" style={{ left: place(at), top: `calc(var(--u) * ${height(at)})`, "--no": i % 5 } as React.CSSProperties} />
        ))}
        {lanterns.map((l) => (
          <div key={l.id} className="path-post" data-next={l.i === 0} data-side={l.side} style={{ left: place(l.at), top: `calc(var(--u) * ${186 + l.level * 40})`, height: `calc(var(--u) * ${height(l.at) - 186 - l.level * 40})`, "--way": l.color } as React.CSSProperties}>
            <div className="path-label text-xs" style={{ maxWidth: l.side === "left" ? `calc(${along(l.at, "var(--w)")} - 8px)` : `calc(var(--w) - ${along(l.at, "var(--w)")} - 8px)` }} onClick={() => onOpen(l.id)} title={l.name}>
              <span className="truncate">{l.name}</span>
              <span className="stat text-xs">{Math.round(l.pct)}%</span>
            </div>
          </div>
        ))}
        <i className="path-pine" />
        <Weather />
        <Slip view="露地" />
        <div className="path-foot text-xs">
          <Cloud />
          <span>0%, the gate</span>
          <span>20 stones, 5% each.{climbing.length > 0 && " The lit lantern is what to do next."}</span>
          <span>100%, the tea house</span>
        </div>
      </div>
      <HoldAir />
    </div>
  );
});
