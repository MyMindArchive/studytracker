import type { DbNode, Priority } from "../types";
import { priorityOfRank } from "../types";
import { childrenOf, hoursPerUnit, type NodeRollup } from "./rollup";
import type { NodeForecast } from "./forecast";
import { daysUntil } from "./treeSort";

/**
 * The Focus list: a flat view of what you said matters, without the tree.
 *
 * A node is "marked" when it carries its own priority or its own deadline.
 * The list shows the deepest marked node that is still open: if Chapter 1 is
 * Urgent and Part A inside it is Urgent too, only Part A is listed, because
 * it is the more precise answer to "what should I work on". When Part A is
 * finished Chapter 1 comes back, since whatever is left in it is now the most
 * precise thing that is marked.
 */
export type FocusSort = "combined" | "priority" | "due";

export const FOCUS_SORT_OPTIONS: { id: FocusSort; label: string; hint: string }[] = [
  { id: "combined", label: "Combined", hint: "Fewest spare days first, with a head start for higher priority" },
  { id: "priority", label: "Priority", hint: "Highest priority first, then the earliest deadline" },
  { id: "due", label: "Deadline", hint: "Earliest deadline first, then the highest priority" },
];

export function isFocusSort(v: unknown): v is FocusSort {
  return v === "combined" || v === "priority" || v === "due";
}

/**
 * How many days earlier each level counts in the combined order. Up to High the
 * head start is short enough that a nearer deadline still wins; Urgent is a
 * week and Emergency two, because that is what the words mean.
 */
export const HEAD_START_DAYS: Record<Priority, number> = { low: 1, medium: 2, high: 3, urgent: 7, emergency: 14 };

/** A marked task with no deadline ranks as if it were this far out. */
export const NO_DEADLINE_DAYS = 14;

/** Where overdue work stands: before anything that can still be on time. */
const OVERDUE_DAYS = -1;

export interface FocusItem {
  node: DbNode;
  /** top-level project */
  subject: DbNode;
  /** ancestors from the project down to the direct parent; empty for a project */
  ancestors: DbNode[];
  /** own priority rank, else the nearest ancestor's */
  priority: number | null;
  priorityInherited: boolean;
  /** own deadline, else the nearest ancestor's */
  deadline: string | null;
  deadlineInherited: boolean;
  /** days until the deadline, negative when overdue */
  days: number | null;
  pct: number;
  blocked: boolean;
  /** has a deadline, but how long all or some of its work takes is not known */
  noEstimate: boolean;
  /** work left in hours, as far as it is known; 0 when nothing is */
  workHours: number;
  /** the same in days at the daily target */
  workDays: number;
  /** days it can wait and still be finished on time (see spareDays) */
  spare: number;
  /** days its priority moves it forward */
  headStart: number;
  /** spare − headStart; the combined order is this, smallest first */
  rankDays: number;
}

export interface FocusContext {
  nodes: DbNode[];
  rollup: Map<string, NodeRollup>;
  dailyTargetHours: number;
  today: Date;
  /** hours left per node (see forecast.ts); without it the estimates alone count */
  forecast?: ReadonlyMap<string, NodeForecast>;
}

/** Days a stored rank moves a task forward; nothing set moves it nowhere. */
export function headStartDays(rank: number | null): number {
  const level = priorityOfRank(rank);
  return level ? HEAD_START_DAYS[level.id] : 0;
}

/**
 * Days a task can wait and still be finished on time: the days left, today
 * included, minus the days its remaining work takes at the daily target.
 *
 * Everything is in days on one scale. The version before this scored estimated
 * work in hours per day and unestimated work on the calendar, so leaving the
 * estimate out could move a task up. Here work nothing is known about counts as none,
 * which can only move it down. Work that no longer fits stops at 0, and overdue
 * work is one step before that however late or large it is.
 */
export function spareDays(days: number | null, workDays: number): number {
  if (days === null) return NO_DEADLINE_DAYS;
  if (days < 0) return OVERDUE_DAYS;
  return Math.max(0, days + 1 - workDays);
}

