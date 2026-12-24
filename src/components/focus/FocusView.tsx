import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, CheckSquare, Play, X } from "lucide-react";
import { addDays, startOfDay } from "date-fns";
import { useApp } from "../../store/app";
import { useTimer } from "../../store/timer";
import { childrenOf } from "../../lib/rollup";
import { weekAhead } from "../../lib/dueLine";
import { FOCUS_SORT_OPTIONS, focusItems, isFocusSort, sortFocus, type FocusItem, type FocusSort } from "../../lib/focus";
import type { DbNode } from "../../types";
import { fmtDate, fmtHours } from "../../lib/time";
import { ViewHeader } from "../layout/ViewHeader";
import { NodeDetail } from "../tree/NodeDetail";
import { DueLabel, NoteMark, PriorityChip, fmtEffort } from "../tree/TreeRow";
import { ProgressBar } from "../ui/ProgressBar";
import { RangeSlider } from "../ui/RangeSlider";
import { Modal } from "../ui/Modal";
import { EmptyFigure } from "../ui/EmptyFigure";
import { cn } from "../../lib/cn";
import { PANE, paneFit, useWidth } from "../../lib/resize";
import { projectColor } from "../../lib/projectColor";
import { Stairs } from "../walk/Stairs";
import { GardenPath } from "../kyoto/GardenPath";
import { Convoy } from "../halong/Convoy";
import { Terraces } from "../vietnam/Terraces";
import { DueLine } from "../walk/DueLine";
import { Worn } from "../ui/Worn";

const SORT_KEY = "studytracker.focus_sort";
/** The list keeps this much beside the details pane, which opens on demand and otherwise lies over it. */
const LIST_MIN = 820;
/** The stairs beside the list get crowded with more. */
const CLIMBERS = 6;

function loadSort(): FocusSort {
  try {
    const v = localStorage.getItem(SORT_KEY);
    return isFocusSort(v) ? v : "combined";
  } catch {
    return "combined";
  }
}

/** Start · name · project · priority · due · progress · percent; the project column folds under the name when narrow. */
const GRID =
  "grid grid-cols-[1.75rem_minmax(0,1.7fr)_minmax(0,1fr)_5rem_5.5rem_6rem_2.75rem] items-center gap-x-3 @min-[64rem]:grid-cols-[1.75rem_minmax(0,34rem)_minmax(0,12rem)_5rem_5.5rem_5rem_10rem_2.75rem] max-[699px]:grid-cols-[1.75rem_minmax(0,1fr)_2rem_5rem_2.75rem]";
/** The spare days need a list with room for them, whatever the window: the details pane takes its share. */
const SPARE = "hidden text-right @min-[64rem]:block";
/** Numbers end where the bars begin, so the two need more than the column gap between them. */
const APART = "pl-4";

