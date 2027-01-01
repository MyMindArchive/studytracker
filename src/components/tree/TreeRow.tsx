import { memo, useEffect, useRef, useState, type CSSProperties, type DragEvent } from "react";
import * as ContextMenu from "@radix-ui/react-context-menu";
import { CheckSquare, ChevronDown, ChevronRight, GripVertical, Play, StickyNote } from "lucide-react";
import { useApp } from "../../store/app";
import { useTimer } from "../../store/timer";
import { ProgressBar } from "../ui/ProgressBar";
import { RangeSlider } from "../ui/RangeSlider";
import { InlineNumber, type InlineNumberHandle } from "../ui/InlineNumber";
import { cn } from "../../lib/cn";
import { same } from "../../lib/same";
import type { DbNode } from "../../types";
import { PRIORITY_LEVELS, priorityOfRank, type PriorityLevel } from "../../types";
import type { FlatRow } from "./TreeView";
import { Rail } from "./Rail";
import { childrenOf, subjectIndex, weightOf, ROLLUP_LABEL } from "../../lib/rollup";
import type { EffectiveDeadline, EffectivePriority } from "../../lib/treeSort";
import { relativeDue, wasDue } from "../../lib/time";
import { projectColor } from "../../lib/projectColor";

type DropZone = "before" | "after" | "inside" | null;

/** Id of the row being dragged. WebKit does not expose custom dataTransfer
 *  types during dragover, so the id is tracked here rather than read back. */
let draggingId: string | null = null;

