/** Heights and widths run from 0 to 1. `width` gives how wide the opening is at a height. */
type Profile = (height: number) => number;

const STEPS = 400;

/** The share of an opening's area below each height, from the ground up. */
function areaBelow(width: Profile): number[] {
  const sums = [0];
  for (let i = 0; i < STEPS; i++) sums.push(sums[i] + width((i + 0.5) / STEPS));
  return sums.map((s) => s / sums[STEPS]);
}

/**
 * How high water stands when it covers `share` of an opening. An arch narrows
 * towards the top, so filling it by height would show less colour for the last
 * ten percent than for the first.
 */
function levels(width: Profile): (share: number) => number {
  const below = areaBelow(width);
  return (share) => {
    if (share <= 0) return 0;
    if (share >= 1) return 1;
    const i = below.findIndex((a) => a >= share);
    return (i - 1 + (share - below[i - 1]) / (below[i] - below[i - 1])) / STEPS;
  };
}

/** Straight sides up to here, then half an ellipse. */
export const SPRING = 0.45;

export const archLevel = levels((h) => (h <= SPRING ? 1 : Math.sqrt(1 - ((h - SPRING) / (1 - SPRING)) ** 2)));
export const circleLevel = levels((h) => 2 * Math.sqrt(h * (1 - h)));

/**
 * Width of the drawing of Mont-Saint-Michel at evenly spaced heights, from the sand to the
 * archangel. Measured off the picture in ui/Mont.tsx: redraw one and the other has to follow.
 */
const MONT = [
  303, 301, 299, 293, 286, 279, 270, 263, 255, 255, 253, 247, 238, 230, 219, 215, 209, 203, 185, 175,
  174, 174, 174, 174, 174, 170, 162, 154, 154, 154, 154, 153, 152, 131, 122, 77, 71, 57, 29, 28,
  30, 29, 24, 16, 10, 8, 7, 7, 6, 5, 5, 4, 4, 3, 3, 2, 1, 4, 5, 5,
  0,
];
/** How far up the Mont the mist has cleared when `share` of its stone shows. */
export const montLevel = levels((h) => {
  const x = h * (MONT.length - 1);
  const i = Math.min(MONT.length - 2, Math.floor(x));
  return MONT[i] + (MONT[i + 1] - MONT[i]) * (x - i);
});
