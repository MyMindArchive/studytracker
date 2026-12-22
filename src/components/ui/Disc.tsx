import { sector, type Measure } from "../../lib/measure";
import { cn } from "../../lib/cn";

const SIZE = 400;
const C = SIZE / 2;
/** Radius of the plain colour in the middle, which carries no data. */
const CORE = 40;
const QUARTERS = [0, 1, 2, 3];
/** What an empty screen shows: rings with nothing done on them yet. */
const BLANK: Measure[] = QUARTERS.slice(1).map((q) => ({ key: `blank-${q}`, title: "", parts: [] }));

/** Four quarters of one band; `kind` picks which set of skin colours fills them. */
function Band({ inner, outer, kind, shift = 0 }: { inner: number; outer: number; kind: "tint" | "core"; shift?: number }) {
  return (
    <>
      {QUARTERS.map((q) => (
        <path key={q} d={sector(C, C, inner, outer, q / 4, (q + 1) / 4)} style={{ fill: `var(--disc-${kind}-${((q + shift) % 4) + 1})` }} />
      ))}
    </>
  );
}

/**
 * Concentric rings of colour, after the discs painted in Paris in the 1910s.
 * The picture is a chart: a ring's strong arc is what is done, a lighter arc is
 * a projection, and the quartered tints behind are what is left. Every colour
 * that is not data comes from the --disc-* tokens. Hidden from screen readers:
 * whatever shows it says the same in words.
 *
 * `hole` leaves the middle clear, for the timer's digits. There the rings are thin,
 * so one tint fills a whole quarter and hairlines part them: a tint per ring turns
 * into stripes that drown the data.
 */
export function Disc({
  rings = BLANK,
  outer = C,
  hole,
  maxRing = 48,
  active,
  className,
}: {
  rings?: Measure[];
  /** radius of the whole disc, in a 400 unit box */
  outer?: number;
  hole?: number;
  maxRing?: number;
  /** key of the ring to pick out; the others step back */
  active?: string | null;
  className?: string;
}) {
  const width = Math.min(maxRing, (outer - (hole ?? CORE)) / Math.max(1, rings.length));
  const core = outer - width * rings.length;
  // one or two projects leave a wide middle, which takes more bands
  const bands = Math.max(2, Math.round(core / CORE));
  return (
    <svg className={cn("disc", className)} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden>
      {hole !== undefined && <Band inner={core} outer={outer} kind="tint" />}
      {rings.map((ring, i) => {
        const r1 = outer - width * i;
        // each ring overlaps the next by half a unit, or the page shows through the seam
        const r0 = Math.max(0, r1 - width - 0.5);
        return (
          <g key={ring.key} className="disc-ring" data-dim={active != null && active !== ring.key}>
            {ring.title && <title>{ring.title}</title>}
            {hole === undefined && <Band inner={r0} outer={r1} kind="tint" shift={3 + i * 3} />}
            {ring.parts.map((p) => (
              <path key={`${p.from}-${p.color}`} d={sector(C, C, r0, r1, p.from, p.to)} style={{ fill: p.soft ? `color-mix(in srgb, ${p.color} 50%, var(--disc-soft))` : p.color }} />
            ))}
            {hole !== undefined && i > 0 && <circle cx={C} cy={C} r={r1} className="disc-line" />}
          </g>
        );
      })}
      {hole === undefined ? (
        Array.from({ length: bands }, (_, i) => (
          <Band key={i} inner={(core * (bands - 1 - i)) / bands} outer={(core * (bands - i)) / bands + (i > 0 ? 0.5 : 0)} kind="core" shift={i * 2 + (i >> 1)} />
        ))
      ) : (
        <circle cx={C} cy={C} r={core} className="disc-hole" />
      )}
    </svg>
  );
}
