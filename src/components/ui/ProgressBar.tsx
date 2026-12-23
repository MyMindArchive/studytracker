import { cn } from "../../lib/cn";
import { projectColor } from "../../lib/projectColor";

export function ProgressBar({ pct, color, label, className, height = "h-2" }: { pct: number; /** whose progress it is, for a screen reader */ label: string; color?: string | null; className?: string; height?: string }) {
  const p = Math.max(0, Math.min(100, pct));
  return (
    <div className={cn("progress", height, className)} role="progressbar" aria-label={`Progress of ${label}`} aria-valuenow={Math.round(p)}>
      <div className="progress-fill" style={{ width: `${p}%`, backgroundColor: projectColor(color) }} />
    </div>
  );
}
