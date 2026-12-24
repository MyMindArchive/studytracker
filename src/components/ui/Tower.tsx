import { useId } from "react";

/** Metres, like the real one. */
const HEIGHT = 330;
const HALF = 72;

/** Half the width at a height, between the measured points: a curve that thins out as it climbs. */
const curve = (points: [number, number][]) => (h: number) => {
  const i = Math.min(points.length - 1, points.filter(([at]) => at <= h).length) - 1;
  const [[h0, w0], [h1, w1]] = [points[i], points[i + 1]];
  return w0 * (w1 / w0) ** ((h - h0) / (h1 - h0));
};
const outer = curve([[0, 62.5], [30, 46], [57, 33.5], [86, 25], [115, 18.8], [160, 12.4], [210, 8], [276, 4.8], [300, 3.4]]);
/** How far the iron reaches from the middle at a share of its height, as a share of its height. */
export const towerReach = (share: number) => outer(share * HEIGHT) / HEIGHT;
/** the inside of each leg; they meet at 190 m */
const inner = curve([[0, 38], [30, 26.5], [57, 17.5], [86, 11.6], [115, 7.4], [150, 3], [190, 0.4]]);

const FLOORS = [57, 115, 276];
const p = (x: number, h: number) => `${x.toFixed(2)} ${(HEIGHT - h).toFixed(2)}`;
const steps = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);

const LEVELS = [...steps(4, 53, 4), ...steps(62, 111, 5), ...steps(119, 190, 7), ...steps(190, 272, 9).slice(1)];
/** Up the left edge and down the right one. The parts overlap, and two drawn in opposite directions would cut a hole there. */
const strip = (heights: number[], left: (h: number) => number, right: (h: number) => number) =>
  `M${[...heights.map((h) => p(left(h), h)), ...[...heights].reverse().map((h) => p(right(h), h))].join("L")}Z`;
/** Both legs, then the single shaft above them. */
const BODY = [
  strip(steps(0, 190, 40), (h) => -outer(h), (h) => -inner(h)),
  strip(steps(0, 190, 40), inner, outer),
  strip(steps(186, 278, 14), (h) => -outer(h), outer),
  // the decorative arch between the legs, 74 m wide
  `M${p(-41, 2)}A41 41 0 0 1 ${p(41, 2)}H37A37 37 0 0 0 ${p(-37, 2)}Z`,
].join("");
/** The floors, the lantern, the mast and the stone feet. The mast stands in the lantern, so both run clockwise like the iron. */
const FLOOR = [
  `M${p(-36, 54)}H36V${HEIGHT - 58}H38V${HEIGHT - 62}H-38V${HEIGHT - 58}H-36Z`,
  `M${p(-20.5, 112)}H20.5V${HEIGHT - 115}H22V${HEIGHT - 119}H-22V${HEIGHT - 115}H-20.5Z`,
  `M${p(-7, 272)}H7L9 ${HEIGHT - 276}V${HEIGHT - 281}H-9V${HEIGHT - 276}Z`,
  `M${p(-5, 281)}H5V${HEIGHT - 290}H-5Z M${p(-4, 290)}A4 6 0 0 1 ${p(4, 290)}Z`,
  `M${p(1, 294)}H-1L-0.4 0H0.4Z`,
  ...[-1, 1].map((s) => `M${p(s * 65, 0)}L${p(s * 63, 5)}L${p(s * 36, 5)}L${p(s * 34, 0)}Z`),
].join("");
/** The ribs of the arch, as far as the legs: on the iron they would lie across its braces. */
const RIBS = steps(-157, -23, 14).flatMap((a) => {
  const [x, y] = [Math.cos((a * Math.PI) / 180), -Math.sin((a * Math.PI) / 180)];
  return Math.abs(41 * x) < inner(2 + 41 * y) ? `M${p(37 * x, 2 + 37 * y)}L${p(41 * x, 2 + 41 * y)}` : [];
});
/** Crossed braces, panel by panel. */
const BRACES = LEVELS.slice(1)
  .flatMap((h, i) => {
    const low = LEVELS[i];
    if (FLOORS.some((f) => f > low && f < h)) return [];
    const cross = (a: number, b: number, c: number, d: number) => `M${p(a, low)}L${p(d, h)}M${p(b, low)}L${p(c, h)}M${p(c, h)}L${p(d, h)}`;
    if (low >= 190) return cross(-outer(low), outer(low), -outer(h), outer(h));
    return [-1, 1].map((s) => {
      // the lowest legs are wide enough for two crosses side by side
      const [o0, i0, o1, i1] = [outer(low), inner(low), outer(h), inner(h)].map((x) => x * s);
      if (low > 100) return cross(o0, i0, o1, i1);
      const [m0, m1] = [(o0 + i0) / 2, (o1 + i1) / 2];
      return cross(o0, m0, o1, m1) + cross(m0, i0, m1, i1) + `M${p(m0, low)}L${p(m1, h)}`;
    });
  })
  .concat(steps(-34, 34, 17).map((x) => `M${p(x, 54)}V${HEIGHT - 58}`), steps(-19, 19, 12).map((x) => `M${p(x, 112)}V${HEIGHT - 115}`), RIBS)
  .join("");