/** Kept as it is while its own props are: pointing, selecting and resizing touch a row or two, not all of them. */
export const TreeRow = memo(function TreeRow({
  row,
  due,
  priority,
  today,
  manual,
  showWeight,
  next,
  pointed,
  onDelete,
}: {
  row: FlatRow;
  /** own deadline, or the earliest one below (inherited) */
  due?: EffectiveDeadline;
  /** own priority, or the highest still open below (inherited) */
  priority?: EffectivePriority;
  /** start of today, ms — passed in so every row agrees on the date */
  today: number;
  /** true when the tree is in manual order; drag & drop is only allowed then */
  manual: boolean;
  /** whether the tree is showing a Weight column at all (see TreeView) */
  showWeight: boolean;
  /** the task to do next, as the details pane and the dashboard name it */
  next: boolean;
  /** its drawer in the picture above the list is under the pointer */
  pointed: boolean;
  onDelete: (n: DbNode) => void;
}) {
  const { node, hasChildren, expanded } = row;
  const roll = useApp((s) => s.rollup.get(node.id));
  const selected = useApp((s) => s.selectedNodeId === node.id);
  const select = useApp((s) => s.select);
  const toggleExpanded = useApp((s) => s.toggleExpanded);
  const renameNode = useApp((s) => s.renameNode);
  const patchNode = useApp((s) => s.patchNode);
  const setPct = useApp((s) => s.setPct);
  const addChild = useApp((s) => s.addChild);
  const duplicateNode = useApp((s) => s.duplicateNode);
  const moveNode = useApp((s) => s.moveNode);
  const editPctRequest = useApp((s) => s.editPctRequest);
  const askedForName = useApp((s) => s.nameRequest === node.id);
  const parentMode = useApp((s) => (node.parent_id ? s.rollup.get(node.parent_id)?.mode : undefined));
  const checklist = useApp((s) => s.checklistStats.get(node.id));
  /** percent is set by the checklist, not typed */
  const fromChecklist = isLeafRow(hasChildren) && !!checklist && checklist.total > 0;
  const subject = useApp((s) => subjectIndex(s.nodes).get(node.id));
  const color = subject?.color ?? null;
  const unit = subject?.unit ?? "hours";

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(node.name);
  const [drop, setDrop] = useState<DropZone>(null);
  const pctRef = useRef<InlineNumberHandle>(null);
  /** The open menu holds on to the focus, so the field for the name can only open once it has closed. */
  const renameAfterMenu = useRef(false);
  const isLeaf = !hasChildren;
  const pct = roll?.pct ?? 0;
  const done = roll?.status === "Done";

  useEffect(() => setNameDraft(node.name), [node.name]);

  // "E" shortcut: focus percent editor of the selected row
  useEffect(() => {
    if (selected && editPctRequest > 0 && isLeaf) pctRef.current?.edit();
  }, [editPctRequest, selected, isLeaf]);

  // a new row opens with its name ready to type over
  useEffect(() => {
    if (!askedForName) return;
    setEditingName(true);
    useApp.getState().nameRequestDone();
  }, [askedForName]);

  const commitName = () => {
    setEditingName(false);
    const v = nameDraft.trim();
    if (v && v !== node.name) renameNode(node.id, v);
    else setNameDraft(node.name);
  };

  const commitPct = (raw: string) => {
    const n = Number(raw);
    if (raw !== "" && Number.isFinite(n)) setPct(node.id, Math.max(0, Math.min(100, n)));
  };

  const commitWeight = (raw: string) => {
    const n = Number(raw.trim());
    if (raw.trim() !== "" && Number.isFinite(n) && n >= 0 && n !== node.weight) patchNode(node.id, { weight: n });
  };

  const commitEffort = (raw: string) => {
    const n = raw === "" ? null : Number(raw);
    if (n !== node.est_effort && (n === null || Number.isFinite(n))) patchNode(node.id, { est_effort: n });
  };

  /* ---------------------------------------------------------- drag & drop */
  const onDragStart = (e: DragEvent) => {
    draggingId = node.id;
    e.dataTransfer.setData("text/plain", node.id);
    e.dataTransfer.effectAllowed = "move";
  };
  const onDragEnd = () => {
    draggingId = null;
    setDrop(null);
  };
  const zoneFor = (e: DragEvent): DropZone => {
    const rect = e.currentTarget.getBoundingClientRect();
    const y = (e.clientY - rect.top) / rect.height;
    if (y < 0.25) return "before";
    if (y > 0.75) return "after";
    return "inside";
  };
  const onDragOver = (e: DragEvent) => {
    if (!manual || !draggingId || draggingId === node.id) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    const z = zoneFor(e);
    if (z !== drop) setDrop(z);
  };
  const onDrop = (e: DragEvent) => {
    if (!manual) return;
    e.preventDefault();
    const dragged = draggingId ?? e.dataTransfer.getData("text/plain");
    const zone = zoneFor(e);
    setDrop(null);
    draggingId = null;
    if (!dragged || dragged === node.id) return;
    if (zone === "inside") {
      const count = useApp.getState().nodes.filter((n) => n.parent_id === node.id && n.id !== dragged).length;
      moveNode(dragged, node.id, count);
    } else {
      const sibs = (childrenOf(useApp.getState().nodes).get(node.parent_id) ?? []).filter((s) => s.id !== dragged);
      const idx = sibs.findIndex((s) => s.id === node.id);
      moveNode(dragged, node.parent_id, zone === "before" ? idx : idx + 1);
    }
  };

  const startTimerHere = () => useTimer.getState().startFor(node.id);

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>
        <div
          className="tree-row group tree-grid px-5 py-1 text-sm"
          data-node={node.id}
          data-selected={selected}
          data-pointed={pointed}
          data-done={done}
          data-depth={node.depth}
          data-open={hasChildren && expanded}
          data-drop={drop ?? undefined}
          onDragOver={onDragOver}
          onDragLeave={() => setDrop(null)}
          onDrop={onDrop}
          onClick={() => select(node.id)}
          onDoubleClick={(e) => {
            if ((e.target as HTMLElement).closest("input")) return;
            setEditingName(true);
          }}
        >
          <Rail track={row.track} depth={node.depth} opens={hasChildren && expanded} state={done ? "done" : node.status === "blocked" ? "blocked" : "open"} next={next} color={color} />
          <div
            className={cn("row-name relative flex min-w-0 items-center gap-1", manual && "cursor-grab active:cursor-grabbing")}
            style={{ "--depth": node.depth } as CSSProperties}
            draggable={manual && !editingName}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            title={manual ? "Drag to reorder; drop on the middle of a row to nest. Alt+↑/↓ moves the selected row." : "Switch to manual order to drag rows"}
          >
            <GripVertical size={14} className={cn("row-grip shrink-0 text-muted", manual ? "opacity-30 group-hover:opacity-80" : "opacity-10")} />
            <button
              className={cn("row-toggle -m-[3px] shrink-0 rounded p-[5px] text-muted hover:text-fg", !hasChildren && "invisible")}
              onClick={(e) => {
                e.stopPropagation();
                toggleExpanded(node.id);
              }}
              aria-label={expanded ? "Collapse" : "Expand"}
            >
              {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
            {node.parent_id === null && <span className="row-dot dot mr-1 h-2.5 w-2.5" style={{ background: projectColor(color) }} />}
            {editingName ? (
              <input
                autoFocus
                className="input w-full py-0.5"
                value={nameDraft}
                aria-label="Name"
                onFocus={(e) => e.target.select()}
                onChange={(e) => setNameDraft(e.target.value)}
                onBlur={commitName}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitName();
                  if (e.key === "Escape") {
                    setNameDraft(node.name);
                    setEditingName(false);
                  }
                }}
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span className={cn("row-label truncate", node.parent_id === null && "font-medium", done && "text-muted line-through decoration-1")} title={node.name}>
                {node.name}
              </span>
            )}
            {priority && (
              <span className="ml-1.5 flex shrink-0">
                <PriorityChip priority={priority} />
              </span>
            )}
            {node.status === "blocked" && !done && (
              <span className="chip ml-1.5 shrink-0" title="Waiting on something. Clear it in the details pane.">
                blocked
              </span>
            )}
            {fromChecklist && (
              <span className="chip ml-1.5 inline-flex shrink-0 items-center gap-0.5" title="Checklist items done">
                <CheckSquare size={10} /> {checklist!.done}/{checklist!.total}
              </span>
            )}
            {node.note && <NoteMark note={node.note} />}
            {parentMode === "weight" && weightOf(node) !== 1 && (
              <span className="chip ml-1.5 shrink-0" title="Weight among siblings">
                ×{fmtEffort(weightOf(node))}
              </span>
            )}
            {isLeaf && !done && (
              <button
                className="start-btn row-start ml-auto shrink-0"
                aria-label={`Start the timer on ${node.name}`}
                title="Start the timer on this task"
                onClick={(e) => {
                  e.stopPropagation();
                  startTimerHere();
                }}
                onDoubleClick={(e) => e.stopPropagation()}
              >
                <Play size={12} />
              </button>
            )}
          </div>

          <div className="row-bar flex items-center">
            {isLeaf && !fromChecklist ? (
              <RangeSlider
                value={Math.round(pct)}
                onCommit={(v) => setPct(node.id, v)}
                className="w-full"
                color={color}
                ariaLabel="Percent complete"
              />
            ) : (
              <ProgressBar pct={pct} color={color} label={node.name} />
            )}
          </div>

          <div className="row-pct text-right tabular-nums">
            {isLeaf && !fromChecklist ? (
              <InlineNumber
                ref={pctRef}
                value={Math.round(pct)}
                display={`${Math.round(pct)}%`}
                min={0}
                max={100}
                inputClassName="w-16"
                ariaLabel="Percent complete"
                onCommit={commitPct}
              />
            ) : (
              <span className="text-muted" title={fmtPct(pct)}>
                <span className="pct-exact">{fmtPct(pct)}</span>
                <span className="pct-whole">{Math.round(pct)}%</span>
              </span>
            )}
          </div>

          <div className="row-est flex items-center justify-end gap-1 text-right tabular-nums">
            {isLeaf ? (
              <InlineNumber
                value={node.est_effort}
                display={node.est_effort === null ? "–" : fmtEffort(node.est_effort)}
                min={0}
                step="any"
                placeholder="–"
                inputClassName="w-20"
                ariaLabel="Estimated effort"
                onCommit={commitEffort}
              />
            ) : (
              <span className="text-muted">{roll?.estTotal ? fmtEffort(roll.estTotal) : "–"}</span>
            )}
            <span className="w-8 truncate text-left text-xs text-muted" title={unit}>
              {shortUnit(unit)}
            </span>
          </div>

          {showWeight && (
          <div className="row-weight text-right tabular-nums">
            {/* A number that changes nothing is worse than no number: it invites an
                edit that silently does not land. Only a child of a weighted parent
                gets an input; everything else in the column stays blank. */}
            {parentMode !== "weight" ? (
              <span
                className="text-muted"
                title={
                  node.parent_id === null
                    ? "Projects combine by estimated hours (or equally when units differ), not by weight"
                    : `Not used: ${ROLLUP_LABEL[parentMode ?? "equal"].toLowerCase()} roll-up ignores weights`
                }
              >
                –
              </span>
            ) : (
              <input
                type="number"
                min={0}
                step="any"
                className="input w-14 py-0.5 text-right"
                title="Weight among siblings"
                defaultValue={node.weight ?? 1}
                key={`${node.id}-w-${node.weight}`}
                onBlur={(e) => commitWeight(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitWeight((e.target as HTMLInputElement).value);
                    (e.target as HTMLInputElement).blur();
                  }
                }}
                onClick={(e) => e.stopPropagation()}
              />
            )}
          </div>
          )}

          <div className="row-due text-right">
            {due ? (
              <DueLabel due={due} today={today} done={done} />
            ) : (
              <span className="due" title="No deadline. Set one in the details pane.">
                –
              </span>
            )}
          </div>
        </div>
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content
          className="menu z-50"
          onCloseAutoFocus={(e) => {
            if (!renameAfterMenu.current) return;
            e.preventDefault();
            renameAfterMenu.current = false;
            setEditingName(true);
          }}
        >
          <Item onSelect={() => addChild(node.id)}>Add child task</Item>
          <Item onSelect={startTimerHere}>Start timer here</Item>
          <Item onSelect={() => { renameAfterMenu.current = true; }}>Rename</Item>
          <Item onSelect={() => duplicateNode(node.id)}>Duplicate</Item>
          <ContextMenu.Sub>
            <ContextMenu.SubTrigger className="menu-item flex items-center justify-between gap-4">
              Priority
              <ChevronRight size={12} />
            </ContextMenu.SubTrigger>
            <ContextMenu.Portal>
              <ContextMenu.SubContent className="menu z-50" sideOffset={2}>
                {[...PRIORITY_LEVELS].reverse().map((lvl) => (
                  <ContextMenu.Item
                    key={lvl.id}
                    className="menu-item flex items-center gap-2"
                    onSelect={() => patchNode(node.id, { priority: node.priority === lvl.rank ? null : lvl.rank })}
                  >
                    <span className="dot prio-dot h-2 w-2 shrink-0" data-level={lvl.id} data-letter={lvl.short} style={{ background: priorityColor(lvl), color: priorityInk(lvl) }} aria-hidden />
                    {lvl.label}
                    {node.priority === lvl.rank && <span className="ml-auto text-muted">✓</span>}
                  </ContextMenu.Item>
                ))}
                <ContextMenu.Separator className="menu-sep" />
                <Item onSelect={() => patchNode(node.id, { priority: null })}>None</Item>
              </ContextMenu.SubContent>
            </ContextMenu.Portal>
          </ContextMenu.Sub>
          <ContextMenu.Separator className="menu-sep" />
          <Item danger onSelect={() => onDelete(node)}>
            Delete…
          </Item>
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}, same);

