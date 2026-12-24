import type { ReactNode } from "react";

/**
 * Oak laid in herringbone and seen in perspective: every block is laid out on a flat floor and then put where the eye
 * sees it, so the rows get shorter towards the wall and all run to one point behind it. The blocks that lie one way
 * catch more light than the others, which is what makes the pattern show on a real floor.
 */
const FLOOR = { w: 3600, h: 90 };
/** how far over the wall's foot the eye is, how far away the near edge lies, and the size of a block */
const EYE = { over: 74, near: 420, block: 30 };
const parquet = (() => {
  let drawn: { joints: string; light: string } | null = null;
  return () => {
    if (drawn) return drawn;
    const tall = EYE.over + FLOOR.h;
    const seen = (p: number, q: number): [number, number] => {
      const deep = EYE.near + ((p + q) * EYE.block) / Math.SQRT2;
      return [FLOOR.w / 2 + (((p - q) * EYE.block) / Math.SQRT2) * (EYE.near / deep), (tall * EYE.near) / deep - EYE.over];
    };
    let [joints, light] = ["", ""];
    const block = (p: number, q: number, w: number, h: number, lit: boolean) => {
      const corners = [seen(p, q), seen(p + w, q), seen(p + w, q + h), seen(p, q + h)];
      if (corners.every(([x]) => x < 0 || x > FLOOR.w) || corners.every(([, y]) => y < 0) || corners.every(([, y]) => y > FLOOR.h)) return;
      const [a, b, c, d] = corners.map(([x, y]) => `${Math.round(x)} ${Math.round(y * 10) / 10}`);
      joints += `M${b}L${a}L${d}`;
      if (lit) light += `M${a}L${b}L${c}L${d}Z`;
    };
    const far = Math.ceil((((tall * EYE.near) / EYE.over - EYE.near) * Math.SQRT2) / EYE.block / 2) + 4;
    const wide = Math.ceil(((FLOOR.w / 2) * (tall / EYE.over) * Math.SQRT2) / EYE.block / 16) + 1;
    // four blocks long: one lies along p, the next stands along q, and so on for every row
    for (let k = -4; k <= far; k++)
      for (let m = -wide; m <= wide; m++) {
        block(k + 4 * m, k - 4 * m, 4, 1, true);
        block(k + 4 * m, k - 4 * m - 7, 1, 4, false);
      }
    return (drawn = { joints, light });
  };
})();

export const Parquet = () => {
  const { joints, light } = parquet();
  return (
    <svg className="parquet" viewBox={`0 0 ${FLOOR.w} ${FLOOR.h}`} preserveAspectRatio="none" aria-hidden>
      <path className="parquet-light" d={light} />
      <path d={joints} />
    </svg>
  );
};

export const ink = (name: string) => ({ fill: `var(--${name})` });
export const limb = (name: string, width: number) => ({ fill: "none", stroke: `var(--${name})`, strokeWidth: width, strokeLinecap: "round" as const, strokeLinejoin: "round" as const });

/** A student with a bag on the back, weight on one leg. */
const Student = () => (
  <>
    <path style={limb("denim", 7)} d="M-3.500-42L-4.500-3M4-42Q7-22 5.500-3" />
    <path style={limb("shoe", 5)} d="M-6-1.500H-3M4.500-1.500H8" />
    <path style={ink("coat")} d="M-11-72Q-8-77 0-77T11-72Q13-56 10-38H-10Q-13-56-11-72Z" />
    <path style={limb("coat", 5)} d="M-10-70Q-15-58-9-49M10-70Q14-58 12-44" />
    <path style={ink("bag")} d="M-7.500-70Q0-74 7.500-70L8.500-49Q0-45-8.500-49Z" />
    <path style={{ fill: "none", stroke: "var(--coat)", strokeWidth: 1 }} d="M-6-58Q0-55 6-58M-5-55.500V-49.500Q0-47.500 5-49.500V-55.500" />
    <path className="fold" d="M-6-70.500Q0-73 6-70.500M-4-73.500Q0-78 4-73.500M-4-41V-38.500M4.500-41L6-24M-4-40L-4.300-24" />
    <path className="gleam" d="M-10-70.500Q-13-62-10.500-54M-7-68L-8-52" />
    <path style={ink("skin-1")} d="M-2.500-81H2.500V-75H-2.500ZM-7-85.500a1.200 1.700 0 1 0 2.400 0a1.200 1.700 0 1 0-2.400 0zM4.600-85.500a1.200 1.700 0 1 0 2.400 0a1.200 1.700 0 1 0-2.400 0z" />
    <path style={ink("hair-1")} d="M-6-85Q-6.500-92 0-92T6-85Q6-79 0-78.500T-6-85Z" />
    <path className="gleam" d="M-4-88Q-2-91 1-90.800" />
  </>
);

