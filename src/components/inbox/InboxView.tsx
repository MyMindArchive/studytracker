import { useCallback, useMemo, useState } from "react";
import { CalendarDays, CalendarPlus, List, NotebookPen, Trash2 } from "lucide-react";
import { useApp } from "../../store/app";
import { NodePicker } from "../ui/NodePicker";
import { LogTimeDialog } from "../time/LogTimeDialog";
import { fmtDate, fmtDuration, fmtHours, fromIso } from "../../lib/time";
import { unassignedHours } from "../../lib/stats";
import { cn } from "../../lib/cn";
import { readJson, useRoomFor, writeJson } from "../../lib/resize";
import { EmptyFigure } from "../ui/EmptyFigure";
import { ViewHeader } from "../layout/ViewHeader";
import { Store } from "../walk/Store";
import { Parcels } from "../kyoto/Parcels";
import { Porch } from "../vietnam/Porch";
import { Worn } from "../ui/Worn";
import { Days, DAYS_MIN } from "./Days";

const when = (iso: string) => fmtDate(fromIso(iso), { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

/** Whether the Paris skin shows its list instead of the days; it belongs to the screen, not to the study data. */
const AS_LIST_KEY = "studytracker.inbox_list";

export function InboxView() {
  const sessions = useApp((s) => s.sessions);
  const threshold = useApp((s) => s.settings.unassigned_badge_threshold_hours);
  const assign = useApp((s) => s.assignSessions);
  const updateNote = useApp((s) => s.updateSessionNote);
  const deleteSession = useApp((s) => s.deleteSession);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [target, setTarget] = useState<string | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  /** whose note was asked for on a phone, which shows the field only then or when it holds something */
  const [noting, setNoting] = useState<string | null>(null);
  const paris = useApp((s) => s.settings.skin) === "paris";
  const [ref, roomForDays] = useRoomFor<HTMLDivElement>(DAYS_MIN);
  const [asList, setAsList] = useState(() => readJson(AS_LIST_KEY, false, (v): v is boolean => typeof v === "boolean"));
  const hasDays = paris && roomForDays;

  const unassigned = useMemo(() => sessions.filter((s) => !s.node_id), [sessions]);
  const hours = unassignedHours(sessions);
  // a ticked session can leave the inbox in another way, through its own picker or by undo
  const picked = unassigned.filter((s) => selected.has(s.id)).map((s) => s.id);
  const allSelected = picked.length > 0 && picked.length === unassigned.length;

  const toggle = useCallback(
    (id: string) =>
      setSelected((prev) => {
        const n = new Set(prev);
        if (n.has(id)) n.delete(id);
        else n.add(id);
        return n;
      }),
    [],
  );

  return (
    <div ref={ref} className="flex h-full flex-col">
      <ViewHeader
        title="Inbox"
        finding={
          <span className={cn(hours > threshold && "text-warn")}>
            {unassigned.length} session{unassigned.length === 1 ? "" : "s"}, {fmtHours(hours)} without a task
          </span>
        }
        hint={hours > threshold ? `More than the ${threshold}h set as the badge threshold in Settings` : undefined}
      >
        {hasDays && unassigned.length > 0 && (
          <button
            className="btn btn-ghost"
            onClick={() => {
              setAsList(!asList);
              writeJson(AS_LIST_KEY, !asList);
            }}
            title={asList ? "See each session on its day, beside what else you did" : "Assign several at once, or edit their notes"}
          >
            {asList ? <CalendarDays size={14} /> : <List size={14} />} {asList ? "Show the days" : "Show as a list"}
          </button>
        )}
        <button className="btn" onClick={() => setLogOpen(true)} title="Record hours worked away from the timer">
          <CalendarPlus size={14} /> Log time
        </button>
      </ViewHeader>

      {unassigned.length === 0 ? (
        <div className="inbox-empty flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-sm text-muted">
          <EmptyFigure />
          <Worn by="louvre">
            <Store sessions={unassigned} ticked={selected} onTick={toggle} />
          </Worn>
          <Worn by="kyoto">
            <Parcels sessions={unassigned} ticked={selected} onTick={toggle} />
          </Worn>
          <Worn by="vietnam">
            <Porch sessions={unassigned} ticked={selected} onTick={toggle} />
          </Worn>
          <h2 className="h1 text-2xl text-fg">Nothing left to sort</h2>
          <p>Every logged minute belongs to a task.</p>
        </div>
      ) : hasDays && !asList ? (
        <Days />
      ) : (
        <div className="list-pane flex-1 overflow-y-auto">
          <Worn by="louvre">
            <Store sessions={unassigned} ticked={selected} onTick={toggle} />
          </Worn>
          <Worn by="kyoto">
            <Parcels sessions={unassigned} ticked={selected} onTick={toggle} />
          </Worn>
          <Worn by="vietnam">
            <Porch sessions={unassigned} ticked={selected} onTick={toggle} />
          </Worn>
          {/* no wider than a row can be followed, and with fixed columns: the head changes while rows are ticked */}
          <table data-picked={picked.length > 0} className="inbox-table w-full min-w-[40rem] max-w-[80rem] table-fixed text-sm">
            <colgroup>
              <col className="w-14" />
              <col className="w-44 lg:w-[12.5rem]" />
              <col className="w-28 lg:w-32" />
              <col className="hidden w-20 lg:table-column" />
              <col />
              <col className="w-40 lg:w-48 xl:w-60" />
              <col className="w-12 lg:w-14" />
            </colgroup>
            <thead className="table-head sticky top-0 z-10 bg-panel text-left">
              <tr className="h-11">
                <th className="pl-5 pr-4">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = picked.length > 0 && !allSelected;
                    }}
                    onChange={() => setSelected(allSelected ? new Set() : new Set(unassigned.map((s) => s.id)))}
                    aria-label="Select all"
                  />
                </th>
                {picked.length > 0 ? (
                  <>
                    <th colSpan={5} className="px-2">
                      <span className="flex items-center gap-2">
                        <span className="mr-1 text-sm text-fg">{picked.length} selected</span>
                        <NodePicker value={target} onChange={setTarget} ariaLabel="Assign the selected sessions to" emptyLabel="pick task…" className="input w-64 py-0.5 text-sm" />
                        <button
                          className="btn btn-primary btn-sm"
                          disabled={!target}
                          onClick={async () => {
                            await assign(picked, target);
                            setSelected(new Set());
                          }}
                        >
                          Assign selected
                        </button>
                      </span>
                    </th>
                    {/* stands in for Mode, which a narrow window has no column for */}
                    <th className="hidden lg:table-cell" />
                  </>
                ) : (
                  <>
                    <th className="px-2">Date</th>
                    <th className="px-2">Duration</th>
                    <th className="hidden px-2 lg:table-cell">Mode</th>
                    <th className="px-2">Note</th>
                    <th className="px-2">Assign to</th>
                    <th><span className="sr-only">Delete</span></th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {unassigned.map((s) => (
                <tr key={s.id} data-noting={s.id === noting || !!s.note} className={cn("border-t border-app", selected.has(s.id) && "bg-panel-2")}>
                  <td className="inbox-tick py-1.5 pl-5 pr-4">
                    <input type="checkbox" checked={selected.has(s.id)} onChange={() => toggle(s.id)} aria-label={`Select the session of ${when(s.started_at)}`} />
                  </td>
                  <td className="inbox-date whitespace-nowrap px-2 py-1.5 text-muted">{when(s.started_at)}</td>
                  <td className="inbox-long whitespace-nowrap px-2 py-1.5 tabular-nums">
                    {fmtDuration(s.actual_seconds)}
                    <span className="ml-1 text-xs text-muted">{s.ended_reason === "completed" ? "" : s.ended_reason === "aborted_credited" ? "partial" : "discarded"}</span>
                  </td>
                  <td className="inbox-mode hidden px-2 py-1.5 text-muted lg:table-cell">{s.mode}</td>
                  <td className="inbox-note px-2 py-1.5">
                    <input
                      className="input w-full py-0.5"
                      placeholder="add a note"
                      aria-label={`Note on the session of ${when(s.started_at)}`}
                      key={s.id + (s.note ?? "")}
                      defaultValue={s.note ?? ""}
                      onBlur={(e) => {
                        const v = e.target.value.trim() || null;
                        if (v !== s.note) updateNote(s.id, v);
                      }}
                    />
                  </td>
                  <td className="inbox-assign px-2 py-1.5">
                    <NodePicker value={null} onChange={(id) => id && assign([s.id], id)} ariaLabel={`Assign the session of ${when(s.started_at)} to`} emptyLabel="pick task…" className="input w-full py-0.5" />
                  </td>
                  <td className="inbox-acts px-2 py-1.5">
                    <button className="phone-only btn btn-ghost btn-sm text-muted" title="Add a note" aria-expanded={s.id === noting} onClick={() => setNoting(noting === s.id ? null : s.id)}>
                      <NotebookPen size={16} />
                    </button>
                    <button className="btn btn-ghost btn-sm text-muted" title="Delete session" onClick={() => deleteSession(s.id)}>
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <LogTimeDialog open={logOpen} onOpenChange={setLogOpen} />
    </div>
  );
}
