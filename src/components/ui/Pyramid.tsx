import { useMemo } from "react";
import { PANES, PYRAMID_H, PYRAMID_LEAD, PYRAMID_W } from "../../lib/pyramid";
import type { Part } from "../../lib/measure";
import { cn } from "../../lib/cn";

const TONES = [0, 1, 2];

/**
 * A glass pyramid of 100 panes, after the one in the courtyard of the Louvre.
 * One pane is one percent, lit from the ground up. The glass and its bars come
 * from the --pane-* tokens. Hidden from screen readers: whatever shows it says
 * the same in words.
 */
export function Pyramid({ parts, className }: { parts: Part[]; className?: string }) {
  const layers = useMemo(() => {
    const between = (from: number, to: number, tone: number) =>
      PANES.slice(Math.round(from * PANES.length), Math.round(to * PANES.length))
        .filter((p) => p.tone === tone)
        .map((p) => p.d)
        .join("");
    return {
      glass: TONES.map((t) => between(0, 1, t)),
      lit: parts.map((p) => ({ ...p, d: TONES.map((t) => between(p.from, p.to, t)) })),
    };
  }, [parts]);
  return (
    <svg className={cn("pyramid", className)} viewBox={`-1 -1 ${PYRAMID_W + 2} ${PYRAMID_H + 2}`} preserveAspectRatio="xMidYMax" aria-hidden>
      {layers.glass.map((d, t) => (
        <path key={t} d={d} style={{ fill: `var(--pane-glass-${t + 1})` }} />
      ))}
      {layers.lit.map((p) => (
        <g key={`${p.from}-${p.color}`} style={{ "--pane": p.color } as React.CSSProperties}>
          <path className={p.soft ? "pane-soft" : "pane-lit"} d={p.d.join("")} />
          {/* neighbouring panes catch the light differently */}
          <path className="pane-shine" d={p.d[1]} opacity={p.soft ? 0.04 : 0.09} />
          <path className="pane-shine" d={p.d[2]} opacity={p.soft ? 0.08 : 0.18} />
        </g>
      ))}
      {/* the side that turns away from the light */}
      <path className="pane-side" d={`M${PYRAMID_W / 2} 0L${PYRAMID_W} ${PYRAMID_H}H${PYRAMID_W * 0.7}Z`} />
      <path className="pane-lead" d={PYRAMID_LEAD} strokeWidth={0.5} opacity={0.6} />
      <path className="pane-lead" d={`M0 ${PYRAMID_H}L${PYRAMID_W / 2} 0L${PYRAMID_W} ${PYRAMID_H}Z`} strokeWidth={0.8} />
    </svg>
  );
}
