import type { Settings } from "../types";

export interface CycleBlock {
  kind: "work" | "break" | "longbreak";
  minutes: number;
}

/** The blocks of one cycle in the order the timer runs them (completeBlock in store/timer). After the last round there is no break. */
export function cycleBlocks(c: Settings["cycle_defaults"]): CycleBlock[] {
  const out: CycleBlock[] = [];
  for (let round = 1; round <= c.rounds; round++) {
    out.push({ kind: "work", minutes: c.workMinutes });
    if (round === c.rounds) break;
    const long = c.longBreakEvery > 0 && round % c.longBreakEvery === 0;
    out.push({ kind: long ? "longbreak" : "break", minutes: long ? c.longBreakMinutes : c.breakMinutes });
  }
  return out;
}
