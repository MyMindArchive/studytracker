import { useId } from "react";
import { BOX, RIPPLES, SHAPES } from "../../lib/montDrawing";
import { montLevel } from "../../lib/water";
import { cn } from "../../lib/cn";

/** The two states share every shape; .mont-mist and .mont-stone mix the inks. */
function Print({ state }: { state: "mist" | "stone" }) {
  return (
    <g className={`mont-${state}`}>
      {SHAPES.map((s, i) => (
        <path key={i} d={s.d} style={{ fill: `var(--mont-${s.ink})` }} />
      ))}
    </g>
  );
}

/**
 * Mont-Saint-Michel, printed from the water up as far as the work is done; the rest is
 * the same print in the inks of the mist. It covers that share of the drawing, not of its
 * height: the walls and the village hold most of it and the spire almost nothing. The
 * archangel is the last to come out. Hidden from screen readers: whatever shows it says
 * the same in words.
 */
export function Mont({ share, className }: { share: number; className?: string }) {
  const id = useId();
  const top = BOX.y + BOX.h * (1 - montLevel(share));
  return (
    <svg className={cn("mont", className)} viewBox={`${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`} aria-hidden>
      <path className="mont-ripples" d={RIPPLES} />
      {/* the uneven edge of a cut block; too fine to see at the size of the menu */}
      <filter id={`${id}-cut`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="4" />
        <feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <g filter={`url(#${id}-cut)`}>
        <Print state="mist" />
      </g>
      {share > 0 && (
        <>
          <clipPath id={id}>
            <rect x={BOX.x} width={BOX.w} y={top} height={BOX.y + BOX.h - top} />
          </clipPath>
          <g clipPath={`url(#${id})`}>
            <g filter={`url(#${id}-cut)`}>
              <Print state="stone" />
            </g>
          </g>
        </>
      )}
    </svg>
  );
}
