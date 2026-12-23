/**
 * Where the lines run beside a row of the tree, when a project is drawn as a line of the Métro and its tasks as
 * the stations on it. Tasks right under a project stand on its own line, and every group sends off a branch.
 */
export interface Track {
  /** first below its parent: for a task in a group this is where the branch arrives */
  first: boolean;
  /** another row with the same parent comes further down */
  more: boolean;
  /** depths above this one whose line passes by, because a sibling of an ancestor comes further down */
  past: number[];
}

/** One track per row, from nothing but the depths of the rows as they are listed. */
export function tracksOf(depths: number[]): Track[] {
  const out: Track[] = new Array(depths.length);
  /** depths that turn up again further down, before the group they are in is over */
  let below: number[] = [];
  for (let i = depths.length - 1; i >= 0; i--) {
    const d = depths[i];
    out[i] = { first: d > 0 && depths[i - 1] < d, more: d > 0 && below.includes(d), past: below.filter((k) => k > 0 && k < d) };
    below = [...below.filter((k) => k < d), d];
  }
  return out;
}
