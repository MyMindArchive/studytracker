import { memo, useId } from "react";
import { dice } from "../../lib/dice";
import type { Measure } from "../../lib/measure";
import { Birds, Onlooker, Strollers } from "./Strollers";
import { Tower, towerReach } from "./Tower";

const disc = (x: number, y: number, r: number) => {
  const [d, left] = [Math.round(2 * r), Math.round(x - r)];
  return `M${left} ${Math.round(y)}a${d / 2} ${d / 2} 0 1 0 ${d} 0a${d / 2} ${d / 2} 0 1 0 ${-d} 0`;
};

/** Drawn at its real size around the tower in the middle, and wide enough for any window. */
const BANK = 3600;
const FOOT = 64;

/**
 * The trees on the bank, in clumps of large and small with a cherry here and there. They stay low
 * by the tower, so that the sky shows through its arch and a low number beside it can be read.
 */
const TREES = (() => {
  const roll = dice(11);
  const out = { trunk: "", leaf: "", light: "", blossom: "", petal: "" };
  for (let x = 10, i = 0; x < BANK - 10; i++) {
    const off = Math.abs(x - BANK / 2);
    const clump = 0.5 + 0.5 * Math.cos((off - 290) / 62);
    const r = off < 190 ? roll(6, 8) : 11 + 12 * clump * Math.min(1, (off - 190) / 60) + roll(-1.5, 1.5);
    const [under, over] = r > 9 && i % 7 === 3 ? (["blossom", "petal"] as const) : (["leaf", "light"] as const);
    out.trunk += `M${Math.round(x) - 1} ${FOOT}v${-Math.round(r)}h3v${Math.round(r)}z`;
    for (let k = 0; k < 7; k++) out[k < 4 ? under : over] += disc(x + roll(-0.7, 0.7) * r, FOOT - r * 1.25 + roll(-0.5, 0.45) * r, roll(0.42, 0.62) * r);
    x += r * roll(1.5, 2.1);
  }
  return out;
})();

/** The street lamps, evenly spaced on both sides of the tower and clear of the number that stands beside it. */
const LAMPS = Array.from({ length: 11 }, (_, i) => 206 + i * 148).flatMap((off) => [BANK / 2 - off, BANK / 2 + off]);

/** Mansard roofs far behind them. */
const ROOFS = (() => {
  const roll = dice(5);
  let d = `M0 ${FOOT}`;
  for (let x = 0; x < BANK; ) {
    const [w, h] = [Math.round(roll(34, 80)), Math.round(Math.abs(x - BANK / 2) < 190 ? roll(9, 15) : roll(16, 34))];
    d += `L${x} ${FOOT - h + 7}L${x + 5} ${FOOT - h}h${w - 10}L${x + w} ${FOOT - h + 7}`;
    x += w;
  }
  return `${d}V${FOOT}Z`;
})();

/**
 * Two clouds, about 100 wide: flat underneath, as they are on a fair day. The second path is the shade
 * along the foot. It is cut to the shape of its cloud, so it can be drawn past the edge.
 */
const CLOUDS = [
  ["M8 34a10 10 0 0 1 1-19a14 14 0 0 1 20-8a19 19 0 0 1 34-1a14 14 0 0 1 21 7a11 11 0 0 1 9 21z", "M-6 34v-10c12 5 21 1 26 1c6 0 10 4 18 3c9-1 12-5 21-4c8 1 13 5 21 3c7-1 14-4 26-2v9z"],
  ["M6 24a8 8 0 0 1 2-15a15 15 0 0 1 26-3a12 12 0 0 1 20 3a10 10 0 0 1 16 3a7 7 0 0 1 2 12z", "M-6 24v-8c12 5 20 1 27 1c8 0 12 3 20 2c7-1 13-3 20-2c6 1 12 2 23 0v7z"],
] as const;
/**
 * Where they stand, measured from the tower: which one, x, y, size. The headline has the left side, and
 * the large one far out on the right is its counterweight.
 */
