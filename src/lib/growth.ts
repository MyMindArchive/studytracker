import type { DbNode, PctHistory, Session } from "../types";
import type { NodeForecast } from "./forecast";
import { childrenOf } from "./rollup";
import { fromIso } from "./time";

/**
 * Work that is not in the list yet. Half of a project often turns up while it is under way, and a sum over the list
 * cannot know that. Finished projects can: each task has the day it was added, so at any point of an old project it is
 * known how much was still missing from its list.
 *
 * Splitting a task is no new work. What is added to a group after it was split and begun is.
 */

const DAY = 864e5;
/** A project with fewer tasks, or over within less than this, says nothing about how lists grow. */
const MIN_TASKS = 3;
const MIN_SPAN = 2 * DAY;
/** With so many tasks a project counts in full. */
const FULL_TASKS = 10;
/** That nothing turns up is believed as much as this many finished projects. */
const PRIOR = 0.5;
const MAX_GROWTH = 3;
/** How much earlier or later in an old project still counts as the same point of it. */
const WINDOW = 0.1;
/** Less than this is not worth a word. */
const MIN_LATER = 0.5;

interface Point {
  /** share of the listed work that was done */
  done: number;
  /** all of the work in the end, against what was listed then */
  growth: number;
}

export interface Later {
  hours: number;
  /** finished projects it rests on */
  projects: number;
}

