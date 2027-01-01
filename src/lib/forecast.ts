import { differenceInCalendarDays, startOfDay } from "date-fns";
import type { DbNode, PctHistory, Session } from "../types";
import { laterWork } from "./growth";
import { childrenOf, hoursPerUnit, subjectIndex, type NodeRollup } from "./rollup";
import { dayKey, fromIso } from "./time";

/**
 * How many hours are left, learned from the hours that finished work took.
 *
 * Only tasks without children are forecast. A parent is the sum of what is in it, so nothing counts twice and a group
 * with many small tasks is not taken for one task. Nobody has to estimate: a task is expected to take what the ones like
 * it took, and its own hours take over as it moves. An estimate that was typed is used, corrected by how far the
 * finished estimates were off.
 */

/** Less than this is a timer started by mistake, or work that was done without it. */
const MIN_HOURS = 5 / 60;
/** A move smaller than this says nothing about the speed. */
const MIN_MOVE = 0.05;
/** With nothing else to go by, less than this much of a task is no speed either: 3h for a first 5% are not 60h. */
const MIN_ALONE = 0.2;
/** What is usual elsewhere weighs as much as this many finished tasks from nearer by. */
const PRIOR_TASKS = 1;
/** What is usual weighs as much as this share of the task itself. Its own hours know more, so it is little. */
const PRIOR_SHARE = 0.25;
/** An estimate is trusted as if this many finished ones had been exactly right. */
const PRIOR_RATIO = 2;
const MAX_RATIO = 4;
/** Hours without a word on the progress never use up a task: this much of it, or of them, is still to come. */
const FLOOR = 0.2;

/** What a forecast goes by, the nearest first. */
export type Basis = "own" | "siblings" | "project" | "all" | "estimate";

export interface NodeForecast {
  /** 0 when finished; null when nothing says how long any of it takes */
  hoursLeft: number | null;
  /** open tasks in it, or itself, that have no forecast: with any of them `hoursLeft` is the least it can be */
  unknown: number;
  /** null for a parent, for finished work and without a forecast */
  basis: Basis | null;
  /** how many other tasks the forecast rests on */
  samples: number;
  /** hours logged since the progress was last said */
  since: number;
  /** a task's own hours for all of it, at the speed so far; null without any */
  took: number | null;
  /** for a project: hours that usually still turn up in it and are in no task yet (see growth.ts). Not part of `hoursLeft`. */
  later: number;
  /** how many finished projects `later` rests on; 0 when there is none to learn from */
  laterFrom: number;
}

export interface ForecastInput {
  nodes: DbNode[];
  sessions: Session[];
  history: PctHistory[];
  /** from this moment on a new task starts without an estimate; an older one of exactly 1 was filled in by the app */
  estimatesSince: string;
}

/** Older versions gave every new task an estimate of 1, which says nothing about the task. */
export function isFilledIn(n: DbNode, estimatesSince: string): boolean {
  return n.est_effort === 1 && n.created_at < estimatesSince;
}

interface Work {
  at: number;
  hours: number;
}
/** Hours against the share of a task they finished. */
interface Sum {
  h: number;
  p: number;
  n: number;
}
interface Leaf {
  node: DbNode;
  subject: string;
  /** 0..1 */
  pct: number;
  /** its hours up to the last word on the progress, and how far they brought it */
  h: number;
  move: number;
  since: number;
  known: boolean;
  /** hours estimated, or null */
  est: number | null;
}

const empty = (): Sum => ({ h: 0, p: 0, n: 0 });
const add = (m: Map<string, Sum>, key: string, h: number, p: number) => {
  const s = m.get(key) ?? empty();
  s.h += h;
  s.p += p;
  s.n++;
  m.set(key, s);
};
/** The sum without one of the tasks in it. */
const without = (s: Sum | undefined, own: { h: number; p: number } | null): Sum =>
  !s ? empty() : own ? { h: Math.max(0, s.h - own.h), p: Math.max(0, s.p - own.p), n: s.n - 1 } : s;
