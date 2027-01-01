import { endOfDay } from "date-fns";
import type { DbNode, PctHistory, Session } from "../types";
import { aboutHours, allLeft, forecast } from "./forecast";
import { childrenOf } from "./rollup";
import { birthTimes, median, pctAsOf } from "./stats";
import { fromIso } from "./time";

/**
 * How good the forecast is, measured on projects whose end is known. Each finished project is put back to where it stood
 * a quarter, half and three quarters through its hours, the same code that runs today says how many hours are left, and
 * that is held against the hours that came.
 *
 * Nothing from after that day may get in: tasks added later are not there, percents are what they were, and only what the
 * other projects had taught by then is known. Two things leave no date and are taken as they are now: a typed estimate,
 * and when hours were typed in.
 */

/** How far through its hours a project is looked at. */
export const STAGES = [0.25, 0.5, 0.75] as const;
const MIN_TASKS = 3;
const MIN_HOURS = 4;
/** With less than this to come a miss of minutes would count like a miss of days. */
const MIN_LEFT = 1;
/** The last ones say most about now, and each costs a whole forecast per stage. */
const MAX_PROJECTS = 10;
/** Fewer projects than this are an example, not a rule. */
export const FEW_PROJECTS = 3;

export interface Data {
  nodes: DbNode[];
  sessions: Session[];
  history: PctHistory[];
  estimatesSince: string;
}

export interface Stage {
  /** index in STAGES */
  stage: number;
  at: Date;
  /** hours that came after it */
  took: number;
}

export interface Replay {
  project: DbNode;
  stages: Stage[];
}

export interface Tested {
  project: DbNode;
  /** one per entry of STAGES; null where the project was too short to have it */
  stages: (null | { took: number; /** null when there was nothing to go by yet */ said: number | null })[];
}

/** The finished projects to look at, the one finished last first. */
export function replays({ nodes, sessions, history }: Data): Replay[] {
  const kids = childrenOf(nodes);
  const leavesOf = (n: DbNode): DbNode[] => kids.get(n.id)?.flatMap(leavesOf) ?? [n];
  const said = new Map<string, { at: number; pct: number }[]>();
  for (const h of history) {
    const at = fromIso(h.changed_at).getTime();
    if (!Number.isFinite(at)) continue;
    const list = said.get(h.node_id);
    if (list) list.push({ at, pct: h.pct });
    else said.set(h.node_id, [{ at, pct: h.pct }]);
  }
  /** the first of the last words that all say it is finished */
  const finishedAt = (n: DbNode): number => {
    const list = (said.get(n.id) ?? []).sort((a, b) => a.at - b.at);
    let i = list.length;
    while (i > 0 && list[i - 1].pct >= 100) i--;
    return list[i]?.at ?? NaN;
  };
  const byNode = new Map<string, Session[]>();
  for (const s of sessions) {
    if (!s.node_id || !(s.actual_seconds > 0) || !Number.isFinite(fromIso(s.started_at).getTime())) continue;
    const list = byNode.get(s.node_id);
    if (list) list.push(s);
    else byNode.set(s.node_id, [s]);
  }

  const out: (Replay & { end: number })[] = [];
  for (const project of kids.get(null) ?? []) {
    const leaves = leavesOf(project);
    if (leaves.length < MIN_TASKS || leaves.some((l) => l.pct_complete < 100)) continue;
    const ends = leaves.map(finishedAt).filter(Number.isFinite);
    // ticked off without a date, or mostly without the timer: what it took is not known
    if (ends.length < leaves.length || leaves.filter((l) => byNode.has(l.id)).length * 2 < leaves.length) continue;
    const end = endOfDay(new Date(Math.max(...ends))).getTime();
    const inside: { at: number; hours: number }[] = [];
    const collect = (n: DbNode) => {
      for (const s of byNode.get(n.id) ?? []) {
        const at = fromIso(s.started_at).getTime();
        // going over it again afterwards is not what it took
        if (at <= end) inside.push({ at, hours: s.actual_seconds / 3600 });
      }
      kids.get(n.id)?.forEach(collect);
    };
    collect(project);
    const total = inside.reduce((a, w) => a + w.hours, 0);
    if (total < MIN_HOURS) continue;
    inside.sort((a, b) => a.at - b.at);
    const stages: Stage[] = [];
    STAGES.forEach((share, stage) => {
      let sum = 0;
      const crossing = inside.find((w) => (sum += w.hours) >= share * total - 1e-9);
      if (!crossing) return;
      // in the evening, when what was done that day has been said
      const at = endOfDay(new Date(crossing.at));
      const took = inside.reduce((a, w) => a + (w.at > at.getTime() ? w.hours : 0), 0);
      // a short project can pass two stages in a day: the later one describes that evening
      if (stages.at(-1)?.at.getTime() === at.getTime()) stages.pop();
      if (took >= MIN_LEFT) stages.push({ stage, at, took });
    });
    if (stages.length) out.push({ project, stages, end });
  }
  return out.sort((a, b) => b.end - a.end || (a.project.id < b.project.id ? -1 : 1)).slice(0, MAX_PROJECTS).map(({ project, stages }) => ({ project, stages }));
}

