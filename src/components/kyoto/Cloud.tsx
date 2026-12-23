import { useId } from "react";

/** Bars in percent of the box: left, top, width, height. */
const SHAPES = {
  head: [[-8, -20, 98, 62], [-8, 26, 108, 38], [-8, 56, 97, 30], [-8, 76, 88, 24]],
  next: [[6, -20, 102, 58], [0, 26, 108, 36], [5, 54, 103, 26], [9, 74, 99, 26]],
  share: [[0, 0, 100, 68], [18, 46, 72, 54]],
  low: [[-4, 14, 45, 130], [38, 24, 38, 130], [70, 8, 34, 130]],
  foot: [[-4, 6, 28, 110], [17, 26, 41, 110], [52, 10, 34, 110], [83, 0, 24, 110]],
} as const;

/**
 * A cloud the way screen painters and printers put it between two scenes: paper with a blue rim, in round bars.
 * Those that float over the city are thin, and it shows through; those that the table or a foot stands on are bare
 * paper (`--sheer` in the CSS). Words stand on it, so it is as large as its box. For the Kyoto skin.
 */
export function Cloud({ shape }: { shape: keyof typeof SHAPES }) {
  const id = useId();
  return (
    <svg className={`k-cloud k-cloud-${shape}`} aria-hidden>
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
        {SHAPES[shape].map(([x, y, w, h], i) => (
          <rect key={i} x={`${x}%`} y={`${y}%`} width={`${w}%`} height={`${h}%`} rx={shape === "share" ? 17 : 24} />
        ))}
      </g>
    </svg>
  );
}
