/**
 * What the embroidery of the Vietnam skin shows. One rule on every screen: what is done is laid in thread, what is still
 * to do is only pencilled on the silk. The numbers are those of art/vietnam/layers.py, in pixels of the drawings.
 */

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const pc = (v: number) => `${(v * 100).toFixed(2)}%`;

/** Laid from the foot up to a share of what lies between `top` and `foot`, both as shares of the picture. */
function laid(share: number, top = 0, foot = 1): string {
  if (share <= 0) return "inset(100% 0 0)";
  if (share >= 1) return "none";
  return `inset(${pc(foot - share * (foot - top))} 0 0)`;
}

/** The pagoda is the overall progress: its picture is 450 high and it stands from 12 (the pearl on its ridge) to 446. */
export const raised = (share: number): string => laid(clamp(share), 12 / 450, 446 / 450);

/**
 * Today at the foot of the menu: a lotus, from its lowest petal to the tip of the highest. The leaves and the stem are there
 * from the start: counted in, they took the first half of the day and left the flower empty at 50%.
 */
export const dayLotus = (share: number): string => laid(Math.max(1e-6, clamp(share)), 0.066, 0.543);

/** From this share on a flower is one stage further open: bud, opening, half open, open, and full when the work is done. */
export const STAGES = [0, 0.25, 0.5, 0.75, 1] as const;

export interface Planted {
  /** across the pond, 0 to 1 */
  x: number;
  /** how far its flower stands above the foot of the picture */
  y: number;
  /** its size */
  k: number;
  /** which of the drawings: 0 is a bud, 4 is full */
  stage: number;
  /** drawn from the other side, so that two neighbours are not one flower twice */
  flip: boolean;
}

const OFF = [-0.03, 0.02, -0.02, 0.05, 0.01, -0.04, 0.03, -0.01, 0.04, -0.02];

/** The lotus of project `i` of `n`, over its name in the strip below. All stems are measured by one scale. */
export const plant = (share: number, i: number, n: number): Planted => ({
  x: (i + 0.5 + OFF[i % OFF.length]) / n,
  y: 92 + 196 * clamp(share),
  k: 0.9 + 0.2 * clamp(share),
  stage: STAGES.filter((s) => clamp(share) >= s).length - 1,
  flip: i % 2 === 1,
});

/**
 * In the old tale the carp that leaps over the gate becomes a dragon. A carp leaps by the lotus of a project that is nearly
 * there, and once one is finished the dragon rises to the sun. One is a wonder, six in a row would be a pattern.
 */
export const nearly = (share: number): boolean => share >= 0.9 && share < 1;
export const risen = (shares: number[]): boolean => shares.some((s) => s >= 1);

/** The drawing of the fields: 1600 wide, 328 high, and its foot is at 324. */
export const FIELDS = { w: 1600, h: 328, foot: 324 };

/** Where somebody stands in each terrace, every 50 pixels from the left. The last one is the nearest: `layers.py numbers` prints these. */
const GROUND = [
  [105, 110, 112, 114, 112, 105, 97, 93, 89, 86, 89, 99, 109, 110, 109, 107, 105, 103, 104, 103, 101, 103, 106, 103, 98, 97, 101, 101, 99, 96, 91, 89, 90],
  [145, 137, 133, 130, 127, 124, 123, 122, 124, 130, 138, 146, 152, 154, 153, 148, 144, 140, 133, 124, 118, 117, 119, 120, 122, 126, 132, 138, 141, 144, 148, 147, 143],
  [174, 175, 172, 172, 180, 184, 182, 181, 184, 186, 181, 175, 176, 178, 176, 174, 171, 171, 176, 181, 184, 183, 180, 177, 176, 182, 186, 188, 190, 187, 187, 195, 202],
  [231, 230, 232, 233, 236, 235, 230, 228, 229, 233, 240, 243, 235, 232, 234, 236, 234, 235, 236, 237, 242, 244, 236, 226, 227, 235, 238, 240, 239, 238, 243, 252, 256],
  [306, 306, 304, 301, 294, 287, 283, 282, 287, 287, 285, 289, 298, 301, 298, 302, 306, 306, 306, 306, 306, 306, 306, 306, 306, 305, 299, 294, 290, 294, 297, 296, 299],
];

/** Where the name of each terrace stands: they are nearer to each other than the ground is even. */
export const NAMES = [84, 118, 164, 216, 284];

/** A terrace for each of the first tasks. */
export const TERRACES = GROUND.length;

/** The height of the ground in a terrace, `x` pixels from the left. */
export function ground(terrace: number, x: number): number {
  const row = GROUND[terrace];
  const at = clamp(x / 50, 0, row.length - 1);
  const i = Math.min(row.length - 2, Math.floor(at));
  return row[i] + (row[i + 1] - row[i]) * (at - i);
}

/** Planted from the left up to a share of the width. Nobody plants to the inch, so the last ears stand unevenly. */
export function planted(share: number): string {
  if (share <= 0) return "inset(0 100% 0 0)";
  if (share >= 1) return "none";
  const ragged = [2, -5, 4, -3, 6, -6, 1].map((dx, i, all) => `calc(${pc(share)} + ${dx}px) ${Math.round((i / (all.length - 1)) * 100)}%`);
  return `polygon(0 0, ${ragged.join(", ")}, 0 100%)`;
}

/** The four lanterns over the river: the box of each drawing, and where its silk begins and ends. */
export const LANTERNS = [
  { x: 24, y: 95, w: 172, h: 234, top: 145, foot: 271 },
  { x: 204, y: 102, w: 156, h: 284, top: 189, foot: 335 },
  { x: 368, y: 108, w: 168, h: 205, top: 135, foot: 257 },
  { x: 546, y: 92, w: 148, h: 244, top: 164, foot: 288 },
];

/** Lantern `no` is one quarter of the goal, and lit from the foot up. */
export function lit(no: number, share: number): string {
  const { y, h, top, foot } = LANTERNS[no];
  return laid(clamp(share * LANTERNS.length - no), (top - y) / h, (foot - y) / h);
}

/** Sessions without a task, as boats on the river: the newest lies in front. `y` is measured from the far bank. */
export const MARKET = [
  { x: 0.7, y: 358, k: 1.4, cargo: 0, flip: false },
  { x: 0.24, y: 262, k: 1.07, cargo: 1, flip: false },
  { x: 0.83, y: 168, k: 0.76, cargo: 2, flip: true },
  { x: 0.51, y: 116, k: 0.56, cargo: 0, flip: true },
  { x: 0.09, y: 82, k: 0.46, cargo: 2, flip: false },
];
