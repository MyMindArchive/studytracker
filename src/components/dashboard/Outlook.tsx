import { useMemo, useState } from "react";
import { Play } from "lucide-react";
import { useApp } from "../../store/app";
import { useTimer } from "../../store/timer";
import { projectMeasures } from "../../lib/measure";
import { upNext } from "../../lib/focus";
import { outlookSummary } from "../../lib/outlook";
import type { VelocityRow } from "../../lib/stats";
import { relativeDue } from "../../lib/time";
import { Arch } from "../ui/Arch";
import { Disc } from "../ui/Disc";
import { Pyramid } from "../ui/Pyramid";
import { Tower } from "../ui/Tower";

/** More rings than this would be too thin to read as rings. */
const MAX_SHOWN = 8;

/** The top of the dashboard: will the deadlines be met, and what to do next. Takes the projects in byOutlook order. */
export function Outlook({ velocity }: { velocity: VelocityRow[] }) {
  const nodes = useApp((s) => s.nodes);
  const rollup = useApp((s) => s.rollup);
  const overall = useApp((s) => s.root.pct);
  const dailyTargetHours = useApp((s) => s.settings.daily_target_hours);
  const [active, setActive] = useState<string | null>(null);
  const { title, detail } = useMemo(() => outlookSummary(velocity), [velocity]);
  const shown = useMemo(() => velocity.filter((v) => v.status !== "done").slice(0, MAX_SHOWN), [velocity]);
  const measures = useMemo(() => projectMeasures(shown), [shown]);
  const next = useMemo(() => upNext({ nodes, rollup, dailyTargetHours, today: new Date() }, 3), [nodes, rollup, dailyTargetHours]);

  return (
    <section className="card outlook col-span-12">
      {/* The same numbers as the table, as a disc, a court of pyramids and a bridge by the tower; the skin shows one. */}
      <div className="outlook-stage" role="img" aria-label={shown.map((v) => `${v.name} ${Math.round(v.currentPct)}%`).join(", ") || "No projects yet"}>
        <div className="outlook-disc">
          <Disc rings={measures.length > 0 ? measures : undefined} active={active} />
          {measures.length > 0 && (
            <p className="disc-number">
              <span className="stat text-4xl">{Math.round(overall)}%</span>
              <span className="text-xs text-muted">of all work done</span>
            </p>
          )}
        </div>
        <div className="outlook-court">
          {measures.length === 0 && <Pyramid parts={[]} className="col-span-full w-full" />}
          {measures.map((m, i) => (
            <figure key={m.key} className="outlook-row min-w-0 first:col-span-full" data-dim={active !== null && active !== m.key}>
              <Pyramid parts={m.parts} className="w-full" />
              <figcaption className="mt-1.5 text-xs">
                <span className="block truncate">{m.title}</span>
                <span className="font-medium tabular-nums">{Math.round(shown[i].currentPct)}%</span>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="bridge outlook-bridge">
          {(measures.length > 0 ? measures : [{ key: "none", title: "", parts: [] }]).map((m, i) => (
            <figure key={m.key} className="span" data-dim={active !== null && active !== m.key}>
              <Arch parts={m.parts} reflection />
              {m.title && (
                <figcaption>
                  <span className="block truncate text-sm">{m.title}</span>
                  <span className="stat text-2xl">{Math.round(shown[i].currentPct)}%</span>
                </figcaption>
              )}
            </figure>
          ))}
          {/* the arches are the projects, the tower is all of them together */}
          <div className="quay" style={{ "--share": overall / 100 } as React.CSSProperties}>
            <Tower share={overall / 100} className="tower" />
            <Tower share={overall / 100} className="tower tower-mirror" />
            {measures.length > 0 && (
              <p className="tower-level">
                <span className="stat text-4xl">{Math.round(overall)}%</span>
                <span className="text-xs">of all work done</span>
              </p>
            )}
          </div>
        </div>
      </div>
      <header className="outlook-head">
        <h2 className="outlook-title">{title}</h2>
        <p className="mt-2 max-w-[60ch] text-balance text-sm text-muted">{detail}</p>
      </header>
      <div className="outlook-projects">
        {shown.length > 0 && (
          <table className="w-full text-sm">
            <thead className="table-head text-left">
              <tr>
                <th className="pb-1 font-normal">Project</th>
                <th className="pb-1 pl-3 text-right font-normal">Now</th>
                <th className="pb-1 pl-3 text-right font-normal" title="Where your recent pace takes it by the deadline">
                  By deadline
                </th>
                <th className="pb-1 pl-3 text-right font-normal">Deadline</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((v) => (
                <OutlookRow key={v.subjectId} v={v} dim={active !== null && active !== v.subjectId} onHover={setActive} />
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="outlook-next">
        <h3 className="section-title">Do next</h3>
        {next.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Nothing is marked. Give a task a priority or a deadline and it shows up here.</p>
        ) : (
          <ul className="mt-1 flex flex-col">
            {next.map((i) => {
              const due = i.deadline ? relativeDue(i.deadline) : null;
              return (
                <li key={i.node.id} className="flex items-center gap-3 border-t border-app py-2 first:border-t-0">
                  <span className="dot h-3 w-3" style={{ background: i.subject.color ?? "var(--accent)" }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{i.node.name}</span>
                    {i.subject.id !== i.node.id && <span className="block truncate text-xs text-muted">{i.subject.name}</span>}
                  </span>
                  {due && (
                    <span className="due" data-tone={due.tone}>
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
      </div>
    </section>
  );
}

function OutlookRow({ v, dim, onHover }: { v: VelocityRow; dim: boolean; onHover: (id: string | null) => void }) {
  const o = v.outlook && !v.outlook.inherited ? v.outlook : null;
  return (
    <tr className="outlook-row tabular-nums" data-dim={dim} onPointerEnter={() => onHover(v.subjectId)} onPointerLeave={() => onHover(null)}>
      <td className="max-w-0 py-1.5" style={{ width: "50%" }}>
        <span className="flex items-center gap-3">
          <span className="dot h-3 w-3" style={{ background: v.color ?? "var(--accent)" }} />
          <span className="truncate font-medium">{v.name}</span>
        </span>
      </td>
      <td className="py-1.5 pl-3 text-right">{Math.round(v.currentPct)}%</td>
      <td className={`py-1.5 pl-3 text-right ${!o ? "text-muted" : o.verdict === "on-track" ? "text-ok" : o.verdict === "tight" ? "text-warn" : "text-danger"}`}>
        {o ? o.verdict === "overdue" ? <span className="text-overdue">past due</span> : `${Math.round(o.projectedPct)}%` : "–"}
      </td>
      <td className="whitespace-nowrap py-1.5 pl-3 text-right text-muted">{o ? o.date.toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "none"}</td>
    </tr>
  );
}
