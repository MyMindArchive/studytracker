/** Ten rows of triangles hold 1 + 3 + 5 + … + 19 = 100 panes, so one pane is one percent. */
const ROWS = 10;
export const PYRAMID_W = 200;
export const PYRAMID_H = 124;

const U = PYRAMID_W / ROWS / 2;
const V = PYRAMID_H / ROWS;

/** The panes in the order they light up: from the ground, left to right. `tone` varies them like real glass. */
export const PANES: { d: string; tone: number }[] = Array.from({ length: ROWS }, (_, i) => ROWS - 1 - i).flatMap((row) => {
  const top = row * V;
  const left = PYRAMID_W / 2 - (row + 1) * U;
  return Array.from({ length: 2 * row + 1 }, (_, k) => {
    const x = left + k * U;
    const pointsUp = k % 2 === 0;
    const d = pointsUp ? `M${x} ${top + V}L${x + U} ${top}L${x + 2 * U} ${top + V}Z` : `M${x} ${top}L${x + 2 * U} ${top}L${x + U} ${top + V}Z`;
    return { d, tone: (row * 7 + k * 5) % 3 };
  });
});

/**
 * How many canvases hang side by side in the Louvre skin when a narrow window needs a second row. Never one
 * alone in it, never wider than a third of the wall, so that the large one stays the large one; up to ten are shown.
 */
export const courtColumns = (projects: number): number => (projects <= 3 || projects === 6 ? 3 : projects === 5 || projects > 8 ? 5 : 4);

/** The bars: diagonals only, which is what turns the triangles into the pyramid's diamonds. */
export const PYRAMID_LEAD = Array.from({ length: ROWS + 1 }, (_, i) => {
  const x = i * 2 * U;
  return `M${x} ${PYRAMID_H}L${(PYRAMID_W + x) / 2} ${(PYRAMID_H * x) / PYRAMID_W}M${x} ${PYRAMID_H}L${x / 2} ${PYRAMID_H - (PYRAMID_H * x) / PYRAMID_W}`;
}).join("");
