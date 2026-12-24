import type { CSSProperties, ReactNode } from "react";

/**
 * The few people and animals of the Paris skin: company, and nothing to read. None of them stands for a
 * number, so none is on the water, where everything is a project, and none ever moves. Drawn about 12
 * high, a third of a street lamp, on the line their feet stand on.
 */
const fill = (ink: string): CSSProperties => ({ fill: `var(--${ink})` });
const line = (ink: string, width: number): CSSProperties => ({ fill: "none", stroke: `var(--${ink})`, strokeWidth: width, strokeLinecap: "round", strokeLinejoin: "round" });

function Head({ x = 0, y = -10.7, face, hair, long }: { x?: number; y?: number; face: string; hair: string; long?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {long && <path style={fill(hair)} d="M-1.5 0a1.5 1.6 0 0 1 3 0l-.7.1-.5 2.6h-2z" />}
      <circle style={fill(face)} cx={0.15} r={1.25} />
      <path style={fill(hair)} d="M-1.3.3a1.35 1.45 0 0 1 2.5-1q-1.3-.1-1.6.4t-.9.6z" />
    </g>
  );
}

/** In a dress and on the way to the right: the woman with the dog, and smaller the child. */
const Dress = ({ ink, face, hair }: { ink: string; face: string; hair: string }) => (
  <>
    <path style={line(face, 0.9)} d="M.5-3L1.2 0M-.4-3L-1.3-.2" />
    <path style={fill(ink)} d="M-1.2-9.1q1.3-.6 2.5 0l.2 2 1.2 4.7h-5l1.3-4.7z" />
    <path style={line(face, 0.8)} d="M.3-8.3L1.4-6.2L2.3-6.4" />
    <Head x={0.1} face={face} hair={hair} long />
  </>
);

const Couple = () => (
  <>
    <path style={line("denim", 1.25)} d="M0-5.4L1.7-2.6L1.6 0M0-5.4L-.7-2.7L-2.1-.2" />
    <path style={fill("coat")} d="M-1.6-9.1q1.6-.7 3 0l.3 4.2h-3.4z" />
    <path style={line("coat", 0.9)} d="M.2-8.3L1.1-6.3L2.2-5.5" />
    <Head x={0.1} face="face-1" hair="hair-1" />
    <g transform="translate(6 0) scale(0.96)">
      <Dress ink="linen" face="face-2" hair="hair-1" />
    </g>
    <path style={line("lamp-post", 0.35)} d="M8.2-6.1L13.6-4.2" />
    <g transform="translate(17 0)">
      <path style={fill("fur")} d="M-2.8-3.5q2.6-.7 4.6 0l1-1.4.5.6 1.2.4-.2.8-1.3.2-.6 1.2-.1 1.9h-.7l-.2-1.7h-2.6l-.4 1.7h-.7l-.1-2z" />
      <path style={line("fur", 0.6)} d="M-2.7-3.3L-3.7-4.8" />
    </g>
  </>
);

const Reader = () => (
  <>
    <path style={line("lamp-post", 0.7)} d="M-6-3.2H6M-6-5.2H6M-5-3V0M5-3V0" />
    <g transform="translate(-1.5 0)">
      <path style={line("coat", 1.2)} d="M0-3.6H2.2V0" />
      <path style={fill("denim")} d="M-1.4-7.6q1.5-.7 2.7 0l.2 4.4h-3z" />
      <Head x={0.1} y={-9.2} face="face-1" hair="hair-2" long />
      <path style={fill("linen")} d="M3.1-6.2l1.9-.7.3 1.7-1.9.7z" />
    </g>
  </>
);

const Cyclist = () => (
  <>
    <path style={line("lamp-post", 0.55)} d="M-3.4-2.3L-1-5.3H2.3L3.4-2.3M-1-5.3L.2-2.3L2.3-5.3M-3.4-2.3H.2M2.3-5.3L2.1-6.7H3.2" />
    <circle style={line("lamp-post", 0.55)} cx={-3.4} cy={-2.3} r={2.2} />
    <circle style={line("lamp-post", 0.55)} cx={3.4} cy={-2.3} r={2.2} />
    <path style={line("coat", 1.2)} d="M-.9-6.6L1.1-5L.4-2" />
    <path style={fill("linen")} d="M-1.9-6.2L-.3-10.2q1-.6 1.7.1L.5-5.9z" />
    <path style={line("linen", 0.85)} d="M.7-9.4L2.9-6.8" />
    <Head x={1.1} y={-11.9} face="face-2" hair="hair-1" />
  </>
);

const ParentAndChild = () => (
  <>
    <path style={line("coat", 1.25)} d="M-.6-5.2V0M.7-5.2V0" />
    <path style={fill("sage")} d="M-1.7-9.1q1.7-.7 3.4 0l.1 4.3h-3.6z" />
    <Head face="face-1" hair="hair-2" />
    <g transform="translate(5.5 0) scale(-0.68 0.68)">
      <Dress ink="rose" face="face-1" hair="hair-2" />
    </g>
  </>
);