/** What the forecast said about a project on the evening of a day, from what was there then. */
export function saidOn(data: Data, project: string, at: Date, born = birthTimes(data.nodes, data.history)): number | null {
  const t = at.getTime();
  const until = (iso: string) => fromIso(iso).getTime() <= t;
  const nodes = pctAsOf(data.nodes, data.history, at, born);
  const f = forecast({ nodes, sessions: data.sessions.filter((s) => until(s.started_at)), history: data.history.filter((h) => until(h.changed_at)), estimatesSince: data.estimatesSince }).get(project);
  // with a part unknown it said "at least", and with all that was listed done it said nothing
  return !f || f.unknown > 0 || !f.hoursLeft ? null : allLeft(f);
}

/** One step per forecast, so a long history does not hold up the page. */
export function* testing(data: Data): Generator<Tested[], Tested[]> {
  const born = birthTimes(data.nodes, data.history);
  const out: Tested[] = [];
  for (const { project, stages } of replays(data)) {
    const row: Tested = { project, stages: STAGES.map(() => null) };
    for (const s of stages) {
      row.stages[s.stage] = { took: s.took, said: saidOn(data, project.id, s.at, born) };
      yield out;
    }
    out.push(row);
  }
  return out;
}

export interface Accuracy {
  /** projects with a forecast to check */
  projects: number;
  /** typical miss as a factor, 1.25 for a quarter too much or too little; null without any */
  off: number | null;
  /** above 1 it tends to say too much, below 1 too little */
  lean: number | null;
}

export function accuracyOf(rows: Tested[]): Accuracy {
  const logs = rows.map((r) => r.stages.flatMap((s) => (s?.said ? [Math.log(s.said / s.took)] : [])));
  const all = logs.flat();
  const off = median(all.map(Math.abs));
  const lean = median(all);
  return { projects: logs.filter((l) => l.length).length, off: off === null ? null : Math.exp(off), lean: lean === null ? null : Math.exp(lean) };
}

/** "typically off by about 20%, mostly too low, on 5 finished projects" */
export function accuracyFinding(a: Accuracy): string {
  if (a.off === null) return "";
  const pct = Math.round(((a.off - 1) * 100) / 5) * 5;
  const miss = pct < 5 ? "typically within 5%" : pct <= 100 ? `typically off by about ${pct}%` : `typically off by a factor of ${a.off.toFixed(1)}`;
  const lean = a.lean! > 1.1 ? ", mostly too high" : a.lean! < 1 / 1.1 ? ", mostly too low" : "";
  return `${miss}${lean}, on ${a.projects < FEW_PROJECTS ? "only " : ""}${a.projects} finished project${a.projects === 1 ? "" : "s"}`;
}

/** One stage in words, for the tooltip. */
export function stageWhy(s: { took: number; said: number | null }): string {
  return s.said === null ? `Nothing to go by yet. It took ${aboutHours(s.took)} more.` : `It would have said ${aboutHours(s.said)} left. It took ${aboutHours(s.took)}.`;
}