const total = (list: Work[]) => list.reduce((a, w) => a + w.hours, 0);

export function forecast({ nodes, sessions, history, estimatesSince }: ForecastInput): Map<string, NodeForecast> {
  const kids = childrenOf(nodes);
  const subjects = subjectIndex(nodes);

  const work = new Map<string, Work[]>();
  for (const s of sessions) {
    if (!s.node_id || !(s.actual_seconds > 0)) continue;
    const at = fromIso(s.started_at).getTime();
    if (!Number.isFinite(at)) continue;
    const list = work.get(s.node_id);
    const w = { at, hours: s.actual_seconds / 3600 };
    if (list) list.push(w);
    else work.set(s.node_id, [w]);
  }
  const said = new Map<string, { at: number; pct: number }[]>();
  for (const h of history) {
    const at = fromIso(h.changed_at).getTime();
    if (!Number.isFinite(at)) continue;
    const list = said.get(h.node_id);
    if (list) list.push({ at, pct: h.pct / 100 });
    else said.set(h.node_id, [{ at, pct: h.pct / 100 }]);
  }
  for (const list of said.values()) list.sort((a, b) => a.at - b.at);
  const pctAt = (id: string, at: number) => {
    let pct = 0;
    for (const e of said.get(id) ?? []) {
      if (e.at >= at) break;
      pct = e.pct;
    }
    return pct;
  };
  const lastSaid = (n: DbNode) => said.get(n.id)?.at(-1)?.at ?? (n.pct_complete > 0 ? fromIso(n.created_at).getTime() : -Infinity);

  /** When a finished task was finished: the first of the last words that all say so. */
  const finishedAt = (id: string) => {
    const list = said.get(id) ?? [];
    let i = list.length;
    while (i > 0 && list[i - 1].pct >= 1) i--;
    return list[i]?.at ?? Infinity;
  };

  /* ---- what each task has taken so far */

  const leaves = new Map<string, Leaf>();
  const first = new Map<string, number>();
  /** finished before its hours were typed in, so they are all of it */
  const late = new Set<string>();
  for (const n of nodes) {
    if (kids.has(n.id)) continue;
    const subject = subjects.get(n.id);
    if (!subject) continue;
    const pct = Math.min(1, Math.max(0, n.pct_complete / 100));
    const until = pct >= 1 ? finishedAt(n.id) : lastSaid(n);
    const mine = work.get(n.id) ?? [];
    let counted = mine.filter((w) => w.at <= until);
    // Going over finished work again is not what it took. But with no hours from before, these are the ones it took.
    if (pct >= 1 && total(counted) < MIN_HOURS && total(mine) >= MIN_HOURS) {
      counted = mine;
      late.add(n.id);
    }
    if (counted.length) first.set(n.id, counted.reduce((a, w) => Math.min(a, w.at), Infinity));
    const unit = hoursPerUnit(subject);
    const typed = n.est_effort !== null && n.est_effort > 0 && unit !== null && !isFilledIn(n, estimatesSince);
    leaves.set(n.id, { node: n, subject: subject.id, pct, h: total(counted), move: 0, since: total(mine) - total(counted), known: false, est: typed ? n.est_effort! * unit : null });
  }

  const below = new Map<string, Leaf[]>();
  const leavesOf = (id: string): Leaf[] => {
    const own = leaves.get(id);
    if (own) return [own];
    let list = below.get(id);
    if (!list) below.set(id, (list = (kids.get(id) ?? []).flatMap((c) => leavesOf(c.id))));
    return list;
  };

  // Time logged on a parent belongs to the work in it. Whoever logs everything there gets it spread over what moved;
  // otherwise it is what comes on top, such as reading the chapter, and goes to the tasks that have hours themselves.
  const shared = new Map<string, number>();
  /** hours on a parent that nothing in it was said to have moved by: work, but on which task is not known */
  const pending = new Map<string, number>();
  // as they are before this: what one group adds must not change what the next one reads
  const start = new Map(first);
  const lateBefore = new Set(late);
  for (const [id, list] of work) {
    if (leaves.has(id)) continue;
    const inside = leavesOf(id);
    if (inside.length === 0) continue;
    const open = inside.filter((l) => l.pct < 1);
    const until = inside.reduce((a, l) => Math.max(a, l.pct >= 1 ? finishedAt(l.node.id) : lastSaid(l.node)), -Infinity);
    let counted = list.filter((w) => w.at <= until);
    // typed in after everything was ticked off; with hours on the tasks themselves it is going over them again
    const typedLate = open.length === 0 && total(counted) < MIN_HOURS && inside.every((l) => l.h < MIN_HOURS);
    if (typedLate) counted = list;
    const hours = total(counted);
    const from = counted.reduce((a, w) => Math.min(a, w.at), Infinity);
    const mostly = hours > inside.reduce((a, l) => a + l.h, 0);
    const moveOf = (l: Leaf) => {
      const at = mostly ? Math.min(from, start.get(l.node.id) ?? Infinity) : (start.get(l.node.id) ?? Infinity);
      return typedLate || lateBefore.has(l.node.id) ? l.pct : l.pct - pctAt(l.node.id, at);
    };
    const parts = hours < MIN_HOURS ? [] : inside.map((l) => ({ l, move: moveOf(l) })).filter((x) => x.move >= MIN_MOVE && (mostly || x.l.h >= MIN_HOURS));
    const moved = parts.reduce((a, x) => a + x.move, 0);
    for (const { l, move } of parts) {
      shared.set(l.node.id, (shared.get(l.node.id) ?? 0) + (hours * move) / moved);
      if (mostly) first.set(l.node.id, Math.min(from, first.get(l.node.id) ?? Infinity));
      if (typedLate) late.add(l.node.id);
    }
    // What was done before there were tasks in it is not work on them.
    const born = inside.reduce((a, l) => Math.min(a, fromIso(l.node.created_at).getTime()), Infinity);
    const unsaid = total(list.filter((w) => w.at >= born && (parts.length === 0 || w.at > until)));
    const ahead = open.reduce((a, l) => a + 1 - l.pct, 0);
    for (const l of open) pending.set(l.node.id, (pending.get(l.node.id) ?? 0) + (unsaid * (1 - l.pct)) / ahead);
  }
  for (const [id, l] of leaves) {
    const own = l.h;
    l.h += shared.get(id) ?? 0;
    const from = first.get(id);
    l.move = from === undefined ? 0 : late.has(id) ? l.pct : l.pct - pctAt(id, from);
    l.known = l.h >= MIN_HOURS && l.move >= MIN_MOVE;
    // hours that moved nothing: how far they came is not known
    if (!l.known && l.pct < 1) l.since += own;
    l.since += pending.get(id) ?? 0;
  }

  /* ---- what is usual: among its neighbours, at its level of the project, in the other projects */

  const siblings = new Map<string, Sum>();
  const level = new Map<string, Sum>();
  const project = new Map<string, Sum>();
  const learn = (n: DbNode, subject: string, h: number, p: number) => {
    add(siblings, n.parent_id ?? "", h, p);
    add(level, `${n.depth} ${subject}`, h, p);
  };
  for (const l of leaves.values()) {
    // a project without tasks is no task of another one
    if (!l.known || l.node.parent_id === null) continue;
    learn(l.node, l.subject, l.h, l.move);
    add(project, l.subject, l.h, l.move);
  }
  // A finished chapter says what a chapter takes that is not split up yet.
  for (const n of nodes) {
    if (n.parent_id === null || leaves.has(n.id)) continue;
    const inside = leavesOf(n.id);
    const timed = inside.filter((l) => l.known);
    if (inside.length === 0 || timed.length * 2 < inside.length || inside.some((l) => l.pct < 1)) continue;
    learn(n, subjects.get(n.id)?.id ?? "", (timed.reduce((a, l) => a + l.h, 0) / timed.reduce((a, l) => a + l.move, 0)) * inside.length, 1);
  }

  /** What is usual in the other projects, each of them counting once, however many tasks it has. */
  const elsewhere = (sums: Map<string, Sum>, subject: string, depth?: number): { hours: number; n: number } | null => {
    let logs = 0;
    let projects = 0;
    let n = 0;
    for (const [key, s] of sums) {
      const at = depth === undefined ? "" : `${depth} `;
      if (!key.startsWith(at) || key.slice(at.length) === subject || s.p < MIN_ALONE) continue;
      logs += Math.log(s.h / s.p);
      projects++;
      n += s.n;
    }
    return projects ? { hours: Math.exp(logs / projects), n } : null;
  };
  const others = new Map<string, { hours: number; n: number; level: boolean } | null>();
  const otherProjects = (subject: string, depth: number) => {
    const key = `${subject} ${depth}`;
    if (!others.has(key)) {
      const sameLevel = elsewhere(level, subject, depth);
      const far = sameLevel ?? elsewhere(project, subject);
      others.set(key, far && { ...far, level: sameLevel !== null });
    }
    return others.get(key)!;
  };

  const usual = (l: Leaf): { hours: number; basis: Basis; samples: number } | null => {
    const n = l.node;
    if (n.parent_id === null) return null;
    const own = l.known ? { h: l.h, p: l.move } : null;
    const near = without(siblings.get(n.parent_id), own);
    const same = without(level.get(`${n.depth} ${l.subject}`), own);
    // the rest of its level, for the neighbours are in it too; of other levels only when there is nothing at its own
    const rest = { h: Math.max(0, same.h - near.h), p: same.p - near.p, n: same.n - near.n };
    const far = otherProjects(l.subject, n.depth);
    // not where other projects do know that level: a chapter takes what chapters take, and not what an exercise here did
    const inProject = same.p >= MIN_MOVE ? rest : far?.level ? empty() : without(project.get(l.subject), own);
    let hours = far?.hours ?? null;
    for (const s of [inProject, near]) if (s.p >= (hours === null ? MIN_ALONE : MIN_MOVE)) hours = hours === null ? s.h / s.p : (PRIOR_TASKS * hours + s.h) / (PRIOR_TASKS + s.p);
    if (hours === null) return null;
    if (near.p >= MIN_MOVE) return { hours, basis: "siblings", samples: near.n };
    return inProject.p >= MIN_MOVE ? { hours, basis: "project", samples: inProject.n } : { hours, basis: "all", samples: far!.n };
  };

  /* ---- how far off typed estimates are, as a ratio; a log so that half and double cancel out */

  const offAll = empty();
  const offIn = new Map<string, Sum>();
  const offOf = (l: Leaf): number | null =>
    l.est !== null && l.known && l.move >= 0.5 ? Math.log(Math.min(MAX_RATIO, Math.max(1 / MAX_RATIO, l.h / l.move / l.est))) : null;
  for (const l of leaves.values()) {
    const off = offOf(l);
    if (off === null) continue;
    offAll.h += off;
    offAll.n++;
    add(offIn, l.subject, off, 0);
  }
  const corrected = (l: Leaf): { hours: number; basis: Basis; samples: number } => {
    const off = offOf(l);
    const mine = offIn.get(l.subject) ?? empty();
    const inProject = { h: mine.h - (off ?? 0), n: mine.n - (off === null ? 0 : 1) };
    const far = { h: offAll.h - mine.h, n: offAll.n - mine.n };
    const general = far.h / (PRIOR_RATIO + far.n);
    return { hours: l.est! * Math.exp((PRIOR_RATIO * general + inProject.h) / (PRIOR_RATIO + inProject.n)), basis: "estimate", samples: far.n + inProject.n };
  };

  /* ---- the forecast itself */

  const out = new Map<string, NodeForecast>();
  const none = { later: 0, laterFrom: 0 };
  for (const [id, l] of leaves) {
    const took = l.known ? l.h / l.move : null;
    if (l.pct >= 1) {
      out.set(id, { hoursLeft: 0, unknown: 0, basis: null, samples: 0, since: 0, took, ...none });
      continue;
    }
    const expected = l.est !== null ? corrected(l) : usual(l);
    let whole = expected?.hours ?? null;
    if (l.known && (whole !== null || l.move >= MIN_ALONE)) whole = whole === null ? l.h / l.move : (PRIOR_SHARE * whole + l.h) / (PRIOR_SHARE + l.move);
    if (whole === null) {
      out.set(id, { hoursLeft: null, unknown: 1, basis: null, samples: 0, since: l.since, took, ...none });
      continue;
    }
    const left = (1 - l.pct) * whole;
    out.set(id, {
      hoursLeft: l.since > 0 ? Math.max(left - l.since, FLOOR * left, FLOOR * l.since) : left,
      unknown: 0,
      basis: l.known ? "own" : expected!.basis,
      samples: expected?.samples ?? 0,
      since: l.since,
      took,
      ...none,
    });
  }
  for (const n of nodes) {
    if (leaves.has(n.id)) continue;
    const inside = leavesOf(n.id).map((l) => out.get(l.node.id)!);
    const sum = { hoursLeft: 0, unknown: 0, basis: null, samples: 0, since: 0, took: null, ...none };
    let known = inside.every((f) => f.hoursLeft === 0);
    for (const f of inside) {
      sum.unknown += f.unknown;
      if (f.hoursLeft === null) continue;
      sum.hoursLeft += f.hoursLeft;
      if (f.hoursLeft > 0) known = true;
    }
    out.set(n.id, known ? sum : { ...sum, hoursLeft: null });
  }
  for (const [id, l] of laterWork({ nodes, sessions, history }, out)) {
    const f = out.get(id)!;
    out.set(id, { ...f, later: f.hoursLeft ? l.hours : 0, laterFrom: l.projects });
  }
  return out;
}

