import { memo } from "react";
import { VICTORY } from "../../lib/victory";
import { spread } from "../../lib/walk";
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
const FOOT = { x: 34, y: 664 };
const STEP = { w: 10.5, h: 14 };
const TOP = { x: FOOT.x + STEPS * STEP.w, y: FOOT.y - STEPS * STEP.h };
/** How far apart two labels have to stand: a label's height and a little air. */
const GAP = 31;
/** From this step on there is more room for a label on the wall than on the stone under the stairs. */
const TURN = 15;

const n = (v: number) => Math.round(v * 10) / 10;
/** Where the edge of the stairs is at the height `y`. */
const edgeAt = (y: number) => FOOT.x + ((FOOT.y - y) / STEP.h) * STEP.w;
const TREADS = Array.from({ length: STEPS }, (_, i) => i);
const FLIGHT = `M-400 ${FOOT.y}H${FOOT.x}${TREADS.map(() => `v${-STEP.h}h${STEP.w}`).join("")}H900V${H + 40}H-400Z`;

/** Someone on the way up, seen from the side: one foot on the step, one on the next. Wears the project's colour. */
function Climber({ color, kind }: { color: string; kind: number }) {
  return (
    <>
      <path style={limb("shade", 6)} d="M-1-46L-4-24L-3-3" />
      <path style={limb("shoe", 4.6)} d="M-4-2.200H2.500" />
      <path style={limb("denim", 6.4)} d="M2-46L16.500-45L17.500-25.500" />
      <path style={limb("shoe", 4.6)} d="M16.500-24.700H23" />
      {kind === 0 && <path style={{ fill: "var(--bag)" }} d="M-5-76Q-14-76-14-66V-56Q-13-51-6-52Z" />}
      <path style={{ fill: color }} d={kind === 1 ? "M-5-77Q1-83 8-80Q13-70 12-58L15-36Q3-31-11-37L-7-56Q-8-68-5-77Z" : "M-5-77Q1-83 8-80Q13-70 11-57L10-43H-7Q-9-62-5-77Z"} />
      <path style={{ fill: "none", stroke: color, strokeWidth: 5, strokeLinecap: "round", strokeLinejoin: "round", filter: "brightness(0.82)" }} d="M3-74Q8-63 12-60L22-66" />
      <path style={{ fill: "var(--skin-1)" }} d="M1.500-86H6.500V-78H1.500ZM3-97Q12-97 12-90Q12-84 7-83.500Q1-84 1-90Z" />
      <path style={{ fill: kind === 2 ? "var(--hair-3)" : kind === 1 ? "var(--hair-2)" : "var(--hair-1)" }} d={kind === 1 ? "M10-93Q9-99 3-98.500Q-4-97-4-89Q-5-79-9-74Q0-74 3-82Q5-90 10-93Z" : "M11-94Q9-99 3-98.500Q-4-97-3.500-90Q-3-85 1-83.500Q3-90 11-94Z"} />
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
    return { ...c, i, step, x: FOOT.x + (step - 0.5) * STEP.w - beside * 9, y: FOOT.y - step * STEP.h, right: step < TURN };
  });

  // on the stone under the stairs the labels hug its edge; on the wall they end before anyone they would cover
  const right = people.filter((p) => p.right);
  const left = people.filter((p) => !p.right);
  const rightY = spread(right.map((p) => p.y + 18), GAP, TOP.y + 40, H - 14);
  const leftY = spread(left.map((p) => p.y - 32), GAP, 40, H - 14);
  const labels = [
    ...right.map((p, k) => ({ ...p, at: rightY[k], x1: edgeAt(rightY[k] - 13) + 16, x2: W - 10 })),
    ...left.map((p, k) => ({ ...p, at: leftY[k], x1: 10, x2: Math.min(...people.filter((o) => o.y - 64 < leftY[k] + 13 && o.y > leftY[k] - 13).map((o) => o.x - 14), p.x - 14) })),
  ];

  return (
    <div className="stairs" aria-hidden>
      <div className="stairs-picture">
        <svg viewBox={`0 0 ${W} ${H}`}>
          {/* the wall in courses of stone, the vault behind the statue, and its light */}
          <path className="hall-joint" d={Array.from({ length: 22 }, (_, r) => `M-400 ${r * 46 - 420}H900${Array.from({ length: 16 }, (_, k) => `M${k * 92 - 420 + (r % 2) * 46} ${r * 46 - 420}v46`).join("")}`).join("")} />
          <path className="hall-arch" d={`M232 ${TOP.y}V150A96 96 0 0 1 424 150V${TOP.y}Z`} />
          <path className="hall-arch-edge" d={`M232 ${TOP.y}V150A96 96 0 0 1 424 150M218 ${TOP.y}V150A110 110 0 0 1 438 150`} />
          <path className="hall-joint" d={Array.from({ length: 7 }, (_, k) => { const a = Math.PI * (1 + k / 8); return `M${n(328 + 96 * Math.cos(a))} ${n(150 + 96 * Math.sin(a))}L${n(328 + 110 * Math.cos(a))} ${n(150 + 110 * Math.sin(a))}`; }).join("")} />
          <radialGradient id="hall-glow" gradientUnits="userSpaceOnUse" cx={328} cy={250} r={150}>
            <stop offset="0" className="hall-light" />
            <stop offset="1" className="hall-light" stopOpacity={0} />
          </radialGradient>
          <path fill="url(#hall-glow)" d={`M232 ${TOP.y}V150A96 96 0 0 1 424 150V${TOP.y}Z`} />
          {/* the flight: the treads are lit from above */}
          <path className="hall-stairs" d={FLIGHT} />
          <path className="hall-stairs-joint" d={[1, 2, 3, 4, 5, 6].map((r) => { const y = TOP.y + r * 42; return `M${n(edgeAt(y) + 4)} ${y}H900${Array.from({ length: 9 }, (_, k) => k * 74 + (r % 2) * 37 + 20).filter((x) => x > edgeAt(y - 42) + 14).map((x) => `M${x} ${y}v-42`).join("")}`; }).join("")} />
          <path className="hall-tread" d={`${TREADS.map((i) => `M${n(FOOT.x + i * STEP.w - 2)} ${n(FOOT.y - (i + 1) * STEP.h)}h${STEP.w + 2}`).join("")}M${n(TOP.x - 2)} ${TOP.y}H900M-400 ${FOOT.y}H${FOOT.x}`} />
          <path className="hall-riser" d={TREADS.map((i) => `M${n(FOOT.x + i * STEP.w)} ${n(FOOT.y - i * STEP.h)}v${-STEP.h}`).join("")} />
          <path className="hall-bracket" d={[0.06, 0.35, 0.65, 0.94].map((k) => `M${n(FOOT.x - 14 + k * (TOP.x - FOOT.x + 4))} ${n(FOOT.y - 38 - k * (FOOT.y - TOP.y + 2))}l5 9`).join("")} />
          <path className="hall-rail" d={`M${FOOT.x - 30} ${FOOT.y - 38}H${FOOT.x - 14}L${TOP.x - 10} ${TOP.y - 40}H${TOP.x + 4}`} />
          <ellipse className="hall-shade" cx={320} cy={TOP.y} rx={74} ry={4} />
          <g transform={`translate(322 ${n(TOP.y - 90.700)}) scale(.94)`}>
            {VICTORY.map((s, i) => (
              <path key={i} className={`marble marble-${s.tone}`} d={s.d} />
            ))}
          </g>
          {/* a line from every label to its step */}
          <path className="stairs-lead" d={labels.map((l) => (l.right ? `M${n(l.x + 3)} ${n(l.y + 3)}L${n(l.x1 + 2)} ${n(l.at)}` : `M${n(l.x - 4)} ${n(l.y - 36)}L${n(l.x2 - 2)} ${n(l.at)}`)).join("")} />
          {[...people].reverse().map((p) => (
            <g key={p.id} className="climber" transform={`translate(${n(p.x)} ${n(p.y)}) scale(.6)`} onClick={() => onOpen(p.id)}>
              <title>{`${p.name}, ${Math.round(p.pct)}%`}</title>
              <Climber color={p.color} kind={p.i % 3} />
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
