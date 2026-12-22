import { ringRadii, sector, type Measure } from "../../lib/measure";
import { cn } from "../../lib/cn";

const SIZE = 400;
const C = SIZE / 2;
/** Radius of the middle of a disc that shows projects; it holds a number. */
export const DISC_HOLE = 78;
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
 * The picture is a chart: a ring's strong arc is what is done, the duller arc after
 * it a projection, and the quartered tints behind are what is left. All rings have
 * the same area, so one percent takes the same amount of colour on each of them.
 * Every colour that is not data comes from the --disc-* tokens. Hidden from screen
 * readers: whatever shows it says the same in words.
 *
 * With rings, the middle stays clear for a number. Without, plain colour fills it.
 */
export function Disc({
  rings,
  outer = C,
  hole = DISC_HOLE,
  active,
  className,
}: {
  rings?: Measure[];
  /** radius of the whole disc, in a 400 unit box */
  outer?: number;
  hole?: number;
  /** key of the ring to pick out; the others step back */
  active?: string | null;
  className?: string;
}) {
  const shown = rings ?? BLANK;
  const radii = ringRadii(shown.length, outer, hole, 40);
  const core = radii[shown.length];
  // thin rings share one tint a quarter, or the ground turns into stripes
  const step = radii[0] - radii[1] < 14 ? 0 : 3;
  return (
    <svg className={cn("disc", className)} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden>
      {shown.map((ring, i) => {
        const r1 = radii[i];
        // each ring overlaps the next by half a unit, or the page shows through the seam
        const r0 = radii[i + 1] - 0.5;
        return (
          <g key={ring.key} className="disc-ring" data-dim={active != null && active !== ring.key}>
            {ring.title && <title>{ring.title}</title>}
            <Band inner={r0} outer={r1} kind="tint" shift={i * step} />
            {ring.parts.map((p) => (
              <path key={`${p.from}-${p.color}`} d={sector(C, C, r0, r1, p.from, p.to)} style={{ fill: p.soft ? `color-mix(in srgb, ${p.color} 50%, var(--disc-soft))` : p.color }} />
            ))}
            {i > 0 && <circle cx={C} cy={C} r={r1} className="disc-line" />}
          </g>
        );
      })}
      {rings ? (
        <circle cx={C} cy={C} r={core} className="disc-hole" />
      ) : (
        [1, 0.5].map((f, i) => <Band key={f} inner={i === 0 ? core / 2 - 0.5 : 0} outer={core * f} kind="core" shift={i * 2} />)
      )}
    </svg>
  );
}