/** All the work that is still to come: what is in the list and what usually turns up. */
export function allLeft(f: NodeForecast | undefined): number | null {
  return f === undefined || f.hoursLeft === null ? null : f.hoursLeft + f.later;
}

/* ------------------------------------------------------------ the days */

/** How far back the week is read, and how long the app has to be in use before it is. */
const WEEKS_READ = 4;
const MIN_DAYS_READ = 14;
/** A day without the timer looks like a day off. So the week is read for free days, not for whether there is studying at all. */
const MIN_STUDY_DAYS = 5;
/** A day with less than this was not a study day. */
const STUDY_DAY_HOURS = 10 / 60;
/** Nobody plans to the half hour: a smaller gap is no gap. */
const MIN_SHORT = 0.5;

/** On how many days of a week there is studying, five to seven, read from the last four weeks; every day until there are two weeks to read. */
export function studyDaysPerWeek(sessions: Session[], now: Date): number {
  const today = startOfDay(now);
  const hours = new Map<string, number>();
  let oldest = 0;
  for (const s of sessions) {
    if (!(s.actual_seconds > 0)) continue;
    const at = fromIso(s.started_at);
    const ago = differenceInCalendarDays(today, at);
    if (!(ago > 0)) continue;
    oldest = Math.max(oldest, ago);
    if (ago <= WEEKS_READ * 7) hours.set(dayKey(at), (hours.get(dayKey(at)) ?? 0) + s.actual_seconds / 3600);
  }
  if (oldest < MIN_DAYS_READ) return 7;
  const days = [...hours.values()].filter((h) => h >= STUDY_DAY_HOURS).length;
  return Math.min(7, Math.max(MIN_STUDY_DAYS, Math.round((days * 7) / Math.min(oldest, WEEKS_READ * 7))));
}

