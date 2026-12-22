import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Trash2, Plus, CheckSquare, CalendarPlus, PauseOctagon } from "lucide-react";
import { addWeeks } from "date-fns";
import { useApp } from "../../store/app";
import { useTimer } from "../../store/timer";
import { DoNext } from "../ui/DoNext";
import { Field, InfoTip, NumberInput } from "../ui/Field";
import { Sparkline } from "../ui/Sparkline";
import { ProgressBar } from "../ui/ProgressBar";
import { RangeSlider } from "../ui/RangeSlider";
import { LogTimeDialog } from "../time/LogTimeDialog";
import type { DbNode } from "../../types";
import { PRIORITY_LEVELS, ROLLUP_MODES, SUBJECT_COLORS, type RollupMode } from "../../types";
import { computeRollup, subjectIndex, childrenOf, ROLLUP_HELP, ROLLUP_LABEL } from "../../lib/rollup";
import { pctAsOf, creditedSessions } from "../../lib/stats";
import { fmtDuration, fmtHours, fmtKeyShort, fromIso, weekKey } from "../../lib/time";
import { MOD } from "../../lib/keys";
import { cn } from "../../lib/cn";

const UNITS = ["hours", "pages", "problems", "chapters"];

const SOURCE_HINT: Record<string, string> = {
  manual: "Logged by hand after the fact — the hours are real, the clock time is whatever was typed.",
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
  const [blockReason, setBlockReason] = useState("");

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

  const weekly = useMemo(() => {
    const now = new Date();
    const weeks = Array.from({ length: 8 }, (_, i) => weekKey(addWeeks(now, i - 7)));
    const m = new Map(weeks.map((w) => [w, 0]));
    for (const s of creditedSessions(nodeSessions)) {
      const w = weekKey(fromIso(s.started_at));
      if (m.has(w)) m.set(w, m.get(w)! + s.actual_seconds / 3600);
    }
    return weeks.map((w) => ({ week: w, hours: m.get(w)! }));
  }, [nodeSessions]);

  const sparkPoints = useMemo(() => {
    if (!node) return [];
    const relevant = history.filter((h) => descendantIds.has(h.node_id)).sort((a, b) => a.changed_at.localeCompare(b.changed_at));
    if (isLeaf) return relevant.map((h) => h.pct);
    const stamps = relevant.map((h) => h.changed_at).slice(-60);
    return stamps.map((t) => computeRollup(pctAsOf(nodes, history, fromIso(t))).get(node.id)?.pct ?? 0);
  }, [node, nodes, history, descendantIds, isLeaf]);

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
      <div>
        <div className="flex items-center gap-2">
          {isSubject && <span className="dot h-3 w-3" style={{ background: color ?? "var(--accent)" }} />}
          <input
            className="input w-full text-lg font-semibold"
            key={node.id + node.name}
            defaultValue={node.name}
            onBlur={(e) => {
              const v = e.target.value.trim();
              if (v && v !== node.name) patchNode(node.id, { name: v });
            }}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          />
        </div>
        <div className="mt-2 flex items-center gap-3 text-xs text-muted">
          <StatusPill status={node.status === "blocked" ? "Blocked" : roll.status} />
          <span>{isSubject ? "Project" : isLeaf ? "Task" : "Group"}</span>
          <span>· {roll.leafCount} leaf task{roll.leafCount === 1 ? "" : "s"}</span>
        </div>
      </div>

      <div className="card">
        <div className="flex items-baseline justify-between">
          <span className="stat text-2xl">{roll.pct.toFixed(1)}%</span>
          <span className="text-xs text-muted">
            {fmtEff(roll.doneTotal)} / {fmtEff(roll.estTotal)} {subject?.unit ?? "hours"}
          </span>
        </div>
        {/* A typed leaf's slider already draws the bar, so it replaces it rather than sitting under it. */}
        {!(isLeaf && !fromChecklist) && <ProgressBar pct={roll.pct} color={color} className="mt-2" />}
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
          <Field label="Estimate" hint={subject?.unit ?? "hours"} help="Effort you expect this task to take; the tree and the dashboard compare logged time against it.">
            <NumberInput value={node.est_effort} allowNull min={0} className="input w-full" onChange={(v) => patchNode(node.id, { est_effort: v })} />
          </Field>
        )}
        <Field label="Deadline" help="Shown in the Due column and used for sorting.">
          <input type="date" className="input w-full" value={node.deadline ?? ""} onChange={(e) => patchNode(node.id, { deadline: e.target.value || null })} />
        </Field>
        <Field label="Planned start" help="The dashboard flags it if this day passes while it is still at 0 %.">
          <input type="date" className="input w-full" value={node.planned_start ?? ""} onChange={(e) => patchNode(node.id, { planned_start: e.target.value || null })} />
        </Field>
        <Field label="Priority" help={isLeaf ? "How much this matters. Sort the tree by priority to bring it up." : "Set one here, or leave it to the tasks below: the highest open one shows on this row."}>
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
        </Field>
        {!isSubject && parentMode === "weight" && (
          <Field label="Weight" help="Share among siblings: 2 counts twice, 0 leaves it out.">
            <NumberInput value={node.weight ?? 1} min={0} step={0.5} className="input w-full" onChange={(v) => patchNode(node.id, { weight: Math.max(0, v ?? 1) })} />
          </Field>
        )}
        {!isLeaf && (
          <Field label="Roll-up" help="How the children's percents combine into this one." className="col-span-2">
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
            <Field label="Weekly target" hint="hours">
              <NumberInput value={node.weekly_target_hours} allowNull min={0} className="input w-full" onChange={(v) => patchNode(node.id, { weekly_target_hours: v })} />
            </Field>
            <Field label="Color">
              <div className="flex flex-wrap gap-1.5 pt-1">
                {SUBJECT_COLORS.map((c) => (
                  <button
                    key={c}
                    className={cn("dot h-5 w-5 border-2", node.color === c ? "border-fg" : "border-transparent")}
                    style={{ background: c }}
                    onClick={() => patchNode(node.id, { color: c })}
                    aria-label={`Color ${c}`}
                  />
                ))}
              </div>
            </Field>
          </>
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
              placeholder={items.length ? "Add another item…" : "e.g. Theory, Exercise, Review — Enter to add"}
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
                text={byWeight ? "A child with weight 2 counts twice; 0 leaves it out." : `Every child counts the same. Switch Roll-up to ${ROLLUP_LABEL.weight} to give them individual shares.`}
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
        <div className="mb-2 flex items-baseline justify-between">
          <span className="flex items-center gap-1">
            <span className="section-title">Waiting on something?</span>
            <InfoTip text="Blocked work is waiting on something outside your hands — a book, a reply, a grade. It is kept apart from work that simply went quiet, and the time it spends waiting is recorded." />
          </span>
          {blockedSince && <span className="text-xs text-muted">since {blockedSince.toLocaleDateString()}</span>}
        </div>
        {node.status === "blocked" ? (
          <div className="flex items-center gap-2">
            <span className="pill text-warn">
              <PauseOctagon size={11} className="mr-1 inline align-[-1px]" />
              Blocked
            </span>
            {blockedNote && <span className="min-w-0 flex-1 truncate text-xs text-muted">{blockedNote}</span>}
            <button className="btn btn-sm" onClick={() => setNodeStatus(node.id, null)}>
              Unblock
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <input
              className="input min-w-0 flex-1 text-xs"
              placeholder="what is it waiting on? (optional)"
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setNodeStatus(node.id, "blocked", blockReason.trim() || null);
                  setBlockReason("");
                }
              }}
            />
            <button
              className="btn btn-sm"
              onClick={() => {
                setNodeStatus(node.id, "blocked", blockReason.trim() || null);
                setBlockReason("");
              }}
            >
              <PauseOctagon size={12} /> Mark blocked
            </button>
          </div>
        )}
      </div>

      <div className="card">
        <div className="mb-2 flex items-baseline justify-between">
          <span className="section-title">Weekly hours</span>
          <span className="text-xs text-muted">{fmtHours(totalSeconds / 3600)} total</span>
        </div>
        <WeeklyBars data={weekly} color={color} />
      </div>

      <div className="card">
        <div className="section-title mb-2">Percent history</div>
        <Sparkline points={sparkPoints} height={48} color={color ?? "var(--accent)"} />
      </div>

      <div className="card">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="section-title">
            Sessions <span className="text-muted">({nodeSessions.length})</span>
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
                <div className="w-28 shrink-0 text-xs text-muted">{fromIso(s.started_at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</div>
                <div className="w-16 shrink-0 tabular-nums">{fmtDuration(s.actual_seconds)}</div>
                <span className={cn("shrink-0 text-xs", s.ended_reason === "completed" ? "text-ok" : s.ended_reason === "aborted_credited" ? "text-warn" : "text-muted")}>
                  {s.ended_reason === "completed" ? "done" : s.ended_reason === "aborted_credited" ? "partial" : "discarded"}
                </span>
                {s.source !== "timer" && (
                  <span className="shrink-0 text-xs text-muted" title={SOURCE_HINT[s.source]}>
                    {s.source === "manual" ? "typed" : s.source === "imported" ? "imported" : "\u2014"}
                  </span>
                )}
                {s.node_id !== node.id && <span className="min-w-0 flex-1 truncate text-xs text-muted">{nodes.find((n) => n.id === s.node_id)?.name}</span>}
                {/* On a line of its own: squeezed in beside the rest it was 18px wide. */}
                <input
                  className="input input-quiet order-last w-full py-0.5 text-xs"
                  placeholder="Add a note"
                  aria-label="Session note"
                  key={s.id + (s.note ?? "")}
                  defaultValue={s.note ?? ""}
                  onBlur={(e) => {
                    const v = e.target.value.trim() || null;
                    if (v !== s.note) updateSessionNote(s.id, v);
                  }}
                />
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

function WeeklyBars({ data, color }: { data: { week: string; hours: number }[]; color: string | null }) {
  const max = Math.max(1, ...data.map((d) => d.hours));
  return (
    <div className="flex h-20 items-end gap-1.5">
      {data.map((d, i) => (
        <div key={d.week} className="flex min-w-0 flex-1 flex-col items-center gap-1" title={`Week of ${fmtKeyShort(d.week)}: ${fmtHours(d.hours)}`}>
          <div className="progress-fill w-full rounded-t bg-panel-2" style={{ height: `${Math.max(2, (d.hours / max) * 60)}px`, background: d.hours > 0 ? color ?? "var(--accent)" : undefined }} />
          {/* every second week, counted back from this one, so the dates never touch */}
          <span className="h-4 whitespace-nowrap text-xs text-muted">{(data.length - 1 - i) % 2 === 0 ? fmtKeyShort(d.week) : ""}</span>
        </div>
      ))}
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
        className="input min-h-[72px] w-full resize-none py-1.5 text-sm leading-relaxed"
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
