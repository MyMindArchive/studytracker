import { memo, useId } from "react";
import type { Measure } from "../../lib/measure";
import { CANVAS, COURT, hang, LARGE, PAINTINGS } from "../../lib/paintings";
import { courtColumns } from "../../lib/pyramid";
import { Canvas, Paints } from "./Canvas";
import { Parquet, Visitors } from "./Visitors";

/**
 * The red gallery. Every project is a canvas on its way from a chalk drawing to a painting: painted from the
 * foot up is what is done, laid in with brown is where the pace gets it by the deadline, and bare chalk is what
 * is still missing then. All hang on one line and have one size, so their heights compare. The large one is all
 * work together. `wall` says which painting is whose. Hidden from screen readers: whatever shows it says the same in words.
 */
export const Gallery = memo(function Gallery({ works, overall, active, wall = hang(works.map((m) => m.key)) }: { works: (Measure & { color: string })[]; overall: number; active: string | null; wall?: Map<string, number> }) {
  const id = useId();
  const any = works.length > 0;
  return (
    <div className="gallery" style={{ "--works": Math.max(1, works.length), "--court": courtColumns(works.length) } as React.CSSProperties} data-alone={!any}>
      <Paints id={id} />
      <figure className="gallery-large">
        <Canvas touches={COURT.touches} now={overall} lands={overall} {...LARGE} deep={15} seed={77} id={id} />
        {(any || overall > 0) && (
          <figcaption className="plaque">
            <span className="stat text-2xl">{Math.round(overall * 100)}%</span> <span className="text-xs">of all work done</span>
          </figcaption>
        )}
      </figure>
      {any && (
        <div className="gallery-row">
          {works.map((m) => {
            const now = m.parts.find((p) => !p.soft)?.to ?? 0;
            const at = wall.get(m.key) ?? 0;
            return (
              <figure key={m.key} className="work" title={`After ${PAINTINGS[at].after}`} data-dim={active !== null && active !== m.key}>
                <Canvas touches={PAINTINGS[at].touches} now={now} lands={m.parts.at(-1)?.to ?? 0} {...CANVAS} deep={12} seed={at + 11} id={id} />
                <figcaption className="cartel">
                  <span className="dot h-2.5 w-2.5" style={{ background: m.color }} />
                  <span className="cartel-name text-xs">{m.title}</span>
                  <span className="stat text-lg">{Math.round(now * 100)}%</span>
                </figcaption>
              </figure>
            );
          })}
          <p className="gallery-key text-xs">
            <span className="key-paint">painted: done</span>
            <span className="key-wash">brown: where your pace gets by the deadline</span>
            <span className="key-chalk">chalk: still missing by then</span>
          </p>
        </div>
      )}
      <div className="gallery-floor">
        <Parquet />
        <Visitors />
      </div>
    </div>
  );
});
