import { memo } from "react";
import { addDays } from "date-fns";
import { cut, dueLine, fitting, LINE_DAYS, SLANT, textWidth, type DueRing } from "../../lib/dueLine";
import type { FocusItem } from "../../lib/focus";
import { projectColor } from "../../lib/projectColor";
import { useWidth } from "../../lib/resize";
import { fmtDate, WEEK_STARTS_ON } from "../../lib/time";

/** Under this the days lie closer than two rings: the list says it all. */
const MIN_WIDTH = 560;
const HEIGHT = 184;
/** where the line runs */
const Y = 136;
/** how far apart the rings of one day stand, and half the width of the stop that holds them */
const STEP = 17;
const HALF = 11;
const RISE = Math.sin((SLANT * Math.PI) / 180);
const RUN = Math.cos((SLANT * Math.PI) / 180);

const px = (v: number) => Math.round(v * 10) / 10;

/**
 * The line above the Focus list of the Paris skin, like the strip map above the doors of a carriage. Every station is a
 * day on which something is due, as far along as the day is away, so three close together are a full week. Tasks due on
 * one day change there: a ring for each. What is overdue waits before today, all in one place. The wide ring is the task
 * to do next, as in the tree. The list under it says the same in words.
 */
export const DueLine = memo(function DueLine({ items, today, onOpen }: { /** in the order of the list */ items: FocusItem[]; today: number; onOpen: (id: string) => void }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const { stops, later, undated } = dueLine(items);
  if (w < MIN_WIDTH || stops.length === 0) return <div ref={ref} className="metro" aria-hidden />;

  const next = items.find((i) => !i.blocked)?.node.id;
  const late = stops[0].day < 0;
  const from = late ? 92 : 36;
  const to = w - 130;
  const x = (day: number) => (day < 0 ? from - 46 : from + ((to - from) * day) / LINE_DAYS);

  const rings = stops.flatMap((s) =>
    s.rings.map((ring, level) => {
      const isNext = ring.count === 1 && ring.item.node.id === next;
      const size = isNext ? 14 : 13;
      // above a ring that stands alone, beside one with others over it
      const [dx, dy] = s.rings.length === 1 ? [3, isNext ? 17 : 14] : [HALF + 6, 1];
      const at = { x: x(s.day), y: Y - level * STEP };
      const start = { x: at.x + dx, y: at.y - dy };
      const name = cut(nameOf(ring), size, Math.min((start.y - 12) / RISE, (w - 8 - start.x) / RUN));
      return { ...ring, ...at, reach: s.rings.length > 1 ? HALF : 6, start, name, size, isNext, late: s.day < 0, length: textWidth(name, size) };
    }),
  );
  // the names in the order of the list, so what is to be done first keeps its name; what stands for several comes last
  const rank = new Map(items.map((i, n) => [i.node.id, n]));
  const asked = [...rings].sort((a, b) => Number(b.isNext) - Number(a.isNext) || Number(a.count > 1) - Number(b.count > 1) || rank.get(a.item.node.id)! - rank.get(b.item.node.id)!);
  const fits = fitting(asked.map((r) => ({ ...r.start, length: r.length })), rings);
  const named = new Set(asked.filter((_, i) => fits[i]));

  const mondays = Array.from({ length: LINE_DAYS }, (_, i) => ({ day: i + 1, date: addDays(today, i + 1) })).filter((d) => d.date.getDay() === WEEK_STARTS_ON && x(d.day) - from > 62);
  const waiting = stops.find((s) => s.day === 0)?.rings.length ?? 0;

  return (
    <div ref={ref} className="metro" style={{ height: HEIGHT }} aria-hidden>
      <svg width={w} height={HEIGHT}>
        {late && <path className="due-late" d={`M${from - 74} ${Y}H${from}`} />}
        <path className="due-way" d={`M${from} ${Y}H${to + 34}`} />
        <path className="due-way due-tip" d={`M${to + 34} ${Y - 8}l10 8-10 8`} />
        {mondays.map(({ day, date }) => (
          <g key={day}>
            <path className="due-tick" d={`M${px(x(day))} ${Y + 10}v6`} />
            <text className="due-day text-xs" x={px(x(day))} y={Y + 30} textAnchor="middle">
              {fmtDate(date, { weekday: "short", month: "short", day: "numeric" })}
            </text>
          </g>
        ))}
        {stops.map((s) => s.day !== 0 && s.rings.length > 1 && <Change key={s.day} x={x(s.day)} rings={s.rings.length} />)}
        {waiting > 0 ? <Change x={from} rings={waiting} /> : <rect className="metro-hub" x={from - 8} y={Y - 13} width={16} height={26} rx={8} />}
        <text className="due-today text-xs" x={from} y={Y + 30} textAnchor="middle">
          today
        </text>
        {rings.map((r) => (
          <g key={r.item.node.id} className="due-stop" data-next={r.isNext} data-late={r.late} style={{ "--way": projectColor(r.item.subject.color) } as React.CSSProperties} onClick={() => onOpen(r.item.node.id)}>
            <title>{titleOf(r)}</title>
            <circle className="due-reach" cx={px(r.x)} cy={r.y} r={STEP / 2 + 2} />
            {r.count > 1 ? (
              <path className="due-more" d={`M${px(r.x - 5)} ${r.y}h10M${px(r.x)} ${r.y - 5}v10`} />
            ) : (
              <circle className="metro-stop" data-blocked={r.item.blocked} cx={px(r.x)} cy={r.y} r={r.isNext ? 8 : 5.5} />
            )}
            {r.isNext && <circle className="metro-dot" cx={px(r.x)} cy={r.y} r={3.5} />}
            {named.has(r) && (
              <text className="due-name" fontSize={r.size} transform={`translate(${px(r.start.x)} ${r.start.y}) rotate(-${SLANT})`}>
                {r.name}
              </text>
            )}
          </g>
        ))}
        {later > 0 && (
          <text className="text-xs" x={to + 52} y={Y + 4}>
            {later} later
          </text>
        )}
        {undated > 0 && (
          <text className="due-day text-xs" x={to + 52} y={Y + (later > 0 ? 20 : 4)}>
            {undated} undated
          </text>
        )}
      </svg>
    </div>
  );
});

/** Where lines meet: one long white stop for all the rings of a day. */
function Change({ x, rings }: { x: number; rings: number }) {
  return <rect className="metro-hub due-change" x={px(x - HALF)} y={Y - (rings - 1) * STEP - HALF} width={HALF * 2} height={(rings - 1) * STEP + HALF * 2} rx={HALF} />;
}

const nameOf = (r: DueRing) => (r.count > 1 ? `${r.count} more` : r.item.node.name);

function titleOf({ item, count }: DueRing): string {
  const d = item.days!;
  const when = d < 0 ? `${-d} day${d === -1 ? "" : "s"} overdue` : d === 0 ? "due today" : `due in ${d} day${d === 1 ? "" : "s"}`;
  if (count > 1) return d < 0 ? `${count} more overdue, see the list` : `${count} more ${when}, see the list`;
  return `${item.node.name}\n${item.subject.id === item.node.id ? "" : `${item.subject.name}, `}${when}${item.blocked ? ", blocked" : ""}`;
}