/** For each open project the hours that usually still turn up in it. Projects are missing when there is nothing to learn from. */
export function laterWork({ nodes, sessions, history }: { nodes: DbNode[]; sessions: Session[]; history: PctHistory[] }, forecasts: ReadonlyMap<string, NodeForecast>): Map<string, Later> {
  const kids = childrenOf(nodes);
  const roots = (kids.get(null) ?? []).filter((r) => kids.has(r.id));

  /** the first and the last sign of work on each task */
  const first = new Map<string, number>();
  const last = new Map<string, number>();
  const sign = (id: string, iso: string) => {
    const at = fromIso(iso).getTime();
    if (!Number.isFinite(at)) return;
    first.set(id, Math.min(at, first.get(id) ?? Infinity));
    last.set(id, Math.max(at, last.get(id) ?? -Infinity));
  };
  for (const s of sessions) if (s.node_id && s.actual_seconds > 0) sign(s.node_id, s.started_at);
  for (const h of history) if (h.pct > 0) sign(h.node_id, h.changed_at);
  const ticked = new Map<string, number>();
  for (const h of history) {
    const at = fromIso(h.changed_at).getTime();
    if (h.pct >= 100 && Number.isFinite(at)) ticked.set(h.node_id, Math.min(at, ticked.get(h.node_id) ?? Infinity));
  }

  const leavesOf = (n: DbNode): DbNode[] => kids.get(n.id)?.flatMap(leavesOf) ?? [n];

  /** What one finished project was like along the way, from its first hour on. */
  const course = (root: DbNode, leaves: DbNode[]): Point[] => {
    const took = leaves.flatMap((l) => forecasts.get(l.id)?.took ?? []);
    const mean = took.length ? took.reduce((a, h) => a + h, 0) / took.length : 1;
    // added on a day after the work on it began: then it was not found, only written down
    const bornAt = (n: DbNode): number => Math.min(fromIso(n.created_at).getTime(), begun(n));
    const begunAt = new Map<string, number>();
    const begun = (n: DbNode): number => {
      let at = begunAt.get(n.id);
      if (at === undefined) {
        at = (kids.get(n.id) ?? []).reduce((a, c) => Math.min(a, begun(c)), first.get(n.id) ?? Infinity);
        begunAt.set(n.id, at);
      }
      return at;
    };

    const changes: { at: number; missing: number; done: number }[] = [];
    let total = 0;
    const visit = (n: DbNode, gaps: [number, number][]) => {
      const inside = kids.get(n.id);
      if (!inside) {
        const weight = forecasts.get(n.id)?.took ?? mean;
        total += weight;
        changes.push({ at: ticked.get(n.id) ?? last.get(n.id) ?? bornAt(n), missing: 0, done: weight });
        // gaps of a group and of a task in it can overlap; a task is missing once
        let end = -Infinity;
        for (const [from, to] of gaps.sort((a, b) => a[0] - b[0])) {
          const start = Math.max(from, end);
          if (to <= start) continue;
          changes.push({ at: start, missing: weight, done: 0 }, { at: to, missing: -weight, done: 0 });
          end = to;
        }
        return;
      }
      const split = Math.min(...inside.map(bornAt));
      const planned = Math.max(split + DAY, begun(n));
      for (const c of inside) {
        const born = bornAt(c);
        visit(c, Number.isFinite(planned) && born > planned ? [...gaps, [split, born]] : gaps);
      }
    };
    visit(root, []);
    changes.sort((a, b) => a.at - b.at);

    const start = begun(root);
    if (!Number.isFinite(start) || changes[changes.length - 1].at - start < MIN_SPAN) return [];
    const points: Point[] = [];
    let missing = 0;
    let done = 0;
    for (let i = 0; i < changes.length; ) {
      const at = changes[i].at;
      if (at > start && points.length === 0) points.push(pointOf(total, missing, done));
      for (; i < changes.length && changes[i].at === at; i++) {
        missing += changes[i].missing;
        done += changes[i].done;
      }
      if (at >= start) points.push(pointOf(total, missing, done));
    }
    return points;
  };

  const courses: { points: Point[]; weight: number }[] = [];
  const open: { root: DbNode; leaves: DbNode[] }[] = [];
  for (const root of roots) {
    const leaves = leavesOf(root);
    if (leaves.some((l) => l.pct_complete < 100)) {
      open.push({ root, leaves });
      continue;
    }
    if (leaves.length < MIN_TASKS) continue;
    const points = course(root, leaves);
    if (points.length) courses.push({ points, weight: Math.min(1, leaves.length / FULL_TASKS) });
  }

  const out = new Map<string, Later>();
  if (courses.length === 0) return out;
  const weights = courses.reduce((a, c) => a + c.weight, 0);
  for (const { root, leaves } of open) {
    const took = leaves.flatMap((l) => forecasts.get(l.id)?.took ?? []);
    const mean = took.length ? took.reduce((a, h) => a + h, 0) / took.length : null;
    let listed = 0;
    let done = 0;
    for (const l of leaves) {
      const f = forecasts.get(l.id);
      const pct = Math.min(1, Math.max(0, l.pct_complete / 100));
      const hours = pct >= 1 ? (f?.took ?? mean) : f?.hoursLeft == null ? null : f.hoursLeft / (1 - pct);
      if (hours === null) continue;
      listed += hours;
      done += hours * pct;
    }
    if (listed <= 0) continue;
    const log = courses.reduce((a, c) => a + c.weight * Math.log(growthAt(c.points, done / listed)), 0) / (weights + PRIOR);
    const hours = (Math.exp(log) - 1) * listed;
    out.set(root.id, { hours: hours >= MIN_LATER ? hours : 0, projects: courses.length });
  }
  return out;
}

const pointOf = (total: number, missing: number, done: number): Point => {
  const listed = Math.max(total - missing, total / MAX_GROWTH);
  return { done: Math.min(1, Math.max(0, done / listed)), growth: Math.max(1, total / listed) };
};

/** How much an old project still grew from the point where as much of its list was done as now. */
function growthAt(points: Point[], done: number): number {
  const near = points.filter((p) => Math.abs(p.done - done) <= WINDOW);
  if (near.length) return near.reduce((a, p) => a + p.growth, 0) / near.length;
  return points.reduce((a, p) => (Math.abs(p.done - done) < Math.abs(a.done - done) ? p : a)).growth;
}
