import { memo, useId } from "react";
import type { Wing } from "../../lib/walk";
import { projectColor } from "../../lib/projectColor";
import { useWidth } from "../../lib/resize";

/** More wings than this and the plan would be taller than the list has room for. */
const MAX_WINGS = 10;
const EDGE = 20;
const WING = 64;
const NAME = 18;
const ROOM = 37;
/** The court in the middle, with the pyramid you come in through. */
const COURT = 148;
const PYRAMID = 58;
/** Everybody walks along one line, low in the rooms so that it leaves the names alone. */
const DOOR = 29;

const px = (v: number) => Math.round(v * 10) / 10;

/**
 * The fold-out plan from the entrance: a wing for every open project, a room for every task in it. A room is as
 * wide as its task counts, and coloured as far as it is done. A dotted line leads from the pyramid to the open
 * task, or else to the next one. For the skin that shows it; the tree under it says the same in words.
 */
export const Plan = memo(function Plan({ wings, to, here, onOpen }: { wings: Wing[]; to: string | null; here: boolean; onOpen: (id: string) => void }) {
  const id = useId();
  const [ref, w] = useWidth<HTMLDivElement>();
  const shown = wings.slice(0, MAX_WINGS);
  const one = shown.length === 1;
  const rows = one ? 1 : Math.ceil(shown.length / 2);
  const h = Math.max(PYRAMID + 60, rows * WING) + 26;
  const cx = one ? EDGE + COURT / 2 : w / 2;
  const cy = h / 2 - 13;
  const long = one ? w - 2 * EDGE - COURT : (w - 2 * EDGE - COURT) / 2;
  const first = (h - rows * WING) / 2;

  const laid = shown.map((wing, i) => {
    const x = one || i % 2 ? w - EDGE - long : EDGE;
    const y = first + (one ? 0 : i >> 1) * WING + NAME;
    let at = x;
    const rooms = wing.rooms.map((r) => {
      const room = { ...r, x: at, w: r.share * long };
      at += room.w;
      return room;
    });
    return { ...wing, x, y, rooms };
  });

  const target = laid.flatMap((l) => l.rooms.map((r) => ({ x: r.x + r.w / 2, y: l.y + DOOR, id: r.id }))).find((r) => r.id === to);
  /** out of the pyramid, along the court to the right row, and through every room on the way */
  const way = target && (() => {
    const side = target.x > cx ? 1 : -1;
    const corner = cx + side * (COURT / 2 - 12);
    const turn = Math.sign(target.y - cy) * Math.min(8, Math.abs(target.y - cy) / 2);
    return `M${px(cx + side * (PYRAMID / 2 + 3))} ${px(cy)}H${px(corner - side * 8)}Q${px(corner)} ${px(cy)} ${px(corner)} ${px(cy + turn)}V${px(target.y - turn)}Q${px(corner)} ${px(target.y)} ${px(corner + side * 8)} ${px(target.y)}H${px(target.x)}`;
  })();

  return (
    <div ref={ref} className="plan" style={w > 0 ? { height: h } : undefined} aria-hidden>
      {w > 0 && shown.length > 0 && (
        <>
          <svg width={w} height={h}>
            <filter id={id} filterUnits="userSpaceOnUse" x={0} y={0} width={w} height={h}>
              <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves={2} seed={5} />
              <feDisplacementMap in="SourceGraphic" scale={3} xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <g filter={`url(#${id})`}>
              {laid.map((l) => (
                <g key={l.id} style={{ "--way": projectColor(l.color) } as React.CSSProperties}>
                  <rect className="plan-floor" x={l.x} y={l.y} width={long} height={ROOM} />
                  {l.rooms.map((r) => r.done > 0 && <rect key={r.id} className="plan-done" x={r.x} y={l.y} width={r.w * r.done} height={ROOM} />)}
                  {/* the walls, open where the doors are: one towards the court, and one between every two rooms */}
                  <path
                    className="plan-wall"
                    d={`M${px(l.x)} ${l.y + DOOR - 5}V${l.y}H${px(l.x + long)}V${l.y + DOOR - 5}M${px(l.x + long)} ${l.y + DOOR + 5}V${l.y + ROOM}H${px(l.x)}V${l.y + DOOR + 5}${l.rooms.slice(1).map((r) => `M${px(r.x)} ${l.y}V${l.y + DOOR - 5}M${px(r.x)} ${l.y + DOOR + 5}V${l.y + ROOM}`).join("")}`}
                  />
                </g>
              ))}
              {/* the pyramid from above */}
              <g transform={`translate(${px(cx - PYRAMID / 2)} ${px(cy - PYRAMID / 2)})`}>
                <path className="plan-pyramid" d={`M0 0H${PYRAMID}V${PYRAMID}H0Z`} />
                <path className="plan-glass" d={`M0 0L${PYRAMID} ${PYRAMID}M${PYRAMID} 0L0 ${PYRAMID}${[1, 2].map((k) => { const a = (k * PYRAMID) / 6; return `M${a} ${a}H${PYRAMID - a}V${PYRAMID - a}H${a}Z`; }).join("")}`} />
              </g>
            </g>
            {way && <path className="plan-way" d={way} />}
            {target && <circle className="plan-pin" cx={px(target.x)} cy={px(target.y)} r={5} />}
          </svg>
          {laid.map((l) => (
            <div key={l.id}>
              <p className="plan-name text-xs" style={{ left: l.x, top: l.y - NAME, width: long }}>
                <span className="truncate" title={l.name}>{l.name}</span>
                <span className="tabular-nums">{Math.round(l.done * 100)}%</span>
              </p>
              {l.rooms.map((r) => (
                <div key={r.id} className="plan-room text-xs" data-open={r.id === to && here} style={{ left: r.x, top: l.y, width: r.w, height: ROOM }} onClick={() => onOpen(r.id)} title={`${r.name}, ${Math.round(r.done * 100)}%`}>
                  {r.w > 52 && r.id !== l.id && <span className="block truncate">{r.name}</span>}
                </div>
              ))}
            </div>
          ))}
          <p className="plan-note text-xs" style={{ left: cx - COURT / 2 + 20, top: cy + PYRAMID / 2 + 6, width: COURT - 40 }}>
            {target ? (here ? "the way to the open task" : "the way to your next task") : "the entrance"}
          </p>
          {wings.length > MAX_WINGS && <p className="plan-more text-xs">{wings.length - MAX_WINGS} more in the list</p>}
        </>
      )}
    </div>
  );
});
