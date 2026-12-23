import { memo, useState } from "react";
import { fullWidth, type Wing } from "../../lib/walk";
import { projectColor } from "../../lib/projectColor";
import { useWidth } from "../../lib/resize";

/** More wings than this and the plan would be taller than the list has room for. */
const MAX_WINGS = 10;
const MAX_ROWS = 5;
const EDGE = 20;
const WING = 54;
const NAME = 18;
const ROOM = 24;
/** The court in the middle, with the pyramid you come in through and the words under it. */
const COURT = 156;
const COURT_H = 100;
const PYRAMID = 38;
/** Everybody walks along the middle of the rooms, through doors this wide. */
const DOOR = ROOM / 2;
const HALF = 4;

const px = (v: number) => Math.round(v * 10) / 10;

/**
 * The fold-out plan from the entrance: a wing for every open project, a room for every task in it. A room is as
 * wide as its task counts, and coloured as far as it is done. A project with many tasks has a wing as wide as the
 * plan, under the others. A dotted line leads from the pyramid to the open task, or else to the next one, and the
 * walls have doors only where it goes. The rooms carry no names, which were cut short in all but the widest:
 * pointing at one names it beside its project and lights up its row in the tree. For the skin that shows it.
 */
export const Plan = memo(function Plan({ wings, to, here, onOpen, onPoint }: { wings: Wing[]; to: string | null; here: boolean; onOpen: (id: string) => void; onPoint: (id: string | null) => void }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState<string | null>(null);
  const point = (id: string | null) => {
    setAt(id);
    onPoint(id);
  };
  const shown = wings.slice(0, MAX_WINGS);
  const wide = fullWidth(shown.map((l) => l.rooms.length), (n, m) => Math.max(n > 0 ? 2 : 1, Math.ceil(n / 2)) + m <= MAX_ROWS);
  const narrow = shown.filter((_, i) => !wide[i]);
  /** a single short wing has the pyramid at its side */
  const one = narrow.length === 1;
  const rows = Math.ceil(narrow.length / (one ? 1 : 2));
  /** the narrow wings stand around the court, the wide ones under it */
  const around = Math.max(rows * WING, narrow.length > 0 ? COURT_H : COURT_H - NAME);
  const h = 10 + around + (shown.length - narrow.length) * WING + 8;
  const cx = one ? EDGE + COURT / 2 : w / 2;
  const cy = 10 + PYRAMID / 2 + Math.max(0, (around - COURT_H) / 2) + 4;
  const full = w - 2 * EDGE;
  const half = one ? full - COURT : (full - COURT) / 2;

  const laid = [...narrow, ...shown.filter((_, i) => wide[i])].map((wing, i) => {
    const under = i - narrow.length;
    const long = under >= 0 ? full : half;
    const x = under < 0 && (one || i % 2) ? w - EDGE - long : EDGE;
    const y = 10 + NAME + (under >= 0 ? around + under * WING : (around - rows * WING) / 2 + (one ? 0 : i >> 1) * WING);
    let next = x;
    const rooms = wing.rooms.map((r) => {
      const room = { ...r, x: next, w: r.share * long };
      next += room.w;
      return room;
    });
    return { ...wing, x, y, long, under: under >= 0, rooms };
  });

  const target = laid.flatMap((l) => l.rooms.map((r) => ({ x: r.x + r.w / 2, y: l.y + DOOR, id: r.id, wing: l }))).find((r) => r.id === to);
  const side = target && target.x < cx ? -1 : 1;
  const corner = cx + side * (COURT / 2 - 12);
  /** out of the pyramid, along the court to the right row, and through every room on the way */
  const way = target && (() => {
    const on = Math.sign(target.x - corner) || side;
    const down = Math.min(8, Math.abs(target.y - cy) / 2) * Math.sign(target.y - cy);
    const bend = Math.min(8, Math.abs(target.x - corner));
    return `M${px(cx + side * (PYRAMID / 2 + 3))} ${px(cy)}H${px(corner - side * 8)}Q${px(corner)} ${px(cy)} ${px(corner)} ${px(cy + down)}V${px(target.y - down)}Q${px(corner)} ${px(target.y)} ${px(corner + on * bend)} ${px(target.y)}H${px(target.x)}`;
  })();
  /** where the way goes through a wall that stands at `x` in this wing */
  const through = (l: (typeof laid)[number], x: number) => target?.wing === l && x > Math.min(corner, target.x) && x < Math.max(corner, target.x);
  const upright = (l: (typeof laid)[number], x: number) => (through(l, x) ? `M${px(x)} ${l.y}v${DOOR - HALF}M${px(x)} ${l.y + DOOR + HALF}v${ROOM - DOOR - HALF}` : `M${px(x)} ${l.y}v${ROOM}`);
  const level = (l: (typeof laid)[number], y: number, crossed: boolean) => (crossed ? `M${px(l.x - 1)} ${y}H${px(corner - HALF)}M${px(corner + HALF)} ${y}H${px(l.x + l.long + 1)}` : `M${px(l.x - 1)} ${y}h${px(l.long + 2)}`);

  return (
    <div ref={ref} className="plan" style={w > 0 ? { height: h } : undefined} aria-hidden>
      {w > 0 && shown.length > 0 && (
        <>
          <svg width={w} height={h}>
            {laid.map((l) => (
              <g key={l.id} style={{ "--way": projectColor(l.color) } as React.CSSProperties}>
                <rect className="plan-floor" x={l.x} y={l.y} width={l.long} height={ROOM} />
                {l.rooms.map((r) => r.done > 0 && <rect key={r.id} className="plan-done" x={r.x} y={l.y} width={r.w * r.done} height={ROOM} />)}
                <path
                  className="plan-wall"
                  d={[level(l, l.y, l.under && !!target && target.y > l.y), level(l, l.y + ROOM, l.under && !!target && target.y > l.y + ROOM), ...l.rooms.map((r) => upright(l, r.x)), upright(l, l.x + l.long)].join("")}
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
                <p className="plan-name text-xs" style={{ left: l.x, top: l.y - NAME, width: l.long }}>
                  {/* under the court the way comes down through this line */}
                  <span className="truncate" style={l.under ? { maxWidth: cx - COURT / 2 - EDGE } : undefined} title={l.name}>
                    {room ? <b>{room.name}, {Math.round(room.done * 100)}%</b> : l.name}
                  </span>
                  <span className="tabular-nums">{Math.round(l.done * 100)}%</span>
                </p>
                {l.rooms.map((r) => (
                  <div key={r.id} className="plan-room" data-open={r.id === to && here} style={{ left: r.x, top: l.y, width: r.w, height: ROOM }} onClick={() => onOpen(r.id)} onPointerEnter={() => point(r.id)} onPointerLeave={() => point(null)} />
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
