import { useId } from "react";
import { cn } from "../../lib/cn";
import { circleLevel } from "../../lib/water";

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
  const top = 100 - circleLevel(share) * 100;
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
        {share > 0 && (
          <>
            <rect y={top} width={100} height={100 - top} style={{ fill: "var(--basin-water)" }} />
            <path d={waterMark(circleLevel(share))} style={{ stroke: "var(--lamp)", strokeWidth: 0.7 }} />
          </>
        )}
      </g>
    </svg>
  );
}