/** The level's own colour, unless the skin has another set for them. */
const priorityColor = (lvl: PriorityLevel) => `var(--prio-${lvl.id}, ${lvl.color})`;
const priorityInk = (lvl: PriorityLevel) => `var(--prio-${lvl.id}-fg, #fff)`;

/**
 * Priority reads as a small coloured chip on the name rather than a column of
 * its own: the tree is already six columns wide and most rows never carry one.
 * It spells the level out, and falls back to a letter in a narrow window; the
 * Paris skin always shows the letter. Either way it is read out in full.
 * An inherited chip (the highest still open underneath a group) is drawn
 * hollow, the same distinction the Due column makes with italics; the Paris
 * skin uses italics here too, so that a letter keeps the strength of its level.
 */
export function PriorityChip({ priority }: { priority: EffectivePriority }) {
  const lvl = priorityOfRank(priority.rank);
  if (!lvl) return null;
  const title = priority.inherited ? `Highest priority among the open tasks below: ${lvl.label}` : `Priority: ${lvl.label}`;
  return (
    <span
      className="chip chip-priority shrink-0 font-medium"
      data-level={lvl.id}
      data-inherited={priority.inherited}
      title={title}
      role="img"
      aria-label={title}
      style={
        priority.inherited
          ? { color: "var(--fg)", borderColor: priorityColor(lvl), background: "transparent" }
          : { color: priorityInk(lvl), borderColor: priorityColor(lvl), background: priorityColor(lvl) }
      }
    >
      <span className="chip-word">{lvl.label}</span>
      <span className="chip-letter">{lvl.short}</span>
    </span>
  );
}