export interface PlanStop {
  /** yyyy-mm-dd */
  date: string;
  /** days from today; negative when it has passed */
  days: number;
  /** what is due then, the one with the most work */
  node: DbNode;
  /** hours of work due by then, everything before it included */
  work: number;
  /** how much of that work is in no task yet, and only usually turns up */
  later: number;
  /** hours there are until then, at the daily target on the usual number of days */
  room: number;
}

/** Study days from tomorrow until a date, that one included. */
const daysAfterToday = (days: number, studyDays: number) => Math.ceil((Math.max(0, days) * studyDays) / 7);

/** Hours on a study day over the last weeks, without today, which is not over. */
export function recentHours(sessions: Session[], now: Date, studyDays = studyDaysPerWeek(sessions, now)): number | null {
  const today = startOfDay(now);
  let hours = 0;
  let oldest = 0;
  for (const s of sessions) {
    if (!(s.actual_seconds > 0)) continue;
    const ago = differenceInCalendarDays(today, fromIso(s.started_at));
    if (!(ago > 0)) continue;
    oldest = Math.max(oldest, ago);
    if (ago <= WEEKS_READ * 7) hours += s.actual_seconds / 3600;
  }
  return oldest < MIN_DAYS_READ ? null : hours / ((Math.min(oldest, WEEKS_READ * 7) * studyDays) / 7);
}

