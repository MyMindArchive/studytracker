import type { ReactNode } from "react";

/**
 * What every screen opens with, on one line and from one left edge: its name, what there is to know,
 * and on the right what can be done here. The dashboard has none, because its opening already starts
 * there with a finding of its own, and in two skins the picture runs up into the menu.
 */
export function ViewHeader({ title, finding, hint, children }: { title: string; finding: ReactNode; hint?: string; children?: ReactNode }) {
  return (
    <header className="panel-head view-head">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h1 className="h1 text-2xl">{title}</h1>
        <p className="finding text-sm tabular-nums" title={hint}>
          {finding}
        </p>
      </div>
      {children && <div className="ml-auto flex items-center gap-2">{children}</div>}
    </header>
  );
}
