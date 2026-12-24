import type { FocusItem } from "./focus";

/**
 * What the line above the Focus list of the Paris skin shows: the marked tasks by the day they are due. The list has
 * them in the order to do them, so this is the one thing it cannot show, which days have many and which have none.
 */

/** Three weeks: longer, and the days of this week lie too close together to read. */
export const LINE_DAYS = 21;
/** As many rings as fit on one day, the last of them standing for the rest when there are more. */
const RINGS = 3;

/** One ring on the line: a task, or what is left of a day that has too many. */
export interface DueRing {
  /** the task it is, or the first of those it stands for */
  item: FocusItem;
  /** how many tasks it stands for */
  count: number;
}
export interface DueStop {
  /** days from today; -1 is everything overdue, however late */
  day: number;
  /** from the line upwards, in the order of the list */
  rings: DueRing[];
}
export interface DueLine {
  stops: DueStop[];
  /** due after the end of the line */
  later: number;
  undated: number;
}

export function dueLine(items: FocusItem[]): DueLine {
  const days = new Map<number, FocusItem[]>();
  let later = 0;
  let undated = 0;
  for (const i of items) {
    if (i.days === null) undated++;
    else if (i.days > LINE_DAYS) later++;
    else {
      const day = Math.max(-1, i.days);
      days.set(day, [...(days.get(day) ?? []), i]);
    }
  }
  const stops = [...days]
    .sort(([a], [b]) => a - b)
    .map(([day, of]) => {
      const alone = of.length > RINGS ? RINGS - 1 : of.length;
      const rings = of.slice(0, alone).map((item) => ({ item, count: 1 }));
      return { day, rings: of.length > alone ? [...rings, { item: of[alone], count: of.length - alone }] : rings };
    });
  return { stops, later, undated };
}

/** The seven days that start today, as the spare days count them: today is one of them. */
const WEEK = 7;
export interface WeekAhead {
  overdue: number;
  /** due from today to the last of the seven days */
  due: number;
  /** work left in both, in hours */
  hours: number;
  /** one of them has no estimate, so there is more work than `hours` */
  partial: boolean;
  /** what the daily target gives in those days */
  room: number;
  /** days from today to the last of them */
  until: number;
}

export function weekAhead(items: FocusItem[], dailyTargetHours: number): WeekAhead {
  const until = WEEK - 1;
  const soon = items.filter((i) => i.days !== null && i.days <= until);
  const overdue = soon.filter((i) => i.days! < 0).length;
  return {
    overdue,
    due: soon.length - overdue,
    hours: soon.reduce((a, i) => a + i.workHours, 0),
    partial: soon.some((i) => i.noEstimate),
    room: Math.max(0, dailyTargetHours) * WEEK,
    until,
  };
}

/** The names climb at this angle, as on the strip above the doors of a carriage. */
export const SLANT = 32;
const [COS, SIN] = [Math.cos((SLANT * Math.PI) / 180), Math.sin((SLANT * Math.PI) / 180)];
/** Two names need this much between their lines, and a name this much from its middle to the edge of a ring. */
const LINE_GAP = 15;
const RING_GAP = 6;

/** About how wide a name is. Rather a little too much than too little: it only decides where to cut, and what has room. */
export function textWidth(text: string, size: number): number {
  let em = 0;
  for (const c of text) em += c > "\u2e7f" ? 1 : /[mwMW@%]/.test(c) ? 0.86 : /[iljtfr.,:;'’!|()\s]/.test(c) ? 0.36 : c !== c.toLowerCase() ? 0.68 : 0.57;
  return em * size;
}

export function cut(text: string, size: number, room: number): string {
  if (textWidth(text, size) <= room) return text;
  let out = [...text];
  while (out.length > 1 && textWidth(`${out.join("")}…`, size) > room) out = out.slice(0, -1);
  return `${out.join("").trimEnd()}…`;
}

export interface Slanted {
  x: number;
  y: number;
  /** how long it is, along the slant */
  length: number;
}

/**
 * Which names can stand without touching another name or a ring. They are asked in the order given, so the first has
 * its place for sure; one that does not fit is left out, and its ring still tells the name when it is pointed at.
 */
export function fitting(names: Slanted[], rings: { x: number; y: number; /** from its middle to its edge */ reach: number }[]): boolean[] {
  // along the slant, and across it; the middle of the letters lies above the line they stand on
  const turn = (x: number, y: number) => ({ along: x * COS - y * SIN, across: x * SIN + y * COS });
  const placed: { from: number; to: number; across: number }[] = [];
  return names.map((n) => {
    const at = turn(n.x, n.y);
    const me = { from: at.along, to: at.along + n.length, across: at.across - 4 };
    const free =
      placed.every((p) => Math.abs(p.across - me.across) >= LINE_GAP || p.to + 6 < me.from || me.to + 6 < p.from) &&
      rings.every((r) => {
        const c = turn(r.x, r.y);
        return Math.abs(c.across - me.across) >= RING_GAP + r.reach || c.along < me.from || c.along > me.to + 6;
      });
    if (free) placed.push(me);
    return free;
  });
}
