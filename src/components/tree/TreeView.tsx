import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { Plus, ChevronsDownUp, ChevronsUpDown, ArrowUpDown, X } from "lucide-react";
import { startOfDay } from "date-fns";
import { useApp } from "../../store/app";
import { childrenOf } from "../../lib/rollup";
import type { DbNode } from "../../types";
import { TreeRow } from "./TreeRow";
import { NodeDetail } from "./NodeDetail";
import { Modal } from "../ui/Modal";
import { EmptyFigure } from "../ui/EmptyFigure";
import { treeFinding } from "../../lib/findings";
import { leftIn } from "../../lib/forecast";
import { ViewHeader } from "../layout/ViewHeader";
import { creditedSessions } from "../../lib/stats";
import { ROLLUP_LABEL } from "../../lib/rollup";
import { effectiveDeadlines, effectivePriorities, sortSiblings, TREE_SORT_OPTIONS, type EffectiveDeadline, type EffectivePriority } from "../../lib/treeSort";
import { upNext } from "../../lib/focus";
import { tracksOf, type Track } from "../../lib/track";
import { floorPlan, roomOf } from "../../lib/walk";
import { Plan } from "../walk/Plan";
import { Chest } from "../kyoto/Chest";
import { cn } from "../../lib/cn";
import { clamp, isNumber, PANE, paneFit, readJson, useHorizontalDrag, useWidth, writeJson } from "../../lib/resize";
import { Worn } from "../ui/Worn";

export interface FlatRow {
  node: DbNode;
  hasChildren: boolean;
  expanded: boolean;
  track: Track;
}

/* ------------------------------------------------------------ column widths */

type ColKey = "pct" | "est" | "weight" | "due";
type ColWidths = Record<ColKey, number>;

const COL_DEFAULT: ColWidths = { pct: 56, est: 76, weight: 56, due: 84 };
const COL_MIN: ColWidths = { pct: 48, est: 64, weight: 48, due: 64 };
const COL_MAX = 480;
/**
 * Who gets the room that the numbers leave, in this order: names up to where most of them fit,
 * then bars, then long names, then longer bars. Past that the row stops growing, because a name
 * and its bar that are half a screen apart no longer read as one row.
 */
const NAME = { min: 160, most: 352, max: 544 };
const PROGRESS = { min: 100, normal: 180, max: 352 };
/** Left and right of every row, 1.25rem each: the edge all screens share. */
const ROW_PADDING = 40;
/** The list keeps this much beside a docked details pane. */
const LIST_MIN = 750;
const COLS_KEY = "studytracker.tree_cols";
const DETAIL_KEY = "studytracker.tree_detail_w";

const isColWidths = (v: unknown): v is ColWidths =>
  typeof v === "object" && v !== null && (Object.keys(COL_DEFAULT) as ColKey[]).every((k) => typeof (v as Record<string, unknown>)[k] === "number");

