import { memo, useState } from "react";
import { roomier, twoRows, type Wing } from "../../lib/walk";
import { projectColor } from "../../lib/projectColor";
import { useWidth } from "../../lib/resize";

/** More wings than this and the plan would be taller than the list has room for. */
const MAX_WINGS = 10;
const EDGE = 20;
const TOP = 10;
const NAME = 18;
const ROOM = 24;
const GAP = 12;
const SMALL = NAME + ROOM + GAP;
const LARGE = SMALL + ROOM;
/** As tall as five small wings in a column. */
const MAX_COLUMN = 5 * SMALL;
/** The court in the middle, with the pyramid you come in through and the words under it. */
const COURT = 156;
const COURT_H = 100;
const PYRAMID = 38;
/** Everybody walks along the middle of the rooms, through doors this wide. */
const DOOR = 8;

const px = (v: number) => Math.round(v * 10) / 10;

/**
 * The fold-out plan from the entrance: a wing for every open project, a room for every task in it. The area of a
 * room is what its task counts in the project, coloured as far as it is done. A project with many tasks has a wing
 * twice as deep, with its rooms in two rows. A dotted line leads from the pyramid to the open task, or else to the
 * next one, and the walls have doors only where it goes. The rooms carry no names, which were cut short in all but
 * the widest: pointing at one names it beside its project and lights up its row in the tree. For the skin that
 * shows it.
 */
