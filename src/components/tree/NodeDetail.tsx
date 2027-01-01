import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Trash2, Plus, CheckSquare, CalendarPlus } from "lucide-react";
import { useApp } from "../../store/app";
import { useTimer } from "../../store/timer";
import { DoNext } from "../ui/DoNext";
import { Field, InfoTip, NumberInput } from "../ui/Field";
import { ProgressBar } from "../ui/ProgressBar";
import { RangeSlider } from "../ui/RangeSlider";
import { LogTimeDialog } from "../time/LogTimeDialog";
import type { DbNode } from "../../types";
import { PRIORITY_LEVELS, ROLLUP_MODES, SUBJECT_COLORS, type RollupMode } from "../../types";
import { aboutHours, forecastLater, forecastWhy } from "../../lib/forecast";
import { subjectIndex, childrenOf, ROLLUP_HELP, ROLLUP_LABEL } from "../../lib/rollup";
import { creditedSessions, nodeWeeks, type NodeWeek } from "../../lib/stats";
import { dayKey, fmtDate, fmtDuration, fmtHours, fmtKeyShort, fromIso } from "../../lib/time";
import { MOD } from "../../lib/keys";
import { cn } from "../../lib/cn";
import { projectColor } from "../../lib/projectColor";
import { fmtPct, PriorityPicker } from "./TreeRow";

const UNITS = ["hours", "pages", "problems", "chapters"];

const SOURCE_HINT: Record<string, string> = {
  manual: "Logged by hand afterwards. The hours are real, the clock time is whatever was typed.",
  imported: "Came in from a file.",
  unknown: "Written before StudyTracker recorded where a session came from.",
  timer: "Recorded by the countdown.",
};