/** A row with a note says so; hovering shows the start of it. */
export function NoteMark({ note }: { note: string }) {
  const preview = note.length > 280 ? `${note.slice(0, 280)}…` : note;
  return (
    <span className="ml-1.5 inline-flex shrink-0 text-muted" title={preview} aria-label="Has a note">
      <StickyNote size={12} />
    </span>
  );
}

export function DueLabel({ due, today, done }: { due: EffectiveDeadline; today: number; done: boolean }) {
  const rel = relativeDue(due.date, new Date(today));
  const past = done && rel.days < 0;
  const title = `${due.inherited ? "Earliest open task deadline: " : "Due "}${due.date}${done ? " (finished)" : ""}`;
  return (
    <span className="due" data-tone={past ? "past" : done ? "done" : rel.tone} data-inherited={due.inherited} title={title}>
      {past ? wasDue(due.date, new Date(today)) : rel.label}
    </span>
  );
}

function Item({ children, onSelect, danger }: { children: React.ReactNode; onSelect: () => void; danger?: boolean }) {
  return (
    <ContextMenu.Item
      onSelect={onSelect}
      className={cn("menu-item", danger && "text-danger")}
    >
      {children}
    </ContextMenu.Item>
  );
}

function isLeafRow(hasChildren: boolean): boolean {
  return !hasChildren;
}

