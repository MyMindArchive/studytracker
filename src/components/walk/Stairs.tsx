import { memo } from "react";
import { VICTORY } from "../../lib/victory";
import { spread, uncross } from "../../lib/walk";
import { limb } from "../ui/Visitors";

export interface Climbing {
  id: string;
  name: string;
  /** 0 to 100 */
  pct: number;
  color: string;
}

/** The picture is 400 wide and 680 high, with twenty steps, so one step is five percent. */
const W = 400;
const H = 680;
const STEPS = 20;
const FOOT = { x: 64, y: 664 };
const STEP = { w: 9.5, h: 14 };
const TOP = { x: FOOT.x + STEPS * STEP.w, y: FOOT.y - STEPS * STEP.h };
/** How far apart two labels have to stand: a label's height and a little air. */
const GAP = 31;
/** From this step on there is more room for a label on the wall than on the stone under the stairs. */
const TURN = 15;
/** The arch over the landing, and where the statue stands in it. */
const ARCH = { x: 331, y: 158, r: 90 };
/** Who has not begun yet stands in line on the floor, one behind the other. */
const QUEUE = 10.5;

const n = (v: number) => Math.round(v * 10) / 10;
/** Where the edge of the stairs is at the height `y`. */
const edgeAt = (y: number) => FOOT.x + ((FOOT.y - y) / STEP.h) * STEP.w;
const TREADS = Array.from({ length: STEPS }, (_, i) => i);
const FLIGHT = `M-400 ${FOOT.y}H${FOOT.x}${TREADS.map(() => `v${-STEP.h}h${STEP.w}`).join("")}H900V${H + 40}H-400Z`;

/** The opening of the arch, made smaller by `by` all round: the thickness of the wall shows between two of them. */
const OPENING = (by: number) => `M${ARCH.x - ARCH.r + by} ${FOOT.y}V${ARCH.y}A${ARCH.r - by} ${ARCH.r - by} 0 0 1 ${ARCH.x + ARCH.r - by} ${ARCH.y}V${TOP.y}H${TOP.x}V${FOOT.y}Z`;
const ARCH_STONES = Array.from({ length: 10 }, (_, k) => {
  const a = Math.PI * (1 + (k + 0.5) / 10);
  return `M${n(ARCH.x + ARCH.r * Math.cos(a))} ${n(ARCH.y + ARCH.r * Math.sin(a))}L${n(ARCH.x + (ARCH.r + 16) * Math.cos(a))} ${n(ARCH.y + (ARCH.r + 16) * Math.sin(a))}`;
}).join("");
/** As high over the steps as the hand of somebody who is on them, and parallel to them. */
const RAIL = `M${FOOT.x - 16} ${FOOT.y - 22}q-4-1-4-3.500t5-2.500H${FOOT.x - 5}L${TOP.x - 5} ${TOP.y - 28}H${TOP.x + 7}`;

/**
 * Someone on the stairs, seen from the side, in the project's colour. On the way up one foot is on the step, one on the
 * next, and a hand is on the rail. Who has not begun stands on both feet and waits.
 */