const SKY = [
  [1, -150, 26, 0.95],
  [1, 38, 74, 1.1],
  [0, 208, 16, 1.55],
  [0, 442, 52, 0.8],
  [1, 520, 14, 1.1],
  [0, 760, 34, 1.2],
] as const;

const HULL = "M-21-5H22C19 3 13 6 6 6H-11C-16 6-19 2-21-5Z";

/** A toy sailboat like those on the pond of the Luxembourg Garden, its sails in the project's colour. */
function Boat() {
  const drawing = (
    <>
      <path className="boat-hull" d={HULL} />
      <path className="boat-sail" d="M-21-5H22l-1 2.4H-20z" />
      <path className="boat-mast" d="M0-5V-47" />
      <path className="boat-sail" d="M2-46C15-32 20-18 21-9H2Z" />
      <path className="boat-jib" d="M-2-41C-12-29-16-18-17-9H-2Z" />
    </>
  );
  return (
    <svg className="boat" viewBox="-22 -48 45 54" aria-hidden>
      <g transform="translate(0 9) scale(1 -0.34)" opacity={0.13}>
        {drawing}
      </g>
      {drawing}
    </svg>
  );
}

/**
 * A fair day on the Seine. The Eiffel Tower in the middle is gold up to the share `overall` that is
 * done, and `label` says of what: all work on the dashboard, this session on the timer. There it is
 * `quiet`: no boats, no passers-by, only the hen and the fox beside the tower. Every project is a boat on its way to the pier: all start from one line
 * and the way is equally long for each, so they compare by position. The flag ahead of a boat is
 * where its pace gets it by the deadline. Hidden from screen readers: whatever shows it says
 * the same in words.
 */