/** How much of a project with a deadline of its own is done by then, when everything is done in the order it is due. */
export interface ProjectFit {
  /** hours of it that do not fit at the daily target; 0 when all of it does */
  short: number;
  /** how much of its open work is done by then at the daily target, 0..1 */
  share: number;
  /** the same at the hours of the last weeks; null when there are too few days to go by */
  lately: number | null;
  /** some of its tasks have no forecast, so it can only be worse */
  unknown: boolean;
}

export interface DayPlan {
  /** every deadline with open work, the earliest first */
  stops: PlanStop[];
  /** hours a study day that keep them all; 0 when nothing with a forecast is due */
  perDay: number;
  /** how much of that is still to do today */
  today: number;
  /** the deadline that lacks the most hours, and what has the most work of all that is due by then */
  short: (PlanStop & { hours: number; most: DbNode }) | null;
  /** open tasks with a deadline and no forecast: with any of them the hours are the least it can be */
  unknown: number;
  studyDays: number;
  /** hours in the stops for work that usually turns up and is in no task yet, and how many finished projects say so */
  later: number;
  laterFrom: number;
  /** hours on a study day in the last weeks; null when there are too few days to go by */
  recent: number | null;
  /** by the id of the project */
  projects: Map<string, ProjectFit>;
}

/**
 * All projects share one day, so their work is added up in the order it is due and held against the hours there are. A
 * task is due on the earliest date of its own and of everything above it, and counts once. What is at 100% is done, also
 * with something open in it that was left out of the percent on purpose.
 */
