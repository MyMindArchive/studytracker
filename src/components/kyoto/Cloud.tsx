import { useId } from "react";

/** Bars in percent of the box: left, top, width, height. */
const BARS = [[-4, 6, 28, 110], [17, 26, 41, 110], [52, 10, 34, 110], [83, 0, 24, 110]] as const;

/**
 * A cloud the way screen painters and printers put it between two scenes: paper with a blue rim, in round bars. The
 * foot of the garden path stands on it. For the Kyoto skin.
 */
export function Cloud() {
  const id = useId();
  return (
    <svg className="k-cloud" aria-hidden>
      {/* the bars become one shape first, so that no line inside it shows through the paper */}
      <filter id={id} x="-10%" y="-30%" width="120%" height="160%">
        <feFlood className="k-cloud-paper" />
        <feComposite in2="SourceAlpha" operator="in" result="paper" />
        {/* the rim is dyed from the edge inwards */}
        <feFlood className="k-cloud-rim" />
        <feComposite in2="SourceAlpha" operator="out" />
        <feGaussianBlur stdDeviation={3.4} />
        <feComposite in2="SourceAlpha" operator="in" result="rim" />
        {/* the line is a little off the paper, so that it swells and thins like one cut by hand */}
        <feMorphology in="SourceAlpha" operator="dilate" radius={1.1} />
        <feOffset dx={0.6} dy={0.7} />
        <feComposite in2="SourceAlpha" operator="out" result="edge" />
        <feFlood className="k-cloud-line" />
        <feComposite in2="edge" operator="in" result="line" />
        <feMerge>
          <feMergeNode in="paper" />
          <feMergeNode in="rim" />
          <feMergeNode in="line" />
        </feMerge>
      </filter>
      <g filter={`url(#${id})`}>
        {BARS.map(([x, y, w, h], i) => (
          <rect key={i} x={`${x}%`} y={`${y}%`} width={`${w}%`} height={`${h}%`} rx={24} />
        ))}
      </g>
    </svg>
  );
}
