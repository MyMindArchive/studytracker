import { memo, useId } from "react";
import { CANVAS, COURT, LARGE, PAINTINGS } from "../../lib/paintings";
import { Canvas, Paints } from "../ui/Canvas";
import { ink, limb } from "../ui/Visitors";

/** The studio is 600 wide and 770 high; the canvas hangs in it from here. */
const W = 600;
const H = 770;
const PICTURE = { x: 66, w: 416, foot: 566 };

/** The painter from behind, the brush raised to the canvas. */
const Painter = () => (
  <>
    <path style={limb("denim", 7)} d="M-4-40L-5-3M5-40L6-3" />
    <path style={limb("shoe", 5)} d="M-8-1.500H-4M5-1.500H9" />
    <path style={limb("linen", 5.400)} d="M9-70Q17-72 20-80Q22-86 25-89" />
    <path style={limb("skin-1", 4)} d="M24.500-88L27-92" />
    <path style={limb("shade", 1.300)} d="M25-88L37-100" />
    <path style={limb("ochre", 1.900)} d="M35-98L38-101" />
    <path style={{ fill: "var(--linen)" }} d="M-10-71Q-7-77 0-77T10-71Q13-52 11-26H-11Q-13-52-10-71Z" />
    <path style={{ fill: "none", stroke: "var(--shade)", strokeWidth: 0.6, opacity: 0.4 }} d="M-3-60Q-4-42-6-27M4-58Q5-42 6-27M-10-50Q0-47 11-50" />
    <path style={limb("linen", 5.400)} d="M-9-69Q-16-58-14-49L-19-46" />
    {/* the palette, with what is on it */}
    <path style={{ fill: "var(--wood)" }} d="M-15-45Q-21-54-29-50Q-35-45-30-39Q-22-34-16-40Q-13-43-15-45Z" />
    <path style={ink("coat")} d="M-28.500-46.500a1.700 1.700 0 1 0 3.400 0a1.700 1.700 0 1 0-3.400 0z" />
    <path style={ink("rose")} d="M-30-42.500a1.500 1.500 0 1 0 3 0a1.500 1.500 0 1 0-3 0z" />
    <path style={ink("ochre")} d="M-24-48a1.500 1.500 0 1 0 3 0a1.500 1.500 0 1 0-3 0z" />
    <path style={ink("moss")} d="M-25.500-39.500a1.500 1.500 0 1 0 3 0a1.500 1.500 0 1 0-3 0z" />
    <path style={ink("skin-1")} d="M-2.500-81H2.500V-75H-2.500Z" />
    <path style={ink("hair-2")} d="M-6-85.500Q-6.500-92.500 0-92.500T6-85.500Q6-79 0-79T-6-85.500ZM-3.500-93a3.800 3.800 0 1 1 7 0z" />
  </>
);

/** The large north window of a studio, with the roofs and chimneys of the house opposite. */
const PANES = [0, 1, 2, 3, 4, 5];
const Window = ({ id }: { id: string }) => (
  <g>
    <linearGradient id={`${id}sky`} x2="0" y2="1">
      <stop className="studio-sky-1" />
      <stop className="studio-sky-2" offset={1} />
    </linearGradient>
    <path d="M60 34H540V196H60Z" fill={`url(#${id}sky)`} />
    <path className="studio-roofs" d="M60 196V168L104 150H118V132H126V150H168L190 172H236V156H250V140H257V156H264V172H330L352 148H420V128H427V148H434V128H441V148H486L512 170H540V196Z" />
    <path className="studio-lit" d="M136 166h9v12h-9zM372 164h9v12h-9zM396 164h9v12h-9zM460 164h9v12h-9z" />
    <path className="studio-bars" d={`M60 34H540V196H60ZM60 104H540${PANES.slice(1).map((k) => `M${60 + k * 80} 34V196`).join("")}`} />
    <path className="studio-sill" d="M48 196H552V206H48Z" />
  </g>
);

/**
 * The studio: a session of the timer paints the picture of the project it is for, from the foot up. The same
 * picture hangs in the red room on the dashboard. `round` is as far as the round that runs will get, laid in
 * with brown. Time without a task paints the large picture, the court with the pyramid. For the skin that shows
 * it; the clock beside it says the same in numbers.
 */
