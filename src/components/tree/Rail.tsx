import type { Track } from "../../lib/track";
import { projectColor } from "../../lib/projectColor";

/** From one line to the branch beside it; the names are indented by the same step. */
const STEP = 18;
/** The middle of the project's own line. Its tasks stand on it, so depth 0 and 1 share it. */
const at = (depth: number) => 10 + STEP * Math.max(0, depth - 1);

/**
 * One row's piece of the line: the project is where it starts, a task is a station, a group sends off a branch.
 * A tick is a finished station, a broken ring a blocked one, and the wide ring is the task to do next. For the
 * skin that shows it; the row says the same in words.
 */
export function Rail({ track, depth, opens, state, next, color }: { track: Track; depth: number; /** has rows below it that are shown */ opens: boolean; state: "open" | "done" | "blocked"; next: boolean; color: string | null }) {
  const x = at(depth);
  const branch = track.first && depth > 1;
  return (
    <svg className="rail" width={x + 10} style={{ "--way": projectColor(color) } as React.CSSProperties} aria-hidden>
      {track.past.map((d) => (
        <line key={d} x1={at(d)} x2={at(d)} y1="0" y2="100%" />
      ))}
      {branch ? (
        // as high as the way to the station, whatever the height of the row
        <svg x={x - STEP} width={STEP} height="50%" viewBox="0 0 18 17" preserveAspectRatio="none" overflow="visible">
          <path d="M0 0C0 10 18 6 18 17" />
        </svg>
      ) : (
        depth > 0 && <line x1={x} x2={x} y1="0" y2="50%" />
      )}
      {(track.more || opens) && <line x1={x} x2={x} y1="50%" y2="100%" />}
      {depth === 0 ? (
        <circle className="rail-start" cx={x} cy="50%" r={9} />
      ) : state === "done" ? (
        <>
          <circle className="rail-start" cx={x} cy="50%" r={6.5} />
          <svg x={x} y="50%" overflow="visible">
            <path className="rail-tick" d="M-3 0L-.8 2.3 3.1-2.1" />
          </svg>
        </>
      ) : (
        <>
          <circle className="rail-stop" data-state={state} cx={x} cy="50%" r={next ? 8 : 5.5} />
          {next && <circle className="rail-start" cx={x} cy="50%" r={3.5} />}
        </>
      )}
    </svg>
  );
}