export function FocusView() {
  const nodes = useApp((s) => s.nodes);
  const sessions = useApp((s) => s.sessions);
  const skin = useApp((s) => s.settings.skin);
  const rollup = useApp((s) => s.rollup);
  const dailyTarget = useApp((s) => s.settings.daily_target_hours);
  const selectedNodeId = useApp((s) => s.selectedNodeId);
  const select = useApp((s) => s.select);
  const deleteNode = useApp((s) => s.deleteNode);
  const [sort, setSortState] = useState<FocusSort>(loadSort);
  const [openId, setOpenId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<DbNode | null>(null);
  const [bodyRef, room] = useWidth<HTMLDivElement>();
  const paneW = paneFit(room, PANE.normal, LIST_MIN);
  const todayMs = startOfDay(new Date()).getTime();

  const setSort = (v: FocusSort) => {
    setSortState(v);
    try {
      localStorage.setItem(SORT_KEY, v);
    } catch {
      /* storage unavailable: the order lasts for this session only */
    }
  };

  const items = useMemo(
    () => sortFocus(focusItems({ nodes, rollup, dailyTargetHours: dailyTarget, today: new Date(todayMs) }), sort),
    [nodes, rollup, dailyTarget, todayMs, sort],
  );
  const kids = useMemo(() => childrenOf(nodes), [nodes]);
  /** blocked work waits at the bottom of the list and is not on its way */
  const climbing = useMemo(
    () => items.filter((i) => !i.blocked).slice(0, CLIMBERS).map((i) => ({ id: i.node.id, name: i.node.name, pct: i.pct, color: projectColor(i.subject.color) })),
    [items],
  );

  // Keep selection valid
  useEffect(() => {
    if (selectedNodeId && !nodes.some((n) => n.id === selectedNodeId)) select(null);
  }, [nodes, selectedNodeId, select]);

  const requestDelete = (n: DbNode) => {
    const hasKids = (kids.get(n.id) ?? []).length > 0;
    const hasSessions = sessions.some((s) => s.node_id === n.id);
    if (hasKids || hasSessions) setPendingDelete(n);
    else deleteNode(n.id);
  };

  const overdue = items.filter((i) => i.days !== null && i.days < 0).length;
  const option = FOCUS_SORT_OPTIONS.find((o) => o.id === sort) ?? FOCUS_SORT_OPTIONS[0];

  const detail = selectedNodeId && (
    <aside
      className={cn("overflow-y-auto border-l border-app bg-panel", paneW === null ? "drawer absolute inset-y-0 right-0 z-20" : "shrink-0")}
      style={{ width: paneW ?? PANE.normal }}
    >
      <div className="panel-head sticky top-0 z-10 flex items-center justify-between py-1.5 pl-4 pr-2">
        <span className="table-head">Details</span>
        <button className="btn btn-ghost btn-sm" onClick={() => select(null)} aria-label="Close details" title="Close (Esc)">
          <X size={14} />
        </button>
      </div>
      <NodeDetail onDelete={requestDelete} />
    </aside>
  );

  return (
    <div className="flex h-full flex-col">
      <ViewHeader
        title="Focus"
        finding={
          skin === "paris" && items.length > 0 ? (
            <WeekAhead items={items} dailyTarget={dailyTarget} today={todayMs} />
          ) : (
            <>
              {items.length} marked task{items.length === 1 ? "" : "s"}
              {overdue > 0 && (
                <>
                  , <span className="font-medium text-danger">{overdue} overdue</span>
                </>
              )}
            </>
          )
        }
      >
        <div className="seg" role="tablist" aria-label="Order">
          {FOCUS_SORT_OPTIONS.map((o) => (
            <button key={o.id} role="tab" aria-selected={sort === o.id} className="seg-item" data-active={sort === o.id} title={o.hint} onClick={() => setSort(o.id)}>
              {o.label}
            </button>
          ))}
        </div>
      </ViewHeader>

      <div ref={bodyRef} className="focus-body relative min-h-0 flex-1">
        <section className="list-pane @container min-w-0 flex-1 overflow-auto" onClick={(e) => e.target === e.currentTarget && select(null)}>
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center text-muted">
              <EmptyFigure />
              <h2 className="h1 text-2xl text-fg">Nothing is marked yet</h2>
              <p className="max-w-sm text-sm">Give a task a priority or a deadline in the tree (right-click → Priority, or the details pane) and it shows up here.</p>
            </div>
          ) : (
            <>
            <Worn by="paris">
              <DueLine items={items} today={todayMs} onOpen={select} />
            </Worn>
            <div className="py-2">
              <p className="px-5 pb-3 pt-1 text-xs text-muted">
                {option.hint}.<span className="focus-how"> Each task is the deepest one you marked; click the project to see where it sits.</span>
              </p>
              <div className={cn("table-head px-5 pb-1", GRID)}>
                <span />
                <span>Task</span>
                <span className="max-[699px]:hidden">Project</span>
                <span className="max-[1099px]:text-center">
                  <span className="chip-word">Priority</span>
                  <span className="chip-letter">Pr.</span>
                </span>
                <span className="text-right">Due</span>
                <span className={SPARE} title="Days a task can wait and still be finished on time at your daily target">
                  Spare
                </span>
                <span className={cn("max-[699px]:hidden", APART)}>Progress</span>
                <span className="text-right">%</span>
              </div>
              {items.map((it) => (
                <FocusRow
                  key={it.node.id}
                  item={it}
                  today={todayMs}
                  sort={sort}
                  open={openId === it.node.id}
                  onToggle={() => setOpenId((cur) => (cur === it.node.id ? null : it.node.id))}
                  siblings={it.node.parent_id ? (kids.get(it.node.parent_id) ?? []) : []}
                />
              ))}
            </div>
            </>
          )}
        </section>
        {/* the stairs stand beside the list, where the details need the room when they are open; the garden, the bay and the rice terraces lie under it */}
        <Worn by="louvre">{!(detail && paneW !== null) && <Stairs climbing={climbing} onOpen={select} />}</Worn>
        <Worn by="kyoto">
          <GardenPath climbing={climbing} onOpen={select} />
        </Worn>
        <Worn by="halong">
          <Convoy climbing={climbing} onOpen={select} />
        </Worn>
        <Worn by="vietnam">
          <Terraces climbing={climbing} onOpen={select} />
        </Worn>
        {detail}
      </div>

      <Modal
        open={pendingDelete !== null}
        onOpenChange={(o) => !o && setPendingDelete(null)}
        title={`Delete "${pendingDelete?.name}"?`}
        description="Child tasks and their percent history are removed. Sessions logged against them are kept and moved to the Inbox. You can undo this."
        footer={
          <>
            <button className="btn" onClick={() => setPendingDelete(null)}>
              Cancel
            </button>
            <button
              className="btn btn-danger"
              onClick={() => {
                if (pendingDelete) deleteNode(pendingDelete.id);
                setPendingDelete(null);
              }}
            >
              Delete
            </button>
          </>
        }
      />
    </div>
  );
}

