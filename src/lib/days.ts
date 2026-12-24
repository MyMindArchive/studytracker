import { differenceInCalendarDays, startOfDay } from "date-fns";
import { textWidth } from "./dueLine";
import type { FocusItem } from "./focus";
import { subjectIndex } from "./rollup";
import { creditedSessions } from "./stats";
import { dayKey, fromIso } from "./time";
import { CLOCK_SOURCES, type DbNode, type Session } from "../types";

/**
 * What the inbox of the Paris skin shows: every day with a session nobody has sorted, and what else was done that day.
 * Old sessions are hard to sort because you have to remember them, and what came before and after is what reminds you.
 */

/** A session on its day, in hours from the start of that day. After midnight it runs on past 24. */
export interface Block {
  session: Session;
  from: number;
  to: number;
}
export interface Day {
  key: string;
  date: Date;
  /** sorted or not, from morning to evening */
  blocks: Block[];
}

/** The time of an entry made by hand is whatever stood in the dialog, so nothing may be read from it but the day. */
export const byHand = (s: Session) => !CLOCK_SOURCES.includes(s.source);

function block(session: Session): Block {
  const at = fromIso(session.started_at);
  const from = at.getHours() + at.getMinutes() / 60 + at.getSeconds() / 3600;
  return { session, from, to: from + session.actual_seconds / 3600 };
}

/** The days that have something to sort, the latest first. */
export function openDays(sessions: Session[]): Day[] {
  const days = new Map<string, Day>();
  for (const s of sessions) {
    const date = fromIso(s.started_at);
    const key = dayKey(date);
    if (!s.node_id && !days.has(key)) days.set(key, { key, date: startOfDay(date), blocks: [] });
  }
  const open = sessions.filter((s) => !s.node_id);
  for (const s of [...open, ...creditedSessions(sessions).filter((s) => s.node_id)]) days.get(dayKey(fromIso(s.started_at)))?.blocks.push(block(s));
  for (const d of days.values()) d.blocks.sort((a, b) => a.from - b.from || a.to - b.to);
  return [...days.values()].sort((a, b) => b.date.getTime() - a.date.getTime());
}

/** From eight to ten in the evening, and further when somebody worked then. Never past four in the morning. */
export function dayAxis(days: Day[]): { from: number; to: number } {
  const all = days.flatMap((d) => d.blocks);
  const even = (h: number, round: (n: number) => number) => round(h / 2) * 2;
  return {
    from: Math.min(8, ...all.map((b) => even(b.from, Math.floor))),
    to: Math.min(28, Math.max(22, ...all.map((b) => even(b.to, Math.ceil)))),
  };
}

/** What is sorted in one go: a session, or all that is left of one run of the cycle, which the timer asks about once too. */
export interface Run {
  id: string;
  /** from the first to the last */
  sessions: Session[];
  seconds: number;
}
/** The latest first, as the days are. */
export function runs(sessions: Session[]): Run[] {
  const found = new Map<string, Session[]>();
  for (const s of sessions) if (!s.node_id) found.set(s.cycle_id ?? s.id, [...(found.get(s.cycle_id ?? s.id) ?? []), s]);
  return [...found]
    .map(([id, of]) => ({ id, sessions: of.sort((a, b) => a.started_at.localeCompare(b.started_at)), seconds: of.reduce((n, s) => n + s.actual_seconds, 0) }))
    .sort((a, b) => b.sessions[0].started_at.localeCompare(a.sessions[0].started_at));
}

export interface Guess {
  node: DbNode;
  subject: DbNode;
  /** what speaks for it */
  why: string;
}
const DAY = 86_400_000;
const HOUR = 3_600_000;
/** What was done longer ago than this says nothing about the session. */
const NEAR_DAYS = 14;

/**
 * The tasks a run most likely belongs to: those worked on closest to it. Where there are too few, the next ones of the
 * Focus order fill up, so there is something to press on the first day as well.
 */
