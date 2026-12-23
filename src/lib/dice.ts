/** The same numbers every time, so that what is scattered by chance does not move between two visits. */
export const dice = (seed: number) => (from: number, to: number) => {
  seed = (seed * 16807) % 2147483647;
  return from + ((to - from) * seed) / 2147483647;
};
