import { useMemo, useState } from "react";
import { useApp } from "../../store/app";
import { projectMeasures, type Part } from "../../lib/measure";
import { outlookSummary } from "../../lib/outlook";
import type { VelocityRow } from "../../lib/stats";
import { montLevel } from "../../lib/water";
import { Arch } from "../ui/Arch";
import { Disc } from "../ui/Disc";
import { DoNext } from "../ui/DoNext";
import { Mont } from "../ui/Mont";
import { Pyramid } from "../ui/Pyramid";
import { Tower } from "../ui/Tower";

/** More rings than this would be too thin to read as rings. */
const MAX_SHOWN = 8;

/** The top of the dashboard: will the deadlines be met, and what to do next. Takes the projects in byOutlook order. */
export function Outlook({ velocity }: { velocity: VelocityRow[] }) {
  const overall = useApp((s) => s.root.pct);
  const [active, setActive] = useState<string | null>(null);
  const { title, detail } = useMemo(() => outlookSummary(velocity), [velocity]);
  const shown = useMemo(() => velocity.filter((v) => v.status !== "done").slice(0, MAX_SHOWN), [velocity]);
  const measures = useMemo(() => projectMeasures(shown), [shown]);

  return (
    <section className="card outlook col-span-12">
      {/* The same numbers as the table, as a disc, a court of pyramids, a bridge by the tower, or the Mont with a way across the bay in every row of the table; the skin shows one. */}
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
          {/* the large one is all projects together, so the ones that are compared have the same size */}
          <figure className="court-all col-span-full min-w-0">
            <Pyramid parts={overall > 0 ? [{ from: 0, to: overall / 100, color: "var(--pane-all, var(--accent))" }] : []} className="w-full" />
            {measures.length > 0 && (
              <figcaption className="mt-1.5">
                <span className="stat text-2xl">{Math.round(overall)}%</span> <span className="text-xs">of all work done</span>
              </figcaption>
            )}
          </figure>
          {measures.map((m, i) => (
            <figure key={m.key} className="outlook-row min-w-0" data-dim={active !== null && active !== m.key}>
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
        <div className="outlook-mont" style={{ "--level": montLevel(overall / 100) } as React.CSSProperties}>
          <Mont share={overall / 100} />
          <div className="mont-mirror">
            <Mont share={overall / 100} />
          </div>
          {measures.length > 0 && (
            <p className="mont-share">
              <span className="stat text-4xl">{Math.round(overall)}%</span>
              <span className="text-xs">of all work done</span>
            </p>
          )}
        </div>
      </div>
      <header className="outlook-head">
        <h2 className="outlook-title">{title}</h2>
        <p className="mt-2 max-w-[60ch] text-balance text-sm text-muted">{detail}</p>
      </header>
      <div className="outlook-projects">
        {shown.length > 0 && (
          <table className="outlook-table w-full text-sm">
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
              {shown.map((v, i) => (
                <OutlookRow key={v.subjectId} v={v} parts={measures[i].parts} dim={active !== null && active !== v.subjectId} onHover={setActive} />
              ))}
            </tbody>
          </table>
        )}
        {shown.length > 0 && (
          <p className="crossing-key text-xs text-muted">
            <span className="crossing-key-done">done</span>
            <span className="crossing-key-steps">where your pace gets by the deadline</span>
            <span className="crossing-key-sea">still missing by then</span>
          </p>
        )}
      </div>
      <div className="outlook-next">
        <DoNext />
      </div>
    </section>
  );
}

/**
 * A project's way across the bay, from the shore to the Mont: what is done, the steps its
 * pace still takes by the deadline, and the water where the tide is faster. Every row has
 * the same length, so they compare. For the skin that shows it; the row says the same in numbers.
 */
function Crossing({ parts, tide, color }: { parts: Part[]; tide: boolean; color: string }) {
  const now = parts.find((p) => !p.soft)?.to ?? 0;
  const lands = parts.at(-1)?.to ?? 0;
  return (
    <span className="crossing" data-tide={tide} style={{ "--now": now, "--lands": lands, "--way": color } as React.CSSProperties} aria-hidden>
      <i className="crossing-done" />
      <i className="crossing-steps" />
      <i className="crossing-sea" />
    </span>
  );
}

function OutlookRow({ v, parts, dim, onHover }: { v: VelocityRow; parts: Part[]; dim: boolean; onHover: (id: string | null) => void }) {
  const o = v.outlook && !v.outlook.inherited ? v.outlook : null;
  return (
    <tr className="outlook-row tabular-nums" data-dim={dim} onPointerEnter={() => onHover(v.subjectId)} onPointerLeave={() => onHover(null)}>
      <td className="max-w-0 py-1.5" style={{ width: "50%" }}>
        <span className="flex items-center gap-3">
          <span className="dot h-3 w-3" style={{ background: v.color ?? "var(--accent)" }} />
          <span className="truncate font-medium">{v.name}</span>
        </span>
        <Crossing parts={parts} tide={o !== null} color={v.color ?? "var(--accent)"} />
      </td>
      <td className="py-1.5 pl-3 text-right">{Math.round(v.currentPct)}%</td>
      <td className={`py-1.5 pl-3 text-right ${!o ? "text-muted" : o.verdict === "on-track" ? "text-ok" : o.verdict === "tight" ? "text-warn" : "text-danger"}`}>
        {o ? o.verdict === "overdue" ? <span className="text-overdue">past due</span> : `${Math.round(o.projectedPct)}%` : "–"}
      </td>
      <td className="whitespace-nowrap py-1.5 pl-3 text-right text-muted">{o ? o.date.toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "none"}</td>
    </tr>
  );
}
