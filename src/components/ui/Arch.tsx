import { useId } from "react";
import type { Part } from "../../lib/measure";
import { archLevel, circleLevel, SPRING } from "../../lib/water";
import { cn } from "../../lib/cn";

const TOP = 100 * (1 - SPRING);
const OPENING = `M0 100V${TOP}A50 ${TOP} 0 0 1 100 ${TOP}V100Z`;

/** The water in an opening of 100 by 100, one band per part. */
function Water({ parts, level }: { parts: Part[]; level: (share: number) => number }) {
  return (
    <>
      {parts.map((p) => {
        const top = 100 - level(p.to) * 100;
        return <rect key={`${p.from}-${p.color}`} className={p.soft ? "water-soft" : "water"} x={0} width={100} y={top} height={100 - level(p.from) * 100 - top} style={{ "--water": p.color } as React.CSSProperties} />;
      })}
    </>
  );
}

/**
 * One arch of a bridge, after the Pont des Arts. The water under it stands as high as
 * the work is done: it covers that share of the opening, the way Parisians read the
 * Seine off the bridges. Stretches to the box it is given. With `reflection` the same
 * arch hangs upside down in the river. Hidden from screen readers: whatever shows it
 * says the same in words.
 */
export function Arch({ parts, reflection = false }: { parts: Part[]; reflection?: boolean }) {
  const id = useId();
  return (
    <>
      {[false, ...(reflection ? [true] : [])].map((mirror) => (
        <svg key={String(mirror)} className={mirror ? "arch arch-mirror" : "arch"} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <clipPath id={`${id}${mirror}`}>
            <path d={OPENING} />
          </clipPath>
          <path className="arch-open" d={OPENING} />
          <g clipPath={`url(#${id}${mirror})`}>
            <Water parts={parts} level={archLevel} />
          </g>
          <path className="arch-ring" d={OPENING} />
        </svg>
      ))}
    </>
  );
}

/** A short mark at either bank of a circle, 14 long: a line right across would strike through the digits. */
const waterMark = (height: number) => {
  const half = 100 * Math.sqrt(height * (1 - height));
  const long = Math.min(14, half);
  const y = 100 - height * 100;
  return `M${50 - half} ${y}h${long}M${50 + half} ${y}h${-long}`;
};

/** The round opening in the timer's dial, for skins with water. */
export function Basin({ share, className }: { share: number; className?: string }) {
  const id = useId();
  return (
    <svg className={cn("basin", className)} viewBox="0 0 100 100" aria-hidden>
      <clipPath id={id}>
        <circle cx={50} cy={50} r={50} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <linearGradient id={`${id}sky`} x1={0} x2={0} y1={0} y2={1}>
          <stop offset={0.1} style={{ stopColor: "var(--basin-sky-1)" }} />
          <stop offset={1} style={{ stopColor: "var(--basin-sky-2)" }} />
        </linearGradient>
        <rect width={100} height={100} fill={`url(#${id}sky)`} />
        <Water parts={share > 0 ? [{ from: 0, to: share, color: "var(--basin-water)" }] : []} level={circleLevel} />
        {share > 0 && <path d={waterMark(circleLevel(share))} style={{ stroke: "var(--lamp)", strokeWidth: 0.7 }} />}
      </g>
    </svg>
  );
}
