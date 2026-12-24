import type { DbNode, PctHistory, Session } from "../types";
import { childrenOf, weightOf, type NodeRollup } from "./rollup";
import { hoursByNodeInclusive } from "./stats";
import { fromIso } from "./time";

/**
 * What the rooms of the Louvre skin show. Every item of the menu is one stop on a walk through the museum, and
 * each of its pictures is worked out here from the same data as the list beside it.
 */

/** One room of the plan: a task right under a project. */
export interface Room {
  id: string;
  name: string;
  /** how much of the project it stands for, 0 to 1 */
  share: number;
  /** 0 to 1 */
  done: number;
}
/** One wing of the plan: an open project. */
export interface Wing {
  id: string;
  name: string;
  color: string | null;
  done: number;
  rooms: Room[];
}

/**
 * The plan at the entrance: a wing for every open project, in the order of the tree. A room is as wide as its
 * task counts in the project, by whichever rule the project adds up. So the coloured part of a wing is as large
 * as the percent of the project.
 */
export function floorPlan(nodes: DbNode[], rollup: Map<string, NodeRollup>): Wing[] {
  const kids = childrenOf(nodes);
  const done = (id: string) => (rollup.get(id)?.pct ?? 0) / 100;
  return (kids.get(null) ?? [])
    .filter((p) => done(p.id) < 1)
    .map((p) => {
      const tasks = kids.get(p.id) ?? [];
      const mode = rollup.get(p.id)?.mode;
      const counted = tasks.map((t) => (mode === "weight" ? weightOf(t) : mode === "effort" ? (rollup.get(t.id)?.estTotal ?? 0) : 1));
      // nothing to go by: a project by effort falls back on its leaves, one by weight on equal shares
      const parts = counted.some((c) => c > 0) ? counted : tasks.map((t) => (mode === "effort" ? (rollup.get(t.id)?.leafCount ?? 1) : 1));
      const all = parts.reduce((a, c) => a + c, 0);
      const rooms = tasks.map((t, i) => ({ id: t.id, name: t.name, share: parts[i] / all, done: done(t.id) })).filter((r) => r.share > 0);
      return { id: p.id, name: p.name, color: p.color, done: done(p.id), rooms: rooms.length > 0 ? rooms : [{ id: p.id, name: p.name, share: 1, done: done(p.id) }] };
    });
}

/** With more tasks than this a project needs more room, or its parts get too thin to point at. */
const MANY_TASKS = 7;

/**
 * Which projects get more room, from the number of tasks in each. As many as `fits` allows for the number of small
 * and of large ones: those with the most tasks first, and those with as many alike.
 */
export function roomier(tasks: number[], fits: (small: number, large: number) => boolean): boolean[] {
  const least = [...new Set(tasks.filter((n) => n > MANY_TASKS))].sort((a, b) => a - b);
  const from = least.find((n) => fits(tasks.filter((t) => t < n).length, tasks.filter((t) => t >= n).length)) ?? Infinity;
  return tasks.map((n) => n >= from);
}

/** One room as it is drawn: a task, or several without walls between them. */
export interface Hall extends Room {
  tasks: Room[];
}

/** So many tasks of a large project keep a room of their own. */
const OWN_ROOMS = 3;

/**
 * The rooms of a wing as they are drawn. A project with many tasks keeps apart only those that matter now: the one
 * the way leads to, those that are begun, then the next ones. What is done is one hall before them, what is left one
 * hall after them. A hall is as wide as its tasks together, so the colour still covers the percent of the project.
 */
export function halls(rooms: Room[], to: string | null): Hall[] {
  const own = (r: Room): Hall => ({ ...r, tasks: [r] });
  if (rooms.length <= MANY_TASKS) return rooms.map(own);
  const open = rooms.filter((r) => r.done < 1 || r.id === to);
  const first = (r: Room) => (r.id === to ? 0 : r.done > 0 ? 1 : 2);
  const near = new Set([...open].sort((a, b) => first(a) - first(b)).slice(0, OWN_ROOMS));
  const hall = (tasks: Room[]): Hall[] => {
    if (tasks.length < 2) return tasks.map(own);
    const share = tasks.reduce((a, r) => a + r.share, 0);
    return [{ id: `${tasks[0].id}+`, name: tasks.map((r) => r.name).join(", "), share, done: tasks.reduce((a, r) => a + r.share * r.done, 0) / share, tasks }];
  };
  return [...hall(rooms.filter((r) => !open.includes(r))), ...rooms.filter((r) => near.has(r)).map(own), ...hall(open.filter((r) => !near.has(r)))];
}

