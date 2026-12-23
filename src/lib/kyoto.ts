import type { Season } from "../types";

/** What the rooms of the Kyoto skin show, worked out from the same data as the lists beside them. */

/** The avenues that cross the city from north to south. A project keeps its own, by its place in wallOf(). */
export const AVENUES = [
  { name: "Ichijo", kanji: "一条" },
  { name: "Nijo", kanji: "二条" },
  { name: "Sanjo", kanji: "三条" },
  { name: "Shijo", kanji: "四条" },
  { name: "Gojo", kanji: "五条" },
  { name: "Rokujo", kanji: "六条" },
  { name: "Shichijo", kanji: "七条" },
  { name: "Hachijo", kanji: "八条" },
  { name: "Kujo", kanji: "九条" },
  { name: "Jujo", kanji: "十条" },
];

/** What the trees wear. In Kyoto the maples are red until December, and if it snows, then after New Year. */
export function seasonOf(on: Date): Season {
  const month = on.getMonth() + 1;
  return month <= 2 ? "winter" : month <= 5 ? "spring" : month <= 9 ? "summer" : "autumn";
}

export interface Post {
  /** its place in the list that came in */
  i: number;
  /** where on the path, 0 to 1 */
  at: number;
  /** which way its label hangs */
  side: "left" | "right";
  /** how high it hangs: 0 is the highest, and those further out hang lower */
  level: number;
}

/**
 * Lanterns along the garden path with a label on each. The labels open like a fan, the inner ones on top, so no
 * post crosses the label of another, however close together they stand. `gap` is how far apart two lanterns
 * have to be, as a share of the path.
 */
export function posts(pcts: number[], gap: number, apart: (at: number[], gap: number, from: number, to: number) => number[]): Post[] {
  const at = apart(pcts.map((p) => Math.min(100, Math.max(0, p)) / 100), gap, 0, 1);
  const order = at.map((_, i) => i).sort((a, b) => at[a] - at[b] || a - b);
  const left = Math.floor(order.length / 2);
  return order.map((i, k) => ({ i, at: at[i], side: k < left ? "left" : "right", level: k < left ? left - 1 - k : k - left }));
}

/** The widths a parcel was drawn in. */
export const PARCELS = [42, 70, 104, 148, 204, 268];
const PX_PER_MINUTE = 2.8;

export interface Parcel {
  width: number;
  /** the width of the drawing that comes closest, so that a pattern is hardly stretched */
  drawn: number;
}

/** As wide as the session was long. `scale` makes all parcels of a shelf smaller together. */
export function parcel(seconds: number, scale = 1): Parcel {
  const width = Math.max(PARCELS[0], Math.min(PARCELS.at(-1)!, (seconds / 60) * PX_PER_MINUTE) * scale);
  const drawn = PARCELS.reduce((a, b) => (Math.abs(Math.log(b / width)) < Math.abs(Math.log(a / width)) ? b : a));
  return { width: Math.round(width), drawn };
}

/**
 * The parcels that fit on a shelf `room` pixels wide, `gap` apart. When it gets crowded all of them shrink by the same
 * share, at most to half, so that they still compare, and those that find no room even then stay in the list: `note` is
 * the space for the words that say how many. One always stands there.
 */
export function shelve(seconds: number[], room: number, gap: number, note: number): Parcel[] {
  const wide = (scale: number, n = seconds.length) => seconds.slice(0, n).reduce((a, s) => a + parcel(s, scale).width + gap, -gap);
  for (let scale = 1; scale >= 0.5; scale -= 0.05) if (wide(scale) <= room) return seconds.map((s) => parcel(s, scale));
  let n = seconds.length - 1;
  while (n > 1 && wide(0.5, n) + gap + note > room) n--;
  return seconds.slice(0, Math.max(1, n)).map((s) => parcel(s, 0.5));
}

/** One of four cloths, always the same one for the same session. */
export const cloth = (id: string): number => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) % 4;

/** The pages of the stamp book: whole rows of eight, with at least one page free. */
export const pages = (stamped: number): number => Math.ceil((stamped + 1) / 8) * 8;

/** With more drawers than this a step wants the whole width, or the drawers get too thin to point at. */
const MANY_DRAWERS = 7;
/** More rows than this, the words on top included, and the chest would push the list down. */
const CHEST_ROWS = 4;

/**
 * How a step chest is put together, from the number of drawers in every project. Who has many drawers gets a step as
 * wide as the chest, as long as the rows last: those with the most first, and those with as many as each other alike.
 * The others stand two abreast, or three when that saves the rows. The top row is short, for the words beside it.
 */
export function chestSteps(drawers: number[]): { cols: number; wide: boolean[]; top: number } {
  const least = [...new Set(drawers.filter((n) => n > MANY_DRAWERS))].sort((a, b) => a - b);
  for (const from of [...least, Infinity]) {
    const wide = drawers.map((n) => n >= from);
    const narrow = wide.filter((w) => !w).length;
    for (const cols of narrow > 6 ? [3] : [2, 3]) {
      const rows = Math.floor(narrow / cols) + 1 + drawers.length - narrow;
      if (rows <= CHEST_ROWS || from === Infinity) return { cols, wide, top: (narrow % cols) + 1 };
    }
  }
  return { cols: 2, wide: [], top: 1 };
}