/** What the line under it is about, as a sum: the work due in the seven days from today against the hours meant for them. */
function WeekAhead({ items, dailyTarget, today }: { items: FocusItem[]; dailyTarget: number; today: number }) {
  const week = weekAhead(items, dailyTarget);
  const by = fmtDate(addDays(today, week.until), { month: "short", day: "numeric" });
  if (week.overdue + week.due === 0) {
    return (
      <>
        {items.length} marked task{items.length === 1 ? "" : "s"}, none due by {by}
      </>
    );
  }
  return (
    <>
      {week.overdue > 0 && (
        <>
          <span className="font-medium text-danger">{week.overdue} overdue</span>,{" "}
        </>
      )}
      {week.due || "nothing"}{week.overdue > 0 && " more"} due by {by}
      {week.hours > 0 && (
        <span className={cn(week.room > 0 && week.hours > week.room && "text-warn")} title={week.partial ? "Some of these tasks have no estimate, so there is more work than this" : undefined}>
          : {week.partial && "at least "}
          {fmtHours(week.hours)} of work
          {week.room > 0 && `, ${fmtEffort(Math.round(week.room * 10) / 10)}h at your daily target`}
        </span>
      )}
    </>
  );
}

/** The number the combined order goes by, before the head start for priority. */
function spareLabel(it: FocusItem): string {
  if (it.days === null) return "\u2013";
  if (it.spare <= 0) return "none";
  const n = it.spare >= 10 ? Math.round(it.spare) : Math.round(it.spare * 10) / 10;
  return `${n} day${n === 1 ? "" : "s"}`;
}

/** Why a task sits where it does in the combined order, for the row tooltip. */
function rankTitle(it: FocusItem): string {
  const d = (n: number) => `${fmtEffort(Math.round(n * 10) / 10)} day${Math.round(n * 10) / 10 === 1 ? "" : "s"}`;
  const parts: string[] = [];
  if (it.days === null) parts.push(`No deadline: ranked as if it were due in ${d(it.spare)}`);
  else if (it.days < 0) parts.push("Overdue: comes before work that can still be on time");
  else parts.push(`${d(it.spare)} to spare${it.workDays > 0 ? `, after ${d(it.workDays)} of work at your daily target` : ""}`);
  if (it.noEstimate) parts.push("No estimate, so the work left is not counted");
  if (it.headStart > 0) parts.push(`Priority moves it ${d(it.headStart)} forward`);
  return parts.join("\n");
}

