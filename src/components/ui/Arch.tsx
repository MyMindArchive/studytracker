import { useId } from "react";
import type { Part } from "../../lib/measure";
import { archLevel, circleLevel, SPRING } from "../../lib/water";
import { cn } from "../../lib/cn";

const TOP = 100 * (1 - SPRING);
const OPENING = `M0 100V${TOP}A50 ${TOP} 0 0 1 100 ${TOP}V100Z`;

/** The water in an opening of 100 by 100, one band per part. What the pace still adds is not there yet, so it is drawn in ripples and not filled. */
function Water({ parts, level, id }: { parts: Part[]; level: (share: number) => number; id: string }) {
  return (
    <>
      {parts.map((p, i) => {
        const top = 100 - level(p.to) * 100;
        const band = { x: 0, width: 100, y: top, height: 100 - level(p.from) * 100 - top };
        const water = { "--water": p.color } as React.CSSProperties;
        if (!p.soft) return <rect key={`${p.from}-${p.color}`} className="water" {...band} style={water} />;
        return (
          <g key={`${p.from}-${p.color}`} style={water}>
            <pattern id={`${id}r${i}`} patternUnits="userSpaceOnUse" width={100} height={5} y={top}>
              <rect className="water-ripple" width={100} height={1.5} />
            </pattern>
            <rect className="water-soft" {...band} />
            <rect {...band} fill={`url(#${id}r${i})`} />
          </g>
        );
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
  const surface = 100 - archLevel(parts.find((p) => !p.soft)?.to ?? 0) * 100;
  return (
    <>
      {[false, ...(reflection ? [true] : [])].map((mirror) => (
        <svg key={String(mirror)} className={mirror ? "arch arch-mirror" : "arch"} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <clipPath id={`${id}${mirror}`}>
            <path d={OPENING} />
          </clipPath>
          <path className="arch-open" d={OPENING} />
          <g clipPath={`url(#${id}${mirror})`}>
            <Water parts={parts} level={archLevel} id={`${id}${mirror}`} />
            {/* brightest at the surface, which is the line that is read, and darker towards the ground */}
            <linearGradient id={`${id}${mirror}d`} x1={0} x2={0} y1={0} y2={1}>
              <stop className="water-depth" offset={0} stopOpacity={0} />
              <stop className="water-depth" offset={1} stopOpacity={0.45} />
            </linearGradient>
            <rect x={0} width={100} y={surface} height={100 - surface} fill={`url(#${id}${mirror}d)`} />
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
        <Water parts={share > 0 ? [{ from: 0, to: share, color: "var(--basin-water)" }] : []} level={circleLevel} id={id} />
        {share > 0 && <path d={waterMark(circleLevel(share))} style={{ stroke: "var(--lamp)", strokeWidth: 0.7 }} />}
      </g>
    </svg>
  );
}