export function dayPlan(input: { nodes: DbNode[]; rollup?: ReadonlyMap<string, NodeRollup>; sessions: Session[]; forecast: ReadonlyMap<string, NodeForecast>; dailyTargetHours: number; now: Date }): DayPlan {
  const { nodes, sessions, now } = input;
  const target = Math.max(0, input.dailyTargetHours);
  const kids = childrenOf(nodes);
  const todayKey = dayKey(now);

  const due = new Map<string, { date: string; node: DbNode }>();
  const open = new Map<string, Map<DbNode, number>>();
  let unknown = 0;
  let later = 0;
  let laterFrom = 0;
  const laterOn = new Map<string, number>();
  /** the hours of each project on each date */
  const blocks = new Map<string, Map<string, number>>();
  const vague = new Set<string>();
  let root = "";
  const put = (at: { date: string; node: DbNode }, hours: number) => {
    const block = blocks.get(at.date) ?? new Map<string, number>();
    block.set(root, (block.get(root) ?? 0) + hours);
    blocks.set(at.date, block);
    const on = open.get(at.date) ?? new Map<DbNode, number>();
    on.set(at.node, (on.get(at.node) ?? 0) + hours);
    open.set(at.date, on);
  };
  const visit = (n: DbNode, above: { date: string; node: DbNode } | null, done = false): void => {
    const own = n.deadline && Number.isFinite(fromIso(n.deadline).getTime()) ? n.deadline.slice(0, 10) : null;
    const at = own && (!above || own < above.date) ? { date: own, node: n } : above;
    if (at) due.set(n.id, at);
    if (done || (input.rollup?.get(n.id)?.pct ?? 0) >= 100) return kids.get(n.id)?.forEach((c) => visit(c, at, true));
    const inside = kids.get(n.id);
    const f = input.forecast.get(n.id);
    if (inside) {
      if (at && f && f.later > 0) {
        put(at, f.later);
        later += f.later;
        laterOn.set(at.date, (laterOn.get(at.date) ?? 0) + f.later);
        laterFrom = Math.max(laterFrom, f.laterFrom);
      }
      return inside.forEach((c) => visit(c, at));
    }
    if (!at || !f || f.hoursLeft === 0) return;
    if (f.hoursLeft === null) {
      unknown++;
      vague.add(root);
    }
    put(at, f.hoursLeft ?? 0);
  };
  for (const r of kids.get(null) ?? []) {
    root = r.id;
    visit(r, null);
  }

  let studied = 0;
  let onDated = 0;
  for (const s of sessions) {
    if (!(s.actual_seconds > 0) || dayKey(fromIso(s.started_at)) !== todayKey) continue;
    studied += s.actual_seconds / 3600;
    if (s.node_id && due.has(s.node_id)) onDated += s.actual_seconds / 3600;
  }

  const studyDays = studyDaysPerWeek(sessions, now);
  const roomToday = Math.max(0, target - studied);
  const stops: PlanStop[] = [];
  let work = 0;
  let turnsUp = 0;
  let late = 0;
  let perDay = 0;
  let short: DayPlan["short"] = null;
  let most: [DbNode, number] | null = null;
  for (const date of [...open.keys()].sort()) {
    const on = [...open.get(date)!].sort((a, b) => b[1] - a[1]);
    work += on.reduce((a, [, h]) => a + h, 0);
    turnsUp += laterOn.get(date) ?? 0;
    if (!most || on[0][1] > most[1]) most = on[0];
    if (work === 0) continue;
    const days = differenceInCalendarDays(fromIso(date), startOfDay(now));
    // Whole days, and today is one whatever weekday it is: whoever reads this is here. Which day is free is not known,
    // so a deadline tomorrow has tomorrow.
    const later = daysAfterToday(days, studyDays);
    const stop = { date, days, node: on[0][0], work, later: turnsUp, room: days < 0 ? 0 : roomToday + later * target };
    stops.push(stop);
    if (days < 0) {
      late = work;
      continue;
    }
    perDay = Math.max(perDay, (work + onDated) / (1 + later));
    const hours = work - stop.room;
    if (target > 0 && hours >= MIN_SHORT && hours > (short?.hours ?? 0)) short = { ...stop, hours, most: most[0] };
  }
  // what is overdue cannot be on time any more: as much of it as a day holds
  if (late > 0) perDay = Math.max(perDay, target > 0 ? Math.min(target, late + onDated) : late + onDated);

  const recent = recentHours(sessions, now, studyDays);
  /** hours a day at most, and what is done of each project by its own date; on a date that is too full all get as far */
  const reach = (perDay: number) => {
    const out = new Map<string, { share: number; short: number }>();
    for (const r of kids.get(null) ?? []) {
      const own = due.get(r.id);
      if (!own) continue;
      const days = differenceInCalendarDays(fromIso(own.date), startOfDay(now));
      const room = days < 0 ? 0 : Math.max(0, perDay - studied) + daysAfterToday(days, studyDays) * perDay;
      let before = 0;
      let all = 0;
      let done = 0;
      for (const date of [...blocks.keys()].sort()) {
        if (date > own.date) break;
        const block = [...blocks.get(date)!.values()].reduce((a, h) => a + h, 0);
        const mine = blocks.get(date)!.get(r.id) ?? 0;
        all += mine;
        if (block > 0) done += mine * Math.min(1, Math.max(0, (room - before) / block));
        before += block;
      }
      const fits = all === 0 || before - room < MIN_SHORT || all - done < 0.05;
      out.set(r.id, fits ? { share: 1, short: 0 } : { share: done / all, short: all - done });
    }
    return out;
  };
  const projects = new Map<string, ProjectFit>();
  if (target > 0) {
    const real = recent === null ? null : reach(Math.min(recent, target));
    for (const [id, f] of reach(target)) projects.set(id, { ...f, lately: real?.get(id)?.share ?? null, unknown: vague.has(id) });
  }
  return { stops, perDay, today: Math.max(0, perDay - onDated), short, unknown, studyDays, later, laterFrom, recent, projects };
}

