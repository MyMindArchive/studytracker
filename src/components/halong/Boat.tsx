import { CUTS, LARGE, type Mooring } from "../../lib/halong";
import { cn } from "../../lib/cn";

/**
 * A boat of the bay whose sails are dyed from the foot up, as far as the work is done. It is put together from layers
 * that were drawn beforehand (art/halong): the boat with bare sails, the shape of each sail filled with the colour of
 * its project, and the veins and shades of the lacquer over it. `round` dyes it faintly as far as the running round gets.
 */
export function Boat({ no, share, round = 0, color, at, className, large = false }: { /** which of the six drawings */ no?: number; share: number; round?: number; color?: string; /** where it floats; without one it stands in the text */ at?: Mooring; className?: string; large?: boolean }) {
  const cut = (no ?? 0) % CUTS.length;
  const { main, fore } = large ? LARGE : CUTS[cut];
  const dyes = [round > share ? { part: "round", to: round } : null, share > 0 ? { part: "dyed", to: share } : null].filter((d) => d !== null);
  return (
    <span
      className={cn("h-boat", className)}
      data-cut={large ? "large" : cut}
      style={{ "--way": color, "--k": at?.k, left: at && `${(at.x * 100).toFixed(2)}%`, "--y": at?.y } as React.CSSProperties}
      aria-hidden
    >
      <i className="h-boat-water" data-bare={share <= 0} />
      <i className="h-boat-plain" />
      {dyes.map(({ part, to }) => (
        <span key={part} className={`h-boat-${part}`}>
          {fore && <i className="h-boat-fore" style={{ clipPath: fore(to) }} />}
          <i className="h-boat-main" style={{ clipPath: main(to) }} />
        </span>
      ))}
      {share >= 1 && <i className="h-boat-pennant" />}
    </span>
  );
}
