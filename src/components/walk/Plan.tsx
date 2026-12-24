import { memo, useState } from "react";
import { halls, type Hall, type Wing } from "../../lib/walk";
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
/** The court in the middle, with the pyramid you come in through and the words under it. */
const COURT = 156;
const COURT_H = 100;
const PYRAMID = 38;
/** Everybody walks along the middle of the rooms, through doors this wide. */
const DOOR = 8;
/** What is left of the wall between two tasks in one hall. */
const STUB = 4;
/** A hall this wide has room for its count. */
const COUNT = 60;

const px = (v: number) => Math.round(v * 10) / 10;
const count = (hall: Hall) => `${hall.tasks.length} ${hall.done === 1 ? "done" : "more"}`;

/**
 * The fold-out plan from the entrance: a wing for every open project, a room for every task in it, as wide as the
 * task counts and coloured as far as it is done. In a project with many tasks those that are done share one hall,
 * and so do those that are far off. A dotted line leads from the pyramid to the open task, or else to the next one,
 * and the walls have doors only where it goes. The rooms carry no names, which were cut short in all but the widest:
 * pointing at one names it beside its project and lights up its row in the tree. For the skin that shows it.
 */
export const Plan = memo(function Plan({ wings, to, here, onOpen, onPoint }: { wings: Wing[]; to: string | null; here: boolean; onOpen: (id: string, unfold?: boolean) => void; onPoint: (id: string | null) => void }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState<string | null>(null);
  const point = (id: string | null, row = true) => {
    setAt(id);
    onPoint(row ? id : null);
  };
  const shown = wings.slice(0, MAX_WINGS);
  /** a single wing has the pyramid at its side */
  const one = shown.length === 1;
  const long = one ? w - 2 * EDGE - COURT : (w - 2 * EDGE - COURT) / 2;
  /** in the order of the tree, each into the column that is shorter by then */
  const left = { x: one ? EDGE + COURT : EDGE, h: 0, n: 0 };
  const right = { x: w - EDGE - long, h: 0, n: 0 };
  const placed = shown.map((wing) => {
    const column = right.h < left.h ? right : left;
    const spot = { wing, column, down: column.h, k: column.n };
    column.h += SMALL;
    column.n += 1;
    return spot;
  });
  const around = Math.max(COURT_H, left.h, right.h);
  const h = TOP + around + 8;
  const cx = one ? EDGE + COURT / 2 : w / 2;
  const cy = TOP + PYRAMID / 2 + (around - COURT_H) / 2 + 4;

  const laid = placed.map(({ wing, column, down, k }) => {
    // the shorter column spreads out, as far as that is little, so that both end together
    const spread = Math.min(1.5 * GAP, (around - column.h) / Math.max(1, column.n - 1));
    const y = TOP + NAME + down + k * spread;
    let next = column.x;
    const rooms = halls(wing.rooms, to).map((r) => {
      const room = { ...r, x: next, w: r.share * long };
      next += room.w;
      return room;
    });
    return { ...wing, x: column.x, y, rooms };
  });

  const target = laid.flatMap((l) => l.rooms.map((r) => ({ x: r.x + r.w / 2, y: l.y + ROOM / 2, id: r.id }))).find((r) => r.id === to);
  const side = target && target.x < cx ? -1 : 1;
  const corner = cx + side * (COURT / 2 - 12);
  /** out of the pyramid, along the court to the right row, and through every room on the way */
  const way = target && (() => {
    const turn = Math.min(8, Math.abs(target.y - cy) / 2) * Math.sign(target.y - cy);
    return `M${px(cx + side * (PYRAMID / 2 + 3))} ${px(cy)}H${px(corner - side * 8)}Q${px(corner)} ${px(cy)} ${px(corner)} ${px(cy + turn)}V${px(target.y - turn)}Q${px(corner)} ${px(target.y)} ${px(corner + side * 8)} ${px(target.y)}H${px(target.x)}`;
  })();
  /** the wall at `x`, with a door if the way goes through it */
  const wall = (x: number, y: number) => {
    const door = target && y < target.y && target.y < y + ROOM && (x - corner) * (x - target.x) < 0;
    return `M${px(x)} ${px(y)}v${door ? `${(ROOM - DOOR) / 2}m0 ${DOOR}V${px(y + ROOM)}` : ROOM}`;
  };
  /** where the walls between the tasks of a hall would be */
  const stubs = (hall: { tasks: { share: number }[]; x: number }, y: number) => {
    let x = hall.x;
    return hall.tasks.slice(0, -1).map((t) => `M${px((x += t.share * long))} ${px(y)}v${STUB}m0 ${ROOM - 2 * STUB}v${STUB}`).join("");
  };

  return (
    <div ref={ref} className="plan" style={w > 0 ? { height: h } : undefined} aria-hidden>
      {w > 0 && shown.length > 0 && (
        <>
          <svg width={w} height={h}>
            {laid.map((l) => (
              <g key={l.id} style={{ "--way": projectColor(l.color) } as React.CSSProperties}>
                <rect className="plan-floor" x={l.x} y={l.y} width={long} height={ROOM} />
                {l.rooms.map((r) => r.done > 0 && <rect key={r.id} className="plan-done" x={r.x} y={l.y} width={r.w * r.done} height={ROOM} />)}
                {/* the walls stand on the paper: they throw a little shade into the rooms */}
                <path className="plan-shade" d={`M${px(l.x)} ${px(l.y + 2.500)}h${px(long)}${l.rooms.map((r) => `M${px(r.x + 2.500)} ${px(l.y)}v${ROOM}`).join("")}`} />
                <path className="plan-wall" d={`M${px(l.x - 1)} ${px(l.y)}h${px(long + 2)}m0 ${ROOM}h${px(-long - 2)}${[...l.rooms.map((r) => r.x), l.x + long].map((x) => wall(x, l.y)).join("")}`} />
                <path className="plan-stub" d={l.rooms.map((r) => stubs(r, l.y)).join("")} />
              </g>
            ))}
            {/* where the sheet was folded, and the paving round the pyramid */}
            {[0.25, 0.5, 0.75].map((k) => (
              <g key={k}>
                <path className="plan-fold" d={`M${px(w * k)} 0V${h}`} />
                <path className="plan-fold-light" d={`M${px(w * k + 1)} 0V${h}`} />
              </g>
            ))}
            <path className="plan-paving" d={[1, 2].map((k) => { const a = PYRAMID / 2 + k * 5; return `M${px(cx - a)} ${px(cy - a)}H${px(cx + a)}V${px(cy + PYRAMID / 2 + 5)}H${px(cx - a)}Z`; }).join("")} />
            {/* the pyramid from above */}
            <g transform={`translate(${px(cx - PYRAMID / 2)} ${px(cy - PYRAMID / 2)})`}>
              <path className="plan-pyramid" d={`M0 0H${PYRAMID}V${PYRAMID}H0Z`} />
              <path className="plan-pyramid-shade" d={`M0 ${PYRAMID}H${PYRAMID}V0L${PYRAMID / 2} ${PYRAMID / 2}Z`} />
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
                    {room ? <b>{room.tasks.length > 1 ? `${count(room)}: ${room.name}` : `${room.name}, ${Math.round(room.done * 100)}%`}</b> : l.name}
                  </span>
                  <span className="tabular-nums">{Math.round(l.done * 100)}%</span>
                </p>
                {l.rooms.map((r) => {
                  const one = r.tasks.length === 1;
                  return (
                    <div key={r.id} className="plan-room text-xs" data-open={r.id === to && here} style={{ left: r.x, top: l.y, width: r.w, height: ROOM }} onClick={() => (one ? onOpen(r.id) : onOpen(l.id, true))} onPointerEnter={() => point(r.id, one)} onPointerLeave={() => point(null)}>
                      {!one && r.w >= COUNT && <span className="plan-count">{count(r)}</span>}
                    </div>
                  );
                })}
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
