import { dice } from "./dice";

/**
 * One touch of a picture: a shape filled with `ink`, or a line `line` wide. With `to` the ink runs from the
 * top of the shape to its foot, with `via` through a third one in between. A picture is a list of them from the
 * back to the front, and all three states of a canvas (chalk, underpaint, paint) are drawn from the same list,
 * so they fit onto each other.
 */
export interface Touch {
  ink: string;
  d: string;
  to?: string;
  /** the ink half-way down */
  via?: string;
  line?: number;
  /** leaves, flowers, clouds: in chalk they are scribbled, not outlined one by one */
  loose?: boolean;
  /** shadows, glints and small things that come with the colour: a drawing would only get crowded */
  late?: boolean;
  /** a glaze: paint so thin that what is under it shows, 0 to 1. Light and shade that lie on something */
  thin?: number;
}

/** How many numbers each letter of a path takes. */
const TAKES: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, Q: 4, T: 2, C: 6, S: 4, A: 7, Z: 0 };
/**
 * How high and how low a path goes. A curve counts as if it went all the way to its handles, and an arc as if it were
 * whole, so this can be more than what is drawn and never less.
 */
export function reach(d: string): [number, number] {
  let [y, start, top, foot] = [0, 0, Infinity, -Infinity];
  for (const [, letter, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const kind = letter.toUpperCase();
    const from = () => (letter === kind ? 0 : y);
    const v = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    if (kind === "Z") y = start;
    for (let i = 0; TAKES[kind] > 0 && i + TAKES[kind] <= v.length; i += TAKES[kind]) {
      const o = from();
      const seen = kind === "H" ? [y] : kind === "V" ? [o + v[i]] : kind === "A" ? [y - 2 * v[i + 1], y + 2 * v[i + 1], o + v[i + 6]] : Array.from({ length: TAKES[kind] / 2 }, (_, k) => o + v[i + 2 * k + 1]);
      top = Math.min(top, ...seen);
      foot = Math.max(foot, ...seen);
      y = seen[seen.length - 1];
      if (kind === "M" && i === 0) start = y;
    }
  }
  return [top, foot];
}
const reaches = new WeakMap<Touch, [number, number]>();
/** The touches of a picture that show between two heights. What they are made of is measured once. */
export function between(touches: Touch[], top: number, foot: number): Touch[] {
  return touches.filter((t) => {
    let at = reaches.get(t);
    if (!at) reaches.set(t, (at = reach(t.d)));
    const wide = (t.line ?? 0) / 2;
    return at[1] + wide >= top && at[0] - wide <= foot;
  });
}

export const fill = (ink: string, d: string, to?: string, via?: string): Touch => ({ ink, d, to, via });
export const loose = (ink: string, d: string): Touch => ({ ink, d, loose: true });
export const late = (ink: string, d: string, to?: string): Touch => ({ ink, d, to, late: true });
export const line = (ink: string, width: number, d: string): Touch => ({ ink, d, line: width });
export const hair = (ink: string, width: number, d: string): Touch => ({ ink, d, line: width, late: true });
export const glaze = (ink: string, thin: number, d: string): Touch => ({ ink, d, thin, late: true });

export const n = (v: number) => Math.round(v * 10) / 10;
export const box = (x: number, y: number, w: number, h: number) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;
export const oval = (x: number, y: number, rx: number, ry = rx) => `M${n(x - rx)} ${n(y)}a${n(rx)} ${n(ry)} 0 1 0 ${n(2 * rx)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-2 * rx)} 0z`;
/** A flat stroke of the brush, pointed at both ends. */
export const stroke = (x: number, y: number, w: number, h: number) => `M${n(x)} ${n(y)}q${n(w / 2)} ${n(-h)} ${n(w)} 0q${n(-w / 2)} ${n(h)} ${n(-w)} 0z`;
/** Straight lines through absolute points, closed. */
export const area = (...p: number[]) => `M${Array.from({ length: p.length / 2 }, (_, i) => `${n(p[2 * i])} ${n(p[2 * i + 1])}`).join("L")}Z`;
/** The same picture of one thing for every value. */
export const each = <T,>(of: readonly T[], draw: (v: T, i: number) => string) => of.map(draw).join("");
/** `count` numbers from `from`, `step` apart. */
export const steps = (from: number, step: number, count: number) => Array.from({ length: count }, (_, i) => from + i * step);

/** Leaves, stones, light on water: `count` ovals scattered over an ellipse. */
export const scatter = (seed: number, count: number, x: number, y: number, rx: number, ry: number, size: [number, number], flat = 0.75) => {
  const roll = dice(seed);
  return Array.from({ length: count }, () => {
    const [turn, far, r] = [roll(0, Math.PI * 2), Math.sqrt(roll(0, 1)), roll(...size)];
    return oval(x + Math.cos(turn) * far * rx, y + Math.sin(turn) * far * ry, r, r * flat);
  }).join("");
};

/** Strokes on water or in a field, short far away and long in front, between the heights `y0` and `y1`. */
export const ripples = (seed: number, count: number, x: [number, number], y: [number, number], w: [number, number], thick = 0.09) => {
  const roll = dice(seed);
  return Array.from({ length: count }, () => {
    const t = roll(0, 1);
    const wide = (w[0] + (w[1] - w[0]) * t) * roll(0.6, 1.2);
    return stroke(roll(...x) - wide / 2, y[0] + (y[1] - y[0]) * t, wide, Math.max(0.5, wide * thick));
  }).join("");
};

/** The path of light under the sun or the moon: broken strokes around `x`, wider towards you. */
export const glitter = (seed: number, x: number, y: [number, number], w: [number, number], count: number) => {
  const roll = dice(seed);
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const wide = (w[0] + (w[1] - w[0]) * t) * roll(0.45, 1.1);
    return stroke(x - wide / 2 + roll(-0.22, 0.22) * wide, y[0] + (y[1] - y[0]) * t, wide, 0.9 + t * 1.3);
  }).join("");
};

