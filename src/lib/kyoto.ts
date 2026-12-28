import forge from "./forge.json";
import cat from "./cat.json";
import parade from "./parade.json";
import pond from "./pond.json";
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

/** The nights on which the timer shows the smith and the fox spirit: at the temple pond in spring, at the river festival in summer, behind the round window in winter, and in autumn one evening at the forge and the next on a straw mat, where the ghosts go by. */
export type Night = "pond" | "festival" | "forge" | "parade" | "window";
const NIGHTS: Record<string, Night> = { spring: "pond", summer: "festival", autumn: "forge", winter: "window" };
export const nightOf = (season: string | undefined, dark: boolean, second = false): Night | null => (dark && season && (season === "autumn" && second ? "parade" : NIGHTS[season])) || null;
/** Whether it is the second of two evenings. An evening lasts until noon, so that no picture changes under somebody who works past midnight. */
export const isSecond = (on: Date): boolean => {
  const evening = new Date(on.getTime() - 12 * 3600e3);
  return (Date.UTC(evening.getFullYear(), evening.getMonth(), evening.getDate()) / 864e5) % 2 === 1;
};

/** Tells of a change to what applyTheme() writes on <html>. */
const onRoot = (...attributeFilter: string[]) => (changed: () => void) => {
  const watch = new MutationObserver(changed);
  watch.observe(document.documentElement, { attributeFilter });
  return () => watch.disconnect();
};
const onNights = onRoot("class", "data-nights", "data-evening");
const onSeason = onRoot("data-season");

/** Which of these nights it is, if any. applyTheme() writes their season and the theme on <html>, also when the system changes its own. */
export function useNight(): Night | null {
  return useSyncExternalStore(
    onNights,
    () => nightOf(document.documentElement.dataset.nights, document.documentElement.classList.contains("dark"), document.documentElement.dataset.evening === "second"),
    () => null,
  );
}

/** The season the pictures are in, as applyTheme() writes it on <html>. */
export function useSeason(): Season | null {
  return useSyncExternalStore(onSeason, () => (document.documentElement.dataset.season as Season | undefined) ?? null, () => null);
}

/** How many pictures a second what falls through the air takes, and in how many pieces a petal comes down (@keyframes petal-fall). */
const FALL_FPS = 30;
const PETAL_PIECES = 16;
/**
 * The petals in the air. Each has a place, a size, a way to drift and an ink of its own, and all of them move on in the same
 * moment, so the picture is put together only as often as one of them needs it. Spread out by the golden ratio and not by
 * chance: no clumps, and the same petals every time.
 */
export const PETALS: Record<`--${string}`, string | number>[] = Array.from({ length: 26 }, (_, i) => {
  const part = (step: number) => ((i + 1) * step) % 1;
  const [across, when, some] = [part(0.61803), part(0.75488), part(0.56984)];
  const pieces = 20 + Math.round(some * 14); // so many pictures for each piece of the way down: 11 to 18 seconds
  const way = pieces * PETAL_PIECES;
  return {
    "--x": `${Math.round((4 + across * 104) * 10) / 10}%`,
    "--from": `${Math.round(some * 34)}cqh`,
    "--size": `${Math.round((0.72 + when * 0.5) * 100) / 100}`,
    "--drift": `${-60 - Math.round(some * 110)}px`,
    "--swing": `${10 + Math.round(across * 12)}px`,
    "--ink": i % 3,
    "--at": Math.round(when * 1000) / 1000,
    "--pieces": pieces,
    "--fall": `${way / FALL_FPS}s`,
    "--turns": 2 + (i % 2),
    "--late": `${-Math.round(when * way) / FALL_FPS}s`,
    "--axis": ["1 0.5 0.3", "0.4 1 0.5", "0.7 -0.6 0.4"][i % 3],
  };
});

/** The fireworks of the river festival: at which share of the session each begins, and how long it takes to open. One begins when the one before it is open. art/kyoto/festival.py prints it. */
export const SHOW: [at: number, span: number][] = [[0, 0.16], [0.165, 0.16], [0.33, 0.16], [0.495, 0.16], [0.66, 0.16], [0.825, 0.16], [1, 0]];
/** The largest one, for whoever gets to the end: it opens at the goal and at no share before it. */
export const LARGEST = SHOW.length - 1;
const between = (x: number) => Math.max(0, Math.min(1, x));
/**
 * What the sky shows at `share` of the session, 0 to 1 each: how far every firework is open, and the light on the two who
 * watch, which is full only under the largest.
 */