/** Two who know each other: the one's head rests on the other's shoulder. */
export const Pair = () => (
  <>
    <path style={limb("shade", 6.5)} d="M-9-42V-3M-3-42V-3" />
    <path style={ink("moss")} d="M-16-73Q-12-79-6-79T4-73Q6-54 4-34H-16Q-18-54-16-73Z" />
    <path style={ink("skin-2")} d="M-8.500-83H-3.500V-77H-8.500Z" />
    <path className="fold" d="M-13.500-70Q-14-52-13.500-35M-6-78.500V-60M-16-37H4M-7-34L-6.500-30" />
    <path className="gleam" d="M-15-72Q-17-60-16.500-46" />
    <path style={ink("hair-1")} d="M-12-88Q-12-95-6-95T0-88Q0-81-6-81T-12-88Z" />
    <path className="gleam" d="M-10-91Q-8-94-5-93.700" />
    <path style={limb("skin-1", 3.6)} d="M10-22V-3M15-22V-3" />
    <path style={ink("linen")} d="M5-68Q9-73 14-72Q20-70 21-64Q22-42 25-18H3Q7-42 5-68Z" />
    <path className="fold" d="M8-54Q14-52 21-55M10-48Q8-32 6.500-20M15-48Q15-32 15.500-20M19-50Q21-34 23-20" />
    <path style={limb("moss", 5)} d="M3-70Q12-64 17-54" />
    <path style={ink("skin-2")} d="M15.500-55.500Q19-57 20-53.500Q19-50.500 16.500-51.500Z" />
    <path style={ink("hair-2")} d="M3-80Q5-86 11-84Q17-81 15-72Q15-60 11-56Q4-60 4-70Q2-75 3-80Z" />
    <path className="gleam" d="M6-82Q8-85 11-83.500M9-80Q8-70 9.500-61M12.500-78Q13-70 12-62" />
  </>
);

/** Hands behind the back, as people stand who have been here often. */
export const Regular = () => (
  <>
    <path style={limb("shade", 6.5)} d="M-4-30L-5-3M4-30L5-3" />
    <path style={ink("loden")} d="M-10-71Q-7-76 0-76T10-71Q13-46 13-22H-13Q-13-46-10-71Z" />
    <path style={limb("shade", 0.9)} d="M0-46V-22" />
    <path className="fold" d="M-6-74Q0-71 6-74M-10-44Q-10.500-32-10.500-23M10-44Q10.500-32 10.500-23" />
    <path className="gleam" d="M-8-73Q-12-60-12-44" />
    <path style={limb("loden", 5)} d="M-10-69Q-17-56-4-48M10-69Q17-56 4-48" />
    <path style={ink("skin-1")} d="M-5.500-48.500Q-3-51.500 1-50Q5-50 5.500-47Q3-44 0-45Q-4-44.500-5.500-48.500ZM-2.500-80H2.500V-74H-2.500Z" />
    <path style={ink("skin-1")} d="M-7-85a1.200 1.700 0 1 0 2.400 0a1.200 1.700 0 1 0-2.400 0zM4.600-85a1.200 1.700 0 1 0 2.400 0a1.200 1.700 0 1 0-2.400 0z" />
    <path style={ink("hair-3")} d="M-6-85Q-6-91 0-91T6-85Q6-78.500 0-78.500T-6-85Z" />
    <path className="fold" d="M-4-81.500Q0-79.500 4-81.500M-3-84Q0-82.500 3-84" />
  </>
);