/** Grass, straw, rain: `count` short lines from a foot line, leaning by `lean`. */
export const blades = (seed: number, count: number, x: [number, number], y: [number, number], high: [number, number], lean = 0) => {
  const roll = dice(seed);
  return Array.from({ length: count }, () => {
    const [bx, by, h] = [roll(...x), roll(...y), roll(...high)];
    return `M${n(bx)} ${n(by)}q${n(lean * 0.3 + roll(-0.4, 0.4))} ${n(-h * 0.6)} ${n(lean + roll(-0.9, 0.9))} ${n(-h)}`;
  }).join("");
};

/**
 * A cloud with a flat foot and a heaped top, `w` wide from `x` and `h` high over `y`: shade underneath, its body, and
 * light on the side where the sun is (`sun` is -1 for left, 1 for right). No two seeds pile up alike.
 */
export const cloud = (seed: number, x: number, y: number, w: number, h: number, [shade, body, light]: [string, string, string], sun = -1): Touch[] => {
  const roll = dice(seed);
  const count = Math.max(4, Math.round(w / (h * 0.62)));
  const lean = roll(0.35, 0.65);
  const heaps = Array.from({ length: count }, (_, k) => {
    const t = (k + roll(0.2, 0.8)) / count;
    const top = (t < lean ? t / lean : (1 - t) / (1 - lean)) ** 0.7;
    return { cx: x + t * w, high: h * top * roll(0.7, 1), r: h * (0.16 + 0.24 * top) * roll(0.85, 1.2) };
  });
  const pile = (lift: number, size: number, shift: number) => heaps.map((c) => oval(c.cx + shift * c.r, y - c.high * lift - c.r * 0.35, c.r * size * 1.35, c.r * size)).join("");
  return [
    // the foot runs the same way round as the heaps, or it would cut holes where they meet
    loose(shade, `M${n(x - w * 0.04)} ${n(y - h * 0.12)}q${n(w * 0.54)} ${n(h * 0.34)} ${n(w * 1.08)} 0q${n(-w * 0.54)} ${n(-h * 0.5)} ${n(-w * 1.08)} 0z${pile(0.32, 1.05, -sun * 0.25)}`),
    loose(body, pile(0.62, 1, 0)),
    { ...loose(light, pile(0.82, 0.68, sun * 0.42)), late: true },
  ];
};