export function sky(share: number): { open: number[]; lit: number } {
  return {
    open: SHOW.map(([at, span], i) => {
      const open = span ? 1 - (1 - between((share - at) / span)) ** 2.4 : Number(share >= at);
      // a rocket has just brought the first one, so it opens a good piece at once
      return i === 0 && share > 0 ? 0.35 + 0.65 * open : open;
    }),
    lit: share >= 1 ? 1 : 0.7 * share ** 0.8,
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
export function windowBox(step: number | "front") {
  const [x, y, w, h] = step === "front" ? view.front : step < WINDOW_STEPS ? view.work : view.done;
  return { left: share(x, view.size[0]), top: share(y, view.size[1]), width: share(w, view.size[0]), height: share(h, view.size[1]) };
}

/** The five lanterns by the pond, one for every fifth of the session. */
export const POND_LAMPS = pond.lamps;
/** The picture of the two at the goal. Before it there is one for each lantern, and one for the moment before the first burns. */
export const POND_ENDS = POND_LAMPS.length + 1;
/** Which picture of the two it is, and so how many lanterns burn. The first is lit as soon as the clock has begun. */
export const pondStation = (share: number): number => (share >= 1 ? POND_ENDS : share <= 0 ? 0 : Math.min(POND_LAMPS.length, Math.floor(share * POND_LAMPS.length + 1e-6) + 1));
const POND: Record<string, number[]> = pond.parts;
const box = ([x, y, w, h]: number[]) => ({ left: share(x, pond.size[0]), top: share(y, pond.size[1]), width: share(w, pond.size[0]), height: share(h, pond.size[1]) });
/** Where a part of the pond lies in the picture. art/kyoto/pond.py writes it. */
export const pondBox = (part: string) => box(POND[part]);
export const POND_BOUGHS = Object.keys(POND).filter((part) => part.startsWith("bough"));
/** The three sheets of current and petals, as high as they lie in the water below its edge. */
export const POND_FLOWS = Object.entries(pond.flows).map(([name, [, y, , h]]) => {
  const water = POND.still[3] - pond.water;
  return [name, { top: share(y - pond.water, water), height: share(h, water) }] as const;
});
/** What stands on land, cut off where the water begins. */
export const pondCrop = { clipPath: `inset(0 0 ${share(pond.size[1] - pond.water, pond.size[1])})` };

/** The parade: who walks behind whom, and how many places there are on the way. art/kyoto/parade.py writes both, and where they lie. */
export const PARADE_ORDER = parade.order;
export const PARADE_LAST = parade.places.length - 1;
/** Behind the last place is the shrine. Who is that far is not seen any more. */
export const PARADE_GONE = PARADE_LAST + 1;
/** At the goal those who are still on the way go on by so many places. */
const HURRY = 9;
/** Where the first of them is: one place on with every step, and past the last one when the goal is reached. */
export const paradeStep = (share: number): number => (share >= 1 ? PARADE_GONE : Math.min(PARADE_LAST, Math.floor(Math.max(0, share) * PARADE_GONE + 1e-6)));
/** The place of the one who walks as number `i`, or null as long as it has not come. */
export const ghostPlace = (i: number, step: number): number | null => {
  const at = step > PARADE_LAST ? PARADE_LAST + HURRY - i : step - i;
  return at < 0 ? null : Math.min(PARADE_GONE, at);
};
/** The box one of them stands in is this part of the picture, across and down. A share of it is a place, so it cannot be nothing, and a graphics chip keeps all of it, so it is small. */
const CELL = 0.1;
const inCell = (part: number, whole: number) => share(part, whole * CELL);
const spot = ([x, y, size]: number[]) => `translate(${inCell(x, parade.size[0])}, ${inCell(y, parade.size[1])}) scale(${size}, ${Math.abs(size)})`;
const spotAt = (at: number) => parade.track[Math.max(0, Math.min(PARADE_GONE, at + 1)) * parade.pieces] ?? parade.track[parade.track.length - 1];
/** They are drawn round their own feet, in the size of the first place. */
export const placeStyle = (at: number) => ({ transform: spot(spotAt(at)), opacity: at >= PARADE_GONE ? 0 : 1 });
/** From this size on only a dark shape and its light are seen. */
const FAR = 0.24;
export const isFar = (at: number): boolean => Math.abs(spotAt(at)[2]) < FAR;
/** At which share of the way from one place to another only the light is left of them, or null if it does not come to that. */
export function farFrom(from: number, to: number): number | null {
  const until = Math.min(to, PARADE_LAST);
  const way = parade.track.slice((from + 1) * parade.pieces, (until + 1) * parade.pieces + 1);
  const i = way.findIndex(([, , size]) => Math.abs(size) < FAR);
  return i > 0 ? i / (way.length - 1) : null;
}
/** From one place to another along the way, round its bends. -1 is out of the picture. */
export function paradeWalk(from: number, to: number) {
  const until = Math.min(to, PARADE_LAST);
  const way = parade.track.slice((from + 1) * parade.pieces, (until + 1) * parade.pieces + 1).map((at) => ({ transform: spot(at), opacity: 1 }));
  return to > until ? [...way, { transform: spot(spotAt(until)), opacity: 0 }] : way;
}
/** The umbrella that comes too late, with a print of its own. */
const run = (x: number) => ({ transform: spot([x, 686, 1.28]) });
export const LATE = run(486);
export const LATE_WALK = [run(880), LATE];
const PARADE: Record<string, number[]> = parade.parts;
const inPicture = (x: number, y: number, w: number, h: number) => ({ left: share(x, parade.size[0]), top: share(y, parade.size[1]), width: share(w, parade.size[0]), height: share(h, parade.size[1]) });
export const paradeBox = (part: string) => inPicture(...(PARADE[part] as [number, number, number, number]));
export const ghostBox = (part: string) => {
  const [x, y, w, h] = (parade.ghosts as Record<string, number[]>)[part];
  // it sways about its feet
  return { left: inCell(x, parade.size[0]), top: inCell(y, parade.size[1]), width: inCell(w, parade.size[0]), height: inCell(h, parade.size[1]), transformOrigin: `${share(-x, w)} ${share(-y, h)}` };
};
export const PARADE_PARTS = { groves: parade.groves.map((_, i) => `grove${i}`), stones: parade.stones.map((_, i) => `stone${i}`) };
/** How much light there is at a step, 0 to 1: in the shrine, in the maples and in the stone lanterns. They take it from the first of the parade, the maples little by little. */
export function paradeLight(step: number): { warm: number; groves: number[]; stones: number[] } {
  if (step > PARADE_LAST) return { warm: 1, groves: parade.groves.map(() => 1), stones: parade.stones.map(() => 1) };
  const head = parade.places[step];
  const round = (x: number) => Math.round(x * 100) / 100;
  return { warm: round(between((step / PARADE_LAST - 0.5) / 0.5) * 0.7), groves: parade.groves.map((d) => round(between((head - d) / 320) * 0.82)), stones: parade.stones.map((d) => Number(head > d)) };
}

/** What the cat on the veranda does in each picture. By day he lies there, and from half of the session on he is asleep. */
const CAT: Record<Night, string> = { pond: "watch", festival: "steal", forge: "flop", parade: "flop", window: "sleep" };
export const catPose = (share: number, at: Night | null): string => (share >= 1 ? (at ? "goal" : "glad") : at ? CAT[at] : share < 0.5 ? "loaf" : "nap");
const LAYERS = cat as unknown as Record<string, [part: string, moves: string | null, place: number[]][]>;
export const catLayers = (pose: string) => LAYERS[pose];
/** Where a layer of him lies in the picture. art/kyoto/catpaint.py writes it. */
export const catBox = (pose: string, part: string) => {
  const [x, y, w, h] = LAYERS[pose].find(([name]) => name === part)![2];
  return { left: share(x, 727), top: share(y, 836), width: share(w, 727), height: share(h, 836) };
};

/** In how many strands the light of the lanterns goes through the cherry. */
const STRANDS = 72;
/** How much of the lanterns' light a strand has at `share` of the session, 0 to 1. They light up from left to right, and never go dark again. */
export function strands(share: number): number[] {
  return Array.from({ length: STRANDS }, (_, i) => {
    const late = (i * 0.61803) % 1; // neighbours are not lit in the same moment
    return share >= 1 ? 1 : between((share * POND_LAMPS.length - (i / STRANDS) * 3.95 - late * 0.16) / 0.85);
  });
}
/** The same as a mask for a part of the picture. At the goal there is none, so that nothing is left in the dark. */
export function blossoms(at: number, part: string): string | undefined {
  if (at >= 1) return undefined;
  const [x, , w] = POND[part] ?? POND[part.replace("-lit", "")];
  const [from, to] = pond.crown;
  const wide = (to - from) / STRANDS;
  const place = (i: number) => Math.round((((from + i * wide) * pond.step - x) / w) * 1e3) / 10;
  const ink = (light: number) => `rgb(0 0 0 / ${Math.round(light * 100) / 100})`;
  const lit = strands(at);
  // only where the light changes there is something to say
  const stops = lit.flatMap((light, i) => (i && i < STRANDS - 1 && lit[i - 1] === light && lit[i + 1] === light ? [] : [`${ink(light)} ${place(i + 0.2)}%`, `${ink(light)} ${place(i + 0.8)}%`]));
  return `linear-gradient(90deg, ${stops.join(", ")})`;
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
