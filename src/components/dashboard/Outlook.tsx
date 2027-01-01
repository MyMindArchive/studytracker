import { useMemo, useState } from "react";
import { useApp } from "../../store/app";
import { wallOf } from "../../lib/paintings";
import { projectMeasures, type Part } from "../../lib/measure";
import { outlookSummary } from "../../lib/outlook";
import type { DayPlan } from "../../lib/forecast";
import type { VelocityRow } from "../../lib/stats";
import { projectColor } from "../../lib/projectColor";
import { fmtDate } from "../../lib/time";
import { DoNext } from "../ui/DoNext";
import { Gallery } from "../ui/Gallery";
import { Street } from "../vietnam/Street";
import { Avenue } from "../kyoto/Avenue";
import { City } from "../kyoto/City";
import { StreetLantern } from "../kyoto/StreetLantern";
import { AVENUES } from "../../lib/kyoto";
import { Seine } from "../ui/Seine";
import { Worn } from "../ui/Worn";

/** More canvases than this would be too small to be pictures, and more rows would push the page away. */
const MAX_SHOWN = 10;
/** Finished projects join the open ones in the street of the Vietnam skin up to this many. */
const FLEET = 7;

/** The top of the dashboard: will the deadlines be met, and what to do next. Takes the projects in byOutlook order. */
export function Outlook({ velocity, short }: { velocity: VelocityRow[]; /** the date that is too full, from the plan of the day */ short: DayPlan["short"] }) {
  const overall = useApp((s) => s.root.pct);
  const nodes = useApp((s) => s.nodes);
  const skin = useApp((s) => s.settings.skin);
  const wall = useMemo(() => wallOf(nodes), [nodes]);
  const [active, setActive] = useState<string | null>(null);
  const { title, detail } = useMemo(() => outlookSummary(velocity, short), [velocity, short]);
  const shown = useMemo(() => velocity.filter((v) => v.status !== "done").slice(0, MAX_SHOWN), [velocity]);
  /** The street has room for finished work too, behind what is still open. */
  const fleet = useMemo(() => [...shown, ...velocity.filter((v) => v.status === "done").slice(0, Math.max(0, FLEET - shown.length))], [shown, velocity]);
  const measures = useMemo(() => projectMeasures(shown), [shown]);
  const works = useMemo(() => measures.map((m, i) => ({ ...m, color: projectColor(shown[i].color) })), [measures, shown]);

  return (
    <section className="card outlook col-span-12" data-many={shown.length > 8} style={{ "--lanes": Math.max(3, shown.length) } as React.CSSProperties}>
      {/* The same numbers as the table, as canvases in the red gallery, boats on the Seine, the bicycles of flower sellers, or the pagoda with an avenue in every row; the skin shows one. */}
      <div className="outlook-stage" role="img" aria-label={shown.map((v) => `${v.name} ${Math.round(v.currentPct)}%`).join(", ") || "No projects yet"}>
        <Worn by="louvre">
          <Gallery works={works} overall={overall / 100} active={active} wall={wall} />
        </Worn>
        <Worn by="paris">
          <Seine lanes={works} overall={overall / 100} label={velocity.length > 0 ? "of all work done" : undefined} active={active} />
        </Worn>
        <Worn by="vietnam">
          <Street fleet={fleet} overall={overall / 100} active={active} />
        </Worn>
        <Worn by="kyoto">
          <City overall={overall / 100} label={measures.length > 0 ? "of all work done" : undefined} />
        </Worn>
      </div>
      <header className="outlook-head">
        <h1 className="outlook-title">{title}</h1>
        <p className="mt-2 max-w-[75ch] text-balance text-sm text-muted">
          {detail}
          {velocity.length > 0 && <span className="outlook-overall"> All work together is {Math.round(overall)}% done.</span>}
        </p>
      </header>
      <div className="outlook-projects">
        {shown.length > 0 && (
          <table className="outlook-table w-full text-sm">
            <thead className="table-head text-left">
              <tr>
                <th className="pb-1 font-normal">Project</th>
                <th className="pb-1 pl-3 text-right font-normal">Now</th>
                <th className="pb-1 pl-3 text-right font-normal" title="How far it gets by the deadline when you study your daily target">
                  By deadline
                </th>
                <th className="pb-1 pl-3 text-right font-normal">Deadline</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((v, i) => (
                <OutlookRow key={v.subjectId} v={v} parts={measures[i].parts} no={wall.get(v.subjectId) ?? 0} dim={active !== null && active !== v.subjectId} onHover={setActive} />
              ))}
            </tbody>
          </table>
        )}
        {shown.length > 0 && (
          <p className="crossing-key text-xs text-muted">
            <span className="crossing-key-done">done</span>
            <span className="crossing-key-steps">where you get by the deadline</span>
            <span className="crossing-key-sea">still missing by then</span>
          </p>
        )}
      </div>
      <div className="outlook-next">
        {skin === "kyoto" ? <StreetLantern /> : <DoNext />}
      </div>
    </section>
  );
}

/** What is done and, paler, how far it gets by the deadline, on a track of one length for every row. For the skin that shows it; the row says the same in numbers. */
function PaceBar({ parts, color }: { parts: Part[]; color: string }) {
  const now = parts.find((p) => !p.soft)?.to ?? 0;
  const lands = parts.at(-1)?.to ?? 0;
  return (
    <span className="pace-bar" style={{ "--now": now, "--lands": lands, "--way": color } as React.CSSProperties} aria-hidden>
      <i className="pace-bar-soft" />
      <i className="pace-bar-done" />
    </span>
  );
}

function OutlookRow({ v, parts, no, dim, onHover }: { v: VelocityRow; parts: Part[]; /** which avenue is its own */ no: number; dim: boolean; onHover: (id: string | null) => void }) {
  const o = v.outlook && !v.outlook.inherited ? v.outlook : null;
  return (
    <tr className="outlook-row tabular-nums" data-dim={dim} onPointerEnter={() => onHover(v.subjectId)} onPointerLeave={() => onHover(null)}>
      <td className="max-w-0 py-1.5" style={{ width: "50%" }}>
        <span className="flex items-center gap-3">
          <span className="dot h-3 w-3" style={{ background: projectColor(v.color) }} />
          <span className="avenue-sign" style={{ background: projectColor(v.color) }} lang="ja" aria-hidden>
            {AVENUES[no].kanji}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-medium" title={v.name}>
              {v.name}
            </span>
            <span className="avenue-name text-xs text-muted">{AVENUES[no].name} avenue</span>
            {/* a phone has no column for it */}
            {o && (
              <span className="phone-date text-xs text-muted">
                {o.verdict === "overdue" ? "was due" : "due"} {fmtDate(o.date, { month: "short", day: "numeric" })}
              </span>
            )}
          </span>
        </span>
        <PaceBar parts={parts} color={projectColor(v.color)} />
        <Worn by="kyoto">
          <Avenue parts={parts} no={no} color={projectColor(v.color)} />
        </Worn>
      </td>
      <td className="py-1.5 pl-3 text-right">{Math.round(v.currentPct)}%</td>
      <td className={`py-1.5 pl-3 text-right ${!o ? "text-muted" : o.verdict === "on-track" ? "text-ok" : o.verdict === "tight" ? "text-warn" : "text-danger"}`}>
        {o ? o.verdict === "overdue" ? <span className="text-overdue">past due</span> : `${Math.round(o.projectedPct)}%` : "–"}
      </td>
      <td className="whitespace-nowrap py-1.5 pl-3 text-right text-muted">{o ? fmtDate(o.date, { month: "short", day: "numeric" }) : "none"}</td>
    </tr>
  );
}