/** Sets a shape down somewhere else, in another size, turned round with `way` -1. It has to be written in absolute pairs. */
export const put = (d: string, x: number, y: number, size: number, way: 1 | -1 = 1) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a: string, b: string) => `${n(x + way * Number(a) * size)} ${n(y + Number(b) * size)}`);

export interface Person {
  /** hair or a hat, and the skin */
  hair?: string;
  skin?: string;
  /** a skirt or breeches of another colour from the waist down */
  below?: string;
  /** both arms: how far each hand is from the shoulder, in heights */
  arms?: [number, number][];
  /** looks into the picture, so only the hair shows */
  away?: boolean;
}

/** A small person on the ground at `x`,`y`, `h` high: a head on a neck, shoulders, a body that widens to its foot. */
export const person = (x: number, y: number, h: number, dress: string, { hair: top = "#3a2a20", skin = "#d9a985", below, arms = [], away }: Person = {}): Touch[] => {
  const at = (d: string) => put(d, x, y, h);
  return [
    ...arms.map(([ax, ay]) => line(dress, h * 0.075, at(`M${Math.sign(ax) * 0.09} -0.74L${ax * 0.6} ${-0.74 - ay * 0.45}L${ax} ${-0.74 - ay}`))),
    fill(below ?? dress, at("M-0.09 -0.5L-0.17 0L0.17 0L0.09 -0.5Z")),
    fill(dress, at("M-0.11 -0.42Q-0.15 -0.72 -0.11 -0.78Q0 -0.86 0.11 -0.78Q0.15 -0.72 0.11 -0.42Z")),
    fill(skin, `${at("M-0.035 -0.84L-0.035 -0.76L0.035 -0.76L0.035 -0.84Z")}${oval(x, y - h * 0.89, h * 0.07, h * 0.085)}`),
    ...arms.map(([ax, ay]) => late(skin, oval(x + ax * h, y - h * (0.74 + ay), h * 0.035))),
    late(top, away ? at("M-0.08 -0.86Q-0.1 -1 0 -1Q0.1 -1 0.08 -0.86Q0.05 -0.79 0 -0.79Q-0.05 -0.79 -0.08 -0.86Z") : at("M-0.085 -0.88Q-0.09 -1 0 -1Q0.09 -1 0.085 -0.88Q0.04 -0.95 -0.085 -0.88Z")),
  ];
};

/** The shadow a standing thing throws, away from a light over `sun`: long when it is low. */
export const cast = (x: number, y: number, h: number, dx: number, dy: number) => area(x - h * 0.13, y, x + h * 0.13, y, x + dx + h * 0.05, y + dy, x + dx - h * 0.05, y + dy);

export interface Tree {
  /** the trunk and the boughs as one shape, the thin wood as lines */
  wood: string;
  twigs: string;
  /** the side of the trunk and the boughs that the light reaches, as lines; `lit` is that side */
  light: string;
  /** where the thin wood ends: leaves hang here */
  tips: [number, number][];
}

