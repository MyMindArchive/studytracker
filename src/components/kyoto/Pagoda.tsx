import { cn } from "../../lib/cn";

/**
 * The pagoda of To-ji, printed in colour from its foot up to the share that is done. Above that only the key block
 * is printed, so it is an outline on bare paper. Height counts here, read against the line. For the Kyoto skin;
 * hidden from screen readers, because whatever shows it says the same in words.
 */
export function Pagoda({ share, line, className }: { share: number; line?: boolean; className?: string }) {
  return (
    <div className={cn("pagoda", className)} style={{ "--share": Math.min(1, Math.max(0, share)) } as React.CSSProperties} aria-hidden>
      <i className="pagoda-plain" />
      <i className="pagoda-done" />
      {line && <i className="pagoda-line" />}
    </div>
  );
}