/** The first task to sit down to inside what the Focus list puts first: a parent is not something to work on. */
export function firstTask(id: string, nodes: DbNode[], forecasts: ReadonlyMap<string, NodeForecast>): DbNode | null {
  const kids = childrenOf(nodes);
  const find = (n: DbNode): DbNode | null => {
    if (n.status === "blocked") return null;
    const inside = kids.get(n.id);
    if (!inside) return forecasts.get(n.id)?.hoursLeft === 0 ? null : n;
    for (const c of inside) {
      const hit = find(c);
      if (hit) return hit;
    }
    return null;
  };
  const start = nodes.find((n) => n.id === id);
  return start ? find(start) : null;
}

/** Several forecasts as one; null when none of them knows anything. */
export function leftIn(list: NodeForecast[]): { hours: number; unknown: number; later: number } | null {
  if (list.every((f) => f.hoursLeft === null)) return null;
  return { hours: list.reduce((a, f) => a + (f.hoursLeft ?? 0), 0), unknown: list.reduce((a, f) => a + f.unknown, 0), later: list.reduce((a, f) => a + f.later, 0) };
}

/** Hours as a person would say them: "45 min", "2.5h", "29h". */
export function aboutHours(h: number): string {
  if (h < 0.9) return `${Math.max(1, Math.round((h * 60) / 15)) * 15} min`;
  return h < 9.75 ? `${Math.round(h * 2) / 2}h` : `${Math.round(h)}h`;
}