export function TreeView() {
  const nodes = useApp((s) => s.nodes);
  const sessions = useApp((s) => s.sessions);
  const root = useApp((s) => s.root);
  const rollup = useApp((s) => s.rollup);
  const forecast = useApp((s) => s.forecast);
  const expanded = useApp((s) => s.expanded);
  const subjectFilter = useApp((s) => s.subjectFilter);
  const setSubjectFilter = useApp((s) => s.setSubjectFilter);
  const treeSort = useApp((s) => s.treeSort);
  const setTreeSort = useApp((s) => s.setTreeSort);
  const selectedNodeId = useApp((s) => s.selectedNodeId);
  const addSubject = useApp((s) => s.addSubject);
  const expandAll = useApp((s) => s.expandAll);
  const deleteNode = useApp((s) => s.deleteNode);
  const rollupMode = useApp((s) => s.settings.rollup_mode);
  const [pendingDelete, setPendingDelete] = useState<DbNode | null>(null);

  const kids = useMemo(() => childrenOf(nodes), [nodes]);
  const subjects = kids.get(null) ?? [];
  const deadlines = useMemo(() => effectiveDeadlines(kids, (id) => (rollup.get(id)?.pct ?? 0) >= 100), [kids, rollup]);
  const priorities = useMemo(() => effectivePriorities(kids, (id) => (rollup.get(id)?.pct ?? 0) >= 100), [kids, rollup]);
  const todayMs = startOfDay(new Date()).getTime();

  const rows = useMemo(() => {
    const ctx = { rollup, deadlines, priorities, today: new Date(todayMs), forecast };
    const out: Omit<FlatRow, "track">[] = [];
    const walk = (parent: string | null) => {
      for (const n of sortSiblings(kids.get(parent) ?? [], treeSort, ctx)) {
        if (parent === null && subjectFilter && n.id !== subjectFilter) continue;
        const ch = kids.get(n.id) ?? [];
        const isOpen = expanded.has(n.id);
        out.push({ node: n, hasChildren: ch.length > 0, expanded: isOpen });
        if (isOpen) walk(n.id);
      }
    };
    walk(null);
    const tracks = tracksOf(out.map((r) => r.node.depth));
    return out.map((r, i) => ({ ...r, track: tracks[i] }));
  }, [kids, expanded, subjectFilter, treeSort, rollup, deadlines, priorities, todayMs, forecast]);

  /**
   * Weight only means something to a child whose parent rolls up by weight, so
   * the column exists only when some node in the tree is actually in that case.
   * Read across every node rather than the visible rows, or collapsing a group
   * would make the column disappear and come back.
   */
  const showWeight = useMemo(
    () => nodes.some((n) => n.parent_id !== null && rollup.get(n.parent_id)?.mode === "weight"),
    [nodes, rollup],
  );

  // the plan above the list: the way leads to the open task, or else to the next one
  const dailyTarget = useApp((s) => s.settings.daily_target_hours);
  const wings = useMemo(() => floorPlan(nodes, rollup).filter((w) => !subjectFilter || w.id === subjectFilter), [nodes, rollup, subjectFilter]);
  const next = useMemo(() => upNext({ nodes, rollup, dailyTargetHours: dailyTarget, today: new Date(todayMs), forecast }, 1)[0]?.node.id ?? null, [nodes, rollup, dailyTarget, forecast, todayMs]);
  const openRoom = useMemo(() => roomOf(selectedNodeId, nodes), [selectedNodeId, nodes]);
  const nextRoom = useMemo(() => roomOf(next, nodes), [next, nodes]);
  /** to the row of `id`, or to what is in it, if it is to be unfolded */
  const goTo = useCallback((id: string, unfold = false) => {
    const parent = unfold ? id : useApp.getState().nodes.find((n) => n.id === id)?.parent_id;
    if (parent) useApp.setState((s) => ({ expanded: new Set(s.expanded).add(parent) }));
    useApp.getState().select(id);
    requestAnimationFrame(() => document.querySelector(`[data-node="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "nearest" }));
  }, []);

  /** the task whose drawer is under the pointer; when its project is folded up, the project lights up instead */
  const [pointed, setPointed] = useState<string | null>(null);
  const pointedRow = useMemo(() => {
    if (pointed === null || rows.some((r) => r.node.id === pointed)) return pointed;
    return nodes.find((n) => n.id === pointed)?.parent_id ?? null;
  }, [pointed, rows, nodes]);

  const totalHours = useMemo(() => creditedSessions(sessions).reduce((a, s) => a + s.actual_seconds, 0) / 3600, [sessions]);

  // Keep selection valid
  useEffect(() => {
    if (selectedNodeId && !nodes.some((n) => n.id === selectedNodeId)) useApp.getState().select(null);
  }, [nodes, selectedNodeId]);

  const requestDelete = useCallback((n: DbNode) => {
    const { nodes, sessions } = useApp.getState();
    const hasKids = nodes.some((c) => c.parent_id === n.id);
    const hasSessions = sessions.some((s) => s.node_id === n.id);
    if (hasKids || hasSessions) setPendingDelete(n);
    else deleteNode(n.id);
  }, [deleteNode]);

  const allIds = nodes.filter((n) => (kids.get(n.id) ?? []).length > 0).map((n) => n.id);
  // what is seen to be open: a group folded away inside its project stays in `expanded` for when that opens again
  const anyExpanded = rows.some((r) => r.hasChildren && r.expanded);
  const manual = treeSort === "manual";
  const sortOption = TREE_SORT_OPTIONS.find((o) => o.id === treeSort) ?? TREE_SORT_OPTIONS[0];

  /* ---------------------------------------------------- resizable layout */
  const [cols, setCols] = useState<ColWidths>(() => readJson(COLS_KEY, COL_DEFAULT, isColWidths));
  const [detailW, setDetailW] = useState<number>(() => clamp(readJson(DETAIL_KEY, PANE.normal, isNumber), PANE.min, PANE.max));
  const colsRef = useRef(cols);
  colsRef.current = cols;
  const detailRef = useRef(detailW);
  detailRef.current = detailW;
  const drag = useHorizontalDrag();
  const [bodyRef, room] = useWidth<HTMLDivElement>();
  /** null: no room for both, so the pane lies over the tree and opens only while something is selected */
  const paneW = paneFit(room, detailW, LIST_MIN);

  const startColResize = (e: ReactPointerEvent, key: ColKey) => {
    const from = colsRef.current[key];
    drag.start(
      e,
      key,
      (dx) => setCols((c) => ({ ...c, [key]: clamp(Math.round(from + dx), COL_MIN[key], COL_MAX) })),
      () => writeJson(COLS_KEY, colsRef.current),
    );
  };
  const resetCol = (key: ColKey) => {
    const next = { ...colsRef.current, [key]: COL_DEFAULT[key] };
    setCols(next);
    writeJson(COLS_KEY, next);
  };
  const startPaneResize = (e: ReactPointerEvent) => {
    const from = paneW ?? detailRef.current;
    drag.start(
      e,
      "pane",
      (dx) => setDetailW(clamp(Math.round(from - dx), PANE.min, PANE.max)),
      () => writeJson(DETAIL_KEY, detailRef.current),
    );
  };

  const gridStyle = useMemo<CSSProperties>(() => {
    const weightCol = showWeight ? `${cols.weight}px ` : "";
    const gaps = (showWeight ? 5 : 4) * 12; // column-gap 0.75rem between the columns
    const taken = cols.pct + cols.est + (showWeight ? cols.weight : 0) + cols.due + gaps + ROW_PADDING;
    const room = `100cqw - ${taken}px`; // cqw: the list, not the window
    const name = `clamp(${NAME.min}px, max(min(${NAME.most}px, ${room} - ${PROGRESS.min}px), ${room} - ${PROGRESS.normal}px), ${NAME.max}px)`;
    return {
      "--tree-cols": `${name} minmax(${PROGRESS.min}px,${PROGRESS.max}px) ${cols.pct}px ${cols.est}px ${weightCol}${cols.due}px`,
      "--tree-min-w": `${NAME.min + PROGRESS.min + taken}px`,
    } as CSSProperties;
  }, [cols, showWeight]);

  // plain render helper (not a component) so header cells keep their identity across renders
  const resizer = (col: ColKey) => (
    <span
      className="col-resizer"
      data-active={drag.active === col}
      title="Drag to resize · double-click to reset"
      onPointerDown={(e) => startColResize(e, col)}
      onDoubleClick={(e) => {
        e.stopPropagation();
        resetCol(col);
      }}
      onClick={(e) => e.stopPropagation()}
    />
  );

  return (
    <div className="flex h-full flex-col">
      <ViewHeader title="Tree" finding={treeFinding(root, totalHours, leftIn(subjects.flatMap((s) => ((rollup.get(s.id)?.pct ?? 0) < 100 && forecast.get(s.id)) || [])))} hint={`Projects combine by ${ROLLUP_LABEL[rollupMode].toLowerCase()}`}>
        <label className="flex items-center gap-1 text-xs text-muted" title={sortOption.hint}>
          <ArrowUpDown size={14} className={cn(!manual && "text-fg")} aria-hidden />
          <select className={cn("input", !manual && "font-medium")} value={treeSort} onChange={(e) => setTreeSort(e.target.value as typeof treeSort)} aria-label="Sort tree">
            {TREE_SORT_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <select className="input max-w-56 min-w-0 truncate" value={subjectFilter ?? ""} onChange={(e) => setSubjectFilter(e.target.value || null)} aria-label="Filter by project">
          <option value="">All projects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <button
          className="btn btn-ghost btn-sm"
          title={anyExpanded ? "Collapse all" : "Expand all"}
          onClick={() => (anyExpanded ? useApp.setState({ expanded: new Set() }) : expandAll(allIds))}
        >
          {anyExpanded ? <ChevronsDownUp size={16} /> : <ChevronsUpDown size={16} />}
        </button>
        <button className="btn btn-primary" onClick={() => addSubject()}>
          <Plus size={14} /> Project
        </button>
      </ViewHeader>

      <div ref={bodyRef} className="relative flex min-h-0 flex-1">
        <section className="list-pane @container min-w-0 flex-1 overflow-auto" onClick={(e) => e.target === e.currentTarget && useApp.getState().select(null)}>
          {rows.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center text-muted">
              <EmptyFigure />
              <h2 className="h1 text-2xl text-fg">Start with your first project</h2>
              <p className="max-w-sm text-sm">A course, a paper, an exam. Add its chapters and tasks below it, and the app keeps the percent and the hours.</p>
              <button className="btn btn-primary" onClick={() => addSubject()}>
                <Plus size={14} /> New project
              </button>
              <p className="text-xs">
                Tip: press <span className="kbd">N</span> anywhere to add a task inside the selected project, or below the selected task.
              </p>
            </div>
          ) : (
            <>
            <Worn by="louvre">
              <Plan wings={wings} to={openRoom ?? nextRoom} here={openRoom !== null} onOpen={goTo} onPoint={setPointed} />
            </Worn>
            <Worn by="kyoto">
              <Chest wings={wings} to={openRoom ?? nextRoom} here={openRoom !== null} onOpen={goTo} onPoint={setPointed} />
            </Worn>
            <div className="py-2" style={gridStyle}>
              <div className="table-head tree-grid px-5 pb-1">
                <span>Name</span>
                <span>Progress</span>
                <span className="relative text-right">
                  %{resizer("pct")}
                </span>
                <span className="relative pr-9 text-right" title="Estimated effort">
                  Est.
                  {resizer("est")}
                </span>
                {showWeight && (
                  <span className="relative text-right" title="Share among siblings, used by the custom-weights roll-up">
                    Weight
                    {resizer("weight")}
                  </span>
                )}
                <span className="relative text-right" title="Own deadline, or the earliest deadline among the tasks below (shown in italics)">
                  Due
                  {resizer("due")}
                </span>
              </div>
              {!manual && (
                <p className="px-5 pb-1 text-xs text-muted">
                  Sorted by {sortOption.label.toLowerCase()} within each group. Switch to manual order to drag rows.
                </p>
              )}
              {rows.map((r) => (
                <TreeRow
                  key={r.node.id}
                  row={r}
                  due={deadlines.get(r.node.id) as EffectiveDeadline | undefined}
                  priority={priorities.get(r.node.id) as EffectivePriority | undefined}
                  today={todayMs}
                  manual={manual}
                  showWeight={showWeight}
                  next={r.node.id === next}
                  pointed={r.node.id === pointedRow}
                  onDelete={requestDelete}
                />
              ))}
            </div>
            </>
          )}
        </section>
        {paneW === null ? (
          selectedNodeId && (
            <aside className="drawer absolute inset-y-0 right-0 z-20 overflow-y-auto border-l border-app bg-panel" style={{ width: Math.min(detailW, PANE.drawer) }}>
              <div className="panel-head sticky top-0 z-10 flex items-center justify-between py-1.5 pl-4 pr-2">
                <span className="table-head">Details</span>
                <button className="btn btn-ghost btn-sm" onClick={() => useApp.getState().select(null)} aria-label="Close details" title="Close (Esc)">
                  <X size={14} />
                </button>
              </div>
              <NodeDetail onDelete={requestDelete} />
            </aside>
          )
        ) : (
          <>
            <div
              className="pane-splitter"
              data-active={drag.active === "pane"}
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize details pane"
              title="Drag to resize · double-click to reset"
              onPointerDown={startPaneResize}
              onDoubleClick={() => {
                setDetailW(PANE.normal);
                writeJson(DETAIL_KEY, PANE.normal);
              }}
            />
            <aside className="shrink-0 overflow-y-auto border-l border-app bg-panel" style={{ width: paneW }}>
              <NodeDetail onDelete={requestDelete} />
            </aside>
          </>
        )}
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
