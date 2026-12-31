import { Play } from "lucide-react";
import { useTimer } from "../../store/timer";
import { relativeDue } from "../../lib/time";
import { projectColor } from "../../lib/projectColor";
import { useNext } from "./useNext";

/** The first few tasks of the Focus order, each one click from a running timer. */
export function DoNext({ limit = 3 }: { limit?: number }) {
  const next = useNext(limit);
  return (
    <>
      <h2 className="section-title">Do next</h2>
      {next.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Nothing is marked. Give a task a priority or a deadline and it shows up here.</p>
      ) : (
        <ul className="@container mt-1 flex flex-col">
          {next.map((i) => {
            const due = i.deadline ? relativeDue(i.deadline) : null;
            return (
              <li key={i.node.id} className="flex items-center gap-3 border-t border-app py-2 first:border-t-0">
                <span className="dot h-3 w-3" style={{ background: projectColor(i.subject.color) }} />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm font-medium wrap-anywhere" title={i.node.name}>
                    {i.node.name}
                  </span>
                  {/* in a narrow pane the date goes under the name, which needs the width more */}
                  <span className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted">
                    {i.subject.id !== i.node.id && <span className="truncate">{i.subject.name}</span>}
                    {due && (
                      <span className="due @min-[24rem]:hidden" data-tone={due.tone}>
                        {due.label}
                      </span>
                    )}
                  </span>
                </span>
                {due && (
                  <span className="due hidden @min-[24rem]:inline" data-tone={due.tone}>
                    {due.label}
                  </span>
                )}
                <button className="btn btn-primary btn-sm" onClick={() => useTimer.getState().startFor(i.node.id)} aria-label={`Start the timer on ${i.node.name}`}>
                  <Play size={12} /> Start
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