function FocusRow({
  item,
  today,
  sort,
  open,
  onToggle,
  siblings,
}: {
  item: FocusItem;
  today: number;
  sort: FocusSort;
  open: boolean;
  onToggle: () => void;
  siblings: DbNode[];
}) {
  const { node, subject } = item;
  const selected = useApp((s) => s.selectedNodeId === node.id);
  const select = useApp((s) => s.select);
  const setPct = useApp((s) => s.setPct);
  const isLeaf = useApp((s) => s.rollup.get(node.id)?.isLeaf ?? true);
  const checklist = useApp((s) => s.checklistStats.get(node.id));
  const fromChecklist = isLeaf && !!checklist && checklist.total > 0;
  const color = subject.color;
  const path = [...item.ancestors.map((a) => a.name), node.name].join(" › ");
  const project = (
    <button
      className="inline-flex min-h-6 min-w-0 max-w-full items-center gap-1 rounded text-left text-muted hover:text-fg"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      title={`${path}\nClick to ${open ? "hide" : "show"} where it sits`}
      aria-expanded={open}
    >
      <span className="dot h-2 w-2 shrink-0" style={{ background: projectColor(color) }} />
      <span className="truncate text-xs">{subject.id === node.id ? "(project)" : subject.name}</span>
      {open ? <ChevronDown size={12} className="shrink-0" /> : <ChevronRight size={12} className="shrink-0 opacity-60" />}
    </button>
  );

  return (
    <div>
      <div
        className={cn("tree-row group px-5 py-1.5 text-sm", GRID)}
        data-selected={selected}
        data-blocked={item.blocked}
        onClick={() => select(node.id)}
        title={sort === "combined" ? rankTitle(item) : undefined}
      >
        <button
          className="start-btn"
          aria-label={`Start the timer on ${node.name}`}
          title="Start the timer on this task"
          onClick={(e) => {
            e.stopPropagation();
            useTimer.getState().startFor(node.id);
          }}
        >
          <Play size={12} />
        </button>
        <div className="flex min-w-0 flex-col">
          <div className="flex min-w-0 items-center gap-1">
            <span className={cn("focus-name truncate", item.blocked && "text-muted")} title={node.name}>
              {node.name}
            </span>
            {node.note && <NoteMark note={node.note} />}
            {item.blocked && <span className="chip ml-1 shrink-0">blocked</span>}
            {fromChecklist && (
              <span className="chip ml-1 inline-flex shrink-0 items-center gap-0.5" title="Checklist items done">
                <CheckSquare size={10} /> {checklist!.done}/{checklist!.total}
              </span>
            )}
            {item.noEstimate && (
              <span className="chip ml-1 shrink-0 text-muted" title="No estimated effort, so the combined order cannot count the work left">
                no estimate
              </span>
            )}
          </div>
          <div className="min-[700px]:hidden">{project}</div>
        </div>
        <div className="min-w-0 max-[699px]:hidden">{project}</div>
        <div className="flex max-[1099px]:justify-center">
          {item.priority !== null ? <PriorityChip priority={{ rank: item.priority, inherited: item.priorityInherited }} /> : <span className="due">–</span>}
        </div>
        <div className="text-right">
          {item.deadline ? <DueLabel due={{ date: item.deadline, inherited: item.deadlineInherited }} today={today} done={false} /> : <span className="due">–</span>}
        </div>
        <div className={cn(SPARE, "text-xs tabular-nums", item.days !== null && item.spare <= 0 ? "text-warn" : "text-muted")}>{spareLabel(item)}</div>
        <div className={cn("flex items-center max-[699px]:hidden", APART)} onClick={(e) => e.stopPropagation()}>
          {isLeaf && !fromChecklist ? (
            <RangeSlider value={Math.round(item.pct)} onCommit={(v) => setPct(node.id, v)} className="w-full" color={color} ariaLabel={`Percent complete of ${node.name}`} />
          ) : (
            <span className="w-full" title={fromChecklist ? "Set by the checklist" : "Rolled up from the tasks below"}>
              <ProgressBar pct={item.pct} color={color} label={node.name} />
            </span>
          )}
        </div>
        <div className="text-right text-xs tabular-nums text-muted">{Math.round(item.pct)}%</div>
      </div>
      {open && <Context item={item} siblings={siblings} />}
    </div>
  );
}

/** The branch above a task: its ancestors from the project down, then the task among its siblings. */
function Context({ item, siblings }: { item: FocusItem; siblings: DbNode[] }) {
  const rollup = useApp((s) => s.rollup);
  const select = useApp((s) => s.select);
  const selectedNodeId = useApp((s) => s.selectedNodeId);
  const color = projectColor(item.subject.color);
  const line = (n: DbNode, depth: number, kind: "ancestor" | "self" | "sibling") => {
    const pct = rollup.get(n.id)?.pct ?? 0;
    return (
      <button
        key={n.id}
        className={cn(
          "flex w-full items-center gap-2 rounded px-2 py-0.5 text-left text-xs hover:bg-[var(--panel-2)]",
          kind === "sibling" && "text-muted",
          kind === "self" && "font-medium",
          selectedNodeId === n.id && "bg-[var(--sel)]",
        )}
        style={{ paddingLeft: 8 + depth * 16 }}
        onClick={() => select(n.id)}
      >
        {depth === 0 ? <span className="dot h-2 w-2 shrink-0" style={{ background: color }} /> : <span className="shrink-0 text-muted">└</span>}
        <span className="truncate">{n.name}</span>
        {kind === "self" && <span className="shrink-0 text-xs text-muted">◀ this task</span>}
        <span className="ml-auto shrink-0 tabular-nums text-muted">{Math.round(pct)}%</span>
      </button>
    );
  };
  const depth = item.ancestors.length;
  return (
    <div className="mx-5 mb-1.5 rounded border border-app bg-panel py-1">
      {item.ancestors.map((a, i) => line(a, i, "ancestor"))}
      {(siblings.length ? siblings : [item.node]).map((s) => line(s, depth, s.id === item.node.id ? "self" : "sibling"))}
    </div>
  );
}