export const Seine = memo(function Seine({ lanes, overall, label, active, quiet }: { lanes: (Measure & { color: string })[]; overall: number; label?: string; active: string | null; quiet?: boolean }) {
  const ways = lanes.map((m) => ({ ...m, now: m.parts.find((p) => !p.soft)?.to ?? 0, lands: m.parts.at(-1)?.to ?? 0 }));
  const high = overall > 0.82;
  const id = useId();
  return (
    <div className="seine" data-high={high} data-upper={overall > 0.6} data-dark={overall <= 0} style={{ "--share": overall, "--reach": towerReach(high ? overall - 0.16 : overall) } as React.CSSProperties}>
      <svg className="seine-clouds" viewBox={`0 0 ${BANK} 240`} aria-hidden>
        {CLOUDS.map(([shape], i) => (
          <clipPath key={i} id={`${id}cloud${i}`}>
            <path d={shape} />
          </clipPath>
        ))}
        {SKY.map(([which, x, y, size]) => (
          <g key={x} className={x < 0 ? "cloud-left" : x < 100 ? "cloud-mast" : undefined} transform={`translate(${BANK / 2 + x} ${y}) scale(${size})`}>
            <path d={CLOUDS[which][0]} />
            <path className="cloud-shade" d={CLOUDS[which][1]} clipPath={`url(#${id}cloud${which})`} />
          </g>
        ))}
      </svg>
      <svg className="seine-roofs" viewBox={`0 0 ${BANK} ${FOOT}`} aria-hidden>
        <path d={ROOFS} />
      </svg>
      <svg className="seine-trees" viewBox={`0 0 ${BANK} ${FOOT}`} aria-hidden>
        <g id={`${id}trees`}>
          {(Object.keys(TREES) as (keyof typeof TREES)[]).map((part) => (
            <path key={part} className={`tree-${part}`} d={TREES[part]} />
          ))}
        </g>
      </svg>
      <svg className="seine-lamps" viewBox={`0 0 ${BANK} ${FOOT}`} aria-hidden>
        <radialGradient id={id}>
          <stop className="lamp-glow" stopOpacity={0.6} />
          <stop className="lamp-glow" offset={0.35} stopOpacity={0.2} />
          <stop className="lamp-glow" offset={1} stopOpacity={0} />
        </radialGradient>
        {LAMPS.map((x) => (
          <g key={x} transform={`translate(${x} ${FOOT})`}>
            <circle className="lamp-halo" cy={-31} r={22} fill={`url(#${id})`} />
            <path className="lamp-post" d="M-2.5 0L-0.9-3V-27H0.9V-3L2.5 0Z" />
            <path className="lamp-light" d="M-2.2-27.5L-3.2-34H3.2L2.2-27.5Z" />
            <path className="lamp-post" d="M-3.8-34L0-37.5L3.8-34Z" />
          </g>
        ))}
      </svg>
      <svg className="seine-folk" viewBox={`0 0 ${BANK} ${FOOT}`} aria-hidden>
        <g id={`${id}folk`} transform={`translate(${BANK / 2} ${FOOT + 2})`}>
          <Strollers quiet={quiet} />
        </g>
        {!quiet && (
          <g transform={`translate(${BANK / 2} ${FOOT})`}>
            <Birds />
          </g>
        )}
      </svg>
      <div className="seine-tower">
        <Tower share={overall} className="tower" />
        {label && (
          <p className="tower-level">
            <span className="stat text-4xl">{Math.round(overall * 100)}%</span>
            <span className="text-xs">{label}</span>
          </p>
        )}
      </div>
      <div className="river">
        <Tower share={overall} className="tower tower-mirror" mirror />
        {/* what stands on the bank, upside down in the water: the trees, the people, and the lamps when they are lit */}
        <svg className="river-bank" viewBox={`0 0 ${BANK} 34`} preserveAspectRatio="none" aria-hidden>
          <use className="river-trees" href={`#${id}trees`} transform={`translate(0 ${FOOT * 0.72}) scale(1 -0.72)`} />
          <use className="river-folk" href={`#${id}folk`} transform={`translate(0 ${FOOT * 0.72}) scale(1 -0.72)`} />
          <radialGradient id={`${id}water`}>
            <stop className="lamp-glow" stopOpacity={1} />
            <stop className="lamp-glow" offset={0.5} stopOpacity={0.6} />
            <stop className="lamp-glow" offset={1} stopOpacity={0} />
          </radialGradient>
          {LAMPS.map((x) => (
            <ellipse key={x} className="lamp-halo" cx={x} rx={6.5} ry={34} fill={`url(#${id}water)`} />
          ))}
        </svg>
        {ways.map((w) => (
          <figure key={w.key} className="lane" data-dim={active !== null && active !== w.key} style={{ "--way": w.color, "--now": w.now, "--lands": w.lands } as React.CSSProperties}>
            <figcaption className="lane-name truncate text-sm">{w.title}</figcaption>
            <div className="lane-way">
              <i className="lane-wake" />
              {w.lands > w.now && (
                <>
                  <i className="lane-ahead" />
                  <i className="lane-flag" />
                </>
              )}
              <span className="lane-now stat">{Math.round(w.now * 100)}%</span>
              <Boat />
            </div>
            {/* a lantern on the pier, so in the evening every boat sails towards a light */}
            <svg className="lane-light" viewBox="-6 -20 12 20" aria-hidden>
              <circle className="lamp-halo" cy={-11} r={26} fill={`url(#${id})`} />
              <path className="lamp-post" d="M-3.5 0V-3H-0.9V-7.5H0.9V-3H3.5V0Z" />
              <path className="lamp-light" d="M-2.7-7.5L-3.9-15H3.9L2.7-7.5Z" />
              <path className="lamp-post" d="M-4.8-15L0-19L4.8-15Z" />
            </svg>
          </figure>
        ))}
      </div>
      <p className="quay text-xs">
        {ways.some((w) => w.lands > w.now) && (
          <>
            <i className="lane-flag" /> where your pace gets you by the deadline
          </>
        )}
        {ways.length > 0 && <span className="river-finish">finished</span>}
        <Onlooker />
      </p>
    </div>
  );
});
