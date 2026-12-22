import { useId } from "react";
import { montLevel } from "../../lib/water";
import { cn } from "../../lib/cn";

/** Drawn on a box this large, seen from the causeway: x from the middle, h from the sand up. */
const HALF = 156;
const HEIGHT = 300;

const n = (v: number) => +v.toFixed(1);
const at = (x: number, h: number) => `${n(x)} ${n(HEIGHT - h)}`;
const poly = (...points: [number, number][]) => `M${points.map(([x, h]) => at(x, h)).join("L")}Z`;
const box = (x: number, h: number, w: number, tall: number) => poly([x, h], [x, h + tall], [x + w, h + tall], [x + w, h]);
/** An opening with a pointed head. */
const lancet = (x: number, h: number, w: number, tall: number) =>
  `M${at(x, h)}V${n(HEIGHT - h - tall + w)}Q${at(x, h + tall - w * 0.3)} ${at(x + w / 2, h + tall)}Q${at(x + w, h + tall - w * 0.3)} ${at(x + w, h + tall - w)}V${n(HEIGHT - h)}Z`;
const round = (x: number, h: number, r: number) => `M${at(x - r, h)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
const row = <T,>(count: number, f: (i: number) => T): T[] => Array.from({ length: count }, (_, i) => f(i));

type Tone = "rock" | "tree" | "wall" | "shade" | "roof" | "dark" | "gold";
type Layer = Partial<Record<Tone, string[]>>;
/** Within a layer, what is painted first. The light comes from the left, so shade falls on the right. */
const ORDER: Tone[] = ["rock", "tree", "wall", "shade", "roof", "dark", "gold"];

/** A row of houses, each [x, foot, width, wall, roof]; a negative roof shows its gable to the bay. */
function houses(list: [number, number, number, number, number][]): Layer {
  const l = { wall: [] as string[], shade: [] as string[], roof: [] as string[], dark: [] as string[] };
  for (const [x, h, w, wall, roof] of list) {
    const top = h + wall;
    l.wall.push(box(x, h, w, wall));
    if (roof < 0) {
      l.wall.push(poly([x, top], [x + w / 2, top - roof], [x + w, top]));
      l.roof.push(poly([x - 1, top - 1], [x + w / 2, top - roof + 1.5], [x + w + 1, top - 1], [x + w + 1, top - 3], [x + w / 2, top - roof - 1.5], [x - 1, top - 3]));
    } else {
      l.roof.push(poly([x - 1, top], [x + 2, top + roof], [x + w - 2, top + roof], [x + w + 1, top]));
    }
    l.shade.push(box(x + w * 0.7, h, w * 0.3, wall));
    for (let i = 0; i < Math.floor(w / 5); i++) l.dark.push(box(x + 2.2 + i * 4.6, top - 6, 1.6, 2.8));
  }
  return l;
}

/** A round tower of the ramparts, with a roof or a crown of merlons. */
function bastion(x: number, w: number, tall: number, roof = 0): Layer {
  return {
    wall: [box(x, 0, w, tall), ...(roof ? [] : row(3, (i) => box(x - 0.5 + (i * (w - 2.5)) / 2, tall, 3.5, 3)))],
    shade: [box(x + w * 0.62, 0, w * 0.38, tall)],
    roof: roof ? [poly([x - 1.5, tall], [x + w / 2, tall + roof], [x + w + 1.5, tall])] : [],
    dark: [box(x + w * 0.3, tall * 0.55, 1.4, 5)],
  };
}

const LAYERS: Layer[] = [
  // the church: Romanesque nave, crossing tower, Gothic choir
  {
    wall: [box(-64, 126, 52, 34), box(12, 126, 46, 44), poly([58, 126], [58, 162], [68, 146], [68, 126])],
    shade: [box(-15, 126, 4, 40), box(46, 126, 12, 44), poly([58, 126], [58, 160], [68, 145], [68, 126])],
    roof: [poly([-66, 160], [-62, 173], [-12, 173], [-12, 160]), poly([11, 170], [15, 186], [50, 186], [60, 170])],
    dark: [...row(6, (i) => lancet(-60 + i * 7.6, 141, 3.6, 11)), ...row(5, (i) => lancet(16.5 + i * 8, 134, 4.2, 28)), lancet(60.5, 126, 5, 17)],
  },
  { wall: row(6, (i) => poly([12 + i * 8, 126], [12 + i * 8, 178], [13.4 + i * 8, 190], [14.8 + i * 8, 178], [14.8 + i * 8, 126])) },
  {
    wall: [box(-15, 126, 28, 76), box(-17, 180, 32, 3), box(-17, 200, 32, 4)],
    shade: [box(4, 126, 9, 74), box(4, 180, 11, 3), box(4, 200, 11, 4)],
    dark: [...row(3, (i) => lancet(-11 + i * 7.6, 184, 4.4, 14)), ...row(2, (i) => lancet(-9 + i * 9.5, 163, 5.5, 15))],
    roof: [poly([-15, 204], [-8, 216], [-5, 222], [-1.4, 284], [-0.6, 284], [3, 222], [6, 216], [13, 204]), ...[-15, 11].map((x) => poly([x, 204], [x + 1, 218], [x + 2, 204]))],
    // Saint Michael: the body, a raised sword and the wings
    gold: [poly([-3, 283], [-2.2, 290], [-6.5, 296], [-1.8, 293.5], [-1, 296.5], [1.2, 293.5], [2.6, 300], [3, 293], [6, 295], [1.4, 289], [1.4, 283])],
  },
  // the walls that carry it, with the steep hall of the Merveille on the right
  {
    wall: [box(-80, 84, 170, 46), box(56, 88, 32, 62), box(-84, 84, 22, 38)],
    shade: [...row(13, (i) => box(-73 + i * 12.6, 84, 4.4, 40)), box(80, 88, 10, 62)],
    roof: [poly([54, 150], [58, 164], [86, 164], [91, 150]), poly([-12, 130], [-9, 138], [40, 138], [43, 130])],
    dark: [...row(3, (i) => lancet(60 + i * 7, 124, 3.4, 20)), ...row(11, (i) => lancet(-66 + i * 12.6, 108, 3.2, 11)), ...row(5, (i) => box(-6 + i * 9.6, 124, 2.4, 3.6))],
  },
  // the granite, bare on the west side and wooded where nobody built
  {
    rock: [poly([-150, 0], [-146, 12], [-134, 20], [-128, 36], [-114, 46], [-106, 64], [-92, 76], [-84, 94], [-70, 90], [-58, 98], [-34, 88], [-8, 96], [20, 88], [52, 97], [78, 92], [96, 90], [108, 72], [122, 58], [132, 38], [146, 24], [152, 0])],
    tree: [[-118, 48, 9], [-108, 58, 10], [-99, 70, 10], [-90, 80, 9], [-80, 86, 9], [-68, 84, 10], [-55, 88, 8], [-104, 42, 12], [-90, 55, 14], [-74, 68, 14], [-56, 72, 13], [-40, 80, 9], [-24, 82, 8], [100, 80, 8], [90, 86, 7]].map(([x, h, r]) => round(x, h, r)),
  },
  // the village climbs its one street from the gate on the left to the stairs on the right
  houses([[-14, 70, 14, 12, 8], [2, 72, 12, 14, -8], [16, 70, 15, 13, 9], [34, 72, 13, 12, 8], [66, 70, 13, 13, 8], [80, 68, 12, 14, -8], [94, 62, 13, 13, 7]]),
  // the parish church
  { wall: [box(49, 66, 12, 30)], shade: [box(57, 66, 4, 30)], roof: [poly([48, 96], [55, 114], [62, 96])], dark: [lancet(53, 86, 3, 7)] },
  houses([[-62, 46, 14, 13, 8], [-46, 48, 12, 14, -9], [-32, 50, 15, 13, 9], [-15, 50, 12, 15, 8], [-1, 48, 14, 13, -9], [15, 50, 15, 14, 8], [32, 50, 12, 13, 8], [62, 48, 15, 14, 9], [79, 46, 12, 15, -8], [93, 44, 14, 13, 8], [109, 38, 13, 14, 7]]),
  { tree: [[-78, 40, 10], [-94, 32, 9], [48, 54, 7], [54, 48, 6], [124, 38, 7]].map(([x, h, r]) => round(x, h, r)) },
  houses([[-86, 22, 13, 13, 8], [-71, 24, 15, 14, 8], [-54, 24, 12, 15, -9], [-40, 24, 14, 13, 8], [-24, 24, 13, 16, 9], [-9, 24, 14, 13, -9], [7, 24, 15, 15, 8], [24, 24, 12, 13, 8], [38, 24, 14, 16, -9], [54, 24, 15, 13, 8], [71, 22, 13, 15, 8], [86, 22, 12, 13, -8], [100, 20, 14, 14, 8], [116, 18, 13, 12, 7]]),
  // the ramparts and the gate
  {
    rock: [poly([-152, 0], [-148, 10], [-138, 15], [-126, 9], [-116, 14], [-108, 0])],
    wall: [box(-104, 0, 246, 22), ...row(35, (i) => box(-104 + i * 7.1, 22, 4.4, 3))],
    shade: [box(-104, 0, 246, 5)],
    dark: [lancet(-42, 0, 9, 15), ...row(16, (i) => box(-96 + i * 15.2, 13, 1.2, 4))],
  },
  bastion(-114, 18, 26),
  bastion(-64, 15, 27, 12),
  bastion(-28, 12, 26),
  bastion(20, 20, 24),
  bastion(66, 17, 28, 13),
  bastion(104, 20, 25),
  bastion(134, 17, 22),
];

/** The two states share every shape; .mont-mist and .mont-stone set the colours. */
const SHAPES = LAYERS.flatMap((layer, i) => ORDER.flatMap((tone) => (layer[tone]?.length ? [{ key: `${i}${tone}`, tone, d: layer[tone].join("") }] : [])));

function Stone({ state }: { state: "mist" | "stone" }) {
  return (
    <g className={`mont-${state}`}>
      {SHAPES.map((s) => (
        <path key={s.key} d={s.d} style={{ fill: `var(--mont-${s.tone})` }} />
      ))}
    </g>
  );
}

/**
 * Mont-Saint-Michel, standing clear of the mist from the sand up as far as the work is
 * done. It covers that share of the drawing, not of its height: the rock and the village
 * hold most of the stone and the spire almost none. The archangel is the last to come
 * out. Hidden from screen readers: whatever shows it says the same in words.
 */
export function Mont({ share, className }: { share: number; className?: string }) {
  const id = useId();
  const top = HEIGHT * (1 - montLevel(share));
  return (
    <svg className={cn("mont", className)} viewBox={`${-HALF} 0 ${HALF * 2} ${HEIGHT}`} aria-hidden>
      <Stone state="mist" />
      {share > 0 && (
        <>
          <clipPath id={id}>
            <rect x={-HALF} width={HALF * 2} y={top} height={HEIGHT - top} />
          </clipPath>
          <g clipPath={`url(#${id})`}>
            <Stone state="stone" />
          </g>
          {share < 1 && <line className="mont-level" x1={0} x2={HALF} y1={top} y2={top} />}
        </>
      )}
    </svg>
  );
}
