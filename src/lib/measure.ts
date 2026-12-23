import type { DbNode, Session } from "../types";
import { timeBySubject, UNASSIGNED, type VelocityRow } from "./stats";
import { projectColor } from "./projectColor";

/** One coloured stretch of a measure, from 0 (nothing) to 1 (all of it). */
export interface Part {
  from: number;
  to: number;
  color: string;
  /** a projection rather than something done: drawn as a lighter tone */
  soft?: boolean;
}

/** One thing measured from 0 to 1. A ring of the disc and a pyramid of panes both draw one of these. */
export interface Measure {
  key: string;
  title: string;
  parts: Part[];
}

const TURN = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Path of a ring segment around (cx, cy). Positions are turns, clockwise from the top. A full turn stops a hair short, or the arc would collapse to nothing. */
export function sector(cx: number, cy: number, inner: number, outer: number, from: number, to: number): string {
  const end = Math.min(to, from + 0.99999);
  const large = end - from > 0.5 ? 1 : 0;
  const at = (r: number, turn: number) => `${(cx + r * Math.sin(turn * TURN)).toFixed(2)} ${(cy - r * Math.cos(turn * TURN)).toFixed(2)}`;
  return `M${at(outer, from)}A${outer} ${outer} 0 ${large} 1 ${at(outer, end)}L${at(inner, end)}A${inner} ${inner} 0 ${large} 0 ${at(inner, from)}Z`;
}

/**
 * Radii of `n` concentric rings that all have the same area, outermost first, and
 * last the radius of the clear middle. Rings of equal width would give the outer
 * one several times the colour of the inner one for the same percentage. No ring
 * is wider than `maxRing`, so a few rings leave a larger middle.
 */
export function ringRadii(n: number, outer: number, hole: number, maxRing = Infinity): number[] {
  const widest = outer ** 2 - Math.max(0, outer - maxRing) ** 2;
  const area = Math.min((outer ** 2 - hole ** 2) / Math.max(1, n), widest);
  return Array.from({ length: n + 1 }, (_, i) => Math.sqrt(outer ** 2 - area * i));
}

/**
 * How far a session of the timer is, 0 to 1: a count-up on its way to the goal, a countdown through its
 * minutes, a cycle through all its rounds of work (a break leaves it where it is). In steps of a
 * thousandth, so the picture that shows it is not drawn anew four times a second.
 */
export function sessionShare(t: { mode: "countup" | "single" | "cycle"; elapsed: number; goalSeconds: number; remaining: number; plannedSeconds: number; round: number; rounds: number; isBreak: boolean }): number {
  const block = 1 - t.remaining / Math.max(1, t.plannedSeconds);
  const share = t.mode === "countup" ? t.elapsed / Math.max(1, t.goalSeconds) : t.mode === "single" ? block : (t.round - 1 + (t.isBreak ? 1 : clamp(block))) / Math.max(1, t.rounds);
  return Math.floor(clamp(share) * 1000) / 1000;
}

/** One per project: how far it is, then how much further the pace takes it by its own deadline. */
export function projectMeasures(rows: VelocityRow[]): Measure[] {
  return rows.map((v) => {
    const color = projectColor(v.color);
    const now = clamp(v.currentPct / 100);
    const lands = v.outlook && !v.outlook.inherited ? clamp(v.outlook.projectedPct / 100) : now;
    const parts: Part[] = [];
    if (now > 0) parts.push({ from: 0, to: now, color });
    if (lands > now) parts.push({ from: now, to: lands, color, soft: true });
    return { key: v.subjectId, title: v.name, parts };
  });
}

/**
 * One per day, today first. All of it is the daily target; a day that went past it
 * is full and shares itself out by project.
 */
export function dayMeasures(nodes: DbNode[], sessions: Session[], targetHours: number, days: number, now = new Date()): Measure[] {
  const { keys, rows } = timeBySubject(nodes, sessions, "day", now, days);
  return rows.reverse().map((row) => {
    const hours = keys.map((k) => ({ color: k.key === UNASSIGNED ? "var(--muted)" : projectColor(k.color), h: Number(row[k.key]) || 0 }));
    const total = hours.reduce((a, k) => a + k.h, 0);
    const full = Math.max(total, targetHours, 0.01);
    let at = 0;
    const parts = hours.flatMap(({ color, h }) => {
      if (h <= 0) return [];
      const from = at;
      at += h / full;
      return [{ from, to: at, color }];
    });
    return { key: String(row.bucket), title: `${row.bucket}: ${total.toFixed(1)}h of ${targetHours}h`, parts };
  });
}
