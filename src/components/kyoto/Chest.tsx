import { memo } from "react";
import type { Wing } from "../../lib/walk";
import { projectColor } from "../../lib/projectColor";

/** More than this and the chest would be taller than the list has room for. */
const MAX_BLOCKS = 10;

/**
 * A step chest, the kind that is stairs and drawers in one. Every open project is a step and every task in it a
 * drawer, as wide as the task counts and dyed as far as it is done, so the colour in a step covers the percent of the
 * project. The open drawer is the open task, or else the next one. For the skin that shows it; the tree under it
 * says the same in words.
 */
export const Chest = memo(function Chest({ wings, to, here, onOpen }: { wings: Wing[]; to: string | null; here: boolean; onOpen: (id: string) => void }) {
  const shown = wings.slice(0, MAX_BLOCKS);
  if (shown.length === 0) return null;
  const more = wings.length - shown.length;
  /** seven and more stand three abreast, so that the chest leaves the list its height */
  const cols = shown.length > 6 ? 3 : 2;
  /** a deadline can sit on the project itself, and then no drawer is the next one */
  const open = shown.some((w) => w.rooms.some((r) => r.id === to));
  return (
    <div className="chest" aria-hidden>
      {/* the top step may be a short one, and what stands on the step below it is beside it */}
      <div className="chest-steps" style={{ "--cols": cols, "--top": (shown.length % cols) + 1 } as React.CSSProperties}>
        <div className="chest-top">
          <span className="k-name" lang="ja">
            箪笥
          </span>
          <p className="text-xs">
            {open ? `Each drawer is one task. The open drawer is ${here ? "the open task" : "your next task"}.` : "Each drawer is one task, coloured as far as it is done."}
            {more > 0 && ` ${more} more in the list.`}
          </p>
          <i className="chest-bonsai" />
          <i className="chest-cat" />
        </div>
        {shown.map((w) => (
          <div key={w.id} className="chest-block" style={{ "--way": projectColor(w.color) } as React.CSSProperties}>
            <p className="chest-name text-xs">
              <span className="truncate" title={w.name}>
                {w.name}
              </span>
              <span className="stat text-xs">{Math.round(w.done * 100)}%</span>
            </p>
            <div className="chest-row">
              {w.rooms.map((r) => (
                <div key={r.id} className="chest-drawer" data-open={r.id === to} style={{ flexGrow: r.share, "--done": r.done } as React.CSSProperties} onClick={() => onOpen(r.id)} title={`${r.name}, ${Math.round(r.done * 100)}%`}>
                  {/* a project without tasks is one drawer, and its name stands above it already */}
                  <span className="chest-label text-xs" data-empty={r.id === w.id}>
                    <span className="block truncate">{r.id === w.id ? "no tasks yet" : r.name}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});