export const Plan = memo(function Plan({ wings, to, here, onOpen, onPoint }: { wings: Wing[]; to: string | null; here: boolean; onOpen: (id: string) => void; onPoint: (id: string | null) => void }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState<string | null>(null);
  const point = (id: string | null) => {
    setAt(id);
    onPoint(id);
  };
  const shown = wings.slice(0, MAX_WINGS);
  /** a single wing has the pyramid at its side, and is wide enough for one row */
  const one = shown.length === 1;
  const large = roomier(shown.map((l) => l.rooms.length), (n, m) => !one && (n * SMALL + m * LARGE) / 2 <= MAX_COLUMN);
  const long = one ? w - 2 * EDGE - COURT : (w - 2 * EDGE - COURT) / 2;
  /** in the order of the tree, each into the column that is shorter by then */
  const left = { x: one ? EDGE + COURT : EDGE, h: 0, n: 0 };
  const right = { x: w - EDGE - long, h: 0, n: 0 };
  const placed = shown.map((wing, i) => {
    const column = right.h < left.h ? right : left;
    const spot = { wing, column, down: column.h, k: column.n, rows: large[i] ? twoRows(wing.rooms) : [wing.rooms], deep: large[i] ? 2 * ROOM : ROOM };
    column.h += large[i] ? LARGE : SMALL;
    column.n += 1;
    return spot;
  });
  const around = Math.max(COURT_H, left.h, right.h);
  const h = TOP + around + 8;
  const cx = one ? EDGE + COURT / 2 : w / 2;
  const cy = TOP + PYRAMID / 2 + (around - COURT_H) / 2 + 4;

  const laid = placed.map(({ wing, column, down, k, rows, deep }) => {
    // the shorter column spreads out, as far as that is little, so that both end together
    const spread = Math.min(1.5 * GAP, (around - column.h) / Math.max(1, column.n - 1));
    const y = TOP + NAME + down + k * spread;
    let top = y;
    const rooms = rows.flatMap((row) => {
      const part = row.reduce((a, r) => a + r.share, 0);
      const [t, high] = [top, part * deep];
      top += high;
      let next = column.x;
      return row.map((r) => {
        const room = { ...r, x: next, y: t, w: (r.share / part) * long, h: high };
        next += room.w;
        return room;
      });
    });
    return { ...wing, x: column.x, y, deep, rooms };
  });

  const target = laid.flatMap((l) => l.rooms.map((r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2, id: r.id }))).find((r) => r.id === to);
  const side = target && target.x < cx ? -1 : 1;
  const corner = cx + side * (COURT / 2 - 12);
  /** out of the pyramid, along the court to the right row, and through every room on the way */
  const way = target && (() => {
    const turn = Math.min(8, Math.abs(target.y - cy) / 2) * Math.sign(target.y - cy);
    return `M${px(cx + side * (PYRAMID / 2 + 3))} ${px(cy)}H${px(corner - side * 8)}Q${px(corner)} ${px(cy)} ${px(corner)} ${px(cy + turn)}V${px(target.y - turn)}Q${px(corner)} ${px(target.y)} ${px(corner + side * 8)} ${px(target.y)}H${px(target.x)}`;
  })();
  /** the wall at `x` along one room, with a door if the way goes through it */
  const wall = (x: number, y: number, high: number) => {
    const door = target && y < target.y && target.y < y + high && (x - corner) * (x - target.x) < 0;
    return door ? `M${px(x)} ${px(y)}V${px(target.y - DOOR / 2)}M${px(x)} ${px(target.y + DOOR / 2)}V${px(y + high)}` : `M${px(x)} ${px(y)}v${px(high)}`;
  };

  return (
    <div ref={ref} className="plan" style={w > 0 ? { height: h } : undefined} aria-hidden>
      {w > 0 && shown.length > 0 && (
        <>
          <svg width={w} height={h}>
            {laid.map((l) => (
              <g key={l.id} style={{ "--way": projectColor(l.color) } as React.CSSProperties}>
                <rect className="plan-floor" x={l.x} y={l.y} width={long} height={l.deep} />
                {l.rooms.map((r) => r.done > 0 && <rect key={r.id} className="plan-done" x={r.x} y={r.y} width={r.w * r.done} height={r.h} />)}
                <path
                  className="plan-wall"
                  d={[
                    ...[...new Set([...l.rooms.map((r) => r.y), l.y + l.deep])].map((y) => `M${px(l.x - 1)} ${px(y)}h${px(long + 2)}`),
                    ...l.rooms.map((r) => wall(r.x, r.y, r.h) + (r.x + r.w > l.x + long - 1 ? wall(l.x + long, r.y, r.h) : "")),
                  ].join("")}
                />
              </g>
            ))}
            {/* the pyramid from above */}
            <g transform={`translate(${px(cx - PYRAMID / 2)} ${px(cy - PYRAMID / 2)})`}>
              <path className="plan-pyramid" d={`M0 0H${PYRAMID}V${PYRAMID}H0Z`} />
              <path className="plan-glass" d={`M0 0L${PYRAMID} ${PYRAMID}M${PYRAMID} 0L0 ${PYRAMID}${[1, 2].map((k) => { const a = px((k * PYRAMID) / 6); return `M${a} ${a}H${PYRAMID - a}V${PYRAMID - a}H${a}Z`; }).join("")}`} />
            </g>
            {way && <path className="plan-way-edge" d={way} />}
            {way && <path className="plan-way" d={way} />}
            {target && <circle className="plan-pin" cx={px(target.x)} cy={px(target.y)} r={5} />}
          </svg>
          {laid.map((l) => {
            const room = l.rooms.find((r) => r.id === at && r.id !== l.id);
            return (
              <div key={l.id}>
                <p className="plan-name text-xs" style={{ left: l.x, top: l.y - NAME, width: long }}>
                  <span className="truncate" title={l.name}>
                    {room ? <b>{room.name}, {Math.round(room.done * 100)}%</b> : l.name}
                  </span>
                  <span className="tabular-nums">{Math.round(l.done * 100)}%</span>
                </p>
                {l.rooms.map((r) => (
                  <div key={r.id} className="plan-room" data-open={r.id === to && here} style={{ left: r.x, top: r.y, width: r.w, height: r.h }} onClick={() => onOpen(r.id)} onPointerEnter={() => point(r.id)} onPointerLeave={() => point(null)} />
                ))}
              </div>
            );
          })}
          <p className="plan-note text-xs" style={{ left: cx - COURT / 2 + 20, top: cy + PYRAMID / 2 + 6, width: COURT - 40 }}>
            Each room is a task{target ? `, the line leads to the ${here ? "open" : "next"} one` : ""}.
          </p>
          {wings.length > MAX_WINGS && <p className="plan-more text-xs">{wings.length - MAX_WINGS} more in the list</p>}
        </>
      )}
    </div>
  );
});