function Climber({ color, kind, waits }: { color: string; kind: number; waits: boolean }) {
  const coat = kind === 1 ? (waits ? "M-5-77Q1-83 8-80Q12-70 11-58L13-34Q2-30-10-34L-7-56Q-8-68-5-77Z" : "M-5-77Q1-83 8-80Q13-70 12-58L15-36Q3-31-11-37L-7-56Q-8-68-5-77Z") : "M-5-77Q1-83 8-80Q13-70 11-57L10-43H-7Q-9-62-5-77Z";
  return (
    <>
      {waits ? (
        <>
          <path style={limb("shade", 6)} d="M4-46L5-24L4.500-3" />
          <path style={limb("shoe", 4.6)} d="M3.500-2.200H10" />
          <path style={limb("denim", 6.4)} d="M-1-46L-1.500-24L-2-3" />
          <path style={limb("shoe", 4.6)} d="M-3-2.200H4" />
        </>
      ) : (
        <>
          <path style={limb("shade", 6)} d="M-1-46L-4-24L-3-3" />
          <path style={limb("shoe", 4.6)} d="M-4-2.200H2.500" />
          <path style={limb("denim", 6.4)} d="M2-46L16.500-45L17.500-25.500" />
          <path className="fold" d="M12-47.500Q15-45 14-42" />
          <path style={limb("shoe", 4.6)} d="M16.500-24.700H23" />
        </>
      )}
      {kind === 0 && (
        <>
          <path style={{ fill: "var(--bag)" }} d="M-5-76Q-14-76-14-66V-56Q-13-51-6-52Z" />
          <path className="fold" d="M-13.500-64H-7M-12-59V-55" />
        </>
      )}
      <path style={{ fill: color }} d={coat} />
      {/* the back of the coat is away from the light of the landing, its front is in it */}
      <path className="climber-shade" d={kind === 1 ? "M-5-77Q-8-68-7-56L-10-35Q-6-33-2-32.500Q-3-56 0-79Z" : "M-5-77Q-9-62-7-43H-2Q-3-62 0-79Z"} />
      <path className="gleam" d={kind === 1 ? "M9.500-76Q11.500-66 11-57L12.500-40" : "M9.500-76Q11.500-66 10-56L9.500-47"} />
      {kind === 0 && <path className="fold" d="M-4-77Q3-72 3-61Q0-55-6-54" />}
      <path style={{ fill: "none", stroke: color, strokeWidth: 5, strokeLinecap: "round", strokeLinejoin: "round", filter: "brightness(0.82)" }} d={waits ? "M2-74Q0-64 2-58L7-50" : "M3-74Q6-64 9-62L14-67"} />
      <path style={{ fill: "var(--skin-1)" }} d={waits ? "M5.500-49a2.300 2.300 0 1 0 4.600 0a2.300 2.300 0 1 0-4.600 0z" : "M12.500-68.500a2.300 2.300 0 1 0 4.600 0a2.300 2.300 0 1 0-4.600 0z"} />
      <path style={{ fill: "var(--skin-1)" }} d="M1.500-86H6.500V-78H1.500ZM3-97Q12-97 12-91.500L13.600-88.800Q13-87.800 12-88Q11.500-83.500 7-83.500Q1-84 1-90Z" />
      <path style={{ fill: kind === 2 ? "var(--hair-3)" : kind === 1 ? "var(--hair-2)" : "var(--hair-1)" }} d={kind === 1 ? "M10-93Q9-99 3-98.500Q-4-97-4-89Q-5-79-9-74Q0-74 3-82Q5-90 10-93Z" : "M11-94Q9-99 3-98.500Q-4-97-3.500-90Q-3-85 1-83.500Q3-90 11-94Z"} />
      <path className="gleam" d={kind === 1 ? "M-1-95Q2-97 5-96.500M-2-90Q-3-83-4.500-79" : "M-1-95Q2-97 5-96.500"} />
    </>
  );
}

/**
 * The Daru staircase, with the Winged Victory at the top. The first tasks of the Focus list are on their way up:
 * one step is five percent, and who reaches the landing is done. The first of the list has the red label. For
 * the skin that shows it; the list beside it says the same in words.
 */
