import { memo, useEffect, useRef, useState } from "react";
import { FIELDS, ground, NAMES, planted, TERRACES } from "../../lib/vietnam";
import type { Climbing } from "../walk/Stairs";

/** How many pixels of the drawing are seen across: the farmers have to stand on the ground at any width of the window. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1300);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const seen = new ResizeObserver(([{ contentRect: r }]) => {
      if (r.width > 0 && r.height > 0) setWidth(Math.round(r.width / Math.max(r.width / FIELDS.w, r.height / FIELDS.h)));
    });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  return [ref, width] as const;
}

/**
 * The first tasks of the Focus list as rice terraces: planted from the left as far as each is done, and only pencilled
 * from there on. The nearest is what to do next. The list above says the same in words.
 */
export const Terraces = memo(function Terraces({ climbing, onOpen }: { climbing: Climbing[]; onOpen: (id: string) => void }) {
  const [ref, width] = useWidth();
  const fields = climbing.slice(0, TERRACES).map((c, i) => {
    const row = TERRACES - 1 - i;
    const share = Math.min(1, Math.max(0, c.pct / 100));
    // nobody stands outside the picture, neither before the first ear nor after the last
    const at = Math.min(Math.max(share, 0.015), 0.97);
    return { ...c, row, share, at, y: ground(row, at * width) };
  });
  return (
    <div className="terraces" aria-hidden ref={ref}>
      <div className="v-scene">
        <i className="v-far" />
        <i className="v-fields-plan" />
        {[...fields].reverse().map((f) => (
          <div key={f.id} className="terrace" data-row={f.row} style={{ "--way": f.color } as React.CSSProperties} onClick={() => onOpen(f.id)} title={`${f.name}, ${Math.round(f.pct)}%`}>
            <i className="terrace-field" style={{ clipPath: planted(f.share) }} />
            <i className="terrace-farmer" data-shirt={f.row % 2} style={{ left: `${(f.at * 100).toFixed(2)}%`, "--y": f.y.toFixed(0), "--k": 0.45 + 0.16 * f.row } as React.CSSProperties} />
            {/* the name stands on what is planted, and beside whoever has only begun */}
            <span className="terrace-name v-tag text-xs" style={{ left: f.at < 0.24 ? `calc(${(f.at * 100).toFixed(2)}% + 2.25rem)` : undefined, "--y": NAMES[f.row] } as React.CSSProperties}>
              <span className="truncate">{f.name}</span> <b>{Math.round(f.pct)}%</b>
            </span>
          </div>
        ))}
        <i className="v-buffalo" />
      </div>
    </div>
  );
});
