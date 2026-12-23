import { memo, useState } from "react";
import type { Wing } from "../../lib/walk";
import { projectColor } from "../../lib/projectColor";
import { chestSteps } from "../../lib/kyoto";

/** More than this and the chest would be taller than the list has room for. */
const MAX_BLOCKS = 10;

/**
 * A step chest, the kind that is stairs and drawers in one. Every open project is a step and every task in it a
 * drawer, as wide as the task counts and dyed as far as it is done, so the colour in a step covers the percent of the
 * project. A project with many tasks is a step as wide as the chest, at its foot. The framed drawer is the open task, or else the next one. The drawers carry no names and no handles, which
 * looked like a row of eyes: pointing at one lights up its row in the tree under it, and names it above the chest for
 * when that row is out of sight. For the skin that shows it.
 */
export const Chest = memo(function Chest({ wings, to, here, onOpen, onPoint }: { wings: Wing[]; to: string | null; here: boolean; onOpen: (id: string) => void; onPoint: (id: string | null) => void }) {
  const [at, setAt] = useState<string | null>(null);
  const point = (id: string | null) => {
    setAt(id);
    onPoint(id);
  };
  const shown = wings.slice(0, MAX_BLOCKS);
  if (shown.length === 0) return null;
  const more = wings.length - shown.length;
  const { cols, wide, top } = chestSteps(shown.map((w) => w.rooms.length));
  /** the wide steps carry the others */
  const steps = [...shown.filter((_, i) => !wide[i]), ...shown.filter((_, i) => wide[i])];
  const firstWide = shown.length - wide.filter(Boolean).length;
  const framed = shown.some((w) => w.rooms.some((r) => r.id === to));
  const on = shown.find((w) => w.rooms.some((r) => r.id === at));
  const under = on?.rooms.find((r) => r.id === at);
  return (
    <div className="chest" aria-hidden>
      {/* the top step may be a short one, and what stands on the step below it is beside it */}
      <div className="chest-steps" style={{ "--cols": cols, "--top": top } as React.CSSProperties}>
        <div className="chest-top">
          <span className="k-name" lang="ja">
            箪笥
          </span>
          {on && under ? (
            <p className="text-xs">
              <span className="block truncate font-bold">{under.name}</span>
              <span className="block truncate">
                {Math.round(under.done * 100)}% done{under.id !== on.id && `, ${on.name}`}
              </span>
            </p>
          ) : (
            <p className="text-xs">
              Each drawer is one task{framed && `, the framed one is ${here ? "open" : "next"}`}.
              <span className="chest-hint"> Point at one to find it in the list.{more > 0 && ` ${more} more in the list.`}</span>
            </p>
          )}
          <i className="chest-tray" />
          <i className="chest-bonsai" />
          <i className="chest-cat" />
        </div>
        {steps.map((w, i) => (
          <div key={w.id} className="chest-block" data-wide={i >= firstWide} style={{ "--way": projectColor(w.color) } as React.CSSProperties}>
            <p className="chest-name text-xs">
              <span className="truncate" title={w.name}>
                {w.name}
              </span>
              <span className="stat text-xs">{Math.round(w.done * 100)}%</span>
            </p>
            <div className="chest-row">
              {w.rooms.map((r) => (
                <div key={r.id} className="chest-drawer" data-open={r.id === to} style={{ flexGrow: r.share, "--done": r.done } as React.CSSProperties} onClick={() => onOpen(r.id)} onPointerEnter={() => point(r.id)} onPointerLeave={() => point(null)} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});