/** A hen and a fox who are friends: she leans on his chest, he looks out over her back, and both look up at the tower. A little larger than life, or nobody would know them. */
const HenAndFox = () => (
  <g className="hen-and-fox">
    <path style={fill("fox")} d="M-3.6 0Q-10.600.3-10.800-4.300Q-10.800-7.200-8.900-8.600Q-8.500-5-5.600-3.200Z" />
    <path style={fill("linen")} d="M-8.900-8.600Q-10.500-7.400-10.700-5.300L-8-5.200Q-8.800-6.700-8.900-8.600Z" />
    <path style={fill("fox")} d="M-4.900 0Q-6-5.600-2.200-8.600L1.500-10Q3.700-6 3.500 0Z" />
    <path style={fill("linen")} d="M.9-9.400Q4-7.700 3.500-3.200Q1.200-4.600.9-9.400Z" />
    <path style={fill("coat")} d="M1.500-1.700H3.500V0H1.500Z" />
    <path style={fill("fox")} d="M-1.900-10.200Q-2.200-13-.700-13.700L-1.300-17.400L1.100-15L2.100-14.900L3.400-17.100L3.900-13.700L7.800-11.100Q6.700-9.700 4-9.500Q.7-8.500-1.900-10.200Z" />
    <path style={fill("linen")} d="M1.500-10.600Q4.500-10.300 7.800-11.100Q6.700-9.700 4-9.500Q2.500-9 1.100-9.200Z" />
    <path style={fill("coat")} d="M7-11.500a.6.6 0 1 1 .01 0ZM3.300-12a.45.45 0 1 1 .01 0Z" />
    <g transform="translate(8 0)">
      <path style={fill("comb")} d="M1.900-11.500Q1.300-13.600 2.700-13.300Q3.300-14.700 4.200-13.500Q5.500-13.800 5.100-11.500ZM4.300-9.200h1.300q.2 1.700-.6 1.700t-.7-1.700Z" />
      <path style={fill("beak")} d="M4.700-11L6.900-9.900L4.700-9.200Z" />
      <path style={fill("linen")} d="M-6.600-8.500Q-4.800-6.800-2-6.600Q.4-6.800 1.200-9.800Q1.600-12.200 3.300-12.200Q5.100-12.100 5-9.800Q4.700-7.500 5.100-5.400Q5.100 0 0 0Q-5.600 0-5.900-5.200Q-6.100-6.900-6.600-8.500Z" />
      {/* her tail, darker than she is, because it lies on his white chest, and low enough to stay clear of his chin */}
      <path style={fill("hen-wing")} d="M-6.600-8.500Q-5.200-7-3.500-6.700Q-4.200-5-5.900-4.600Q-6-6.800-6.600-8.500Z" />
      <path style={fill("hen-wing")} d="M-3.400-4.700Q-.200-6 2-4.200Q1-1.500-1-1.500Q-3.100-1.800-3.400-4.700Z" />
      <path style={fill("coat")} d="M3.700-10a.42.42 0 1 1 .01 0Z" />
    </g>
  </g>
);

/**
 * Where they are on the far bank, from the middle of the tower: apart from each other, clear of the
 * lamps and of the number that stands beside the tower, and turned towards it. The second value is the
 * direction. The hen and the fox are drawn from the tip of her beak, because the stylesheet, which knows how
 * large the tower is, sets them down beside its right foot (.hen-and-fox).
 */
const PLACES: [number, 1 | -1, () => ReactNode][] = [
  [-426, 1, Couple],
  [-240, 1, Reader],
  [15, -1, HenAndFox],
  [186, -1, Cyclist],
  [398, -1, ParentAndChild],
];

/** `quiet` is the timer, where the two friends are the only company. */
export const Strollers = ({ quiet }: { quiet?: boolean }) => (
  <>
    {PLACES.filter(([, , Who]) => !quiet || Who === HenAndFox).map(([x, way, Who]) => (
      <g key={x} transform={`translate(${x} 0) scale(${way} 1)`}>
        <Who />
      </g>
    ))}
  </>
);

/** Three birds in the free sky between the tower and the next steps: x, y above the bank, size, tilt. */
const FLIGHT = [
  [94, -130, 0.85, -8],
  [113, -144, 0.7, 6],
  [138, -135, 0.6, -4],
];

export const Birds = () => (
  <g className="birds">
    {FLIGHT.map(([x, y, size, tilt]) => (
      <path key={x} style={fill("bird")} transform={`translate(${x} ${y}) rotate(${tilt}) scale(${size})`} d="M-7-3.4Q-3.4-4.4 0-.6Q3.4-4.4 7-3.4Q3.6-2.9 1 .9L0 2L-1 .9Q-3.6-2.9-7-3.4Z" />
    ))}
  </g>
);

/** Somebody with a cat on the near quay, seen from behind: they look where you look, at the boats. The coat is light, or the black hair would be lost at night. */
export const Onlooker = () => (
  <svg className="onlooker" viewBox="-8.5 -23 35 23" aria-hidden>
    <path style={fill("denim")} d="M-8 0Q-8.6-12-3.4-14.4Q0-15.6 3.4-14.4Q8.6-12 8 0Z" />
    <path style={fill("hair-1")} d="M-3.9-19a3.9 3.9 0 0 1 7.8 0q.3 5-1 6.6h-5.8q-1.3-1.6-1-6.6z" />
    <g transform="translate(17 0)">
      <path style={fill("fox")} d="M-4.6 0Q-5.2-8-2.2-10.4L-2.8-14.6L-1-13.4H1L2.8-14.6L2.2-10.4Q5.2-8 4.6 0Z" />
      <path style={line("fox", 1.4)} d="M3.6-.8Q7.5-1 8.4-3.6" />
    </g>
  </svg>
);