/** What a forecast goes by, in words. */
export function forecastWhy(f: NodeForecast): string {
  const tasks = `${f.samples} ${f.samples === 1 ? "task" : "tasks"}`;
  const parts: string[] = [];
  if (f.basis === "own") parts.push("From the hours this task has taken so far");
  else if (f.basis === "siblings") parts.push(`From ${tasks} beside it with logged hours`);
  else if (f.basis === "project") parts.push(`From ${tasks} in this project with logged hours`);
  else if (f.basis === "all") parts.push(`From ${tasks} in your other projects with logged hours`);
  else if (f.basis === "estimate") parts.push(f.samples > 0 ? `Your estimate, corrected by ${f.samples} earlier one${f.samples === 1 ? "" : "s"}` : "Your estimate");
  else return "Nothing to go by yet. Finish a similar task with the timer running, or type an estimate.";
  if (f.since >= MIN_HOURS) parts.push(`${aboutHours(f.since)} since you last said how far you are, counted at the usual speed`);
  return `${parts.join(". ")}.`;
}

/** What is counted beyond the list, in words. */
export function forecastLater(later: number, from: number): string {
  if (from === 0) return "Only tasks that are in your list count. Once you finish a project, work that turns up along the way is allowed for.";
  const projects = `${from} finished ${from === 1 ? "project" : "projects"}`;
  return later > 0 ? `On top come about ${aboutHours(later)} for tasks that usually turn up along the way, as in your ${projects}.` : `Going by your ${projects}, little more will turn up.`;
}
