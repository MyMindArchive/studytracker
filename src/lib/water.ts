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
 * How high water stands when it covers `share` of an opening. A circle narrows
 * towards the top, so filling it by height would show less colour for the last
 * ten percent than for the one before.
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

export const circleLevel = levels((h) => 2 * Math.sqrt(h * (1 - h)));
