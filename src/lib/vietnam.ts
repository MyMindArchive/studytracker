/**
 * What the pictures of the Vietnam skin show: flowers that open by day, lanterns and lilies by night. One rule on every
 * screen: a picture has a fixed number of things in it, and as many are open as the share of the work that is done. The
 * numbers are those of the drawings in art/vietnam; art/vietnam/press.py writes vietnam.json.
 */
import type { CSSProperties } from "react";
import art from "./vietnam.json";

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const pc = (v: number) => `${+(v * 100).toFixed(3)}%`;

/** How many of `of` things are open at a share of the work. The last one waits for the end. */
export const opened = (share: number, of: number): number => Math.floor(clamp(share) * of + 1e-6);

/** A picture and its size in points of the drawing. Its steps lie side by side on one sheet: one more bunch, one more lantern. */
const PICTURES = {
  "timer-day": { w: 1107, h: 1200 },
  "timer-night": { w: 1107, h: 1200 },
  "today-day": { w: 208, h: 290 },
  "today-night": { w: 208, h: 290 },
  door: { w: 530, h: 920 },
  /** ten steps for each of the four kinds of flowers */
  bunch: { w: 790, h: 664 },
} as const;
export type Picture = keyof typeof PICTURES;

type Box = CSSProperties & { "--of": string; "--at": string };
const boxes = new Map<Picture, Box[]>();
/** Where each step of a picture lies on it, and on its sheet. */
export function stepsOf(name: Picture): Box[] {
  const known = boxes.get(name);
  if (known) return known;
  const { w: W, h: H } = PICTURES[name];
  const { sheet, at } = art.steps[name];
  const made = at.map(([x, y, w, h, ax, ay]) => ({
    left: pc(x / W),
    top: pc(y / H),
    width: pc(w / W),
    height: pc(h / H),
    "--of": `${pc(sheet[0] / w)} ${pc(sheet[1] / h)}`,
    "--at": `${pc(ax / Math.max(1e-6, sheet[0] - w))} ${pc(ay / Math.max(1e-6, sheet[1] - h))}`,
  }));
  boxes.set(name, made);
  return made;
}

/** Where the light on the water lies in its picture. */
export function glowBox(name: keyof typeof art.glow, of: Picture): CSSProperties {
  const { w: W, h: H } = PICTURES[of];
  const [x, y, w, h] = art.glow[name];
  return { left: pc(x / W), top: pc(y / H), width: pc(w / W), height: pc(h / H) };
}

/** The 25 bunches on the bicycle, or the 25 lanterns: one for each 4% of the session. */
export const BUNCHES = art.steps["timer-day"].at.length;
/** The lanterns in the order in which they are lit: those of the great boat, those of the small one, and three on the quay. How much light each adds to its boat. */
const SHINE = [
  [44, 40, 38, 46, 46, 42, 30, 28, 29, 27, 28, 36, 28, 27, 28, 28, 20],
  [25, 29, 20, 27, 18],
];
const sum = (all: number[]) => all.reduce((a, b) => a + b, 0);
/** How much of its light the great and the small boat throw on the river, 0 to 1 each. */
export const shine = (lit: number): [big: number, small: number] => [sum(SHINE[0].slice(0, lit)) / sum(SHINE[0]), sum(SHINE[1].slice(0, Math.max(0, lit - SHINE[0].length))) / sum(SHINE[1])];

/** The bougainvillea over the door, or the great ring of lilies: one tuft or flower for each percent of all work. */
export const TUFTS = art.steps.door.at.length;
/** The bunches on the bicycle of a project, one for each 10%. */
export const LOAD = 10;
/** Four kinds of flowers and five bicycles, so that neighbours are not one bicycle twice. */
export const FLOWERS = 4;
export const BICYCLES = 5;

/** The rings of lilies: how many flowers, how far from the boat, how much nearer every second one is, and how large a flower. As in art/vietnam/lilies.cjs. */
export const RINGS = {
  large: { size: 524, R: 212, m: TUFTS, two: 0.85, r: 14.2 },
  small: { size: 264, R: 96, m: 40, two: 0.72, r: 13.6 },
} as const;

/**
 * A mask that lets `open` flowers of a ring be seen, clockwise from the top, and never cuts one in half: the last one is
 * whole, and what the next one would lay over it is left out.
 */
export function petals(ring: keyof typeof RINGS, open: number): string {
  const { size, R, m, two, r } = RINGS[ring];
  if (open <= 0) return "linear-gradient(transparent, transparent)";
  if (open >= m) return "none";
  const c = size / 2;
  const at = (i: number, d = R * (i % 2 ? two : 1)) => {
    const a = ((i + 0.5) / m - 0.25) * 2 * Math.PI;
    return [c + Math.cos(a) * d, c + Math.sin(a) * d].map((v) => +v.toFixed(1));
  };
  const disc = (i: number, fill: string, k: number) => {
    const [x, y] = at(i);
    return `<circle cx='${x}' cy='${y}' r='${+(r * k).toFixed(1)}' fill='${fill}'/>`;
  };
  const [x, y] = at(open - 0.5, c * 1.5);
  const sector = `<path d='M${c},${c}V${-c / 2}A${c * 1.5},${c * 1.5} 0 ${open * 2 > m ? 1 : 0} 1 ${x},${y}Z' fill='#fff' filter='url(#f)'/>`;
  const shut = [open + 1, open, m - 2, m - 1].filter((i) => i >= open && i < m);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${size} ${size}'><filter id='f'><feGaussianBlur stdDeviation='3'/></filter><filter id='g' x='-.1' y='-.1' width='1.2' height='1.2'><feGaussianBlur stdDeviation='1.2'/></filter><mask id='m'>${sector}${shut.map((i) => disc(i, "#000", 1)).join("")}<g filter='url(#g)'>${[open - 2, open - 1, 0, 1].filter((i) => i >= 0 && i < open).map((i) => disc(i, "#fff", 0.98)).join("")}</g></mask><rect width='100%' height='100%' mask='url(#m)'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** The road over the pass has five lanes. Few tasks ride in the middle of it. */
export const LANES = 5;
export const laneOf = (i: number, n: number): number => i + Math.floor((LANES - Math.min(n, LANES)) / 2);

/** Sessions without a task: as many as find room side by side. */
export const WAITING = 5;
/** The longer a session, the larger its bunch or its boat. */
export const bulk = (seconds: number[]): number[] => {
  const longest = Math.max(1, ...seconds);
  return seconds.map((s) => +(0.62 + (0.54 * s) / longest).toFixed(3));
};