/** A parent, and a child who points. */
export const Family = () => (
  <>
    <path style={limb("skin-2", 3.8)} d="M-3-22V-3M3-22V-3" />
    <path style={ink("ochre")} d="M-9-70Q-6-75 0-75T9-70Q9-54 12-20H-12Q-9-54-9-70Z" />
    <path style={limb("ochre", 4.6)} d="M8-69Q15-56 17-44" />
    <path className="fold" d="M-9-50Q0-47 9-50M-5-46Q-7-34-8-22M0-46V-22M5-46Q7-34 8-22" />
    <path className="gleam" d="M-8.500-69Q-9-58-9.800-46" />
    <path style={ink("hair-1")} d="M-6-84Q-6-91 0-91T6-84Q7-72 4-64H-4Q-7-72-6-84Z" />
    <path className="gleam" d="M-3.500-86Q-2-89.500 1-89M-3-82Q-4-73-2.500-66M1.500-82Q2.500-74 1.500-66" />
    <g transform="translate(24 0)">
      <path style={limb("denim", 4.6)} d="M-2.500-22V-3M2.500-22V-3" />
      <path style={ink("rose")} d="M-6.500-41Q0-45 6.500-41L7-19H-7Z" />
      <path className="fold" d="M-5-26H5M0-42V-28" />
      <path style={limb("rose", 3.6)} d="M-5.500-39L-7-42M5.500-39Q11-46 14-54" />
      <path style={ink("skin-2")} d="M12.300-54.500a1.700 1.700 0 1 0 3.400 0a1.700 1.700 0 1 0-3.400 0z" />
      <path style={limb("skin-2", 0.9)} d="M14.500-55L15.500-58" />
      <path style={ink("hair-2")} d="M-5-50Q-5-55.500 0-55.500T5-50Q5-44.500 0-44.500T-5-50Z" />
    </g>
  </>
);

/** One of the copyists who are let in with an easel, at work on a chalk drawing. */
const Copyist = () => (
  <>
    <path style={limb("wood", 2.2)} d="M16-3L27-74M50-3L38-74M33-70V-10M19-28H47" />
    <path style={ink("paper")} d="M16-66H50V-30H16Z" />
    <path style={{ fill: "none", stroke: "var(--chalk)", strokeWidth: 0.9 }} d="M22-37L33-56L44-37ZM27.500-46.500H38.500M33-56V-37M19-37H47M27.500-46.500L33-37L38.500-46.500" />
    <path className="fold" d="M17-32H49M33-70V-67" />
    <path style={limb("wood", 2)} d="M-10-3L-7-24M9-3L6-24M-9-26H8M-8.500-13H7.500" />
    <path style={limb("denim", 6)} d="M4-29L13-26L11-4" />
    <path style={ink("linen")} d="M-9-54Q-5-59 1-59T9-53Q11-40 9-25H-10Q-12-40-9-54Z" />
    <path style={limb("linen", 4.4)} d="M7-53Q15-46 23-50" />
    <path className="fold" d="M-5-50Q-6-38-6-27M4-51Q5-38 4-27" />
    <path style={ink("skin-2")} d="M21.200-50a1.900 1.900 0 1 0 3.800 0a1.900 1.900 0 1 0-3.800 0z" />
    <path style={limb("shade", 1.2)} d="M23-50L29-53" />
    <path style={ink("skin-2")} d="M-1.500-63H3V-57H-1.500Z" />
    <path style={ink("hair-2")} d="M-5-67Q-5-73.500 1-73.500T7-67Q7-61 1-61T-5-67ZM-3-72.500Q-6.500-78-1.500-79.500Q3.500-79.500 2.500-73Z" />
  </>
);

/**
 * How far from the middle each one stands, how near to you (0 at the wall, 1 at the edge of the floor, more is
 * cut off by it), and the way they face. In two groups with room between them, as people stand in a museum.
 */
const PLACES: [number, number, 1 | -1, () => ReactNode][] = [
  [-398, 0.1, 1, Regular],
  [-296, 0.75, 1, Copyist],
  [64, 0.4, 1, Pair],
  [404, 0.15, -1, Family],
  [508, 1.5, 1, Student],
];

/**
 * A few people in the gallery, all with their backs to you, because they look at what you look at. None of
 * them stands for a number and none moves.
 */
export const Visitors = () => (
  <svg className="visitors" viewBox="0 0 3600 120" aria-hidden>
    {PLACES.map(([x, near, way, Who]) => (
      <g key={x} transform={`translate(${FLOOR.w / 2 + x} ${70 + near * 42})`}>
        <ellipse className="visitor-shade" cx={6} cy={-0.5} rx={20} ry={3} />
        <g transform={`scale(${way * (0.8 + near * 0.3)} ${0.8 + near * 0.3})`}>
          <Who />
        </g>
      </g>
    ))}
  </svg>
);