export const Easel = memo(function Easel({ painting, share, round, label }: { painting: number | null; share: number; round: number; label?: string }) {
  const id = useId();
  const own = painting === null ? null : PAINTINGS[painting];
  const size = own ? CANVAS : LARGE;
  const deep = own ? 12 : 17;
  const scale = PICTURE.w / (size.w + 2 * deep);
  const top = PICTURE.foot - (size.h + 2 * deep) * scale;
  /** where the paint ends, in the measure of the studio */
  const level = PICTURE.foot - (deep + size.h * share) * scale;
  const middle = PICTURE.x + PICTURE.w / 2;
  return (
    <div className="studio">
      <Paints id={id} />
      <div className="studio-picture">
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden>
          <Window id={id} />
          <path className="studio-light" d="M60 206H540L640 660H160Z" />
          {/* the floor, its boards running to a point behind the wall */}
          <path className="studio-floor" d="M-900 652H1500V800H-900Z" />
          <path className="studio-boards" d={Array.from({ length: 33 }, (_, k) => k - 16).map((k) => `M${300 + k * 46} 652L${300 + k * 82} 800`).join("")} />
          <path className="studio-skirting" d="M-900 640H1500V652H-900Z" />
          {/* drops of paint */}
          <path style={ink("coat")} d="M212 724a5 2 0 1 0 10 0a5 2 0 1 0-10 0zM330 742a4 1.600 0 1 0 8 0a4 1.600 0 1 0-8 0z" />
          <path style={ink("rose")} d="M252 748a4 1.600 0 1 0 8 0a4 1.600 0 1 0-8 0z" />
          <path style={ink("ochre")} d="M286 716a3 1.300 0 1 0 6 0a3 1.300 0 1 0-6 0z" />
          <ellipse className="studio-shade" cx={middle} cy={712} rx={170} ry={9} />
          {/* the easel */}
          <path className="easel-back" d={`M${middle} 250L${middle + 6} 690`} />
          <path className="easel" d={`M${middle - 34} ${top - 46}L${middle - 112} 712M${middle + 34} ${top - 46}L${middle + 112} 712M${middle} ${top - 66}V640M${middle - 74} 628H${middle + 74}`} />
          <path className="easel-tray" d={`M${PICTURE.x - 8} ${PICTURE.foot - 2}H${PICTURE.x + PICTURE.w + 8}V${PICTURE.foot + 11}H${PICTURE.x - 8}ZM${middle - 26} ${top - 12}H${middle + 26}V${top + 3}H${middle - 26}Z`} />
          {/* a table with brushes, oil and rags */}
          <ellipse className="studio-shade" cx={546} cy={735} rx={66} ry={6} />
          <path className="easel" strokeWidth={5} d="M506 634L498 734M580 634L590 734" />
          <path className="easel-tray" d="M490 624H598V636H490Z" />
          <path style={limb("wood", 2.200)} d="M514 602L506 566M520 602L519 558M526 602L533 562M517 602L513 572" />
          <path style={limb("shade", 4)} d="M506 566L505 560M519 558V551M533 562L535 556" />
          <path style={ink("rose")} d="M507 598H533L530 624H510Z" />
          <path style={ink("moss")} d="M546 624V600Q546 596 550 595V587H557V595Q561 596 561 600V624Z" />
          <path style={ink("linen")} d="M566 624Q568 612 578 614Q590 612 592 624Q596 640 588 648Q582 640 580 626Z" />
        </svg>
        <div className="studio-canvas" style={{ left: `${(PICTURE.x / W) * 100}%`, top: `${(top / H) * 100}%`, width: `${(PICTURE.w / W) * 100}%` }}>
          <Canvas touches={own?.touches ?? COURT} now={share} lands={round} {...size} deep={deep} seed={painting ?? 77} id={id} />
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden>
          <ellipse className="studio-shade" cx={74} cy={752} rx={58} ry={6} />
          <g transform="translate(70 752) scale(2.350)">
            <Painter />
          </g>
          {label && <path className="easel-level" d={`M${PICTURE.x + PICTURE.w - deep * scale * 0.5} ${level}H592`} />}
        </svg>
        {label && (
          <p className="easel-label" data-low={share < 0.5} style={{ left: `${((PICTURE.x + PICTURE.w + 6) / W) * 100}%`, top: `${(level / H) * 100}%` }}>
            <span className="stat text-2xl">{Math.round(share * 100)}%</span>
            <span className="text-xs">{label}</span>
          </p>
        )}
        <p className="easel-title text-xs" style={{ left: `${(middle / W) * 100}%`, top: `${((PICTURE.foot + 20) / H) * 100}%` }}>
          {own ? `After ${own.after}` : "The court of the Louvre"}
        </p>
      </div>
    </div>
  );
});