export function NodeDetail({ onDelete }: { onDelete: (n: DbNode) => void }) {
  const id = useApp((s) => s.selectedNodeId);
  const nodes = useApp((s) => s.nodes);
  const sessions = useApp((s) => s.sessions);
  const history = useApp((s) => s.history);
  const rollup = useApp((s) => s.rollup);
  const patchNode = useApp((s) => s.patchNode);
  /** a priority is a letter in the Paris skin, where it is set as well as where it is shown */
  const letters = useApp((s) => s.settings.skin) === "paris";
  const setPct = useApp((s) => s.setPct);
  const setNodeStatus = useApp((s) => s.setNodeStatus);
  const statusHistory = useApp((s) => s.statusHistory);
  const addChild = useApp((s) => s.addChild);
  const updateSessionNote = useApp((s) => s.updateSessionNote);
  const deleteSession = useApp((s) => s.deleteSession);
  const select = useApp((s) => s.select);
  const checklistAll = useApp((s) => s.checklist);
  const addChecklistItem = useApp((s) => s.addChecklistItem);
  const toggleChecklistItem = useApp((s) => s.toggleChecklistItem);
  const renameChecklistItem = useApp((s) => s.renameChecklistItem);
  const deleteChecklistItem = useApp((s) => s.deleteChecklistItem);
  const [itemDraft, setItemDraft] = useState("");
  const [logOpen, setLogOpen] = useState(false);

  const settingsMode = useApp((s) => s.settings.rollup_mode);
  const children = useMemo(() => (id ? childrenOf(nodes).get(id) ?? [] : []), [nodes, id]);
  const items = useMemo(() => checklistAll.filter((i) => i.node_id === id), [checklistAll, id]);
  const itemsDone = items.filter((i) => i.done).length;
  const fromChecklist = items.length > 0;
  const submitItem = () => {
    if (!node || !itemDraft.trim()) return;
    addChecklistItem(node.id, itemDraft);
    setItemDraft("");
  };
  const node = nodes.find((n) => n.id === id);
  const roll = node ? rollup.get(node.id) : undefined;
  const left = useApp((s) => (id ? s.forecast.get(id) : undefined));
  /** rule the parent uses to combine this node with its siblings */
  const parentMode: RollupMode = (node?.parent_id ? rollup.get(node.parent_id)?.mode : undefined) ?? settingsMode;

  /** whether this node's own children are combined by weight — nothing weight-related is shown otherwise */
  const byWeight = roll?.mode === "weight";
  const subject = node ? subjectIndex(nodes).get(node.id) : undefined;
  const isSubject = node?.parent_id === null;
  const isLeaf = roll?.isLeaf ?? false;

  const descendantIds = useMemo(() => {
    if (!node) return new Set<string>();
    const ids = new Set([node.id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const n of nodes) if (n.parent_id && ids.has(n.parent_id) && !ids.has(n.id)) (ids.add(n.id), (grew = true));
    }
    return ids;
  }, [node, nodes]);

  const nodeSessions = useMemo(
    () => sessions.filter((s) => s.node_id && descendantIds.has(s.node_id)).sort((a, b) => b.started_at.localeCompare(a.started_at)),
    [sessions, descendantIds],
  );

  const weeks = useMemo(
    () => (node ? nodeWeeks(node.id, nodes, nodeSessions, history, settingsMode, new Date()) : []),
    [node, nodes, nodeSessions, history, settingsMode],
  );

  if (!node || !roll) {
    // The app opens on the tree with nothing selected, so this is the first answer to "what now?"
    if (nodes.length > 0) {
      return (
        <div className="p-4">
          <DoNext limit={5} />
          <p className="mt-4 border-t border-app pt-4 text-sm text-muted">Select a project or task to see its details, sessions and history.</p>
        </div>
      );
    }
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-sm text-muted">
        Select a project or task to see its details, sessions and history.
      </div>
    );
  }

  const totalSeconds = creditedSessions(nodeSessions).reduce((a, s) => a + s.actual_seconds, 0);
  const color = subject?.color ?? null;
  // The transition that put this node into its current status, for "blocked since".
  const lastStatusChange = statusHistory.filter((h) => h.node_id === node.id).sort((a, b) => a.changed_at.localeCompare(b.changed_at)).at(-1);
  const blockedSince = node.status === "blocked" && lastStatusChange ? fromIso(lastStatusChange.changed_at) : null;
  const blockedNote = node.status === "blocked" ? lastStatusChange?.note ?? null : null;

  const startTimer = () => useTimer.getState().startFor(node.id);

  return (
    <div className="flex flex-col gap-4 p-4">
      <div key={`head-${node.id}`}>
        <div className="flex items-start gap-3">
          {isSubject && <span className="dot mt-2.5 h-3 w-3" style={{ background: projectColor(color) }} />}
          <NameField name={node.name} onSave={(name) => patchNode(node.id, { name })} />
        </div>
        <Status
          status={node.status === "blocked" ? "Blocked" : roll.status}
          kind={isLeaf && !isSubject ? subject?.name ?? "Task" : `${isSubject ? "Project" : "Group"}, ${roll.leafCount} task${roll.leafCount === 1 ? "" : "s"}`}
          blockedSince={blockedSince}
          reason={blockedNote}
          onBlock={(reason) => setNodeStatus(node.id, "blocked", reason)}
          onUnblock={() => setNodeStatus(node.id, null)}
        />
      </div>

      <div className="card">
        <div className="flex items-baseline justify-between">
          <span className="stat text-2xl">{fmtPct(roll.pct)}</span>
          <span className="text-xs text-muted">
            {roll.estTotal > 0 && `${fmtEff(roll.estTotal - roll.leftTotal)} / ${fmtEff(roll.estTotal)} ${subject?.unit ?? "hours"}`}
          </span>
        </div>
        {/* A typed leaf's slider already draws the bar, so it replaces it rather than sitting under it. */}
        {!(isLeaf && !fromChecklist) && <ProgressBar pct={roll.pct} color={color} label={node.name} className="mt-2" />}
        {isLeaf && !fromChecklist && (
          <div className="mt-2 flex items-center gap-3">
            <RangeSlider value={Math.round(node.pct_complete)} onCommit={(v) => setPct(node.id, v)} className="range-thumb flex-1" color={color} ariaLabel="Percent complete" />
            <NumberInput value={Math.round(node.pct_complete)} min={0} max={100} step={1} className="input w-20 text-right" onChange={(v) => setPct(node.id, Math.max(0, Math.min(100, v ?? 0)))} />
            <span className="text-sm text-muted">%</span>
          </div>
        )}
        {isLeaf && fromChecklist && (
          <p className="mt-2 flex items-center gap-1 text-xs text-muted">
            <CheckSquare size={12} /> Set by the checklist: {itemsDone} of {items.length} done
            <InfoTip text="Remove all checklist items to type a percent again." />
          </p>
        )}
        {!isLeaf && (
          <p className="mt-2 flex items-center gap-1 text-xs text-muted">
            <span className="font-medium text-fg">{ROLLUP_LABEL[roll.mode]}</span>
            {node.rollup_mode ? "" : " (inherited)"}
            <InfoTip text={ROLLUP_HELP[roll.mode]} />
          </p>
        )}
        {left && roll.pct < 100 && (
          <p className="mt-2 flex items-center gap-1 text-xs text-muted">
            {left.hoursLeft === null ? "No forecast yet" : `${left.unknown > 0 ? "At least" : "About"} ${aboutHours(left.hoursLeft)} left${left.later > 0 ? `, and ${aboutHours(left.later)} that may turn up` : ""}`}
            <InfoTip
              text={
                isLeaf || left.hoursLeft === null
                  ? forecastWhy(left)
                  : `The forecasts of its open tasks added up.${left.unknown > 0 ? ` ${left.unknown} of them ${left.unknown === 1 ? "has" : "have"} none yet.` : ""}${isSubject ? ` ${forecastLater(left.later, left.laterFrom)}` : ""}`
              }
            />
          </p>
        )}
      </div>

      <div className="flex gap-2">
        <button className="btn btn-primary flex-1" onClick={startTimer}>
          <Play size={14} /> Start timer
        </button>
        <button className="btn" onClick={() => addChild(node.id)} title="Add a task inside this one">
          <Plus size={14} /> Child
        </button>
        <button className="btn btn-danger" onClick={() => onDelete(node)} title="Delete">
          <Trash2 size={14} />
        </button>
      </div>

      <div className="card grid grid-cols-2 gap-x-4">
        {isLeaf && (
          <Field label="Estimate" hint={subject?.unit ?? "hours"} help={parentMode === "effort" && node.est_effort === null ? "Progress goes by the estimates here: without one this task does not count towards the percent." : "Optional. Without one the forecast goes by how long your finished tasks took."}>
            <NumberInput value={node.est_effort} allowNull min={0} className="input w-full" onChange={(v) => patchNode(node.id, { est_effort: v })} />
          </Field>
        )}
        <Field label="Deadline" help="Shown in the Due column and used for sorting.">
          <input type="date" className="input w-full" value={node.deadline ?? ""} onChange={(e) => patchNode(node.id, { deadline: e.target.value || null })} />
        </Field>
        {isSubject && (
          <Field label="Weekly target" hint="hours">
            <NumberInput value={node.weekly_target_hours} allowNull min={0} className="input w-full" onChange={(v) => patchNode(node.id, { weekly_target_hours: v })} />
          </Field>
        )}
        <Field label="Planned start" help="The dashboard flags it if this day passes while it is still at 0 %.">
          <input type="date" className="input w-full" value={node.planned_start ?? ""} onChange={(e) => patchNode(node.id, { planned_start: e.target.value || null })} />
        </Field>
        <Field label="Priority" group={letters} help={isLeaf ? "How much this matters. Sort the tree by priority to bring it up." : "Set one here, or leave it to the tasks below: the highest open one shows on this row."}>
          {letters ? (
            <PriorityPicker rank={node.priority} onPick={(priority) => patchNode(node.id, { priority })} />
          ) : (
            <select
              className="input w-full"
              value={node.priority ?? ""}
              onChange={(e) => patchNode(node.id, { priority: e.target.value === "" ? null : Number(e.target.value) })}
            >
              <option value="">None</option>
              {[...PRIORITY_LEVELS].reverse().map((lvl) => (
                <option key={lvl.id} value={lvl.rank}>
                  {lvl.label}
                </option>
              ))}
            </select>
          )}
        </Field>
        {!isSubject && parentMode === "weight" && (
          <Field label="Weight" help="Share among siblings: 2 counts twice, 0 leaves it out.">
            <NumberInput value={node.weight ?? 1} min={0} step={0.5} className="input w-full" onChange={(v) => patchNode(node.id, { weight: Math.max(0, v ?? 1) })} />
          </Field>
        )}
        {(isSubject || !isLeaf) && (
          <details className="explainer col-span-2 mt-1" key={node.id}>
            <summary className="text-xs text-muted">{isSubject ? (isLeaf ? "Unit and color" : "Unit, progress rule and color") : "Progress rule"}</summary>
            <div className="grid grid-cols-2 gap-x-4">
            {!isLeaf && (
              <Field label="Progress rule" help="How the children's percents combine into this one." className="col-span-2">
                <select
                  className="input w-full"
                  value={node.rollup_mode ?? ""}
                  onChange={(e) => patchNode(node.id, { rollup_mode: (e.target.value || null) as RollupMode | null })}
                >
                  <option value="">Inherit ({ROLLUP_LABEL[parentMode]})</option>
                  {ROLLUP_MODES.map((m) => (
                    <option key={m} value={m}>
                      {ROLLUP_LABEL[m]}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            {isSubject && (
              <>
                <Field label="Unit">
                  <input
                    className="input w-full"
                    list="unit-options"
                    key={node.id + (node.unit ?? "")}
                    defaultValue={node.unit ?? "hours"}
                    onBlur={(e) => {
                      const v = e.target.value.trim() || "hours";
                      if (v !== node.unit) patchNode(node.id, { unit: v });
                    }}
                  />
                  <datalist id="unit-options">
                    {UNITS.map((u) => (
                      <option key={u} value={u} />
                    ))}
                  </datalist>
                </Field>
                <Field label="Hours per unit" help="Converts this project's unit into hours so it can be compared with the others.">
                  <NumberInput value={node.hours_per_unit} allowNull min={0} className="input w-full" placeholder={(node.unit ?? "hours") === "hours" ? "1" : "–"} onChange={(v) => patchNode(node.id, { hours_per_unit: v })} />
                </Field>
                <Field label="Color" group>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {SUBJECT_COLORS.map((c) => (
                      <button
                        key={c}
                        className={cn("dot h-5 w-5 border-2", node.color === c ? "border-fg" : "border-transparent")}
                        style={{ background: projectColor(c) }}
                        onClick={() => patchNode(node.id, { color: c })}
                        aria-label={`Color ${c}`}
                      />
                    ))}
                  </div>
                </Field>
              </>
            )}
            </div>
          </details>
        )}
      </div>

      {isLeaf && (
        <div className="card">
          <div className="mb-2 flex items-baseline justify-between">
            <span className="flex items-center gap-1">
              <span className="section-title">Checklist</span>
              <InfoTip text="Optional. Items count equally: ticking 2 of 3 sets this task to 67 %." />
            </span>
            {items.length > 0 && <span className="text-xs text-muted">{itemsDone} / {items.length}</span>}
          </div>
          {items.length > 0 && (
            <ul className="flex flex-col">
              {items.map((it) => (
                <li key={it.id} className="group flex items-center gap-2 py-0.5">
                  <input type="checkbox" className="h-4 w-4 shrink-0" checked={it.done} onChange={() => toggleChecklistItem(it.id)} aria-label={it.label} />
                  <input
                    className={cn("input min-w-0 flex-1 border-transparent bg-transparent py-0.5", it.done && "text-muted line-through")}
                    key={it.id + it.label}
                    defaultValue={it.label}
                    onBlur={(e) => {
                      const v = e.target.value.trim();
                      if (v && v !== it.label) renameChecklistItem(it.id, v);
                    }}
                    onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                  />
                  <button className="btn btn-ghost btn-sm text-muted opacity-0 group-hover:opacity-100 focus:opacity-100" title="Remove item" onClick={() => deleteChecklistItem(it.id)}>
                    <Trash2 size={12} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              submitItem();
            }}
          >
            <input
              className="input min-w-0 flex-1"
              placeholder={items.length ? "Add another item…" : "Add an item, then Enter"}
              value={itemDraft}
              onChange={(e) => setItemDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  submitItem();
                }
              }}
            />
            <button type="submit" className="btn btn-sm" disabled={!itemDraft.trim()} title="Add item">
              <Plus size={12} /> Add
            </button>
          </form>
        </div>
      )}

      {!isLeaf && (
        <div className="card">
          <div className="mb-2 flex items-baseline justify-between">
            <span className="section-title">Children</span>
            <span className="flex items-center gap-1 text-xs text-muted">
              {ROLLUP_LABEL[roll.mode]}
              <InfoTip
                text={byWeight ? "A child with weight 2 counts twice; 0 leaves it out." : `Every child counts the same. Switch the progress rule to ${ROLLUP_LABEL.weight} to give them individual shares.`}
              />
            </span>
          </div>
          <div className={cn("table-head grid gap-2 pb-1", byWeight ? "grid-cols-[1fr_52px_64px]" : "grid-cols-[1fr_52px]")}>
            <span>Task</span>
            <span className="text-right">%</span>
            {byWeight && <span className="text-right">Weight</span>}
          </div>
          <ul className="flex flex-col gap-1">
            {children.map((c) => {
              const cr = rollup.get(c.id);
              return (
                <li key={c.id} className={cn("grid items-center gap-2 text-sm", byWeight ? "grid-cols-[1fr_52px_64px]" : "grid-cols-[1fr_52px]")}>
                  <button className="truncate text-left hover:underline" title={c.name} onClick={() => select(c.id)}>
                    {c.name}
                  </button>
                  <span className="text-right text-xs tabular-nums text-muted">{(cr?.pct ?? 0).toFixed(0)}%</span>
                  {byWeight && (
                    <NumberInput
                      value={c.weight ?? 1}
                      min={0}
                      step={0.5}
                      className="input w-full py-0.5 text-right"
                      onChange={(v) => patchNode(c.id, { weight: Math.max(0, v ?? 1) })}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <NoteCard key={node.id} node={node} onSave={(note) => patchNode(node.id, { note })} />

      <div className="card">
        <div className="section-title mb-2">Last {weeks.length} weeks</div>
        <Weeks weeks={weeks} color={projectColor(color)} />
      </div>

      <div className="card">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="section-title">
            Sessions{" "}
            {nodeSessions.length > 0 && (
              <span className="finding">
                {nodeSessions.length}, {fmtHours(totalSeconds / 3600)}
              </span>
            )}
          </span>
          <button className="btn btn-sm" onClick={() => setLogOpen(true)} title="Record hours worked away from the timer">
            <CalendarPlus size={12} /> Log time
          </button>
        </div>
        {nodeSessions.length === 0 ? (
          <div className="text-xs text-muted">No sessions yet. Already put hours into this? Use Log time.</div>
        ) : (
          <ul className="flex max-h-72 flex-col divide-y divide-[var(--border)] overflow-y-auto text-sm">
            {nodeSessions.slice(0, 100).map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-1.5">
                <div className="w-28 shrink-0 text-xs text-muted">{fmtDate(fromIso(s.started_at), { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</div>
                <div className="w-16 shrink-0 tabular-nums">{fmtDuration(s.actual_seconds)}</div>
                {s.ended_reason !== "completed" && (
                  <span className={cn("shrink-0 text-xs", s.ended_reason === "aborted_credited" ? "text-warn" : "text-muted")}>{s.ended_reason === "aborted_credited" ? "partial" : "discarded"}</span>
                )}
                {s.source !== "timer" && (
                  <span className="shrink-0 text-xs text-muted" title={SOURCE_HINT[s.source]}>
                    {s.source === "manual" ? "typed" : s.source === "imported" ? "imported" : "\u2014"}
                  </span>
                )}
                {/* On a line of its own: squeezed in beside the rest, the name and the note were 40px wide. */}
                <div className="order-last flex w-full items-center gap-2 text-xs">
                  {s.node_id !== node.id && <span className="max-w-[70%] truncate text-muted">{nodes.find((n) => n.id === s.node_id)?.name}</span>}
                  <input
                    className={cn("input input-quiet min-w-0 flex-1 py-0.5 text-xs", s.node_id === node.id && "-ml-2")}
                    placeholder="Add a note"
                    aria-label="Session note"
                    key={s.id + (s.note ?? "")}
                    defaultValue={s.note ?? ""}
                    onBlur={(e) => {
                      const v = e.target.value.trim() || null;
                      if (v !== s.note) updateSessionNote(s.id, v);
                    }}
                  />
                </div>
                <button className="btn btn-ghost btn-sm ml-auto text-muted" title="Delete session" aria-label="Delete session" onClick={() => deleteSession(s.id)}>
                  <Trash2 size={12} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <LogTimeDialog open={logOpen} onOpenChange={setLogOpen} nodeId={node.id} />
    </div>
  );
}

function fmtEff(n: number) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function StatusPill({ status }: { status: string }) {
  const cls = status === "Done" ? "text-ok" : status === "In progress" ? "text-accent" : "text-muted";
  return <span className={cn("pill", cls)}>{status}</span>;
}

/** The name, edited in place. It wraps instead of being cut, and Enter saves it. */
function NameField({ name, onSave }: { name: string; onSave: (name: string) => void }) {
  const [draft, setDraft] = useState(name);
  useEffect(() => setDraft(name), [name]);
  return (
    <div className="grow-text h1 min-w-0 flex-1 text-2xl" data-value={draft}>
      <textarea
        className="input input-quiet"
        rows={1}
        aria-label="Name"
        value={draft}
        onChange={(e) => setDraft(e.target.value.replace(/\n/g, " "))}
        onBlur={() => {
          const v = draft.trim();
          if (v && v !== name) onSave(v);
          else setDraft(name);
        }}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          e.currentTarget.blur();
        }}
      />
    </div>
  );
}

/** What this is and how it stands. Blocking it is said here, beside the status it changes. */
function Status({ status, kind, blockedSince, reason, onBlock, onUnblock }: { status: string; kind: string; blockedSince: Date | null; reason: string | null; onBlock: (reason: string | null) => void; onUnblock: () => void }) {
  const [asking, setAsking] = useState(false);
  const [draft, setDraft] = useState("");
  const blocked = status === "Blocked";
  return (
    <>
      <div className="mt-1 flex items-center gap-2 text-xs text-muted">
        <StatusPill status={status} />
        <span className="min-w-0 flex-1 truncate" title={kind}>
          {kind}
        </span>
        {blocked ? (
          <button className="btn btn-sm" onClick={onUnblock}>
            Unblock
          </button>
        ) : (
          <button
            className="btn btn-ghost btn-sm -mr-2 text-muted"
            aria-expanded={asking}
            title="For work that waits on something outside your hands: a book, a reply, a grade. It is kept apart from work that went quiet, and the time it waits is recorded."
            onClick={() => setAsking(!asking)}
          >
            Blocked?
          </button>
        )}
      </div>
      {blocked && blockedSince && (
        <p className="mt-2 text-xs text-warn">
          Since {fmtKeyShort(dayKey(blockedSince))}
          {reason && `: ${reason}`}
        </p>
      )}
      {!blocked && asking && (
        <form
          className="mt-2 flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            onBlock(draft.trim() || null);
            setAsking(false);
            setDraft("");
          }}
        >
          <input className="input min-w-0 flex-1 text-xs" autoFocus aria-label="What is it waiting on?" placeholder="waiting on what? (optional)" value={draft} onChange={(e) => setDraft(e.target.value)} />
          <button type="submit" className="btn btn-sm">
            Mark blocked
          </button>
        </form>
      )}
    </>
  );
}

/** Hours above and percent below on the same weeks, so that one can be read against the other. */
function Weeks({ weeks, color }: { weeks: NodeWeek[]; color: string }) {
  const max = Math.max(1, ...weeks.map((w) => w.hours));
  const total = weeks.reduce((a, w) => a + w.hours, 0);
  const known = weeks.flatMap((w, i) => (w.pct === null ? [] : [{ x: i + 0.5, pct: w.pct }]));
  const from = known[0];
  const to = known.at(-1);
  const moved = from && to && from.pct !== to.pct;
  if (total === 0 && !moved) return <p className="text-xs text-muted">No hours logged and the percent did not change.</p>;
  const line = known.map((k, i) => `${i === 0 ? "M" : "L"}${k.x} ${100 - k.pct}`).join("");
  return (
    <div className="flex flex-col gap-1 text-xs text-muted">
      <p>{fmtHours(total)} logged</p>
      <div className="flex h-12 items-end border-b border-app" aria-hidden>
        {weeks.map((w) => (
          <span key={w.week} className="flex h-full flex-1 items-end px-0.5" title={`Week of ${fmtKeyShort(w.week)}: ${fmtHours(w.hours)}`}>
            <span className="w-full" style={{ height: `${(w.hours / max) * 100}%`, background: color }} />
          </span>
        ))}
      </div>
      {from && to && (
        <>
          <p className="mt-2">{moved ? `${Math.round(from.pct)}% to ${Math.round(to.pct)}% done` : `${Math.round(to.pct)}% done throughout`}</p>
          <svg className="h-10 w-full border-y border-app" viewBox={`0 0 ${weeks.length} 100`} preserveAspectRatio="none" aria-hidden>
            <path d={`${line}L${to.x} 100L${from.x} 100Z`} style={{ fill: color }} opacity={0.2} />
            <path d={line} fill="none" style={{ stroke: color }} strokeWidth={2} vectorEffect="non-scaling-stroke" />
          </svg>
        </>
      )}
      <div className="flex" aria-hidden>
        {weeks.map((w, i) => (
          // every second week, counted back from this one, so the dates never touch
          <span key={w.week} className="flex h-4 min-w-0 flex-1 justify-center whitespace-nowrap">
            {(weeks.length - 1 - i) % 2 === 0 ? fmtKeyShort(w.week) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Free text kept with the node. Saved when you leave the box rather than per
 * keystroke, so a paragraph is one write, not hundreds.
 * Keyed by node id, so switching rows starts from that row's own note.
 */
function NoteCard({ node, onSave }: { node: DbNode; onSave: (note: string | null) => void }) {
  const [draft, setDraft] = useState(node.note ?? "");
  const ref = useRef<HTMLTextAreaElement>(null);
  // Picks up a change from elsewhere (a restore, a CSV merge) unless you are typing in it.
  useEffect(() => {
    if (document.activeElement !== ref.current) setDraft(node.note ?? "");
  }, [node.note]);
  // Grow with the text instead of scrolling inside a small box.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(480, el.scrollHeight + 2)}px`;
  }, [draft]);
  const save = () => {
    const next = draft.trim() === "" ? null : draft.replace(/\s+$/, "");
    if (next !== (node.note ?? null)) onSave(next);
  };
  return (
    <div className="card">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="flex items-center gap-1">
          <span className="section-title">Notes</span>
          <InfoTip text={`Anything worth keeping with this item: links, page numbers, what to review. Saved when you click away; ${MOD}Enter also saves.`} />
        </span>
      </div>
      <textarea
        ref={ref}
        rows={1}
        className="input min-h-9 w-full resize-none py-1.5 text-sm leading-relaxed"
        placeholder="Add a note…"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            ref.current?.blur();
          }
          if (e.key === "Escape") {
            e.stopPropagation();
            setDraft(node.note ?? "");
            requestAnimationFrame(() => ref.current?.blur());
          }
        }}
        aria-label={`Notes for ${node.name}`}
      />
    </div>
  );
}
