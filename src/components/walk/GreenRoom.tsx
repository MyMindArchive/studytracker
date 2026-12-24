import { memo, useId } from "react";
import type { FinishedWork } from "../../lib/walk";
import { CANVAS, PAINTINGS } from "../../lib/paintings";
import { projectColor } from "../../lib/projectColor";
import { shortHours } from "../../lib/findings";
import { fmtDate } from "../../lib/time";
import { useNear } from "../../lib/near";
import { Canvas, Paints } from "../ui/Canvas";
import { Pair, Parquet, Regular } from "../ui/Visitors";

/** Two rows on a usual screen. */
const HUNG = 10;
/** How wide the frames are. */
const DEEP = 12;
const day = (d: Date) => fmtDate(d, { day: "numeric", month: "short", year: "numeric" });

/**
 * The room behind the red one. A project that reaches 100% is taken off the red wall and hung here, all painted,
 * with a brass plate that says when it was finished and what it took. The last one hangs first.
 */
export const GreenRoom = memo(function GreenRoom({ works, wall }: { works: FinishedWork[]; wall: Map<string, number> }) {
  const id = useId();
  const hung = works.slice(0, HUNG);
  const [ref, near] = useNear<HTMLUListElement>();
  return (
    <section className="card green-room col-span-12" data-bare={works.length === 0}>
      <Paints id={id} />
      <h2 className="section-title">
        Finished{" "}
        <span className="finding text-sm">
          {works.length === 0 ? "nothing yet" : `${works.length} project${works.length === 1 ? "" : "s"}${works.length > hung.length ? `, the last ${hung.length} hang here` : ""}`}
        </span>
      </h2>
      {works.length === 0 ? (
        <div className="green-bare">
          <i />
          <p className="text-sm">This wall is free. The first project to reach 100% moves here from the red room.</p>
        </div>
      ) : (
        <ul className="green-row" ref={ref}>
          {hung.map((f) => {
            const at = wall.get(f.id) ?? 0;
            return (
              <li key={f.id} title={`After ${PAINTINGS[at].after}`}>
                {near ? <Canvas touches={PAINTINGS[at].touches} now={1} lands={1} {...CANVAS} deep={DEEP} seed={at + 11} id={id} /> : <i className="canvas" style={{ aspectRatio: `${CANVAS.w + 2 * DEEP} / ${CANVAS.h + 2 * DEEP}` }} />}
                <p className="brass text-xs">
                  <span className="flex items-center justify-center gap-1.5">
                    <span className="dot h-2 w-2" style={{ background: projectColor(f.color) }} />
                    <b className="truncate">{f.name}</b>
                  </span>
                  <span className="block truncate">
                    {day(f.on)}
                    {f.hours > 0 && ` · ${shortHours(f.hours)}`}
                  </span>
                </p>
              </li>
            );
          })}
        </ul>
      )}
      <div className="green-floor" aria-hidden>
        <Parquet />
        {/* a bench in the middle of the room, and two or three who take their time */}
        <svg className="green-people" viewBox="-190 -92 380 100">
          <ellipse className="visitor-shade" cx={2} cy={0.5} rx={78} ry={4} />
          <path className="settee" d="M-74-24Q-74-30-68-30H68Q74-30 74-24V-13H-74Z" />
          <path className="gleam" d="M-70-27.500Q-69-29-66-29H-28M-24-29H22M26-29H66" />
          <path className="fold" d="M-25-29.500V-13.500M25-29.500V-13.500M-74-18H74M-50-24h.01M0-24h.01M50-24h.01" />
          <path className="settee-wood" d="M-70-13H70V-9H-70ZM-64-9H-58V0H-64ZM58-9H64V0H58ZM-3-9H3V0H-3Z" />
          <g transform="translate(118 0) scale(.86)">
            <Pair />
          </g>
          <g transform="translate(-132 0) scale(.86)">
            <Regular />
          </g>
        </svg>
      </div>
    </section>
  );
});