export const Stairs = memo(function Stairs({ climbing, onOpen }: { climbing: Climbing[]; onOpen: (id: string) => void }) {
  const crowd = new Map<number, number>();
  const people = climbing.map((c, i) => {
    const step = Math.min(STEPS - 1, Math.floor(c.pct / 5));
    const beside = crowd.get(step) ?? 0;
    crowd.set(step, beside + 1);
    return { ...c, i, step, beside, x: step === 0 ? FOOT.x - 10 - beside * QUEUE : FOOT.x + (step - 0.5) * STEP.w - beside * 9, y: FOOT.y - step * STEP.h, right: step < TURN };
  });

  // On the stone under the stairs the labels hug its edge; on the wall they end before anyone they would cover. Where a
  // label stands is settled first, whose it is after that, so that no two of the lines to them cross. Of those on one step
  // the first in line has the lowest, which is the nearest.
  const right = people.filter((p) => p.right);
  const left = people.filter((p) => !p.right);
  const rightAt = spread(right.map((p) => p.y + 18 - p.beside / 100), GAP, TOP.y + 40, H - 14).map((at) => ({ at, x1: edgeAt(at - 13) + 16, x2: W - 10 }));
  const leftAt = spread(left.map((p) => p.y - 32), GAP, 40, H - 14).map((at) => ({ at, x1: 10, x2: Math.min(edgeAt(at + 13) - 30, ...people.filter((o) => o.y - 64 < at + 13 && o.y > at - 13).map((o) => o.x - 14)) }));
  const ends = (p: { x: number; y: number; right: boolean }): [number, number] => (p.right ? [p.x + 3, p.y + 2] : [p.x - 4, p.y - 36]);
  const share = <T extends (typeof people)[number]>(who: T[], places: typeof rightAt) => {
    const to = uncross(who.map(ends), places.map((l) => [who[0].right ? l.x1 + 2 : l.x2 - 2, l.at]));
    return who.map((p, k) => ({ ...p, ...places[to[k]] }));
  };
  const labels = [...(right.length > 0 ? share(right, rightAt) : []), ...(left.length > 0 ? share(left, leftAt) : [])];

  return (
    <div className="stairs" aria-hidden>
      <div className="stairs-picture">
        <svg viewBox={`0 0 ${W} ${H}`}>
          {/* the wall in courses of stone, the vault behind the statue, and its light */}
          <path className="hall-joint" d={Array.from({ length: 22 }, (_, r) => `M-400 ${r * 46 - 420}H900${Array.from({ length: 16 }, (_, k) => `M${k * 92 - 420 + (r % 2) * 46} ${r * 46 - 420}v46`).join("")}`).join("")} />
          {/* the arch goes down behind the flight, so it stands on the stairs wherever they are */}
          <path className="hall-pillar" d={`M${ARCH.x - ARCH.r - 20} ${ARCH.y}h20V${FOOT.y}h-20ZM${ARCH.x + ARCH.r} ${ARCH.y}h20V${TOP.y}h-20Z`} />
          <path className="hall-pillar" d={`M${ARCH.x - ARCH.r - 16} ${ARCH.y}A${ARCH.r + 16} ${ARCH.r + 16} 0 0 1 ${ARCH.x + ARCH.r + 16} ${ARCH.y}H${ARCH.x + ARCH.r}A${ARCH.r} ${ARCH.r} 0 0 0 ${ARCH.x - ARCH.r} ${ARCH.y}Z`} />
          <path className="hall-reveal" d={OPENING(0)} />
          <path className="hall-arch" d={OPENING(9)} />
          <radialGradient id="hall-glow" gradientUnits="userSpaceOnUse" cx={ARCH.x} cy={262} r={150}>
            <stop offset="0" className="hall-light" />
            <stop offset="1" className="hall-light" stopOpacity={0} />
          </radialGradient>
          <path fill="url(#hall-glow)" d={OPENING(9)} />
          <path className="hall-joint" d={Array.from({ length: 6 }, (_, k) => `M${ARCH.x - ARCH.r + 9} ${ARCH.y + 18 + k * 46}H${ARCH.x + ARCH.r - 9}`).join("")} />
          <path className="hall-arch-edge" d={`${ARCH_STONES}M${ARCH.x - ARCH.r - 16} ${ARCH.y}A${ARCH.r + 16} ${ARCH.r + 16} 0 0 1 ${ARCH.x + ARCH.r + 16} ${ARCH.y}M${ARCH.x - ARCH.r} ${FOOT.y}V${ARCH.y}A${ARCH.r} ${ARCH.r} 0 0 1 ${ARCH.x + ARCH.r} ${ARCH.y}V${TOP.y}M${ARCH.x - ARCH.r - 20} ${ARCH.y}V${FOOT.y}M${ARCH.x + ARCH.r + 20} ${ARCH.y}V${TOP.y}`} />
          <path className="hall-flute" d={[5, 10, 15].map((x) => `M${ARCH.x - ARCH.r - 20 + x} ${ARCH.y + 16}V${FOOT.y}M${ARCH.x + ARCH.r + x} ${ARCH.y + 16}V${TOP.y - 10}`).join("")} />
          <path className="hall-stone" d={`M${ARCH.x - ARCH.r - 24} ${ARCH.y - 5}h28v5h-3v6h-22v-6h-3ZM${ARCH.x + ARCH.r - 4} ${ARCH.y - 5}h28v5h-3v6h-22v-6h-3ZM${ARCH.x - 8} ${ARCH.y - ARCH.r - 21}h16l-3.500 23h-9Z`} />
          {/* the flight: the treads are lit from above */}
          <path className="hall-stairs" d={FLIGHT} />
          <path className="hall-stairs-joint" d={[1, 2, 3, 4, 5, 6].map((r) => { const y = TOP.y + r * 42; return `M${n(edgeAt(y) + 4)} ${y}H900${Array.from({ length: 9 }, (_, k) => k * 74 + (r % 2) * 37 + 20).filter((x) => x > edgeAt(y - 42) + 14).map((x) => `M${x} ${y}v-42`).join("")}`; }).join("")} />
          <path className="hall-tread" d={`${TREADS.map((i) => `M${n(FOOT.x + i * STEP.w - 2)} ${n(FOOT.y - (i + 1) * STEP.h)}h${STEP.w + 2}`).join("")}M${n(TOP.x - 2)} ${TOP.y}H900M-400 ${FOOT.y}H${FOOT.x}`} />
          <path className="hall-riser" d={TREADS.map((i) => `M${n(FOOT.x + i * STEP.w)} ${n(FOOT.y - i * STEP.h)}v${-STEP.h}`).join("")} />
          {/* the edge of the steps throws a line of shadow on the stone, and a band runs along under them */}
          <path className="hall-under" d={TREADS.map((i) => `M${n(FOOT.x + i * STEP.w + 1)} ${n(FOOT.y - (i + 1) * STEP.h + 2.4)}h${STEP.w}`).join("") + `M${TOP.x + 1} ${TOP.y + 2.4}H900`} />
          <path className="hall-riser" d={`M${FOOT.x + 12} ${FOOT.y}L${n(TOP.x + 3)} ${TOP.y + 9}H900`} />
          <path className="hall-floor" d={`M-400 ${FOOT.y}H900V${H + 40}H-400Z`} />
          <path className="hall-riser" d={`M-400 ${FOOT.y}H900`} />
          <path className="hall-rail-shade" d={RAIL} />
          <path className="hall-bracket" d={[0.06, 0.35, 0.65, 0.94].map((k) => `M${n(FOOT.x - 5 + k * (TOP.x - FOOT.x))} ${n(FOOT.y - 28 - k * (FOOT.y - TOP.y))}q1 7 6 8`).join("")} />
          <path className="hall-rail" d={RAIL} />
          <path className="hall-rail-light" d={RAIL} />
          <path className="hall-plinth" d={`M${ARCH.x - 60} ${TOP.y - 8}H${ARCH.x + 62}V${TOP.y}H${ARCH.x - 60}Z`} />
          <ellipse className="hall-shade" cx={ARCH.x + 2} cy={TOP.y + 0.5} rx={72} ry={3} />
          <g transform={`translate(${ARCH.x} ${n(TOP.y - 8 - 96.500 * 0.86)}) scale(.86)`}>
            {VICTORY.map((s, i) => (
              <path key={i} className={`marble marble-${s.tone}`} d={s.d} />
            ))}
          </g>
          {/* a line from every label to its step, behind the people who stand in its way */}
          <path className="stairs-lead" d={labels.map((l) => `M${ends(l).map(n).join(" ")}L${n(l.right ? l.x1 + 2 : l.x2 - 2)} ${n(l.at)}`).join("")} />
          {[...people].reverse().map((p) => (
            <g key={p.id} className="climber" transform={`translate(${n(p.x)} ${n(p.y)}) scale(.6)`} onClick={() => onOpen(p.id)}>
              <ellipse className="hall-shade" cx={3} cy={0.6} rx={11} ry={1.8} />
              <title>{`${p.name}, ${Math.round(p.pct)}%`}</title>
              <Climber color={p.color} kind={p.i % 3} waits={p.step === 0} />
            </g>
          ))}
        </svg>
        {labels.map((l) => (
          <div
            key={l.id}
            className="stairs-label text-xs"
            data-first={l.i === 0}
            data-side={l.right ? "right" : "left"}
            style={{ top: `${(l.at / H) * 100}%`, maxWidth: `${((l.x2 - l.x1) / W) * 100}%`, ...(l.right ? { left: `${(l.x1 / W) * 100}%` } : { right: `${100 - (l.x2 / W) * 100}%` }) }}
            onClick={() => onOpen(l.id)}
            title={l.name}
          >
            <i className="dot h-2 w-2" style={{ background: l.color }} />
            <span className="truncate">{l.name}</span>
            <span className="tabular-nums">{Math.round(l.pct)}%</span>
          </div>
        ))}
        <span className="stairs-done text-xs" style={{ left: `${((TOP.x + 12) / W) * 100}%`, top: `${((TOP.y + 18) / H) * 100}%` }}>
          done
        </span>
      </div>
      <p className="stairs-note text-xs">One step is five percent. {climbing.length > 0 && "The red label is what to do next."}</p>
    </div>
  );
});
