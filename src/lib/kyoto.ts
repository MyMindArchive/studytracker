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

/** As wide as the session was long, and the drawing that comes closest to it, so that a pattern is hardly stretched. */
export function parcel(seconds: number): { width: number; drawn: number } {
  const width = Math.min(PARCELS.at(-1)!, Math.max(PARCELS[0], (seconds / 60) * PX_PER_MINUTE));
  const drawn = PARCELS.reduce((a, b) => (Math.abs(Math.log(b / width)) < Math.abs(Math.log(a / width)) ? b : a));
  return { width: Math.round(width), drawn };
}

/** One of four cloths, always the same one for the same session. */
export const cloth = (id: string): number => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) % 4;

/** The pages of the stamp book: whole rows of eight, with at least one page free. */
export const pages = (stamped: number): number => Math.ceil((stamped + 1) / 8) * 8;
