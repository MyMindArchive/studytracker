import { between, box, n, type Touch } from "./brush";
import { CANVAS, COURT, LARGE, PAINTINGS } from "./canvases";
import { dice } from "./dice";

export { between, CANVAS, COURT, LARGE, PAINTINGS, type Touch };

/**
 * Which project gets which painting, from the ids in the order the projects were made. Any ten that follow each
 * other have ten different ones. A project keeps its painting for as long as it lives: on the easel, on the red
 * wall and at last in the green room, whatever is added or finished after it.
 */
export function hang(ids: string[]): Map<string, number> {
  const first: number[] = [];
  const wall = new Map<string, number>();
  for (const id of ids) {
    if (first.length < PAINTINGS.length) {
      let at = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) % PAINTINGS.length;
      while (first.includes(at)) at = (at + 1) % PAINTINGS.length;
      first.push(at);
    }
    wall.set(id, first[wall.size % first.length]);
  }
  return wall;
}

/** The same for all projects there are. */
export function wallOf(nodes: { id: string; parent_id: string | null; created_at: string }[]): Map<string, number> {
  const made = nodes.filter((n) => n.parent_id === null).sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  return hang(made.map((n) => n.id));
}

/** How light an ink is to the eye, 0 to 1. */
export function lightness(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return Math.sqrt(0.299 * r * r + 0.587 * g * g + 0.114 * b * b);
}

/**
 * The upper edge of what is painted, `share` of the way up a canvas: strokes of a flat brush that end a
 * little above and a little below the line, and on average exactly on it.
 */
export function brushEdge(share: number, w: number, h: number, seed: number): string {
  if (share >= 1) return box(-9, -9, w + 18, h + 18);
  if (share <= 0) return "M0 0Z";
  const roll = dice(seed);
  const level = h * (1 - share);
  const rough = Math.min(3.2, h * share * 0.5, h * (1 - share) * 0.5);
  const strokes: [number, number][] = [];
  for (let x = 0; x < w; x += strokes.at(-1)![0]) strokes.push([Math.min(roll(2.5, 11), w - x), roll(-rough, rough)]);
  const mean = strokes.reduce((a, [wide, off]) => a + wide * off, 0) / w;
  let d = `M-9 ${h + 9}V${n(level)}H0`;
  let x = 0;
  for (const [wide, off] of strokes) {
    const y = level + off - mean;
    d += `L${n(x + 0.5)} ${n(y)}Q${n(x + wide / 2)} ${n(y - 0.7)} ${n(x + wide - 0.4)} ${n(y + 0.5)}`;
    x += wide;
  }
  return `${d}H${w + 9}V${h + 9}Z`;
}