export function focusItems(ctx: FocusContext): FocusItem[] {
  const kids = childrenOf(ctx.nodes);
  const done = (id: string) => (ctx.rollup.get(id)?.pct ?? 0) >= 100;
  const marked = (n: DbNode) => n.priority !== null || n.deadline !== null;
  const out: FocusItem[] = [];

  /** Returns true when this subtree holds an open marked node (so the parent is covered). */
  const visit = (n: DbNode, ancestors: DbNode[]): boolean => {
    const path = [...ancestors, n];
    let covered = false;
    for (const c of kids.get(n.id) ?? []) if (visit(c, path)) covered = true;
    const open = !done(n.id);
    if (marked(n) && open && !covered) out.push(build(n, ancestors));
    return covered || (marked(n) && open);
  };

  const build = (n: DbNode, ancestors: DbNode[]): FocusItem => {
    const subject = ancestors[0] ?? n;
    const fromAbove = <T,>(pick: (x: DbNode) => T | null): { value: T | null; inherited: boolean } => {
      const own = pick(n);
      if (own !== null) return { value: own, inherited: false };
      for (let i = ancestors.length - 1; i >= 0; i--) {
        const v = pick(ancestors[i]);
        if (v !== null) return { value: v, inherited: true };
      }
      return { value: null, inherited: false };
    };
    const pr = fromAbove((x) => x.priority);
    const dl = fromAbove((x) => x.deadline);
    const r = ctx.rollup.get(n.id);
    const days = dl.value ? daysUntil(dl.value, ctx.today) : null;
    const factor = hoursPerUnit(subject);
    const learned = ctx.forecast?.get(n.id);
    const estimated = r && r.estTotal > 0 && factor !== null ? r.leftTotal * factor : null;
    const remainingHours = ctx.forecast ? (learned?.hoursLeft ?? null) : estimated;
    const workHours = remainingHours ?? 0;
    const workDays = workHours / (ctx.dailyTargetHours > 0 ? ctx.dailyTargetHours : 4);
    const spare = spareDays(days, workDays);
    const headStart = headStartDays(pr.value);
    return {
      node: n,
      subject,
      ancestors,
      priority: pr.value,
      priorityInherited: pr.inherited,
      deadline: dl.value,
      deadlineInherited: dl.inherited,
      days,
      pct: r?.pct ?? 0,
      blocked: n.status === "blocked",
      noEstimate: days !== null && (remainingHours === null || (learned?.unknown ?? 0) > 0),
      workHours,
      workDays,
      spare,
      headStart,
      rankDays: spare - headStart,
    };
  };

  for (const root of kids.get(null) ?? []) visit(root, []);
  return out;
}

export function sortFocus(items: FocusItem[], key: FocusSort): FocusItem[] {
  const byDue = (a: FocusItem, b: FocusItem) => {
    if (a.deadline === b.deadline) return 0;
    if (a.deadline === null) return 1;
    if (b.deadline === null) return -1;
    return a.deadline < b.deadline ? -1 : 1;
  };
  const byPriority = (a: FocusItem, b: FocusItem) => {
    if (a.priority === b.priority) return 0;
    if (a.priority === null) return 1;
    if (b.priority === null) return -1;
    return b.priority - a.priority;
  };
  const byName = (a: FocusItem, b: FocusItem) => a.node.name.localeCompare(b.node.name, undefined, { sensitivity: "base", numeric: true });
  const cmp = (a: FocusItem, b: FocusItem): number => {
    // Blocked work cannot be picked up, so it waits at the bottom whatever the order.
    if (a.blocked !== b.blocked) return a.blocked ? 1 : -1;
    switch (key) {
      case "priority":
        return byPriority(a, b) || byDue(a, b) || byName(a, b);
      case "due":
        return byDue(a, b) || byPriority(a, b) || byName(a, b);
      default:
        return a.rankDays - b.rankDays || byDue(a, b) || byPriority(a, b) || byName(a, b);
    }
  };
  return [...items].sort(cmp);
}

/** The first few things to work on next, in combined order, leaving blocked work out. */
export function upNext(ctx: FocusContext, limit = 5): FocusItem[] {
  return sortFocus(focusItems(ctx), "combined")
    .filter((i) => !i.blocked)
    .slice(0, limit);
}
