/** What the bay of the Ha Long Bay skin shows: how far a sail is dyed, and where the boats lie. */

type Point = readonly [x: number, y: number];
/** One edge of a sail, from its foot (0) to its top (1). */
type Edge = (v: number) => Point;

const STEPS = 200;

/**
 * Dyes a sail up to a share of its cloth. The colour ends along a batten, as it would on a sail that is dipped foot
 * first, and the battens rise towards the back, so what is cut is a slanted line and not a height. It goes by area:
 * a sail narrows to the top. Returns a CSS clip-path in percent of the picture the sail stands in.
 */
export function sail(luff: Edge, leech: Edge, box: { x: number; y: number; w: number; h: number }): (share: number) => string {
  const quad = (a: number, b: number) => {
    const p = [luff(a), leech(a), leech(b), luff(b)];
    return Math.abs(p.reduce((sum, [x, y], i) => sum + x * p[(i + 1) % 4][1] - p[(i + 1) % 4][0] * y, 0)) / 2;
  };
  const below = [0];
  for (let i = 0; i < STEPS; i++) below.push(below[i] + quad(i / STEPS, (i + 1) / STEPS));
  const all = below[STEPS];
  return (share) => {
    if (share <= 0) return "inset(100% 0 0)";
    if (share >= 1) return "none";
    const i = below.findIndex((a) => a >= share * all);
    const v = (i - 1 + (share * all - below[i - 1]) / (below[i] - below[i - 1])) / STEPS;
    const [[x0, y0], [x1, y1]] = [luff(v), leech(v)];
    const at = (x: number) => `${(((y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) - box.y) / box.h) * 100).toFixed(2)}%`;
    return `polygon(0 ${at(box.x)}, 100% ${at(box.x + box.w)}, 100% 100%, 0 100%)`;
  };
}

/** The picture of a boat, measured from the water line under its mast. The curves are those of art/halong/layers.py: redraw one and the other has to follow. */
export const BOAT = { x: -104, y: -245, w: 210, h: 340 };
const FORE = { x: -52, y: -3, z: 0.6 };
const MAIN = { x: 6, y: -5, z: 1 };

const cloth = ({ x, y, z }: typeof MAIN, lean: number) => {
  const lay = (u: number, v: number): Point => [u - lean * v, v];
  return sail(
    (v) => lay(x + (-22 + 17 * v) * z, y - (16 + 130 * v) * z),
    (v) => lay(x + (66 + 30 * Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.82)) - 58 * v ** 2.3) * z, y - (14 + 214 * v - 20 * v * v) * z),
    BOAT,
  );
};
const cut = (lean: number, two = true) => ({ main: cloth(MAIN, lean), fore: two ? cloth(FORE, lean) : null });

/** Six boats that were drawn one by one, so that a fleet is not one boat six times. */
export const CUTS = [cut(0.02), cut(-0.01), cut(0.01), cut(0.03, false), cut(-0.01), cut(0.02)];
/** The one that fills the timer. */
export const LARGE = cut(0);

/** The sail at the foot of the menu, in four panels. */
export const daySail = sail(
  (v) => [48 + 12 * v, 214 - 150 * v],
  (v) => [150 + 26 * Math.sin(Math.PI * (0.12 + v * 0.75)) - 46 * v ** 2.2, 206 - 190 * v + 12 * v * v],
  { x: 18, y: 0, w: 188, h: 232 },
);

export interface Mooring {
  /** across the picture, 0 to 1 */
  x: number;
  /** how far below the horizon it floats, which is how near it is */
  y: number;
  /** its size */
  k: number;
}

/** Near and far take turns, and never by the same step. */
const LANES = [
  { y: 200, k: 0.84, off: -0.02 },
  { y: 138, k: 0.6, off: -0.05 },
  { y: 216, k: 0.96, off: -0.09 },
  { y: 158, k: 0.68, off: -0.08 },
  { y: 234, k: 0.86, off: -0.06 },
  { y: 188, k: 0.76, off: -0.02 },
  { y: 146, k: 0.62, off: 0.05 },
  { y: 224, k: 0.9, off: -0.04 },
  { y: 170, k: 0.7, off: 0.04 },
  { y: 208, k: 0.8, off: -0.03 },
];

/** A boat for each of `n` projects, each over the middle of its name in the strip below, give or take a little. */
export const moor = (n: number): Mooring[] => Array.from({ length: n }, (_, i) => ({ x: (i + 0.5 + LANES[i % LANES.length].off) / n, y: LANES[i % LANES.length].y, k: LANES[i % LANES.length].k }));

/** The first tasks of the Focus list, the first one nearest. */
export const QUEUE: Mooring[] = [
  { x: 0.1, y: 176, k: 0.84 },
  { x: 0.265, y: 140, k: 0.68 },
  { x: 0.4, y: 110, k: 0.54 },
  { x: 0.51, y: 86, k: 0.43 },
  { x: 0.6, y: 66, k: 0.34 },
  { x: 0.675, y: 50, k: 0.27 },
];

/** Sessions without a task: the newest lies in front, and more than these would hide each other. */
export const ADRIFT: Mooring[] = [
  { x: 0.2, y: 214, k: 1.24 },
  { x: 0.5, y: 188, k: 0.86 },
  { x: 0.345, y: 104, k: 0.58 },
  { x: 0.055, y: 92, k: 0.5 },
  { x: 0.425, y: 46, k: 0.36 },
];