/** The room a task is in: the task itself or the one above it right under its project. */
export function roomOf(id: string | null, nodes: DbNode[]): string | null {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  let at = id === null ? undefined : byId.get(id);
  while (at?.parent_id && byId.get(at.parent_id)?.parent_id) at = byId.get(at.parent_id);
  return at?.id ?? null;
}

/**
 * Moves marks on a line apart until each is `gap` from the next, together as little as possible, and keeps them
 * between `from` and `to`. In the order they came in.
 */
export function spread(at: number[], gap: number, from = -Infinity, to = Infinity): number[] {
  const order = at.map((_, i) => i).sort((a, b) => at[a] - at[b]);
  // with the gaps taken out, marks that stand too close share their middle
  const blocks: { sum: number; n: number }[] = [];
  order.forEach((i, k) => {
    blocks.push({ sum: at[i] - k * gap, n: 1 });
    while (blocks.length > 1 && blocks.at(-2)!.sum / blocks.at(-2)!.n >= blocks.at(-1)!.sum / blocks.at(-1)!.n) {
      const last = blocks.pop()!;
      blocks.at(-1)!.sum += last.sum;
      blocks.at(-1)!.n += last.n;
    }
  });
  const out = [...at];
  const top = to - (at.length - 1) * gap;
  let k = 0;
  for (const b of blocks) for (let j = 0; j < b.n; j++, k++) out[order[k]] = Math.max(from, Math.min(top, b.sum / b.n)) + k * gap;
  return out;
}

/**
 * Which mark every point gets, so that no two of the lines between them cross. It starts from the order given and swaps
 * the marks of any two lines that do. A swap always makes the two lines shorter together, so this comes to an end.
 */
export function uncross(from: [number, number][], to: [number, number][]): number[] {
  const at = from.map((_, i) => i);
  const side = (a: number[], b: number[], c: number[]) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  const cross = (i: number, j: number) => {
    const [a, b, c, d] = [from[i], to[at[i]], from[j], to[at[j]]];
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  };
  for (let again = true; again; ) {
    again = false;
    for (let i = 0; i < at.length; i++)
      for (let j = i + 1; j < at.length; j++)
        if (cross(i, j)) {
          [at[i], at[j]] = [at[j], at[i]];
          again = true;
        }
  }
  return at;
}

/** A project that is done, for the green room. */
export interface FinishedWork {
  id: string;
  name: string;
  color: string | null;
  /** when the last of its tasks reached 100% */
  on: Date;
  hours: number;
}

/** Every project at 100%, the last one finished first. */
export function finishedWorks(nodes: DbNode[], rollup: Map<string, NodeRollup>, history: PctHistory[], sessions: Session[]): FinishedWork[] {
  const done = (childrenOf(nodes).get(null) ?? []).filter((p) => (rollup.get(p.id)?.pct ?? 0) >= 100);
  if (done.length === 0) return [];
  const kids = childrenOf(nodes);
  const hours = hoursByNodeInclusive(nodes, sessions);
  const reached = new Map<string, string>();
  for (const h of history) if (h.pct >= 100 && h.changed_at > (reached.get(h.node_id) ?? "")) reached.set(h.node_id, h.changed_at);
  const last = (n: DbNode): string => [reached.get(n.id) ?? "", ...(kids.get(n.id) ?? []).map(last)].reduce((a, b) => (a > b ? a : b));
  return done
    .map((p) => ({ id: p.id, name: p.name, color: p.color, on: fromIso(last(p) || p.updated_at), hours: hours.get(p.id) ?? 0 }))
    .sort((a, b) => b.on.getTime() - a.on.getTime());
}
