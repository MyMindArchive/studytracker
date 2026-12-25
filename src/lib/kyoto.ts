import forge from "./forge.json";
import view from "./window.json";
import { useSyncExternalStore } from "react";
import type { Season } from "../types";
import { roomier } from "./walk";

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

/** The season of the timer's nights: snow falls there from December on, while the maples outside are still red. */
export const nightSeasonOf = (on: Date): Season => (on.getMonth() === 11 ? "winter" : seasonOf(on));

/** The nights on which the timer shows the smith and the fox spirit: at the river festival in summer, at the forge in autumn, behind the round window in winter. */
export type Night = "festival" | "forge" | "window";
const NIGHTS: Record<string, Night> = { summer: "festival", autumn: "forge", winter: "window" };
export const nightOf = (season: string | undefined, dark: boolean): Night | null => (dark && season && NIGHTS[season]) || null;

/** Which of these nights it is, if any. applyTheme() writes their season and the theme on <html>, also when the system changes its own. */
export function useNight(): Night | null {
  return useSyncExternalStore(
    (changed) => {
      const watch = new MutationObserver(changed);
      watch.observe(document.documentElement, { attributeFilter: ["class", "data-nights"] });
      return () => watch.disconnect();
    },
    () => nightOf(document.documentElement.dataset.nights, document.documentElement.classList.contains("dark")),
    () => null,
  );
}

/** The fireworks of the river festival: at which share of the session each goes up, and how long it takes to open. art/kyoto/festival.py prints it. */
export const SHOW: [at: number, span: number][] = [[0.03, 0.13], [0.17, 0.13], [0.32, 0.13], [0.47, 0.13], [0.62, 0.13], [0.77, 0.13], [1, 0]];
/** The largest one, for whoever gets to the end: it opens at the goal and at no share before it. */
export const LARGEST = SHOW.length - 1;
/** From this share on its rocket climbs. */
const RISE = 0.92;
const between = (x: number) => Math.max(0, Math.min(1, x));
/**
 * What the sky shows at `share` of the session, 0 to 1 each: how far every firework is open, how high the first and the last
 * rocket have climbed, and the light on the two who watch, which is full only under the largest.
 */
export function sky(share: number): { open: number[]; rocket: number; rise: number; lit: number } {
  const done = share >= 1;
  return {
    open: SHOW.map(([at, span]) => (span ? 1 - (1 - between((share - at) / span)) ** 2.4 : Number(share >= at))),
    rocket: share < SHOW[0][0] ? share / SHOW[0][0] : 0,
    rise: done ? 0 : between((share - RISE) / (1 - RISE)),
    lit: done ? 1 : 0.7 * share ** 0.8,
  };
}

/** How many pictures of the steel there are, from the bar to the blade. */
export const STEELS = 26;

/** Where the cells of the forge lie, in points of the picture and of their sheets. art/kyoto/forge.py writes it. */
type Sheet = { box: number[]; sheet: number[]; cells: number[][] };
const [WIDE, HIGH] = forge.size;
const SHEETS: Record<string, Sheet> = forge.parts;
const share = (part: number, whole: number) => `${Math.round((part / whole) * 1e5) / 1e3}%`;
/** So many points of the picture, across and down, as lengths: --w is how wide the picture is shown, and it is 727 by 836. */
const across = (points: number) => `calc(var(--w) * ${Math.round((points / WIDE) * 1e5) / 1e5})`;
const down = (points: number) => `calc(var(--w) * ${Math.round(((points / HIGH) * 836 * 1e5) / 727) / 1e5})`;
/** The box of a part of the forge. It stays as it is from cell to cell, so nothing has to be laid out again during a blow. */
export function forgeBox(part: string) {
  const { box: [x, y, w, h], sheet } = SHEETS[part];
  return { left: share(x, WIDE), top: share(y, HIGH), width: share(w, WIDE), height: share(h, HIGH), backgroundSize: `${across(sheet[0])} ${down(sheet[1])}` };
}
/**
 * What shows one cell of a part: its sheet, moved so that the cell lies where it belongs, and cut off around it. In lengths,
 * because a position in percent does nothing to a sheet that is as wide as its box.
 */