export function guesses(run: Run, sessions: Session[], nodes: DbNode[], next: FocusItem[], count = 3): Guess[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const subjects = subjectIndex(nodes);
  const first = run.sessions[0];
  const last = run.sessions[run.sessions.length - 1];
  const start = fromIso(first.started_at).getTime();
  const end = fromIso(last.started_at).getTime() + last.actual_seconds * 1000;

  const near = new Map<string, { gap: number; days: number; beside: string | null }>();
  for (const s of creditedSessions(sessions)) {
    if (!s.node_id || !byId.has(s.node_id)) continue;
    const from = fromIso(s.started_at).getTime();
    const days = differenceInCalendarDays(from, start);
    if (Math.abs(days) > NEAR_DAYS) continue;
    const typed = byHand(s) || byHand(first);
    const to = from + s.actual_seconds * 1000;
    // without a clock time it is on its day and no nearer: behind what was timed that day, before the days beside it
    const gap = typed ? Math.abs(days) * DAY + DAY / 2 : Math.max(0, start - to, from - end);
    const beside = typed || gap > HOUR ? null : from < start ? "just before" : "just after";
    const known = near.get(s.node_id);
    const closer = !known || gap < known.gap;
    near.set(s.node_id, {
      gap: closer ? gap : known.gap,
      beside: closer ? beside : known.beside,
      // of two days equally far away, the one with the nearer session
      days: known && Math.abs(known.days) - Math.abs(days) < (closer ? 0 : 1) ? known.days : days,
    });
  }
  const out: Guess[] = [...near]
    .sort(([, a], [, b]) => a.gap - b.gap)
    .map(([id, n]) => ({ node: byId.get(id)!, subject: subjects.get(id)!, why: n.beside ?? daysApart(n.days) }));
  for (const i of next) if (!near.has(i.node.id)) out.push({ node: i.node, subject: i.subject, why: "next on Focus" });
  return out.slice(0, count);
}

function daysApart(days: number): string {
  if (days === 0) return "same day";
  const n = Math.abs(days);
  return `${n === 1 ? "the day" : `${n} days`} ${days < 0 ? "before" : "after"}`;
}

/** The size of the letters under a block, the room under which they say nothing, and the space between two of them. */
export const LABEL = 12;
const LABEL_MIN = 40;
const LABEL_GAP = 10;
/** A session of a minute still has to be hit. */
const REACH = 24;

export interface Placed {
  block: Block;
  x: number;
  /** as wide as it was long */
  w: number;
  /** its row within the day: two at the same time stand under each other */
  lane: number;
  /** the words under it, with the room they have; none where they would be cut to nothing */
  label?: { text: string; x: number; room: number };
}

/**
 * Where the blocks of a day stand on an axis of `width` pixels, and which words fit under them. One task in several
 * blocks after another has its name once, and so have the rounds of one cycle.
 */
export function placeDay(blocks: Block[], axis: { from: number; to: number }, width: number, words: (b: Block, w: number) => string): { placed: Placed[]; lanes: number } {
  const at = (h: number) => Math.min(width, ((h - axis.from) / (axis.to - axis.from)) * width);
  const ends: number[] = [];
  const same = (b?: Block) => b && (b.session.node_id ?? b.session.cycle_id ?? b.session.id);
  const placed: Placed[] = blocks.map((b) => {
    const w = Math.max(3, at(b.to) - at(b.from));
    const x = Math.min(at(b.from), width - w);
    let lane = ends.findIndex((end) => end <= x + 0.5);
    if (lane < 0) lane = ends.length;
    ends[lane] = x + Math.max(w, REACH);
    return { block: b, x, w, lane };
  });
  for (let lane = 0; lane < ends.length; lane++) {
    const row = placed.filter((p) => p.lane === lane);
    let taken = 0; // up to where words stand already
    row.forEach((p, i) => {
      const text = words(p.block, p.w);
      const what = same(p.block);
      if (!text || same(row[i - 1]?.block) === what) return;
      let next = i + 1;
      while (same(row[next]?.block) === what) next++;
      const to = row[next] ? row[next].x - LABEL_GAP : width;
      const need = textWidth(text, LABEL);
      // at the end of the day the words may begin before their block, but not under the one before it
      const before = row[i - 1] ? row[i - 1].x + row[i - 1].w + LABEL_GAP : 0;
      const x = row[next] ? p.x : Math.max(Math.min(p.x, width - need), Math.min(p.x, Math.max(taken, before)));
      const room = to - x;
      if (room < Math.min(need, LABEL_MIN)) return;
      p.label = { text, x, room };
      taken = x + Math.min(need, room) + LABEL_GAP;
    });
  }
  return { placed, lanes: Math.max(1, ends.length) };
}