/** A tree that grows by chance and always the same for one seed: every bough bends at its joints and forks on alternating sides. */
export const tree = (seed: number, x: number, y: number, { up, long, wide, depth, crook, fork, sag = 0, lit = -1 }: { up: number; long: number; wide: number; depth: number; crook: number; fork: number; sag?: number; lit?: 1 | -1 }): Tree => {
  const roll = dice(seed);
  const out: Tree = { wood: "", twigs: "", light: "", tips: [] };
  const grow = (x0: number, y0: number, a0: number, len: number, w0: number, left: number, side: number) => {
    let [px, py, a, w] = [x0, y0, a0, w0];
    const spine: [number, number, number, number][] = [[px, py, a, w]];
    const forks: (() => void)[] = [];
    // the trunk itself keeps nearly upright; the boughs do the bending
    const bend = left === depth ? crook * 0.35 : crook;
    for (let i = 1; i <= 4; i++) {
      a += roll(-bend, bend) + sag * Math.cos(a) * 0.25;
      px += (Math.cos(a) * len) / 4;
      py += (Math.sin(a) * len) / 4;
      w = w0 * (1 - 0.1 * i);
      spine.push([px, py, a, w]);
      if (left > 0 && i > 1) {
        const [fx, fy, fa, fw, s] = [px, py, a + side * (i % 2 ? 1 : -1) * fork * roll(0.7, 1.25), w * roll(0.5, 0.68), side * (i % 2 ? 1 : -1)];
        if (i < 4 || left > 1) forks.push(() => grow(fx, fy, fa, len * roll(0.5, 0.74), fw, left - 1, s));
      }
    }
    if (w0 > 1.1) {
      const rim = (s: number) => spine.map(([sx, sy, sa, sw]) => `${n(sx + Math.sin(sa) * s * sw * 0.5)} ${n(sy - Math.cos(sa) * s * sw * 0.5)}`);
      out.wood += `M${[...rim(1), ...rim(-1).reverse()].join("L")}Z`;
      if (w0 > 2.4) out.light += `M${spine.map(([sx, sy, sa, sw]) => { const s = Math.sin(sa) < 0 ? -lit : lit; return `${n(sx + Math.sin(sa) * s * sw * 0.3)} ${n(sy - Math.cos(sa) * s * sw * 0.3)}`; }).join("L")}`;
    } else out.twigs += `M${spine.map(([sx, sy]) => `${n(sx)} ${n(sy)}`).join("L")}`;
    if (left > 0) grow(px, py, a, len * 0.72, w, left - 1, -side);
    else out.tips.push([px, py]);
    forks.forEach((f) => f());
  };
  grow(x, y, up, long, wide, depth, 1);
  return out;
};

/** Leaves round every tip: `count` for each, scattered `far` wide. */
export const leaves = (seed: number, tips: [number, number][], count: number, far: number, size: [number, number], dx = 0, dy = 0) => {
  const roll = dice(seed);
  return tips.map(([x, y]) => Array.from({ length: count }, () => { const r = roll(...size); return oval(x + dx + roll(-far, far), y + dy + roll(-far, far) * 0.7, r, r * 0.68); }).join("")).join("");
};

/** The part of a line that lies inside a convex shape, given by its corners in order round it. */
export const inside = ([x1, y1, x2, y2]: [number, number, number, number], shape: [number, number][]): string => {
  let [from, to] = [0, 1];
  const turn = shape.reduce((a, [x, y], i) => { const [u, v] = shape[(i + 1) % shape.length]; return a + x * v - u * y; }, 0) > 0 ? 1 : -1;
  for (let i = 0; i < shape.length; i++) {
    const [[ax, ay], [bx, by]] = [shape[i], shape[(i + 1) % shape.length]];
    const side = (x: number, y: number) => turn * ((bx - ax) * (y - ay) - (by - ay) * (x - ax));
    const [s1, s2] = [side(x1, y1), side(x2, y2)];
    if (s1 < 0 && s2 < 0) return "";
    if (s1 < 0) from = Math.max(from, s1 / (s1 - s2));
    else if (s2 < 0) to = Math.min(to, s1 / (s1 - s2));
  }
  if (from >= to) return "";
  return `M${n(x1 + (x2 - x1) * from)} ${n(y1 + (y2 - y1) * from)}L${n(x1 + (x2 - x1) * to)} ${n(y1 + (y2 - y1) * to)}`;
};
