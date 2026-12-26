import type { CSSProperties } from "react";
import { BICYCLES, FLOWERS, LOAD, opened, petals, RINGS } from "../../lib/vietnam";
import { cn } from "../../lib/cn";
import { useDark } from "../../lib/useDark";
import { Steps } from "./Steps";

/**
 * A project: by day the bicycle of a flower seller with a bunch for each 10%, and room for the rest, by night a boat in a ring of forty
 * lilies. They have the colour of the project. The flowers were drawn without it, so any colour can lie under them.
 */
export function Seller({ no, share, color, night, className, style }: { no: number; share: number; color?: string; night?: boolean; className?: string; style?: CSSProperties }) {
  const dark = useDark();
  const own = { "--way": color, "--no": no % BICYCLES, ...style } as CSSProperties;
  if (night ?? dark) {
    const open = opened(share, RINGS.small.m);
    return (
      <span className={cn("v-berth", className)} style={own} aria-hidden>
        {open > 0 && <i className="v-lilies" style={{ "--open": petals("small", open) } as CSSProperties} />}
      </span>
    );
  }
  return (
    <span className={cn("v-bike", className)} style={own} aria-hidden>
      <Steps of="bunch" from={(no % FLOWERS) * LOAD} open={opened(share, LOAD)} />
    </span>
  );
}