function Iron({ kind, id }: { kind: "dark" | "lit"; id: string }) {
  const stops = [1, 2, 3].map((n) => `var(--iron-${kind}-${n})`);
  return (
    <>
      {/* light falls on it from the left, as with an airbrush */}
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={-HALF} x2={HALF} y1={0} y2={0}>
        {[stops[0], stops[1], stops[2], stops[1], stops[0]].map((color, i) => (
          <stop key={i} offset={[0, 0.3, 0.46, 0.66, 1][i]} style={{ stopColor: color }} />
        ))}
      </linearGradient>
      <path d={BODY} fill={`url(#${id})`} />
      <path d={BRACES} fill="none" strokeWidth={0.8} style={{ stroke: `var(--iron-${kind}-line)` }} />
      <path d={FLOOR} style={{ fill: `var(--iron-${kind}-floor)` }} />
    </>
  );
}

/**
 * The Eiffel Tower, lit from the ground up to `share` of its height. Height and not
 * area, because the tower thins out: its lowest third holds most of the iron. Hidden
 * from screen readers: whatever shows it says the same in words. `mirror` is its
 * reflection: as wide as the tower, and as deep as the box it is given.
 */
export function Tower({ share, className, mirror }: { share: number; className?: string; mirror?: boolean }) {
  const id = useId();
  const top = HEIGHT * (1 - Math.min(1, Math.max(0, share)));
  return (
    <svg className={className} viewBox={`${-HALF} 0 ${HALF * 2} ${HEIGHT}`} preserveAspectRatio={mirror ? "none" : undefined} aria-hidden>
      <Iron kind="dark" id={`${id}d`} />
      {share > 0 && (
        <>
          <clipPath id={`${id}c`}>
            <rect x={-HALF} width={HALF * 2} y={top} height={HEIGHT - top} />
          </clipPath>
          {/* the glow is an SVG filter, because WebKit (the Mac app, Safari) ignores a CSS one inside a drawing */}
          <filter id={`${id}g`} filterUnits="userSpaceOnUse" x={-HALF - 90} y={-90} width={HALF * 2 + 180} height={HEIGHT + 180} colorInterpolationFilters="sRGB">
            <feDropShadow dx={0} dy={0} stdDeviation={5} floodOpacity={0.6} style={{ floodColor: "var(--lamp)" }} />
            <feDropShadow dx={0} dy={0} stdDeviation={26} floodOpacity={0.45} style={{ floodColor: "var(--lamp)" }} />
          </filter>
          <g filter={`url(#${id}g)`}>
            <g clipPath={`url(#${id}c)`}>
              <Iron kind="lit" id={`${id}l`} />
            </g>
          </g>
        </>
      )}
    </svg>
  );
}