export const FORGE_CELLS: Record<string, { backgroundPosition: string; clipPath: string }[]> = Object.fromEntries(
  Object.entries(SHEETS).map(([part, { box: [x, y, w, h], cells }]) => [
    part,
    cells.map(([cx, cy, cw, ch, sx, sy]) => ({
      backgroundPosition: `${across(cx - x - sx)} ${down(cy - y - sy)}`,
      clipPath: `inset(${share(cy - y, h)} ${share(x + w - cx - cw, w)} ${share(y + h - cy - ch, h)} ${share(cx - x, w)})`,
    })),
  ]),
);

/** In how many steps the pair behind the round window is built. The last one is the end, when the two who built it come in. */
export const WINDOW_STEPS = view.steps;
export const windowStep = (share: number): number => (share >= 1 ? WINDOW_STEPS : Math.min(WINDOW_STEPS - 1, Math.floor(share * WINDOW_STEPS + 1e-6)));
/** Where the print of a step lies in the picture. art/kyoto/window.py writes it. */
export function windowBox(step: number) {
  const [x, y, w, h] = step < WINDOW_STEPS ? view.work : view.done;
  return { left: share(x, view.size[0]), top: share(y, view.size[1]), width: share(w, view.size[0]), height: share(h, view.size[1]) };
}

/**
 * One blow in the forge, moment by moment: how many milliseconds it lasts, and which cell of its strip the fire, the fox
 * spirit, the smith, what stands before the steel, and the sparks show. art/kyoto/forge.py prints it.
 */
export const BLOW: [ms: number, ...cells: number[]][] = [
  [500, 0, 0, 0, 0, 0], [500, 1, 0, 0, 0, 0], [500, 2, 0, 0, 0, 0], [500, 0, 0, 0, 0, 0], [500, 1, 0, 0, 0, 0],
  [500, 2, 0, 0, 0, 0], [150, 0, 1, 0, 1, 0], [130, 1, 2, 0, 2, 0], [120, 1, 3, 0, 3, 0], [160, 2, 4, 0, 4, 0],
  [70, 1, 4, 1, 5, 0], [90, 1, 4, 2, 6, 1], [90, 2, 4, 3, 7, 2], [90, 2, 4, 4, 8, 3], [150, 0, 4, 0, 4, 4],
  [190, 1, 5, 0, 9, 0], [60, 1, 6, 0, 10, 0], [60, 2, 7, 5, 11, 0], [90, 3, 8, 6, 12, 5], [90, 3, 8, 6, 12, 6],
  [90, 4, 9, 7, 13, 7], [90, 4, 9, 7, 13, 8], [90, 2, 10, 5, 14, 9], [110, 2, 11, 5, 15, 10], [110, 0, 12, 0, 16, 11],
  [110, 1, 13, 0, 17, 12], [130, 0, 14, 0, 18, 13], [450, 1, 0, 0, 0, 14],
];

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

/** More rows than this, the words on top included, and the chest would push the list down. */
const CHEST_ROWS = 4;

/**
 * How a step chest is put together, from the number of drawers in every project. Who has many drawers gets a step as
 * wide as the chest. The others stand two abreast, or three when that saves the rows. The top row is short, for the
 * words beside it.
 */
export function chestSteps(drawers: number[]): { cols: number; wide: boolean[]; top: number } {
  const abreast = (narrow: number, wide: number) => (narrow > 6 ? [3] : [2, 3]).find((cols) => Math.floor(narrow / cols) + 1 + wide <= CHEST_ROWS);
  const wide = roomier(drawers, (n, w) => abreast(n, w) !== undefined);
  const narrow = wide.filter((w) => !w).length;
  const cols = abreast(narrow, drawers.length - narrow) ?? 3;
  return { cols, wide, top: (narrow % cols) + 1 };
}
