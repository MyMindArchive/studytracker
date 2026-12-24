import { plant } from "../../lib/vietnam";
import { cn } from "../../lib/cn";

/**
 * The lotus of a project: the further the work is, the higher it stands and the wider it opens. The thread was laid
 * beforehand without its colour (art/vietnam), so any colour of a project can lie under it.
 */
export function Lotus({ no, of, share, guest, color, className }: { no: number; of: number; share: number; guest?: "carp" | "dragon" | null; color: string; className?: string }) {
  const { x, y, k, stage, flip } = plant(share, no, of);
  return (
    <span className={cn("lotus", className)} data-stage={stage} style={{ "--way": color, "--y": y.toFixed(1), "--k": k.toFixed(2), left: `${(x * 100).toFixed(2)}%` } as React.CSSProperties}>
      {guest && <i className={`lotus-${guest}`} data-side={x > 0.85 ? "left" : "right"} />}
      <i className="lotus-stem" />
      <i className="lotus-bloom" data-flip={flip} />
    </span>
  );
}