/** Group rows keep one decimal so a slow-moving project still visibly moves;
 *  a whole number drops the ".0" so it lines up with the leaf rows. */
export function fmtPct(p: number): string {
  const r = Math.round(p * 10) / 10;
  return `${Number.isInteger(r) ? r : r.toFixed(1)}%`;
}

export function fmtEffort(n: number): string {
  if (!Number.isFinite(n)) return "–";
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function shortUnit(u: string): string {
  const m: Record<string, string> = { hours: "h", pages: "pg", problems: "pr", chapters: "ch" };
  return m[u.toLowerCase()] ?? u.slice(0, 3);
}

/** Setting a priority by its letter, for the skin that shows it as one. The letter that is on takes it off again. */
export function PriorityPicker({ rank, onPick }: { rank: number | null; onPick: (rank: number | null) => void }) {
  const on = priorityOfRank(rank);
  return (
    <div className="prio-pick">
      <button aria-pressed={on === null} aria-label="No priority" title="No priority" onClick={() => onPick(null)}>
        –
      </button>
      {PRIORITY_LEVELS.map((lvl) => (
        <button
          key={lvl.id}
          aria-pressed={on === lvl}
          aria-label={lvl.label}
          title={lvl.label}
          style={{ "--level": priorityColor(lvl), "--level-fg": priorityInk(lvl) } as React.CSSProperties}
          onClick={() => onPick(on === lvl ? null : lvl.rank)}
        >
          {lvl.short}
        </button>
      ))}
    </div>
  );
}
