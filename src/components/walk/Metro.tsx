import { memo } from "react";
import type { Wing } from "../../lib/walk";
import { projectColor } from "../../lib/projectColor";
import { useWidth } from "../../lib/resize";

/** As many lines as the dashboard has boats. */
const MAX_LINES = 10;
/** Under this there is no room for a line between its start and its name: the list says it all. */
const MIN_WIDTH = 460;

const px = (v: number) => Math.round(v * 10) / 10;

/**
 * The Arc de Triomphe from the front, 84 wide and 88 high, with the light from the left. At night it is lit from its foot, the vault most of
 * all, and the evening sky stands in the arch: with dark panels round a black opening it looked like an empty house.
 */
function Arc({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <linearGradient id="arc-stone" x2="0" y2="1">
        <stop stopColor="var(--arc-top)" />
        <stop offset="1" stopColor="var(--arc)" />
      </linearGradient>
      <linearGradient id="arc-sky" x2="0" y2="1">
        <stop stopColor="var(--arc-sky-1)" />
        <stop offset="0.6" stopColor="var(--arc-sky-2)" />
        <stop offset="1" stopColor="var(--arc-sky-3)" />
      </linearGradient>
      <path className="arc-sky" d="M26 88V52a16 16 0 0 1 32 0V88Z" />
      <path className="arc-stone" d="M4 88V2H80V88H58V52a16 16 0 0 0-32 0V88Z" />
      <path className="arc-side" d="M69 2H80V88H69Z" />
      <path className="arc-vault" d="M58 88V52a16 16 0 0 0-16-16a16 16 0 0 1 11 16V88Z" />
      <path className="arc-shade" d="M1 14H83V20H1ZM2 0H82V3H2ZM2 83H26V88H2ZM58 83H82V88H58ZM4 31H26.5V33H4ZM57.5 31H80V33H57.5Z" />
      <path className="arc-shade" opacity={0.75} d="M12 6h1.4v5H12zM22 6h1.4v5H22zM32 6h1.4v5H32zM42 6h1.4v5H42zM52 6h1.4v5H52zM62 6h1.4v5H62zM72 6h1.4v5H72z" />
      <path className="arc-relief" opacity={0.75} d="M9 49h12v24H9zM63 49h12v24H63zM9 25h12v4H9zM63 25h12v4H63z" />
    </g>
  );
}

/**
 * The map above the tree of the Paris skin. Every open project is a line, and all lines are equally long, so they
 * compare; what is right under a project is a stop, as far along as it counts. The strong colour is what is done, so
 * a line holds as much of it as its project's percent. The lines set out side by side from the Arc de Triomphe, as the
 * avenues do, thin until the measuring starts. The arch and the river stand for nothing. The tree under it says the same in words.
 */
export const Metro = memo(function Metro({ lines, next, onOpen }: { lines: Wing[]; /** the stop to go to next */ next: string | null; onOpen: (id: string) => void }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const shown = lines.slice(0, MAX_LINES);
  const n = shown.length;
  const more = lines.length - n;
  const small = w < 680;
  const gap = Math.max(20, Math.min(27, 130 / Math.max(1, n - 1)));
  const h = Math.round(Math.max(small ? 0 : 124, gap * (n - 1) + 54)) + (more > 0 ? 14 : 0);
  const middle = (h - (more > 0 ? 14 : 0)) / 2;
  const hub = small ? 28 : 124;
  const from = hub + 114;
  const to = w - (small ? 200 : 232);
  /** how close they lie where they set out */
  const close = n > 5 ? 6 : 8;

  const laid = shown.map((line, i) => {
    const off = i - (n - 1) / 2;
    const [start, y] = [middle + off * close, middle + off * gap];
    // the outer ones turn first, all at 45 degrees, so none crosses another
    const turn = hub + 34 + (n - 1 - Math.abs(off) * 2) * 3;
    let at = from;
    const stops = line.rooms.map((r) => {
      const stop = { ...r, from: at, to: at + r.share * (to - from) };
      at = stop.to;
      return stop;
    });
    return { ...line, y, stops, lead: `M${hub} ${px(start)}H${px(turn)}L${px(turn + Math.abs(y - start))} ${px(y)}H${from}` };
  });

  return (
    <div ref={ref} className="metro" style={w >= MIN_WIDTH && n > 0 ? { height: h } : undefined} aria-hidden>
      {w >= MIN_WIDTH && n > 0 && (
        <>
          <svg width={w} height={h}>
            <path className="metro-river" d={`M-10 ${h - 13}H${px(w * 0.13)}C${px(w * 0.24)} ${h - 13} ${px(w * 0.2)} ${px(h * 0.36)} ${px(w * 0.33)} ${px(h * 0.36)}S${px(w * 0.44)} ${px(h * 0.72)} ${px(w * 0.54)} ${px(h * 0.72)}S${px(w * 0.66)} ${px(h * 0.3)} ${px(w * 0.69)} -14`} />
            {!small && <Arc x={18} y={h - 112} />}
            {laid.map((l) => (
              <g key={l.id} style={{ "--way": projectColor(l.color) } as React.CSSProperties}>
                <path className="metro-lead" d={l.lead} />
                <path className="metro-open" d={`M${from} ${px(l.y)}H${px(to)}`} />
                {l.stops.map((s) => s.done > 0 && <path key={s.id} className="metro-done" d={`M${px(s.from)} ${px(l.y)}H${px(s.from + (s.to - s.from) * Math.min(1, s.done))}`} />)}
                {l.stops.map((s) => (
                  <g key={s.id} transform={`translate(${px(s.to)} ${px(l.y)})`}>
                    {s.done >= 1 ? (
                      <>
                        <circle className="metro-dot" r={6} />
                        <path className="metro-tick" d="M-2.8 0L-.8 2.1 2.8-1.9" />
                      </>
                    ) : (
                      <>
                        <circle className="metro-stop" r={s.id === next ? 8 : 5} />
                        {s.id === next && <circle className="metro-dot" r={3.5} />}
                      </>
                    )}
                  </g>
                ))}
              </g>
            ))}
            <rect className="metro-hub" x={hub - 8} y={px(middle - ((n - 1) * close + 16) / 2)} width={16} height={(n - 1) * close + 16} rx={8} />
          </svg>
          {laid.map((l) => (
            <div key={l.id}>
              {l.stops.map((s) => (
                // the way to a stop belongs to it, and the ring at its end does too
                <div key={s.id} className="metro-reach" style={{ left: s.from + 8, top: l.y - gap / 2, width: s.to - s.from, height: gap }} onClick={() => onOpen(s.id)} title={`${s.name}, ${Math.round(s.done * 100)}%${s.id === next ? ", next" : ""}`} />
              ))}
              <p className="metro-name text-sm" style={{ left: to + 20, top: l.y - 10 }} onClick={() => onOpen(l.id)}>
                <span className="truncate" title={l.name}>{l.name}</span>
                <span className="tabular-nums">{Math.round(l.done * 100)}%</span>
              </p>
            </div>
          ))}
          {more > 0 && <p className="metro-more text-xs">{more} more in the list</p>}
        </>
      )}
    </div>
  );
});
